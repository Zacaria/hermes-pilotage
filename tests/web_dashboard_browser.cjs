const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const root = path.join(__dirname, '..');
const web = fs.readFileSync(path.join(root,'dashboard/dist/index.js'),'utf8');
const desktop = fs.readFileSync(path.join(root,'desktop/plugin.js'),'utf8');
function table(source) {
  const start = source.indexOf('const I18N = '); assert(start >= 0, 'missing I18N table');
  const end = source.indexOf('\n  };', start); assert(end > start, 'unterminated I18N table');
  return vm.runInNewContext('(' + source.slice(start + 'const I18N = '.length, end) + '\n})');
}
const w = table(web), d = table(desktop);
assert.deepStrictEqual(Object.keys(w.en).sort(), Object.keys(w.fr).sort());
for (const key of Object.keys(w.en)) {
  if (!key.startsWith('web')) for (const lang of ['en','fr']) assert.strictEqual(w[lang][key], d[lang][key], `${lang}.${key}`);
  assert(new RegExp("(?:t\\(['\"]"+key+"['\"]|['\"]"+key+"['\"]) ".trim()).test(web.slice(web.indexOf('\n  };',web.indexOf('const I18N = '))+5)), `unused ${key}`);
}
if (process.argv.includes('--tables')) { console.log('translation tables: ok'); process.exit(0); }
const {chromium} = require(process.env.PW_MODULE || 'playwright'), react = process.env.REACT_ESM_DIR;
const hostAssets = path.join(require('os').homedir(),'.hermes/hermes-agent/hermes_cli/web_dist/assets');
const hostCss = fs.existsSync(hostAssets) ? fs.readdirSync(hostAssets).find(f=>/^index-.*\.css$/.test(f)) : null;
const css = (hostCss ? fs.readFileSync(path.join(hostAssets,hostCss),'utf8') : '') + '\n' + fs.readFileSync(path.join(root,'dashboard/dist/style.css'),'utf8');
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js"}}</script><div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React,{useState,useEffect,useCallback} from 'react'; import {createRoot} from 'react-dom/client';
window.calls=[];const q=new URLSearchParams(location.search),lang=q.get('lang');const now=Math.floor(Date.now()/1000), day=new Date().toISOString().slice(0,10);window.generatedAt=now;
const product={slug:'example',name:'Example product',site:'https://example.com',mode:null,kpis:Object.fromEntries(['visites','actions','inscrits','prospects','retours'].map(k=>[k,{week:12,before:8}]))};
window.__HERMES_PLUGIN_SDK__={React,hooks:{useState,useEffect,useCallback},fetchJSON:async (url,opt)=>{calls.push(url);if(url.endsWith('/config')){if(q.has('delay'))await new Promise(resolve=>window.releaseConfig=resolve);if(lang==='missing')throw Error('offline');return {language:lang,timezone:'UTC',modules:{requests:q.get('off')!=='1',products:q.get('off')!=='1'}}}if(opt?.method==='POST')return {board:'default',task_id:'t_2'};if(url.endsWith('/products'))return {products:[product]};if(url.endsWith('/products/example'))return {...product,links:Object.fromEntries(['site','admin','database','logs','users','analytics','repo'].map(k=>[k,{missing:'Unavailable'}])),aspects:[{key:'usage',label:'Usage',state:'manque',summary:'No data',numbers:[],checks:[{ok:null,label:'Check data'}],cards:[],links:[],create:null}]};if(url.endsWith('/overview'))return {generated_at:now,boards:{default:'Default'},profiles:['alex'],projects:[],a_toi:[{board:'default',task_id:'t_1',project:'Example',question:'Question?',assignee:'alex',since:now}],a_trier:[{board:'default',task_id:'t_2',project:'Example',idea:'An idea',source:'alex'}],projets:[{id:'p',name:'Example',status:'avance',en_cours:[],ensuite:[],attend:[],frise:[{day,items:[],more:2,who:[]}]}],autres:[],hors_projet:[{board:'default',task_id:'t_3',title:'Example card',status:'blocked'}]};throw Error('unexpected '+url)}};
window.__HERMES_PLUGINS__={register:(name,Page)=>createRoot(document.getElementById('root')).render(React.createElement(Page))};await import('/plugin.js');`;
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try {
 for(const width of [1280,390]) for(const lang of ['en','fr','missing','unknown']) for(const off of [0,1]){
  const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.route('http://pilotage.test/**',r=>{const name=new URL(r.request().url()).pathname.slice(1),map={'':html,'entry.js':entry,'plugin.js':web};const body=map[name]??(['react.js','react-dom.js'].includes(name)?fs.readFileSync(path.join(react,name),'utf8'):'');return r.fulfill({status:200,contentType:name.endsWith('.js')?'text/javascript':'text/html',body});});
  const delayed = width===1280 && lang==='fr' && !off;
  await p.goto(`http://pilotage.test/?lang=${lang}&off=${off}`+(delayed?'&delay=1':''));
  if(delayed){await p.waitForFunction(()=>window.releaseConfig);assert.equal(await p.locator('#root').innerText(),'');assert(!(await p.evaluate(()=>calls)).some(x=>x.endsWith('/overview')));await p.evaluate(()=>releaseConfig());}
  await p.locator('.project').waitFor();
  const expectedTime=await p.evaluate(language=>new Intl.DateTimeFormat(language==='fr'?'fr-FR':'en-GB',{timeZone:'UTC',hour:'numeric',minute:'2-digit'}).format(new Date(window.generatedAt*1000)),lang);
  if(lang!=='missing') assert((await p.locator('.meta').innerText()).includes(lang==='fr'?expectedTime.replace(':',' h '):expectedTime));
  if(process.env.WEB_SCREENSHOT_DIR && !off && (lang==='en'||lang==='fr')) {fs.mkdirSync(process.env.WEB_SCREENSHOT_DIR,{recursive:true});await p.screenshot({path:path.join(process.env.WEB_SCREENSHOT_DIR,`${lang}-${width}.png`),fullPage:true});}
  await p.locator('.ask .btn.primary').first().click();
  if (!off && lang !== 'missing') await p.locator('.ask-open').click();
  const all=await p.locator('body').evaluate(e=>e.innerText+' '+Array.from(e.querySelectorAll('[title],[aria-label],[placeholder]')).map(x=>[x.title,x.getAttribute('aria-label'),x.getAttribute('placeholder')].join(' ')).join(' '));
  if(lang==='fr') assert(/À toi|En cours/.test(all),all); else assert(!/[àâçéèêëîïôùûüÿœ]|\b(?:projets|ouvrir|répondre|depuis|dernière|livraison|ensuite|rien|prévu|demande|fermer|aujourd’hui|produits|actualiser)\b/i.test(all),all);
  if(off){assert.equal(await p.locator('.ask-open').count(),0);assert(!(await p.evaluate(()=>calls)).some(x=>x.endsWith('/products')))}
  if (!off && lang !== 'missing') {
    await p.locator('.ask-x').click();
    await p.locator('.pp-name').click(); await p.locator('.op-aspect').waitFor();
    const detail=await p.locator('body').evaluate(e=>e.innerText+' '+Array.from(e.querySelectorAll('[title],[aria-label],[placeholder]')).map(x=>[x.title,x.getAttribute('aria-label'),x.getAttribute('placeholder')].join(' ')).join(' '));
    if(lang!=='fr') assert(!/[àâçéèêëîïôùûüÿœ]|\b(?:projets|ouvrir|répondre|depuis|dernière|livraison|ensuite|rien|prévu|demande|fermer|aujourd’hui|produits|actualiser)\b/i.test(detail),detail);
    assert.equal(await p.locator('[aria-label]').filter({hasText:'…'}).count(),1);
  }
  assert.deepStrictEqual(errors,[]);await p.close();
 } console.log('web dashboard browser: ok');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
