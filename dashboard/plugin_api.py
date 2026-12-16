"""Live, storage-free Pilotage view of native Hermes projects and Kanban."""
import fcntl
import json
import os
import re
import sys
import tempfile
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
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from hermes_cli import kanban_db as kb, kanban_db_connect as kbc, projects_db
from hermes_cli.profiles import list_profile_names
from hermes_cli.sqlite_util import write_txn

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pilotage_config import load_config, timezone_name, home as config_home
from hermes_cli.config import get_env_value

router = APIRouter()

def config():
    return load_config()[0]

MESSAGES = {
    'en': {
        'project_missing': 'Project not found.', 'board_missing': 'Board not found.',
        'card_missing': 'Card not found.', 'action_unavailable': 'This action is no longer available for this card.',
        'card_running': 'This card is running and cannot be reassigned.', 'card_changed': 'The card changed; refresh the page.',
        'profile_unknown': 'Unknown profile.', 'request_empty': 'Enter your request.', 'project_unknown': 'Unknown project.',
        'reason_empty': 'Enter a reason.', 'post_missing': 'Post not found.', 'post_pending': 'A change is already in progress on this post.',
        'text_empty': 'Text cannot be empty.', 'text_long': 'Text exceeds 3,000 characters.', 'text_x_long': 'X text exceeds 280 characters.',
        'draft_only': 'Only an unvalidated draft can be validated.', 'no_change': 'No changes to save.',
        'no_future': 'This post has no future date.', 'wrong_project': 'This post does not belong to this project.',
        'first': 'Already first.', 'last': 'Already last.', 'channel_exists': 'This post is already on this channel.',
        'channel_missing': 'This post does not exist on this channel.', 'aspect_unknown': 'Unknown aspect.',
        'product_missing': 'Product not found.', 'product_project_missing': 'This product has no Hermes project.',
        'feedback_rule': 'If the request is unclear, block it (`needs_input`) with one question; otherwise implement it.',
        'missing_data': 'Data unavailable', 'no_project': 'No project',
        'request_title': 'Request: {short}', 'request_heading': 'Request from {owner} ({source}{project}):',
        'request_project': ', project {name}', 'request_source': 'Pilotage form',
    },
    'fr': {
        'project_missing': 'Projet introuvable.', 'board_missing': 'Tableau introuvable.',
        'card_missing': 'Carte introuvable.', 'action_unavailable': "Cette action n'est plus possible pour cette carte.",
        'card_running': 'Cette carte est en cours et ne peut pas être réaffectée.', 'card_changed': 'La carte a changé ; actualise la page.',
        'profile_unknown': 'Profil inconnu.', 'request_empty': 'Écris ta demande.', 'project_unknown': 'Projet inconnu.',
        'reason_empty': 'Indique un motif.', 'post_missing': 'Post introuvable.', 'post_pending': 'Un changement est déjà en cours sur ce post.',
        'text_empty': 'Le texte ne peut pas être vide.', 'text_long': 'Le texte dépasse 3 000 caractères.', 'text_x_long': 'Le texte X dépasse 280 caractères.',
        'draft_only': 'Seul un brouillon non validé se valide.', 'no_change': 'Aucun changement à enregistrer.',
        'no_future': "Ce post n'a pas de date future.", 'wrong_project': "Ce post n'appartient pas à ce projet.",
        'first': 'Déjà en premier.', 'last': 'Déjà en dernier.', 'channel_exists': 'Ce post est déjà sur ce canal.',
        'channel_missing': "Ce post n'existe pas sur ce canal.", 'aspect_unknown': 'Aspect inconnu.',
        'product_missing': 'Produit introuvable.', 'product_project_missing': "Ce produit n'a pas de projet Hermes.",
        'feedback_rule': "Si la demande est ambiguë, bloquer (`needs_input`) avec une seule question ; sinon l'implémenter.",
        'missing_data': 'données indisponibles', 'no_project': 'Hors projet',
        'request_title': 'Demande : {short}', 'request_heading': 'Demande de {owner} ({source}{project}) :',
        'request_project': ', projet {name}', 'request_source': 'formulaire Pilotage',
    },
}


def t(key, **kw):
    return MESSAGES.get(config()['language'], {}).get(key, MESSAGES['en'].get(key, key)).format(**kw)

_tr = t

def local_zone():
    return ZoneInfo(timezone_name(config()))

def require_module(name):
    if not config()[name]['enabled']:
        raise HTTPException(404, f'{name} is disabled')

@router.get('/config')
def config_endpoint():
    settings, warnings = load_config()
    return {'version': deployed_version(), 'language': settings['language'],
            'timezone': timezone_name(settings), 'owner': settings['owner']['name'],
            'modules': {name: settings[name]['enabled'] for name in ('requests', 'products', 'communications')},
            'warnings': warnings}

OPEN = {'running', 'ready', 'todo', 'review', 'blocked', 'triage'}


IDS = re.compile(r'\bt_[0-9a-f]{6,}\b|\b(?:dpl|prj)_\w+\b|\b(?=[0-9a-f]{7,40}\b)(?=[0-9a-f]*[0-9])(?=[0-9a-f]*[a-f])[0-9a-f]+\b', re.I)


def readable(text):
    # A name in « » is what he sees on screen (« Towako 88d192440 » on the Mac desktop): keep it whole.
    text = ''.join(part if part.startswith('«') else IDS.sub('', part) for part in re.split(r'(«[^«»]*»)', text or ''))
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


def essential(title):
    """What tells a card apart from its neighbours: its title, without the tail every try card shares."""
    return re.sub(r'[\s,;:—-]*(?:(?:(?:et|puis)\s+)?dire oui ou quoi changer|(?:(?:and|then)\s+)?say yes or what to change)\W*$', '', readable(title), flags=re.I) or readable(title)


def is_me(t):
    return t.status == 'blocked' and t.block_kind not in ('dependency', 'transient')


def deployed_version():
    """Version of the API copy running here (dashboard/manifest.json, same as plugin.yaml): the page
    compares it with its own and offers the update when it runs older."""
    try:
        return json.loads((Path(__file__).resolve().parent / 'manifest.json').read_text())['version']
    except (OSError, ValueError, KeyError):
        return None


def activity(t):
    return max(t.completed_at or 0, t.started_at or 0, t.created_at or 0)


def delivery(i):
    t = i['task']
    return {'text': readable(i['summary']) or readable(t.title), 'at': t.completed_at, 'board': i['board'], 'task_id': t.id}


def frise(items, since=0):
    """Deliveries by day, newest first, each with every delivery and the profiles involved."""
    days = {}
    for i in sorted((i for i in items if i['task'].status == 'done' and i['task'].completed_at), key=lambda i: i['task'].completed_at, reverse=True):
        t = i['task']
        if t.completed_at < since:
            continue
        day = datetime.fromtimestamp(t.completed_at, local_zone()).date().isoformat()
        group = days.setdefault(day, {'day': day, 'items': [], 'who': set()})
        item = {k: v for k, v in delivery(i).items() if k != 'at'}
        if 'project' in i:
            item['project'] = i['project']
        group['items'].append(item)
        group['who'].update(i['profiles'])
        if t.assignee:
            group['who'].add(t.assignee)
    return [dict(days[day], who=sorted(days[day]['who'])) for day in sorted(days, reverse=True)]


def state_counts(items, since):
    """Cards of a project by state, as its strip shows them: running (+review), ready (+todo),
    blocked (any kind) and done since `since`."""
    statuses = [i['task'].status for i in items]
    return {'running': sum(s in ('running', 'review') for s in statuses),
            'ready': sum(s in ('ready', 'todo') for s in statuses),
            'blocked': statuses.count('blocked'),
            'done': sum(i['task'].status == 'done' and (i['task'].completed_at or 0) >= since for i in items)}


