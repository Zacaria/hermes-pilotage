// Real plugin and React; API responses are neutral in-memory fixtures.
const fs=require('fs'), path=require('path'), assert=require('assert');
const {chromium}=require(process.env.PW_MODULE || 'playwright');
const react=process.env.REACT_ESM_DIR;
if(!react) throw Error('Set REACT_ESM_DIR');
const source=fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8')+'\nexport {Body};';
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry=`import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Body} from './plugin.js';
const count=Number(new URLSearchParams(location.search).get('count')||8), now=Math.floor(Date.now()/1000);
const items=Array.from({length:count},(_,i)=>({board:'default',task_id:'t_'+i,project:'Example',title:'Card '+i,question:'Question '+i,status:'blocked',since:now}));
window.posts=[]; window.failReply=false;
const overview={generated_at:now,projets:[],a_toi:items,a_trier:[],hors_projet:[],de_cote:[],projects:[],boards:{},profiles:[]};
const storage={get:(k,d)=>d,set:()=>{}};
plugin.register({onDispose(){},registerMany(){},storage,rest:async(p,opt)=>{const key=p.split('?')[0]; if(opt?.method==='POST'){posts.push({key,body:opt.body});if(failReply) throw Error('offline');return {};}
if(key==='/config')return {language:'en',timezone:'UTC',modules:{products:false,requests:false}};
if(key==='/overview')return overview;
if(key==='/history'){const day=new URLSearchParams(p.split('?')[1]).get('day')||'2025-04-02';return {day,previous:'2025-04-01',items:[]};}
if(key==='/card'){const id=new URLSearchParams(p.split('?')[1]).get('task_id');return {...items.find(x=>x.task_id===id),body:'Description',task:{status:'blocked'},comments:[],attachments:[],links:{parents:[],children:[]}};}
if(key==='/queue')return {limit:{max:1},running:{total:0,by_project:[]},counts:{ready:0},ready:[],stale:[],quota:[]};
if(key==='/metrics')return {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
return {};}});createRoot(document.getElementById('root')).render(React.createElement(Body));`;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
async function open(width,count=8){const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});page.on('pageerror',e=>console.error('pageerror',e));await page.route('http://pilotage.test/**',r=>{const name=new URL(r.request().url()).pathname.slice(1),map={'':html,'entry.js':entry,'plugin.js':source,'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'};const body=map[name]??(['react.js','react-dom.js'].includes(name)?fs.readFileSync(path.join(react,name),'utf8'):undefined);return r.fulfill({status:body===undefined?404:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body:body||''});});await page.goto('http://pilotage.test/?count='+count+'#/pilotage');await page.locator('.deck-layout[aria-busy=false] .deck').waitFor();return page;}
try {for(const width of [1280,1500]){const p=await open(width);const geo=await p.evaluate(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,right:r.right,height:r.height}};return {deck:box('.deck-section'),aside:box('.next-up'),copy:box('.deck .card-id'),composer:box('.deck .composer')};});assert(Math.abs(geo.deck.top-geo.aside.top)<=1,JSON.stringify(geo));assert(Math.abs(geo.deck.bottom-geo.aside.bottom)<=1,JSON.stringify(geo));assert(Math.abs(geo.copy.right-geo.composer.right)<=2,JSON.stringify(geo));assert.equal(await p.locator('.next-up button').count(),8);await p.locator('.next-up button').nth(6).click();assert((await p.locator('.deck .q').innerText()).includes('Card 6'));assert.equal(await p.locator('.next-up [aria-current=true]').count(),1);assert((await p.locator('.next-up [aria-current=true]').innerText()).includes('Card 6'));await p.locator('.deck-nav button').last().click();assert((await p.locator('.next-up [aria-current=true]').innerText()).includes('Card 7'));await p.getByRole('button',{name:'See all',exact:true}).click();assert.equal(await p.locator('.next-up').count(),0);await p.close();}
const keys=await open(1280);
const current=keys.locator('.next-up [aria-current=true]');
const stillFirst=async label=>assert((await current.innerText()).includes('Card 0'),label);
await keys.locator('.history-open').click();
await keys.getByRole('button',{name:'Previous day'}).waitFor();
await keys.locator('.history-date [aria-live]').filter({hasText:'2'}).waitFor();
await keys.keyboard.press('ArrowLeft');
await keys.locator('.history-date [aria-live]').filter({hasText:'1'}).waitFor();
await keys.keyboard.press('Escape');
await stillFirst('history navigation moved the deck');
await keys.locator('.deck .q button').click();
await keys.locator('.card-sheet').focus();
await keys.keyboard.press('ArrowRight');
await keys.keyboard.press('Escape');
await stillFirst('card sheet moved the deck');
const next=keys.locator('.deck-nav button').last();
for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey']){
  await next.dispatchEvent('keydown',{key:'ArrowRight',[modifier]:true});
  await stillFirst(modifier);
}
for(const role of ['slider','separator','tab','contenteditable']){
  const control=await keys.evaluateHandle(role=>{
    const control=document.createElement('div');
    if(role==='contenteditable')control.contentEditable='true';
    else control.setAttribute('role',role);
    control.tabIndex=0;
    document.body.append(control);
    control.focus();
    return control;
  },role);
  await keys.keyboard.press('ArrowRight');
  await stillFirst(role);
  await control.evaluate(element=>element.remove());
}
await next.focus();
await keys.keyboard.press('ArrowRight');
await current.filter({hasText:'Card 1'}).waitFor();
await keys.close();
const two=await open(1280,2);const h2=await two.locator('.deck-section').evaluate(e=>e.getBoundingClientRect().height);assert.equal(await two.locator('.next-up button').count(),2);await two.close();const eight=await open(1280);assert(Math.abs(await eight.locator('.deck-section').evaluate(e=>e.getBoundingClientRect().height)-h2)<=1,'list grew row');
await eight.locator('.deck-nav button').first().focus();const scrollBefore=await eight.evaluate(()=>scrollY);await eight.keyboard.press('ArrowLeft');await eight.locator('.next-up [aria-current=true]').filter({hasText:'Card 7'}).waitFor();/* the row grows when its models arrive, then the list follows */await eight.waitForFunction(()=>{const e=document.querySelector('.next-up-list'),r=e.getBoundingClientRect(),a=e.querySelector('[aria-current=true]').getBoundingClientRect();return e.scrollTop>0&&a.top>=r.top-1&&a.bottom<=r.bottom+1;},null,{timeout:5000});assert.equal(await eight.evaluate(()=>scrollY),scrollBefore);await eight.keyboard.press('ArrowLeft');await eight.locator('.next-up [aria-current=true]').filter({hasText:'Card 6'}).waitFor();await eight.locator('.deck').evaluate(target=>{target.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[new Touch({identifier:1,target,clientX:200,clientY:100})]}));target.dispatchEvent(new TouchEvent('touchend',{bubbles:true,changedTouches:[new Touch({identifier:1,target,clientX:100,clientY:100})]}));});await eight.locator('.next-up [aria-current=true]').filter({hasText:'Card 7'}).waitFor();await eight.locator('.next-up button').first().click();
await eight.locator('.deck .q button').click();await eight.locator('.card-sheet .composer textarea').fill('A reply');await eight.locator('.card-sheet .composer input[type=file]').setInputFiles({name:'image.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL5sAAAAASUVORK5CYII=','base64')});await eight.locator('.card-sheet .composer-thumb').waitFor();await eight.locator('.card-sheet .composer-send').click();await eight.locator('.card-sheet').waitFor({state:'detached'});assert.equal(await eight.evaluate(()=>posts.length),0);await eight.locator('.reply-toasts button').first().click();await eight.locator('.card-sheet .composer textarea').waitFor();assert.equal(await eight.locator('.card-sheet .composer textarea').inputValue(),'A reply');assert.equal(await eight.locator('.card-sheet .composer-thumb').count(),1);assert(await eight.locator('.card-sheet .composer textarea').evaluate(e=>e===document.activeElement));await eight.waitForTimeout(5200);assert.equal(await eight.evaluate(()=>posts.length),0);await eight.locator('.card-sheet .composer-send').click();await eight.locator('.card-sheet').waitFor({state:'detached'});await eight.waitForTimeout(5300);assert.equal(await eight.evaluate(()=>posts.filter(p=>p.key==='/reply').length),1);assert.equal(await eight.evaluate(()=>posts[0].body.images.length),1);await eight.close();
const failed=await open(1280);await failed.evaluate(()=>{window.failReply=true});await failed.locator('.deck .q button').click();await failed.locator('.card-sheet .composer textarea').fill('Retry me');await failed.locator('.card-sheet .composer-send').click();await failed.locator('.reply-toasts').getByRole('button',{name:'Open the card'}).waitFor({timeout:8000});await failed.locator('.reply-toasts').getByRole('button',{name:'Open the card'}).click();await failed.locator('.card-sheet .composer textarea').waitFor();await failed.locator('.card-sheet .composer-send').click();await failed.locator('.card-sheet').waitFor({state:'detached'});assert.equal(await failed.locator('.reply-toasts .undo-toast').count(),1);await failed.locator('.reply-toasts button').first().click();await failed.locator('.card-sheet .composer textarea').waitFor();assert.equal(await failed.locator('.card-sheet .composer textarea').inputValue(),'Retry me');await failed.close();
const phone=await open(390);assert.equal(await phone.locator('.next-up').isVisible(),false);assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await phone.close();console.log('deck list and sheet reply: ok');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
