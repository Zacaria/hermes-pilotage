"""Pilotage API against isolated native Hermes databases."""
import importlib.util
import base64
import json
import os
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc, projects_db

PARIS = ZoneInfo('Europe/Paris')

@pytest.fixture
def env(tmp_path, monkeypatch):
    home = tmp_path / '.hermes'
    home.mkdir()
    monkeypatch.setenv('HERMES_HOME', str(home))
    import yaml
    config = {'language': 'fr', 'timezone': 'Europe/Paris',
              'owner': {'name': 'Alex', 'authors': ['alex', 'desktop', 'user']},
              'requests': {'enabled': True, 'board': 'work', 'assignee': 'builder',
                           'workspace_root': str(tmp_path / 'workspaces'), 'repos_root': str(tmp_path / 'repos'), 'default_repo': 'example-repo'},
              'products': {'enabled': True, 'board': 'work', 'assignee': 'builder', 'marketing_assignee': 'marketing', 'strategy_assignee': 'planner',
                           'feedback': {'name': 'feedback-db'}, 'gatus': {'url': 'https://status.example.test'},
                           'crm': {'board': 'work', 'card': 't_crm00001'}},
              'communications': {'enabled': True, 'organization_id': 'fake-org', 'channels': {'x': 'fake-channel'}}}
    config_path = tmp_path / 'pilotage.yaml'
    config_path.write_text(yaml.safe_dump(config), encoding='utf-8')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(config_path))
    for name in ('HERMES_KANBAN_DB', 'HERMES_KANBAN_HOME', 'HERMES_KANBAN_BOARD'):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(Path, 'home', lambda: tmp_path)
    # The delegated-process fence also covers TMPDIR under ~/.hermes. Permit
    # only this test's isolated home, retaining the real fence everywhere else.
    from agent import delegation_context
    original_fence = delegation_context.kanban_path_is_fenced
    def isolated_fence(path):
        if path and Path(path).resolve().is_relative_to(home.resolve()):
            return False
        return original_fence(path)
    monkeypatch.setattr(delegation_context, 'kanban_path_is_fenced', isolated_fence)
    kb.init_db(board='default')
    with projects_db.connect_closing() as conn:
        pid = projects_db.create_project(conn, name='Recipe Box', slug='recipe-box', description='Un objectif')
    path = Path(__file__).resolve().parents[1] / 'dashboard/plugin_api.py'
    spec = importlib.util.spec_from_file_location('pilotage_test_api', path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    app = FastAPI()
    from types import SimpleNamespace
    services = SimpleNamespace(services=SimpleNamespace(secrets=SimpleNamespace(get=lambda name: None)))
    app.include_router(module.dashboard_backend.build_router(services))
    return TestClient(app), pid


def test_sdk_cloudflare_secret_is_bound_per_router(env, monkeypatch, tmp_path):
    from types import SimpleNamespace
    import yaml
    api = sys.modules['pilotage_test_api']
    calls = []
    requested_names = []
    monkeypatch.setattr(api, 'native_projects', lambda: [])
    monkeypatch.setattr(api, 'product_rows', lambda token: calls.append(token) or [])
    monkeypatch.setattr(api, 'd1_query', lambda *args: [])
    monkeypatch.setattr(api, 'database_names', lambda token: {})
    def client(value):
        def get(name):
            requested_names.append(name)
            return value
        services = SimpleNamespace(services=SimpleNamespace(secrets=SimpleNamespace(get=get)))
        app = FastAPI()
        app.include_router(api.dashboard_backend.build_router(services))
        return TestClient(app)
    first, second = client('fixture-one'), client('fixture-two')
    assert first.get('/products').status_code == 200
    assert second.get('/products').status_code == 200
    assert first.get('/products').status_code == 200
    assert calls == ['fixture-one', 'fixture-two', 'fixture-one']
    assert requested_names == ['CLOUDFLARE_API_TOKEN'] * 3
    from hermes_cli.plugin_events import dashboard_router
    assert 'router' not in vars(api)
    host_router = dashboard_router(api, 'pilotage')
    assert [(r.path, r.methods) for r in host_router.routes] == [(r.path, r.methods) for r in api._router.routes]
    cfg_path = tmp_path / 'pilotage.yaml'
    cfg = yaml.safe_load(cfg_path.read_text())
    cfg['products']['cloudflare'] = {'token_env': 'PILOTAGE_CLOUDFLARE_TOKEN'}
    cfg_path.write_text(yaml.safe_dump(cfg))
    assert first.get('/products').status_code == 200
    assert calls[-1] == 'fixture-one'
    assert requested_names[-1] == 'PILOTAGE_CLOUDFLARE_TOKEN'
    assert client(None).get('/products').status_code == 200
    assert calls[-1] == ''
    cfg['products']['cloudflare'] = {'token_env': 'NOT_ALLOWED'}
    cfg_path.write_text(yaml.safe_dump(cfg))
    response = first.get('/products')
    assert response.status_code == 400
    assert 'token_env' in response.json()['detail']
    assert 'NOT_ALLOWED' not in response.text
    assert 'fixture-one' not in response.text
    assert first.get('/products/missing').status_code == 400
    assert first.post('/products/missing/card', json={'aspect': 'usage'}).status_code == 400


def create(**kwargs):
    with kbc.connect_closing(board='default') as conn:
        if kwargs.get('initial_status') == 'ready':
            kwargs.pop('initial_status')
        return kb.create_task(conn, title=kwargs.pop('title', 'Une carte'), **kwargs)


def post(client, action, task, **kwargs):
    return client.post('/' + action, json={'board': 'default', 'task_id': task, **kwargs})


def test_overview_queue_count_matches_queue_including_unassigned(env):
    client, pid = env
    create(title='Ready with project', project_id=pid)
    create(title='Ready without project')
    running = create(title='Running')
    blocked = create(title='Blocked')
    todo = create(title='Todo')
    with kbc.connect_closing(board='default') as conn:
        for task, status in ((running, 'running'), (blocked, 'blocked'), (todo, 'todo')):
            conn.execute('UPDATE tasks SET status=? WHERE id=?', (status, task))
    overview = client.get('/overview').json()
    queue = client.get('/queue').json()
    assert overview['counts']['ready'] == queue['counts']['ready'] == 2


def test_house_lists(env):
    client, pid = env
    home = Path(os.environ['HERMES_HOME'])
    cfg = home / 'config.yaml'
    cfg.write_text('other: keep\nkanban:\n  max_in_progress: 12\n  max_spawn: 4\n')
    now = int(time.time())
    running = create(title='Working', project_id=pid)
    mine = create(title='Question')
    blocked = create(title='Dependency')
    ready = create(title='Ready')
    scheduled = [create(title=f'Scheduled {n}') for n in range(8)]
    done = create(title='Done')
    old = create(title='Old')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running', started_at=? WHERE id=?", (now-10, running))
        kb.block_task(conn, mine, reason='?', kind='needs_input')
        conn.execute("UPDATE tasks SET status='blocked', block_kind='dependency' WHERE id=?", (blocked,))
        for n, tid in enumerate(scheduled):
            conn.execute("UPDATE tasks SET status='scheduled', scheduled_until=? WHERE id=?", (now+100+n, tid))
        for tid, stamp in ((done, now-20), (old, now-901)):
            conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (stamp, tid))
    response = client.get('/queue')
    assert response.status_code == 200, response.text
    house = response.json()['house']
    assert [x['task_id'] for x in house['work']] == [running]
    assert [x['task_id'] for x in house['mine']] == [mine]
    assert [x['task_id'] for x in house['blocked']] == [blocked]
    assert any(x['task_id'] == ready for x in house['ready'])
    assert [x['task_id'] for x in house['scheduled']['next']] == scheduled[:6]
    assert house['scheduled']['more'] == 2
    assert [x['task_id'] for x in house['done']] == [done]


def test_capability_waits_and_queue_match_overview(env, monkeypatch):
    public_fixture(env, monkeypatch)
    client, pid = env
    cap = create(title='Security audit', project_id=pid, assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, cap, reason='Need a tool. More detail.', kind='capability')
    overview = client.get('/overview?since=1').json()
    project = overview['projets'][0]
    assert not overview['a_toi']
    assert project['status'] != 'toi' and project['changes']['me'] == 0
    assert project['attend'][0]['me'] is False
    assert project['attend'][0]['reason'] == 'Need a tool.'
    house = client.get('/queue').json()['house']
    assert not house['mine'] and house['blocked'][0]['reason'] == 'Need a tool.'
    aspect = next(a for a in client.get('/products/recipe-box').json()['aspects'] if a['key'] == 'securite')
    card = next(c for c in aspect['cards'] if c['task_id'] == cap)
    assert card['me'] is False and card['reason'] == 'Need a tool.'


def test_set_aside_and_created_blocked_queue_alignment(env):
    client, pid = env
    aside = create(title='Aside question', project_id=pid)
    cap = create(title='Aside capability', project_id=pid)
    initial = create(title='Initial question', initial_status='blocked')
    ask = create(title='Active question')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, aside, reason='Choose?', kind='needs_input')
        kb.block_task(conn, cap, reason='Stuck', kind='capability')
        kb.block_task(conn, ask, reason='Answer?', kind='needs_input')
    assert client.post('/projects/recipe-box/de-cote', json={'months': 3}).status_code == 200
    overview = client.get('/overview').json()
    house = client.get('/queue').json()['house']
    assert overview['de_cote'][0]['attend'] == 1
    assert {x['task_id'] for x in overview['a_toi']} == {initial, ask}
    assert {x['task_id'] for x in house['mine']} == {initial, ask}
    assert {x['task_id'] for x in house['blocked']} == {aside, cap}
    assert len(house['mine']) == len(overview['a_toi'])


def test_capability_metrics_do_not_count_owner_wait(env):
    client, pid = env
    tid = create(title='Ship feature', project_id=pid, assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, tid, reason='Tool unavailable', kind='capability')
    assert client.get('/metrics?days=7').json()['window']['attentes'] == 0
    with kbc.connect_closing(board='default') as conn:
        kb.unblock_task(conn, tid)
        kb.complete_task(conn, tid, summary='Done')
    window = client.get('/metrics?days=7').json()['window']
    assert window['livraisons'] == 1 and window['without_owner'] == 1


def test_house_activity_from_state_db(env):
    import sqlite3
    client, _ = env
    config = Path(os.environ['PILOTAGE_CONFIG'])  # another profile's store is read only when shared
    config.write_text(config.read_text(encoding='utf-8') + 'share_profiles: true\n', encoding='utf-8')
    root = kb.kanban_home()
    db = root / 'profiles' / 'alex' / 'state.db'
    db.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(db) as state:
        state.execute('CREATE TABLE messages (id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, tool_name TEXT, tool_calls TEXT, timestamp REAL)')
        now = time.time()
        for session, tool, stamp in [('one', 'mcp__test__write_file', now), ('two', 'terminal', now-1000)]:
            state.execute('INSERT INTO messages(session_id,role,tool_calls,timestamp) VALUES (?, ?, ?, ?)',
                          (session, 'assistant', json.dumps([{'function': {'name': tool}}]), stamp))
    ids = [create(title=f'Work {n}') for n in range(3)]
    with kbc.connect_closing(board='default') as conn:
        for tid, session, path in zip(ids, ['one', 'two', 'one'], [db, db, db.parent.parent.parent / 'outside' / 'state.db']):
            conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
            conn.execute("INSERT INTO task_events(task_id,kind,payload,created_at) VALUES (?, 'owner_admitted', ?, ?)",
                         (tid, json.dumps({'db': str(path), 'session_id': session}), int(now)))
    activities = {x['task_id']: x['activity'] for x in client.get('/queue').json()['house']['work']}
    assert [activities[x] for x in ids] == ['write', 'idle', 'think']


