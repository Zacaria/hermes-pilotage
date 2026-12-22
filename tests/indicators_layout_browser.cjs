// Render the shipped components and CSS with the existing Pilotage harness React/SDK assets.
// HARNESS points to its harness/ directory; NODE_PATH must expose Playwright.
const fs=require('fs'), path=require('path'), assert=require('assert');
const {chromium}=require('playwright');
const harness=process.env.HARNESS;
if(!harness) throw Error('Set HARNESS to the Pilotage harness directory');
const source=fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8')+'\nexport {Pulse, IndicatorsView, config};\n';
const entry=`import React from 'react'; import {createRoot} from 'react-dom/client'; import plugin,{Pulse,IndicatorsView,config} from './plugin.js';
config.language='en'; config.timezone='UTC'; plugin.register({onDispose(){},registerMany(){}});
const h=React.createElement, noop=()=>{};
const daily=Array.from({length:14},(_,i)=>({day:'2026-03-'+String(i+1).padStart(2,'0'),deliveries:i+1,without_owner_pct:90,tokens_per_card:10,cost_per_card_usd:1,autonomy_pct:90,approvals:1,correction_pct:5,parallelism:2,blocked_s:120,relaunch_s:60}));
const indicators={window:{without_owner_pct:90,autonomy_pct:90,parallelism:2,tokens_per_card:10,completed:10,deliveries:10},daily,goals:{autonomy:97,parallelism:3},missed:['autonomy'],projects:[],cards:[],approvals:{rules:[]},warming:false};
const metrics={window:{livraisons:3,attentes:0,essais:0},days:7,curve:[],projects:[]};
window.showHome=()=>createRootOnce(h(Pulse,{metrics,days:7,onDays:noop,onPick:noop,indicators,onIndicators:k=>window.destination=k}));
window.showTab=point=>createRootOnce(h(IndicatorsView,{indicators,days:7,point,onPoint:noop,onBack:noop,onDays:noop,onPick:noop}));
const root=createRoot(document.getElementById('root')); function createRootOnce(node){root.render(node)}; window.showHome();`;
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0} .pilotage{--radius-sm:4px;--radius-xl:8px;--background:#111;--foreground:#eee;--midground:#ddd;--ui-text-primary:#eee;--ui-text-secondary:#b9b9be;--ui-stroke-primary:#777;--ui-stroke-secondary:#444;--ui-stroke-tertiary:#333;--ui-bg-card:#202024;--ui-bg-elevated:#29292d;--ui-accent:#d9aa67;--ui-control-hover-background:#34343a;--color-border:#888;--color-card:#222;padding:16px}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js","react/jsx-runtime":"/jsx-runtime.js"}}</script><div class="pilotage"><div id="root"></div></div><script type="module" src="/entry.js"></script>`;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
try {for(const width of [1280,390]) {const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}); const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror:',e.message)});page.on('console',m=>{if(m.type()==='error') console.error('browser:',m.text())});
await page.route('http://pilotage.test/**',async route=>{const name=new URL(route.request().url()).pathname.slice(1);const map={'':html,'entry.js':entry,'plugin.js':source};let body=map[name];if(body===undefined && ['react.js','react-dom.js','sdk.js','jsx-runtime.js'].includes(name)) body=fs.readFileSync(path.join(harness,name),'utf8');return route.fulfill({status:body===undefined?404:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body:body||''});});
await page.goto('http://pilotage.test/');const tile=page.locator('.pulse-tile').nth(4);await tile.waitFor();assert.equal(await page.locator('.ind-all').count(),0);
const out=process.env.SHOTS;if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,`viewport-${width}-rest.png`)});}await tile.focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>window.destination),'delivery');
for(const tab of ['delivery','autonomy','flow','goals']) {await page.evaluate(t=>window.showTab(t),tab);await page.locator('.ind-trend-card').first().waitFor();let geo=await page.locator('.ind-trend-card').evaluateAll(es=>es.map(e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,width:r.width}}));let cols=new Set(geo.map(r=>Math.round(r.x))).size;assert(geo.length>0,tab);assert.equal(cols,width===390?1:Math.min(2,geo.length),`${width} ${tab} ${JSON.stringify(geo)}`);assert(geo.every(r=>r.x>=0&&r.right<=width+1),JSON.stringify(geo));if(out)await page.locator('.ind-trend').screenshot({path:path.join(out,`charts-${width}-${tab}.png`)});console.log(width,tab,'charts',geo.length,'columns',cols);}
assert.deepEqual(errors,[]);await page.close();}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
