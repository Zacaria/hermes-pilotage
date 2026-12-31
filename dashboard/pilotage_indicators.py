"""Autonomy, flow and delivery indicators (docs/features.md, « Indicators »).

Reads the Kanban boards and, read-only, each profile's Hermes session store. Reading the sessions of a
month takes minutes the first time, so the dashboard process never does it: the route answers from the last
result and starts this file as a low-priority child when that result is missing or old.
"""
import argparse
import collections
import heapq
import json
import os
import re
import sqlite3
import subprocess
import sys
import threading
import time
from contextlib import ExitStack, closing
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pilotage_lock
from pilotage_config import database, profile_name, root_of, shares_profiles
from pilotage_config import home as active_home

# Bound by plugin_api.py.
store_path = get_pricing_entry = None

FRESH_S = 600            # a result older than this is recalculated
RETRY_S = 60             # after a failed calculation
RELAUNCH_MAX_S = 4 * 3600  # a longer pause is a new sitting, not a relaunch
OPEN_WAIT_MAX_S = 86400  # a question never closed (its process died) stops counting after a day
CARDS_MAX = 100
CHART_DAYS = 14
DAILY_FIELDS = ('deliveries', 'without_owner_pct', 'tokens_per_card', 'cost_per_card_usd', 'autonomy_pct',
                'approvals', 'correction_pct', 'parallelism', 'blocked_s', 'relaunch_s')
TURNS_VERSION = 2
KANBAN_ENV = ('HERMES_KANBAN_DB', 'HERMES_KANBAN_BOARD', 'HERMES_KANBAN_HOME')
BUCKETS = ('input', 'output', 'cache_read', 'cache_write')
# goal key -> (value in VALUES, scale, True when the goal is a minimum)
GOALS = {'without_owner': ('without_owner_pct', 1, True), 'autonomy': ('autonomy_pct', 1, True),
         'correction': ('correction_pct', 1, False), 'parallelism': ('parallelism', 1, True),
         'relaunch_minutes': ('relaunch_s', 60, False), 'tokens_per_card': ('tokens_per_card', 1, False)}


# --- messages and turns ---------------------------------------------------------------------------

CORRECTION = re.compile(r"^(non\b|no\b|nope\b|pas (ça|ca|comme)|plut[oô]t\b|en fait\b|attention\b|(ah )?(oui )?mais\b|(ça|ca) ne\b|ce n'?est pas\b|c'?est pas\b|corrige|erreur\b|faux\b|tu as oubli|tu n'?as pas\b|il manque\b|(ça|ca) (marche|fonctionne) pas|ne (marche|fonctionne) pas|bug\b|wrong\b|that'?s not\b|revert|annule)")
CORRECTION_EXCLUSION = re.compile(r'^(no (problems?|worries|need to|rush)|non merci|bug reports?)\b')
CORRECTION_ANYWHERE = re.compile(r'\bau lieu de\b|\bpas ce que\b|\bne correspond pas\b')
CONTINUE = re.compile(r"^(ok|okay|oui|yes|yep|go|vas[- ]y|continue|continuer|poursuis|on y va|let'?s go|parfait|super|top|merci|d'accord|valid[eé]|fais[- ]le|lance|approuv[eé]|c'?est bon|ça marche|ca marche)\b")


def classify_message(content):
    """'correction', 'continue' or 'new': how a message follows the agent's last answer."""
    text = re.sub(r'<[^>]+>[\s\S]*?</[^>]+>', ' ', str(content or ''))
    text = re.sub(r'\s+', ' ', text).strip().lower()
    if not text:
        return 'continue'
    if (CORRECTION.search(text) and not CORRECTION_EXCLUSION.search(text)) or CORRECTION_ANYWHERE.search(text):
        return 'correction'
    return 'continue' if len(text) <= 40 and CONTINUE.search(text) else 'new'


