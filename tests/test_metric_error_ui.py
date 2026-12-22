import shutil
import subprocess
from pathlib import Path

import pytest

PKG = Path(__file__).resolve().parent.parent


def test_metric_error_is_attached_to_pace_and_preserves_figures():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf('  function MetricError('), end = src.indexOf('  // The card\'s sheet', start);
assert(start > 0 && end > start, 'metric error component missing');
let slots = [], index = 0;
const ctx = {useState:v=>{let i=index++; if (!(i in slots)) slots[i]=v; return [slots[i], x=>slots[i]=typeof x==='function'?x(slots[i]):x];},
 useRef:v=>({current:v}), useEffect:()=>{}, enter:()=>{}, t:k=>k, text:x=>x, icon:k=>k,
 h:(type, props, ...kids)=>({type,props:props||{},kids}), METRICS:[], METRIC_DAYS:[7]};
vm.runInNewContext(src.slice(start,end)+'\nthis.Pulse=Pulse; this.MetricError=MetricError;',ctx);
const find=(n,p)=>!n||typeof n!=='object'?null:p(n)?n:(n.kids||[]).map(k=>find(k,p)).find(Boolean);
const metric={window:{},curve:[],projects:[],days:7};
let tree=ctx.Pulse({metrics:metric,days:7,metricError:'offline',onMetricRetry:()=>{}});
assert(find(tree,n=>n.props.className==='pulse-tiles'), 'existing figures removed');
assert(find(tree,n=>n.type===ctx.MetricError), 'error absent from pace header');
let ind=ctx.Pulse({metrics:metric,days:7,indicatorError:'offline',onIndicatorRetry:()=>{}});
assert(find(ind,n=>n.props.className==='pulse-title compact-autonomy' && find(n,c=>c.type===ctx.MetricError)), 'indicator error absent from autonomy heading');
slots=[]; index=0; let calls=0; tree=ctx.MetricError({error:'offline',retry:()=>calls++});
let trigger=find(tree,n=>n.type==='button'); assert.equal(trigger.props['aria-expanded'],false); trigger.props.onClick();
index=0; tree=ctx.MetricError({error:'offline',retry:()=>calls++});
assert(find(tree,n=>n.props.role==='dialog')); assert(JSON.stringify(tree).includes('offline'));
let buttons=[]; (function walk(n){if(n&&typeof n==='object'){if(n.type==='button')buttons.push(n);(n.kids||[]).forEach(walk)}})(tree);
buttons.find(b=>b.kids.includes('readRetry')).props.onClick(); assert.equal(calls,1);
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_metric_refresh_keeps_last_value_and_ignores_out_of_order_results():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const start=src.indexOf('    const metricsLatest = useRef(null)'), end=src.indexOf('    const [indicators,setIndicators]',start);
assert(start>0 && end>start);
let pending=[], value=null, error=null;
const ctx={useRef:v=>({current:v}),snapshot:{get:()=>null,set:()=>{}},useCallback:f=>f,useEffect:()=>{},configReady:true,metricDays:7,API:'/',
 setMetrics:v=>value=v,setMetricError:v=>error=v,setMetricPending:()=>{},readError:e=>e.message,
 SDK:{fetchJSON:url=>new Promise((resolve,reject)=>pending.push({url,resolve,reject}))}};
vm.runInNewContext(src.slice(start,end)+'\nthis.load=loadMetrics;',ctx);
(async()=>{
 let first=ctx.load(); pending.shift().resolve({days:7,window:'old'}); await first;
 let fail=ctx.load(); let p=pending.shift(); assert.equal(p.url,'/metrics?days=7'); p.reject(new Error('offline')); await fail;
 assert.equal(value.window,'old'); assert.equal(error,'offline');
 let older=ctx.load(), newer=ctx.load(); let a=pending.shift(), b=pending.shift(); b.resolve({days:7,window:'new'}); await newer; a.reject(new Error('late')); await older;
 assert.equal(value.window,'new'); assert.equal(error,'');
})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)