@router.get('/overview')
def overview(done_days: Annotated[int, Query(ge=1, le=365)] = 7):
    now = int(time.time())
    today = datetime.now(local_zone()).date()
    path = projects_db.projects_db_path()
    if path.exists():
        with closing(ro(path)) as conn:
            projects = projects_db.list_projects(conn, include_archived=False)
            aside = set_aside(conn, today)
    else:
        projects, aside = [], {}
    groups = {p.id: [] for p in projects}
    aside_waiting = {}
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
            pname = p.name if p else _tr('no_project')
            if p and p.id in aside:
                if is_me(t):
                    aside_waiting[p.id] = aside_waiting.get(p.id, 0) + 1
                continue
            if is_me(t):
                reason, since = blocked.get(t.id, ('', t.created_at))
                question = reason if reason and reason != 'initial_status' else line(t.body, 'Next action') or t.title
                asks.append({'board': slug, 'task_id': t.id, 'project': pname, 'title': essential(t.title), 'question': readable(question), 'sub': readable(line(t.body, 'Outcome')), 'assignee': t.assignee, 'since': since, 'kind': t.block_kind})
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
        if not items or p.id in aside:
            continue
        last_activity = max(activity(i['task']) for i in items)
        completed = sorted((i for i in items if i['task'].status == 'done' and i['task'].completed_at), key=lambda i:i['task'].completed_at, reverse=True)
        status = 'toi' if any(is_me(i['task']) for i in items) else 'avance' if any(i['task'].status == 'running' for i in items) else 'rien'
        latest = delivery(completed[0]) if completed else None
        if any(i['task'].status in OPEN for i in items) or any(i['task'].completed_at >= now - 2*86400 for i in completed):
            ordered = sorted(items, key=lambda i: i['task'].priority or 0, reverse=True)
            card = lambda i: {'text':readable(i['task'].title), 'board':i['board'], 'task_id':i['task'].id}
            big.append((last_activity, {'id':p.id, 'slug':p.slug, 'name':p.name, 'objective':p.description or '', 'status':status, 'last_delivery':latest,
                'en_cours':[card(i) for i in items if i['task'].status in ('running','review')],
                'ensuite':[card(i) for i in ordered if i['task'].status in ('todo','ready')][:3],
                'attend':[{**card(i), 'me':is_me(i['task'])} for i in items if i['task'].status == 'blocked'], 'frise':frise(completed, now - 14*86400),
                'counts':state_counts(items, now - done_days*86400)}))
        elif last_activity >= now - 30*86400:
            others.append((last_activity, {'id':p.id, 'slug':p.slug, 'name':p.name, 'text':latest['text'] if latest else '', 'at':latest['at'] if latest else last_activity, 'status':status}))
    big.sort(key=lambda pair: ({'toi':0,'avance':1,'rien':2}[pair[1]['status']], -pair[0]))
    others.sort(key=lambda pair: -pair[0])
    return {'generated_at':now, 'version':deployed_version(), 'done_days':done_days, 'a_toi':asks, 'a_trier':triage, 'projets':[p for _,p in big], 'autres':[p for _,p in others], 'hors_projet':unassigned, 'boards':boards, 'profiles':list_profile_names(),
            'projects':sorted(({'slug':p.slug, 'name':p.name} for p in projects), key=lambda p: norm(p['name'])),
            'de_cote':sorted(({'slug':p.slug, 'name':p.name, 'until':aside[p.id]['until'], 'since':aside[p.id]['since'], 'attend':aside_waiting.get(p.id, 0)}
                              for p in projects if p.id in aside), key=lambda p: norm(p['name']))}


# Delivery metrics (docs/pilotage.md, « La bande des quatre chiffres »). Every rule is a
# constant here so another installation can redefine what a question, a try or an approval is.
QUESTION_TITLE = re.compile(r'^\s*(?:(?:Dire|Regarder|Valider|Essayer|[ÉE]couter|Tester|Choisir|D[ée]cider|R[ée]pondre|Say|Look at|Watch|Review|Validate|Try|Listen|Test|Choose|Decide|Answer)\b|Lancer «)', re.I)
TRY_TITLE = re.compile(r'quoi changer|what to change|^\s*(?:Regarder|Essayer|[ÉE]couter|Revoir|Lancer «|Faire d[ée]filer)\b.*\bdire\b', re.I)
APPROVAL = re.compile(r"^\W*(?:oui|ok|okay|d'accord|nickel|c'est nickel|parfait|top|super|go|valid[ée]e?|je valide|ça me va|c'est bon|on garde|yes|lgtm|approved|looks good)\b", re.I)
RESERVE = re.compile(r'\b(?:mais|par contre|sauf|cependant|sauf que|en revanche|à part|but|except|however)\b', re.I)
HUMAN_BLOCK_END = ('unblocked', 'completed', 'archived', 'claimed', 'specified', 'promoted', 'promoted_manual')
METRIC_DAYS = (1, 7, 14, 30)
CURVE_DAYS = 14


def median(values):
    values = sorted(values)
    if not values:
        return None
    mid = len(values) // 2
    return values[mid] if len(values) % 2 else (values[mid - 1] + values[mid]) / 2


def question_card(t, created_blocked):
    """A card that asks the owner something rather than delivers work."""
    return t.id in created_blocked or t.assignee in (None, 'default') or bool(QUESTION_TITLE.match(t.title or ''))


def approval(text):
    """« oui », « OK, tu peux maintenant… » approve; « ok mais … » or any other answer asks for rework."""
    text = (text or '').strip()
    return bool(APPROVAL.match(text)) and not RESERVE.search(text)


def human_waits(conn):
    """Spans a card spent blocked on the owner (any kind but dependency/transient, cards created
    blocked included), each as (task_id, start, end) with end None while still waiting."""
    spans, open_ = [], {}
    for r in conn.execute("SELECT task_id, kind, payload, created_at FROM task_events WHERE kind IN ('blocked',%s) ORDER BY id"
                          % ','.join('?' * len(HUMAN_BLOCK_END)), HUMAN_BLOCK_END):
        tid = r['task_id']
        if r['kind'] == 'blocked':
            try:
                kind = (json.loads(r['payload'] or '{}') or {}).get('kind')
            except (ValueError, TypeError, AttributeError):
                kind = None
            if tid not in open_ and kind not in ('dependency', 'transient'):
                open_[tid] = r['created_at']
        elif tid in open_:
            spans.append((tid, open_.pop(tid), r['created_at']))
    return spans + [(tid, start, None) for tid, start in open_.items()]