def extract_turns(db, session_id):
    """One turn per message of the owner: when it started, when the agent stopped, how it follows the previous one."""
    turns = []
    # Fetch user content separately so the non-user query never reads large
    # payloads. A read savepoint gives both streams the same snapshot.
    db.execute('SAVEPOINT indicator_turns')
    try:
        users = db.execute("SELECT timestamp, id, content FROM messages WHERE session_id=? AND role='user' ORDER BY timestamp, id", (session_id,))
        others = db.execute("SELECT timestamp, id, role, tool_name FROM messages WHERE session_id=? AND role IN ('assistant','tool') ORDER BY timestamp, id", (session_id,))
        user_rows = ((ts, mid, 'user', content, None) for ts, mid, content in users)
        other_rows = ((ts, mid, role, None, tool) for ts, mid, role, tool in others)
        key = lambda row: (row[0] is not None, row[0] if row[0] is not None else 0, row[1])
        for ts, _, role, content, tool in heapq.merge(user_rows, other_rows, key=key):
            if role == 'user':
                turns.append({'started_at': ts, 'ended_at': None, 'follow_up': classify_message(content), 'asked': False})
            elif turns:
                turns[-1]['ended_at'] = ts
                turns[-1]['asked'] |= role == 'tool' and tool == 'clarify'
    finally:
        db.execute('RELEASE indicator_turns')
    return turns


# --- reading ----------------------------------------------------------------------------------------

def retry(read, attempts=3):
    """The gateway writes to these stores constantly: a long read can meet a busy journal."""
    for attempt in range(attempts):
        try:
            return read()
        except sqlite3.OperationalError:
            if attempt == attempts - 1:
                raise
            time.sleep(1.5)


def partial(home):
    """Other profiles exist and are not shared: their share of a card's tokens and cost is unknown here."""
    root = root_of(home)
    return not shares_profiles(home) and (root != home or any(p.is_dir() and not p.name.startswith('.') for p in (root / 'profiles').glob('*')))


def session_stores(home):
    """(profile, session store), located by Hermes itself: this profile's, every profile's when they are shared."""
    home = Path(home)
    if shares_profiles(home):
        root = root_of(home)
        homes = [('default', root)] + [(p.name, p) for p in sorted((root / 'profiles').glob('*')) if p.is_dir() and not p.name.startswith('.')]
    else:
        homes = [(profile_name(home), home)]
    for name, folder in homes:
        path = store_path(folder)
        if path and path.exists():
            yield name, path


def table_columns(db, table):
    return {r[1] for r in db.execute(f'PRAGMA table_info({table})')}


def read_sessions(api, profile, path, since, until):
    """Sessions started in [since, until), their parents, and every usage row first seen since then."""
    wanted = ['id', 'source', 'parent_session_id', 'started_at', 'ended_at', 'last_activity_at', 'title', 'cwd', 'git_repo_root']
    with closing(api.ro(path)) as db:
        have = table_columns(db, 'sessions')
        if not have:
            return [], {}, []
        cols = ','.join(c if c in have else f'NULL AS {c}' for c in wanted)
        overlap = '(ended_at IS NULL OR ended_at>=?)' if 'ended_at' in have else '1 OR ? IS NULL'
        rows = [dict(r, profile=profile, path=str(path)) for r in db.execute(f'SELECT {cols} FROM sessions WHERE started_at<? AND ({overlap})', (until, since))]
        known = {r['id']: r for r in rows}
        missing = {r['parent_session_id'] for r in rows} - set(known) - {None}
        while missing:
            found = [dict(r) for sid in missing for r in db.execute(f'SELECT {cols} FROM sessions WHERE id=?', (sid,))]
            known.update((r['id'], r) for r in found)
            missing = {r['parent_session_id'] for r in found} - set(known) - {None}
        usage = []
        if table_columns(db, 'session_model_usage'):
            usage = [dict(r) for r in db.execute(
                'SELECT u.session_id,u.model,u.billing_provider,u.input_tokens,u.output_tokens,u.cache_read_tokens,u.cache_write_tokens,u.first_seen,u.last_seen '
                'FROM session_model_usage u LEFT JOIN sessions s ON s.id=u.session_id WHERE u.last_seen>=? OR u.last_seen IS NULL OR s.started_at>=?', (since, since))]
    return rows, known, usage


def read_events(api, home, since, until):
    """(recorded since, waits, approvals): metadata written by pilotage_events, None before its first run."""
    path = database('events', home)
    if not path.exists():
        return None, [], []
    with closing(api.ro(path)) as db:
        row = db.execute("SELECT value FROM meta WHERE key='recorded_since'").fetchone()
        waits = []
        for w in db.execute('SELECT session_id, requested_at, resolved_at FROM waits WHERE requested_at<? AND (resolved_at IS NULL OR resolved_at>=?)', (until, since)):
            end = w['resolved_at'] if w['resolved_at'] is not None else min(until, w['requested_at'] + OPEN_WAIT_MAX_S)
            waits.append((w['session_id'], round(w['requested_at']), round(end)))
        approvals = [dict(r) for r in db.execute('SELECT ts, pattern_key, description, choice FROM approvals WHERE ts>=? AND ts<?', (since, until))]
    return float(row[0]) if row else None, waits, approvals


