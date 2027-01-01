"""Sessions, events and milestone drafts stay in their profile unless the root's settings share them."""
import json
import sqlite3
import time
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc
from hermes_cli import projects_db
from test_indicators import DAY, HOUR, load_api, store
from test_release import load_cli

TOKENS = {'default': 111, 'alex': 222}
REQUESTS = {'default': 1, 'alex': 2}
WARNING = "share_profiles: only read from the Hermes root's pilotage.yaml"


@pytest.fixture
def install(home, monkeypatch):
    """A root and the profile alex, each with its own session store and events; one delivered and two running cards."""
    monkeypatch.delenv('PILOTAGE_CONFIG')
    (home / 'pilotage.yaml').write_text('owner: {name: robin}\n')
    homes = {'default': home, 'alex': home / 'profiles' / 'alex'}
    homes['alex'].mkdir(parents=True)
    (homes['alex'] / 'config.yaml').write_text('agent: {reasoning_effort: high}\n')
    api = load_api()
    kb.init_db(board='default')
    app = FastAPI()
    app.include_router(api.dashboard_backend.build_router(None))
    t0 = time.time() - DAY

    with kbc.connect_closing(board='default') as conn:
        done = kb.create_task(conn, title='Ship the search', assignee='alex')
        kb.complete_task(conn, done, summary='ok')
        conn.execute('DELETE FROM task_runs WHERE task_id=?', (done,))
        conn.execute('UPDATE tasks SET created_at=?, completed_at=? WHERE id=?', (int(t0), int(t0 + HOUR), done))
        running = {name: kb.create_task(conn, title=f'Running {name}') for name in homes}
        for name, folder in homes.items():
            conn.execute("INSERT INTO task_runs(task_id,profile,status,outcome,started_at,ended_at,metadata) VALUES (?,?,'done','completed',?,?,?)",
                         (done, name, int(t0), int(t0 + HOUR), json.dumps({'worker_session_id': f'card-{name}'})))
            conn.execute("UPDATE tasks SET status='running' WHERE id=?", (running[name],))
            conn.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES (?,?,'running',?,?)",
                         (running[name], name, int(t0), json.dumps({'worker_session_id': f'card-{name}'})))
            conn.execute("INSERT INTO task_events(task_id,kind,payload,created_at) VALUES (?, 'owner_admitted', ?, ?)",
                         (running[name], json.dumps({'db': str(folder / 'state.db'), 'session_id': f'card-{name}'}), int(t0)))

    import pilotage_events
    for name, folder in homes.items():
        chats = [f'chat-{name}-{i}' for i in range(REQUESTS[name])]
        store(folder, [{'id': f'card-{name}', 'source': 'kanban', 'start': t0 + 5, 'end': t0 + HOUR, 'title': 'Ship the search'}]
              + [{'id': sid, 'source': 'chat', 'start': t0, 'end': t0 + 60} for sid in chats],
              messages=[(sid, 'user', f'private text of {name}', t0, None) for sid in chats],
              usage=[(f'card-{name}', f'model-{name}', 'direct', TOKENS[name], 0, 0, 0, t0 + 5, t0 + HOUR)])
        with sqlite3.connect(folder / 'state.db') as db:
            db.execute('ALTER TABLE session_model_usage ADD COLUMN api_call_count INTEGER DEFAULT 6')
            db.execute('ALTER TABLE sessions ADD COLUMN reasoning_tokens INTEGER DEFAULT 6000')
            db.execute('ALTER TABLE sessions ADD COLUMN api_call_count INTEGER DEFAULT 6')
            db.execute('ALTER TABLE messages ADD COLUMN tool_calls TEXT')
            db.execute("INSERT INTO messages(session_id,role,tool_name,timestamp) VALUES (?, 'tool', 'patch', ?)",
                       (f'card-{name}', time.time()))
        with pilotage_events.connect(folder) as db:
            db.execute("INSERT OR REPLACE INTO meta VALUES ('recorded_since', ?)", (str(t0 - DAY),))
            db.execute("INSERT INTO approvals VALUES (?,?,'rule',?,'once')", (t0, chats[0], f'Rule of {name}'))

    def use(name):
        monkeypatch.setenv('HERMES_HOME', str(homes[name]))

    def share(value, name='default'):
        (homes[name] / 'pilotage.yaml').write_text(f'owner: {{name: robin}}\nshare_profiles: {value}\n')

    return SimpleNamespace(api=api, client=TestClient(app), homes=homes, use=use, share=share, done=done, running=running, t0=t0)


