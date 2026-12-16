import copy
import fcntl
import json
from datetime import datetime, timezone, timedelta
import pytest
import importlib.util
from pathlib import Path
spec = importlib.util.spec_from_file_location('buffer_sync', Path(__file__).resolve().parents[1] / 'buffer_sync.py')
s = importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)

NOW = datetime(2026, 1, 1, 12, tzinfo=timezone.utc)

def post(i, channel='linkedin', status='draft', day=3, text=None):
    return {'id': i, 'channelId': s.CHANNELS[channel], 'channelService': 'twitter' if channel == 'x' else channel, 'status': status, 'dueAt': f'2026-01-{day:02}T08:00:00Z', 'text': text or i, 'tags': [{'id':'tag','name':'Bagaj'}]}

class Buffer:
    def __init__(self, *posts):
        self.posts = {p['id']: copy.deepcopy(p) for p in posts}; self.calls = []; self.fail = False
    def __call__(self, name, args):
        self.calls.append((name, copy.deepcopy(args)))
        if name == 'get_post': return copy.deepcopy(self.posts[args['postId']])
        if name == 'list_posts':
            posts = [p for p in self.posts.values() if p['status'] in args['status'] and p['channelId'] in args.get('channelIds', list(s.CHANNELS.values()))]
            return {'edges':[{'node': copy.deepcopy(p)} for p in posts], 'pageInfo': {'hasNextPage': False}}
        if name == 'edit_post':
            if self.fail: raise RuntimeError('failure')
            p = self.posts[args['postId']]
            if 'mode' in args:
                p['dueAt'] = args['dueAt']; p['status'] = 'draft' if args['saveToDraft'] else 'scheduled'
            if 'text' in args: p['text'] = args['text']
            return {}
        if name == 'create_post':
            p = {'id':'new', 'channelId':args['channelId'], 'status':'draft', 'dueAt':args['dueAt'], 'text':args['text'], 'tags':[]}; self.posts['new']=p; return {'id':'new'}
        raise AssertionError(name)

@pytest.fixture(autouse=True)
def owner_settings(monkeypatch):
    from zoneinfo import ZoneInfo
    monkeypatch.setattr(s, 'CHANNELS', {'linkedin': 'linkedin-id', 'x': 'x-id'})
    monkeypatch.setattr(s, 'PROJECTS', {'Bagaj': 'backpack-agent-as-a-service'})
    monkeypatch.setattr(s, 'PARIS', ZoneInfo('Europe/Paris'))
    monkeypatch.setattr(s, 'SLOTS', {'linkedin': '08:15', 'x': '18:30'})

@pytest.fixture
def env(tmp_path, monkeypatch):
    monkeypatch.setattr(s, 'load_pilotage_config', lambda: ({'communications': {'enabled': True}}, []))
    monkeypatch.setattr(s, 'D', tmp_path / 'data'); monkeypatch.setattr(s, 'STATE', tmp_path / 'state.json')
    s.D.mkdir(); s.STATE.write_text(json.dumps({'validated_post_ids': [], 'other': 7}))
    return s.D

def queue(env, kind, args, state='pending'):
    (env/'communications-queue.json').write_text(json.dumps({'items':[{'id':'q','kind':kind,'args':args,'state':state,'created_at':NOW.timestamp(),'attempts':0,'error':None,'result':None}]}))

def item(env): return json.loads((env/'communications-queue.json').read_text())['items'][0]
def run(b): s.main([], buffer=b, model=lambda prompt:'Adapted https://example.com', now=NOW)
def validated(ids): s.STATE.write_text(json.dumps({'validated_post_ids':ids,'other':7}))

def test_swap(env):
    b=Buffer(post('a', status='scheduled'),post('b',status='scheduled',day=4)); queue(env,'swap',{'a':'a','b':'b'}); run(b)
    assert item(env)['state']=='done'; assert s.parse_date(b.posts['a']['dueAt']) == s.parse_date('2026-01-04T08:00:00Z'); assert b.posts['b']['status']=='scheduled'
    assert sum(n=='get_post' for n,a in b.calls)>=4

@pytest.mark.parametrize('valid,cap,expected',[(True,False,'scheduled'),(False,False,'draft'),(True,True,'draft')])
def test_draft_promotion(env,valid,cap,expected):
    extra=[post('e'+str(i),status='scheduled',day=9) for i in range(9)] if cap else []
    b=Buffer(post('a'),post('b',day=4),*extra); validated(['a'] if valid else []); queue(env,'swap',{'a':'a','b':'b'}); run(b)
    assert item(env)['state']=='done'; assert b.posts['a']['status']==expected

