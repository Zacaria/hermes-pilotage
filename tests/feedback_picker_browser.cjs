// Optional rendered regression: point NODE_PATH at React, React DOM, esbuild and Playwright.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const esbuild = require('esbuild');
const { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8');
const ask = src.slice(src.indexOf('  function Ask('), src.indexOf('  const metrics ='));
const picker = src.slice(src.indexOf('  function ProjectPicker('), src.indexOf('  function HistoryPanel('));
const css = JSON.parse(src.match(/const CSS = ("(?:[^"\\]|\\.)*");/s)[1]) + src.split('const CSS_COMMS = `')[1].split('`;')[0] + src.split('const CSS_FOOT = `')[1].split('`;')[0] + src.split('const CSS_HISTORY = `')[1].split('`;')[0] + src.split('const CSS_TOUCH = `')[1].split('`;')[0];
const entry = `
const React = require('react'); const {createRoot} = require('react-dom/client');
const {createElement:h,useState,useEffect,useRef} = React;
const t=k=>k, text=s=>s, icon=()=>null, cardId=()=>null, button=(label,fn,cls,disabled)=>h('button',{type:'button',onClick:fn,disabled},label);
const useDraft=key=>{const [v,s]=useState(key==='request'?'Feedback':'');return [v,s,()=>s('')];};
const useVoice=()=>({state:'idle',seconds:0,error:'',cancel(){}});
const useImages=()=>({zone:{},input:null,button:null,thumbs:null,reading:false,payload:()=>[],clear:()=>{}});
const API='/api/plugins/pilotage/';
const SDK={fetchJSON:async (url,opts)=>{window.requests.push(JSON.parse(opts.body));return {board:'example',task_id:'t_example'}}};
window.requests=[]; window.formSubmits=0;
${ask}\n${picker}
createRoot(document.getElementById('root')).render(h('form',{onSubmit:e=>{e.preventDefault();window.formSubmits++}},h(Ask,{projects:[{slug:'alpha',name:'Alpha'},{slug:'alpine',name:'Alpine'}],reload:async()=>{}})));
`;
(async()=>{
  const built=await esbuild.build({stdin:{contents:entry,resolveDir:process.env.REACT_DIR},bundle:true,write:false,platform:'browser',format:'iife'});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}}); await page.setContent('<style>'+css+'</style><div class="pilotage"><div id="root"></div></div>');
    await page.addScriptTag({content:built.outputFiles[0].text});
    const cross=page.locator('.ask-x'), area=page.locator('textarea');
    const geometry=await cross.evaluate(el=>{const b=el.getBoundingClientRect(), a=document.querySelector('textarea').getBoundingClientRect(), s=getComputedStyle(el);return {w:b.width,h:b.height,gap:a.top-b.bottom,border:s.borderTopWidth};});
    assert(geometry.w>=44 && geometry.h>=44 && geometry.gap>=8 && geometry.border==='0px',JSON.stringify(geometry));
    const toggle=page.locator('.picker-toggle'); await toggle.click();
    const input=page.getByRole('combobox'); await input.fill('alp'); await input.press('Enter');
    assert.equal(await toggle.innerText(),'Alpha'); assert.equal(await page.evaluate(()=>window.formSubmits),0);
    assert(await page.locator('textarea').evaluate(el=>document.activeElement===el), 'Enter selection should focus the request textarea');
    await toggle.click(); await input.fill('alp'); await input.press('ArrowDown'); await input.press('Enter');
    assert.equal(await toggle.innerText(),'Alpine');
    await toggle.click(); await input.press('Escape'); assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.equal(await page.getByRole('dialog').count(),1);
    await toggle.click(); await page.getByRole('option',{name:'Alpha'}).click(); assert.equal(await toggle.innerText(),'Alpha');
    await page.getByRole('button',{name:'send',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.requests.length),1);
    assert.equal(await page.evaluate(()=>window.requests[0].project),'alpha');
    await cross.click(); assert.equal(await page.getByRole('dialog').count(),0);
    console.log('browser feedback picker: PASS');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
