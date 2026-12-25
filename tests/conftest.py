"""Make the Hermes runtime importable when tests run from the plugin root."""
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