def test_queue_and_card_are_read_only(env):
    client, pid = env
    tid = create(project_id=pid, title='Carte test', body='Texte de la carte')
    path = kb.kanban_home() / 'kanban.db'
    before = (path.read_bytes(), path.stat().st_mtime_ns)
    queue = client.get('/queue')
    assert queue.status_code == 200
    assert queue.json()['counts']['ready'] == 1
    assert queue.json()['ready'][0]['task_id'] == tid
    detail = client.get('/card', params={'board': 'default', 'task_id': tid})
    assert detail.status_code == 200
    assert detail.json()['body'] == 'Texte de la carte'
    assert detail.json()['project'] == 'Recipe Box'
    assert detail.json()['parents'] == [] and detail.json()['comments'] == []
    assert client.get('/card', params={'board': 'unknown', 'task_id': tid}).status_code == 404
    assert client.get('/card', params={'board': 'default', 'task_id': 'bad'}).status_code == 404
    assert (path.read_bytes(), path.stat().st_mtime_ns) == before


def test_card_comments_mark_configured_owner(env):
    client, _ = env
    tid = create()
    with kbc.connect_closing(board='default') as conn:
        kb.add_comment(conn, tid, ' Desktop ', 'Owner reply')
        kb.add_comment(conn, tid, 'robin', 'Agent update')
    comments = client.get('/card', params={'board': 'default', 'task_id': tid}).json()['comments']
    assert [(c['body'], c['mine']) for c in comments] == [('Owner reply', True), ('Agent update', False)]


def test_card_native_detail(env):
    client, _ = env
    tid = create(title='Native detail', body='Description')
    detail = client.get('/card', params={'board': 'default', 'task_id': tid})
    assert detail.status_code == 200
    data = detail.json()
    assert data['task']['id'] == tid and data['task']['body'] == 'Description'
    assert isinstance(data['task'].get('diagnostics', []), list)
    assert data['links'] == {'parents': [], 'children': []}
    assert 'events' not in data and data['runs'] == []
    assert isinstance(data['link_tasks'], list)
    assert client.get('/card/log', params={'board': 'default', 'task_id': tid}).status_code == 404


def test_card_sheet_mutations(env):
    client, _ = env
    tid = create(body='before')
    assert post(client, 'card/edit', tid, body='after').status_code == 200
    assert post(client, 'card/edit', tid).status_code == 400
    assert client.get('/card', params={'board': 'default', 'task_id': tid}).json()['body'] == 'after'
    assert post(client, 'card/comment', tid, text='Note').status_code == 200
    assert post(client, 'card/comment', tid, text='No requeue', requeue=True).status_code == 409
    with kbc.connect_closing(board='default') as conn:
        assert [(c.author, c.body) for c in kb.list_comments(conn, tid)] == [('Alex', 'Note')]
    assert post(client, 'card/comment', tid, text='  ').status_code == 400
    upload = post(client, 'card/attach', tid, name='file.txt', type='text/plain', data='aGVsbG8=')
    assert upload.status_code == 200
    got = client.get('/card/attachment', params={'board': 'default', 'task_id': tid, 'attachment_id': upload.json()['id']})
    assert base64.b64decode(got.json()['data']) == b'hello'
    assert post(client, 'card/attach', tid, name='bad', type='text/plain', data='%%%').status_code == 400
    assert post(client, 'card/move', tid, status='not-a-status').status_code in (400, 409)
    assert post(client, 'card/move', tid, status='todo').status_code == 200
    assert post(client, 'card/archive', tid).status_code == 200
    assert client.get('/card/models').status_code == 200


def test_card_attachments_zip(env):
    import io
    import zipfile
    client, _ = env
    tid, other, empty = create(), create(), create()
    with kbc.connect_closing(board='default') as conn:
        kb.store_attachment_bytes(conn, tid, 'same.txt', b'first', board='default')
        second = kb.store_attachment_bytes(conn, tid, 'same.txt', b'second', board='default')
        # Native storage already renames collisions; simulate imported duplicate metadata.
        conn.execute("UPDATE task_attachments SET filename='same.txt' WHERE id=?", (second,))
        kb.store_attachment_bytes(conn, other, 'private.txt', b'private', board='default')
    params = {'board': 'default', 'task_id': tid}
    response = client.get('/card/attachments/zip', params=params)
    assert response.status_code == 200
    value = response.json()
    assert value['filename'] == tid + '-pieces-jointes.zip'
    assert value['content_type'] == 'application/zip' and value['count'] == 2
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(value['data']))) as archive:
        assert set(archive.namelist()) == {'same.txt', 'same (2).txt'}
        assert {archive.read(n) for n in archive.namelist()} == {b'first', b'second'}
    for board, task in [('unknown', tid), ('default', 't_deadbeef'), ('default', empty)]:
        assert client.get('/card/attachments/zip', params={'board': board, 'task_id': task}).status_code == 404


def test_card_attachments_zip_limits_and_unsafe_paths(env, tmp_path, monkeypatch):
    import io
    import zipfile
    import pilotage_queue as queue
    client, _ = env
    tid = create()
    outside = tmp_path / 'outside.txt'
    outside.write_bytes(b'private')
    with kbc.connect_closing(board='default') as conn:
        good = kb.store_attachment_bytes(conn, tid, 'good.txt', b'12345', board='default')
        bad = kb.store_attachment_bytes(conn, tid, 'bad.txt', b'bad', board='default')
        conn.execute('UPDATE task_attachments SET filename=? WHERE id=?', ('../good.txt', good))
        conn.execute('UPDATE task_attachments SET stored_path=? WHERE id=?', (str(outside), bad))
    params = {'board': 'default', 'task_id': tid}
    response = client.get('/card/attachments/zip', params=params)
    assert response.status_code == 200 and response.json()['count'] == 1
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(response.json()['data']))) as archive:
        assert archive.namelist() == ['good.txt'] and archive.read('good.txt') == b'12345'
    monkeypatch.setattr(queue, 'ZIP_TOTAL_MAX', 4)
    response = client.get('/card/attachments/zip', params=params)
    assert response.status_code == 413 and '100 Mo' in response.json()['detail']
    monkeypatch.setattr(queue, 'ATTACHMENT_MAX', 4)
    assert client.get('/card/attachments/zip', params=params).status_code == 404


def test_card_attachment_downloads_native_size_limit(env):
    client, _ = env
    tid = create()
    payload = b'x' * (12 * 1024 * 1024 + 1)
    upload = post(client, 'card/attach', tid, name='large.bin', type='application/octet-stream', data=base64.b64encode(payload).decode())
    assert upload.status_code == 200
    got = client.get('/card/attachment', params={'board': 'default', 'task_id': tid, 'attachment_id': upload.json()['id']})
    assert got.status_code == 200 and base64.b64decode(got.json()['data']) == payload


@pytest.mark.parametrize('action,extra', [
    ('edit', {'body': 'x'}), ('move', {'status': 'todo'}),
    ('comment', {'text': 'x'}), ('archive', {}),
    ('attach', {'name': 'a.txt', 'type': 'text/plain', 'data': 'YQ=='}),
])
def test_card_mutations_reject_unknown_board_and_card(env, action, extra):
    client, _ = env
    tid = create()
    assert client.post('/card/' + action, json={'board': 'missing', 'task_id': tid, **extra}).status_code == 404
    assert client.post('/card/' + action, json={'board': 'default', 'task_id': 't_deadbeef', **extra}).status_code == 404


def test_card_sheet_shows_what_the_kanban_dialog_shows(env, tmp_path):
    # 3.9.0: « afficher la même pop up du ticket que dans le Kanban, directement dans le Pilotage ».
    client, pid = env
    tid = create(project_id=pid, title='Carte bloquée', body='Corps **complet**')
    other = create(project_id=pid, title='Autre carte')
    with kbc.connect_closing(board='default') as conn:
        for n in range(8):
            kb.add_comment(conn, tid, 'robin', f'Commentaire {n}')
        att = kb.store_attachment_bytes(conn, tid, 'capture.png', b'\x89PNG fake', content_type='image/png', board='default')
        foreign = kb.store_attachment_bytes(conn, other, 'autre.png', b'\x89PNG other', content_type='image/png', board='default')
        kb.block_task(conn, tid, reason='Une question pour Robin', kind='needs_input')
    card = client.get('/card', params={'board': 'default', 'task_id': tid}).json()
    assert [c['body'] for c in card['comments']] == [f'Commentaire {n}' for n in range(8)]
    assert card['attachments'] == [{'id': att, 'filename': 'capture.png', 'content_type': 'image/png', 'size': 9, 'created_at': card['attachments'][0]['created_at']}]
    kinds = [e['kind'] for e in card['history']]
    assert kinds[0] == 'created' and 'blocked' in kinds and 'commented' not in kinds
    assert any(e['detail'] == 'Une question pour Robin' for e in card['history'])
    got = client.get('/card/attachment', params={'board': 'default', 'task_id': tid, 'attachment_id': att})
    assert got.status_code == 200 and base64.b64decode(got.json()['data']) == b'\x89PNG fake' and got.json()['content_type'] == 'image/png'
    # An attachment is only served through its own card.
    assert client.get('/card/attachment', params={'board': 'default', 'task_id': tid, 'attachment_id': foreign}).status_code == 404
    assert client.get('/card/attachment', params={'board': 'unknown', 'task_id': tid, 'attachment_id': att}).status_code == 404


def test_queue_projects_include_native_icon_with_name_fallback(env):
    client, pid = env
    with projects_db.connect_closing() as conn:
        projects_db.update_project(conn, pid, icon='rocket')
        other = projects_db.create_project(conn, name='Garden', slug='garden')
    ids = [create(project_id=pid), create(project_id=other), create(title='Unassigned')]
    with kbc.connect_closing(board='default') as conn:
        for tid in ids:
            conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
    projects = client.get('/queue').json()['running']['by_project']
    assert next(p for p in projects if p['slug'] == 'recipe-box')['icon'] == 'rocket'
    assert next(p for p in projects if p['slug'] == 'garden')['icon'] is None
    assert next(p for p in projects if p['slug'] is None)['icon'] is None


