"""Read-only queue and card inspection across native Kanban boards."""
import base64
import io
import json
import sqlite3
import zipfile
import mimetypes
import re
import shlex
import time
from collections import Counter
from contextlib import closing
from pathlib import Path

import yaml
from hermes_cli import kanban_db as kb, projects_db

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
    load_config_readonly = lambda: {}
try:
    from hermes_cli.profiles import get_profile_dir, list_profile_names
except ImportError:
    get_profile_dir = lambda name: None
    list_profile_names = lambda: []


def editable(kanban):
    try:
        from hermes_cli.config import atomic_config_replace, get_config_path, is_managed, user_config_edit  # noqa: F401 (the write needs them)
        from hermes_cli.config_store import check_key_write_locks
        if is_managed() or not isinstance(kanban, dict):
            return False
        check_key_write_locks(get_config_path().parent, sets=('kanban.max_in_progress', 'kanban.max_spawn'))
        return True
    except Exception:
        return False


def change_limit(maximum, restore):
    from hermes_cli.config import atomic_config_replace, get_config_path, is_managed, user_config_edit
    from hermes_cli.config_store import check_key_write_locks
    path = get_config_path()
    if is_managed():
        raise ValueError('Hermes configuration is managed and cannot be edited.')
    with user_config_edit(path) as doc:
        kanban = doc.get('kanban', {})
        if not isinstance(kanban, dict):
            raise ValueError('Hermes kanban configuration is not a mapping.')
        previous = {key: kanban.get(key) for key in ('max_in_progress', 'max_spawn')}
        values = restore if restore is not None else {'max_in_progress': maximum}
        if restore is None and type(kanban.get('max_spawn')) is int and kanban['max_spawn'] > 0:
            values['max_spawn'] = maximum
        check_key_write_locks(path.parent, sets=[f'kanban.{k}' for k, v in values.items() if v is not None],
                              unsets=[f'kanban.{k}' for k, v in values.items() if v is None])
        for key, value in values.items():
            if value is None:
                kanban.pop(key, None)
            else:
                kanban[key] = value
        doc['kanban'] = kanban
        atomic_config_replace(path, doc)
    return previous


def settings():
    try:
        cfg = load_config_readonly() or {}
        kanban = cfg.get('kanban', {})
        can_edit = editable(kanban)
        if not isinstance(kanban, dict):
            kanban = {}
    except Exception:
        cfg, kanban, can_edit = {}, {}, False
    explicit = kanban.get('max_in_progress')
    explicit = explicit if type(explicit) is int and explicit > 0 else None
    try:
        maximum = dispatch.resolve_max_in_progress(explicit) if dispatch else None
    except Exception:
        maximum = None
    if type(maximum) is not int or maximum < 1:
        maximum = None
    source = 'config' if explicit else ('derived' if maximum is not None else 'unknown')
    cap = kanban.get('max_in_progress_per_profile')
    cap = cap if type(cap) is int and cap > 0 else None
    spawn = kanban.get('max_spawn')
    spawn = spawn if type(spawn) is int else None
    try:
        advised = dispatch.derive_default_max_in_progress() if dispatch else None
    except Exception:
        advised = None
    interval = kanban.get('dispatch_interval_seconds', 60)
    if type(interval) not in (int, float) or interval <= 0:
        interval = 60
    return {'max': maximum, 'source': source, 'per_profile': cap, 'max_spawn': spawn,
            'paused': spawn == 0, 'advised': advised, 'interval': interval, 'editable': can_edit}, cfg


def epoch(value):
    if value is None:
        return None
    try:
        return kb._to_epoch(value) if hasattr(kb, '_to_epoch') else int(value)
    except (ValueError, TypeError, OverflowError):
        return None


def model_for(task):
    model = provider = None
    if task.assignee:
        try:
            data = yaml.safe_load((get_profile_dir(task.assignee) / 'config.yaml').read_text(encoding='utf-8')) or {}
            spec = data.get('model') or {}
            if isinstance(spec, dict):
                model, provider = spec.get('default'), spec.get('provider')
        except (OSError, ValueError, TypeError, AttributeError, yaml.YAMLError):
            pass
    return task.model_override or model, task.provider_override or provider


