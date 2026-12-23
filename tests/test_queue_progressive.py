"""Queue refreshes do not interrupt a recent request."""
import shutil
import subprocess
from pathlib import Path

import pytest


def test_queue_deduplicates_opening_and_shows_placeholder():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    source = Path(__file__).resolve().parents[1] / 'desktop/plugin.js'
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
const code=src.slice(src.indexOf('  function Queue('),src.indexOf('  // `part`:'));
let requests=0, effects=[], refs=[], states=[], index=0, now=100000;
const ctx={readAddress:()=>null,window:{addEventListener(){},removeEventListener(){}},config:{},host:null,desksOf:()=>({}),queueHeadline:()=>'queueHeadline',DeskNote:'DeskNote',houseOf:()=>({work:[]}),loadingBox:(label,cls,...children)=>({type:'div',props:{role:'status','aria-busy':true,'aria-label':label},children}),sk:()=>({type:'i',props:{},children:[]}),h:(type,props,...children)=>({type,props:props||{},children:children.flat()}),
 useState:x=>{let i=index++; if(!(i in states))states[i]=typeof x==='function'?x():x;return [states[i],v=>states[i]=v]},
 useRef:x=>{let i=index++;return refs[i]||(refs[i]={current:x})},
 useEffect:(fn,deps)=>{let i=index++;if(!effects[i]||deps.some((v,n)=>v!==effects[i].deps[n])){if(effects[i]?.cleanup)effects[i].cleanup();effects[i]={deps,cleanup:fn()}}},
 SDK:{fetchJSON:()=>{requests++;return new Promise(()=>{})}},API:'/',t:x=>x,snapshot:{get:()=>null,set:()=>{}},
 document:{addEventListener(){},removeEventListener(){}},setInterval:()=>1,clearInterval:()=>{},Date:{now:()=>now},icon:()=>null};
vm.runInNewContext(code+'\nthis.Queue=Queue',ctx);
const render=refresh=>{index=0;return ctx.Queue({refresh})};
const tree=render(null); assert.equal(requests,1);
assert(tree.children.some(x=>x&&x.props&&x.props.role==='status'),'loading placeholder');
now+=1000;render(123);assert.equal(requests,1,'fresh overview must not duplicate queue request');
now+=10000;render(124);assert.equal(requests,2,'later refresh requests fresh queue');
"""
    subprocess.run(['node', '-e', script, str(source)], check=True)
