#!/usr/bin/env python3
"""Block new cards, restart once the running ones have finished, then give the setting of before back.

Two uses of one record: a hold set on the page (pilotage_slots.py), which has no deadline and only ends on a resume or on
a planned restart that succeeded, and a window with a deadline (--prepare, --cancel). A systemd unit runs `--run`, which
follows either one across the restart (docs/configuration.md)."""
import argparse
import contextlib
import json
import math
import shutil
import sqlite3
import subprocess
import sys
import time
from pathlib import Path

from pilotage_config import load_config, read_kanban, state_dir
from pilotage_messages import MESSAGES
from pilotage_store import live_hermes, lock, write, write_kanban

ERRORS = (OSError, subprocess.SubprocessError)
# Allowed by a polkit rule the owner installs (docs/configuration.md); without it, refused rather than asking.
SYSTEMCTL = ('systemctl', '--no-ask-password')


class Conflict(Exception):
    pass


def _t(key, **values):
    return MESSAGES[load_config()[0]['language']]['desks_' + key].format(**values)


def _settings():
    return load_config()[0]['queue']['restart']


def targets():
    """What can be restarted from here, in the order the page offers it."""
    settings = _settings()
    return [name for name, offered in (('hermes', settings['gateway']), ('vm', settings['machine'])) if offered]


def record_path():
    return state_dir() / 'restart.json'


def read_record():
    try:
        value = json.loads(record_path().read_text(encoding='utf-8'))
    except FileNotFoundError:
        return {'hours': 2, 'active': None, 'last': None}
    except ValueError as exc:
        raise OSError('record unreadable') from exc
    if not isinstance(value, dict) or set(value) != {'hours', 'active', 'last'}:
        raise OSError('record unreadable')
    if type(value['hours']) not in (int, float) or not math.isfinite(value['hours']) or not .25 <= value['hours'] <= 24:
        raise OSError('record unreadable')
    if value['active'] is not None:
        a = value['active']
        keys = {'target', 'state', 'previous', 'since', 'deadline', 'boot', 'gateway', 'idle_since', 'launched_at', 'at'}
        optional = {'outcome', 'hold', 'resume', 'error', 'restarted_at', 'card'}
        if not isinstance(a, dict) or not keys <= set(a) or set(a) - keys - optional or a['state'] not in ('held', 'waiting', 'restarting', 'restoring') or a['target'] not in (('hermes', 'vm', None) if a.get('hold') else ('hermes', 'vm')) or (a['previous'] is not None and (type(a['previous']) is not int or a['previous'] < 1)):
            raise OSError('record unreadable')
    if value['last'] is not None and not isinstance(value['last'], dict):
        raise OSError('record unreadable')
    return value


def write_record(record):
    write(record_path(), record)


def read_limit():
    value = read_kanban().get('max_in_progress')
    return value if type(value) is int and value >= 1 else None


def read_spawn():
    value = read_kanban().get('max_spawn')
    if value is not None and (type(value) is not int or value < 0):
        raise OSError('kanban.max_spawn is not a number')
    return value


def set_spawn(old, new):
    """False when someone else changed it meanwhile: it is theirs, leave it."""
    return write_kanban({'max_spawn': new}, {'max_spawn': old})


def running_cards():
    """(cards at work on every board, oldest start), or None: an unknown count must never look idle."""
    from hermes_cli.kanban_db import boards_root, kanban_home
    count, oldest = 0, None
    try:
        try:
            entries = list(boards_root().iterdir())
        except FileNotFoundError:
            entries = []
        paths = [kanban_home() / 'kanban.db', *(entry / 'kanban.db' for entry in entries if entry.is_dir())]
        for path in paths:
            try:
                path.stat()
            except FileNotFoundError:
                continue
            with contextlib.closing(sqlite3.connect(path.resolve().as_uri() + '?mode=ro', uri=True)) as db:
                if not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tasks'").fetchone():
                    continue
                rows = db.execute("SELECT COALESCE(r.started_at,t.started_at) FROM tasks t LEFT JOIN task_runs r ON r.id=t.current_run_id WHERE t.status='running'").fetchall()
                count += len(rows)
                for (start,) in rows:
                    if start is not None and (oldest is None or start < oldest):
                        oldest = start
        return count, oldest
    except (OSError, sqlite3.Error, TypeError):
        return None


def boot_id():
    return Path('/proc/sys/kernel/random/boot_id').read_text().strip()


