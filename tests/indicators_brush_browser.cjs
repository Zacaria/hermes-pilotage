// Exercise the shipped page against controllable API gates in real Chromium.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const {chromium} = require('playwright');
const harness = process.env.HARNESS;
if (!harness) throw Error('Set HARNESS');
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {Body};';
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin, {Body} from './plugin.js';
window.calls=[];window.gates={};window.release=(k,value,fail=false)=>{const p=(gates[k]||[]).shift();if(!p)throw Error('missing gate '+k);fail?p.reject(Error('offline')):p.resolve(value)};
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest:p=>{calls.push(p);const k=p.split('?')[0];return new Promise((resolve,reject)=>(gates[k]??=[]).push({resolve,reject}));}});
createRoot(document.getElementById('root')).render(React.createElement(Body));`;
const iso = d => d.toISOString().slice(0, 10);
const daily = Array.from({length:14}, (_, i) => {const d = new Date();d.setUTCDate(d.getUTCDate()-13+i);return {day:iso(d),deliveries:i+1,without_owner_pct:90,tokens_per_card:100,cost_per_card_usd:2,autonomy_pct:90,approvals:2,correction_pct:5,parallelism:2,blocked_s:120,relaunch_s:60};});
const result = rows => ({window:{deliveries:14,completed:14,abandoned:0,without_owner:10,without_owner_pct:90,tokens_per_card:100,cost_per_card_usd:2,autonomy_pct:90,approvals:2,correction_pct:5,parallelism:2,blocked_s:120,relaunch_s:60},daily:rows,goals:{deliveries:10,autonomy:97},missed:['autonomy'],projects:[],cards:[],approvals:{rules:[]},warming:false});
const overview = {a_toi:[],projets:[],projects:[],de_cote:[],a_trier:[],hors_projet:[],profiles:[],generated_at:Math.floor(Date.now()/1000)};
const queue = {limit:{max:4},running:{total:0,by_project:[]},counts:{ready:0},ready:[],stale:[],quota:[]};
const metrics = {window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  try {
    for (const width of [1280,390]) for (const language of ['en','fr']) {
      const context = await browser.newContext({viewport:{width,height:900},hasTouch:true,timezoneId:'UTC',locale:language,reducedMotion:'reduce'});
      const page = await context.newPage(), errors=[];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('http://brush.test/**', async route => {
        const name = new URL(route.request().url()).pathname.slice(1);
        const files = {'':html,'entry.js':entry,'plugin.js':source,'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'};
        const body = files[name] ?? (['react.js','react-dom.js'].includes(name) ? fs.readFileSync(path.join(harness,name),'utf8') : undefined);
        await route.fulfill({status:body===undefined?404:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body:body||''});
      });
      const release = async (key,value,fail=false) => {await page.waitForFunction(k=>window.gates?.[k]?.length,key);await page.evaluate(([k,v,f])=>release(k,v,f),[key,value,fail]);};
      const count = key => page.evaluate(k=>calls.filter(p=>p.split('?')[0]===k).length,key);
      await page.goto('http://brush.test/#/pilotage');
      await release('/config',{language,timezone:'UTC',modules:{}});
      await release('/overview',overview); await release('/metrics',metrics); await release('/queue',queue); await release('/indicators',result(daily));
      const nav=page.locator('.ind-rack'), badge=nav.locator('.ind-badge'); await badge.waitFor();
      const nb=await nav.boundingBox(), bb=await badge.boundingBox(), lb=await nav.locator('.ind-rack-label').boundingBox(); assert(bb.x>=nb.x && bb.x+bb.width<=nb.x+nb.width+1 && bb.height>0); assert(Math.abs((bb.y+bb.height/2)-(lb.y+lb.height/2))<=2,'badge aligned with label');
      await nav.click(); const plot=page.locator('.ind-trend-plot').first(); await plot.waitFor(); await plot.scrollIntoViewIfNeeded();
      const tab=await page.locator('.ind-tabs .op-chip').last().evaluate(e=>{const r=document.createRange();r.selectNodeContents(e.firstChild);const a=r.getBoundingClientRect(),i=e.querySelector('.ind-badge').getBoundingClientRect();return {dy:Math.abs(a.y+a.height/2-i.y-i.height/2),gap:i.x-a.right};}); assert(tab.dy<=2 && tab.gap>=0,'goals badge on the label line');
      const box=()=>plot.boundingBox(); let b=await box();
      for (const fraction of [.02,.98]) {await page.mouse.move(b.x+b.width*fraction,b.y+b.height/2);const tag=plot.locator('.ind-trend-tag');await tag.waitFor();const t=await tag.boundingBox();assert(t.x>=b.x-1 && t.x+t.width<=b.x+b.width+1 && t.y+t.height<=b.y-3);}
      assert.equal(await plot.locator('.ind-trend-on').count(),1);
      const initial=await count('/indicators'); await plot.focus(); await page.evaluate(()=>{window.escaped=0;document.addEventListener('keydown',e=>{if(e.key==='Escape')window.escaped++})});
      await page.mouse.move(b.x+b.width*.2,b.y+b.height/2);await page.mouse.down();assert.equal(await plot.locator('.ind-trend-brush').count(),1);
      await page.mouse.move(b.x+b.width*.8,b.y+b.height/2,{steps:5});assert.equal(await plot.locator('.ind-trend-dim').count(),2);
      await page.mouse.move(b.x-40,b.y+b.height/2,{steps:5});assert.equal(await plot.locator('.ind-trend-brush').evaluate(e=>e.style.left),'0%');
      await page.keyboard.press('Escape');await page.mouse.up();assert.equal(await page.evaluate(()=>escaped),0);assert.equal(await plot.locator('.ind-trend-brush').count(),0);assert.equal(await count('/indicators'),initial);
      await page.mouse.click(b.x+b.width*.5,b.y+b.height/2);assert.equal(await count('/indicators'),initial);
      await page.evaluate(()=>{window.headerNode=document.querySelector('.ind-header');window.tabNode=document.querySelector('.ind-tabs');window.chartNode=document.querySelector('.ind-trend-card');window.plotNode=document.querySelector('.ind-trend-plot');});
      const height=(await page.locator('.ind-trend-card').first().boundingBox()).height, figureHeight=(await page.locator('.ind-figure').first().boundingBox()).height, metricCalls=await count('/metrics');
      await page.mouse.move(b.x+b.width*.2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width*.7,b.y+b.height/2,{steps:6});await page.mouse.up();
      await page.waitForFunction(n=>calls.filter(p=>p.startsWith('/indicators')).length>n,initial);const mouseQuery=await page.evaluate(()=>calls.filter(p=>p.startsWith('/indicators')).at(-1));const mouseParams=new URLSearchParams(mouseQuery.split('?')[1]);assert.equal(mouseParams.get('start_date'),daily[2].day);assert.equal(mouseParams.get('end_date'),daily[9].day);await page.locator('.ind-refresh[aria-busy=true]').waitFor();
      assert(await page.evaluate(()=>headerNode===document.querySelector('.ind-header') && tabNode===document.querySelector('.ind-tabs') && chartNode===document.querySelector('.ind-trend-card') && plotNode===document.querySelector('.ind-trend-plot')));
      assert(Math.abs((await page.locator('.ind-trend-card').first().boundingBox()).height-height)<=2);assert(Math.abs((await page.locator('.ind-figure').first().boundingBox()).height-figureHeight)<=2,'figure height remains stable');assert.equal(await count('/metrics'),metricCalls);
      assert((await plot.locator('.ind-trend-bar').count())>0);assert((await page.locator('.ind-figure .sk').count())>0);assert.equal(await page.locator('.ind-panel .ind-missed').count(),0);
      assert(!/not measured|non mesuré|chargement|loading/i.test(await page.locator('.ind-panel').innerText()));
      const anim=page.locator('.ind-figure .sk-glint').first();await page.waitForFunction(()=>{const a=document.querySelector('.ind-figure .sk-glint')?.getAnimations()[0];return a && a.currentTime > a.effect.getTiming().delay + 100;});const before=await anim.evaluate(e=>{const a=e.getAnimations()[0];return {state:a?.playState,time:a?.currentTime,duration:a?.effect.getTiming().duration,transform:getComputedStyle(e).transform}});await page.waitForTimeout(300);const after=await anim.evaluate(e=>({time:e.getAnimations()[0]?.currentTime,transform:getComputedStyle(e).transform}));assert.equal(before.state,'running');assert.equal(before.duration,2600);assert(after.time>before.time);assert.notEqual(after.transform,before.transform,'glint transform must move');
      await release('/indicators',{window:null,warming:true}); await page.waitForFunction(()=>window.gates['/indicators']?.length, null, {timeout:8000});
      assert.equal(await page.locator('.ind-tabs .ind-badge').count(),1); assert((await plot.locator('.ind-trend-bar').count())>0);
      await release('/indicators',result(daily.slice(2,10)));await page.locator('.ind-refresh').waitFor({state:'detached'});assert.equal(await page.locator('.ind-panel .sk').count(),0);assert(await page.evaluate(()=>chartNode===document.querySelector('.ind-trend-card')));
      await plot.scrollIntoViewIfNeeded(); b=await box(); const touch=await context.newCDPSession(page);const start={x:Math.round(b.x+b.width*.8),y:Math.round(b.y+b.height/2)}, end={x:Math.round(b.x+b.width*.3),y:start.y}; const n=await count('/indicators');
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});for(let i=1;i<=8;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.round(start.x+(end.x-start.x)*i/8),y:start.y}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(n=>calls.filter(p=>p.startsWith('/indicators')).length>n,n);const touchQuery=await page.evaluate(()=>calls.filter(p=>p.startsWith('/indicators')).at(-1));const touchParams=new URLSearchParams(touchQuery.split('?')[1]);assert.equal(touchParams.get('start_date'),daily[4].day);assert.equal(touchParams.get('end_date'),daily[8].day);await release('/indicators',result(daily.slice(2,10)));await page.locator('.ind-refresh').waitFor({state:'detached'});
      await plot.scrollIntoViewIfNeeded();b=await box();const scroll=await page.evaluate(()=>scrollY), x=Math.round(b.x+b.width*.5),y=Math.round(b.y+b.height*.8), beforeVertical=await count('/indicators');
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*15}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(300);assert((await page.evaluate(()=>scrollY))>scroll);assert.equal(await count('/indicators'),beforeVertical);
      const unknownDates=await page.evaluate(()=>[28,23].map(n=>{const d=new Date();d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)}));
      const inputs=page.locator('.ind-header input[type=date]'); await inputs.nth(0).fill(unknownDates[0]);await inputs.nth(1).fill(unknownDates[1]);
      const previousHeight=(await page.locator('.ind-trend-card').first().boundingBox()).height;await page.locator('.ind-range button[type=submit]').click();await page.locator('.ind-trend-wait').first().waitFor();
      assert(await page.evaluate(()=>chartNode===document.querySelector('.ind-trend-card'))); assert(Math.abs((await page.locator('.ind-trend-card').first().boundingBox()).height-previousHeight)<=2);
      assert.equal(await page.locator('.ind-trend-card').first().locator('.ind-trend-y span').count(),3);assert.equal(await page.locator('.ind-trend-card').first().locator('.ind-trend-x span').count(),4);
      const rows=Array.from({length:6},(_,i)=>{const d=new Date(unknownDates[0]+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return {...daily[i],day:iso(d)}});await release('/indicators',result(rows));await page.locator('.ind-refresh').waitFor({state:'detached'});
      await page.locator('.ind-header select').selectOption('30');await page.locator('.ind-refresh').waitFor();assert((await page.locator('.ind-panel .sk').count())>0);assert((await page.locator('.ind-trend-wait').count())>0);
      await release('/indicators',null,true);await page.locator('.ind-view > .metric-error .metric-error-trigger').waitFor();assert.equal(await page.locator('.ind-panel .sk').count(),0);assert.equal(await page.locator('.ind-refresh').count(),0);
      assert.deepEqual(errors,[]);await context.close();console.log(`${width} ${language}: hover, brush, loading, failure passed`);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
