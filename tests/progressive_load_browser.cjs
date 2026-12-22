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
  const open = async (stored, address = '#/pilotage') => {
    const context = await browser.newContext({viewport: {width: 1280, height: 900}}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(items => Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v)), stored);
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
    'first opening shows figures and queue while the overview is pending': async () => {
      const p = await open({}); await p.reply('/config', config); await p.reply('/metrics', metrics(23)); await p.reply('/queue', queue);
      await p.page.locator('.pulse-value', {hasText: '23 / day'}).waitFor({timeout: 5000}); await p.page.locator('.queue-section').waitFor({timeout: 5000});
      await p.page.locator('.queue-section').evaluate(n => { window.queueNode = n; });
      assert.equal(await p.asked('/products'), 0, 'products waits for the overview');
      await p.reply('/overview', overview(['Atlas'])); await p.lists('Atlas'); await p.sees('Blue or red?');
      assert(await p.page.locator('.queue-section').evaluate(n => n === window.queueNode), 'queue is not remounted');
      assert.equal(await p.asked('/queue'), 1); assert.equal(await p.inert(), false);
      await p.page.waitForFunction(() => calls.includes('/products')); await p.done();
    },
    'reopening shows the last figures at once, then the fresh ones': async () => {
      const p = await open(snapshots(['Atlas'])); await p.lists('Atlas'); await p.sees('updating…');
      await p.page.locator('.pulse-value', {hasText: '41 / day'}).waitFor(); await p.page.locator('.queue-section').waitFor();
      assert.equal(await p.inert(), true, 'an old question cannot be answered');
      assert.equal(await p.page.evaluate(() => localStorage.getItem('store:lastVisit')), null);
      await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      assert.equal(await p.page.evaluate(() => localStorage.getItem('store:lastVisit')), null, 'old data is not a visit');
      await p.reply('/overview', overview(['Boreal'])); await p.lists('Boreal');
      assert.equal(await p.page.getByText('updating…').count(), 0); assert.equal(await p.inert(), false);
      assert(!await p.page.evaluate(() => localStorage.getItem('pilotage:snapshot:overview').includes('changes'))); await p.done();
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
      await p.page.locator('.load-error button').click(); await p.reply('/overview', overview(['Atlas'])); await p.lists('Atlas');
      assert.equal(await p.page.locator('.load-error').count(), 0); await p.done();
    },
    'a failed refresh keeps the last figures': async () => {
      const p = await open(snapshots(['Atlas'])); await p.fail('/overview'); await p.fail('/metrics');
      await p.page.locator('.stale').waitFor({timeout: 5000}); await p.lists('Atlas'); await p.page.locator('.pulse-value', {hasText: '41 / day'}).waitFor();
      assert.equal(await p.page.getByText('updating…').count(), 0); assert.equal(await p.inert(), true); await p.done();
    },
    'unreadable or old snapshots are ignored': async () => {
      for (const stored of [{'pilotage:snapshot:overview': '{oops', 'pilotage:snapshot:metrics': 'null', 'pilotage:snapshot:queue': saved({limit: 1}), 'pilotage:snapshot:products': saved({products: 3})}, snapshots(['Oldies'], 8 * 86400000)]) {
        const p = await open(stored); await p.reply('/config', config); await p.page.locator('.rack[aria-busy=true]').waitFor({timeout: 5000});
        assert.equal(await p.page.getByText('Oldies').count(), 0); await p.reply('/overview', overview(['Atlas'])); await p.lists('Atlas'); await p.done();
      }
    },
    'changing the period never shows the other period’s figures': async () => {
      const p = await open(snapshots(['Atlas'])); await p.page.locator('.pulse-value', {hasText: '41 / day'}).waitFor();
      await p.page.locator('.pulse-days select').selectOption('30'); assert.equal(await p.page.locator('.pulse-value', {hasText: '41 / day'}).count(), 0);
      await p.reply('/metrics', metrics(41)); await p.reply('/metrics', metrics(99, 30)); await p.page.locator('.pulse-value', {hasText: '99 / day'}).waitFor({timeout: 5000}); await p.done();
    },
  };
  let failed = 0;
  try { for (const [name, run] of Object.entries(cases)) { try { await run(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 4).join('\n     ')); } } }
  finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
})();
