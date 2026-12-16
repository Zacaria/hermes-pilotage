#!/usr/bin/env python3
"""Apply queued dashboard changes to Buffer and export a local snapshot."""
import argparse
import fcntl
import json
import os
import re
import sys
import tempfile
import time as time_mod
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone, time
from pathlib import Path
from zoneinfo import ZoneInfo

import importlib.util
_spec = importlib.util.spec_from_file_location('pilotage_buffer_config', Path(__file__).resolve().parent / 'dashboard' / 'pilotage_config.py')
_config_module = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_config_module)
load_pilotage_config = _config_module.load_config
HOME_H = _config_module.home()
_settings = load_pilotage_config()[0]
_communications = _settings['communications']
D = Path(_communications['data_dir'] or HOME_H / 'pilotage').expanduser()
STATE = Path(_communications['validation_state'] or D / 'validated.json').expanduser()
ORG = _communications['organization_id']
CHANNELS = _communications['channels']
PARIS = ZoneInfo(_config_module.timezone_name(_settings))
PROJECTS = _communications['projects']
SLOTS = _communications['slots']
MODEL_ALIAS = _communications['adapt_model_alias']


def _tr(key):
    # Share the dashboard catalog without importing the API or bootstrapping Hermes.
    spec = importlib.util.spec_from_file_location('pilotage_messages', Path(__file__).resolve().parent / 'dashboard' / 'pilotage_messages.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    language = load_pilotage_config()[0].get('language', 'en')
    return module.MESSAGES.get(language, {}).get(key, module.MESSAGES['en'].get(key, key))


def read(path, default):
    try:
        with path.open(encoding='utf-8') as f: return json.load(f)
    except FileNotFoundError: return default


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, name = tempfile.mkstemp(dir=path.parent, prefix='.buffer-sync-')
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False); f.flush(); os.fsync(f.fileno())
        os.replace(name, path)
    finally:
        if os.path.exists(name): os.unlink(name)


@contextmanager
def lock(path, nonblocking=False):
    fd = os.open(path, os.O_CREAT | os.O_RDWR, 0o600)
    with os.fdopen(fd, 'a+') as f:
        fcntl.flock(f, fcntl.LOCK_EX | (fcntl.LOCK_NB if nonblocking else 0))
        try: yield
        finally: fcntl.flock(f, fcntl.LOCK_UN)


def queue_update(fn):
    with lock(D / 'communications-queue.lock'):
        path = D / 'communications-queue.json'; data = read(path, {'items': []})
        result = fn(data['items']); write(path, data); return result


def update_item(item):
    def update(items):
        for i, existing in enumerate(items):
            if existing['id'] == item['id']:
                items[i] = item; return
        raise ValueError(_tr('buffer_message_0'))
    queue_update(update)


def log(item, outcome):
    fd = os.open(D / 'buffer-sync.log', os.O_CREAT | os.O_APPEND | os.O_WRONLY, 0o600)
    with os.fdopen(fd, 'a', encoding='utf-8') as f:
        f.write(f"{item.get('id', '-')} {item.get('kind', '-')} {outcome}\n")


def parse_date(value):
    if not value: return None
    date = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if date.tzinfo is None: raise ValueError(_tr('buffer_message_1'))
    return date


