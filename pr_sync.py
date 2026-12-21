#!/usr/bin/env python3
"""Route open GitHub pull requests to a Hermes review card (no model call here)."""
import argparse
import fcntl
import fnmatch
import importlib.util
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import time
from contextlib import contextmanager, closing, nullcontext
from datetime import datetime, timedelta, timezone
from pathlib import Path

_spec = importlib.util.spec_from_file_location('pilotage_pr_config', Path(__file__).resolve().parent / 'dashboard' / 'pilotage_config.py')
_config = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_config)
load_pilotage_config = _config.load_config
root = os.environ.get('HERMES_AGENT_DIR', str(Path.home() / '.hermes' / 'hermes-agent'))
if root not in sys.path: sys.path.insert(0, root)
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc, projects_db

REVIEWER = 'default'
ACTION = 'OK = squash-merge si CI verte ; Abandonner = fermer la PR ; texte = demander une retouche'
FIELDS = 'state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,statusCheckRollup,title,url'


def gh(args, dry):
    return subprocess.run(['gh', *args], capture_output=True, text=True, check=True).stdout


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except FileNotFoundError: return default


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, name = tempfile.mkstemp(dir=path.parent, prefix='.pr-sync-')
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False); f.flush(); os.fsync(f.fileno())
        os.replace(name, path)
    finally:
        if os.path.exists(name): os.unlink(name)


@contextmanager
def lock(path):
    fd = os.open(path, os.O_CREAT | os.O_RDWR, 0o600)
    with os.fdopen(fd, 'a+') as f:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try: yield
        finally: fcntl.flock(f, fcntl.LOCK_UN)


def projects():
    result = {}
    path = projects_db.projects_db_path()
    if not path.exists(): return result
    conn = sqlite3.connect(f'file:{path}?mode=ro', uri=True); conn.row_factory = sqlite3.Row
    with closing(conn):
        for p in projects_db.list_projects(conn, include_archived=False):
            for folder in p.folders:
                try:
                    url = subprocess.run(['git', '-C', folder.path, 'remote', 'get-url', 'origin'], capture_output=True, text=True, check=True).stdout.strip()
                except (OSError, subprocess.CalledProcessError): continue
                match = re.fullmatch(r'(?:git@github\.com:|https://github\.com/)([^/]+/[^/]+?)(?:\.git)?/?', url)
                if match: result[match.group(1).lower()] = p
    return result


def allowed(repo, cfg):
    return not any(fnmatch.fnmatchcase(repo.lower(), pattern.lower()) for pattern in ['vm-backup-*', *cfg['deny_repos']])


def detail(repo, number, dry):
    args = ['pr', 'view', str(number), '--repo', repo, '--json', FIELDS]
    data = json.loads(gh(args, dry))
    if data.get('mergeable') == 'UNKNOWN':
        time.sleep(3); data = json.loads(gh(args, dry))
    return data


def assessment(pr):
    failed, running = [], []
    for check in pr.get('statusCheckRollup') or []:
        name = check.get('name') or check.get('context') or 'check'
        if 'status' in check:
            if check.get('status') != 'COMPLETED': running.append(name)
            elif check.get('conclusion') not in ('SUCCESS', 'NEUTRAL', 'SKIPPED'): failed.append(name)
        elif check.get('state') != 'SUCCESS':
            (running if check.get('state') in ('PENDING', 'EXPECTED') else failed).append(name)
    ci = 'none' if not pr.get('statusCheckRollup') else 'green' if not (failed or running) else '; '.join(x for x in ('failing: ' + ', '.join(failed) if failed else '', 'running: ' + ', '.join(running) if running else '') if x)
    if pr.get('state') != 'OPEN': merge = 'PR is not open'
    elif pr.get('isDraft'): merge = 'PR is draft'
    elif pr.get('mergeable') == 'UNKNOWN': merge = 'GitHub is still computing mergeability'
    elif pr.get('mergeable') == 'CONFLICTING' or pr.get('mergeStateStatus') == 'DIRTY': merge = 'conflict'
    elif pr.get('mergeable') != 'MERGEABLE': merge = 'not mergeable'
    else: merge = 'yes'
    return ci, merge, not failed and not running and merge == 'yes'


