"""Apply queued dashboard changes to Buffer and keep a local snapshot, through the plugin API.

Buffer is reached with ``ctx.call_mcp`` (refused until the user lists the server in
``mcp_allowlist``) and posts are adapted with ``ctx.llm``: this module holds no credential.
It edits scheduled posts and creates drafts; it never publishes and never deletes.
"""
import contextvars
import fcntl
import importlib.util
import json
import logging
import os
import re
import tempfile
import threading
import time as time_mod
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone, time
from pathlib import Path
from zoneinfo import ZoneInfo

SERVER = 'buffer'
TASK = 'pilotage_post_adaptation'
# Buffer counts requests (2,000 per 30 days on a free plan with two channels), so pages are as large as
# usual posts allow; a page over the 64 KB that ``ctx.call_mcp`` returns is asked again smaller.
PAGE = 25
REFRESH = 6 * 3600  # seconds between two reads when no change waits
TIMEOUT = 60

logger = logging.getLogger(__name__)


def _helper(name):
    """A dashboard helper loaded by path: this module is imported as a package member or on its own."""
    path = Path(__file__).resolve().parent / 'dashboard' / f'{name}.py'
    spec = importlib.util.spec_from_file_location(f'pilotage_buffer_{name}', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_config = _helper('pilotage_config')
MESSAGES = _helper('pilotage_messages').MESSAGES


class Refusal(Exception):
    """A change that must not be made: the queue item fails with this message."""


class BufferFailure(Exception):
    """Buffer did not give a usable answer."""


class Truncated(BufferFailure):
    """The answer was cut at 64 KB, so it cannot be trusted."""


@dataclass(frozen=True)
class Settings:
    """Everything one run reads from the configuration."""
    data: Path
    validation_state: Path
    organization: str
    channels: dict
    projects: dict
    slots: dict
    zone: ZoneInfo
    language: str
    adapt: bool

    def tr(self, key):
        return MESSAGES.get(self.language, {}).get(key, MESSAGES['en'].get(key, key))


def enabled():
    return _config.load_config()[0]['communications']['enabled']


def load_settings():
    config = _config.load_config()[0]
    section = config['communications']
    data = _config.communications_dir(config)
    return Settings(data=data,
                    validation_state=Path(section['validation_state'] or data / 'validated.json').expanduser(),
                    organization=section['organization_id'], channels=section['channels'],
                    projects=section['projects'], slots=section['slots'],
                    zone=ZoneInfo(_config.timezone_name(config)), language=config['language'],
                    adapt=section['adapt'])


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


def parse_date(value):
    if not value: return None
    date = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if date.tzinfo is None: raise ValueError('date has no timezone')
    return date


def utc(date): return date.astimezone(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z') if date else None


class Sync:
    """One run over one data folder. The caller holds ``buffer-sync.lock``."""

    def __init__(self, ctx, settings, now=None):
        self.ctx, self.s, self.fixed_now = ctx, settings, now
        self.now = now or datetime.now(timezone.utc)

    def clock(self):
        return self.fixed_now or datetime.now(timezone.utc)

    # --- Buffer and the model, through the plugin API ---------------------------------------

    def buffer(self, tool, args):
        answer = self.ctx.call_mcp(SERVER, tool, args, timeout=TIMEOUT)
        if answer.get('truncated'): raise Truncated(self.s.tr('buffer_truncated'))
        if not answer.get('ok'): raise BufferFailure(str(answer.get('error')))
        data = answer.get('result')
        if isinstance(data, str):
            # The server may follow the JSON with other text.
            try: data, _ = json.JSONDecoder().raw_decode(data.lstrip())
            except ValueError: raise BufferFailure(self.s.tr('buffer_message_3')) from None
        if not isinstance(data, dict) or data.get('error'): raise BufferFailure(self.s.tr('buffer_message_3'))
        return data

    def adapt(self, prompt):
        if not self.s.adapt: raise Refusal(self.s.tr('buffer_adapt_off'))
        result = self.ctx.llm.complete(messages=[{'role': 'user', 'content': prompt}], task=TASK,
                                       purpose='communications.adapt')
        return (result.text or '').strip()

    def posts(self, statuses, channels=None):
        found = []; after = None; seen = set(); size = PAGE
        while True:
            args = {'organizationId': self.s.organization, 'channelIds': channels or list(self.s.channels.values()),
                    'status': statuses, 'first': size}
            if after: args['after'] = after
            try: page = self.buffer('list_posts', args)
            except Truncated:
                if size == 1: raise
                size //= 2
                continue
            found.extend(edge['node'] for edge in page['edges'])
            info = page.get('pageInfo') or {}
            if not info.get('hasNextPage'): return found
            after = info.get('endCursor')
            if not after or after in seen: raise BufferFailure(self.s.tr('buffer_message_7'))
            seen.add(after)

    def get(self, post_id): return self.buffer('get_post', {'postId': post_id})

    def paris(self, date): return date.astimezone(self.s.zone).isoformat(timespec='seconds')

    def move(self, post_id, due_at, keep_draft):
        if not due_at > self.now: raise Refusal(self.s.tr('buffer_message_8'))
        return self.buffer('edit_post', {'postId': post_id, 'mode': 'customScheduled', 'dueAt': self.paris(due_at), 'saveToDraft': keep_draft})

    # --- local files ------------------------------------------------------------------------

    def queue_update(self, fn):
        with lock(self.s.data / 'communications-queue.lock'):
            path = self.s.data / 'communications-queue.json'; data = read(path, {'items': []})
            result = fn(data['items']); write(path, data); return result

    def update_item(self, item):
        def update(items):
            for i, existing in enumerate(items):
                if existing['id'] == item['id']:
                    items[i] = item; return
            raise ValueError(self.s.tr('buffer_message_0'))
        self.queue_update(update)

    def log(self, item, outcome):
        fd = os.open(self.s.data / 'buffer-sync.log', os.O_CREAT | os.O_APPEND | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'a', encoding='utf-8') as f:
            f.write(f"{item.get('id', '-')} {item.get('kind', '-')} {outcome}\n")

    def validations(self): return read(self.s.validation_state, {'validated_post_ids': []})

    def set_validated(self, post_id, value):
        state = self.validations(); ids = state.setdefault('validated_post_ids', [])
        if value and post_id not in ids: ids.append(post_id)
        if not value: state['validated_post_ids'] = [x for x in ids if x != post_id]
        write(self.s.validation_state, state)

    def links(self): return read(self.s.data / 'communications-links.json', {'pairs': []})

    def pair_id(self, post_id):
        for a, b in self.links()['pairs']:
            if post_id == a: return b
            if post_id == b: return a
        return None

    def bind(self, source, target, channel):
        data = self.links(); pair = [source, target] if channel == 'x' else [target, source]
        if pair not in data['pairs']: data['pairs'].append(pair); write(self.s.data / 'communications-links.json', data)
        if source in self.validations().get('validated_post_ids', []): self.set_validated(target, True)

    # --- one queued change ------------------------------------------------------------------

    def verify(self, before, after, date, draft):
        if (parse_date(after.get('dueAt')) != date or after.get('status') != ('draft' if draft else 'scheduled') or after.get('channelId') != before.get('channelId') or after.get('text') != before.get('text')):
            raise BufferFailure(self.s.tr('buffer_message_9'))

    def process(self, item):
        args = item['args']; kind = item['kind']; tr = self.s.tr; now = self.now; channels = self.s.channels
        if kind == 'review':
            p = self.get(args['post_id']); new = args.get('text')
            if new is not None:
                new = new.strip()
                if not new: raise Refusal(tr('buffer_message_10'))
                if len(new) > 3000: raise Refusal(tr('buffer_message_11'))
                if p.get('channelId') == channels.get('x') and len(new) > 280: raise Refusal(tr('buffer_message_12'))
            if not (new is not None and p.get('text') == new) and p.get('text') != args['expected']:
                raise Refusal(tr('buffer_message_13'))
            status = p.get('status')
            if status not in ('draft', 'scheduled'): raise Refusal(tr('buffer_message_14'))
            if args.get('validate') and status != 'draft': raise Refusal(tr('buffer_message_15'))
            before = args.get('_review_before')
            if before and (p.get('status') != before['status'] or p.get('channelId') != before['channelId'] or parse_date(p.get('dueAt')) != parse_date(before['dueAt'])):
                raise BufferFailure(tr('buffer_message_9'))
            edited = new is not None and new != p.get('text')
            if edited:
                if not before:
                    args['_review_before'] = {'status':status, 'channelId':p.get('channelId'), 'dueAt':p.get('dueAt')}
                    self.update_item(item)
                self.buffer('edit_post', {'postId':p['id'], 'text':new, 'saveToDraft':status == 'draft'})
                after = self.get(p['id'])
                if (after.get('text') != new or after.get('status') != status or after.get('channelId') != p.get('channelId') or parse_date(after.get('dueAt')) != parse_date(p.get('dueAt'))):
                    raise BufferFailure(tr('buffer_message_9'))
            if args.get('validate'): self.set_validated(p['id'], True)
            return {'post_id':p['id'], 'edited':edited or (new is not None and new != args['expected']), 'validated':bool(args.get('validate'))}
        if kind == 'swap':
            a, b = self.get(args['a']), self.get(args['b'])
            if a['channelId'] != b['channelId'] or any(p['status'] not in ('draft','scheduled') for p in (a,b)):
                raise Refusal(tr('buffer_message_16'))
            if '_moves' not in args:
                dates = [parse_date(p.get('dueAt')) for p in (a,b)]
                if any(not d or d <= now + timedelta(minutes=15) for d in dates): raise Refusal(tr('buffer_message_17'))
                scheduled = len(self.posts(['scheduled'])); valid = self.validations().get('validated_post_ids', [])
                moves = []
                for p, date in ((a, dates[1]), (b, dates[0])):
                    draft = p['status'] == 'draft'
                    if draft and p['id'] in valid and date <= now + timedelta(days=7) and scheduled < 9:
                        draft = False; scheduled += 1
                    moves.append({'id':p['id'], 'due_at':date.isoformat(), 'draft':draft, 'channelId':p['channelId'], 'text':p['text']})
                args['_moves'] = moves; self.update_item(item)
            result = {}
            for key, entry in zip(('a','b'), args['_moves']):
                date = parse_date(entry['due_at'])
                if date <= now + timedelta(minutes=15): raise Refusal(tr('buffer_message_17'))
                current = self.get(entry['id'])
                if current.get('channelId') != entry['channelId'] or current.get('text') != entry['text']: raise Refusal(tr('buffer_message_18'))
                if parse_date(current.get('dueAt')) != date or current.get('status') != ('draft' if entry['draft'] else 'scheduled'):
                    self.move(entry['id'], date, entry['draft'])
                actual = self.get(entry['id']); self.verify(entry, actual, date, entry['draft'])
                result[key] = {'due_at':utc(date), 'status':actual['status']}
            return result
        if kind == 'remove_channel':
            p = self.get(args['post_id'])
            if p['status'] == 'scheduled':
                date = parse_date(p.get('dueAt'))
                if not date or date <= now + timedelta(minutes=15): raise Refusal(tr('buffer_message_17'))
                self.move(p['id'], date, True)
            elif p['status'] != 'draft': raise Refusal(tr('buffer_message_19'))
            if self.get(p['id']).get('status') != 'draft': raise BufferFailure(tr('buffer_message_9'))
            self.set_validated(p['id'], False); return {'post_id':p['id']}
        if kind != 'add_channel': raise Refusal(tr('buffer_message_20'))
        source = self.get(args['post_id']); channel = args['channel']
        if channel not in channels or source['channelId'] == channels[channel]: raise Refusal(tr('buffer_message_21'))
        linked = self.pair_id(source['id'])
        if linked:
            target = self.get(linked)
            if target.get('channelId') != channels[channel]: raise Refusal(tr('buffer_message_22'))
            self.bind(source['id'], linked, channel); return {'post_id':linked, 'due_at':target.get('dueAt')}
        if item['state'] == 'uncertain':
            matches = [p for p in self.posts(['draft'], [channels[channel]]) if p.get('text') == args.get('text')]
            if not matches: raise Refusal(tr('buffer_message_23'))
            if len(matches) != 1: raise Refusal(tr('buffer_message_24'))
            target = matches[0]; self.bind(source['id'], target['id'], channel)
            return {'post_id':target['id'], 'due_at':target.get('dueAt')}
        instructions = 'English, at most 280 characters, same facts only, keep its link if any' if channel == 'x' else 'spoken French, short lines, one-line hook, ends with a question'
        text = self.adapt(f'Adapt this post for {channel}: {instructions}. Never add a fact, number, testimonial or price. Output only the post text.\n\n{source["text"]}')
        urls = lambda t: set(re.findall(r'https?://[^\s<>]+', t))
        if not text or (channel == 'x' and len(text) > 280) or not urls(text).issubset(urls(source['text'])): raise Refusal(tr('buffer_message_25'))
        date = parse_date(source.get('dueAt'))
        day = date.astimezone(self.s.zone).date() if date else now.astimezone(self.s.zone).date() + timedelta(days=1)
        occupied = {parse_date(p['dueAt']).astimezone(self.s.zone).date() for p in self.posts(['draft','scheduled'], [channels[channel]]) if p.get('dueAt')}
        while True:
            due = datetime.combine(day, time.fromisoformat(self.s.slots[channel]), self.s.zone)
            if day not in occupied and due > now + timedelta(hours=1): break
            day += timedelta(days=1)
        args['text'] = text; args['due_at'] = self.paris(due); item['state'] = 'creating'; self.update_item(item)
        created = self.buffer('create_post', {'channelId':channels[channel], 'schedulingType':'automatic', 'mode':'customScheduled', 'dueAt':self.paris(due), 'saveToDraft':True, 'text':text, 'tagIds':[t['id'] for t in source.get('tags', [])]})
        target = self.get(created['id'])
        if target.get('channelId') != channels[channel] or target.get('status') != 'draft' or parse_date(target.get('dueAt')) != due or target.get('text') != text: raise BufferFailure(tr('buffer_message_9'))
        self.bind(source['id'], target['id'], channel); return {'post_id':target['id'], 'due_at':self.paris(due)}

    # --- the run ----------------------------------------------------------------------------

    def snapshot(self):
        valid = self.validations().get('validated_post_ids', []); mapping = {}
        for a,b in self.links()['pairs']: mapping[a]=b; mapping[b]=a
        rows = []
        for p in self.posts(['draft','scheduled']):
            channel = next((name for name, cid in self.s.channels.items() if cid == p.get('channelId')), None)
            if not channel: continue
            text = p.get('text') or ''; tags = p.get('tags') or []; tag = tags[0].get('name') if tags else None
            hook = next((line.strip() for line in text.splitlines() if line.strip()), '')[:140]
            assets = [{'type':a.get('type') or 'other', 'url':a['source'], 'thumbnail':a.get('thumbnail') if isinstance(a.get('thumbnail'), str) and a['thumbnail'].startswith('https://') else None} for a in (p.get('assets') or []) if isinstance(a, dict) and isinstance(a.get('source'), str) and a['source'].startswith('https://')]
            rows.append({'id':p['id'], 'channel':channel, 'status':p['status'], 'validated':p['id'] in valid, 'due_at':utc(parse_date(p.get('dueAt'))), 'hook':hook, 'text':text, 'tag':tag, 'project':self.s.projects.get(tag), 'pair':mapping.get(p['id']), 'assets':assets})
        at = self.clock().timestamp()
        write(self.s.data / 'communications.json', {'synced_at':at, 'attempted_at':at, 'error':None, 'posts':rows})
        return len(rows)

    def failed(self, exc):
        """Record why, keeping the last good posts."""
        text = str(exc).lower(); at = self.clock().timestamp(); retry_at = None
        if isinstance(exc, PermissionError): key = 'buffer_not_allowed'
        elif isinstance(exc, Truncated): key = 'buffer_truncated'
        elif any(mark in text for mark in ('not connected', 'unreachable', 'transport is down')): key = 'buffer_not_connected'
        elif 'too many requests' in text or 'status code 429' in text:
            wait = re.search(r'retry-after\D{0,3}(\d+)', text)
            key, retry_at = 'buffer_limit', at + (int(wait.group(1)) if wait else 3600)
        else: key = 'buffer_message_26'
        logger.warning('Pilotage: Buffer sync failed (%s: %s)', type(exc).__name__, exc)
        previous = read(self.s.data / 'communications.json', {})
        previous.pop('retry_at', None)
        previous['error'] = self.s.tr(key); previous['attempted_at'] = at
        if retry_at:
            previous['retry_at'] = retry_at
            when = datetime.fromtimestamp(retry_at, self.s.zone)
            previous['error'] = self.s.tr(key).format(when=when.strftime('%d/%m %H h %M' if self.s.language == 'fr' else '%d/%m %H:%M'))
        write(self.s.data / 'communications.json', previous)
        self.log({'id':'snapshot','kind':'snapshot'}, 'failed')
        return previous['error']

    def apply(self, attempted):
        """Apply each waiting change once; returns how many succeeded."""
        applied = 0
        def pick(items):
            return next((dict(i) for i in items if i.get('state') in ('pending','uncertain') and i['id'] not in attempted), None)
        while True:
            item = self.queue_update(pick)
            if item is None: return applied
            attempted.add(item['id'])
            try:
                result = self.process(item)
                item.update(state='done', error=None, result=result); applied += 1
            except Refusal as exc:
                item.update(state='failed', error=str(exc))
            except Exception as exc:
                logger.warning('Pilotage: queued change %s not applied (%s: %s)', item['id'], type(exc).__name__, exc)
                reason = str(exc) if isinstance(exc, Truncated) else None
                if item['state'] in ('creating', 'uncertain'):
                    item.update(state='uncertain', error=reason or self.s.tr('buffer_message_27'))
                else:
                    item['attempts'] = item.get('attempts',0)+1
                    item.update(state='failed' if item['attempts'] >= 3 else 'pending', error=reason or self.s.tr('buffer_message_28'))
            if item['state'] in ('done','failed'): item['completed_at'] = time_mod.time()
            self.update_item(item); self.log(item, item['state'])

    def waiting(self, attempted):
        return self.queue_update(lambda items: any(i.get('state') == 'pending' and i['id'] not in attempted for i in items))

    def run(self):
        # One small read before any change: without access to Buffer none may use up an attempt.
        if waiting(self.s):
            try:
                self.buffer('list_posts', {'organizationId': self.s.organization, 'channelIds': list(self.s.channels.values()),
                                           'status': ['draft', 'scheduled'], 'first': 1})
            except Exception as exc:
                return self.failed(exc)

        def prepare(items):
            items[:] = [i for i in items if not (i.get('state') in ('done','failed') and i.get('created_at', 0) < self.now.timestamp()-7*86400)]
            for i in items:
                if i.get('state') == 'creating': i['state'] = 'uncertain'
        self.queue_update(prepare)
        attempted, applied = set(), 0
        while True:
            applied += self.apply(attempted)
            try: count = self.snapshot()
            except Exception as exc: return self.failed(exc)
            self.log({'id':'snapshot','kind':'snapshot'}, 'done')
            # A change queued while the posts were being read is applied now, not an hour later.
            if not self.waiting(attempted):
                return f'{count} posts read, {applied} changes applied'


def run(ctx, now=None, wait=False):
    """Sync once for the active profile; returns a short status. ``wait`` lets a running sync finish first."""
    if not enabled():
        return 'communications is off'
    settings = load_settings()
    settings.data.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        with lock(settings.data / 'buffer-sync.lock', nonblocking=not wait):
            return Sync(ctx, settings, now).run()
    except BlockingIOError:
        return 'a sync is already running'


def waiting(settings):
    """True when a queued change has not reached its end yet."""
    items = read(settings.data / 'communications-queue.json', {'items': []})['items']
    return any(i.get('state') in ('pending', 'creating', 'uncertain') for i in items)


def idle(ctx):
    """The hourly check: applies what waits, reads the posts every six hours, and spares Buffer's request limit."""
    if not enabled():
        return None
    settings, now = load_settings(), time_mod.time()
    last = read(settings.data / 'communications.json', {})
    if now < (last.get('retry_at') or 0):
        return None
    if not waiting(settings) and now - (last.get('synced_at') or 0) < REFRESH:
        return None
    return run(ctx)


_running = {}  # data folder -> True when another request arrived during the run
_running_lock = threading.Lock()


def _background(ctx, key):
    while True:
        try:
            run(ctx, wait=True)
        except Exception:
            logger.warning('Pilotage: Buffer sync stopped', exc_info=True)
        with _running_lock:
            if not _running.get(key):
                _running.pop(key, None)
                return
            _running[key] = False


def start(ctx):
    """Start a sync on its own thread and return at once; a request made during a run gets one more run."""
    if not enabled():
        return {'started': False, 'enabled': False}
    key = str(load_settings().data)
    with _running_lock:
        if key in _running:
            _running[key] = True
            return {'started': False}
        # The caller's context carries the profile home the thread must work in.
        context = contextvars.copy_context()
        thread = threading.Thread(target=context.run, args=(_background, ctx, key), daemon=True,
                                  name='pilotage-buffer-sync')
        thread.start()
        _running[key] = False
    return {'started': True}
