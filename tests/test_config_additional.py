import json
import sys

import yaml
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc
from test_pilotage_api import env, public_fixture


def test_disabled_routes_gate_before_body_validation(env, monkeypatch, tmp_path):
    monkeypatch.setenv('PILOTAGE_CONFIG', str(tmp_path / 'missing'))
    client = env[0]
    for method, path, module in [('post', '/feedback', 'requests'), ('get', '/products/p', 'products'),
                                 ('post', '/products/p/card', 'products'), ('post', '/communications/sync', 'communications'),
                                 ('post', '/communications/review', 'communications'), ('post', '/communications/move', 'communications'),
                                 ('post', '/communications/channel', 'communications')]:
        response = client.request(method, path, json={})
        assert response.status_code == 404
        assert response.json() == {'detail': f'{module} is disabled'}


def test_scratch_request_and_live_config(env, monkeypatch, tmp_path):
    path = tmp_path / 'config.yaml'
    data = {'owner': {'name':'Alice', 'authors':['friend']},
            'requests': {'enabled':True, 'assignee':'worker', 'board':'default', 'rule':'Custom instruction'}}
    path.write_text(yaml.safe_dump(data))
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    client = env[0]
    result = client.post('/feedback', json={'text':'Test request'})
    assert result.status_code == 200, result.text
    with kbc.connect_closing(board='default') as conn:
        task = kb.get_task(conn, result.json()['task_id'])
        assert task.assignee == 'worker' and task.created_by == 'Alice'
        assert task.workspace_kind == 'scratch' and not task.workspace_path
        assert 'Custom instruction' in task.body and 'Request from Alice' in task.body and task.title == 'Request: Test request'
    data['owner']['name'] = 'Bob'
    path.write_text(yaml.safe_dump(data))
    assert client.get('/config').json()['owner'] == 'Bob'


def test_gatus_unconfigured_no_fetch_or_link(env, monkeypatch, tmp_path):
    api = public_fixture(env, monkeypatch)
    settings = yaml.safe_load((tmp_path / 'pilotage.yaml').read_text())
    settings['products']['gatus']['url'] = None
    (tmp_path / 'pilotage.yaml').write_text(yaml.safe_dump(settings))
    calls=[]
    monkeypatch.setattr(api, 'gatus_fetch', lambda: calls.append(True) or [])
    result=env[0].get('/products/bebe-bonjour')
    assert result.status_code == 200
    aspect = next(a for a in result.json()['aspects'] if a['key'] == 'supervision')
    assert 'non configuré' in aspect['summary']
    assert not any(link['label'] == 'Gatus' for link in aspect['links'])
    assert not calls