def test_queue_capacity_dependencies_stale_and_quota(env, monkeypatch):
    import pilotage_queue as queue
    client, pid = env
    monkeypatch.setattr(queue, 'settings', lambda: ({'max': 1, 'source': 'config', 'per_profile': None}, {'model_aliases': {'astra': {'model': 'alternative-model', 'provider': 'other'}}}))
    monkeypatch.setattr(queue, 'list_profile_names', lambda: ['builder'])
    now = int(time.time())
    run = create(title='Ancien', project_id=pid, assignee='builder')
    fresh = create(title='Récent', project_id=pid, assignee='builder')
    parent = create(title='Parent')
    child = create(title='Enfant', assignee='builder')
    no_assignee = create(title='Sans profil')
    full = create(title='Attend capacité', assignee='builder')
    quota = create(title='Quota', assignee='builder', model_override='blocked-model', provider_override='blocked')
    with kbc.connect_closing(board='default') as conn:
        kb.link_tasks(conn, parent, child)
        conn.execute("UPDATE tasks SET status='ready' WHERE id=?", (child,))
        conn.execute("UPDATE tasks SET status='running', last_heartbeat_at=? WHERE id=?", (now-10800, run))
        conn.execute("UPDATE tasks SET status='running', last_heartbeat_at=? WHERE id=?", (now-3600, fresh))
        conn.execute("UPDATE tasks SET last_failure_error='rate-limited (quota wall)' WHERE id=?", (quota,))
        conn.execute("INSERT INTO task_runs(task_id,profile,status,started_at,ended_at,outcome,error) VALUES(?,?,?,?,?,?,?)", (quota,'builder','done',now-200,now-100,'rate_limited','quota wall'))
    before = (queue.board_path('default').read_bytes(), queue.board_path('default').stat().st_mtime_ns)
    response = client.get('/queue')
    assert response.status_code == 200, response.text
    data = response.json()
    assert data['running']['total'] == 2
    assert data['running']['by_project'][0]['project'] == 'Recipe Box'
    assert [x['task_id'] for x in data['stale']] == [run]
    reasons = {x['task_id']:x['reason_key'] for x in data['ready']}
    assert reasons[child] == 'parent_open'
    assert parent in next(x for x in data['ready'] if x['task_id'] == child)['detail']
    assert reasons[no_assignee] == 'no_assignee'
    assert next(x for x in data['ready'] if x['task_id'] == no_assignee)['assignee'] is None
    assert next(x for x in data['ready'] if x['task_id'] == child)['assignee'] == 'builder'
    assert reasons[full] == 'host_full'
    assert reasons[quota] == 'quota'
    item = next(x for x in data['quota'] if x['task_id'] == quota)
    assert item['since'] == now-100 and item['alias'] == 'astra'
    assert all(x in item['command'] for x in ('default', quota, 'alternative-model', 'other'))
    assert (queue.board_path('default').read_bytes(), queue.board_path('default').stat().st_mtime_ns) == before


def test_quota_card_keeps_quota_reason_after_cooldown(env, monkeypatch):
    # The respawn guard waits only 5 min; the next try usually hits the same quota, so the reason stays quota.
    import pilotage_queue as queue
    monkeypatch.setattr(queue, 'list_profile_names', lambda: ['builder'])
    client, pid = env
    now = int(time.time())
    quota = create(title='Quota ancien', assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET last_failure_error='rate-limited (quota wall)' WHERE id=?", (quota,))
        conn.execute("INSERT INTO task_runs(task_id,profile,status,started_at,ended_at,outcome,error) VALUES(?,?,?,?,?,?,?)", (quota,'builder','done',now-3700,now-3600,'rate_limited','quota wall'))
    data = client.get('/queue').json()
    assert {x['task_id']:x['reason_key'] for x in data['ready']}[quota] == 'quota'
    assert [x['task_id'] for x in data['quota']] == [quota]


@pytest.mark.parametrize('spawn,global_cap,pressure,expected', [
    (1, 10, 'ok', 'board_full'),
    (5, 1, 'ok', 'host_full'),
    (5, 10, 'critical', 'memory_critical'),
    (5, 10, 'elevated', 'memory_elevated'),
    (5, 10, 'unknown', 'unknown'),
])
def test_queue_dispatch_capacity_reasons(env, monkeypatch, spawn, global_cap, pressure, expected):
    import pilotage_queue as queue
    from hermes_cli import kanban_db_dispatch as dispatch
    client, _ = env
    monkeypatch.setattr(queue, 'load_config_readonly', lambda: {'kanban': {'max_spawn': spawn, 'max_in_progress': global_cap}})
    monkeypatch.setattr(dispatch, '_memory_pressure_level', lambda: pressure)
    monkeypatch.setattr(queue, 'list_profile_names', lambda: ['builder'])
    running = create(assignee='builder')
    waiting = create(assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (running,))
    item = next(x for x in client.get('/queue').json()['ready'] if x['task_id'] == waiting)
    assert item['reason_key'] == expected
    assert '1 min' not in item['reason']


def test_queue_pr_guard_uses_recent_link_not_open_status(env, monkeypatch):
    import pilotage_queue as queue
    client, _ = env
    monkeypatch.setattr(queue, 'list_profile_names', lambda: ['builder'])
    waiting = create(assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        kb.add_comment(conn, waiting, 'robin', 'https://github.com/Example/drive/pull/42')
    item = next(x for x in client.get('/queue').json()['ready'] if x['task_id'] == waiting)
    assert item['reason_key'] == 'active_pr'
    assert '24 h' in item['reason']
    assert 'ouverte' not in item['reason']


def test_queue_board_and_global_caps_count_the_right_boards(env, monkeypatch):
    import pilotage_queue as queue
    from hermes_cli import kanban_db_dispatch as dispatch
    client, _ = env
    monkeypatch.setattr(queue, 'load_config_readonly', lambda: {'kanban': {'max_spawn': 1, 'max_in_progress': 2, 'max_in_progress_per_profile': 1}})
    monkeypatch.setattr(queue, 'list_profile_names', lambda: ['builder'])
    monkeypatch.setattr(dispatch, '_memory_pressure_level', lambda: 'ok')
    kb.create_board('other')
    running = create(assignee='builder')
    waiting = create(assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (running,))
    with kbc.connect_closing(board='other') as conn:
        other = kb.create_task(conn, title='Other', assignee='builder')
    items = {x['task_id']: x for x in client.get('/queue').json()['ready']}
    assert items[waiting]['reason_key'] == 'board_full'
    assert items[other]['reason_key'] == 'next_tick'
    with kbc.connect_closing(board='other') as conn:
        second = kb.create_task(conn, title='Running', assignee='builder')
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (second,))
    items = {x['task_id']: x for x in client.get('/queue').json()['ready']}
    assert items[other]['reason_key'] == 'board_full'
    monkeypatch.setattr(queue, 'load_config_readonly', lambda: {'kanban': {'max_spawn': 2, 'max_in_progress': 2}})
    items = {x['task_id']: x for x in client.get('/queue').json()['ready']}
    assert items[other]['reason_key'] == 'host_full'


def test_queue_paused_and_unknown_global_cap(env, monkeypatch):
    import pilotage_queue as queue
    from hermes_cli import kanban_db_dispatch as dispatch
    client, _ = env
    monkeypatch.setattr(queue, 'list_profile_names', lambda: ['builder'])
    monkeypatch.setattr(dispatch, '_memory_pressure_level', lambda: 'ok')
    monkeypatch.setattr(dispatch, 'resolve_max_in_progress', lambda value: None)
    waiting = create(assignee='builder')
    monkeypatch.setattr(queue, 'load_config_readonly', lambda: {'kanban': {'max_spawn': 0}})
    data = client.get('/queue').json()
    assert data['limit']['max'] is None
    assert next(x for x in data['ready'] if x['task_id'] == waiting)['reason_key'] == 'slots_blocked'
    monkeypatch.setattr(queue, 'load_config_readonly', lambda: {})
    item = next(x for x in client.get('/queue').json()['ready'] if x['task_id'] == waiting)
    assert item['reason_key'] == 'unknown'
    assert '1 min' not in item['reason']


def test_queue_counts_running_across_boards(env):
    client, pid = env
    kb.create_board('other')
    first = create(project_id=pid, title='Premier')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (first,))
    with kbc.connect_closing(board='other') as conn:
        second = kb.create_task(conn, title='Second', project_id=pid)
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (second,))
    result = client.get('/queue')
    assert result.status_code == 200, result.text
    data = result.json()
    assert {'default', 'other'} <= set(data['boards'])
    assert data['running']['total'] == 2
    assert next(p['count'] for p in data['running']['by_project'] if p['project'] == 'Recipe Box') == 2


def test_blocked_reason_and_dependency_exclusion(env):
    client, pid = env
    tid = create(project_id=pid, initial_status='ready')
    other = create(title='Dépendance', initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        assert kb.block_task(conn, tid, reason='Que décides-tu ?', kind='needs_input')
        conn.execute("UPDATE tasks SET status='blocked', block_kind='dependency' WHERE id=?", (other,))
    data = client.get('/overview').json()
    assert [(a['task_id'], a['question']) for a in data['a_toi']] == [(tid, 'Que décides-tu ?')]
    assert data['projets'][0]['status'] == 'toi'
    assert data['a_toi'][0]['board'] == 'default'
    assert data['boards']['default'] == kb.list_boards(include_archived=False)[0]['name']


def test_project_lines_carry_card_ids(env):
    # « Dernières nouvelles » lists the cards waiting on Alex with their copyable number.
    client, pid = env
    ask = create(project_id=pid, title='Choisir le nom', initial_status='ready')
    run = create(project_id=pid, title='Construire la page', initial_status='ready')
    nxt = create(project_id=pid, title='Écrire le mail', initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        assert kb.block_task(conn, ask, reason='Quel nom ?', kind='needs_input')
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (run,))
    p = client.get('/overview').json()['projets'][0]
    assert p['attend'] == [{'text': 'Choisir le nom', 'me': True, 'board': 'default', 'task_id': ask}]
    assert p['en_cours'] == [{'text': 'Construire la page', 'board': 'default', 'task_id': run}]
    assert p['ensuite'] == [{'text': 'Écrire le mail', 'board': 'default', 'task_id': nxt}]


def test_project_mapping_id_and_tenant(env):
    client, pid = env
    direct = create(project_id=pid, initial_status='ready')
    tenant = create(tenant='recipe box campaign', initial_status='ready')
    data = client.get('/overview').json()
    assert len(data['projets']) == 1
    assert len(data['projets'][0]['ensuite']) == 2
    assert not data['hors_projet']


def test_frise_groups_and_cleans_summary(env):
    client, pid = env
    tid = create(project_id=pid, initial_status='ready', assignee='builder')
    now = int(time.time())
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now, tid))
        conn.execute("INSERT INTO task_runs(task_id,profile,status,started_at,ended_at,summary) VALUES(?,?,?,?,?,?)", (tid,'reviewer','done',now,now,'Livraison t_abcdef12 abc123def terminée. Autre détail.'))
    p = client.get('/overview').json()['projets'][0]
    day = p['frise'][0]
    assert day['day'] == datetime.now(PARIS).date().isoformat()
    assert day['items'][0]['text'] == 'Livraison terminée.'
    assert day['who'] == ['builder', 'reviewer']


def test_overview_recent_frise_preserves_full_history(env):
    client, pid = env
    now = datetime.now(PARIS)
    with kbc.connect_closing(board='default') as conn:
        for days in (0, 1, 3):
            at = (now - timedelta(days=days)).replace(hour=12, minute=0, second=0, microsecond=0)
            if days == 0:
                at = now
            tid = kb.create_task(conn, title=f'Delivery {days}', project_id=pid)
            conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (int(at.timestamp()), tid))
    days = client.get('/overview').json()['projets'][0]['frise']
    assert {i['text'] for d in days for i in d['items']} == {'Delivery 0', 'Delivery 1'}
    old = (now - timedelta(days=3)).date().isoformat()
    assert [i['text'] for i in client.get('/history?day=' + old).json()['items']] == ['Delivery 3']


def test_delivery_without_a_project_is_news_and_history(env):
    # A fresh install has no project: its first delivered card still shows.
    client, pid = env
    with projects_db.connect_closing() as conn:
        projects_db.delete_project(conn, pid)
    now = int(time.time())
    tid = create(title='First card', assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now, tid))
        conn.execute("INSERT INTO task_runs(task_id,profile,status,started_at,ended_at,summary) VALUES(?,?,?,?,?,?)", (tid,'builder','done',now,now,'Le site est en ligne.'))
    day = client.get('/overview').json()['hors_projet_frise'][0]
    assert [(i['task_id'], i['text']) for i in day['items']] == [(tid, 'Le site est en ligne.')]
    items = client.get('/history').json()['items']
    assert [(i['task_id'], i['text'], i['project']) for i in items] == [(tid, 'Le site est en ligne.', {'slug': '', 'name': 'Hors projet'})]


