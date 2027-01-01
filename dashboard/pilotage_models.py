"""Observed worker model responses, read without changing Kanban or session stores."""
import collections
import hashlib
import json
import re
import sqlite3
import uuid
from contextlib import closing
from pathlib import Path

import pilotage_config
import pilotage_indicators as indicators
import pilotage_queue as queue

kb = None  # Bound by plugin_api.py.

# Reasoning tokens per call. Set from 92 sessions of one model: first decile 143, median 395, last decile 775.
THINKING_NORMAL = 150
THINKING_INTENSE = 750
THINKING_MIN_CALLS = 5

_receipts_cache = {}


def thinking_level(reasoning_tokens, calls):
    """1 light, 2 normal, 3 intense; None without a measure (a provider that counts nothing leaves 0)."""
    if calls is None or calls < THINKING_MIN_CALLS or not reasoning_tokens:
        return None
    ratio = reasoning_tokens / calls
    return 1 if ratio < THINKING_NORMAL else 2 if ratio <= THINKING_INTENSE else 3


def _json(value):
    try:
        result = json.loads(value or '{}')
        return result if isinstance(result, dict) else {}
    except (ValueError, TypeError):
        return {}


def _receipts(filename):
    if not filename:
        return {}
    try:
        path = Path(filename).expanduser()
        stat = path.stat()
        key = (str(path), stat.st_mtime_ns, stat.st_size)
        if _receipts_cache.get('key') == key:
            return _receipts_cache['value']
        rows = collections.defaultdict(list)
        with path.open(encoding='utf-8') as stream:
            for line in stream:
                row = _json(line)
                if row.get('status') == 'completed' and isinstance(row.get('model_observed'), str) and row['model_observed'].strip() and isinstance(row.get('session'), str):
                    rows[row['session']].append(row)
        _receipts_cache.update(key=key, value=rows)
        return rows
    except (OSError, UnicodeError, ValueError):
        return {}


def _name(value):
    return re.sub(r'\[1m\]$', '', value.strip(), flags=re.IGNORECASE).strip() if isinstance(value, str) else ''


def _add_measure(measures, model, tokens, reasoning):
    if model not in measures:
        measures[model] = [tokens, reasoning]
    else:
        measures[model] = [a + b if a is not None and b is not None else None
                           for a, b in zip(measures[model], (tokens, reasoning))]


def _valid_count(value):
    return value if type(value) is int and value >= 0 else None


def _model_rows(counts, efforts=None, measures=None):
    result = []
    for name, count in sorted(counts.items(), key=lambda item: (-item[1], item[0])):
        if count > 0 and name:
            row = {'model': name, 'turns': count}
            if efforts is not None:
                row['efforts'] = sorted(efforts[name])
            tokens, reasoning = (measures or {}).get(name, (None, None))
            if tokens:
                row['tokens'] = tokens
            level = thinking_level(reasoning, count)
            if level:
                row['thinking'] = level
            result.append(row)
    return result


