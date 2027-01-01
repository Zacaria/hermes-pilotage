const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2], 'utf8');
const start = src.indexOf('  function SheetFold('), end = src.indexOf('  // The queue. Its cards by room', start);
assert(start >= 0 && end > start);
const card = {body:'Original description',status:'running',task:{},comments:[],links:{parents:[],children:[]}};
let slots=[], i=0, writes=[];
const useState=init=>{const k=i++; if(!(k in slots)) slots[k]=k===0?card:init; return [slots[k],v=>{slots[k]=typeof v==='function'?v(slots[k]):v}];};
const useRef=init=>{const k=i++; if(!(k in slots))slots[k]={current:init}; return slots[k];};
const useDraft=(_key,initial='')=>{const [v,set]=useState(initial);return [v,set,()=>set('')];};
const ctx={useState,useRef,useDraft,useEffect:()=>{},cardDraft:()=>'',h:(type,props,...kids)=>({type,props:props||{},kids}),
  t:x=>x,text:x=>x,richBody:x=>x,icon:()=>null,backdrop:()=>({}),latestUpdate:()=>null,
  sheetPreview:x=>x,isMine:()=>false,when:()=>'',stateIcon:()=>null,linked:x=>[x],ref:()=>'',
  button:(label,onClick,_cls,disabled)=>({type:'button',props:{onClick,disabled},kids:[label]}),
  SDK:{fetchJSON:async (url,options)=>{if(options)writes.push({url,body:JSON.parse(options.body)});return card;}},API:'/api/',
  CARD_STATUS:{},Menu:()=>{},CopyButton:()=>{},CardModels:()=>{},Composer:()=>{},SheetAttachment:()=>{},ZoomViewer:()=>{},
  document:{activeElement:null},setInterval:()=>0,clearInterval:()=>{},Promise,Math,Number,String,Array,Object};
vm.runInNewContext(src.slice(start,end)+'\nthis.CardSheet=CardSheet; this.SheetFold=SheetFold;',ctx);
const render=()=>{i=0;return ctx.CardSheet({item:{board:'demo',task_id:'t_1'},close:()=>{}})};
const find=(n,p)=>{if(!n||typeof n!=='object')return null;if(p(n))return n;for(const c of n.kids||[]){const x=find(c,p);if(x)return x}return null};
const getFold=tree=>find(tree,n=>n.type===ctx.SheetFold && n.props.id==='description');
const getButton=(tree,label)=>find(tree,n=>n.type==='button' && n.kids.includes(label));
(async()=>{
 let tree=render(), fold=getFold(tree);
 assert.equal(fold.props.open,true); assert.equal(fold.kids[0].kids[0],'Original description');
 const heading=ctx.SheetFold({...fold.props,children:fold.kids});
 const pencil=find(heading,n=>n.type==='button' && n.props['aria-label']==='sheetEdit');
 assert(pencil); assert.equal(pencil.props.title,'sheetEdit'); assert.equal(pencil.props.disabled,false);
 assert.equal(find(heading,n=>n.props.className==='sheet-fold-heading').kids[1],pencil);
 fold.props.onToggle(); fold=getFold(render()); assert.equal(fold.props.open,false);
 fold.props.action.props.onClick(); tree=render(); fold=getFold(tree);
 assert.equal(fold.props.open,true); assert.equal(fold.props.action.props.disabled,true);
 const area=find(fold,n=>n.type==='textarea'); assert.equal(area.props.value,'Original description');
 area.props.onChange({target:{value:'Changed description'}}); tree=render();
 await getButton(getFold(tree),'sheetSave').props.onClick();
 assert.equal(writes.length,1); assert.equal(writes[0].url,'/api/card/edit'); assert.equal(writes[0].body.body,'Changed description');
 tree=render(); fold=getFold(tree); assert(!find(fold,n=>n.type==='textarea'));
 fold.props.onToggle(); assert.equal(getFold(render()).props.open,false);
 console.log('description edit, save and collapse: ok');
})().catch(err=>{console.error(err);process.exit(1)});
