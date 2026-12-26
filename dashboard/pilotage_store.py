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


_write_kanban = None


def exec_api(command):
    os.execv(sys.executable, [sys.executable, str(Path(__file__).with_name('plugin_api.py')), command, *sys.argv[1:]])