def test_history_project_filter_leaves_out_cards_without_a_project(env):
    client, pid = env
    with kbc.connect_closing(board='default') as conn:
        for title, project in [('In project', pid), ('Loose', None)]:
            tid = kb.create_task(conn, title=title, project_id=project, assignee='builder')
            conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (int(time.time()), tid))
    assert len(client.get('/history').json()['items']) == 2
    assert [i['text'] for i in client.get('/history?project=recipe-box').json()['items']] == ['In project']


def test_frise_keeps_every_delivery_of_a_day(env):
    # « Dernières nouvelles » unfolds a day on the page: the API sends all its deliveries.
    client, pid = env
    now = int(time.time())
    with kbc.connect_closing(board='default') as conn:
        for n in range(7):
            tid = kb.create_task(conn, title=f'Livraison {n}', project_id=pid)
            conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now - n, tid))
    day = client.get('/overview').json()['projets'][0]['frise'][0]
    assert [i['text'] for i in day['items']] == [f'Livraison {n}' for n in range(7)]
    assert 'more' not in day


def test_history_day_by_day_filter_and_parked_project(env):
    # The History panel shows one day; its arrows step to the nearest day with deliveries.
    client, pid = env
    with projects_db.connect_closing() as conn:
        other = projects_db.create_project(conn, name='Autre', slug='autre')
    now = datetime.now(PARIS)
    ten = (now - timedelta(days=10)).date().isoformat()
    with kbc.connect_closing(board='default') as conn:
        for title, project, date in [('Récent', pid, now), ('Ancien', pid, now - timedelta(days=10)), ('Autre', other, now)]:
            tid = kb.create_task(conn, title=title, project_id=project, assignee='builder')
            conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (int(date.timestamp()), tid))
    assert client.post('/projects/recipe-box/de-cote', json={'months': None}).status_code == 200
    latest = client.get('/history').json()
    assert latest['day'] == now.date().isoformat() and latest['previous'] == ten and latest['next'] is None
    assert {i['text'] for i in latest['items']} == {'Récent', 'Autre'}
    recent = next(i for i in latest['items'] if i['text'] == 'Récent')
    assert recent['project'] == {'slug': 'recipe-box', 'name': 'Recipe Box'}
    older = client.get('/history?day=' + ten).json()
    assert [i['text'] for i in older['items']] == ['Ancien']
    assert older['previous'] is None and older['next'] == now.date().isoformat()
    empty = client.get('/history?day=' + (now - timedelta(days=5)).date().isoformat()).json()
    assert empty['items'] == [] and empty['previous'] == ten and empty['next'] == now.date().isoformat()
    # The panel's project picker sends several slugs, comma-separated.
    both = client.get('/history?day=' + now.date().isoformat() + '&project=recipe-box,autre').json()
    assert {i['text'] for i in both['items']} == {'Récent', 'Autre'}
    only_other = client.get('/history?project=autre').json()
    assert [i['text'] for i in only_other['items']] == ['Autre'] and only_other['previous'] is None
    assert client.get('/history?project=inconnu').status_code == 404
    assert client.get('/history?project=autre,inconnu').status_code == 404
    assert client.get('/history?day=hier').status_code == 422
    assert client.get('/projects/recipe-box/frise').status_code == 404


def test_park_triage(env):
    client, _ = env
    tid = create(triage=True)
    result = post(client, 'park', tid, months=1)
    assert result.status_code == 200, result.text
    with kbc.connect_closing(board='default') as conn:
        assert kb.get_task(conn, tid).status == 'scheduled'
        event = conn.execute("SELECT payload FROM task_events WHERE task_id=? AND kind='scheduled' ORDER BY id DESC", (tid,)).fetchone()
        assert json.loads(event['payload'])['reason'] == "Mis de côté jusqu'au " + (datetime.now(PARIS).date() + timedelta(days=30)).isoformat()