def metric_facts(now):
    """One fact per delivery, wait and try, with its time, project and board."""
    path = projects_db.projects_db_path()
    projects = []
    if path.exists():
        with closing(ro(path)) as conn:
            projects = projects_db.list_projects(conn, include_archived=False)
    facts = {'deliveries': [], 'waits': [], 'tries': []}
    owner = config()['owner']
    owner_authors = {a.strip().lower() for a in owner['authors'] + [owner['name']]}
    since = now - (CURVE_DAYS + max(METRIC_DAYS)) * 86400
    for board in kb.list_boards(include_archived=False):
        slug = board['slug']
        path = kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            tasks = {t.id: t for t in kb.list_tasks(conn, include_archived=False)}
            created_blocked = {r['task_id'] for r in conn.execute("SELECT task_id FROM task_events WHERE kind='blocked' AND payload LIKE '%\"initial_status\"%'")}
            waits = human_waits(conn)
            children = {r['parent_id'] for r in conn.execute('SELECT parent_id FROM task_links')}
            answers = {}
            for r in conn.execute('SELECT task_id, author, body FROM task_comments WHERE created_at >= ?', (since - 30 * 86400,)):
                if r['author'].lower() in owner_authors:
                    answers.setdefault(r['task_id'], []).append(r['body'])
        for t in tasks.values():
            if t.status != 'done' or not t.completed_at or t.completed_at < since:
                continue
            p = mapping(t, slug, projects)
            base = {'at': t.completed_at, 'project': p, 'board': slug, 'task_id': t.id}
            if not question_card(t, created_blocked):
                facts['deliveries'].append(dict(base, lead=t.completed_at - (t.created_at or t.completed_at)))
            elif TRY_TITLE.search(t.title or '') and (t.id in answers or t.id in children):
                # His comments decide; with none (answered in chat), a follow-up card means rework.
                said = answers.get(t.id)
                rework = any(not approval(a) for a in said) if said else True
                facts['tries'].append(dict(base, rework=rework))
        for tid, start, end in waits:
            t = tasks.get(tid)
            if t and end and end >= since:
                p = mapping(t, slug, projects)
                facts['waits'].append({'at': end, 'project': p, 'board': slug, 'task_id': tid, 'wait': end - start})
    return facts


def summarize(facts, start, end):
    """The four figures over [start, end): deliveries, median idea→delivery and wait (hours), rework share."""
    pick = lambda key: [f for f in facts[key] if start <= f['at'] < end]
    deliveries, waits, tries = pick('deliveries'), pick('waits'), pick('tries')
    hours = lambda v: None if v is None else round(v / 3600, 1)
    return {'livraisons': len(deliveries),
            'idee_livraison_h': hours(median([f['lead'] for f in deliveries])),
            'attente_h': hours(median([f['wait'] for f in waits])),
            'reprise': round(sum(f['rework'] for f in tries) / len(tries), 2) if tries else None,
            'essais': len(tries), 'reprises': sum(f['rework'] for f in tries), 'attentes': len(waits)}


@router.get('/metrics')
def metrics(days: Annotated[int, Query(ge=1, le=30)] = 7):
    now = int(time.time())
    facts = metric_facts(now)
    today = datetime.now(local_zone()).replace(hour=0, minute=0, second=0, microsecond=0)
    curve = []
    for back in range(CURVE_DAYS - 1, -1, -1):
        day = today - timedelta(days=back)
        start, end = int(day.timestamp()), int((day + timedelta(days=1)).timestamp())
        curve.append(dict(summarize(facts, start, end), day=day.date().isoformat()))
    window = summarize(facts, now - days * 86400, now + 1)
    groups = {}
    for key in facts:
        for f in facts[key]:
            p = f['project']
            groups.setdefault((p.slug, p.name) if p else ('', _tr('no_project')), {k: [] for k in facts})[key].append(f)
    projects = [dict(summarize(g, now - days * 86400, now + 1), slug=slug, name=name) for (slug, name), g in groups.items()]
    projects = sorted((p for p in projects if p['livraisons'] or p['attentes'] or p['essais']), key=lambda p: (-p['livraisons'], norm(p['name'])))
    boards = {}
    for key in facts:
        for f in facts[key]:
            boards.setdefault(f['board'], {k: [] for k in facts})[key].append(f)
    return {'generated_at': now, 'days': days, 'window': dict(window, par_jour=round(window['livraisons'] / days, 1)),
            'curve': curve, 'projects': projects,
            'boards': {b: summarize(g, now - days * 86400, now + 1) for b, g in sorted(boards.items())}}


def history_items(projects, project=None):
    """Read mapped deliveries from every active board, including parked projects."""
    items = []
    for board in kb.list_boards(include_archived=False):
        slug_ = board['slug']
        path = kb.kanban_home() / 'kanban.db' if slug_ == 'default' else kb.board_dir(slug_) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            done = [(t, m) for t in kb.list_tasks(conn, include_archived=False)
                    if t.status == 'done' and t.completed_at and (m := mapping(t, slug_, projects))
                    and (project is None or m.id == project.id)]
            summaries = kb.latest_summaries(conn, [t.id for t, _ in done])
            profiles = {}
            for r in conn.execute("SELECT task_id, profile FROM task_runs WHERE profile IS NOT NULL"):
                profiles.setdefault(r['task_id'], set()).add(r['profile'])
        items += [{'task': t, 'board': slug_, 'summary': summaries.get(t.id), 'profiles': profiles.get(t.id, set()),
                   'project': {'slug': p.slug, 'name': p.name}} for t, p in done]
    return items


@router.get('/history')
def history(weeks: Annotated[int, Query(ge=1, le=520)] = 1, project: str = ''):
    projects = native_projects()
    selected = next((p for p in projects if p.slug == project), None) if project else None
    if project and selected is None:
        raise HTTPException(404, _tr('project_missing'))
    start = datetime.now(local_zone()).replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=7 * weeks - 1)
    items = history_items(projects, selected)
    return {'weeks': weeks, 'since': start.date().isoformat(), 'days': frise(items, start.timestamp()),
            'more': any(i['task'].completed_at < start.timestamp() for i in items)}


# A project set aside leaves the overview (grid, « À toi », « À trier ») until its date or « Reprendre ».
# Stored in the native projects.db key/value table; its cards are not touched.
ASIDE = 'pilotage:de-cote:'


def set_aside(conn, today):
    out = {}
    for r in conn.execute('SELECT key, value FROM project_meta WHERE key LIKE ?', (ASIDE + '%',)):
        try:
            v = json.loads(r['value'])
        except (ValueError, TypeError):
            continue
        if not v.get('until') or v['until'] > today.isoformat():
            out[r['key'][len(ASIDE):]] = {'until': v.get('until'), 'since': v.get('since')}
    return out


class SetAside(BaseModel):
    months: Literal[1, 3] | None = None


def project_or_404(conn, slug):
    p = projects_db.get_project(conn, slug)
    if not p or p.archived:
        raise HTTPException(404, _tr('project_missing'))
    return p


@router.post('/projects/{slug}/de-cote')
def put_aside(slug: str, b: SetAside):
    until = (datetime.now(local_zone()).date() + timedelta(days=30 if b.months == 1 else 91)).isoformat() if b.months else None
    with projects_db.connect_closing() as conn:
        p = project_or_404(conn, slug)
        with write_txn(conn):
            conn.execute('INSERT INTO project_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
                         (ASIDE + p.id, json.dumps({'until': until, 'since': int(time.time())})))
    return {'ok': True, 'slug': p.slug, 'until': until}


@router.post('/projects/{slug}/reprendre')
def take_back(slug: str):
    with projects_db.connect_closing() as conn:
        p = project_or_404(conn, slug)
        with write_txn(conn):
            conn.execute('DELETE FROM project_meta WHERE key = ?', (ASIDE + p.id,))
    return {'ok': True, 'slug': p.slug}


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
        raise HTTPException(404, _tr('board_missing'))
    with kbc.connect_closing(board=body.board) as conn:
        t = kb.get_task(conn, body.task_id)
        if not t:
            raise HTTPException(404, _tr('card_missing'))
        if t.status not in allowed:
            raise HTTPException(409, _tr('action_unavailable'))
        try:
            ok = fn(conn, t)
        except RuntimeError:
            raise HTTPException(409, _tr('card_running'))
        if not ok:
            raise HTTPException(409, _tr('card_changed'))
        t = kb.get_task(conn, body.task_id)
        return {'ok':True, 'task':{'id':t.id, 'status':t.status, 'assignee':t.assignee}}


