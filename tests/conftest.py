"""Make the Hermes runtime importable when tests run from the plugin root."""
import importlib.util
import os
import sys
from pathlib import Path

sys.path.insert(0, os.environ.get('HERMES_AGENT_DIR', str(Path.home() / '.hermes' / 'hermes-agent')))


import pytest


@pytest.fixture(autouse=True)
def isolated_hermes_home(monkeypatch, tmp_path_factory):
    """No test may resolve to the real ~/.hermes: the shared data folder follows the root of the
    Hermes home, and a temporary folder can itself sit under ~/.hermes."""
    import hermes_constants
    native = tmp_path_factory.mktemp('native') / '.hermes'
    monkeypatch.setattr(hermes_constants, '_get_platform_default_hermes_home', lambda: native)
    monkeypatch.setenv('HERMES_HOME', str(native))
    for name in tuple(os.environ):
        if name.startswith('HERMES_KANBAN_'):
            monkeypatch.delenv(name)
    monkeypatch.delenv('PILOTAGE_DATA_DIR', raising=False)


@pytest.fixture
def env(tmp_path, monkeypatch):
    """An isolated Hermes home with settings: the API client and the id of its project."""
    import yaml
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from hermes_cli import kanban_db as kb
    from hermes_cli import projects_db
    home = tmp_path / '.hermes'
    home.mkdir()
    monkeypatch.setenv('HERMES_HOME', str(home))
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


@pytest.fixture
def home(tmp_path, monkeypatch):
    """An isolated Hermes home without any data."""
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
