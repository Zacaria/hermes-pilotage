"""Executable rendering checks for indicator states and navigation."""
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_indicator_rendering_and_tabs():
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
let s = fs.readFileSync(process.argv[1], 'utf8');
s = s.slice(s.indexOf('// Pilotage, ')).replace(/import .*\n/g, '').replace('export default {', 'globalThis.plugin = {');
s += `\nglobalThis.probe = {IndicatorsBand,IndicatorsView,readAddress,writeAddress,IND_TABS,setLang: v => config.language=v};`;
const h = (type, props, ...children) => typeof type === 'function' ? type({...props,children}) : ({type,props:props||{},children:children.flat(Infinity)});
const location = {hash:'#/pilotage?view=indicators&checkpoint=flow',pathname:'/',search:'',replace(v){this.hash=v.slice(v.indexOf('#'));}};
const ctx = {h, sdk:{}, useState:x=>[typeof x==='function'?x():x,()=>{}], useEffect:()=>{}, useRef:x=>({current:x}), useCallback:x=>x,
  location, URLSearchParams, Intl, Date, console, localStorage:{getItem:()=>null}, navigator:{}, setTimeout, clearTimeout};
vm.createContext(ctx); vm.runInContext(s,ctx);
const {IndicatorsBand,IndicatorsView,readAddress,writeAddress,IND_TABS,setLang}=ctx.probe;
const flat = n => !n ? '' : typeof n !== 'object' ? String(n) : n.children.map(flat).join(' ');
const nodes = n => !n || typeof n !== 'object' ? [] : [n,...n.children.flatMap(nodes)];
let d={window:null,warming:true,missed:[],goals:{},projects:[],cards:[],approvals:{rules:[]}};
assert(flat(IndicatorsBand({indicators:d,onOpen(){}})).includes('First calculation'));
d={...d,window:{without_owner_pct:null,autonomy_pct:90,parallelism:2.1,tokens_per_card:12300000},warming:false,missed:['autonomy'],goals:{autonomy:97}};
let band=IndicatorsBand({indicators:d,onOpen(){}}); assert(flat(band).includes('not measured')); assert(flat(band).includes('1 goal missed')); assert(flat(band).includes('missed'));
setLang('fr'); assert(flat(IndicatorsBand({indicators:d,onOpen(){}})).includes('1 objectif manqué'));
d.missed=['autonomy','parallelism']; assert(flat(IndicatorsBand({indicators:d,onOpen(){}})).includes('2 objectifs manqués'));
setLang('en'); assert(flat(IndicatorsBand({indicators:d,onOpen(){}})).includes('2 goals missed'));
let view=IndicatorsView({indicators:d,days:7,point:'flow',onPoint(){},onBack(){},onDays(){},onPick(){}});
assert.equal(nodes(view).filter(x=>x.props.role==='tab').length,4); assert.equal(nodes(view).filter(x=>x.props.role==='tab' && x.props['aria-selected'])[0].props.id,'ind-tab-flow');
assert.deepEqual(Array.from(IND_TABS),['delivery','autonomy','flow','goals']);
// Failure offers a retry, on the band and on the page; the first calculation shows no figure.
const failed={...d,window:null,warming:false,failed:true};
assert(flat(IndicatorsBand({indicators:failed,onOpen(){},retry(){}})).includes('could not be calculated'));
const page=x=>IndicatorsView({days:7,onPoint(){},onBack(){},onDays(){},onPick(){},retry(){},point:'delivery',...x});
assert(flat(page({indicators:failed})).includes('could not be calculated'));
assert(!flat(page({indicators:{...d,window:null,warming:true}})).includes('not measured'));
// Long project lists unfold; amounts and unread sources are written in words.
setLang('fr');
const many=Array.from({length:9},(_,i)=>({slug:'p'+i,name:'Projet '+i,deliveries:9-i,without_owner_pct:50,cost_per_card_usd:1.5}));
const long=page({indicators:{...d,warming:false,projects:many,errors:['events'],window:{...d.window,completed:3,abandoned:1,deliveries:2,without_owner:1,cost_per_card_usd:3.43}}});
assert(flat(long).includes('Projet 5') && !flat(long).includes('Projet 6') && flat(long).includes('Tout voir (9)'));
assert(/3,43\s\$/.test(flat(long)) && !flat(long).includes('$US')); assert(flat(long).includes('questions et validations'));
setLang('en');
assert.equal(readAddress().point,'flow'); writeAddress({vue:'indicators',point:'goals'}); assert(location.hash.includes('view=indicators')); assert(location.hash.includes('checkpoint=goals'));
"""
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)
