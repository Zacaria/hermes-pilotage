"""Behavioral regression for the request project's keyboard picker."""
import shutil
import subprocess
from pathlib import Path

import pytest


def test_feedback_project_search_enter_selects_first_without_submitting():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf('  function Ask('), end = src.indexOf('  const metrics =', start);
assert(start >= 0 && end > start);
let slots = [], cursor = 0, calls = [];
const useState = initial => { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial; return [slots[i], v => slots[i] = typeof v === 'function' ? v(slots[i]) : v]; };
const useDraft = key => { const [v,s] = useState(key === 'request' ? 'Feedback' : ''); return [v,s,()=>s('')]; };
const ctx = {useState,useDraft,useRef:v=>({current:v}),useEffect:()=>{},useImages:()=>({zone:{},input:null,button:null,thumbs:null,reading:false}),
  t:k=>k,text:s=>s,button:()=>null,h:(type,props,...kids)=>({type,props:props||{},kids}), SDK:{fetchJSON:()=>{calls.push('submit');}}, window:{}};
vm.runInNewContext(src.slice(start,end)+'\nthis.Ask=Ask;',ctx);
const props = {projects:[{slug:'alpha',name:'Alpha'},{slug:'alpine',name:'Alpine'}], reload:()=>{}};
const render = () => {cursor=0; return ctx.Ask(props)};
const find = (n,p) => !n || typeof n !== 'object' ? null : p(n) ? n : (n.kids||[]).reduce((a,c)=>a||find(c,p),null);
let tree=render();
let input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
assert(input, 'feedback project picker must provide a searchable combobox');
input.props.onChange({target:{value:'alp'}});
tree=render(); input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
let prevented=false;
input.props.onKeyDown({key:'Enter',preventDefault:()=>prevented=true,stopPropagation:()=>{}});
tree=render();
assert(prevented, 'Enter must not submit the form');
assert.equal(slots[1], 'alpha');
assert.deepEqual(calls, []);
// Reopen, move to the second result, then select it.
input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
input.props.onFocus();
tree=render(); input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
input.props.onChange({target:{value:'alp'}});
tree=render(); input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
const event = key => ({key,preventDefault:()=>{},stopPropagation:()=>{},currentTarget:{parentElement:{querySelectorAll:()=>[{scrollIntoView:()=>{}},{scrollIntoView:()=>{}}]}}});
input.props.onKeyDown(event('ArrowDown'));
tree=render(); input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
assert.equal(input.props['aria-activedescendant'], 'request-project-option-1');
input.props.onKeyDown(event('Enter')); tree=render(); assert.equal(slots[1], 'alpine');
// Escape dismisses only the list; mouse selection and clear remain available.
input=find(tree,n=>n.type==='input' && n.props.role==='combobox'); input.props.onFocus();
tree=render(); input=find(tree,n=>n.type==='input' && n.props.role==='combobox');
let stopped=false; input.props.onKeyDown({key:'Escape',preventDefault:()=>{},stopPropagation:()=>stopped=true});
tree=render(); assert(stopped); assert.equal(find(tree,n=>n.props.role==='combobox').props['aria-expanded'],false);
input=find(tree,n=>n.props.role==='combobox'); input.props.onFocus(); tree=render();
find(tree,n=>n.props.role==='option' && n.kids[0]==='Alpha').props.onClick(); tree=render(); assert.equal(slots[1],'alpha');
find(tree,n=>n.props.className==='request-project-clear').props.onClick(); tree=render(); assert.equal(slots[1],'');
assert.deepEqual(calls, []);
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
