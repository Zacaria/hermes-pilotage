// Optional rendered regression: PLAYWRIGHT_MODULE and REACT_HARNESS point to local dependencies.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE);
const base=process.env.REACT_HARNESS;
const src=await readFile(new URL('../desktop/plugin.js',import.meta.url),'utf8');
const fragment=src.slice(src.indexOf('  function Ask('),src.indexOf('  const metrics ='));
const picker=src.slice(src.indexOf('  function ProjectPicker('),src.indexOf('  function HistoryPanel('));
const css=JSON.parse(src.match(/const CSS = ("(?:[^"\\]|\\.)*");/s)[1])+src.split('const CSS_FOOT = `')[1].split('`;')[0]+src.split('const CSS_HISTORY = `')[1].split('`;')[0];
const main=`import React from '/react.js'; import {createRoot} from '/react-dom.js';
const {useState,useEffect,useRef}=React, h=React.createElement;
const t=k=>({searchProjects:'Rechercher un projet',project:'Projet',noProject:'Sans projet',send:'Envoyer',request:'Une demande',requestQuestion:'Une demande ?',requestOpen:'Une demande ?',close:'Fermer',requestSent:'Demande envoyée.',requestFollowup:'Si une précision est nécessaire.',cardPrefix:'Carte ',another:'Une autre'}[k]||k), text=x=>x;
const useDraft=()=>{const [v,s]=useState('');return [v,s,()=>s('')]};
const useVoice=()=>({state:'idle',seconds:0,error:'',cancel(){}});
const useImages=()=>({payload:()=>[],clear(){},zone:{}});
const button=(label,fn,cls,disabled)=>h('button',{type:'button',onClick:fn,className:cls,disabled},label);
const cardId=(board,id)=>h('button',{className:'card-id'},h('span',null,id),'◻');
const API='/',readError=e=>e.message,SDK={fetchJSON:async(u,o)=>{window.payload=JSON.parse(o.body);return {board:'b',task_id:'t_123'}}};
${fragment}\n${picker}
createRoot(document.getElementById('root')).render(h('div',{className:'pilotage'},h(Ask,{projects:[{slug:'alpha',name:'Alpha'},{slug:'beta-slug',name:'Bêta'}],reload:async()=>{}})));`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
try {
 for (const width of [390,1280]) {
  const page=await browser.newPage({viewport:{width,height:844},locale:'fr-FR'});
  await page.route('http://request.test/**',async route=>{const p=new URL(route.request().url()).pathname;const files={'/react.js':'react.js','/react-dom.js':'react-dom.js'};if(files[p])return route.fulfill({contentType:'text/javascript',body:await readFile(base+'/'+files[p])});if(p==='/main.js')return route.fulfill({contentType:'text/javascript',body:main});return route.fulfill({contentType:'text/html',body:`<div id="root"></div><style>${css}</style><script type="importmap">{"imports":{"react":"/react.js"}}</script><script type="module" src="/main.js"></script>`})});
  page.on('pageerror',e=>console.error('pageerror:',e.message)); page.on('console',m=>{if(m.type()==='error')console.error('browser:',m.text())});
  await page.goto('http://request.test/'); await page.evaluate(()=>window.dispatchEvent(new Event('pilotage-open-request')));
  await page.locator('textarea').fill('Corriger'); await page.locator('.picker-toggle').click();
  const search=page.locator('.picker-popover input[type=search]'); await search.fill('Bê');
  assert.deepEqual(await page.locator('.picker-choice').allTextContents(),['Bêta']);
  await search.fill('slug'); assert.deepEqual(await page.locator('.picker-choice').allTextContents(),['Bêta']);
  await search.press('Tab'); assert(await page.locator('.picker-choice').evaluate(el=>document.activeElement===el)); await page.keyboard.press('Enter');
  assert.equal(await page.locator('.picker-toggle').innerText(),'Bêta');
  await page.locator('.picker-toggle').click(); await search.fill('aucun'); assert.equal(await page.locator('.picker-toggle').innerText(),'Bêta'); await search.press('Escape');
  await page.getByRole('button',{name:'Envoyer'}).click(); await page.getByText('Demande envoyée.').waitFor(); assert.equal((await page.evaluate(()=>window.payload)).project,'beta-slug');
  const id=page.locator('.ask-card .card-id span'); assert.equal(await id.innerText(),'t_123'); const rect=await id.boundingBox(); assert(rect.width>10&&rect.height>10);const panel=await page.locator('.ask-panel').boundingBox();const another=await page.getByRole('button',{name:'Une autre'}).boundingBox();assert(another.x>=panel.x&&another.x+another.width<=panel.x+panel.width+1&&another.y+another.height<=panel.y+panel.height+1);
  console.log(`PASS ${width}px: keyboard focus, filter, selection, submit and confirmation geometry`);await page.close();
 }
} finally {await browser.close()}