def test_past_parked_in_triage(env):
    client, _ = env
    tid = create(initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        assert kb.schedule_task(conn, tid, reason="Mis de côté jusqu'au 2020-01-01")
    assert any(x['task_id'] == tid and x['origin'] == 'parked' for x in client.get('/overview').json()['a_trier'])


def test_reply_comments_and_unblocks(env):
    client, _ = env
    tid = create(initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, tid, reason='Question', kind='needs_input')
    r = post(client, 'reply', tid, text='Oui, allons-y')
    assert r.status_code == 200, r.text
    assert r.json()['task']['status'] != 'blocked'
    with kbc.connect_closing(board='default') as conn:
        row = conn.execute('SELECT author, body FROM task_comments WHERE task_id=?', (tid,)).fetchone()
        assert tuple(row) == ('Alex', 'Oui, allons-y')


def test_reply_with_image_stores_attachment_and_comment(env):
    client, _ = env
    tid = create(initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, tid, reason='Question', kind='needs_input')
    image = {'name': 'test.png', 'type': 'image/png', 'data': 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ioAAAAASUVORK5CYII='}
    r = post(client, 'reply', tid, text='Voici', images=[image])
    assert r.status_code == 200, r.text
    with kbc.connect_closing(board='default') as conn:
        assert kb.get_task(conn, tid).status != 'blocked'
        attachments = kb.list_attachments(conn, tid)
        assert len(attachments) == 1 and attachments[0].content_type == 'image/png'
        comment = conn.execute('SELECT body FROM task_comments WHERE task_id=?', (tid,)).fetchone()[0]
        assert 'Voici' in comment and attachments[0].stored_path in comment


@pytest.mark.parametrize('bad', [
    {'name':'x.txt', 'type':'text/plain', 'data':'aGVsbG8='},
    {'name':'x.png', 'type':'image/png', 'data':'aGVsbG8='},
    {'name':'x.png', 'type':'image/png', 'data':'%%%invalid'},
])
def test_reply_invalid_images_do_not_write(env, bad):
    client, _ = env
    tid = create(initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, tid, reason='Question', kind='needs_input')
    valid = {'name':'x.png', 'type':'image/png', 'data':'iVBORw0KGgo='}
    r = post(client, 'reply', tid, text='yes', images=[valid, bad])
    assert r.status_code == 400
    with kbc.connect_closing(board='default') as conn:
        assert kb.get_task(conn, tid).status == 'blocked'
        assert not kb.list_attachments(conn, tid)
        assert not conn.execute('SELECT * FROM task_comments WHERE task_id=?', (tid,)).fetchall()


def test_reply_image_only_and_limit(env):
    client, _ = env
    tid = create(initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, tid, reason='Question', kind='needs_input')
    image = {'name':'x.png', 'type':'image/png', 'data':'iVBORw0KGgo='}
    assert post(client, 'reply', tid, text='', images=[image]*5).status_code in (400, 422)
    r = post(client, 'reply', tid, text='', images=[image])
    assert r.status_code == 200
    with kbc.connect_closing(board='default') as conn:
        attachment = kb.list_attachments(conn, tid)[0]
        assert attachment.stored_path in conn.execute('SELECT body FROM task_comments WHERE task_id=?', (tid,)).fetchone()[0]
        assert kb.get_task(conn, tid).status != 'blocked'


def test_reply_oversize_image_does_not_write(env):
    import base64
    client, _ = env
    tid = create(initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, tid, reason='Question', kind='needs_input')
    data = base64.b64encode(b'\x89PNG' + b'x' * (10 * 1024 * 1024)).decode()
    r = post(client, 'reply', tid, text='', images=[{'name':'large.png', 'type':'image/png', 'data':data}])
    assert r.status_code == 400
    with kbc.connect_closing(board='default') as conn:
        assert kb.get_task(conn, tid).status == 'blocked'
        assert not kb.list_attachments(conn, tid)


def test_abandon_archives_with_reason(env):
    client, _ = env
    tid = create(triage=True)
    r = post(client, 'abandon', tid, reason='Plus utile')
    assert r.status_code == 200, r.text
    with kbc.connect_closing(board='default') as conn:
        assert kb.get_task(conn, tid).status == 'archived'
        assert conn.execute('SELECT body FROM task_comments WHERE task_id=?', (tid,)).fetchone()[0] == 'Abandonné : Plus utile'


def test_unknown_profile_rejected(env):
    client, _ = env
    tid = create(initial_status='ready')
    assert post(client, 'reassign', tid, assignee='inconnu-impossible').status_code in (400, 422)


def test_wrong_status_and_missing_board(env):
    client, _ = env
    tid = create(initial_status='ready')
    assert post(client, 'reply', tid, text='Oui').status_code == 409
    assert client.post('/resume', json={'board':'absent','task_id':tid}).status_code == 404


def test_fallback_question_and_read_only_get(env):
    client, pid = env
    tid = create(project_id=pid, initial_status='blocked', body='**Next action:** Quelle option choisir ?\n**Outcome:** Une décision')
    with kbc.connect_closing(board='default') as conn:
        before = conn.execute('SELECT count(*) FROM task_events').fetchone()[0]
    response = client.get('/overview')
    assert response.status_code == 200, response.text
    item = next(x for x in response.json()['a_toi'] if x['task_id'] == tid)
    assert item['question'] == 'Quelle option choisir ?'
    assert item['sub'] == 'Une décision'
    with kbc.connect_closing(board='default') as conn:
        assert conn.execute('SELECT count(*) FROM task_events').fetchone()[0] == before


def test_asks_lead_with_what_tells_cards_apart(env):
    # Four try cards share the same first action: each one carries its own title, kept
    # without the shared « dire oui ou quoi changer » tail; names in « » keep their build hash.
    client, pid = env
    ids = [create(project_id=pid, initial_status='blocked', title=f'Lancer « Lumen {h} » : jouer les chapitres {c}, dire oui ou quoi changer',
                  body=f'**Next action:** Sur le Mac, double-clic sur « Lumen {h} » (Bureau). Build admin.')
           for h, c in (('88d192440', '3 et 4'), ('cb10136a1', '5 et 6'))]
    items = {a['task_id']: a for a in client.get('/overview').json()['a_toi']}
    assert [items[i]['title'] for i in ids] == ['Lancer « Lumen 88d192440 » : jouer les chapitres 3 et 4',
                                                'Lancer « Lumen cb10136a1 » : jouer les chapitres 5 et 6']
    assert items[ids[0]]['question'] == 'Sur le Mac, double-clic sur « Lumen 88d192440 » (Bureau).'


def test_readable_drops_ids_and_hash_residue(env):
    api = sys.modules['pilotage_test_api']
    text = api.readable("GO — payments review PASS for `origin/wt/t_d4384d69` (d0bb3b8, 66676cb, c8d6285). Next sentence.")
    assert text == 'GO — payments review PASS for.'
    assert api.readable('Orbit main @ 1a2b3c4 is pushed') == 'Orbit main is pushed'


def test_feedback_creates_builder_card_with_rule(env, tmp_path):
    client, pid = env
    from hermes_cli.kanban_db_boards import create_board
    create_board('work')
    text = "Ajoute un export CSV\nsur la page Pilotage"
    r = client.post('/feedback', json={'text': text, 'project': 'recipe-box'})
    assert r.status_code == 200, r.text
    tid = r.json()['task_id']
    with kbc.connect_closing(board='work') as conn:
        t = kb.get_task(conn, tid)
    assert t.assignee == 'builder' and t.status in ('ready', 'todo')
    assert t.project_id == pid and t.workspace_kind == 'worktree'
    assert t.workspace_path.startswith(str(tmp_path / 'workspaces/example-repo/ajoute-un-export-csv-'))
    assert "Si la demande est ambiguë, bloquer (`needs_input`) avec une seule question ; sinon l'implémenter." in t.body
    assert '> Ajoute un export CSV\n> sur la page Pilotage' in t.body
    assert client.post('/feedback', json={'text': '  '}).status_code == 400
    assert client.post('/feedback', json={'text': 'x', 'project': 'absent'}).status_code == 400
    assert {'id': pid, 'slug': 'recipe-box', 'name': 'Recipe Box', 'path': '', 'logo': None} in client.get('/overview').json()['projects']


def test_feedback_images_become_card_attachments(env):
    # Owner, 20/12: « je voudrais pouvoir joindre des images à ces demandes de feedback ». The images are stored
    # as the card's attachments and the body names each one with its path, so the worker can open it.
    client, _ = env
    from hermes_cli.kanban_db_boards import create_board
    create_board('work')
    png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ioAAAAASUVORK5CYII='
    r = client.post('/feedback', json={'text': 'Le bouton déborde', 'images': [{'name': 'capture.png', 'type': 'image/png', 'data': png}]})
    assert r.status_code == 200, r.text
    tid = r.json()['task_id']
    with kbc.connect_closing(board='work') as conn:
        t = kb.get_task(conn, tid)
        attachments = kb.list_attachments(conn, tid)
        count = conn.execute('SELECT count(*) FROM tasks').fetchone()[0]
    assert [a.content_type for a in attachments] == ['image/png']
    assert Path(attachments[0].stored_path).read_bytes() == base64.b64decode(png)
    assert '**Images jointes :**' in t.body and f'- capture.png : {attachments[0].stored_path}' in t.body
    # A bad image refuses the whole request: no card, no file.
    bad = client.post('/feedback', json={'text': 'x', 'images': [{'name': 'x.png', 'type': 'image/png', 'data': 'aGVsbG8='}]})
    assert bad.status_code == 400
    assert client.post('/feedback', json={'text': 'x', 'images': [{'name': 'x.png', 'type': 'image/png', 'data': png}] * 5}).status_code in (400, 422)
    with kbc.connect_closing(board='work') as conn:
        assert conn.execute('SELECT count(*) FROM tasks').fetchone()[0] == count


def test_products_route_exists_and_handles_missing_token(env):
    client, _ = env
    response = client.get('/products')
    assert response.status_code == 200
    assert isinstance(response.json()['products'], list)


def public_fixture(env, monkeypatch):
    from types import SimpleNamespace
    api = sys.modules['pilotage_test_api']
    p = SimpleNamespace(id=env[1], slug='recipe-box', name='Recipe Box', primary_path='/synthetic', board_slug='default')
    monkeypatch.setattr(api, 'native_projects', lambda:[p])
    manifest = {'project':p.slug, 'feedback':'bebe', 'site':'https://example.test', 'legal':['/legal'], 'links':{},
                'kpis':{'inscrits':{'d1':'lumen', 'sql':'SELECT 1', 'label':'inscriptions'}}}
    monkeypatch.setattr(api, 'git_show', lambda path, name: json.dumps(manifest) if name == 'pilotage.json' else '## Objectif\nNotre objectif. Une suite.')
    rows = [{'slug':'bebe','name':'Bébé','hermes_project':p.slug,'site_url':p.slug,'analytics_url':'siteTag~in='+'a'*32,'enabled':1},
            {'slug':'seul','name':'Seul','hermes_project':None,'site_url':'https://seul.test','analytics_url':None,'enabled':1}]
    def d1(token, database, sql, params=()):
        if 'FROM projects' in sql: return rows
        if 'FROM usage_events' in sql: return [
            {'project':'bebe','event':'download','week':1,'before':2,'recent':1},
            {'project':'bebe','event':'start','week':3,'before':0,'recent':1},
            {'project':'bebe','event':'old','week':0,'before':0,'recent':1}]
        if 'FROM feedback' in sql: return [{'project':'bebe','week':3,'before':1}]
        if 'FROM interest' in sql: return [{'project':'seul','week':2,'before':0,'total':3}]
        return [{'week':7,'before':5,'total':20}]
    monkeypatch.setattr(api, 'd1_query', d1)
    monkeypatch.setattr(api, 'database_names', lambda token:{'lumen':'db'})
    monkeypatch.setattr(api, 'wa_query', lambda *args:{'week':9,'before':6,'source':'Web Analytics'})
    monkeypatch.setattr(api, 'http_fetch', lambda url: (404,'',{}) if url.endswith('/legal') else (200,'<script src="cloudflareinsights.com/beacon" data-project="bebe"></script>',{}))
    monkeypatch.setattr(api, 'gatus_fetch', lambda:[])
    return api


def test_manifest_urls_are_untrusted(env, monkeypatch):
    api = public_fixture(env, monkeypatch)
    manifest = {'project': 'recipe-box', 'site': 'javascript:alert(1)',
                'links': {'admin': 'file:///etc/passwd', 'logs': 'https://user:pw@example.com/'},
                'legal': ['http://169.254.169.254/', {'path': '/bad'}]}
    monkeypatch.setattr(api, 'git_show', lambda path, name: json.dumps(manifest) if name == 'pilotage.json' else '')
    calls = []
    monkeypatch.setattr(api, 'http_fetch', lambda url: (calls.append(url) or (200, '', {})))
    response = env[0].get('/products/recipe-box')
    assert response.status_code == 200, response.text
    result = response.json()
    assert result['site'] is None
    assert 'missing' in result['links']['site']
    assert 'missing' in result['links']['admin']
    assert 'missing' in result['links']['logs']
    assert not calls
    security = next(a for a in result['aspects'] if a['key'] == 'securite')
    assert next(c for c in security['checks'] if c['label'] == 'http://169.254.169.254/')['ok'] is False
    assert all(not isinstance(c['label'], dict) for c in security['checks'])


def test_absolute_legal_entries_never_leave_the_product_host(env, monkeypatch):
    # Review of the catalog PR: an absolute `legal` entry overrode the product host through urljoin.
    api = public_fixture(env, monkeypatch)
    manifest = {'project': 'recipe-box', 'site': 'https://recipes.example.com/app',
                'legal': ['http://169.254.169.254/latest/meta-data', 'file:///etc/passwd', '/mentions']}
    monkeypatch.setattr(api, 'git_show', lambda path, name: json.dumps(manifest) if name == 'pilotage.json' else '')
    calls = []
    monkeypatch.setattr(api, 'http_fetch', lambda url: (calls.append(url) or (200, '', {})))
    response = env[0].get('/products/recipe-box')
    assert response.status_code == 200, response.text
    assert sorted(calls) == ['https://recipes.example.com/app', 'https://recipes.example.com/llms.txt',
                             'https://recipes.example.com/mentions', 'https://recipes.example.com/sitemap.xml']
    security = next(a for a in response.json()['aspects'] if a['key'] == 'securite')
    by_label = {c['label']: c['ok'] for c in security['checks']}
    assert by_label['http://169.254.169.254/latest/meta-data'] is False and by_label['file:///etc/passwd'] is False
    assert by_label['/mentions'] is True


def test_usage_codes_group_in_sql_and_keep_latest_label(env, monkeypatch):
    import sqlite3
    api = public_fixture(env, monkeypatch)
    original = api.d1_query
    now = int(api.time.time())
    db = sqlite3.connect(':memory:', check_same_thread=False)
    db.row_factory = sqlite3.Row
    db.execute('CREATE TABLE usage_events(project TEXT,event TEXT,code TEXT,label TEXT,created_at INTEGER)')
    db.executemany('INSERT INTO usage_events VALUES(?,?,?,?,?)', [
        ('bebe','start','start','old label',now-200),
        ('bebe','finish','start','chapters finished',now-100),
        ('bebe','view','view','stories opened',now-150),
        ('bebe','start',None,None,now-50),
        ('bebe','finish','start','previous label',now-api.WEEK-100),
        ('seul','start','start','other project',now-70),
    ])
    def d1(token, database, sql, params=()):
        if 'FROM usage_events' in sql:
            return [dict(row) for row in db.execute(sql, params)]
        return original(token, database, sql, params)
    monkeypatch.setattr(api, 'd1_query', d1)
    products = env[0].get('/products').json()['products']
    actions = next(p for p in products if p['slug'] == 'recipe-box')['kpis']['actions']
    assert (actions['week'], actions['before']) == (4, 1)
    coded = next(e for e in actions['events'] if e.get('code') == 'start')
    assert coded == {'event':'finish','code':'start','label':'chapters finished','week':2,'before':1}
    assert {'event':'start','week':1,'before':0} in actions['events']
    assert next(e for e in actions['events'] if e.get('code') == 'view')['label'] == 'stories opened'
    assert next(p for p in products if p['slug'] == 'seul')['kpis']['actions']['events'][0]['label'] == 'other project'
    db.close()


def test_products_merge_and_compare_weeks(env, monkeypatch):
    public_fixture(env, monkeypatch)
    response = env[0].get('/products')
    assert response.status_code == 200
    products = response.json()['products']
    assert [p['slug'] for p in products] == ['recipe-box','seul']
    assert products[0]['kpis']['visites']['before'] == 6
    actions = products[0]['kpis']['actions']
    assert actions['week'] == 4 and actions['before'] == 2
    assert actions['events'] == [{'event':'start','week':3,'before':0}, {'event':'download','week':1,'before':2}]
    assert all(sum(e[period] for e in actions['events']) == actions[period] for period in ('week','before'))
    assert products[1]['kpis']['actions']['events'] == []
    assert products[0]['kpis']['retours']['before'] == 1
    assert products[0]['kpis']['inscrits']['total'] == 20
    assert products[1]['project'] is None
    assert {k: v for k, v in products[1]['kpis']['inscrits'].items() if k != 'about'} == {'week':2,'before':0,'total':3,'source':"liste d'intérêt feedback-db"}


def test_every_figure_says_what_it_counts(env, monkeypatch):
    # The action counter differs by project and needs a clear definition.
    api = public_fixture(env, monkeypatch)
    products = env[0].get('/products').json()['products']
    own, alone = products
    assert own['kpis']['actions']['about'] == {
        'counts': "Usages anonymes du produit (visites, lancements, clics…). Clique sur le chiffre pour le détail.", 'source': 'feedback-db'}
    assert own['kpis']['visites']['about']['source'] == 'Cloudflare Web Analytics'
    assert own['kpis']['retours']['about']['counts'].startswith('Retours reçus par le widget')
    # A product's own KPI without `description`: label and source, never a silent figure.
    assert own['kpis']['inscrits']['about'] == {'counts': None, 'source': 'lumen'}
    # Missing figures still say what they would count.
    assert alone['kpis']['actions']['about']['counts'].startswith("Usages anonymes")
    assert alone['kpis']['prospects']['about']['counts']
    # With `description`, that sentence is the definition.
    manifest = {'project':'recipe-box', 'feedback':'bebe', 'site':'https://example.test', 'links':{},
                'kpis':{'actions':{'d1':'lumen', 'sql':'SELECT 1', 'label':'cours terminés',
                                   'description':'Cours dont completedAt tombe dans la période.'}}}
    monkeypatch.setattr(api, 'git_show', lambda path, name: json.dumps(manifest) if name == 'pilotage.json' else '')
    actions = env[0].get('/products').json()['products'][0]['kpis']['actions']
    assert actions['label'] == 'cours terminés'
    assert 'events' not in actions
    assert actions['about'] == {'counts': 'Cours dont completedAt tombe dans la période.', 'source': 'lumen'}
    detail = env[0].get('/products/recipe-box').json()
    usage = next(a for a in detail['aspects'] if a['key'] == 'usage')
    assert usage['about'] == actions['about']
    assert usage['numbers'][0]['value'] == 7
    # A missing custom definition must not claim the default event semantics.
    del manifest['kpis']['actions']['description']
    detail = env[0].get('/products/recipe-box').json()
    usage = next(a for a in detail['aspects'] if a['key'] == 'usage')
    assert usage['about'] == {'counts': None, 'source': 'lumen'}
    # Projects with the default counter keep the actual feedback-event definition.
    default_detail = env[0].get('/products/seul').json()
    default_usage = next(a for a in default_detail['aspects'] if a['key'] == 'usage')
    assert default_usage['about'] == alone['kpis']['actions']['about']


def test_product_checks_cards_and_real_site_results(env, monkeypatch):
    public_fixture(env, monkeypatch)
    audit = create(title='Audit de sécurité', project_id=env[1], assignee='reviewer')
    competitor = create(title='Étudier les concurrents', project_id=env[1])
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='done' WHERE id IN (?,?)", (audit, competitor))
    response = env[0].get('/products/recipe-box')
    assert response.status_code == 200, response.text
    aspects = {x['key']:x for x in response.json()['aspects']}
    assert aspects['strategie']['state'] == 'encours'
    assert any(c['task_id'] == audit for c in aspects['securite']['cards'])
    assert next(c for c in aspects['securite']['checks'] if c['label'] == 'Audit de sécurité')['ok'] is True
    assert next(c for c in aspects['securite']['checks'] if c['label'] == '/legal')['ok'] is False
    assert aspects['supervision']['state'] == 'manque' and aspects['supervision']['create']
    assert aspects['retours']['state'] == 'ok'
    assert env[0].get('/products/absent').status_code == 404
    api = sys.modules['pilotage_test_api']
    previous = api.git_show
    monkeypatch.setattr(api, 'git_show', lambda path, name: previous(path, name) if name != 'README.md' else '## Objectif\n100 utilisateurs.\n## Lancement\nMode C — Je la fais : on construit tout de suite.')
    product = env[0].get('/products/recipe-box').json()
    assert product['mode']['mode'] == 'C'
    assert next(a for a in product['aspects'] if a['key'] == 'strategie')['state'] == 'ok'


def test_missing_cloudflare_keeps_manifest_product(env, monkeypatch):
    api = public_fixture(env, monkeypatch)
    def unavailable(*args, **kwargs): raise RuntimeError('jeton absent')
    monkeypatch.setattr(api, 'd1_query', unavailable)
    monkeypatch.setattr(api, 'database_names', unavailable)
    result = env[0].get('/products')
    assert result.status_code == 200
    product = result.json()['products'][0]
    assert 'missing' in product['kpis']['actions']
    assert 'events' not in product['kpis']['actions']
    assert 'missing' in product['kpis']['inscrits']


def test_shared_request_card_idempotence_and_source(env):
    from hermes_cli.kanban_db_boards import create_board
    create_board('work')
    api = sys.modules['pilotage_test_api']
    kwargs = dict(project='recipe-box', source='CRM intake form', idempotency_key='crm-request:synthetic')
    tid = api.create_request_card('Une demande fictive', **kwargs)
    assert api.create_request_card('Une demande fictive', **kwargs) == tid
    with kbc.connect_closing(board='work') as conn:
        task = kb.get_task(conn, tid)
        assert 'CRM intake form' in task.body
        assert task.project_id == env[1]

@pytest.mark.parametrize('line,mode', [('Mode A — tester', 'A'), ('Mode B', 'B'), ('Mode C', 'C'), ("Tester l'idée", 'A'), ('Rassembler des prospects', 'B'), ('Je la fais', 'C')])
def test_launch_mode(env, line, mode):
    api = sys.modules['pilotage_test_api']
    assert api.launch_mode('## Lancement\n'+line)['mode'] == mode
    assert api.launch_mode('## Lancement\n') is None


def test_create_aspect_card_and_idempotence(env, monkeypatch, tmp_path):
    from hermes_cli.kanban_db_boards import create_board
    create_board('work')
    public_fixture(env, monkeypatch)
    client, pid = env
    r = client.post('/products/recipe-box/card',json={'aspect':'usage'})
    assert r.status_code == 200, r.text
    result=r.json()
    assert result['board'] == 'work'
    assert client.post('/products/recipe-box/card',json={'aspect':'usage'}).json()['task_id'] == result['task_id']
    with kbc.connect_closing(board='work') as conn:
        t=kb.get_task(conn,result['task_id'])
        assert t.project_id == pid and t.assignee == 'builder' and t.workspace_kind == 'worktree'
        assert t.workspace_path.startswith(str(tmp_path / 'workspaces/example-repo/recipe-box-'))
    assert client.post('/products/recipe-box/card',json={'aspect':'bad'}).status_code == 400
    assert client.post('/products/seul/card',json={'aspect':'usage'}).status_code == 400


def test_crm_card_is_listed_even_for_another_project(env, monkeypatch):
    from types import SimpleNamespace
    api=public_fixture(env,monkeypatch)
    t=SimpleNamespace(id=api.config()['products']['crm']['card'],title='Make the CRM the single source',status='todo',assignee='builder',completed_at=None,started_at=None,created_at=1)
    monkeypatch.setattr(api,'crm_card',lambda:('work',t))
    aspect=next(a for a in env[0].get('/products/recipe-box').json()['aspects'] if a['key']=='prospects')
    assert aspect['state'] == 'encours'
    assert aspect['cards'][0]['task_id'] == api.config()['products']['crm']['card']
    assert aspect['create'] is None
    t.status='done'
    aspect=next(a for a in env[0].get('/products/recipe-box').json()['aspects'] if a['key']=='prospects')
    assert next(c for c in aspect['checks'] if c['label']=='CRM multi-projet')['ok'] is True


def test_product_extra_queries_select_only_counts(env, monkeypatch):
    import sqlite3
    api = public_fixture(env, monkeypatch)
    original=api.d1_query; sqls=[]
    db=sqlite3.connect(':memory:',check_same_thread=False)
    db.row_factory=sqlite3.Row
    db.executescript('''CREATE TABLE usage_events(project,created_at,features,event,code,label);
      CREATE TABLE feedback(project,status); CREATE TABLE interest(project,confirmed_at,utm_source);''')
    now=int(time.time())
    db.executemany('INSERT INTO usage_events(project,created_at,features,event) VALUES (?,?,?,?)', [('bebe',now-30,'["src-forum","src-test"]','ouvrir'),('bebe',now-20,'["src-forum"]','ouvrir'),('bebe',now-8*86400,'[]','download'),('bebe',now-20*86400,'[]','old')])
    db.execute("INSERT INTO feedback VALUES ('bebe','new')")
    db.execute("INSERT INTO interest VALUES ('bebe',?,'forum')",(now-10,))
    def capture(token, database, sql, params=()):
        sqls.append(sql)
        if 'project=?1' in sql or 'GROUP BY project, code IS NULL' in sql:
            return [dict(row) for row in db.execute(sql,params)]
        return original(token,database,sql,params)
    monkeypatch.setattr(api,'d1_query',capture)
    response=env[0].get('/products/recipe-box')
    assert response.status_code == 200
    aspects={x['key']:x for x in response.json()['aspects']}
    assert {'label':'Source : forum','value':2} in aspects['acquisition']['numbers']
    assert aspects['usage']['events'] == response.json()['kpis']['actions']['events']
    assert aspects['usage']['events'] == [{'event':'ouvrir','week':2,'before':0}, {'event':'download','week':0,'before':1}]
    assert response.json()['kpis']['actions']['week'] == 2
    assert response.json()['kpis']['actions']['before'] == 1
    assert not any(n.get('label','').startswith('Action :') for n in aspects['usage']['numbers'])
    assert {'label':'À traiter','value':1} in aspects['retours']['numbers']
    assert {'label':'Inscrits confirmés','value':1} in aspects['prospects']['numbers']
    assert aspects['retours']['summary'].endswith('1 à traiter.')
    assert aspects['prospects']['summary'].startswith('1 inscrit confirmé ;')
    assert any('json_each' in s for s in sqls)
    import re
    assert not any(re.search(r'\b(email|text|need|ip_hash)\b',s,re.I) for s in sqls)


def test_summaries_state_real_facts_in_french(env, monkeypatch):
    api = public_fixture(env, monkeypatch)
    assert api.de('Équipe Exemple') == 'd’Équipe Exemple' and api.de('Lumen') == 'de Lumen'
    aspects = {x['key']:x for x in env[0].get('/products/recipe-box').json()['aspects']}
    assert 'visite' in aspects['acquisition']['summary'] and 'pas encore de campagne' in aspects['acquisition']['summary']
    assert aspects['securite']['summary'].startswith('Pas encore d’audit, pages en erreur : /legal')


def test_project_state_does_not_modify_projects_database(env):
    client, _ = env
    path = projects_db.projects_db_path()
    before = path.read_bytes()
    image = {'name': 'logo.png', 'type': 'image/png', 'data': base64.b64encode(b'\x89PNGexample').decode()}
    assert client.post('/projects/recipe-box/de-cote', json={'months': None}).status_code == 200
    assert client.post('/projects/recipe-box/logo', json={'image': image}).status_code == 200
    assert client.get('/logos').json()['logos']['recipe-box']['src'].startswith('data:image/png;')
    assert path.read_bytes() == before
    with projects_db.connect_closing() as conn:
        assert conn.execute("SELECT count(*) FROM project_meta WHERE key LIKE 'pilotage:%'").fetchone()[0] == 0


def test_project_logo_set_read_and_remove(env):
    import hashlib
    client, _ = env
    data = b'\x89PNG' + b'example'
    image = {'name': 'logo.png', 'type': 'image/png', 'data': base64.b64encode(data).decode()}
    version = hashlib.sha256(data).hexdigest()[:12]
    result = client.post('/projects/recipe-box/logo', json={'image': image})
    assert result.status_code == 200 and result.json()['logo'] == version
    project = next(p for p in client.get('/overview').json()['projects'] if p['slug'] == 'recipe-box')
    assert project['logo'] == version and 'src' not in project
    assert client.get('/logos').json()['logos']['recipe-box'] == {'v': version, 'src': 'data:image/png;base64,' + image['data']}
    assert client.post('/projects/recipe-box/logo', json={'image': None}).json()['logo'] is None
    assert client.get('/logos').json()['logos'] == {}
    assert next(p for p in client.get('/overview').json()['projects'] if p['slug'] == 'recipe-box')['logo'] is None


def test_project_logo_refusals_do_not_store(env):
    client, _ = env
    image = {'name': 'logo.png', 'type': 'image/png', 'data': 'bad!'}
    assert client.post('/projects/recipe-box/logo', json={'image': image}).status_code == 400
    image['data'] = base64.b64encode(b'\x89PNG' + b'x' * (256 * 1024)).decode()
    assert client.post('/projects/recipe-box/logo', json={'image': image}).status_code == 400
    assert client.post('/projects/missing/logo', json={'image': None}).status_code == 404
    with projects_db.connect_closing() as conn:
        archived = projects_db.create_project(conn, name='Garden', slug='garden')
        projects_db.archive_project(conn, archived)
    assert client.post('/projects/garden/logo', json={'image': None}).status_code == 404
    assert client.get('/logos').json()['logos'] == {}
    with projects_db.connect_closing() as conn:
        assert conn.execute("SELECT count(*) FROM project_meta WHERE key LIKE 'pilotage:logo:%'").fetchone()[0] == 0


def test_project_set_aside_hides_it_and_its_asks_until_resumed(env):
    client, pid = env
    tid = create(project_id=pid, initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        assert kb.block_task(conn, tid, reason='Que décides-tu ?', kind='needs_input')
    data = client.get('/overview').json()
    assert data['projets'][0]['slug'] == 'recipe-box' and data['a_toi']
    r = client.post('/projects/recipe-box/de-cote', json={'months': 3})
    assert r.status_code == 200, r.text
    data = client.get('/overview').json()
    assert not data['projets'] and not data['a_toi']
    side = data['de_cote'][0]
    assert (side['slug'], side['name'], side['attend']) == ('recipe-box', 'Recipe Box', 1)
    assert side['until'] == (datetime.now(PARIS).date() + timedelta(days=91)).isoformat()
    with kbc.connect_closing(board='default') as conn:
        assert kb.get_task(conn, tid).status == 'blocked'  # cards are left untouched
    assert client.post('/projects/recipe-box/reprendre').status_code == 200
    data = client.get('/overview').json()
    assert data['projets'] and data['a_toi'] and not data['de_cote']


def test_project_set_aside_expires_and_rejects_unknown(env):
    client, pid = env
    create(project_id=pid, initial_status='ready')
    assert client.post('/projects/inconnu/de-cote', json={'months': None}).status_code == 404
    assert client.post('/projects/recipe-box/de-cote', json={'months': None}).status_code == 200
    assert client.get('/overview').json()['de_cote'][0]['until'] is None
    state_path = Path(os.environ['HERMES_HOME']) / 'plugin-data' / 'pilotage' / 'projects.json'
    state = json.loads(state_path.read_text())
    state[pid]['aside'] = {'until': '2020-01-01', 'since': 0}
    state_path.write_text(json.dumps(state))
    data = client.get('/overview').json()
    assert data['projets'] and not data['de_cote']


def test_overview_reports_the_deployed_version(env):
    client, _ = env
    manifest = json.loads((Path(__file__).resolve().parents[1] / 'dashboard/manifest.json').read_text())
    assert client.get('/overview').json()['version'] == manifest['version']


def test_overview_counts_cards_by_state_per_project(env):
    # Each project strip shows running, review, ready (+todo), blocked and done within N days.
    client, pid = env
    now = int(time.time())
    with kbc.connect_closing(board='default') as conn:
        ids = {name: kb.create_task(conn, title=name, project_id=pid) for name in
               ('run', 'rev', 'ready', 'todo', 'ask', 'dep', 'new', 'old', 'triage')}
        for name, status in (('run', 'running'), ('rev', 'review'), ('ready', 'ready'), ('todo', 'todo'), ('triage', 'triage')):
            conn.execute("UPDATE tasks SET status=? WHERE id=?", (status, ids[name]))
        conn.execute("UPDATE tasks SET status='blocked', block_kind='needs_input' WHERE id=?", (ids['ask'],))
        conn.execute("UPDATE tasks SET status='blocked', block_kind='dependency' WHERE id=?", (ids['dep'],))
        conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now - 3600, ids['new']))
        conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now - 10 * 86400, ids['old']))
    data = client.get('/overview').json()
    assert data['done_days'] == 7
    assert data['projets'][0]['counts'] == {'running': 1, 'review': 1, 'ready': 2, 'blocked': 2, 'done': 1}
    # The page's « in progress »: agents at work, the same number as the queue's; reviews apart.
    assert data['counts'] == {'running': 1, 'review': 1, 'ready': 1}
    assert client.get('/queue').json()['running']['total'] == 1
    assert [c['text'] for c in data['projets'][0]['en_cours']] == ['run'] and [c['text'] for c in data['projets'][0]['review']] == ['rev']
    wide = client.get('/overview?done_days=30').json()
    assert wide['done_days'] == 30
    assert wide['projets'][0]['counts']['done'] == 2
    assert client.get('/overview?done_days=0').status_code == 422


