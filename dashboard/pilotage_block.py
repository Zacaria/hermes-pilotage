"""Block new cards and notify when all cards have been idle for 90 seconds."""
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

import pilotage_lock
from pilotage_config import load_config, read_kanban, state_dir
from pilotage_messages import MESSAGES
from pilotage_store import exec_api, lock, write, write_kanban

ERRORS = (OSError, subprocess.SubprocessError)
# Bound by plugin_api.py.
boards_root = kanban_home = None


def _t(key, **values):
    return MESSAGES[load_config()[0]['language']]['desks_' + key].format(**values)


def record_path():
    return state_dir() / 'block.json'


def read_record():
    try:
        value = json.loads(pilotage_lock.read_text(record_path()))
    except FileNotFoundError:
        return {'active': None}
    except (ValueError, UnicodeError) as exc:
        raise OSError('record unreadable') from exc
    if not isinstance(value, dict) or set(value) != {'active'}:
        raise OSError('record unreadable')
    a = value['active']
    number = lambda n: type(n) in (int, float) and math.isfinite(n)
    if a is not None and (not isinstance(a, dict) or set(a) != {'since', 'previous', 'idle_since', 'told', 'card'}
            or not number(a['since']) or (a['previous'] is not None and (type(a['previous']) is not int or a['previous'] < 1))
            or (a['idle_since'] is not None and not number(a['idle_since'])) or type(a['told']) is not bool
            or (a['card'] is not None and not isinstance(a['card'], str))):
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


def _hermes():
    return shutil.which('hermes') or str(Path.home() / '.local/bin/hermes')


def _card():
    return load_config()[0]['queue']['idle_card']


def ask_owner(since):
    """One card for the owner once nothing runs: its id, or None when Hermes refused it."""
    card = _card()
    command = [_hermes(), 'kanban', '--board', card['board'], 'create', _t('card_title'), '--assignee', card['assignee'],
               '--workspace', 'scratch', '--initial-status', 'blocked', '--idempotency-key', f'pilotage:desks-blocked:{int(since)}',
               '--created-by', 'pilotage', '--json', '--body-file', '-']
    for option in ('project', 'model', 'provider'):
        if card[option]:
            command += ['--' + option, card[option]]
    try:
        answer = subprocess.run(command, input=_t('card_body'), capture_output=True, text=True, encoding='utf-8', errors='replace', check=True, timeout=120)
        return json.loads(answer.stdout)['id']
    except (*ERRORS, ValueError, KeyError, TypeError) as exc:
        print(f'No card for the owner: {exc}', file=sys.stderr)
        return None


def drop_card(card):
    """Put the owner's card away once the cards run again; best effort."""
    if card:
        with contextlib.suppress(*ERRORS):
            subprocess.run([_hermes(), 'kanban', '--board', _card()['board'], 'archive', card], capture_output=True, check=False, timeout=120)


def hold(record, limit):
    spawn = read_spawn()
    if record['active'] and spawn == 0:
        return
    old = record['active']
    active = {'since': time.time(), 'previous': limit if spawn == 0 else spawn,
              'idle_since': None, 'told': False, 'card': old['card'] if old else None}
    if spawn != 0 and not set_spawn(spawn, 0):
        raise OSError('kanban.max_spawn was changed meanwhile')
    record['active'] = active
    try:
        write_record(record)
    except OSError:
        record['active'] = old
        if spawn != 0:
            with contextlib.suppress(OSError):
                set_spawn(0, spawn)
        raise


def resume(record):
    active = record['active']
    if not active:
        return None
    if read_spawn() == 0:
        previous = active['previous']
        if previous is not None:
            previous = min(previous, read_limit() or previous)
        if not set_spawn(0, previous):
            raise OSError('kanban.max_spawn was changed meanwhile')
    record['active'] = None
    write_record(record)
    return active['card']


def step(now):
    notification = None
    card = None
    ask = False
    with lock(record_path()):
        record = read_record()
        active = record['active']
        if active is None:
            return None
        if read_spawn() != 0:
            card = active['card']
            record['active'] = None
        else:
            running = running_cards()
            if running is None or running[0] > 0:
                active['idle_since'] = None
            elif active['idle_since'] is None:
                active['idle_since'] = now
            elif now - active['idle_since'] >= 90:
                if not active['told']:
                    notification = _t('idle')
                    active['told'] = True
                ask = bool(_card()['assignee']) and not active['card']
                since = active['since']
        write_record(record)
    if card:
        drop_card(card)
    if ask:
        # Outside the lock: a Hermes command can take minutes and « Resume » must not wait for it.
        card = ask_owner(since)
        if card:
            with lock(record_path()):
                record = read_record()
                active = record['active']
                kept = bool(active) and active['since'] == since and read_spawn() == 0
                if kept:
                    active['card'] = card
                    write_record(record)
            if not kept:
                drop_card(card)
    return notification


def status():
    with lock(record_path()):
        active = read_record()['active']
    cards = running_cards()
    return {'since': active['since'] if active else None, 'running': cards[0] if cards else None,
            'oldest': cards[1] if cards else None, 'paused': read_spawn() == 0,
            'told': active['told'] if active else False}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--notify', action='store_true')
    args = parser.parse_args(argv)
    try:
        if args.notify:
            message = step(time.time())
            if message:
                print(message)
        else:
            print(json.dumps(status(), ensure_ascii=False, indent=2))
        return 0
    except (OSError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == '__main__':
    exec_api('block')
