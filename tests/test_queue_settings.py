"""Queue view configuration."""
from pathlib import Path

import pytest
from test_pilotage_api import env

PKG = Path(__file__).resolve().parents[1]


def test_queue_view_is_chosen_in_the_plugin_settings(env):
    from hermes_cli.plugins_settings import plugin_settings_fields, save_plugin_settings
    field, = plugin_settings_fields('pilotage', PKG)
    assert (field['key'], field['type'], field['choices'], field['value']) == ('queue_view', 'enum', ['Line', 'Queue', 'Forge', 'Workshop'], 'Line')
    assert field['label'] != field['key'] and field['description']
    assert env[0].get('/config').json()['queue_view'] == 'Line'
    for choice in ('Line', 'Queue', 'Forge', 'Workshop'):
        save_plugin_settings('pilotage', PKG, {'queue_view': choice})
        assert env[0].get('/config').json()['queue_view'] == choice
    with pytest.raises(ValueError):
        save_plugin_settings('pilotage', PKG, {'queue_view': 'Other'})


def test_old_setting_remains_usable(env):
    from hermes_cli.plugins_settings import plugin_settings_fields, save_plugin_settings
    from hermes_cli.plugins_state import save_plugin_setting
    save_plugin_setting('pilotage', ['queue_view'], 'Future')
    assert env[0].get('/config').json()['queue_view'] == 'Future'
    field, = plugin_settings_fields('pilotage', PKG)
    assert field['value'] == 'Future' and field['choices'] == ['Line', 'Queue', 'Forge', 'Workshop']
    assert save_plugin_settings('pilotage', PKG, {'queue_view': 'Queue'}) == ['queue_view']
    assert env[0].get('/config').json()['queue_view'] == 'Queue'
    assert plugin_settings_fields('pilotage', PKG)[0]['value'] == 'Queue'


@pytest.mark.parametrize('settings,expected', [({'queue_view': 'Other'}, 'Other'), ({'queue_view': []}, 'Line'), ({'queue_view': ''}, 'Line'), (None, 'Line')])
def test_server_preserves_unknown_choices(env, monkeypatch, settings, expected):
    import hermes_cli.config
    monkeypatch.setattr(hermes_cli.config, 'load_config_readonly',
                        lambda: {'plugins': {'entries': {'pilotage': {'settings': settings}}}})
    assert env[0].get('/config').json()['queue_view'] == expected


@pytest.mark.parametrize('value,expected,warning', [
    ('', None, False),
    ('queue:\n  controller: null\n', None, False),
    ('queue:\n  controller: my-controller_2\n', 'my-controller_2', False),
    ('queue:\n  controller: Invalid\n', None, True),
    ('queue:\n  controller: ""\n', None, True),
    ('queue:\n  controller: ' + 'a' * 65 + '\n', None, True),
    ('queue:\n  controller: true\n', None, True),
])
def test_slots_controller_config(env, monkeypatch, tmp_path, value, expected, warning):
    path = tmp_path / 'settings.yaml'
    path.write_text(value, encoding='utf-8')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    response = env[0].get('/config')
    assert response.status_code == 200
    assert response.json()['slots_controller'] == expected
    assert any('queue.controller:' in w for w in response.json()['warnings']) is warning