_prices = {}


def api_cost(usage, errors):
    """What this usage costs at the public API price, subscription or not; None when a price is unknown."""
    total = Decimal(0)
    model = re.sub(r'\[1m\]$', '', usage['model'] or '', flags=re.IGNORECASE)
    family = model.lower()
    provider = 'anthropic' if family.startswith('claude') else 'openai' if family.startswith('gpt') else usage['billing_provider']
    key = (model, provider)
    if key not in _prices:
        try:
            _prices[key] = get_pricing_entry(model, provider=provider)
        except Exception:  # noqa: BLE001 (any Hermes pricing failure means an unknown price)
            errors.add('pricing')
            return None
    entry = _prices[key]
    if not entry:
        return None
    for bucket in BUCKETS:
        count, rate = usage[bucket + '_tokens'] or 0, getattr(entry, bucket + '_cost_per_million')
        if count and rate is None:
            return None
        total += Decimal(count) * (rate or 0) / 1000000
    return float(total)


def tokens(usage):
    return sum(usage[b + '_tokens'] or 0 for b in BUCKETS)


def period_tokens(usage, start, end):
    """Usage rows are cumulative; a row crossing a boundary cannot be split."""
    relevant = []
    for row in usage:
        first, last = row['first_seen'], row['last_seen']
        if first is None or last is None:
            return None
        if first < end and last >= start:
            if first < start or last >= end:
                return None
            relevant.append(row)
    return sum(map(tokens, relevant)) if relevant else None


# --- projects ---------------------------------------------------------------------------------------

def folder_resolver(api):
    """folder -> project slug, for the folders of the Hermes projects; card worktrees count for their repository."""
    path, folders = api.projects_db.projects_db_path(), {}
    if path.exists():
        with closing(api.ro(path)) as db:
            for slug, folder in db.execute(
                    'SELECT p.slug, f.path FROM project_folders f JOIN projects p ON p.id=f.project_id WHERE p.archived=0 '
                    'UNION SELECT slug, primary_path FROM projects WHERE archived=0 AND primary_path IS NOT NULL'):
                folders.setdefault(os.path.realpath(os.path.expanduser(folder)), slug)
    requests = api.config()['requests']
    trees, repos = ((os.path.normpath(os.path.expanduser(requests[k])) if requests[k] else None) for k in ('workspace_root', 'repos_root'))
    for shared in filter(None, (str(Path.home()), repos)):  # holds every project, so names none
        folders.pop(os.path.realpath(shared), None)
    ordered = sorted(folders.items(), key=lambda f: -len(f[0]))
    seen = {}

    def resolve(folder):
        if not folder:
            return ''
        if folder not in seen:
            p = os.path.normpath(os.path.expanduser(folder))
            if trees and repos and p.startswith(trees + os.sep):
                p = os.path.join(repos, p[len(trees) + 1:].split(os.sep)[0])
            real = os.path.realpath(p)
            seen[folder] = next((slug for f, slug in ordered if real == f or real.startswith(f + os.sep)), '')
        return seen[folder]
    return resolve


def session_project(session, known, resolve):
    """A session's own folder, else its nearest ancestor's."""
    seen = set()
    while session and session['id'] not in seen:
        seen.add(session['id'])
        folder = session['cwd'] or session['git_repo_root']
        if folder:
            return resolve(folder)
        session = known.get(session['parent_session_id'])
    return ''


# --- work units: an owner's request, a subagent or a card run ---------------------------------------

def turns_cache(home, path=None):
    path = path or database('indicators', home)
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=10)
    db.executescript('CREATE TABLE IF NOT EXISTS turns(path TEXT, session_id TEXT, activity REAL, version INTEGER, data TEXT, PRIMARY KEY(path, session_id));'
                     'CREATE TABLE IF NOT EXISTS results(days INTEGER PRIMARY KEY, ts REAL, data TEXT);'
                     'CREATE TABLE IF NOT EXISTS range_results(range_key TEXT PRIMARY KEY, ts REAL, data TEXT);')
    return db


