"""Communication relay tests use isolated files and never contact Buffer."""
import json
import os
import sys
from datetime import datetime, timedelta, timezone

import pytest
from test_pilotage_api import env


def test_missing_snapshot_is_empty(env):
    response = env[0].get('/communications')
    assert response.status_code == 200
    assert response.json()['posts'] == []
    assert response.json()['synced_at'] is None


def test_move_selects_same_channel_and_project(env, monkeypatch):
    api = sys.modules['pilotage_test_api']
    monkeypatch.setattr(api, 'trigger_sync', lambda: None)
    now = datetime.now(timezone.utc)
    posts = [dict(id=id, channel=channel, project=project, due_at=(now + timedelta(days=day)).isoformat())
             for id, channel, project, day in [('a','x','recipe-box',1), ('b','linkedin','recipe-box',2), ('c','x','other',3), ('d','x','recipe-box',4)]]
    api.data_dir().mkdir(parents=True, exist_ok=True)
    (api.data_dir() / 'communications.json').write_text(json.dumps({'posts': posts}))
    r = env[0].post('/communications/move', json={'post_id':'a', 'direction':'down', 'scope':'recipe-box'})
    assert r.status_code == 200, r.text
    assert r.json()['args'] == {'a':'a', 'b':'d'}
    assert env[0].post('/communications/move', json={'post_id':'a', 'direction':'up', 'scope':'all'}).status_code == 409


@pytest.fixture
def comm(env, monkeypatch, tmp_path):
    api = sys.modules['pilotage_test_api']
    monkeypatch.setattr(api, 'data_dir', lambda: tmp_path / 'comm')
    calls = []
    monkeypatch.setattr(api, 'trigger_sync', lambda: calls.append(True), raising=False)
    api.data_dir().mkdir(mode=0o700)
    def snapshot(posts):
        (api.data_dir() / 'communications.json').write_text(json.dumps({'posts': posts}))
    return env[0], api, calls, snapshot


def post_item(id, day, channel='x', project='p', pair=None):
    return dict(id=id, channel=channel, project=project, pair=pair,
                due_at=(datetime.now(timezone.utc) + timedelta(days=day)).isoformat() if day is not None else None)


def test_move_order_and_queue_permissions(comm):
    client, api, calls, snapshot = comm
    snapshot([post_item('past', -1), post_item('a', 1), post_item('other', 2, 'linkedin'),
              post_item('b', 3), post_item('c', 4, project='q')])
    r = client.post('/communications/move', json={'post_id':'a','direction':'down','scope':'all'})
    assert r.status_code == 200, r.text
    item = r.json()
    assert item['kind'] == 'swap' and item['args'] == {'a':'a','b':'b'}
    assert len(item['id']) == 12 and item['state'] == 'pending' and item['attempts'] == 0
    assert item['error'] is None and item['result'] is None
    path = api.data_dir() / 'communications-queue.json'
    assert json.loads(path.read_text()) == {'items':[item]}
    assert path.stat().st_mode & 0o777 == 0o600
    assert calls == [True]
    r = client.post('/communications/move', json={'post_id':'c','direction':'down','scope':'all'})
    assert (r.status_code, r.json()['detail']) == (409, 'Déjà en dernier.')
    r = client.post('/communications/move', json={'post_id':'a','direction':'up','scope':'all'})
    assert (r.status_code, r.json()['detail']) == (409, 'Déjà en premier.')
    assert calls == [True]


@pytest.mark.parametrize('args', [{'post_id':'a'}, {'a':'z','b':'b'}])
def test_move_rejects_pending_either_post(comm, args):
    client, api, calls, snapshot = comm
    snapshot([post_item('a', 1), post_item('b', 2)])
    (api.data_dir() / 'communications-queue.json').write_text(json.dumps({'items':[{'state':'creating','args':args}]}))
    r = client.post('/communications/move', json={'post_id':'a','direction':'down','scope':'all'})
    assert (r.status_code, r.json()['detail']) == (409, 'Un changement est déjà en cours sur ce post.')
    assert not calls


