#!/usr/bin/env python3
"""Follow the load of the machine with the number of desks; without --apply, only print the plan.

Runs every minute from a cron job when `queue.auto` is on (docs/configuration.md)."""
import argparse
import json
import math
import os
import sys
import time
from pathlib import Path

from pilotage_config import load_config, read_kanban, state_dir
from pilotage_store import live_hermes, lock, write, write_kanban

DEFAULTS = {'active': False, 'min': 4, 'max': 16, 'drop': 2, 'high': 1.5,
            'swap': 85, 'rise': 1, 'calm': 10, 'low': 1.0}
# The five-minute load average needs this long to show the previous drop's effect.
DROP_EVERY = 300


def enabled():
    return load_config()[0]['queue']['auto']


def record_path():
    return state_dir() / 'load.json'


def validate_settings(value):
    if not isinstance(value, dict) or set(value) != set(DEFAULTS) or type(value['active']) is not bool:
        raise ValueError('invalid settings')
    for key, lo, hi in [('min', 1, 64), ('max', 1, 64), ('drop', 1, 16),
                        ('rise', 1, 16), ('swap', 10, 100), ('calm', 1, 120)]:
        if type(value[key]) is not int or not lo <= value[key] <= hi:
            raise ValueError('invalid ' + key)
    for key in ('low', 'high'):
        if type(value[key]) not in (int, float) or not math.isfinite(value[key]):
            raise ValueError('invalid ' + key)
    if value['min'] > value['max'] or not 0 < value['low'] < value['high'] <= 20:
        raise ValueError('invalid bounds')
    return dict(value)


def measure():
    try:
        cores = os.cpu_count()
        load = os.getloadavg()[1] / cores
        entries = {}
        for line in Path('/proc/meminfo').read_text().splitlines():
            parts = line.split()
            if parts and parts[0] in ('SwapTotal:', 'SwapFree:'):
                if len(parts) != 3 or parts[2] != 'kB':
                    return None
                entries[parts[0]] = int(parts[1])
        total, free = entries['SwapTotal:'], entries['SwapFree:']
        if not math.isfinite(load) or load < 0 or total < 0 or not 0 <= free <= total:
            return None
        return load, 100 * (total - free) / total if total else 0
    except (OSError, ValueError, KeyError, TypeError, ZeroDivisionError, IndexError):
        return None


def read_limit():
    try:
        value = read_kanban().get('max_in_progress')
    except OSError:
        return None
    return value if type(value) is int and value >= 1 else None


def read_spawn():
    """The per-board cap when it is a positive number; None when unset or blocked: never ours to change."""
    try:
        value = read_kanban().get('max_spawn')
    except OSError:
        return None
    return value if type(value) is int and value >= 1 else None


def read_record():
    try:
        value = json.loads(record_path().read_text(encoding='utf-8'))
    except FileNotFoundError:
        return {'settings': dict(DEFAULTS), 'state': {}}
    except ValueError as exc:
        raise OSError('record unreadable') from exc
    try:
        if not isinstance(value, dict) or set(value) != {'settings', 'state'} or not isinstance(value['state'], dict):
            raise ValueError('invalid record')
        validate_settings(value['settings'])
    except (ValueError, TypeError, KeyError) as exc:
        raise OSError('record unreadable') from exc
    if not enabled():
        value['settings']['active'] = False
    return value


def write_record(record):
    write(record_path(), record)