def session_units(api, cache, path, rows, waits, now):
    """Requests and subagents of one store. Scheduled tasks are left out; card sessions count through their runs."""
    units, fresh = [], []
    by_session = collections.defaultdict(list)
    for sid, start, end in waits:
        by_session[sid].append((start, end))

    def save():
        # Written in one go: a lock held while sessions are read makes a calculation for another period fail.
        cache.executemany('INSERT OR REPLACE INTO turns VALUES (?,?,?,?,?)', fresh)
        cache.commit()
        fresh.clear()

    with closing(api.ro(path)) as db:
        for s in rows:
            if s['source'] in ('kanban', 'cron'):
                continue
            if s['source'] == 'subagent':
                end = s['ended_at']
                if end is None:
                    end = db.execute("SELECT max(timestamp) FROM messages WHERE session_id=? AND role IN ('assistant','tool')", (s['id'],)).fetchone()[0]
                units.append({'kind': 'subagent', 'start': s['started_at'], 'end': end if end is not None else now, 'project': s['project']})
                continue
            activity = s['last_activity_at'] or s['started_at']
            row = cache.execute('SELECT data FROM turns WHERE path=? AND session_id=? AND activity=? AND version=?', (str(path), s['id'], activity, TURNS_VERSION)).fetchone()
            turns = json.loads(row[0]) if row else extract_turns(db, s['id'])
            if not row:
                fresh.append((str(path), s['id'], activity, TURNS_VERSION, json.dumps(turns)))
                if len(fresh) == 100:
                    save()
            for i, turn in enumerate(turns):
                last = i + 1 == len(turns)
                until = (s['ended_at'] or now) if last else turns[i + 1]['started_at']
                stop = turns[i - 1]['ended_at'] if i else None
                delay = turn['started_at'] - stop if stop is not None and turn['follow_up'] != 'new' else 0
                end = turn['ended_at']
                if end is None:  # no answer yet: at work while the session is open
                    end = now if last and not s['ended_at'] else turn['started_at']
                units.append({'kind': 'request', 'start': turn['started_at'], 'end': end, 'project': s['project'],
                              'follow_up': turn['follow_up'] if i else None, 'relaunch_s': round(delay) if 0 < delay <= RELAUNCH_MAX_S else None,
                              'asked': turn['asked'] or any(a < until and b >= turn['started_at'] for a, b in by_session[s['id']])})
    save()
    return units


def link_session(run, sessions):
    """The one card session that started during this run; an ambiguous run stays unmeasured."""
    found = [s for s in sessions if ((run['workspace_path'] and s['cwd'] == run['workspace_path']) or (run['title'] and s['title'] == run['title']))
             and run['started_at'] <= s['started_at'] <= (run['ended_at'] or float('inf'))]
    return found[0] if len(found) == 1 else None


def read_board(api, slug, path, projects, card_sessions, usage_of, since, now):
    """(card runs, closed cards) of one board."""
    units, cards = [], []
    with closing(api.ro(path)) as db:
        for r in db.execute('SELECT r.profile, r.task_id, r.status, r.outcome, r.started_at, r.ended_at, t.title, t.workspace_path FROM task_runs r JOIN tasks t ON t.id=r.task_id '
                            'WHERE r.started_at<? AND (r.ended_at IS NULL OR r.ended_at>=?)', (now, since)):
            # A quota wall or an operator's reclaim is not work: the card is queued and runs again.
            if (r['outcome'] or r['status']) in ('rate_limited', 'reclaimed'):
                continue
            s = link_session(r, card_sessions.get(r['profile'], ()))
            used = usage_of.get((s['path'], s['id'])) if s else None
            units.append({'kind': 'card', 'start': r['started_at'], 'end': r['ended_at'] if r['ended_at'] is not None else now if (r['outcome'] or r['status']) == 'running' else r['started_at'],
                          'board': slug, 'task_id': r['task_id'], 'active_s': round((s['ended_at'] or now) - s['started_at']) if s else None,
                          'tokens': used['tokens'] if used else None, 'cost': used['cost'] if used else None})
        closed = [(r['id'], 'delivered', r['completed_at']) for r in db.execute('SELECT id, completed_at FROM tasks WHERE completed_at>=? AND completed_at<?', (since, now))]
        closed += [(r['id'], 'abandoned', r['at']) for r in db.execute(
            "SELECT t.id, max(e.created_at) AS at FROM tasks t JOIN task_events e ON e.task_id=t.id AND e.kind='archived' "
            "WHERE t.status='archived' AND t.completed_at IS NULL AND e.created_at>=? AND e.created_at<? GROUP BY t.id", (since, now))]
        tasks = {t.id: t for t in api.kb.list_tasks(db, include_archived=True)} if closed or units else {}
        blocked = {r['task_id'] for r in db.execute("SELECT task_id FROM task_events WHERE kind='blocked' AND payload LIKE '%\"initial_status\"%'")}
    slugs = {}
    for tid in {u['task_id'] for u in units} | {c[0] for c in closed}:
        p = api.mapping(tasks[tid], slug, projects) if tid in tasks else None
        slugs[tid] = p.slug if p else ''
    for u in units:
        u['project'] = slugs[u['task_id']]
    for tid, outcome, at in closed:
        t = tasks.get(tid)
        cards.append({'board': slug, 'task_id': tid, 'title': (t.title if t else '') or tid, 'outcome': outcome, 'at': at, 'project': slugs[tid],
                      'question': bool(t and api.question_card(t, blocked))})
    return units, cards


