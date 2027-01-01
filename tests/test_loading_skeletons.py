"""Exercise loading placeholders in Chromium with deferred API responses."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_loading_skeletons_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH to run the rendered check')
    script = Path(__file__).with_name('loading_skeletons_browser.cjs')
    run = subprocess.run(['node', str(script)], capture_output=True, check=False, text=True, timeout=120)
    assert run.returncode == 0, run.stdout + run.stderr


def test_goal_shows_target_and_vision_skeleton_immediately():
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
const h=(type,props,...kids)=>({type,props:props||{},kids});
const sk=(width,cls)=>h('i',{width,className:cls});
const ctx={h,sk,loadingBox:(label,cls,...kids)=>h('div',{role:'status',className:cls},...kids),
 useState:x=>[x,()=>{}],useEffect:()=>{},t:x=>x,icon:()=>null,text:x=>x,ReadFailed:'ReadFailed'};
vm.runInNewContext(src.slice(src.indexOf('  function ProjectGoal('),src.indexOf('  // The project\'s last Desktop sessions'))+'\nthis.ProjectGoal=ProjectGoal;',ctx);
const tree=ctx.ProjectGoal({slug:'example'}), status=tree.kids.find(x=>x&&x.props&&x.props.role==='status');
assert(status,'goal shows a loading status from first render'); assert.equal(status.kids.length,2,'target and vision have separate placeholders');
'''
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)


def test_new_thread_replaces_icon_while_busy():
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
let i=0; const ctx={useState:()=>[i++ === 0 ? true : '',()=>{}],canOpenSessions:()=>true,t:x=>x,
 h:(type,props,...kids)=>({type,props:props||{},kids}),icon:()=>({type:'icon'}),sk:(width)=>({type:'sk',width})};
vm.runInNewContext(src.slice(src.indexOf('  function NewThread('),src.indexOf('  // Objective:'))+'\nthis.NewThread=NewThread;',ctx);
const button=ctx.NewThread({folder:'example'}).kids[0]; assert(button.props.disabled); assert.equal(button.kids[0].type,'sk'); assert.equal(button.kids[0].width,'16px');
'''
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)


def test_card_models_uses_animated_skeleton():
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8').split('// <<< havesome-factories')[1];
const ctx={modelCache:new Map(),useState:fn=>[fn(),()=>{}],useRef:()=>({}),useEffect:()=>{},t:x=>x,
 h:(type,props,...kids)=>({type,props:props||{},kids}),sk:(width,cls)=>({type:'sk',props:{width,className:cls}})};
vm.runInNewContext(src.slice(src.indexOf('  function CardModels('),src.indexOf('  const cardTitle ='))+'\nthis.CardModels=CardModels;',ctx);
const tree=ctx.CardModels({board:'default',task_id:'t_example'});
assert.equal(tree.kids[0].type,'sk'); assert.equal(tree.kids[0].props.width,'240px');
assert(src.includes('.card-models-sk.sk{display:inline-block;max-width:100%'));
'''
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
