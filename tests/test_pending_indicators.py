"""The pending period keeps precisely the cached days in its calendar."""
import shutil
import subprocess
from pathlib import Path

import pytest


def test_pending_indicators_calendar_and_cached_metadata():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.slice(src.indexOf('  function pendingIndicators('),src.indexOf('  function IndicatorsView('));
const ctx={Date,Map};vm.runInNewContext(code+'\nthis.pendingIndicators=pendingIndicators',ctx);
const known=new Map([['2024-02-28',{day:'2024-02-28',deliveries:4}],['2024-03-01',{day:'2024-03-01',deliveries:6}],['2024-03-03',{day:'2024-03-03',deliveries:9}]]);
const old={goals:{deliveries:7},missed:['deliveries'],window:{deliveries:999}};
const p=ctx.pendingIndicators(old,known,7,null,'2024-03-01');
assert.equal(p.dates.length,14);assert.equal(p.dates[0],'2024-02-17');assert.equal(p.dates[13],'2024-03-01');
assert.equal(p.daily,null);assert.equal(p.window,null);assert.equal(p.previous,null);assert.equal(p.pending,true);assert.equal(p.warming,true);
assert.equal(p.projects.length,0);assert.equal(p.cards.length,0);assert.equal(p.approvals.rules.length,0);assert.equal(p.goals,old.goals);assert.equal(p.missed,old.missed);
const custom=ctx.pendingIndicators(null,known,30,{start:'2024-02-29',end:'2024-03-03'},'2024-03-04');
assert.deepEqual(Array.from(custom.dates),['2024-02-29','2024-03-01','2024-03-02','2024-03-03']);assert.equal(custom.daily,null);
const complete=ctx.pendingIndicators(old,known,7,{start:'2024-03-01',end:'2024-03-01'},'2024-03-04');
assert.equal(complete.daily.length,1);assert.equal(complete.daily[0],known.get('2024-03-01'));
const first=ctx.pendingIndicators(null,new Map(),7,null,'2024-03-01');
assert.equal(first.daily,null);assert.equal(first.dates.length,14);assert.equal(first.previous,null);assert.equal(first.window,null);assert.equal(first.projects.length,0);assert.equal(first.cards.length,0);assert.equal(first.approvals.rules.length,0);assert.equal(Object.keys(first.goals).length,0);assert.equal(first.missed.length,0);
const longer=ctx.pendingIndicators(null,new Map(),30,null,'2024-03-01');assert.equal(longer.dates.length,30);
'''
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