def review_body(pr, repo, number):
    ci, merge, _ = assessment(pr); ref = f'{number} --repo {repo}'
    return (f'**Next action:** read the PR: `gh pr view {ref}` then `gh pr diff {ref}`.\n\n'
            f'**Outcome:** {pr.get("title", "")}\n{pr.get("url", "")}\n\n'
            f'**Steps:**\n'
            f'1. Judge the diff against the PR description. Re-read CI and mergeability live; at creation: CI {ci}, mergeable: {merge}.\n'
            f'2. Clean (CI green or none, mergeable, no decision for the owner): `gh pr merge {ref} --squash --match-head-commit <headRefOid read now>`, then complete this card.\n'
            f'3. Not clean (red CI, conflict, defect): comment on the PR what to fix, do not merge, complete this card. A new commit on the PR brings a new review.\n'
            f'4. The owner must decide (functional choice, visual rendering, production restart): create ONE card, assignee `default`, `needs_input`, key `gh-pr-ask:{repo}#{number}`, a single question answerable in a sentence, and say in its body what to do on each answer. Then complete this card.\n\n'
            f'**Done when:** the PR is merged, or commented, or one question card exists. Start the summary with one plain-French sentence.\n\n'
            f'Head: {pr.get("headRefOid", "")}')


def reviewed_head(card):
    match = re.search(r'^Head: (\S+)$', card['body'] or '', flags=re.M)
    return match.group(1) if match else None


def question(pr):
    ci, merge, _ = assessment(pr)
    return f'CI: {ci} ; Mergeable: {merge}\n{ACTION}'


def failure(exc):
    text = (getattr(exc, 'stderr', None) or str(exc) or type(exc).__name__).strip()
    return text.splitlines()[0][:200] if text else type(exc).__name__


def parse_key(key):
    match = re.fullmatch(r'gh-pr:([^/\s]+/[^/#\s]+)#([0-9]+)', key or '')
    return (match.group(1), match.group(2)) if match else (None, None)


def main(argv=None, now=None):
    parser = argparse.ArgumentParser(); parser.add_argument('--dry-run', action='store_true'); parser.add_argument('--owner'); opts = parser.parse_args(argv)
    settings = load_pilotage_config()[0]; cfg = settings['pr_sync']; dry = opts.dry_run
    if not cfg['enabled'] and not dry: return 0
    owner = opts.owner or cfg['owner']
    if not owner: parser.error('pr_sync.owner or --owner is required')
    days = int(os.environ.get('PR_SYNC_MAX_AGE_DAYS', cfg['max_age_days']))
    now = now or datetime.now(timezone.utc); cutoff = now - timedelta(days=days)
    directory = Path(settings['communications']['data_dir'] or _config.home() / 'pilotage').expanduser()
    if not dry: directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        with nullcontext() if dry else lock(directory / 'pr-sync.lock'):
            return sync(cfg, settings['owner'], owner, cutoff, directory, dry)
    except BlockingIOError: return 0


