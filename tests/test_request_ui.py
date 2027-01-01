"""Request composer interactions against the shipped desktop component."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_search_selection_submission_and_confirmation():
    script = r"""
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const fragment=src.slice(src.indexOf('  function Ask('),src.indexOf('  const metrics ='));
let slots=[], i=0, calls=[];
const useState=init=>{const k=i++;if(!(k in slots))slots[k]=typeof init==='function'?init():init;return [slots[k],v=>{slots[k]=v}];};
const useDraft=()=>{const [v,set]=useState('');return [v,set,()=>set('')];};
const ProjectPicker=()=>{};
const ctx={useVoice:()=>({state:'idle',active:false,mic:null,status:null,error:'',cancel(){}}),ProjectPicker,useState,useDraft,useRef:v=>({current:v}),useEffect:()=>{},useImages:()=>({payload:()=>[],clear(){},zone:{}}),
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
 const picker=one(tree,n=>n.type===ProjectPicker); assert(picker.props.single); assert(picker.props.projects.some(p=>p.slug==='beta'));
 picker.props.onChange(['beta']);tree=render();
 assert.equal(one(tree,n=>n.type===ProjectPicker).props.selected[0],'beta');
 await one(tree,n=>n.type==='button'&&n.kids[0]==='send').props.onClick();tree=render();
 assert.equal(calls[0].project,'beta');assert.equal(calls[0].text,'Please fix');
 assert(one(tree,n=>n.props.className==='ask-sent'));assert(one(tree,n=>n.type==='copy').props.id==='t_123');
 assert(src.includes('.pilotage .ask-card .card-id:not(.sheet-number-copy)>span{position:static'));
 assert(src.includes('.pilotage .ask-row{display:flex'));
})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)


def test_request_images_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    script = Path(__file__).with_name('request_images_browser.mjs')
    run = subprocess.run(['node', str(script)], capture_output=True, check=False, text=True, timeout=180)
    assert run.returncode == 0, run.stdout + run.stderr
