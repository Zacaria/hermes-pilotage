"""Dependency boundaries and the standalone indicators worker."""
import ast
import os
from pathlib import Path
import sqlite3
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def test_dashboard_helpers_do_not_import_private_services_or_api():
    for name in ('pilotage_queue.py', 'pilotage_models.py', 'pilotage_indicators.py'):
        tree = ast.parse((ROOT / 'dashboard' / name).read_text())
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                assert not any(alias.name.split('.')[0] in ('hermes_cli', 'agent', 'plugin_api') for alias in node.names)
            if isinstance(node, ast.ImportFrom):
                assert (node.module or '').split('.')[0] not in ('hermes_cli', 'agent', 'plugin_api')


def test_indicators_standalone_worker_writes_cache(tmp_path):
    env = {k: v for k, v in os.environ.items() if not k.startswith('HERMES_KANBAN_')}
    env['HOME'] = str(tmp_path)
    env['HERMES_HOME'] = str(tmp_path / '.hermes')
    subprocess.run([sys.executable, str(ROOT / 'dashboard/pilotage_indicators.py'), '--days', '7', '--root', str(tmp_path)], env=env, check=True, timeout=60)
    db_path = tmp_path / 'plugin-data' / 'pilotage' / 'indicators.db'
    with sqlite3.connect(db_path) as db:
        assert db.execute('SELECT days FROM results').fetchone() == (7,)
