import sqlite3
import time
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from hermes_cli import kanban_db as kb
from hermes_cli import projects_db
from test_indicators import HOUR, events, finished_card, load_api, store


def test_historical_overlap_tokens_and_dst(home, tmp_path, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    t = lambda d, h=0: datetime(2026, 3, d, h, tzinfo=zone).timestamp()
    now = t(30, 12)
    kb.init_db(board='default')
    repo = tmp_path / 'example'
    repo.mkdir()
    with projects_db.connect_closing() as conn:
        pid = projects_db.create_project(conn, name='Example', slug='example', primary_path=str(repo))
    finished_card('Delivery', t(29, 10), t(29, 11), project_id=pid)
    store(home, [
        {'id': 'cross', 'source': 'subagent', 'start': t(28, 23), 'end': t(29, 2), 'cwd': str(repo)},
        {'id': 'chat', 'source': 'desktop', 'start': t(29, 3), 'end': t(29, 5), 'cwd': str(repo)},
        {'id': 'later', 'source': 'desktop', 'start': t(30, 1), 'end': t(30, 3)},
    ], [
        ('chat', 'user', 'Build a thing', t(29, 3), None),
        ('chat', 'assistant', 'done', t(29, 4), None),
        ('chat', 'user', 'No, wrong', t(29, 4) + 600, None),
        ('chat', 'assistant', 'done', t(29, 5), None),
    ], [
        ('chat', 'model', '', 100, 20, 30, 50, t(29, 3), t(29, 5)),
        ('later', 'model', '', 500, 0, 0, 0, t(30, 1), t(30, 3)),
    ])
    events(home, t(28), waits=[('a', 'other', t(29, 6), t(29, 7))],
           approvals=[(t(29, 6), 'once'), (t(30, 6), 'once')])
    import pilotage_indicators as pi
    data = pi.calculate(api, now=now, start_date='2026-03-29', end_date='2026-03-29')
    assert data['end'] - data['start'] == 23 * HOUR
    assert data['window']['deliveries'] == 1
    assert data['window']['tokens_per_card'] == 200
    assert data['daily'][0]['tokens_per_card'] == 200
    assert data['window']['requests'] == 1
    assert data['window']['correction_pct'] == 100
    assert data['window']['relaunch_s'] == 600
    assert data['window']['blocked_s'] == HOUR
    assert data['window']['approvals'] == 1
    assert data['window']['parallelism'] == 1
    assert data['projects'][0]['slug'] == 'example'
    assert [c['title'] for c in data['cards']] == ['Delivery']


def test_usage_crossing_end_is_not_reported_as_exact(home, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    t = lambda d, h=0: datetime(2026, 3, d, h, tzinfo=zone).timestamp()
    kb.init_db(board='default')
    finished_card('Delivery', t(29, 8), t(29, 9))
    store(home, [{'id': 'chat', 'source': 'desktop', 'start': t(29, 10), 'end': t(30, 2)}], usage=[
        ('chat', 'model', '', 100, 0, 0, 0, t(29, 10), t(30, 2)),
    ])
    import pilotage_indicators as pi
    data = pi.calculate(api, now=t(30, 12), start_date='2026-03-29', end_date='2026-03-29')
    assert data['window']['tokens_per_card'] is None
    assert data['daily'][0]['tokens_per_card'] is None


def test_previous_period_usage_crossing_boundary_is_unavailable(home, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    t = lambda d, h=0: datetime(2026, 3, d, h, tzinfo=zone).timestamp()
    kb.init_db(board='default')
    finished_card('Previous delivery', t(28, 8), t(28, 9))
    store(home, [{'id': 'chat', 'source': 'desktop', 'start': t(28, 10), 'end': t(29, 2)}], usage=[
        ('chat', 'model', '', 100, 0, 0, 0, t(28, 10), t(29, 2)),
    ])
    import pilotage_indicators as pi
    data = pi.calculate(api, now=t(30, 12), start_date='2026-03-29', end_date='2026-03-29')
    assert data['previous']['deliveries'] == 1
    assert data['previous']['tokens_per_card'] is None


def test_fall_dst_day_has_25_hours(home, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    kb.init_db(board='default')
    import pilotage_indicators as pi
    now = datetime(2026, 10, 26, 12, tzinfo=zone).timestamp()
    data = pi.calculate(api, now=now, start_date='2026-10-25', end_date='2026-10-25')
    assert data['end'] - data['start'] == 25 * HOUR
    assert data['daily'][0]['day'] == '2026-10-25'


def test_project_with_only_boundary_overlapping_work_is_present(home, tmp_path, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    t = lambda d, h=0: datetime(2026, 3, d, h, tzinfo=zone).timestamp()
    kb.init_db(board='default')
    repo = tmp_path / 'example'
    repo.mkdir()
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Example', slug='example', primary_path=str(repo))
    store(home, [{'id': 'cross', 'source': 'subagent', 'start': t(28, 23), 'end': t(29, 2), 'cwd': str(repo)}])
    import pilotage_indicators as pi
    data = pi.calculate(api, now=t(30, 12), start_date='2026-03-29', end_date='2026-03-29')
    assert [(p['slug'], p['parallelism']) for p in data['projects']] == [('example', 1)]


def test_extreme_date_ranges_are_rejected_without_starting_child(home, monkeypatch):
    api = load_api()
    import pilotage_indicators as pi
    monkeypatch.setattr(pi, 'start_child', lambda *args: pytest.fail('must not start'))
    app = FastAPI()
    app.include_router(api.dashboard_backend.build_router(None))
    client = TestClient(app)
    for query in ('start_date=0001-01-01&end_date=0001-01-01',
                  'start_date=0001-01-01&end_date=2020-01-01'):
        assert client.get('/indicators?' + query).status_code == 422


def test_card_work_includes_runs_before_the_previous_period(home, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    t = lambda d, h=0: datetime(2026, 3, d, h, tzinfo=zone).timestamp()
    kb.init_db(board='default')
    tid = finished_card('Delivery', t(29, 8), t(29, 9))
    from hermes_cli import kanban_db_connect as kbc
    with kbc.connect_closing(board='default') as conn:
        conn.execute("INSERT INTO task_runs(task_id, profile, status, outcome, started_at, ended_at) VALUES (?,'default','done','completed',?,?)", (tid, t(20, 8), t(20, 9)))
    import pilotage_indicators as pi
    data = pi.calculate(api, now=t(30, 12), start_date='2026-03-29', end_date='2026-03-29')
    assert data['cards'][0]['runs'] == 2


def test_old_card_runs_do_not_expand_message_extraction(home, monkeypatch):
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    t = lambda d, h=0: datetime(2026, 3, d, h, tzinfo=zone).timestamp()
    kb.init_db(board='default')
    tid = finished_card('Delivery', t(29, 8), t(29, 9))
    from hermes_cli import kanban_db_connect as kbc
    with kbc.connect_closing(board='default') as conn:
        conn.execute("INSERT INTO task_runs(task_id, profile, status, outcome, started_at, ended_at) VALUES (?,'default','done','completed',?,?)", (tid, t(20, 8), t(20, 9)))
    store(home, [
        {'id': 'old', 'source': 'desktop', 'start': t(20, 10), 'end': t(20, 11)},
        {'id': 'overlap', 'source': 'desktop', 'start': t(25, 1), 'end': t(29, 4)},
        {'id': 'card', 'source': 'kanban', 'start': t(20, 8), 'end': t(20, 9), 'title': 'Delivery'},
    ], [
        ('old', 'user', 'Old request', t(20, 1), None),
        ('overlap', 'user', 'Current request', t(29, 1), None),
        ('overlap', 'assistant', 'done', t(29, 2), None),
    ], [('card', 'model', '', 100, 0, 0, 0, t(20, 8), t(20, 9))])
    events(home, t(27))
    import pilotage_indicators as pi
    extracted = []
    original = pi.extract_turns
    def record(db, sid):
        extracted.append(sid)
        return original(db, sid)
    monkeypatch.setattr(pi, 'extract_turns', record)
    data = pi.calculate(api, now=t(30, 12), start_date='2026-03-29', end_date='2026-03-29')
    assert extracted == ['overlap']
    assert data['window']['requests'] == 1
    assert data['cards'][0]['runs'] == 2
    assert data['cards'][0]['tokens'] == 100


def test_extract_turns_separates_large_non_user_content_and_preserves_order(home):
    load_api()
    import pilotage_indicators as pi
    db = sqlite3.connect(':memory:')
    db.execute('CREATE TABLE messages(id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, content TEXT, timestamp REAL, tool_name TEXT)')
    db.executemany('INSERT INTO messages VALUES (?,?,?,?,?,?)', [
        (1, 's', 'assistant', 'ignored', 1, None),
        (2, 's', 'user', 'Build', 2, None),
        (3, 's', 'tool', 'x' * 100000, 2, 'clarify'),
        (4, 's', 'assistant', 'x' * 100000, 3, None),
        (5, 's', 'user', 'No, wrong', 3, None),
        (6, 's', 'tool', 'x' * 100000, 4, 'other'),
        (7, 's', 'system', 'ignored', 5, None),
        (8, 'other', 'user', 'ignored', 1, None),
    ])
    queries = []
    db.set_trace_callback(queries.append)
    turns = pi.extract_turns(db, 's')
    assert turns == [
        {'started_at': 2, 'ended_at': 3, 'follow_up': 'new', 'asked': True},
        {'started_at': 3, 'ended_at': 4, 'follow_up': 'correction', 'asked': False},
    ]
    selects = [q.lower() for q in queries if q.lower().startswith('select')]
    assert len(selects) == 2
    assert any("role='user'" in q and 'content' in q for q in selects)
    assert any("'assistant'" in q and 'content' not in q for q in selects)
    assert db.in_transaction  # The extraction must not commit the caller's transaction.


def test_turn_cache_reuses_and_invalidates_by_activity(home):
    api = load_api()
    import pilotage_indicators as pi
    store(home, [{'id': 'chat', 'source': 'desktop', 'start': 1, 'end': 5}], [
        ('chat', 'user', 'Build', 1, None), ('chat', 'assistant', 'done', 3, None),
    ])
    row = {'id': 'chat', 'source': 'desktop', 'started_at': 1, 'ended_at': 5,
           'last_activity_at': 5, 'project': ''}
    path = home / 'state.db'
    with pi.turns_cache(home) as cache:
        first = pi.session_units(api, cache, path, [row], [], 10)
        with sqlite3.connect(path) as db:
            db.execute("INSERT INTO messages(session_id, role, content, timestamp) VALUES ('chat','assistant','later',4)")
        assert pi.session_units(api, cache, path, [row], [], 10) == first
        row['last_activity_at'] = 6
        updated = pi.session_units(api, cache, path, [row], [], 10)
    assert first[0]['end'] == 3
    assert updated[0]['end'] == 4


def test_real_child_caches_independent_historical_ranges(home):
    api = load_api()
    kb.init_db(board='default')
    zone = api.local_zone()
    stamp = lambda day: datetime(2025, 5, day, 12, tzinfo=zone).timestamp()
    finished_card('First day', stamp(1), stamp(1) + 60)
    finished_card('Second day', stamp(2), stamp(2) + 60)
    app = FastAPI()
    app.include_router(api.dashboard_backend.build_router(None))
    client = TestClient(app)

    def get(day):
        query = f'/indicators?start_date=2025-05-{day:02}&end_date=2025-05-{day:02}'
        for _ in range(120):
            response = client.get(query)
            assert response.status_code == 200
            data = response.json()
            if not data['warming']:
                assert not data['failed']
                return data
            time.sleep(.25)
        pytest.fail('calculation did not finish')

    first, second, again = get(1), get(2), get(1)
    assert [c['title'] for c in first['cards']] == ['First day']
    assert [c['title'] for c in second['cards']] == ['Second day']
    assert again['generated_at'] == first['generated_at']
    assert again['cards'] == first['cards']
