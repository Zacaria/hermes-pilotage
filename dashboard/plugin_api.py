"""Live, storage-free Pilotage view of native Hermes projects and Kanban."""
import json
import re
import secrets
import sqlite3
import time
import unicodedata
from contextlib import closing
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc, projects_db
from hermes_cli.profiles import list_profile_names

router = APIRouter()
PARIS = ZoneInfo('Europe/Paris')
OPEN = {'running', 'ready', 'todo', 'review', 'blocked', 'triage'}


def readable(text):
    text = re.sub(r'\bt_[0-9a-f]{6,}\b|\b(?:dpl|prj)_\w+\b|\b(?=[0-9a-f]{7,40}\b)(?=[0-9a-f]*[0-9])(?=[0-9a-f]*[a-f])[0-9a-f]+\b', '', text or '', flags=re.I)
    text = re.sub(r'\b(origin/)?wt/(?=[\s,.)]|$)', '', text.replace('`', ''))
    text = re.sub(r'\(\s*[,;\s]*\)|\s@(?=\s)', '', text)
    text = re.sub(r'\s+([,.;])', r'\1', re.sub(r'\s+', ' ', text)).strip(' ,')
    text = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«"“])', text, maxsplit=1)[0]
    if len(text) > 220:
        text = text[:219].rsplit(' ', 1)[0].rstrip(' ,') + '…'
    return text


def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFKD', (s or '').lower()) if not unicodedata.combining(c))
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', s).split())


def mapping(t, board, projects):
    if t.project_id:
        return next((p for p in projects if p.id == t.project_id), None)
    tenant = norm(t.tenant)
    if tenant:
        matches = [p for p in projects if tenant in (norm(p.slug), norm(p.name)) or tenant.startswith(norm(p.slug) + ' ') or norm(p.name).startswith(tenant + ' ')]
        if len(matches) == 1:
            return matches[0]
    matches = [p for p in projects if p.board_slug == board]
    if len(matches) == 1:
        return matches[0]
    title = ' ' + norm(t.title) + ' '
    matches = [p for p in projects if any(n and ' ' + n + ' ' in title for n in (norm(p.slug), norm(p.name)))]
    return matches[0] if len(matches) == 1 else None


def ro(path):
    conn = sqlite3.connect(path.resolve().as_uri() + '?mode=ro', uri=True)
    conn.row_factory = sqlite3.Row
    return conn


def event_map(conn, kind):
    out = {}
    for r in conn.execute('SELECT task_id, payload, created_at FROM task_events WHERE kind=? ORDER BY id', (kind,)):
        try:
            payload = json.loads(r['payload'] or '{}') or {}
        except (ValueError, TypeError):
            payload = {}
        out[r['task_id']] = (payload.get('reason') or '', r['created_at'])
    return out


def line(body, label):
    for s in (body or '').splitlines():
        match = re.match(r'^\s*\*\*' + label + r'[^:]*?(?:\*\*)?:\s*(?:\*\*)?\s*(.*)', s, re.I)
        if match:
            return match.group(1).strip()
    return ''


def is_me(t):
    return t.status == 'blocked' and t.block_kind not in ('dependency', 'transient')


def activity(t):
    return max(t.completed_at or 0, t.started_at or 0, t.created_at or 0)