def add_work(cards, units):
    """Runs, agent time, tokens and cost of each closed card."""
    work = collections.defaultdict(list)
    for u in units:
        if u['kind'] == 'card':
            work[(u['board'], u['task_id'])].append(u)
    total = lambda runs, key: sum(u[key] or 0 for u in runs) if any(u[key] is not None for u in runs) else None
    for c in cards:
        runs = [u for u in work[(c['board'], c['task_id'])] if u['start'] <= c['at']]
        cost = total(runs, 'cost')
        c.update(runs=len(runs), active_s=total(runs, 'active_s'), tokens=total(runs, 'tokens'), cost_usd=None if cost is None else round(cost, 3))


# --- figures ----------------------------------------------------------------------------------------

def busy(units, start, end):
    """(agent seconds, merged spans where at least one agent works) inside [start, end)."""
    spans = sorted((max(start, u['start']), min(end, u['end'])) for u in units if min(end, u['end']) > max(start, u['start']))
    merged = []
    for a, b in spans:
        if merged and a <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return sum(b - a for a, b in spans), merged


def values(api, units, facts, cards, spent, events, start, end, full, scoped=False):
    """The figures of one period. `full`: only give question and approval figures recorded from its first second.
    `scoped`: other profiles' sessions are out of scope, so no average per card rather than a low one."""
    since, waits, approvals = events
    measured = since is not None and since < end and (not full or since <= start)
    work, spans = busy(units, start, end)
    union = sum(b - a for a, b in spans)
    requests = [u for u in units if u['kind'] == 'request' and start <= u['start'] < end]
    asked = [u for u in requests if u['start'] >= since and u['follow_up'] in (None, 'new')] if measured else []
    follow = [u for u in requests if u['follow_up']]
    delays = [u['relaunch_s'] for u in requests if u['relaunch_s'] is not None]
    blocked = None
    if measured:
        waits = [(max(start, since, a), min(end, b)) for _, a, b in waits]
        waits = [(a, b) for a, b in waits if b > a]
        blocked = sum(b - a - sum(max(0, min(y, b) - max(x, a)) for x, y in spans) for a, b in waits)
    summary = api.summarize(facts, start, end)
    done = [c for c in cards if c['outcome'] == 'delivered' and start <= c['at'] < end]
    costs = [c['cost_usd'] for c in done if c.get('cost_usd') is not None]
    percent = lambda part, whole: round(100 * part / whole, 1) if whole else None
    return {'parallelism': round(work / union, 2) if union else None,
            'blocked_s': None if blocked is None else round(blocked), 'waits': len(waits) if measured else None,
            'relaunch_s': api.median(delays), 'relaunches': len(delays),
            'autonomy_pct': percent(sum(not u['asked'] for u in asked), len(asked)), 'requests': len(asked),
            'correction_pct': percent(sum(u['follow_up'] == 'correction' for u in follow), len(follow)), 'follow_ups': len(follow),
            'approvals': sum(start <= a['ts'] < end and manual(a) for a in approvals) if measured else None,
            'deliveries': summary['livraisons'], 'without_owner': summary['without_owner'], 'without_owner_pct': summary['without_owner_pct'],
            'completed': len(done), 'abandoned': sum(c['outcome'] == 'abandoned' and start <= c['at'] < end for c in cards),
            # The previous period would miss the runs that began before it: no cost rather than a low one.
            'cost_per_card_usd': round(sum(costs) / len(done), 2) if costs and not full and not scoped else None,
            'tokens_per_card': round(spent / summary['livraisons']) if spent is not None and not scoped and summary['livraisons'] else None}


