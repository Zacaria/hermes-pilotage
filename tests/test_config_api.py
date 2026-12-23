"""Configuration controls the public API without relying on live services."""
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc
from hermes_cli.kanban_db_boards import create_board
from test_pilotage_api import env, create


def test_config_and_data_follow_context_home(tmp_path, monkeypatch):
    import importlib.util
    from pathlib import Path
    from hermes_constants import set_hermes_home_override, reset_hermes_home_override
    monkeypatch.delenv('PILOTAGE_CONFIG', raising=False)
    monkeypatch.delenv('PILOTAGE_DATA_DIR', raising=False)
    root = Path(__file__).resolve().parents[1] / 'dashboard'
    def load(name):
        spec = importlib.util.spec_from_file_location(name, root / (name + '.py'))
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module
    config, events = load('pilotage_config'), load('pilotage_events')
    for language in ('en', 'fr'):
        home = tmp_path / language
        home.mkdir()
        (home / 'pilotage.yaml').write_text('language: ' + language)
        token = set_hermes_home_override(home)
        try:
            assert config.home() == home
            assert config.load_config()[0]['language'] == language
            assert config.state_dir() == home / 'plugin-data' / 'pilotage'
            assert config.communications_dir() == home / 'plugin-data' / 'pilotage'
        finally:
            reset_hermes_home_override(token)


def test_fresh_install(env, monkeypatch, tmp_path):
    monkeypatch.setenv('PILOTAGE_CONFIG', str(tmp_path / 'missing.yaml'))
    create(title='First card')
    create(title='Second card')
    from hermes_cli import projects_db
    with projects_db.connect_closing() as conn:
        conn.execute('DELETE FROM projects')
    import sys
    api = sys.modules['pilotage_test_api']
    monkeypatch.setattr(api, '_products_data', lambda: (_ for _ in ()).throw(AssertionError('products touched')))
    monkeypatch.setattr(api, 'communications', lambda: (_ for _ in ()).throw(AssertionError('communications touched')))
    client = env[0]
    result = client.get('/config')
    assert result.status_code == 200
    data = result.json()
    assert data['language'] == 'en'
    assert data['modules'] == dict(requests=False, products=False, communications=False)
    assert data['steward'] is None
    for path in ('/overview', '/metrics', '/history'):
        assert client.get(path).status_code == 200
    for path, module in (('/feedback', 'requests'), ('/products', 'products'), ('/communications', 'communications')):
        response = client.post(path, json={'text':'hello'}) if path == '/feedback' else client.get(path)
        assert response.status_code == 404 and response.json()['detail'] == module + ' is disabled'


def test_owner_config_and_card(env):
    client, _ = env
    data = client.get('/config').json()
    assert data['language'] == 'fr'
    assert all(data['modules'].values())
    assert data['steward'] == 'planner'
    create_board('work')
    response = client.post('/feedback', json={'text':'A configured request'})
    assert response.status_code == 200, response.text
    with kbc.connect_closing(board='work') as conn:
        task = kb.get_task(conn, response.json()['task_id'])
        assert task.assignee == 'builder' and task.created_by == 'Alex'


def test_invalid_yaml(env, monkeypatch, tmp_path):
    path = tmp_path / 'bad.yaml'
    path.write_text('broken: [', encoding='utf-8')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    response = env[0].get('/config')
    assert response.status_code == 200
    assert response.json()['language'] == 'en' and response.json()['warnings']
