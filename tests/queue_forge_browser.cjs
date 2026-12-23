// The optional forge view with the real plugin, React and sprites; the API is an in-memory fixture.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
// The second style rule is the one the Hermes app applies to every element under reduced motion.
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important}}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const params = new URLSearchParams(location.search), now = Math.floor(Date.now()/1000);
const card = (i,x) => ({board:'default',task_id:'t_'+i,title:'Card '+i,project:'Example '+(i%4),project_slug:'example-'+(i%4),assignee:'coder',...x});
window.list = (from,n,x) => Array.from({length:n},(_,i) => card(from+i,x)); window.reads = [];
const n = (name,fallback) => Number(params.get(name) ?? fallback);
window.house = {work:list(0,n('work',7),{activity:'write',started_at:now}),ready:list(100,n('ready',2),{reason:'Waiting',reason_key:'next_tick'}),mine:list(200,n('mine',2),{since:now}),blocked:list(300,n('blocked',1),{since:now}),scheduled:{next:list(400,6,{until:now+86400}),more:3},done:[]};
const desks = () => params.has('desks') ? {slots:{mode:params.has('held') ? 'blocked' : 'fixed',limit:n('desks'),running:window.house.work.length,auto:{max:16},reading:null,targets:[],revision:'r',block:params.has('held') ? {since:now,phase:'held',restart:null,error:null,restarted_at:null,before:{mode:'fixed',limit:n('desks')}} : null}} : {};
const queue = () => ({...desks(),house:structuredClone(window.house),limit:{max:n('max',12),max_spawn:12,per_profile:null,advised:null,interval:60,editable:true},running:{total:window.house.work.length,by_project:[]},counts:{running:window.house.work.length,ready:window.house.ready.length},ready:window.house.ready,stale:[],quota:[]});
const listeners = {}; let view = params.get('view') === 'forge' ? 'Forge' : 'Queue'; window.choose = v => { view = v; listeners['plugin.pilotage.settings.changed']({payload:{written:['queue_view']}}); };
plugin.register({onDispose(){},onEvent:(type,fn)=>{listeners[type]=fn;return ()=>{delete listeners[type]}},registerMany(){},storage:{get:(k,d)=>{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))},rest:async p=>{const key=p.split('?')[0]; reads.push(key);
if(key==='/config')return {language:'en',timezone:'UTC',queue_view:view,modules:{products:false,requests:false}};
if(key==='/overview')return {generated_at:now,projets:[],a_toi:[],a_trier:[],hors_projet:[],de_cote:[],projects:[{slug:'example-1',logo:'v1'}],boards:{},profiles:[]};
if(key==='/logos')return {logos:{'example-1':{v:'v1',src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aN8AAAAASUVORK5CYII='}}};
if(key==='/queue')return queue();
if(key.startsWith('/art/')){if(params.has('noart'))throw Error('404');return {src:'data:image/webp;base64,'+await (await fetch(key.slice(1)+'.b64')).text()};}
if(key==='/card')return {...card(0),body:'Description',task:{status:'running'},comments:[],attachments:[],links:{parents:[],children:[]}};
if(key==='/metrics')return {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
return {};}});createRoot(document.getElementById('root')).render(React.createElement(Body));`;
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  // Reduced motion on: the scene and the house keep moving (owner decision).
  const open = async (width, query = '') => {
    const page = await browser.newPage({viewport:{width, height:900}, reducedMotion:'reduce'}); page.errors = []; page.on('pageerror', e => page.errors.push(String(e.stack)));
    await page.route('http://pilotage.test/**', r => {
      const name = new URL(r.request().url()).pathname.slice(1), map = {'':html, 'entry.js':entry, 'plugin.js':source, 'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'};
      let body = map[name];
      if (['react.js', 'react-dom.js'].includes(name)) body = fs.readFileSync(path.join(react, name), 'utf8');
      const art = name.match(/^art\/([a-z]+)\.b64$/);
      if (art) body = fs.readFileSync(path.join(__dirname, '../dashboard/art', art[1] + '.webp')).toString('base64');
      return r.fulfill({status:body === undefined ? 404 : 200, contentType:name.endsWith('.js') ? 'text/javascript' : 'text/html', body:body || ''});
    });
    await page.goto('http://pilotage.test/?' + query + '#/pilotage'); await page.locator('button.house-bot, button.forge-bot').first().waitFor(); assert.equal(await page.locator('.queue-section [role=switch]').count(), 0);
    return page;
  };
  const poll = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const picture = p => p.locator('.queue-section canvas').first().evaluate(c => c.toDataURL());
  const fits = p => p.evaluate(() => { const e = document.querySelector('.queue-section'); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth; });
  // Enlarged, only the drawing pans sideways: neither the dialog nor its body does.
  const dialogFits = p => p.evaluate(() => ['.house-dialog','.house-scroll'].every(q => { const e = document.querySelector(q); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth; }));
  const boxes = l => l.evaluateAll(all => all.map(e => { const r = e.getBoundingClientRect(); return {key:e.dataset.key, x:r.x, y:r.y, w:r.width, h:r.height}; }));
  const apart = all => all.every((a,i) => all.slice(i + 1).every(b => a.x + a.w <= b.x + .5 || b.x + b.w <= a.x + .5 || a.y + a.h <= b.y + .5 || b.y + b.h <= a.y + .5));
  const logoChecks = async (p, minWidth = 24) => {
    await p.waitForFunction(() => [...document.querySelectorAll('.forge-logo')].every(e => e.style.left));
    const result = await p.evaluate(() => {
      const stage = document.querySelector('.forge-stage').getBoundingClientRect();
      return [...document.querySelectorAll('.forge-logo')].map(e => {
        const r = e.getBoundingClientRect(), bot = [...document.querySelectorAll('.forge-bot')].find(b => b.dataset.key === e.dataset.key).getBoundingClientRect();
        return {key:e.dataset.key,x:r.x,y:r.y,w:r.width,h:r.height,dx:Math.abs(r.x+r.width/2-bot.x-bot.width/2),topArt:(r.top-stage.top)*400/stage.height,bottomArt:(r.bottom-stage.top)*400/stage.height,leftArt:(r.left-stage.left)*640/stage.width,rightArt:(r.right-stage.left)*640/stage.width};
      });
    });
    assert(result.every(b => b.w >= minWidth && b.dx <= 1), 'logo size/centering '+JSON.stringify(result));
    assert(apart(result), 'logo overlap '+JSON.stringify(result));
    const mine = await p.locator('.forge-bot.is-mine').evaluateAll(all => all.map(e => parseFloat(e.style.left)*6.4));
    assert(result.every(b => b.bottomArt <= 278 || b.topArt >= 298 || mine.every(x => b.rightArt <= x-8 || b.leftArt >= x+8)), 'logo over ! zone '+JSON.stringify(result));
  };
  // Feet of each android in art pixels, read from its button.
  const feet = p => p.locator('.queue-section button.forge-bot').evaluateAll(all => Object.fromEntries(all.map(e => [e.dataset.key.split('\u0000')[1], [parseFloat(e.style.left) * 6.4, parseFloat(e.style.top) * 4]])));
  // Nobody on the way any more (a courier keeps pacing in front of its station, 40 art pixels at most).
  const settled = async p => { await p.waitForFunction(() => { const d = document.querySelector('.forge-stage').dataset; return d.walking === '0' && d.leaving === '0'; }, null, {timeout:20000}); return feet(p); };
  try {
    // By default: the animated house, no canvas, no sprite read; its gestures survive the host's reduced motion.
    const house = await open(1280);
    assert.equal(await house.locator('canvas').count(), 0);
    assert.equal(await house.locator('button.house-bot.is-work').count(), 7);
    await house.waitForTimeout(300);
    assert.equal(await house.evaluate(() => reads.filter(r => r.startsWith('/art')).length), 0);
    const gestures = await house.evaluate(() => Array.from(document.querySelectorAll('.house .b-arm, .house .b-head')).flatMap(e => e.getAnimations()).map(a => a.effect.getComputedTiming()).map(c => [c.duration, c.iterations === Infinity]));
    assert(gestures.length > 10 && gestures.every(([ms, loops]) => ms >= 400 && loops), JSON.stringify(gestures.slice(0, 4)));
    // Saved in the plugin's settings: the open page follows at once, both ways.
    await house.evaluate(() => choose('Forge')); await house.locator('.forge-bot').first().waitFor(); assert.equal(await house.locator('.house').count(), 0);
    await house.evaluate(() => choose('Queue')); await house.locator('.house-bot').first().waitFor(); assert.equal(await house.locator('.forge').count(), 0);
    assert.deepEqual(house.errors, []); await house.close();

    for (const width of [1280, 390]) {
      const p = await open(width, 'view=forge');
      assert.equal(await p.locator('.house').count(), 0);
      assert.equal(await p.locator('button.forge-bot').count(), 12);
      assert.equal(await p.locator('.forge-projects').count(), 0);
      assert.equal(await p.locator('button.forge-logo').count(), 12);
      for (const [kind, count] of [['work', 7], ['ready', 2], ['mine', 2], ['blocked', 1]]) assert.equal(await p.locator('button.forge-bot.is-' + kind).count(), count, kind);
      await p.waitForFunction(() => reads.filter(r => r.startsWith('/art/')).length === 7);
      await p.waitForTimeout(400);
      await logoChecks(p);
      assert.equal(await p.locator('.forge-logo[tabindex="0"]').count(), 4);
      await p.locator('.forge-logo img').first().waitFor();
      // Painted all over, and still moving under reduced motion.
      assert(await p.locator('.forge-stage canvas').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) return false; return true; }), 'canvas painted');
      const first = await picture(p); await p.waitForTimeout(500); assert.notEqual(await picture(p), first, 'frames change');
      assert(await fits(p), 'overflow ' + width);
      assert((await p.locator('.forge-total-work').innerText()).includes('7/12'));
      assert((await p.locator('.forge-total-scheduled').innerText()).includes('+3'));
      assert.match(await p.locator('button.forge-bot.is-mine').first().getAttribute('aria-label'), /^Card 200 — Example 0 · waiting on you/);
      // The sheet, and the sprites read once only, enlarged included.
      await p.locator('button.forge-bot.is-work').first().click({position:{x:5,y:5}}); await p.locator('.card-sheet').waitFor(); await p.keyboard.press('Escape'); await p.locator('.card-sheet').waitFor({state:'detached'});
      await p.locator('button.forge-bot.is-ready').first().focus();
      assert.equal(await p.locator('button.forge-bot.is-ready').first().evaluate(e => getComputedStyle(e).outlineStyle), 'solid');
      await p.locator('.house-size').click(); await p.locator('.house-dialog .forge-bot').first().waitFor(); await p.waitForTimeout(300);
      const big = await boxes(p.locator('.house-dialog button.forge-bot'));
      assert(big.length === 12 && big.every(b => b.w >= 44 && b.h >= 44), 'finger size ' + JSON.stringify(big[0])); assert(apart(big), 'enlarged overlap');
      assert(await dialogFits(p), 'dialog overflow');
      await p.keyboard.press('Escape'); assert.equal(await p.locator('.house-dialog').count(), 0); assert(await p.locator('.house-size').evaluate(e => e === document.activeElement));
      assert.equal(await p.evaluate(() => reads.filter(r => r.startsWith('/art/')).length), 7);
      // Off screen, the drawing rests.
      await p.locator('.forge').evaluate(e => { e.style.display = 'none'; }); await p.waitForTimeout(300);
      const still = await picture(p); await p.waitForTimeout(500); assert.equal(await picture(p), still, 'paused off screen');
      await p.locator('.forge').evaluate(e => { e.style.display = ''; }); await p.waitForTimeout(500); assert.notEqual(await picture(p), still);
      assert.deepEqual(p.errors, []); await p.close();
    }

    // A project button: its androids stand out, the others fade; a second press brings everyone back.
    const p = await open(1280, 'view=forge');
    await p.waitForFunction(() => reads.filter(r => r.startsWith('/art/')).length === 7);
    await settled(p);
    const button = p.locator('.forge-logo[aria-label^="Example 1,"]').first(), other = p.locator('.forge-logo[aria-label^="Example 0,"]').first();
    assert.equal(await button.getAttribute('aria-label'), 'Example 1, At work · 2, Ready · 1, Waiting on you · 1');
    const colours = await p.locator('.forge-logo[tabindex="0"]').evaluateAll(l => l.map(e => getComputedStyle(e).borderColor));
    assert.equal(new Set(colours).size, 4, 'one colour per project');
    // How far the floor ring of a card is from its project's colour.
    const ring = async (id, project) => {
      const [x, y] = (await feet(p))[id], want = (await project.evaluate(e => getComputedStyle(e).borderColor)).match(/\d+/g).map(Number);
      return p.locator('.forge-stage canvas').evaluate((c, [x, y, want]) => Math.min(...[3,4,5,6].map(d => { const px = c.getContext('2d').getImageData(Math.round(x), Math.round(y) + d, 1, 1).data; return Math.hypot(px[0] - want[0], px[1] - want[1], px[2] - want[2]); })), [x, y, want]);
    };
    assert(await ring('t_0', other) < 60, 'ring in the project colour');
    await button.click(); await p.waitForTimeout(200);
    assert.equal(await button.getAttribute('aria-pressed'), 'true'); assert.equal(await other.getAttribute('aria-pressed'), 'false');
    assert(await ring('t_0', other) > 90, 'others fade'); assert(await ring('t_1', button) < 60, 'the picked ones stay');
    const sign = p.locator('[role=status] .forge-picked'); assert.match(await sign.innerText(), /Example 1\s+2\s+1\s+1/);
    assert.equal(await sign.getAttribute('aria-label'), 'Show every project');
    await sign.click(); assert(await button.evaluate(e => e === document.activeElement));
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    await button.click(); await button.click(); await p.waitForTimeout(200);
    assert.equal(await button.getAttribute('aria-pressed'), 'false'); assert(await ring('t_0', other) < 60, 'all back');

    // Between two readings: nobody jumps, a card keeps its android, those who did not move stay put.
    const before = await settled(p);
    await p.evaluate(() => {
      const [first, ...rest] = house.work, [next, ...queue] = house.ready, [asked, ...mine] = house.mine;
      house.work = [...rest, {...next, activity:'run'}]; house.ready = [...queue, ...list(150,1,{reason:'Waiting'})];
      house.mine = mine; house.blocked = [...house.blocked, asked]; house.done = [first];
      window.track = []; const look = () => { track.push(Object.fromEntries(Array.from(document.querySelectorAll('.forge-bot[style]'), e => [e.dataset.key.split('\u0000')[1], [parseFloat(e.style.left) * 6.4, parseFloat(e.style.top) * 4]]))); window.looking = requestAnimationFrame(look); }; look();
    });
    await poll(p); await p.waitForFunction(() => document.querySelector('.forge-stage').dataset.leaving === '1');
    await p.waitForTimeout(400);
    const during = await feet(p);
    assert(during.t_150[0] < 30, 'a new card comes in by the entrance ' + during.t_150);
    assert(Math.hypot(during.t_100[0] - before.t_100[0], during.t_100[1] - before.t_100[1]) > 8, 'the ready card walks to its station');
    const after = await settled(p);
    const track = await p.evaluate(() => { cancelAnimationFrame(looking); return track; });
    for (const id of Object.keys(after)) for (let i = 1; i < track.length; i++) if (track[i][id] && track[i - 1][id]) assert(Math.hypot(track[i][id][0] - track[i - 1][id][0], track[i][id][1] - track[i - 1][id][1]) < 45, 'teleport ' + id);
    assert.equal(after.t_0, undefined, 'the delivered card has left');
    assert(after.t_1[1] === before.t_1[1] && Math.abs(after.t_1[0] - before.t_1[0]) <= 41, 'a card keeps its station');
    assert(after.t_100[1] < 280, 'now at work'); assert(after.t_200[0] > before.t_200[0] + 50 && after.t_200[1] > 300, 'blocked walked to the waiting zone');
    assert.deepEqual(p.errors, []); await p.close();

    // Crowded: sixteen workers and short queues, nobody's button under another's, the rest behind « +N ».
    for (const width of [1280, 390]) {
      const c = await open(width, 'view=forge&max=64&work=41&ready=22&mine=9&blocked=8');
      assert.equal(await c.locator('button.forge-bot.is-work').count(), 16);
      assert.equal(await c.locator('button.forge-bot.is-ready').count(), width === 390 ? 3 : 5); assert.equal(await c.locator('button.forge-bot.is-mine').count(), width === 390 ? 2 : 3); assert.equal(await c.locator('button.forge-bot.is-blocked').count(), width === 390 ? 1 : 2);
      assert.deepEqual(await c.locator('.forge-more').allInnerTexts(), width === 390 ? ['+25', '+19', '+7', '+7'] : ['+25', '+17', '+6', '+6']);
      await logoChecks(c);
      const targets = await boxes(c.locator('button.forge-bot, button.forge-more')); assert(apart(targets), 'overlap ' + width + ' ' + JSON.stringify(targets));
      assert(await fits(c), 'overflow ' + width);
      // « +N » enlarges; there the others are listed and open their sheet.
      await c.locator('button.forge-more.more-ready').click(); await c.locator('.house-dialog .forge-rest').waitFor();
      assert.equal(await c.locator('.house-dialog .forge-rest li').count(), 54);
      assert(apart(await boxes(c.locator('.house-dialog button.forge-bot'))), 'enlarged overlap ' + width);
      assert(await dialogFits(c), 'dialog overflow');
      await c.locator('.house-dialog .forge-rest button').first().click(); await c.locator('.card-sheet').waitFor();
      assert.deepEqual(c.errors, []); await c.close();
    }

    // Sprites that cannot be read: the house says the same things.
    const bare = await open(1280, 'view=forge&noart=1');
    await bare.locator('button.house-bot').first().waitFor(); assert.equal(await bare.locator('canvas').count(), 0); assert.match(await bare.locator('.house-note[role=alert]').innerText(), /could not load/); await bare.evaluate(() => choose('Queue')); await bare.locator('.house-note[role=alert]').waitFor({state:'detached'}); assert.equal(await bare.locator('.house-note[role=alert]').count(), 0); assert.deepEqual(bare.errors, []); await bare.close();
    // Closed desks are dark; a card past the open ones says its desk closes behind it.
    for (const [query, open_, off, closes] of [['desks=5', 5, 9, 2], ['desks=12&held=1', 0, 9, 7]]) {
      const f = await open(1280, 'view=forge&' + query); assert.equal(await f.locator('.forge-off').count(), off); assert.equal(await f.locator('.forge-bot.closes[aria-label*="closes after this card"]').count(), closes);
      if (process.env.SHOTS) { await f.waitForTimeout(1500); await f.locator('.queue-section').screenshot({path:path.join(process.env.SHOTS, 'forge-' + open_ + '.png')}); await f.evaluate(() => choose('Queue')); await f.locator('.house-size').click(); await f.locator('.house-dialog .bot-closes').first().waitFor(); await f.screenshot({path:path.join(process.env.SHOTS, 'big-' + open_ + '.png')}); }
      assert.deepEqual(f.errors, []); await f.close();
    }
    console.log('forge in the browser: ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
