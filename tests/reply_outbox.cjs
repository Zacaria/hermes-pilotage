// node reply_outbox.cjs <plugin.js> : the reply outbox with stub hooks, a fake clock and a fake server.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2], 'utf8');
const start = src.indexOf('  function useOutbox('), end = src.indexOf('  function ReplyStatus(', start);
assert(start >= 0 && end > start, 'useOutbox and ReplyStatus must exist');

const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const card = id => ({board:'default', task_id:id, title:'Card ' + id});
const key = id => 'reply:default:' + id;
const image = size => ({type:'image/png', data:'A'.repeat(size)});

function page() {
  const slots = [], timers = new Map(), listeners = {}, requests = [], reloads = [], drafts = new Map(), keptImages = new Map();
  let index = 0, now = 0, seq = 0, cleanup, mounted = false, unmounted = false;
  const document = {visibilityState:'visible', addEventListener:(k, f) => { listeners[k] = f; }, removeEventListener() {}};
  const slot = initial => { const i = index++; if (!(i in slots)) slots[i] = initial(); return i; };
  const context = {
    useState: initial => { const i = slot(typeof initial === 'function' ? initial : () => initial); return [slots[i], v => { assert(!unmounted, 'no state change after unmount'); slots[i] = typeof v === 'function' ? v(slots[i]) : v; }]; },
    useRef: initial => slots[slot(() => ({current:initial}))],
    useEffect: fn => { index++; if (!mounted) { mounted = true; cleanup = fn(); } },
    Date:{now:() => now}, keptImages, UNDO_MS:5000, API:'/', cardDraft:(kind, i) => kind + ':' + i.board + ':' + i.task_id,
    draftWrite:(k, v) => { if (v.trim()) drafts.set(k, v); else drafts.delete(k); }, readError:e => e.message,
    SDK:{fetchJSON:(url, options) => new Promise((resolve, reject) => requests.push({options, body:JSON.parse(options.body), resolve, reject}))},
    setTimeout:(fn, ms) => { timers.set(++seq, {fn, at:now + ms}); return seq; }, clearTimeout:id => timers.delete(id),
    window:{addEventListener:(k, f) => { listeners[k] = f; }, removeEventListener() {}}, document,
  };
  vm.runInNewContext(src.slice(start, end) + '\nthis.useOutbox = useOutbox;', context);
  const box = () => { index = 0; return context.useOutbox(() => new Promise(resolve => reloads.push(resolve))); };
  box();
  return {box, requests, reloads, drafts, keptImages, listeners, document,
    tick:ms => { now += ms; for (const [id, timer] of [...timers]) if (timer.at <= now) { timers.delete(id); timer.fn(); } },
    unmount:() => { unmounted = true; cleanup(); }, find:id => box().find(key(id)), phase:id => { const e = box().find(key(id)); return e && e.phase; }};
}

const cases = {
  async 'cancelling within five seconds sends nothing and keeps text and images'() {
    const p = page();
    assert.equal(p.box().hold(card('a'), 'hello', [image(2)], 'text'), 'held');
    p.tick(4999); assert.equal(p.requests.length, 0); assert.equal(p.phase('a'), 'held');
    p.box().cancel(p.find('a').id); p.tick(60000);
    assert.equal(p.requests.length, 0); assert.equal(p.phase('a'), null);
    assert.equal(p.drafts.get(key('a')), 'hello'); assert(p.keptImages.has(key('a')));
  },
  async 'a reply reads sent before the page has reloaded, then leaves'() {
    const p = page();
    p.box().hold(card('a'), 'hello', [image(2)], 'text'); p.tick(5000);
    assert.equal(p.phase('a'), 'sending'); assert.deepEqual(p.requests[0].body, {board:'default', task_id:'a', text:'hello', images:[image(2)]});
    p.box().cancel(p.find('a').id); assert.equal(p.phase('a'), 'sending', 'a write already sent cannot be cancelled');
    p.requests[0].resolve({ok:true}); await settle();
    assert.equal(p.phase('a'), 'sent'); assert.equal(p.reloads.length, 1);
    assert(!p.drafts.has(key('a')) && !p.keptImages.has(key('a')));
    p.tick(10000); assert.equal(p.phase('a'), 'sent', 'stays until the reload has settled');
    p.reloads[0](); await settle(); p.tick(0); assert.equal(p.phase('a'), null);
  },
  async 'a refused reply says why, keeps the text and can be sent again'() {
    const p = page();
    p.box().hold(card('a'), 'hello', [], 'text'); p.tick(5000); p.requests[0].reject(Error('503')); await settle();
    assert.equal(p.phase('a'), 'failed'); assert.equal(p.find('a').error, '503'); assert.equal(p.drafts.get(key('a')), 'hello');
    assert.equal(p.box().hold(card('a'), 'hello', [], 'text'), 'held'); assert.equal(p.box().entries.length, 1);
  },
  async 'replies are independent and a card holds one at a time'() {
    const p = page();
    p.drafts.set(key('a'), 'unfinished');
    p.box().hold(card('a'), 'OK', [], 'ok'); p.tick(2000); p.box().hold(card('b'), '', [], 'restart');
    assert.equal(p.requests.length, 0, 'a second reply does not flush the first');
    assert.equal(p.box().hold(card('a'), 'again', [], 'text'), false);
    p.tick(3000); assert.equal(p.requests.length, 1); assert.equal(p.phase('b'), 'held');
    assert.equal(p.box().hold(card('a'), 'again', [], 'text'), false);
    p.tick(2000); p.requests[1].resolve({}); await settle();
    assert.equal(p.phase('b'), 'sent'); assert.equal(p.phase('a'), 'sending');
    p.requests[0].resolve({}); await settle(); assert.equal(p.drafts.get(key('a')), 'unfinished');
  },
  async 'leaving the page sends the held replies at once'() {
    const p = page();
    p.box().hold(card('a'), 'hello', [], 'text'); p.box().hold(card('b'), 'photo', [image(30000)], 'text');
    p.document.visibilityState = 'hidden'; p.listeners.visibilitychange();
    assert.equal(p.requests.length, 2);
    assert.equal(p.requests[0].options.keepalive, true); assert.equal(p.requests[1].options.keepalive, undefined);
    assert(!p.drafts.has(key('a'))); assert.equal(p.drafts.get(key('b')), 'photo');
    p.requests[0].reject(Error('offline')); await settle(); assert.equal(p.drafts.get(key('a')), 'hello');
    p.tick(5000); assert.equal(p.requests.length, 2, 'never sent twice');
  },
  async 'closing Pilotage sends the held reply without touching the page again'() {
    const p = page();
    p.box().hold(card('a'), 'OK', [], 'ok'); p.unmount(); assert.equal(p.requests.length, 1);
    p.requests[0].resolve({}); await settle(); assert.equal(p.reloads.length, 0);
  },
};
(async () => { for (const [name, run] of Object.entries(cases)) { await run(); console.log('ok', name); } })().catch(e => { console.error(e); process.exit(1); });
