// The milestone screen on the whole page with real React in Chromium, the release API mocked.
// REACT_ESM_DIR holds react.js and react-dom.js as ES modules (theme.js there paints the host theme);
// NODE_PATH or PW_MODULE expose Playwright; RELEASE_SCREENSHOT_DIR saves the states.
const fs = require('fs'), path = require('path'), assert = require('assert'), os = require('os'), {spawnSync} = require('child_process');
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const react = process.env.REACT_ESM_DIR, shots = process.env.RELEASE_SCREENSHOT_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
const hostDir = path.join(react, '../webapp/assets');
const hostCss = fs.existsSync(hostDir) ? fs.readdirSync(hostDir).filter(f => /^(main|sdk)-.*\.css$/.test(f)).map(f => fs.readFileSync(path.join(hostDir, f), 'utf8')).join('\n') : '';
const theme = fs.existsSync(path.join(react, 'theme.js')) ? '<script src="/theme.js"></script>' : '<style>:root{color-scheme:dark;--radius-xs:4px;--radius-sm:6px;--radius-lg:10px;--radius-xl:14px}body{background:Canvas;color:CanvasText;font-family:system-ui}</style>';
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css">${theme}<style>body{margin:0}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","react/jsx-runtime":"/jsx-runtime.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;

const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin, {Body} from './plugin.js';
const log = '- Dicte ta demande à la voix, relis le texte, puis envoie-la.\\n- Ce qui t’attend passe en premier.\\n- Les blocs de code se copient dans les fiches.';
const ready = {language:'fr',status:'ready',sha:'abc123',version:'3.60',changelog:log,targets:[{sha:'old123',version:'3.59',changelog:'- Ancien changement'}],tries:['Dicter une demande et corriger le texte','Ouvrir la vue d’ensemble sur ton téléphone'],card:{board:'default',task_id:'t_rel'},steps:[],error:null,detail:null,remark:null};
const base = {language:'fr',stage:'testers',error:null,remote_verified:true,branch:'main',main:'3.60',main_sha:'abc123',stable:'3.55',news:true,unpublished:['New change'],pending:ready,previous:null,published:null,back:null,history:[{sha:'51',version:'3.51',changelog:'trop ancien'},{sha:'52',version:'3.52',changelog:''},{sha:'53',version:'3.53',changelog:'Notes 53'},{sha:'54',version:'3.54',changelog:'Notes 54'},{sha:'55',version:'3.55',changelog:'Notes 55'}]};
window.states = (tests,release,stable) => [{key:'tests',state:tests},{key:'release',state:release},{key:'stable',state:stable}];
window.views = {atlas:structuredClone(base), borealis:{...structuredClone(base),pending:null,news:false,main:'1.0',stable:'1.0'}};
if (location.search) Object.assign(window.views.atlas,{pending:null,news:true,unpublished:['Add search','Fix display'],unpublished_tickets:['t_abcdef12',null],history:[{sha:'55',version:'3.55',changelog:'- Published note'}],published:{version:'3.55',changelog:'- Published note',at:0}});
window.testers = new Set(['atlas','borealis']); window.shut = {}; window.calls = []; window.posts = []; window.fail = false;
const project = slug => ({slug,name:slug[0].toUpperCase()+slug.slice(1),status:'avance',frise:[],en_cours:[],attend:slug==='atlas'?[{me:true,task_id:'t_ask',board:'default'}]:[],changes:{total:0}});
const names = ['atlas','borealis','cedar'];
const overview = () => ({generated_at:Math.floor(Date.now()/1000),projets:names.map(project),a_toi:[{board:'default',task_id:'t_ask',project:'Atlas',question:'Blue or red?',since:0}],a_trier:[],hors_projet:[],de_cote:[],projects:names.map(project),boards:{},profiles:[],releases:Object.fromEntries([...testers].map(s=>[s,{ready:views[s]?.pending?.status==='ready'}]))});
const after = {language:(v,b)=>({...v,language:b.language}),prepare:v=>({...v,pending:{...ready,status:'drafting'}}),cancel:v=>({...v,pending:null}),publish:(v,b)=>({...v,pending:{...v.pending,status:'publishing',changelog:b.changelog,error:null,detail:null,steps:states('running','waiting','waiting')}}),
  revise:(v,b)=>({...v,pending:{...v.pending,status:'drafting',remark:b.remark}}),back:(v,b)=>({...v,pending:null,published:null,previous:null,stable:b.version,back:{from:v.stable,to:b.version}})};
