#!/usr/bin/env python3
"""Notify linked agents bus issues of owner replies and completed cards."""
import argparse
import fcntl
import importlib.util
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import time
from contextlib import closing, contextmanager, nullcontext
from datetime import datetime
from pathlib import Path

_spec = importlib.util.spec_from_file_location('pilotage_bridge_config', Path(__file__).resolve().parent / 'dashboard' / 'pilotage_config.py')
_config = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_config)
load_pilotage_config = _config.load_config
root = os.environ.get('HERMES_AGENT_DIR', str(Path.home() / '.hermes' / 'hermes-agent'))
if root not in sys.path: sys.path.insert(0, root)
from hermes_cli import kanban_db as kb

MARKER = re.compile(r'<!-- pilotage-agora-bridge keys=([^\n]*?) -->')
LINK = re.compile(r'https://github\.com/[\w.-]+/[\w.-]+/(?:pull|issues|commit)/[\w-]+', re.I)
TEXT = {
    'fr': ('mise à jour automatique de Pilotage.', 'Réponse de', 'sur', 'Carte terminée', 'Liens'),
    'en': ('automatic Pilotage update.', 'Reply from', 'on', 'Card completed', 'Links'),
}


def gh(args, dry):
    return subprocess.run(['gh', *args], capture_output=True, text=True, check=True).stdout


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except FileNotFoundError: return default


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, name = tempfile.mkstemp(dir=path.parent, prefix='.agora-bridge-')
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


def issue_number(card, repo):
    match = re.search(r'(?:^|:)agora:(\d+)(?::|$)', card.get('idempotency_key') or '', re.I)
    if match: return int(match.group(1))
    owner, name = repo.split('/')
    pattern = r'(?<![\w./-])(?:' + re.escape(owner) + r'/)?' + re.escape(name) + r'#(\d+)(?!\w)'
    numbers = {int(n) for n in re.findall(pattern, (card.get('title') or '') + '\n' + (card.get('body') or ''), re.I)}
    return next(iter(numbers)) if len(numbers) == 1 else None


def clean(text, limit):
    text = ' '.join((text or '').split())
    text = re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}', '[email]', text)
    text = re.sub(r'(?<![\w-])(?:gh[pousr]_|github_pat_|sk-|xox[abp]-|AKIA)[A-Za-z0-9_-]{10,}', '[masked]', text)
    text = re.sub(r'(?<![\w-])(?=[A-Za-z0-9_-]{32,}(?![\w-]))(?=[A-Za-z0-9_-]*[A-Za-z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]+', '[masked]', text)
    text = re.sub(r'(?<![\w+])(?:\+33[ .-]?[1-9](?:[ .-]?\d{2}){4}|0[1-9](?:[ .-]?\d{2}){4}|\+\d{10,14})(?!\w)', '[phone]', text)
    limit = max(0, limit)
    return text if len(text) <= limit else text[:max(0, limit - 1)] + ('…' if limit else '')


def cards(repo):
    result = []
    for board in kb.list_boards(include_archived=True):
        path = Path(board['db_path'])
        if not path.exists(): continue
        conn = sqlite3.connect(f'file:{path}?mode=ro', uri=True); conn.row_factory = sqlite3.Row
        with closing(conn):
            for row in conn.execute('SELECT * FROM tasks'):
                card = dict(row); card['number'] = issue_number(card, repo)
                if card['number'] is None: continue
                card['comments'] = [dict(c) for c in conn.execute('SELECT * FROM task_comments WHERE task_id=? ORDER BY id', (card['id'],))]
                run = conn.execute('SELECT * FROM task_runs WHERE task_id=? ORDER BY id DESC LIMIT 1', (card['id'],)).fetchone()
                card['run'] = dict(run) if run else {}
                result.append(card)
    return result


def body(transitions, owner, agent, language, limit):
    intro, reply, on, done, links_label = TEXT['fr' if language == 'fr' else 'en']
    lines = [f'**Hermes → {agent.capitalize()}** — {intro}']
    for item in transitions:
        card = item['card']; title = clean(card['title'], limit); ident = card['id']
        if item['kind'] == 'reply':
            lines += [f'- {reply} {clean(owner, limit)} {on} `{ident}` « {title} » :', '  > ' + clean(item['text'], limit)]
        else:
            summary = card['run'].get('summary') or card.get('result') or ''
            sentence = re.split(r'\. |\n', summary, maxsplit=1)[0]
            lines.append(f'- {done} : `{ident}` « {title} » — {clean(sentence, limit)}')
            sources = [summary, card.get('result') or '', card['run'].get('metadata') or '']
            links = list(dict.fromkeys(LINK.findall('\n'.join(sources))))[:5]
            if links: lines.append(f'  {links_label} : ' + ', '.join(links))
    lines.append('<!-- pilotage-agora-bridge keys=' + ','.join(i['key'] for i in transitions) + ' -->')
    return '\n'.join(lines)


def failure(exc):
    if isinstance(exc, subprocess.CalledProcessError):
        text = (exc.stderr or 'GitHub command failed').strip()
        command = exc.cmd if isinstance(exc.cmd, (list, tuple)) else []
        if '--body' in command:
            body_text = command[command.index('--body') + 1]
            for token in sorted(set(re.findall(r'[^\s]{4,}', body_text)), key=len, reverse=True):
                text = text.replace(token, '[redacted]')
    else: text = (str(exc) or type(exc).__name__).strip()
    return text.splitlines()[0][:200] if text else type(exc).__name__


