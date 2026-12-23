// The one-line view of the queue with the real plugin and React; the API is an in-memory fixture.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
// The second style rule is the one the Hermes app applies to every element under reduced motion.
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important}}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const params = new URLSearchParams(location.search), now = Math.floor(Date.now()/1000);
const card = (i,x) => ({board:'default',task_id:'t_'+i,title:'Card '+i,project:i === 0 ? 'Oak Meadow' : 'Example '+(i%4),project_slug:'example-'+(i%4),assignee:'coder',...x});
window.list = (from,n,x) => Array.from({length:n},(_,i) => card(from+i,x)); window.reads = [];
const n = (name,fallback) => Number(params.get(name) ?? fallback);
window.house = {work:list(0,n('work',7),{activity:'write',started_at:now}),ready:list(100,n('ready',2),{reason:'Waiting',reason_key:'next_tick'}),mine:list(200,n('mine',2),{since:now}),blocked:list(300,n('blocked',1),{since:now}),scheduled:{next:list(400,6,{until:now+86400}),more:3},done:[]};
const desks = () => params.has('desks') ? {slots:{mode:params.has('held') ? 'blocked' : 'fixed',limit:n('desks'),running:window.house.work.length,auto:{max:16},reading:null,targets:[],revision:'r',block:params.has('held') ? {since:now,phase:'held',restart:null,error:null,restarted_at:null,before:{mode:'fixed',limit:n('desks')}} : null}} : {};
const queue = () => ({...desks(),house:structuredClone(window.house),limit:{max:params.has('unknown') ? null : n('max',12),max_spawn:12,per_profile:null,advised:null,interval:60,editable:true},running:{total:window.house.work.length,by_project:[]},counts:{running:window.house.work.length,ready:window.house.ready.length},ready:window.house.ready,stale:[],quota:[]});
const listeners = {}; let view = params.get('view') === 'line' ? 'Line' : 'Queue'; window.choose = v => { view = v; listeners['plugin.pilotage.settings.changed']({payload:{written:['queue_view']}}); };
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
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const open = async (width,query) => {
  const p = await browser.newPage({viewport:{width,height:900}}); p.errors=[]; p.on('pageerror',e=>p.errors.push(String(e)));
  await p.route('http://pilotage.test/**',r=>{ const name=new URL(r.request().url()).pathname.slice(1), map={'':html,'entry.js':entry,'plugin.js':source,'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'}; let body=map[name]; if(['react.js','react-dom.js'].includes(name)) body=fs.readFileSync(path.join(react,name),'utf8'); const art=name.match(/^art\/([a-z]+)\.b64$/); if(art) body=fs.readFileSync(path.join(__dirname,'../dashboard/art',art[1]+'.webp')).toString('base64'); return r.fulfill({status:body===undefined?404:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body:body||''}); });
  await p.goto('http://pilotage.test/?'+query+'#/pilotage'); return p;
 };
 try {
  for(const width of [1280,390]) for(const max of [12,16,64]) {
   const p=await open(width,'view=line&max='+max); await p.locator('.queue-slot').first().waitFor({timeout:8000});
   assert.equal(await p.locator('.queue-section .queue-slot').count(),max);
   assert.equal(await p.locator('.queue-section .queue-slot.busy').count(),7);
   assert.deepEqual(await p.locator('.queue-section .house, .queue-section .forge, .queue-section canvas').count(),0);
   assert(await p.evaluate(()=>{const s=document.querySelector('.queue-section'),row=s.querySelector('.queue-slots'),cells=[...row.children],tops=cells.map(e=>e.getBoundingClientRect().top); return tops.every(y=>Math.abs(y-tops[0])<1) && s.scrollWidth<=s.clientWidth && row.scrollWidth<=row.clientWidth && row.getBoundingClientRect().right<=s.getBoundingClientRect().right+1;}));
   if(width===390 && max===16) assert(await p.locator('.queue-slot.busy .logo-initials').first().evaluate(e=>{ const svg=e.ownerSVGElement, r=e.getBoundingClientRect(), s=svg.getBoundingClientRect(), size=parseFloat(getComputedStyle(e).fontSize)*svg.getBoundingClientRect().width/32; return e.textContent==='OM' && getComputedStyle(e).display!=='none' && size>=12 && r.left>=s.left && r.right<=s.right; }), 'phone initials fit and are readable');
   await p.locator('.queue-slot.busy').first().click(); await p.locator('.card-sheet').waitFor(); await p.keyboard.press('Escape');
   await p.locator('.house-size').click(); await p.locator('.house-dialog .house-rest').waitFor();
   assert.equal(await p.locator('.house-dialog .house-rest section').count(),5);
   assert.match(await p.locator('.house-dialog .house-rest').innerText(),/\+3/);
   assert(await p.evaluate(()=>['.house-dialog','.house-scroll'].every(q=>{const e=document.querySelector(q);return e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=innerWidth;})));
   assert.deepEqual(p.errors,[]); await p.close();
  }
  for (const work of [0,7]) { const u=await open(390,'view=line&unknown=1&work='+work); await u.locator('.queue-slot').first().waitFor(); assert.equal(await u.locator('.queue-slot').count(),Math.max(1,work)); assert.deepEqual(u.errors,[]); await u.close(); }
  const p=await open(390,'desks=5'); await p.locator('.house-bot').first().waitFor(); await p.evaluate(()=>choose('Line')); await p.locator('.queue-slot.busy').first().waitFor();
  assert.equal(await p.locator('.queue-slot.closes[aria-label*="closes after this card"]').count(),2); assert.equal(await p.locator('.queue-slot.off').count(),9);
  await p.evaluate(()=>choose('Forge')); await p.locator('.forge-bot').first().waitFor(); assert.equal(await p.locator('.queue-slot').count(),0); assert.deepEqual(p.errors,[]); await p.close();
  console.log('line in the browser: ok');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