def board_path(slug):
    return kb.kanban_home() / 'kanban.db' if slug == 'default' else kb.board_dir(slug) / 'kanban.db'


def get_projects(ro):
    path = projects_db.projects_db_path()
    if not path.exists():
        return []
    with closing(ro(path)) as conn:
        return projects_db.list_projects(conn, include_archived=False)


def parents(conn, task):
    result = []
    for pid in kb.parent_ids(conn, task.id):
        parent = kb.get_task(conn, pid)
        if parent:
            result.append({'task_id': parent.id, 'title': parent.title, 'status': parent.status})
    return result


def quota_info(conn, task):
    runs = conn.execute('SELECT outcome, ended_at, error FROM task_runs WHERE task_id=? AND ended_at IS NOT NULL ORDER BY ended_at DESC, id DESC', (task.id,)).fetchall()
    latest = runs[0] if runs else None
    stamped = (task.last_failure_error or '').lower()
    if not ((latest and latest['outcome'] == 'rate_limited') or 'quota wall' in stamped or 'rate-limited' in stamped):
        return False, None
    since = epoch(latest['ended_at']) if latest else None
    if latest and latest['outcome'] == 'rate_limited':
        for run in runs:
            if run['outcome'] != 'rate_limited':
                break
            since = epoch(run['ended_at']) or since
    return True, since


def activities(sessions, ro, now):
    """What each running card's worker does now, from its last tool call; never a message's content."""
    groups, result = {}, {}
    if not sessions:
        return result
    try:
        from pilotage_indicators import session_stores
        stores = {path.resolve() for _, path in session_stores(kb.kanban_home())}
    except Exception:
        return result
    for key, payload in sessions.items():
        try:
            data = json.loads(payload or '{}')
            path = Path(data['db']).resolve()
            if path not in stores or not isinstance(data['session_id'], str):
                continue
            groups.setdefault(path, []).append((key, data['session_id']))
        except (ValueError, KeyError, TypeError, OSError):
            continue
    for path, group in groups.items():
        try:
            with closing(ro(path)) as conn:
                conn.execute('PRAGMA busy_timeout=1000')
                for key, session in group:
                    rows = conn.execute('SELECT role, tool_name, tool_calls, timestamp FROM messages WHERE session_id=? ORDER BY id DESC LIMIT 4', (session,)).fetchall()
                    if not rows:
                        continue
                    last = epoch(rows[0]['timestamp'])
                    if last is not None and now - last > 900:
                        result[key] = 'idle'
                        continue
                    for row in rows:
                        name = None
                        if row['role'] == 'assistant' and row['tool_calls']:
                            try:
                                calls = json.loads(row['tool_calls'])
                                name = calls[-1]['function']['name']
                            except (ValueError, TypeError, KeyError, IndexError):
                                pass
                        elif row['role'] == 'tool':
                            name = row['tool_name']
                        if not isinstance(name, str):
                            continue
                        name = re.sub(r'^mcp__.*?__', '', name)
                        if name == 'kanban_heartbeat':
                            continue
                        if name in ('write_file', 'patch', 'skill_manage', 'memory') or name.startswith(('kanban_comment', 'kanban_complete', 'kanban_create')):
                            result[key] = 'write'
                        elif name in ('read_file', 'search_files', 'skill_view', 'session_search') or name.startswith(('kanban_show', 'kanban_list')):
                            result[key] = 'read'
                        elif name.startswith(('web_', 'browser_')) or name in ('vision_analyze', 'computer_use'):
                            result[key] = 'browse'
                        elif name == 'delegate_task':
                            result[key] = 'delegate'
                        else:
                            result[key] = 'run'
                        break
        except (sqlite3.Error, OSError):
            continue
    return result


