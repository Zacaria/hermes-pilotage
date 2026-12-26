"""The Buffer sync through a fake plugin context: no real Buffer, model or Hermes home."""
import copy
import fcntl
import importlib.util
import json
import os
import threading
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path
from types import SimpleNamespace
from hermes_sdk import McpResult

import pytest
import yaml

PKG = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('buffer_sync_under_test', PKG / 'buffer_sync.py')
s = importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)

NOW = datetime(2026, 1, 1, 12, tzinfo=timezone.utc)
CHANNELS = {'linkedin': 'linkedin-id', 'x': 'x-id'}

def post(i, channel='linkedin', status='draft', day=3, text=None):
    return {'id': i, 'channelId': CHANNELS[channel], 'channelService': 'twitter' if channel == 'x' else channel, 'status': status, 'dueAt': f'2026-01-{day:02}T08:00:00Z', 'text': text or i, 'tags': [{'id':'tag','name':'Orbit'}]}

class Buffer:
    def __init__(self, *posts):
        self.posts = {p['id']: copy.deepcopy(p) for p in posts}; self.calls = []; self.fail = False
    def __call__(self, name, args):
        self.calls.append((name, copy.deepcopy(args)))
        if name == 'get_post': return copy.deepcopy(self.posts[args['postId']])
        if name == 'list_posts':
            posts = [p for p in self.posts.values() if p['status'] in args['status'] and p['channelId'] in args.get('channelIds', list(CHANNELS.values()))]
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



class Ctx:
    """The SDK services used by the sync."""
    def __init__(self, buffer, reply='Adapted https://example.com'):
        self.buffer, self.reply, self.prompts = buffer, reply, []
        self.llm = SimpleNamespace(complete=self.complete)
        self.mcp = SimpleNamespace(call=self.call_mcp)
    def call_mcp(self, server, tool, arguments=None, timeout=30):
        assert server == 'buffer'
        try: data = self.buffer(tool, arguments)
        except RuntimeError as exc: return McpResult(ok=False, error=str(exc))
        return McpResult(ok=True, result=json.dumps(data) + '\n\nA note after the JSON.')
    def complete(self, messages, **kw):
        self.prompts.append((messages, kw))
        return self.reply


def configure(tmp_path, monkeypatch, **communications):
    settings = {'timezone': 'Europe/Paris', 'communications': {
        'enabled': True, 'organization_id': 'org', 'channels': dict(CHANNELS), 'projects': {'Orbit': 'my-app'},
        'adapt': True, 'data_dir': str(tmp_path / 'data'), 'validation_state': str(tmp_path / 'state.json'),
        **communications}}
    path = tmp_path / 'pilotage.yaml'; path.write_text(yaml.safe_dump(settings))
    monkeypatch.setenv('PILOTAGE_CONFIG', str(path))


@pytest.fixture
def env(tmp_path, monkeypatch):
    configure(tmp_path, monkeypatch)
    data = tmp_path / 'data'; data.mkdir()
    (tmp_path / 'state.json').write_text(json.dumps({'validated_post_ids': [], 'other': 7}))
    return data

def queue(env, kind, args, state='pending'):
    (env/'communications-queue.json').write_text(json.dumps({'items':[{'id':'q','kind':kind,'args':args,'state':state,'created_at':NOW.timestamp(),'attempts':0,'error':None,'result':None}]}))

def item(env): return json.loads((env/'communications-queue.json').read_text())['items'][0]
def snapshot(env): return json.loads((env/'communications.json').read_text())
def state(env): return env.parent / 'state.json'
def run(b, **kw): return s.run(Ctx(b, **kw), now=NOW)
def validated(env, ids): state(env).write_text(json.dumps({'validated_post_ids':ids,'other':7}))
def validations(): return json.loads(s.load_settings().validation_state.read_text())

def test_swap(env):
    b=Buffer(post('a', status='scheduled'),post('b',status='scheduled',day=4)); queue(env,'swap',{'a':'a','b':'b'}); run(b)
    assert item(env)['state']=='done'; assert s.parse_date(b.posts['a']['dueAt']) == s.parse_date('2026-01-04T08:00:00Z'); assert b.posts['b']['status']=='scheduled'
    assert sum(n=='get_post' for n,a in b.calls)>=4

@pytest.mark.parametrize('valid,cap,expected',[(True,False,'scheduled'),(False,False,'draft'),(True,True,'draft')])
def test_draft_promotion(env,valid,cap,expected):
    extra=[post('e'+str(i),status='scheduled',day=9) for i in range(9)] if cap else []
    b=Buffer(post('a'),post('b',day=4),*extra); validated(env, ['a'] if valid else []); queue(env,'swap',{'a':'a','b':'b'}); run(b)
    assert item(env)['state']=='done'; assert b.posts['a']['status']==expected

