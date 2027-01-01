"""Live, storage-free Pilotage view of native Hermes projects and Kanban."""
import base64
import binascii
import hashlib
import importlib.util
import json
import logging
import os
import re
import secrets
import sqlite3
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from pathlib import Path
from threading import RLock, Thread
from types import SimpleNamespace
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

if __name__ == '__main__':
    import hermes_constants
    sys.path.insert(0, str(Path(hermes_constants.__file__).resolve().parent))

from agent import usage_pricing
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc
from hermes_cli import projects_db
from hermes_cli.profiles import list_profile_names
from hermes_constants import get_hermes_home
from persistence_assembly import profile_scope, store_location
from plugins.plugin_storage import plugin_data_dir
from pydantic import BaseModel, Field

try:
    from hermes_cli import kanban_db_dispatch as dispatch
except ImportError:
    dispatch = None
try:
    from hermes_cli.kanban_db_respawn_guard import check_respawn_guard
except ImportError:
    check_respawn_guard = lambda conn, task_id, lane='ready': None
try:
    from hermes_cli.config import load_config_readonly
except ImportError:
    load_config_readonly = dict
try:
    from hermes_cli.profiles import get_profile_dir
except ImportError:
    get_profile_dir = lambda name: None
try:
    from hermes_cli import config as config_module
    from hermes_cli import config_store  # noqa: F401 (handed to pilotage_queue below, by name)
except ImportError:
    pass

# After an update Hermes remounts this file but keeps its helpers in memory: drop ours, so both are the same version.
_here = Path(__file__).resolve().parent
for _name, _module in list(sys.modules.items()):
    if _name.startswith('pilotage_') and _name != __name__ and Path(getattr(_module, '__file__', None) or '/').parent == _here:
        del sys.modules[_name]
sys.path.insert(0, str(_here))
import pilotage_block
import pilotage_config
import pilotage_indicators
import pilotage_load
import pilotage_lock
import pilotage_models
import pilotage_queue
import pilotage_release
import pilotage_store
from pilotage_config import (
    communications_dir,
    load_config,
    queue_view,
    state_dir,
    timezone_name,
)

pilotage_config.host_home = get_hermes_home
pilotage_config.host_data_dir = lambda: plugin_data_dir('pilotage')
pilotage_indicators.store_path = lambda home: store_location(profile_scope(home=home))
pilotage_block.boards_root = lambda: kb.boards_root()
pilotage_block.kanban_home = lambda: kb.kanban_home()


def _write_kanban(values, expected):
    from hermes_cli.config import (
        atomic_config_replace,
        get_config_path,
        is_managed,
        user_config_edit,
    )
    from hermes_cli.config_store import check_key_write_locks
    path = get_config_path()
    if is_managed():
        raise ValueError('its configuration is managed')
    with user_config_edit(path) as doc:
        kanban = doc.get('kanban', {})
        if not isinstance(kanban, dict):
            raise ValueError('its kanban configuration is not a mapping')  # noqa: TRY004 (callers expect ValueError)
        if any(kanban.get(key) != value for key, value in expected.items()):
            return False
        check_key_write_locks(path.parent, sets=[f'kanban.{k}' for k, v in values.items() if v is not None],
                              unsets=[f'kanban.{k}' for k, v in values.items() if v is None])
        for key, value in values.items():
            if value is None:
                kanban.pop(key, None)
            else:
                kanban[key] = value
        doc['kanban'] = kanban
        atomic_config_replace(path, doc)
    return True


pilotage_store._write_kanban = _write_kanban
pilotage_queue.kb, pilotage_queue.projects_db = kb, projects_db
pilotage_queue.native_projects = lambda: native_projects()
pilotage_queue.ATTACHMENT_MAX = kb.KANBAN_ATTACHMENT_MAX_BYTES
pilotage_queue.dispatch, pilotage_queue.check_respawn_guard = dispatch, check_respawn_guard
pilotage_queue.load_config_readonly = load_config_readonly
pilotage_queue.get_profile_dir, pilotage_queue.list_profile_names = get_profile_dir, list_profile_names
for _dependency in ('config_module', 'config_store'):
    if _dependency in globals():
        setattr(pilotage_queue, _dependency, globals()[_dependency])
pilotage_models.kb = kb
pilotage_indicators.get_pricing_entry = lambda *args, **kwargs: usage_pricing.get_pricing_entry(*args, **kwargs)
from pilotage_urls import authenticated_open, fetch, legal_url, web_url

router = APIRouter()


class DashboardBackend:
    def build_router(self, services):
        def bind_services(request: Request):
            request.state.pilotage_services = services
        result = APIRouter(dependencies=[Depends(bind_services)])
        result.include_router(_router)
        return result


dashboard_backend = DashboardBackend()


def cloudflare_token(request: Request):
    name = config()['products']['cloudflare']['token_env']
    if name not in ('CLOUDFLARE_API_TOKEN', 'PILOTAGE_CLOUDFLARE_TOKEN'):
        raise HTTPException(400, 'Unsupported Cloudflare token_env; use CLOUDFLARE_API_TOKEN or PILOTAGE_CLOUDFLARE_TOKEN')
    return safely(lambda: request.state.pilotage_services.services.secrets.get(name), '') or ''

def config():
    return load_config()[0]

from pilotage_messages import MESSAGES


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
            'queue_view': queue_view(config_module.load_config_readonly() if 'config_module' in globals() else load_config_readonly()),
            'modules': {name: settings[name]['enabled'] for name in ('requests', 'products', 'communications')},
            'steward': settings['products']['strategy_assignee'] if settings['products']['enabled'] else None,
            'share_profiles': pilotage_config.shares_profiles(),
            'warnings': warnings}

OPEN = {'running', 'ready', 'todo', 'review', 'blocked', 'triage'}


IDS = re.compile(r'\bt_[0-9a-f]{6,}\b|\b(?:dpl|prj)_\w+\b|\b(?=[0-9a-f]{7,40}\b)(?=[0-9a-f]*[0-9])(?=[0-9a-f]*[a-f])[0-9a-f]+\b', re.IGNORECASE)


def readable(text):
    # Keep names within « » intact, including identifiers shown on screen.
    text = ''.join(part if part.startswith('«') else IDS.sub('', part) for part in re.split(r'(«[^«»]*»)', text or ''))
    text = re.sub(r'\b(origin/)?wt/(?=[\s,.)]|$)', '', text.replace('`', ''))
    text = re.sub(r'\(\s*[,;\s]*\)|\s@(?=\s)', '', text)
    text = re.sub(r'\s+([,.;])', r'\1', re.sub(r'\s+', ' ', text)).strip(' ,')
    text = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«"“])', text, maxsplit=1)[0]
    if len(text) > 220:
        text = text[:219].rsplit(' ', 1)[0].rstrip(' ,') + '…'
    return text


# Matches the "parked until" reason in every language, whatever the current setting.
PARKED_REASON = re.compile('|'.join(re.escape(m['park_until']).replace(re.escape('{date}'), r'(\d{4}-\d{2}-\d{2})') for m in MESSAGES.values() if 'park_until' in m))


