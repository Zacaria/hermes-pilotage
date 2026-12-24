// The Line view of the queue (the rail, and the register when enlarged) with the real plugin and React; the API is an in-memory fixture.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
// The second style rule is the one the Hermes app applies to every element under reduced motion.
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important}}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const params = new URLSearchParams(location.search), now = Math.floor(Date.now()/1000);
const card = (i,x) => ({board:'default',task_id:'t_'+i,title:i === 0 ? 'Move the recipe search to the new index and keep every saved filter, including those shared by link between two households' : 'Card '+i,project:i === 0 ? 'Oak Meadow' : 'Example '+(i%4),project_slug:'example-'+(i%4),assignee:'coder',...x});
window.list = (from,n,x) => Array.from({length:n},(_,i) => card(from+i,x)); window.reads = [];
const n = (name,fallback) => Number(params.get(name) ?? fallback);
window.house = {work:list(0,n('work',7),{activity:'write',started_at:now}).map((x,i)=>({...x,...(i===5?{activity:'idle'}:i===6?{stale:true}:{})})),ready:list(100,n('ready',2),{reason:'Waiting',reason_key:'next_tick'}),mine:list(200,n('mine',2),{since:now}),blocked:list(300,n('blocked',1),{since:now}),scheduled:{next:list(400,6,{until:now+86400}),more:3},done:[]};
const desks = () => params.has('desks') ? {slots:{mode:params.has('held') ? 'blocked' : 'fixed',limit:n('desks'),running:window.house.work.length,auto:{max:16},reading:null,targets:[],revision:'r',block:params.has('held') ? {since:now,phase:'held',restart:null,error:null,restarted_at:null,before:{mode:'fixed',limit:n('desks')}} : null}} : {};
const queue = () => ({...desks(),house:structuredClone(window.house),limit:{max:params.has('unknown') ? null : n('max',12),max_spawn:12,per_profile:null,advised:null,interval:60,editable:true},running:{total:window.house.work.length,by_project:[]},counts:{running:window.house.work.length,ready:window.house.ready.length},ready:window.house.ready,stale:[],quota:[]});
const listeners = {}; let view = params.has('view') ? params.get('view') : 'Queue'; window.choose = v => { view = v; listeners['plugin.pilotage.settings.changed']({payload:{written:['queue_view']}}); };
plugin.register({onDispose(){},onEvent:(type,fn)=>{listeners[type]=fn;return ()=>{delete listeners[type]}},registerMany(){},storage:{get:(k,d)=>{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))},rest:async p=>{const key=p.split('?')[0]; reads.push(key);
if(key==='/config')return {language:'en',timezone:'UTC',...(params.has('missing') ? {} : {queue_view:view}),modules:{products:false,requests:false}};
if(key==='/overview')return {generated_at:now,projets:[],a_toi:[],a_trier:[],hors_projet:[],de_cote:[],projects:[{slug:'example-1',logo:'v1'}],boards:{},profiles:[]};
if(key==='/logos')return {logos:{'example-1':{v:'v1',src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aN8AAAAASUVORK5CYII='}}};
if(key==='/card-models')return {cards:Object.fromEntries(decodeURIComponent(p.split('?')[1].slice(6)).split(',').map(k=>[k,{models:[{model:({t_2:'claude-opus-5',t_3:'gpt-6',t_4:'some-local-model'})[k.split(':')[1]] || 'claude-sonnet-5',turns:([0,1,20,50,100][Number(k.split('t_')[1])] ?? 3),...(k.endsWith(':t_0')?{tokens:2100000,thinking:2}:{})}],unmeasured:0,...({t_1:{thinking:{level:1}},t_2:{thinking:{level:2,effort:'low'}},t_3:{thinking:{level:3,effort:'high'}}}[k.split(':')[1]] || {})}]))};
if(key==='/queue')return queue();
if(key==='/card')return {...card(0),body:'Description',task:{status:'running'},comments:[],attachments:[],links:{parents:[],children:[]}};
if(key==='/metrics')return {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
return {};}});createRoot(document.getElementById('root')).render(React.createElement(Body));`;

(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const open = async (width,query,options={}) => {
  const p = await browser.newPage({viewport:{width,height:900},...options}); p.errors=[]; p.on('pageerror',e=>p.errors.push(String(e)));
  await p.route('http://pilotage.test/**',r=>{ const name=new URL(r.request().url()).pathname.slice(1), map={'':html,'entry.js':entry,'plugin.js':source,'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'}; let body=map[name]; if(['react.js','react-dom.js'].includes(name)) body=fs.readFileSync(path.join(react,name),'utf8'); return r.fulfill({status:body===undefined?404:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body:body||''}); });
  await p.goto('http://pilotage.test/?'+query+'#/pilotage'); return p;
 };
 try {
  for(const width of [1280,390]) for(const max of [12,16,64]) {
   const p=await open(width,'view=Line&max='+max); await p.locator('.line-desks').waitFor({timeout:8000});
   assert.equal(await p.locator('.queue-section .line-desks .desk').count(),7);
   assert.equal(await p.locator('.queue-section .line-empty').count(),max-7);
   assert.equal(await p.locator('.queue-section .line-room').count(),5);
   assert(await p.locator('.queue-section').evaluate(e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=innerWidth));
   await p.waitForFunction(()=>reads.includes('/card-models'));
   await p.locator('.line-desks .line-card').first().hover(); const tip=p.locator('.line-tip'); await tip.getByText('Sonnet').waitFor(); await tip.hover(); assert.equal(await tip.count(),1);
   assert.deepEqual(await tip.evaluate(e=>[...e.children].map(c=>c.innerText)),['Move the recipe search to the new index and keep every saved filter, including those shared by link between two households','Oak Meadow · writing · Sonnet · 0 turns · normal thinking · 2.1M\u00a0tokens']); assert.equal(await tip.locator('a').count(),0);
   assert((await p.locator('.line-desks .line-card').first().getAttribute('aria-label')).includes('normal thinking · 2.1M\u00a0tokens'));
   assert(await tip.evaluate(e=>{const r=e.getBoundingClientRect();return e.scrollWidth<=e.clientWidth && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;}),'a long title is not cut');
   assert.equal(await tip.getAttribute('aria-hidden'),'true'); assert.equal((await p.locator('.line-desks .line-card').first().getAttribute('aria-label')).split('Move the recipe').length,2,'the title is read once');
   await p.keyboard.press('Escape'); await p.locator('.line-desks .line-card').first().click(); await p.locator('.card-sheet').waitFor(); await p.mouse.move(2,2); await p.keyboard.press('Escape'); await p.locator('.card-sheet').waitFor({state:'detached'}); await p.waitForTimeout(300); assert.equal(await p.locator('.line-tip').count(),0,'closing a card opens no bubble');
   await p.locator('.house-size').click(); await p.locator('.house-dialog .line-register').waitFor(); assert.equal(await p.locator('.house-dialog .register').count(),7);
   assert.deepEqual(p.errors,[]); await p.close();
  }
  for (const width of [1280,390,320]) {
   const p=await open(width,'view=Line'); await p.locator('.line-desks').waitFor(); await p.waitForFunction(()=>reads.includes('/card-models')); await p.locator('.desk .line-thinking').first().waitFor();
   assert.deepEqual(await p.locator('.desk').evaluateAll(rows=>rows.slice(0,4).map(r=>r.querySelectorAll('.line-thinking i').length)),[0,1,2,3]);
   assert(await p.locator('.desk .line-thinking').first().isVisible());
   const card=p.locator('.desk .line-card').nth(3); await card.hover(); const tip=p.locator('.line-tip'); assert.equal(await tip.locator('.line-tip-thinking').innerText(),'Intense thinking · set to high'); assert.equal((await card.getAttribute('aria-label')).split('Intense thinking').length,2);
   await p.locator('.house-size').click(); await p.locator('.register .line-thinking').first().waitFor(); assert.deepEqual(await p.locator('.register').evaluateAll(rows=>rows.slice(0,4).map(r=>r.querySelectorAll('.line-thinking i').length)),[0,1,2,3]); assert(await p.locator('.register .line-thinking').first().isVisible()); await p.close();
  }
  const full=await open(390,'view=Line&max=16&work=16&blocked=0'); await full.locator('.line-desks').waitFor(); assert.equal(await full.locator('.line-desks .desk').count(),16); assert.equal(await full.locator('.line-empty').count(),0); assert.equal(await full.locator('.line-room.is-blocked').count(),0); await full.close();
  const empty=await open(390,'view=Line&max=12&work=0'); await empty.locator('.line-desks').waitFor(); assert.equal(await empty.locator('.line-empty').count(),12); await empty.close();
  const closed=await open(390,'view=Line&desks=5'); await closed.locator('.line-desks').waitFor(); assert.equal(await closed.locator('.line-logo.closes').count(),2); assert.equal(await closed.locator('.line-empty.off').count(),9); await closed.close();
  const cap=await open(390,'view=Line&ready=20'); await cap.locator('.line-more').click(); await cap.locator('.house-dialog .line-register').waitFor(); assert.equal(await cap.locator('.house-dialog .is-ready .line-card').count(),20); await cap.close();
  const detail=await open(320,'view=Line&max=16'); await detail.locator('.line-desks').waitFor(); await detail.waitForFunction(()=>document.querySelector('.desk .line-footer')?.textContent.includes('Sonnet'));
  assert.deepEqual(await detail.locator('.line-desks .desk').evaluateAll(rows=>rows.slice(0,5).map(r=>r.querySelectorAll('.line-turns .filled').length)),[0,1,2,3,4]);
  assert.deepEqual(await detail.locator('.line-desks .desk').evaluateAll(rows=>rows.slice(0,5).map(r=>r.querySelector('.line-footer span').textContent)),['Sonnet','Sonnet','Opus','GPT','some-local-model']);
  assert.equal(await detail.locator('.line-act.is-idle').count(),1); assert.equal(await detail.locator('.line-act.is-stale').count(),1);
  assert(await detail.locator('.queue-section').evaluate(e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=innerWidth));
  await detail.locator('.house-size').click(); const first=detail.locator('.house-dialog .register .line-card').first(); await detail.keyboard.press('Tab'); await detail.keyboard.press('Tab'); assert(await first.evaluate(e=>e===document.activeElement)); await detail.locator('.house-dialog .line-tip').waitFor(); await detail.keyboard.press('Escape'); assert.equal(await detail.locator('.house-dialog').count(),1); assert.equal(await detail.locator('.house-dialog .line-tip').count(),0); await detail.close();
  const touch=await open(390,'view=Line',{hasTouch:true,isMobile:true}); await touch.locator('.line-desks .line-card').first().tap(); await touch.locator('.line-tip').waitFor(); assert.equal(await touch.locator('.card-sheet').count(),0); await touch.locator('.line-desks .line-card').first().tap(); await touch.locator('.card-sheet').waitFor(); await touch.close();
  const reduced=await open(390,'view=Line',{reducedMotion:'reduce'}); await reduced.locator('.line-act.pulse').first().waitFor(); assert.deepEqual(await reduced.locator('.line-act.pulse').first().evaluate(e=>[getComputedStyle(e).animationDuration,getComputedStyle(e).animationIterationCount,e.getAnimations().length]),['3.2s','infinite',1]); await reduced.close();
  console.log('line in the browser: ok');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
