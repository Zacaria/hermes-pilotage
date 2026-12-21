const fs = require('fs'), assert = require('assert');
(async () => {
  const {chromium} = await import(process.env.PW_MODULE);
  const src = fs.readFileSync(process.argv[2], 'utf8');
  const fragment = src.slice(src.indexOf('  function slotsOf('), src.indexOf('  // `part`:'));
  const css = src.slice(src.indexOf('.pilotage .queue-section{'),src.indexOf('@media(max-width:720px){.pilotage .comms-overlay'));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox'],headless:true});
  try {
    for (const width of [1280,390]) {
      const page = await browser.newPage({viewport:{width,height:600},isMobile:width===390,hasTouch:width===390});
      await page.setContent(`<meta name="viewport" content="width=device-width"><style>body{margin:0}.pilotage{--line:#777;--ink:#111;--bg:#fff;--r-chip:4px}${css}</style><div class="pilotage"></div>`);
      const result = await page.evaluate(({fragment}) => {
        let picked = null;
        const data = {running:{total:3,by_project:[{project:'Long example project',slug:'example',icon:'rocket',count:2},{project:'Garden',slug:'garden',count:1}]},limit:{max:12},counts:{ready:0},ready:[],stale:[],quota:[]};
        const h = (type, props, ...children) => {
          if(typeof type === 'function') return type(props);
          const el=document.createElement(type);
          Object.entries(props||{}).forEach(([k,v])=>{if(k==='onClick')el.addEventListener('click',v);else if(k==='className')el.className=v;else if(k!=='key')el.setAttribute(k,v)});
          children.flat().forEach(c=>{if(c instanceof Node)el.append(c);else if(c !== false && c != null)el.append(String(c))});return el;
        };
        const sdk={Codicon:({name})=>{const el=document.createElement('i');el.dataset.icon=name;return el}};
        const useState=()=>[data,()=>{}], useEffect=()=>{}, text=x=>x, t=x=>x, plural=()=> 'Other', icon=()=>null;
        const Queue=Function('h','sdk','useState','useEffect','text','t','plural','icon',fragment+'; return Queue;')(h,sdk,useState,useEffect,text,t,plural,icon);
        document.querySelector('.pilotage').append(Queue({onPick:s=>picked=s}));
        const row=document.querySelector('.queue-slots'), slots=[...row.children], boxes=slots.map(x=>x.getBoundingClientRect());
        slots[0].click();
        return {tops:[...new Set(boxes.map(b=>b.top))], widths:boxes.map(b=>b.width),scrollWidth:row.scrollWidth,clientWidth:row.clientWidth,icon:slots[0].querySelector('i')?.dataset.icon,name:slots[2].textContent,picked,bodyWidth:document.documentElement.scrollWidth};
      },{fragment});
      assert.equal(result.tops.length,1,JSON.stringify(result));
      assert(result.widths.every(w=>w>=44),JSON.stringify(result));
      assert.equal(result.icon,'rocket'); assert.equal(result.name,'Garden'); assert.equal(result.picked,'example');
      assert(result.bodyWidth<=width,JSON.stringify(result));
      if(width===390) assert(result.scrollWidth>result.clientWidth,JSON.stringify(result));
      else assert(result.scrollWidth<=result.clientWidth+1,JSON.stringify(result));
      console.log(width,JSON.stringify(result)); await page.close();
    }
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
