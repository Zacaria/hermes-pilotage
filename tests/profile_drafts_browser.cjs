// Real React and Chromium: what one Hermes profile types and caches in the browser is never shown under another.
const fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require(process.env.PW_MODULE || 'playwright');
const source=fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8')+'\nexport {Page};';
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><div id="elsewhere"></div><script type="module" src="/entry.js"></script>`;
// A readable atom like the host's: subscribe calls back at once and returns the unsubscribe.
const atom=`let value='default';const listeners=new Set();window.switchProfile=v=>{value=v;listeners.forEach(f=>f(v));};
export const host={state:{profile:{get:()=>value,subscribe(f){listeners.add(f);f(value);return ()=>listeners.delete(f);}}}};`;
const sdk=host=>`${host}export const ROUTES_AREA='routes', SIDEBAR_NAV_AREA='sidebar';`;
// The fake backend answers for the profile on screen when asked, as the host routes ctx.rest.
const entry=`import React from 'react';import {createRoot} from 'react-dom/client';import {host} from '@hermes/plugin-sdk';import plugin,{Page} from './plugin.js';
window.hold=false;window.held=[];window.shared=false;
const project=name=>({slug:name,name:'Example/'+name,status:'avance',frise:[],en_cours:[],attend:[],changes:{total:0}});
function answer(path,profile){
 const name=profile==='default'?'drive':profile+'-notes', p=project(name), now=Date.now()/1000;
 if(path==='config') return {language:profile==='default'?'fr':'en',timezone:'UTC',modules:{requests:true}};
 if(path==='overview') return {generated_at:now,projets:[p],projects:[p],a_toi:[{board:'default',task_id:'t_1',project:p.name,title:'Question',question:'Question',status:'blocked'}],a_trier:[],hors_projet:[],de_cote:[],boards:{},profiles:[]};
 if(path==='projects') return {projects:[p]};
 if(path==='indicators') return {generated_at:now,days:7,start:now-604800,end:now,recorded_since:null,window:null,previous:null,projects:[],cards:[],cards_total:0,approvals:{rules:[]},errors:[],warming:false,failed:false,goals:{},missed:[],shared:window.shared};
 if(path==='logos') return {logos:{}};
 return null;
}
const rest=url=>{const path=url.slice(1).split('?')[0], value=answer(path,host.state?.profile.get()||'default');
 const done=()=>value?Promise.resolve(value):Promise.reject(Error('404'));
 return window.hold?new Promise((resolve,reject)=>window.held.push(()=>done().then(resolve,reject))):done();};
