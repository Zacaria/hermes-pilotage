"""Best-effort recording of question and approval metadata, never their content."""
import argparse
import importlib.util
import queue
import sqlite3
import threading
import time
from pathlib import Path


def _config_module():
    # Loaded by path: this file runs as a package member, from the dashboard folder or on its own.
    spec = importlib.util.spec_from_file_location('pilotage_events_config', Path(__file__).with_name('pilotage_config.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_paths = _config_module()


def connect(home=None):
    path = _paths.database('events', home)
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=0.1)
    db.execute('PRAGMA journal_mode=WAL')
    db.execute('PRAGMA busy_timeout=100')
    db.executescript('''CREATE TABLE IF NOT EXISTS waits(request_id TEXT PRIMARY KEY, kind TEXT, session_id TEXT, requested_at REAL, resolved_at REAL, outcome TEXT, platform TEXT);
CREATE TABLE IF NOT EXISTS approvals(ts REAL, session_id TEXT, pattern_key TEXT, description TEXT, choice TEXT);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);''')
    return db


class EventRecorder:
    def __init__(self, home=None):
        self.home = home
        self.queue = queue.Queue(maxsize=4096)
        self.thread = threading.Thread(target=self._worker, daemon=True, name='pilotage-events')
        self.thread.start()
        self._enqueue('start', {})

    def _enqueue(self, kind, payload):
        try:
            self.queue.put_nowait((kind, payload))
        except Exception:  # noqa: BLE001, S110 (recording an event must never disturb Hermes)
            pass

    def request(self, **kw):
        self._enqueue('request', {k: kw.get(k) for k in ('request_id', 'kind', 'session_id', 'platform')})

    def resolve(self, **kw):
        self._enqueue('resolve', {k: kw.get(k) for k in ('request_id', 'outcome')})

    def approval(self, **kw):
        self._enqueue('approval', {k: kw.get(k) for k in ('session_id', 'pattern_key', 'description', 'choice')})

    def flush(self):
        self.queue.join()

    def close(self):
        self._enqueue('stop', {})
        self.thread.join(timeout=5)  # the last events of a session are written before it ends

    def _worker(self):
        db = path = None
        while True:
            kind, p = self.queue.get()
            try:
                if kind == 'stop':
                    break
                now = time.time()
                # The sharing setting can change while this process runs: follow its database.
                current = _paths.database('events', self.home)
                if db is None or current != path:
                    if db:
                        db.close()
                        db = None
                    db, path = connect(self.home), current
                    db.execute("INSERT OR IGNORE INTO meta VALUES ('recorded_since',?)", (str(now),))
                if kind == 'request' and p.get('request_id'):
                    db.execute('INSERT OR IGNORE INTO waits(request_id,kind,session_id,requested_at,platform) VALUES (?,?,?,?,?)', (p['request_id'], p.get('kind'), p.get('session_id'), now, p.get('platform')))
                elif kind == 'resolve' and p.get('request_id'):
                    db.execute('UPDATE waits SET resolved_at=?,outcome=? WHERE request_id=? AND resolved_at IS NULL', (now, p.get('outcome'), p['request_id']))
                elif kind == 'approval' and p.get('choice'):
                    db.execute('INSERT INTO approvals VALUES (?,?,?,?,?)', (now, p.get('session_id'), p.get('pattern_key'), str(p.get('description') or '')[:120], p.get('choice')))
                db.commit()
            except Exception:  # noqa: BLE001 (the recording thread must survive any event)
                if db:
                    try:
                        db.rollback()
                    except Exception:  # noqa: BLE001, S110 (the recording thread must survive any event)
                        pass
            finally:
                self.queue.task_done()
        if db:
            db.close()


def import_events(source, home=None):
    """Import a read-only database, preserving existing events and earliest coverage."""
    with sqlite3.connect(Path(source).resolve().as_uri() + '?mode=ro', uri=True) as src, connect(home) as dst:
        tables = {r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        times = [time.time()]
        if 'meta' in tables:
            row = src.execute("SELECT value FROM meta WHERE key='recorded_since'").fetchone()
            if row and row[0] is not None:
                times.append(float(row[0]))
        if 'waits' in tables:
            cols = {r[1] for r in src.execute('PRAGMA table_info(waits)')}
            platform = 'platform' if 'platform' in cols else 'NULL'
            for row in src.execute(f'SELECT request_id,kind,session_id,requested_at,resolved_at,outcome,{platform} FROM waits'):
                dst.execute('INSERT OR IGNORE INTO waits VALUES (?,?,?,?,?,?,?)', row)
            row = src.execute('SELECT min(requested_at) FROM waits').fetchone()
            if row[0] is not None:
                times.append(row[0])
        if 'approvals' in tables:
            for row in src.execute('SELECT ts,session_id,pattern_key,description,choice FROM approvals'):
                dst.execute('INSERT INTO approvals SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM approvals WHERE ts IS ? AND session_id IS ? AND pattern_key IS ? AND description IS ? AND choice IS ?)', (*row, *row))
            row = src.execute('SELECT min(ts) FROM approvals').fetchone()
            if row[0] is not None:
                times.append(row[0])
        if 'calls' in tables and 'ts' in {r[1] for r in src.execute('PRAGMA table_info(calls)')}:
            row = src.execute('SELECT min(ts) FROM calls').fetchone()
            if row[0] is not None:
                times.append(row[0])
        for table, field in (('waits', 'requested_at'), ('approvals', 'ts')):
            row = dst.execute(f'SELECT min({field}) FROM {table}').fetchone()
            if row[0] is not None:
                times.append(row[0])
        row = dst.execute("SELECT value FROM meta WHERE key='recorded_since'").fetchone()
        if row and row[0] is not None:
            times.append(float(row[0]))
        dst.execute("INSERT OR REPLACE INTO meta VALUES ('recorded_since',?)", (str(min(times)),))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['import'])
    parser.add_argument('source')
    args = parser.parse_args()
    import_events(args.source)
