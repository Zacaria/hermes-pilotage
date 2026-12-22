"""Exercise the shipped UI functions with distinct project definitions."""
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_usage_definitions_are_visible_in_both_frontends():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const h = (type, props, ...kids) => ({type, props:props || {}, kids});
const flatten = x => x == null || x === false ? '' : typeof x === 'object' ? (x.kids || []).map(flatten).join(' ') : String(x);
const ctx = {h, text:x=>x, t:(key,args)=>key === 'usageSource' ? 'Source: '+args.source : key, metrics:[['visites','visites'],['actions','actions'],['inscrits','inscrits']],
  measured:k=>!!k && !k.missing && k.week != null, Flap:()=>{}, button:()=>null, sk:()=>null, formatTime:()=>'', Date,
  useState:init=>[init,()=>{}], icon:()=>null, stateIcon:()=>null, linked:x=>[x], webUrl:()=>false};
const src = fs.readFileSync(process.argv[1], 'utf8');
const board = src.slice(src.indexOf('  function Board('),src.indexOf('  const mine ='));
const aspect = src.slice(src.indexOf('  function Aspect('),src.indexOf('  // A next-up card:'));
vm.runInNewContext(board+'\n'+aspect+'\nthis.Board=Board; this.Aspect=Aspect;',ctx);
const products = [
 {slug:'one',project:'one',name:'One',kpis:{visites:{week:3,about:{source:'visits-db'}},inscrits:{week:1,about:{source:'users-db'}},actions:{week:2,before:1,about:{counts:'Lessons completed',source:'lessons-db'}}}},
 {slug:'two',project:'two',name:'Two',kpis:{visites:{week:4,about:{counts:'Page views',source:'visits-db'}},actions:{week:5,before:4,about:{counts:'Events received',source:'events-db'}}}},
 {slug:'three',project:'three',name:'Three',kpis:{actions:{missing:'unavailable',about:{counts:null,source:'custom-db'}}}}
];
let tree=ctx.Board({products,loading:false,error:'',parked:[]});
const header=tree.kids.flat(Infinity).find(x=>x && x.props && x.props.className === 'board-head');
const headings=header.kids.flat(Infinity).filter(x=>x && x.props && x.props.key);
assert.equal(headings.find(x=>x.props.key === 'visites').props.title, 'Page views');
assert.equal(headings.find(x=>x.props.key === 'inscrits').props.title, 'inscrits · users-db');
assert.equal(headings.find(x=>x.props.key === 'actions').props.title, undefined);
const rows=tree.kids.flat(Infinity).filter(x=>x && x.props && /board-row/.test(x.props.className||''));
assert.equal(rows.length,3);
assert(flatten(rows[0]).includes('Lessons completed') && !flatten(rows[0]).includes('Events received'));
assert(flatten(rows[1]).includes('Events received') && !flatten(rows[1]).includes('Lessons completed'));
assert(flatten(rows[2]).includes('definitionMissing') && flatten(rows[2]).includes('custom-db'));
let item={key:'usage',state:'ok',label:'Usage',summary:'',numbers:[],checks:[],cards:[],links:[],about:products[0].kpis.actions.about};
assert(flatten(ctx.Aspect({item})).includes('Lessons completed'));
item.about={counts:null,source:'custom-db'};
assert(flatten(ctx.Aspect({item})).includes('definitionMissing'));
const legacy=fs.readFileSync(process.argv[2], 'utf8');
vm.runInNewContext(legacy.slice(legacy.indexOf('  const metrics ='),legacy.indexOf('  function Products()'))+'\nthis.Kpis=Kpis;',ctx);
assert(flatten(ctx.Kpis({values:products[0].kpis})).includes('Lessons completed'));
assert(flatten(ctx.Kpis({values:products[2].kpis})).includes('Définition absente'));
"""
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js'), str(ROOT / 'dashboard/dist/index.js')], check=True)
