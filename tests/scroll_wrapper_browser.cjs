// Render the shipped scroll CSS in the desktop contribution wrapper from surfaces.tsx.
const fs = require('fs');
const assert = require('assert');
const { chromium } = require('playwright');
const source = fs.readFileSync(require('path').join(__dirname, '../desktop/plugin.js'), 'utf8');
const css = JSON.parse(source.match(/const CSS = ("(?:[^"\\]|\\.)*");/s)[1]) + [...source.matchAll(/const CSS_\w+ = `([\s\S]*?)`;/g)].map(m=>m[1]).join('\n');
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
 try {
  for (const width of [390,1280]) {
   const page = await browser.newPage({viewport:{width,height:700}});
   // The host pane (keep-alive-panes.tsx: absolute, overflow-auto) scrolls too, and surfaces.tsx adds two flex
   // containers. The hidden .card-id label is absolute: it must stay inside our scroller, not grow the pane.
   await page.setContent(`<style>*{box-sizing:border-box}html,body{margin:0;height:100%}.host{position:absolute;inset:0;overflow:auto}.page{display:flex;height:100%;min-height:0;width:100%;flex-direction:column}.mount{position:relative;display:flex;min-height:0;width:100%;flex:1 1 0%;flex-direction:column}${css}</style><div class="host"><div class="page" data-plugin-page><div class="mount"><div class="pilotage-scroll"><main class="pilotage"><div style="height:2000px">start</div><button class="card-id"><span>t_example</span></button><button id="end">end</button></main></div></div></div></div>`);
   const measure=()=>page.evaluate(()=>{const e=document.querySelector('.pilotage-scroll'),p=document.querySelector('[data-plugin-page]'),m=document.querySelector('.mount'),o=document.querySelector('.host');return {host:o.scrollHeight-o.clientHeight,document:document.documentElement.scrollHeight-document.documentElement.clientHeight,page:p.scrollHeight-p.clientHeight,mount:m.scrollHeight-m.clientHeight,inner:e.scrollHeight-e.clientHeight,top:e.scrollTop}});
   let v=await measure(); assert(v.inner>1000 && v.host===0 && v.document===0 && v.page===0 && v.mount===0,JSON.stringify(v));
   await page.mouse.move(width/2,350); await page.mouse.wheel(0,600); await page.waitForTimeout(200); v=await measure(); assert(v.top>0,JSON.stringify(v));
   await page.locator('#end').scrollIntoViewIfNeeded(); assert(await page.locator('#end').isVisible());
   v=await measure(); assert(v.host===0 && v.document===0 && v.page===0 && v.mount===0,JSON.stringify(v));
   console.log(`scroll wrapper ${width}px: PASS ${JSON.stringify(v)}`);
   await page.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
