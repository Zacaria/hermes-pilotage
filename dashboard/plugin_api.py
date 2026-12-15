"""Live, storage-free Pilotage view of native Hermes projects and Kanban."""
import json
import re
import secrets
import sqlite3
import time
import unicodedata
import subprocess
import urllib.request
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import timezone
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


# Public-product reads are request-local: no state or customer text is retained.
CF_ACCOUNT = 'CLOUDFLARE_ACCOUNT_ID'
CF_API = 'https://api.cloudflare.com/client/v4'
FEEDBACK_DB = 'FEEDBACK_D1_DATABASE_ID'
WEEK = 7 * 86400
WA_QUERY = '''query($a:String!,$s:String!,$f:Time!,$u:Time!,$pf:Time!){viewer{accounts(filter:{accountTag:$a}){
 now:rumPageloadEventsAdaptiveGroups(limit:1,filter:{siteTag:$s,datetime_geq:$f,datetime_lt:$u}){sum{visits}}
 before:rumPageloadEventsAdaptiveGroups(limit:1,filter:{siteTag:$s,datetime_geq:$pf,datetime_lt:$f}){sum{visits}}
}}}'''


def git_show(path, filename):
    if not path:
        return None
    for ref in ('origin/main', 'origin/master', 'HEAD'):
        try:
            r = subprocess.run(['git', '-C', str(path), 'show', f'{ref}:{filename}'], capture_output=True, text=True, timeout=20)
            if r.returncode == 0:
                return r.stdout
        except (OSError, subprocess.TimeoutExpired):
            return None
    return None


def objective(readme):
    match = re.search(r'^## (?:Objective|Objectif)\s*$(.*?)(?=^## |\Z)', readme or '', re.M | re.S)
    if not match:
        return None
    lines = [s.strip() for s in match.group(1).splitlines() if s.strip()]
    return readable(lines[0]) if lines else None


def cf_request(token, path, body=None):
    if not token:
        raise RuntimeError('jeton absent')
    req = urllib.request.Request(CF_API + path, data=json.dumps(body).encode() if body is not None else None,
        headers={'Authorization':'Bearer ' + token, 'Content-Type':'application/json', 'User-Agent':'hermes-pilotage'})
    with urllib.request.urlopen(req, timeout=5) as response:
        data = json.load(response)
    if data.get('success') is False or data.get('errors'):
        raise RuntimeError('Cloudflare indisponible')
    return data


def d1_query(token, database, sql, params=()):
    # Manifest queries are read-only even when a repository contains a bad manifest.
    if not re.match(r'^\s*select\b', sql, re.I) or ';' in sql.rstrip().rstrip(';'):
        raise ValueError('requête non autorisée')
    data = cf_request(token, f'/accounts/{CF_ACCOUNT}/d1/database/{database}/query', {'sql':sql, 'params':list(params)})
    if not data['result'][0].get('success', True):
        raise RuntimeError('D1 indisponible')
    return data['result'][0]['results']


def database_names(token):
    return {r['name']: r['uuid'] for r in cf_request(token, f'/accounts/{CF_ACCOUNT}/d1/database?per_page=100')['result']}


def site_tag(url):
    m = re.search(r'siteTag~in=([0-9a-f]{32})', url or '', re.I)
    return m.group(1) if m else None