def test_move_missing_unscheduled_and_past(comm):
    client, _, calls, snapshot = comm
    snapshot([post_item('draft', None), post_item('past', -1), post_item('a', 1)])
    for id, code in [('unknown', 404), ('draft', 409), ('past', 409)]:
        assert client.post('/communications/move', json={'post_id':id,'direction':'down','scope':'all'}).status_code == code
    assert not calls


def test_channel_add_remove_pair(comm):
    client, api, calls, snapshot = comm
    snapshot([post_item('a', 1, pair='b'), post_item('b', 1, 'linkedin', pair='a'), post_item('solo', 1)])
    r = client.post('/communications/channel', json={'post_id':'solo','channel':'linkedin','action':'add'})
    assert r.status_code == 200 and r.json()['kind'] == 'add_channel'
    assert r.json()['args'] == {'post_id':'solo','channel':'linkedin'}
    r = client.post('/communications/channel', json={'post_id':'a','channel':'linkedin','action':'remove'})
    assert r.status_code == 200 and r.json()['kind'] == 'remove_channel'
    assert r.json()['args'] == {'post_id':'b'}
    r = client.post('/communications/channel', json={'post_id':'a','channel':'x','action':'remove'})
    assert r.status_code == 200 and r.json()['args'] == {'post_id':'a'}
    assert len(calls) == 3
    assert client.post('/communications/channel', json={'post_id':'solo','channel':'x','action':'add'}).status_code == 409
    assert client.post('/communications/channel', json={'post_id':'solo','channel':'linkedin','action':'remove'}).status_code == 409
    assert client.post('/communications/channel', json={'post_id':'missing','channel':'x','action':'remove'}).status_code == 404
    assert len(calls) == 3


def test_get_recent_completed_and_project_names(comm):
    client, api, _, snapshot = comm
    import time
    snapshot([post_item('a', 1, project='recipe-box')])
    now = time.time()
    items = [dict(id=s, state=s) for s in ('pending','creating','failed','uncertain')]
    items += [dict(id='new',state='done',completed_at=now-20), dict(id='old',state='done',completed_at=now-700),
              dict(id='legacy',state='done',created_at=now-30)]
    (api.data_dir() / 'communications-queue.json').write_text(json.dumps({'items':items}))
    data = client.get('/communications').json()
    assert data['posts'][0]['project_name'] == 'Recipe Box'
    assert [i['id'] for i in data['items']] == ['pending','creating','failed','uncertain','new','legacy']


def test_review_and_manual_sync(comm):
    client, api, calls, snapshot = comm
    snapshot([dict(post_item('a', 1), status='draft', validated=False, text='old'), dict(post_item('s', 1), status='scheduled', validated=False, text='s')])
    assert client.post('/communications/review', json={'post_id':'missing','expected':'x','validate':True}).status_code == 404
    assert client.post('/communications/review', json={'post_id':'a','expected':'old'}).status_code == 400
    assert client.post('/communications/review', json={'post_id':'s','expected':'s','validate':True}).status_code == 409
    assert client.post('/communications/review', json={'post_id':'a','expected':'old','text':'x'*281}).status_code == 400
    r = client.post('/communications/review', json={'post_id':'a','expected':'old','text':'new','validate':True})
    assert r.status_code == 200 and r.json()['kind'] == 'review' and calls == [True]
    r = client.post('/communications/sync')
    assert r.status_code == 200 and isinstance(r.json()['requested_at'], (int,float)) and len(calls) == 2