DENIED, UNANSWERED = ('deny', 'denied'), ('timeout', 'cancelled', 'canceled')


def manual(approval):
    """An approval the owner gave. A request that timed out was not answered: it is not one."""
    return approval['choice'] not in DENIED + UNANSWERED


def approval_detail(approvals, measured):
    if not measured:
        return {'manual': None, 'denied': None, 'unanswered': None, 'rules': []}
    rules = collections.defaultdict(list)
    for a in approvals:
        if manual(a):
            rules[(a['description'] or a['pattern_key'] or '', a['choice'])].append(a['ts'])
    repeated = sorted(((k, v) for k, v in rules.items() if len(v) > 1), key=lambda r: -len(r[1]))[:10]
    return {'manual': sum(map(manual, approvals)), 'denied': sum(a['choice'] in DENIED for a in approvals),
            'unanswered': sum(a['choice'] in UNANSWERED for a in approvals),
            'rules': [{'label': label, 'choice': choice, 'count': len(ts), 'last': round(max(ts))} for (label, choice), ts in repeated]}


def calculate(api, days=7, now=None, home=None, start_date=None, end_date=None):
    """Calculate indicators over a rolling or inclusive local-calendar period."""
    now = now or time.time()
    home = Path(home or active_home())
    scoped = partial(home)
    errors = set()
    end = now
    if start_date and end_date:
        first = datetime.fromisoformat(start_date).replace(tzinfo=api.local_zone())
        last = datetime.fromisoformat(end_date).replace(tzinfo=api.local_zone())
        days = (last.date() - first.date()).days + 1
        start = first.timestamp()
        end = min(now, (last + timedelta(days=1)).timestamp())
        previous = (first - timedelta(days=days)).timestamp()
    else:
        start, previous = now - days * 86400, now - 2 * days * 86400
    today = datetime.fromtimestamp(now, api.local_zone()).replace(hour=0, minute=0, second=0, microsecond=0)
    chart_start = first if start_date and end_date else today - timedelta(days=max(days, CHART_DAYS) - 1)
    chart_days = days if start_date and end_date else max(days, CHART_DAYS)
    since = min(previous, (chart_start - timedelta(days=2)).timestamp())
    metrics_since = since
    # Closed-card totals include all their runs, even those before either period.
    for board in api.kb.list_boards(include_archived=False):
        slug = board['slug']
        board_path = api.kb.kanban_home() / 'kanban.db' if slug == 'default' else api.kb.board_dir(slug) / 'kanban.db'
        if not board_path.exists():
            continue
        try:
            with closing(api.ro(board_path)) as db:
                earliest = db.execute(
                    "SELECT min(r.started_at) FROM task_runs r JOIN tasks t ON t.id=r.task_id "
                    "WHERE (t.completed_at>=? AND t.completed_at<?) OR "
                    "(t.status='archived' AND t.completed_at IS NULL AND EXISTS "
                    "(SELECT 1 FROM task_events e WHERE e.task_id=t.id AND e.kind='archived' AND e.created_at>=? AND e.created_at<?))",
                    (since, end, since, end)).fetchone()[0]
                if earliest is not None:
                    since = min(since, earliest)
        except sqlite3.Error:
            errors.add('boards')
    events = (None, [], [])
    try:
        events = retry(lambda: read_events(api, home, since, now))
    except sqlite3.Error:
        errors.add('events')
    projects = api.native_projects()
    resolve = folder_resolver(api)
    units, cards, all_usage = [], [], []
    usage_of, card_sessions = {}, collections.defaultdict(list)
    with closing(turns_cache(home)) as cache:
        cache.execute('DELETE FROM turns WHERE activity<?', (now - 90 * 86400,))
        cache.commit()
        try:
            stores = list(session_stores(home))
        except Exception:  # noqa: BLE001 (a Hermes without the storage interface)
            stores = []
            errors.add('sessions')
        for profile, store in stores:
            try:
                rows, known, usage = retry(lambda: read_sessions(api, profile, store, since, now))  # noqa: B023 (called at once)
                known.update((s['id'], s) for s in rows)
                for s in rows:
                    s['project'] = session_project(s, known, resolve)
                    if s['source'] == 'kanban':
                        card_sessions[profile].append(s)
                recent = {s['id'] for s in rows if s['source'] == 'kanban'}
                for u in usage:
                    if u['session_id'] in recent:
                        entry = usage_of.setdefault((str(store), u['session_id']), {'tokens': 0, 'cost': None})
                        entry['tokens'] += tokens(u)
                        cost = api_cost(u, errors)
                        if cost is not None:
                            entry['cost'] = (entry['cost'] or 0) + cost
                all_usage += usage
                # Earlier card runs need their sessions and usage, not unrelated old chat turns.
                metric_rows = [s for s in rows if s['ended_at'] is None or s['ended_at'] >= metrics_since]
                units += retry(lambda: session_units(api, cache, store, metric_rows, events[1], now))  # noqa: B023 (called at once)
            except sqlite3.Error:
                errors.add('sessions')
    for board in api.kb.list_boards(include_archived=False):
        slug = board['slug']
        path = api.kb.kanban_home() / 'kanban.db' if slug == 'default' else api.kb.board_dir(slug) / 'kanban.db'
        if not path.exists():
            continue
        try:
            found, closed = retry(lambda: read_board(api, slug, path, projects, card_sessions, usage_of, since, now))  # noqa: B023 (called at once)
            units += found
            cards += closed
        except sqlite3.Error:
            errors.add('boards')
    for u in units:
        u['start'], u['end'] = round(u['start']), round(u['end'])
    add_work(cards, units)
    facts = api.metric_facts(int(now), since=int(since))
    daily = []
    daily_events = (events[0], events[1], [a for a in events[2] if events[0] is not None and a['ts'] >= events[0]])
    for i in range(chart_days):
        day = chart_start + timedelta(days=i)
        a, b = day.timestamp(), min(now, (day + timedelta(days=1)).timestamp())
        spent_day = period_tokens(all_usage, a, b)
        result = values(api, units, facts, cards, spent_day, daily_events, a, b, False, scoped)
        daily.append(dict(day=day.date().isoformat(), **{k: result[k] for k in DAILY_FIELDS}))
    # The charts read further back than the two periods; their figures keep to their own dates.
    units = [u for u in units if u['start'] >= previous or u['end'] > previous]
    cards = [dict(c) for c in cards if c['at'] >= previous]
    events = (events[0], [w for w in events[1] if w[2] >= previous], [a for a in events[2] if a['ts'] >= previous])
    alone = {(f['board'], f['task_id']): f['alone'] for f in facts['deliveries']}
    spent = period_tokens(all_usage, start, end)
    spent_before = period_tokens(all_usage, previous, start)
    current = [u for u in units if u['start'] < end and (u['end'] > start or u['start'] >= start)]
    shown = sorted((c for c in cards if start <= c['at'] < end), key=lambda c: -c['at'])
    in_period = [a for a in events[2] if start <= a['ts'] < end]
    window = values(api, units, facts, cards, spent, events, start, end, False, scoped)
    names = {p.slug: p.name for p in projects}
    per_project = []
    for slug in {u['project'] for u in current} | {c['project'] for c in shown}:
        own = lambda items: [i for i in items if i['project'] == slug]  # noqa: B023 (called in this turn)
        project_facts = {k: [f for f in v if (f['project'].slug if f['project'] else '') == slug] for k, v in facts.items()}
        figures = values(api, own(units), project_facts, own(cards), None, events, start, end, False, scoped)
        # A question or an approval is recorded per session, not per project.
        figures.update(blocked_s=None, waits=None, approvals=None)
        per_project.append(dict(figures, slug=slug, name=names.get(slug, '')))
    per_project.sort(key=lambda p: (-p['deliveries'], -p['requests'], not p['slug'], p['name'].lower()))
    return {'generated_at': round(time.time()), 'days': days, 'start': start, 'end': end, 'recorded_since': events[0],
            'window': window, 'previous': values(api, units, facts, cards, spent_before, events, previous, start, True, scoped),
            'projects': per_project, 'daily': daily,
            'cards': [dict(c, project={'slug': c['project'], 'name': names.get(c['project'], c['project'])} if c['project'] else None,
                           without_owner=alone.get((c['board'], c['task_id']))) for c in shown[:CARDS_MAX]],
            'cards_total': len(shown), 'approvals': approval_detail(in_period, events[0] is not None), 'errors': sorted(errors)}