@lru_cache(maxsize=8192)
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
        match = re.match(r'^\s*\*\*' + label + r'[^:]*?(?:\*\*)?:\s*(?:\*\*)?\s*(.*)', s, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    return ''


def essential(title):
    """What tells a card apart from its neighbours: its title, without the tail every try card shares."""
    return re.sub(r'[\s,;:—-]*(?:(?:(?:et|puis)\s+)?dire oui ou quoi changer|(?:(?:and|then)\s+)?say yes or what to change)\W*$', '', readable(title), flags=re.IGNORECASE) or readable(title)


NOT_ON_OWNER = ('dependency', 'transient', 'capability')


def block_reason(reason):
    """Display the latest block reason, except the synthetic initial status."""
    return readable(reason) if reason and reason != 'initial_status' else ''


def is_me(t):
    """Whether a blocked card needs the owner's input."""
    return t.status == 'blocked' and t.block_kind not in NOT_ON_OWNER


def primary_folder(project):
    """The folder a new thread opens in: the project's primary folder, else its first one."""
    folders = getattr(project, 'folders', None) or []
    return project.primary_path or (folders[0].path if folders else '')


def deployed_version():
    """Version of the API copy running here (dashboard/manifest.json, same as plugin.yaml): the page
    compares it with its own and offers the update when it runs older."""
    try:
        return json.loads((Path(__file__).resolve().parent / 'manifest.json').read_text(encoding='utf-8'))['version']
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
    zone = local_zone()
    for i in sorted((i for i in items if i['task'].status == 'done' and i['task'].completed_at), key=lambda i: i['task'].completed_at, reverse=True):
        t = i['task']
        if t.completed_at < since:
            continue
        day = datetime.fromtimestamp(t.completed_at, zone).date().isoformat()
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
    """Cards of a project by state, as its strip shows them: running (an agent is at work), review (none is),
    ready (+todo), blocked (any kind) and done since `since`."""
    statuses = [i['task'].status for i in items]
    return {'running': statuses.count('running'), 'review': statuses.count('review'),
            'ready': sum(s in ('ready', 'todo') for s in statuses),
            'blocked': statuses.count('blocked'),
            'done': sum(i['task'].status == 'done' and (i['task'].completed_at or 0) >= since for i in items)}


def changes(items, since):
    """What changed in a project since the page's last visit: cards delivered, blocked or created
    since `since`, each card counted once (delivered first, then blocked, then new). `me` counts
    the blocked ones that wait on the owner."""
    out = {'done': 0, 'blocked': 0, 'me': 0, 'new': 0}
    for i in items:
        t = i['task']
        if t.status == 'done' and (t.completed_at or 0) >= since:
            out['done'] += 1
        elif t.status == 'blocked' and i['blocked_at'] >= since:
            out['blocked'] += 1
            out['me'] += is_me(t)
        elif t.status != 'done' and (t.created_at or 0) >= since:
            out['new'] += 1
    return dict(out, total=out['done'] + out['blocked'] + out['new'])


@router.get('/queue')
def queue_endpoint():
    return pilotage_queue.build(ro, mapping, readable, _tr, config(), is_me, set_aside(datetime.now(local_zone()).date()), event_map, block_reason)


@router.post('/queue/slots')
def queue_slots_endpoint(body: dict):
    return pilotage_queue.change_slots(body, ro)


_kanban_load_lock = RLock()


@lru_cache(maxsize=1)
def native_kanban():
    import hermes_cli
    path = Path(hermes_cli.__file__).resolve().parents[1] / 'plugins/kanban/dashboard/plugin_api.py'
    with _kanban_load_lock:
        for module in list(sys.modules.values()):
            name = getattr(module, '__file__', None)
            if name and Path(name).resolve() == path:
                return module
        spec = importlib.util.spec_from_file_location('_pilotage_native_kanban', path)
        if spec is None or spec.loader is None:
            raise ImportError(f'Cannot load Kanban API at {path}')
        module = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = module
        try:
            spec.loader.exec_module(module)
        except BaseException:
            sys.modules.pop(spec.name, None)
            raise
        return module


def owner_authors():
    owner = config()['owner']
    return {a.strip().lower() for a in owner['authors'] + [owner['name']]}


@router.get('/card-models')
def card_models_endpoint(cards: str = ''):
    pairs = []
    for token in cards.split(',')[:100]:
        parts = token.split(':')
        if len(parts) == 2:
            pairs.append(tuple(parts))
    result = pilotage_models.read(pairs, ro, pilotage_config.home(), config())
    return {'cards': {f'{board}:{task}': {key: value[key] for key in ('models', 'unmeasured', 'thinking') if key in value}
                      for (board, task), value in result.items()}}


@router.get('/card')
def card_endpoint(board: str, task_id: str):
    result = pilotage_queue.card(board, task_id, ro, mapping, readable, _tr, owner_authors())
    if result is None:
        raise HTTPException(404, _tr('card_missing'))
    detail = native_kanban().get_task(task_id, board=board, run_state_type=None, run_state_name=None)
    for key in ('task', 'links', 'link_tasks', 'child_results'):
        result[key] = detail[key]
    result.update(pilotage_models.read([(board, task_id)], ro, pilotage_config.home(), config()).get(
        (board, task_id), {'models': [], 'unmeasured': 0, 'runs': []}))
    return result


@router.get('/card/attachment')
def card_attachment_endpoint(board: str, task_id: str, attachment_id: int):
    result = pilotage_queue.attachment(board, task_id, attachment_id, ro)
    if result is None:
        raise HTTPException(404, _tr('attachment_missing'))
    return result


@router.get('/card/attachments/zip')
def card_attachments_zip_endpoint(board: str, task_id: str):
    try:
        result = pilotage_queue.attachments_zip(board, task_id, ro)
    except pilotage_queue.AttachmentsTooLarge:
        raise HTTPException(413, _tr('attachments_too_large'))
    if result is None:
        raise HTTPException(404, _tr('attachment_missing'))
    return result


SEARCH_LIMIT = 20
CARD_NUMBER = re.compile(r'(?:t_)?([0-9a-f]{4,})')


@router.get('/search')
def search(q: Annotated[str, Query(max_length=120)] = ''):
    """Quick search (Cmd/Ctrl+Alt+K palette): projects by name or slug, cards of every board by
    title words or by number (t_…, or its hex part). Reads only ids, titles, status and the
    fields that map a card to its project, never a card's body or comments. At most 20 results:
    projects first, then cards (exact number, number prefix, title start, title words), open
    cards before done ones, most recent first."""
    words = norm(q).split()
    number = CARD_NUMBER.fullmatch(q.strip().lower())
    if not words:
        return {'results': []}
    path = projects_db.projects_db_path()
    projects = []
    if path.exists():
        with closing(ro(path)) as conn:
            projects = visible_projects(conn)
    out = []
    for p in projects:
        names = norm(p.name) + ' ' + norm(p.slug)
        if all(w in names for w in words):
            out.append((0 if norm(p.name).startswith(words[0]) else 1, 0, {'kind': 'project', 'slug': p.slug, 'name': p.name}))
    for board in kb.list_boards(include_archived=False):
        slug = board['slug']
        path = kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            rows = conn.execute("SELECT id, title, status, project_id, tenant, created_at, started_at, completed_at FROM tasks WHERE status != 'archived'").fetchall()
        for r in rows:
            tid = r['id'].lower()
            if number and tid == 't_' + number.group(1):
                rank = 2
            elif number and tid.startswith('t_' + number.group(1)):
                rank = 3
            else:
                title = norm(r['title'])
                if not all(w in title for w in words):
                    continue
                rank = 4 if title.startswith(words[0]) or (' ' + words[0]) in title else 5
            card = SimpleNamespace(project_id=r['project_id'], tenant=r['tenant'], title=r['title'])
            project = mapping(card, slug, projects)
            out.append((rank + (r['status'] == 'done') * 0.5, -max(r['completed_at'] or 0, r['started_at'] or 0, r['created_at'] or 0),
                        {'kind': 'card', 'board': slug, 'board_name': board.get('name') or slug, 'task_id': r['id'], 'title': r['title'], 'status': r['status'],
                         'project': {'slug': project.slug, 'name': project.name} if project else None}))
    out.sort(key=lambda x: (x[0], x[1]))
    return {'results': [x[2] for x in out[:SEARCH_LIMIT]]}


@router.get('/projects')
def project_picker():
    path = projects_db.projects_db_path()
    if not path.exists():
        return {'projects': []}
    with closing(ro(path)) as conn:
        projects = visible_projects(conn)
    return {'projects': sorted(({'slug': p.slug, 'name': p.name} for p in projects), key=lambda p: norm(p['name']))}


@router.get('/overview')
def overview(done_days: Annotated[int, Query(ge=1, le=365)] = 7, since: Annotated[int, Query(ge=0)] = 0):
    now = int(time.time())
    last_visit = since  # `since` is reused below for each card's own date
    zone = local_zone()
    today = datetime.now(zone).date()
    yesterday_start = datetime.combine(today - timedelta(days=1), datetime.min.time(), tzinfo=zone).timestamp()
    path = projects_db.projects_db_path()
    if path.exists():
        with closing(ro(path)) as conn:
            projects = visible_projects(conn)
            aside = set_aside(today)
            logos = project_logos()
    else:
        projects, aside, logos = [], {}, {}
    milestones = safely(lambda: pilotage_release.read_all(release_dir()), {})
    releases = {p.slug: {'ready': (milestones[p.slug].get('pending') or {}).get('status') == 'ready'}
                for p in projects if milestones.get(p.slug, {}).get('stage') == 'testers'}
    groups = {p.id: [] for p in projects}
    aside_waiting = {}
    asks, triage, unassigned, loose, boards = [], [], [], [], {}
    counts = {'running': 0, 'review': 0, 'ready': 0}  # every board, using the queue's status counts
    for board in kb.list_boards(include_archived=False):
        slug = board['slug']
        boards[slug] = board.get('name') or slug
        path = kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            tasks = kb.list_tasks(conn, include_archived=False)
            for key in counts:
                counts[key] += sum(t.status == key for t in tasks)
            blocked, scheduled = event_map(conn, 'blocked'), event_map(conn, 'scheduled')
            done = [t.id for t in tasks if t.status == 'done']
            summaries = kb.latest_summaries(conn, done)
            profiles = {}
            for r in conn.execute("SELECT task_id, profile FROM task_runs WHERE profile IS NOT NULL"):
                profiles.setdefault(r['task_id'], set()).add(r['profile'])
        for t in tasks:
            p = mapping(t, slug, projects)
            item = {'task': t, 'board': slug, 'summary': summaries.get(t.id), 'profiles': profiles.get(t.id, set()),
                    'blocked_at': blocked.get(t.id, ('', t.created_at or 0))[1] or 0,
                    'reason': block_reason(blocked.get(t.id, ('',))[0])}
            if p:
                groups[p.id].append(item)
            elif t.status in OPEN:
                unassigned.append({'board': slug, 'task_id': t.id, 'title': readable(t.title), 'status': t.status})
            elif t.status == 'done':
                loose.append(item)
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
            match = PARKED_REASON.fullmatch(reason)
            parked = False
            if t.status == 'scheduled' and match:
                try:
                    parked = datetime.strptime(next(g for g in match.groups() if g), '%Y-%m-%d').date() <= today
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
                'en_cours':[card(i) for i in items if i['task'].status == 'running'],
                'review':[card(i) for i in items if i['task'].status == 'review'],
                'ensuite':[card(i) for i in ordered if i['task'].status in ('todo','ready')][:3],
                'attend':[{**card(i), 'me':is_me(i['task']), **({'reason': i['reason']} if not is_me(i['task']) and i['reason'] else {})} for i in items if i['task'].status == 'blocked'], 'frise':frise(completed, yesterday_start),
                'counts':state_counts(items, now - done_days*86400)}))
        elif last_activity >= now - 30*86400:
            others.append((last_activity, {'id':p.id, 'slug':p.slug, 'name':p.name, 'text':latest['text'] if latest else '', 'at':latest['at'] if latest else last_activity, 'status':status}))
        else:
            continue
        if last_visit:
            (big if big and big[-1][1]['id'] == p.id else others)[-1][1]['changes'] = changes(items, last_visit)
    big.sort(key=lambda pair: ({'toi':0,'avance':1,'rien':2}[pair[1]['status']], -pair[0]))
    others.sort(key=lambda pair: -pair[0])
    return {'generated_at':now, 'version':deployed_version(), 'done_days':done_days, 'counts':counts, 'a_toi':asks, 'a_trier':triage, 'projets':[p for _,p in big], 'autres':[p for _,p in others], 'hors_projet':unassigned, 'hors_projet_frise':frise(loose, yesterday_start), 'releases':releases, 'boards':boards, 'profiles':list_profile_names(),
            'projects':sorted(({'id':p.id, 'slug':p.slug, 'name':p.name, 'path':primary_folder(p), 'logo':logos.get(p.id, {}).get('v')} for p in projects), key=lambda p: norm(p['name'])),
            'de_cote':sorted(({'slug':p.slug, 'name':p.name, 'until':aside[p.id]['until'], 'since':aside[p.id]['since'], 'attend':aside_waiting.get(p.id, 0)}
                              for p in projects if p.id in aside), key=lambda p: norm(p['name']))}


# Delivery metrics (docs/pilotage.md, « La bande des quatre chiffres »). Every rule is a
# constant here so another installation can redefine what a question, a try or an approval is.
QUESTION_TITLE = re.compile(r'^\s*(?:(?:Dire|Regarder|Valider|Essayer|[ÉE]couter|Tester|Choisir|D[ée]cider|R[ée]pondre|Say|Look at|Watch|Review|Validate|Try|Listen|Test|Choose|Decide|Answer)\b|Lancer «)', re.IGNORECASE)
TRY_TITLE = re.compile(r'quoi changer|what to change|^\s*(?:Regarder|Essayer|[ÉE]couter|Revoir|Lancer «|Faire d[ée]filer)\b.*\bdire\b', re.IGNORECASE)
APPROVAL = re.compile(r"^\W*(?:oui|ok|okay|d'accord|nickel|c'est nickel|parfait|top|super|go|valid[ée]e?|je valide|ça me va|c'est bon|on garde|yes|lgtm|approved|looks good)\b", re.IGNORECASE)
RESERVE = re.compile(r'\b(?:mais|par contre|sauf|cependant|sauf que|en revanche|à part|but|except|however)\b', re.IGNORECASE)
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
    """Owner-wait spans, excluding dependency, transient and capability blocks.
    Cards created blocked are included; end is None while still waiting."""
    spans, open_ = [], {}
    for r in conn.execute(f"SELECT task_id, kind, payload, created_at FROM task_events WHERE kind IN ('blocked',{','.join('?' * len(HUMAN_BLOCK_END))}) ORDER BY id",
                          HUMAN_BLOCK_END):
        tid = r['task_id']
        if r['kind'] == 'blocked':
            try:
                kind = (json.loads(r['payload'] or '{}') or {}).get('kind')
            except (ValueError, TypeError, AttributeError):
                kind = None
            if tid not in open_ and kind not in NOT_ON_OWNER:
                open_[tid] = r['created_at']
        elif tid in open_:
            spans.append((tid, open_.pop(tid), r['created_at']))
    return spans + [(tid, start, None) for tid, start in open_.items()]


def metric_facts(now, since=None):
    """One fact per delivery, wait and try, with its time, project and board."""
    path = projects_db.projects_db_path()
    projects = []
    if path.exists():
        with closing(ro(path)) as conn:
            projects = visible_projects(conn)
    facts = {'deliveries': [], 'waits': [], 'tries': []}
    authors = owner_authors()
    if since is None:
        since = now - (CURVE_DAYS + max(METRIC_DAYS)) * 86400
    for board in kb.list_boards(include_archived=False):
        slug = board['slug']
        path = kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            # A finished card stays a delivery once archived; one archived unfinished is not.
            tasks = {t.id: t for t in kb.list_tasks(conn, include_archived=True) if t.status != 'archived' or t.completed_at}
            created_blocked = {r['task_id'] for r in conn.execute("SELECT task_id FROM task_events WHERE kind='blocked' AND payload LIKE '%\"initial_status\"%'")}
            waits = human_waits(conn)
            waited = {tid for tid, _, _ in waits}
            children = {r['parent_id'] for r in conn.execute('SELECT parent_id FROM task_links')}
            answers, commented = {}, set()
            for r in conn.execute('SELECT task_id, author, body, created_at FROM task_comments'):
                if r['author'].strip().lower() in authors:
                    commented.add(r['task_id'])
                    if r['created_at'] >= since - 30 * 86400:
                        answers.setdefault(r['task_id'], []).append(r['body'])
        for t in tasks.values():
            if t.status not in ('done', 'archived') or not t.completed_at or t.completed_at < since:
                continue
            p = mapping(t, slug, projects)
            base = {'at': t.completed_at, 'project': p, 'board': slug, 'task_id': t.id}
            if not question_card(t, created_blocked):
                facts['deliveries'].append(dict(base, lead=t.completed_at - (t.created_at or t.completed_at),
                                                alone=t.id not in waited and t.id not in commented))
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
    """The four figures over [start, end): deliveries, median idea→delivery and wait (hours), rework share,
    plus the share of deliveries made without the owner."""
    pick = lambda key: [f for f in facts[key] if start <= f['at'] < end]
    deliveries, waits, tries = pick('deliveries'), pick('waits'), pick('tries')
    hours = lambda v: None if v is None else round(v / 3600, 1)
    without_owner = sum(f['alone'] for f in deliveries)
    without_owner_pct = round(100 * without_owner / len(deliveries), 1) if deliveries else None
    return {'livraisons': len(deliveries),
            'idee_livraison_h': hours(median([f['lead'] for f in deliveries])),
            'attente_h': hours(median([f['wait'] for f in waits])),
            'reprise': round(sum(f['rework'] for f in tries) / len(tries), 2) if tries else None,
            'essais': len(tries), 'reprises': sum(f['rework'] for f in tries), 'attentes': len(waits),
            # « Tickets livrés sans toi »: deliveries never blocked on the owner nor commented by him.
            'without_owner': without_owner, 'without_owner_pct': without_owner_pct,
            'sans_toi': without_owner, 'sans_toi_pct': without_owner_pct}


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


