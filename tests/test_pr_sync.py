"""Offline PR sync against a disposable native Kanban."""
import importlib.util
import json
from datetime import datetime, timezone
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
    config.write_text('owner:\n  name: Alex\n  authors: [alex]\npr_sync:\n  enabled: true\n  owner: Example\n  board: default\n')
    monkeypatch.setenv('PILOTAGE_CONFIG', str(config))
    kb.init_db(board='default')
    path = Path(__file__).resolve().parents[1] / 'pr_sync.py'
    spec = importlib.util.spec_from_file_location('test_pr_sync_module', path)
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    fake = Github(); monkeypatch.setattr(module, 'gh', fake)
    module.real_projects = module.projects
    monkeypatch.setattr(module, 'projects', lambda: {})
    return module, fake, home


class Github:
    def __init__(self):
        self.calls = []; self.fail_merge = False
        self.search = [{'repository': {'name':'drive', 'nameWithOwner':'Example/drive'}, 'number':5, 'title':'Towako', 'isDraft':False, 'author':{'login':'alice','is_bot':False}, 'updatedAt':'2026-01-01T10:00:00Z', 'url':'https://github.com/Example/drive/pull/5'}]
        self.detail = {'state':'OPEN', 'isDraft':False, 'mergeable':'MERGEABLE', 'mergeStateStatus':'CLEAN', 'headRefOid':'abc', 'headRefName':'work', 'statusCheckRollup':[], 'title':'Towako', 'url':self.search[0]['url']}
    def __call__(self, args, dry):
        self.calls.append(args)
        if args[:2] == ['search', 'prs']: return json.dumps(self.search)
        if args[:2] == ['pr', 'view']: return json.dumps(self.detail)
        if args[:2] == ['pr', 'merge'] and self.fail_merge:
            import subprocess
            raise subprocess.CalledProcessError(1, args, stderr='protected branch\nother')
        return ''


def run(env, args=()): return env[0].main(list(args), now=datetime(2026,1,1,12,tzinfo=timezone.utc))
def cards():
    with kbc.connect_closing(board='default') as conn:
        return [dict(row) for row in conn.execute("SELECT * FROM tasks WHERE idempotency_key LIKE 'gh-pr:%'")]


def legacy(owner_comment=None):
    """A card made by the previous sync: no assignee, waiting on the owner."""
    with kbc.connect_closing(board='default') as conn:
        tid = kb.create_task(conn, title='[PR drive#5] Towako', body='CI: none\nMergeable: yes', assignee=None, created_by='pr-sync', idempotency_key='gh-pr:Example/drive#5', initial_status='blocked')
        assert kb.block_task(conn, tid, reason='CI: none ; Mergeable: yes', kind='needs_input')
        if owner_comment: kb.add_comment(conn, tid, 'Alex', owner_comment)
    return tid


def test_review_card_created_idempotently(env):
    assert run(env) == 0
    assert run(env) == 0
    rows = cards(); assert len(rows) == 1
    row = rows[0]
    assert row['title'] == '[PR drive#5] Towako'
    assert row['idempotency_key'] == 'gh-pr:Example/drive#5'
    assert row['status'] == 'ready' and row['assignee'] == 'default' and not row['block_kind']
    assert row['workspace_kind'] == 'scratch' and not row['project_id']
    assert 'gh pr diff 5 --repo Example/drive' in row['body'] and '--match-head-commit' in row['body']
    assert 'gh-pr-ask:Example/drive#5' in row['body'] and row['body'].rstrip().endswith('Head: abc')


def answer(text='OK', action='unblock'):
    tid = cards()[0]['id']
    with kbc.connect_closing(board='default') as conn:
        kb.add_comment(conn, tid, 'Alex', text)
        if action == 'archive': assert kb.archive_task(conn, tid)
        else: assert kb.unblock_task(conn, tid)


def reason():
    with kbc.connect_closing(board='default') as conn:
        event = conn.execute("SELECT payload FROM task_events WHERE task_id=? AND kind='blocked' ORDER BY id DESC", (cards()[0]['id'],)).fetchone()
        return json.loads(event[0])['reason']


def test_merge_ok(env):
    legacy(); answer(); run(env)
    merge = next(c for c in env[1].calls if c[:2] == ['pr','merge'])
    assert '--squash' in merge and merge[-2:] == ['--match-head-commit','abc']
    assert cards()[0]['status'] == 'done'


@pytest.mark.parametrize('bad,needle', [({'statusCheckRollup':[{'name':'tests','status':'COMPLETED','conclusion':'FAILURE'}]}, 'tests'), ({'mergeable':'CONFLICTING'}, 'conflict')])
def test_failed_checks_reblock_repeatedly(env, bad, needle):
    legacy(); env[1].detail.update(bad)
    for _ in range(2):
        answer(); run(env)
        assert cards()[0]['status'] == 'blocked' and cards()[0]['block_kind'] == 'needs_input'
        assert needle in reason()
    assert not any(c[:2] == ['pr','merge'] for c in env[1].calls)