def test_near_refused(env):
    a=post('a'); a['dueAt']=(NOW+timedelta(minutes=10)).isoformat(); b=Buffer(a,post('b')); queue(env,'swap',{'a':'a','b':'b'}); run(b)
    assert item(env)['state']=='failed'; assert not any(n=='edit_post' for n,a in b.calls)

def test_move_safe():
    b=Buffer(post('a'))
    with pytest.raises(s.Refusal): s.move(b,'a',NOW-timedelta(seconds=1),True,NOW)
    s.move(b,'a',NOW+timedelta(days=1),True,NOW)
    assert b.calls[-1][1] == {'postId':'a','mode':'customScheduled','dueAt':'2026-01-02T13:00:00+01:00','saveToDraft':True}

def test_retry(env):
    b=Buffer(post('a'),post('b',day=4)); b.fail=True; queue(env,'swap',{'a':'a','b':'b'})
    for i in range(3):
        run(b); assert item(env)['attempts']==i+1
    assert item(env)['state']=='failed'

@pytest.mark.parametrize('valid',[True,False])
def test_add(env,valid):
    src=post('a',text='Source https://example.com'); occupied=post('occupied','x'); b=Buffer(src,occupied); validated(['a'] if valid else [])
    queue(env,'add_channel',{'post_id':'a','channel':'x'}); run(b)
    assert item(env)['state']=='done'; assert b.posts['new']['dueAt']=='2026-01-04T18:30:00+01:00'
    assert ('new' in json.loads(s.STATE.read_text())['validated_post_ids']) == valid
    assert json.loads((env/'communications-links.json').read_text())['pairs']==[['a','new']]
    assert json.loads(s.STATE.read_text())['other']==7

def test_existing_pair(env):
    b=Buffer(post('a'),post('x','x')); validated(['a']); (env/'communications-links.json').write_text(json.dumps({'pairs':[['a','x']]})); queue(env,'add_channel',{'post_id':'a','channel':'x'}); run(b)
    assert item(env)['state']=='done'; assert 'x' in json.loads(s.STATE.read_text())['validated_post_ids']; assert not any(n=='create_post' for n,a in b.calls)

def test_creating_reconciles(env):
    b=Buffer(post('a'),post('x','x',text='identical')); queue(env,'add_channel',{'post_id':'a','channel':'x','text':'identical','due_at':'2026-01-03T18:30:00+01:00'},'creating'); run(b)
    assert item(env)['state']=='done'; assert item(env)['result']['post_id']=='x'; assert not any(n=='create_post' for n,a in b.calls)

def test_remove(env):
    b=Buffer(post('a',status='scheduled')); validated(['a']); queue(env,'remove_channel',{'post_id':'a'}); run(b)
    assert item(env)['state']=='done'; assert b.posts['a']['status']=='draft'; assert 'a' not in json.loads(s.STATE.read_text())['validated_post_ids']; assert not any('delete' in n for n,a in b.calls)

def test_snapshot(env):
    b=Buffer(post('a'),post('x','x')); validated(['a']); (env/'communications-links.json').write_text(json.dumps({'pairs':[['a','x']]})); s.main(['--snapshot-only'],buffer=b,now=NOW)
    snap=json.loads((env/'communications.json').read_text()); a=next(p for p in snap['posts'] if p['id']=='a')
    assert snap['error'] is None and a['project']=='backpack-agent-as-a-service' and a['pair']=='x' and a['validated']; assert a['tag']=='Bagaj'

def test_partial_swap_retry_does_not_reverse(env):
    class Partial(Buffer):
        def __call__(self, name, args):
            if name == 'edit_post' and args['postId'] == 'b' and not getattr(self, 'failed_once', False):
                self.failed_once = True
                raise RuntimeError('second edit failed')
            return super().__call__(name, args)
    b = Partial(post('a'), post('b', day=4))
    queue(env, 'swap', {'a':'a', 'b':'b'})
    run(b); assert item(env)['state'] == 'pending'
    run(b); assert item(env)['state'] == 'done'
    assert s.parse_date(b.posts['a']['dueAt']) == s.parse_date('2026-01-04T08:00:00Z')
    assert s.parse_date(b.posts['b']['dueAt']) == s.parse_date('2026-01-03T08:00:00Z')

def test_snapshot_failure_keeps_posts(env):
    (env/'communications.json').write_text(json.dumps({'posts':[{'id':'old'}]}))
    def failure(name, args): raise RuntimeError('offline')
    s.main(['--snapshot-only'], buffer=failure, now=NOW)
    saved = json.loads((env/'communications.json').read_text())
    assert saved['posts'] == [{'id':'old'}] and saved['error']