@router.get('/indicators')
def indicators(days: Annotated[int, Query(ge=1, le=30)] = 7, start_date: str | None = None, end_date: str | None = None):
    if start_date is not None or end_date is not None:
        try:
            if not start_date or not end_date or not all(re.fullmatch(r'\d{4}-\d{2}-\d{2}', v) for v in (start_date, end_date)):
                raise ValueError()
            first, last = (datetime.strptime(v, '%Y-%m-%d').date() for v in (start_date, end_date))
            span = (last - first).days + 1
            if first > last or last > datetime.now(local_zone()).date() or span > 3660:
                raise ValueError()
            # Calculation reads the preceding period and two chart lookback days.
            first - timedelta(days=max(span, 2))
        except (ValueError, OverflowError):
            raise HTTPException(status_code=422, detail='Invalid date range')
    return pilotage_indicators.read(sys.modules[__name__], days, start_date, end_date)


def history_items(projects, selected=None):
    """Read deliveries from every active board, including parked projects and cards with no project.
    `selected`: project ids to keep (None keeps every delivery)."""
    items = []
    for board in kb.list_boards(include_archived=False):
        slug_ = board['slug']
        path = kb.kanban_home() / 'kanban.db' if slug_ == 'default' else kb.board_dir(slug_) / 'kanban.db'
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            done = [(t, mapping(t, slug_, projects)) for t in kb.list_tasks(conn, include_archived=False)
                    if t.status == 'done' and t.completed_at]
            if selected is not None:
                done = [(t, p) for t, p in done if p and p.id in selected]
            summaries = kb.latest_summaries(conn, [t.id for t, _ in done])
            profiles = {}
            for r in conn.execute("SELECT task_id, profile FROM task_runs WHERE profile IS NOT NULL"):
                profiles.setdefault(r['task_id'], set()).add(r['profile'])
        items += [{'task': t, 'board': slug_, 'summary': summaries.get(t.id), 'profiles': profiles.get(t.id, set()),
                   'project': {'slug': p.slug, 'name': p.name} if p else {'slug': '', 'name': _tr('no_project')}} for t, p in done]
    return items


@router.get('/history')
def history(day: Annotated[str, Query(pattern=r'^(\d{4}-\d{2}-\d{2})?$')] = '', project: str = ''):
    """One day of deliveries (default: the latest day with any), plus the nearest earlier and
    later days that have deliveries, for the panel's ← → arrows.
    `project`: one slug or several, comma-separated (the panel's project picker)."""
    projects = native_projects()
    by_slug = {p.slug: p for p in projects}
    slugs = [s.strip() for s in project.split(',') if s.strip()]
    if any(s not in by_slug for s in slugs):
        raise HTTPException(404, _tr('project_missing'))
    selected = {by_slug[s].id for s in slugs} if slugs else None
    days = frise(history_items(projects, selected))   # newest first
    known = [d['day'] for d in days]
    day = day or (known[0] if known else datetime.now(local_zone()).date().isoformat())
    shown = next((d for d in days if d['day'] == day), {'day': day, 'items': [], 'who': []})
    return {**shown, 'previous': next((d for d in known if d < day), None),
            'next': next((d for d in reversed(known) if d > day), None)}


# Pilotage-owned project state never modifies the native projects database.
def project_state():
    try:
        value = json.loads(pilotage_lock.read_text(state_dir() / 'projects.json'))
        return value if isinstance(value, dict) else {}
    except FileNotFoundError:
        return {}


def update_project_state(project_id, key, value):
    directory = state_dir()
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    fd = os.open(directory / 'projects.lock', os.O_CREAT | os.O_RDWR, 0o600)
    with os.fdopen(fd, 'a+') as lock_file, pilotage_lock.locked(lock_file):
        state = project_state()
        entry = state.setdefault(project_id, {})
        if value is None:
            entry.pop(key, None)
            if not entry:
                state.pop(project_id, None)
        else:
            entry[key] = value
        fd, tmp = tempfile.mkstemp(prefix='.projects-', dir=directory)
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as out:
                json.dump(state, out, ensure_ascii=False)
                out.flush()
                os.fsync(out.fileno())
            pilotage_lock.replace(tmp, directory / 'projects.json')
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)


def project_logos():
    out = {}
    for project_id, entry in project_state().items():
        value = entry.get('logo') if isinstance(entry, dict) else None
        if isinstance(value, dict) and re.fullmatch(r'[0-9a-f]{12}', value.get('v', '')) and isinstance(value.get('src'), str) and value['src'].startswith('data:image/'):
            out[project_id] = {'v': value['v'], 'src': value['src']}
    return out


@router.get('/logos')
def logos():
    path = projects_db.projects_db_path()
    if not path.exists():
        return {'logos': {}}
    with closing(ro(path)) as conn:
        images = project_logos()
        projects = visible_projects(conn)
        return {'logos': {p.slug: images[p.id] for p in projects if p.id in images}}


def set_aside(today):
    out = {}
    for project_id, entry in project_state().items():
        v = entry.get('aside') if isinstance(entry, dict) else None
        if isinstance(v, dict) and (not v.get('until') or v['until'] > today.isoformat()):
            out[project_id] = {'until': v.get('until'), 'since': v.get('since')}
    return out


class SetAside(BaseModel):
    months: Literal[1, 3] | None = None


@router.post('/projects/{slug}/de-cote')
def put_aside(slug: str, b: SetAside):
    until = (datetime.now(local_zone()).date() + timedelta(days=30 if b.months == 1 else 91)).isoformat() if b.months else None
    p = project_ro(slug)
    update_project_state(p.id, 'aside', {'until': until, 'since': int(time.time())})
    return {'ok': True, 'slug': p.slug, 'until': until}


@router.post('/projects/{slug}/reprendre')
def take_back(slug: str):
    p = project_ro(slug)
    update_project_state(p.id, 'aside', None)
    return {'ok': True, 'slug': p.slug}


def project_ro(slug):
    path = projects_db.projects_db_path()
    project = None
    if path.exists():
        with closing(ro(path)) as conn:
            project = visible_project(conn, slug)
    if not project or project.archived:
        raise HTTPException(404, _tr('project_missing'))
    return project


def readme_text(folder):
    if not folder:
        return None
    text = git_show(folder, 'README.md')
    if text is None:
        try:
            text = (Path(folder) / 'README.md').read_text(encoding='utf-8')
        except (OSError, UnicodeDecodeError):
            return None
    return text


def project_board(project):
    """The board a new card goes to: the project's own board, else the requests board of the settings."""
    return project.board_slug or config()['requests']['board']


@router.get('/projects/{slug}')
def project_detail(slug: str):
    p = project_ro(slug)
    return {'slug': p.slug, 'name': p.name, 'objective': project_goal(readme_text(primary_folder(p)))}


# Milestones: what waits on the default branch reaches `stable` only when the owner publishes it.
_release_start = RLock()  # a second Publish click waits until the first one says « publishing »
_release_refresh_lock = RLock()
_release_refresh = {}


def release_dir():
    return pilotage_config.data_dir()


def release_refused(exc):
    return HTTPException(409, pilotage_release.message(exc.key, config()['language'], **exc.params))


def notes_language(state):
    """Language of the changelog written for testers: the project's choice, else the settings."""
    return state.get('language') or config()['language']


def release_view(slug, folder, deliverable=None, *, remote=False, refresh=True):
    state = pilotage_release.read(release_dir(), slug, deliverable)
    if state['stage'] != 'testers':
        return {'stage': 'building'}
    pending, history, last = state.get('pending'), state['history'], state.get('last') or {}
    view = {'stage': 'testers', 'language': notes_language(state), 'error': None, 'branch': None, 'main': None, 'stable': None, 'news': False, 'unpublished': [], 'pending': None,
            'previous': history[-2]['version'] if len(history) > 1 else None,
            'history': [{k: item.get(k) for k in ('version', 'sha', 'changelog', 'at')} for item in history[-5:]],
            'published': {k: history[-1][k] for k in ('version', 'changelog', 'at')} if last.get('kind') == 'published' else None,
            'back': {'from': last['from'], 'to': last['to']} if last.get('kind') == 'back' else None}
    if pending:
        steps = pending.get('steps') or {}
        view['pending'] = {**{k: pending.get(k) for k in ('status', 'sha', 'version', 'changelog', 'card', 'detail', 'remark')},
                           'language': pending.get('language') or config()['language'], 'tries': pending.get('tries') or [],
                           'steps': [{'key': k, 'state': steps.get(k, 'waiting')} for k in pilotage_release.steps(state)],
                           'error': pilotage_release.message(pending['error'], config()['language'], **(pending.get('error_args') or {})) if pending.get('error') else None}
    returning = state.get('returning')
    busy = bool(returning or (pending and pending['status'] == 'publishing'))
    view['returning'] = ({'version': returning['version'], 'steps': [{'key': k, 'state': returning.get('steps', {}).get(k, 'waiting')}
                         for k in (('deploy', 'online') if returning.get('again') else ('deploy', 'online', 'stable'))]} if returning else None)
    view['back_error'] = ({'to': last['to'], 'error': pilotage_release.message(last['error'], config()['language'], **(last.get('error_args') or {})),
                           'detail': last.get('detail')} if last.get('kind') == 'back_failed' else None)
    site = state.get('site')
    view['site'] = {**site, 'current': history[-1]['version'] if history else None, 'online': None, 'drift': False} if site is not None else None
    remote_url = None
    try:
        branch, sha, stable = pilotage_release.fetch(folder, online=remote and not busy, deliverable=deliverable)
        remote_url = pilotage_release.git(folder, 'remote', 'get-url', 'origin', check=False)
        main_url, stable_url = pilotage_release.commit_links(folder, sha, stable)
        base = pilotage_release.released(state, stable)
        view['unpublished'] = pilotage_release.unpublished(folder, stable, sha, deliverable)
        view['unpublished_tickets'] = pilotage_release.unpublished_tickets(folder, stable, sha, slug, deliverable)
        view.update(branch=branch, main=pilotage_release.version_at(folder, sha, deliverable) or sha[:7], main_sha=sha, main_url=main_url, stable_url=stable_url,
                    news=not base or pilotage_release.tree(folder, sha) != pilotage_release.tree(folder, base))
        if stable or (history and stable == state.get('stable_commit')):
            view['stable'] = (history[-1]['version'] if history and stable == state.get('stable_commit')
                              else pilotage_release.version_at(folder, stable, deliverable) or stable[:7])
        if pending and pending['status'] == 'ready' and remote and not busy:
            view['pending']['targets'] = pilotage_release.targets(folder, state, stable, deliverable)
        if site is not None and remote and not busy:
            online = pilotage_release.online(site['url'], folder)
            view['site']['drift'] = online != (history[-1]['sha'] if history else None)
            if online:
                entries = history + ([pending] if pending else [])
                label = next((entry['version'] for entry in reversed(entries) if entry.get('sha') == online), None)
                view['site']['online'] = label or pilotage_release.version_at(folder, online, deliverable) or online[:7]
    except (pilotage_release.ReleaseError, OSError, ValueError, subprocess.SubprocessError) as exc:
        view['error'] = pilotage_release.message(getattr(exc, 'key', 'unreachable'), config()['language'], **getattr(exc, 'params', {}))
    if not remote and not busy:
        key = (str(release_dir()), slug, str(folder), deliverable)
        fingerprint = (json.dumps(state, sort_keys=True), remote_url, view.get('main_sha'), stable if not view['error'] else None)
        with _release_refresh_lock:
            entry = _release_refresh.get(key)
            if not entry:
                entry = {'fingerprint': fingerprint, 'result': None, 'at': 0, 'running': False}
                _release_refresh[key] = entry
            elif entry['fingerprint'] != fingerprint:
                entry.update(fingerprint=fingerprint, result=None, at=0)
            if refresh and not entry['running'] and time.monotonic() - entry['at'] > 10:
                entry['running'] = True
                def refresh_remote():
                    try:
                        result = release_view(slug, folder, deliverable, remote=True)
                        current = pilotage_release.read(release_dir(), slug, deliverable)
                        with _release_refresh_lock:
                            if _release_refresh.get(key) is entry and entry['fingerprint'] == fingerprint and json.dumps(current, sort_keys=True) == fingerprint[0]:
                                entry.update(result=result, at=time.monotonic())
                    finally:
                        with _release_refresh_lock:
                            entry['running'] = False
                Thread(target=refresh_remote, daemon=True).start()
            cached = entry['result']
            if cached and cached.get('error'):
                view['error'] = cached['error']
            elif cached and cached.get('main_sha') == view.get('main_sha'):
                view = cached.copy()
            view['remote_verified'] = bool(cached and not cached.get('error') and not view.get('error') and cached.get('main_sha') == view.get('main_sha'))
            view['refreshing'] = entry['running']
    return view