def gateway_id():
    unit = _settings()['gateway']
    if not unit:
        return ''
    result = subprocess.run(['systemctl', 'show', unit, '--property=ActiveState', '--property=InvocationID'], capture_output=True, text=True, check=True)
    fields = dict(line.split('=', 1) for line in result.stdout.splitlines() if '=' in line)
    return fields.get('InvocationID', '') if fields.get('ActiveState') == 'active' else ''


def _identity():
    """What a restart changes: (machine, Hermes), the second '' while unknown."""
    boot = boot_id()
    try:
        return boot, gateway_id()
    except ERRORS:
        return boot, ''


def launch(target):
    command = ['restart', _settings()['gateway']] if target == 'hermes' else ['reboot']
    try:
        return subprocess.run([*SYSTEMCTL, *command], check=False).returncode == 0
    except OSError:
        return False


def start_watcher():
    try:
        subprocess.run([*SYSTEMCTL, 'start', '--no-block', _settings()['watcher']], check=True)
    except ERRORS as exc:
        raise OSError('the watcher did not start') from exc


def _hermes():
    return shutil.which('hermes') or str(Path.home() / '.local/bin/hermes')


def tell(text):
    where = _settings()['notify']
    for _ in range(3 if where else 0):
        try:
            if subprocess.run([_hermes(), 'send', '-t', where, text], check=False).returncode == 0:
                return
        except OSError:
            pass


def _card():
    return load_config()[0]['queue']['idle_card']


def ask_owner(since):
    """One card for the owner once nothing runs: its id, or None when Hermes refused it."""
    card, kind = _card(), 'restart' if targets() else 'resume'
    command = [_hermes(), 'kanban', '--board', card['board'], 'create', _t(f'card_{kind}_title'), '--assignee', card['assignee'],
               '--workspace', 'scratch', '--initial-status', 'blocked', '--idempotency-key', f'pilotage:desks-blocked:{int(since)}',
               '--created-by', 'pilotage', '--json', '--body-file', '-']
    for option in ('project', 'model', 'provider'):
        if card[option]:
            command += ['--' + option, card[option]]
    try:
        answer = subprocess.run(command, input=_t(f'card_{kind}_body'), capture_output=True, text=True, check=True, timeout=120)
        return json.loads(answer.stdout)['id']
    except (*ERRORS, ValueError, KeyError, TypeError) as exc:
        print(f'No card for the owner: {exc}', file=sys.stderr)
        return None


def drop_card(card):
    """Put the owner's card away once the cards run again; best effort."""
    if card:
        with contextlib.suppress(*ERRORS):
            subprocess.run([_hermes(), 'kanban', '--board', _card()['board'], 'archive', card], capture_output=True, check=False, timeout=120)


def text_for(target, outcome, hours):
    if outcome in ('done', 'expired', 'failed'):
        return _t(f'{outcome}_{target}', hours=f'{hours:g}'.replace('.', _t('decimal')))
    return _t(outcome)


def _finish(record, outcome, now):
    active = record['active']
    try:
        if read_spawn() == 0:
            previous = active['previous']
            if active.get('hold') and previous is not None:
                previous = min(previous, read_limit() or previous)  # the automatic mode may have lowered it meanwhile
            set_spawn(0, previous)
    except OSError as exc:
        active['state'] = 'restoring'
        active['outcome'] = outcome
        active['at'] = now
        write_record(record)
        raise OSError('the setting of before is not back yet') from exc
    text = text_for(active['target'], outcome, record['hours'])
    record['last'] = {'target': active['target'], 'outcome': outcome, 'at': now, 'text': text}
    record['active'] = None
    write_record(record)
    return text


