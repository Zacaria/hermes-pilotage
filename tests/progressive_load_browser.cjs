// Chromium mounts the whole page with real React; every API reply is held until the test releases it.
// REACT_ESM_DIR holds react.js and react-dom.js as ES modules; NODE_PATH must expose Playwright.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require('playwright');
const react = process.env.REACT_ESM_DIR;
if (!react) throw Error('Set REACT_ESM_DIR to a directory with react.js and react-dom.js');
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
const html = `<!doctype html><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin, {Body} from './plugin.js';
window.calls = []; window.pending = {};
window.settle = (key, value, ok) => { const next = (pending[key] || []).shift(); if (!next) return false; ok ? next.resolve(value) : next.reject(Error('offline')); return true; };
const storage = {get: (k, d) => { try { return JSON.parse(localStorage.getItem('store:' + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem('store:' + k, JSON.stringify(v))};
plugin.register({onDispose() {}, registerMany() {}, storage, rest: p => { const k = p.split('?')[0]; calls.push(p); return new Promise((resolve, reject) => (pending[k] ??= []).push({resolve, reject})); }});
createRoot(document.getElementById('root')).render(React.createElement(Body));`;

const now = () => Math.floor(Date.now() / 1000);
const project = name => ({slug: name.toLowerCase(), name, status: 'avance', frise: [], en_cours: [], attend: [], changes: {total: 0}});
const question = {board: 'default', task_id: 't_ask', project: 'Atlas', title: 'Pick a colour', question: 'Blue or red?', since: now(), status: 'blocked'};
const overview = names => ({generated_at: now(), projets: names.map(project), a_toi: [question], a_trier: [], hors_projet: [], de_cote: [], projects: [], boards: {}, profiles: []});
const metrics = (perDay, days = 7) => ({window: {livraisons: perDay * days, attentes: 0, essais: 0}, days, curve: [], projects: []});
const queue = {limit: {max: 4}, running: {total: 1, by_project: []}, counts: {ready: 0}, ready: [], stale: [], quota: []};
const config = {language: 'en', timezone: 'UTC', modules: {products: true}};
const saved = (value, age = 0) => JSON.stringify({at: Date.now() - age, value});
const snapshots = (names, age) => ({'pilotage:config': JSON.stringify(config), 'pilotage:snapshot:overview': saved(overview(names), age),
  'pilotage:snapshot:metrics': saved({days: 7, value: metrics(41)}, age), 'pilotage:snapshot:queue': saved(queue, age)});

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox']});
  const open = async (stored, address = '#/pilotage', clock = false) => {
    const context = await browser.newContext({viewport: {width: 1280, height: 900}, reducedMotion:'reduce'}), page = await context.newPage(), errors = [];
    if (clock) await page.clock.install();
    page.on('pageerror', e => { errors.push(e.message); console.error('pageerror:',e.message); }); page.on('console', m => { if (m.type()==='error') console.error('console:',m.text()); });
    await page.addInitScript(items => Object.entries(items).forEach(([k, v]) => { localStorage.setItem(k, v); }), stored);
    await page.route('http://pilotage.test/**', route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      const files = {'': html, 'entry.js': entry, 'plugin.js': source, 'sdk.js': 'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'};
      const body = files[name] ?? (['react.js', 'react-dom.js'].includes(name) ? fs.readFileSync(path.join(react, name), 'utf8') : undefined);
      return route.fulfill({status: body === undefined ? 404 : 200, contentType: name.endsWith('.js') ? 'text/javascript' : 'text/html', body: body || ''});
    });
    await page.goto('http://pilotage.test/' + address);
    const reply = async (key, value, ok = true) => { await page.waitForFunction(k => window.pending?.[k]?.length, key, {timeout: 5000}); await page.evaluate(([k, v, o]) => settle(k, v, o), [key, value, ok]); };
    return {page, reply, fail: key => reply(key, null, false), asked: key => page.evaluate(k => calls.filter(c => c.split('?')[0] === k).length, key),
      sees: value => page.getByText(value).first().waitFor({timeout: 5000}), lists: name => page.locator(`.rack [data-slug=${name.toLowerCase()}]`).first().waitFor({state: 'attached', timeout: 5000}), inert: () => page.locator('.deck-layout').evaluate(n => n.inert),
      done: async () => { assert.deepEqual(errors, []); await context.close(); }};
  };
  const cases = {
    'initial stale overview reconciles once after initialization': async () => {
      const stale = {...overview(['Atlas']),counts:{running:9,review:0}};
      const stored = {...snapshots(['Atlas']), 'pilotage:snapshot:overview':saved(stale)};
      const p = await open(stored, '#/pilotage', true);
      await p.reply('/queue',queue);
      assert.equal(await p.asked('/overview'),1,'queue must not race the initial overview');
      await p.reply('/overview',stale);
      await p.page.waitForFunction(() => calls.filter(c => c.startsWith('/overview')).length === 2, null, {timeout:3000});
      await p.reply('/overview',stale);
      await p.page.clock.fastForward(10000); await p.reply('/queue',queue);
      await p.page.clock.fastForward(10000); await p.reply('/queue',queue);
      await p.page.waitForTimeout(100);
      assert.equal(await p.asked('/overview'),2,'stable mismatch must not refresh repeatedly');
      await p.done();
    },
    'work changes during initialization wait for the first overview': async () => {
      const p = await open(snapshots(['Atlas']), '#/pilotage', true);
      const reading = id => ({...queue,house:{work:[{board:'default',task_id:id}],ready:[],mine:[],blocked:[],scheduled:{next:[],more:0},done:[]}});
      await p.reply('/queue',reading('a'));
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading('b'));
      assert.equal(await p.asked('/overview'),1,'work changes must not race initialization');
      await p.reply('/overview',overview(['Atlas']));
      await p.page.waitForFunction(() => calls.filter(c => c.startsWith('/overview')).length === 2, null, {timeout:3000});
      await p.reply('/overview',overview(['Atlas'])); await p.lists('Atlas');
      await p.done();
    },
    'queue completion promptly updates overview and news without a mismatch loop': async () => {
      const p = await open({}, '#/pilotage', true); await p.reply('/config', config);
      const work = [{board:'default',task_id:'t_work',title:'Work',project:'Atlas'}];
      const reading = items => ({...queue, running:{total:items.length,by_project:[]}, house:{work:items,ready:[],mine:[],blocked:[],scheduled:{next:[],more:0},done:[]}});
      const initial = {...overview(['Atlas']),counts:{running:1,review:0}};
      await p.reply('/queue',reading(work)); await p.reply('/overview',initial); await p.lists('Atlas');
      const runningCount = p.page.locator('.rack-counts > span[aria-label$=" in progress"]').locator('b');
      assert.equal(await runningCount.innerText(),'1');
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading([]));
      await p.page.waitForFunction(() => calls.filter(c => c.startsWith('/overview')).length === 2, null, {timeout:3000});
      const day = new Date().toISOString().slice(0,10), completed = {...initial, counts:{running:0,review:0}, projets:[{...project('Atlas'),frise:[{day,items:[{board:'default',task_id:'t_work',text:'Finished work'}]}]}]};
      await p.reply('/overview',completed); await p.page.getByText('Finished work').waitFor({timeout:3000});
      assert.equal(await runningCount.innerText(),'0');
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading([]));
      await p.page.waitForTimeout(100); assert.equal(await p.asked('/overview'),2,'stable mismatch must not refresh repeatedly');
      await p.done();
    },
    'overlapping polls discard old replies and failures do not loop': async () => {
      const p = await open(snapshots(['Atlas']), '#/pilotage', true);
      const item = id => ({board:'default',task_id:id,title:id,project:'Atlas'});
      const reading = items => ({...queue,running:{total:items.length,by_project:[]},house:{work:items,ready:[],mine:[],blocked:[],scheduled:{next:[],more:0},done:[]}});
      await p.reply('/queue',reading([item('a')]));
      await p.reply('/overview',overview(['Atlas'])); await p.lists('Atlas');
      await p.page.clock.fastForward(10000); await p.page.waitForFunction(() => pending['/queue']?.length === 1);
      await p.page.clock.fastForward(10000); await p.page.waitForFunction(() => pending['/queue']?.length === 2);
      await p.page.evaluate(value => pending['/queue'].splice(1,1)[0].resolve(value),reading([item('b')]));
      await p.page.waitForFunction(() => calls.filter(c => c.startsWith('/overview')).length === 2);
      await p.reply('/queue',reading([item('a')]));
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading([item('c')]));
      await p.page.waitForFunction(() => calls.filter(c => c.startsWith('/overview')).length === 3);
      await p.page.evaluate(value => pending['/overview'].splice(1,1)[0].resolve(value),overview(['Boreal'])); await p.lists('Boreal');
      await p.reply('/overview',overview(['Obsolete'])); await p.page.waitForTimeout(100);
      assert.equal(await p.page.locator('.rack [data-slug=obsolete]').count(),0,'older overview cannot overwrite the newer one');
      await p.page.clock.fastForward(10000); await p.fail('/queue');
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading([item('c')]));
      await p.page.waitForTimeout(100); assert.equal(await p.asked('/overview'),3,'old queue reply and failure do not change the baseline');
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading([]));
      await p.page.waitForFunction(() => calls.filter(c => c.startsWith('/overview')).length === 5);
      await p.fail('/overview'); await p.fail('/overview'); await p.page.locator('.stale').waitFor();
      await p.page.clock.fastForward(10000); await p.reply('/queue',reading([]));
      await p.page.waitForTimeout(100); assert.equal(await p.asked('/overview'),5,'stable work does not retry a failed overview');
      await p.done();
    },
    'first opening shows figures and queue while the overview is pending': async () => {
      const p = await open({}); await p.page.locator('.rack[aria-busy=true] .sk-glint').first().waitFor(); await p.reply('/config', config); await p.page.locator('.pulse-tiles[role=status][aria-busy=true] .sk-glint').first().waitFor(); await p.reply('/metrics', metrics(23)); await p.reply('/queue', queue);
      await p.page.locator('.pulse-value', {hasText: '23 / day'}).waitFor({timeout: 5000}); await p.page.locator('.queue-section').waitFor({timeout: 5000});
      await p.page.locator('.queue-section').evaluate(n => { window.queueNode = n; });
      assert.equal(await p.asked('/products'), 0, 'products waits for the overview');
      await p.reply('/overview', overview(['Atlas'])); await p.lists('Atlas'); await p.sees('Blue or red?');
      assert(await p.page.locator('.queue-section').evaluate(n => n === window.queueNode), 'queue is not remounted');
      assert.equal(await p.asked('/queue'), 1); assert.equal(await p.inert(), false);
      await p.page.waitForFunction(() => calls.includes('/products')); await p.done();
    },
    'a card sheet shows its accessible two-column skeleton': async () => {
      const p=await open({}, '#/pilotage?card=default~t_1');
      const loading=p.page.locator('.sheet-loading[role=status][aria-busy=true]'); await loading.waitFor();
      assert.equal(await loading.getAttribute('aria-label'),'Loading…');
      assert.equal(await loading.locator('.sheet-main > .sk').count(),10);
      assert.equal(await loading.locator('.sheet-aside > .sk').count(),3);
      assert.equal((await loading.innerText()).trim(),'');
      assert(await p.page.locator('.sheet-head h2').isVisible()); assert(await p.page.locator('.sheet-head .sheet-close').isVisible());
      await p.page.keyboard.press('Escape'); await p.page.locator('.card-sheet').waitFor({state:'detached'}); await p.done();
    },
    'reopening shows the last figures at once, then the fresh ones': async () => {
      const stored=snapshots(['Atlas']), cached=JSON.parse(stored['pilotage:snapshot:overview']);
      cached.value.a_toi.push({...question,task_id:'t_second',title:'Second question',question:'Second question'});
      stored['pilotage:snapshot:overview']=JSON.stringify(cached);
      const p = await open(stored); await p.lists('Atlas'); await p.page.locator('.rack-updating[aria-label]').waitFor();
      await p.page.locator('.pulse-value', {hasText: '41 / day'}).waitFor(); await p.page.locator('.queue-section').waitFor();
      const deck = p.page.locator('.deck-layout');
      await deck.locator('.deck-refresh[role=status][aria-busy=true] .sk-glint').waitFor();
      assert.equal(await p.inert(), false, 'cached content stays accessible');
      assert(await deck.locator('.deck .q').isVisible());
      assert(await deck.locator('.composer-send').isDisabled(), 'an old question cannot be answered');
      await deck.getByRole('button',{name:'Next →'}).click(); assert(await deck.locator('.deck .q').getByText('Second question').isVisible());
      await deck.getByRole('button',{name:'← Previous'}).click(); assert(await deck.locator('.deck .q').getByText('Pick a colour').isVisible());
      const glint=deck.locator('.deck-refresh .sk-glint'); const before=await glint.evaluate(n=>getComputedStyle(n).transform); await p.page.waitForTimeout(400); assert.notEqual(before,await glint.evaluate(n=>getComputedStyle(n).transform));
      assert.equal(await p.page.evaluate(() => localStorage.getItem('store:lastVisit')), null);
      await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      assert.equal(await p.page.evaluate(() => localStorage.getItem('store:lastVisit')), null, 'old data is not a visit');
      await p.reply('/overview', overview(['Boreal'])); await p.lists('Boreal');
      assert.equal(await p.page.getByText('updating…').count(), 0); assert.equal(await p.inert(), false);
      assert.equal(await deck.locator('.deck-refresh').count(),0); assert(await deck.locator('.composer-send').isEnabled());
      assert(!await p.page.evaluate(() => localStorage.getItem('pilotage:snapshot:overview').includes('changes'))); await p.done();
    },
    'a refresh keeps the current question and controls available': async () => {
      const p=await open({}); await p.reply('/config',config);
      const data={...overview(['Atlas']),done_days:7}; await p.reply('/overview',data); await p.sees('Blue or red?');
      await p.page.locator('.rack-legend select').selectOption('30');
      const deck=p.page.locator('.deck-layout'); await deck.locator('.deck-refresh[role=status]').waitFor();
      assert(await deck.locator('.deck .q').isVisible()); assert(await deck.locator('.composer-send').isEnabled());
      await p.reply('/overview',{...data,done_days:30}); await deck.locator('.deck-refresh').waitFor({state:'detached'}); await p.done();
    },
    'an address to a new project survives the old figures': async () => {
      const p = await open(snapshots(['Atlas']), '#/pilotage?project=boreal'); await p.lists('Atlas'); await p.page.waitForTimeout(200);
      assert((await p.page.evaluate(() => location.hash)).includes('boreal'));
      await p.reply('/overview', overview(['Atlas', 'Boreal'])); await p.page.locator('.project-pane h1', {hasText: 'Boreal'}).waitFor({timeout: 5000});
      assert((await p.page.evaluate(() => location.hash)).includes('boreal')); await p.done();
    },
    'an address to an unknown project ends on the home page': async () => {
      const p = await open(snapshots(['Atlas']), '#/pilotage?project=ghost'); await p.reply('/overview', overview(['Atlas']));
      await p.page.locator('.deck-layout').waitFor({timeout: 5000}); assert(!(await p.page.evaluate(() => location.hash)).includes('ghost')); await p.done();
    },
    'a failed overview leaves the other blocks and a retry': async () => {
      const p = await open({}); await p.reply('/config', config); await p.reply('/queue', queue); await p.fail('/overview');
      await p.page.locator('.load-error button').waitFor({timeout: 5000}); assert.equal(await p.page.locator('.queue-section').count(), 1);
      await p.page.locator('.load-error button').click(); await p.page.locator('.deck-skeleton[role=status]').waitFor(); await p.reply('/overview', overview(['Atlas'])); await p.lists('Atlas');
      assert.equal(await p.page.locator('.load-error').count(), 0); await p.done();
    },
    'a failed refresh keeps the last figures': async () => {
      const p = await open(snapshots(['Atlas'])); await p.fail('/overview'); await p.fail('/metrics');
      await p.page.locator('.stale').waitFor({timeout: 5000}); await p.lists('Atlas'); await p.page.locator('.pulse-value', {hasText: '41 / day'}).waitFor();
      assert.equal(await p.page.getByText('updating…').count(), 0); assert.equal(await p.inert(), false);
      assert.equal(await p.page.locator('.deck-refresh').count(),0); assert.equal(await p.page.locator('.deck-layout').getAttribute('aria-busy'),'false'); assert(await p.page.locator('.composer-send').isDisabled()); await p.done();
    },
    'unreadable or old snapshots are ignored': async () => {
      for (const stored of [{'pilotage:snapshot:overview': '{oops', 'pilotage:snapshot:metrics': 'null', 'pilotage:snapshot:queue': saved({limit: 1}), 'pilotage:snapshot:products': saved({products: 3})}, snapshots(['Oldies'], 8 * 86400000)]) {
        const p = await open(stored); await p.reply('/config', config); await p.page.locator('.rack[aria-busy=true]').waitFor({timeout: 5000});
        assert.equal(await p.page.getByText('Oldies').count(), 0); await p.reply('/overview', overview(['Atlas'])); await p.lists('Atlas'); await p.done();
      }
    },
    'indicator periods keep known days, nodes and goals while the new response is pending': async () => {
      const p = await open({}, '#/pilotage?view=indicators'); await p.reply('/config', config);
      const days = await p.page.evaluate(() => Array.from({length: 7}, (_, i) => {const d = new Date(); d.setUTCDate(d.getUTCDate()-6+i); return {day:d.toISOString().slice(0,10), deliveries:i+1};}));
      const data = {window:{deliveries:7},daily:days,goals:{deliveries:10},missed:['deliveries'],projects:[],cards:[],approvals:{rules:[]}};
      await p.reply('/indicators', data); await p.page.locator('.ind-trend-plot').first().waitFor();
      await p.page.evaluate(() => {window.indHeader=document.querySelector('.ind-header');window.indTabs=document.querySelector('.ind-tabs');window.indChart=document.querySelector('.ind-trend-card');});
      const metricsCalls = await p.asked('/metrics'); const inputs=p.page.locator('.ind-header input[type=date]');
      await inputs.nth(0).fill(days[1].day); await inputs.nth(1).fill(days[5].day); await p.page.getByRole('button',{name:'Apply',exact:true}).click();
      await p.page.locator('.ind-refresh[aria-busy=true]').waitFor();
      assert(await p.page.evaluate(() => indHeader===document.querySelector('.ind-header') && indTabs===document.querySelector('.ind-tabs') && indChart===document.querySelector('.ind-trend-card')));
      assert.equal(await p.asked('/metrics'),metricsCalls); assert.equal(await p.page.locator('.ind-tabs .ind-badge').count(),1);
      assert.equal(await p.page.locator('.ind-trend-card').first().locator('.ind-trend-bar').count(),5);
      await p.fail('/indicators'); await p.page.locator('.metric-error-trigger').waitFor(); assert.equal(await p.page.locator('.ind-refresh').count(),0); await p.done();
    },
    'a failed calculation removes its pending placeholders': async () => {
      const p=await open({}, '#/pilotage?view=indicators'); await p.reply('/config',config);
      await p.page.locator('.ind-refresh[aria-busy=true]').waitFor(); await p.reply('/indicators',{window:null,warming:true,failed:true});
      await p.page.locator('.ind-view .read-failed').waitFor({timeout:5000});
      assert.equal(await p.page.locator('.ind-refresh').count(),0); assert.equal(await p.page.locator('.ind-panel .sk').count(),0); await p.done();
    },
    'an unsupported indicator endpoint removes pending placeholders': async () => {
      const p = await open({}, '#/pilotage?view=indicators'); await p.reply('/config', config);
      await p.page.locator('.ind-refresh[aria-busy=true]').waitFor();
      await p.page.waitForFunction(() => window.pending?.['/indicators']?.length);
      await p.page.evaluate(() => pending['/indicators'].shift().reject(Error('404: not found')));
      await p.page.waitForFunction(() => !document.querySelector('.ind-refresh'));
      assert.equal(await p.page.locator('.ind-header .metric-error').count(),0); await p.done();
    },
    'changing the period never shows the other period’s figures': async () => {
      const p = await open(snapshots(['Atlas'])); await p.page.locator('.pulse-value', {hasText: '41 / day'}).waitFor();
      await p.page.locator('.pulse-days select').selectOption('30'); assert.equal(await p.page.locator('.pulse-value', {hasText: '41 / day'}).count(), 0);
      await p.reply('/metrics', metrics(41)); await p.reply('/metrics', metrics(99, 30)); await p.page.locator('.pulse-value', {hasText: '99 / day'}).waitFor({timeout: 5000}); await p.done();
    },
  };
  let failed = 0;
  try { for (const [name, run] of Object.entries(cases)) { if (process.env.CASE && !name.includes(process.env.CASE)) continue; try { await run(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.stack); } } }
  finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
})();
