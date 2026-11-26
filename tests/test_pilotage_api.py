"""Pilotage API against isolated native Hermes databases."""
import importlib.util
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
        pid = projects_db.create_project(conn, name='Bébé Bonjour', slug='bebe-bonjour', description='Un objectif')
    path = Path(__file__).resolve().parents[1] / 'plugins/pilotage/dashboard/plugin_api.py'
    spec = importlib.util.spec_from_file_location('pilotage_test_api', path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    app = FastAPI()
    app.include_router(module.router)
    return TestClient(app), pid


def create(**kwargs):
    with kbc.connect_closing(board='default') as conn:
        if kwargs.get('initial_status') == 'ready':
            kwargs.pop('initial_status')
        return kb.create_task(conn, title=kwargs.pop('title', 'Une carte'), **kwargs)


def post(client, action, task, **kwargs):
    return client.post('/' + action, json={'board': 'default', 'task_id': task, **kwargs})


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


def test_project_mapping_id_and_tenant(env):
    client, pid = env
    direct = create(project_id=pid, initial_status='ready')
    tenant = create(tenant='bébé bonjour campagne', initial_status='ready')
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
        assert tuple(row) == ('Zacaria', 'Oui, allons-y')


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


def test_readable_drops_ids_and_hash_residue(env):
    api = sys.modules['pilotage_test_api']
    text = api.readable("GO — payments review PASS for `origin/wt/t_d4384d69` (d0bb3b8, 66676cb, c8d6285). Next sentence.")
    assert text == 'GO — payments review PASS for.'
    assert api.readable('Aremon main @ 1a2b3c4 is pushed') == 'Aremon main is pushed'


def test_feedback_creates_builder_card_with_rule(env):
    client, pid = env
    from hermes_cli.kanban_db_boards import create_board
    create_board('personal-projects')
    text = "Ajoute un export CSV\nsur la page Pilotage"
    r = client.post('/feedback', json={'text': text, 'project': 'bebe-bonjour'})
    assert r.status_code == 200, r.text
    tid = r.json()['task_id']
    with kbc.connect_closing(board='personal-projects') as conn:
        t = kb.get_task(conn, tid)
    assert t.assignee == 'builder' and t.status in ('ready', 'todo')
    assert t.project_id == pid and t.workspace_kind == 'worktree'
    assert t.workspace_path.startswith('/srv/workspaces/havesome-hermes/ajoute-un-export-csv-')
    assert "Si la demande est ambiguë, bloquer (`needs_input`) avec une seule question ; sinon l'implémenter." in t.body
    assert '> Ajoute un export CSV\n> sur la page Pilotage' in t.body
    assert client.post('/feedback', json={'text': '  '}).status_code == 400
    assert client.post('/feedback', json={'text': 'x', 'project': 'absent'}).status_code == 400
    assert {'slug': 'bebe-bonjour', 'name': 'Bébé Bonjour'} in client.get('/overview').json()['projects']


def test_shared_request_card_idempotence_and_source(env):
    from hermes_cli.kanban_db_boards import create_board
    create_board('personal-projects')
    api = sys.modules['pilotage_test_api']
    kwargs = dict(project='bebe-bonjour', source='formulaire CRM canal B', idempotency_key='canal-b-request:synthetic')
    tid = api.create_request_card('Une demande fictive', **kwargs)
    assert api.create_request_card('Une demande fictive', **kwargs) == tid
    with kbc.connect_closing(board='personal-projects') as conn:
        task = kb.get_task(conn, tid)
        assert 'formulaire CRM canal B' in task.body
        assert task.project_id == env[1]
