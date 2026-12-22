const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2], 'utf8');
const fragment = src.slice(src.indexOf('  function slotsOf('), src.indexOf('  // `part`:'));
let data, picked;
const h = (type, props, ...children) => ({type, props:props || {}, children});
const sdk = {Codicon:function Codicon(){}};
const ctx = {h, sdk, useState:() => [data,()=>{}], useEffect:()=>{}, text:x=>x,
  t:(key)=>key, plural:()=> 'Other', icon:()=>null};
vm.runInNewContext(fragment + '\nthis.Queue=Queue;', ctx);
function render(projects,max) {
  data={running:{by_project:projects,total:projects.reduce((n,p)=>n+p.count,0)},limit:{max},counts:{ready:0},ready:[],stale:[],quota:[]};
  const root=ctx.Queue({onPick:slug=>picked=slug});
  function find(x){if(!x || typeof x!=='object' || !x.props)return null; if(x.props.className==='queue-slots')return x; for(const c of x.children || []){const v=find(c);if(v)return v;}return null;}
  return find(root).children;
}
const slots=render([{project:'Example Project',slug:'example',icon:'rocket',count:2},{project:'Garden',slug:'garden',count:1},{project:'No project',slug:null,count:1}],12);
assert.equal(slots.length,12);
assert.equal(slots[0].type,'button'); slots[0].props.onClick(); assert.equal(picked,'example');
assert.equal(slots[0].props['aria-label'],'Example Project');
assert(slots[0].children.some(c=>c && c.type===sdk.Codicon && c.props.name==='rocket'));
assert(slots[2].children.some(c=>c && c.children && c.children.includes('Garden')));
assert.equal(slots[3].type,'span');
assert(!slots[2].children.some(c=>c && c.type===sdk.Codicon));
assert(!render([{project:'Garden',slug:'garden',icon:'not a glyph',count:1}],1)[0].children.some(c=>c && c.type===sdk.Codicon));
delete sdk.Codicon;
assert(render([{project:'Garden',slug:'garden',icon:'rocket',count:1}],1)[0].children.some(c=>c && c.children && c.children.includes('Garden')));
assert.equal(render([{project:'Garden',slug:'garden',count:3}],2).length,3);
const css = src.slice(src.indexOf('.pilotage .queue-section{'),src.indexOf('@media(max-width:720px){.pilotage .comms-overlay'));
assert(css.includes('grid-auto-flow:column'));
assert(css.includes('overflow-x:auto'));
assert(css.includes('minmax(44px,1fr)'));
console.log('queue slot rendering passed');
