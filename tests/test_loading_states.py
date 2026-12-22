"""Exercise async UI states with the production components and deferred responses."""
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_queue_loading_resolution_and_error():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
let slots=[],idx=0,effect,resolve,reject;
const ctx={Promise, Math, API:'/', t:k=>k, text:x=>x, plural:n=>n===1?'One':'Other', icon:()=>null,
  h:(type,props,...kids)=>({type,props:props||{},kids}),
  useState:init=>{const i=idx++; if(!(i in slots)) slots[i]=init; return [slots[i],v=>{slots[i]=v}];},
  useEffect:fn=>{effect=fn}, SDK:{fetchJSON:()=>new Promise((a,b)=>{resolve=a;reject=b})},
  setInterval:()=>1,clearInterval:()=>{},cardOpener:null};
vm.runInNewContext(src.slice(src.indexOf('  function slotsOf('),src.indexOf('  // `part`:'))+'\nthis.Queue=Queue;',ctx);
const render=()=>{idx=0; return ctx.Queue({});};
const find=(n,p)=>!n||typeof n!=='object'?null:p(n)?n:(n.kids||[]).reduce((a,c)=>a||find(c,p),null);
(async()=>{
 let tree=render(); effect();
 let status=find(tree,n=>n.props.role==='status'); assert(status,'pending queue must have a visible status');
 assert.equal(status.props['aria-busy'],true); assert(JSON.stringify(status).includes('sheetLoading'));
 resolve({running:{total:0,by_project:[]},limit:{max:1},counts:{ready:0},ready:[],stale:[],quota:[]});
 await new Promise(setImmediate); tree=render();
 assert(!find(tree,n=>n.props.role==='status')); assert(JSON.stringify(tree).includes('queueEmpty'));
 slots=[]; tree=render(); effect(); reject(Error('offline')); await new Promise(setImmediate); tree=render();
 assert(find(tree,n=>n.props.role==='alert')); assert(!find(tree,n=>n.props.role==='status'));
})().catch(e=>{console.error(e);process.exit(1)});
'''
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)


def test_metrics_placeholder_until_data_arrives():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const ctx={h:(type,props,...kids)=>({type,props:props||{},kids}), t:k=>k,
 useState:x=>[x,()=>{}],useRef:()=>({current:null}),useEffect:()=>{},enter:()=>null};
vm.runInNewContext(src.slice(src.indexOf('  function Pulse('),src.indexOf('  // The card\'s sheet,'))+'\nthis.Pulse=Pulse;',ctx);
const loading=ctx.Pulse({metrics:null,pending:true});
assert(loading,'pending metrics must not disappear'); assert.equal(loading.props.role,'status');
assert.equal(loading.props['aria-busy'],true); assert(JSON.stringify(loading).includes('sheetLoading'));
assert.equal(ctx.Pulse({metrics:null,pending:false}),null);
'''
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)


def test_recent_threads_pending_resolved_and_unsupported():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
let slots=[],idx=0,effect,resolve,reject;
const ctx={Promise, t:k=>k, text:x=>x, icon:()=>null, when:()=>'', readError:e=>e.message,
 h:(type,props,...kids)=>({type,props:props||{},kids}),
 useState:init=>{const i=idx++; if(!(i in slots)) slots[i]=init; return [slots[i],v=>{slots[i]=v}];},
 useEffect:fn=>{effect=fn}, canOpenSessions:()=>true,
 host:{request:()=>new Promise((a,b)=>{resolve=a;reject=b}),openSession:()=>{}}, ReadFailed:'ReadFailed'};
vm.runInNewContext(src.slice(src.indexOf('  function sessionRows('),src.indexOf('  // New card:'))+'\nthis.RecentThreads=RecentThreads;',ctx);
const render=()=>{idx=0;return ctx.RecentThreads({projectId:'p'});};
const find=(n,p)=>!n||typeof n!=='object'?null:p(n)?n:(n.kids||[]).reduce((a,c)=>a||find(c,p),null);
(async()=>{
 let tree=render(); effect(); assert(find(tree,n=>n.props.role==='status'),'pending threads must show status');
 resolve({project:[]}); await new Promise(setImmediate); tree=render();
 assert(!find(tree,n=>n.props.role==='status')); assert(JSON.stringify(tree).includes('noThreads'));
 slots=[]; tree=render(); effect(); reject(Error('404')); await new Promise(setImmediate); tree=render();
 assert(!find(tree,n=>n.props.role==='status')); assert(!JSON.stringify(tree).includes('noThreads'));
})().catch(e=>{console.error(e);process.exit(1)});
'''
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)
