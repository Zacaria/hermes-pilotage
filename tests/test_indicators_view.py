"""Executable rendering checks for indicator states and navigation."""
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_indicator_rendering_and_tabs():
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
let s = fs.readFileSync(process.argv[1], 'utf8');
s = s.slice(s.indexOf('// Pilotage, ')).replace(/import .*\n/g, '').replace('export default {', 'globalThis.plugin = {');
s += `\nglobalThis.probe = {Overview,Pulse,Rack,IndicatorsView,TrendChart,readAddress,writeAddress,IND_TABS,setLang: v => config.language=v};`;
const h = (type, props, ...children) => { if (typeof type !== 'function') return {type,props:props||{},children:children.flat(Infinity)}; if (['Deck','Queue'].includes(type.name)) return null; if (type.name === 'MetricError') { const saved=ctx.useState; let n=0; ctx.useState=x=>[++n===1 ? true : x,()=>{}]; const out=type({...props,children}); ctx.useState=saved; return out; } return type({...props,children}); };
const location = {hash:'#/pilotage?view=indicators&checkpoint=flow',pathname:'/',search:'',replace(v){this.hash=v.slice(v.indexOf('#'));}};
const ctx = {h, sdk:{}, Component:class {}, Fragment:'fragment', HavesomeFactories:{factories:[],withReact:()=>null,css:''}, useState:x=>[typeof x==='function'?x():x,()=>{}], useEffect:()=>{}, useRef:x=>({current:x}), useCallback:x=>x,
  location, URLSearchParams, Intl, Date, console, localStorage:{getItem:()=>null}, navigator:{}, setTimeout, clearTimeout};
