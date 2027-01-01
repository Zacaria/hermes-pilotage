import shutil
import subprocess
from pathlib import Path

import pytest


@pytest.mark.skipif(not shutil.which('node'), reason='node unavailable')
def test_sidebar_activity():
    plugin = Path(__file__).resolve().parents[1] / 'desktop/plugin.js'
    source = plugin.read_text()
    assert 'area:sdk.SIDEBAR_PROFILE_GROUP_HEADER_AREA' in source
    assert '+ CSS_ACTIVITY + CSS_TOUCH;' in source
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf('  const agentCards = '), end = src.indexOf('  let searchOpener = null');
assert(start >= 0 && end > start);
const fixture = {house:{work:[
  {board:'default',task_id:'w1',title:'Work one',assignee:'alex'},
  {board:'default',task_id:'w2',title:'Work two',assignee:'alex'},
  {board:'default',task_id:'w3',title:'Other work',assignee:'robin'}
],mine:[
  {board:'default',task_id:'m1',title:'Waiting',assignee:'alex'},
  {board:'default',task_id:'m2',title:'Unassigned',assignee:null}
]}};
const cleanups=[], fetches=[], navs=[], listeners=[], removed=[], intervals=[], cleared=[];
const ctx = {cardOpener:null, Set, Array, Promise, JSON, encodeURIComponent,
  h:(type,props,...kids)=>({type,props:props||{},kids}), icon:name=>({type:'icon',name}), text:x=>x,
  t:(key,params)=>key+':'+JSON.stringify(params||{}), plural:n=>n===1?'One':'Other',
  useState:v=>[v,()=>{}], useEffect:fn=>{cleanups.push(fn())},
  SDK:{fetchJSON:url=>{fetches.push(url);return Promise.resolve(fixture)}}, API:'/api/',
  host:{navigate:p=>navs.push(p),activeConnectionId:()=>'c1'},
  document:{hidden:false,addEventListener:(n,f)=>listeners.push(n),removeEventListener:(n,f)=>removed.push(n)},
  setInterval:(f,ms)=>{intervals.push(ms);return 7}, clearInterval:id=>cleared.push(id), setTimeout:f=>f()};
vm.createContext(ctx);
vm.runInContext(src.slice(start,end) + '\nthis.agentCards=agentCards; this.activity=activity; this.activityLoad=activityLoad; this.useActivity=useActivity; this.openAgentCard=openAgentCard; this.AgentActivity=AgentActivity;',ctx);
assert.equal(ctx.agentCards(fixture,'alex').work.length,2);
assert.equal(ctx.agentCards(fixture,'alex').mine.length,1);
for (const result of [ctx.agentCards(fixture,'nobody'),ctx.agentCards(null,'alex')]) {
  assert.equal(result.work.length,0); assert.equal(result.mine.length,0);
}
ctx.activity.data=fixture;
const root=ctx.AgentActivity({profile:'alex',connectionId:null});
assert.equal(root.type,'details');
const summary=root.kids[0];
assert.equal(summary.type,'summary');
assert(summary.kids[0].kids.includes('activityWork:{"count":2}'));
assert(summary.kids[1].kids.includes('activityMineOne:{"count":1}'));
const rows=root.kids[1].kids;
assert.equal(rows.length,3);
const buttons=rows.map(row=>row.kids[0]);
assert(buttons.every(button=>button.type==='button'));
assert.equal(buttons[0].kids[1].kids[0],'Waiting');
assert.equal(ctx.AgentActivity({profile:'nobody',connectionId:null}),null);
assert.equal(ctx.AgentActivity({profile:'alex',connectionId:'c2'}),null);
assert.equal(ctx.AgentActivity({profile:'alex',connectionId:'c1'}).type,'details');
buttons[0].props.onClick();
assert.equal(navs.pop(),'/pilotage?card='+encodeURIComponent('default~m1'));
let opened;
ctx.cardOpener=card=>{opened=card};
buttons[0].props.onClick();
assert.equal(navs.pop(),'/pilotage');
assert.equal(JSON.stringify(opened),JSON.stringify({board:'default',task_id:'m1',title:'Waiting'}));
while(cleanups.length) cleanups.pop()();
fetches.length=0; intervals.length=0; listeners.length=0; cleared.length=0; removed.length=0;
ctx.useActivity(); ctx.useActivity();
assert.deepEqual(fetches,['/api/queue']);
assert.deepEqual(intervals,[30000]);
assert.deepEqual(listeners,['visibilitychange']);
cleanups.shift()(); cleanups.shift()();
assert.deepEqual(cleared,[7]);
assert.deepEqual(removed,['visibilitychange']);
ctx.document.hidden=true;
ctx.activityLoad();
assert.deepEqual(fetches,['/api/queue']);
"""
    subprocess.run(['node', '-e', script, str(plugin)], check=True)