def read(cards, ro, home, settings):
    """Fetch up to 100 board/task pairs, grouping all database reads by board/profile."""
    boards = {b['slug'] for b in kb.list_boards(include_archived=False)}
    grouped = collections.defaultdict(list)
    for board, task_id in cards[:100]:
        if board in boards and re.fullmatch(r't_[0-9a-f]{4,}', task_id):
            grouped[board].append(task_id)
    results = {}
    for board, task_ids in grouped.items():
        path = queue.board_path(board)
        if not path.exists():
            continue
        try:
            with closing(ro(path)) as db:
                marks = ','.join('?' for _ in task_ids)
                effort_col = 'reasoning_effort' if 'reasoning_effort' in indicators.table_columns(db, 'tasks') else 'NULL AS reasoning_effort'
                valid = {r['id']: r['reasoning_effort'] for r in db.execute(f'SELECT id, {effort_col} FROM tasks WHERE id IN ({marks})', task_ids)}
                if not valid:
                    continue
                for tid in valid:
                    results[(board, tid)] = {'models': [], 'unmeasured': 0, 'runs': []}
                marks = ','.join('?' for _ in valid)
                rows = list(db.execute(f'SELECT id,task_id,profile,status,outcome,started_at,metadata FROM task_runs WHERE task_id IN ({marks}) ORDER BY started_at DESC, id DESC', list(valid)))
                admitted = {}
                try:
                    events = db.execute(f"SELECT run_id,payload FROM task_events WHERE task_id IN ({marks}) AND kind='owner_admitted' ORDER BY id", list(valid))
                    for event in events:
                        admitted[event['run_id']] = _json(event['payload']).get('session_id')
                except sqlite3.Error:
                    pass
                for r in rows:
                    session = _json(r['metadata']).get('worker_session_id') or admitted.get(r['id'])
                    run = {'id': r['id'], 'started_at': r['started_at'], 'profile': r['profile'] or 'default', 'status': r['status'], 'outcome': r['outcome'], 'models': [], 'unmeasured': 0, '_session': session, '_effort': valid[r['task_id']]}
                    results[(board, r['task_id'])]['runs'].append(run)
        except (sqlite3.Error, OSError):
            continue
    by_profile = collections.defaultdict(list)
    for result in results.values():
        for run in result['runs']:
            if run['_session']:
                by_profile[run['profile']].append(run)
    try:
        stores = dict(indicators.session_stores(home))
    except (OSError, ValueError, ImportError):
        stores = {}
    router = settings.get('router') or {}
    receipts = _receipts(router.get('receipts')) if router.get('provider') else {}
    for profile, runs in by_profile.items():
        if profile not in stores:
            continue
        try:
            with closing(ro(stores[profile])) as db:
                have = indicators.table_columns(db, 'session_model_usage')
                if not {'session_id', 'model', 'billing_provider', 'api_call_count'} <= have:
                    continue
                session_cols = indicators.table_columns(db, 'sessions')
                ids = list({run['_session'] for run in runs})
                marks = ','.join('?' for _ in ids)
                usage = collections.defaultdict(list)
                condition = " AND task=''" if 'task' in have else ''
                columns = [b + '_tokens' for b in indicators.BUCKETS] + ['reasoning_tokens']
                fields = ', '.join(f'CASE WHEN COUNT({c}) = COUNT(*) THEN SUM({c}) END AS {c}' if c in have else f'NULL AS {c}' for c in columns)
                query = f'SELECT session_id, model, billing_provider, SUM(api_call_count) AS calls, {fields} FROM session_model_usage WHERE session_id IN ({marks}){condition} GROUP BY session_id, model, billing_provider'
                for row in indicators.retry(lambda: list(db.execute(query, ids))):  # noqa: B023 (called at once)
                    usage[row['session_id']].append(row)
                sessions = {}
                if 'id' in session_cols:
                    fields = ','.join(c if c in session_cols else f'NULL AS {c}' for c in ('id', 'source', 'session_key', 'model_config', 'reasoning_tokens', 'api_call_count'))
                    sessions = {r['id']: r for r in indicators.retry(lambda: list(db.execute(f'SELECT {fields} FROM sessions WHERE id IN ({marks})', ids)))}  # noqa: B023 (called at once)
                for run in runs:
                    sid = run['_session']
                    session = sessions.get(sid)
                    if session:
                        run['_level'] = thinking_level(session['reasoning_tokens'], session['api_call_count'])
                    counts, efforts, measures = collections.Counter(), collections.defaultdict(set), {}
                    cfg = _json(session['model_config']) if session else {}
                    reasoning = cfg.get('reasoning_config') or {}
                    effort = reasoning.get('effort') if isinstance(reasoning, dict) else None
                    routed_calls = 0
                    for row in usage[sid]:
                        calls = max(0, row['calls'] or 0)
                        if not calls:
                            continue
                        if router.get('provider') and row['billing_provider'] == router['provider']:
                            routed_calls += calls
                        else:
                            model = _name(row['model'])
                            if model:
                                counts[model] += calls
                                buckets = [_valid_count(row[c]) for c in columns[:-1]]
                                _add_measure(measures, model, sum(buckets) if all(v is not None for v in buckets) else None, _valid_count(row['reasoning_tokens']))
                                if isinstance(effort, str) and effort:
                                    efforts[model].add(effort)
                    if routed_calls:
                        found = []
                        if session:
                            digest = lambda s: hashlib.sha256(s.encode()).hexdigest()
                            affinity = 'gwk_' + digest(f"{session['source']}|{session['session_key']}|")[:24]
                            fingerprint = digest(str(uuid.uuid5(uuid.NAMESPACE_URL, (router.get('session_prefix') or '') + affinity)))[:16]
                            found = receipts.get(fingerprint, [])
                        for row in found:
                            model = _name(row['model_observed'])
                            if model:
                                counts[model] += 1
                                receipt_usage = row.get('usage')
                                receipt_usage = receipt_usage if isinstance(receipt_usage, dict) else {}
                                details = receipt_usage.get('output_tokens_details')
                                details = details if isinstance(details, dict) else {}
                                _add_measure(measures, model, _valid_count(receipt_usage.get('total_tokens')), _valid_count(details.get('reasoning_tokens')))
                                effort = row.get('effort_transmitted') or row.get('effort_requested')
                                if isinstance(effort, str) and effort:
                                    efforts[model].add(effort)
                        run['unmeasured'] = max(0, routed_calls - len(found))
                    run['_measures'] = measures
                    run['models'] = _model_rows(counts, efforts, measures)
        except (sqlite3.Error, OSError, ValueError, TypeError):
            continue
    for result in results.values():
        counts, seen, measures = collections.Counter(), set(), {}
        running = next((r for r in result['runs'] if r['status'] == 'running'), None)
        if running and running.get('_level'):
            thinking = {'level': running['_level']}
            # A level exists only when this profile's sessions are in scope, so its config is too.
            root = pilotage_config.root_of(home)
            folder = root if running['profile'] == 'default' else root / 'profiles' / running['profile']
            effort = running['_effort'] or pilotage_config.read_effort(folder / 'config.yaml')
            if effort:
                thinking['effort'] = effort
            result['thinking'] = thinking
        for run in result['runs']:
            run.pop('_level', None)
            run.pop('_effort', None)
            session = run.pop('_session', None)
            run_measures = run.pop('_measures', {})
            if session in seen:  # a resumed run shares its session, whose turns are already counted
                continue
            if session:
                seen.add(session)
            result['unmeasured'] += run['unmeasured']
            for model in run['models']:
                counts[model['model']] += model['turns']
                _add_measure(measures, model['model'], *run_measures.get(model['model'], (None, None)))
        result['models'] = _model_rows(counts, measures=measures)
    return results