def test_overview_changes_since_last_visit(env):
    # 3.6: each project says what changed since `since` (the page's last visit): cards delivered,
    # blocked or created since then, each card counted once; `me` = blocked ones waiting on the owner.
    client, pid = env
    now = int(time.time())
    visit = now - 3600
    with kbc.connect_closing(board='default') as conn:
        ids = {name: kb.create_task(conn, title=name, project_id=pid) for name in
               ('shipped', 'asked', 'dep', 'fresh', 'oldask', 'olddone', 'running')}
        for name in ids:
            conn.execute("UPDATE tasks SET created_at=? WHERE id=?", (now - 86400, ids[name]))
        conn.execute("UPDATE tasks SET created_at=? WHERE id=?", (now - 60, ids['fresh']))
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (ids['running'],))
        conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now - 600, ids['shipped']))
        conn.execute("UPDATE tasks SET status='done', completed_at=? WHERE id=?", (now - 7200, ids['olddone']))
        for name, kind, at in (('asked', 'needs_input', now - 300), ('dep', 'dependency', now - 200), ('oldask', 'needs_input', now - 7200)):
            conn.execute("UPDATE tasks SET status='blocked', block_kind=? WHERE id=?", (kind, ids[name]))
            conn.execute("INSERT INTO task_events (task_id, kind, payload, created_at) VALUES (?, 'blocked', '{}', ?)", (ids[name], at))
    project = client.get(f'/overview?since={visit}').json()['projets'][0]
    assert project['changes'] == {'done': 1, 'blocked': 2, 'me': 1, 'new': 1, 'total': 4}
    # Marking everything as seen moves `since` to now: nothing has changed any more.
    assert client.get(f'/overview?since={now + 1}').json()['projets'][0]['changes']['total'] == 0
    # No visit recorded yet: no changes are reported.
    assert 'changes' not in client.get('/overview').json()['projets'][0]
    assert client.get('/overview?since=-1').status_code == 422