def test_near_refused(env):
    a=post('a'); a['dueAt']=(NOW+timedelta(minutes=10)).isoformat(); b=Buffer(a,post('b')); queue(env,'swap',{'a':'a','b':'b'}); run(b)
    assert item(env)['state']=='failed'; assert not any(n=='edit_post' for n,a in b.calls)

def test_retry(env):
    b=Buffer(post('a'),post('b',day=4)); b.fail=True; queue(env,'swap',{'a':'a','b':'b'})
    for i in range(3):
        run(b); assert item(env)['attempts']==i+1
    assert item(env)['state']=='failed'

@pytest.mark.parametrize('valid',[True,False])
def test_add(env,valid):
    src=post('a',text='Source https://example.com'); occupied=post('occupied','x'); b=Buffer(src,occupied); validated(env, ['a'] if valid else [])
    queue(env,'add_channel',{'post_id':'a','channel':'x'}); run(b)
    assert item(env)['state']=='done'; assert b.posts['new']['dueAt']=='2026-01-04T18:30:00+01:00'
    assert ('new' in json.loads(state(env).read_text())['validated_post_ids']) == valid
    assert json.loads((env/'communications-links.json').read_text())['pairs']==[['a','new']]
    assert json.loads(state(env).read_text())['other']==7

def test_existing_pair(env):
    b=Buffer(post('a'),post('x','x')); validated(env, ['a']); (env/'communications-links.json').write_text(json.dumps({'pairs':[['a','x']]})); queue(env,'add_channel',{'post_id':'a','channel':'x'}); run(b)
    assert item(env)['state']=='done'; assert 'x' in json.loads(state(env).read_text())['validated_post_ids']; assert not any(n=='create_post' for n,a in b.calls)

def test_creating_reconciles(env):
    b=Buffer(post('a'),post('x','x',text='identical')); queue(env,'add_channel',{'post_id':'a','channel':'x','text':'identical','due_at':'2026-01-03T18:30:00+01:00'},'creating'); run(b)
    assert item(env)['state']=='done'; assert item(env)['result']['post_id']=='x'; assert not any(n=='create_post' for n,a in b.calls)

def test_remove(env):
    b=Buffer(post('a',status='scheduled')); validated(env, ['a']); queue(env,'remove_channel',{'post_id':'a'}); run(b)
    assert item(env)['state']=='done'; assert b.posts['a']['status']=='draft'; assert 'a' not in json.loads(state(env).read_text())['validated_post_ids']; assert not any('delete' in n for n,a in b.calls)

def test_snapshot(env):
    b=Buffer(post('a'),post('x','x')); validated(env, ['a']); (env/'communications-links.json').write_text(json.dumps({'pairs':[['a','x']]})); run(b)
    snap=json.loads((env/'communications.json').read_text()); a=next(p for p in snap['posts'] if p['id']=='a')
    assert snap['error'] is None and a['project']=='my-app' and a['pair']=='x' and a['validated']; assert a['tag']=='Orbit'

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
    assert item(env)['state'] == 'done' and 'a' in validations()['validated_post_ids']


def test_review_verifies_buffer_readback(env):
    class BadBuffer(Buffer):
        def __call__(self, name, args):
            result = super().__call__(name, args)
            if name == 'edit_post': self.posts['a']['dueAt'] = '2026-01-05T08:00:00Z'
            return result
    b = BadBuffer(post('a', text='old'))
    queue(env, 'review', {'post_id':'a', 'expected':'old', 'text':'new', 'validate':True})
    run(b)
    assert item(env)['state'] == 'pending' and not validations()['validated_post_ids']
    run(b)
    assert item(env)['state'] != 'done' and not validations()['validated_post_ids']



def test_move_safe(env):
    b = Buffer(post('a'))
    sync = s.Sync(Ctx(b), s.load_settings(), NOW)
    with pytest.raises(s.Refusal): sync.move('a', NOW - timedelta(seconds=1), True)
    sync.move('a', NOW + timedelta(days=1), True)
    assert b.calls[-1][1] == {'postId':'a','mode':'customScheduled','dueAt':'2026-01-02T13:00:00+01:00','saveToDraft':True}


def test_snapshot_assets_and_attempt(env):
    p = post('a'); p['assets'] = [{'type':'video','source':'https://example.com/v','thumbnail':'https://example.com/t'}, {'type':'image','source':'http://bad'}]
    run(Buffer(p))
    assert snapshot(env)['attempted_at'] == NOW.timestamp()
    assert snapshot(env)['posts'][0]['assets'] == [{'type':'video','url':'https://example.com/v','thumbnail':'https://example.com/t'}]


def with_old_posts(env):
    (env/'communications.json').write_text(json.dumps({'synced_at': 1, 'posts': [{'id':'old'}]}))


