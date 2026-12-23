"""The number of Kanban slots, when no controller plugin is named: a fixed number, or blocked.

Same answers as the slots controller contract (docs/configuration.md). Blocked is `kanban.max_spawn: 0`: Hermes reads
`max_in_progress: 0` as « not set ». The value to give back is kept in the plugin's own data folder.
"""
import contextlib
import fcntl
import hashlib
import json
import os
import tempfile
import time

from pilotage_config import state_dir


class Refused(Exception):
    """A contract error code: changed, invalid or failed."""


def _path():
    return state_dir() / 'slots.json'


@contextlib.contextmanager
def _lock():
    path = _path()
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(str(path) + '.lock', 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def _read():
    """What to give back on resume, or None: not blocked from here."""
    try:
        value = json.loads(_path().read_text(encoding='utf-8'))
        previous, since = value['max_spawn'], value['since']
        if (previous is None or type(previous) is int and previous > 0) and type(since) in (int, float):
            return {'max_spawn': previous, 'since': since}
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def _write(value):
    path = _path()
    fd, name = tempfile.mkstemp(prefix=path.name + '.', dir=path.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            json.dump(value, stream)
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def write_config(values):
    """Set or unset (None) `kanban.*` keys in Hermes's config, through its own writer and guards."""
    from hermes_cli.config import atomic_config_replace, get_config_path, is_managed, user_config_edit
    from hermes_cli.config_store import check_key_write_locks
    path = get_config_path()
    if is_managed():
        raise ValueError('Hermes configuration is managed and cannot be edited.')
    with user_config_edit(path) as doc:
        kanban = doc.get('kanban', {})
        if not isinstance(kanban, dict):
            raise ValueError('Hermes kanban configuration is not a mapping.')
        check_key_write_locks(path.parent, sets=[f'kanban.{k}' for k, v in values.items() if v is not None],
                              unsets=[f'kanban.{k}' for k, v in values.items() if v is None])
        for key, value in values.items():
            if value is None:
                kanban.pop(key, None)
            else:
                kanban[key] = value
        doc['kanban'] = kanban
        atomic_config_replace(path, doc)


def status(limit, running):
    """`limit`: pilotage_queue.settings()[0]; `running`: running cards on every board."""
    blocked, held = limit.get('max_spawn') == 0, _read()
    since = held['since'] if blocked and held else None
    seen = json.dumps([limit['max'], limit.get('max_spawn'), since])
    return {'mode': 'blocked' if blocked else 'fixed', 'limit': limit['max'], 'running': running, 'auto': None, 'reading': None,
            'block': {'since': since, 'phase': 'held', 'restart': None, 'error': None, 'restarted_at': None,
                      'before': {'mode': 'fixed', 'limit': limit['max']}} if blocked else None,
            'targets': [], 'revision': hashlib.sha256(seen.encode()).hexdigest()[:16]}


def _apply(params, action, limit):
    held, blocked = _read(), limit.get('max_spawn') == 0
    if action == 'resume' and not params:
        if blocked:
            write_config({'max_spawn': held['max_spawn'] if held else limit['max']})  # set by hand: nothing to give back but the limit
        _path().unlink(missing_ok=True)
    elif action == 'set' and set(params) == {'mode', 'count'} and params['mode'] == 'fixed':
        count = params['count']
        if type(count) is not int or not 1 <= count <= 64:
            raise Refused('invalid')
        capped = (held is None or held['max_spawn']) if blocked else limit.get('max_spawn') is not None
        write_config({'max_in_progress': count, 'max_spawn': count if capped else None})
        _path().unlink(missing_ok=True)
    elif action == 'set' and params == {'mode': 'blocked', 'restart': None}:
        if not blocked:
            _write({'max_spawn': limit.get('max_spawn'), 'since': time.time()})
            try:
                write_config({'max_spawn': 0})
            except Exception:
                _path().unlink(missing_ok=True)
                raise
    else:
        raise Refused('invalid')


def change(params, settings, count):
    """One request of the page. `settings` and `count` read Hermes again, so the answer shows what was written."""
    error = None
    with _lock():
        limit = settings()
        try:
            params = dict(params)
            action, revision = params.pop('action', None), params.pop('revision', None)
            if not isinstance(revision, str):
                raise Refused('invalid')
            if revision != status(limit, None)['revision']:
                raise Refused('changed')
            _apply(params, action, limit)
        except Refused as exc:
            error = str(exc)
        except Exception:
            # Managed or locked configuration, or a write that failed: nothing changed.
            error = 'failed'
        answer = {'ok': error is None, 'status': status(settings(), count())}
    return answer if error is None else {**answer, 'error': error}
