"""Request project picker uses the same styled picker as history."""
import shutil
import subprocess
from pathlib import Path

import pytest


def test_request_project_picker_behavior():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    js = Path(__file__).resolve().parents[1] / 'desktop' / 'plugin.js'
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const ask=src.slice(src.indexOf('  function Ask('),src.indexOf('  const metrics ='));
assert(ask.includes('h(ProjectPicker,') && !ask.includes("h('select'"));
assert(ask.includes("project:project || null"));
const code=src.slice(src.indexOf('  function ProjectPicker('),src.indexOf('  function HistoryPanel('));
let focused=false, value, open;
const root={current:{querySelector:()=>({focus:()=>focused=true})}};
const ctx={h:(type,props,...kids)=>({type,props:props||{},kids:kids.flat().filter(x=>x!=null&&x!==false)}),
 useState:x=>[x,()=>{}],useRef:()=>root,useEffect:()=>{},text:x=>x,
 t:k=>({noProject:'No project',project:'Project',historySearch:'Search'})[k]||k};
vm.runInNewContext(code+'\nthis.picker=ProjectPicker;',ctx);
const props={projects:[{slug:'',name:'No project'},{slug:'a',name:'Alpha'}],selected:[''],onChange:v=>value=v[0],open:true,setOpen:v=>open=v,single:true};
const tree=ctx.picker(props);
function nodes(x){return [x,...(x.kids||[]).flatMap(y=>typeof y==='object'?nodes(y):[])];}
const all=nodes(tree), toggle=all.find(x=>x.props.className==='picker-toggle');
assert.equal(toggle.kids[0],'No project');
const choices=all.filter(x=>x.props.className==='btn picker-choice');
assert.equal(choices.length,2); assert.equal(choices[0].props['aria-pressed'],true);
choices[1].props.onClick(); assert.equal(value,'a'); assert.equal(open,false); assert(focused);
focused=false;open=true;let stopped=false;tree.props.onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){stopped=true}});
assert(stopped && focused && open===false);
props.selected=['a'];const again=nodes(ctx.picker(props));again.find(x=>x.props.className==='btn picker-choice' && x.kids[0]==='No project').props.onClick();assert.equal(value,'');
props.disabled=true;assert(nodes(ctx.picker(props)).find(x=>x.props.className==='picker-toggle').props.disabled);
"""
    subprocess.run(['node', '-e', script, str(js)], check=True)