def test_metrics_four_figures(env):
    # La bande des quatre chiffres (docs/pilotage.md): deliveries without question cards,
    # median idea→delivery, median wait on Alex, rework share of answered tries.
    client, pid = env
    now = int(time.time())
    hour = 3600
    def done(title, created_hours_ago, done_hours_ago, **kwargs):
        tid = create(title=title, project_id=pid, initial_status='ready', **kwargs)
        with kbc.connect_closing(board='default') as conn:
            kb.complete_task(conn, tid, summary='ok')
            conn.execute('UPDATE tasks SET created_at=?, completed_at=? WHERE id=?',
                         (now - created_hours_ago * hour, now - done_hours_ago * hour, tid))
        return tid
    done('Livrer A', 3, 1, assignee='builder')
    done('Livrer B', 6, 2, assignee='builder')
    done('Livrer C', 40, 30, assignee='builder')
    done('Livrer vieux', 400, 300, assignee='builder')      # outside 7 days
    done('Dire quel prix', 5, 1, assignee='builder')         # question title
    done('Une question', 5, 1, assignee='default')           # question assignee
    yes = done('Regarder X et dire oui ou quoi changer', 2, 1, assignee='builder')
    redo = done('Essayer Y et dire oui ou quoi changer', 2, 1, assignee='builder')
    nuance = done('Regarder Z et dire oui ou quoi changer', 2, 1, assignee='builder')
    with kbc.connect_closing(board='default') as conn:
        kb.add_comment(conn, yes, 'alex', 'OK, tu peux maintenant faire la suite')
        kb.add_comment(conn, redo, 'alex', 'Le bouton est trop petit')
        kb.add_comment(conn, nuance, 'alex', 'ok mais le titre déborde')
    waiting = create(title='Attendre', project_id=pid, assignee='builder', initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.block_task(conn, waiting, reason='Quel nom ?', kind='needs_input')
        kb.unblock_task(conn, waiting)
        rows = conn.execute("SELECT id, kind FROM task_events WHERE task_id=? AND kind IN ('blocked','unblocked') ORDER BY id", (waiting,)).fetchall()
        conn.execute('UPDATE task_events SET created_at=? WHERE id=?', (now - 5 * hour, rows[0][0]))
        conn.execute('UPDATE task_events SET created_at=? WHERE id=?', (now - 2 * hour, rows[1][0]))
    data = client.get('/metrics?days=7').json()
    w = data['window']
    assert (w['livraisons'], w['idee_livraison_h']) == (3, 4.0)   # A, B, C; questions and tries left out
    assert (w['essais'], w['reprises'], w['reprise']) == (3, 2, 0.67)
    assert w['attente_h'] == 3.0 and w['attentes'] == 1
    # The last two deliveries may fall yesterday when this test runs just after midnight in Paris.
    assert len(data['curve']) == 14 and sum(day['livraisons'] for day in data['curve'][-2:]) >= 2
    assert data['projects'][0]['slug'] == 'recipe-box'
    assert client.get('/metrics?days=31').status_code == 422
    # Archiving a finished card later does not undo its delivery; an unfinished archived card never counts.
    dropped = create(title='Abandonner', project_id=pid, assignee='builder', initial_status='ready')
    with kbc.connect_closing(board='default') as conn:
        kb.archive_task(conn, conn.execute("SELECT id FROM tasks WHERE title='Livrer A'").fetchone()[0])
        kb.archive_task(conn, dropped)
    assert client.get('/metrics?days=7').json()['window']['livraisons'] == 3


def test_metrics_delivered_without_owner(env):
    # « Tickets livrés sans toi »: deliveries never blocked on the owner and never commented by him.
    client, pid = env
    def done(title, assignee='builder', block=None, comment=None):
        tid = create(title=title, project_id=pid, assignee=assignee, initial_status='ready')
        with kbc.connect_closing(board='default') as conn:
            if block:
                kb.block_task(conn, tid, reason='?', kind=block)
                kb.unblock_task(conn, tid)
            if comment:
                kb.add_comment(conn, tid, comment, 'une remarque')
            kb.complete_task(conn, tid, summary='ok')
        return tid
    done('Livrer seul')
    done('Livrer après un échec passager', block='transient')
    done('Livrer avec un commentaire de reviewer', comment='reviewer')
    done('Livrer après une question', block='needs_input')
    done('Livrer après son commentaire', comment='Desktop')
    done('Dire quel prix', comment='alex')                 # question card: not a delivery at all
    w = client.get('/metrics?days=7').json()['window']
    assert w['livraisons'] == 5
    assert (w['sans_toi'], w['sans_toi_pct']) == (3, 60.0)
    assert (w['without_owner'], w['without_owner_pct']) == (3, 60.0)
    assert client.get('/metrics?days=7').json()['curve'][-1]['sans_toi'] == 3


def test_neutral_aspect_roles_use_configured_assignees(env):
    api = sys.modules['pilotage_test_api']
    assert api.aspect_assignee("strategy") == "planner"
    assert api.aspect_assignee("growth") == "marketing"
    assert api.aspect_assignee("build") == "builder"

@pytest.mark.parametrize("title", ["Say yes", "Look at the demo", "Watch the clip", "Review the page", "Validate the build", "Try the app", "Listen to audio", "Test the build", "Choose a mode", "Decide on price", "Answer the question"])
def test_english_question_titles(env, title):
    api = sys.modules['pilotage_test_api']
    assert api.QUESTION_TITLE.match(title)


def test_english_try_and_approvals(env):
    api = sys.modules['pilotage_test_api']
    title = 'Watch the clip and say yes or what to change'
    assert api.TRY_TITLE.search(title)
    assert api.essential(title) == 'Watch the clip'
    for reply in ['yes', 'ok', 'lgtm', 'approved', 'looks good', 'go']:
        assert api.approval(reply)
    for reply in ['yes but no', 'ok except this', 'approved however change this']:
        assert not api.approval(reply)

def test_english_error_and_request_rule(env, monkeypatch, tmp_path):
    config = tmp_path / 'english.yaml'
    config.write_text('language: en\n')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(config))
    client, _ = env
    assert client.get('/history?project=missing').json()['detail'] == 'Project not found.'
    api = sys.modules['pilotage_test_api']
    assert api.t('feedback_rule').startswith('If the request is unclear')
    assert api.t('missing_data') == 'Data unavailable'