@router.post('/reply')
def reply(b: Reply):
    def action(c,t):
        if b.text.strip():
            kb.add_comment(c,t.id,author=config()['owner']['name'],body=b.text.strip())
        return kb.unblock_task(c,t.id)
    return perform(b, {'blocked'}, action)


@router.post('/reassign')
def reassign(b: Reassign):
    if b.assignee not in list_profile_names():
        raise HTTPException(400, _tr('profile_unknown'))
    return perform(b, OPEN | {'scheduled'}, lambda c,t: kb.assign_task(c,t.id,b.assignee))


@router.post('/resume')
def resume(b: TaskBody):
    return perform(b, {'triage','scheduled'}, lambda c,t: kb.specify_triage_task(c,t.id,author=config()['owner']['name']) if t.status == 'triage' else kb.unblock_task(c,t.id))


@router.post('/park')
def park(b: Park):
    def action(c,t):
        if t.status == 'triage' and not kb.specify_triage_task(c,t.id,author=config()['owner']['name']):
            return False
        date = datetime.now(local_zone()).date() + timedelta(days=30 if b.months == 1 else 91)
        reason = f"Mis de côté jusqu'au {date.isoformat()}" if b.months else 'Mis de côté sans date'
        return kb.schedule_task(c,t.id,reason=reason)
    return perform(b, {'triage','blocked','todo','ready'}, action)


FEEDBACK_RULE = "Si la demande est ambiguë, bloquer (`needs_input`) avec une seule question ; sinon l'implémenter."


class Feedback(BaseModel):
    text: str
    project: str | None = None


def workspace_path(project, slug):
    settings = config()['requests']
    if not settings['workspace_root']:
        return None
    primary = Path(project.primary_path) if project and project.primary_path else None
    repos = Path(settings['repos_root']).expanduser() if settings['repos_root'] else None
    repo = primary.name if primary and repos and primary.parent == repos and (primary / '.git').exists() else settings['default_repo']
    if not repo:
        return None
    return str(Path(settings['workspace_root']).expanduser() / repo / f'{slug}-{secrets.token_hex(3)}')


def create_request_card(text, project=None, source=None, idempotency_key=None) -> str:
    text = text.strip()
    if not text:
        raise HTTPException(400, _tr('request_empty'))
    project_slug = project
    project = None
    if project_slug:
        path = projects_db.projects_db_path()
        if path.exists():
            with closing(ro(path)) as conn:
                project = projects_db.get_project(conn, project_slug)
        if not project:
            raise HTTPException(400, _tr('project_unknown'))
    first = re.sub(r'\s+', ' ', text.splitlines()[0]).strip()
    short = first if len(first) <= 70 else first[:69].rsplit(' ', 1)[0] + '…'
    slug = norm(first).replace(' ', '-')[:40].strip('-') or 'demande'
    quote = '\n'.join('> ' + s for s in text.splitlines())
    settings = config()
    board = settings['requests']['board']
    rule = settings['requests']['rule'] or _tr('feedback_rule')
    owner = settings['owner']['name']
    worktree = workspace_path(project, slug)
    heading = _tr('request_heading', owner=owner, source=source or _tr('request_source'), project=_tr('request_project', name=project.name) if project else '')
    body = (f"**Next action:** {rule}\n\n**Outcome:** {readable(first)}\n\n"
            f"**{heading}**\n\n{quote}\n")
    with kbc.connect_closing(board=board) as conn:
        tid = kb.create_task(conn, title=_tr('request_title', short=short), body=body, assignee=settings['requests']['assignee'], created_by=owner,
                             workspace_kind='worktree' if worktree else 'scratch', workspace_path=worktree,
                             board=board, project_id=project.id if project else '', idempotency_key=idempotency_key)
    return tid


@router.post('/feedback', dependencies=[Depends(lambda: require_module('requests'))])
def feedback(b: Feedback):
    tid = create_request_card(b.text, project=b.project)
    return {'ok': True, 'board': config()['requests']['board'], 'task_id': tid}


@router.post('/abandon')
def abandon(b: Abandon):
    if not b.reason.strip():
        raise HTTPException(400, _tr('reason_empty'))
    def action(c,t):
        kb.add_comment(c,t.id,author=config()['owner']['name'],body=f'Abandonné : {b.reason.strip()}')
        return kb.archive_task(c,t.id)
    return perform(b, OPEN - {'running'} | {'scheduled'}, action)


# Public-product reads are request-local: no state or customer text is retained.
CF_API = 'https://api.cloudflare.com/client/v4'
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


def launch_mode(readme):
    match = re.search(r'^## Lancement\s*$(.*?)(?=^## |\Z)', readme or '', re.M | re.S)
    lines = [s.strip() for s in match.group(1).splitlines() if s.strip()] if match else []
    if not lines: return None
    first = lines[0]
    letter = re.search(r'\b(?:(?i:mode)\s*)?([ABC])\b', first)
    labels = {'A': "Tester l'idée", 'B': 'Rassembler des prospects', 'C': 'Je la fais'}
    mode = letter.group(1) if letter else next((k for k,v in labels.items() if norm(v) in norm(first)), None)
    return {'mode':mode, 'label':labels[mode], 'why':readable(first)} if mode else None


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
    data = cf_request(token, f"/accounts/{config()['products']['cloudflare']['account_id']}/d1/database/{database}/query", {'sql':sql, 'params':list(params)})
    if not data['result'][0].get('success', True):
        raise RuntimeError('D1 indisponible')
    return data['result'][0]['results']


def database_names(token):
    return {r['name']: r['uuid'] for r in cf_request(token, f"/accounts/{config()['products']['cloudflare']['account_id']}/d1/database?per_page=100")['result']}


def site_tag(url):
    m = re.search(r'siteTag~in=([0-9a-f]{32})', url or '', re.I)
    return m.group(1) if m else None