def build(ro, mapping, readable, tr, config, is_me):
    now = int(time.time())
    limit, cfg = settings()
    projects = get_projects(ro)
    boards = [b['slug'] for b in kb.list_boards(include_archived=False)]
    profiles = set(list_profile_names())
    entries, mine, blocked, scheduled, done, sessions = [], [], [], [], [], {}
    def base_for(task, board):
        project = mapping(task, board, projects)
        return {'board': board, 'task_id': task.id, 'title': readable(task.title),
                'project': project.name if project else tr('no_project'),
                'project_slug': project.slug if project else None, 'assignee': task.assignee}
    for board in boards:
        path = board_path(board)
        if not path.exists():
            continue
        with closing(ro(path)) as conn:
            recent = conn.execute("SELECT * FROM tasks WHERE status='done' AND completed_at>=? ORDER BY completed_at DESC LIMIT 30", (now-900,)).fetchall()
            for row in recent:
                task = kb.Task.from_row(row)
                base = base_for(task, board)
                base.pop('assignee')
                done.append(dict(base, completed_at=epoch(task.completed_at)))
            tasks = [(status, task) for status in ('running', 'ready', 'blocked', 'scheduled') for task in kb.list_tasks(conn, status=status, include_archived=False)]
            for status, task in tasks:
                base = base_for(task, board)
                if status == 'blocked':
                    event = conn.execute("SELECT created_at FROM task_events WHERE task_id=? AND kind='blocked' ORDER BY id DESC LIMIT 1", (task.id,)).fetchone()
                    (mine if is_me(task) else blocked).append(dict(base, since=epoch(event['created_at']) if event else None))
                    continue
                if status == 'scheduled':
                    scheduled.append(dict(base, until=epoch(getattr(task, 'scheduled_until', None))))
                    continue
                if status == 'running':
                    event = conn.execute("SELECT payload FROM task_events WHERE task_id=? AND kind='owner_admitted' ORDER BY id DESC LIMIT 1", (task.id,)).fetchone()
                    if event:
                        sessions[(board, task.id)] = event['payload']
                p = parents(conn, task) if task.status == 'ready' and not task.claim_lock else []
                guard = check_respawn_guard(conn, task.id, lane='ready') if task.status == 'ready' and not task.claim_lock else None
                is_quota, since = quota_info(conn, task)
                entries.append((task, base, p, guard, is_quota, since))
    running = [entry for entry in entries if entry[0].status == 'running']
    by_profile = Counter(t.assignee for t, *_ in running if t.assignee)
    board_running = Counter(base['board'] for _, base, *_ in running)
    board_profile = Counter((base['board'], t.assignee) for t, base, *_ in running if t.assignee)
    try:
        pressure = dispatch._memory_pressure_level() if dispatch else 'unknown'
    except Exception:
        pressure = 'unknown'
    project_icons = {p.slug: getattr(p, 'icon', None) for p in projects}
    by_project = Counter((base['project'], base['project_slug']) for _, base, *_ in running)
    ready, stale, quota = [], [], []
    hours = config['queue']['stale_hours']
    hours = hours if hours > 0 else 2
    for task, base, p, guard, is_quota, since in entries:
        if task.status == 'running':
            last = epoch(task.last_heartbeat_at) or epoch(task.started_at)
            if last is not None and now - last > hours * 3600:
                stale.append(dict(base, last_seen=last, hours=round((now-last)/3600, 1)))
        elif not task.claim_lock:
            open_parents = [x for x in p if x['status'] != 'done']
            detail = ''
            parent_titles = ''
            if open_parents:
                key, detail = 'parent_open', ', '.join(x['task_id'] for x in open_parents)
                parent_titles = ', '.join(readable(x['title']) for x in open_parents)
            elif not task.assignee:
                key = 'no_assignee'
            elif task.assignee not in profiles:
                key, detail = 'unknown_profile', task.assignee
            elif guard:
                key = {'rate_limit_cooldown':'quota', 'blocker_auth':'quota', 'infrastructure_cooldown':'host_refused', 'recent_success':'recent_success', 'active_pr':'active_pr'}.get(guard, 'next_tick')
            elif is_quota:
                key = 'quota'  # cooldown over: the next try will likely hit the same quota
            elif limit.get('max_spawn') is not None and board_running[base['board']] >= limit['max_spawn']:
                key = 'board_full'
            elif limit['max'] is not None and len(running) >= limit['max']:
                key = 'host_full'
            elif pressure == 'critical':
                key = 'memory_critical'
            elif limit['per_profile'] and board_profile[(base['board'], task.assignee)] >= limit['per_profile']:
                key = 'profile_full'
            elif pressure == 'elevated':
                key = 'memory_elevated'
            elif pressure != 'ok' or limit.get('source') == 'unknown':
                key = 'unknown'
            else:
                key = 'next_tick'
            reason = tr('queue_' + key, detail=parent_titles if key == 'parent_open' else detail, assignee=task.assignee, count=board_profile[(base['board'], task.assignee)], cap=limit['per_profile'], maximum=limit['max'], running=len(running), board_running=board_running[base['board']], board_cap=limit.get('max_spawn'))
            ready.append(dict(base, reason=reason, reason_key=key, detail=detail))
        if is_quota:
            model, provider = model_for(task)
            alias, replacement, replacement_provider = None, '<model>', '<provider>'
            for name, value in (cfg.get('model_aliases') or {}).items():
                if isinstance(value, dict) and value.get('provider') and value.get('model') and value['provider'] != provider:
                    alias, replacement, replacement_provider = name, value['model'], value['provider']
                    break
            command = 'hermes kanban --board {} set-model {} {} --provider {}'.format(*(shlex.quote(str(x)) for x in (base['board'], task.id, replacement, replacement_provider)))
            quota.append(dict(base, model=model, provider=provider, since=since, command=command, alias=alias))
    activity = activities(sessions, ro, now)
    stale_ids = {(x['board'], x['task_id']) for x in stale}
    work = [dict(base, started_at=epoch(task.started_at), activity=activity.get((base['board'], task.id), 'think'),
                 stale=(base['board'], task.id) in stale_ids) for task, base, *_ in running]
    work.sort(key=lambda x: (x['started_at'] is None, x['started_at'] or 0))
    scheduled.sort(key=lambda x: (x['until'] is None, x['until'] or 0))
    done.sort(key=lambda x: x['completed_at'] or 0, reverse=True)
    house = {'work': work, 'ready': ready, 'mine': mine, 'blocked': blocked,
             'scheduled': {'next': scheduled[:6], 'more': max(0, len(scheduled)-6)}, 'done': done[:30]}
    return {'house':house, 'generated_at':now, 'limit':limit, 'running':{'total':len(running), 'by_project':[{'project':name, 'slug':slug, 'count':n, 'icon':project_icons.get(slug)} for (name, slug), n in by_project.items()], 'by_profile':dict(by_profile)}, 'ready':ready, 'stale':stale, 'quota':quota, 'stale_hours':hours, 'counts':{'running':len(running), 'ready':sum(t.status == 'ready' for t, *_ in entries)}, 'boards':boards}


