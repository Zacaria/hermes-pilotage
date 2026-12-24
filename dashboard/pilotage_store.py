"""Locked records and guarded edits to Hermes settings."""
import contextlib
import fcntl
import json
import os
import sys
import tempfile
from pathlib import Path


@contextlib.contextmanager
def lock(path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(str(path) + '.lock', 'a') as stream:
        fcntl.flock(stream, fcntl.LOCK_EX)
        yield


def write(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=path.name + '.', dir=path.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            json.dump(value, stream, ensure_ascii=False, allow_nan=False)
            stream.write('\n')
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def write_kanban(values, expected=None):
    """Set or unset (None) `kanban.*` keys in Hermes's config, through its own writer and guards. False, and nothing
    written, when a key no longer holds its `expected` value; OSError when Hermes refuses."""
    try:
        return _write_kanban(values, expected or {})
    except Exception as exc:
        raise OSError(f'Hermes refused the change: {exc}') from exc


def _write_kanban(values, expected):
    from hermes_cli.config import atomic_config_replace, get_config_path, is_managed, user_config_edit
    from hermes_cli.config_store import check_key_write_locks
    path = get_config_path()
    if is_managed():
        raise ValueError('its configuration is managed')
    with user_config_edit(path) as doc:
        kanban = doc.get('kanban', {})
        if not isinstance(kanban, dict):
            raise ValueError('its kanban configuration is not a mapping')
        if any(kanban.get(key) != value for key, value in expected.items()):
            return False
        check_key_write_locks(path.parent, sets=[f'kanban.{k}' for k, v in values.items() if v is not None],
                              unsets=[f'kanban.{k}' for k, v in values.items() if v is None])
        for key, value in values.items():
            if value is None:
                kanban.pop(key, None)
            else:
                kanban[key] = value
        doc['kanban'] = kanban
        atomic_config_replace(path, doc)
    return True


def live_hermes():
    """For a script run on its own: Hermes's virtual environment alone misses some modules of the live version."""
    import hermes_constants
    sys.path.insert(0, str(Path(hermes_constants.__file__).resolve().parent))