def sync(cfg, owner_cfg, owner, cutoff, directory, dry):
    state_path = directory / 'pr-sync.json'; state = read(state_path, {})
    abandoned = state.setdefault('abandoned', {}); awaiting = state.setdefault('awaiting', {}); consumed = state.setdefault('consumed_comments', {})
    counts = {}
    def effect(kind, message, fn=None):
        counts[kind] = counts.get(kind, 0) + 1
        if dry: print(f'{kind}  {message}'); return None
        result = fn() if fn else None
        fd = os.open(directory / 'pr-sync.log', os.O_CREAT | os.O_APPEND | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'a', encoding='utf-8') as f: f.write(json.dumps({'effect':kind, 'detail':message}, ensure_ascii=False) + '\n')
        return result
    def save():
        if not dry: write(state_path, state)
    def change(kind, msg, fn): return effect(kind, msg, fn)
    boards = {b['slug']: b for b in kb.list_boards(include_archived=False)}
    mapped = projects()
    authors = {a.strip().lower() for a in [owner_cfg['name'], *owner_cfg['authors']]}
    tracked = []
    for slug, board in boards.items():
        path = Path(board['db_path'])
        if not path.exists(): continue
        conn = sqlite3.connect(f'file:{path}?mode=ro', uri=True); conn.row_factory = sqlite3.Row
        with closing(conn):
            for row in conn.execute("SELECT * FROM tasks WHERE idempotency_key LIKE 'gh-pr:%'"):
                item = dict(row); item['board'] = slug
                item['events'] = [dict(e) for e in conn.execute('SELECT * FROM task_events WHERE task_id=? ORDER BY id', (item['id'],))]
                item['comments'] = [dict(c) for c in conn.execute('SELECT * FROM task_comments WHERE task_id=? ORDER BY id', (item['id'],))]
                tracked.append(item)
    seen = set(); handled = set()
    def mutate(card, kind, message, func):
        def apply():
            with kbc.connect_closing(board=card['board']) as conn: return func(conn)
        return change(kind, message, apply)
    def reblock(card, reason):
        def apply(conn):
            with kb.write_txn(conn): conn.execute('UPDATE tasks SET block_kind=NULL, block_recurrences=0 WHERE id=?', (card['id'],))
            if not kb.block_task(conn, card['id'], reason=reason, kind='needs_input'): raise RuntimeError('cannot reblock card')
        mutate(card, 'reblock', card['id'] + ' ' + reason, apply)
        consumed[card['idempotency_key']] = max((c['id'] for c in card['comments']), default=0); save()
    def archive(card, note):
        def apply(conn):
            kb.add_comment(conn, card['id'], cfg['author'], note)
            if not kb.archive_task(conn, card['id']): raise RuntimeError('cannot archive card')
        mutate(card, 'archive', card['id'] + ' ' + note, apply); card['status'] = 'archived'
        awaiting.pop(card['idempotency_key'], None)
        consumed[card['idempotency_key']] = max((c['id'] for c in card['comments']), default=0); save()
    for card in tracked:
        try:
            key = card['idempotency_key']; repo, number = parse_key(key)
            if not repo or not allowed(repo.split('/')[1], cfg): continue
            status = card['status']; events = card['events']
            review = card['assignee'] == REVIEWER
            last_block = next((e for e in reversed(events) if e['kind'] == 'blocked'), None)
            last_transition = next((e for e in reversed(events) if e['kind'] in ('blocked', 'scheduled')), None)
            comments = [c for c in card['comments'] if c['author'].strip().lower() in authors and c['id'] > consumed.get(key, 0) and (not last_block or c['created_at'] >= last_block['created_at'])]
            if last_transition and last_transition['kind'] == 'scheduled' and key not in consumed:
                comments = [c for c in comments if c['created_at'] > last_transition['created_at']]
            text = comments[-1]['body'].strip() if comments else ''
            if status == 'archived' and key not in handled and abandoned.get(key) is not True and (text or isinstance(abandoned.get(key), str)):
                reason = abandoned.get(key) or text
                if not reason: continue
                abandoned[key] = reason; save()
                pr = detail(repo, number, dry)
                if pr.get('state') == 'OPEN':
                    change('close', key, lambda: gh(['pr', 'close', number, '--repo', repo, '--comment', reason], dry))
                abandoned[key] = True; save(); handled.add(key); continue
            if review: continue  # a Hermes review card: its worker decides, the owner's answers below are for cards without assignee
            if status == 'blocked' and not any(c['author'].strip().lower() in authors for c in card['comments']):
                archive(card, 'Replaced by a Hermes review card.'); continue
            if status == 'ready' and last_transition:
                pr = detail(repo, number, dry)
                if last_transition['kind'] == 'scheduled' and not comments:
                    reblock(card, question(pr)); continue
                normalized = re.sub(r'[^\w]+$', '', text.lower().strip()).strip()
                if normalized in ('', 'ok', 'merge', 'lgtm', 'oui', 'yes'):
                    ci, merge, green = assessment(pr)
                    if not green: reblock(card, question(pr)); continue
                    try:
                        change('merge', key, lambda: gh(['pr','merge',number,'--repo',repo,'--squash','--match-head-commit',pr['headRefOid']], dry))
                    except subprocess.CalledProcessError as exc:
                        reblock(card, (exc.stderr or 'GitHub refused the merge').splitlines()[0]); continue
                    def complete(conn):
                        kb.add_comment(conn, card['id'], cfg['author'], 'Squash-merged on GitHub.')
                        if not kb.complete_task(conn, card['id'], result='Squash-merged on GitHub.', summary='Squash-merged on GitHub.'): raise RuntimeError('cannot complete card')
                    mutate(card, 'complete', card['id'], complete); handled.add(key)
                else:
                    if cfg['agora_repo'] and not allowed(cfg['agora_repo'].rsplit('/', 1)[-1], cfg):
                        raise ValueError('denied agora repository')
                    change('comment', key, lambda: gh(['pr','comment',number,'--repo',repo,'--body',text], dry))
                    if cfg['agora_repo']:
                        agent = 'hermes' if re.search(r't_[0-9a-f]{8}', pr.get('headRefName') or '') else cfg['agents'].get(repo.split('/')[1], 'ari')
                        args = ['issue','create','--repo',cfg['agora_repo'],'--title',f'[PR {repo.split("/")[1]}#{number}] change request','--body',text+'\n\n'+pr.get('url', ''),'--label',f'to:{agent},from:hermes,status:queued,kind:task']
                        if agent != 'hermes': args += ['--assignee', owner]
                        # The PR comment is posted: a failed wake-up is logged, never retried (it would post the comment twice).
                        try: change('issue', key, lambda: gh(args, dry))
                        except subprocess.CalledProcessError as exc: effect('error', key + ' wake-up issue: ' + failure(exc))
                    awaiting[key] = pr['headRefOid']; consumed[key] = max((c['id'] for c in card['comments']), default=0); save()
                    mutate(card, 'schedule', card['id'], lambda conn: kb.schedule_task(conn, card['id'], reason='Awaiting a new PR commit'))
                continue
            if status == 'scheduled' and key in awaiting:
                pr = detail(repo, number, dry)
                if pr.get('state') != 'OPEN' or pr.get('isDraft'): archive(card, 'PR closed, merged or draft on GitHub.'); handled.add(key)
                elif pr.get('headRefOid') != awaiting[key]:
                    mutate(card, 'unblock', card['id'], lambda conn: kb.unblock_task(conn, card['id']))
                    reblock(card, question(pr)); awaiting.pop(key, None); save()
        except (subprocess.CalledProcessError, RuntimeError, ValueError, KeyError, json.JSONDecodeError) as exc:
            effect('error', card['idempotency_key'] + ' ' + failure(exc))
    search = json.loads(gh(['search','prs','--owner',owner,'--state','open','--draft=false','--archived=false','--updated', '>='+cutoff.date().isoformat(),'--limit','200','--json','repository,number,title,isDraft,author,updatedAt,url'], dry))
    for pr in search:
        try:
            repo_data = pr['repository']; name = repo_data['name']; repo = repo_data['nameWithOwner']; author = pr.get('author') or {}; login = author.get('login') or ''
            if not allowed(name, cfg): effect('skip', 'denied repository'); continue
            if author.get('is_bot') or login.lower().endswith('[bot]') or login.lower() in {x.lower() for x in ['dependabot[bot]', *cfg['deny_authors']]}:
                effect('skip', 'denied author '+login); continue
            if pr.get('isDraft') or datetime.fromisoformat(pr['updatedAt'].replace('Z','+00:00')) < cutoff: continue
            key = f'gh-pr:{repo}#{pr["number"]}'; seen.add(key)
            if key in abandoned or key in handled: continue
            card = next((c for c in tracked if c['idempotency_key'] == key and c['status'] != 'archived'), None)
            if card and not (card['assignee'] == REVIEWER and card['status'] == 'done'): continue
            data = detail(repo, pr['number'], dry); data.setdefault('title', pr['title']); data.setdefault('url', pr['url'])
            if data.get('state') != 'OPEN' or data.get('isDraft'): continue
            if card:
                if reviewed_head(card) == data.get('headRefOid'): continue
                archive(card, 'New commit on the PR: reviewed again.')
            project = mapped.get(repo.lower())
            board = (project.board_slug if project and project.board_slug else cfg['board'])
            if board not in boards: board = 'default'
            title = f'[PR {name}#{pr["number"]}] {pr["title"]}'; ci, merge, _ = assessment(data)
            def create():
                with kbc.connect_closing(board=board) as conn:
                    # Scratch and no project: a review reads the PR through gh, it needs no worktree of the repository.
                    kb.create_task(conn, title=title, body=review_body(data, repo, pr['number']), assignee=REVIEWER, created_by=cfg['author'], idempotency_key=key, workspace_kind='scratch', board=board, project_id='')
            change('review', f'{board}  {title}  (CI: {ci}, mergeable: {merge}) key={key}', create)
        except (subprocess.CalledProcessError, RuntimeError, ValueError, KeyError, json.JSONDecodeError) as exc:
            effect('error', ('gh-pr:%s#%s' % (pr['repository']['nameWithOwner'], pr['number']) if allowed(pr['repository']['name'], cfg) else 'denied repository') + ' ' + failure(exc))
    for card in tracked:
        try:
            key = card['idempotency_key']; repo, number = parse_key(key)
            if not repo or not allowed(repo.split('/')[1], cfg) or key in seen or key in handled or card['status'] in ('archived','done','running'): continue
            pr = detail(repo, number, dry)
            if pr.get('state') != 'OPEN' or pr.get('isDraft'): archive(card, 'PR closed, merged or draft on GitHub.')
        except (subprocess.CalledProcessError, RuntimeError, ValueError, KeyError, json.JSONDecodeError) as exc:
            effect('error', card['idempotency_key'] + ' ' + failure(exc))
    if not dry: save()
    print('summary  ' + ', '.join(f'{k}={v}' for k,v in sorted(counts.items())))
    return 0


if __name__ == '__main__': sys.exit(main())