const storage={get:(k,d)=>{const v=localStorage.getItem('hermes.plugin.pilotage.'+k);return v===null?d:JSON.parse(v);},set:(k,v)=>localStorage.setItem('hermes.plugin.pilotage.'+k,JSON.stringify(v))};
plugin.register({onDispose(){},registerMany(){},storage,rest});
createRoot(document.getElementById('root')).render(React.createElement(Page));
window.mountRequest=()=>createRoot(document.getElementById('elsewhere')).render(React.createElement(window.PilotageRequest,{}));`;

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 async function open({width=1280,host=atom,hash='#/pilotage'}={}) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://pilotage.test/**',r=>{const name=new URL(r.request().url()).pathname.slice(1),files={'':html,'entry.js':entry,'plugin.js':source,'sdk.js':sdk(host)};
   const body=files[name]??(['react.js','react-dom.js'].includes(name)?fs.readFileSync(path.join(process.env.REACT_ESM_DIR,name),'utf8'):undefined);
   return body===undefined?r.fulfill({status:404,body:''}):r.fulfill({contentType:name?'text/javascript':'text/html',body});});
  await page.goto('http://pilotage.test/'+hash);
  page.done=async()=>{assert.deepEqual(errors,[]);await context.close();};
  return page;
 }
 const stored=(page,key)=>page.evaluate(k=>{const v=localStorage.getItem(k);return v&&JSON.parse(v);},key);
 const draft=async(page,key)=>(await stored(page,'pilotage:draft:'+key))?.v ?? null;
 const keys=page=>page.evaluate(()=>Object.keys(localStorage));
 const reply=page=>page.locator('#root .deck .composer textarea');
 const request=async(page,root='#root')=>{const area=page.locator(root+' .ask-panel textarea');await page.locator(root+' .ask-fab').waitFor({state:'attached'});if(!await area.count()) await page.locator(root+' .ask-open').click();return area;};
 // Type and switch in one task: the 300 ms draft timer cannot have run in between.
 const typeThenSwitch=(page,fields,profile)=>page.evaluate(([fields,profile])=>{const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
  for(const [selector,text] of fields){const n=document.querySelector(selector);set.call(n,text);n.dispatchEvent(new Event('input',{bubbles:true}));}
  switchProfile(profile);},[fields,profile]);
 const shows=(page,name)=>page.locator('#root').getByText('Example/'+name).locator('visible=true').first();
 try {
  // Drafts, images, the request form published to other pages, snapshot and config.
  const page=await open();await shows(page,'drive').waitFor();
  await reply(page).fill('default reply');await (await request(page)).fill('default request');
  await page.locator('#root .deck .composer input[type=file]').setInputFiles({name:'one.png',mimeType:'image/png',buffer:Buffer.from('image')});
  await page.locator('#root .deck .composer-thumb img').waitFor();
  await page.waitForTimeout(400);
  assert.equal(await draft(page,'reply:default:t_1'),'default reply');assert.equal(await draft(page,'request'),'default request');
  await page.evaluate(()=>window.hold=true);
  await typeThenSwitch(page,[['#root .deck .composer textarea','default reply, late'],['#root .ask-panel textarea','default request, late']],'alex');
  // Nothing of default's is on screen under alex, before alex's backend has answered anything.
  await page.locator('#root .deck-skeleton').waitFor();
  assert.equal(await page.getByText('Example/drive').count(),0,'default snapshot shown under alex');
  // No cached config for alex yet, so no request button: default's (requests on) is not borrowed.
  assert.equal(await page.locator('#root .ask-fab').count(),0,'default config shown under alex');
  assert.equal(await draft(page,'reply:default:t_1'),'default reply, late');assert.equal(await draft(page,'request'),'default request, late');
  assert(!(await keys(page)).some(k=>k.includes('@alex')),'nothing of default written under alex');
  await page.evaluate(()=>{window.hold=false;window.held.splice(0).forEach(f=>{f();});});
  await shows(page,'alex-notes').waitFor();
  assert.equal(await reply(page).inputValue(),'');assert.equal(await page.locator('#root .composer-thumb').count(),0,'default image shown under alex');
  assert.equal(await (await request(page)).inputValue(),'');
  await reply(page).fill('alex reply');await (await request(page)).fill('alex request');
  await typeThenSwitch(page,[['#root .deck .composer textarea','alex reply, late']],'default');
  await shows(page,'drive').waitFor();
  assert.equal(await reply(page).inputValue(),'default reply, late');assert.equal(await (await request(page)).inputValue(),'default request, late');
  await page.locator('#root .deck .composer-thumb img').waitFor();
  assert.equal(await draft(page,'@alex:reply:default:t_1'),'alex reply, late');assert.equal(await draft(page,'@alex:request'),'alex request');
  // The published request form follows the profile too.
  await page.evaluate(()=>mountRequest());
  const elsewhere=await request(page,'#elsewhere');assert.equal(await elsewhere.inputValue(),'default request, late');
  await page.evaluate(()=>switchProfile('alex'));
  await page.waitForFunction(()=>document.querySelector('#elsewhere textarea')?.value==='alex request');
  await page.evaluate(()=>switchProfile('robin'));
  await page.locator('#elsewhere .ask-open').waitFor();assert.equal(await (await request(page,'#elsewhere')).inputValue(),'');
  // A read asked under default and answered under alex is not cached as alex's.
  await page.evaluate(()=>{switchProfile('default');});await shows(page,'drive').waitFor();
  await page.evaluate(()=>{window.hold=true;window.held.length=0;localStorage.removeItem('pilotage:snapshot:@alex:overview');localStorage.removeItem('pilotage:@alex:config');switchProfile('robin');switchProfile('default');});
  await page.waitForFunction(()=>window.held.length>0);
  await page.evaluate(()=>window.stale=window.held.splice(0));
  await page.evaluate(()=>switchProfile('alex'));await page.locator('#root .deck-skeleton').waitFor();
  await page.evaluate(()=>window.stale.forEach(f=>{f();}));await page.waitForTimeout(200);
  assert.equal(await stored(page,'pilotage:snapshot:@alex:overview'),null);assert.equal(await stored(page,'pilotage:@alex:config'),null);
  assert.equal(await page.getByText('Example/drive').count(),0);
  // Back to default, backend silent: its own cache is still there.
  await page.evaluate(()=>switchProfile('default'));await shows(page,'drive').waitFor();
  assert.equal((await stored(page,'pilotage:config')).language,'fr');
  // The last page and visit are a profile's too.
  await page.evaluate(()=>switchProfile('default'));
  const own=await keys(page);
  for(const key of ['hermes.plugin.pilotage.lastVisit','hermes.plugin.pilotage.@alex:lastVisit']) assert(own.includes(key),key);
  await page.done();

  // A host without host.state.profile: the old keys, as before.
  const old=await open({host:'export const host={};'});await shows(old,'drive').waitFor();
  await reply(old).fill('old host');await (await request(old)).fill('old request');await old.waitForTimeout(400);
  assert.equal(await draft(old,'reply:default:t_1'),'old host');assert.equal(await draft(old,'request'),'old request');
  const all=await keys(old);
  for(const key of ['pilotage:config','pilotage:snapshot:overview']) assert(all.includes(key),key);
  assert(!all.some(k=>k.includes('@')),all.join());
  await old.reload();await shows(old,'drive').waitFor();assert.equal(await reply(old).inputValue(),'old host');
  await old.done();

  // Indicators: one caption when the figures cover this profile only.
  const caption=/share_profiles/;
  for(const width of [1280,390]) for(const shared of [false,true]) {
   const view=await open({width});await view.evaluate(v=>{window.shared=v;},shared);
   await view.evaluate(()=>{switchProfile('alex');location.hash='#/pilotage?view=indicators';});
   await view.locator('.ind-view .ind-computed').filter({hasText:/\d/}).waitFor();
   const line=view.locator('.ind-view > p.caption').filter({hasText:caption});
   assert.equal(await line.count(),shared?0:1,`caption, shared=${shared}, ${width}px`);
   if(!shared){assert(await line.isVisible());assert(await line.evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=12));
    assert.equal(await line.textContent(),'Sessions, questions and approvals of this profile only; tokens and cost per card need every profile. To count the others too, set share_profiles in pilotage.yaml.');}
   assert(await view.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`horizontal overflow at ${width}px`);
   await view.done();
  }
  console.log('ok profile drafts, snapshots, config and indicators caption');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