def test_refused_merge(env):
    legacy(); env[1].fail_merge = True; answer(); run(env)
    assert cards()[0]['status'] == 'blocked' and 'protected branch' in reason()


def test_request_then_new_head(env):
    import yaml
    path = Path(__import__('os').environ['PILOTAGE_CONFIG'])
    config = yaml.safe_load(path.read_text()); config['pr_sync']['agora_repo'] = 'Example/agora'; path.write_text(yaml.safe_dump(config))
    legacy(); answer('Please change the title'); run(env)
    assert cards()[0]['status'] == 'scheduled'
    assert any(c[:2] == ['pr','comment'] and c[-1] == 'Please change the title' for c in env[1].calls)
    issue = next(c for c in env[1].calls if c[:2] == ['issue','create'])
    assert 'to:ari,from:hermes,status:queued,kind:task' in issue and issue[-2:] == ['--assignee','Example']
    env[1].detail['headRefOid'] = 'def'; run(env)
    assert cards()[0]['status'] == 'blocked' and cards()[0]['block_kind'] == 'needs_input'


def test_abandon(env):
    run(env); answer('Not needed', 'archive'); run(env); run(env)
    assert len(cards()) == 1 and cards()[0]['status'] == 'archived'
    calls = [c for c in env[1].calls if c[:2] == ['pr','close']]
    assert len(calls) == 1 and calls[0][-2:] == ['--comment','Not needed']


@pytest.mark.parametrize('change', [{'state':'MERGED'}, {'state':'CLOSED'}, {'isDraft':True}])
def test_downward(env, change):
    run(env); env[1].search = []; env[1].detail.update(change); run(env)
    assert cards()[0]['status'] == 'archived'


def test_dry_run(env, capsys):
    assert run(env, ['--dry-run']) == 0
    assert not cards() and not (env[2]/'pilotage'/'pr-sync.json').exists()
    assert 'review  default  [PR drive#5] Towako' in capsys.readouterr().out
    assert not any(c[:2] in (['pr','merge'], ['pr','comment'], ['pr','close'], ['issue','create']) for c in env[1].calls)


def test_filters(env, capsys, monkeypatch):
    import copy
    base = env[1].search[0]
    for i, patch in enumerate([{'repo':'vm-backup-secrets'}, {'author':'dependabot[bot]'}, {'bot':True}, {'draft':True}, {'old':True}]):
        row = copy.deepcopy(base); row['number'] = i+10
        if 'repo' in patch: row['repository'] = {'name':patch['repo'], 'nameWithOwner':'Example/'+patch['repo']}
        if 'author' in patch: row['author']['login'] = patch['author']
        if 'bot' in patch: row['author']['is_bot'] = True
        if 'draft' in patch: row['isDraft'] = True
        if 'old' in patch: row['updatedAt'] = '2025-11-01T00:00:00Z'
        env[1].search.append(row)
    run(env); output = capsys.readouterr().out
    assert 'vm-backup-secrets' not in output and len(cards()) == 1
    assert all('vm-backup-secrets' not in ' '.join(c) for c in env[1].calls if c[:2] == ['pr','view'])
    monkeypatch.setenv('PR_SYNC_MAX_AGE_DAYS','2'); env[1].search = []; run(env)
    search = [c for c in env[1].calls if c[:2] == ['search','prs']][-1]
    assert '>=2025-12-30' in search


def test_resume_park_does_not_repeat_old_comment(env):
    legacy(); answer('Please change it'); run(env)
    before = len([c for c in env[1].calls if c[:2] == ['pr','comment']])
    with kbc.connect_closing(board='default') as conn: assert kb.unblock_task(conn, cards()[0]['id'])
    run(env)
    assert cards()[0]['status'] == 'blocked'
    assert len([c for c in env[1].calls if c[:2] == ['pr','comment']]) == before


