"""One setting for the number of Kanban desks: fixed, automatic or blocked.

pilotage_load.py keeps the automatic mode, pilotage_restart.py the block and the restart; this file only joins them for the
page. Blocked is `kanban.max_spawn: 0`: Hermes reads `max_in_progress: 0` as « not set ».
Locks are always taken in this order: pilotage_load's record, then pilotage_restart's.
"""
import contextlib
import copy
import hashlib
import json
import sys
import threading
import time

import pilotage_load as load
import pilotage_restart as restart
from pilotage_store import lock, write_kanban

BOUNDS = ('min', 'max')


class Refused(Exception):
    """An error code of the page: changed, restarting, invalid or failed."""


@contextlib.contextmanager
def _records():
    with lock(load.record_path()), lock(restart.record_path()):
        yield load.read_record(), restart.read_record()


def _revision(auto, window, limit):
    settings, active, blocked = auto['settings'], window['active'] or {}, limit.get('max_spawn') == 0
    seen = [settings, blocked, None if settings['active'] else limit['max'],
            [active.get(key) for key in ('since', 'target', 'resume', 'error', 'restarted_at')] if blocked else None]
    return hashlib.sha256(json.dumps(seen, sort_keys=True).encode()).hexdigest()[:16]


def _auto(record):
    """The automatic settings in use, or the ones to offer: a fixed number keeps the last bounds aside."""
    settings = {key: value for key, value in record['settings'].items() if key != 'active'}
    return settings if record['settings']['active'] else {**settings, **(record['state'].get('auto') or {})}


def _status(auto, window, limit, running):
    mode, blocked = 'auto' if auto['settings']['active'] else 'fixed', limit.get('max_spawn') == 0
    active, state, block, offered = window['active'] or {}, auto['state'], None, load.enabled()
    if blocked:
        block = {'since': active.get('since'), 'phase': active.get('state', 'held'),
                 'restart': {'target': active['target'], 'resume': bool(active.get('resume', True))} if active.get('target') else None,
                 'error': active.get('error'), 'restarted_at': active.get('restarted_at'), 'before': {'mode': mode, 'limit': limit['max']}}
    return {'mode': 'blocked' if blocked else mode, 'limit': limit['max'], 'running': running, 'auto': _auto(auto) if offered else None,
            'reading': {key: state.get(key) for key in ('at', 'load', 'swap', 'changed')} if offered and state.get('at') else None,
            'block': block, 'targets': restart.targets(), 'revision': _revision(auto, window, limit)}


def status(limit, running):
    """`limit`: pilotage_queue.settings()[0]; `running`: running cards on every board."""
    try:
        auto = load.read_record()
    except OSError:
        auto = {'settings': dict(load.DEFAULTS), 'state': {}}
    try:
        window = restart.read_record()
    except OSError:
        window = {'active': None}
    return _status(auto, window, limit, running)


def _parse(params):
    """The requested setting, or Refused('invalid')."""
    mode, keys = params.get('mode'), set(params) - {'mode'}
    if mode == 'fixed' and keys == {'count'} and type(params['count']) is int and 1 <= params['count'] <= 64:
        return mode, params['count']
    if mode == 'auto' and load.enabled() and keys == {'auto'} and isinstance(params['auto'], dict) and 'active' not in params['auto']:
        try:
            return mode, load.validate_settings({**params['auto'], 'active': True})
        except (ValueError, TypeError):
            raise Refused('invalid')
    if mode == 'blocked' and keys == {'restart'}:
        plan = params['restart']
        if plan is None:
            return mode, None
        if isinstance(plan, dict) and set(plan) == {'target', 'resume'} and plan['target'] in restart.targets() and type(plan['resume']) is bool:
            return mode, (plan['target'], plan['resume'])
    raise Refused('invalid')


def _apply(auto, window, limit, mode, value):
    """Fixed or automatic: written at once, and it lifts a block. Answers with the owner's card to put away."""
    now, spawn, active = limit['max'], limit.get('max_spawn'), window['active']
    before, settings = copy.deepcopy(auto), auto['settings']
    state = dict(auto['state'], limit=now, pending=None)
    if mode == 'fixed':
        if settings['active'] or not state.get('auto'):
            state['auto'] = {key: settings[key] for key in BOUNDS}
        settings, target = {**settings, 'active': False, 'max': value, 'min': min(settings['min'], value)}, value
        state['limit'] = value
    elif now is None:
        raise Refused('failed')
    else:
        state.pop('calm_since', None)
        settings, target, state = load.decide(value, state, now, load.measure(), time.time())
    capped = (active is None or active['previous'] is not None) if spawn == 0 else spawn is not None
    load.write_record({'settings': settings, 'state': state})
    try:
        write_kanban({'max_in_progress': target, 'max_spawn': target if capped else None})
    except OSError:
        load.write_record(before)
        raise
    if active:
        window['last'] = {'target': active['target'], 'outcome': 'resumed', 'at': time.time(), 'text': restart.text_for(None, 'resumed', 0)}
        window['active'] = None
        restart.write_record(window)
        return active.get('card')
    return None


def _resume(window, limit):
    active = window['active']
    if active is None:
        # Set by hand: nothing to give back but the limit.
        if limit.get('max_spawn') == 0 and not restart.set_spawn(0, limit['max']):
            raise Refused('changed')
        return None
    restart._finish(window, 'resumed', time.time())
    return active.get('card')


def _change(params, limit):
    params = dict(params)
    action, revision = params.pop('action', None), params.pop('revision', None)
    if not isinstance(revision, str) or action not in ('set', 'resume') or action == 'resume' and params:
        raise Refused('invalid')
    with _records() as (auto, window):
        limit = limit()
        if revision != _revision(auto, window, limit):
            raise Refused('changed')
        if window['active'] and window['active']['state'] == 'restarting':
            raise Refused('restarting')
        if action == 'resume':
            return _resume(window, limit)
        mode, value = _parse(params)
        if mode == 'blocked':
            restart.hold(window, value, limit['max'])
            return None
        return _apply(auto, window, limit, mode, value)


def change(params, settings, count):
    """One request of the page. `settings` and `count` read Hermes again, so the answer shows what was written."""
    error = card = None
    try:
        card = _change(params, settings)
    except Refused as exc:
        error = str(exc)
    except restart.Conflict:
        error = 'restarting'
    except restart.ERRORS as exc:
        print(f'Pilotage: the desks were not changed: {exc}', file=sys.stderr)
        error = 'failed'
    if card:
        threading.Thread(target=restart.drop_card, args=(card,), daemon=True).start()  # a Hermes command: too slow for the page
    answer = {'ok': error is None, 'status': status(settings(), count())}
    return answer if error is None else {**answer, 'error': error}