def wa_query(token, tag, start, end):
    iso = lambda t: datetime.fromtimestamp(t, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    data = cf_request(token, '/graphql', {'query':WA_QUERY, 'variables':{'a':config()['products']['cloudflare']['account_id'], 's':tag, 'f':iso(start), 'u':iso(end), 'pf':iso(start-WEEK)}})
    account = data['data']['viewer']['accounts'][0]
    return {'week':sum(x['sum']['visits'] for x in account['now']), 'before':sum(x['sum']['visits'] for x in account['before']), 'source':'Cloudflare Web Analytics'}


def http_fetch(url):
    try:
        req = urllib.request.Request(url, headers={'User-Agent':'hermes-pilotage'})
        with urllib.request.urlopen(req, timeout=5) as response:
            return response.status, response.read(2_000_000).decode('utf-8', 'replace'), {k.lower():v for k,v in response.headers.items()}
    except Exception:
        return None, '', {}


def gatus_fetch():
    url = config()['products']['gatus']['url']
    if not url: return []
    status, body, _ = http_fetch(url.rstrip('/') + '/api/v1/endpoints/statuses')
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
    token = safely(lambda: get_env_value(config()['products']['cloudflare']['token_env']), '') or ''
    native = native_projects()
    with ThreadPoolExecutor(max_workers=32) as pool:
        manifests_f = {p.slug:pool.submit(read_manifest, p) for p in native}
        rows_f = pool.submit(safely, lambda:d1_query(token, config()['products']['feedback']['database_id'], "SELECT slug,name,hermes_project,repo,site_url,analytics_url,releases_repo,enabled FROM projects WHERE enabled=1 AND slug!='demo'"))
        usage_f = pool.submit(safely, lambda:d1_query(token, config()['products']['feedback']['database_id'], 'SELECT project, SUM(CASE WHEN created_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN created_at <= ?1 AND created_at > ?2 THEN 1 ELSE 0 END) AS before, SUM(CASE WHEN created_at > ?3 THEN 1 ELSE 0 END) AS recent FROM usage_events WHERE created_at > ?3 AND created_at <= ?4 GROUP BY project', (start,start-WEEK,now-30*86400,now)))
        fb_f = pool.submit(safely, lambda:d1_query(token, config()['products']['feedback']['database_id'], "SELECT project, SUM(CASE WHEN created_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN created_at <= ?1 THEN 1 ELSE 0 END) AS before FROM feedback WHERE status != 'spam' AND created_at > ?2 AND created_at <= ?3 GROUP BY project", (start,start-WEEK,now)))
        interest_f = pool.submit(safely, lambda:d1_query(token, config()['products']['feedback']['database_id'], 'SELECT project, SUM(CASE WHEN confirmed_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN confirmed_at <= ?1 AND confirmed_at > ?2 THEN 1 ELSE 0 END) AS before, COUNT(*) AS total FROM interest WHERE confirmed_at IS NOT NULL GROUP BY project', (start,start-WEEK)))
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
            jobs[(key,'readme')] = pool.submit(lambda p=p: git_show(p.primary_path, 'README.md') if p and p.primary_path else None)
            tag = site_tag(row.get('analytics_url'))
            if tag:
                jobs[(key,'wa')] = pool.submit(safely, lambda tag=tag:wa_query(token,tag,start,now))
            for k, spec in (m.get('kpis') or {}).items():
                if k not in ('actions','inscrits','prospects','retours','revenus') or not isinstance(spec, dict):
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
                if data is None or not feedback_slug: return missing(_tr('missing_data'))
                r = by.get(feedback_slug, {})
                return {'week':r.get('week',0) or 0, 'before':r.get('before',0) or 0, 'source':source}
            kpis = {'visites': jobs[(key,'wa')].result() or missing('Web Analytics indisponible') if (key,'wa') in jobs else missing('pas de Web Analytics'),
                    'actions':batch(usage,usages,config()['products']['feedback']['name']),
                    'inscrits':dict(week=interests[feedback_slug]['week'] or 0, before=interests[feedback_slug]['before'] or 0, total=interests[feedback_slug]['total'], source="liste d'intérêt " + config()['products']['feedback']['name']) if feedback_slug in interests else missing("pas d'inscrit sur une liste d'intérêt"),
                    'prospects':missing('CRM pas encore par projet'), 'retours':batch(feedback,fbs,config()['products']['feedback']['name'])}
            for k in ('actions','inscrits','prospects','retours'):
                if (key,k) in jobs:
                    custom = jobs[(key,k)].result()
                    if custom and k == 'retours' and 'missing' not in kpis[k]:
                        custom = dict(custom, week=custom['week']+kpis[k]['week'], before=custom['before']+kpis[k]['before'], source=custom['source']+' + '+config()['products']['feedback']['name'])
                    kpis[k] = custom or missing(_tr('missing_data'))
            readme = jobs[(key,'readme')].result()
            entry['product'] = {'slug':slug,'name':p.name if p else row['name'],'project':p.slug if p else None,'site':m.get('site') or row.get('site_url'), 'objective':objective(readme), 'mode':launch_mode(readme), 'kpis':kpis}
            entry['revenus'] = jobs[(key,'revenus')].result() if (key,'revenus') in jobs else None
            entry['feedback_slug'] = feedback_slug
            entry['usage_recent'] = None if usage is None else bool(usages.get(feedback_slug,{}).get('recent'))
            result.append(entry)
    result.sort(key=lambda e:(-sum((e['product']['kpis'][k].get('week') or 0) for k in ('visites','actions')),norm(e['product']['name'])))
    return now, native, result


def data_dir():
    return Path(config()['communications']['data_dir'] or config_home() / 'pilotage').expanduser()


def communication_json(path, default):
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
        return data if isinstance(data, dict) else default
    except (OSError, ValueError):
        return default


@router.get('/communications', dependencies=[Depends(lambda: require_module('communications'))])
def communications():
    snapshot = communication_json(data_dir() / 'communications.json', {})
    queue = communication_json(data_dir() / 'communications-queue.json', {})
    names = {p.slug: p.name for p in native_projects()}
    posts = [dict(p, project_name=names.get(p.get('project')))
             for p in snapshot.get('posts', []) if isinstance(p, dict)]
    items = [i for i in queue.get('items', []) if isinstance(i, dict)
             and (i.get('state') in ('pending', 'creating', 'failed', 'uncertain')
                  or (i.get('state') == 'done'
                      and isinstance(i.get('completed_at', i.get('created_at')), (int, float))
                      and i.get('completed_at', i.get('created_at')) >= time.time() - 600))]
    return {'posts': posts, 'synced_at': snapshot.get('synced_at'), 'attempted_at': snapshot.get('attempted_at'),
            'error': snapshot.get('error'), 'items': items}


class CommunicationReview(BaseModel):
    post_id: str
    expected: str
    text: str | None = None
    validate_post: bool = Field(False, alias='validate')


class CommunicationMove(BaseModel):
    post_id: str
    direction: Literal['up', 'down']
    scope: str


class CommunicationChannel(BaseModel):
    post_id: str
    channel: Literal['linkedin', 'x']
    action: Literal['add', 'remove']


def trigger_sync():
    try:
        data_dir().mkdir(mode=0o700, parents=True, exist_ok=True)
        fd = os.open(data_dir() / 'buffer-sync.log', os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
        with os.fdopen(fd, 'ab') as log:
            subprocess.Popen([sys.executable, str(Path(__file__).resolve().parent.parent / 'buffer_sync.py')],
                             start_new_session=True, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                             env=dict(os.environ, PILOTAGE_DATA_DIR=str(data_dir())))
    except OSError:
        pass  # The relay cron will retry.


def communication_posts():
    return [p for p in communication_json(data_dir() / 'communications.json', {}).get('posts', []) if isinstance(p, dict)]


def communication_post(posts, post_id):
    post = next((p for p in posts if p.get('id') == post_id), None)
    if post is None:
        raise HTTPException(404, _tr('post_missing'))
    return post


def due_time(post):
    try:
        dt = datetime.fromisoformat(post.get('due_at', '').replace('Z', '+00:00'))
        return dt.timestamp() if dt.tzinfo else None
    except (ValueError, TypeError, AttributeError, OverflowError):
        return None


def enqueue_communication(kind, args, check_ids=()):
    data_dir().mkdir(mode=0o700, parents=True, exist_ok=True)
    lock_fd = os.open(data_dir() / 'communications-queue.lock', os.O_WRONLY | os.O_CREAT, 0o600)
    with os.fdopen(lock_fd, 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        path = data_dir() / 'communications-queue.json'
        queue = communication_json(path, {'items': []})
        items = queue.setdefault('items', [])
        for item in items:
            if item.get('state') in ('pending', 'creating'):
                existing = item.get('args') or {}
                if any(existing.get(key) in check_ids for key in ('a', 'b', 'post_id')):
                    raise HTTPException(409, _tr('post_pending'))
        item = {'id': secrets.token_hex(6), 'kind': kind, 'args': args, 'created_at': time.time(),
                'state': 'pending', 'attempts': 0, 'error': None, 'result': None}
        items.append(item)
        fd, tmp = tempfile.mkstemp(prefix='.communications-queue-', dir=data_dir())
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as out:
                json.dump(queue, out, ensure_ascii=False)
            os.replace(tmp, path)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
    trigger_sync()
    return item


@router.post('/communications/sync', dependencies=[Depends(lambda: require_module('communications'))])
def sync_communications():
    requested_at = time.time()
    trigger_sync()
    return {'requested_at': requested_at}


@router.post('/communications/review', dependencies=[Depends(lambda: require_module('communications'))])
def review_communication(body: CommunicationReview):
    post = communication_post(communication_posts(), body.post_id)
    new = body.text.strip() if body.text is not None else None
    if new is not None:
        if not new: raise HTTPException(400, _tr('text_empty'))
        if len(new) > 3000: raise HTTPException(400, _tr('text_long'))
        if post.get('channel') == 'x' and len(new) > 280: raise HTTPException(400, _tr('text_x_long'))
    changed = new is not None and new != post.get('text')
    if body.validate_post and (post.get('status') != 'draft' or (post.get('validated') and not changed)):
        raise HTTPException(409, _tr('draft_only'))
    if not changed and not body.validate_post: raise HTTPException(400, _tr('no_change'))
    return enqueue_communication('review', {'post_id':body.post_id, 'expected':body.expected, 'text':new, 'validate':body.validate_post}, (body.post_id,))


@router.post('/communications/move', dependencies=[Depends(lambda: require_module('communications'))])
def move_communication(body: CommunicationMove):
    posts = communication_posts()
    post = communication_post(posts, body.post_id)
    due = due_time(post)
    now = time.time()
    if due is None or due <= now:
        raise HTTPException(409, _tr('no_future'))
    candidates = sorted((p for p in posts if p.get('channel') == post.get('channel')
                         and (body.scope == 'all' or p.get('project') == body.scope)
                         and (due_time(p) or 0) > now), key=due_time)
    index = next((i for i, p in enumerate(candidates) if p.get('id') == body.post_id), None)
    if index is None:
        raise HTTPException(409, _tr('wrong_project'))
    other = index + (-1 if body.direction == 'up' else 1)
    if other < 0 or other >= len(candidates):
        raise HTTPException(409, _tr('first') if body.direction == 'up' else _tr('last'))
    neighbour = candidates[other]['id']
    return enqueue_communication('swap', {'a': body.post_id, 'b': neighbour}, (body.post_id, neighbour))


@router.post('/communications/channel', dependencies=[Depends(lambda: require_module('communications'))])
def channel_communication(body: CommunicationChannel):
    posts = communication_posts()
    post = communication_post(posts, body.post_id)
    if body.action == 'add':
        if post.get('channel') == body.channel and not post.get('pair'):
            raise HTTPException(409, _tr('channel_exists'))
        return enqueue_communication('add_channel', {'post_id': body.post_id, 'channel': body.channel})
    target = post if post.get('channel') == body.channel else next(
        (p for p in posts if p.get('id') == post.get('pair') and p.get('channel') == body.channel), None)
    if target is None:
        raise HTTPException(409, _tr('channel_missing'))
    return enqueue_communication('remove_channel', {'post_id': target['id']})


@router.get('/products', dependencies=[Depends(lambda: require_module('products'))])
def products():
    now, _, entries = _products_data()
    return {'generated_at':now, 'products':[e['product'] for e in entries]}


def remote_url(p):
    if not p or not p.primary_path: return None
    try:
        r = subprocess.run(['git','-C',str(p.primary_path),'remote','get-url','origin'],capture_output=True,text=True,timeout=5)
        url = r.stdout.strip() if r.returncode == 0 else ''
        url = re.sub(r'^git@github\.com:', 'https://github.com/', url)
        url = re.sub(r'^ssh://git@github\.com/', 'https://github.com/', url)
        return url.removesuffix('.git') if url.startswith(('https://','http://')) else None
    except (OSError, subprocess.TimeoutExpired): return None


ASPECTS = {
    'strategie': ('Stratégie de lancement', r'objectif|lancement|strategie|launch|strategy|decision|point d.etape|continuer|concurren|\bnom\b|domaine', 'strategy', 'Choisir le mode de lancement {de}', '1, 4, 19'),
    'acquisition': ('Acquisition', r'campagne|campaign|acquisition|post|linkedin|reddit|communiquer|referencement|seo|trouvable|sitemap|llms', 'growth', 'Lancer la campagne {de}', '12, 13'),
    'usage': ('Usage', r'analytics|usage|evenement|event|mesur|measur|statist', 'build', "Mesurer l'usage {de} (événements clés)", '15'),
    'retours': ('Retours', r'retour|feedback|widget|avis', 'build', 'Ajouter le widget de retours à {name}', '16'),
    'prospects': ('Prospects', r'prospect|crm|liste d.interet|interest|interet|inscri', 'growth', 'Rassembler des prospects pour {name}', '2, 3, 14'),
    'securite': ('Sécurité', r'audit|securite|security|csp|legal|mentions|confidentialite|rgpd', 'reviewer', 'Audit de sécurité {de}', '10'),
    'supervision': ('Supervision', r'gatus|surveill|monitor|sauvegarde|backup|alerte', 'build', 'Surveiller {name} (Gatus, alertes, sauvegardes)', '11'),
    'revenus': ('Revenus', r'payant|paiement|payment|stripe|prix|pricing|price|tarif|revenu|revenue|vente|sales', 'growth', 'Préparer le passage au payant {de}', '18'),
}
STATUS_FR = {'running':'en cours','ready':'prête','todo':'à faire','review':'en revue','blocked':'bloquée','triage':'à trier','scheduled':'reportée','done':'terminée'}


def de(name):
    return ('d’' if norm(name)[:1] in tuple('aeiouyh') else 'de ') + name


def when_text(ts):
    try:
        return datetime.fromisoformat(str(ts).replace('Z', '+00:00')).astimezone(local_zone()).strftime('%d/%m %H h %M')
    except (TypeError, ValueError):
        return '—'


def plural(n, word):
    return f"{n} {word}{'s' if isinstance(n, int) and n > 1 else ''}"


def aspect_matches(key, task):
    title = norm(task.title)
    if re.search(ASPECTS[key][1], title): return True
    if key == 'acquisition' and task.assignee == (config()['products']['marketing_assignee'] or config()['products']['assignee']) and not re.search(ASPECTS['prospects'][1], title): return True
    return key == 'securite' and task.assignee == 'reviewer'


def crm_card():
    crm = config()['products']['crm']
    board, card = crm['board'], crm['card']
    if not board or not card or board not in {b['slug'] for b in kb.list_boards(include_archived=False)}: return None
    with kbc.connect_closing(board=board) as conn:
        t = kb.get_task(conn, card)
        return (board, t) if t else None


def referrers(token, tag, start, end):
    iso = lambda t: datetime.fromtimestamp(t, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    query = '''query($a:String!,$s:String!,$f:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){rumPageloadEventsAdaptiveGroups(limit:5,orderBy:[sum_visits_DESC],filter:{siteTag:$s,datetime_geq:$f,datetime_lt:$u}){sum{visits} dimensions{refererHost}}}}}'''
    data = cf_request(token, '/graphql', {'query':query,'variables':{'a':config()['products']['cloudflare']['account_id'],'s':tag,'f':iso(start),'u':iso(end)}})
    return [dict(label=x['dimensions']['refererHost'],value=x['sum']['visits']) for x in data['data']['viewer']['accounts'][0]['rumPageloadEventsAdaptiveGroups'] if x['dimensions']['refererHost']][:3]


def aspects(entry, cards, endpoints, home, paths, extra, urls, crm):
    p = entry['product']; m = entry['manifest'] or {}; row = entry['row']; html = home[1]; headers = home[2]
    k = p['kpis']; all_cards = list(cards)
    if crm and not any(b == crm[0] and t.id == crm[1].id for b,t in all_cards): all_cards.append(crm)
    beacon = any(x in html.lower() for x in ('cloudflareinsights.com/beacon','/_vercel/insights','posthog'))
    widget = bool(entry['feedback_slug'] and re.search(r'data-project\s*=\s*["\']'+re.escape(entry['feedback_slug'])+r'["\']',html,re.I))
    endpoint = next((e for e in endpoints if m.get('gatus') and e.get('key') == m['gatus']),None)
    if not endpoint: endpoint = next((e for e in endpoints if norm(p['name']) and norm(p['name']) in norm(e.get('name'))),None)
    results = endpoint.get('results',[]) if endpoint else []
    latest = max(results,key=lambda x:x.get('timestamp',''),default=None)
    out = []
    for key,(label,pattern,assignee,title,items) in ASPECTS.items():
        assignee = aspect_assignee(assignee)
        matches = [(b,t) for b,t in all_cards if (key == 'prospects' and crm and t.id == config()['products']['crm']['card']) or (not (crm and t.id == config()['products']['crm']['card']) and aspect_matches(key,t))]
        opened = sorted((x for x in matches if x[1].status in OPEN | {'scheduled'}),key=lambda x:activity(x[1]),reverse=True)
        done = sorted((x for x in matches if x[1].status == 'done'),key=lambda x:activity(x[1]),reverse=True)
        display = (opened + done[:2])[:5]
        checks=[]; numbers=[]; links=[]
        def check(label, ok, detail=''): checks.append(dict(label=label,ok=ok,detail=detail))
        def addlink(label,url):
            if url: links.append(dict(label=label,url=url))
        def metric(label, metric):
            numbers.append(dict(label=metric.get('label') or label,value=metric.get('week','—'),**({'before':metric['before']} if 'before' in metric else {})))
        def cardcheck(label, selected):
            finished = next((t for _,t in selected if t.status == 'done'),None)
            pending = next((t for _,t in selected if t.status in OPEN | {'scheduled'}),None)
            check(label, True if finished else None if pending else False, readable((finished or pending).title) if finished or pending else 'Aucune carte')
        if key == 'strategie':
            mode=p['mode']; obj=p['objective']; check('Mode choisi',bool(mode),mode['why'] if mode else 'Pas de mode dans le README'); check('Objectif mesurable',bool(obj),obj or 'Pas d’objectif dans le README')
            cardcheck('Point de décision',[(b,t) for b,t in matches if re.search(r'decision|point d.etape|continuer',norm(t.title))])
            state='ok' if mode and obj else 'manque' if not mode and not obj else 'encours'; summary=f"Mode {mode['mode']} — {mode['label']} : {mode['why']}" if mode else 'Aucun mode de lancement choisi.'
            addlink('README',urls.get('repo') and urls['repo']+'#lancement')
        elif key == 'acquisition':
            metric('Visites',k['visites']); numbers.extend(extra.get('sources') or []); numbers.extend(extra.get('referrers') or [])
            check('Balise analytics sur la page',beacon); check('sitemap.xml',paths.get('/sitemap.xml') == 200); check('llms.txt',paths.get('/llms.txt') == 200)
            campaign=[x for x in matches if re.search(r'campagne|campaign|acquisition|post|linkedin|reddit|communiquer',norm(x[1].title)) or x[1].assignee == (config()['products']['marketing_assignee'] or config()['products']['assignee'])]; cardcheck('Campagne',campaign)
            visits=k['visites'].get('week',0) or 0; state='ok' if any(t.status == 'done' for _,t in campaign) and visits else 'encours' if any(t.status in OPEN | {'scheduled'} for _,t in campaign) or visits else 'manque'; last=next((t for _,t in sorted(campaign,key=lambda x:(x[1].status != 'done',activity(x[1])),reverse=True)),None); summary=plural(visits,'visite')+' cette semaine ; '+(f'campagne {STATUS_FR.get(last.status,last.status)} : {readable(last.title)}.' if last else 'pas encore de campagne.')
            addlink('Analytics',urls.get('analytics')); addlink('Site',p['site'])
        elif key == 'usage':
            metric('Actions',k['actions']); numbers.extend(extra.get('events') or []); check('Balise',beacon); check('Événements reçus sur 30 jours',entry['usage_recent']); state='ok' if entry['usage_recent'] else 'manque'; summary=plural(k['actions'].get('week',0),'action')+' cette semaine.' if entry['usage_recent'] else 'Aucune action reçue depuis 30 jours.' if entry['usage_recent'] is False else 'Actions illisibles pour le moment.'; addlink('Retours',config()['products']['feedback']['admin_url']); addlink('Analytics',urls.get('analytics'))
        elif key == 'retours':
            metric('Retours',k['retours']); numbers.append(dict(label='À traiter',value=extra.get('feedback','—'))); check('Widget sur le site',widget); check('Projet dans ' + config()['products']['feedback']['name'],bool(row)); check('Dans la revue du lundi',bool(row)); state='ok' if widget and row else 'encours' if widget or row else 'manque'; summary=plural(k['retours'].get('week',0),'retour')+f" cette semaine, {extra.get('feedback','—')} à traiter."+('' if widget else ' Widget absent du site.'); addlink('Retours',config()['products']['feedback']['admin_url'])
        elif key == 'prospects':
            confirmed=extra.get('interest') or {}; numbers.append(dict(label='Inscrits confirmés',value=confirmed.get('total','—'))); numbers.append(dict(label='Confirmés cette semaine',value=confirmed.get('week') or 0 if confirmed else '—')); numbers.extend(extra.get('utm') or []); check("Liste d'intérêt ouverte",bool(confirmed['any']) if 'any' in confirmed else None); check('CRM multi-projet',crm[1].status == 'done' if crm else False); state='ok' if crm and crm[1].status == 'done' and (confirmed.get('total') or 0) else 'encours' if (confirmed.get('total') or 0) or opened else 'manque'; summary=plural(confirmed.get('total',0) or 0,'inscrit')+' confirmé'+('s' if (confirmed.get('total') or 0) > 1 else '')+' ; CRM multi-projet '+(STATUS_FR.get(crm[1].status,crm[1].status) if crm else 'introuvable')+'.'; addlink('CRM',config()['products']['crm']['url']); addlink('Retours',config()['products']['feedback']['admin_url'])
        elif key == 'securite':
            audits=[x for x in matches if x[1].assignee == 'reviewer' or re.search(r'audit|securite|security',norm(x[1].title))]; cardcheck('Audit de sécurité',audits)
            for path in m.get('legal') or []: check(path,paths.get(path) == 200)
            check('En-tête CSP',bool(headers.get('content-security-policy'))); check('En-tête HSTS',bool(headers.get('strict-transport-security')))
            state='ok' if any(t.status == 'done' for _,t in audits) and all(paths.get(path) == 200 for path in m.get('legal') or []) else 'encours' if any(t.status in OPEN | {'scheduled'} for _,t in audits) or any(paths.get(path) == 200 for path in m.get('legal') or []) else 'manque'; fails=[path for path in m.get('legal') or [] if paths.get(path) != 200]; audit_done=any(t.status == 'done' for _,t in audits); summary=('Audit fait' if audit_done else 'Audit en cours' if any(t.status in OPEN | {'scheduled'} for _,t in audits) else 'Pas encore d’audit')+(f", pages en erreur : {', '.join(fails)}" if fails else ', pages légales en ligne' if m.get('legal') else ', pages légales non déclarées')+('' if headers.get('strict-transport-security') else ', HSTS absent')+'.'; addlink('Dépôt',urls.get('repo'))
        elif key == 'supervision':
            if results: numbers.append(dict(label='Disponibilité',value=f"{round(100*sum(bool(x.get('success')) for x in results)/len(results))} %"))
            numbers.append(dict(label='Dernier contrôle',value=when_text(latest.get('timestamp')) if latest else '—')); check('Check Gatus actif',bool(latest and latest.get('success'))); cardcheck('Sauvegardes',[(b,t) for b,t in matches if re.search(r'sauvegarde|backup',norm(t.title))]); state='ok' if latest and latest.get('success') else 'encours' if endpoint else 'manque'; summary='Le site répond au contrôle Gatus.' if state == 'ok' else 'Le contrôle Gatus échoue.' if endpoint else 'Pas de contrôle Gatus.' if config()['products']['gatus']['url'] else 'Gatus non configuré.'; addlink('Gatus',config()['products']['gatus']['url']); addlink('Logs',urls.get('logs'))
        else:
            revenue=entry.get('revenus');
            if revenue: metric('Revenus',revenue)
            state='ok' if revenue and (revenue.get('total') or 0)>0 else 'encours' if opened else 'na' if not revenue and not matches else 'manque'; summary="Gratuit pour l'instant." if state == 'na' else 'Les revenus sont suivis.' if state == 'ok' else 'Le passage au payant reste à préparer.'; addlink('Paiements',(m.get('links') or {}).get('payments'))
        out.append(dict(key=key,label=label,state=state,summary=summary,numbers=numbers,checks=checks,cards=[dict(board=b,task_id=t.id,title=readable(t.title),status=t.status) for b,t in display],links=links,create={'title':title.format(name=p['name'],de=de(p['name'])),'assignee':assignee} if not opened and state != 'ok' and entry['native'] else None))
    return out


def aspect_assignee(role):
    products = config()['products']
    return (products['strategy_assignee'] or products['assignee']) if role == 'strategy' else (products['marketing_assignee'] or products['assignee']) if role == 'growth' else products['assignee'] if role == 'build' else role


class AspectBody(BaseModel):
    aspect: str


@router.post('/products/{slug}/card', dependencies=[Depends(lambda: require_module('products'))])
def create_aspect_card(slug: str, body: AspectBody):
    if body.aspect not in ASPECTS: raise HTTPException(400,_tr('aspect_unknown'))
    _, _, entries = _products_data()
    entry = next((e for e in entries if e['product']['slug'] == slug),None)
    if not entry: raise HTTPException(404,_tr('product_missing'))
    project=entry['native']
    if not project: raise HTTPException(400,_tr('product_project_missing'))
    label, _, assignee, title, items = ASPECTS[body.aspect]; assignee=aspect_assignee(assignee); name=entry['product']['name']; title=title.format(name=name,de=de(name))
    extra = f" Écrire README `## Lancement` (mode A/B/C et pourquoi), proposer puis bloquer `needs_input` avec une question à {config()['owner']['name']}." if body.aspect == 'strategie' else ''
    text = f"**Next action:** {title}. Suivre le skill `public-product-launch` (items {items}).{extra}\n\n**Outcome:** Faire avancer l’aspect « {label} » {de(name)}.\n\n**Done when:** Les actions pertinentes sont réalisées et leur résultat vérifié.\n\nCréée depuis la page Pilotage de {name} (aspect {label})."
    board = config()['products']['board']
    worktree = workspace_path(project,slug)
    with kbc.connect_closing(board=board) as conn:
        tid=kb.create_task(conn,title=title,body=text,assignee=assignee,created_by=config()['owner']['name'],project_id=project.id,workspace_kind='worktree' if worktree else 'scratch',workspace_path=worktree,board=board,idempotency_key=f'pilotage-aspect:{slug}:{body.aspect}')
    return {'ok':True,'board':board,'task_id':tid}

@router.get('/products/{slug}', dependencies=[Depends(lambda: require_module('products'))])
def product(slug: str):
    now, native, entries = _products_data()
    entry = next((e for e in entries if e['product']['slug'] == slug),None)
    if not entry: raise HTTPException(404,_tr('product_missing'))
    p = entry['product']; m = entry['manifest'] or {}; row = entry['row'] or {}; fs = entry['feedback_slug']
    token = safely(lambda: get_env_value(config()['products']['cloudflare']['token_env']), '') or ''
    rawlinks = m.get('links') or {}; notes = m.get('notes') or {}
    urls = {'site':p['site'], **{k:rawlinks.get(k) for k in ('admin','database','logs','users','analytics','repo')}}
    urls['analytics'] = urls['analytics'] or row.get('analytics_url'); urls['repo'] = urls['repo'] or remote_url(entry['native'])
    paths = list(dict.fromkeys((m.get('legal') or []) + ['/sitemap.xml','/llms.txt']))
    def query(sql, params): return d1_query(token,config()['products']['feedback']['database_id'],sql,params)
    def rows(sql, params, prefix): return [dict(label=prefix+str(r['name']),value=r['n']) for r in query(sql,params)]
    with ThreadPoolExecutor(max_workers=16) as pool:
        home = pool.submit(safely,lambda:http_fetch(p['site']),(None,'',{})) if p['site'] else None
        gatus = pool.submit(safely,gatus_fetch,[]) if config()['products']['gatus']['url'] else None
        crm = pool.submit(safely,crm_card)
        legal = [(path,pool.submit(safely,lambda path=path:http_fetch(urllib.parse.urljoin(p['site'].rstrip('/')+'/',path)),(None,'',{}))) for path in paths] if p['site'] else []
        jobs={}
        if fs:
            jobs['sources']=pool.submit(safely,lambda:rows("SELECT substr(j.value,5) AS name, count(*) AS n FROM usage_events, json_each(usage_events.features) AS j WHERE project=?1 AND created_at>?2 AND created_at<=?3 AND j.value LIKE 'src-%' AND j.value != 'src-test' GROUP BY j.value ORDER BY n DESC LIMIT 3",(fs,now-WEEK,now),'Source : '),[])
            jobs['events']=pool.submit(safely,lambda:rows('SELECT event AS name, count(*) AS n FROM usage_events WHERE project=?1 AND created_at>?2 AND created_at<=?3 GROUP BY event ORDER BY n DESC LIMIT 4',(fs,now-WEEK,now),'Action : '),[])
            jobs['feedback']=pool.submit(safely,lambda:query("SELECT count(*) AS n FROM feedback WHERE project=?1 AND status IN ('new','validated')",(fs,))[0]['n'])
            jobs['interest']=pool.submit(safely,lambda:query('SELECT count(*) AS any, count(confirmed_at) AS total, sum(CASE WHEN confirmed_at>?2 AND confirmed_at<=?3 THEN 1 ELSE 0 END) AS week FROM interest WHERE project=?1',(fs,now-WEEK,now))[0])
            jobs['utm']=pool.submit(safely,lambda:rows("SELECT utm_source AS name, count(*) AS n FROM interest WHERE project=?1 AND confirmed_at IS NOT NULL AND utm_source IS NOT NULL AND utm_source!='' GROUP BY utm_source ORDER BY n DESC LIMIT 3",(fs,),'Source prospects : '),[])
        tag=site_tag(urls['analytics'])
        if tag: jobs['referrers']=pool.submit(safely,lambda:referrers(token,tag,now-WEEK,now),[])
        cards=project_cards(native,entry['native'])
        data=aspects(entry,cards,gatus.result() if gatus else [],home.result() if home else (None,'',{}),{path:f.result()[0] for path,f in legal},{key:f.result() for key,f in jobs.items()},urls,crm.result())
    links = {k:({'url':v} if v else {'missing':notes.get(k) or 'Pas encore renseigné'}) for k,v in urls.items()}
    return {**p,'links':links,'aspects':data}