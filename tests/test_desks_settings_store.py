"""Desk settings and guarded Hermes configuration writes."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import plugin_api  # noqa: F401 (binds Hermes into the pilotage_* modules, which it reloads: import it first)

# isort: split
import pilotage_config


@pytest.mark.skipif(sys.platform == 'win32', reason='automatic desks and restarts need Linux')
def test_queue_defaults_and_invalid_services(monkeypatch, tmp_path):
    path = tmp_path / 'pilotage.yaml'
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    settings, warnings = pilotage_config.load_config()
    assert settings['queue']['auto'] is False
    path.write_text('queue:\n  restart:\n    watcher: invalid\n    machine: true\n  idle_card:\n    assignee: user\n')
    settings, warnings = pilotage_config.load_config()
    assert 'restart' not in settings['queue']
    assert settings['queue']['idle_card']['assignee'] == 'user'
    assert not warnings


@pytest.mark.parametrize('text', ['kanban:\n', 'kanban: null\n'])
def test_read_kanban_accepts_empty_section(tmp_path, text):
    path = tmp_path / 'config.yaml'
    path.write_text(text)
    assert pilotage_config.read_kanban(path) == {}


@pytest.mark.parametrize('value', ['[1, 2]', '[]', 'false'])
def test_read_kanban_rejects_non_mapping(tmp_path, value):
    path = tmp_path / 'config.yaml'
    path.write_text(f'kanban: {value}\n')
    with pytest.raises(OSError, match='Unable to read kanban configuration'):
        pilotage_config.read_kanban(path)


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
    import pilotage_pause
    root = tmp_path / 'root'
    profile = root / 'profiles' / 'example'
    profile.mkdir(parents=True)
    monkeypatch.setenv('HERMES_HOME', str(profile))
    (root / 'config.yaml').write_text('kanban:\n  max_spawn: 1\n')
    (profile / 'config.yaml').write_text('kanban:\n  max_spawn: 0\n')
    assert pilotage_pause.pre_llm_call() is None
    assert pilotage_pause.transform_terminal_output('hermes kanban dispatch', 'Spawned: 0') is None
    replacement = root / 'replacement.yaml'
    replacement.write_text('kanban:\n  max_spawn: 0\n')
    replacement.replace(root / 'config.yaml')
    assert pilotage_pause._config.read_kanban(root / 'config.yaml')['max_spawn'] == 0
    note = pilotage_pause.pre_llm_call()['context']
    assert 'max_spawn is 0' in note and '--max 1' in note and 'pilotage_block.py' in note
    assert note in pilotage_pause.transform_terminal_output('hermes kanban dispatch', 'Spawned: 0')
    for command, output in [('hermes kanban --board example dispatch', 'Promoted: 0\nSpawned:      0'),
                            ('hermes kanban dispatch --json', '{"spawned": [], "rate_limited": []}')]:
        shown = pilotage_pause.transform_terminal_output(command, output)
        assert shown.startswith(output) and '--max 1' in shown
    assert pilotage_pause.transform_terminal_output('hermes kanban dispatch', 'Spawned: 1') is None
    assert pilotage_pause.transform_terminal_output('hermes kanban list', 'Spawned: 0') is None
    assert pilotage_pause.transform_terminal_output('other command', 'Spawned: 0') is None