# The card sheet (desktop/plugin.js CardSheet) shows what the Kanban's task dialog shows, read-only:
# body, every comment, attachments and a readable history. Worker plumbing (heartbeats, spawns,
# admissions) is left out; comments and attachments have their own sections.
HISTORY_KINDS = ('created', 'assigned', 'claimed', 'blocked', 'unblocked', 'promoted', 'specified', 'edited', 'scheduled',
                 'reclaimed', 'crashed', 'gave_up', 'review_requested', 'changes_requested', 'completed', 'archived', 'linked', 'unlinked')
HISTORY_LIMIT = 60
COMMENT_LIMIT = 200
ATTACHMENT_MAX = kb.KANBAN_ATTACHMENT_MAX_BYTES


def card_conn(board, task_id, ro):
    if not re.fullmatch(r't_[0-9a-f]{4,}', task_id) or board not in [b['slug'] for b in kb.list_boards(include_archived=False)]:
        return None
    path = board_path(board)
    return ro(path) if path.exists() else None


def history_detail(event):
    payload = event.payload if isinstance(event.payload, dict) else {}
    if event.kind == 'blocked' and payload.get('reason') == 'initial_status':
        return ''
    if event.kind in ('linked', 'unlinked'):
        return payload.get('parent') or ''
    for key in ('summary', 'reason', 'assignee', 'status'):
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()[:600]
    return ''