@router.get('/overview')
def overview():
    now = int(time.time())
    today = datetime.now(PARIS).date()
    path = projects_db.projects_db_path()
    if path.exists():
        with closing(ro(path)) as conn:
            projects = projects_db.list_projects(conn, include_archived=False)
    else:
        projects = []
    groups = {p.id: [] for p in projects}
    asks, triage, unassigned, boards = [], [], [], {}
    for board in kb.list_boards(include_archived=False):
        slug = board['slug']
        boards[slug] = board.get('name') or slug
        path = kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            tasks = kb.list_tasks(conn, include_archived=False)
            blocked, scheduled = event_map(conn, 'blocked'), event_map(conn, 'scheduled')
            done = [t.id for t in tasks if t.status == 'done']
            summaries = kb.latest_summaries(conn, done)
            profiles = {}
            for r in conn.execute("SELECT task_id, profile FROM task_runs WHERE profile IS NOT NULL"):
                profiles.setdefault(r['task_id'], set()).add(r['profile'])
        for t in tasks:
            p = mapping(t, slug, projects)
            item = {'task': t, 'board': slug, 'summary': summaries.get(t.id), 'profiles': profiles.get(t.id, set())}
            if p:
                groups[p.id].append(item)
            elif t.status in OPEN:
                unassigned.append({'board': slug, 'task_id': t.id, 'title': readable(t.title), 'status': t.status})
            pname = p.name if p else 'Hors projet'
            if is_me(t):
                reason, since = blocked.get(t.id, ('', t.created_at))
                question = reason if reason and reason != 'initial_status' else line(t.body, 'Next action') or t.title
                asks.append({'board': slug, 'task_id': t.id, 'project': pname, 'question': readable(question), 'sub': readable(line(t.body, 'Outcome')), 'assignee': t.assignee, 'since': since, 'kind': t.block_kind})
            reason, since = scheduled.get(t.id, ('', t.created_at))
            match = re.fullmatch(r"Mis de côté jusqu'au (\d{4}-\d{2}-\d{2})", reason)
            parked = False
            if t.status == 'scheduled' and match:
                try:
                    parked = datetime.strptime(match.group(1), '%Y-%m-%d').date() <= today
                except ValueError:
                    pass
            if t.status == 'triage' or parked:
                triage.append({'board': slug, 'task_id': t.id, 'project': pname, 'idea': readable(t.title), 'source': readable(t.created_by or ''), 'since': since if parked else t.created_at, 'origin': 'parked' if parked else 'triage'})
    big, others = [], []
    for p in projects:
        items = groups[p.id]
        if not items:
            continue
        last_activity = max(activity(i['task']) for i in items)
        completed = sorted((i for i in items if i['task'].status == 'done' and i['task'].completed_at), key=lambda i:i['task'].completed_at, reverse=True)
        status = 'toi' if any(is_me(i['task']) for i in items) else 'avance' if any(i['task'].status == 'running' for i in items) else 'rien'
        def delivery(i):
            t = i['task']
            return {'text': readable(i['summary']) or readable(t.title), 'at': t.completed_at, 'board': i['board'], 'task_id': t.id}
        latest = delivery(completed[0]) if completed else None
        if any(i['task'].status in OPEN for i in items) or any(i['task'].completed_at >= now - 2*86400 for i in completed):
            days = {}
            for i in completed:
                t = i['task']
                if t.completed_at < now - 14*86400:
                    continue
                day = datetime.fromtimestamp(t.completed_at, PARIS).date().isoformat()
                group = days.setdefault(day, {'day': day, 'items': [], 'more': 0, 'who': set()})
                if len(group['items']) < 3:
                    group['items'].append({k:v for k,v in delivery(i).items() if k != 'at'})
                else:
                    group['more'] += 1
                group['who'].update(i['profiles'])
                if t.assignee:
                    group['who'].add(t.assignee)
            frise = []
            for day in sorted(days, reverse=True):
                d = days[day]; d['who'] = sorted(d['who']); frise.append(d)
            ordered = sorted(items, key=lambda i: i['task'].priority or 0, reverse=True)
            big.append((last_activity, {'id':p.id, 'name':p.name, 'objective':p.description or '', 'status':status, 'last_delivery':latest,
                'en_cours':[readable(i['task'].title) for i in items if i['task'].status in ('running','review')],
                'ensuite':[readable(i['task'].title) for i in ordered if i['task'].status in ('todo','ready')][:3],
                'attend':[{'text':readable(i['task'].title), 'me':is_me(i['task'])} for i in items if i['task'].status == 'blocked'], 'frise':frise}))
        elif last_activity >= now - 30*86400:
            others.append((last_activity, {'id':p.id, 'name':p.name, 'text':latest['text'] if latest else '', 'at':latest['at'] if latest else last_activity, 'status':status}))
    big.sort(key=lambda pair: ({'toi':0,'avance':1,'rien':2}[pair[1]['status']], -pair[0]))
    others.sort(key=lambda pair: -pair[0])
    return {'generated_at':now, 'a_toi':asks, 'a_trier':triage, 'projets':[p for _,p in big], 'autres':[p for _,p in others], 'hors_projet':unassigned, 'boards':boards, 'profiles':list_profile_names(),
            'projects':sorted(({'slug':p.slug, 'name':p.name} for p in projects), key=lambda p: norm(p['name']))}


class TaskBody(BaseModel):
    board: str
    task_id: str

class Reply(TaskBody):
    text: str

class Reassign(TaskBody):
    assignee: str

class Park(TaskBody):
    months: Literal[1, 3] | None

class Abandon(TaskBody):
    reason: str


