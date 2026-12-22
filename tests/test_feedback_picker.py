"""Keyboard regression for the shared request project picker."""
import shutil
import subprocess
from pathlib import Path

import pytest


def test_feedback_project_search_keyboard():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.slice(src.indexOf('  function ProjectPicker('),src.indexOf('  function HistoryPanel('));
let slots=[], cursor=0, selected, opened=true, focused=false;
const root={current:{querySelector:()=>({focus:()=>focused=true}),querySelectorAll:()=>[{scrollIntoView(){}},{scrollIntoView(){}}]}};
const ctx={h:(type,props,...kids)=>({type,props:props||{},kids:kids.flat().filter(x=>x!=null&&x!==false)}),
 useState:x=>{const i=cursor++; if(!(i in slots)) slots[i]=x;return [slots[i],v=>slots[i]=v]},useRef:()=>root,useEffect:()=>{},text:x=>x,t:k=>k};
vm.runInNewContext(code+'\nthis.picker=ProjectPicker;',ctx);
const props={projects:[{slug:'',name:'No project'},{slug:'alpha',name:'Alpha'},{slug:'alpine',name:'Alpine'}],selected:[''],onChange:v=>selected=v[0],open:true,setOpen:v=>opened=v,single:true};
const render=()=>{cursor=0;return ctx.picker(props)};
function nodes(x){return [x,...(x.kids||[]).flatMap(y=>typeof y==='object'?nodes(y):[])];}
const input=()=>nodes(render()).find(x=>x.props.role==='combobox');
const ev=key=>({key,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true}});
input().props.onChange({target:{value:'alp'}});
let e=ev('Enter'); input().props.onKeyDown(e); assert(e.prevented&&e.stopped);assert.equal(selected,'alpha');assert.equal(opened,false);assert(focused);
opened=true;input().props.onChange({target:{value:'alp'}});input().props.onKeyDown(ev('ArrowDown'));assert.equal(input().props['aria-activedescendant'],'request-project-option-1');
e=ev('Enter');input().props.onKeyDown(e);assert.equal(selected,'alpine');
input().props.onChange({target:{value:'missing'}});selected='unchanged';e=ev('Enter');input().props.onKeyDown(e);assert(e.prevented);assert.equal(selected,'unchanged');
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
