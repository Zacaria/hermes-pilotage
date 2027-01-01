import importlib.util
import re
import sys
from pathlib import Path

import yaml
from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc
from test_pilotage_api import public_fixture

ROOT = Path(__file__).resolve().parents[1]


def test_disabled_routes_gate_before_body_validation(env, monkeypatch, tmp_path):
    monkeypatch.setenv('PILOTAGE_CONFIG', str(tmp_path / 'missing'))
    client = env[0]
    for method, path, module in [('post', '/feedback', 'requests'), ('get', '/products/p', 'products'),
                                 ('post', '/products/p/card', 'products'), ('post', '/communications/review', 'communications'),
                                 ('post', '/communications/move', 'communications'),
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
    result=env[0].get('/products/recipe-box')
    assert result.status_code == 200
    aspect = next(a for a in result.json()['aspects'] if a['key'] == 'supervision')
    assert 'non configuré' in aspect['summary']
    assert not any(link['label'] == 'Gatus' for link in aspect['links'])
    assert not calls


def test_settings_are_read_with_the_yaml_library_hermes_ships(tmp_path, monkeypatch):
    """Hermes depends on ruamel.yaml only: PyYAML is there by chance, and a plugin that needs it does not load."""
    monkeypatch.setitem(sys.modules, 'yaml', None)
    spec = importlib.util.spec_from_file_location('no_pyyaml_config', ROOT / 'dashboard' / 'pilotage_config.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    path = tmp_path / 'pilotage.yaml'
    path.write_text('language: fr\nqueue: {stale_hours: 3}\ncommunications: {adapt: yes}\n')
    config, warnings = module._read(path)
    assert (config['language'], config['queue']['stale_hours'], config['communications']['adapt'], warnings) == ('fr', 3, True, [])
    path.write_text('language: [')
    assert module._read(path)[1] == ['Unable to read configuration']
    shipped = [p for p in ROOT.rglob('*.py') if 'tests' not in p.relative_to(ROOT).parts]
    assert not [p.name for p in shipped if re.search(r'^\s*(import yaml|from yaml)\b', p.read_text(), re.MULTILINE)]
