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
window.desk = {mode:'fixed',limit:12,running:7,auto:q.has('builtin')?null:{...auto},reading:{at:now,load:.57,swap:23.1,changed:null},block:null,targets:q.has('builtin')?[]:['hermes','vm'],revision:'r1'};
let turn = 1; window.next = values => { Object.assign(window.desk,values,{revision:'r'+(++turn)}); };
const block = (restart,extra) => ({since:now-600,phase:restart?'waiting':'held',restart,error:null,restarted_at:null,before:{mode:desk.block?desk.block.before.mode:desk.mode,limit:desk.limit},...extra});
window.block = block;
const change = (action,params) => { sent.push({action,...structuredClone(params)}); if (window.before) { const f = window.before; window.before = null; f(); } if (fail) return {ok:false,error:fail,status:structuredClone(desk)};
 if (params.revision !== desk.revision) return {ok:false,error:'changed',status:structuredClone(desk)};
 if (action === 'resume') next({mode:desk.block.before.mode,block:null}); else if (params.mode === 'fixed') next({mode:'fixed',limit:params.count,block:null}); else if (params.mode === 'auto') next({mode:'auto',auto:params.auto,limit:Math.min(desk.limit,params.auto.max),block:null}); else next({block:block(params.restart),mode:'blocked'});
 return {ok:true,status:structuredClone(desk)}; };