def seen(install, name):
    """What the page of this profile reads."""
    install.use(name)
    import pilotage_indicators as pi
    data = pi.calculate(install.api, 7)
    card = next(c for c in data['cards'] if c['task_id'] == install.done)
    models = install.client.get('/card-models', params={'cards': ','.join(f'default:{t}' for t in install.running.values())}).json()['cards']
    work = {c['task_id']: c['activity'] for c in install.client.get('/queue').json()['house']['work']}
    sheet = install.client.get('/card', params={'board': 'default', 'task_id': install.done}).json()
    events = pi.read_events(install.api, pi.active_home(), install.t0 - DAY, time.time())
    return {'per_card': (data['window']['tokens_per_card'], data['window']['cost_per_card_usd']), 'rules': sorted(a['description'] for a in events[2]),
            'approvals': data['window']['approvals'], 'requests': data['window']['requests'], 'tokens': card['tokens'],
            'models': sorted(m['model'] for c in models.values() for m in c['models']),
            'thinking': sorted(t for t, c in models.items() if 'thinking' in c),
            'activity': {n: work[t] for n, t in install.running.items()},
            'sheet': sorted(m['model'] for m in sheet['models']),
            'raw': json.dumps([data, models, sheet])}


@pytest.mark.parametrize('name,other', [('default', 'alex'), ('alex', 'default')])
def test_a_profile_reads_only_its_own(install, name, other):
    view = seen(install, name)
    assert view['rules'] == [f'Rule of {name}'] and view['approvals'] == 1
    assert (view['requests'], view['tokens']) == (REQUESTS[name], TOKENS[name])
    assert view['per_card'] == (None, None)  # a low average would pass for a real one
    assert view['models'] == view['sheet'] == [f'model-{name}']
    assert view['thinking'] == [f'default:{install.running[name]}']
    assert view['activity'] == {name: 'write', other: 'think'}
    for text in (f'Rule of {other}', f'model-{other}', f'private text of {other}'):
        assert text not in view['raw']


def test_the_root_setting_shares_both_ways_and_a_profile_cannot(install):
    install.share('true', 'alex')
    install.use('alex')
    answer = install.client.get('/config').json()
    assert answer['share_profiles'] is False and WARNING in answer['warnings']
    assert seen(install, 'alex')['rules'] == ['Rule of alex']
    assert seen(install, 'default')['rules'] == ['Rule of default']
    assert WARNING not in install.client.get('/config').json()['warnings']

    install.share('true')
    # Shared events are one database from then on.
    import pilotage_events
    with pilotage_events.connect(install.homes['alex']) as db:
        db.execute("INSERT INTO meta VALUES ('recorded_since', ?)", (str(install.t0 - DAY),))
        db.executemany("INSERT INTO approvals VALUES (?,'s','rule',?,'once')", [(install.t0, 'Rule of default'), (install.t0, 'Rule of alex')])
    for name in ('default', 'alex'):
        view = seen(install, name)
        assert install.client.get('/config').json()['share_profiles'] is True
        assert view['rules'] == ['Rule of alex', 'Rule of default']
        assert (view['requests'], view['tokens']) == (sum(REQUESTS.values()), sum(TOKENS.values()))
        assert view['per_card'][0] == sum(TOKENS.values())
        assert view['models'] == view['sheet'] == ['model-alex', 'model-default']
        assert view['activity'] == {'default': 'write', 'alex': 'write'}


@pytest.mark.parametrize('value', ['false', '"true"', '1', 'broken: ['])
def test_only_the_literal_true_shares(install, value):
    install.share(value)
    import pilotage_config
    assert pilotage_config.shares_profiles(install.homes['alex']) is False


def test_a_shared_result_is_not_shown_once_sharing_is_off(install, monkeypatch):
    import pilotage_indicators as pi
    monkeypatch.setattr(pi.os, 'nice', lambda n: None)
    monkeypatch.setattr(pi, 'start_child', lambda *args: SimpleNamespace(poll=lambda: None))
    install.share('true')
    pi.main(install.api, ['--days', '7', '--home', str(install.homes['default'])])
    shared = install.client.get('/indicators?days=7').json()
    assert shared['shared'] is True and 'model-' not in json.dumps(shared['window'])
    assert next(c for c in shared['cards'] if c['task_id'] == install.done)['tokens'] == sum(TOKENS.values())
    install.share('false')
    own = install.client.get('/indicators?days=7').json()
    assert own['shared'] is False and own['window'] is None and own['cards'] == [] and own['warming'] is True


