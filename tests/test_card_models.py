"""Observed model turns, using isolated Kanban and session stores."""
import json
import sqlite3

from persistence_assembly import profile_scope, store_location
from hermes_cli import kanban_db_connect as kbc
from test_pilotage_api import env, create


def test_thinking_level(env):
    from pilotage_models import thinking_level
    for tokens, calls, expected in [(745, 5, 1), (750, 5, 2), (3750, 5, 2), (3755, 5, 3), (3752.5, 5, 3), (750, 4, None), (None, 5, None), (0, 5, None), (750, None, None)]:
        assert thinking_level(tokens, calls) == expected


def test_running_thinking(env, tmp_path):
    client, _ = env
    task = create()
    with kbc.connect_closing(board='default') as db:
        db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)", (task, None, 'running', 100, json.dumps({'worker_session_id':'s'})))
        db.execute("UPDATE tasks SET reasoning_effort='high' WHERE id=?", (task,))
    path = store_location(profile_scope(home=tmp_path / '.hermes'))
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE sessions(id TEXT, reasoning_tokens INTEGER, api_call_count INTEGER);
            CREATE TABLE session_model_usage(session_id TEXT, model TEXT, billing_provider TEXT, api_call_count INTEGER);''')
        db.execute('INSERT INTO sessions VALUES (?,?,?)', ('s', 4000, 5))
    config = tmp_path / '.hermes' / 'config.yaml'
    config.write_text('agent:\n  reasoning_effort: low\n')
    key = 'default:' + task
    def read():
        return client.get('/card-models', params={'cards':key}).json()['cards'][key]
    assert read()['thinking'] == {'level':3, 'effort':'high'}
    assert client.get('/card', params={'board':'default', 'task_id':task}).json()['thinking'] == {'level':3, 'effort':'high'}
    with kbc.connect_closing(board='default') as db:
        db.execute('UPDATE tasks SET reasoning_effort=NULL WHERE id=?', (task,))
    assert read()['thinking'] == {'level':3, 'effort':'low'}
    config.write_text('agent: {}\n')
    assert read()['thinking'] == {'level':3}
    with kbc.connect_closing(board='default') as db:
        db.execute("UPDATE task_runs SET status='done' WHERE task_id=?", (task,))
    assert 'thinking' not in read()
    with kbc.connect_closing(board='default') as db:
        db.execute("UPDATE task_runs SET status='running' WHERE task_id=?", (task,))
    with sqlite3.connect(path) as db:
        db.executescript('DROP TABLE sessions; CREATE TABLE sessions(id TEXT); INSERT INTO sessions VALUES (\'s\');')
    assert 'thinking' not in read()


def test_model_measurements(env, tmp_path):
    client, _ = env
    task = create()
    with kbc.connect_closing(board='default') as db:
        for i, sid in enumerate(('a', 'b', 'b')):
            db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)", (task, None, 'done', 100-i, json.dumps({'worker_session_id':sid})))
    path = store_location(profile_scope(home=tmp_path / '.hermes'))
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE sessions(id TEXT);
            CREATE TABLE session_model_usage(session_id TEXT, model TEXT, billing_provider TEXT, api_call_count INTEGER, task TEXT, input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER, reasoning_tokens INTEGER);''')
        db.executemany('INSERT INTO session_model_usage VALUES (?,?,?,?,?,?,?,?,?,?)', [
            ('a','alpha','direct',3,'',100,200,30,40,300),
            ('b','alpha','direct',2,'',70,130,20,20,3000),
            ('b','alpha','other',1,'',30,70,10,20,1500),
            ('a','beta','direct',5,'',None,10,0,0,1000),
            ('b','beta','direct',1,'',10,10,0,0,200),
            ('a','aux','direct',5,'vision',10000,0,0,0,10000)])
    result = client.get('/card', params={'board':'default', 'task_id':task}).json()
    assert result['models'] == [{'model':'alpha','turns':6,'tokens':740,'thinking':3}, {'model':'beta','turns':6,'thinking':2}]
    assert next(m for m in result['runs'][0]['models'] if m['model'] == 'alpha')['tokens'] == 370
    assert not any(key.startswith('_') for run in result['runs'] for model in run['models'] for key in model)