const rest = async (url, opts={}) => {
  const [route] = url.split('?'); calls.push(url);
  if (route === '/config') return {language:new URLSearchParams(location.search).get('lang') || 'fr',timezone:'UTC',modules:{}};
  if (route === '/overview') return overview();
  const match = route.match(/^\\/projects\\/(\\w+)(?:\\/release(?:\\/(\\w+))?)?$/);
  if (!match) return new Promise(()=>{});
  const [, slug, action] = match;
  if (!route.includes('/release')) return {objective:{target:'10 personnes l’utilisent chaque semaine'}};
  if (action === 'deliverables') { if (window.failDiscovery && slug === 'atlas') throw Error('409: discovery failed'); return {deliverables: slug === 'atlas' && window.multi ? (window.items || ['web','site']) : []}; }
  if (slug === 'atlas' && window.multi) {
    const id = new URL(url, 'http://pilotage.test').searchParams.get('deliverable');
    if (!id || !multi[id]) throw Error('missing deliverable');
    const v = multi[id];
    if (opts.method !== 'POST') { if (window.holdNamedRead === id) await new Promise(r => window.releaseNamedRead = r); return structuredClone(v); }
    posts.push({action,body:opts.body,deliverable:id});
    if (window.holdNamedStage === id && action === 'stage') { await new Promise(r => window.releaseNamedStage = r); throw Error('409: delayed refusal'); }
    if (action === 'stage') multi[id] = {...v,stage:opts.body.stage};
    else multi[id] = after[action](v,opts.body);
    return structuredClone(multi[id]);
  }
  if (opts.method !== 'POST') { if (window.holdRead) await new Promise(r => window.releaseRead = r); return structuredClone(views[slug] || {...base,pending:null}); }
  posts.push({action,body:opts.body}); await new Promise(r => setTimeout(r, 250));
  if (window.stageRefusal && action === 'stage') throw Error('409: ' + JSON.stringify({detail:'Éléments manquants :\\n- adresse publique\\n- aperçu'}));
  if (window.fail) throw Error('409: le brouillon a changé');
  if (action === 'stage') {
    const {stage, restore} = opts.body, view = views[slug] ||= {...structuredClone(base),pending:null,stable:null,news:false};
    stage === 'testers' ? testers.add(slug) : testers.delete(slug);
    if (stage === 'building') { shut[slug] = view.pending; view.pending = null; } else view.pending = restore && shut[slug] || null;
    view.stage = stage; return structuredClone(view);
  }
  if (action === 'back' && views[slug].site) return structuredClone(views[slug] = {...views[slug], returning:{version:opts.body.version,steps:[{key:'deploy',state:'running'},{key:'online',state:'waiting'},{key:'stable',state:'waiting'}]}});
  if (action === 'publish' && views[slug].site) return structuredClone(views[slug] = {...views[slug],pending:{...views[slug].pending,status:'publishing',steps:['tests','release','deploy','online','stable'].map((key,i)=>({key,state:i ? 'waiting' : 'running'}))}});
  return structuredClone(views[slug] = after[action](views[slug], opts.body));
};
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest});
createRoot(document.getElementById('root')).render(React.createElement(Body));`;

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox']});
  try { for (const width of [1280, 390]) {
    const context = await browser.newContext({viewport: {width, height: 900}, reducedMotion: 'reduce', hasTouch: width < 500}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.install();
    await page.route('http://pilotage.test/**', route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      const files = {'': html, 'entry.js': entry, 'plugin.js': source, 'host.css': hostCss, 'sdk.js': 'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'};
      const file = path.join(react, name), body = files[name] ?? (name.endsWith('.js') && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined);
      return route.fulfill({status: body === undefined ? 404 : 200, contentType: name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html', body: body || ''});
    });
    const block = page.locator('.release'), say = text => block.getByText(text).first().waitFor(), click = name => block.getByRole('button', {name, exact: true}).click();
    const posted = () => page.evaluate(() => posts.splice(0));
    const count = part => page.evaluate(p => calls.filter(c => c.split('?')[0] === p).length, part);
    const show = async slug => { await page.evaluate(s => { location.hash = '#/pilotage?project=' + s; }, slug); await page.locator('.project-pane h1', {hasText: new RegExp(slug, 'i')}).waitFor(); };
    const set = async (slug, patch) => { await show('cedar'); await page.evaluate(([s, v]) => Object.assign(views[s], v), [slug, patch]); await show(slug); };
    const fits = async () => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page overflows');
      const out = await block.evaluate(n => { const box = n.getBoundingClientRect(); return [...n.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > box.right + 1 && !e.closest('.sk')).map(e => e.className || e.tagName); });
      assert.deepEqual(out, [], 'overflows the block');
    };
    const shot = async name => { await fits(); if (!shots) return; fs.mkdirSync(shots, {recursive: true}); await page.clock.runFor(2500); await page.waitForTimeout(2500); await block.scrollIntoViewIfNeeded(); await page.screenshot({path: path.join(shots, `${name}-${width}.png`)}); };

    for (const [lang,label,live] of [['fr','2 changements','en ligne'],['en','2 changes','live'],['de','2 Änderungen','online']]) {
      await page.goto('http://pilotage.test/?lang=' + lang + '#/pilotage?project=atlas');
      const details = block.locator('.release-history-notes details');
      await details.locator('summary').getByText(label, {exact:true}).waitFor();
      assert.equal(await details.getAttribute('open'), null);
      assert.equal(await block.locator('.release-unpublished').isVisible(), false);
      await details.locator('summary').click();
      const rows = block.locator('.release-unpublished li');
      assert.deepEqual(await rows.evaluateAll(items => items.map(item => item.firstChild.textContent)), ['Add search','Fix display']);
      assert.equal(await rows.nth(0).getByRole('button').count(), 1);
      assert.equal(await rows.nth(1).getByRole('button').count(), 0);
      assert(await rows.nth(0).locator('button svg').isVisible());
      assert((await rows.nth(0).getByRole('button').getAttribute('aria-label')).includes('t_abcdef12'));
      assert.equal(await rows.nth(0).locator('button span').evaluate(e => getComputedStyle(e).clipPath), 'inset(50%)');
      await page.evaluate(() => { window.copiedText = null; Object.defineProperty(window, 'isSecureContext', {configurable:true,value:true}); Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText: async value => window.copiedText = value}}); });
      await rows.nth(0).getByRole('button').click();
      await page.waitForFunction(() => window.copiedText === 't_abcdef12');
      assert.equal(await details.locator('summary').innerText(), label);
      await fits();
      assert.equal(await block.getByText('Published note').count(), 0);
      await block.locator('.release-timeline').getByRole('button', {name:'3.55, ' + live, exact:true}).click();
      assert.equal(await details.getAttribute('open'), null);
      await details.locator('summary').click();
      assert(await block.getByText('Published note').isVisible());
      assert.equal(await block.locator('.release-unpublished').count(),0);
      await block.locator('.release-timeline').getByRole('button', {name:'main', exact:true}).click();
      assert.equal(await details.getAttribute('open'), null);
      assert.equal(await block.getByText('Published note').count(), 0);
      await page.evaluate(() => Object.assign(views.atlas,{unpublished:[],news:false,main:'3.55',main_sha:'55'}));
      await page.evaluate(() => { location.hash = '#/pilotage?project=cedar'; });
      await show('atlas');
      assert.equal(await details.getAttribute('open'), null);
      await details.locator('summary').click();
      await block.getByText('Published note').waitFor();
      assert.equal(await block.locator('.release-unpublished').count(),0);
      assert.equal(await block.locator('.release-history-log').count(),1);
    }
    await page.goto('http://pilotage.test/#/pilotage?project=cedar');
    await page.locator('.release-stage').waitFor();
    assert.equal(await block.count(), 0); assert.equal(await count('/projects/cedar/release'), 0);
    const notes = page.getByRole('radiogroup', {name:'Notes de version'});
    assert.equal(await notes.count(), 0);
    const group = page.getByRole('radiogroup', {name: 'Stade'}), radio = name => group.getByRole('radio', {name}), said = page.locator('.release-said');
    const building = radio('En construction'), withTesters = radio('Avec testeurs'), undo = said.getByRole('button', {name: 'Annuler'});
    const fill = l => l.evaluate(n => getComputedStyle(n).backgroundColor);
    const full = async name => { assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page overflows'); if (!shots) return; fs.mkdirSync(shots, {recursive: true}); await page.evaluate(() => document.querySelector('.project-pane').scrollIntoView()); await page.screenshot({path: path.join(shots, `${name}-${width}.png`)}); };
    assert(await building.isChecked());
    assert.notEqual(await fill(building), await fill(withTesters), 'the current choice is filled');
    for (const choice of [building, withTesters]) assert((await choice.boundingBox()).height >= 44);
    if (width > 500) {
      assert.equal(await page.locator('.strip-release').count(), 1);
      const atlas = page.locator('.rack [data-slug=atlas]');
      assert.equal(await atlas.locator('.strip-release').getAttribute('aria-label'), 'Jalon prêt à publier');
      assert.equal(await atlas.locator('.strip-badge').count(), 1, 'the question badge stays');
      if (shots) { fs.mkdirSync(shots, {recursive: true}); await page.screenshot({path: path.join(shots, `rack-${width}.png`)}); }
    } else {
      await page.evaluate(() => { location.hash = '#/pilotage'; }); await page.locator('.strip-release').waitFor(); // its folded group opens on its own
      if (shots) { fs.mkdirSync(shots, {recursive: true}); await page.locator('.strip-release').scrollIntoViewIfNeeded(); await page.screenshot({path: path.join(shots, `rack-${width}.png`)}); }
    }

    await page.evaluate(() => { window.holdRead = true; }); await show('atlas');
    await block.locator('.release-loading').waitFor(); await shot('loading');
    await page.evaluate(() => { window.holdRead = false; releaseRead(); });
    await say('Atlas 3.60 est prêt à publier'); await say('Rien ne sort tant que tu n’as pas validé.');
    const timeline = block.locator('.release-timeline');
    assert.equal(await timeline.getByRole('button', {pressed:true}).innerText(), 'main');
    assert.deepEqual(await timeline.getByRole('button').allTextContents(), ['3.52','3.53','3.54','3.55','main']);
    await fits();
    const historyDetails = block.locator('.release-history-notes details');
    assert.equal(await historyDetails.getAttribute('open'), null);
    await historyDetails.locator('summary').click();
    assert.deepEqual(await block.locator('.release-unpublished li').allTextContents(), ['New change']);
    await timeline.getByRole('button', {name:'3.55, en ligne'}).click();
    assert.equal(await historyDetails.getAttribute('open'), null);
    await historyDetails.locator('summary').click();
    await block.getByText('Notes 55', {exact:true}).waitFor();
    assert.equal(await block.locator('.release-unpublished').count(), 0);
    assert((await block.getByRole('textbox', {name:'Changelog, modifiable'}).inputValue()).includes('Dicte ta demande'));
    await timeline.getByRole('button', {name:'3.52', exact:true}).click();
    await historyDetails.locator('summary').click();
    await block.getByText('Aucune note enregistrée pour cette version.', {exact:true}).waitFor();
    await timeline.getByRole('button', {name:'main', exact:true}).click();
    assert.equal(await block.getByText('Notes 55', {exact:true}).count(), 0);
    await set('atlas', {unpublished:[],remote_verified:false});
    assert(await block.getByRole('button', {name:'Publier la 3.60 en stable'}).isDisabled());
    await set('atlas', {remote_verified:true});
    await say('Relis les notes, puis publie ou envoie une remarque à l’agent.');
    await notes.waitFor(); const french = notes.getByRole('radio',{name:'Français'}), english = notes.getByRole('radio',{name:'English'});
    assert(await french.isChecked()); assert((await english.boundingBox()).height >= 44);
    await english.click(); assert(await english.isChecked());
    await page.getByText('Le jalon en attente n’est pas réécrit : ce choix vaut pour la prochaine rédaction.').waitFor();
    assert.deepEqual(await posted(), [{action:'language',body:{language:'en'}}]);
    await page.waitForFunction(() => document.querySelector('#language-atlas + .release-seg')?.getAttribute('aria-busy') === 'false');
    await english.focus(); await page.keyboard.press('Home'); await page.waitForTimeout(300); assert(await french.isChecked());
    assert.deepEqual(await posted(), [{action:'language',body:{language:'fr'}}]);
    const area = block.getByRole('textbox', {name: 'Changelog, modifiable'});
    const versionTrigger = block.getByRole('button', {name:'Version à publier: v3.60'});
    assert.equal(await block.locator('.release-track').getByRole('button', {name:'Version à publier: v3.60'}).count(), 1);
    assert.equal(await block.getByRole('heading', {name:'Version à publier', exact:true}).count(), 0);
    assert((await versionTrigger.boundingBox()).height >= 44);
    await versionTrigger.click();
    const triggerBox = await versionTrigger.boundingBox(), list = block.locator('.release-track .menu-list'), listBox = await list.boundingBox();
    assert(Math.abs(listBox.x + listBox.width - triggerBox.x - triggerBox.width) <= 2, 'menu right aligned');
    assert(Math.abs(listBox.y - triggerBox.y - triggerBox.height) <= 4, 'menu directly below trigger');
    for (const option of await list.getByRole('button').all()) assert((await option.boundingBox()).height >= 44);
    await shot('menu-open');
    await block.getByRole('button', {name:'v3.59'}).click();
    assert.equal(await area.inputValue(), '- Ancien changement');
    await page.evaluate(() => { window.fail = true; });
    await click('Publier la 3.59 en stable'); await block.getByRole('alert').filter({hasText:'le brouillon a changé'}).waitFor();
    assert.deepEqual(await posted(), [{action:'publish',body:{sha:'abc123',target_sha:'old123',target_version:'3.59',changelog:'- Ancien changement'}}]);
    await page.evaluate(() => { window.fail = false; });
    await block.getByRole('button', {name:'Version à publier: v3.59'}).click();
    await block.getByRole('button', {name:'v3.60', exact:true}).click();
    assert((await area.inputValue()).includes('Dicte ta demande'));
    // The agent's own text does not pause the minute refresh.
    const before = await count('/overview'); await page.clock.fastForward(61000); await page.waitForFunction(n => calls.filter(c => c.startsWith('/overview')).length > n, before);
    await shot('ready');
    const goal = await page.locator('.goal').boundingBox(), control = await page.locator('.release-stage').boundingBox(), card = await block.boundingBox();
    assert(goal.y + goal.height <= control.y && control.y + control.height <= card.y, 'goal, stage, milestone');

    // A refused change is said and the control keeps the real stage.
    await page.evaluate(() => { window.fail = true; });
    await building.click(); await page.locator('.release-stage').getByRole('alert').filter({hasText: 'le brouillon a changé'}).waitFor();
    assert(await withTesters.isChecked()); assert.equal(await undo.count(), 0);
    await page.evaluate(() => { window.fail = false; }); await posted();
    // Testers to building closes the pending milestone; Undo restores it.
    await building.click(); await said.getByText('Jalon en attente fermé. Ceux qui suivent « stable » ne reçoivent rien de nouveau').waitFor();
    await block.waitFor({state: 'detached'}); assert(await building.isChecked()); await full('stage-closed');
    await undo.click(); await say('Atlas 3.60 est prêt à publier'); assert(await withTesters.isChecked()); assert.equal(await said.innerText(), '');
    assert.deepEqual(await posted(), [{action: 'stage', body: {stage: 'building'}}, {action: 'stage', body: {stage: 'testers', restore: true}}]);

    await area.fill('- Ma version\n- du changelog');
    await page.evaluate(() => { window.fail = true; });
    await click('Publier la 3.60 en stable'); await block.getByRole('alert').filter({hasText: 'le brouillon a changé'}).waitFor();
    assert.equal(await area.inputValue(), '- Ma version\n- du changelog');
    await page.evaluate(() => { window.fail = false; }); await posted();

    await block.getByRole('button', {name: 'Publier la 3.60 en stable'}).dblclick();
    await say('Publication en cours');
    assert.deepEqual(await posted(), [{action: 'publish', body: {sha: 'abc123', changelog: '- Ma version\n- du changelog'}}]);
    assert.equal(await block.locator('.release-steps li').count(), 3);
    assert.equal(await block.locator('.release-actions button').count(), 0);
    assert(await building.isDisabled() && await withTesters.isDisabled()); assert(!await english.isDisabled());
    await page.getByText('Publication en cours : le stade se change quand elle est finie.').waitFor(); await full('stage-locked');
    await page.evaluate(() => { views.atlas.pending.steps = states('done', 'running', 'waiting'); });
    await block.locator('.release-steps li.is-done').waitFor({timeout: 10000});
    assert.notEqual(await block.locator('.is-running i').evaluate(n => getComputedStyle(n).animationName), 'none');
    await shot('publishing');

    await page.evaluate(() => Object.assign(views.atlas, {pending: {...views.atlas.pending, status: 'failed', steps: states('done', 'failed', 'waiting'), error: 'Le tag v3.60 existe déjà.', detail: 'fatal: tag v3.60 already exists on https://example.com/a-rather-long-repository-address/drive.git'}}));
    await say('La publication a échoué'); await say('La branche stable n’a pas bougé.');
    await say('Après avoir vérifié l’erreur, réessaie ou envoie une remarque à l’agent.');
    assert.equal(await block.locator('details').filter({has:page.locator('pre')}).getAttribute('open'), null);
    await shot('failed'); await block.locator('details').filter({has:page.locator('pre')}).locator('summary').click(); await fits();
    await click('Réessayer'); await say('Publication en cours');
    assert.equal((await posted())[0].body.changelog, '- Ma version\n- du changelog');

    await page.evaluate(() => Object.assign(views.atlas, {pending: null, news: false, stable: '3.60', previous: '3.55', history:[...views.atlas.history,{sha:'abc123',version:'3.60',changelog:'- Ma version\n- du changelog'}], published: {version: '3.60', changelog: '- Ma version\n- du changelog', at: 0}}));
    await say('La 3.60 est la version stable'); await say('Ceux qui ont choisi');
    assert.deepEqual(await block.locator('.release-history-log li').allTextContents(), ['Ma version', 'du changelog']);
    assert.equal(await block.getByText('Ma version', {exact:true}).count(), 1);
    await set('atlas', {main_sha:'different'});
    await historyDetails.locator('summary').click();
    await block.getByText('Aucune note enregistrée pour cette version.', {exact:true}).waitFor();
    assert.equal(await block.getByText('Ma version', {exact:true}).count(), 0);
    await block.locator('.release-timeline').getByRole('button', {name:'3.60, en ligne', exact:true}).click();
    await historyDetails.locator('summary').click();
    assert.deepEqual(await block.locator('.release-history-log li').allTextContents(), ['Ma version', 'du changelog']);
    await set('atlas', {pending:{status:'ready',sha:'different',version:'3.61',changelog:'- Autre brouillon',targets:[{sha:'old123',version:'3.59',changelog:'- Notes cible'}],tries:[],steps:[]},main_sha:'old123',main:'3.59'});
    await historyDetails.locator('summary').click();
    assert.equal(await block.locator('.release-history-log li').innerText(), 'Notes cible');
    await set('atlas', {pending:null, news:false, stable:'3.60', main:'abc1234',main_sha:'abc123', stable_url:'https://github.com/Example/drive/commit/' + 'a'.repeat(40), main_url:'https://github.com/Example/drive/commit/' + 'b'.repeat(40), history:[{sha:'abc123',version:'3.60',changelog:'**New**\n\n- First\n- Second https://example.com\n\n<script>alert(1)</script> javascript:alert(1)'}],published:{version:'3.60',changelog:'**New**\n\n- First\n- Second https://example.com\n\n<script>alert(1)</script> javascript:alert(1)'}});
    assert.equal(await block.locator('.release-links').count(), 0, 'commit URLs do not add a duplicate version line');
    await historyDetails.locator('summary').click();
    assert.equal(await block.locator('.release-history-log strong').innerText(), 'New');
    assert.equal(await block.locator('.release-history-log li').count(), 2);
    assert.equal(await block.locator('.release-history-log a').getAttribute('href'), 'https://example.com');
    assert.equal(await block.locator('.release-history-log script').count(), 0);
    await set('atlas', {main_url:'javascript:alert(1)', stable_url:null});
    assert.equal(await block.locator('.release-links a').count(), 0);
    await set('atlas', {main:'3.60',main_url:null,history:[{sha:'55',version:'3.55',changelog:'Notes 55'},{sha:'abc123',version:'3.60',changelog:'- Ma version\n- du changelog'}],published:{version:'3.60',changelog:'- Ma version\n- du changelog',at:0}});
    await shot('published');
    assert(!await building.isDisabled());
    assert.equal(await block.getByRole('button',{name:'Revenir à la 3.55'}).count(),0);
    await timeline.getByRole('button',{name:'3.55',exact:true}).click();
    await click('Revenir à la 3.55'); await say('La 3.55 est de nouveau la version stable'); await say('La 3.60 reste dans main.');
    assert.deepEqual(await posted(), [{action: 'back', body: {version: '3.55'}}]);
    await shot('reverted');

    await set('atlas', {back: null, news: true, stable: '3.55', pending: null});
    await click('Préparer un jalon'); await say('Un agent rédige le jalon.');
    await say('Le brouillon apparaîtra ici quand il sera prêt. Tu peux annuler ce jalon en attendant.');
    const copyCard = block.locator('.release-card-copy');
    assert.equal(await copyCard.innerText(), 'Copier le numéro de la carte de l’agent');
    assert((await copyCard.boundingBox()).height >= 44);
    await page.evaluate(() => { document.execCommand = () => { window.copiedCard = document.activeElement.value; return true; }; });
    await copyCard.click(); assert.equal(await page.evaluate(() => window.copiedCard), 't_rel');
    const motion = await block.locator('.release-drafting-indicator i').evaluate(n => ({name:getComputedStyle(n).animationName, duration:getComputedStyle(n).animationDuration}));
    assert.equal(motion.name, 'release-draft-move'); assert.equal(motion.duration, '8s');
    await shot('drafting');
    await click('Annuler ce jalon'); await block.getByRole('button', {name: 'Préparer un jalon'}).waitFor();
    assert.deepEqual((await posted()).map(p => p.action), ['prepare', 'cancel']);

    await page.evaluate(() => Object.assign(window, {draft: {language:'fr',status: 'ready', sha: 'def456', version: '3.60', changelog: '- Brouillon', tries: [], card: {board: 'default', task_id: 't_rel'}, steps: [], error: null, detail: null, remark: null}}));
    await show('cedar'); await page.evaluate(() => { views.atlas.pending = draft; }); await show('atlas');
    await click('Pas encore'); await say('Qu’est-ce qui manque ?');
    assert((await block.getByRole('textbox').boundingBox()).height >= 120);
    await click('Retour'); await click('Pas encore');
    assert(await block.getByRole('button', {name: 'Envoyer à l’agent'}).isDisabled());
    await block.getByRole('textbox').fill('Le bouton micro manque');
    await english.click(); await page.waitForFunction(() => document.querySelector('#language-atlas + .release-seg')?.getAttribute('aria-busy') === 'false');
    assert.equal(await block.getByRole('textbox').inputValue(), 'Le bouton micro manque'); await say('Qu’est-ce qui manque ?');
    assert.deepEqual(await posted(), [{action:'language',body:{language:'en'}}]); await shot('not-yet');
    await click('Envoyer à l’agent'); await say('Ta remarque');
    assert.deepEqual(await posted(), [{action: 'revise', body: {sha: 'def456', remark: 'Le bouton micro manque'}}]);
    // The agent's new draft arrives with the next overview.
    await page.evaluate(() => { views.atlas.pending = {...views.atlas.pending, status: 'ready', changelog: '- Brouillon corrigé'}; document.activeElement.blur(); });
    await page.clock.fastForward(61000); await say('est prêt à publier');
    assert.equal(await area.inputValue(), '- Brouillon corrigé');

    await set('atlas', {error: 'Le dépôt est introuvable.'}); await say('Le dépôt est introuvable.');
    await show('borealis'); await say('Rien de nouveau depuis la version stable.'); await shot('nothing-new');

    // Building to testers from the keyboard, no stable version yet; then Undo, and the line leaves by itself.
    await show('cedar'); await posted();
    await building.focus(); await page.keyboard.press('ArrowRight');
    await said.getByText('Rien n’est publié maintenant : la version stable ne bouge que quand tu publies un jalon.').waitFor();
    assert(await withTesters.isChecked()); assert(await withTesters.evaluate(n => n === document.activeElement));
    await withTesters.hover(); assert.notEqual(await fill(withTesters), await fill(building), 'hover keeps the current choice filled');
    await block.getByRole('button', {name:'Préparer un jalon'}).waitFor();
    assert.equal(await block.getByText('Rien de nouveau').count(), 0);
    await full('stage');
    await undo.click(); await block.waitFor({state: 'detached'}); assert(await building.isChecked());
    assert.deepEqual(await posted(), [{action: 'stage', body: {stage: 'testers'}}, {action: 'stage', body: {stage: 'building', restore: true}}]);
    await withTesters.click(); await undo.waitFor(); await page.clock.runFor(6500); await undo.waitFor({state: 'detached'});
    await block.getByRole('button', {name:'Préparer un jalon'}).waitFor(); await shot('no-stable');
    await building.click(); await said.getByText('Ceux qui suivent').waitFor();
    assert.equal(await said.getByText('Jalon en attente fermé').count(), 0, 'nothing was pending');
    await block.waitFor({state: 'detached'});
    // A site uses the same milestone flow, including a separately polled return.
    await posted(); await set('borealis', {site:{url:'https://example.com',preview_url:'https://preview.example.com',current:'1.0',online:'1.0',drift:false},pending:{status:'ready',sha:'site123',version:'2.0',changelog:'- Site',targets:[{sha:'siteold',version:'1.5',changelog:'- Ancien site'}],tries:['Voir la page'],steps:[]},news:true});
    await say('Borealis 2.0 est prêt à mettre en ligne'); await say('À essayer avant, sur l’aperçu');
    await say('Relis les notes, puis publie ou envoie une remarque à l’agent.');
    await block.getByRole('button',{name:'Version à publier: v2.0'}).click(); await block.getByRole('button',{name:'v1.5'}).click();
    await say('Borealis 1.5 est prêt à mettre en ligne'); assert.equal(await block.getByRole('textbox').inputValue(),'- Ancien site');
    assert.equal(await block.getByText('À essayer avant, sur l’aperçu').count(),0); await block.getByRole('button',{name:'Mettre la 1.5 en ligne'}).waitFor();
    await block.getByRole('button',{name:'Version à publier: v1.5'}).click(); await block.getByRole('button',{name:'v2.0',exact:true}).click();
    await say('Borealis 2.0 est prêt à mettre en ligne'); await say('À essayer avant, sur l’aperçu');
    for (const [name,href] of [['Site public','https://example.com'],['Aperçu','https://preview.example.com']]) { const link = block.getByRole('link',{name}); assert.equal(await link.getAttribute('href'),href); assert.equal(await link.getAttribute('target'),'_blank'); assert.equal(await link.getAttribute('rel'),'noopener'); assert((await link.boundingBox()).height >= 44); }
    assert.equal(await block.locator('.release-links a').count(), 2);
    await shot('site-ready');
    await page.evaluate(() => { window.stageRefusal = true; }); await building.click();
    const refusal = page.locator('.release-stage [role=alert]'); await refusal.waitFor();
    assert.equal((await refusal.innerText()).replace(/\u00a0/g,' '),'Éléments manquants :\n- adresse publique\n- aperçu'); assert.equal(await refusal.evaluate(n => getComputedStyle(n).whiteSpace),'pre-line');
    await full('site-refusal'); await page.evaluate(() => { window.stageRefusal = false; }); await posted();
    await click('Mettre la 2.0 en ligne'); await say('Mise en ligne en cours'); assert.equal(await block.locator('.release-steps li').count(),5); await say('Site mis en ligne'); await say('Adresse publique vérifiée'); await shot('site-publishing');
    await page.evaluate(() => { views.borealis.pending = {...views.borealis.pending,status:'failed',error:'Déploiement refusé',detail:'Erreur technique'}; });
    await say('La mise en ligne a échoué'); await say('La 1.0 est toujours en ligne.'); assert.equal(await block.getByText('La branche stable n’a pas bougé.').count(),0); await shot('site-failed');
    await set('borealis', {site:{url:'https://example.com',preview_url:'https://preview.example.com',current:'1.0',online:'0.9',drift:true}});
    await say('La 0.9 est en ligne, alors que la version publiée est la 1.0.'); await shot('site-drift');
    await click('Remettre la 1.0 en ligne'); await say('Retour à la 1.0 en cours');
    assert.deepEqual((await posted()).pop(),{action:'back',body:{version:'1.0',again:true}}); assert(await building.isDisabled()); assert.equal(await block.locator('.release-actions button').count(),0); await shot('site-returning');
    await page.evaluate(() => Object.assign(views.borealis,{returning:null,pending:null,news:false,site:{...views.borealis.site,online:'1.0',drift:false},back:{to:'1.0',from:null}}));
    await say('La 1.0 est de nouveau en ligne'); assert.equal(await block.getByText('reste dans').count(),0); await shot('site-returned');
    await set('borealis',{back:null,history:[{sha:'siteold',version:'1.0',changelog:'Ancien site'},{sha:'site123',version:'2.0',changelog:'Site'}],published:{version:'2.0',changelog:'- Site'},previous:'1.0',site:{url:'https://example.com',preview_url:'https://preview.example.com',current:'2.0',online:'2.0',drift:false}});
    await say('La 2.0 est en ligne'); await say('Tes visiteurs voient cette version.'); await shot('site-published');
    await timeline.getByRole('button',{name:'1.0',exact:true}).click();
    await click('Revenir à la 1.0'); await say('Retour à la 1.0 en cours'); assert.deepEqual((await posted()).pop(),{action:'back',body:{version:'1.0'}});
    await page.evaluate(() => Object.assign(views.borealis,{returning:null,back_error:{to:'1.0',error:'Déploiement refusé',detail:'Détail brut'}}));
    await say('Le retour à la 1.0 a échoué.'); await say('La 2.0 est en ligne'); assert.equal(await block.locator('.release-back-error details').getAttribute('open'),null); await shot('site-back-error');
    await block.locator('.release-back-error summary').click(); await say('Détail brut');
    await set('borealis',{back_error:null,site:{url:'javascript:alert(1)',preview_url:'https://preview.example.com',current:'2.0',online:null,drift:true}});
    await say('L’adresse publique ne répond pas, ou ne dit pas quelle version elle montre.'); assert.equal(await block.getByText('La 2.0 est en ligne').count(),0,'no contradicting title'); assert.equal(await block.getByRole('link',{name:'Site public'}).count(),0); await shot('site-unknown');
    await show('cedar'); await page.evaluate(() => { window.multi = {
      web:{...structuredClone(views.atlas),error:null,language:'fr',stage:'testers',pending:{status:'ready',sha:'shared',version:'4.0',changelog:'Notes application',targets:[],tries:[],steps:[]},stable:'3.5',history:[{sha:'old3',version:'3.0',changelog:'Ancien'},{sha:'old35',version:'3.5',changelog:'Stable'}],previous:'3.0',news:true},
      site:{...structuredClone(views.atlas),error:null,stage:'building',stable:null,pending:null,previous:null,news:true}
    }; }); await posted(); await show('atlas');
    const selector = page.getByRole('combobox',{name:'Livrable'});
    await selector.waitFor(); assert.equal(await selector.inputValue(),'web');
    assert((await selector.boundingBox()).height >= 44);
    await say('Atlas 4.0 est prêt à publier');
    assert(await page.evaluate(() => calls.some(c => c.includes('deliverable=web'))));
    await area.fill('Application modifiée');
    await selector.selectOption('site'); await building.waitFor(); assert(await building.isChecked());
    await withTesters.click(); await block.getByRole('button', {name:'Préparer un jalon'}).waitFor();
    const stagePost = (await posted()).pop(); assert.equal(stagePost.deliverable,'site');
    if (width === 1280) {
      // Replay the UI request through the real router against an isolated project.
      const requestUrl = await page.evaluate(() => calls.filter(c => c.startsWith('/projects/atlas/release/stage?')).at(-1));
      const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'release-ui-api-'));
      const test = `import json, os\nfrom conftest import env, isolated_hermes_home\nfrom test_release import api, git_identity\n\ndef test_ui_request(api):\n    config = {'release': {'deliverables': {'web': {'test': 'exit 0'}, 'site': {'test': 'exit 0'}}}}\n    (api.project.repo / 'pilotage.json').write_text(json.dumps(config))\n    api.project.commit('1.0.0')\n    url = '/projects/example/release'\n    assert api.client.get(url + '/deliverables').json() == {'deliverables': ['web', 'site']}\n    before = api.client.get(url + '?deliverable=web').json()\n    legacy = api.client.get(url).json()\n    response = api.client.post(os.environ['UI_URL'].replace('/atlas/', '/example/'), json=json.loads(os.environ['UI_BODY']))\n    assert response.status_code == 200, response.text\n    assert response.json()['stage'] == 'testers'\n    assert api.client.get(url + '?deliverable=site').json()['stage'] == 'testers'\n    assert api.client.get(url + '?deliverable=web').json() == before\n    assert api.client.get(url).json() == legacy\n`;
      const testFile = path.join(dir, 'test_ui_api.py'); fs.writeFileSync(testFile, test);
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('HERMES_') && !k.startsWith('PILOTAGE_')));
      Object.assign(env, {HOME:dir, TMPDIR:dir, PYTHONPATH:[path.join(__dirname), process.env.HERMES_AGENT_DIR || path.join(os.homedir(), '.hermes/hermes-agent')].join(path.delimiter), UI_URL:requestUrl, UI_BODY:JSON.stringify(stagePost.body)});
      const result = spawnSync(process.env.RELEASE_TEST_PYTHON || 'python3', ['-m','pytest','-q',testFile], {env,encoding:'utf8',timeout:120000});
      assert.equal(result.status, 0, result.stdout + result.stderr + (result.error || ''));
      console.log('ok real backend UI request');
    }
    await selector.selectOption('web'); await say('Atlas 4.0 est prêt à publier');
    assert.equal(await area.inputValue(),'Application modifiée');
    await page.evaluate(() => { window.holdNamedStage = 'web'; });
    await building.click(); await page.waitForFunction(() => window.releaseNamedStage);
    await selector.selectOption('site'); await block.getByRole('button', {name:'Préparer un jalon'}).waitFor();
    const callsBefore = await page.evaluate(() => calls.length);
    await page.evaluate(() => { window.holdNamedStage = null; releaseNamedStage(); });
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(n => calls.slice(n).filter(c => c.includes('deliverable=web')).length, callsBefore), 0, 'old stage failure must not refresh another deliverable');
    assert.equal(await page.getByText('delayed refusal').count(), 0);
    await posted(); await page.evaluate(() => { window.holdNamedRead = 'web'; });
    await selector.selectOption('web'); await page.waitForFunction(() => window.releaseNamedRead);
    await selector.selectOption('site'); await block.getByRole('button', {name:'Préparer un jalon'}).waitFor();
    await page.evaluate(() => { window.holdNamedRead = null; releaseNamedRead(); });
    await page.waitForTimeout(100); assert.equal(await block.getByText('Atlas 4.0 est prêt à publier').count(), 0);
    await selector.selectOption('web'); await say('Atlas 4.0 est prêt à publier');
    await english.click(); assert.deepEqual((await posted()).pop(),{action:'language',body:{language:'en'},deliverable:'web'});
    await click('Pas encore'); await block.getByRole('textbox',{name:'Qu’est-ce qui manque ?'}).fill('À corriger'); await click('Envoyer à l’agent');
    assert.equal((await posted()).pop().deliverable,'web');
    await click('Annuler ce jalon'); assert.equal((await posted()).pop().deliverable,'web');
    await click('Préparer un jalon'); assert.equal((await posted()).pop().deliverable,'web');
    await click('Annuler ce jalon'); await posted();
    await selector.selectOption('site'); await block.getByRole('button',{name:'Préparer un jalon'}).waitFor(); await click('Préparer un jalon');
    assert.equal((await posted()).pop().deliverable,'site');
    await selector.selectOption('web'); await timeline.getByRole('button',{name:'3.0',exact:true}).click(); await click('Revenir à la 3.0'); assert.deepEqual((await posted()).pop(),{action:'back',body:{version:'3.0'},deliverable:'web'});
    await page.evaluate(() => { multi.site.pending = {status:'ready',sha:'shared',version:'5.0',changelog:'Notes site',targets:[],tries:[],steps:[]}; });
    await selector.selectOption('site'); await say('Atlas 5.0 est prêt à publier'); await click('Publier la 5.0 en stable');
    assert.deepEqual((await posted()).pop(),{action:'publish',body:{sha:'shared',changelog:'Notes site'},deliverable:'site'});
    const siteReads = () => page.evaluate(() => calls.filter(c => c === '/projects/atlas/release?deliverable=site').length);
    const beforePoll = await siteReads(); await page.clock.runFor(2100);
    await page.waitForFunction(n => calls.filter(c => c === '/projects/atlas/release?deliverable=site').length > n, beforePoll);
    await selector.selectOption('web'); await block.getByRole('button',{name:'Préparer un jalon'}).waitFor();
    const afterSwitch = await siteReads(); await page.clock.runFor(2100); assert.equal(await siteReads(), afterSwitch, 'old polling stops after selection changes');
    await show('cedar'); await page.evaluate(() => { window.items = ['web']; multi.web.news = true; }); await show('atlas');
    await block.getByRole('button',{name:'Préparer un jalon'}).waitFor(); assert.equal(await selector.count(),0);
    await click('Préparer un jalon'); assert.equal((await posted()).pop().deliverable,'web');
    await show('cedar'); await page.evaluate(() => { window.failDiscovery = true; }); await show('atlas');
    await page.getByText('Les versions de ce projet n’ont pas pu être lues.').waitFor();
    assert.equal(await page.locator('.release-stage').count(), 0, 'discovery errors never fall back to legacy controls');
    await page.evaluate(() => { window.failDiscovery = false; }); await page.getByRole('button',{name:'Réessayer'}).click();
    await say('Un agent rédige le jalon.');
    assert.deepEqual(errors, []); await context.close(); console.log('ok release ' + width);
  }} finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
