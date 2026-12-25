"""Configuration defaults and invalid inputs must never crash the plugin."""
import importlib.util
from pathlib import Path


def load_module():
    path = Path(__file__).resolve().parents[1] / 'dashboard' / 'pilotage_config.py'
    spec = importlib.util.spec_from_file_location('pilotage_config_test', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_roots_match_hermes(tmp_path, monkeypatch):
    from hermes_constants import get_default_hermes_root
    monkeypatch.delenv('PILOTAGE_DATA_DIR', raising=False)
    config = load_module()
    for home in (tmp_path / '.hermes', tmp_path / '.hermes/profiles/alex', tmp_path / 'custom'):
        expected = get_default_hermes_root(home=home)
        assert config.root_of(home) == expected
        assert config.shared_dir(home) == expected / 'plugin-data' / 'pilotage'
        monkeypatch.setenv('HERMES_HOME', f'  {home}  ')
        assert config.shared_dir() == expected / 'plugin-data' / 'pilotage'


def test_queue_view_reads_supplied_settings_without_host_access():
    queue_view = load_module().queue_view
    assert queue_view({'plugins': {'entries': {'pilotage': {'settings': {'queue_view': 'Queue'}}}}}) == 'Queue'
    assert queue_view({'plugins': []}) == 'Line'
    assert queue_view(None) == 'Line'


def test_missing_config_defaults(monkeypatch, tmp_path):
    monkeypatch.setenv('PILOTAGE_CONFIG', str(tmp_path / 'absent.yaml'))
    config, warnings = load_module().load_config()
    assert config['language'] == 'en'
    assert all(not config[name]['enabled'] for name in ('requests', 'products', 'communications'))
    assert warnings == []


def test_bad_yaml_is_nonfatal(monkeypatch, tmp_path):
    path = tmp_path / 'bad.yaml'
    path.write_text('owner: [', encoding='utf-8')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    config, warnings = load_module().load_config()
    assert config['language'] == 'en'
    assert warnings


def test_wrong_types_and_missing_required_keys(monkeypatch, tmp_path):
    path = tmp_path / 'settings.yaml'
    path.write_text('language: 23\nrequests:\n  enabled: true\nproducts:\n  enabled: true\n', encoding='utf-8')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    config, warnings = load_module().load_config()
    assert config['language'] == 'en'
    assert not config['requests']['enabled']
    assert not config['products']['enabled']
    assert warnings


def test_edits_apply_and_warnings_are_independent(monkeypatch, tmp_path):
    import os
    path = tmp_path / 'settings.yaml'
    path.write_text('language: invalid\n', encoding='utf-8')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    module = load_module()
    config, warnings = module.load_config()
    assert warnings
    warnings.clear()
    cached, again = module.load_config()
    assert cached is config  # Shared and read-only.
    assert again
    path.write_text('language: fr\n', encoding='utf-8')
    os.utime(path, ns=(1, 1))
    assert module.load_config()[0]['language'] == 'fr'