def test_allowlist_refusal_names_the_setting_and_touches_nothing(env):
    class Refused(Ctx):
        def call_mcp(self, *a, **kw): raise PermissionError('not allowed')
    with_old_posts(env); queue(env, 'remove_channel', {'post_id':'a'})
    s.run(Refused(Buffer()), now=NOW)
    saved = snapshot(env)
    assert 'plugins.entries.pilotage.mcp_allowlist: [buffer]' in saved['error']
    assert saved['posts'] == [{'id':'old'}] and saved['synced_at'] == 1 and saved['attempted_at'] == NOW.timestamp()
    assert item(env)['state'] == 'pending' and item(env)['attempts'] == 0


@pytest.mark.parametrize('error,expected', [("MCP server 'buffer' is not connected", 'not connected'),
                                            ('rate limited', 'Unable to sync Buffer.')])
def test_unreachable_buffer_keeps_posts_and_queue(env, error, expected):
    def failure(name, args): raise RuntimeError(error)
    with_old_posts(env); queue(env, 'remove_channel', {'post_id':'a'})
    assert expected in run(failure)
    assert snapshot(env)['posts'] == [{'id':'old'}] and expected in snapshot(env)['error']
    assert item(env)['state'] == 'pending' and item(env)['attempts'] == 0


def test_pages_are_small_and_followed(env):
    posts = [post(f'p{i:02}') for i in range(60)]
    class Paged(Buffer):
        def __call__(self, name, args):
            if name != 'list_posts': return super().__call__(name, args)
            self.calls.append((name, copy.deepcopy(args)))
            start = int(args.get('after', 0)); end = start + args['first']
            return {'edges': [{'node': p} for p in posts[start:end]],
                    'pageInfo': {'hasNextPage': end < len(posts), 'endCursor': str(end)}}
    b = Paged()
    run(b)
    assert len(snapshot(env)['posts']) == 60
    assert [(a['first'], a.get('after')) for _, a in b.calls] == [(25, None), (25, '25'), (25, '50')]


class Cut(Ctx):
    """Answers over ``limit`` posts, or for ``tools``, come back truncated."""
    def __init__(self, buffer, limit=0, tools=('list_posts',)):
        super().__init__(buffer); self.limit, self.tools = limit, tools
    def call_mcp(self, server, tool, arguments=None, timeout=30):
        if tool in self.tools and (tool != 'list_posts' or arguments['first'] > self.limit):
            return McpResult(ok=True, result='{"edges": [… [truncated]', truncated=True)
        return super().call_mcp(server, tool, arguments, timeout)


def test_truncated_page_is_asked_again_smaller(env):
    s.run(Cut(Buffer(post('a')), limit=3), now=NOW)
    assert snapshot(env)['error'] is None and [p['id'] for p in snapshot(env)['posts']] == ['a']


def test_truncated_answers_are_refused(env):
    with_old_posts(env)
    s.run(Cut(Buffer(), limit=0), now=NOW)
    assert 'cut' in snapshot(env)['error'] and snapshot(env)['posts'] == [{'id':'old'}]
    b = Buffer(post('a')); queue(env, 'remove_channel', {'post_id':'a'})
    s.run(Cut(b, limit=100, tools=('list_posts', 'get_post')), now=NOW)
    assert item(env)['state'] == 'pending' and 'cut' in item(env)['error']
    assert not any(n == 'edit_post' for n, a in b.calls)


def test_adaptation_uses_the_registered_task(env):
    ctx = Ctx(Buffer(post('a', text='Source https://example.com')))
    queue(env, 'add_channel', {'post_id':'a','channel':'x'})
    s.run(ctx, now=NOW)
    (messages, kw), = ctx.prompts
    assert kw == {'task': 'pilotage_post_adaptation', 'purpose': 'communications.adapt'}
    assert messages[0]['role'] == 'user' and 'Source https://example.com' in messages[0]['content']


def test_adaptation_off_is_refused(env, tmp_path, monkeypatch):
    configure(tmp_path, monkeypatch, adapt=False)
    ctx = Ctx(Buffer(post('a'))); queue(env, 'add_channel', {'post_id':'a','channel':'x'})
    s.run(ctx, now=NOW)
    assert item(env)['state'] == 'failed' and 'communications.adapt' in item(env)['error']
    assert not ctx.prompts and not any(n == 'create_post' for n, a in ctx.buffer.calls)


def test_change_queued_while_reading_is_applied_in_the_same_run(env):
    class Late(Buffer):
        def __call__(self, name, args):
            if name == 'list_posts' and args['first'] > 1 and not getattr(self, 'queued', False):
                self.queued = True; queue(env, 'remove_channel', {'post_id':'a'})
            return super().__call__(name, args)
    run(Late(post('a', status='scheduled')))
    assert item(env)['state'] == 'done' and snapshot(env)['posts'][0]['status'] == 'draft'


