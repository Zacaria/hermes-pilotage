// The desks setting with the real plugin and React; the API and the controller plugin are in-memory fixtures.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR, shots = process.env.SHOTS;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:var(--ui-bg,white);font-family:sans-serif}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const sdk = `export const ROUTES_AREA='routes', SIDEBAR_NAV_AREA='sidebar'; export const host = {request:(method,params) => window.answer(method,params)};`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const q = new URLSearchParams(location.search), now = Math.floor(Date.now()/1000), card = i => ({board:'default',task_id:'t_'+i,title:'Card '+i,project:'Example '+(i%4),project_slug:'example-'+(i%4),assignee:'coder',activity:'write',started_at:now});
window.sent = []; window.fail = ''; window.gone = false;
const auto = {min:4,max:16,drop:2,high:1.5,swap:85,rise:1,calm:10,low:1};
window.desk = {mode:'fixed',limit:12,running:7,auto:q.has('builtin')?null:{...auto},reading:{reason:'The machine breathes: the limit goes up.',at:now,load:.57,swap:23.1,changed:null},block:null,targets:q.has('builtin')?[]:['hermes','vm'],revision:'r1'};
let turn = 1; window.next = values => { Object.assign(window.desk,values,{revision:'r'+(++turn)}); };
const block = (restart,extra) => ({since:now-600,phase:restart?'waiting':'held',restart,error:null,restarted_at:null,before:{mode:desk.block?desk.block.before.mode:desk.mode,limit:desk.limit},...extra});
window.block = block;
const change = (action,params) => { sent.push({action,...structuredClone(params)}); if (fail) return {ok:false,error:fail,status:structuredClone(desk)};
 if (params.revision !== desk.revision) return {ok:false,error:'changed',status:structuredClone(desk)};
 if (action === 'resume') next({mode:desk.block.before.mode,block:null}); else if (params.mode === 'fixed') next({mode:'fixed',limit:params.count,block:null}); else if (params.mode === 'auto') next({mode:'auto',auto:params.auto,limit:Math.min(desk.limit,params.auto.max),block:null}); else next({block:block(params.restart),mode:'blocked'});
 return {ok:true,status:structuredClone(desk)}; };