def test_a_calculation_across_a_setting_change_is_dropped(install, monkeypatch):
    import pilotage_indicators as pi
    monkeypatch.setattr(pi.os, 'nice', lambda n: None)
    install.share('true')
    calculate = pi.calculate

    def switched(*args, **kwargs):
        result = calculate(*args, **kwargs)
        install.share('false')
        return result

    monkeypatch.setattr(pi, 'calculate', switched)
    pi.main(install.api, ['--days', '7', '--home', str(install.homes['default'])])
    for path in (install.homes['default'] / 'plugin-data' / 'pilotage').glob('indicators*.db'):
        with sqlite3.connect(path) as db:
            assert db.execute('SELECT count(*) FROM results').fetchone() == (0,), path.name


def test_the_old_shared_events_stay_unread_and_untouched(install):
    old = install.homes['default'] / 'plugin-data' / 'pilotage' / 'events.db'
    with sqlite3.connect(install.homes['default'] / 'plugin-data' / 'pilotage' / 'events-alex.db') as source, sqlite3.connect(old) as target:
        source.backup(target)
    before = old.read_bytes()
    import pilotage_events
    recorder = pilotage_events.EventRecorder(install.homes['default'])
    recorder.approval(session_id='s', description='Rule recorded now', choice='once')
    recorder.close()
    assert seen(install, 'default')['rules'] == ['Rule of default', 'Rule recorded now']
    assert old.read_bytes() == before


def test_projects_follow_shared_profile_setting(install):
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Root project', slug='root-project', agents=['default'])
        other = projects_db.create_project(conn, name='Other project', slug='other-project', agents=['alex'], profile='alex')
        archived = projects_db.create_project(conn, name='Archived project', slug='archived-project', agents=['alex'], profile='alex')
        projects_db.archive_project(conn, archived, profile='alex')
    install.use('alex')
    with kbc.connect_closing(board='default') as conn:
        card = kb.create_task(conn, title='Other card', project_id=other)

    for name, own in [('default', 'root-project'), ('alex', 'other-project')]:
        install.use(name)
        assert {p['slug'] for p in install.client.get('/projects').json()['projects']} == {own}
    install.share('true')
    for name in ('default', 'alex'):
        install.use(name)
        assert {p['slug'] for p in install.client.get('/projects').json()['projects']} == {'root-project', 'other-project'}
        assert install.client.get('/projects/other-project').status_code == 200
        assert install.client.get('/projects/archived-project').status_code == 404
        assert any(p.get('slug') == 'other-project' for p in install.client.get('/search', params={'q': 'Other'}).json()['results'])
        sheet = install.client.get('/card', params={'board': 'default', 'task_id': card}).json()
        assert sheet['project'] == 'Other project'


def test_shared_foreign_project_card_does_not_lose_project(install):
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Other project', slug='other-project', agents=['alex'], profile='alex')
    install.share('true')
    install.use('default')
    with kbc.connect_closing(board='default') as conn:
        before = len(kb.list_tasks(conn, include_archived=True))
    response = install.client.post('/projects/other-project/card', json={'title': 'New card'})
    assert response.status_code == 400
    with kbc.connect_closing(board='default') as conn:
        assert len(kb.list_tasks(conn, include_archived=True)) == before


def test_milestone_drafts_follow_the_profile(install):
    with projects_db.connect_closing() as conn:
        pid = projects_db.create_project(conn, name='Example', slug='example')
        projects_db.set_project_agents(conn, pid, ['default', 'alex'])
    project = install.api.project_ro('example')
    root, alex = (install.homes[n] / 'plugin-data' / 'pilotage' / 'releases.json' for n in ('default', 'alex'))
    cli = load_cli()

    def stage(name):
        return cli.release_stage(SimpleNamespace(services=SimpleNamespace(profile_home=install.homes[name])), {'slug': 'example'})

    def language(name, value):
        install.use(name)
        assert install.client.post('/projects/example/release/language', json={'language': value}).status_code == 200

    language('alex', 'fr')
    assert alex.exists() and not root.exists()
    language('default', 'en')
    assert json.loads(root.read_text())['example']['language'] == 'en'
    assert json.loads(alex.read_text())['example']['language'] == 'fr'
    alex.write_text(alex.read_text().replace('"building"', '"testers"'))
    assert (stage('alex'), stage('default')) == ('testers', 'building')
    install.share('true')
    assert (stage('alex'), stage('default')) == ('building', 'building')
    language('alex', 'fr')
    assert json.loads(root.read_text())['example']['language'] == 'fr'

    # Boards stay shared: the same commit and round in two profiles must not reuse one card.
    cards = []
    for name in ('default', 'alex'):
        install.use(name)
        card = install.api.release_card(project, {'history': [], 'stable_commit': None}, 'a' * 40, 'main', None, 1)
        with kbc.connect_closing(board=card['board']) as conn:
            assert f'hermes -p {name} pilotage draft example' in kb.get_task(conn, card['task_id']).body
        cards.append(card['task_id'])
    assert cards[0] != cards[1]