def release_card(p, state, sha, branch, stable, number, remark=None, deliverable=None):
    """The card asking an agent to write the milestone; `number` grows with every card of the project."""
    require_card_project(p)
    folder, profile = primary_folder(p), pilotage_config.profile_name(get_hermes_home())
    base = pilotage_release.released(state, stable)
    values = {'folder': folder, 'sha': sha[:12], 'branch': branch, 'slug': p.slug, 'profile': profile,
              'base': base[:12] if base else '', 'range': f'{base[:12]}..{sha[:12]}' if base else f'-30 {sha[:12]}'}
    parts = [_tr('release_card_body', log_language=_tr('release_language_' + notes_language(state)), **values)]
    if base:
        parts.append(_tr('release_card_base', **values))
    if state.get('site') is not None:
        parts.append(_tr('release_card_site', preview_url=state['site']['preview_url']))
    if remark:
        quote = lambda text: '\n'.join('> ' + s for s in text.splitlines())
        parts.append(_tr('release_card_revise', owner=config()['owner']['name'], remark=quote(remark),
                         changelog=quote(state['pending']['changelog']), branch=branch))
    if deliverable is not None:
        parts.append('Deliverable: `' + deliverable + '`. Add `--deliverable ' + deliverable + '` to the draft command.')
    board, assignee = project_board(p), config()['requests']['assignee']
    worktree = workspace_path(p, 'milestone')  # the agent may have to commit: a Git card, like any project card
    with kbc.connect_closing(board=board) as conn:
        tid = kb.create_task(conn, title=_tr('release_card_title', name=p.name), body='\n\n'.join(parts), assignee=assignee,
                             triage=not assignee, created_by=config()['owner']['name'],
                             workspace_kind='worktree' if worktree else None, workspace_path=worktree,
                             board=board, project_id=p.id, idempotency_key=f'pilotage-release:{p.slug}:{deliverable + ":" if deliverable else ""}{sha}:{number}'
                             # Boards are shared, milestone drafts may not be: never adopt another profile's card.
                             + ('' if profile == 'default' else f':{profile}'))
    return {'board': board, 'task_id': tid}


class ReleaseStage(BaseModel):
    stage: Literal['building', 'testers']
    restore: bool = False


class ReleaseLanguage(BaseModel):
    language: Literal['fr', 'en', 'de']


class ReleasePublish(BaseModel):
    sha: str
    changelog: str = Field(max_length=20000)
    target_sha: str | None = None
    target_version: str | None = None


class ReleaseRevise(BaseModel):
    sha: str
    remark: str = Field(max_length=5000)


class ReleaseBack(BaseModel):
    version: str
    again: bool = False


@router.get('/projects/{slug}/release/deliverables')
def release_deliverables(slug: str):
    folder = primary_folder(project_ro(slug))
    try:  # every project page asks this, in the building stage too: only what the last fetch left, no network
        _, sha, _ = pilotage_release.fetch(folder, online=False)
    except pilotage_release.ReleaseError:
        return {'deliverables': []}
    try:
        entries = pilotage_release.release_config(folder, sha).get('deliverables', {})
        if not isinstance(entries, dict):
            raise ValueError('invalid deliverables')  # noqa: TRY004 (caught below)
        for name, value in entries.items():
            pilotage_release.scope('', name)
            if not isinstance(value, dict):
                raise ValueError('invalid deliverable')  # noqa: TRY004 (caught below)
        return {'deliverables': list(entries)}
    except (pilotage_release.ReleaseError, OSError, ValueError, subprocess.SubprocessError) as exc:
        raise HTTPException(409, str(exc)) from None


