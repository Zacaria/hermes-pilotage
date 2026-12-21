"""Additional offline coverage for grouped issue notifications."""
from test_agora_bridge import env, create, comment, done, run, actions
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc


def test_error_without_stderr_never_exposes_body(env):
    import subprocess
    secret = 'uniquereplysensitive'
    tid = create(); comment(tid, 'alex', secret)
    def fail(args, dry):
        if args[1] == 'view': return '{"labels":[],"assignees":[],"comments":[]}'
        raise subprocess.CalledProcessError(1, args)
    env[0].gh = fail
    run(env, '--since', '0')
    assert secret not in (env[2]/'pilotage'/'agora-bridge.log').read_text()


def test_non_owner_only_is_ignored(env):
    tid = create(); comment(tid, 'other', 'ignore')
    run(env, '--since', '0')
    assert not env[1].calls


def test_grouping_and_summary_links(env):
    first = create('agora:31:first'); second = create('agora:31:second')
    comment(first, ' Alex ', 'Owner answer'); done(second)
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET result=? WHERE id=?", ('Result https://github.com/Example/agora/issues/5?secret=hidden', second))
        conn.execute("INSERT INTO task_runs(task_id,status,started_at,summary,metadata) VALUES(?,?,?,?,?)", (second, 'done', 1, 'Shipped. Extra. https://github.com/Example/agora/pull/42?x=1', '{\"url\":\"https://github.com/Example/agora/commit/abc#fragment\"}'))
        conn.commit()
    run(env, '--since', '0')
    posted = actions(env, 'comment'); assert len(posted) == 1
    text = posted[0][-1]
    assert first in text and second in text and 'Owner answer' in text and 'Shipped' in text
    assert 'https://github.com/Example/agora/pull/42' in text and 'https://github.com/Example/agora/issues/5' in text
    assert 'https://github.com/Example/agora/commit/abc' in text and 'secret=hidden' not in text
    assert 'Extra.' not in text


def test_replies_older_than_since_are_skipped(env):
    tid = create(); comment(tid)
    with kbc.connect_closing(board='default') as conn:
        conn.execute('UPDATE task_comments SET created_at=1 WHERE task_id=?', (tid,)); conn.commit()
    run(env, '--since', '2'); assert not env[1].calls


def test_handback_before_latest_run_does_not_cover(env):
    tid = create(); done(tid)
    with kbc.connect_closing(board='default') as conn:
        conn.execute('INSERT INTO task_runs(task_id,status,started_at) VALUES(?,?,?)', (tid, 'done', 1800000000)); conn.commit()
    env[1].issues['31'] = {'labels':[], 'assignees':[], 'comments':[{'body':'**Hermes → Ari** old', 'createdAt':'2020-01-01T00:00:00Z'}]}
    run(env, '--since', '0'); assert len(actions(env, 'comment')) == 1