vm.createContext(ctx); vm.runInContext(s,ctx);
const {Pulse,IndicatorsView,readAddress,writeAddress,IND_TABS,setLang}=ctx.probe;
const metrics={window:{livraisons:0,attentes:0,essais:0},days:7,curve:[],projects:[]};
const loading = Pulse({metrics:null,days:7,onDays(){},onPick(){},indicators:null});
assert(loading, 'initial null metrics must render');
let destination=null;
const IndicatorsBand=({indicators,retry})=>Pulse({metrics,days:7,onDays(){},onPick(){},indicators,onIndicatorRetry:retry});
const flat = n => !n ? '' : typeof n !== 'object' ? String(n) : n.children.map(flat).join(' ');
const nodes = n => !n || typeof n !== 'object' ? [] : [n,...n.children.flatMap(nodes)];
let d={window:null,warming:true,pending:true,missed:[],goals:{},projects:[],cards:[],approvals:{rules:[]}};
assert(nodes(IndicatorsBand({indicators:d,onOpen(){}})).some(n=>n.props['aria-busy'] && n.props['aria-label']==='Loading…'));
d={...d,window:{without_owner_pct:null,autonomy_pct:90,parallelism:2.1,tokens_per_card:12300000},warming:false,pending:false,missed:['autonomy'],goals:{autonomy:97}};
let band=IndicatorsBand({indicators:d,onOpen(){}}); assert(flat(band).includes('not measured')); assert(flat(band).includes('missed'));
let tiles=nodes(band).filter(x=>x.props.className && x.props.className.split(' ').includes('pulse-tile')); assert.equal(tiles.length,8);
assert.equal(tiles.filter(x=>x.type==='button').length,4, 'only pace metrics are interactive');
for (const tile of tiles.slice(4)) { assert.equal(tile.type,'div'); assert(!tile.props.onClick && !tile.props.tabIndex && !tile.props.role, 'overview indicators cannot navigate'); }
assert(flat(tiles[5]).includes('90 %') && flat(tiles[5]).includes('missed'));
assert(flat(tiles[6]).includes('2.1') && flat(tiles[7]).includes('12.3M'));
const rack = indicators => ctx.probe.Rack({data:{projets:[],de_cote:[],a_trier:[],hors_projet:[],generated_at:0},selected:'',onSelect:x=>destination=x,counts:[],indicators});
const indicatorButton = indicators => nodes(rack(indicators)).find(x=>x.props.className==='strip strip-list ind-rack');
let nav=indicatorButton(d), badge=nodes(nav).find(x=>x.props.className==='ind-badge');
assert(nodes(nav).some(x=>x.type==='svg' && x.props['aria-hidden']), 'sidebar indicator has decorative icon');
assert.equal(badge.props['aria-label'],'1 goal missed'); assert.equal(badge.props.title,'1 goal missed'); assert(!flat(badge).includes('goal missed'));
nav.props.onClick(); assert.equal(destination,'#indicateurs');
setLang('fr'); d.missed=['autonomy','parallelism']; badge=nodes(indicatorButton(d)).find(x=>x.props.className==='ind-badge');
assert.equal(badge.props['aria-label'],'2 objectifs manqués'); assert.equal(badge.props.title,'2 objectifs manqués'); assert(!flat(badge).includes('objectifs manqués'));
assert(!nodes(indicatorButton({...d,missed:[]})).some(x=>x.props.className==='ind-badge'));
assert(indicatorButton(null), 'navigation remains available when indicator data fails');
setLang('en');
// Exercise the real Overview composition and its independent retry/navigation handlers.
let metricRetries=0, indicatorRetries=0;
const overview = overrides => ctx.probe.Overview({data:{a_toi:[],de_cote:[],profiles:[]},part:'deck',metricDays:7,onMetricDays(){},onPick(){},metrics,indicators:d,onMetricRetry:()=>metricRetries++,onIndicatorRetry:()=>indicatorRetries++,...overrides});
const retryButton = tree => nodes(tree).find(x=>x.type==='button' && x.props.className==='btn' && flat(x)==='Retry');
let brokenMetrics=overview({metrics:null,metricError:true});
assert(flat(brokenMetrics).includes('90 %'), 'indicator value remains visible when metrics fail');
assert(!nodes(brokenMetrics).some(x=>x.type==='button' && x.props.className==='btn ind-all'), 'duplicate indicator button removed');
assert(retryButton(brokenMetrics), 'metrics retry is available'); retryButton(brokenMetrics).props.onClick(); assert.equal(metricRetries,1);
let brokenIndicators=overview({indicators:null,indicatorError:true});
assert(nodes(brokenIndicators).filter(x=>x.type==='button' && x.props.className==='pulse-tile' && !x.props.disabled).length>=4, 'pace tiles remain enabled');
assert(retryButton(brokenIndicators), 'indicator retry is available'); retryButton(brokenIndicators).props.onClick(); assert.equal(indicatorRetries,1);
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
// Daily charts on all tabs; old responses remain compatible.
setLang('en');
const daily=Array.from({length:14},(_,i)=>({day:`2026-03-${String(i+1).padStart(2,'0')}`,deliveries:i===1?null:i===2?0:1,without_owner_pct:i===1?null:90,tokens_per_card:10,cost_per_card_usd:1,autonomy_pct:90,approvals:0,correction_pct:5,parallelism:2,blocked_s:0,relaunch_s:60}));
const charts={...d,daily,goals:{autonomy:97,parallelism:3}};
for(const tab of IND_TABS) { const v=page({indicators:charts,point:tab}); assert(nodes(v).some(x=>x.props.className==='ind-trend')); assert(nodes(v).some(x=>x.props.role==='slider')); }
assert(!nodes(page({indicators:d})).some(x=>x.props.className==='ind-trend'));
let line=nodes(page({indicators:charts})).find(x=>x.type==='path' && x.props.className==='ind-trend-line');
assert(line && (line.props.d.match(/M/g)||[]).length===2);
let bars=nodes(page({indicators:charts})).filter(x=>x.props.className==='ind-trend-bar');
assert.equal(bars.length,13); assert(bars.some(x=>x.props['data-zero']));
assert(nodes(page({indicators:charts,point:'flow'})).some(x=>x.props.className==='ind-trend-goal'));
assert(!nodes(page({indicators:{...charts,goals:{}},point:'flow'})).some(x=>x.props.className==='ind-trend-goal'));
assert(flat(page({indicators:{...charts,daily:daily.map(x=>({...x,without_owner_pct:null}))}})).includes('Not enough measured days yet'));
// Exercise the actual event handlers with a stateful hook double.
let selection=null, hook=0; ctx.useState=()=> (++hook % 2 ? [selection,v=>{selection=v;}] : [null,()=>{}]);
const renderChart=()=>ctx.probe.TrendChart({label:'Cards',values:[1,null,0],dates:['2026-03-01','2026-03-02','2026-03-03'],bars:true});
let slider=nodes(renderChart()).find(x=>x.props.role==='slider');
assert.equal(slider.props['aria-valuenow'],2); assert(!slider.props['aria-valuetext'].includes('today, so far'));
slider.props.onKeyDown({key:'ArrowLeft',preventDefault(){}}); slider=nodes(renderChart()).find(x=>x.props.role==='slider');
assert.equal(slider.props['aria-valuenow'],1); assert(slider.props['aria-valuetext'].includes('not measured'));
slider.props.onKeyDown({key:'Home',preventDefault(){}}); assert.equal(selection,0);
assert.deepEqual(nodes(ctx.probe.TrendChart({label:'Cards',values:[74,3,20],dates:['2026-03-01','2026-03-02','2026-03-03'],bars:true})).filter(x=>x.type==='span' && x.props.style && x.props.style.top).map(flat),['80','40','0']);
slider.props.onPointerDown({clientX:50,currentTarget:{getBoundingClientRect:()=>({left:0,width:100})},pointerType:'touch'}); assert.equal(selection,1);
slider.props.onPointerLeave({pointerType:'touch'}); assert.equal(selection,1);
slider.props.onPointerUp({});
slider.props.onPointerLeave({pointerType:'mouse'}); assert.equal(selection,null);
setLang('en');
assert.equal(readAddress().point,'flow'); writeAddress({vue:'indicators',point:'goals'}); assert(location.hash.includes('view=indicators')); assert(location.hash.includes('checkpoint=goals'));
"""
    subprocess.run(['node', '-e', script, str(ROOT / 'desktop/plugin.js')], check=True)