def hold(record, plan, limit):
    """Block new cards until resumed (record_lock held). `plan`: None to wait, else (target, resume)."""
    old = record['active']
    if old and old['state'] == 'restarting':
        raise Conflict(_t('launched'))
    spawn = read_spawn()
    # Without a watcher nobody follows the block: it just stays until it is lifted.
    watched = bool(_settings()['watcher'])
    boot, gateway = _identity() if watched else ('', '')
    if plan and plan[0] == 'hermes' and not gateway:
        raise OSError('the gateway is not running')
    now = time.time()
    fresh = old is None or spawn != 0
    active = {'previous': limit if spawn == 0 else spawn, 'since': now, 'idle_since': None, 'at': None, 'restarted_at': None,
              'card': old.get('card') if old else None} if fresh else \
        {key: old.get(key) for key in ('previous', 'since', 'idle_since', 'at', 'restarted_at', 'card')}
    target, resume = plan or (None, False)
    active.update(hold=True, state='waiting' if plan else 'held', target=target, resume=resume, error=None,
                  deadline=None, launched_at=None, boot=boot, gateway=gateway)
    record['active'] = active
    write_record(record)
    try:
        if spawn != 0 and not set_spawn(spawn, 0):
            raise OSError('kanban.max_spawn was changed meanwhile')
        if watched:
            start_watcher()
    except Exception:
        # A refused block changes nothing.
        if spawn != 0:
            with contextlib.suppress(OSError):
                set_spawn(0, spawn)
        record['active'] = None if spawn != 0 else old
        write_record(record)
        raise


def _hold_step(record, now):
    """One pass over a hold: (outcome that ends it, restart to launch, failure to announce, ask the owner)."""
    active = record['active']
    if active['state'] == 'restoring':
        return active['outcome'], None, None, False
    if read_spawn() != 0:
        return 'changed', None, None, False
    boot, gateway = _identity()
    rebooted = bool(active['boot']) and boot != active['boot']
    if rebooted or (gateway and active['gateway'] and gateway != active['gateway']):
        planned = active['state'] in ('waiting', 'restarting') and (rebooted or active['target'] == 'hermes')
        active.update(boot=boot, gateway=gateway, restarted_at=now, idle_since=None)
        if planned and active['resume']:
            return 'done', None, None, False
        if planned or active['state'] == 'held':
            active.update(state='held', target=None, resume=False, launched_at=None, error=None)
        return None, None, None, False
    active.update(boot=boot, gateway=active['gateway'] or gateway)
    if active['state'] == 'restarting':
        if now - active['launched_at'] > 600:
            active.update(state='held', launched_at=None, error='timeout')
            return None, None, active['target'], False
        return None, None, None, False
    running = running_cards()
    if running is None or running[0] > 0:
        active['idle_since'] = None
    elif active['idle_since'] is None:
        active['idle_since'] = now
    elif now - active['idle_since'] >= 90:
        if active['state'] == 'waiting':
            active.update(state='restarting', launched_at=now)
            return None, active['target'], None, False
        return None, None, None, bool(_card()['assignee']) and not active['card']
    return None, None, None, False


def step_hold(now):
    failed = card = None
    with lock(record_path()):
        record = read_record()
        active = record['active']
        if active is None or not active.get('hold'):
            return True
        active['at'] = now
        try:
            outcome, target, failed, ask = _hold_step(record, now)
        finally:
            write_record(record)
        since, card = active['since'], active['card']
        text = _finish(record, outcome, now) if outcome else None
    if outcome:
        drop_card(card)
        if outcome in ('done', 'changed'):
            tell(text)
        return False
    if target and not launch(target):
        with lock(record_path()):
            record = read_record()
            active = record['active']
            if active and active.get('hold') and active['state'] == 'restarting' and active['launched_at'] == now:
                active.update(state='held', launched_at=None, error='launch_failed')
                write_record(record)
                failed = target
    if failed:
        tell(_t(f'held_{failed}'))
    if ask:
        card = ask_owner(since)
        with lock(record_path()):
            record = read_record()
            active = record['active']
            current = bool(active and active.get('hold') and active['since'] == since)
            if current:
                active.update({'card': card} if card else {'idle_since': now})  # refused: ask again in 90 s
                write_record(record)
        if not current:
            drop_card(card)
    return True


def prepare(target, hours):
    if target not in targets():
        raise ValueError(_t('no_target'))
    if type(hours) not in (int, float) or not math.isfinite(hours) or not .25 <= hours <= 24:
        raise ValueError('--hours: from 0.25 to 24')
    with lock(record_path()):
        record = read_record()
        if record['active'] is not None:
            raise Conflict(_t('already'))
        previous = read_spawn()
        if previous == 0:
            raise Conflict(_t('paused'))
        boot = boot_id()
        try:
            gateway = gateway_id() if target == 'hermes' else ''
        except ERRORS as exc:
            raise OSError('the gateway cannot be read') from exc
        if target == 'hermes' and not gateway:
            raise OSError('the gateway is not running')
        now = time.time()
        record['hours'] = hours
        record['active'] = {'target': target, 'state': 'waiting', 'previous': previous, 'since': now, 'deadline': now + hours * 3600, 'boot': boot, 'gateway': gateway, 'idle_since': None, 'launched_at': None, 'at': None}
        write_record(record)
        try:
            if not set_spawn(previous, 0):
                # Someone else changed the limit meanwhile, maybe to pause: it is theirs, leave it.
                record['active'] = None
                write_record(record)
                raise OSError('kanban.max_spawn was changed meanwhile')
            start_watcher()
        except Exception:
            if record['active']:
                with contextlib.suppress(OSError):  # the watcher retries a restore that failed
                    _finish(record, 'cancelled', time.time())
            raise


