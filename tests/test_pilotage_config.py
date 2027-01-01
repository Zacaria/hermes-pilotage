"""Configuration defaults and invalid inputs must never crash the plugin."""
import importlib.util
from pathlib import Path

import pytest


def load_module():
    path = Path(__file__).resolve().parents[1] / 'dashboard' / 'pilotage_config.py'
    spec = importlib.util.spec_from_file_location('pilotage_config_test', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.mark.parametrize('value, expected', [
    ('1.5', 1.5), ('3', 3), ('0', None), ('-1', None), ('true', None),
    ('.inf', None), ('.nan', None), ('"3"', None),
])
def test_stale_hours_requires_a_positive_finite_number(tmp_path, value, expected):
    path = tmp_path / 'pilotage.yaml'
    path.write_text(f'queue:\n  stale_hours: {value}\n', encoding='utf-8')
    config, warnings = load_module()._read(path)
    if expected is None:
        assert config['queue']['stale_hours'] == 2
        assert len(warnings) == 1 and 'queue.stale_hours' in warnings[0]
    else:
        assert config['queue']['stale_hours'] == expected
        assert not warnings


def test_windows_disables_linux_settings(tmp_path, monkeypatch):
    import sys
    module = load_module()
    path = tmp_path / 'settings.yaml'
    monkeypatch.setattr(sys, 'platform', 'win32')
    assert module._read(path)[1] == []
    path.write_text('queue:\n  auto: true\n  restart:\n    watcher: watch.service\n    gateway: gateway.service\n    machine: true\n', encoding='utf-8')
    config, warnings = module._read(path)
    assert config['queue']['auto'] is False
    assert 'restart' not in config['queue']
    assert len(warnings) == 1
    assert all('not available on Windows' in warning for warning in warnings)


def test_windows_timezone_uses_icu_and_falls_back(monkeypatch):
    import ctypes
    import sys
    module = load_module()
    monkeypatch.setattr(sys, 'platform', 'win32')
    class ICU:
        def ucal_getDefaultTimeZone(self, buffer, length, status):
            buffer.value = 'Europe/Paris'
    monkeypatch.setattr(ctypes, 'CDLL', lambda name: ICU())
    assert module.timezone_name({'timezone': None}) == 'Europe/Paris'
    monkeypatch.setattr(ctypes, 'CDLL', lambda name: (_ for _ in ()).throw(OSError()))
    assert module.timezone_name({'timezone': None}) == 'UTC'


def test_roots_match_hermes(tmp_path, monkeypatch):
    from hermes_constants import get_default_hermes_root
    monkeypatch.delenv('PILOTAGE_DATA_DIR', raising=False)
    config = load_module()
    for home in (tmp_path / '.hermes', tmp_path / '.hermes/profiles/alex', tmp_path / 'custom'):
        expected = get_default_hermes_root(home=home)
        assert config.root_of(home) == expected
        assert config.data_dir(home) == home / 'plugin-data' / 'pilotage'
        monkeypatch.setenv('HERMES_HOME', f'  {home}  ')
        assert config.data_dir() == home / 'plugin-data' / 'pilotage'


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


def test_communications_slots_are_local_times(tmp_path):
    module = load_module()
    path = tmp_path / 'pilotage.yaml'
    for value in ('9h', '25:99', '07:45+01:00', '07:45Z', '07:45'):
        path.write_text(f'communications:\n  slots:\n    x: "{value}"\n    linkedin: "10:30"\n', encoding='utf-8')
        config, warnings = module._read(path)
        slots = config['communications']['slots']
        assert slots['linkedin'] == '10:30'
        if value == '07:45':
            assert slots['x'] == value
            assert not warnings
        else:
            assert slots['x'] == '18:30'
            assert len(warnings) == 1 and 'communications.slots.x' in warnings[0]


def test_empty_sections_use_defaults_without_warning(tmp_path):
    module = load_module()
    path = tmp_path / 'pilotage.yaml'
    path.write_text('owner:\n  # name: alex\nqueue:\ncommunications:\n  channels:\n', encoding='utf-8')
    config, warnings = module._read(path)
    assert warnings == []
    assert config['owner'] == module.DEFAULTS['owner']
    assert config['queue'] == module.DEFAULTS['queue']
    assert config['communications']['channels'] == {}


def test_non_mapping_section_still_warns(tmp_path):
    module = load_module()
    path = tmp_path / 'pilotage.yaml'
    path.write_text('queue: 3\n', encoding='utf-8')
    config, warnings = module._read(path)
    assert config['queue'] == module.DEFAULTS['queue']
    assert warnings == ['queue: expected mapping']