# --- the route's side -------------------------------------------------------------------------------

_children, _failed, _lock = {}, {}, threading.Lock()


def start_child(days, home, start_date=None, end_date=None):
    """One low-priority calculation per period; the child's own lock covers a second dashboard."""
    env = {k: v for k, v in os.environ.items() if k not in KANBAN_ENV}
    env['HERMES_HOME'] = str(active_home())  # a scoped profile lives in a context variable, which a child does not inherit
    env['PYTHONPATH'] = os.pathsep.join(p for p in sys.path if p)
    args = [sys.executable, str(Path(__file__).with_name('plugin_api.py').resolve()), 'indicators', '--days', str(days), '--home', str(home)]
    if start_date:
        args += ['--start-date', start_date, '--end-date', end_date]
    return subprocess.Popen(args, env=env, stdin=subprocess.DEVNULL,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
                            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0) | getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0))


def missed_goals(window, goals):
    out = []
    for key, (field, scale, minimum) in GOALS.items():
        value, goal = (window or {}).get(field), goals.get(key)
        if value is not None and goal is not None and (value < goal * scale if minimum else value > goal * scale):
            out.append(key)
    return out


def read(api, days, start_date=None, end_date=None):
    """The last result for this period, with the current goals; starts a calculation when it is missing or old."""
    home, now, result, stamp = active_home(), time.time(), None, 0
    key = f'{start_date}_{end_date}' if start_date else days
    if start_date:
        days = (datetime.fromisoformat(end_date).date() - datetime.fromisoformat(start_date).date()).days + 1
    path = database('indicators', home)
    if path.exists():
        try:
            with closing(api.ro(path)) as db:
                row = db.execute('SELECT ts, data FROM range_results WHERE range_key=?' if start_date else 'SELECT ts, data FROM results WHERE days=?', (key,)).fetchone()
            if row:
                stamp, result = row[0], json.loads(row[1])
        except (sqlite3.Error, ValueError):
            pass
    running = (str(path), key)  # one calculation per scope and period
    with _lock:
        child = _children.get(running)
        if child and child.poll() is not None:
            if child.returncode:
                _failed[running] = now
            else:
                _failed.pop(running, None)
            del _children[running]
            child = None
        if not child and now - stamp > FRESH_S and now - _failed.get(running, 0) > RETRY_S:
            child = _children[running] = start_child(days, home, start_date, end_date) if start_date else start_child(days, home)
    empty = {'generated_at': None, 'days': days, 'start': now - days * 86400, 'end': now, 'recorded_since': None, 'window': None, 'previous': None,
             'projects': [], 'cards': [], 'cards_total': 0, 'approvals': approval_detail([], False), 'errors': []}
    goals = api.config()['goals']
    return dict(result or empty, warming=child is not None, failed=result is None and child is None, goals=goals,
                shared=not partial(home),
                missed=missed_goals(result and result['window'], goals))