def main(argv=None, now=None):
    parser = argparse.ArgumentParser(); parser.add_argument('--dry-run', action='store_true'); parser.add_argument('--repo'); parser.add_argument('--since', type=int)
    opts = parser.parse_args(argv); settings = load_pilotage_config()[0]; cfg = settings['agora_bridge']; dry = opts.dry_run
    if not cfg['enabled'] and not dry: return 0
    repo = opts.repo or cfg['repo']
    if not repo or not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', repo): parser.error('agora_bridge.repo or --repo owner/repo is required')
    now = int(time.time() if now is None else now.timestamp() if isinstance(now, datetime) else now)
    directory = Path(settings['communications']['data_dir'] or _config.home() / 'pilotage').expanduser()
    if not dry: directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        with nullcontext() if dry else lock(directory / 'agora-bridge.lock'):
            return sync(settings, repo, directory, dry, opts.since, now)
    except BlockingIOError: return 0


def sync(settings, repo, directory, dry, since, now):
    cfg = settings['agora_bridge']; path = directory / 'agora-bridge.json'; state = read(path, None); counts = {}
    def save():
        if not dry: write(path, state)
    def effect(kind, message, fn=None):
        counts[kind] = counts.get(kind, 0) + 1
        if dry: print(f'{kind}  {message}'); return None
        result = fn() if fn else None
        fd = os.open(directory / 'agora-bridge.log', os.O_CREAT | os.O_APPEND | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'a', encoding='utf-8') as f: f.write(json.dumps({'effect':kind, 'detail':message}, ensure_ascii=False) + '\n')
        return result
    if state is None:
        state = {'since': now if since is None else since, 'posted': {}, 'retry': {}}
        if since is None:
            save(); print(f'baseline  {now}'); print('summary  baseline=1'); return 0
    if since is not None: state['since'] = since
    state.setdefault('posted', {}); state.setdefault('retry', {})
    authors = {a.strip().lower() for a in [settings['owner']['name'], *settings['owner']['authors']]}
    tracked = cards(repo); grouped = {}
    for card in tracked:
        number = str(card['number']); entries = grouped.setdefault(number, [])
        for c in card['comments']:
            if c['author'].strip().lower() in authors and c['created_at'] >= state['since']:
                entries.append({'kind':'reply', 'card':card, 'text':c['body'], 'key':f'{repo}#{number}|{card["id"]}|reply:{c["id"]}'})
        if card['status'] == 'done' and card['completed_at'] is not None and card['completed_at'] >= state['since']:
            entries.append({'kind':'done', 'card':card, 'key':f'{repo}#{number}|{card["id"]}|done:{card["completed_at"]}'})
    for number in sorted(set(grouped) | set(state['retry']), key=int):
        pending = [i for i in grouped.get(number, []) if i['key'] not in state['posted']]
        retry = state['retry'].get(number, {'labels':False, 'bell':False})
        if not pending and not any(retry.values()): continue
        try:
            data = json.loads(gh(['issue','view',number,'--repo',repo,'--json','labels,assignees,comments'], dry))
            comments = data.get('comments') or []
            markers = set()
            for comment in comments:
                for match in MARKER.finditer(comment.get('body') or ''): markers.update(match.group(1).split(','))
            remaining = []
            for item in pending:
                card = item['card']; start = card['run'].get('started_at') or card.get('started_at')
                covered = item['kind'] == 'done' and start is not None and any(not MARKER.search(c.get('body') or '') and (c.get('body') or '').startswith(f'**Hermes → {cfg["agent"].capitalize()}**') and datetime.fromisoformat(c['createdAt'].replace('Z','+00:00')).timestamp() >= start for c in comments)
                if item['key'] in markers: state['posted'][item['key']] = now
                elif covered: state['posted'][item['key']] = 'covered'
                else: remaining.append(item)
            save()
            live = any(str(c['number']) == number and c['status'] not in ('done','archived') for c in tracked)
            if remaining:
                text = body(remaining, settings['owner']['name'], cfg['agent'], settings['language'], cfg['max_quote'])
                effect('comment', f'{repo}#{number}', lambda: gh(['issue','comment',number,'--repo',repo,'--body',text], dry))
                for item in remaining: state['posted'][item['key']] = now
                retry['labels'] = retry['labels'] or (any(i['kind'] == 'done' for i in remaining) and not live)
                retry['bell'] = retry['bell'] or bool(cfg['doorbell'])
                state['retry'][number] = retry; save()
            labels = [v['name'] for v in data.get('labels') or []]
            if retry['labels']:
                if not live:
                    remove = [v for v in labels if v == 'to:hermes' or (v.startswith('status:') and v != 'status:done')]
                    add = [f'to:{cfg["agent"]}', 'status:done']
                    if remove or not all(v in labels for v in add):
                        args = ['issue','edit',number,'--repo',repo]
                        if remove: args += ['--remove-label', ','.join(remove)]
                        args += ['--add-label', ','.join(add)]
                        effect('labels', f'{repo}#{number}', lambda: gh(args, dry))
                    retry['labels'] = False; save()
            if retry['bell'] and cfg['doorbell']:
                try: effect('bell-remove', f'{repo}#{number}', lambda: gh(['issue','edit',number,'--repo',repo,'--remove-assignee',cfg['doorbell']], dry))
                except subprocess.CalledProcessError: pass
                effect('bell-add', f'{repo}#{number}', lambda: gh(['issue','edit',number,'--repo',repo,'--add-assignee',cfg['doorbell']], dry))
                retry['bell'] = False; save()
            if not any(retry.values()): state['retry'].pop(number, None); save()
        except (subprocess.CalledProcessError, RuntimeError, ValueError, KeyError, json.JSONDecodeError) as exc:
            effect('error', f'{repo}#{number} ' + failure(exc))
    save(); print('summary  ' + ', '.join(f'{k}={v}' for k,v in sorted(counts.items())))
    return 0


if __name__ == '__main__': sys.exit(main())
