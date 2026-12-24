// Real React and plugin, with deferred search responses.
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require('playwright');
const react = process.env.REACT_ESM_DIR;
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') + '\nexport {QuickSearch};';
const html = `<!doctype html><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin, {QuickSearch} from './plugin.js';
window.pending=[]; window.calls=[]; window.settle=(v,ok=true)=>{let p=pending.shift();ok?p.resolve(v):p.reject(Error('offline'));};
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set(){}},rest:p=>{calls.push(p);return new Promise((resolve,reject)=>pending.push({resolve,reject}));}});
createRoot(document.getElementById('root')).render(React.createElement('div',{className:'pilotage'},React.createElement(QuickSearch,{onProject(){},onCard(){},close(){}})));`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try { for(const width of [1280,390]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}), page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('http://pilotage.test/**',route=>{const name=new URL(route.request().url()).pathname.slice(1);const files={'':html,'entry.js':entry,'plugin.js':source,'sdk.js':'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'}; const body=files[name]??(['react.js','react-dom.js'].includes(name)?fs.readFileSync(path.join(react,name),'utf8'):undefined);return route.fulfill({status:body===undefined?404:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body:body||''});});
  await page.goto('http://pilotage.test/'); const input=page.getByRole('combobox'); await input.fill('alpha');
  assert.equal(await page.locator('.qs-list .qs-loading-row').count(),4,'first query has four skeleton rows immediately');
  assert.equal(await page.getByRole('option').count(),0, 'skeletons are not options');
  assert.equal(await page.locator('.qs-loading[role=status]').count(),1);
  const glint=page.locator('.qs-loading .sk-glint').first();
  const before=await glint.evaluate(n=>getComputedStyle(n).transform); await page.waitForTimeout(350);
  const after=await glint.evaluate(n=>getComputedStyle(n).transform); assert.notEqual(after,before,'glint moves with reduced motion');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),'no horizontal overflow');
  await page.waitForFunction(()=>pending.length); await page.evaluate(()=>settle({results:[{kind:'project',slug:'alpha',name:'Alpha'}]})); await page.getByRole('option',{name:/Alpha/}).waitFor();
  await input.fill('beta'); assert.equal(await page.getByRole('option').count(),1); assert.equal(await page.locator('.qs-list .qs-loading-row').count(),1);
  await page.waitForFunction(()=>pending.length); await page.evaluate(()=>settle({results:[]})); await page.locator('.qs-list .none').waitFor(); assert.equal(await page.locator('.qs-loading-row').count(),0);
  await input.fill('gamma'); await page.waitForFunction(()=>pending.length); await page.evaluate(()=>settle(null,false)); await page.getByRole('alert').waitFor(); assert.equal(await page.locator('.qs-loading-row').count(),0);
  assert.deepEqual(errors,[]); await context.close(); console.log('ok search '+width);
 }} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