def test_review_edit_and_retry(env):
    b = Buffer(post('a', status='scheduled', text='old'))
    queue(env, 'review', {'post_id':'a', 'expected':'old', 'text':'new', 'validate':False}); run(b)
    assert item(env)['state'] == 'done'
    assert [a for n,a in b.calls if n == 'edit_post'] == [{'postId':'a','text':'new','saveToDraft':False}]
    assert b.posts['a']['status'] == 'scheduled' and b.posts['a']['dueAt'] == '2026-01-03T08:00:00Z'
    queue(env, 'review', {'post_id':'a', 'expected':'old', 'text':'new', 'validate':False}); run(b)
    assert item(env)['state'] == 'done' and sum(n == 'edit_post' for n,a in b.calls) == 1


def test_review_refusals_and_validation(env):
    b = Buffer(post('a', text='changed'), post('x', 'x'), post('s', status='scheduled'))
    for args in [dict(post_id='a', expected='old', text='new'), dict(post_id='s', expected='s', validate=True), dict(post_id='x', expected='x', text='x'*281)]:
        queue(env, 'review', args); run(b); assert item(env)['state'] == 'failed'
    queue(env, 'review', dict(post_id='a', expected='changed', validate=True)); run(b)
    assert item(env)['state'] == 'done' and 'a' in s.validations()['validated_post_ids']


def test_snapshot_assets_and_attempt(env):
    p = post('a'); p['assets'] = [{'type':'video','source':'https://example.com/v','thumbnail':'https://example.com/t'}, {'type':'image','source':'http://bad'}]
    s.main(['--snapshot-only'], buffer=Buffer(p), now=NOW)
    snap = json.loads((env/'communications.json').read_text())
    assert snap['attempted_at'] == NOW.timestamp()
    assert snap['posts'][0]['assets'] == [{'type':'video','url':'https://example.com/v','thumbnail':'https://example.com/t'}]
    s.main(['--snapshot-only'], buffer=lambda *a: (_ for _ in ()).throw(RuntimeError()), now=NOW)
    assert json.loads((env/'communications.json').read_text())['attempted_at'] == NOW.timestamp()


def test_review_verifies_buffer_readback(env):
    class BadBuffer(Buffer):
        def __call__(self, name, args):
            result = super().__call__(name, args)
            if name == 'edit_post': self.posts['a']['dueAt'] = '2026-01-05T08:00:00Z'
            return result
    b = BadBuffer(post('a', text='old'))
    queue(env, 'review', {'post_id':'a', 'expected':'old', 'text':'new', 'validate':True})
    run(b)
    assert item(env)['state'] == 'pending' and not s.validations()['validated_post_ids']
    run(b)
    assert item(env)['state'] != 'done' and not s.validations()['validated_post_ids']


def test_snapshot_setup_failure_attempt(env, monkeypatch):
    monkeypatch.setattr(s, 'buffer_caller', lambda: (_ for _ in ()).throw(RuntimeError()))
    assert s.main(['--snapshot-only'], now=NOW) == 1
    saved = json.loads((env/'communications.json').read_text())
    assert saved['attempted_at'] == NOW.timestamp() and saved['error']


def test_lock(env):
    with (env/'buffer-sync.lock').open('w') as f:
        fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB); b=Buffer(); s.main([],buffer=b,now=NOW); assert not b.calls

def test_disabled_communications_is_a_noop(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv('PILOTAGE_CONFIG', str(tmp_path / 'missing.yaml'))
    assert s.main([]) == 0
    assert 'disabled' in capsys.readouterr().out
    assert not list(tmp_path.iterdir())

def test_loads_buffer_config_at_import(tmp_path, monkeypatch):
    import yaml
    settings = {'timezone': 'America/New_York', 'communications': {'enabled': True, 'organization_id': 'org-1', 'channels': {'x': 'channel-1'}, 'projects': {'Tag': 'slug'}, 'slots': {'x': '09:45'}, 'data_dir': str(tmp_path / 'data'), 'validation_state': str(tmp_path / 'validation.json'), 'adapt_model_alias': 'custom'}}
    path = tmp_path / 'config.yaml'; path.write_text(yaml.safe_dump(settings))
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))
    spec = importlib.util.spec_from_file_location('buffer_config_test', Path(__file__).resolve().parents[1] / 'buffer_sync.py')
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    assert (module.ORG, module.CHANNELS, module.PROJECTS, str(module.PARIS), module.STATE, module.D, module.MODEL_ALIAS, module.SLOTS['x']) == ('org-1', {'x': 'channel-1'}, {'Tag': 'slug'}, 'America/New_York', tmp_path / 'validation.json', tmp_path / 'data', 'custom', '09:45')