window.answer = async (method,params) => { if (!method.startsWith('plugin.loads.slots.')) return {}; if (q.has('missing')) throw Object.assign(new Error('no method'),{code:-32601}); if (gone) throw new Error('Hermes gateway unavailable'); const name = method.slice(19); return name === 'status' ? structuredClone(desk) : change(name,params); };
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest:async(p,opt)=>{const key=p.split('?')[0];
if(key==='/queue/slots'){const {action,...params}=opt.body;return change(action,params);}
if(key==='/config')return {language:q.get('lang')||'en',timezone:'UTC',slots_controller:q.has('builtin')?null:'loads',modules:{products:false,requests:false}};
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
  const button = p => p.locator('.slots-open'), panel = p => p.locator('.slots-panel'), mode = (p, name) => p.locator(`.slots-mode[data-mode=${name}]`), input = (p, name) => p.locator(`.slots-panel input[name=${name}]`);
  const more = (p, name) => input(p, name).locator('xpath=following-sibling::button'), less = (p, name) => input(p, name).locator('xpath=preceding-sibling::button');
  const sent = p => p.evaluate(() => sent), asked = async (p, n) => { await p.waitForFunction(n => sent.length === n, n); return (({revision, ...x}) => x)((await sent(p))[n - 1]); };
  const foot = p => p.locator('.slots-foot'), toast = p => p.locator('.reply-toasts .undo-toast'), block = p => p.locator('.slots-block'), dialog = p => p.locator('.slots-restart'), press = (p, name) => block(p).getByRole('button', {name}).click();
  const shot = async (p, name) => { if (shots) { await p.waitForTimeout(500); await p.screenshot({path:path.join(shots, name + '.png'), clip:{x:0, y:0, width:p.viewportSize().width, height:900}}); } };
  const fits = async p => assert(await p.evaluate(() => { const e = document.querySelector('.queue-section'), box = document.querySelector('.slots-panel'); return e.scrollWidth <= e.clientWidth && (!box || box.scrollWidth <= box.clientWidth) && [...document.querySelectorAll('.house-head *,.slots-panel *,.slots-block *,.slots-restart *')].every(x => x.getBoundingClientRect().right <= innerWidth + .5); }), 'overflow');
  const fingers = async p => assert.deepEqual(await p.locator('.house-head button, .slots-panel button, .slots-panel input, .slots-panel summary, .slots-block button, .slots-restart button, .slots-restart label, .undo-toast button').evaluateAll(l => l.filter(e => e.offsetParent && !e.closest('.house') && (e.offsetHeight < 44 || e.offsetWidth < 44)).map(e => e.className + e.innerText + e.offsetHeight)), []);
  const scene = p => p.locator('.house').first().evaluate(e => e.getBoundingClientRect().top + scrollY);
  try {
    for (const width of [1280, 390]) {
      const p = await open(width);
      await p.waitForFunction(() => document.querySelector('.slots-open')?.innerText.includes('12'));
      // The panel floats: the scene stays where it was. Arrows only move, Escape gives the focus back.
      const top = await scene(p); await button(p).click(); await panel(p).waitFor(); assert.equal(await scene(p), top, 'the scene moved'); assert(await mode(p, 'fixed').evaluate(e => e === document.activeElement));
      await p.keyboard.press('ArrowDown'); assert(await mode(p, 'auto').evaluate(e => e === document.activeElement)); assert.equal(await mode(p, 'auto').getAttribute('aria-checked'), 'false'); await p.keyboard.press('End'); assert(await mode(p, 'blocked').evaluate(e => e === document.activeElement));
      await p.waitForTimeout(700); assert.deepEqual(await sent(p), []); await fits(p); await fingers(p); await shot(p, 'fixed-' + width);
      await p.keyboard.press('Escape'); assert.equal(await panel(p).count(), 0); assert(await button(p).evaluate(e => e === document.activeElement));
      // Open sits in the address: « Back » closes it, a press outside too.
      await button(p).click(); assert((await p.evaluate(() => location.hash)).includes('queue=desks')); await p.goBack(); await panel(p).waitFor({state:'detached'});
      await button(p).click(); await p.mouse.click(5, 5); await panel(p).waitFor({state:'detached'});
      // A burst of presses is one request; « Undo » gives back the number from before the burst.
      await button(p).click(); for (let i = 0; i < 7; i++) await less(p, 'count').click(); assert.equal(await input(p, 'count').inputValue(), '5'); assert((await foot(p).innerText()).includes('Applying')); assert.deepEqual(await asked(p, 1), {action:'set', mode:'fixed', count:5});
      await p.waitForFunction(() => document.querySelector('.slots-foot').innerText.includes('5 desks')); assert.equal(await button(p).innerText(), 'Desks: 5'); await shot(p, 'lowered-' + width);
      // Seven cards on five desks: two close behind them, the others are dark.
      assert.equal(await p.locator('.plan-desk.over').count(), 2); assert.equal(await p.locator('.plan-desk').count(), 16); assert.equal(await p.locator('.plan-desk.off').count(), 9);
      assert.equal(await p.locator('.house-bot.is-work[aria-label*="closes after this card"]').count(), 2); assert((await p.locator('.desks-note').innerText()).startsWith('2 desks close after their card'));
      await foot(p).getByRole('button', {name:'Undo'}).click(); assert.equal((await asked(p, 2)).count, 12); await p.waitForFunction(() => document.querySelector('.slots-open').innerText === 'Desks: 12'); assert(await panel(p).evaluate(e => e.contains(document.activeElement)));
      // A wrong number is refused in place, nothing leaves; a poll keeps what is typed.
      await input(p, 'count').fill('70'); await poll(p); assert.equal(await input(p, 'count').inputValue(), '70'); await input(p, 'count').press('Enter'); assert.equal(await p.locator('p.slots-error').innerText(), 'From 1 to 64.'); await fits(p); await p.waitForTimeout(700); assert.equal((await sent(p)).length, 2);
      await input(p, 'count').fill('9'); await input(p, 'count').press('Enter'); assert.equal((await asked(p, 3)).count, 9);
      // Closing right after a press does not lose it: the toast says it, with « Undo ».
      await more(p, 'count').click(); await p.keyboard.press('Escape'); assert.equal((await asked(p, 4)).count, 10); await toast(p).getByRole('button', {name:'Undo'}).waitFor(); assert.equal(await scene(p), top); await fingers(p); await shot(p, 'toast-' + width);
      // Auto: bounds, thresholds in percent of the machine, and why the number is what it is.
      await button(p).click(); await mode(p, 'auto').click(); assert.equal((await asked(p, 5)).mode, 'auto'); await p.locator('.slots-reading').waitFor(); assert.match(await p.locator('.slots-reading').innerText(), /Machine calm: desks reopen, up to 16\.\s*Now: load 57 %, overflow memory 23 %, read at/); await fits(p); await shot(p, 'auto-' + width);
      await input(p, 'max').fill('10'); await input(p, 'max').press('Enter'); assert.equal((await asked(p, 6)).auto.max, 10); await p.locator('.slots-rules summary').click(); assert.equal(await input(p, 'high').inputValue(), '150'); await input(p, 'high').fill('180'); await input(p, 'high').press('Enter');
      assert.deepEqual((await asked(p, 7)).auto, {min:4, max:10, drop:2, high:1.8, swap:85, rise:1, calm:10, low:1}); await fits(p); await fingers(p); await shot(p, 'rules-' + width);
      await input(p, 'min').fill('11'); await input(p, 'min').press('Enter'); assert.equal(await p.locator('p.slots-error').innerText(), 'From 1 to 10.'); assert.equal(await button(p).innerText(), 'Desks: 10 · Auto'); assert.equal((await sent(p)).length, 7);
      // Blocked applies at once, the banner takes over; no restart leaves without its question.
      await mode(p, 'blocked').focus(); await p.keyboard.press('Space'); assert.deepEqual(await asked(p, 8), {action:'set', mode:'blocked', restart:null}); await block(p).waitFor(); await panel(p).waitFor({state:'detached'});
      assert((await block(p).innerText()).includes('7 cards are finishing')); assert.equal(await p.locator('.plan-desk.over').count(), 7); await fits(p); await fingers(p); await shot(p, 'blocked-' + width);
      await press(p, 'Restart…'); await dialog(p).waitFor(); assert((await dialog(p).innerText()).includes('Restart when running cards are done?')); assert((await dialog(p).innerText()).includes('Chats in progress are cut')); assert.equal(await p.evaluate(() => document.activeElement.innerText), 'Cancel'); await fits(p); await fingers(p); await shot(p, 'restart-' + width);
      await p.keyboard.press('Shift+Tab'); assert(await dialog(p).evaluate(e => e.contains(document.activeElement))); await p.keyboard.press('Escape'); await dialog(p).waitFor({state:'detached'}); assert.equal((await sent(p)).length, 8);
      await press(p, 'Restart…'); await dialog(p).getByLabel('The whole machine').check(); await dialog(p).getByRole('button', {name:'Restart the machine'}).click(); assert.deepEqual((await asked(p, 9)).restart, {target:'vm', resume:true}); await p.waitForFunction(() => document.querySelector('.slots-block').innerText.includes('then cards start again'));
      await press(p, 'Do not restart'); assert.equal((await asked(p, 10)).restart, null);
      await p.evaluate(() => { desk.running = 0; }); await poll(p); await press(p, 'Restart…'); assert((await dialog(p).innerText()).includes('Restart now?')); await dialog(p).getByLabel('Start cards again').uncheck(); await dialog(p).getByRole('button', {name:'Restart Hermes'}).click(); assert.deepEqual((await asked(p, 11)).restart, {target:'hermes', resume:false});
      await p.evaluate(() => { desk.block.phase = 'restarting'; }); await poll(p); await p.evaluate(() => { gone = true; }); await poll(p); assert((await block(p).innerText()).includes('reconnects by itself')); assert.equal(await p.locator('.slots-note').count(), 0);
      await p.evaluate(() => { gone = false; next({block:window.block({target:'hermes', resume:true}, {phase:'held', error:'timeout'})}); }); await poll(p); assert((await p.locator('.slots-block.failed').innerText()).includes('did not restart')); await press(p, 'Try again…'); assert.equal((await sent(p)).length, 11); await dialog(p).getByRole('button', {name:'Restart Hermes'}).click(); assert.deepEqual((await asked(p, 12)).restart, {target:'hermes', resume:true});
      // Resume, then undo it: blocked again.
      await p.evaluate(() => next({block:window.block(null, {restarted_at:Date.now() / 1000})})); await poll(p); assert((await block(p).innerText()).includes('Restarted at')); await press(p, 'Resume (Auto)'); assert.equal((await asked(p, 13)).action, 'resume'); await block(p).waitFor({state:'detached'}); await toast(p).getByRole('button', {name:'Undo'}).click(); assert.deepEqual(await asked(p, 14), {action:'set', mode:'blocked', restart:null}); await block(p).waitFor();
      assert.deepEqual(p.errors, []); await p.close();
    }
    // The automatic number moved meanwhile: the request goes again. A setting changed elsewhere wins, and is said.
    let p = await open(1280); await button(p).click(); await mode(p, 'auto').click(); await asked(p, 1); await p.waitForFunction(() => document.querySelector('.slots-foot').innerText.includes('Auto, from'));
    await p.evaluate(() => { window.before = () => next({limit:11}); }); await more(p, 'min').click(); assert.equal((await asked(p, 3)).auto.min, 5); await p.waitForFunction(() => desk.auto.min === 5);
    await p.waitForFunction(() => document.querySelector('.slots-foot').innerText.includes('5 to')); await p.evaluate(() => { window.before = () => next({mode:'fixed', limit:8}); }); await more(p, 'min').click(); await foot(p).locator('.slots-error').waitFor(); assert((await foot(p).innerText()).includes('changed elsewhere')); assert.equal(await input(p, 'count').inputValue(), '8'); assert.equal((await sent(p)).length, 4);
    // Refused: said, and the controls go back to the setting in place.
    await p.evaluate(() => { fail = 'failed'; }); await more(p, 'count').click(); await p.waitForFunction(() => document.querySelector('.slots-foot').innerText.includes('refused')); assert.equal(await input(p, 'count').inputValue(), '8'); assert.deepEqual(p.errors, []); await p.close();
    // The controller does not answer, or none is named: fixed and blocked still work, automatic says why not.
    for (const [query, reason] of [['missing=1', 'does not answer'], ['builtin=1', 'queue.controller']]) {
      p = await open(390, query); await button(p).click(); assert.equal(await mode(p, 'auto').getAttribute('aria-disabled'), 'true'); assert((await mode(p, 'auto').innerText()).includes(reason)); await mode(p, 'auto').click({force:true}); assert.deepEqual(await sent(p), []); await fits(p);
      await mode(p, 'blocked').click(); await block(p).waitFor(); assert.equal(await block(p).getByRole('button').count(), 1); await press(p, 'Resume (12 desks)'); await block(p).waitFor({state:'detached'}); assert.deepEqual(p.errors, []); await p.close();
    }
    // French on a phone, switched to Auto: the three controls share one row. A link opens the panel or the large drawing.
    p = await open(390, 'lang=fr'); await button(p).click(); await mode(p, 'auto').click(); await p.keyboard.press('Escape'); await p.waitForFunction(() => document.querySelector('.slots-open').innerText.includes('· Auto'));
    assert.equal(await p.locator('.queue-section>.house-head>.btn').evaluateAll(l => new Set(l.map(e => Math.round(e.getBoundingClientRect().top))).size), 1); await fits(p); await p.close();
    for (const [view, what] of [['desks', '.slots-panel'], ['large', '.house-dialog']]) { p = await open(1280); await p.evaluate(v => { location.hash = '#/pilotage?queue=' + v; }, view); await p.locator(what).waitFor(); await p.reload(); await p.locator(what).waitFor(); await p.keyboard.press('Escape'); await p.locator(what).waitFor({state:'detached'}); assert(!(await p.evaluate(() => location.hash)).includes('queue=')); await p.close(); }
    p = await open(1280, 'managed=1'); assert.equal(await button(p).count(), 0); assert((await p.locator('.rack-counts').innerText()).replace(/\s+/g, ' ').includes('7 in progress 2 in review')); await p.close();
    console.log('desks setting in the browser: ok');
  } catch (e) { for (const c of browser.contexts()) for (const q of c.pages()) console.error(q.errors, (await q.locator('.queue-section').innerText()).slice(0, 1500), await q.evaluate(() => [desk, sent.length])); throw e; } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
