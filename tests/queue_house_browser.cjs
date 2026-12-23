// The house with the real plugin and React; the API is an in-memory fixture.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const now = Math.floor(Date.now()/1000), card = (i,x) => ({board:'default',task_id:'t_'+i,title:'Card '+i,project:'Example '+(i%4),project_slug:'example-'+(i%4),assignee:'coder',...x});
const list = (from,n,x) => Array.from({length:n},(_,i) => card(from+i,x));
window.posts = []; window.refuse = false; window.old = new URLSearchParams(location.search).has('old');
window.limit = {max:Number(new URLSearchParams(location.search).get('max')||12),max_spawn:12,per_profile:null,paused:false,advised:null,interval:60,editable:true};
window.house = {work:list(0,7,{activity:'write',started_at:now}),ready:list(20,2,{reason:'Waiting',reason_key:'next_tick'}),mine:list(30,2,{since:now}),blocked:list(40,1,{since:now}),scheduled:{next:list(50,6,{until:now+86400}),more:3},done:[]};
const queue = () => ({...(window.old ? {} : {house:structuredClone(window.house)}),limit:{...window.limit},running:{total:window.house.work.length,by_project:[{project:'Example 0',slug:'example-0',count:3}]},counts:{running:7,ready:2},ready:window.house.ready,stale:[],quota:[]});
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest:async(p,opt)=>{const key=p.split('?')[0];
if(opt?.method==='POST'){const body=typeof opt.body==='string'?JSON.parse(opt.body):opt.body;posts.push({key,body});if(refuse)throw Error('409');const previous={max_in_progress:limit.max,max_spawn:limit.max_spawn};limit.max=body.max||body.restore.max_in_progress;return {previous,limit:{...limit}};}
if(key==='/config')return {language:'en',timezone:'UTC',modules:{products:false,requests:false}};
if(key==='/overview')return {generated_at:now,projets:[],a_toi:[],a_trier:[],hors_projet:[],de_cote:[],projects:[],boards:{},profiles:[]};
if(key==='/queue')return queue();
if(key.startsWith('/art/')){(window.art=window.art||[]).push(key.slice(5));return {src:'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'};}
if(key==='/card')return {...card(0),body:'Description',task:{status:'running'},comments:[],attachments:[],links:{parents:[],children:[]}};
if(key==='/metrics')return {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
return {};}});createRoot(document.getElementById('root')).render(React.createElement(Body));`;
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  // Reduced motion on: the owner of a machine with that setting still sees the house live.
  const open = async (width, query = '') => {
    const page = await browser.newPage({viewport:{width, height:900}, reducedMotion:'reduce'}); page.errors = []; page.on('pageerror', e => page.errors.push(String(e.stack)));
    await page.route('http://pilotage.test/**', r => { const name = new URL(r.request().url()).pathname.slice(1), map = {'':html, 'entry.js':entry, 'plugin.js':source, 'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'}; const body = map[name] ?? (['react.js', 'react-dom.js'].includes(name) ? fs.readFileSync(path.join(react, name), 'utf8') : undefined); return r.fulfill({status:body === undefined ? 404 : 200, contentType:name.endsWith('.js') ? 'text/javascript' : 'text/html', body:body || ''}); });
    await page.goto('http://pilotage.test/?' + query + '#/pilotage'); await page.locator('button.house-bot').first().waitFor(); return page;
  };
  const poll = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  try {
    for (const [width, max] of [[390, 12], [390, 64], [1280, 12], [1280, 64]]) {
      const p = await open(width, 'max=' + max);
      assert.equal(await p.locator('button.house-bot.is-work').count(), 7);
      assert.equal(await p.locator('.house .house-bench').count(), max);
      assert(await p.evaluate(() => { const e = document.querySelector('.queue-section'); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth; }), 'overflow ' + width);
      assert((await p.locator('.label-work').innerText()).includes('7/' + max));
      await p.locator('.house-size').click(); await p.locator('.house-dialog').waitFor();
      assert(await p.locator('.house-dialog button.house-bot').evaluateAll(l => l.every(e => e.offsetWidth >= 44 && e.offsetHeight >= 44)), 'finger size');
      const art = await p.evaluate(() => window.art); assert.equal(new Set(art).size, art.length, 'each picture is read once'); assert(art.includes(width < 640 ? 'decor-tall' : 'decor-large') && art.includes('props'));
      const looks = await p.locator('.house-scene').first().evaluate(e => [...e.querySelectorAll('button.house-bot')].map(b => b.querySelector('.pose').className.split('art-')[1])); assert.equal(new Set(looks).size, 4, 'one look per project');
      await p.keyboard.press('Escape'); assert.equal(await p.locator('.house-dialog').count(), 0); assert(await p.locator('.house-size').evaluate(e => e === document.activeElement));
      assert.deepEqual(p.errors, []); await p.close();
    }
    const p = await open(1280);
    // The Hermes app cuts every CSS animation under « reduce motion » (its styles.css); the Forge keeps its gestures.
    await p.evaluate(() => { const host = document.createElement('style'); host.textContent = '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important}}'; document.head.prepend(host); });
    await p.waitForTimeout(400);
    const still = await p.evaluate(() => { const alive = new Set(document.querySelector('.house').getAnimations({subtree:true}).filter(a => a.playState === 'running').map(a => a.effect.target.closest('.house-bot'))); return [...document.querySelectorAll('.house button.house-bot.is-work,.house button.house-bot.is-mine')].filter(b => !b.matches('.act-idle,.stale') && !alive.has(b)).map(b => b.className); });
    assert.deepEqual(still, [], 'androids frozen under reduce motion');
    await p.locator('button.house-bot.is-work').first().click(); await p.locator('.card-sheet').waitFor(); await p.keyboard.press('Escape'); await p.locator('.card-sheet').waitFor({state:'detached'});
    // A delivery: the android runs to the edge, leaps out with its crate, then is gone. An answer: back to a bench.
    await p.evaluate(() => { const [first, ...rest] = house.work; house.work = [...rest, {...house.mine[0], activity:'think'}]; house.mine = house.mine.slice(1); house.done = [first]; });
    await poll(p); await p.locator('.house-leaver.delivered').waitFor(); assert.equal(await p.locator('button.house-bot.is-work.moving').count(), 1);
    const x = () => p.locator('.house-leaver').evaluate(e => e.getBoundingClientRect().x), start = await x(); await p.waitForTimeout(1500); assert(await x() > start + 100, 'the delivered android runs');
    await p.locator('.house-leaver.leap').waitFor(); await p.locator('.house-leaver').waitFor({state:'detached', timeout:8000}); assert.equal(await p.locator('button.house-bot.moving').count(), 0); assert.equal(await p.locator('button.house-bot.is-mine').count(), 1);
    // Desks: presses are grouped in one write, « Undo » restores, a refusal keeps the old number.
    const more = p.locator('.slots-step button').last(), value = () => p.locator('.slots-value').innerText();
    for (let i = 0; i < 4; i++) await more.click(); await p.locator('.slots-undo').waitFor(); assert.equal(await value(), '16'); assert.equal(await p.locator('.house .house-bench').count(), 16);
    assert.deepEqual(await p.evaluate(() => posts.map(x => x.body)), [{max:16}]);
    await p.locator('.slots-undo').click(); await p.waitForFunction(() => posts.length === 2); assert.deepEqual(await p.evaluate(() => posts[1].body), {restore:{max_in_progress:12, max_spawn:12}}); await p.waitForFunction(() => document.querySelector('.slots-value').innerText === '12');
    await p.evaluate(() => { window.refuse = true; }); await p.locator('.slots-value').click(); await p.keyboard.type('30'); await p.keyboard.press('Enter'); await p.locator('.slots-note[role=alert]').waitFor(); assert.equal(await value(), '12');
    assert.deepEqual(p.errors, []); await p.close();
    // An API that has not restarted yet: the desks still fill from the old answer.
    const old = await open(1280, 'old=1'); assert.equal(await old.locator('button.house-bot.is-work').count(), 3); assert.deepEqual(old.errors, []); await old.close();
    console.log('forge in the browser: ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
