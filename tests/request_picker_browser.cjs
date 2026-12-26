// Optional rendered regression: REACT_ROOT and NODE_PATH point at installed React, esbuild and Playwright.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const esbuild = require('esbuild'), {chromium} = require('playwright');
const source = fs.readFileSync('desktop/plugin.js', 'utf8');
const part = (a,b) => source.slice(source.indexOf(a), source.indexOf(b));
const ask = part('  function Ask(', '  const metrics =');
const picker = part('  function ProjectPicker(', '  function HistoryPanel(');
const css = vm.runInNewContext(part('  const CSS = ', '\n  // 3.3:') + '\nCSS + CSS_COMMS;') + vm.runInNewContext(part('  const CSS_FOOT = ', '\n  const CSS_VISIT =')+'\nCSS_FOOT;') + vm.runInNewContext(part('  const CSS_HISTORY = ', '\n  const CSS_SEARCH =')+'\nCSS_HISTORY;');
const entry = `import React,{useState,useEffect,useRef} from 'react'; import {createRoot} from 'react-dom/client';
const h=React.createElement, text=x=>x, t=k=>({request:'Request',requestQuestion:'A request?',close:'Close',requestOpen:'A request?',requestPlaceholder:'Message',project:'Project',noProject:'No project',historySearch:'Search',send:'Send'})[k]||k;
const useDraft=k=>{const [v,s]=useState('');return [v,s,()=>s('')]};
const useVoice=()=>({state:'idle',seconds:0,error:'',cancel(){}});
const useImages=()=>({zone:{},input:null,button:h('button',{className:'composer-btn'},'+'),thumbs:null,error:null,reading:false,payload:()=>[],clear:()=>{}});
const button=(label,fn,cls,disabled)=>h('button',{className:cls,onClick:fn,disabled},label), SDK={fetchJSON:async(u,o)=>{window.payload=JSON.parse(o.body);return {board:'test',task_id:'t_1'}}},API='/',readError=String,cardId=()=>null;
${ask}\n${picker}\ncreateRoot(document.getElementById('root')).render(h(Ask,{projects:[{slug:'alpha',name:'Alpha'},{slug:'beta',name:'Beta'}],reload:async()=>{}}));`;
(async()=>{
 const bundle=await esbuild.build({stdin:{contents:entry,resolveDir:process.env.REACT_ROOT,sourcefile:'fixture.jsx'},bundle:true,write:false,platform:'browser',format:'iife'});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try { for(const width of [390,840,1280]) {
  const page=await browser.newPage({viewport:{width,height:800}});
  await page.setContent('<style>body{margin:0}.host-footer{position:fixed;bottom:0;height:52px;left:0;right:0;z-index:10;background:#151526}</style><div class="pilotage"><div id="root"></div></div><div class="host-footer"></div>');
  await page.addStyleTag({content:css}); await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.locator('.ask-fab').waitFor({state:'attached'}); await page.waitForTimeout(100);
  if(width<600) await page.evaluate(()=>window.dispatchEvent(new Event('pilotage-open-request'))); else await page.locator('.ask-open').click();
  const panel=page.locator('.ask-panel'); await panel.waitFor();
  const close=width<600?panel.locator('.ask-x'):page.locator('.ask-open');
  const box=await close.boundingBox(); assert(box.x>=0 && box.x+box.width<=width && box.y+box.height<=748,JSON.stringify({width,box}));
  if(width>=600){const p=await panel.boundingBox();assert(Math.abs(box.x+box.width-(p.x+p.width))<2,JSON.stringify({width,box,p}));}
  await page.locator('.picker-toggle').click(); await page.locator('.picker-choice').getByText('Alpha').click();
  assert.equal(await page.locator('.picker-toggle').innerText(),'Alpha');
  await page.locator('.picker-toggle').click(); await page.keyboard.press('Escape');
  assert(await panel.isVisible()); assert.equal(await page.locator('.picker-toggle').getAttribute('aria-expanded'),'false');
  await page.locator('.picker-toggle').click(); await page.locator('.picker-choice').getByText('No project').click();
  await page.locator('textarea').fill('Test'); await panel.getByText('Send',{exact:true}).click();
  assert.equal((await page.evaluate(()=>window.payload)).project,null);
  await close.click(); assert.equal(await panel.count(),0); console.log('PASS viewport',width);
  await page.close();
 }} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
