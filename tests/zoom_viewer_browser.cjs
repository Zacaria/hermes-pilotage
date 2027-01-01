// The real image viewer and backdrop of desktop/plugin.js in real React and Chromium, driven by a mouse and a finger.
const fs=require('fs'), path=require('path'), assert=require('assert');
const {chromium}=require(process.env.PW_MODULE || 'playwright');
const react=process.env.REACT_ESM_DIR;
if(!react) throw Error('Set REACT_ESM_DIR');
const source=fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8');
const cut=(from,to)=>{const a=source.indexOf(from), b=source.indexOf(to,a); assert(a>=0&&b>a,from); return source.slice(a,b);};
const css=require('vm').runInNewContext(cut('  const CSS = ','export default {')+cut('style.textContent = ','document.head').replace('style.textContent = ','const all = ')+';all',{HavesomeFactories:{css:''}});
const entry=`import React from 'react'; import {createRoot} from 'react-dom/client';
const {useState,useRef,useEffect}=React, h=React.createElement, t=x=>x, icon=()=>null;
${cut('  let pressedBackdrop','  // A card title opens')}
${cut('  function ZoomViewer(','  const isMine =')}
const canvas=Object.assign(document.createElement('canvas'),{width:1600,height:1200}); canvas.getContext('2d').fillRect(0,0,800,600);
window.closes=0;
createRoot(document.getElementById('root')).render(h(ZoomViewer,{zoom:{src:canvas.toDataURL(),name:'picture'},close:()=>window.closes++}));`;
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}${css}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js"}}</script><div class="pilotage" id="root"></div><script type="module" src="/entry.js"></script>`;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
try { for (const width of [1280,390]) {
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:width===390});
  page.on('pageerror',e=>console.error('pageerror',e.message));
  await page.route('http://pilotage.test/**',r=>{const name=new URL(r.request().url()).pathname.slice(1);const body=name===''?html:name==='entry.js'?entry:fs.readFileSync(path.join(react,name),'utf8');return r.fulfill({contentType:name.endsWith('.js')?'text/javascript':'text/html',body});});
  await page.goto('http://pilotage.test/');
  const img=page.locator('.sheet-zoom img'); await img.waitFor();
  const box=()=>img.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,cx:r.x+r.width/2,cy:r.y+r.height/2}});
  const zoomed=async()=>{await page.getByRole('button',{name:'sheetZoomIn'}).click();await page.getByRole('button',{name:'sheetZoomIn'}).click();return box();};
  const moved=(a,b,dx,dy)=>assert(Math.abs(b.x-a.x-dx)<2&&Math.abs(b.y-a.y-dy)<2,width+': moved '+(b.x-a.x)+','+(b.y-a.y)+' instead of '+dx+','+dy);
  let a=await zoomed();
  await page.mouse.move(width/2,400); await page.mouse.down(); await page.mouse.move(width/2+80,450,{steps:5}); await page.mouse.up();
  const b=await box(); moved(a,b,80,50);
  // A drag released on the backdrop, outside the picture's frame, neither closes the viewer nor keeps dragging.
  await page.mouse.move(width/2,400); await page.mouse.down(); await page.mouse.move(2,2,{steps:5}); await page.mouse.up();
  a=await box(); await page.mouse.move(width/2,500,{steps:3}); moved(a,await box(),0,0);
  assert.equal(await page.evaluate(()=>closes),0);
  if (width===390) {
    const cdp=await page.context().newCDPSession(page), touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    await page.getByRole('button',{name:'sheetZoomFit'}).click(); a=await zoomed();
    await touch('touchStart',200,400); await touch('touchMove',150,370); await touch('touchEnd'); await page.waitForTimeout(100);
    moved(a,await box(),-50,-30);
  }
  // Double click still toggles the zoom, and a click on the backdrop still closes.
  await page.getByRole('button',{name:'sheetZoomFit'}).click(); const fit=await box();
  await page.mouse.dblclick(fit.cx,fit.cy); assert((await box()).w>fit.w*2,width+': double click zooms in');
  await page.mouse.dblclick(width/2,400); assert(Math.abs((await box()).w-fit.w)<2,width+': double click fits back');
  assert.equal(await page.evaluate(()=>closes),0);
  await page.mouse.click(2,2); assert.equal(await page.evaluate(()=>closes),1);
  await page.close();
} console.log('zoom viewer drag, double click and backdrop: ok'); } finally {await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
