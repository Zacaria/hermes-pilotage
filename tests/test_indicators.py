import importlib.util
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_goal_values_validation(tmp_path):
    spec = importlib.util.spec_from_file_location('goals_config_test', ROOT / 'dashboard' / 'pilotage_config.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    path = tmp_path / 'pilotage.yaml'
    path.write_text('goals:\n  autonomy: null\n  parallelism: 2\n  correction: true\n  relaunch_minutes: -.inf\n  tokens_per_card: -1\n')
    config, warnings = mod._read(path)
    assert config['goals'] == {'without_owner': None, 'autonomy': None, 'correction': 10, 'parallelism': 2, 'relaunch_minutes': 2, 'tokens_per_card': None}
    assert set(warnings) == {'goals.correction: expected a number', 'goals.relaunch_minutes: expected a number', 'goals.tokens_per_card: expected a number'}


# --- figures, from a small installation counted by hand ---------------------------------------------
import sqlite3
import sys
import time

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc, projects_db

HOUR, DAY = 3600, 86400
NOW = 1_790_000_000


def load_api():
    for name in ('pilotage_config', 'pilotage_queue', 'pilotage_events', 'pilotage_indicators'):
        sys.modules.pop(name, None)
    spec = importlib.util.spec_from_file_location('indicators_test_api', ROOT / 'dashboard/plugin_api.py')
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


@pytest.fixture
def home(tmp_path, monkeypatch):
    home = tmp_path / '.hermes'
    home.mkdir()
    (home / 'config.yaml').write_text('{}')
    (home / 'pilotage.yaml').write_text('owner: {name: alex, authors: [alex]}\ngoals: {parallelism: 3, tokens_per_card: 100}\n')
    monkeypatch.setenv('HERMES_HOME', str(home))
    monkeypatch.setenv('PILOTAGE_CONFIG', str(home / 'pilotage.yaml'))
    for name in ('HERMES_KANBAN_DB', 'HERMES_KANBAN_HOME', 'HERMES_KANBAN_BOARD', 'PILOTAGE_DATA_DIR'):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(Path, 'home', lambda: tmp_path)
    monkeypatch.setenv('HOME', str(tmp_path))  # the calculation runs in a child process
    from agent import delegation_context
    fenced = delegation_context.kanban_path_is_fenced
    monkeypatch.setattr(delegation_context, 'kanban_path_is_fenced',
                        lambda path: False if path and Path(path).resolve().is_relative_to(home.resolve()) else fenced(path))
    return home


def store(home, sessions, messages=(), usage=()):
    """A session store with the columns the indicators read."""
    with sqlite3.connect(home / 'state.db') as db:
        db.executescript('''CREATE TABLE sessions(id TEXT PRIMARY KEY, source TEXT, parent_session_id TEXT, started_at REAL, ended_at REAL, last_activity_at REAL, title TEXT, cwd TEXT, git_repo_root TEXT);
CREATE TABLE messages(id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, content TEXT, timestamp REAL, tool_name TEXT);
CREATE TABLE session_model_usage(session_id TEXT, model TEXT, billing_provider TEXT, input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER, first_seen REAL, last_seen REAL);''')
        for s in sessions:
            row = dict({'parent': None, 'end': None, 'title': None, 'cwd': None}, **s)
            db.execute('INSERT INTO sessions VALUES (?,?,?,?,?,?,?,?,NULL)', (row['id'], row['source'], row['parent'], row['start'], row['end'], row['end'], row['title'], row['cwd']))
        db.executemany('INSERT INTO messages(session_id, role, content, timestamp, tool_name) VALUES (?,?,?,?,?)', messages)
        db.executemany('INSERT INTO session_model_usage VALUES (?,?,?,?,?,?,?,?,?)', usage)


def events(home, since, waits=(), approvals=()):
    import pilotage_events
    with pilotage_events.connect(home) as db:
        db.execute("INSERT INTO meta VALUES ('recorded_since', ?)", (str(since),))
        db.executemany("INSERT INTO waits VALUES (?,'approval',?,?,?,NULL,NULL)", waits)
        db.executemany("INSERT INTO approvals VALUES (?,'s','rule','Delete files',?)", approvals)


def finished_card(title, start, end, **kwargs):
    with kbc.connect_closing(board='default') as conn:
        tid = kb.create_task(conn, title=title, assignee='builder', **kwargs)
        kb.complete_task(conn, tid, summary='ok')
        conn.execute('DELETE FROM task_runs WHERE task_id=?', (tid,))
        conn.execute('UPDATE tasks SET created_at=?, completed_at=? WHERE id=?', (int(start), int(end), tid))
        conn.execute("INSERT INTO task_runs(task_id, profile, status, outcome, started_at, ended_at) VALUES (?,'default','done','completed',?,?)", (tid, int(start), int(end)))
    return tid


def test_every_figure_from_a_small_installation(home, tmp_path):
    api = load_api()
    kb.init_db(board='default')
    repo = tmp_path / 'recipes'
    repo.mkdir()
    with projects_db.connect_closing() as conn:
        pid = projects_db.create_project(conn, name='Recipe Box', slug='recipe-box', primary_path=str(repo))
    t0 = NOW - DAY
    store(home, [
        # A chat: one request (1 h of work), a correction 10 min later (1 h), then a new request (1 h).
        {'id': 'chat', 'source': 'desktop', 'start': t0, 'end': t0 + 5 * HOUR, 'cwd': str(repo)},
        # Its subagent works during the first hour: two agents at once.
        {'id': 'helper', 'source': 'subagent', 'start': t0, 'end': t0 + HOUR, 'parent': 'chat'},
        # A card's session, linked to its run by the title.
        {'id': 'work', 'source': 'kanban', 'start': t0 + 10 * HOUR + 5, 'end': t0 + 11 * HOUR + 5, 'title': 'Ship the search'},
        {'id': 'nightly', 'source': 'cron', 'start': t0 + 20 * HOUR, 'end': t0 + 21 * HOUR},
    ], [
        ('chat', 'user', 'Add a search field', t0, None),
        ('chat', 'assistant', 'done', t0 + HOUR, None),
        ('chat', 'user', 'No, at the top', t0 + HOUR + 600, None),
        ('chat', 'assistant', 'done', t0 + 2 * HOUR + 600, None),
        ('chat', 'user', 'Now write the documentation of the import screen', t0 + 3 * HOUR, None),
        ('chat', 'tool', 'which one?', t0 + 3 * HOUR + 60, 'clarify'),
        ('chat', 'assistant', 'done', t0 + 4 * HOUR, None),
    ], [
        ('chat', 'a-model', '', 100, 20, 30, 50, t0, t0 + HOUR),
        ('nightly', 'a-model', '', 200, 0, 0, 0, t0 + 20 * HOUR, t0 + 21 * HOUR),
        ('work', 'a-model', '', 100, 0, 0, 0, t0 + 10 * HOUR, t0 + 11 * HOUR),
        ('old', 'a-model', '', 7000, 0, 0, 0, t0 - 10 * DAY, t0 - 10 * DAY),
    ])
    events(home, NOW - 2 * DAY, waits=[
        ('a', 'work', t0 + 10 * HOUR, t0 + 10 * HOUR + 600),   # an agent works meanwhile: nothing is blocked
        ('b', 'other', t0 + 15 * HOUR, t0 + 15 * HOUR + 900),  # nobody works: 15 min blocked
    ], approvals=[(t0 + 1, 'once'), (t0 + 2, 'once'), (t0 + 3, 'always'), (t0 + 4, 'deny'), (t0 + 5, 'timeout')])
    finished_card('Ship the search', t0 + 10 * HOUR, t0 + 11 * HOUR, project_id=pid)
    commented = finished_card('Ship the filters', t0 + 12 * HOUR, t0 + 13 * HOUR, project_id=pid)
    with kbc.connect_closing(board='default') as conn:
        kb.add_comment(conn, commented, 'alex', 'Use the blue one')
        dropped = kb.create_task(conn, title='Try another font', assignee='builder')
        kb.archive_task(conn, dropped)
        conn.execute("UPDATE task_events SET created_at=? WHERE task_id=? AND kind='archived'", (int(t0 + HOUR), dropped))

    import pilotage_indicators as pi
    data = pi.calculate(api, 7, now=NOW)
    w = data['window']
    assert data['errors'] == []
    # 6 agent hours (3 requests, 1 subagent, 2 card runs) over the 5 hours when someone works.
    assert w['parallelism'] == 1.2
    assert (w['blocked_s'], w['waits']) == (900, 2)
    assert (w['relaunch_s'], w['relaunches']) == (600, 1)
    # Two requests that are not follow-ups of the same subject; one asked a question.
    assert (w['autonomy_pct'], w['requests']) == (50.0, 2)
    assert (w['correction_pct'], w['follow_ups']) == (50.0, 2)
    assert w['approvals'] == 3
    assert (data['approvals']['manual'], data['approvals']['denied'], data['approvals']['unanswered']) == (3, 1, 1)
    assert data['approvals']['rules'] == [{'label': 'Delete files', 'choice': 'once', 'count': 2, 'last': round(t0 + 2)}]
    assert (w['deliveries'], w['without_owner'], w['without_owner_pct']) == (2, 1, 50.0)
    assert (w['completed'], w['abandoned']) == (2, 1)
    assert w['tokens_per_card'] == 250          # 200 + 200 + 100 tokens over 2 deliveries, the older ones left out
    by_title = {c['title']: c for c in data['cards']}
    assert by_title['Ship the search']['tokens'] == 100 and by_title['Ship the search']['active_s'] == HOUR
    assert by_title['Ship the search']['without_owner'] is True and by_title['Ship the filters']['without_owner'] is False
    assert by_title['Try another font']['outcome'] == 'abandoned'
    project = next(p for p in data['projects'] if p['slug'] == 'recipe-box')
    assert (project['name'], project['deliveries'], project['requests'], project['correction_pct']) == ('Recipe Box', 2, 2, 50.0)
    assert (project['blocked_s'], project['approvals'], project['tokens_per_card']) == (None, None, None)
    # Questions were not recorded over the whole previous week: not measured, never 0.
    assert data['previous']['autonomy_pct'] is None and data['previous']['approvals'] is None and data['previous']['blocked_s'] is None


def test_daily_calendar_and_wider_read_preserves_periods(home, monkeypatch):
    from datetime import datetime, timedelta
    from zoneinfo import ZoneInfo
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    now = datetime(2026, 3, 30, 12, tzinfo=zone).timestamp()
    today = datetime.fromtimestamp(now, zone).replace(hour=0, minute=0, second=0, microsecond=0)
    kb.init_db(board='default')
    old = (today - timedelta(days=5)).timestamp() + HOUR
    yesterday = (today - timedelta(days=1)).timestamp() + HOUR
    finished_card('Old delivery', old, old + 300)
    finished_card('Yesterday delivery', yesterday, yesterday + 300)
    store(home, [{'id': 'old', 'source': 'desktop', 'start': old, 'end': old + 60}],
          [('old', 'user', 'Old request', old, None), ('old', 'assistant', 'done', old + 60, None)],
          [('old', 'a-model', '', 100, 0, 0, 0, old, old + 60)])
    events(home, yesterday, approvals=[(yesterday + 5, 'once')])
    import pilotage_indicators as pi
    data = pi.calculate(api, 1, now=now)
    series = data['daily']
    assert len(series) == 14
    assert [x['day'] for x in series] == [(today - timedelta(days=n)).date().isoformat() for n in reversed(range(14))]
    assert series[-2]['deliveries'] == 1 and series[-2]['approvals'] == 1
    assert series[-1]['deliveries'] == 0 and series[-1]['approvals'] == 0
    assert series[-3]['approvals'] is None and series[-3]['blocked_s'] is None
    assert series[-6]['tokens_per_card'] == 100
    assert data['window']['deliveries'] == 0 and data['window']['tokens_per_card'] is None
    assert data['previous']['deliveries'] == 1 and data['previous']['requests'] == 0
    assert all(c['title'] != 'Old delivery' for c in data['cards'])
    assert len(pi.calculate(api, 7, now=now)['daily']) == 14
    assert len(pi.calculate(api, 30, now=now)['daily']) == 30


def test_explicit_single_day_filters_cards_including_today(home, monkeypatch):
    from datetime import datetime
    from zoneinfo import ZoneInfo
    api = load_api()
    zone = ZoneInfo('Europe/Paris')
    monkeypatch.setattr(api, 'local_zone', lambda: zone)
    now = datetime(2026, 3, 30, 12, tzinfo=zone).timestamp()
    kb.init_db(board='default')
    yesterday = datetime(2026, 3, 29, 10, tzinfo=zone).timestamp()
    today = datetime(2026, 3, 30, 10, tzinfo=zone).timestamp()
    finished_card('Earlier delivery', yesterday, yesterday + 60)
    finished_card('Today delivery', today, today + 60)
    import pilotage_indicators as pi
    data = pi.calculate(api, 1, now=now, start_date='2026-03-30', end_date='2026-03-30')
    assert data['window']['deliveries'] == 1
    assert [c['title'] for c in data['cards']] == ['Today delivery']
    assert data['previous']['deliveries'] == 1
    empty = pi.calculate(api, 1, now=now, start_date='2026-03-28', end_date='2026-03-28')
    assert empty['window']['deliveries'] == 0
    assert empty['cards'] == []
    historical = pi.calculate(api, 1, now=now, start_date='2026-03-29', end_date='2026-03-29')
    assert historical['window']['deliveries'] == 1
    assert [c['title'] for c in historical['cards']] == ['Earlier delivery']


def test_cost_uses_the_api_price(home, monkeypatch):
    api = load_api()
    kb.init_db(board='default')
    from agent import usage_pricing
    from types import SimpleNamespace
    monkeypatch.setattr(usage_pricing, 'get_pricing_entry', lambda model, provider=None: SimpleNamespace(
        input_cost_per_million=2, output_cost_per_million=10, cache_read_cost_per_million=1, cache_write_cost_per_million=4) if model == 'gpt-x' and provider == 'openai' else None)
    t0 = NOW - DAY
    store(home, [{'id': 'work', 'source': 'kanban', 'start': t0 + 5, 'end': t0 + HOUR, 'title': 'Ship the search'}], usage=[
        ('work', 'gpt-x[1m]', 'a-subscription', 1_000_000, 100_000, 1_000_000, 250_000, t0 + 5, t0 + HOUR)])
    finished_card('Ship the search', t0, t0 + HOUR)
    finished_card('Ship the filters', t0 + 2 * HOUR, t0 + 3 * HOUR)
    import pilotage_indicators as pi
    data = pi.calculate(api, 7, now=NOW)
    assert next(c for c in data['cards'] if c['title'] == 'Ship the search')['cost_usd'] == 5  # 2 + 1 + 1 + 1
    assert data['window']['cost_per_card_usd'] == 2.5
    assert data['window']['autonomy_pct'] is None and data['recorded_since'] is None  # nothing recorded yet


def test_reading_sessions_leaves_the_cache_open_for_another_period(home, monkeypatch):
    api = load_api()
    kb.init_db(board='default')
    t0 = NOW - DAY
    store(home, [{'id': f's{i}', 'source': 'chat', 'start': t0 + i, 'end': t0 + 60 + i} for i in range(3)],
          messages=[(f's{i}', 'user', 'hello', t0 + i, None) for i in range(3)])
    import pilotage_indicators as pi
    extract, writes = pi.extract_turns, []

    def other_period_writes(db, session_id):
        with sqlite3.connect(pi.database('indicators'), timeout=0) as other:
            writes.append(other.execute("INSERT OR REPLACE INTO results VALUES (30, 1, '{}')").rowcount)
        other.close()
        return extract(db, session_id)

    monkeypatch.setattr(pi, 'extract_turns', other_period_writes)
    data = pi.calculate(api, 7, now=NOW)
    assert writes == [1, 1, 1] and data['errors'] == []


def test_fresh_installation_measures_nothing_without_error(home):
    api = load_api()
    kb.init_db(board='default')
    import pilotage_indicators as pi
    data = pi.calculate(api, 7, now=NOW)
    assert data['errors'] == [] and data['cards'] == [] and data['projects'] == []
    w = data['window']
    assert (w['deliveries'], w['completed']) == (0, 0)
    assert {k for k, v in w.items() if v is None} >= {'parallelism', 'blocked_s', 'relaunch_s', 'autonomy_pct', 'correction_pct', 'approvals', 'without_owner_pct', 'cost_per_card_usd', 'tokens_per_card'}


def test_goals_are_minimums_or_maximums(home):
    load_api()
    import pilotage_indicators as pi
    goals = {'without_owner': 90, 'autonomy': 97, 'correction': 10, 'parallelism': 1.5, 'relaunch_minutes': 2, 'tokens_per_card': None}
    window = {'without_owner_pct': 89, 'autonomy_pct': 97, 'correction_pct': 11, 'parallelism': None, 'relaunch_s': 121, 'tokens_per_card': 10**9}
    assert pi.missed_goals(window, goals) == ['without_owner', 'correction', 'relaunch_minutes']
    assert pi.missed_goals(None, goals) == []


def test_the_calculation_runs_in_the_active_profile(home, monkeypatch):
    """A scoped profile lives in a context variable, which a child process does not inherit."""
    import hermes_constants
    load_api()
    import pilotage_indicators as pi
    seen = {}
    monkeypatch.setattr(pi.subprocess, 'Popen', lambda args, env, **kw: seen.update(env))
    profile = home / 'profiles' / 'x'
    profile.mkdir(parents=True)
    token = hermes_constants.set_hermes_home_override(profile)
    try:
        pi.start_child(7, profile)
    finally:
        hermes_constants.reset_hermes_home_override(token)
    assert seen['HERMES_HOME'] == str(profile)


def test_route_answers_at_once_and_calculates_in_a_child(home):
    api = load_api()
    kb.init_db(board='default')
    app = FastAPI()
    app.include_router(api.dashboard_backend.build_router(None))
    client = TestClient(app)
    assert client.get('/indicators?days=31').status_code == 422
    first = client.get('/indicators?days=7').json()
    assert first['warming'] is True and first['window'] is None and first['failed'] is False
    assert first['goals']['parallelism'] == 3 and first['goals']['autonomy'] == 97
    for _ in range(120):
        data = client.get('/indicators?days=7').json()
        if not data['warming']:
            break
        time.sleep(0.5)
    assert data['failed'] is False and data['window']['completed'] == 0 and data['generated_at']


def test_route_validates_and_separates_explicit_ranges(home, monkeypatch):
    api = load_api()
    import pilotage_indicators as pi
    app = FastAPI()
    app.include_router(api.dashboard_backend.build_router(None))
    client = TestClient(app)
    for query in ('start_date=2026-02-30&end_date=2026-03-01', 'start_date=2026-01-01',
                  'start_date=2026-03-02&end_date=2026-03-01', 'start_date=bad&end_date=2026-03-01'):
        assert client.get('/indicators?' + query).status_code == 422
    monkeypatch.setattr(pi, 'start_child', lambda *args: type('Child', (), {'poll': lambda self: None})())
    result = client.get('/indicators?start_date=2026-03-01&end_date=2026-03-01')
    assert result.status_code == 200 and result.json()['warming']
    assert result.json()['days'] == 1


def test_route_says_when_the_calculation_failed(home, monkeypatch):
    api = load_api()
    import pilotage_indicators as pi
    started = []

    class Child:
        returncode = 1
        def poll(self):
            return 1
    monkeypatch.setattr(pi, 'start_child', lambda days, root: started.append(days) or Child())
    assert pi.read(api, 7)['warming'] is True
    again = pi.read(api, 7)
    assert again['failed'] is True and again['warming'] is False
    pi.read(api, 7)
    assert started == [7]  # not restarted before a minute


def test_a_question_left_open_stops_counting_after_a_day(home):
    api = load_api()
    import pilotage_indicators as pi
    events(home, NOW - 9 * DAY, waits=[('a', 's', NOW - 5 * DAY, None)])
    _, waits, _ = pi.read_events(api, home, NOW - 7 * DAY, NOW)
    assert waits == [('s', NOW - 5 * DAY, NOW - 4 * DAY)]


def test_an_update_without_restart_replaces_the_helper_modules(home):
    # The gateway remounts plugin_api.py after an update but keeps its helpers in memory: a settings module
    # from the previous version would not know the goals and the page would fail until a restart.
    from types import ModuleType
    kb.init_db(board='default')
    stale = ModuleType('pilotage_config')
    stale.__file__ = str(ROOT / 'dashboard/pilotage_config.py')
    stale.load_config, stale.timezone_name, stale.home = (lambda: ({'language': 'en'}, [])), (lambda c: 'UTC'), (lambda: home)
    elsewhere = ModuleType('pilotage_other')
    elsewhere.__file__ = str(home / 'pilotage_other.py')
    sys.modules.update(pilotage_config=stale, pilotage_other=elsewhere)
    try:
        spec = importlib.util.spec_from_file_location('indicators_remounted_api', ROOT / 'dashboard/plugin_api.py')
        api = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = api
        spec.loader.exec_module(api)
        assert api.config()['goals']['parallelism'] == 3
        assert sys.modules['pilotage_other'] is elsewhere  # another plugin's module is left alone
    finally:
        sys.modules.pop('pilotage_other', None)
