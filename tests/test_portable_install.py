"""Exercise a copied plugin against an isolated, differently configured home."""
import hashlib
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient
from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc

ROOT = Path(__file__).resolve().parents[1]
FORBIDDEN = {
    'e7c8cfe5e73757e5fd09d133894f02f1f95ce89f76ed0e7796f2516976deee28',
    'a77d6ba3c19abd2fd88e49b66435ec5105d99aac63b359f3b65c859ddc7f6e92',
    'd2efaa6dd6ae6136c19944fae329efd3fb2babe1e6eec26982a422aa60d222b8',
    'f7070d57bbe5496e29249421e91572f46ac4c2b62953b7ea046fa3707b9e6b2a',
    'e22a8e21863489a04c6360c33e18caeab15a047cdfca563a321d413a9481a63c',
    '6d0ac600e6da5631e29a5fee380c993c90f40e6a048e212c49c6d1fd6929a089',
    'df402e03a43ace3d90b6d0bc3b4195e2b25eb9224cfc370a67235170fc30d6da',
    '1949380d3ca769456dccbdfe8b0970a0ed555530e71574223f3c2c6c70d2bc7d',
    '75b34b1a83b85d9243317f86a99965571d2f7e4e3449d27cc93228deecd2569b',
    '7ff7776113d29e0ac91fb1cdb8530c4a5839273027d6e55f43ee93c69f598b24',
    '2322faf222ec526ec597d7dc6b039f5813de6991003c0f6b65ab3b4b8a84d76a',
    '719052e61944530bd1fbb751db70c62dd773d282d1425b3964fd6e3c664b8db5',
    'e20808c18396beee18f59084920f7ec4a0ee30bc2cbf6d6451b4016915d26af2',
    '7f3f0dac3fc7dbb90eba72cd21593fca3929fb0cb7ceccb5d08ab3308d033b59',
    'dfda7d5397605b7012eac89ea339554ddeed62e2310d7cac76bbb46f36b99f18',
    '9376a4f3fdd56078495abf7c0c58b0f5c0f36e9298e2d406690fc6bb7a908098',
}
IDENTITY = {
    'e7c8cfe5e73757e5fd09d133894f02f1f95ce89f76ed0e7796f2516976deee28',
    'a77d6ba3c19abd2fd88e49b66435ec5105d99aac63b359f3b65c859ddc7f6e92',
}


# The address of the public module of scenes holds two of these words: its owner and its name.
MODULE = {hashlib.sha256(word.encode()).hexdigest() for word in ('zaca' + 'ria', 'have' + 'some')}


def check_text(text, allowed=frozenset()):
    for line in re.sub(r'data:image/\w+;base64,[\w+/=]+', '', text).splitlines():
        found = {hashlib.sha256(token.encode()).hexdigest()
                 for token in re.findall(r'[a-z0-9]+', line.lower())}
        known = MODULE if 'have' + 'some-factories' in line else set()
        assert not (found & (FORBIDDEN - allowed - known)), line[:200]


def test_fresh_home_copied_plugin(tmp_path, monkeypatch):
    home = tmp_path / 'home'
    plugin = home / 'plugins' / 'pilotage'
    tracked = subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT).decode().split('\0')
    for name in filter(None, tracked):
        path = ROOT / name
        if not path.is_file() or name.startswith('tests/'):
            continue
        dest = plugin / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, dest)
    for name in ('pr_' + 'sync.py', 'ago' + 'ra_bridge.py'):
        assert not (plugin / name).exists()
    monkeypatch.setenv('HERMES_HOME', str(home))
    cfg = home / 'pilotage.yaml'
    cfg.write_text('owner: {name: robin, authors: [robin]}\n' +
                   'pr_' + 'sync: {enabled: true}\n' + 'ago' + 'ra_bridge: {enabled: true}\n')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(cfg))
    for name in ('HERMES_KANBAN_DB', 'HERMES_KANBAN_HOME', 'HERMES_KANBAN_BOARD'):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(Path, 'home', lambda: tmp_path)
    monkeypatch.setenv('HOME', str(tmp_path))  # the calculation runs in a child process
    from agent import delegation_context
    original = delegation_context.kanban_path_is_fenced
    monkeypatch.setattr(delegation_context, 'kanban_path_is_fenced',
                        lambda p: False if p and Path(p).resolve().is_relative_to(home.resolve()) else original(p))
    kb.init_db(board='default')
    with kbc.connect_closing(board='default') as conn:
        kb.create_task(conn, title='Unassigned project')
        task = kb.create_task(conn, title='Waiting for input', initial_status='blocked')
        kb.add_comment(conn, task, 'robin', 'A test comment')
    # Ensure sibling imports come from the installed copy, not a prior test module.
    for name in ('pilotage_config', 'pilotage_queue', 'pilotage_urls', 'pilotage_messages', 'pilotage_events', 'pilotage_indicators'):
        monkeypatch.delitem(sys.modules, name, raising=False)
    spec = importlib.util.spec_from_file_location('portable_plugin_api', plugin / 'dashboard/plugin_api.py')
    module = importlib.util.module_from_spec(spec)
    monkeypatch.setitem(sys.modules, spec.name, module)
    spec.loader.exec_module(module)
    assert Path(sys.modules['pilotage_config'].__file__).is_relative_to(plugin)
    app = FastAPI()
    app.include_router(module.dashboard_backend.build_router(None))
    client = TestClient(app)
    outputs = []
    for route in ('/overview', '/metrics?days=7', '/indicators?days=7', '/config', '/queue'):
        response = client.get(route)
        assert response.status_code == 200, (route, response.text)
        outputs.append(response.json())
    assert outputs[3]['owner'] == 'robin' and outputs[3]['warnings'] == []
    check_text(json.dumps(outputs))
    for path in plugin.rglob('*'):
        if not path.is_file() or '__pycache__' in path.parts:
            continue
        try:
            text = path.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        relative = path.relative_to(plugin).as_posix()
        if relative == 'README.md':
            lines = text.splitlines()
            for line in lines:
                check_text(line, IDENTITY if line.startswith(('hermes plugins install ', '[![Contributors](')) else frozenset())
        else:
            check_text(text, IDENTITY if relative in ('LICENSE', 'plugin.yaml') else frozenset())
