"""Cross-process state locking and atomic reads, without Hermes."""
import json
import multiprocessing
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import pilotage_lock
import pilotage_store


def increment(path, count):
    path = Path(path)
    for _ in range(count):
        with pilotage_store.lock(path):
            value = json.loads(pilotage_lock.read_text(path))
            pilotage_store.write(path, {'count': value['count'] + 1})


def read_until_done(path, done):
    path = Path(path)
    while not done.is_set():
        assert isinstance(json.loads(pilotage_lock.read_text(path))['count'], int)


def test_concurrent_updates_and_unlocked_reader(tmp_path):
    path = tmp_path / 'state.json'
    pilotage_store.write(path, {'count': 0})
    ctx = multiprocessing.get_context('spawn')
    done = ctx.Event()
    reader = ctx.Process(target=read_until_done, args=(str(path), done))
    workers = [ctx.Process(target=increment, args=(str(path), 80)) for _ in range(4)]
    reader.start()
    for worker in workers:
        worker.start()
    for worker in workers:
        worker.join(60)
    done.set()
    reader.join(60)
    for process in [*workers, reader]:
        if process.is_alive():
            process.terminate()
            process.join()
        assert process.exitcode == 0
    assert json.loads(pilotage_lock.read_text(path)) == {'count': 320}


def test_retry_only_on_windows(monkeypatch):
    from types import SimpleNamespace
    calls = []
    def operation():
        calls.append(None)
        if len(calls) < 3:
            raise PermissionError('busy')
        return 'ok'
    monkeypatch.setattr(pilotage_lock, 'os', SimpleNamespace(name='nt'))
    monkeypatch.setattr(pilotage_lock.time, 'sleep', lambda delay: None)
    assert pilotage_lock._retry(operation) == 'ok'
    assert len(calls) == 3
    calls.clear()
    monkeypatch.setattr(pilotage_lock, 'os', SimpleNamespace(name='posix'))
    with pytest.raises(PermissionError):
        pilotage_lock._retry(operation)
    assert len(calls) == 1


def test_nonblocking_lock_raises(tmp_path):
    path = tmp_path / 'lock'
    with (path.open('a+') as first, path.open('a+') as second, pilotage_lock.locked(first),
          pytest.raises(BlockingIOError), pilotage_lock.locked(second, nonblocking=True)):
        pass