@router.get('/projects/{slug}/release')
def release_read(slug: str, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    return release_view(slug, primary_folder(project_ro(slug)), deliverable)


@router.post('/projects/{slug}/release/stage')
def release_stage(slug: str, b: ReleaseStage, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    folder = primary_folder(project_ro(slug))
    try:
        pilotage_release.set_stage(release_dir(), slug, b.stage, folder, b.restore, deliverable)
    except pilotage_release.ReleaseError as exc:
        raise release_refused(exc)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None
    return release_view(slug, folder, deliverable)


@router.post('/projects/{slug}/release/language')
def release_language(slug: str, b: ReleaseLanguage, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    folder = primary_folder(project_ro(slug))
    pilotage_release.update(release_dir(), slug, lambda s: s.update(language=b.language), deliverable)
    return release_view(slug, folder, deliverable)


@router.post('/projects/{slug}/release/prepare')
def release_prepare(slug: str, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    p = project_ro(slug)
    folder, directory = primary_folder(p), release_dir()
    state = pilotage_release.read(directory, slug, deliverable)
    if state['stage'] != 'testers':
        raise HTTPException(409, _tr('release_building'))
    if not state.get('pending'):
        try:
            with pilotage_release.project_lock(directory, slug, deliverable):
                state = pilotage_release.read(directory, slug, deliverable)
                if state['stage'] == 'testers' and not state.get('pending'):
                    branch, sha, stable = pilotage_release.fetch(folder, deliverable=deliverable)
                    base = pilotage_release.released(state, stable)
                    if base and pilotage_release.tree(folder, sha) == pilotage_release.tree(folder, base):
                        raise HTTPException(409, _tr('release_nothing_new'))
                    number = state.get('round', 0) + 1
                    pending = {'status': 'drafting', 'sha': sha, 'version': pilotage_release.version_at(folder, sha, deliverable),
                               'changelog': '', 'tries': [], 'remark': None, 'language': notes_language(state),
                               'card': release_card(p, state, sha, branch, stable, number, deliverable=deliverable)}
                    pilotage_release.update(pilotage_release.scope(directory, deliverable), slug, lambda s: s.update(folder=folder, round=number, pending=pending))
        except pilotage_release.ReleaseError as exc:
            raise release_refused(exc)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from None
    return release_view(slug, folder, deliverable)


@router.post('/projects/{slug}/release/revise')
def release_revise(slug: str, b: ReleaseRevise, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    remark = b.remark.strip()
    if not remark:
        raise HTTPException(400, _tr('release_remark_empty'))
    p = project_ro(slug)
    folder, directory = primary_folder(p), release_dir()
    try:
        with pilotage_release.project_lock(directory, slug, deliverable):
            state = pilotage_release.read(directory, slug, deliverable)
            pending = state.get('pending')
            if state['stage'] != 'testers' or not pending or pending['sha'] != b.sha:
                raise HTTPException(409, _tr('release_changed'))
            branch, _, stable = pilotage_release.fetch(folder, deliverable=deliverable)
            number = state.get('round', 0) + 1
            card = release_card(p, state, pending['sha'], branch, stable, number, remark, deliverable)
            def change(s):
                s.update(folder=folder, round=number)
                s['pending'].update(status='drafting', remark=remark, card=card, language=notes_language(state), steps={}, error=None, error_args={}, detail=None)
            pilotage_release.update(pilotage_release.scope(directory, deliverable), slug, change)
    except pilotage_release.ReleaseError as exc:
        raise release_refused(exc)
    return release_view(slug, folder, deliverable)


@router.post('/projects/{slug}/release/cancel')
def release_cancel(slug: str, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    folder, directory = primary_folder(project_ro(slug)), release_dir()
    try:
        with pilotage_release.project_lock(directory, slug, deliverable):
            card = (pilotage_release.read(directory, slug, deliverable).get('pending') or {}).get('card')
            if card and card['board'] in {x['slug'] for x in kb.list_boards(include_archived=False)}:
                with kbc.connect_closing(board=card['board']) as conn:
                    task = kb.get_task(conn, card['task_id'])
                    if task and task.status != 'running':
                        kb.archive_task(conn, task.id)
            pilotage_release.update(pilotage_release.scope(directory, deliverable), slug, lambda s: s.update(pending=None))
    except pilotage_release.ReleaseError as exc:
        raise release_refused(exc)
    return release_view(slug, folder, deliverable)


@router.post('/projects/{slug}/release/publish')
def release_publish(slug: str, b: ReleasePublish, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    folder, directory = primary_folder(project_ro(slug)), release_dir()
    if not b.changelog.strip():
        raise HTTPException(400, _tr('release_empty_changelog'))
    with _release_start:
        held = pilotage_release.project_lock(directory, slug, deliverable)
        try:
            held.__enter__()
        except pilotage_release.ReleaseError as exc:
            if (pilotage_release.read(directory, slug, deliverable).get('pending') or {}).get('status') == 'publishing':
                return release_view(slug, folder, deliverable, refresh=False)
            raise release_refused(exc)

        def run():
            try:
                pilotage_release.publish(directory, slug, deliverable)
            finally:
                held.__exit__(None, None, None)

        started = False
        try:
            state = pilotage_release.read(directory, slug, deliverable)
            pending = state.get('pending')
            # Under our lock a « publishing » left on disk belongs to a dead run.
            if state['stage'] != 'testers' or not pending or pending['sha'] != b.sha or pending['status'] == 'drafting':
                raise HTTPException(409, _tr('release_changed'))

            target = None
            if b.target_sha is not None or b.target_version is not None:
                try:
                    _, _, stable = pilotage_release.fetch(folder, deliverable=deliverable)
                    target = next((t for t in pilotage_release.targets(folder, state, stable, deliverable)
                                   if t['sha'] == b.target_sha and t['version'] == b.target_version), None)
                except (pilotage_release.ReleaseError, OSError, ValueError, subprocess.SubprocessError):
                    raise HTTPException(409, _tr('release_changed')) from None
                if not target:
                    raise HTTPException(409, _tr('release_changed'))

            def start(s):
                s['folder'] = folder
                if target:
                    s['pending'].update(sha=target['sha'], version=target['version'], tries=[], existing_tag=True)
                s['pending'].update(changelog=b.changelog, status='publishing', steps={}, error=None, error_args={}, detail=None)

            pilotage_release.update(pilotage_release.scope(directory, deliverable), slug, start)
            Thread(target=run, daemon=True).start()
            started = True
        finally:
            if not started:
                held.__exit__(None, None, None)
    return release_view(slug, folder, deliverable, refresh=False)


@router.post('/projects/{slug}/release/back')
def release_back(slug: str, b: ReleaseBack, deliverable: str | None = Query(default=None, pattern=r'^[a-z0-9][a-z0-9_-]{0,63}$')):
    folder, directory = primary_folder(project_ro(slug)), release_dir()
    state = pilotage_release.read(directory, slug, deliverable)
    if state.get('site') is None:
        try:
            pilotage_release.back(directory, slug, b.version, b.again, deliverable=deliverable)
        except pilotage_release.ReleaseError as exc:
            raise release_refused(exc)
        return release_view(slug, folder, deliverable)
    with _release_start:
        held = pilotage_release.project_lock(directory, slug, deliverable)
        try:
            held.__enter__()
        except pilotage_release.ReleaseError as exc:
            if pilotage_release.read(directory, slug, deliverable).get('returning'):
                return release_view(slug, folder, deliverable)
            raise release_refused(exc)
        started = False
        try:
            state = pilotage_release.read(directory, slug, deliverable)
            history = state['history']
            if state['stage'] != 'testers':
                raise release_refused(pilotage_release.ReleaseError('building'))
            eligible = history[-1:] if b.again else history[-5:-1]
            matches = [item for item in eligible if item['version'] == b.version]
            if len(matches) != 1 or (not b.again and history[-1]['version'] == b.version):
                return release_view(slug, folder, deliverable, refresh=False)
            target = matches[0]
            pilotage_release.update(pilotage_release.scope(directory, deliverable), slug, lambda s: s.update(returning={'version': b.version, 'sha': target['sha'], 'again': b.again, 'steps': {}}))
            def run():
                try:
                    pilotage_release.back(directory, slug, b.version, b.again, locked=True, deliverable=deliverable)
                except (OSError, ValueError) as exc:
                    failed = {'kind': 'back_failed', 'to': b.version, 'error': getattr(exc, 'key', 'unreachable'),
                              'error_args': getattr(exc, 'params', {}), 'detail': getattr(exc, 'detail', str(exc))}
                    pilotage_release.update(pilotage_release.scope(directory, deliverable), slug, lambda s: s.update(returning=None, last=failed))
                finally:
                    held.__exit__(None, None, None)
            Thread(target=run, daemon=True).start()
            started = True
        finally:
            if not started:
                held.__exit__(None, None, None)
    return release_view(slug, folder, deliverable)


class NewCard(BaseModel):
    title: str = Field(max_length=200)
    text: str = Field(default='', max_length=20000)


@router.post('/projects/{slug}/card')
def new_card(slug: str, b: NewCard):
    """A triage card on the project's board, linked to the project. Nothing is assigned or started."""
    title, text = re.sub(r'\s+', ' ', b.title).strip(), b.text.strip()
    if not title:
        raise HTTPException(400, _tr('card_title_empty'))
    p = project_ro(slug)
    require_card_project(p)
    board = project_board(p)
    settings = config()['requests']
    folder = Path(primary_folder(p)) if primary_folder(p) else None
    repos = Path(settings['repos_root']).expanduser() if settings['repos_root'] else None
    repo = repo_name(folder, repos)
    worktree = (str(Path(settings['workspace_root']).expanduser() / repo / f"{norm(title).replace(' ', '-')[:40].strip('-') or 'carte'}-{secrets.token_hex(3)}")
                if repo and settings['workspace_root'] else None)
    key = 'pilotage-card:' + p.slug + ':' + hashlib.sha1((title + '\n' + text).encode()).hexdigest()[:16]
    with kbc.connect_closing(board=board) as conn:
        tid = kb.create_task(conn, title=title, body=text or None, created_by=config()['owner']['name'], triage=True,
                             workspace_kind='worktree' if worktree else 'scratch', workspace_path=worktree,
                             board=board, project_id=p.id, idempotency_key=key)
    return {'ok': True, 'board': board, 'task_id': tid}


class TaskBody(BaseModel):
    board: str
    task_id: str

class CardMove(TaskBody):
    status: str


class CardEdit(TaskBody):
    body: str | None = None
    model_override: str | None = None
    provider_override: str | None = None
    reasoning_effort: str | None = None


class CardComment(TaskBody):
    text: str
    requeue: bool = False


class CardAttachment(TaskBody):
    name: str = Field(max_length=200)
    type: str = 'application/octet-stream'
    data: str


def require_card(body):
    if pilotage_queue.card(body.board, body.task_id, ro, mapping, readable, _tr, owner_authors()) is None:
        raise HTTPException(404, _tr('card_missing'))


def native_update(body, fields):
    require_card(body)
    api = native_kanban()
    return api.update_task(body.task_id, api.UpdateTaskBody(**fields), board=body.board)


@router.post('/card/move')
def card_move(body: CardMove):
    return native_update(body, {'status': body.status})


@router.post('/card/edit')
def card_edit(body: CardEdit):
    fields = body.model_dump(exclude_unset=True, exclude={'board', 'task_id'})
    if not fields:
        raise HTTPException(400, 'No changes')
    if 'model_override' in fields and fields['model_override'] is None:
        fields['clear_model_override'] = True
    if 'reasoning_effort' in fields and fields['reasoning_effort'] is None:
        fields['clear_reasoning_effort'] = True
    return native_update(body, fields)


@router.post('/card/archive')
def card_archive(body: TaskBody):
    return native_update(body, {'status': 'archived'})


@router.post('/card/comment')
def card_comment(body: CardComment):
    require_card(body)
    if not body.text.strip():
        raise HTTPException(400, 'Comment is required')
    with kbc.connect_closing(board=body.board) as conn:
        task = kb.get_task(conn, body.task_id)
        if task is None:
            raise HTTPException(404, _tr('card_missing'))
        if body.requeue and task.status != 'running':
            raise HTTPException(409, _tr('action_unavailable'))
        kb.add_comment(conn, body.task_id, author=config()['owner']['name'], body=body.text.strip())
    if body.requeue:
        api = native_kanban()
        api.reclaim_task_endpoint(body.task_id, api.ReclaimBody(), board=body.board)
    return {'ok': True}


@router.post('/card/attach')
def card_attach(body: CardAttachment):
    require_card(body)
    maximum = native_kanban().KANBAN_ATTACHMENT_MAX_BYTES
    encoded = body.data.split(',', 1)[1] if body.data.startswith('data:') and ',' in body.data else body.data
    if len(encoded) > ((maximum + 2) // 3) * 4:
        raise HTTPException(400, _tr('image_large'))
    try:
        data = base64.b64decode(encoded, validate=True)
        kb._safe_attachment_name(body.name)
        if len(data) > maximum:
            raise ValueError('attachment too large')
        with kbc.connect_closing(board=body.board) as conn:
            attachment_id = kb.store_attachment_bytes(conn, body.task_id, body.name, data,
                content_type=body.type or 'application/octet-stream', uploaded_by=config()['owner']['name'],
                board=body.board, max_bytes=maximum)
    except (ValueError, binascii.Error) as exc:
        raise HTTPException(400, str(exc)) from exc
    return {'ok': True, 'id': attachment_id}


@router.get('/card/models')
def card_models():
    return native_kanban().model_options()


class ReplyImage(BaseModel):
    name: str = Field(max_length=200)
    type: str
    data: str

class Reply(TaskBody):
    text: str
    images: list[ReplyImage] = Field(default_factory=list, max_length=4)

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


def decode_images(images):
    """Check every image before any write: a bad one refuses the whole reply or request."""
    decoded = []
    for image in images:
        if image.type not in ('image/png', 'image/jpeg', 'image/gif', 'image/webp'):
            raise HTTPException(400, _tr('image_type'))
        encoded = image.data.split(',', 1)[1] if image.data.startswith('data:') and ',' in image.data else image.data
        if len(encoded) > ((10 * 1024 * 1024 + 2) // 3) * 4:
            raise HTTPException(400, _tr('image_large'))
        try:
            data = base64.b64decode(encoded, validate=True)
            kb._safe_attachment_name(image.name)
        except (ValueError, binascii.Error):
            raise HTTPException(400, _tr('image_data'))
        if len(data) > 10 * 1024 * 1024:
            raise HTTPException(400, _tr('image_large'))
        valid = {'image/png': data.startswith(b'\x89PNG'), 'image/jpeg': data.startswith(b'\xff\xd8\xff'),
                 'image/gif': data.startswith(b'GIF8'), 'image/webp': len(data) >= 12 and data[:4] == b'RIFF' and data[8:12] == b'WEBP'}
        if not valid[image.type]:
            raise HTTPException(400, _tr('image_data'))
        decoded.append((image, data))
    return decoded


class LogoBody(BaseModel):
    image: ReplyImage | None


@router.post('/projects/{slug}/logo')
def put_logo(slug: str, b: LogoBody):
    import hashlib
    p = project_ro(slug)
    value = None
    if b.image is not None:
        image, data = decode_images([b.image])[0]
        if len(data) > 256 * 1024:
            raise HTTPException(400, _tr('logo_large'))
        value = {'v': hashlib.sha256(data).hexdigest()[:12], 'src': 'data:' + image.type + ';base64,' + base64.b64encode(data).decode('ascii')}
    update_project_state(p.id, 'logo', value)
    return {'ok': True, 'slug': p.slug, 'logo': value['v'] if value else None}


def attach_images(conn, task_id, decoded, board):
    """Store checked images as the card's attachments; returns them (filename, stored_path)."""
    owner = config()['owner']['name']
    stored = []
    for image, data in decoded:
        attachment_id = kb.store_attachment_bytes(conn, task_id, image.name, data, content_type=image.type, uploaded_by=owner, board=board, max_bytes=10 * 1024 * 1024)
        attachment = kb.get_attachment(conn, attachment_id)
        if not attachment:
            raise RuntimeError('attachment missing after storage')
        stored.append(attachment)
    return stored


@router.post('/reply')
def reply(b: Reply):
    decoded = decode_images(b.images)
    def action(c,t):
        owner = config()['owner']['name']
        lines = [b.text.strip()] if b.text.strip() else []
        lines += [_tr('image_attached', name=a.filename, path=a.stored_path) for a in attach_images(c, t.id, decoded, b.board)]
        if lines:
            kb.add_comment(c,t.id,author=owner,body='\n'.join(lines))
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
        reason = _tr('park_until', date=date.isoformat()) if b.months else _tr('park_indefinitely')
        return kb.schedule_task(c,t.id,reason=reason)
    return perform(b, {'triage','blocked','todo','ready'}, action)




class Feedback(BaseModel):
    text: str
    project: str | None = None
    page: str | None = Field(None, max_length=500)
    images: list[ReplyImage] = Field(default_factory=list, max_length=4)


def repo_name(primary, repos):
    """The name under ``repos_root`` of the project's Git folder, symlinks included (drive -> driving_playground)."""
    if not primary or not repos or not (primary / '.git').exists():
        return None
    if primary.parent == repos:
        return primary.name
    try:
        return next((e.name for e in repos.iterdir() if e.is_symlink() and e.resolve() == primary.resolve()), None)
    except OSError:
        return None


def workspace_path(project, slug):
    settings = config()['requests']
    if not settings['workspace_root']:
        return None
    primary = Path(project.primary_path) if project and project.primary_path else None
    repos = Path(settings['repos_root']).expanduser() if settings['repos_root'] else None
    repo = repo_name(primary, repos) or settings['default_repo']
    if not repo:
        return None
    return str(Path(settings['workspace_root']).expanduser() / repo / f'{slug}-{secrets.token_hex(3)}')


def create_request_card(text, project=None, source=None, idempotency_key=None, images=()) -> str:
    """``images``: checked by :func:`decode_images`; stored as the card's attachments and named in its body."""
    text = text.strip()
    if not text:
        raise HTTPException(400, _tr('request_empty'))
    project_slug = project
    project = None
    if project_slug:
        path = projects_db.projects_db_path()
        if path.exists():
            with closing(ro(path)) as conn:
                project = visible_project(conn, project_slug)
        if not project or project.archived:
            raise HTTPException(400, _tr('project_unknown'))
        require_card_project(project)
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
        if images:
            # The body names each image with its path right after creation, before a worker reads it.
            stored = attach_images(conn, tid, images, board)
            lines = '\n'.join(_tr('request_image', name=a.filename, path=a.stored_path) for a in stored)
            kb.edit_task(conn, tid, body=f"{body}\n**{_tr('request_images')}**\n\n{lines}\n", board=board)
    return tid


class Recording(BaseModel):
    data: str
    type: str


@router.post('/transcribe', dependencies=[Depends(lambda: require_module('requests'))])
def transcribe(b: Recording):
    extensions = {'audio/webm': '.webm', 'audio/mp4': '.mp4', 'audio/ogg': '.ogg', 'audio/wav': '.wav', 'audio/mpeg': '.mp3'}
    ext = extensions.get(b.type.split(';', 1)[0].lower())
    if not ext:
        raise HTTPException(400, _tr('recording_type'))
    data = b.data.split(',', 1)[1] if b.data.startswith('data:') and ',' in b.data else b.data
    limit = 25 * 1024 * 1024
    if not data or len(data) > 4 * ((limit + 2) // 3):
        raise HTTPException(400, _tr('recording_data'))
    try:
        audio = base64.b64decode(data, validate=True)
    except (ValueError, binascii.Error):
        raise HTTPException(400, _tr('recording_data'))
    if not audio or len(audio) > limit:
        raise HTTPException(400, _tr('recording_data'))
    try:
        with tempfile.TemporaryDirectory() as directory:
            recording = Path(directory) / ('recording' + ext)
            recording.write_bytes(audio)
            command = config()['requests']['transcribe_command']
            if command:
                try:
                    completed = subprocess.run([*command, str(recording)], capture_output=True, encoding='utf-8', errors='replace', timeout=170, check=False)
                    if completed.returncode == 0:
                        return {'text': completed.stdout.strip()}
                    logging.getLogger(__name__).warning('Transcription command failed (exit %s): %s', completed.returncode, completed.stderr[-2000:])
                except (OSError, subprocess.TimeoutExpired) as exc:
                    logging.getLogger(__name__).warning('Transcription command failed: %s', exc)
            from speech.voice.mode import transcribe_recording
            result = transcribe_recording(str(recording))
        if not result.get('success'):
            raise RuntimeError(result.get('error') or '')
        return {'text': (result.get('transcript') or '').strip()}
    except Exception as exc:
        raise HTTPException(502, _tr('recording_failed', error=str(exc))) from exc


@router.post('/feedback', dependencies=[Depends(lambda: require_module('requests'))])
def feedback(b: Feedback):
    source = _tr('request_page', page=' '.join(b.page.split())) if b.page and b.page.strip() else None
    tid = create_request_card(b.text, project=b.project, source=source, images=decode_images(b.images))
    return {'ok': True, 'board': config()['requests']['board'], 'task_id': tid}


@router.post('/abandon')
def abandon(b: Abandon):
    if not b.reason.strip():
        raise HTTPException(400, _tr('reason_empty'))
    def action(c,t):
        kb.add_comment(c,t.id,author=config()['owner']['name'],body=_tr('abandon_comment', reason=b.reason.strip()))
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
            r = subprocess.run(['git', '-C', str(path), 'show', f'{ref}:{filename}'], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=20, check=False)
            if r.returncode == 0:
                return r.stdout
        except (OSError, subprocess.TimeoutExpired):
            return None
    return None


def objective_paragraphs(readme):
    """The README's ``## Objective``/``## Objectif`` section as cleaned paragraphs (list items apart)."""
    match = re.search(r'^## (?:Objective|Objectif)\s*$(.*?)(?=^## |\Z)', readme or '', re.MULTILINE | re.DOTALL)
    if not match:
        return []
    paras, cur = [], []
    for raw in match.group(1).splitlines():
        s = raw.strip()
        if s.startswith(('```', '#')):
            break
        item = re.match(r'^(?:[-*+]|\d+[.)])\s+', s)
        if (not s or item) and cur:
            paras.append(' '.join(cur)); cur = []
        if s:
            cur.append(s[item.end():] if item else s)
    if cur:
        paras.append(' '.join(cur))
    return [x for x in (readable(re.sub(r'\*\*|__', '', p)) for p in paras) if x]


def objective(readme):
    paras = objective_paragraphs(readme)
    return paras[0] if paras else None


def project_goal(readme):
    """What the project page shows: the measurable line (first paragraph with a figure) and the
    sentence above it when the section opens with a vision. No figure: target is None."""
    paras = objective_paragraphs(readme)
    if not paras:
        return None
    target = next((p for p in paras if re.search(r'\d', p)), None)
    return {'target': target, 'vision': paras[0] if paras[0] != target else None}


def launch_mode(readme):
    match = re.search(r'^## Lancement\s*$(.*?)(?=^## |\Z)', readme or '', re.MULTILINE | re.DOTALL)
    lines = [s.strip() for s in match.group(1).splitlines() if s.strip()] if match else []
    if not lines: return None
    first = lines[0]
    letter = re.search(r'\b(?:(?i:mode)\s*)?([ABC])\b', first)
    labels = {k: _tr('launch_mode_' + k) for k in 'ABC'}
    mode = letter.group(1) if letter else next((k for k in labels if any(norm(MESSAGES[lang]['launch_mode_' + k]) in norm(first) for lang in ('fr', 'en', 'de'))), None)
    return {'mode':mode, 'label':labels[mode], 'why':readable(first)} if mode else None


def cf_request(token, path, body=None):
    if not token:
        raise RuntimeError('jeton absent')
    req = urllib.request.Request(CF_API + path, data=json.dumps(body).encode() if body is not None else None,
        headers={'Authorization':'Bearer ' + token, 'Content-Type':'application/json', 'User-Agent':'hermes-pilotage'})
    with authenticated_open(req, timeout=5) as response:
        data = json.load(response)
    if data.get('success') is False or data.get('errors'):
        raise RuntimeError('Cloudflare indisponible')
    return data


def d1_query(token, database, sql, params=()):
    # Manifest queries are read-only even when a repository contains a bad manifest.
    if not re.match(r'^\s*select\b', sql, re.IGNORECASE) or ';' in sql.rstrip().rstrip(';'):
        raise ValueError('query not permitted')
    data = cf_request(token, f"/accounts/{config()['products']['cloudflare']['account_id']}/d1/database/{database}/query", {'sql':sql, 'params':list(params)})
    if not data['result'][0].get('success', True):
        raise RuntimeError('D1 indisponible')
    return data['result'][0]['results']


def database_names(token):
    return {r['name']: r['uuid'] for r in cf_request(token, f"/accounts/{config()['products']['cloudflare']['account_id']}/d1/database?per_page=100")['result']}


def site_tag(url):
    m = re.search(r'siteTag~in=([0-9a-f]{32})', url or '', re.IGNORECASE)
    return m.group(1) if m else None


def wa_query(token, tag, start, end):
    iso = lambda t: datetime.fromtimestamp(t, UTC).strftime('%Y-%m-%dT%H:%M:%SZ')
    data = cf_request(token, '/graphql', {'query':WA_QUERY, 'variables':{'a':config()['products']['cloudflare']['account_id'], 's':tag, 'f':iso(start), 'u':iso(end), 'pf':iso(start-WEEK)}})
    account = data['data']['viewer']['accounts'][0]
    return {'week':sum(x['sum']['visits'] for x in account['now']), 'before':sum(x['sum']['visits'] for x in account['before']), 'source':'Cloudflare Web Analytics'}


def http_fetch(url):
    try:
        return fetch(url)
    except Exception:  # noqa: BLE001 (any failure means the site did not answer)
        return None, '', {}


def gatus_fetch():
    url = web_url(config()['products']['gatus']['url'])
    if not url: return []
    # Gatus is the operator's own service and may be on the LAN.
    status, body, _ = safely(lambda: fetch(url.rstrip('/') + '/api/v1/endpoints/statuses', allow_private=True), (None, '', {}))
    if status != 200:
        return []
    try:
        return json.loads(body)
    except ValueError:
        return []


def visible_projects(conn):
    if not pilotage_config.shares_profiles():
        return projects_db.list_projects(conn, include_archived=False)
    projects = {}
    for profile in list_profile_names():
        for project in projects_db.list_projects(conn, include_archived=False, profile=profile):
            projects[project.id] = project
    return sorted(projects.values(), key=lambda p: p.created_at)


def visible_project(conn, slug):
    if not pilotage_config.shares_profiles():
        return projects_db.get_project(conn, slug)
    return next((p for p in visible_projects(conn) if p.id == slug or p.slug == slug.lower()), None)


def require_card_project(project):
    if pilotage_config.shares_profiles() and pilotage_config.profile_name(get_hermes_home()) not in project.agents:
        raise HTTPException(400, 'Attach this project to the active profile before creating a card.')


def native_projects():
    path = projects_db.projects_db_path()
    if not path.exists():
        return []
    with closing(ro(path)) as conn:
        return visible_projects(conn)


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
    except Exception:  # noqa: BLE001 (one failing source must not hide the others)
        return default


def read_manifest(p):
    raw = git_show(p.primary_path, 'pilotage.json') if p.primary_path else None
    manifest = safely(lambda: json.loads(raw), None) if raw else None
    return manifest if isinstance(manifest, dict) and manifest.get('project') == p.slug else None


def missing(reason):
    return {'missing':reason}


def product_rows(token):
    return d1_query(token, config()['products']['feedback']['database_id'], "SELECT slug,name,hermes_project,repo,site_url,analytics_url,releases_repo,enabled FROM projects WHERE enabled=1 AND slug!='demo'")


def _products_data(token):
    now = int(time.time()); start = now - WEEK
    native = native_projects()
    with ThreadPoolExecutor(max_workers=32) as pool:
        manifests_f = {p.slug:pool.submit(read_manifest, p) for p in native}
        rows_f = pool.submit(safely, lambda:product_rows(token))
        usage_f = pool.submit(safely, lambda:d1_query(token, config()['products']['feedback']['database_id'], 'SELECT project, event, code, label, MAX(created_at) AS latest, SUM(CASE WHEN created_at > ?1 THEN 1 ELSE 0 END) AS week, SUM(CASE WHEN created_at <= ?1 AND created_at > ?2 THEN 1 ELSE 0 END) AS before, SUM(CASE WHEN created_at > ?3 THEN 1 ELSE 0 END) AS recent FROM usage_events WHERE created_at > ?3 AND created_at <= ?4 GROUP BY project, code IS NULL, COALESCE(code, event)', (start,start-WEEK,now-30*86400,now)))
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
        usages = {}
        for r in usage or []:
            u = usages.setdefault(r['project'], {'week':0, 'before':0, 'recent':0, 'events':[]})
            week, before = r.get('week') or 0, r.get('before') or 0
            u['week'] += week; u['before'] += before; u['recent'] += r.get('recent') or 0
            if week or before:
                item = {'event': r['event'], 'week': week, 'before': before}
                if r.get('code') is not None: item.update(code=r['code'], label=r['label'])
                u['events'].append(item)
        for u in usages.values(): u['events'].sort(key=lambda e:(-e['week'], -e['before']))
        fbs = {r['project']:r for r in feedback or []}
        jobs = {}; labels = {}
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
                if spec.get('label'): labels[(key,k)] = spec['label']
                jobs[(key,k)] = pool.submit(safely, query_spec)
        result = []
        for key, entry in entries.items():
            p, m, row = entry['native'], entry['manifest'] or {}, entry['row'] or {}
            slug = p.slug if p else row['slug']; feedback_slug = m.get('feedback') or row.get('slug')
            def batch(data, by, source):
                if data is None or not feedback_slug: return missing(_tr('missing_data'))  # noqa: B023 (called in this turn)
                r = by.get(feedback_slug, {})  # noqa: B023 (called in this turn)
                return {'week':r.get('week',0) or 0, 'before':r.get('before',0) or 0, 'source':source}
            kpis = {'visites': jobs[(key,'wa')].result() or missing(_tr('aspect_text_61')) if (key,'wa') in jobs else missing(_tr('aspect_text_62')),
                    'actions':batch(usage,usages,config()['products']['feedback']['name']),
                    'inscrits':{'week': interests[feedback_slug]['week'] or 0, 'before': interests[feedback_slug]['before'] or 0, 'total': interests[feedback_slug]['total'], 'source': _tr('aspect_text_65') + config()['products']['feedback']['name']} if feedback_slug in interests else missing(_tr('aspect_text_63')),
                    'prospects':missing(_tr('aspect_text_64')), 'retours':batch(feedback,fbs,config()['products']['feedback']['name'])}
            if 'missing' not in kpis['actions']:
                kpis['actions']['events'] = usages.get(feedback_slug, {}).get('events', [])
            for k in ('actions','inscrits','prospects','retours'):
                if (key,k) in jobs:
                    custom = jobs[(key,k)].result()
                    if custom and k == 'retours' and 'missing' not in kpis[k]:
                        custom = dict(custom, week=custom['week']+kpis[k]['week'], before=custom['before']+kpis[k]['before'], source=custom['source']+' + '+config()['products']['feedback']['name'])
                    kpis[k] = custom or dict(missing(_tr('missing_data')), **({'label':labels[(key,k)]} if (key,k) in labels else {}))
            # Explain what each figure counts. A product's own
            # KPI carries its `description` from pilotage.json; without one the page shows its
            # label and source, never a bare number.
            feedback_name = config()['products']['feedback']['name']
            defaults = {'visites':_tr('source_wa'), 'actions':feedback_name, 'inscrits':feedback_name, 'prospects':_tr('source_crm'), 'retours':feedback_name}
            for k, kpi in kpis.items():
                spec = (m.get('kpis') or {}).get(k) if (key,k) in jobs else None
                if isinstance(spec, dict):
                    source = kpi.get('source') or str(spec.get('d1') or 'pilotage.json')
                    kpi['about'] = {'counts':spec.get('description') or None, 'source':source}
                else:
                    kpi['about'] = {'counts':_tr('counts_' + k), 'source':defaults[k]}
            readme = jobs[(key,'readme')].result()
            entry['product'] = {'slug':slug,'name':p.name if p else row['name'],'project':p.slug if p else None,'site':web_url(m.get('site')) or web_url(row.get('site_url')), 'objective':objective(readme), 'mode':launch_mode(readme), 'kpis':kpis}
            entry['revenus'] = jobs[(key,'revenus')].result() if (key,'revenus') in jobs else None
            entry['feedback_slug'] = feedback_slug
            entry['usage_recent'] = None if usage is None else bool(usages.get(feedback_slug,{}).get('recent'))
            result.append(entry)
    result.sort(key=lambda e:(-sum((e['product']['kpis'][k].get('week') or 0) for k in ('visites','actions')),norm(e['product']['name'])))
    return now, native, result


def data_dir():
    return communications_dir(config())


def communication_json(path, default):
    try:
        data = json.loads(pilotage_lock.read_text(path))
        return data if isinstance(data, dict) else default
    except (OSError, ValueError):
        return default


@router.get('/communications', dependencies=[Depends(lambda: require_module('communications'))])
def communications():
    snapshot = communication_json(data_dir() / 'communications.json', {})
    queue = communication_json(data_dir() / 'communications-queue.json', {})
    names = {p.slug: p.name for p in native_projects()}
    discarded = discarded_ids()
    # Validated elsewhere (chat) or already scheduled: the post shows again, since the J-7 job will act on it.
    posts = [dict(p, project_name=names.get(p.get('project')),
                  discarded=p.get('id') in discarded and p.get('status') == 'draft' and not p.get('validated'))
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


class CommunicationPost(BaseModel):
    post_id: str


class CommunicationMove(BaseModel):
    post_id: str
    direction: Literal['up', 'down']
    scope: str


class CommunicationChannel(BaseModel):
    post_id: str
    channel: Literal['linkedin', 'x']
    action: Literal['add', 'remove']


def communication_posts():
    return [p for p in communication_json(data_dir() / 'communications.json', {}).get('posts', []) if isinstance(p, dict)]


def communication_post(posts, post_id):
    post = next((p for p in posts if p.get('id') == post_id), None)
    if post is None:
        raise HTTPException(404, _tr('post_missing'))
    return post


def discarded_ids():
    ids = communication_json(data_dir() / 'discarded.json', {}).get('post_ids')
    return set(ids) if isinstance(ids, list) else set()


def set_discarded(post_id, value):
    # Pilotage-only: the draft stays untouched in Buffer, so discarding is always reversible.
    data_dir().mkdir(mode=0o700, parents=True, exist_ok=True)
    lock_fd = os.open(data_dir() / 'communications-queue.lock', os.O_WRONLY | os.O_CREAT, 0o600)
    with os.fdopen(lock_fd, 'w') as lock, pilotage_lock.locked(lock):
        queue = communication_json(data_dir() / 'communications-queue.json', {'items': []})
        if value and any(i.get('state') in ('pending', 'creating') and post_id in [(i.get('args') or {}).get(k) for k in ('a', 'b', 'post_id')]
                         for i in queue.get('items', []) if isinstance(i, dict)):
            raise HTTPException(409, _tr('post_pending'))
        ids = [i for i in sorted(discarded_ids()) if i != post_id] + ([post_id] if value else [])
        fd, tmp = tempfile.mkstemp(prefix='.discarded-', dir=data_dir())
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as out:
                json.dump({'post_ids': ids}, out, ensure_ascii=False)
            pilotage_lock.replace(tmp, data_dir() / 'discarded.json')
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
    return {'post_id': post_id, 'discarded': value}


def due_time(post):
    try:
        dt = datetime.fromisoformat(post.get('due_at', ''))
        return dt.timestamp() if dt.tzinfo else None
    except (ValueError, TypeError, AttributeError, OverflowError):
        return None


def enqueue_communication(kind, args, check_ids=()):
    data_dir().mkdir(mode=0o700, parents=True, exist_ok=True)
    lock_fd = os.open(data_dir() / 'communications-queue.lock', os.O_WRONLY | os.O_CREAT, 0o600)
    with os.fdopen(lock_fd, 'w') as lock, pilotage_lock.locked(lock):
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
            pilotage_lock.replace(tmp, path)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
    return item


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
    if body.validate_post and body.post_id in discarded_ids():
        raise HTTPException(409, _tr('post_discarded'))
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
    discarded = discarded_ids()
    candidates = sorted((p for p in posts if p.get('channel') == post.get('channel') and p.get('id') not in discarded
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


@router.post('/communications/discard', dependencies=[Depends(lambda: require_module('communications'))])
def discard_communication(body: CommunicationPost):
    post = communication_post(communication_posts(), body.post_id)
    if post.get('status') != 'draft' or post.get('validated'):
        raise HTTPException(409, _tr('discard_draft_only'))
    return set_discarded(body.post_id, True)


@router.post('/communications/restore', dependencies=[Depends(lambda: require_module('communications'))])
def restore_communication(body: CommunicationPost):
    return set_discarded(body.post_id, False)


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
def products(request: Request):
    now, _, entries = _products_data(cloudflare_token(request))
    return {'generated_at':now, 'products':[e['product'] for e in entries]}


def remote_url(p):
    if not p or not p.primary_path: return None
    try:
        r = subprocess.run(['git','-C',str(p.primary_path),'remote','get-url','origin'],capture_output=True,text=True, encoding='utf-8', errors='replace',timeout=5, check=False)
        url = r.stdout.strip() if r.returncode == 0 else ''
        url = re.sub(r'^git@github\.com:', 'https://github.com/', url)
        url = re.sub(r'^ssh://git@github\.com/', 'https://github.com/', url)
        return web_url(url.removesuffix('.git'))
    except (OSError, subprocess.TimeoutExpired): return None


ASPECTS = {
    'strategie': ('aspect_strategie_label', r'objectif|lancement|strategie|launch|strategy|decision|point d.etape|continuer|concurren|\bnom\b|domaine', 'strategy', 'aspect_strategie_title', '1, 4, 19'),
    'acquisition': ('aspect_acquisition_label', r'campagne|campaign|acquisition|post|linkedin|reddit|communiquer|referencement|seo|trouvable|sitemap|llms', 'growth', 'aspect_acquisition_title', '12, 13'),
    'usage': ('aspect_usage_label', r'analytics|usage|evenement|event|mesur|measur|statist', 'build', 'aspect_usage_title', '15'),
    'retours': ('aspect_retours_label', r'retour|feedback|widget|avis', 'build', 'aspect_retours_title', '16'),
    'prospects': ('aspect_prospects_label', r'prospect|crm|liste d.interet|interest|interet|inscri', 'growth', 'aspect_prospects_title', '2, 3, 14'),
    'securite': ('aspect_securite_label', r'audit|securite|security|csp|legal|mentions|confidentialite|rgpd', 'reviewer', 'aspect_securite_title', '10'),
    'supervision': ('aspect_supervision_label', r'gatus|surveill|monitor|sauvegarde|backup|alerte', 'build', 'aspect_supervision_title', '11'),
    'revenus': ('aspect_revenus_label', r'payant|paiement|payment|stripe|prix|pricing|price|tarif|revenu|revenue|vente|sales', 'growth', 'aspect_revenus_title', '18'),
}
def status_label(status):
    key = 'status_' + status
    return _tr(key) if key in MESSAGES['en'] else status


def de(name):
    return ('d’' if norm(name)[:1] in tuple('aeiouyh') else 'de ') + name


def when_text(ts):
    try:
        return datetime.fromisoformat(str(ts)).astimezone(local_zone()).strftime('%d/%m %H h %M' if config()['language'] == 'fr' else '%d/%m %H:%M')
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
    iso = lambda t: datetime.fromtimestamp(t, UTC).strftime('%Y-%m-%dT%H:%M:%SZ')
    query = '''query($a:String!,$s:String!,$f:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){rumPageloadEventsAdaptiveGroups(limit:5,orderBy:[sum_visits_DESC],filter:{siteTag:$s,datetime_geq:$f,datetime_lt:$u}){sum{visits} dimensions{refererHost}}}}}'''
    data = cf_request(token, '/graphql', {'query':query,'variables':{'a':config()['products']['cloudflare']['account_id'],'s':tag,'f':iso(start),'u':iso(end)}})
    return [{'label': x['dimensions']['refererHost'],'value': x['sum']['visits']} for x in data['data']['viewer']['accounts'][0]['rumPageloadEventsAdaptiveGroups'] if x['dimensions']['refererHost']][:3]


def aspects(entry, cards, endpoints, home, paths, extra, urls, crm):
    p = entry['product']; m = dict(entry['manifest'] or {}); row = entry['row']; html = home[1]; headers = home[2]
    m['legal'] = [path for path in (m.get('legal') if isinstance(m.get('legal'), list) else []) if isinstance(path, str)]
    k = p['kpis']; all_cards = list(cards)
    reasons = {}
    def aspect_card(board, task):
        item = {'board': board, 'task_id': task.id, 'title': readable(task.title), 'status': task.status}
        if task.status == 'blocked':
            if board not in reasons:
                path = kb.kanban_home() / 'kanban.db' if board == 'default' else kb.board_dir(board) / 'kanban.db'
                with closing(ro(path)) as conn:
                    reasons[board] = event_map(conn, 'blocked')
            reason = block_reason(reasons[board].get(task.id, ('',))[0])
            item['me'] = is_me(task)
            if reason: item['reason'] = reason
        return item
    if crm and not any(b == crm[0] and t.id == crm[1].id for b,t in all_cards): all_cards.append(crm)
    beacon = any(x in html.lower() for x in ('cloudflareinsights.com/beacon','/_vercel/insights','posthog'))
    widget = bool(entry['feedback_slug'] and re.search(r'data-project\s*=\s*["\']'+re.escape(entry['feedback_slug'])+r'["\']',html,re.IGNORECASE))
    endpoint = next((e for e in endpoints if m.get('gatus') and e.get('key') == m['gatus']),None)
    if not endpoint: endpoint = next((e for e in endpoints if norm(p['name']) and norm(p['name']) in norm(e.get('name'))),None)
    results = endpoint.get('results',[]) if endpoint else []
    latest = max(results,key=lambda x:x.get('timestamp',''),default=None)
    out = []
    for key,(label_key,pattern,assignee,title_key,items) in ASPECTS.items():
        label = _tr(label_key)
        title = _tr(title_key, name=p['name'], de=de(p['name']))
        assignee = aspect_assignee(assignee)
        matches = [(b,t) for b,t in all_cards if (key == 'prospects' and crm and t.id == config()['products']['crm']['card']) or (not (crm and t.id == config()['products']['crm']['card']) and aspect_matches(key,t))]
        opened = sorted((x for x in matches if x[1].status in OPEN | {'scheduled'}),key=lambda x:activity(x[1]),reverse=True)
        done = sorted((x for x in matches if x[1].status == 'done'),key=lambda x:activity(x[1]),reverse=True)
        display = (opened + done[:2])[:5]
        checks=[]; numbers=[]; links=[]
        def check(label, ok, detail=''): checks.append({'label':label,'ok':ok,'detail':detail})  # noqa: B023 (called in this turn)
        def addlink(label,url):
            url = web_url(url)
            if url: links.append({'label':label,'url':url})  # noqa: B023 (called in this turn)
        def metric(label, metric):
            numbers.append({'label':metric.get('label') or label,'value':metric.get('week','—'),**({'before':metric['before']} if 'before' in metric else {})})  # noqa: B023 (called in this turn)
        def cardcheck(label, selected):
            finished = next((t for _,t in selected if t.status == 'done'),None)
            pending = next((t for _,t in selected if t.status in OPEN | {'scheduled'}),None)
            check(label, True if finished else None if pending else False, readable((finished or pending).title) if finished or pending else _tr('aspect_text_0'))
        if key == 'strategie':
            mode=p['mode']; obj=p['objective']; check(_tr('aspect_text_1'),bool(mode),mode['why'] if mode else _tr('aspect_text_2')); check(_tr('aspect_text_3'),bool(obj),obj or _tr('aspect_text_4'))
            cardcheck(_tr('aspect_text_5'),[(b,t) for b,t in matches if re.search(r'decision|point d.etape|continuer',norm(t.title))])
            state='ok' if mode and obj else 'manque' if not mode and not obj else 'encours'; summary=_tr('mode_summary', mode=mode['mode'], label=mode['label'], why=mode['why']) if mode else _tr('aspect_text_6')
            addlink('README',urls.get('repo') and urls['repo']+'#lancement')
        elif key == 'acquisition':
            metric(_tr('aspect_text_7'),k['visites']); numbers.extend(extra.get('sources') or []); numbers.extend(extra.get('referrers') or [])
            check(_tr('aspect_text_8'),beacon); check('sitemap.xml',paths.get('/sitemap.xml') == 200); check('llms.txt',paths.get('/llms.txt') == 200)
            campaign=[x for x in matches if re.search(r'campagne|campaign|acquisition|post|linkedin|reddit|communiquer',norm(x[1].title)) or x[1].assignee == (config()['products']['marketing_assignee'] or config()['products']['assignee'])]; cardcheck(_tr('aspect_text_9'),campaign)
            visits=k['visites'].get('week',0) or 0; state='ok' if any(t.status == 'done' for _,t in campaign) and visits else 'encours' if any(t.status in OPEN | {'scheduled'} for _,t in campaign) or visits else 'manque'; last=next((t for _,t in sorted(campaign,key=lambda x:(x[1].status != 'done',activity(x[1])),reverse=True)),None); summary=plural(visits,_tr('aspect_text_10'))+_tr('aspect_text_11')+(_tr('campaign_summary', status=status_label(last.status), title=readable(last.title)) if last else _tr('aspect_text_12'))
            addlink('Analytics',urls.get('analytics')); addlink('Site',p['site'])
        elif key == 'usage':
            metric(_tr('aspect_text_13'),k['actions']); check(_tr('aspect_text_14'),beacon); check(_tr('aspect_text_15'),entry['usage_recent']); state='ok' if entry['usage_recent'] else 'manque'; summary=plural(k['actions'].get('week',0),_tr('aspect_text_16'))+_tr('aspect_text_17') if entry['usage_recent'] else _tr('aspect_text_18') if entry['usage_recent'] is False else _tr('aspect_text_19'); addlink(_tr('aspect_text_20'),config()['products']['feedback']['admin_url']); addlink('Analytics',urls.get('analytics'))
        elif key == 'retours':
            metric(_tr('aspect_text_20'),k['retours']); numbers.append({'label': _tr('aspect_text_21'),'value': extra.get('feedback','—')}); check(_tr('aspect_text_22'),widget); check(_tr('aspect_text_23') + config()['products']['feedback']['name'],bool(row)); check(_tr('aspect_text_24'),bool(row)); state='ok' if widget and row else 'encours' if widget or row else 'manque'; summary=plural(k['retours'].get('week',0),_tr('aspect_text_25'))+_tr('feedback_summary_tail', count=extra.get('feedback','—'))+('' if widget else _tr('aspect_text_28')); addlink(_tr('aspect_text_20'),config()['products']['feedback']['admin_url'])
        elif key == 'prospects':
            confirmed=extra.get('interest') or {}; numbers.append({'label': _tr('aspect_text_29'),'value': confirmed.get('total','—')}); numbers.append({'label': _tr('aspect_text_30'),'value': confirmed.get('week') or 0 if confirmed else '—'}); numbers.extend(extra.get('utm') or []); check(_tr('aspect_text_31'),bool(confirmed['any']) if 'any' in confirmed else None); check(_tr('aspect_text_32'),crm[1].status == 'done' if crm else False); state='ok' if crm and crm[1].status == 'done' and (confirmed.get('total') or 0) else 'encours' if (confirmed.get('total') or 0) or opened else 'manque'; summary=plural(confirmed.get('total',0) or 0,_tr('aspect_text_33'))+('en' if (confirmed.get('total') or 0) > 1 and config()['language'] == 'de' else '')+_tr('aspect_text_34')+('s' if (confirmed.get('total') or 0) > 1 and config()['language'] == 'fr' else '')+_tr('aspect_text_35')+(status_label(crm[1].status) if crm else _tr('aspect_text_36'))+'.'; addlink('CRM',config()['products']['crm']['url']); addlink(_tr('aspect_text_20'),config()['products']['feedback']['admin_url'])
        elif key == 'securite':
            audits=[x for x in matches if x[1].assignee == 'reviewer' or re.search(r'audit|securite|security',norm(x[1].title))]; cardcheck(_tr('aspect_text_37'),audits)
            for path in m.get('legal') or []: check(path,paths.get(path) == 200)
            check(_tr('aspect_text_38'),bool(headers.get('content-security-policy'))); check(_tr('aspect_text_39'),bool(headers.get('strict-transport-security')))
            state='ok' if any(t.status == 'done' for _,t in audits) and all(paths.get(path) == 200 for path in m.get('legal') or []) else 'encours' if any(t.status in OPEN | {'scheduled'} for _,t in audits) or any(paths.get(path) == 200 for path in m.get('legal') or []) else 'manque'; fails=[path for path in m.get('legal') or [] if paths.get(path) != 200]; audit_done=any(t.status == 'done' for _,t in audits); summary=(_tr('aspect_text_40') if audit_done else _tr('aspect_text_41') if any(t.status in OPEN | {'scheduled'} for _,t in audits) else _tr('aspect_text_42'))+(_tr('legal_errors', pages=', '.join(fails)) if fails else _tr('aspect_text_44') if m.get('legal') else _tr('aspect_text_45'))+('' if headers.get('strict-transport-security') else _tr('aspect_text_46'))+'.'; addlink(_tr('aspect_text_47'),urls.get('repo'))
        elif key == 'supervision':
            if results: numbers.append({'label': _tr('aspect_text_48'),'value': f"{round(100*sum(bool(x.get('success')) for x in results)/len(results))} %"})
            numbers.append({'label': _tr('aspect_text_49'),'value': when_text(latest.get('timestamp')) if latest else '—'}); check(_tr('aspect_text_50'),bool(latest and latest.get('success'))); cardcheck(_tr('aspect_text_51'),[(b,t) for b,t in matches if re.search(r'sauvegarde|backup',norm(t.title))]); state='ok' if latest and latest.get('success') else 'encours' if endpoint else 'manque'; summary=_tr('aspect_text_52') if state == 'ok' else _tr('aspect_text_53') if endpoint else _tr('aspect_text_54') if config()['products']['gatus']['url'] else _tr('aspect_text_55'); addlink('Gatus',config()['products']['gatus']['url']); addlink('Logs',urls.get('logs'))
        else:
            revenue=entry.get('revenus');
            if revenue: metric(_tr('aspect_text_56'),revenue)
            state='ok' if revenue and (revenue.get('total') or 0)>0 else 'encours' if opened else 'na' if not revenue and not matches else 'manque'; summary=_tr('aspect_text_57') if state == 'na' else _tr('aspect_text_58') if state == 'ok' else _tr('aspect_text_59'); addlink(_tr('aspect_text_60'),(m.get('links') or {}).get('payments'))
        item = {'key': key,'label': label,'state': state,'summary': summary,'numbers': numbers,'checks': checks,'cards': [aspect_card(b,t) for b,t in display],'links': links,'create': {'title':title,'assignee':assignee} if not opened and state != 'ok' and entry['native'] else None}
        if key == 'usage':
            item['about'] = k['actions'].get('about', {})
            if 'events' in k['actions']: item['events'] = k['actions']['events']
        out.append(item)
    return out


def aspect_assignee(role):
    products = config()['products']
    return (products['strategy_assignee'] or products['assignee']) if role == 'strategy' else (products['marketing_assignee'] or products['assignee']) if role == 'growth' else products['assignee'] if role == 'build' else role


class AspectBody(BaseModel):
    aspect: str


@router.post('/products/{slug}/card', dependencies=[Depends(lambda: require_module('products'))])
def create_aspect_card(slug: str, body: AspectBody, request: Request):
    if body.aspect not in ASPECTS: raise HTTPException(400,_tr('aspect_unknown'))
    _, _, entries = _products_data(cloudflare_token(request))
    entry = next((e for e in entries if e['product']['slug'] == slug),None)
    if not entry: raise HTTPException(404,_tr('product_missing'))
    project=entry['native']
    if not project: raise HTTPException(400,_tr('product_project_missing'))
    require_card_project(project)
    label_key, _, assignee, title_key, items = ASPECTS[body.aspect]
    assignee = aspect_assignee(assignee)
    name = entry['product']['name']
    label = _tr(label_key)
    title = _tr(title_key, name=name, de=de(name))
    skill = config()['products']['launch_skill']
    skill_sentence = _tr('aspect_skill', skill=skill, items=items) if skill else ''
    extra = _tr('aspect_strategy_extra', owner=config()['owner']['name']) if body.aspect == 'strategie' else ''
    text = _tr('aspect_body', title=title, skill_sentence=skill_sentence, extra=extra,
               label=label, name=name, de=de(name))
    board = config()['products']['board']
    worktree = workspace_path(project,slug)
    with kbc.connect_closing(board=board) as conn:
        tid=kb.create_task(conn,title=title,body=text,assignee=assignee,created_by=config()['owner']['name'],project_id=project.id,workspace_kind='worktree' if worktree else 'scratch',workspace_path=worktree,board=board,idempotency_key=f'pilotage-aspect:{slug}:{body.aspect}')
    return {'ok':True,'board':board,'task_id':tid}

@router.get('/products/{slug}', dependencies=[Depends(lambda: require_module('products'))])
def product(slug: str, request: Request):
    token = cloudflare_token(request)
    now, native, entries = _products_data(token)
    entry = next((e for e in entries if e['product']['slug'] == slug),None)
    if not entry: raise HTTPException(404,_tr('product_missing'))
    p = entry['product']; m = entry['manifest'] or {}; row = entry['row'] or {}; fs = entry['feedback_slug']
    rawlinks = m.get('links') or {}; notes = m.get('notes') or {}
    urls = {'site':p['site'], **{k:rawlinks.get(k) for k in ('admin','database','logs','users','analytics','repo')}}
    urls['analytics'] = urls['analytics'] or row.get('analytics_url'); urls['repo'] = urls['repo'] or remote_url(entry['native'])
    paths = list(dict.fromkeys([path for path in (m.get('legal') if isinstance(m.get('legal'), list) else []) if isinstance(path, str)] + ['/sitemap.xml','/llms.txt']))
    def query(sql, params): return d1_query(token,config()['products']['feedback']['database_id'],sql,params)
    def rows(sql, params, prefix): return [{'label': prefix+str(r['name']),'value': r['n']} for r in query(sql,params)]
    with ThreadPoolExecutor(max_workers=16) as pool:
        home = pool.submit(safely,lambda:http_fetch(p['site']),(None,'',{})) if p['site'] else None
        gatus = pool.submit(safely,gatus_fetch,[]) if config()['products']['gatus']['url'] else None
        crm = pool.submit(safely,crm_card)
        legal = [(path, pool.submit(safely, lambda url=url: http_fetch(url), (None,'',{}))) for path in paths if (url := legal_url(p['site'], path))]
        jobs={}
        if fs:
            jobs['sources']=pool.submit(safely,lambda:rows("SELECT substr(j.value,5) AS name, count(*) AS n FROM usage_events, json_each(usage_events.features) AS j WHERE project=?1 AND created_at>?2 AND created_at<=?3 AND j.value LIKE 'src-%' AND j.value != 'src-test' GROUP BY j.value ORDER BY n DESC LIMIT 3",(fs,now-WEEK,now),_tr('aspect_text_67')),[])
            jobs['feedback']=pool.submit(safely,lambda:query("SELECT count(*) AS n FROM feedback WHERE project=?1 AND status IN ('new','validated')",(fs,))[0]['n'])
            jobs['interest']=pool.submit(safely,lambda:query('SELECT count(*) AS any, count(confirmed_at) AS total, sum(CASE WHEN confirmed_at>?2 AND confirmed_at<=?3 THEN 1 ELSE 0 END) AS week FROM interest WHERE project=?1',(fs,now-WEEK,now))[0])
            jobs['utm']=pool.submit(safely,lambda:rows("SELECT utm_source AS name, count(*) AS n FROM interest WHERE project=?1 AND confirmed_at IS NOT NULL AND utm_source IS NOT NULL AND utm_source!='' GROUP BY utm_source ORDER BY n DESC LIMIT 3",(fs,),_tr('aspect_text_69')),[])
        tag=site_tag(urls['analytics'])
        if tag: jobs['referrers']=pool.submit(safely,lambda:referrers(token,tag,now-WEEK,now),[])
        cards=project_cards(native,entry['native'])
        data=aspects(entry,cards,gatus.result() if gatus else [],home.result() if home else (None,'',{}),{path:f.result()[0] for path,f in legal},{key:f.result() for key,f in jobs.items()},urls,crm.result())
    links = {k:({'url':valid} if (valid := web_url(v)) else {'missing':notes.get(k) or _tr('aspect_text_66')}) for k,v in urls.items()}
    return {**p,'links':links,'aspects':data}


_router = router
del router

if __name__ == '__main__':
    command, *args = sys.argv[1:]
    if command == 'indicators':
        pilotage_indicators.main(sys.modules[__name__], args)
    elif command == 'load':
        sys.exit(pilotage_load.main(args))
    elif command == 'block':
        sys.exit(pilotage_block.main(args))
    else:
        sys.exit(f'Unknown command: {command}')