def cancel():
    with lock(record_path()):
        record = read_record()
        if record['active'] is None:
            raise Conflict(_t('none'))
        if record['active']['state'] == 'restarting':
            raise Conflict(_t('launched'))
        card = record['active'].get('card')
        _finish(record, record['active'].get('outcome', 'resumed' if record['active'].get('hold') else 'cancelled'), time.time())
    drop_card(card)


def step(now):
    with lock(record_path()):
        active = read_record()['active']
    if active and active.get('hold'):
        return step_hold(now)
    notification = None
    target = None
    with lock(record_path()):
        record = read_record()
        active = record['active']
        if active is None:
            return False
        if active.get('hold'):  # blocked from the page between the two readings
            return True
        active['at'] = now
        outcome = None
        if active['state'] == 'restoring':
            outcome = active['outcome']
        else:
            done = boot_id() != active['boot']
            if not done and active['target'] == 'hermes' and active['gateway']:
                try:
                    current = gateway_id()
                except ERRORS:
                    if active['state'] != 'waiting' or now < active['deadline']:
                        raise
                    current = ''
                done = bool(current and current != active['gateway'])
            if done:
                outcome = 'done'
        if outcome is None:
            try:
                spawn = read_spawn()
            except OSError:
                write_record(record)
                return True
            if spawn != 0:
                outcome = 'changed'
            elif active['state'] == 'restarting':
                if now - active['launched_at'] > 600:
                    outcome = 'failed'
            elif now >= active['deadline']:
                outcome = 'expired'
            else:
                running = running_cards()
                if running is None or running[0] > 0:
                    active['idle_since'] = None
                elif active['idle_since'] is None:
                    active['idle_since'] = now
                elif now - active['idle_since'] >= 90:
                    active['state'] = 'restarting'
                    active['launched_at'] = now
                    target = active['target']
        if outcome:
            notification = _finish(record, outcome, now)
        else:
            write_record(record)
    if notification:
        if outcome != 'cancelled':
            tell(notification)
        return False
    if target and not launch(target):
        with lock(record_path()):
            record = read_record()
            if record['active'] and record['active']['state'] == 'restarting' and record['active']['launched_at'] == now:
                notification = _finish(record, 'failed', time.time())
        if notification:
            tell(notification)
            return False
    return True


def status():
    with lock(record_path()):
        record = read_record()
    active = record['active']
    active = {k: v for k, v in active.items() if k not in ('boot', 'gateway')} if active else None
    cards = running_cards()
    try:
        paused = read_spawn() == 0
    except OSError:
        paused = None
    return {'hours': record['hours'], 'active': active, 'running': cards[0] if cards else None, 'oldest': cards[1] if cards else None, 'paused': paused, 'last': record['last']}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--run', action='store_true')
    group.add_argument('--prepare', choices=('hermes', 'vm'))
    group.add_argument('--cancel', action='store_true')
    parser.add_argument('--hours', type=float, default=2)
    args = parser.parse_args(argv)
    if args.run:
        while True:
            try:
                # A window prepared while the last one was being announced found this unit still active.
                if not step(time.time()) and read_record()['active'] is None:
                    return 0
            except Exception as exc:
                print(f'Not followed, new try in 20 s: {exc}', file=sys.stderr)
            time.sleep(20)
    try:
        if args.prepare:
            prepare(args.prepare, args.hours)
            print(_t('prepared'))
        elif args.cancel:
            cancel()
            print(_t('cancelled'))
        else:
            print(json.dumps(status(), ensure_ascii=False, indent=2))
        return 0
    except (Conflict, OSError, ValueError) as exc:
        print(_t('impossible', reason=exc), file=sys.stderr)
        return 1


if __name__ == '__main__':
    live_hermes()
    sys.exit(main())