def decide(settings, state, limit, measurement, now):
    settings = validate_settings(settings)
    state = dict(state)
    pending = state.get('pending') or []
    if limit != state.get('limit') and limit not in pending:
        settings['max'] = min(limit, 64)
        settings['min'] = min(settings['min'], settings['max'])
    previous_at = state.get('at')
    if len(pending) == 2 and limit == pending[1] and state.get('limit') == pending[0]:
        if pending[1] < pending[0]:
            state['last_drop'] = previous_at
        state['changed'] = {'at': previous_at, 'before': pending[0], 'after': pending[1], 'reason': state.get('reason')}
    calm = state.get('calm_since')
    last_drop = state.get('last_drop')
    target = limit
    if not settings['active']:
        target = settings['max']
        calm = None
        reason = f'Auto is not in use: the limit stays at {target}.'
    elif measurement is None:
        calm = None
        reason = f'The load cannot be read: the limit stays at {limit}.'
    else:
        load, swap = measurement
        target = max(settings['min'], min(settings['max'], limit))
        if target != limit:
            calm = None
            reason = f'The limit is kept between {settings["min"]} and {settings["max"]}.'
        elif load > settings['high'] or swap > settings['swap']:
            calm = None
            cause = (f'The load is {load:.2f} per processor, above {settings["high"]:g}' if load > settings['high']
                     else f'Swap is at {swap:.0f} %, above {settings["swap"]} %')
            if limit <= settings['min']:
                reason = cause + '; already at the minimum.'
            elif last_drop is not None and now - last_drop < DROP_EVERY:
                reason = cause + '; the next drop waits five minutes.'
            else:
                target = max(settings['min'], limit - settings['drop'])
                last_drop = now
                reason = cause + '; the limit goes down.'
        elif load < settings['low']:
            if calm is None or previous_at is None or now - previous_at > 180 or now < previous_at:
                calm = now
            elapsed = max(0, now - calm)
            if limit >= settings['max']:
                reason = 'At the chosen maximum.'
            elif elapsed >= settings['calm'] * 60:
                target = min(settings['max'], limit + settings['rise'])
                calm = now
                reason = f'Calm for {int(elapsed // 60)} min; the limit goes up.'
            else:
                reason = f'Calm for {int(elapsed // 60)} min; it goes up after {settings["calm"]} min.'
        else:
            calm = None
            reason = 'Normal load: nothing to change.'
    state.update(limit=target, pending=None, at=now, last_drop=last_drop, calm_since=calm,
                 load=measurement[0] if measurement is not None else None,
                 swap=measurement[1] if measurement is not None else None, reason=reason)
    if target != limit:
        state['changed'] = {'at': now, 'before': limit, 'after': target, 'reason': reason}
    else:
        state.setdefault('changed', None)
    return settings, target, state


def patch_limit(old, new, spawn=None):
    """Write the limit, and with it the per-board cap when one is set: a lower cap would hold a rise back."""
    values, expected = {'max_in_progress': new}, {'max_in_progress': old}
    if spawn is not None:
        values['max_spawn'], expected['max_spawn'] = new, spawn
    if not write_kanban(values, expected):
        raise OSError('the limit was changed meanwhile')


def _pass(apply):
    record, old = read_record(), read_limit()
    if old is None:
        print('kanban.max_in_progress cannot be read: nothing changed.', file=sys.stderr)
        return 1
    settings, target, state = decide(record['settings'], record['state'], old, measure(), time.time())
    if not apply:
        print(f'limit {old} -> {target}: {state["reason"]}')
        return 0
    spawn = read_spawn()
    if target != old or (settings['active'] and spawn not in (None, target)):
        pending = dict(state, limit=old, pending=[old, target] if target != old else None)
        # The last successful change is not published until the config write succeeds.
        pending['changed'] = record['state'].get('changed')
        pending['last_drop'] = record['state'].get('last_drop')
        write_record({'settings': settings, 'state': pending})
        patch_limit(old, target, spawn)
    write_record({'settings': settings, 'state': state})
    if target != old:
        print(f'limit {old} -> {target}: {state["reason"]}')
    return 0


def run(apply=False):
    if not enabled():
        if not apply:
            print('Auto is off: set queue.auto in pilotage.yaml.')
        return 0
    try:
        if not apply:
            return _pass(False)
        with lock(record_path()):
            return _pass(True)
    except (OSError, ValueError, TypeError) as exc:
        print(f'Nothing changed: {exc}', file=sys.stderr)
        return 1


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    return run(parser.parse_args(argv).apply)


if __name__ == '__main__':
    live_hermes()
    sys.exit(main())