@pytest.mark.parametrize('remote', ['git@github.com:Example/drive.git', 'https://github.com/Example/drive'])
def test_native_project_mapping_routes_the_board(env, tmp_path, monkeypatch, remote):
    from hermes_cli import projects_db
    from types import SimpleNamespace
    kb.create_board('games', name='Games')
    folder = tmp_path / 'repos' / 'drive'; folder.mkdir(parents=True)
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Drive', slug='drive', folders=[str(folder)], board_slug='games')
    def fake_run(args, **kw):
        assert args == ['git', '-C', str(folder), 'remote', 'get-url', 'origin']
        return SimpleNamespace(stdout=remote)
    monkeypatch.setattr(env[0].subprocess, 'run', fake_run)
    monkeypatch.setattr(env[0], 'projects', env[0].real_projects)
    run(env)
    with kbc.connect_closing(board='games') as conn:
        card = dict(conn.execute("SELECT * FROM tasks WHERE idempotency_key LIKE 'gh-pr:%'").fetchone())
    # The project sets the board only: a worktree of the repository would be useless to a reviewer reading through gh.
    assert card['assignee'] == 'default' and card['status'] == 'ready' and card['workspace_kind'] == 'scratch' and not card['project_id']
    assert not cards()


def test_unknown_mergeability_retries(env, monkeypatch):
    sleeps = []; monkeypatch.setattr(env[0].time, 'sleep', sleeps.append)
    env[1].detail['mergeable'] = 'UNKNOWN'; run(env)
    assert sleeps == [3]
    assert 'GitHub is still computing mergeability' in cards()[0]['body']


def test_dry_run_after_ok_is_read_only(env, capsys):
    legacy(); answer(); before = cards()[0].copy()
    (env[2]/'pilotage').mkdir(); (env[2]/'pilotage'/'pr-sync.json').write_text('{}')
    state = (env[2]/'pilotage'/'pr-sync.json').read_bytes()
    env[1].calls.clear(); run(env, ['--dry-run'])
    assert cards()[0] == before
    assert (env[2]/'pilotage'/'pr-sync.json').read_bytes() == state
    assert 'merge  gh-pr:Example/drive#5' in capsys.readouterr().out
    assert not any(c[:2] == ['pr','merge'] for c in env[1].calls)


def test_floor_cannot_be_removed(env, capsys):
    import yaml
    path = Path(__import__('os').environ['PILOTAGE_CONFIG'])
    config = yaml.safe_load(path.read_text()); config['pr_sync'].update(deny_repos=[], deny_authors=[]); path.write_text(yaml.safe_dump(config))
    secret = dict(env[1].search[0], repository={'name':'vm-backup-private','nameWithOwner':'Example/vm-backup-private'})
    bot = dict(env[1].search[0], author={'login':'dependabot[bot]','is_bot':False}, number=8)
    env[1].search = [secret, bot]
    run(env)
    assert not cards() and not any(c[:2] == ['pr','view'] for c in env[1].calls)
    assert 'vm-backup-private' not in capsys.readouterr().out


def test_migration_archives_unanswered_cards_and_reviews_the_pr(env):
    legacy(); run(env)
    rows = {r['status']: r for r in cards()}
    assert set(rows) == {'archived', 'ready'} and rows['ready']['assignee'] == 'default'
    run(env); assert len(cards()) == 2
    assert not any(c[:2] in (['pr','close'], ['pr','merge'], ['pr','comment']) for c in env[1].calls)


def test_migration_keeps_cards_the_owner_answered(env):
    tid = legacy('Please change the title')
    run(env)
    assert [r['status'] for r in cards()] == ['blocked']   # no archive, no second review card
    with kbc.connect_closing(board='default') as conn: assert kb.unblock_task(conn, tid)
    run(env)
    assert [r['status'] for r in cards()] == ['scheduled']   # the owner's answer is still carried out
    assert any(c[:2] == ['pr','comment'] for c in env[1].calls)


def test_review_card_is_never_decided_by_the_owner_flow(env):
    run(env); tid = cards()[0]['id']
    with kbc.connect_closing(board='default') as conn:
        assert kb.block_task(conn, tid, reason='needs a look', kind='transient'); assert kb.unblock_task(conn, tid)
    run(env)
    assert cards()[0]['status'] == 'ready' and len(cards()) == 1
    assert not any(c[:2] in (['pr','merge'], ['pr','comment']) for c in env[1].calls)


def finish_review():
    with kbc.connect_closing(board='default') as conn:
        tid = cards()[0]['id']
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
        assert kb.complete_task(conn, tid, result='ok', summary='ok')


def test_new_commit_gets_a_new_review(env):
    run(env); finish_review(); run(env)
    assert [r['status'] for r in cards()] == ['done']
    env[1].detail['headRefOid'] = 'def'; run(env)
    rows = cards(); assert sorted(r['status'] for r in rows) == ['archived', 'ready']
    assert next(r for r in rows if r['status'] == 'ready')['body'].rstrip().endswith('Head: def')
    run(env); assert len(cards()) == 2


def test_running_review_survives_a_closed_pr(env):
    run(env); tid = cards()[0]['id']
    with kbc.connect_closing(board='default') as conn: conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
    env[1].search = []; env[1].detail['state'] = 'MERGED'; run(env)
    assert cards()[0]['status'] == 'running'