def paris(date): return date.astimezone(PARIS).isoformat(timespec='seconds')
def utc(date): return date.astimezone(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z') if date else None


def runtime():
    root = str(Path.home() / '.hermes' / 'hermes-agent')
    if root not in sys.path: sys.path.insert(0, root)
    import hermes_bootstrap  # noqa: F401


def buffer_caller():
    runtime()
    from tools.mcp_tool_discovery import discover_mcp_tools
    from tools.mcp_tool_handlers import _make_tool_handler
    names = discover_mcp_tools(['buffer'])
    if not {f'mcp__buffer__{n}' for n in ('list_posts','get_post','edit_post','create_post')}.issubset(names):
        raise RuntimeError(_tr('buffer_message_2'))
    def call(name, args):
        envelope = json.loads(_make_tool_handler('buffer', name, 60)(args))
        if not isinstance(envelope, dict) or envelope.get('error') or not isinstance(envelope.get('result'), str):
            raise RuntimeError(_tr('buffer_message_3'))
        data, _ = json.JSONDecoder().raw_decode(envelope['result'].lstrip())
        if not isinstance(data, dict) or data.get('error'): raise RuntimeError(_tr('buffer_message_3'))
        return data
    return call


def model(prompt):
    runtime()
    from hermes_cli.config import load_config
    from hermes_cli.runtime_provider import resolve_runtime_provider
    from run_agent import AIAgent
    if not MODEL_ALIAS: raise Refusal('Post adaptation is disabled.')
    alias = load_config()['model_aliases'][MODEL_ALIAS]
    name = alias.get('model') or alias.get('default')
    provider = resolve_runtime_provider(requested=alias['provider'], target_model=name)
    if provider.get('provider') != alias['provider']: raise RuntimeError(_tr('buffer_message_4'))
    agent = AIAgent(model=name, provider=provider['provider'], api_mode=provider.get('api_mode'), base_url=provider.get('base_url'), api_key=provider.get('api_key'), credential_pool=provider.get('credential_pool'), enabled_toolsets=[], quiet_mode=True, skip_context_files=True, skip_memory=True, skip_background_review=True, max_iterations=1)
    if agent.tools != [] or agent.valid_tool_names != set(): raise RuntimeError(_tr('buffer_message_5'))
    return agent.run_conversation(user_message=prompt).get('final_response', '').strip()


def call(buffer, name, args):
    result = buffer(name, args)
    if not isinstance(result, dict) or result.get('error'): raise RuntimeError(_tr('buffer_message_6'))
    return result


def posts(buffer, statuses, channels=None):
    found = []; after = None; seen = set()
    while True:
        args = {'organizationId': ORG, 'channelIds': channels or list(CHANNELS.values()), 'status': statuses}
        if after: args['after'] = after
        page = call(buffer, 'list_posts', args)
        found.extend(edge['node'] for edge in page['edges'])
        info = page.get('pageInfo') or {}
        if not info.get('hasNextPage'): return found
        after = info.get('endCursor')
        if not after or after in seen: raise RuntimeError(_tr('buffer_message_7'))
        seen.add(after)


def move(buffer, post_id, due_at_dt, keep_draft, now):
    if not due_at_dt > now: raise Refusal(_tr('buffer_message_8'))
    return call(buffer, 'edit_post', {'postId': post_id, 'mode': 'customScheduled', 'dueAt': paris(due_at_dt), 'saveToDraft': keep_draft})


def get(buffer, post_id): return call(buffer, 'get_post', {'postId': post_id})
def validations(): return read(STATE, {'validated_post_ids': []})
def set_validated(post_id, value):
    state = validations(); ids = state.setdefault('validated_post_ids', [])
    if value and post_id not in ids: ids.append(post_id)
    if not value: state['validated_post_ids'] = [x for x in ids if x != post_id]
    write(STATE, state)


def links(): return read(D / 'communications-links.json', {'pairs': []})
def pair_id(post_id):
    for a, b in links()['pairs']:
        if post_id == a: return b
        if post_id == b: return a
    return None


def bind(source, target, channel):
    data = links(); pair = [source, target] if channel == 'x' else [target, source]
    if pair not in data['pairs']: data['pairs'].append(pair); write(D / 'communications-links.json', data)
    if source in validations().get('validated_post_ids', []): set_validated(target, True)


def verify(before, after, date, draft):
    if (parse_date(after.get('dueAt')) != date or after.get('status') != ('draft' if draft else 'scheduled') or after.get('channelId') != before.get('channelId') or after.get('text') != before.get('text')):
        raise RuntimeError(_tr('buffer_message_9'))


class Refusal(Exception): pass


def process(item, buffer, generator, now):
    args = item['args']; kind = item['kind']
    if kind == 'review':
        p = get(buffer, args['post_id']); new = args.get('text')
        if new is not None:
            new = new.strip()
            if not new: raise Refusal(_tr('buffer_message_10'))
            if len(new) > 3000: raise Refusal(_tr('buffer_message_11'))
            if p.get('channelId') == CHANNELS.get('x') and len(new) > 280: raise Refusal(_tr('buffer_message_12'))
        if not (new is not None and p.get('text') == new) and p.get('text') != args['expected']:
            raise Refusal(_tr('buffer_message_13'))
        status = p.get('status')
        if status not in ('draft', 'scheduled'): raise Refusal(_tr('buffer_message_14'))
        if args.get('validate') and status != 'draft': raise Refusal(_tr('buffer_message_15'))
        before = args.get('_review_before')
        if before and (p.get('status') != before['status'] or p.get('channelId') != before['channelId'] or parse_date(p.get('dueAt')) != parse_date(before['dueAt'])):
            raise RuntimeError(_tr('buffer_message_9'))
        edited = new is not None and new != p.get('text')
        if edited:
            if not before:
                args['_review_before'] = {'status':status, 'channelId':p.get('channelId'), 'dueAt':p.get('dueAt')}
                update_item(item)
            call(buffer, 'edit_post', {'postId':p['id'], 'text':new, 'saveToDraft':status == 'draft'})
            after = get(buffer, p['id'])
            if (after.get('text') != new or after.get('status') != status or after.get('channelId') != p.get('channelId') or parse_date(after.get('dueAt')) != parse_date(p.get('dueAt'))):
                raise RuntimeError(_tr('buffer_message_9'))
        if args.get('validate'): set_validated(p['id'], True)
        return {'post_id':p['id'], 'edited':edited or (new is not None and new != args['expected']), 'validated':bool(args.get('validate'))}
    if kind == 'swap':
        a, b = get(buffer, args['a']), get(buffer, args['b'])
        if a['channelId'] != b['channelId'] or any(p['status'] not in ('draft','scheduled') for p in (a,b)):
            raise Refusal(_tr('buffer_message_16'))
        if '_moves' not in args:
            dates = [parse_date(p.get('dueAt')) for p in (a,b)]
            if any(not d or d <= now + timedelta(minutes=15) for d in dates): raise Refusal(_tr('buffer_message_17'))
            scheduled = len(posts(buffer, ['scheduled'])); valid = validations().get('validated_post_ids', [])
            moves = []
            for p, date in ((a, dates[1]), (b, dates[0])):
                draft = p['status'] == 'draft'
                if draft and p['id'] in valid and date <= now + timedelta(days=7) and scheduled < 9:
                    draft = False; scheduled += 1
                moves.append({'id':p['id'], 'due_at':date.isoformat(), 'draft':draft, 'channelId':p['channelId'], 'text':p['text']})
            args['_moves'] = moves; update_item(item)
        result = {}
        for key, entry in zip(('a','b'), args['_moves']):
            date = parse_date(entry['due_at'])
            if date <= now + timedelta(minutes=15): raise Refusal(_tr('buffer_message_17'))
            current = get(buffer, entry['id'])
            if current.get('channelId') != entry['channelId'] or current.get('text') != entry['text']: raise Refusal(_tr('buffer_message_18'))
            if parse_date(current.get('dueAt')) != date or current.get('status') != ('draft' if entry['draft'] else 'scheduled'):
                move(buffer, entry['id'], date, entry['draft'], now)
            actual = get(buffer, entry['id']); verify(entry, actual, date, entry['draft'])
            result[key] = {'due_at':utc(date), 'status':actual['status']}
        return result
    if kind == 'remove_channel':
        p = get(buffer, args['post_id'])
        if p['status'] == 'scheduled':
            date = parse_date(p.get('dueAt'))
            if not date or date <= now + timedelta(minutes=15): raise Refusal(_tr('buffer_message_17'))
            move(buffer, p['id'], date, True, now)
        elif p['status'] != 'draft': raise Refusal(_tr('buffer_message_19'))
        if get(buffer, p['id']).get('status') != 'draft': raise RuntimeError(_tr('buffer_message_9'))
        set_validated(p['id'], False); return {'post_id':p['id']}
    if kind != 'add_channel': raise Refusal(_tr('buffer_message_20'))
    source = get(buffer, args['post_id']); channel = args['channel']
    if channel not in CHANNELS or source['channelId'] == CHANNELS[channel]: raise Refusal(_tr('buffer_message_21'))
    linked = pair_id(source['id'])
    if linked:
        target = get(buffer, linked)
        if target.get('channelId') != CHANNELS[channel]: raise Refusal(_tr('buffer_message_22'))
        bind(source['id'], linked, channel); return {'post_id':linked, 'due_at':target.get('dueAt')}
    if item['state'] == 'uncertain':
        matches = [p for p in posts(buffer, ['draft'], [CHANNELS[channel]]) if p.get('text') == args.get('text')]
        if not matches: raise Refusal(_tr('buffer_message_23'))
        if len(matches) != 1: raise Refusal(_tr('buffer_message_24'))
        target = matches[0]; bind(source['id'], target['id'], channel)
        return {'post_id':target['id'], 'due_at':target.get('dueAt')}
    instructions = 'English, at most 280 characters, same facts only, keep its link if any' if channel == 'x' else 'spoken French, short lines, one-line hook, ends with a question'
    text = generator(f'Adapt this post for {channel}: {instructions}. Never add a fact, number, testimonial or price. Output only the post text.\n\n{source["text"]}').strip()
    urls = lambda t: set(re.findall(r'https?://[^\s<>]+', t))
    if not text or (channel == 'x' and len(text) > 280) or not urls(text).issubset(urls(source['text'])): raise Refusal(_tr('buffer_message_25'))
    date = parse_date(source.get('dueAt'))
    day = date.astimezone(PARIS).date() if date else now.astimezone(PARIS).date() + timedelta(days=1)
    occupied = {parse_date(p['dueAt']).astimezone(PARIS).date() for p in posts(buffer, ['draft','scheduled'], [CHANNELS[channel]]) if p.get('dueAt')}
    while True:
        due = datetime.combine(day, time.fromisoformat(SLOTS[channel]), PARIS)
        if day not in occupied and due > now + timedelta(hours=1): break
        day += timedelta(days=1)
    args['text'] = text; args['due_at'] = paris(due); item['state'] = 'creating'; update_item(item)
    created = call(buffer, 'create_post', {'channelId':CHANNELS[channel], 'schedulingType':'automatic', 'mode':'customScheduled', 'dueAt':paris(due), 'saveToDraft':True, 'text':text, 'tagIds':[t['id'] for t in source.get('tags', [])]})
    target = get(buffer, created['id'])
    if target.get('channelId') != CHANNELS[channel] or target.get('status') != 'draft' or parse_date(target.get('dueAt')) != due or target.get('text') != text: raise RuntimeError(_tr('buffer_message_9'))
    bind(source['id'], target['id'], channel); return {'post_id':target['id'], 'due_at':paris(due)}


def snapshot(buffer, now):
    valid = validations().get('validated_post_ids', []); pairs = links()['pairs']; mapping = {}
    for a,b in pairs: mapping[a]=b; mapping[b]=a
    rows = []
    for p in posts(buffer, ['draft','scheduled']):
        channel = next((name for name, cid in CHANNELS.items() if cid == p.get('channelId')), None)
        if not channel: continue
        text = p.get('text') or ''; tags = p.get('tags') or []; tag = tags[0].get('name') if tags else None
        hook = next((line.strip() for line in text.splitlines() if line.strip()), '')[:140]
        assets = [{'type':a.get('type') or 'other', 'url':a['source'], 'thumbnail':a.get('thumbnail') if isinstance(a.get('thumbnail'), str) and a['thumbnail'].startswith('https://') else None} for a in (p.get('assets') or []) if isinstance(a, dict) and isinstance(a.get('source'), str) and a['source'].startswith('https://')]
        rows.append({'id':p['id'], 'channel':channel, 'status':p['status'], 'validated':p['id'] in valid, 'due_at':utc(parse_date(p.get('dueAt'))), 'hook':hook, 'text':text, 'tag':tag, 'project':PROJECTS.get(tag), 'pair':mapping.get(p['id']), 'assets':assets})
    write(D/'communications.json', {'synced_at':now.timestamp(), 'attempted_at':now.timestamp(), 'error':None, 'posts':rows})


def main(argv=None, buffer=None, model=None, now=None):
    parser = argparse.ArgumentParser(); parser.add_argument('--snapshot-only', action='store_true'); options = parser.parse_args(argv)
    if not load_pilotage_config()[0]['communications']['enabled']:
        print('communications is disabled')
        return 0
    D.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        with lock(D/'buffer-sync.lock', nonblocking=True):
            now = now or datetime.now(timezone.utc)
            if buffer is None:
                try:
                    buffer = buffer_caller()
                except Exception:
                    previous = read(D/'communications.json', {})
                    previous['error'] = _tr('buffer_message_26'); previous['attempted_at'] = now.timestamp()
                    write(D/'communications.json', previous)
                    log({'id':'snapshot','kind':'snapshot'}, 'failed')
                    return 1
            generator = model or globals()['model']
            if not options.snapshot_only:
                def prepare(items):
                    items[:] = [i for i in items if not (i.get('state') in ('done','failed') and i.get('created_at', 0) < now.timestamp()-7*86400)]
                    for i in items:
                        if i.get('state') == 'creating': i['state'] = 'uncertain'
                queue_update(prepare)
                attempted = set()
                while True:
                    def pick(items):
                        return next((dict(i) for i in items if i.get('state') in ('pending','uncertain') and i['id'] not in attempted), None)
                    item = queue_update(pick)
                    if item is None: break
                    attempted.add(item['id'])
                    try:
                        result = process(item, buffer, generator, now)
                        item.update(state='done', error=None, result=result)
                    except Refusal as exc:
                        item.update(state='failed', error=str(exc))
                    except Exception:
                        if item['state'] == 'creating' or item['state'] == 'uncertain': item.update(state='uncertain', error=_tr('buffer_message_27'))
                        else:
                            item['attempts'] = item.get('attempts',0)+1
                            item.update(state='failed' if item['attempts'] >= 3 else 'pending', error=_tr('buffer_message_28'))
                    if item['state'] in ('done','failed'): item['completed_at'] = time_mod.time()
                    update_item(item); log(item, item['state'])
            try: snapshot(buffer, now)
            except Exception:
                previous = read(D/'communications.json', {})
                previous['error'] = _tr('buffer_message_26'); previous['attempted_at'] = now.timestamp(); write(D/'communications.json', previous)
                log({'id':'snapshot','kind':'snapshot'}, 'failed')
            else: log({'id':'snapshot','kind':'snapshot'}, 'done')
    except BlockingIOError: return 0
    return 0


if __name__ == '__main__': sys.exit(main())