def card(board, task_id, ro, mapping, readable, tr, owner_authors):
    conn = card_conn(board, task_id, ro)
    if conn is None:
        return None
    projects = get_projects(ro)
    with closing(conn):
        task = kb.get_task(conn, task_id)
        if task is None:
            return None
        project = mapping(task, board, projects)
        model, provider = model_for(task)
        comments = kb.list_comments(conn, task.id)[-COMMENT_LIMIT:]
        attachments = kb.list_attachments(conn, task.id)
        history = [e for e in kb.list_events(conn, task.id) if e.kind in HISTORY_KINDS][-HISTORY_LIMIT:]
        return {'board':board, 'task_id':task.id, 'title':task.title, 'status':task.status, 'assignee':task.assignee, 'project':project.name if project else tr('no_project'),
                'body':(task.body or '')[:20000], 'created_at':epoch(task.created_at), 'started_at':epoch(task.started_at), 'completed_at':epoch(getattr(task, 'completed_at', None)),
                'last_heartbeat_at':epoch(task.last_heartbeat_at), 'last_failure_error':(task.last_failure_error or '')[:500], 'model':model, 'provider':provider, 'parents':parents(conn, task),
                'comments':[{'author':c.author, 'body':(c.body or '')[:8000], 'created_at':epoch(c.created_at), 'mine':(c.author or '').strip().lower() in owner_authors} for c in comments],
                'attachments':[{'id':a.id, 'filename':a.filename, 'content_type':a.content_type or mimetypes.guess_type(a.filename)[0] or '', 'size':a.size, 'created_at':epoch(a.created_at)} for a in attachments],
                'history':[{'kind':e.kind, 'detail':history_detail(e), 'created_at':epoch(e.created_at)} for e in history]}


ZIP_TOTAL_MAX = 100 * 1024 * 1024


class AttachmentsTooLarge(Exception):
    pass


def attachments_zip(board, task_id, ro):
    conn = card_conn(board, task_id, ro)
    if conn is None:
        return None
    with closing(conn):
        if kb.get_task(conn, task_id) is None:
            return None
        attachments = kb.list_attachments(conn, task_id)
    output = io.BytesIO()
    names = set()
    total = 0
    with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for att in attachments:
            if att.task_id != task_id:
                continue
            try:
                root = kb.attachments_root(board=board).resolve()
                stored = Path(att.stored_path).resolve()
                stored.relative_to(root)
                if not stored.is_file() or stored.stat().st_size > ATTACHMENT_MAX:
                    continue
                with stored.open('rb') as f:
                    data = f.read(ATTACHMENT_MAX + 1)
                if len(data) > ATTACHMENT_MAX:
                    continue
            except (ValueError, OSError):
                continue
            total += len(data)
            if total > ZIP_TOTAL_MAX:
                raise AttachmentsTooLarge()
            name = Path(att.filename.replace('\\', '/')).name
            if name in ('', '.', '..'):
                name = 'attachment'
            stem, suffix = Path(name).stem, Path(name).suffix
            unique, n = name, 2
            while unique in names:
                unique = f'{stem} ({n}){suffix}'
                n += 1
            names.add(unique)
            archive.writestr(unique, data)
    if not names:
        return None
    return {'filename': f'{task_id}-pieces-jointes.zip', 'content_type': 'application/zip',
            'count': len(names), 'data': base64.b64encode(output.getvalue()).decode('ascii')}


def attachment(board, task_id, attachment_id, ro):
    """One attachment of one card, as base64 (ctx.rest only carries JSON). The row must belong to
    that card and its file must sit under the board's attachments root, like the Kanban's download."""
    conn = card_conn(board, task_id, ro)
    if conn is None:
        return None
    with closing(conn):
        att = kb.get_attachment(conn, attachment_id)
    if att is None or att.task_id != task_id:
        return None
    try:
        root = kb.attachments_root(board=board).resolve()
        stored = Path(att.stored_path).resolve()
        stored.relative_to(root)
        if not stored.is_file() or stored.stat().st_size > ATTACHMENT_MAX:
            return None
        data = stored.read_bytes()
    except (ValueError, OSError):
        return None
    return {'id':att.id, 'filename':att.filename, 'content_type':att.content_type or mimetypes.guess_type(att.filename)[0] or 'application/octet-stream',
            'data':base64.b64encode(data).decode('ascii')}