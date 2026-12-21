"""Request composer interactions against the shipped desktop component."""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_search_selection_submission_and_confirmation():
    script = r"""
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const fragment=src.slice(src.indexOf('  function Ask('),src.indexOf('  const metrics ='));
let slots=[], i=0, calls=[];
const useState=init=>{const k=i++;if(!(k in slots))slots[k]=typeof init==='function'?init():init;return [slots[k],v=>{slots[k]=v}];};
const useDraft=()=>{const [v,set]=useState('');return [v,set,()=>set('')];};
const ctx={useState,useDraft,useEffect:()=>{},useImages:()=>({payload:()=>[],clear(){},zone:{}}),
 h:(type,props,...kids)=>({type,props:props||{},kids:kids.flat().filter(x=>x!=null&&x!==false)}),
 t:k=>k,text:s=>s,button:(label,fn,cls,disabled)=>({type:'button',props:{onClick:fn,disabled,className:cls},kids:[label]}),
 cardId:(board,id)=>({type:'copy',props:{board,id},kids:[]}),API:'/',readError:e=>e.message,
 SDK:{fetchJSON:async(url,opts)=>{calls.push(JSON.parse(opts.body));return {board:'b',task_id:'t_123'}}}};
vm.runInNewContext(fragment+'\nthis.Ask=Ask;',ctx);
const render=()=>{i=0;return ctx.Ask({projects:[{slug:'alpha',name:'Alpha'},{slug:'beta',name:'Bêta'}],reload:async()=>{}})};
const all=(n,p)=>!n||typeof n!=='object'?[]:[...(p(n)?[n]:[]),...(n.kids||[]).flatMap(x=>all(x,p))];
const one=(n,p)=>{const a=all(n,p);assert(a.length, 'missing element');return a[0]};
(async()=>{
 let tree=render();one(tree,n=>n.type==='button'&&n.props['aria-expanded']!==undefined).props.onClick();tree=render();
 one(tree,n=>n.type==='textarea').props.onChange({target:{value:'Please fix'}});tree=render();
 const search=one(tree,n=>n.type==='input'&&n.props.type==='search');search.props.onChange({target:{value:'bê'}});tree=render();
 let select=one(tree,n=>n.type==='select');assert.deepEqual(select.kids.map(x=>x.props.value),['','beta']);
 select.props.onChange({target:{value:'beta'}});tree=render();
 one(tree,n=>n.type==='input'&&n.props.type==='search').props.onChange({target:{value:'no match'}});tree=render();
 select=one(tree,n=>n.type==='select');assert.equal(select.props.value,'beta');assert(select.kids.some(x=>x.props.value==='beta'));
 await one(tree,n=>n.type==='button'&&n.kids[0]==='send').props.onClick();tree=render();
 assert.equal(calls[0].project,'beta');assert.equal(calls[0].text,'Please fix');
 assert(one(tree,n=>n.props.className==='ask-sent'));assert(one(tree,n=>n.type==='copy').props.id==='t_123');
 assert(src.includes('.pilotage .ask-card .card-id:not(.sheet-number-copy)>span{position:static'));
 assert(src.includes('.pilotage .ask-row{display:flex'));
})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)