def test_direct_usage_and_missing_cards(env, tmp_path):
    client, _ = env
    task = create()
    with kbc.connect_closing(board='default') as db:
        db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)",
                   (task, None, 'running', 100, json.dumps({'worker_session_id': 'session-a'})))
        db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)",
                   (task, None, 'done', 50, json.dumps({'worker_session_id': 'session-b'})))
    path = store_location(profile_scope(home=tmp_path / '.hermes'))
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE sessions(id TEXT, source TEXT, session_key TEXT, model_config TEXT);
            CREATE TABLE session_model_usage(session_id TEXT, model TEXT, billing_provider TEXT, api_call_count INTEGER, task TEXT);''')
        db.execute('INSERT INTO sessions VALUES (?,?,?,?)', ('session-a', 'test', None, json.dumps({'reasoning_config': {'effort': 'high'}})))
        db.executemany('INSERT INTO session_model_usage VALUES (?,?,?,?,?)', [
            ('session-a', 'model-a[1m]', 'direct', 2, ''), ('session-a', 'model-a', 'direct', 1, ''),
            ('session-a', 'model-b', 'direct', 5, ''), ('session-a', 'aux', 'direct', 7, 'vision'),
            ('session-b', 'model-a[1M]', 'direct', 4, ''), ('session-b', 'zero', 'direct', 0, '')])
    with kbc.connect_closing(board='default') as db:  # a resumed run keeps its session: count it once
        db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)",
                   (task, None, 'done', 40, json.dumps({'worker_session_id': 'session-b'})))
    key = 'default:' + task
    response = client.get('/card-models', params={'cards': key + ',bad,default:t_deadbeef'})
    assert response.status_code == 200
    assert response.json() == {'cards': {key: {'models': [{'model': 'model-a', 'turns': 7}, {'model': 'model-b', 'turns': 5}], 'unmeasured': 0}}}
    detail = client.get('/card', params={'board': 'default', 'task_id': task}).json()
    assert detail['models'] == response.json()['cards'][key]['models']
    assert detail['runs'][0]['models'][0]['efforts'] == ['high']


def test_router_receipts_and_running_admission(env, tmp_path, monkeypatch):
    import hashlib
    import uuid
    import yaml
    client, _ = env
    task = create()
    with kbc.connect_closing(board='default') as db:
        run = db.execute("INSERT INTO task_runs(task_id,profile,status,started_at) VALUES(?,?,?,?)", (task, None, 'running', 200)).lastrowid
        db.execute("INSERT INTO task_events(task_id,run_id,kind,payload,created_at) VALUES(?,?,?,?,?)", (task, run, 'owner_admitted', json.dumps({'session_id': 's'}), 201))
        db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)", (task, 'missing', 'done', 100, json.dumps({'worker_session_id':'missing-session'})))
        db.execute("INSERT INTO task_runs(task_id,profile,status,started_at,metadata) VALUES(?,?,?,?,?)", (task, None, 'done', 50, '{}'))
    path = store_location(profile_scope(home=tmp_path / '.hermes'))
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE sessions(id TEXT, source TEXT, session_key TEXT, model_config TEXT);
            CREATE TABLE session_model_usage(session_id TEXT, model TEXT, billing_provider TEXT, api_call_count INTEGER, task TEXT);''')
        db.execute('INSERT INTO sessions VALUES (?,?,?,?)', ('s', 'gateway', None, None))
        db.execute('INSERT INTO session_model_usage VALUES (?,?,?,?,?)', ('s', 'route/economy', 'example-router', 27, ''))
    h = lambda s: hashlib.sha256(s.encode()).hexdigest()
    affinity = 'gwk_' + h('gateway|None|')[:24]
    fingerprint = h(str(uuid.uuid5(uuid.NAMESPACE_URL, 'prefix-' + affinity)))[:16]
    receipt_path = tmp_path / 'receipts.jsonl'
    rows = ([{'status':'completed', 'session':fingerprint, 'model_observed':'alpha', 'effort_transmitted':'high', 'usage':{'total_tokens':200, 'output_tokens_details':{'reasoning_tokens':800}}}] * 15 +
            [{'status':'completed', 'session':fingerprint, 'model_observed':'beta', 'effort_requested':'low', 'usage':{'total_tokens':100, 'output_tokens_details':{'reasoning_tokens':200}}}] * 8 +
            [{'status':'completed', 'session':fingerprint, 'model_observed':'beta', 'usage':None}] +
            [{'status':'failed', 'session':fingerprint, 'model_observed':'wrong'}, {'status':'completed', 'session':'other', 'model_observed':'wrong'}])
    receipt_path.write_text('\n'.join(json.dumps(r) for r in rows))
    config = tmp_path / 'pilotage.yaml'
    config.write_text(yaml.safe_dump({'router': {'provider': 'example-router', 'receipts': str(receipt_path), 'session_prefix': 'prefix-'}}))
    monkeypatch.setenv('PILOTAGE_CONFIG', str(config))
    result = client.get('/card', params={'board':'default', 'task_id':task}).json()
    assert result['models'] == [{'model':'alpha', 'turns':15, 'tokens':3000, 'thinking':3}, {'model':'beta', 'turns':9}]
    assert result['unmeasured'] == 3
    assert result['runs'][0]['models'][0]['efforts'] == ['high']
    assert result['runs'][0]['models'][1]['efforts'] == ['low']
    assert result['runs'][1]['models'] == []
    assert 'route/economy' not in json.dumps(result['models'])
    receipt_path.unlink()
    result = client.get('/card-models', params={'cards':'default:' + task}).json()['cards']['default:' + task]
    assert result == {'models': [], 'unmeasured': 27}
    assert 'route/economy' not in json.dumps(result)