@pytest.mark.parametrize('aspect,title', [('strategie','Launch strategy'), ('acquisition','Campaign plans'), ('usage','Analytics events'), ('retours','Collect feedback'), ('prospects','Prospect list'), ('revenus','Pricing and payment'), ('supervision','Monitor services')])
def test_english_aspect_matching(env, aspect, title):
    from types import SimpleNamespace
    api = sys.modules['pilotage_test_api']
    assert api.aspect_matches(aspect, SimpleNamespace(title=title, assignee=None))

def test_english_request_card(env, monkeypatch, tmp_path):
    import yaml
    client, _ = env
    config = {'language': 'en', 'requests': {'enabled': True, 'board': 'default', 'assignee': 'builder'}}
    path = tmp_path / 'en.yaml'; path.write_text(yaml.safe_dump(config))
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    res = client.post('/feedback', json={'text': 'Build a page'})
    assert res.status_code == 200
    with kbc.connect_closing(board='default') as conn:
        card = kb.get_task(conn, res.json()['task_id'])
    assert card.title == 'Request: Build a page'
    assert 'Request from user' in card.body
    assert 'If the request is unclear' in card.body


def test_english_park_round_trip_and_abandon(env, tmp_path):
    import yaml
    client, _ = env
    path = tmp_path / 'pilotage.yaml'
    cfg = yaml.safe_load(path.read_text()); cfg['language'] = 'en'
    path.write_text(yaml.safe_dump(cfg))
    tid = create(initial_status='ready')
    assert post(client, 'park', tid, months=1).status_code == 200
    with kbc.connect_closing(board='default') as conn:
        event = conn.execute("SELECT id, payload FROM task_events WHERE task_id=? AND kind='scheduled' ORDER BY id DESC", (tid,)).fetchone()
        payload = json.loads(event['payload'])
        assert payload['reason'].startswith('Parked until ')
        payload['reason'] = 'Parked until 2020-01-01'
        conn.execute('UPDATE task_events SET payload=? WHERE id=?', (json.dumps(payload), event['id']))
    assert any(x['task_id'] == tid for x in client.get('/overview').json()['a_trier'])
    assert post(client, 'abandon', tid, reason='No longer needed').status_code == 200
    with kbc.connect_closing(board='default') as conn:
        assert conn.execute('SELECT body FROM task_comments WHERE task_id=?', (tid,)).fetchone()[0] == 'Abandoned: No longer needed'


def test_english_aspect_labels_and_optional_launch_skill(env, tmp_path, monkeypatch):
    import yaml
    from types import SimpleNamespace
    api = sys.modules['pilotage_test_api']
    path = tmp_path / 'pilotage.yaml'
    cfg = yaml.safe_load(path.read_text()); cfg['language'] = 'en'; cfg['products']['board'] = 'default'
    path.write_text(yaml.safe_dump(cfg))
    product = {'slug':'recipe-box', 'name':'Recipe Box', 'site':None, 'mode':None, 'objective':None,
               'kpis':{k:{} for k in ('visites','actions','retours')}}
    entry = {'product':product, 'manifest':{}, 'row':None, 'feedback_slug':None,
             'native':SimpleNamespace(id=env[1], primary_path=None), 'usage_recent':False}
    aspects = api.aspects(entry, [], [], (None,'',{}), {}, {'interest':{'total':2}}, {}, None)
    by_key = {a['key']:a for a in aspects}
    assert by_key['securite']['label'] == 'Security'
    assert by_key['prospects']['summary'].startswith('2 sign-ups confirmed;')
    assert by_key['strategie']['create']['title'] == 'Choose the launch mode for Recipe Box'
    monkeypatch.setattr(api, '_products_data', lambda token: (0, [], [entry]))
    response = env[0].post('/products/recipe-box/card', json={'aspect':'strategie'})
    assert response.status_code == 200, response.text
    with kbc.connect_closing(board='default') as conn:
        card = kb.get_task(conn, response.json()['task_id'])
    assert 'public-product-launch' not in card.body and 'Follow the' not in card.body
    cfg['products']['launch_skill'] = 'public-product-launch'
    path.write_text(yaml.safe_dump(cfg))
    response = env[0].post('/products/recipe-box/card', json={'aspect':'usage'})
    assert response.status_code == 200, response.text
    with kbc.connect_closing(board='default') as conn:
        card = kb.get_task(conn, response.json()['task_id'])
    assert 'Follow the `public-product-launch` skill (items 15).' in card.body


def test_projects_carry_the_folder_a_new_thread_opens_in(env, tmp_path):
    # « Nouveau thread » opens a Hermes session in the project's primary folder: Hermes files
    # sessions under a native project by that folder.
    client, _ = env
    main, extra = tmp_path / 'atlas-main', tmp_path / 'atlas-site'
    main.mkdir(); extra.mkdir()
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Atlas', slug='atlas', folders=[str(extra), str(main)], primary_path=str(main))
    projects = {p['slug']: p for p in client.get('/overview').json()['projects']}
    assert projects['atlas']['path'] == str(main)


GOALS = {
    'vision_then_stage': ("# X\n\n## Objectif\n\nLumen fait comprendre l'IA aux grands débutants.\n\n"
                          "**Palier en cours — avant le 31/03/2027 :** 50 personnes terminent un cours. Mesure : `npm run stats`.\n\n## Stack\nTanStack 1",
                          {'target': 'Palier en cours — avant le 31/03/2027 : 50 personnes terminent un cours.', 'vision': "Lumen fait comprendre l'IA aux grands débutants."}),
    'wrapped_first_line': ("## Objective\nGrow it: by the end of\nDecember 2026, three friends answer.\n",
                           {'target': 'Grow it: by the end of December 2026, three friends answer.', 'vision': None}),
    'numbered_stages': ("## Objective\n\nGet it used first.\n\n1. **Free phase:** 50 announcements by 31 March 2027.\n2. **Paid:** 10 €.\n",
                        {'target': 'Free phase: 50 announcements by 31 March 2027.', 'vision': 'Get it used first.'}),
    'no_figure': ("## Objectif\n\nDonner un site à chaque entreprise.\n", {'target': None, 'vision': 'Donner un site à chaque entreprise.'}),
    'no_section': ('# Seul\n\nRien.', None),
}


@pytest.mark.parametrize('case', GOALS)
def test_project_goal_reads_the_measurable_line(env, case):
    readme, expected = GOALS[case]
    assert sys.modules['pilotage_test_api'].project_goal(readme) == expected


def test_project_detail_reads_the_primary_folder_readme(env, tmp_path):
    client, _ = env
    folder = tmp_path / 'atlas'
    folder.mkdir()
    (folder / 'README.md').write_text('# Atlas\n\n## Objectif\n\n20 cartes livrées avant le 1er mars 2027.\n', encoding='utf-8')
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Atlas', slug='atlas', primary_path=str(folder))
    r = client.get('/projects/atlas')
    assert r.status_code == 200, r.text
    assert r.json()['objective'] == {'target': '20 cartes livrées avant le 1er mars 2027.', 'vision': None}
    assert client.get('/projects/recipe-box').json()['objective'] is None
    assert client.get('/projects/absent').status_code == 404


def test_new_card_is_triage_on_the_project_board_with_nothing_started(env, tmp_path):
    client, _ = env
    from hermes_cli.kanban_db_boards import create_board
    create_board('games')
    real = tmp_path / 'game_repos' / 'drive_game'
    (real / '.git').mkdir(parents=True)
    (tmp_path / 'repos').mkdir()
    (tmp_path / 'repos' / 'drive').symlink_to(real)
    with projects_db.connect_closing() as conn:
        pid = projects_db.create_project(conn, name='Drive', slug='drive-game', primary_path=str(real), board_slug='games')
    r = client.post('/projects/drive-game/card', json={'title': '  Ajouter la pluie ', 'text': 'Sur le lac,\nle soir.'})
    assert r.status_code == 200, r.text
    out = r.json()
    assert out['board'] == 'games'
    with kbc.connect_closing(board='games') as conn:
        t = kb.get_task(conn, out['task_id'])
    assert (t.title, t.body, t.status, t.assignee, t.project_id) == ('Ajouter la pluie', 'Sur le lac,\nle soir.', 'triage', None, pid)
    assert t.created_by == 'Alex' and t.workspace_kind == 'worktree'
    assert t.workspace_path.startswith(str(tmp_path / 'workspaces/drive/ajouter-la-pluie-'))
    again = client.post('/projects/drive-game/card', json={'title': 'Ajouter la pluie', 'text': 'Sur le lac,\nle soir.'})
    assert again.json()['task_id'] == out['task_id']
    assert client.post('/projects/drive-game/card', json={'title': '  ', 'text': 'x'}).status_code == 400
    assert client.post('/projects/absent/card', json={'title': 'x'}).status_code == 404


def test_new_card_without_project_board_or_repo(env, tmp_path):
    # No board of its own and no Git folder: the card goes to the requests board of the settings, as scratch.
    client, pid = env
    from hermes_cli.kanban_db_boards import create_board
    board = sys.modules['pilotage_test_api'].config()['requests']['board']
    if board != 'default':
        create_board(board)
    r = client.post('/projects/recipe-box/card', json={'title': 'Idée'})
    assert r.status_code == 200, r.text
    assert r.json()['board'] == board
    with kbc.connect_closing(board=board) as conn:
        t = kb.get_task(conn, r.json()['task_id'])
    assert (t.status, t.assignee, t.project_id, t.workspace_kind) == ('triage', None, pid, 'scratch')


def test_search_projects_cards_by_title_and_number_bounded(env):
    client, pid = env
    kb.create_board('other')
    first = create(project_id=pid, title='Recherche rapide Cmd+K', body='secretword only in the body')
    with kbc.connect_closing(board='other') as conn:
        other = kb.create_task(conn, title='Une recherche ailleurs')
    path = kb.kanban_home() / 'kanban.db'
    before = (path.read_bytes(), path.stat().st_mtime_ns)
    # Three letters of a title find cards of every board (accent-insensitive) and the project.
    found = client.get('/search', params={'q': 'rech'}).json()['results']
    assert {r['task_id'] for r in found if r['kind'] == 'card'} == {first, other}
    card = next(r for r in found if r.get('task_id') == first)
    assert card['board'] == 'default' and card['project'] == {'slug': 'recipe-box', 'name': 'Recipe Box'} and card['status'] == 'ready'
    assert [r['slug'] for r in client.get('/search', params={'q': 'recip'}).json()['results'] if r['kind'] == 'project'] == ['recipe-box']
    # By number, with or without t_, full or a prefix: that card comes first.
    for q in (first, first[2:], first[:7]):
        assert client.get('/search', params={'q': q}).json()['results'][0]['task_id'] == first
    # The body is never searched, nor returned.
    assert client.get('/search', params={'q': 'secretword'}).json()['results'] == []
    assert 'body' not in card
    assert client.get('/search', params={'q': '  '}).json()['results'] == []
    assert (path.read_bytes(), path.stat().st_mtime_ns) == before
    # At most 20 results.
    for n in range(25):
        create(title=f'Rechercher {n}')
    assert len(client.get('/search', params={'q': 'rech'}).json()['results']) == 20
    assert client.get('/search', params={'q': 'x' * 200}).status_code == 422
