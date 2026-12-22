const fs = require('fs'), assert = require('assert');
(async () => {
  const {chromium} = await import(process.env.PW_MODULE);
  const src = fs.readFileSync(process.argv[2], 'utf8');
  const fragment = src.slice(src.indexOf('  function slotsOf('), src.indexOf('  // `part`:'));
  const css = src.slice(src.indexOf('.pilotage .queue-section{'),src.indexOf('@media(max-width:720px){.pilotage .comms-overlay'));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox'],headless:true});
  try {
    // Include a desktop sidebar and panel padding: viewport width is not queue width.
    for (const width of [768,1024,1263,1440,390]) {
      const mobile = width === 390;
      const page = await browser.newPage({viewport:{width,height:600},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
      await page.setContent(`<meta name="viewport" content="width=device-width"><style>body{margin:0;background:#111227;color:#eee;font:14px sans-serif}.shell{display:flex}.sidebar{width:${mobile ? 0 : 240}px;flex:none}.pilotage{flex:1;min-width:0;padding:24px;--line:#555;--ink:#eee;--bg:#111227;--r-chip:4px}.section{border:1px solid #444;border-radius:8px;padding:20px}${css}</style><div class="shell"><aside class="sidebar"></aside><div class="pilotage"></div></div>`);
      const result = await page.evaluate(({fragment}) => {
        let picked = null;
        const data = {running:{total:3,by_project:[{project:'Long example project',slug:'example',icon:'rocket',count:2},{project:'Garden',slug:'garden',count:1}]},limit:{max:12},counts:{ready:0},ready:[],stale:[],quota:[]};
        const h = (type, props, ...children) => {
          if(typeof type === 'function') return type(props);
          const el=document.createElement(type);
          Object.entries(props||{}).forEach(([k,v])=>{if(k==='onClick')el.addEventListener('click',v);else if(k==='className')el.className=v;else if(k!=='key')el.setAttribute(k,v)});
          children.flat().forEach(c=>{if(c instanceof Node)el.append(c);else if(c !== false && c != null)el.append(String(c))});return el;
        };
        const sdk={Codicon:({name})=>{const el=document.createElement('i');el.dataset.icon=name;el.textContent='✦';return el}};
        const useState=()=>[data,()=>{}], useRef=v=>({current:v}), useEffect=()=>{}, text=x=>x, t=x=>x, plural=()=> 'Other', icon=()=>null;
        const Queue=Function('h','sdk','useState','useRef','useEffect','text','t','plural','icon',fragment+'; return Queue;')(h,sdk,useState,useRef,useEffect,text,t,plural,icon);
        document.querySelector('.pilotage').append(Queue({onPick:s=>picked=s}));
        const row=document.querySelector('.queue-slots'), slots=[...row.children], boxes=slots.map(x=>x.getBoundingClientRect()), bounds=row.getBoundingClientRect();
        slots[0].click();
        return {count:slots.length,tops:[...new Set(boxes.map(b=>b.top))], widths:boxes.map(b=>b.width),scrollWidth:row.scrollWidth,clientWidth:row.clientWidth,first:boxes[0].left,last:boxes.at(-1).right,rowLeft:bounds.left,rowRight:bounds.right,initials:slots[0].textContent,name:slots[2].textContent,picked,bodyWidth:document.documentElement.scrollWidth};
      },{fragment});
      assert.equal(result.count,12,JSON.stringify(result));
      assert.equal(result.tops.length,1,JSON.stringify(result));
      assert.equal(result.initials,'LE'); assert.equal(result.name,'GA'); assert.equal(result.picked,'example');
      assert(result.bodyWidth<=width,JSON.stringify(result));
      assert(result.widths.every(w=>w>=30),JSON.stringify(result));
      if(width>=900) {
        assert(result.scrollWidth<=result.clientWidth+1,JSON.stringify(result));
        assert(result.first>=result.rowLeft-0.1 && result.last<=result.rowRight+0.1,JSON.stringify(result));
      }
      if(process.env.QUEUE_SCREENSHOT_DIR) await page.screenshot({path:`${process.env.QUEUE_SCREENSHOT_DIR}/queue-${width}.png`});
      console.log(width,JSON.stringify(result)); await page.close();
    }
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
