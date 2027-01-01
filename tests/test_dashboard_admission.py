"""Dependency boundaries and the standalone indicators worker."""
import ast
import json
import os
import sqlite3
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_dashboard_helpers_do_not_import_private_services_or_api():
    for path in [*(ROOT / 'dashboard').glob('pilotage_*.py'), ROOT / 'buffer_sync.py', ROOT / '__init__.py']:
        tree = ast.parse(path.read_text())
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                assert not any(alias.name.split('.')[0] in ('hermes_cli', 'agent', 'plugin_api', 'persistence_assembly', 'plugins', 'hermes_constants') for alias in node.names)
            if isinstance(node, ast.ImportFrom):
                assert (node.module or '').split('.')[0] not in ('hermes_cli', 'agent', 'plugin_api', 'persistence_assembly', 'plugins', 'hermes_constants')


def test_indicators_standalone_worker_writes_cache(tmp_path):
    env = {k: v for k, v in os.environ.items() if not k.startswith('HERMES_KANBAN_')}
    env['HOME'] = str(tmp_path)
    env['HERMES_HOME'] = str(tmp_path / '.hermes')
    subprocess.run([sys.executable, str(ROOT / 'dashboard/pilotage_indicators.py'), '--days', '7', '--home', str(tmp_path)], env=env, check=True, timeout=60)
    db_path = tmp_path / 'plugin-data' / 'pilotage' / 'indicators-default.db'
    with sqlite3.connect(db_path) as db:
        assert db.execute('SELECT days FROM results').fetchone() == (7,)


def test_restart_standalone_counts_running_board(tmp_path):
    home = tmp_path / '.hermes'
    board = home / 'kanban' / 'boards' / 'example'
    board.mkdir(parents=True)
    with sqlite3.connect(board / 'kanban.db') as db:
        db.executescript("CREATE TABLE tasks(id,status,started_at,current_run_id); CREATE TABLE task_runs(id,started_at); INSERT INTO tasks VALUES('t','running',10,NULL);")
    env = {k: v for k, v in os.environ.items() if not k.startswith('HERMES_KANBAN_')}
    env.update(HOME=str(tmp_path), HERMES_HOME=str(home))
    result = subprocess.run([sys.executable, str(ROOT / 'dashboard/pilotage_block.py')], env=env, check=True, capture_output=True, text=True, timeout=60)
    assert json.loads(result.stdout)['running'] == 1


@pytest.mark.skipif(sys.platform == 'win32', reason='automatic desks and restarts need Linux')
def test_load_standalone_writes_hermes_config(tmp_path):
    home = tmp_path / '.hermes'
    home.mkdir()
    (home / 'pilotage.yaml').write_text('queue:\n  auto: true\n')
    (home / 'config.yaml').write_text('kanban:\n  max_in_progress: 64\n')
    data = home / 'plugin-data' / 'pilotage'
    data.mkdir(parents=True)
    settings = {'active': True, 'min': 1, 'max': 2, 'drop': 2, 'high': 1.5, 'swap': 85, 'rise': 1, 'calm': 10, 'low': 1.0}
    (data / 'load.json').write_text(json.dumps({'settings': settings, 'state': {'limit': 64}}))
    env = {k: v for k, v in os.environ.items() if not k.startswith('HERMES_KANBAN_')}
    env.update(HOME=str(tmp_path), HERMES_HOME=str(home))
    subprocess.run([sys.executable, str(ROOT / 'dashboard/pilotage_load.py'), '--apply'], env=env, check=True, timeout=60)
    from ruamel.yaml import YAML
    assert YAML(typ='safe').load((home / 'config.yaml').read_text())['kanban']['max_in_progress'] == 2