def test_lock(env):
    with (env/'buffer-sync.lock').open('w') as f:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); b = Buffer()
        assert 'already running' in run(b) and not b.calls
        assert s.start(Ctx(b)) == {'started': True} and not b.calls  # it waits for the other process
    finish()
    assert b.calls


def finish():
    for thread in threading.enumerate():
        if thread.name == 'pilotage-buffer-sync': thread.join(timeout=10)
    assert not s._running


def test_request_starts_one_background_sync(env):
    entered, release = threading.Event(), threading.Event()
    class Slow(Buffer):
        def __call__(self, name, args):
            entered.set(); assert release.wait(10)
            return super().__call__(name, args)
    ctx = Ctx(Slow(post('a')))
    assert s.start(ctx) == {'started': True}
    assert entered.wait(10)
    assert s.start(ctx) == {'started': False}
    reads = []
    original = s.Sync.run
    def counted(self):
        reads.append(1); return original(self)
    s.Sync.run = counted
    try: release.set(); finish()
    finally: s.Sync.run = original
    assert reads == [1]  # the request made during the first run gets its own run
    assert [p['id'] for p in snapshot(env)['posts']] == ['a']


def test_request_and_idle_task_do_nothing_when_off(env, tmp_path, monkeypatch):
    configure(tmp_path, monkeypatch, enabled=False)
    b = Buffer(post('a'))
    assert s.start(Ctx(b)) == {'started': False, 'enabled': False}
    assert s.idle(Ctx(b)) is None and not b.calls
    assert not (env / 'communications.json').exists() and not (env / 'buffer-sync.lock').exists()


def test_idle_task_syncs_and_says_what_it_did(env):
    assert s.idle(Ctx(Buffer(post('a')))) == '1 posts read, 0 changes applied'


def aged(env, **changes):
    (env / 'communications.json').write_text(json.dumps({**snapshot(env), **changes}))


def test_idle_task_spares_buffer_requests(env):
    b = Buffer(post('a')); s.idle(Ctx(b))
    assert len(b.calls) == 1  # nothing waits: the read is the only request
    assert s.idle(Ctx(b)) is None and len(b.calls) == 1  # read less than six hours ago
    aged(env, synced_at=time.time() - 7 * 3600)
    assert s.idle(Ctx(b)) and len(b.calls) == 2
    queue(env, 'swap', {'a': 'a', 'b': 'missing'})
    assert s.idle(Ctx(b)) and len(b.calls) > 3  # a waiting change does not wait six hours


@pytest.mark.parametrize('language,expected', [('en', 'request limit is reached'), ('fr', 'limite de requêtes')])
def test_request_limit_is_named_and_respected(env, language, expected):
    b = Buffer(post('a')); s.idle(Ctx(b))
    path = Path(os.environ['PILOTAGE_CONFIG'])
    path.write_text(yaml.safe_dump({**yaml.safe_load(path.read_text()), 'language': language}))
    aged(env, synced_at=0)
    asked = []
    def limited(name, args):
        asked.append(name)
        raise RuntimeError('Too many requests from this client. (Retry-After: 7200): Request failed with status code 429')
    before = time.time(); s.idle(Ctx(limited))
    saved = snapshot(env)
    assert expected in saved['error'] and [p['id'] for p in saved['posts']] == ['a']
    assert before + 7200 <= saved['retry_at'] <= time.time() + 7200
    assert s.idle(Ctx(limited)) is None and len(asked) == 1  # no request until Buffer accepts them again
    aged(env, retry_at=time.time() - 1)
    s.idle(Ctx(b))
    assert snapshot(env)['error'] is None and 'retry_at' not in snapshot(env)


def test_home_is_followed_between_two_runs(tmp_path, monkeypatch):
    monkeypatch.delenv('PILOTAGE_CONFIG', raising=False)
    for name in ('one', 'two'):
        home = tmp_path / name; home.mkdir()
        (home / 'pilotage.yaml').write_text(yaml.safe_dump({'communications': {
            'enabled': True, 'organization_id': name, 'channels': dict(CHANNELS)}}))
    for name in ('one', 'two'):
        monkeypatch.setenv('HERMES_HOME', str(tmp_path / name))
        b = Buffer(post(name))
        run(b)
        assert b.calls[0][1]['organizationId'] == name
        saved = tmp_path / name / 'plugin-data' / 'pilotage' / 'communications.json'
        assert [p['id'] for p in json.loads(saved.read_text())['posts']] == [name]
    monkeypatch.setenv('PILOTAGE_DATA_DIR', str(tmp_path / 'forced'))
    run(Buffer())
    assert (tmp_path / 'forced' / 'communications.json').exists()