def wa_query(token, tag, start, end):
    iso = lambda t: datetime.fromtimestamp(t, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    data = cf_request(token, '/graphql', {'query':WA_QUERY, 'variables':{'a':CF_ACCOUNT, 's':tag, 'f':iso(start), 'u':iso(end), 'pf':iso(start-WEEK)}})
    account = data['data']['viewer']['accounts'][0]
    return {'week':sum(x['sum']['visits'] for x in account['now']), 'before':sum(x['sum']['visits'] for x in account['before']), 'source':'Cloudflare Web Analytics'}


def http_fetch(url):
    try:
        req = urllib.request.Request(url, headers={'User-Agent':'hermes-pilotage'})
        with urllib.request.urlopen(req, timeout=5) as response:
            return response.status, response.read(2_000_000).decode('utf-8', 'replace')
    except Exception:
        return None, ''


def gatus_fetch():
    status, body = http_fetch('http://gatus.local:8082/api/v1/endpoints/statuses')
    if status != 200:
        return []
    try:
        return json.loads(body)
    except ValueError:
        return []


def native_projects():
    path = projects_db.projects_db_path()
    if not path.exists():
        return []
    with closing(ro(path)) as conn:
        return projects_db.list_projects(conn, include_archived=False)


def project_cards(projects, project):
    if not project:
        return []
    cards = []
    for board in kb.list_boards(include_archived=False):
        slug = board['slug']
        path = kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            for task in kb.list_tasks(conn, include_archived=False):
                matched = mapping(task, slug, projects)
                if matched and matched.id == project.id:
                    cards.append((slug, task))
    return cards


def safely(fn, default=None):
    try:
        return fn()
    except Exception:
        return default


def read_manifest(p):
    raw = git_show(p.primary_path, 'pilotage.json') if p.primary_path else None
    manifest = safely(lambda: json.loads(raw), None) if raw else None
    return manifest if isinstance(manifest, dict) and manifest.get('project') == p.slug else None


def missing(reason):
    return {'missing':reason}


def _products_data():
    now = int(time.time()); start = now - WEEK
    token = safely(lambda: (Path.home() / '.config/havesome-feedback/review-token').read_text().strip(), '')
    native = native_projects()
    with ThreadPoolExecutor(max_workers=32) as pool:
        manifests_f = {p.slug:pool.submit(read_manifest, p) for p in native}
        rows_f = pool.submit(safely, lambda:d1_query(token, FEEDBACK_DB, "SELECT slug,name,hermes_project,repo,site_url,analytics_url,releases_repo,enabled FROM projects WHERE enabled=1 AND slug!='demo'"))
        usage_f = pool.submit(safely, lambda:d1_query(token, FEEDBACK_DB, 'SELECT project, SUM(CASE WHEN created_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN created_at <= ?1 AND created_at > ?2 THEN 1 ELSE 0 END) AS before, SUM(CASE WHEN created_at > ?3 THEN 1 ELSE 0 END) AS recent FROM usage_events WHERE created_at > ?3 AND created_at <= ?4 GROUP BY project', (start,start-WEEK,now-30*86400,now)))
        fb_f = pool.submit(safely, lambda:d1_query(token, FEEDBACK_DB, "SELECT project, SUM(CASE WHEN created_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN created_at <= ?1 THEN 1 ELSE 0 END) AS before FROM feedback WHERE status != 'spam' AND created_at > ?2 AND created_at <= ?3 GROUP BY project", (start,start-WEEK,now)))
        interest_f = pool.submit(safely, lambda:d1_query(token, FEEDBACK_DB, 'SELECT project, SUM(CASE WHEN confirmed_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN confirmed_at <= ?1 AND confirmed_at > ?2 THEN 1 ELSE 0 END) AS before, COUNT(*) AS total FROM interest WHERE confirmed_at IS NOT NULL GROUP BY project', (start,start-WEEK)))
        names_f = pool.submit(safely, lambda:database_names(token), {})
        manifests = {slug:f.result() for slug,f in manifests_f.items()}
        rows, usage, feedback, names = rows_f.result(), usage_f.result(), fb_f.result(), names_f.result()
        interests = {r['project']:r for r in interest_f.result() or []}
        by_native = {p.slug:p for p in native}
        entries = {}
        for p in native:
            m = manifests[p.slug]
            if m:
                entries[p.slug] = {'native':p, 'manifest':m, 'row':None}
        for row in rows or []:
            p = by_native.get(row.get('hermes_project'))
            key = p.slug if p else row['slug']
            entries.setdefault(key, {'native':p, 'manifest':manifests.get(key), 'row':None})['row'] = row
        usages = {r['project']:r for r in usage or []}; fbs = {r['project']:r for r in feedback or []}
        jobs = {}
        for key, entry in entries.items():
            p, m, row = entry['native'], entry['manifest'] or {}, entry['row'] or {}
            jobs[(key,'objective')] = pool.submit(lambda p=p: objective(git_show(p.primary_path, 'README.md')) if p and p.primary_path else None)
            tag = site_tag(row.get('analytics_url'))
            if tag:
                jobs[(key,'wa')] = pool.submit(safely, lambda tag=tag:wa_query(token,tag,start,now))
            for k, spec in (m.get('kpis') or {}).items():
                if k not in ('actions','inscrits','prospects','retours') or not isinstance(spec, dict):
                    continue
                def query_spec(spec=spec):
                    db = names.get(spec.get('d1'))
                    if not db:
                        return None
                    result = d1_query(token, db, spec.get('sql',''), (start,start-WEEK))
                    if not result:
                        return None
                    r = {x:result[0][x] for x in ('week','before','total') if x in result[0]}
                    if 'week' not in r or 'before' not in r:
                        return None
                    r.update(source=spec['d1'])
                    if spec.get('label'): r['label'] = spec['label']
                    return r
                jobs[(key,k)] = pool.submit(safely, query_spec)
        result = []
        for key, entry in entries.items():
            p, m, row = entry['native'], entry['manifest'] or {}, entry['row'] or {}
            slug = p.slug if p else row['slug']; feedback_slug = m.get('feedback') or row.get('slug')
            def batch(data, by, source):
                if data is None or not feedback_slug: return missing('données indisponibles')
                r = by.get(feedback_slug, {})
                return {'week':r.get('week',0) or 0, 'before':r.get('before',0) or 0, 'source':source}
            kpis = {'visites': jobs[(key,'wa')].result() or missing('Web Analytics indisponible') if (key,'wa') in jobs else missing('pas de Web Analytics'),
                    'actions':batch(usage,usages,'havesome-feedback'),
                    'inscrits':dict(week=interests[feedback_slug]['week'] or 0, before=interests[feedback_slug]['before'] or 0, total=interests[feedback_slug]['total'], source="liste d'intérêt havesome-feedback") if feedback_slug in interests else missing("pas d'inscrit sur une liste d'intérêt"),
                    'prospects':missing('CRM pas encore par projet'), 'retours':batch(feedback,fbs,'havesome-feedback')}
            for k in ('actions','inscrits','prospects','retours'):
                if (key,k) in jobs:
                    custom = jobs[(key,k)].result()
                    if custom and k == 'retours' and 'missing' not in kpis[k]:
                        custom = dict(custom, week=custom['week']+kpis[k]['week'], before=custom['before']+kpis[k]['before'], source=custom['source']+' + havesome-feedback')
                    kpis[k] = custom or missing('données indisponibles')
            entry['product'] = {'slug':slug,'name':p.name if p else row['name'],'project':p.slug if p else None,'site':m.get('site') or row.get('site_url'), 'objective':jobs[(key,'objective')].result(),'kpis':kpis}
            entry['feedback_slug'] = feedback_slug
            entry['usage_recent'] = None if usage is None else bool(usages.get(feedback_slug,{}).get('recent'))
            result.append(entry)
    result.sort(key=lambda e:(-sum((e['product']['kpis'][k].get('week') or 0) for k in ('visites','actions')),norm(e['product']['name'])))
    return now, native, result


@router.get('/products')
def products():
    now, _, entries = _products_data()
    return {'generated_at':now, 'products':[e['product'] for e in entries]}


CARD_PATTERNS = {1:r'concurren|alternativ|demande du marche|marche', 2:r'landing de validation|liste d.interet|interest', 3:r'campagne|acquisition|lancement|post|linkedin|reddit|communiquer', 5:r'\bnom\b|domaine|domain', 6:r'stack|architecture', 7:r'gratuit|free|limite|quota|turnstile|abus', 8:r'landing|page d.accueil|interface|\bui\b|refaire la page', 13:r'campagne|acquisition|lancement|post|linkedin|reddit|communiquer', 18:r'payant|paiement|stripe|prix|tarif', 19:r'decision|continuer|point d.etape'}
LABELS = ['Concurrents et alternatives','Landing de validation',"Porter l'idée aux bonnes personnes",'Objectif mesurable','Nom et domaine','Stack','Phase gratuite avec limites','Landing et interface','Manifeste Pilotage','Audit de sécurité','Surveillance et sauvegardes','Pages légales et référencement','Campagne','Prospects dans le CRM','Analytics','Retours (widget)','Revue hebdo','Passage au payant','Point de décision']


def remote_url(p):
    if not p or not p.primary_path: return None
    try:
        r = subprocess.run(['git','-C',str(p.primary_path),'remote','get-url','origin'],capture_output=True,text=True,timeout=5)
        url = r.stdout.strip() if r.returncode == 0 else ''
        url = re.sub(r'^git@github\.com:', 'https://github.com/', url)
        url = re.sub(r'^ssh://git@github\.com/', 'https://github.com/', url)
        return url.removesuffix('.git') if url.startswith(('https://','http://')) else None
    except (OSError, subprocess.TimeoutExpired): return None


def checklist(entry, cards, endpoints, home, legal_results):
    p = entry['product']; m = entry['manifest'] or {}; row = entry['row']; html = home[1]
    def item(n, status, detail, card=None):
        phase = 'Valider l’idée' if n<=3 else 'Construire' if n<=9 else 'Lancer' if n<=12 else 'Communiquer' if n<=14 else 'Analyser' if n<=16 else 'Améliorer'
        result = {'n':n,'phase':phase,'label':LABELS[n-1],'status':status,'detail':detail}
        if card: result['card'] = {'board':card[0],'task_id':card[1].id}
        return result
    def card_item(n, matches):
        done = next((c for c in matches if c[1].status == 'done'),None)
        opened = next((c for c in matches if c[1].status in OPEN | {'scheduled'}),None)
        c = done or opened
        return item(n,'ok' if done else 'encours' if opened else 'inconnu',readable(c[1].title) if c else 'Rien dans les cartes',c)
    out = {}
    for n, pattern in CARD_PATTERNS.items():
        matches = [c for c in cards if re.search(pattern,norm(c[1].title)) or (n in (3,13) and c[1].assignee == 'marketing')]
        out[n] = card_item(n,matches)
    out[4] = item(4,'ok' if p['objective'] else 'manque',p['objective'] or "Pas d'objectif dans le README")
    out[9] = item(9,'ok' if entry['manifest'] else 'manque','Manifeste présent' if entry['manifest'] else 'Manifeste absent')
    audits = [c for c in cards if c[1].assignee == 'reviewer' or re.search(r'audit|securite|security',norm(c[1].title))]
    out[10] = card_item(10,audits)
    if out[10]['status'] == 'inconnu': out[10].update(status='manque',detail="Pas de carte d'audit")
    endpoint = next((e for e in endpoints if m.get('gatus') and e.get('key') == m['gatus']),None)
    if not endpoint:
        endpoint = next((e for e in endpoints if norm(p['name']) and norm(p['name']) in norm(e.get('name'))),None)
    latest = max(endpoint.get('results',[]),key=lambda x:x.get('timestamp',''),default=None) if endpoint else None
    out[11] = item(11,'ok' if latest and latest.get('success') else 'manque','Surveillance active' if latest and latest.get('success') else 'Check Gatus en échec' if endpoint else 'Pas de check Gatus')
    fails = [path for path,status in legal_results if status != 200]
    out[12] = item(12,'inconnu' if not p['site'] else 'encours' if fails else 'ok', 'Pas de site' if not p['site'] else 'À vérifier : '+', '.join(fails) if fails else 'Pages légales et référencement accessibles')
    out[14] = item(14,'na',"Le CRM n'est pas encore multi-projet")
    beacon = any(x in html.lower() for x in ('cloudflareinsights.com/beacon','/_vercel/insights','posthog'))
    events = entry['usage_recent']
    out[15] = item(15,'ok' if beacon and events else 'encours' if beacon or events else 'manque', 'Analytics et actions présents' if beacon and events else 'Balise absente' if events else 'Actions absentes ou indisponibles' if beacon else 'Balise et actions absentes ou indisponibles')
    widget = bool(entry['feedback_slug'] and re.search(r'data-project\s*=\s*[\"\']'+re.escape(entry['feedback_slug'])+r'[\"\']',html,re.I))
    exists = bool(row)
    out[16] = item(16,'ok' if widget and exists else 'encours' if widget or exists else 'manque','Widget et projet présents' if widget and exists else 'Widget absent' if exists else 'Projet absent de la revue' if widget else 'Widget et projet absents')
    out[17] = item(17,'ok' if exists else 'manque','Dans la revue du lundi' if exists else 'Pas dans la revue du lundi')
    return [out[i] for i in range(1,20)]


@router.get('/products/{slug}')
def product(slug: str):
    _, native, entries = _products_data()
    entry = next((e for e in entries if e['product']['slug'] == slug),None)
    if not entry: raise HTTPException(404,'Produit introuvable.')
    p = entry['product']; m = entry['manifest'] or {}; row = entry['row'] or {}
    paths = list(dict.fromkeys((m.get('legal') or []) + ['/sitemap.xml','/llms.txt']))
    with ThreadPoolExecutor(max_workers=16) as pool:
        home = pool.submit(http_fetch,p['site']) if p['site'] else None
        gatus = pool.submit(safely,gatus_fetch,[])
        legal = [(path,pool.submit(http_fetch,urllib.parse.urljoin(p['site'].rstrip('/')+'/',path))) for path in paths] if p['site'] else []
        cards = project_cards(native,entry['native'])
        checks = checklist(entry,cards,gatus.result(),home.result() if home else (None,''),[(path,f.result()[0]) for path,f in legal])
    rawlinks = m.get('links') or {}; notes = m.get('notes') or {}
    urls = {'site':p['site'], **{k:rawlinks.get(k) for k in ('admin','database','logs','users','analytics','repo')}}
    urls['analytics'] = urls['analytics'] or row.get('analytics_url')
    urls['repo'] = urls['repo'] or remote_url(entry['native'])
    links = {k:({'url':v} if v else {'missing':notes.get(k) or 'Pas encore renseigné'}) for k,v in urls.items()}
    return {**p,'links':links,'checklist':checks}
