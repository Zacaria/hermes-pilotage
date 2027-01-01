"""The number of desks through the API: fixed or blocked, in a disposable Hermes home."""
import os
import shutil
import stat
import subprocess
from pathlib import Path

import pytest
import yaml
from hermes_cli import kanban_db_connect as kbc
from test_pilotage_api import create


def config():
    return Path(os.environ['HERMES_HOME']) / 'config.yaml'


def kanban():
    return yaml.safe_load(config().read_text()).get('kanban')


def slots(client):
    return client.get('/queue').json()['slots']


def send(client, **params):
    body = {'action': 'set', 'revision': slots(client)['revision'], **params}
    response = client.post('/queue/slots', json=body)
    assert response.status_code == 200, response.text
    return response.json()


def block(client):
    return send(client, mode='blocked')


@pytest.mark.parametrize('spawn,written', [(None, None), (4, 20)])
def test_fixed_writes_the_limit_and_the_cap_that_exists(env, spawn, written):
    client, _ = env
    config().write_text('# example comment\nother: keep\nkanban:\n  max_in_progress: 12\n' + (f'  max_spawn: {spawn}\n' if spawn else ''))
    config().chmod(0o640)
    reply = send(client, mode='fixed', count=20)
    assert reply['ok'] and (reply['status']['mode'], reply['status']['limit']) == ('fixed', 20)
    assert (kanban()['max_in_progress'], kanban().get('max_spawn')) == (20, written)
    assert '# example comment' in config().read_text() and yaml.safe_load(config().read_text())['other'] == 'keep'
    assert os.name == 'nt' or stat.S_IMODE(config().stat().st_mode) == 0o640


def test_the_running_dispatcher_takes_the_new_number(env):
    from gateway.kanban_watchers_dispatcher import (
        _KanbanDispatcher,
        _resolve_dispatcher_settings,
    )
    from hermes_cli import kanban_db as kb
    from hermes_cli.config import load_config
    client, _ = env
    config().write_text('kanban:\n  max_in_progress: 12\n')
    settings = _resolve_dispatcher_settings({'max_in_progress': 12}, kb)
    dispatcher = _KanbanDispatcher(kb, settings)
    send(client, mode='fixed', count=20)
    dispatcher.refresh_caps(load_config)
    assert settings.max_in_progress == 20


@pytest.mark.parametrize('spawn', [None, 4])
def test_blocked_survives_a_restart_and_resume_gives_back_the_same(env, monkeypatch, spawn):
    import pilotage_queue
    client, _ = env
    monkeypatch.setattr(pilotage_queue, 'list_profile_names', lambda: ['alex'])
    before = {'max_in_progress': 12, **({'max_spawn': spawn} if spawn else {})}
    config().write_text(yaml.safe_dump({'kanban': before}))
    tid = create(title='Working')
    create(title='Next', assignee='alex')
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
    status = block(client)['status']
    assert (status['mode'], status['running'], status['auto']) == ('blocked', 1, None)
    assert status['block']['since'] and status['block']['before'] == {'mode': 'fixed', 'limit': 12}
    assert kanban() == {'max_in_progress': 12, 'max_spawn': 0}, 'never max_in_progress 0: Hermes reads it as not set'
    with kbc.connect_closing(board='default') as conn:
        assert conn.execute('SELECT status FROM tasks WHERE id=?', (tid,)).fetchone()[0] == 'running'
    # Nothing is kept in memory: the module of a new process answers the same.
    import importlib

    import pilotage_slots
    importlib.reload(pilotage_slots)
    queue = client.get('/queue').json()
    assert queue['slots'] == status
    assert queue['ready'][0]['reason_key'] == 'slots_blocked'
    reply = client.post('/queue/slots', json={'action': 'resume', 'revision': status['revision']}).json()
    assert reply['ok'] and reply['status']['mode'] == 'fixed' and kanban() == before


def test_a_fixed_number_lifts_the_block(env):
    client, _ = env
    config().write_text('kanban:\n  max_in_progress: 12\n')
    block(client)
    assert send(client, mode='fixed', count=6)['status']['mode'] == 'fixed'
    assert kanban() == {'max_in_progress': 6}
    assert slots(client)['block'] is None


def test_a_pause_set_by_hand_is_shown_and_resumed(env):
    client, _ = env
    config().write_text('kanban:\n  max_in_progress: 12\n  max_spawn: 0\n')
    status = slots(client)
    assert status['mode'] == 'blocked' and status['block']['since'] is None
    assert client.post('/queue/slots', json={'action': 'resume', 'revision': status['revision']}).json()['ok']
    assert kanban()['max_spawn'] == 12


def test_refusals_change_nothing(env, monkeypatch):
    import hermes_cli.config as config_module
    import hermes_cli.config_store as store
    from hermes_cli.config_backend import ConfigLockedError
    client, _ = env
    config().write_text('kanban:\n  max_in_progress: 12\n')
    before = config().read_bytes()
    for params in ({'mode': 'fixed', 'count': 0}, {'mode': 'fixed', 'count': 65}, {'mode': 'fixed', 'count': True}, {'mode': 'fixed', 'count': 5, 'x': 1},
                   {'mode': 'auto', 'auto': {}}, {'mode': 'blocked', 'restart': {'target': 'hermes', 'resume': True}}, {'action': 'resume', 'mode': 'fixed'}):
        assert send(client, **params)['error'] == 'invalid', params
    assert client.post('/queue/slots', json={'action': 'set', 'revision': 'old', 'mode': 'fixed', 'count': 5}).json()['error'] == 'changed'
    monkeypatch.setattr(config_module, 'is_managed', lambda: True)
    assert client.get('/queue').json()['limit']['editable'] is False
    assert send(client, mode='fixed', count=20)['error'] == 'failed' and block(client)['error'] == 'failed'
    monkeypatch.setattr(config_module, 'is_managed', lambda: False)

    def locked(*args, **kwargs):
        raise ConfigLockedError('kanban.max_in_progress', 'managed', 'Locked')
    monkeypatch.setattr(store, 'check_key_write_locks', locked)
    assert client.get('/queue').json()['limit']['editable'] is False
    assert send(client, mode='fixed', count=20)['error'] == 'failed' and block(client)['error'] == 'failed'
    assert config().read_bytes() == before and slots(client)['mode'] == 'fixed'


def test_a_broken_kanban_section_is_refused(env):
    client, _ = env
    config().write_text('kanban: broken\n')
    assert send(client, mode='fixed', count=20)['error'] == 'failed'
    assert config().read_text() == 'kanban: broken\n'


def test_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('PW_MODULE') or os.environ.get('NODE_PATH')):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(Path(__file__).with_name('queue_slots_browser.cjs'))], check=True)
