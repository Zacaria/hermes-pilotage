"""Optional queue scene configuration and art route."""
import base64
from pathlib import Path

import pytest
from test_pilotage_api import env

PKG = Path(__file__).resolve().parents[1]


def test_queue_view_is_chosen_in_the_plugin_settings(env):
    """What Hermes's settings form writes is what the page reads: Queue until Forge is chosen."""
    from hermes_cli.plugins_settings import plugin_settings_fields, save_plugin_settings
    field, = plugin_settings_fields('pilotage', PKG)
    assert (field['key'], field['type'], field['choices'], field['value']) == ('queue_view', 'enum', ['Queue', 'Forge', 'Line'], 'Queue')
    assert field['label'] != field['key'] and field['description']
    assert env[0].get('/config').json()['queue_view'] == 'Queue'
    for choice in ('Forge', 'Line', 'Queue'):
        save_plugin_settings('pilotage', PKG, {'queue_view': choice})
        assert env[0].get('/config').json()['queue_view'] == choice
    with pytest.raises(ValueError):
        save_plugin_settings('pilotage', PKG, {'queue_view': 'Other'})


@pytest.mark.parametrize('settings', ['Forge', {'queue_view': 'Other'}, {'queue_view': ['Forge']}, None])
def test_an_unreadable_choice_shows_the_queue(env, monkeypatch, settings):
    import hermes_cli.config
    monkeypatch.setattr(hermes_cli.config, 'load_config_readonly',
                        lambda: {'plugins': {'entries': {'pilotage': {'settings': settings}}}})
    assert env[0].get('/config').json()['queue_view'] == 'Queue'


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


@pytest.mark.parametrize('name', ['smith', 'hologram', 'courier', 'welder', 'grinder', 'drafter', 'painter'])
def test_queue_art(env, name):
    response = env[0].get('/art/' + name)
    assert response.status_code == 200
    src = response.json()['src']
    assert src.startswith('data:image/webp;base64,')
    image = base64.b64decode(src.split(',', 1)[1], validate=True)
    assert image[:4] == b'RIFF' and image[8:12] == b'WEBP'


def test_queue_art_rejects_unknown_and_traversal(env):
    for path in ('/art/unknown', '/art/..%2fsmith', '/art/%2e%2e'):
        assert env[0].get(path).status_code == 404