def test_discard_hides_a_draft_until_restored(comm):
    client, api, calls, snapshot = comm
    snapshot([dict(post_item('a', 1, pair='b'), status='draft', validated=False, text='a'),
              dict(post_item('b', 1, 'linkedin', pair='a'), status='draft', validated=False, text='b'),
              dict(post_item('ok', 2), status='draft', validated=True, text='ok'),
              dict(post_item('s', 3), status='scheduled', validated=False, text='s')])
    r = client.post('/communications/discard', json={'post_id':'a'})
    assert r.status_code == 200, r.text
    assert json.loads((api.data_dir() / 'discarded.json').read_text()) == {'post_ids':['a']}
    assert (api.data_dir() / 'discarded.json').stat().st_mode & 0o777 == 0o600
    flags = {p['id']: p['discarded'] for p in client.get('/communications').json()['posts']}
    assert flags == {'a': True, 'b': False, 'ok': False, 's': False}  # its twin decides alone
    assert client.post('/communications/discard', json={'post_id':'a'}).status_code == 200  # idempotent
    for id, code in [('ok', 409), ('s', 409), ('missing', 404)]:
        assert client.post('/communications/discard', json={'post_id':id}).status_code == code
    r = client.post('/communications/review', json={'post_id':'a','expected':'a','validate':True})
    assert r.status_code == 409  # never validated, so the J-7 job never schedules it
    assert not calls  # nothing reaches Buffer
    (api.data_dir() / 'discarded.json').write_text(json.dumps({'post_ids':['a','ok']}))
    assert {p['id'] for p in client.get('/communications').json()['posts'] if p['discarded']} == {'a'}  # validated in chat: shown again
    assert client.post('/communications/restore', json={'post_id':'a'}).status_code == 200
    client.post('/communications/restore', json={'post_id':'ok'})
    assert json.loads((api.data_dir() / 'discarded.json').read_text()) == {'post_ids':[]}
    assert not any(p['discarded'] for p in client.get('/communications').json()['posts'])


def test_discard_refused_while_a_change_is_pending(comm):
    client, api, calls, snapshot = comm
    snapshot([dict(post_item('a', 1), status='draft', validated=False, text='a')])
    (api.data_dir() / 'communications-queue.json').write_text(json.dumps({'items':[{'state':'pending','args':{'post_id':'a'}}]}))
    assert client.post('/communications/discard', json={'post_id':'a'}).status_code == 409


def test_move_skips_discarded_neighbours(comm):
    client, api, calls, snapshot = comm
    snapshot([dict(post_item('a', 1), status='draft'), dict(post_item('gone', 2), status='draft'), dict(post_item('b', 3), status='draft')])
    assert client.post('/communications/discard', json={'post_id':'gone'}).status_code == 200
    r = client.post('/communications/move', json={'post_id':'a','direction':'down','scope':'all'})
    assert r.status_code == 200 and r.json()['args'] == {'a':'a','b':'b'}


def test_trigger_sync_process_contract(env, monkeypatch, tmp_path):
    api = sys.modules['pilotage_test_api']
    monkeypatch.setattr(api, 'data_dir', lambda: tmp_path / 'sync')
    captured = []
    def popen(args, **kw):
        captured.append((args, kw, os.fstat(kw["stdout"].fileno())))
    monkeypatch.setattr(api.subprocess, 'Popen', popen)
    api.trigger_sync()
    args, kw, log_path = captured[0]
    assert args == [sys.executable, str(api.Path(api.__file__).resolve().parent.parent / 'buffer_sync.py')]
    assert kw['start_new_session'] and kw['stdin'] == api.subprocess.DEVNULL
    # Same file as the log, checked by inode: /proc/self/fd does not exist on macOS.
    assert kw['stdout'] is kw['stderr'] and os.path.samestat(log_path, os.stat(api.data_dir() / 'buffer-sync.log'))
    assert kw['env']['HERMES_HOME'] == str(tmp_path / '.hermes')
    assert kw['env']['PILOTAGE_DATA_DIR'] == str(tmp_path / 'sync')
    def fail(*args, **kwargs):
        raise OSError('unavailable')
    monkeypatch.setattr(api.subprocess, 'Popen', fail)
    api.trigger_sync()  # cron will retry
