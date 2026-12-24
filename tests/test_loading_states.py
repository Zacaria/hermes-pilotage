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
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
let slots=[],idx=0,effects=[],resolve,reject; const effect=()=>effects.forEach(fn=>fn());
const loadingBox=(label,cls,...kids)=>({type:'div',props:{className:cls,role:'status','aria-busy':true,'aria-label':label},kids}); const sk=(width,cls)=>({type:'i',props:{className:'sk '+(cls||''),width},kids:[]});
const ctx={readAddress:()=>null,window:{addEventListener(){},removeEventListener(){}},config:{queue_view:'Line'},host:null,desksOf:()=>({}),queueHeadline:()=>'queueHeadline',DeskNote:'DeskNote',houseOf:()=>({work:[]}),loadingBox,sk,Promise, Math, API:'/', t:k=>k, text:x=>x, plural:n=>n===1?'One':'Other', icon:()=>null,
  h:(type,props,...kids)=>({type,props:props||{},kids}),
  useState:init=>{const i=idx++; if(!(i in slots)) slots[i]=typeof init==='function'?init():init; return [slots[i],v=>{slots[i]=v}];},
  useRef:v=>{const i=idx++; return slots[i]||(slots[i]={current:v});}, snapshot:{get:()=>null,set:()=>{}},
  useEffect:fn=>{effects.push(fn)}, SDK:{fetchJSON:()=>new Promise((a,b)=>{resolve=a;reject=b})},
  setInterval:()=>1,clearInterval:()=>{},cardOpener:null,House:'House',HouseDialog:'HouseDialog',document:{addEventListener(){},removeEventListener(){}}};
vm.runInNewContext(src.slice(src.indexOf('  function Queue('),src.indexOf('  // `part`:'))+'\nthis.Queue=Queue;this.LineSkeleton=LineSkeleton;',ctx);
const render=()=>{idx=0; effects=[]; return ctx.Queue({});};
const find=(n,p)=>!n||typeof n!=='object'?null:p(n)?n:(n.kids||[]).reduce((a,c)=>a||find(c,p),null);
(async()=>{
 let tree=render(); effect();
 let status=find(tree,n=>n.props.role==='status'); assert(status,'pending queue must have a visible status');
 assert.equal(status.props['aria-busy'],true); assert(JSON.stringify(status).includes('sheetLoading'));
 assert.equal(status.kids[0].type,ctx.LineSkeleton,'the line keeps its shape while loading');
 resolve({running:{total:0,by_project:[]},limit:{max:1},counts:{ready:0},ready:[],stale:[],quota:[]});
 await new Promise(setImmediate); tree=render();
 assert(!find(tree,n=>n.props.role==='status')); assert(JSON.stringify(tree).includes('queueHeadline')); assert(find(tree,n=>n.type==='House'));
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
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
const loadingBox=(label,cls,...kids)=>({type:'div',props:{className:cls,role:'status','aria-busy':true,'aria-label':label},kids}); const sk=(width,cls)=>({type:'i',props:{className:'sk '+(cls||''),width},kids:[]});
const ctx={loadingBox,sk,h:(type,props,...kids)=>({type,props:props||{},kids}), t:k=>k, text:x=>x,
 useState:x=>[x,()=>{}],useRef:()=>({current:null}),useEffect:()=>{},enter:()=>null,
 METRIC_DAYS:[7],METRICS:[],icon:()=>null,indBadge:()=>null,
 indicatorTiles:()=>[{type:'indicator',props:{},kids:[]}],ReadFailed:'ReadFailed',MetricError:'MetricError'};
vm.runInNewContext(src.slice(src.indexOf('  function Pulse('),src.indexOf('  const IND_TABS'))+'\nthis.Pulse=Pulse;',ctx);
const find=(n,p)=>!n||typeof n!=='object'?null:p(n)?n:(n.kids||[]).reduce((a,c)=>a||find(c,p),null);
const loading=ctx.Pulse({metrics:null,metricPending:true});
const status=find(loading,n=>n.props.role==='status'); assert(status);
assert.equal(status.props['aria-busy'],true); assert(JSON.stringify(status).includes('sheetLoading'));
assert(find(loading,n=>n.type==='indicator'),'indicators remain visible while metrics load');
const unsupported=ctx.Pulse({metrics:null,metricPending:false});
assert(!find(unsupported,n=>n.props.role==='status')); assert(find(unsupported,n=>n.type==='indicator'));
const failed=ctx.Pulse({metrics:null,metricPending:false,metricError:true});
assert(find(failed,n=>n.type==='MetricError')); assert(find(failed,n=>n.type==='indicator'));
'''
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)


def test_recent_threads_pending_resolved_and_unsupported():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
let slots=[],idx=0,effect,resolve,reject;
const loadingBox=(label,cls,...kids)=>({type:'div',props:{className:cls,role:'status','aria-busy':true,'aria-label':label},kids}); const sk=(width,cls)=>({type:'i',props:{className:'sk '+(cls||''),width},kids:[]});
const ctx={loadingBox,sk,Promise, t:k=>k, text:x=>x, icon:()=>null, when:()=>'', readError:e=>e.message,
 h:(type,props,...kids)=>({type,props:props||{},kids}),
 useState:init=>{const i=idx++; if(!(i in slots)) slots[i]=init; return [slots[i],v=>{slots[i]=v}];},
 useEffect:fn=>{effect=fn}, canOpenSessions:()=>true,
 host:{request:()=>new Promise((a,b)=>{resolve=a;reject=b}),openSession:()=>{}}, ReadFailed:'ReadFailed'};
vm.runInNewContext(src.slice(src.indexOf('  function sessionRows('),src.indexOf('  // New card:'))+'\nthis.RecentThreads=RecentThreads;',ctx);
const render=()=>{idx=0;return ctx.RecentThreads({projectId:'p'});};
const find=(n,p)=>!n||typeof n!=='object'?null:p(n)?n:(n.kids||[]).reduce((a,c)=>a||find(c,p),null);
(async()=>{
 let tree=render(); effect(); const pending=find(tree,n=>n.props.role==='status'); assert(pending,'pending threads must show status'); assert.equal(pending.kids.length,4); assert(pending.kids.every(x=>x.props.className.includes('thread-row')));
 resolve({project:[]}); await new Promise(setImmediate); tree=render();
 assert(!find(tree,n=>n.props.role==='status')); assert(JSON.stringify(tree).includes('noThreads'));
 slots=[]; tree=render(); effect(); reject(Error('404')); await new Promise(setImmediate); tree=render();
 assert(!find(tree,n=>n.props.role==='status')); assert(!JSON.stringify(tree).includes('noThreads'));
})().catch(e=>{console.error(e);process.exit(1)});
'''
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)
