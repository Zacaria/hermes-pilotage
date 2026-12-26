// The views drawn by havesome-factories, with the real plugin and React; the API is an in-memory fixture.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const params = new URLSearchParams(location.search), now = Math.floor(Date.now()/1000);
if (params.has('noImages')) { window.RealImage = Image; window.Image = class { set src(_) { setTimeout(() => this.onerror(new Error('no image'))); } }; }
if (params.has('broken')) { window.realContext = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = () => { throw new Error('no canvas'); }; }
if (params.has('noSize')) { const seen = ResizeObserver.prototype.observe; ResizeObserver.prototype.observe = function (el) { if (!window.repaired && el.matches('.shop')) throw new Error('no size'); return seen.call(this,el); }; }
const card = (i,x) => ({board:'default',task_id:'t_'+i,title:i === 2 ? 'Move the recipe search to the new index and keep every saved filter, including those shared by link between two households' : 'Card '+i,project:'Example '+(i%4),project_slug:'example-'+(i%4),assignee:'coder',planned_model:'claude-haiku-4',...x});
const list = (from,n,x) => Array.from({length:n},(_,i) => card(from+i,x)); window.reads = [];
const house = {work:list(0,6,{activity:'write',started_at:now}),ready:list(20,2,{reason:'Waiting',reason_key:'next_tick'}),mine:list(30,2,{since:now}),blocked:list(40,1,{since:now,reason:'Tool unavailable'}),scheduled:{next:list(50,2,{until:now+86400}),more:3},done:[]};
const models = {t_0:[['claude-opus-5',70],['claude-haiku-4',50]],t_1:[['gpt-6',55]],t_2:[['claude-sonnet-5[1m]',20]],t_3:[['some-local-model',3]]};
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest:async p=>{const [key,query] = p.split('?'); reads.push(key);
if(key==='/config')return {language:'en',timezone:'UTC',queue_view:params.get('view'),modules:{products:false,requests:false}};
if(key==='/overview')return {generated_at:now,projets:[],a_toi:[],a_trier:[],hors_projet:[],de_cote:[],projects:[],boards:{},profiles:[]};
if(key==='/card-models')return {cards:Object.fromEntries(decodeURIComponent(query.slice(6)).split(',').map(k=>[k,{models:(models[k.split(':')[1]]||[]).map(([model,turns])=>({model,turns,...(model==='claude-opus-5'?{thinking:2,tokens:2100000}:{})})),unmeasured:0,...({t_0:{thinking:{level:1}},t_2:{thinking:{level:3,effort:'high'}}}[k.split(':')[1]] || {})}]))};
if(key==='/queue')return {house:structuredClone(house),limit:{max:8,max_spawn:8,per_profile:null,advised:null,interval:60,editable:true},running:{total:6,by_project:[]},counts:{running:6,ready:2},ready:[],stale:[],quota:[]};
if(key==='/card')return {...card(2),status:'running',body:'Description',task:{status:'running'},comments:[],attachments:[],links:{parents:[],children:[]}};
if(key==='/metrics')return {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
return {};}});createRoot(document.getElementById('root')).render(React.createElement(Body));`;

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  const open = async (width, query, touch = false) => {
    const p = await browser.newPage({viewport:{width, height:900},hasTouch:touch,isMobile:touch}); p.errors = []; p.on('pageerror', e => p.errors.push(String(e.stack)));
    await p.route('http://pilotage.test/**', r => { const name = new URL(r.request().url()).pathname.slice(1), map = {'':html, 'entry.js':entry, 'plugin.js':source, 'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'}; const body = map[name] ?? (['react.js', 'react-dom.js'].includes(name) ? fs.readFileSync(path.join(react, name), 'utf8') : undefined); return r.fulfill({status:body === undefined ? 404 : 200, contentType:name.endsWith('.js') ? 'text/javascript' : 'text/html', body:body || ''}); });
    await p.goto('http://pilotage.test/?' + query + '#/pilotage'); return p;
  };
  const fits = p => p.evaluate(() => { const e = document.querySelector('.queue-section'); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth; });
  try {
    for (const width of [1280,390]) for (const [view,selector] of [['Queue','.house-bot.is-work'],['Forge','.forge-bot.is-work'],['Trattoria','.forge-bot.is-work'],['Bistrot','.forge-bot.is-work'],['Workshop','.shop-bot.is-work']]) {
      const p = await open(width,'view='+view); await p.locator(selector).first().waitFor();
      for (const [index,title] of [[0,'Card 0'],[2,'Move the recipe search to the new index and keep every saved filter, including those shared by link between two households']]) {
        const robot = p.locator(selector).nth(index); await robot.hover(); const bubble = p.locator('.queue-section .hsf .about'); await bubble.waitFor(); assert.equal(await bubble.locator('.about-name').evaluate(e => getComputedStyle(e).whiteSpace), 'pre-line');
        if (view !== 'Queue') await p.waitForFunction(() => reads.includes('/card-models'));
        const words = view === 'Queue' ? '' : index === 0 ? 'Light thinking' : 'Intense thinking · set to high';
        if (words) await bubble.getByText(words, {exact:false}).waitFor();
        assert.equal(await bubble.innerText(),title + (words ? '\n' + words : ''),'the bubble holds title and thinking'); assert.equal(await bubble.locator('a').count(),0);
        const label = await robot.getAttribute('aria-label'); assert.equal(label.split(title).length,2,'the title is read once'); assert(label.includes('Example '+index)); if (words) assert.equal(label.split(words.split(' · ')[0]).length,2,'thinking is read once');
        await bubble.scrollIntoViewIfNeeded();
        const box = await bubble.boundingBox(), scene = await p.locator('.queue-section .hsf').boundingBox(); assert(box.x >= scene.x - 1 && box.x + box.width <= scene.x + scene.width + 1);
        assert(await bubble.evaluate(e => { const name = e.querySelector('.about-name'), r = name.getBoundingClientRect(); return name.scrollWidth <= name.clientWidth && [[r.left+1,r.top+1],[r.right-1,r.bottom-1]].every(([x,y]) => e.contains(document.elementFromPoint(x,y))); }),'a long title is not cut');
      }
      if (view === 'Trattoria' || view === 'Bistrot') {
        assert(await fits(p));
        await p.waitForFunction(() => document.querySelector('.forge-bot.is-work').dataset.hero === 'opus');
        assert.deepEqual(await p.locator(selector).evaluateAll(l => l.map(e => e.dataset.hero + e.dataset.level)), ['opus3', 'gpt2', 'sonnet1', 'other0', 'haiku0', 'haiku0']);
        await p.locator('.house-size').click(); await p.locator('.house-dialog canvas').waitFor();
        assert.equal(await p.locator('.house-dialog .forge-bot').count(), 13);
      }
      assert.deepEqual(p.errors, []);
      await p.close();
    }
    for (const width of [1280, 390]) {
      const p = await open(width, 'view=Forge'); await p.locator('.queue-section canvas').waitFor();
      assert.equal(await p.locator('.forge-bot').count(), 13); assert(await fits(p));
      await p.waitForFunction(() => document.querySelector('.forge-bot.is-work').dataset.hero === 'opus');
      const looks = kind => p.locator('.forge-bot.is-' + kind).evaluateAll(l => l.map(e => e.dataset.hero + e.dataset.level));
      assert.deepEqual(await looks('work'), ['opus3', 'gpt2', 'sonnet1', 'other0', 'haiku0', 'haiku0']);
      assert.deepEqual(await looks('ready'), ['haiku0', 'haiku0'], 'a card without a turn shows its planned model');
      assert.match(await p.locator('.label-work').innerText(), /At work · 6\/8/); assert.match(await p.locator('.label-scheduled').innerText(), /\+3/);
      assert.match(await p.locator('.forge-bot.is-blocked').getAttribute('aria-label'), /^Example 0 · blocked since .* · Tool unavailable · Card 40$/);
      await p.locator('.forge-logo').first().click(); await p.getByRole('button', {name:'Show every project'}).click();
      await p.locator('.forge-bot.is-work').first().click(); await p.locator('.card-sheet').waitFor(); await p.keyboard.press('Escape'); await p.locator('.card-sheet').waitFor({state:'detached'});
      await p.locator('.house-size').click(); await p.locator('.house-dialog canvas').waitFor(); assert.equal(await p.locator('.house-dialog .forge-bot').count(), 13);
      assert.deepEqual(p.errors, []); await p.close();
      for (const [cause, repair] of [['noImages', () => { window.Image = window.RealImage; }], ['broken', () => { HTMLCanvasElement.prototype.getContext = window.realContext; }]]) {
        const f = await open(width, 'view=Forge&' + cause); await f.getByText('This view could not load: Line is shown instead.').waitFor();
        assert.equal(await f.locator('.line-desks .desk .line-card').count(), 6, cause); assert.equal(await f.locator('.queue-section .hsf').count(), 0, cause); assert(await fits(f));
        await f.locator('.line-desks .desk .line-card').first().click(); await f.locator('.card-sheet').waitFor(); await f.keyboard.press('Escape');
        await f.evaluate(repair); await f.getByRole('button', {name:'Retry', exact:true}).click(); await f.locator('.queue-section canvas').waitFor(); await f.waitForTimeout(500);
        assert.equal(await f.locator('.line-view .line-card').count(), 0, cause); assert.equal(await f.locator('[role=alert]').count(), 0, cause); await f.close();
      }
    }
    for (const width of [1280, 390]) {
      const p = await open(width, 'view=Workshop'); await p.locator('.shop-bot').first().waitFor(); assert(await fits(p));
      await p.waitForFunction(() => document.querySelector('.shop-bot.is-work[data-robot=opus]')); // the models are read after the first drawing
      assert.deepEqual(await p.locator('.shop-bot.is-work').evaluateAll(l => l.map(e => e.dataset.robot)), ['opus', 'gpt', 'sonnet', 'other', 'haiku', 'haiku']);
      assert.deepEqual((await p.locator('.plan-desk.on').evaluateAll(l => l.map(e => e.dataset.screens + (e.classList.contains('hot') ? ' hot' : '')))).sort(), ['1', '1', '1', '2', '3', '3 hot'], 'screens follow the turns');
      const scene = await p.locator('.queue-section .hsf').evaluate(e => e.outerHTML); assert(!/claude|gpt-6|some-local|\d+ turns?/.test(scene), 'the scene writes neither model nor turns');
      await p.locator('.shop-bot.is-work').first().click(); await p.locator('.card-sheet').waitFor();
      const line = p.locator('.card-sheet .sheet-head .card-models'); await line.getByText('claude-opus-5 · 70 turns · normal thinking · 2.1M tokens claude-haiku-4 · 50 turns').waitFor();
      const box = await line.boundingBox(); assert(box.y + box.height < 300 && box.x + box.width <= width, 'model and turns are seen without scrolling');
      const sheet = p.locator('.card-sheet'), status = sheet.locator('.menu').filter({has: p.locator('button > span .ico.st-running')}).filter({visible:true});
      assert.equal(await status.count(), 1, 'exactly one status menu is visible');
      assert.equal(await status.evaluate(e => !!e.closest('.sheet-aside')), width > 720, 'desktop status belongs in the aside');
      assert.equal(await status.evaluate(e => !!e.closest('.sheet-head')), width <= 720, 'phone status belongs in the header');
      const titleBox = await sheet.locator('h2').boundingBox(), statusBox = await status.boundingBox();
      assert(titleBox.y < statusBox.y, 'title is above status');
      assert((width > 720 || statusBox.height >= 44) && statusBox.y + statusBox.height <= 900, 'status is visible, a touch target on a phone');
      assert(await sheet.locator('h2').evaluate(e => e.scrollWidth <= e.clientWidth), 'long title wraps');
      assert(await sheet.evaluate(e => e.scrollWidth <= e.clientWidth), 'sheet does not overflow horizontally');
      await status.locator(':scope > button').click();
      const options = status.locator('.menu-list button'); assert.equal(await options.count(), 7);
      assert.equal(await status.locator('.menu-list button[aria-current=true]').count(), 1);
      assert(await status.locator('.menu-list').evaluate(e => { const r=e.getBoundingClientRect(), sheet=e.closest('.card-sheet').getBoundingClientRect(); return r.left >= sheet.left && r.right <= sheet.right && r.top >= sheet.top && r.bottom <= sheet.bottom && [...e.querySelectorAll('button')].every(b => { const x=b.getBoundingClientRect(), hit=document.elementFromPoint(x.left+5,x.top+x.height/2); return b.scrollWidth <= b.clientWidth && b.querySelector('.ico.st') && b.contains(hit); }); }), 'all status options fit inside the sheet and are not clipped');
      await status.locator(':scope > button').click();
      const more = sheet.getByRole('button',{name:'More actions'}); await more.click();
      assert(await more.locator('..').locator('.menu-list').evaluate(e => { const r=e.getBoundingClientRect(), s=e.closest('.card-sheet').getBoundingClientRect(); return r.left >= s.left && r.right <= s.right; }), 'more menu opens inside the sheet');
      await p.keyboard.press('Escape'); await p.locator('.card-sheet').waitFor({state:'detached'});
      await p.locator('.house-size').click(); await p.locator('.house-dialog .shop-name.free').first().waitFor(); await p.keyboard.press('Escape');
      assert.deepEqual(p.errors, []); await p.close();
      const f = await open(width, 'view=Workshop&noSize'); await f.getByText('This view could not load: Line is shown instead.').waitFor();
      assert.equal(await f.locator('.line-desks .desk .line-card').count(), 6); assert.equal(await f.locator('.queue-section .hsf').count(), 0);
      await f.evaluate(() => { window.repaired = true; }); await f.getByRole('button', {name:'Retry', exact:true}).click(); await f.locator('.shop-bot').first().waitFor(); await f.close();
    }
    for (const [view,selector] of [['Queue','.house-bot.is-work'],['Forge','.forge-bot.is-work'],['Trattoria','.forge-bot.is-work'],['Bistrot','.forge-bot.is-work'],['Workshop','.shop-bot.is-work']]) {
      const p = await open(390,'view='+view,true), card = p.locator(selector).first(); await card.waitFor();
      await card.tap(); await p.locator('.queue-section .hsf .about').waitFor(); assert.equal(await p.locator('.card-sheet').count(),0);
      await card.tap(); await p.locator('.card-sheet').waitFor(); await p.close();
    }
    const queue = await open(1280, 'view=Queue'); await queue.locator('.house-bot').first().waitFor(); await queue.waitForTimeout(300);
    assert(!(await queue.evaluate(() => reads)).includes('/card-models'), 'Queue shows no model and asks for none'); assert.deepEqual(queue.errors, []); await queue.close();
    console.log('factories in the browser: ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
