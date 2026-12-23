import shutil
import subprocess
from pathlib import Path

import pytest


@pytest.mark.skipif(not shutil.which('node'), reason='node unavailable')
def test_queue_warns_only_ready_cards_without_assignee():
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8').split('// <<< havesome-factories')[1];
const queue = src.slice(src.indexOf('  function Queue('), src.indexOf('  // `part`:', src.indexOf('  function Queue(')));
const items = [
  {task_id:'null', board:'b', title:'Null', assignee:null, reason:'No profile assigned'},
  {task_id:'empty', board:'b', title:'Empty', assignee:'', reason:'Waiting for parent'},
  {task_id:'assigned', board:'b', title:'Assigned', assignee:'alex', reason:'Waiting'},
  {task_id:'default', board:'b', title:'Default', assignee:'default', reason:'Waiting'},
];
const data = {ready:items, stale:[{...items[0], task_id:'stale', hours:3}], quota:[{...items[0], task_id:'quota'}],
  running:{total:0,by_project:[]}, limit:{max:1}, counts:{ready:4}, stale_hours:2};
const ctx = {readAddress:()=>null,config:{},host:null,desksOf:()=>({}),queueHeadline:()=>'queueHeadline',DeskNote:'DeskNote',houseOf:()=>({work:[]}),data, snapshot:{get:()=>data,set:()=>{}}, useState: v => [typeof v === 'function' ? v() : v, ()=>{}], useEffect:()=>{}, useRef:v=>({current:v}),
  h:(type, props, ...kids)=>({type,props:props||{},kids}), icon:(name,cls)=>({type:'icon',name,cls}),
  text:x=>x, t:key=>key, plural:()=> 'Other', House:()=>{}, HouseDialog:()=>{}, cardOpener:null, CopyButton:()=>{}, CardModels:()=>{}};
vm.createContext(ctx); vm.runInContext(queue + '\nthis.render=Queue;', ctx);
const root = ctx.render({});
function all(n, pred) { if (!n || typeof n !== 'object') return []; return (pred(n)?[n]:[]).concat(...(n.kids||[]).flat().map(x=>all(x,pred))); }
const rows = all(root, n=>n.props && n.props.className==='queue-row');
for (const row of rows) {
  const id = row.props.key;
  const warnings = all(row, n=>n.props && n.props.className==='queue-unassigned-warning');
  assert.equal(warnings.length, ['readybnull','readybempty'].includes(id) ? 1 : 0, id);
  if (warnings.length) {
    assert.equal(warnings[0].props.role, 'img');
    assert.equal(warnings[0].props['aria-label'], 'queueUnassignedWarning');
    assert.equal(warnings[0].props.title, 'queueUnassignedWarning');
    assert.equal(all(warnings[0], n=>n.type==='icon')[0].name, 'manque');
  }
}
assert.equal(rows.length, 6);
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