window.answer = async (method,params) => { if (!method.startsWith('plugin.loads.slots.')) return {}; if (q.has('missing')) throw Object.assign(new Error('no method'),{code:-32601}); if (gone) throw new Error('Hermes gateway unavailable'); const name = method.slice(19); return name === 'status' ? structuredClone(desk) : change(name,params); };
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest:async(p,opt)=>{const key=p.split('?')[0];
if(key==='/queue/slots'){const {action,...params}=opt.body;return change(action,params);}
if(key==='/config')return {language:q.get('lang')||'en',timezone:'UTC',queue_view:q.get('view')||'slots',slots_controller:q.has('builtin')?null:'loads',modules:{products:false,requests:false}};
if(key==='/overview')return {generated_at:now,counts:{running:7,review:2},projets:[],a_toi:[],a_trier:[],hors_projet:[],de_cote:[],projects:[],boards:{},profiles:[]};
if(key==='/queue'){const work=Array.from({length:desk.running},(_,i)=>card(i));return {house:{work,ready:[card(30)],mine:[],blocked:[],scheduled:{next:[],more:0},done:[]},limit:{max:desk.limit,max_spawn:desk.block?0:desk.limit,per_profile:null,advised:null,interval:60,editable:!q.has('managed')},...(q.has('builtin')||q.has('missing')?{slots:{...structuredClone(desk),auto:null,reading:null,targets:[]}}:{slots:{mode:'fixed',limit:12,running:7,auto:null,reading:null,block:null,targets:[],revision:'x'}}),running:{total:work.length,by_project:[]},counts:{running:work.length,ready:1},ready:[],stale:[],quota:[]};}
if(key==='/metrics')return {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
if(key.startsWith('/art/'))throw Error('404');
return {};}});createRoot(document.getElementById('root')).render(React.createElement(Body));`;
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  const open = async (width, query = '') => {
    const p = await browser.newPage({viewport:{width, height:2200}, reducedMotion:'reduce', colorScheme:query.includes('dark') ? 'dark' : 'light'}); p.errors = []; p.setDefaultTimeout(8000); p.on('pageerror', e => p.errors.push(String(e.stack)));
    await p.route('http://pilotage.test/**', r => { const name = new URL(r.request().url()).pathname.slice(1), map = {'':html, 'entry.js':entry, 'plugin.js':source, 'sdk.js':sdk}; const body = map[name] ?? (['react.js', 'react-dom.js'].includes(name) ? fs.readFileSync(path.join(react, name), 'utf8') : undefined); return r.fulfill({status:body === undefined ? 404 : 200, contentType:name.endsWith('.js') ? 'text/javascript' : 'text/html', body:body || ''}); });
    await p.goto('http://pilotage.test/?' + query + '#/pilotage'); await p.locator('.house').first().waitFor(); return p;
  };
  const poll = async p => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(150); };
  const button = p => p.locator('.slots-open'), panel = p => p.locator('.slots-panel'), segment = (p, mode) => p.locator(`.slots-segment input[value=${mode}]`), save = p => p.locator('.slots-panel button[type=submit]');
  const sent = p => p.evaluate(() => sent), press = (p, name) => p.locator('.slots-block').getByRole('button', {name}).click();
  const shot = async (p, name) => { if (shots) await p.locator('.queue-section').screenshot({path:path.join(shots, name + '.png')}); };
  const fits = async p => assert(await p.evaluate(() => { const e = document.querySelector('.queue-section'); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth && [...e.querySelectorAll('.slots-panel *,.slots-block *')].every(x => x.getBoundingClientRect().right <= innerWidth); }), 'overflow');
  try {
    for (const width of [1280, 390]) {
      const p = await open(width);
      await p.waitForFunction(() => document.querySelector('.slots-open')?.innerText.includes('12'));
      // The keyboard moves in the segments; nothing is sent before « Save ».
      await button(p).click(); await panel(p).waitFor(); assert(await segment(p, 'fixed').evaluate(e => e === document.activeElement)); assert(await save(p).isDisabled());
      await p.keyboard.press('ArrowRight'); assert(await segment(p, 'auto').isChecked()); await p.keyboard.press('ArrowRight'); assert(await segment(p, 'blocked').isChecked()); await p.keyboard.press('Escape');
      assert.equal(await panel(p).count(), 0); assert(await button(p).evaluate(e => e === document.activeElement)); assert.deepEqual(await sent(p), []);
      // Fixed: a poll keeps the draft, a wrong number cannot be saved, « Undo » gives the number back.
      await button(p).click(); const count = p.locator('.slots-step input'); await count.fill('70'); assert(await save(p).isDisabled()); assert.equal(await p.locator('.slots-error').count(), 1);
      await count.fill('5'); await poll(p); assert.equal(await count.inputValue(), '5'); await fits(p); await shot(p, 'fixed-' + width);
      assert(await p.locator('.slots-panel button, .slots-segment, .slots-panel input[type=text]').evaluateAll(l => l.every(e => e.offsetHeight >= 43 || e.closest('details:not([open])'))), 'finger size');
      await save(p).click(); await panel(p).waitFor({state:'detached'}); assert.deepEqual((await sent(p)).map(({revision, ...x}) => x), [{action:'set', mode:'fixed', count:5}]);
      // Seven cards on five desks: two close behind them, the others are dark.
      assert.equal(await p.locator('.plan-desk.over').count(), 2); assert.equal(await p.locator('.plan-desk').count(), 16); assert.equal(await p.locator('.plan-desk.off').count(), 9);
      assert.equal(await p.locator('.house-bot.is-work[aria-label*="closes after this card"]').count(), 2); assert((await p.locator('.desks-note').innerText()).startsWith('2 desks close after their card'));
      await shot(p, 'lowered-' + width); await p.locator('.slots-undo').click(); await p.waitForFunction(() => sent.length === 2); assert.equal((await sent(p))[1].count, 12); await p.waitForFunction(() => document.querySelector('.slots-open').innerText.includes('12'));
      // Auto and its advanced settings, a comma accepted.
      await button(p).click(); await segment(p, 'auto').check(); await p.locator('input[name=max]').fill('10'); await p.locator('.slots-advanced summary').click(); await p.locator('input[name=high]').fill('1,8'); await fits(p); await shot(p, 'auto-' + width);
      await p.locator('input[name=min]').fill('11'); assert(await save(p).isDisabled()); await p.locator('input[name=min]').fill('4'); await save(p).click(); await panel(p).waitFor({state:'detached'});
      assert.deepEqual((await sent(p))[2].auto, {min:4, max:10, drop:2, high:1.8, swap:85, rise:1, calm:10, low:1}); assert.equal(await button(p).innerText(), 'Desks: Auto, 10 (4 to 10)');
      await button(p).click(); assert((await p.locator('.slots-reading').innerText()).includes('The machine breathes')); await p.keyboard.press('Escape');
      // Blocked, « Wait »: at zero cards the restart is offered, and the desks stay blocked after it.
      await button(p).click(); await segment(p, 'blocked').check(); await fits(p); await save(p).click(); await p.locator('.slots-block').waitFor(); assert.equal((await sent(p))[3].restart, null);
      assert((await p.locator('.slots-block').innerText()).includes('7 cards are finishing')); assert.equal(await p.locator('.slots-block').getByRole('button').count(), 1); assert.equal(await p.locator('.plan-desk.over').count(), 7); await fits(p); await shot(p, 'blocked-' + width);
      await p.evaluate(() => { desk.running = 0; }); await poll(p); await press(p, 'Restart Hermes'); await p.waitForFunction(() => sent.length === 5); assert.deepEqual((await sent(p))[4].restart, {target:'hermes', resume:false});
      await p.evaluate(() => { desk.block.phase = 'restarting'; }); await poll(p); await p.evaluate(() => { gone = true; }); await poll(p); assert((await p.locator('.slots-block').innerText()).includes('reconnects by itself')); assert.equal(await p.locator('.slots-note').filter({hasText:'could not be read'}).count(), 0);
      await p.evaluate(() => { gone = false; next({block:window.block(null, {restarted_at:Date.now() / 1000})}); }); await poll(p); assert((await p.locator('.slots-block').innerText()).includes('Restarted at'));
      await press(p, 'Resume (Auto)'); await p.locator('.slots-block').waitFor({state:'detached'}); assert.equal((await sent(p))[5].action, 'resume');
      // « Restart and resume », the plan changed while cards run, then a restart that failed.
      await p.evaluate(() => { desk.running = 3; }); await poll(p); await button(p).click(); await segment(p, 'blocked').check(); await p.locator('input[value=resume]').check(); await p.locator('input[value=vm]').check(); await fits(p); await shot(p, 'restart-' + width); await save(p).click(); await p.locator('.slots-block').waitFor();
      assert.deepEqual((await sent(p))[6].restart, {target:'vm', resume:true}); assert((await p.locator('.slots-block').innerText()).includes('then cards start again'));
      await button(p).click(); await p.locator('input[value=wait]').check(); await save(p).click(); await panel(p).waitFor({state:'detached'}); assert.equal((await sent(p))[7].restart, null);
      await p.evaluate(() => next({block:window.block({target:'hermes', resume:true}, {phase:'held', error:'timeout'})})); await poll(p); assert((await p.locator('.slots-block.failed').innerText()).includes('did not restart')); await shot(p, 'failed-' + width);
      await press(p, 'Try again'); await p.waitForFunction(() => sent.length === 9); assert.deepEqual((await sent(p))[8].restart, {target:'hermes', resume:true});
      assert.deepEqual(p.errors, []); await p.close();
    }
    // Changed elsewhere: said, and the entry is kept; the next « Save » goes through. A refusal says so.
    let p = await open(1280); await button(p).click(); await p.locator('.slots-step input').fill('9'); await p.evaluate(() => next({limit:8})); await save(p).click(); await p.locator('.slots-error').waitFor();
    assert.equal(await p.locator('.slots-step input').inputValue(), '9'); await save(p).click(); await panel(p).waitFor({state:'detached'}); assert.equal(await p.evaluate(() => desk.limit), 9);
    await p.evaluate(() => { fail = 'failed'; }); await button(p).click(); await p.locator('.slots-step input').fill('3'); await save(p).click(); assert((await p.locator('.slots-error').innerText()).includes('refused')); assert.deepEqual(p.errors, []); await p.close();
    // The controller does not answer, or none is named: fixed and blocked still work, automatic says why not.
    for (const [query, reason] of [['missing=1', 'does not answer'], ['builtin=1', 'queue.controller']]) {
      p = await open(390, query); await button(p).click(); assert(await segment(p, 'auto').isDisabled()); assert((await panel(p).innerText()).includes(reason));
      await segment(p, 'blocked').check(); assert.equal(await p.locator('.slots-plan').count(), 0); await fits(p); await save(p).click(); await p.locator('.slots-block').waitFor(); await press(p, 'Resume (12 desks)'); await p.locator('.slots-block').waitFor({state:'detached'}); assert.deepEqual(p.errors, []); await p.close();
    }
    p = await open(1280, 'managed=1'); assert.equal(await button(p).count(), 0); assert((await p.locator('.rack-counts').innerText()).replace(/\s+/g, ' ').includes('7 in progress 2 in review')); await p.close();
    console.log('desks setting in the browser: ok');
  } catch (e) { for (const c of browser.contexts()) for (const q of c.pages()) console.error(q.errors, (await q.locator('.queue-section').innerText()).slice(0, 1500), await q.evaluate(() => [desk, sent.length])); throw e; } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