def perform(body, allowed, fn):
    if body.board not in {b['slug'] for b in kb.list_boards(include_archived=False)}:
        raise HTTPException(404, 'Tableau introuvable.')
    with kbc.connect_closing(board=body.board) as conn:
        t = kb.get_task(conn, body.task_id)
        if not t:
            raise HTTPException(404, 'Carte introuvable.')
        if t.status not in allowed:
            raise HTTPException(409, "Cette action n'est plus possible pour cette carte.")
        try:
            ok = fn(conn, t)
        except RuntimeError:
            raise HTTPException(409, "Cette carte est en cours et ne peut pas être réaffectée.")
        if not ok:
            raise HTTPException(409, "La carte a changé ; actualise la page.")
        t = kb.get_task(conn, body.task_id)
        return {'ok':True, 'task':{'id':t.id, 'status':t.status, 'assignee':t.assignee}}


@router.post('/reply')
def reply(b: Reply):
    def action(c,t):
        if b.text.strip():
            kb.add_comment(c,t.id,author='Zacaria',body=b.text.strip())
        return kb.unblock_task(c,t.id)
    return perform(b, {'blocked'}, action)


@router.post('/reassign')
def reassign(b: Reassign):
    if b.assignee not in list_profile_names():
        raise HTTPException(400, 'Profil inconnu.')
    return perform(b, OPEN | {'scheduled'}, lambda c,t: kb.assign_task(c,t.id,b.assignee))


@router.post('/resume')
def resume(b: TaskBody):
    return perform(b, {'triage','scheduled'}, lambda c,t: kb.specify_triage_task(c,t.id,author='Zacaria') if t.status == 'triage' else kb.unblock_task(c,t.id))


@router.post('/park')
def park(b: Park):
    def action(c,t):
        if t.status == 'triage' and not kb.specify_triage_task(c,t.id,author='Zacaria'):
            return False
        date = datetime.now(PARIS).date() + timedelta(days=30 if b.months == 1 else 91)
        reason = f"Mis de côté jusqu'au {date.isoformat()}" if b.months else 'Mis de côté sans date'
        return kb.schedule_task(c,t.id,reason=reason)
    return perform(b, {'triage','blocked','todo','ready'}, action)


FEEDBACK_BOARD = 'personal-projects'
WORKSPACES, REPOS = Path('/srv/workspaces'), Path('/home/user/repos')
FEEDBACK_RULE = "Si la demande est ambiguë, bloquer (`needs_input`) avec une seule question ; sinon l'implémenter."


class Feedback(BaseModel):
    text: str
    project: str | None = None


def create_request_card(text, project=None, source='formulaire Pilotage', idempotency_key=None) -> str:
    text = text.strip()
    if not text:
        raise HTTPException(400, 'Écris ta demande.')
    project_slug = project
    project = None
    if project_slug:
        path = projects_db.projects_db_path()
        if path.exists():
            with closing(ro(path)) as conn:
                project = projects_db.get_project(conn, project_slug)
        if not project:
            raise HTTPException(400, 'Projet inconnu.')
    # The card works in the project's own repo when it has one under ~/repos, else in this one.
    primary = Path(project.primary_path) if project and project.primary_path else None
    repo = primary.name if primary and primary.parent == REPOS and (primary / '.git').exists() else 'havesome-hermes'
    first = re.sub(r'\s+', ' ', text.splitlines()[0]).strip()
    short = first if len(first) <= 70 else first[:69].rsplit(' ', 1)[0] + '…'
    slug = norm(first).replace(' ', '-')[:40].strip('-') or 'demande'
    quote = '\n'.join('> ' + s for s in text.splitlines())
    body = (f"**Next action:** {FEEDBACK_RULE}\n\n**Outcome:** {readable(first)}\n\n"
            f"**Demande de Zacaria ({source}{', projet ' + project.name if project else ''}) :**\n\n{quote}\n")
    with kbc.connect_closing(board=FEEDBACK_BOARD) as conn:
        tid = kb.create_task(conn, title=f'Demande : {short}', body=body, assignee='builder', created_by='Zacaria',
                             workspace_kind='worktree', workspace_path=str(WORKSPACES / repo / f'{slug}-{secrets.token_hex(3)}'),
                             board=FEEDBACK_BOARD, project_id=project.id if project else '', idempotency_key=idempotency_key)
    return tid


@router.post('/feedback')
def feedback(b: Feedback):
    tid = create_request_card(b.text, project=b.project)
    return {'ok': True, 'board': FEEDBACK_BOARD, 'task_id': tid}


@router.post('/abandon')
def abandon(b: Abandon):
    if not b.reason.strip():
        raise HTTPException(400, 'Indique un motif.')
    def action(c,t):
        kb.add_comment(c,t.id,author='Zacaria',body=f'Abandonné : {b.reason.strip()}')
        return kb.archive_task(c,t.id)
    return perform(b, OPEN - {'running'} | {'scheduled'}, action)
