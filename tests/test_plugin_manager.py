"""Pilotage loaded by the real Hermes plugin manager, in an empty home, against a fake Buffer MCP server."""
import os
import shutil
import subprocess
import sys
from pathlib import Path

PKG = Path(__file__).resolve().parents[1]

SCRIPT = r"""
import asyncio, json, os, sqlite3, sys, threading, time
from pathlib import Path
from types import SimpleNamespace
sys.path.insert(0, sys.argv[1])
import yaml

from hermes_cli.plugins import discover_plugins, get_plugin_manager, get_plugin_auxiliary_tasks
from hermes_cli.plugin_rpc import plugin_rpc_handler
from hermes_cli.plugins_idle_tasks import registered_idle_tasks, run_plugin_idle_tasks
import agent.auxiliary_client as auxiliary
from tools.mcp.models import get_runtime_store
from tools.mcp.runtime import _ensure_mcp_loop

home = Path(os.environ['HERMES_HOME'])
data = home / 'plugin-data' / 'pilotage'
calls, routed = [], []
posts = {'a': {'id': 'a', 'channelId': 'x-id', 'status': 'draft', 'dueAt': '2099-01-03T08:00:00Z', 'text': 'Hello', 'tags': []}}

class Session:
    async def call_tool(self, name, arguments=None, **kw):
        calls.append(name)
        if name == 'list_posts':
            body = {'edges': [{'node': p} for p in posts.values()], 'pageInfo': {'hasNextPage': False}}
        elif name == 'get_post':
            body = posts[arguments['postId']]
        else:
            posts['new'] = dict(arguments, id='new', status='draft', tags=[])
            body = {'id': 'new'}
        return SimpleNamespace(is_error=False, content=[SimpleNamespace(type='text', text=json.dumps(body))],
                               structured_content=None, meta=None)

def model(**kw):
    routed.append(kw['task'])
    message = SimpleNamespace(content='Bonjour', tool_calls=None)
    return SimpleNamespace(choices=[SimpleNamespace(message=message)], usage=None, model='fake')
auxiliary.call_llm = model

discover_plugins()
manager = get_plugin_manager()
assert 'pilotage:buffer-sync' in registered_idle_tasks(manager), list(registered_idle_tasks(manager))
assert any(t['key'] == 'pilotage_post_adaptation' for t in get_plugin_auxiliary_tasks())
rpc = plugin_rpc_handler('plugin.pilotage.communications.sync')
assert rpc is not None

_ensure_mcp_loop()
store = get_runtime_store()
store.servers['buffer'] = SimpleNamespace(session=Session(), _rpc_lock=asyncio.Lock())
store.trust_levels['buffer'] = 'full'

# Not listed in mcp_allowlist: the idle-task runner runs the task, and Buffer is never reached.
for thread in run_plugin_idle_tasks(idle_for_seconds=float('inf'), manager=manager).values():
    thread.join(30)
found, = (home / 'plugin-data').glob('*/idle-tasks/buffer-sync.json')
state = json.loads(found.read_text())
assert state['run_count'] == 1 and state['last_status'] == 'ok', state
refused = json.loads((data / 'communications.json').read_text())
assert 'plugins.entries.pilotage.mcp_allowlist: [buffer]' in refused['error'] and not calls, (refused, calls)

(home / 'config.yaml').write_text(yaml.safe_dump({'plugins': {'enabled': ['pilotage'],
    'entries': {'pilotage': {'mcp_allowlist': ['buffer']}}}}))
(data / 'communications-queue.json').write_text(json.dumps({'items': [{'id': 'q', 'kind': 'add_channel',
    'args': {'post_id': 'a', 'channel': 'linkedin'}, 'state': 'pending', 'created_at': 4e9, 'attempts': 0}]}))
assert rpc({}, session_id=None) == {'started': True}
# Wait for what the background sync writes.
deadline = time.monotonic() + 30
while time.monotonic() < deadline:
    saved = json.loads((data / 'communications.json').read_text())
    if saved['error'] is None and len(saved.get('posts', [])) == 2:
        break
    time.sleep(0.1)
item = json.loads((data / 'communications-queue.json').read_text())['items'][0]
assert item['state'] == 'done', item
saved = json.loads((data / 'communications.json').read_text())
assert saved['error'] is None and sorted(p['id'] for p in saved['posts']) == ['a', 'new'], saved
assert 'create_post' in calls and routed == ['pilotage_post_adaptation'], (calls, routed)

(home / 'config.yaml').write_text(yaml.safe_dump({'kanban': {'max_spawn': 0}}))
manager.invoke_hook('on_human_input_request', request_id='r', kind='clarify', session_id='s', platform='test', prompt='private')
manager.invoke_hook('on_human_input_resolved', request_id='r', kind='clarify', prompt='private', outcome='ok')
manager.invoke_hook('post_approval_response', session_id='s', surface='test', pattern_key='p', description='label', choice='allow', command='private')
turn = manager.invoke_hook('pre_llm_call', user_message='hi', conversation_history=[], is_first_turn=True)
assert len(turn) == 1 and 'Kanban pause active' in turn[0]['context'], turn
output = manager.invoke_hook('transform_terminal_output', command='hermes kanban dispatch', output='Spawned: 0')
assert len(output) == 1 and 'Kanban pause active' in output[0], output
assert manager.invoke_hook('transform_terminal_output', command='echo ok', output='ok') == []
recorder, = (t for t in threading.enumerate() if t.name == 'pilotage-events')
assert manager.unload('pilotage') and not recorder.is_alive()
with sqlite3.connect(data / 'events-default.db') as db:
    assert db.execute('select request_id, outcome from waits').fetchall() == [('r', 'ok')]
    assert db.execute('select pattern_key, choice from approvals').fetchall() == [('p', 'allow')]
    assert 'private' not in '\\n'.join(db.iterdump())
assert plugin_rpc_handler('plugin.pilotage.communications.sync') is None
assert 'pilotage:buffer-sync' not in registered_idle_tasks(manager)
print('OK')
"""


def test_real_plugin_manager(tmp_path):
    home = tmp_path / '.hermes'
    shutil.copytree(PKG, home / 'plugins' / 'pilotage',
                    ignore=shutil.ignore_patterns('tests', '.git', '__pycache__', 'docs', '.pytest_cache'))
    (home / 'config.yaml').write_text('plugins:\n  enabled: [pilotage]\n')
    (home / 'pilotage.yaml').write_text(
        'communications:\n  enabled: true\n  adapt: true\n  organization_id: org\n'
        '  channels: {x: x-id, linkedin: linkedin-id}\n')
    env = {k: v for k, v in os.environ.items() if not k.startswith(('HERMES_', 'PILOTAGE_'))}
    env.update(HOME=str(tmp_path), HERMES_HOME=str(home))
    agent = os.environ.get('HERMES_AGENT_DIR', str(Path.home() / '.hermes' / 'hermes-agent'))
    out = subprocess.run([sys.executable, '-c', SCRIPT, agent], env=env, cwd=tmp_path,
                         capture_output=True, check=False, text=True, timeout=120)
    assert out.returncode == 0 and out.stdout.strip().endswith('OK'), out.stdout + out.stderr
