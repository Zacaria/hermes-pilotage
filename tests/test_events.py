import importlib.util
import sqlite3
from pathlib import Path

PATH = Path(__file__).resolve().parents[1] / 'dashboard' / 'pilotage_events.py'


def load():
    spec = importlib.util.spec_from_file_location('pilotage_events_test', PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_recorder_metadata_only_and_start(tmp_path, monkeypatch):
    monkeypatch.setenv('PILOTAGE_DATA_DIR', str(tmp_path))
    mod = load()
    r = mod.EventRecorder(tmp_path)
    r.request(request_id='r', kind='clarify', session_id='s', platform='test', message='secret')
    r.resolve(request_id='r', outcome='ok')
    r.approval(session_id='s', pattern_key='p', description='label', choice='allow', command='secret')
    r.flush()
    r.close()
    with sqlite3.connect(tmp_path / 'events-default.db') as db:
        assert db.execute('select kind,session_id,outcome from waits').fetchall() == [('clarify','s','ok')]
        assert db.execute('select description,choice from approvals').fetchall() == [('label','allow')]
        assert float(db.execute("select value from meta where key='recorded_since'").fetchone()[0]) > 0
        assert 'secret' not in '\n'.join(db.iterdump())


def test_registration_uses_only_metadata_and_pause_hooks(tmp_path, monkeypatch):
    from hermes_sdk.testing import TestHost
    monkeypatch.setenv('PILOTAGE_DATA_DIR', str(tmp_path))
    spec = importlib.util.spec_from_file_location('pilotage_registration_test', PATH.parents[1] / '__init__.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert {sub.hook.name for sub in mod.plugin.subscriptions} == {'on_human_input_request', 'on_human_input_resolved', 'post_approval_response',
                              'pre_llm_call', 'transform_terminal_output'}
    with TestHost(mod.plugin) as host:
        recorder = mod.recorder
        host.fire_hook('on_human_input_request', {'request_id':'x', 'session_id':'s', 'kind':'clarify', 'prompt':'private'})
        host.fire_hook('on_human_input_resolved', {'request_id':'x', 'kind':'clarify', 'prompt':'private', 'outcome':'ok'})
        host.fire_hook('post_approval_response', {'session_id':'s', 'surface':'test', 'command':'private', 'choice':'allow'})
        monkeypatch.setattr(mod.pause, '_note', lambda: 'paused')
        assert host.fire_hook('pre_llm_call', {'user_message':'hi', 'conversation_history':[], 'is_first_turn':True}) == [{'context':'paused'}]
        assert host.fire_hook('transform_terminal_output', {'command':'hermes kanban dispatch', 'output':'Spawned: 0'}) == ['Spawned: 0\npaused']
    assert not recorder.thread.is_alive()
    with sqlite3.connect(tmp_path / 'events-default.db') as db:
        assert db.execute('select request_id from waits').fetchall() == [('x',)]
        assert db.execute('select outcome from waits').fetchone() == ('ok',)
        assert db.execute('select choice from approvals').fetchone() == ('allow',)
        assert 'private' not in '\n'.join(db.iterdump())


def test_import_is_idempotent_and_backdates(tmp_path, monkeypatch):
    monkeypatch.setenv('PILOTAGE_DATA_DIR', str(tmp_path / 'dest'))
    mod = load()
    source = tmp_path / 'source.db'
    with sqlite3.connect(source) as db:
        db.executescript("create table waits(request_id text primary key, kind text, session_id text, requested_at real, resolved_at real, outcome text, platform text); create table approvals(ts real,session_id text,pattern_key text,description text,choice text); create table calls(ts real); insert into waits values ('x','clarify','s',20,30,'ok',null); insert into approvals values (15,'s','p','label','allow'); insert into calls values (10);")
    mod.import_events(source, tmp_path)
    mod.import_events(source, tmp_path)
    with sqlite3.connect(tmp_path / 'dest' / 'events-default.db') as db:
        assert db.execute('select count(*) from waits').fetchone()[0] == 1
        assert db.execute('select count(*) from approvals').fetchone()[0] == 1
        assert float(db.execute("select value from meta where key='recorded_since'").fetchone()[0]) == 10


def test_shared_profiles_write_to_the_root_folder(tmp_path, monkeypatch):
    root = tmp_path / 'root'
    (root / 'profiles' / 'x').mkdir(parents=True)
    (root / 'pilotage.yaml').write_text('share_profiles: true\n')
    monkeypatch.setenv('HERMES_HOME', str(root / 'profiles' / 'x'))
    mod = load()
    recorder = mod.EventRecorder()
    recorder.request(request_id='r', kind='clarify', session_id='s', platform='test')
    recorder.close()
    with sqlite3.connect(root / 'plugin-data' / 'pilotage' / 'events.db') as db:
        assert db.execute('select count(*) from waits').fetchone() == (1,)
    assert not (root / 'profiles' / 'x' / 'plugin-data').exists()


def test_a_running_recorder_follows_the_sharing_setting(tmp_path, monkeypatch):
    monkeypatch.setenv('HERMES_HOME', str(tmp_path))
    mod = load()
    recorder = mod.EventRecorder(tmp_path)
    recorder.request(request_id='own', kind='clarify')
    recorder.flush()
    (tmp_path / 'pilotage.yaml').write_text('share_profiles: true\n')
    recorder.request(request_id='shared', kind='clarify')
    recorder.close()
    for name, expected in (('events-default.db', 'own'), ('events.db', 'shared')):
        with sqlite3.connect(tmp_path / 'plugin-data' / 'pilotage' / name) as db:
            assert db.execute('select request_id from waits').fetchall() == [(expected,)]
            assert db.execute("select count(*) from meta where key='recorded_since'").fetchone() == (1,)
