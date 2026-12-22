"""Latest card update selection in the shipped JavaScript."""
import shutil
import subprocess
from pathlib import Path

import pytest


def test_latest_update_selection():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    js = Path(__file__).resolve().parents[1] / 'desktop' / 'plugin.js'
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const start=src.indexOf('  function latestUpdate('), end=src.indexOf('\n  function sheetPreview(',start);
assert(start>=0 && end>start,'latestUpdate must exist');
const ctx={isMine:c=>c.mine === true}; vm.runInNewContext(src.slice(start,end)+'\nthis.latestUpdate=latestUpdate;',ctx);
const pick=ctx.latestUpdate, summary={latest_summary:'Question?',assignee:'agent'}, history=[{kind:'blocked',created_at:10}];
assert.equal(pick({status:'blocked',task:summary,history,comments:[{author:'agent',body:'Later',created_at:20}]}).body,'Question?');
assert.equal(pick({status:'triage',task:{...summary,block_kind:'needs_input'},history,comments:[{body:'Later',created_at:20}]}).body,'Question?');
assert.equal(pick({status:'blocked',body:'**Next action:** Answer this\n**Outcome:** Done',task:{created_at:1}}).body,'Answer this');
assert.equal(pick({status:'running',task:summary,history,comments:[{body:'Progress',created_at:20}]}).body,'Progress');
assert.equal(pick({status:'running',task:summary,history,comments:[{body:'Mine',mine:true,created_at:30}]}).body,'Question?');
assert.strictEqual(pick({status:'running',comments:[{body:'Mine',mine:true,created_at:30}]}),null);
assert.strictEqual(pick({status:'running'}),null);
"""
    subprocess.run(['node', '-e', script, str(js)], check=True)
