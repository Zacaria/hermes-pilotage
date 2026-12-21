"""Offline agents bus bridge against a disposable native Kanban."""
import importlib.util
import json
import subprocess
from pathlib import Path

import pytest
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc


@pytest.fixture
def env(tmp_path, monkeypatch):
    home = tmp_path / 'home'; home.mkdir()
    monkeypatch.setenv('HERMES_HOME', str(home))
    monkeypatch.setattr(Path, 'home', lambda: tmp_path)
    for key in ('HERMES_KANBAN_DB', 'HERMES_KANBAN_HOME', 'HERMES_KANBAN_BOARD'):
        monkeypatch.delenv(key, raising=False)
    from agent import delegation_context
    fence = delegation_context.kanban_path_is_fenced
    monkeypatch.setattr(delegation_context, 'kanban_path_is_fenced', lambda path: False if path and Path(path).resolve().is_relative_to(home.resolve()) else fence(path))
    config = tmp_path / 'pilotage.yaml'
    config.write_text('language: fr\nowner:\n  name: Alex\n  authors: [alex]\nagora_bridge:\n  enabled: true\n  repo: Example/agora\n  doorbell: Example\n')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(config))
    kb.init_db(board='default')
    path = Path(__file__).resolve().parents[1] / 'agora_bridge.py'
    spec = importlib.util.spec_from_file_location('test_agora_bridge_module', path)
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    fake = Github(); monkeypatch.setattr(module, 'gh', fake)
    return module, fake, home, config


class Github:
    def __init__(self):
        self.calls = []; self.fail = None
        self.issues = {}
    def __call__(self, args, dry):
        self.calls.append(args)
        n = args[2]; issue = self.issues.setdefault(n, {'labels':[{'name':'to:hermes'}, {'name':'status:in-progress'}], 'assignees':[], 'comments':[]})
        kind = 'comment' if args[1] == 'comment' else 'labels' if '--add-label' in args else 'bell' if '--add-assignee' in args else None
        if self.fail == kind and kind:
            self.fail = None
            raise subprocess.CalledProcessError(1, args, stderr='failed\nother')
        if args[1] == 'view': return json.dumps(issue)
        if kind == 'comment': issue['comments'].append({'body':args[-1], 'createdAt':'2026-12-21T00:00:00Z'})
        return ''


def run(env, *args): return env[0].main(list(args), now=1800000000)
def create(key='agora:31:slug', title='Example task', body=''):
    with kbc.connect_closing(board='default') as conn:
        return kb.create_task(conn, title=title, body=body, created_by='agent', idempotency_key=key, board='default')
def comment(tid, author='alex', text='Please do this'):
    with kbc.connect_closing(board='default') as conn: kb.add_comment(conn, tid, author, text)
def done(tid):
    with kbc.connect_closing(board='default') as conn: assert kb.complete_task(conn, tid, result='Finished.', summary='Finished.')
def actions(env, action): return [c for c in env[1].calls if c[1] == action]


def test_baseline(env, capsys):
    tid = create(); comment(tid); done(tid)
    assert run(env) == 0
    assert not env[1].calls and 'baseline' in capsys.readouterr().out
    state = json.loads((env[2]/'pilotage'/'agora-bridge.json').read_text())
    assert state['since'] == 1800000000 and state['posted'] == {}


def test_reply_and_idempotence(env):
    tid = create(); comment(tid); comment(tid, 'other', 'ignore')
    run(env, '--since', '0'); run(env)
    calls = actions(env, 'comment'); assert len(calls) == 1
    assert 'Please do this' in calls[0][-1] and '<!-- pilotage-agora-bridge keys=' in calls[0][-1]
    edits = actions(env, 'edit'); assert len(edits) == 2
    assert '--remove-assignee' in edits[0] and '--add-assignee' in edits[1]


def test_done_and_live_sibling(env):
    tid = create(); done(tid); run(env, '--since', '0'); run(env)
    edits = actions(env, 'edit'); label = next(c for c in edits if '--add-label' in c)
    assert label[label.index('--remove-label')+1] == 'to:hermes,status:in-progress'
    assert label[label.index('--add-label')+1] == 'to:ari,status:done'
    assert len(actions(env, 'comment')) == 1


def test_done_live_sibling(env):
    tid = create(); done(tid); create('ask:agora:31:second'); run(env, '--since', '0')
    assert len(actions(env, 'comment')) == 1 and not any('--add-label' in c for c in actions(env, 'edit'))


def test_handback(env):
    tid = create(); done(tid)
    with kbc.connect_closing(board='default') as conn:
        conn.execute('UPDATE tasks SET started_at=1 WHERE id=?', (tid,)); conn.commit()
    env[1].issues['31'] = {'labels':[], 'assignees':[], 'comments':[{'body':'**Hermes → Ari** done', 'createdAt':'2099-01-01T00:00:00Z'}]}
    run(env, '--since', '0'); assert not actions(env, 'comment') and not actions(env, 'edit')


def test_marker_after_state_loss(env):
    tid = create(); comment(tid); run(env, '--since', '0')
    (env[2]/'pilotage'/'agora-bridge.json').unlink(); run(env, '--since', '0')
    assert len(actions(env, 'comment')) == 1


def test_labels_already_done(env):
    tid = create(); done(tid)
    env[1].issues['31'] = {'labels':[{'name':'to:ari'}, {'name':'status:done'}], 'assignees':[], 'comments':[]}
    run(env, '--since', '0'); assert not any('--add-label' in c for c in actions(env, 'edit'))


@pytest.mark.parametrize('failed', ['comment', 'labels', 'bell'])
def test_retry(env, failed):
    tid = create(); done(tid); env[1].fail = failed
    run(env, '--since', '0'); run(env)
    assert len(actions(env, 'comment')) == (2 if failed == 'comment' else 1)
    assert not json.loads((env[2]/'pilotage'/'agora-bridge.json').read_text())['retry']


def test_detection_and_sanitizer(env):
    m = env[0]
    assert m.issue_number({'idempotency_key':'agora:31:slug'}, 'Example/agora') == 31
    assert m.issue_number({'idempotency_key':'ask:agora:25:slug'}, 'Example/agora') == 25
    assert m.issue_number({'body':'Example/agora#31'}, 'Example/agora') == 31
    assert m.issue_number({'body':'Example/agora#31 agora#32'}, 'Example/agora') is None
    result = m.clean('a@example.com ghp_1234567890abcdef 0123456789abcdef0123456789abcdef01234567 2026-12-21 t_7f362b10 06 12 34 56 78', 400)
    assert '[email]' in result and result.count('[masked]') == 2 and '[phone]' in result
    assert '2026-12-21' in result and 't_7f362b10' in result


def test_dry_and_disabled(env):
    tid = create(); comment(tid); run(env, '--dry-run', '--since', '0')
    assert not (env[2]/'pilotage'/'agora-bridge.json').exists()
    assert not actions(env, 'comment') and not actions(env, 'edit')
    env[3].write_text('agora_bridge:\n  enabled: false\n')
    env[1].calls.clear(); run(env); assert not env[1].calls
