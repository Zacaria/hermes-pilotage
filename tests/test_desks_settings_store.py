"""Desk settings and guarded Hermes configuration writes."""
import importlib
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import pilotage_config


def test_queue_defaults_and_invalid_services(monkeypatch, tmp_path):
    path = tmp_path / 'pilotage.yaml'
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    settings, warnings = pilotage_config.load_config()
    assert settings['queue']['auto'] is False
    assert settings['queue']['restart']['watcher'] is None
    path.write_text('queue:\n  controller: old\n  restart:\n    watcher: invalid\n    gateway: example.service\n    machine: true\n  idle_card:\n    assignee: user\n')
    settings, warnings = pilotage_config.load_config()
    assert settings['queue']['restart'] == {'watcher': None, 'gateway': None, 'machine': False, 'notify': None}
    assert settings['queue']['idle_card']['assignee'] is None
    assert any('queue.restart.watcher: expected a systemd service name' in w for w in warnings)
    assert not any('controller' in w for w in warnings)


def test_read_kanban_detects_atomic_replacement(tmp_path):
    path = tmp_path / 'config.yaml'
    path.write_text('kanban:\n  max_spawn: 1\n')
    assert pilotage_config.read_kanban(path)['max_spawn'] == 1
    replacement = tmp_path / 'new.yaml'
    replacement.write_text('kanban:\n  max_spawn: 2\n')
    replacement.replace(path)
    assert pilotage_config.read_kanban(path)['max_spawn'] == 2
    path.write_text('kanban: broken\n')
    with pytest.raises(OSError):
        pilotage_config.read_kanban(path)


def test_guarded_write_is_atomic_and_preserves_comments(tmp_path, monkeypatch):
    from pilotage_store import write_kanban
    monkeypatch.setenv('HERMES_HOME', str(tmp_path))
    path = tmp_path / 'config.yaml'
    path.write_text('# keep\nkanban:\n  max_spawn: 2\n')
    assert write_kanban({'max_spawn': 0}, expected={'max_spawn': 1}) is False
    assert path.read_text() == '# keep\nkanban:\n  max_spawn: 2\n'
    assert write_kanban({'max_spawn': 0}, expected={'max_spawn': 2}) is True
    assert '# keep' in path.read_text()
    assert pilotage_config.read_kanban(path)['max_spawn'] == 0


def test_pause_hooks_read_root_not_named_profile(tmp_path, monkeypatch):
    import hermes_constants
    import pilotage_pause
    root = tmp_path / 'root'
    profile = root / 'profiles' / 'example'
    profile.mkdir(parents=True)
    monkeypatch.setenv('HERMES_HOME', str(profile))
    monkeypatch.setattr(hermes_constants, 'get_default_hermes_root', lambda: root)
    (root / 'config.yaml').write_text('kanban:\n  max_spawn: 1\n')
    (profile / 'config.yaml').write_text('kanban:\n  max_spawn: 0\n')
    assert pilotage_pause.pre_llm_call() is None
    assert pilotage_pause.transform_terminal_output('hermes kanban dispatch', 'Spawned: 0') is None
    replacement = root / 'replacement.yaml'
    replacement.write_text('kanban:\n  max_spawn: 0\n')
    replacement.replace(root / 'config.yaml')
    assert pilotage_pause._config.read_kanban(root / 'config.yaml')['max_spawn'] == 0
    note = pilotage_pause.pre_llm_call()['context']
    assert 'max_spawn is 0' in note and '--max 1' in note and 'pilotage_restart.py' in note
    assert note in pilotage_pause.transform_terminal_output('hermes kanban dispatch', 'Spawned: 0')
    for command, output in [('hermes kanban --board example dispatch', 'Promoted: 0\nSpawned:      0'),
                            ('hermes kanban dispatch --json', '{"spawned": [], "rate_limited": []}')]:
        shown = pilotage_pause.transform_terminal_output(command, output)
        assert shown.startswith(output) and '--max 1' in shown
    assert pilotage_pause.transform_terminal_output('hermes kanban dispatch', 'Spawned: 1') is None
    assert pilotage_pause.transform_terminal_output('hermes kanban list', 'Spawned: 0') is None
    assert pilotage_pause.transform_terminal_output('other command', 'Spawned: 0') is None