def main(api, argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--days', type=int, default=7)
    parser.add_argument('--home', type=Path, default=None, help="Profile's Hermes home; the dashboard passes its own")
    parser.add_argument('--start-date')
    parser.add_argument('--end-date')
    args = parser.parse_args(argv)
    days, home = args.days, args.home or active_home()
    if hasattr(os, 'nice'):
        os.nice(10)
    for name in KANBAN_ENV:  # a worker's own board must not stand for every board
        os.environ.pop(name, None)
    shared, path = shares_profiles(home), database('indicators', home)
    path.parent.mkdir(parents=True, exist_ok=True)
    key = f'{args.start_date}_{args.end_date}' if args.start_date else days
    with ExitStack() as stack:
        lock = stack.enter_context(open(path.with_name(f'{path.stem}-{key}.lock'), 'w'))
        try:
            stack.enter_context(pilotage_lock.locked(lock, nonblocking=True))
        except BlockingIOError:
            return
        result = calculate(api, days, home=home, start_date=args.start_date, end_date=args.end_date)
        if shares_profiles(home) != shared:  # changed meanwhile: these figures mix both scopes
            return
        with closing(turns_cache(home, path)) as db:
            db.execute('INSERT OR REPLACE INTO range_results VALUES (?,?,?)' if args.start_date else 'INSERT OR REPLACE INTO results VALUES (?,?,?)', (key, time.time(), json.dumps(result)))
            db.commit()


if __name__ == '__main__':
    from pilotage_store import exec_api
    exec_api('indicators')
