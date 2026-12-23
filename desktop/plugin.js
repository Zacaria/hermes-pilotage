// motion/mini 12.43.0, MIT — https://github.com/motiondivision/motion
var MotionMini=(()=>{var M=Object.defineProperty;var oe=Object.getOwnPropertyDescriptor;var re=Object.getOwnPropertyNames;var ie=Object.prototype.hasOwnProperty;var ne=(t,e)=>{for(var o in e)M(t,o,{get:e[o],enumerable:!0})},ae=(t,e,o,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of re(e))!ie.call(t,i)&&i!==o&&M(t,i,{get:()=>e[i],enumerable:!(r=oe(e,i))||r.enumerable});return t};var se=t=>ae(M({},"__esModule",{value:!0}),t);var le={};ne(le,{animate:()=>L});var h=()=>{};function B(t){let e;return()=>(e===void 0&&(e=t()),e)}var D=t=>t;var d=t=>t*1e3,g=t=>t/1e3;var P=t=>Array.isArray(t)&&typeof t[0]=="number";var z=(t,e,o=10)=>{let r="",i=Math.max(Math.round(e/o),2);for(let m=0;m<i;m++)r+=Math.round(t(m/(i-1))*1e4)/1e4+", ";return`linear(${r.substring(0,r.length-2)})`};var me=t=>t!==null;function j(t,{repeat:e,repeatType:o="loop"},r,i=1){let m=t.filter(me),c=i<0||e&&o!=="loop"&&e%2===1?0:m.length-1;return!c||r===void 0?m[c]:r}var V=class{constructor(){this.updateFinished()}get finished(){return this._finished}updateFinished(){this._finished=new Promise(e=>{this.resolve=e})}notifyFinished(){this.resolve()}then(e,o){return this.finished.then(e,o)}};function w(t){for(let e=1;e<t.length;e++)t[e]??(t[e]=t[e-1])}var S=t=>t.startsWith("--");function q(t,e,o){S(e)?t.style.setProperty(e,o):t.style[e]=o}var H={};function A(t,e){let o=B(t);return()=>H[e]??o()}var $=A(()=>window.ScrollTimeline!==void 0,"scrollTimeline");var E=A(()=>{try{document.createElement("div").animate({opacity:0},{easing:"linear(0, 1)"})}catch{return!1}return!0},"linearEasing");var x=([t,e,o,r])=>`cubic-bezier(${t}, ${e}, ${o}, ${r})`;var C={linear:"linear",ease:"ease",easeIn:"ease-in",easeOut:"ease-out",easeInOut:"ease-in-out",circIn:x([0,.65,.55,1]),circOut:x([.55,0,1,.45]),backIn:x([.31,.01,.66,-.59]),backOut:x([.33,1.53,.69,.99])};function F(t,e){if(t)return typeof t=="function"?E()?z(t,e):"ease-out":P(t)?x(t):Array.isArray(t)?t.map(o=>F(o,e)||C.easeOut):C[t]}function _(t,e,o,{delay:r=0,duration:i=300,repeat:m=0,repeatType:u="loop",ease:c="easeOut",times:s}={},n=void 0){let a={[e]:o};s&&(a.offset=s);let l=F(c,i);Array.isArray(l)&&(a.easing=l);let p={delay:r,duration:i,easing:Array.isArray(l)?"linear":l,fill:"both",iterations:m+1,direction:u==="reverse"?"alternate":"normal"};return n&&(p.pseudoElement=n),t.animate(a,p)}function U(t){return typeof t=="function"&&"applyToOptions"in t}function Z({type:t,...e}){return U(t)&&E()?t.applyToOptions(e):(e.duration??(e.duration=300),e.ease??(e.ease="easeOut"),e)}var y=class extends V{constructor(e){if(super(),this.finishedTime=null,this.isStopped=!1,this.manualStartTime=null,!e)return;let{element:o,name:r,keyframes:i,pseudoElement:m,allowFlatten:u=!1,finalKeyframe:c,onComplete:s}=e;this.isPseudoElement=!!m,this.allowFlatten=u,this.options=e,h(typeof e.type!="string",`Mini animate() doesn't support "type" as a string.`,"mini-spring");let n=Z(e);this.animation=_(o,r,i,n,m),n.autoplay===!1&&this.animation.pause(),this.animation.onfinish=()=>{if(this.finishedTime=this.time,!m){let a=j(i,this.options,c,this.speed);this.updateMotionValue&&this.updateMotionValue(a),q(o,r,a),this.animation.cancel()}s?.(),this.notifyFinished()}}play(){this.isStopped||(this.manualStartTime=null,this.animation.play(),this.state==="finished"&&this.updateFinished())}pause(){this.animation.pause()}complete(){this.animation.finish?.()}cancel(){try{this.animation.cancel()}catch{}}stop(){if(this.isStopped)return;this.isStopped=!0;let{state:e}=this;e==="idle"||e==="finished"||(this.updateMotionValue?this.updateMotionValue():this.commitStyles(),this.isPseudoElement||this.cancel())}commitStyles(){let e=this.options?.element;!this.isPseudoElement&&e?.isConnected&&this.animation.commitStyles?.()}get duration(){let e=this.animation.effect?.getComputedTiming?.().duration||0;return g(Number(e))}get iterationDuration(){let{delay:e=0}=this.options||{};return this.duration+g(e)}get time(){return g(Number(this.animation.currentTime)||0)}set time(e){let o=this.finishedTime!==null;this.manualStartTime=null,this.finishedTime=null,this.animation.currentTime=d(e),o&&this.animation.pause()}get speed(){return this.animation.playbackRate}set speed(e){e<0&&(this.finishedTime=null),this.animation.playbackRate=e}get state(){return this.finishedTime!==null?"finished":this.animation.playState}get startTime(){return this.manualStartTime??Number(this.animation.startTime)}set startTime(e){this.manualStartTime=this.animation.startTime=e}attachTimeline({timeline:e,rangeStart:o,rangeEnd:r,observe:i}){return this.allowFlatten&&this.animation.effect?.updateTiming({easing:"linear"}),this.animation.onfinish=null,e&&$()?(this.animation.timeline=e,o&&(this.animation.rangeStart=o),r&&(this.animation.rangeEnd=r),D):i(this)}};var b=class{constructor(e){this.stop=()=>this.runAll("stop"),this.animations=e.filter(Boolean)}get finished(){return Promise.all(this.animations.map(e=>e.finished))}getAll(e){return this.animations[0][e]}setAll(e,o){for(let r=0;r<this.animations.length;r++)this.animations[r][e]=o}attachTimeline(e){let o=this.animations.map(r=>r.attachTimeline(e));return()=>{o.forEach((r,i)=>{r&&r(),this.animations[i].stop()})}}get time(){return this.getAll("time")}set time(e){this.setAll("time",e)}get speed(){return this.getAll("speed")}set speed(e){this.setAll("speed",e)}get state(){return this.getAll("state")}get startTime(){return this.getAll("startTime")}get duration(){return J(this.animations,"duration")}get iterationDuration(){return J(this.animations,"iterationDuration")}runAll(e){this.animations.forEach(o=>o[e]())}play(){this.runAll("play")}pause(){this.runAll("pause")}cancel(){this.runAll("cancel")}complete(){this.runAll("complete")}};function J(t,e){let o=0;for(let r=0;r<t.length;r++){let i=t[r][e];i!==null&&i>o&&(o=i)}return o}var T=class extends b{then(e,o){return this.finished.finally(e).then(()=>{})}};var X=new WeakMap,I=(t,e="")=>`${t}:${e}`;function R(t){let e=X.get(t);return e||(e=new Map,X.set(t,e)),e}function Y(t,e){if(t?.inherit&&e){let{inherit:o,...r}=t;return{...e,...r}}return t}function k(t,e){let o=t?.[e]??t?.default??t;return o!==t?Y(o,t):o}var Q=["borderTopLeftRadius","borderTopRightRadius","borderBottomRightRadius","borderBottomLeftRadius"];var ee=new Set(["borderWidth","borderTopWidth","borderRightWidth","borderBottomWidth","borderLeftWidth","borderRadius",...Q,"width","maxWidth","height","maxHeight","top","right","bottom","left","inset","insetBlock","insetBlockStart","insetBlockEnd","insetInline","insetInlineStart","insetInlineEnd","padding","paddingTop","paddingRight","paddingBottom","paddingLeft","paddingBlock","paddingBlockStart","paddingBlockEnd","paddingInline","paddingInlineStart","paddingInlineEnd","margin","marginTop","marginRight","marginBottom","marginLeft","marginBlock","marginBlockStart","marginBlockEnd","marginInline","marginInlineStart","marginInlineEnd","fontSize","backgroundPositionX","backgroundPositionY"]);function O(t,e){for(let o=0;o<t.length;o++)typeof t[o]=="number"&&ee.has(e)&&(t[o]=t[o]+"px")}function N(t,e,o){if(t==null)return[];if(t instanceof EventTarget)return[t];if(typeof t=="string"){let r=document;e&&(r=e.current);let i=o?.[t]??r.querySelectorAll(t);return i?Array.from(i):[]}return Array.from(t).filter(r=>r!=null)}function v(t,e){let o=window.getComputedStyle(t);return S(e)?o.getPropertyValue(e):o[e]}function te(t,e,o,r){if(t==null)return[];let i=N(t,r),m=i.length;h(!!m,"No valid elements provided.","no-valid-elements");let u=[];for(let s=0;s<m;s++){let n=i[s],a={...o};typeof a.delay=="function"&&(a.delay=a.delay(s,m));for(let l in e){let p=e[l];Array.isArray(p)||(p=[p]);let f={...k(a,l)};f.duration&&(f.duration=d(f.duration)),f.delay&&(f.delay=d(f.delay));let W=R(n),G=I(l,f.pseudoElement||""),K=W.get(G);K&&K.stop(),u.push({map:W,key:G,unresolvedKeyframes:p,options:{...f,element:n,name:l,allowFlatten:!a.type&&!a.ease}})}}for(let s=0;s<u.length;s++){let{unresolvedKeyframes:n,options:a}=u[s],{element:l,name:p,pseudoElement:f}=a;!f&&n[0]===null&&(n[0]=v(l,p)),w(n),O(n,p),!f&&n.length<2&&n.unshift(v(l,p)),a.keyframes=n}let c=[];for(let s=0;s<u.length;s++){let{map:n,key:a,options:l}=u[s],p=new y(l);n.set(a,p),p.finished.finally(()=>n.delete(a)),c.push(p)}return c}var pe=t=>{function e(o,r,i){return new T(te(o,r,i,t))}return e},L=pe();return se(le);})();
// Pilotage, a status page in the Hermes Webapp (desktop plugin SDK, disk mode).
// Desktop half of the `pilotage` package (plugin.yaml): `hermes plugins install` + `update` bring it
// to ~/.hermes/desktop-plugins/pilotage/ (docs/pilotage.md). Reads
// /api/plugins/pilotage/* (dashboard/plugin_api.py) through ctx.rest, like the Kanban plugin.
// Loaded uncompiled: no JSX; imports only @hermes/plugin-sdk and react.
import * as sdk from '@hermes/plugin-sdk'
import { createElement as h, Fragment, useCallback, useEffect, useRef, useState } from 'react'
const { host, ROUTES_AREA, SIDEBAR_NAV_AREA } = sdk;

  const API = '/api/plugins/pilotage/';
  const VERSION = '3.42.0'; // same as plugin.yaml: shown in the header, tells which update the client runs
  const ADDRESS_KEYS = ['projet','vue','carte','historique','point','file','start_date','end_date'];
  const ADDRESS_ALIASES = {projet:'project', vue:'view', carte:'card', historique:'history', point:'checkpoint', file:'queue', start_date:'start_date', end_date:'end_date'};
  function readAddress() {
    const [path, query = ''] = location.hash.slice(1).split('?');
    if (path !== '/pilotage') return null;
    const params = new URLSearchParams(query), state = {};
    ADDRESS_KEYS.forEach(key => { state[key] = (params.has(ADDRESS_ALIASES[key]) ? params.get(ADDRESS_ALIASES[key]) : params.get(key)) || ''; });
    return state;
  }
  function writeAddress(state, {replace = false} = {}) {
    if (location.hash.slice(1).split('?')[0] !== '/pilotage') return;
    const query = ADDRESS_KEYS.filter(key => state[key]).map(key => ADDRESS_ALIASES[key] + '=' + encodeURIComponent(state[key])).join('&');
    const hash = '#/pilotage' + (query ? '?' + query : '');
    if (location.hash === hash) return;
    if (replace) location.replace(location.pathname + location.search + hash);
    else location.hash = hash;
  }
  let rest = null, storage = null, os = null, onEvent = null;
  const snapshot = {
    get(name) { try { const s = JSON.parse(localStorage.getItem('pilotage:snapshot:' + name)); return s && typeof s.at === 'number' && Date.now() - s.at <= 7*86400000 && s.at <= Date.now() && s.value != null ? s.value : null; } catch (_) { return null; } },
    set(name,value) { try { localStorage.setItem('pilotage:snapshot:' + name,JSON.stringify({at:Date.now(),value})); } catch (_) {} }
  };
  const overviewSnapshot = () => { const d = snapshot.get('overview'); return d && ['projets','a_toi','a_trier','hors_projet'].every(k => Array.isArray(d[k])) ? d : null; };
  const periodSnapshot = (name,days) => { const d = snapshot.get(name); return d && d.days === days && d.value && typeof d.value === 'object' ? d.value : null; };
  // The Electron client denies `target=_blank` popups: external links go through the host's
  // audited OS door (ctx.os.openExternal). Without that door (a browser), the link opens normally.
  function openOutside(e, a) {
    const href = a.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href) || !os || typeof os.openExternal !== 'function') return;
    e.preventDefault();
    Promise.resolve(os.openExternal(href)).then(ok => ok === false ? window.open(href, '_blank', 'noopener') : null).catch(() => {});
  }
  // Pictos come from the host's icon set (sdk.icons, Pixelarticons in the Hermes v1 shell);
  // inline Lucide paths remain for brand logos and older clients (ISC, https://lucide.dev).
  // LinkedIn and X show the text marks « in » and « 𝕏 » instead (channelMark).
  const ICONS = {
    image:'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    more:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    'send-arrow':'<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4.3-4.3"/>',
    download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    'refresh-cw':'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    facebook:'<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    instagram:'<rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>',
    edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
    enlarge:'<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>',
    up:'<path d="m18 15-6-6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', xmark:'<path d="M18 6 6 18M6 6l12 12"/>',
    strategie:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    acquisition:'<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',
    usage:'<path d="M14 4.1 12 6"/><path d="m5.1 8-2.9-.8"/><path d="m6 12-1.9 2"/><path d="M7.2 2.2 8 5.1"/><path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z"/>',
    retours:'<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
    prospects:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
    securite:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    supervision:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    revenus:'<path d="M13.744 17.736a6 6 0 1 1-7.48-7.48"/><path d="M15 6h1v4"/><path d="m6.134 14.768.866-.5 2 3.464"/><circle cx="16" cy="8" r="6"/>',
    site:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    admin:'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    logs:'<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    analytics:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    repo:'<path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>',
    readme:'<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    crm:'<path d="M16 2v2"/><path d="M7 22v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/><path d="M8 2v2"/><circle cx="12" cy="11" r="3"/><rect x="3" y="4" width="18" height="18" rx="2"/>',
    gatus:'<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
    out:'<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    back:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    copy:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    check:'<path d="M20 6 9 17l-5-5"/>',
    // States: one picto per status word (cards, projects, checkpoints).
    ready:'<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
    running:'<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    todo:'<circle cx="12" cy="12" r="10" stroke-dasharray="3 3.3"/>',
    review:'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    blocked:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    triage:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    scheduled:'<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    done:'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    toi:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    avance:'<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    rien:'<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/>',
    manque:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    comms:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    thread:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v6"/><path d="M9 10h6"/>'
  };
  ICONS.ok = ICONS.done; ICONS.encours = ICONS.running; ICONS.na = ICONS.rien;
  ICONS.users = ICONS.prospects;
  const LINK_ICONS = {readme:'readme', analytics:'analytics', site:'site', retours:'retours', crm:'crm', 'd\u00e9p\u00f4t':'repo', depot:'repo', gatus:'gatus', logs:'logs', admin:'admin', 'base de donn\u00e9es':'database', utilisateurs:'users'};
  const HOST = {comms:'Send', thread:'MessageSquarePlus', 'refresh-cw':'RefreshCw', edit:'Pencil', up:'ChevronUp', down:'ChevronDown', plus:'Plus', xmark:'X', more:'MoreHorizontal', search:'Search', retours:'Message', prospects:'Users', users:'Users', securite:'ShieldCheck', supervision:'Activity', site:'Globe', admin:'Settings', database:'Database', analytics:'BarChart3', repo:'GitBranch', readme:'Book', out:'ExternalLink', copy:'Copy', check:'Check', ready:'Play', running:'Loader2', todo:'CircleIcon', review:'Eye', done:'CheckCircle2', ok:'CheckCircle2', toi:'HelpCircle', manque:'AlertCircle'};
  HOST.image = 'Image'; HOST.more = 'MoreHorizontal'; HOST['send-arrow'] = 'ArrowUp'; HOST.download = 'Download';
  const PIXEL = {comms:'mail-open', thread:'message-plus', minus:'minus', strategie:'target', acquisition:'user-plus', usage:'square-cursor', revenus:'coins', logs:'script', crm:'user', gatus:'heart', back:'arrow-left', blocked:'cancel', triage:'inbox', scheduled:'calendar', avance:'forward', rien:'minus-box', na:'minus-box', encours:'loader'};
  function useShell() {
    const current = () => typeof document !== 'undefined' && document.documentElement.dataset.shell === 'portal';
    const [portal, setPortal] = useState(current);
    useEffect(() => {
      if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
      const observer = new MutationObserver(() => setPortal(current()));
      observer.observe(document.documentElement, {attributes:true, attributeFilter:['data-shell']});
      setPortal(current());
      return () => observer.disconnect();
    }, []);
    return portal;
  }
  function Ico({name, cls}) {
    const portal = useShell();
    const className = 'ico' + (cls ? ' ' + cls : '');
    if (HOST[name] && sdk.icons && sdk.icons[HOST[name]]) return h(sdk.icons[HOST[name]], {className, 'aria-hidden':true});
    if (portal && PIXEL[name] && sdk.PixelIcon) return h(sdk.PixelIcon, {name:PIXEL[name], className, 'aria-hidden':true});
    return h('svg',{className,viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,dangerouslySetInnerHTML:{__html:ICONS[name] || ICONS.out}});
  }
  function icon(name, cls) { return h(Ico, {name, cls}); }
  const linkIcon = label => LINK_ICONS[String(label).toLowerCase()] || 'out';
  const CHANNEL_MARKS = {linkedin:'in', x:'\u{1D54F}'};
  const channelMark = c => CHANNEL_MARKS[c] ? h('b',{className:'channel-mark','aria-hidden':true},CHANNEL_MARKS[c]) : icon(c === 'facebook' || c === 'instagram' ? c : 'acquisition');
  // Motion: one helper, so every scene animation honours reduced motion the same way
  // (slower, opacity only, never a flash).
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function enter(nodes, stagger) {
    if (!nodes || !nodes.length) return null;
    const list = Array.from(nodes), calm = reduced();
    return list.map((n, i) => MotionMini.animate(n, calm ? {opacity:[0.25,1]} : {opacity:[0,1], transform:['translateY(10px)','none']}, {duration:calm ? 0.6 : 0.45, delay:(stagger || 0) * i, ease:'easeOut'}));
  }
  // Each skeleton owns its animation, including elements mounted after first paint.
  let glints = 0;
  function Glint() {
    const ref = useRef(null), [order] = useState(() => glints++);
    useEffect(() => {
      const run = MotionMini.animate(ref.current, {transform:['translateX(-110%)','translateX(260%)']}, {duration:reduced() ? 2.6 : 1.8, delay:(order % 6) * 0.12, repeat:Infinity, ease:'linear'});
      return () => run.cancel();
    }, []);
    return h('b',{ref,className:'sk-glint'});
  }
  const sk = (width, cls) => h('i',{className:'sk' + (cls ? ' ' + cls : ''),style:width ? {width} : null,'aria-hidden':true},h(Glint));
  const loadingBox = (label, cls, ...kids) => h('div',{className:cls,role:'status','aria-busy':true,'aria-label':label},...kids);
  // ctx.rest takes the path under /api/plugins/pilotage and an object body; it throws `Error("409: …")`.
  const SDK = {fetchJSON: (url, opts) => rest(url.slice(API.length - 1), opts && opts.body ? {method: opts.method, body: JSON.parse(opts.body)} : {})};
  const defaultConfig = () => ({language:'en', timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', owner:'user', queue_view:'Queue', slots_controller:null, modules:{requests:false,products:false,communications:false}, steward:null, warnings:[]});
  function normalizeConfig(value) {
    const defaults = defaultConfig(), raw = value && typeof value === 'object' ? value : {};
    let timezone = typeof raw.timezone === 'string' ? raw.timezone : defaults.timezone;
    try { new Intl.DateTimeFormat('en-GB',{timeZone:timezone}); } catch (_) { timezone = defaults.timezone; }
    const modules = raw.modules && typeof raw.modules === 'object' ? raw.modules : {};
    return {language:raw.language === 'fr' ? 'fr' : 'en', timezone, owner:typeof raw.owner === 'string' ? raw.owner : defaults.owner,
      queue_view:['Queue','Forge','Line'].includes(raw.queue_view) ? raw.queue_view : 'Queue', slots_controller:typeof raw.slots_controller === 'string' ? raw.slots_controller : null,
      modules:{requests:modules.requests === true,products:modules.products === true,communications:modules.communications === true},
      steward:typeof raw.steward === 'string' && raw.steward ? raw.steward : null,
      warnings:Array.isArray(raw.warnings) ? raw.warnings.filter(w => typeof w === 'string') : []};
  }
  function cachedConfig() {
    try { const value = localStorage.getItem('pilotage:config'); return value ? normalizeConfig(JSON.parse(value)) : defaultConfig(); }
    catch (_) { return defaultConfig(); }
  }
  let config = cachedConfig();
  const UNDO_MS = 5000;
  const I18N = {
    en: {
      plannedModel:'Planned model', modelsUsed:'Models used', modelsByRun:'By run', modelTurnOne:'{count} turn', modelTurnOther:'{count} turns', modelEffort:'effort {effort}', modelNotMeasured:'Model not measured', modelReadFailed:'Could not read models',
      indTrend:'Trend', indTrendDays:'last {days} days', indTrendToday:'today, so far', indTrendFew:'Not enough measured days yet: {labels}.', indTrendUsage:'Tokens are counted on the day usage was first seen.',
      rackUpdating:'updating…', indBrushOne:'{count} day', indBrushOther:'{count} days',
      queueDetails:'Queue details',
      queueUnassignedWarning:'No profile assigned to this ready card',
      indTitle:'Indicators', indEyebrow:'AUTONOMY', indMissedOne:'{count} goal missed', indMissedOther:'{count} goals missed', indMissed:'missed', indDelivery:'Delivery', indAutonomy:'Autonomy', indFlow:'Flow', indGoals:'Goals', indWithout:'Delivered without you', indRequests:'Requests without intervention', indParallel:'Average parallelism', indTokens:'Tokens per delivered card', indDelivered:'Cards delivered', indApprovals:'Approvals by hand', indCorrection:'Correction rate', indBlocked:'Blocked with nothing else running', indRelaunch:'Median relaunch delay', indCost:'Cost per completed card', indOf:'{n} of {total} cards', indCompleted:'{completed} completed, questions included · {abandoned} abandoned', indTasks:'chats and scheduled tasks included', indPrice:'API price equivalent', indRequestCount:'Requests', indRequestOne:'{count} request', indRequestOther:'{count} requests', indFollowOne:'{count} follow-up message', indFollowOther:'{count} follow-up messages', indWaitOne:'{count} wait on you', indWaitOther:'{count} waits on you', indRelaunchOne:'{count} relaunch', indRelaunchOther:'{count} relaunches', indUnanswered:'{count} unanswered', indDenied:'{count} denied', indSince:'measured since {date}', indComputed:'computed at {time}', indUpdating:'updating', indBefore:'before: {value}', indGoal:'goal {op} {value}', indProject:'Project', indCards:'Cards', indCard:'Card', indResult:'Result', indWhen:'When', indRuns:'Runs', indAgentTime:'Agent time', indTokenLabel:'Tokens', indCostLabel:'Cost', indDeliveredResult:'Delivered', indQuestion:'Question', indAbandoned:'Abandoned', indShowAll:'Show all ({count})', indShowLatest:'Show the {count} latest', indRepeated:'Approvals you repeat', indNoRepeated:'No repeated approvals.', indRule:'Rule', indChoice:'Choice', indTimes:'Times', indLast:'Last', indIndicator:'Indicator', indPeriod:'Period', indPrevious:'Previous', indGoalLabel:'Goal', indStatus:'Status', indReached:'Reached', indImprove:'To improve', indNotMeasured:'Not measured', indGoalConfig:'Goals are set in pilotage.yaml, section goals.', indErrors:'Part of the data could not be read: {errors}.', indHowDelivery:'A delivered card is a finished card that is not a question to you.|Without you: the card never waited on you and carries no comment of yours.|Tokens per card: every token of the period, chats and scheduled tasks included, divided by the delivered cards.|Cost: what the card’s runs would cost at the API price, subscriptions included, averaged over every completed card, questions included.', indHowAutonomy:'A request counts as handled without intervention when the agent asked you no question and no approval.|An approval left unanswered until it expires is not counted as an approval.|Correction rate: the share of your follow-up messages that correct the agent (« no », « wrong », « revert »…).|Only the date, the rule and your choice are recorded, never the command.', indHowFlow:'Parallelism: the mean number of agents at work, over the time when at least one works.|Blocked: a question or an approval is open while no agent works.|Relaunch delay: the time between the end of an agent’s answer and your next message on the same subject, up to four hours.', indHowGoals:'A goal is reached or missed over the chosen period; the previous one has the same length.', indRequestsShort:'Without intervention', indFailed:'The indicators could not be calculated.', indErrorSessions:'sessions', indErrorBoards:'boards', indErrorEvents:'questions and approvals', indErrorPricing:'prices',
      metricsErrorLabel:'Pace figures error', indicatorErrorLabel:'Indicators error', metricsStale:'Last successful figures are shown and may be out of date.',
      replyHeld:'Sending your reply in {count} s', replyHeldSpoken:'Your reply leaves in a few seconds. You can cancel.', replySending:'Sending your reply…', replyFailed:'Reply not sent', replyKept:'Your text is kept.', openCard:'Open the card', undoAction:'Undo',
      readTitle:'Could not read', readRetry:'Retry', goalReading:'Reading the objective…', goalReadFailed:'This project’s objective could not be read.', networkReadFailed:'Could not read. Check the connection.', metricsReadFailed:'The figures could not be read.', configReadFailed:'The settings could not be read.', communicationsReadFailed:'The communications count could not be read.',
      sheetLatest:'Latest update', sheetNoNews:'No news from the agent yet.', sheetWaiting:'Waiting for your answer', sheetAnswered:'You replied', sheetWorking:'An agent is on it', sheetDone:'Done', sheetReplied:'Your reply, {date}: {body}',
      sheetSave:'Save', sheetLoading:'Loading…', sheetEdit:'Edit description', sheetResult:'Result', sheetComment:'Comment', sheetCommentPlaceholder:'Add a comment…', sheetRequeue:'Note & requeue', sheetLocked:'This status is managed by the dispatcher.', sheetCopyId:'Copy id', sheetCopyTitle:'Copy title', sheetArchive:'Archive', sheetProfileDefault:'Profile default', sheetUnassigned:'Unassigned', sheetPriority:'Priority', sheetBlockReason:'Block reason', sheetRecurrences:'Block recurrences', sheetFailures:'Consecutive failures', sheetWorkspace:'Workspace', sheetBlockedBy:'Blocked by', sheetBlocks:'Blocks', sheetCreatedBy:'Created by', sheetWorker:'Worker pid', sheetAttach:'Attach a file',
      logoChoose:'Project image: choose or change', logoChange:'Change image', logoRemove:'Remove image', logoChanged:'Image changed', logoRemoved:'Image removed', logoUndo:'Undo', logoType:'Choose a PNG, JPEG, GIF, WebP or SVG image.',
      attachImage:'Attach an image', removeImage:'Remove image', moreActions:'More actions', imageType:'Choose a PNG, JPEG, GIF or WebP image.', imageSize:'Images must be at most 10 MB.', imageCount:'You can attach up to 4 images.', imageRead:'Could not read the image.',
      searchButton:'Search', searchLabel:'Quick search', searchPlaceholder:'Project or card title', searchEmpty:'Nothing found.',
      searchHint:'A few letters of a project or a card', searchProject:'Project', searchAction:'Action', searchNewThread:'New thread · {project}',
      searchNewCard:'New card · {project}', searchKeys:'↑ ↓ to move · Enter to open · Esc to close', paletteCommand:'Pilotage: search a project or a card', searchTitle:'Search a project or a card ({keys})',
      slotsFixed:'Desks: {count}', slotsAutoNow:'Desks: {count} · Auto', slotsBlocked:'Desks: blocked', slotsUnknown:'Desks', slotsTitle:'Number of desks', slotsModeFixed:'Fixed', slotsModeAuto:'Auto', slotsModeBlocked:'Blocked', slotsFixedHelp:'Always the same number of cards at once.', slotsAutoHelp:'The number follows the load of the machine.', slotsBlockedHelp:'Nothing new starts, running cards finish.', slotsCount:'Number of desks', slotsMinus:'{label}: less', slotsPlus:'{label}: more', slotsRange:'From {min} to {max}.', slotsMin:'Minimum', slotsMax:'Maximum', slotsAutoNone:'Auto needs a plugin that measures the load (queue.controller in pilotage.yaml).', slotsAutoMissing:'Auto is unavailable: the plugin « {name} » does not answer.', slotsReading:'Now: load {load}, overflow memory {swap}, read at {time}.', slotsPercent:'{value} %', slotsNotMeasured:'not measured', slotsUnread:'The load cannot be read: the number stays at {count}.', slotsBusyMin:'Machine under heavy load: already at the minimum.', slotsBusy:'Machine under heavy load: desks close, down to {min}.', slotsCalmMax:'Machine calm: every desk is open.', slotsCalmUp:'Machine calm: desks reopen, up to {max}.', slotsSteady:'Normal load: nothing to change.', slotsRules:'When desks close and reopen', slotsRulesNow:'Close {drop} from {high} % load. Reopen {rise} after {calm} calm min.', slotsClose:'Close desks', slotsReopen:'Reopen desks', slotsHigh:'Load above', slotsSwap:'Overflow memory above', slotsDrop:'Desks closed at a time', slotsLow:'Load below', slotsCalm:'Calm for', slotsRise:'Desks reopened at a time', slotsMinutes:'min', slotsRulesHelp:'100 % load: every processor is busy. Overflow memory: what spills to disk when memory is full.', slotsIdle:'Each change applies at once. Running cards are never stopped.', slotsSending:'Applying…', slotsSetFixedOne:'{count} desk, within {seconds} s.', slotsSetFixedOther:'{count} desks, within {seconds} s.', slotsSetAuto:'Auto, from {min} to {max} desks.', slotsRuleSet:'Auto rule changed.', slotsResumed:'Cards start again within {seconds} s.', slotsBack:'Back to the setting of before.', slotsErrChanged:'The setting was changed elsewhere: here is the current one.', slotsErrRestarting:'The restart has already started. Wait for it to finish.', slotsErrInvalid:'This setting was refused. Check the values.', slotsErrFailed:'Hermes refused the change. Nothing has changed.', slotsReadFailed:'The setting of the desks could not be read.', slotsReconnect:'{target} is restarting. This page reconnects by itself.', slotsBlockedSince:'Desks blocked since {time}', slotsBlockedBare:'Desks blocked', slotsLeftZero:'No card is running.', slotsLeftOne:'{count} card is finishing.', slotsLeftOther:'{count} cards are finishing.', slotsLeftUnknown:'Running cards: not measured.', slotsNothingNew:'Nothing new starts until you resume.', slotsWillResume:'{target} restarts once nothing runs, then cards start again.', slotsWillStay:'{target} restarts within two minutes. The desks stay blocked afterwards.', slotsWillStayLater:'{target} restarts once nothing runs. The desks stay blocked afterwards.', slotsRestoring:'The setting of before is not back yet. A new try is under way.', slotsNoRestart:'{target} did not restart. The desks stay blocked.', slotsRestartedAt:'Restarted at {time}.', slotsAskRestart:'Restart…', slotsRetry:'Try again…', slotsKeepRunning:'Do not restart', slotsRestartNow:'Restart now?', slotsRestartLater:'Restart when running cards are done?', slotsChats:'Chats in progress are cut: the restart does not wait for them.', slotsTarget:'What to restart', slotsTargetHermes:'Hermes', slotsTargetVm:'The whole machine', slotsThenResume:'Start cards again afterwards', slotsRestartHermes:'Restart Hermes', slotsRestartVm:'Restart the machine', slotsResumeFixed:'Resume ({count} desks)', slotsResumeAuto:'Resume (Auto)', slotsResume:'Resume', deskCloses:'closes after this card', desksCloseOne:'{count} desk closes after its card', desksCloseOther:'{count} desks close after their card', desksClosedOne:'{count} desk closed', desksClosedOther:'{count} desks closed', queueBlocked:'{agents} · blocked · {queued}', rackReviewOne:'in review', rackReviewOther:'in review',
      forgeFailed:'The Forge could not load: the usual view stays.', houseEnlarge:'Enlarge', houseReduce:'Reduce', houseLabelReady:'Ready · {count}', houseLabelScheduled:'Scheduled · {count}', houseLabelWork:'At work · {count}/{max}', houseLabelWorkOpen:'At work · {count}', houseLabelMine:'Waiting on you · {count}', houseLabelBlocked:'Other blocked · {count}', houseLabelExit:'Exit', houseMore:'{count} more, enlarge to see them', houseLater:'{count} more scheduled later', houseDo_write:'writing', houseDo_run:'running a command', houseDo_read:'reading', houseDo_browse:'browsing the web', houseDo_delegate:'has delegated', houseDo_think:'thinking', houseDo_idle:'silent for a while', houseStale:'no news', houseMine:'waiting on you', houseMineSince:'waiting on you since {time}', houseBlocked:'blocked', houseBlockedSince:'blocked since {time}', houseScheduled:'scheduled', houseUntil:'scheduled: {date}', houseReady:'ready: {reason}', houseReadyBare:'ready', housePerProfile:'Each profile is limited to {cap} cards at a time: the {max} desks fill up only with several profiles.', houseAdvised:'Hermes advises at most {count} desks for this machine’s memory.',
      queueUnknownLimit:'{agents} · global limit unknown · {queued}', queueTitle:'Queue', queueField:'{label}: ', queueSince:'since {time}', queueHeadline:'{agents} out of {max} · {queued}', queueFull:'{agents} out of {max}: limit reached · {queued}', queueAgentsOne:'{running} agent at work', queueAgentsOther:'{running} agents at work', queueQueuedZero:'no cards queued', queueQueuedOne:'{ready} card queued', queueQueuedOther:'{ready} cards queued', queueReady:'Ready without an agent', queueStale:'No news for {hours}\u00a0h', queueSeen:'last seen {hours}\u00a0h ago', queueQuota:'Waiting for quota', queueEmpty:'No cards queued.', queueOther:'other provider: {alias}', queueAssignee:'Profile', queueCreated:'Created', queueStarted:'Started', queueHeartbeat:'Last heartbeat', queueParents:'Parents', queueFailure:'Last failure', queueBody:'Description', queueComments:'Last comments', queueKanban:'Open Kanban', sheetOpen:'Open the card « {title} »', sheetComments:'Comments', sheetNoComments:'No comments yet.', sheetAttachments:'Attachments', sheetHistory:'History', sheetCompleted:'Completed', sheetDownload:'Download {name}', sheetDownloadAll:'Download all', sheetPreparing:'Preparing…', sheetDownloadAllTitle:'Download the {count} attachments (zip)', sheetZoomClose:'Close the image', sheetZoomIn:'Zoom in', sheetZoomOut:'Zoom out', sheetZoomFit:'Fit to screen',                 pluginDescription:"Project status, public products, questions and timelines.",
      listEmpty:"Nothing here.", listNoProject:"Cards without a project.", listSteward:"{who} attaches them.", listIdeas:"Ideas left without a follow-up. Resume, set aside or abandon.", listUntil:"until {date}", listWaitingOne:"{count} question waiting", listWaitingOther:"{count} questions waiting", countWaiting:"Waiting on you", countDeliveredOne:"delivered today", countDeliveredOther:"delivered today", countSort:"to sort",
      offSite:"No site connected", offAdmin:"No admin page specified", offAnalytics:"No analytics connected", offLogs:"No logs specified", offDatabase:"No database specified", offUsers:"No users page specified", offRepo:"No remote repository", linkDatabase:"Database", linkUsers:"Users", linkRepo:"Repository", statusWaiting:"Waiting on you", statusProgress:"Moving", statusNone:"Nothing planned", projectNothing:"Nothing.", newThread:"New thread", newThreadTitle:"New Hermes session in {folder}", newThreadFailed:"Could not open a session: {error}", goal:"Objective", goalUndefined:"Objective to be defined", recentThreads:"Recent threads", noThreads:"No thread in this project yet.", threadsFailed:"Threads unavailable: {error}", threadUntitled:"Untitled thread", newCard:"New card", cardTitle:"Title", cardText:"Text (optional)", cardCreate:"Create the card", cardCreating:"Creating…", cardCreated:"Card created:", projectCardCreated:"Card created in triage on {board}. Nothing is assigned or started.", cancel2:"Cancel", comTodoOne:"1 post to approve", comTodoOther:"{count} posts to approve", projectWaitingHere:"Waiting on you ", projectNoWaiting:"Nothing is waiting on you on this project.", projectWork:"Work", projectOthers:"Waiting on someone else", projectCheckpoints:"Checkpoints", projectCheckpointsAria:"Checkpoints", figuresHow:"How it is calculated", figuresEmpty:"Nothing measured yet.", figuresEmptyMany:"Nothing measured across {count} products.", projectRetry:"Retry", projectTimeline:"Timeline", projectPark:"Set this project aside", projectParkHelp:"It leaves Latest news; its questions remain in Waiting on you.", projectUnavailable:"{label} unavailable: {reason}", projectMissingSentinel:"Not yet specified",
      overviewNext:"Pick a card", overviewNews:"Latest news", overviewHistory:"See history",
      metricDaysValue:"{value} d", metricDeliveries:"Deliveries", metricPerDay:"{value} / day", metricPerDayShort:"{value} / d", metricDeliveredIn:"{count} in {days} days", metricDeliveredOne:"card delivered", metricDeliveredOther:"cards delivered", metricCardOne:"card", metricCardOther:"cards", metricLeadTime:"Idea to delivery", metricLeadTimeSub:"median, from card creation to delivery", metricWaiting:"Waiting on you", metricWaitingSubOne:"median, across {count} answered", metricWaitingSubOther:"median, across {count} answered", metricQuestionOne:"question", metricQuestionOther:"questions", metricRetry:"Retry rate", metricRetriesOne:"{reprises} attempt out of {essais} to retry", metricRetriesOther:"{reprises} attempts out of {essais} to retry", metricNoRetries:"no answered attempts", metricOutOf:"{reprises} out of {essais}", metricAria:"Deliveries, lead times, waiting and retries", metricPace:"PACE", metricOver:"over ", metricPeriod:"Period for the four figures", metricCurves:"14-day trends", metricByProject:"{label} by project", metricEmpty:"Nothing in this period.",
      historyWidth:"Panel width", historyBack:"Back", history:"History", historyProjects:"All projects", historyEmpty:"No deliveries in this period.", historyPrevious:"Previous day", historyNext:"Next day", historySearch:"Search projects", historyClear:"Clear projects", historyMany:"{count} projects", definitionMissing:"No definition in the product’s pilotage.json", figureSource:"Source: {source} · last 7 days compared with the previous 7 · read at {time}", usageSource:"Source: {source}",
      timelineEmpty:"Nothing delivered yesterday or today.", deliveriesOne:"{count} delivery", deliveriesOther:"{count} deliveries",
      comPlanned:"Planned communications", comSynchronize:"Sync", comNotSynced:"Not yet checked in Buffer", comSyncFailed:"Sync failed.", comEmpty:"No planned communications.", comFirst:"Already first", comLast:"Already last", comApprovedShort:"Approved · scheduled 7 days before", comNoDate:"no date", comRemove:"Remove", comSyncLater:"The sync could not start now. Queued changes will be applied at the next hourly check.", comSyncContinues:"Sync continues in the background.", comSyncAt:"Sync completed at {time}", comCheckedAt:"Checked in Buffer at {time}", comTodoOne:"{count} to review", comTodoOther:"{count} to review", comReviewCount:"To review ({count})", comMoveBefore:"Move before “{hook}”", comMoveAfter:"Move after “{hook}”", comRead:"Read “{hook}”", comRemoveConfirm:"Remove this post from {channel}? It becomes a draft in Buffer; nothing is deleted.",
      comScheduled:"Scheduled", comApprovedFull:"Approved · scheduled 7 days before its date", comReview:"To review", comImage:"Post image", comText:"Post text", comSync:"Syncing with Buffer…", comEdited:"Updated in Buffer. ", comValidated:"Approved: Buffer will schedule it 7 days before its date.", comSave:"Save to Buffer", comSaveApprove:"Save and approve", comApprove:"Approve", comCharactersOne:"{count} character", comCharactersOther:"{count} characters", comDiscard:"Set aside", comDiscardAsk:"Set this post aside?", comRestore:"Put back", comDiscardedCount:"Set aside ({count})", comDiscardedShort:"Set aside", comDiscardHelp:"Leaves the review list; the draft stays in Buffer.",
      rackRunningOne:'in progress', rackRunningOther:'in progress', rackReadyOne:'ready', rackReadyOther:'ready', rackBlockedOne:'blocked', rackBlockedOther:'blocked', rackDoneOne:'delivered', rackDoneOther:'delivered', rackInDays:' in {days} days', rackDelivered:'delivered {time}', rackNoDelivery:'no deliveries', rackQuestionOne:'1 question for you', rackQuestionOther:'{count} questions for you', rackSort:'To sort', rackUnassigned:'No project', rackParked:'Set aside', rackProjects:'Projects', forgeAll:'Show every project', rackAsOf:'status at {time}', configWarnings:'pilotage.yaml ignored:', rackOverview:'Overview', rackNews:'Departure board · Latest news →', rackDeliveredIn:'delivered in', rackPeriod:'Period counted for delivered cards', rackDays:'{days} d', rackWaiting:'Waiting on you', rackInProgress:'In progress', rackRecent:'Recently delivered', rackGrounded:'On the ground',
      visitToday:'Since your visit today {time}', visitYesterday:'Since your visit yesterday {time}', visitDay:'Since your visit on {date}, {time}', visitDoneOne:'{count} delivered', visitDoneOther:'{count} delivered', visitMeOne:'{count} waiting on you', visitMeOther:'{count} waiting on you', visitBlockedOne:'{count} blocked', visitBlockedOther:'{count} blocked', visitNewOne:'{count} new', visitNewOther:'{count} new', visitSeen:'Mark all as seen', visitPill:'{parts} since your visit', visitOnly:'Only what changed', visitNothing:'Nothing changed since your visit.',
      todayAt:'today, {time}', yesterday:'yesterday', today:'Today', Yesterday:'Yesterday', timeSeparator:':',
      copy:'Copy "{value}"', copied:'Copied', copyFailed:'Could not copy', copyCard:'Copy {ref} (paste into Kanban)',
      running:'In progress', ready:'Ready', todo:'To do', review:'In review', blocked:'Blocked', triage:'To sort', scheduled:'Deferred', done:'Done',
      doneMessage:'Done.', parkMenu:'Set aside ▾', month1:'1 month', month3:'3 months', never:'Never', undated:'No date', resume:'Resume', abandon:'Abandon', restart:'Restart', reassign:'Reassign', park:'Set aside', since:'since {time}',
      replyPlaceholder:'Your reply goes back with the card', abandonPlaceholder:'Why abandon?', sendUnblock:'Send and unblock', replyOk:'Reply OK and unblock', confirmAbandon:'Confirm abandonment', chooseProfile:'Choose a profile',
      request:'A request', requestQuestion:'A request?', requestOpen:'A request?', close:'Close', cancel:'Cancel', requestSent:'Request sent.', requestFollowup:'If more detail is needed, the question will appear in Waiting on you.', cardPrefix:'Card ', another:'Another', requestPlaceholder:'What would you like to change, in your own words', project:'Project', noProject:'No project', sending:'Sending…', send:'Send',
      searchProjects:'Search projects',
      visits:'Visits', actions:'Usage', signups:'Sign-ups', prospects:'Prospects', feedback:'Feedback', aspectDone:'Done', aspectProgress:'In progress', missing:'Missing', notApplicable:'Not applicable', previousWeek:'last week: {value}', check:'To check', yes:'Yes', no:'No', next:'Next up', createCard:'Create card: {title}', cardCreated:'Card created · ',
      replySent:'Reply sent, the card is moving again.', waitingReply:'Waiting on you', cancel:'Cancel', restartRequired:'This section will appear after Hermes restarts.', readFailed:'Could not load.', oneAtATime:'ONE AT A TIME', waitingOnYou:'Waiting on you ', seeOne:'One at a time', seeAll:'See all', noneWaiting:'Nothing is waiting on you.', previous:'← Previous', nextCard:'Next →',
      versionAvailable:'Version {deployed} available (this page: {current}).', macTerminal:'In a Mac terminal:', commandCopied:'Command copied', copyCommand:'Copy command', thenReload:'then Cmd+R.', reloadPage:'Reload the page.', unmeasured:'not measured', figures:'Its figures', departures:'Departure board', lastSeven:'Last 7 days · compared with the previous 7', legend:' · – – : not measured', refresh:'Refresh', product:'Product', setAside:'set aside', nothingMeasured:'nothing measured', beforeUnmeasured:'before: not measured', before:' before'
    },
    fr: {
      plannedModel:'Modèle prévu', modelsUsed:'Modèles utilisés', modelsByRun:'Par passage', modelTurnOne:'{count} tour', modelTurnOther:'{count} tours', modelEffort:'effort {effort}', modelNotMeasured:'Modèle non mesuré', modelReadFailed:'Lecture des modèles impossible',
      indTrend:'Évolution', indTrendDays:'{days} derniers jours', indTrendToday:'aujourd’hui, en cours', indTrendFew:'Pas encore assez de jours mesurés : {labels}.', indTrendUsage:'Les tokens sont comptés le jour où leur usage est apparu.',
      rackUpdating:'mise à jour…', indBrushOne:'{count} jour', indBrushOther:'{count} jours',
      queueDetails:'Détails de la file',
      queueUnassignedWarning:'Aucun profil assigné à cette carte prête',
      indTitle:'Indicateurs', indEyebrow:'L’AUTONOMIE', indMissedOne:'{count} objectif manqué', indMissedOther:'{count} objectifs manqués', indMissed:'manqué', indDelivery:'Livraison', indAutonomy:'Autonomie', indFlow:'Flux', indGoals:'Objectifs', indWithout:'Livrées sans toi', indRequests:'Demandes sans intervention', indParallel:'Parallélisme moyen', indTokens:'Tokens par carte livrée', indDelivered:'Cartes livrées', indApprovals:'Validations manuelles', indCorrection:'Taux de correction', indBlocked:'Bloqué sans autre travail', indRelaunch:'Délai de relance médian', indCost:'Coût par carte terminée', indOf:'{n} sur {total} cartes', indCompleted:'{completed} terminées, questions comprises · {abandoned} abandonnées', indTasks:'chats et tâches planifiées compris', indPrice:'équivalent au tarif API', indRequestCount:'Demandes', indRequestOne:'{count} demande', indRequestOther:'{count} demandes', indFollowOne:'{count} message de suivi', indFollowOther:'{count} messages de suivi', indWaitOne:'{count} attente de toi', indWaitOther:'{count} attentes de toi', indRelaunchOne:'{count} relance', indRelaunchOther:'{count} relances', indUnanswered:'{count} sans réponse', indDenied:'{count} de refus', indSince:'mesuré depuis le {date}', indComputed:'calculé à {time}', indUpdating:'mise à jour en cours', indBefore:'avant : {value}', indGoal:'objectif {op} {value}', indProject:'Projet', indCards:'Cartes', indCard:'Carte', indResult:'Résultat', indWhen:'Quand', indRuns:'Essais', indAgentTime:'Temps agent', indTokenLabel:'Tokens', indCostLabel:'Coût', indDeliveredResult:'Livrée', indQuestion:'Question', indAbandoned:'Abandonnée', indShowAll:'Tout voir ({count})', indShowLatest:'Voir les {count} dernières', indRepeated:'Validations que tu répètes', indNoRepeated:'Aucune validation répétée.', indRule:'Règle', indChoice:'Choix', indTimes:'Fois', indLast:'Dernière', indIndicator:'Indicateur', indPeriod:'Période', indPrevious:'Avant', indGoalLabel:'Objectif', indStatus:'État', indReached:'Atteint', indImprove:'À améliorer', indNotMeasured:'Non mesuré', indGoalConfig:'Les objectifs sont définis dans pilotage.yaml, section goals.', indErrors:'Une partie des données n’a pas pu être lue : {errors}.', indHowDelivery:'Une carte livrée est une carte terminée qui n’est pas une question pour toi.|Sans toi : la carte ne t’a jamais attendu et ne porte aucun commentaire de toi.|Tokens par carte : tous les tokens de la période, chats et tâches planifiées compris, divisés par les cartes livrées.|Coût : ce que les essais de la carte coûteraient au tarif API, abonnements compris, en moyenne sur toutes les cartes terminées, questions comprises.', indHowAutonomy:'Une demande est sans intervention quand l’agent ne t’a posé aucune question ni demandé de validation.|Une validation restée sans réponse jusqu’à son expiration ne compte pas comme une validation.|Taux de correction : la part de tes messages de suivi qui corrigent l’agent (« non », « il manque », « erreur »…).|Seuls la date, la règle et ton choix sont enregistrés, jamais la commande.', indHowFlow:'Parallélisme : le nombre moyen d’agents au travail, sur le temps où au moins un travaille.|Bloqué : une question ou une validation est ouverte alors qu’aucun agent ne travaille.|Délai de relance : le temps entre la fin d’une réponse et ton message suivant sur le même sujet, jusqu’à quatre heures.', indHowGoals:'Un objectif est atteint ou manqué sur la période choisie ; la période d’avant a la même durée.', indRequestsShort:'Sans intervention', indFailed:'Les indicateurs n’ont pas pu être calculés.', indErrorSessions:'sessions', indErrorBoards:'tableaux', indErrorEvents:'questions et validations', indErrorPricing:'tarifs',
      metricsErrorLabel:'Erreur des chiffres de rythme', indicatorErrorLabel:'Erreur des indicateurs', metricsStale:'Les derniers chiffres obtenus sont affichés et peuvent être périmés.',
      replyHeld:'Envoi de ta réponse dans {count} s', replyHeldSpoken:'Ta réponse part dans quelques secondes. Tu peux annuler.', replySending:'Envoi de ta réponse en cours…', replyFailed:'Réponse non envoyée', replyKept:'Ton texte est gardé.', openCard:'Ouvrir la carte', undoAction:'Annuler',
      readTitle:'Lecture impossible', readRetry:'Réessayer', goalReading:'Lecture de l’objectif…', goalReadFailed:'L’objectif de ce projet n’a pas pu être lu.', networkReadFailed:'Lecture impossible. Vérifie la connexion.', metricsReadFailed:'Les chiffres n’ont pas pu être lus.', configReadFailed:'Les réglages n’ont pas pu être lus.', communicationsReadFailed:'Le nombre de communications n’a pas pu être lu.',
      sheetLatest:'Dernier point', sheetNoNews:"Pas encore de nouvelles de l'agent.", sheetWaiting:'En attente de ta réponse', sheetAnswered:'Tu as répondu', sheetWorking:'Un agent y travaille', sheetDone:'Terminé', sheetReplied:'Ta réponse, {date} : {body}',
      sheetSave:'Enregistrer', sheetLoading:'Chargement…', sheetEdit:'Modifier la description', sheetResult:'Résultat', sheetComment:'Commenter', sheetCommentPlaceholder:'Ajouter un commentaire…', sheetRequeue:'Note et relance', sheetLocked:'Ce statut est géré par le répartiteur.', sheetCopyId:'Copier l’identifiant', sheetCopyTitle:'Copier le titre', sheetArchive:'Archiver', sheetProfileDefault:'Par défaut du profil', sheetUnassigned:'Non affectée', sheetPriority:'Priorité', sheetBlockReason:'Motif du blocage', sheetRecurrences:'Blocages répétés', sheetFailures:'Échecs consécutifs', sheetWorkspace:'Espace de travail', sheetBlockedBy:'Bloquée par', sheetBlocks:'Bloque', sheetCreatedBy:'Créée par', sheetWorker:'PID de l’agent', sheetAttach:'Joindre un fichier',
      logoChoose:'Image du projet : choisir ou modifier', logoChange:'Changer l’image', logoRemove:'Retirer l’image', logoChanged:'Image modifiée', logoRemoved:'Image retirée', logoUndo:'Annuler', logoType:'Choisis une image PNG, JPEG, GIF, WebP ou SVG.',
      attachImage:'Joindre une image', removeImage:'Retirer l’image', moreActions:'Plus d’actions', imageType:'Choisis une image PNG, JPEG, GIF ou WebP.', imageSize:'Une image ne peut pas dépasser 10 Mo.', imageCount:'4 images maximum.', imageRead:'Impossible de lire l’image.',
      searchButton:'Rechercher', searchLabel:'Recherche rapide', searchPlaceholder:'Projet ou titre de carte', searchEmpty:'Rien trouvé.',
      searchHint:'Quelques lettres d’un projet ou d’une carte', searchProject:'Projet', searchAction:'Action', searchNewThread:'Nouveau thread · {project}',
      searchNewCard:'Nouvelle carte · {project}', searchKeys:'↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer', paletteCommand:'Pilotage : rechercher un projet ou une carte', searchTitle:'Rechercher un projet ou une carte ({keys})',
      slotsFixed:'Postes : {count}', slotsAutoNow:'Postes : {count} · Auto', slotsBlocked:'Postes : bloqués', slotsUnknown:'Postes', slotsTitle:'Nombre de postes', slotsModeFixed:'Fixe', slotsModeAuto:'Auto', slotsModeBlocked:'Bloqué', slotsFixedHelp:'Toujours le même nombre de cartes en même temps.', slotsAutoHelp:'Le nombre suit la charge de la machine.', slotsBlockedHelp:'Rien de nouveau ne démarre, les cartes en cours finissent.', slotsCount:'Nombre de postes', slotsMinus:'{label} : moins', slotsPlus:'{label} : plus', slotsRange:'De {min} à {max}.', slotsMin:'Minimum', slotsMax:'Maximum', slotsAutoNone:'Auto demande un plugin qui mesure la charge (queue.controller dans pilotage.yaml).', slotsAutoMissing:'Auto est indisponible : le plugin « {name} » ne répond pas.', slotsReading:'Maintenant : charge {load}, mémoire de secours {swap}, relevé à {time}.', slotsPercent:'{value}\u00a0%', slotsNotMeasured:'non mesuré', slotsUnread:'Charge illisible : le nombre reste à {count}.', slotsBusyMin:'Machine très chargée : déjà au minimum.', slotsBusy:'Machine très chargée : des postes ferment, jusqu’à {min}.', slotsCalmMax:'Machine calme : tous les postes sont ouverts.', slotsCalmUp:'Machine calme : des postes rouvrent, jusqu’à {max}.', slotsSteady:'Charge normale : rien à changer.', slotsRules:'Quand fermer et rouvrir des postes', slotsRulesNow:'Fermer : {drop} dès {high}\u00a0% de charge. Rouvrir : {rise} après {calm} min de calme.', slotsClose:'Fermer des postes', slotsReopen:'Rouvrir des postes', slotsHigh:'Charge au-dessus de', slotsSwap:'Mémoire de secours au-dessus de', slotsDrop:'Postes fermés à la fois', slotsLow:'Charge en dessous de', slotsCalm:'Calme pendant', slotsRise:'Postes rouverts à la fois', slotsMinutes:'min', slotsRulesHelp:'100\u00a0% de charge : tous les processeurs sont occupés. Mémoire de secours : ce qui déborde sur le disque quand la mémoire est pleine.', slotsIdle:'Chaque changement s’applique tout de suite. Les cartes en cours ne sont jamais arrêtées.', slotsSending:'Application…', slotsSetFixedOne:'{count} poste, d’ici {seconds} s.', slotsSetFixedOther:'{count} postes, d’ici {seconds} s.', slotsSetAuto:'Auto, de {min} à {max} postes.', slotsRuleSet:'Règle d’Auto modifiée.', slotsResumed:'Les cartes repartent d’ici {seconds} s.', slotsBack:'Réglage d’avant remis.', slotsErrChanged:'Le réglage a été changé ailleurs : voici celui en place.', slotsErrRestarting:'Le redémarrage est déjà parti. Attends qu’il se termine.', slotsErrInvalid:'Ce réglage est refusé. Vérifie les valeurs.', slotsErrFailed:'Hermes a refusé le changement. Rien n’a changé.', slotsReadFailed:'Le réglage des postes n’a pas pu être lu.', slotsReconnect:'{target} redémarre. Cette page se reconnecte toute seule.', slotsBlockedSince:'Postes bloqués depuis {time}', slotsBlockedBare:'Postes bloqués', slotsLeftZero:'Aucune carte ne tourne.', slotsLeftOne:'{count} carte finit.', slotsLeftOther:'{count} cartes finissent.', slotsLeftUnknown:'Cartes en cours : non mesuré.', slotsNothingNew:'Rien de nouveau ne démarre tant que tu ne reprends pas.', slotsWillResume:'{target} redémarre dès que plus rien ne tourne, puis les cartes repartent.', slotsWillStay:'{target} redémarre d’ici deux minutes. Les postes restent bloqués ensuite.', slotsWillStayLater:'{target} redémarre dès que plus rien ne tourne. Les postes restent bloqués ensuite.', slotsRestoring:'Le réglage d’avant n’est pas encore remis. Un nouvel essai est en cours.', slotsNoRestart:'{target} n’a pas redémarré. Les postes restent bloqués.', slotsRestartedAt:'Redémarré à {time}.', slotsAskRestart:'Redémarrer…', slotsRetry:'Réessayer…', slotsKeepRunning:'Ne plus redémarrer', slotsRestartNow:'Redémarrer maintenant ?', slotsRestartLater:'Redémarrer quand les cartes auront fini ?', slotsChats:'Les discussions en cours seront coupées : le redémarrage ne les attend pas.', slotsTarget:'Quoi redémarrer', slotsTargetHermes:'Hermes', slotsTargetVm:'Toute la machine', slotsThenResume:'Relancer les cartes ensuite', slotsRestartHermes:'Redémarrer Hermes', slotsRestartVm:'Redémarrer la machine', slotsResumeFixed:'Reprendre ({count} postes)', slotsResumeAuto:'Reprendre (Auto)', slotsResume:'Reprendre', deskCloses:'ferme après cette carte', desksCloseOne:'{count} poste ferme après sa carte', desksCloseOther:'{count} postes ferment après leur carte', desksClosedOne:'{count} poste fermé', desksClosedOther:'{count} postes fermés', queueBlocked:'{agents} · bloqué · {queued}', rackReviewOne:'en revue', rackReviewOther:'en revue',
      forgeFailed:'La Forge n’a pas pu se charger : la vue habituelle reste affichée.', houseEnlarge:'Agrandir', houseReduce:'Réduire', houseLabelReady:'Prêtes · {count}', houseLabelScheduled:'Planifiées · {count}', houseLabelWork:'Au travail · {count}/{max}', houseLabelWorkOpen:'Au travail · {count}', houseLabelMine:'À toi · {count}', houseLabelBlocked:'Autres bloquées · {count}', houseLabelExit:'Sortie', houseMore:'{count} de plus, agrandis pour les voir', houseLater:'{count} autres planifiées plus tard', houseDo_write:'écrit', houseDo_run:'lance une commande', houseDo_read:'lit', houseDo_browse:'cherche sur le web', houseDo_delegate:'a délégué', houseDo_think:'réfléchit', houseDo_idle:'silencieux depuis un moment', houseStale:'sans nouvelles', houseMine:'à toi', houseMineSince:'à toi depuis {time}', houseBlocked:'bloquée', houseBlockedSince:'bloquée depuis {time}', houseScheduled:'planifiée', houseUntil:'prévue {date}', houseReady:'prête : {reason}', houseReadyBare:'prête', housePerProfile:'Chaque profil est limité à {cap} cartes à la fois : les {max} postes ne se remplissent qu’avec plusieurs profils.', houseAdvised:'Hermes conseille {count} postes au plus pour la mémoire de cette machine.',
      queueUnknownLimit:'{agents} · limite globale inconnue · {queued}', queueTitle:'File', queueField:'{label} : ', queueSince:'depuis {time}', queueHeadline:'{agents} sur {max} · {queued}', queueFull:'{agents} sur {max} : limite atteinte · {queued}', queueAgentsOne:'{running} agent au travail', queueAgentsOther:'{running} agents au travail', queueQueuedZero:'aucune carte en file', queueQueuedOne:'{ready} carte en file', queueQueuedOther:'{ready} cartes en file', queueReady:'Prêtes sans agent', queueStale:'Sans nouvelles depuis {hours}\u00a0h', queueSeen:'dernier signe il y a {hours}\u00a0h', queueQuota:'En attente de quota', queueEmpty:'Aucune carte en file.', queueOther:'autre fournisseur : {alias}', queueAssignee:'Profil', queueCreated:'Créée', queueStarted:'Démarrée', queueHeartbeat:'Dernier signe', queueParents:'Cartes parentes', queueFailure:'Dernier échec', queueBody:'Description', queueComments:'Derniers commentaires', queueKanban:'Ouvrir le Kanban', sheetOpen:'Ouvrir la fiche « {title} »', sheetComments:'Commentaires', sheetNoComments:'Aucun commentaire.', sheetAttachments:'Pièces jointes', sheetHistory:'Historique', sheetCompleted:'Terminée', sheetDownload:'Télécharger {name}', sheetDownloadAll:'Tout télécharger', sheetPreparing:'Préparation…', sheetDownloadAllTitle:'Télécharger les {count} pièces jointes (zip)', sheetZoomClose:'Fermer l’image', sheetZoomIn:'Zoomer', sheetZoomOut:'Dézoomer', sheetZoomFit:'Ajuster à l’écran',                 pluginDescription:"Ça en est où ? Produits publics, ce qui est à toi, les projets et leur frise.",
      listEmpty:"Rien ici.", listNoProject:"Des cartes sans projet.", listSteward:"{who} les rattache.", listIdeas:"Des idées restées sans suite. Reprendre, mettre de côté ou abandonner.", listUntil:"jusqu’au {date}", listWaitingOne:"{count} question en attente", listWaitingOther:"{count} questions en attente", countWaiting:"à toi", countDeliveredOne:"livrée aujourd’hui", countDeliveredOther:"livrées aujourd’hui", countSort:"à trier",
      offSite:"Pas de site branché", offAdmin:"Pas d’admin déclarée", offAnalytics:"Pas d’analytics branché", offLogs:"Pas de logs déclarés", offDatabase:"Pas de base déclarée", offUsers:"Pas de page utilisateurs déclarée", offRepo:"Pas de dépôt distant", linkDatabase:"Base de données", linkUsers:"Utilisateurs", linkRepo:"Dépôt", statusWaiting:"À toi", statusProgress:"Avance", statusNone:"Rien de prévu", projectNothing:"Rien.", newThread:"Nouveau thread", newThreadTitle:"Nouvelle session Hermes dans {folder}", newThreadFailed:"Impossible d'ouvrir une session : {error}", goal:"Objectif", goalUndefined:"Objectif à définir", recentThreads:"Threads récents", noThreads:"Aucun thread dans ce projet pour l’instant.", threadsFailed:"Threads indisponibles : {error}", threadUntitled:"Thread sans titre", newCard:"Nouvelle carte", cardTitle:"Titre", cardText:"Texte (facultatif)", cardCreate:"Créer la carte", cardCreating:"Création…", cardCreated:"Carte créée :", projectCardCreated:"Carte créée en triage sur {board}. Rien n’est assigné ni lancé.", cancel2:"Annuler", comTodoOne:"1 post à valider", comTodoOther:"{count} posts à valider", projectWaitingHere:"À toi sur ce projet ", projectNoWaiting:"Rien n’attend de toi sur ce projet.", projectWork:"Le travail", projectOthers:"Attend quelqu’un d’autre", projectCheckpoints:"Les points de contrôle", projectCheckpointsAria:"Points de contrôle", figuresHow:"Comment c’est calculé", figuresEmpty:"Rien de mesuré pour l’instant.", figuresEmptyMany:"Rien de mesuré sur {count} produits.", projectRetry:"Réessayer", projectTimeline:"La frise", projectPark:"Mettre ce projet de côté", projectParkHelp:"Il quitte les Dernières nouvelles ; ses questions restent dans « À toi ».", projectUnavailable:"{label} indisponible : {reason}", projectMissingSentinel:"Pas encore renseigné",
      overviewNext:"Choisir une carte", overviewNews:"Dernières nouvelles", overviewHistory:"Voir l’historique",
      metricDaysValue:"{value} j", metricDeliveries:"Livraisons", metricPerDay:"{value} / jour", metricPerDayShort:"{value} / j", metricDeliveredIn:"{count} en {days} j", metricDeliveredOne:"carte livrée", metricDeliveredOther:"cartes livrées", metricCardOne:"carte", metricCardOther:"cartes", metricLeadTime:"De l’idée à la livraison", metricLeadTimeSub:"médiane, de la carte créée à la carte livrée", metricWaiting:"Attente de toi", metricWaitingSubOne:"médiane, sur {count} répondue", metricWaitingSubOther:"médiane, sur {count} répondues", metricQuestionOne:"question", metricQuestionOther:"questions", metricRetry:"Taux de reprise", metricRetriesOne:"{reprises} essai sur {essais} à reprendre", metricRetriesOther:"{reprises} essais sur {essais} à reprendre", metricNoRetries:"aucun essai répondu", metricOutOf:"{reprises} sur {essais}", metricAria:"Livraisons, délais, attente et reprises", metricPace:"LE RYTHME", metricOver:"sur ", metricPeriod:"Période des quatre chiffres", metricCurves:"courbes sur 14 j", metricByProject:"{label} par projet", metricEmpty:"Rien sur cette période.",
      historyWidth:"Largeur du panneau", historyBack:"Retour", history:"Historique", historyProjects:"Tous les projets", historyEmpty:"Aucune livraison sur cette période.", historyPrevious:"Jour précédent", historyNext:"Jour suivant", historySearch:"Rechercher un projet", historyClear:"Effacer les projets", historyMany:"{count} projets", definitionMissing:"Définition absente du pilotage.json du produit", figureSource:"Source : {source} · 7 derniers jours comparés aux 7 précédents · lu à {time}", usageSource:"Source : {source}",
      timelineEmpty:"Rien de livré hier ni aujourd’hui.", deliveriesOne:"{count} livraison", deliveriesOther:"{count} livraisons",
      comPlanned:"Communications prévues", comSynchronize:"Synchroniser", comNotSynced:"Pas encore relu dans Buffer", comSyncFailed:"Synchronisation impossible.", comEmpty:"Aucune communication prévue.", comFirst:"Déjà en premier", comLast:"Déjà en dernier", comApprovedShort:"Validé · part 7 j avant", comNoDate:"sans date", comRemove:"Retirer", comSyncLater:"Synchronisation impossible à lancer maintenant. Les changements en attente seront appliqués à la prochaine vérification horaire.", comSyncContinues:"La synchro continue en arrière-plan.", comSyncAt:"Synchro terminée à {time}", comCheckedAt:"Relu dans Buffer à {time}", comTodoOne:"{count} à valider", comTodoOther:"{count} à valider", comReviewCount:"À valider ({count})", comMoveBefore:"Passer avant « {hook} »", comMoveAfter:"Passer après « {hook} »", comRead:"Lire « {hook} »", comRemoveConfirm:"Retirer ce post de {channel} ? Il redevient un brouillon dans Buffer, rien n’est supprimé.",
      comScheduled:"Programmé", comApprovedFull:"Validé · part 7 j avant sa date", comReview:"À valider", comImage:"Visuel du post", comText:"Texte du post", comSync:"Synchro Buffer…", comEdited:"Corrigé dans Buffer. ", comValidated:"Validé : Buffer le programmera 7 jours avant sa date.", comSave:"Enregistrer dans Buffer", comSaveApprove:"Enregistrer et valider", comApprove:"Valider", comCharactersOne:"{count} caractère", comCharactersOther:"{count} caractères", comDiscard:"Écarter", comDiscardAsk:"Écarter ce post ?", comRestore:"Remettre", comDiscardedCount:"Écartés ({count})", comDiscardedShort:"Écarté", comDiscardHelp:"Sort de « À valider » ; le brouillon reste dans Buffer.",
      rackRunningOne:'en cours', rackRunningOther:'en cours', rackReadyOne:'prête', rackReadyOther:'prêtes', rackBlockedOne:'bloquée', rackBlockedOther:'bloquées', rackDoneOne:'livrée', rackDoneOther:'livrées', rackInDays:' en {days} j', rackDelivered:'livré {time}', rackNoDelivery:'aucune livraison', rackQuestionOne:'1 question pour toi', rackQuestionOther:'{count} questions pour toi', rackSort:'À trier', rackUnassigned:'Hors projet', rackParked:'De côté', rackProjects:'Projets', forgeAll:'Montrer tous les projets', rackAsOf:'situation à {time}', configWarnings:'pilotage.yaml ignoré :', rackOverview:'Vue d’ensemble', rackNews:'Tableau des départs · Dernières nouvelles →', rackDeliveredIn:'livrées en', rackPeriod:'Période comptée pour les cartes livrées', rackDays:'{days} j', rackWaiting:'À toi', rackInProgress:'En cours', rackRecent:'Livré récemment', rackGrounded:'Au sol',
      visitToday:'Depuis ta visite d’aujourd’hui {time}', visitYesterday:'Depuis ta visite d’hier {time}', visitDay:'Depuis ta visite du {date}, {time}', visitDoneOne:'{count} livrée', visitDoneOther:'{count} livrées', visitMeOne:'{count} en attente de toi', visitMeOther:'{count} en attente de toi', visitBlockedOne:'{count} bloquée', visitBlockedOther:'{count} bloquées', visitNewOne:'{count} nouvelle', visitNewOther:'{count} nouvelles', visitSeen:'Tout marquer comme vu', visitPill:'{parts} depuis ta visite', visitOnly:'Seulement ce qui a changé', visitNothing:'Rien n’a changé depuis ta visite.',
      todayAt:'aujourd’hui, {time}', yesterday:'hier', today:'Aujourd’hui', Yesterday:'Hier', timeSeparator:' h ',
      copy:'Copier « {value} »', copied:'Copié', copyFailed:'Copie impossible', copyCard:'Copier {ref} (à coller dans le Kanban)',
      running:'En cours', ready:'Prête', todo:'À faire', review:'En revue', blocked:'Bloquée', triage:'À trier', scheduled:'Reportée', done:'Terminée',
      doneMessage:'C’est fait.', parkMenu:'Mettre de côté ▾', month1:'1 mois', month3:'3 mois', never:'Jamais', undated:'Sans date', resume:'Reprendre', abandon:'Abandonner', restart:'Relancer', reassign:'Réaffecter', park:'Mettre de côté', since:'depuis {time}',
      replyPlaceholder:'Ta réponse, elle repart avec la carte', abandonPlaceholder:'Pourquoi abandonner ?', sendUnblock:'Envoyer et débloquer', replyOk:'Répondre OK et débloquer', confirmAbandon:'Confirmer l’abandon', chooseProfile:'Choisir un profil',
      request:'Une demande', requestQuestion:'Une demande\u00a0?', requestOpen:'Une demande ?', close:'Fermer', cancel:'Annuler', requestSent:'Demande envoyée.', requestFollowup:'Si une précision est nécessaire, la question arrivera dans « À toi ».', cardPrefix:'Carte ', another:'Une autre', requestPlaceholder:'Ce que tu veux voir changer, avec tes mots', project:'Projet', noProject:'Sans projet', sending:'Envoi…', send:'Envoyer',
      searchProjects:'Rechercher un projet',
      visits:'Visites', actions:'Usages', signups:'Inscrits', prospects:'Prospects', feedback:'Retours', aspectDone:'Fait', aspectProgress:'En cours', missing:'Manque', notApplicable:'Sans objet', previousWeek:'sem. passée : {value}', check:'À vérifier', yes:'Oui', no:'Non', next:'Ensuite', createCard:'Créer la carte : {title}', cardCreated:'Carte créée · ',
      replySent:'Réponse envoyée, la carte repart.', waitingReply:'À toi', cancel:'Annuler', restartRequired:'Cette partie s’affichera au prochain redémarrage de Hermes.', readFailed:'Lecture impossible.', oneAtATime:'UNE CHOSE À LA FOIS', waitingOnYou:'À toi ', seeOne:'Une à la fois', seeAll:'Tout voir', noneWaiting:'Rien n’attend de toi.', previous:'← Précédente', nextCard:'Suivante →',
      versionAvailable:'Version {deployed} disponible (cette page : {current}).', macTerminal:'Dans un terminal du Mac :', commandCopied:'Commande copiée', copyCommand:'Copier la commande', thenReload:'puis Cmd+R.', reloadPage:'Recharge la page.', unmeasured:'non mesuré', figures:'Ses chiffres', departures:'Tableau des départs', lastSeven:'7 derniers jours · comparés aux 7 précédents', legend:' · – – : non mesuré', refresh:'Actualiser', product:'Produit', setAside:'de côté', nothingMeasured:'rien de mesuré', beforeUnmeasured:'avant : non mesuré', before:' avant'
    }
  };
  function t(key, params = {}) {
    const value = I18N[config.language][key] ?? I18N.en[key] ?? key;
    return value.replace(/\{(\w+)\}/g, (match, name) => Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match);
  }
  const plural = n => (config.language === 'fr' ? n > 1 : n !== 1) ? 'Other' : 'One';
  const typo = s => config.language === 'fr' ? String(s == null ? '' : s).replace(/\s*([:;?!€%\u00bb])/g, '\u00a0$1') : String(s == null ? '' : s);
  const text = s => typo(s);
  const fmt = (date, options) => new Intl.DateTimeFormat(config.language === 'fr' ? 'fr-FR' : 'en-GB', Object.assign({timeZone:config.timezone}, options)).format(date);
  const dayKey = date => new Intl.DateTimeFormat('en-CA', {timeZone:config.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  function dayDistance(date) {
    const today = Date.parse(dayKey(new Date()) + 'T00:00:00Z');
    return Math.round((today - Date.parse(dayKey(date) + 'T00:00:00Z')) / 86400000);
  }
  const formatTime = date => fmt(date, {hour:'numeric',minute:'2-digit'}).replace(':', t('timeSeparator'));
  function when(ts) {
    if (!ts) return '';
    const date = new Date(ts * 1000), diff = dayDistance(date);
    if (diff === 0) return t('todayAt',{time:formatTime(date)});
    if (diff === 1) return t('yesterday');
    return fmt(date, {weekday:'long',day:'numeric',month:'short'});
  }
  function dayLabel(day) {
    const date = new Date(day + 'T12:00:00Z'), diff = dayDistance(date);
    return [diff === 0 ? t('today') : diff === 1 ? t('Yesterday') : fmt(date,{weekday:'long'}), fmt(date,{day:'numeric',month:'short'})];
  }
  // Card reference shown on the page: t_xxxx and board name.
  let boardNames = {};
  const ref = (board, id) => id + ' · ' + (boardNames[board] || board);
  // The client's Kanban has no deep link to a card: a click on the card number copies it,
  // to paste in the Kanban's search. The host's OS door (ctx.os) first, then the browser clipboard,
  // then a selection copy (plain http pages have no navigator.clipboard).
  async function copyText(value) {
    try { if (os && typeof os.writeClipboard === 'function' && await os.writeClipboard(value) !== false) return true; } catch (e) {}
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(value); return true; } } catch (e) {}
    const area = document.createElement('textarea');
    area.value = value; area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(area); area.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    area.remove();
    return ok;
  }
  function CopyButton({value, label, done, cls, title}) {
    const [state,setState] = useState(''), timer = useRef(null);
    useEffect(() => () => clearTimeout(timer.current), []);
    async function run(e) {
      e.preventDefault(); e.stopPropagation();
      const ok = await copyText(value);
      setState(ok ? 'ok' : 'ko'); clearTimeout(timer.current);
      timer.current = setTimeout(() => setState(''), 2000);
    }
    return h('button',{type:'button',className:cls + (state ? ' copied' : ''),title:title || t('copy',{value}),'aria-label':title || t('copy',{value}),onClick:run},
      icon(state === 'ok' ? 'check' : 'copy'), h('span',{'aria-live':'polite'},state === 'ok' ? (done || t('copied')) : state === 'ko' ? t('copyFailed') : label || value));
  }
  // The card number, top right of a card: tells which ticket it is; a click copies it.
  const cardId = (board, id) => h(CopyButton,{value:id,cls:'card-id',title:t('copyCard',{ref:ref(board,id)})});
  // Web addresses in card texts are links (README « Links »). Trailing punctuation stays text, unless it closes
  // a parenthesis the address opened. The click opens the address only: Body sends it out of Hermes
  // (openOutside), and stopping it here keeps a surrounding card title from opening the sheet too.
  // (The regex also permits the isolated card-text renderer to run without a URL global.)
  const webUrl = u => { try { if (typeof u !== 'string' || /[\s\x00-\x1f\x7f\\]/.test(u) || !/^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(u)) return null; if (typeof URL === 'undefined') return u; const x = new URL(u); return (x.protocol === 'http:' || x.protocol === 'https:') && !x.username && !x.password ? u : null; } catch (e) { return null; } };
  const LINK = /(https?:\/\/[^\s<>"'`«»]+)/;
  const countOf = (s, c) => s.split(c).length - 1;
  function linked(value, plain, prefix) {
    const out = [], show = plain || text;
    String(value == null ? '' : value).split(LINK).forEach((part, i) => {
      if (i % 2 === 0) { if (part) out.push(show(part)); return; }
      let url = part, tail = '';
      while (/[.,;:!?)\]]$/.test(url) && !(url.endsWith(')') && countOf(url, '(') >= countOf(url, ')'))) { tail = url.slice(-1) + tail; url = url.slice(0, -1); }
      out.push(webUrl(url) ? h('a',{key:(prefix || '') + 'u' + i,className:'inline-link',href:url,target:'_blank',rel:'noopener noreferrer',onClick:e => e.stopPropagation()},url) : show(url));
      if (tail) out.push(show(tail));
    });
    return out;
  }
  // A popup's backdrop closes it only when the press started on the backdrop too: a text selection dragged
  // out of the panel ends with a click on the backdrop, and must not close what is being copied.
  let pressedBackdrop = null;
  const backdrop = close => ({
    onPointerDown:e => { pressedBackdrop = e.target; },
    onClick:e => { const pressed = pressedBackdrop === e.currentTarget; pressedBackdrop = null; if (pressed && e.target === e.currentTarget) close(e); }});
  // A card title opens its sheet (CardSheet) wherever it appears; Body registers the opener. A title holding an
  // address is a button-like span, so its link stays a real link (a link cannot sit inside a button).
  let cardOpener = null;
  const cardLink = (item, label) => {
    if (!item.board || !item.task_id) return h('span',null,...linked(label));
    const open = () => cardOpener && cardOpener({board:item.board,task_id:item.task_id,title:label}), title = t('sheetOpen',{title:label});
    if (!LINK.test(String(label == null ? '' : label))) return h('button',{type:'button',className:'card-open',title,onClick:open},text(label));
    return h('span',{className:'card-open',role:'button',tabIndex:0,title,onClick:open,
      onKeyDown:e => { if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); open(); }},...linked(label));
  };
  // Project logo store
  const logoStore = new Map(Object.entries(snapshot.get('logos') || {})), logoListeners = new Set();
  let logoPending = null, logoRevision = 0;
  function projectInitials(name) {
    const words = String(name || '').split(/[\s\-_.]+/u).filter(Boolean);
    return (words.length > 1 ? Array.from(words[0])[0] + Array.from(words[1])[0] : Array.from(words[0] || '').slice(0,2).join('')).toUpperCase() || '?';
  }
  function logoNotify() { logoListeners.forEach(fn=>fn()); }
  function saveLogos() { logoRevision++; snapshot.set('logos',Object.fromEntries(logoStore)); logoNotify(); }
  function syncLogos(projects) {
    if (!Array.isArray(projects)) return Promise.resolve();
    let changed = false;
    for (const p of projects) if (!p.logo && logoStore.delete(p.slug)) changed = true;
    if (changed) saveLogos();
    if (!projects.some(p=>p.logo && logoStore.get(p.slug)?.v !== p.logo)) return Promise.resolve();
    if (!logoPending) {
      const revision = logoRevision;
      logoPending = SDK.fetchJSON(API+'logos').then(r=>{
        if (revision !== logoRevision) return;
        logoStore.clear(); Object.entries(r.logos || {}).forEach(([slug,value])=>logoStore.set(slug,value)); saveLogos();
      }).catch(()=>{}).finally(()=>{logoPending=null;});
    }
    return logoPending;
  }
  // End project logo store
  const logoPaths = new Map();
  function logoPattern(slug) {
    if (logoPaths.has(slug)) return logoPaths.get(slug);
    let hash = 2166136261;
    for (const c of Array.from(slug || '')) hash = Math.imul(hash ^ c.codePointAt(0),16777619) >>> 0;
    const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5], direction = hash % 4;
    let d = '';
    for (let y=0;y<16;y++) for (let x=0;x<16;x++) {
      const level = [15-x,x,15-y,y][direction];
      if (bayer[(y%4)*4+x%4] <= level) d += `M${x*2} ${y*2}h2v2h-2z`;
    }
    const value = {d, color:['var(--amber)','var(--ui-blue,var(--amber))','var(--ui-purple,var(--amber))','var(--ui-green,var(--amber))','var(--ui-yellow,var(--amber))'][hash % 5]};
    logoPaths.set(slug,value); return value;
  }
  function useLogo(slug) {
    const [,update] = useState(0);
    useEffect(()=>{const fn=()=>update(n=>n+1); logoListeners.add(fn); return ()=>logoListeners.delete(fn);},[]);
    return logoStore.get(slug);
  }
  function ProjectLogo({slug,name,size}) {
    const logo = useLogo(slug), pattern = logoPattern(slug);
    return h('span',{className:'project-logo','aria-hidden':true,style:{width:size,height:size}},logo
      ? h('img',{src:logo.src,alt:''})
      : h('svg',{viewBox:'0 0 32 32'},h('path',{d:pattern.d,fill:pattern.color}),h('text',{x:16,y:17,textAnchor:'middle',dominantBaseline:'central',className:'logo-initials'},projectInitials(name))));
  }
  // Model summaries are shared by all mounted card rows and refreshed only while visible.
  const modelCache = new Map(), modelPending = new Map(), modelFlights = new Set();
  let modelBatchTimer = null;
  const modelTurns = count => t(count === 1 ? 'modelTurnOne' : 'modelTurnOther',{count});
  function modelSummary({models = [],unmeasured = 0}) {
    const parts = models.map(m => m.model + ' · ' + modelTurns(m.turns) + (m.efforts && m.efforts.length ? ' (' + t('modelEffort',{effort:m.efforts.join(', ')}) + ')' : ''));
    if (parts.length && unmeasured) parts.push(t('unmeasured') + ' · ' + modelTurns(unmeasured));
    return parts.join(', ') || t('modelNotMeasured');
  }
  function queueCardModels(board, taskId, notify, force = false) {
    const key = board + ':' + taskId, cached = modelCache.get(key);
    if (cached && !force && Date.now() - cached.at < 60000) { notify(cached); return; }
    if (!modelPending.has(key)) modelPending.set(key, new Set());
    modelPending.get(key).add(notify);
    if (!modelFlights.has(key) && modelBatchTimer === null) modelBatchTimer = setTimeout(flushCardModels,50);
  }
  function flushCardModels() {
    modelBatchTimer = null;
    const keys = [...modelPending.keys()].filter(k => !modelFlights.has(k)).slice(0,100);
    if (!keys.length) return;
    keys.forEach(k => modelFlights.add(k));
    SDK.fetchJSON(API + 'card-models?cards=' + encodeURIComponent(keys.join(','))).then(reply => {
      keys.forEach(key => modelCache.set(key,reply.cards[key] ? {value:reply.cards[key],at:Date.now()} : {error:true,at:Date.now()}));
    }).catch(() => keys.forEach(key => { const known = modelCache.get(key); modelCache.set(key,known && known.value ? {...known,at:Date.now()} : {error:true,at:Date.now()}); })).finally(() => {
      keys.forEach(key => { modelFlights.delete(key); const callbacks = modelPending.get(key); modelPending.delete(key); if (callbacks) callbacks.forEach(fn => fn(modelCache.get(key))); });
      if (modelPending.size && modelBatchTimer === null) modelBatchTimer = setTimeout(flushCardModels,50);
    });
    if ([...modelPending.keys()].some(k => !modelFlights.has(k))) modelBatchTimer = setTimeout(flushCardModels,50);
  }
  function CardModels({board,task_id}) {
    const [result,setResult] = useState(() => modelCache.get(board + ':' + task_id) || null), node = useRef(null);
    useEffect(() => {
      if (!board || !task_id) return;
      setResult(modelCache.get(board + ':' + task_id) || null);
      let mounted = true, visible = typeof IntersectionObserver === 'undefined';
      const update = value => { if (mounted) setResult(value); };
      const request = force => { if (visible && !document.hidden) queueCardModels(board,task_id,update,force); };
      const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) request(false); });
      if (observer && node.current) observer.observe(node.current); else request(false);
      const timer = setInterval(() => request(true),60000);
      const shown = () => request(false); document.addEventListener('visibilitychange',shown);
      return () => { mounted = false; if (observer) observer.disconnect(); clearInterval(timer); document.removeEventListener('visibilitychange',shown); };
    },[board,task_id]);
    if (!board || !task_id) return null;
    return h('span',{ref:node,className:'card-models' + (!result ? ' card-models-loading' : ''),role:!result ? 'status' : undefined,'aria-label':!result ? t('sheetLoading') : undefined},!result ? h('span',{className:'card-models-skeleton','aria-hidden':'true'}) : result.error ? t('modelReadFailed') : modelSummary(result.value));
  }
  const cardTitle = (item,label) => h('span',{className:'card-title-with-models'},cardLink(item,label),item.board && item.task_id && h(CardModels,{board:item.board,task_id:item.task_id}));
  // A status word always comes with its picto (same Lucide set as the checkpoints).
  const stateIcon = key => ICONS[key] ? icon(key, 'st st-' + key) : null;
  const CARD_STATUS = new Proxy({}, {get:(_, key) => ['running','ready','todo','review','blocked','triage','scheduled','done'].includes(key) ? t(key) : undefined});
  function button(label, fn, cls, disabled) {
    return h('button', {type:'button', className:cls || 'btn', onClick:fn, disabled:!!disabled}, text(label));
  }
  function Menu({label, children, disabled, ariaLabel, iconName, leading}) {
    const [open,setOpen] = useState(false);
    return h('div',{className:'menu'}, h('button',{type:'button',className:iconName ? 'composer-btn' : 'btn ghost',title:ariaLabel||undefined,onClick:()=>setOpen(!open),disabled:!!disabled,'aria-label':ariaLabel||undefined,'aria-expanded':open},iconName ? icon(iconName) : h('span',null,leading,text(label))), open && h('div',{className:'menu-list',onClick:()=>setOpen(false)},children));
  }
  // Drafts (3.12): what is being typed survives a page reload, a plugin update or an app restart.
  // One localStorage entry per field, written 300 ms after the last keystroke and when the page hides,
  // removed when the text is sent or emptied, dropped after DRAFT_DAYS. Images are not kept.
  const DRAFT = 'pilotage:draft:', DRAFT_DAYS = 14;
  function draftRead(key, initial = '') {
    if (!key) return initial;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT + key) || 'null');
      if (d && typeof d.v === 'string' && Date.now() - d.at < DRAFT_DAYS * 864e5) return d.v;
      if (d) localStorage.removeItem(DRAFT + key);
    } catch (_) {}
    return initial;
  }
  function draftWrite(key, value, initial = '') {
    if (!key) return;
    try { if (value.trim() && value !== initial) localStorage.setItem(DRAFT + key, JSON.stringify({v:value, at:Date.now()})); else localStorage.removeItem(DRAFT + key); } catch (_) {}
  }
  function draftSweep() {
    try { const keys = []; for (let n = 0; n < localStorage.length; n++) keys.push(localStorage.key(n)); keys.forEach(k => { if (k && k.startsWith(DRAFT)) draftRead(k.slice(DRAFT.length)); }); } catch (_) {}
  }
  // [value, setValue, clear]: like useState for a text field, kept under `key` until sent.
  // `initial` is the text the field starts from (a post's text); a value equal to it is no draft.
  function useDraft(key, initial = '') {
    const [state, setState] = useState(() => ({key, v:draftRead(key, initial)}));
    const latest = useRef(state), base = useRef(initial), timer = useRef(0);
    base.current = initial;
    const flush = useCallback(() => { clearTimeout(timer.current); timer.current = 0; draftWrite(latest.current.key, latest.current.v, base.current); }, []);
    let current = state;
    if (state.key !== key) { if (timer.current) flush(); current = latest.current = {key, v:draftRead(key, initial)}; setState(current); }
    useEffect(() => {
      const hide = () => { if (document.visibilityState === 'hidden' && timer.current) flush(); };
      const leave = () => { if (timer.current) flush(); };
      window.addEventListener('pagehide', leave); document.addEventListener('visibilitychange', hide);
      return () => { window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', hide); leave(); };
    }, [flush]);
    const set = useCallback(v => { latest.current = {key:latest.current.key, v}; setState(latest.current); clearTimeout(timer.current); timer.current = setTimeout(flush, 300); }, [flush]);
    const clear = useCallback(() => { clearTimeout(timer.current); timer.current = 0; latest.current = {key:latest.current.key, v:''}; setState(latest.current); draftWrite(latest.current.key, ''); }, []);
    return [current.v, set, clear];
  }
  const cardDraft = (kind, card) => kind + ':' + card.board + ':' + card.task_id;
  const keptImages = new Map();
  function useOutbox(reload) {
    const [entries,setEntries] = useState([]);
    const store = useRef([]), timers = useRef(new Map()), alive = useRef(true), reloadRef = useRef(reload), serial = useRef(0);
    reloadRef.current = reload;
    const update = fn => { store.current = fn(store.current); if (alive.current) setEntries(store.current); };
    const send = (id, leaving = false) => {
      const entry = store.current.find(e => e.id === id);
      if (!entry || entry.phase !== 'held') return;
      clearTimeout(timers.current.get(id)); timers.current.delete(id);
      const body = JSON.stringify({board:entry.item.board,task_id:entry.item.task_id,text:entry.text,images:entry.images});
      const keepalive = leaving && body.length < 20000;
      if (keepalive && entry.kind === 'text') draftWrite(entry.key,'');
      update(old => old.map(e => e.id === id ? {...e,phase:'sending'} : e));
      Promise.resolve(SDK.fetchJSON(API+'reply',{method:'POST',headers:{'Content-Type':'application/json'},body,...(keepalive ? {keepalive:true} : {})}))
        .then(() => {
          if (entry.kind === 'text') draftWrite(entry.key,'');
          keptImages.delete(entry.key);
          const sentAt = Date.now();
          update(old => old.map(e => e.id === id ? {...e,phase:'sent'} : e));
          if (!alive.current) return;
          Promise.resolve().then(() => reloadRef.current()).catch(()=>{}).then(() => {
            if (!alive.current) return;
            const timer = setTimeout(() => { timers.current.delete(id); update(old => old.filter(e => e.id !== id)); },Math.max(0,2500-(Date.now()-sentAt)));
            timers.current.set(id,timer);
          });
        }).catch(e => {
          if (keepalive && entry.kind === 'text') draftWrite(entry.key,entry.text);
          update(old => old.map(x => x.id === id ? {...x,phase:'failed',error:readError(e)} : x));
        });
    };
    const sendRef = useRef(send); sendRef.current = send;
    useEffect(() => {
      alive.current = true;
      const flush = () => store.current.filter(e => e.phase === 'held').forEach(e => sendRef.current(e.id,true));
      const hidden = () => { if (document.visibilityState === 'hidden') flush(); };
      window.addEventListener('pagehide',flush); document.addEventListener('visibilitychange',hidden);
      return () => { alive.current = false; window.removeEventListener('pagehide',flush); document.removeEventListener('visibilitychange',hidden); flush(); timers.current.forEach(clearTimeout); timers.current.clear(); };
    }, []);
    const hold = (item,text,images,kind) => {
      const key = cardDraft('reply',item);
      if (store.current.some(e => e.key === key && (e.phase === 'held' || e.phase === 'sending'))) return false;
      const entry = {id:++serial.current,key,item,text,images,kind,phase:'held',until:Date.now()+UNDO_MS,error:''};
      if (kind === 'text') draftWrite(key,text);
      if (images.length) keptImages.set(key,images);
      update(old => [...old.filter(e => e.key !== key),entry]);
      timers.current.set(entry.id,setTimeout(() => sendRef.current(entry.id),UNDO_MS));
      return 'held';
    };
    const cancel = id => { const entry = store.current.find(e => e.id === id); if (!entry || entry.phase !== 'held') return; clearTimeout(timers.current.get(id)); timers.current.delete(id); update(old => old.filter(e => e.id !== id)); };
    const dismiss = id => { const entry = store.current.find(e => e.id === id); if (entry && entry.phase === 'failed') update(old => old.filter(e => e.id !== id)); };
    return {entries,find:key => [...entries].reverse().find(e => e.key === key) || null,hold,cancel,dismiss};
  }
  function ReplyStatus({entry,outbox,onOpen}) {
    const [count,setCount] = useState(() => Math.max(0,Math.ceil((entry.until-Date.now())/1000)));
    const focus = useRef(null);
    useEffect(() => { if (focus.current) focus.current.focus(); }, []);
    useEffect(() => { if (entry.phase !== 'held') return; const tick = () => setCount(Math.max(0,Math.ceil((entry.until-Date.now())/1000))); tick(); const timer = setInterval(tick,1000); return () => clearInterval(timer); }, [entry.id,entry.phase,entry.until]);
    const label = entry.kind === 'ok' ? 'OK' : entry.kind === 'restart' ? t('restart') : entry.text.slice(0,60);
    const cancel = () => outbox.cancel(entry.id);
    return h('div',{className:'undo-toast',ref:onOpen ? undefined : focus,tabIndex:onOpen ? undefined : -1,onKeyDown:onOpen ? e=>{if(e.key==='Escape' && entry.phase==='held'){e.preventDefault();e.stopPropagation();cancel();}} : undefined},
      h('div',{className:'undo-copy'},
        entry.phase === 'held' ? h('div',null,h('span',{'aria-hidden':true},t('replyHeld',{count})),h('span',{className:'sr-only'},t('replyHeldSpoken')))
          : entry.phase === 'sending' ? h('div',null,t('replySending'))
          : entry.phase === 'sent' ? h('div',{className:'reply-sent'},stateIcon('done'),t('replySent'))
          : h('div',null,h('strong',null,t('replyFailed')),' · ',text(entry.error),entry.kind === 'text' && ' · ' + t('replyKept')),
        h('div',{className:'undo-title'},text(label),onOpen && ' · ',onOpen && text(entry.item.title || entry.item.question || ''))),
      entry.phase === 'held' && h('button',{type:'button',className:'btn',onClick:cancel},t('undoAction')),
      entry.phase === 'failed' && onOpen && h('button',{type:'button',className:'btn',onClick:()=>onOpen(entry.item)},t('openCard')),
      entry.phase === 'failed' && onOpen && h('button',{type:'button',className:'btn','aria-label':t('close'),onClick:()=>outbox.dismiss(entry.id)},'×'),
      entry.phase === 'held' && h('div',{className:'undo-progress','aria-hidden':true,style:{animationDuration:UNDO_MS+'ms',animationDelay:(-Math.max(0,UNDO_MS-(entry.until-Date.now())))+'ms'}}),
      entry.phase === 'sending' && h('div',{className:'undo-progress reply-progress-sending','aria-hidden':true}));
  }
  function Composer({onSend, busy, menu, placeholder, autoFocus, draft}) {
    const [value,setValue,clearValue] = useDraft(draft), pick = useImages(busy,draft), {images, reading} = pick;
    const area = useRef(null), sending = useRef(false);
    const grow = el => { if (!el) return; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight,192) + 'px'; };
    useEffect(() => { if (value) grow(area.current); }, []); // a restored draft opens at its height
    // Empty field, no image: the send button reads « OK » and one click answers « OK » (owner, 18/12).
    const empty = !value.trim() && !images.length;
    async function send(quick) {
      if (busy || reading || sending.current || (!quick && empty)) return;
      sending.current = true;
      try {
        const ok = await onSend(quick ? 'OK' : value, quick ? [] : pick.payload(), quick);
        if (ok === true) {clearValue(); pick.clear(); if(area.current) area.current.style.height='auto';}
      } finally { sending.current = false; }
    }
    return h('div',{className:'composer',...pick.zone},
      pick.thumbs,
      h('div',{className:'composer-row'},pick.input,
        pick.button,
        h('textarea',{ref:area,rows:1,value,autoFocus,disabled:busy,placeholder,onChange:e=>{setValue(e.target.value);grow(e.target);},onKeyDown:e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();send(false);}}}),
        menu, h('button',{type:'button',className:'composer-btn composer-send'+(empty ? ' composer-ok' : ''),'aria-label':t(empty ? 'replyOk' : 'sendUnblock'),title:t(empty ? 'replyOk' : 'sendUnblock'),disabled:busy || reading,onClick:()=>send(empty)},empty ? 'OK' : icon('send-arrow'))),
      pick.error && h('div',{className:'composer-error',role:'alert'},pick.error));
  }
  // Images picked for a reply or a request (button, paste, drop): at most 4, PNG/JPEG/GIF/WebP, 10 MB each.
  function useImages(busy, key) {
    const restored = () => (keptImages.get(key) || []).map(image => ({...image,preview:'data:'+image.type+';base64,'+image.data}));
    const [images,setImages] = useState(restored), [error,setError] = useState(''), [reading,setReading] = useState(false);
    const fileInput = useRef(null), imageRef = useRef(images), lock = useRef(false);
    async function addFiles(files) {
      if (lock.current || busy) return;
      lock.current = true; setReading(true); setError('');
      const accepted = [], allowed = ['image/png','image/jpeg','image/gif','image/webp'];
      for (const file of Array.from(files)) {
        if (!allowed.includes(file.type)) { setError(t('imageType')); continue; }
        if (file.size > 10 * 1024 * 1024) { setError(t('imageSize')); continue; }
        if (imageRef.current.length + accepted.length >= 4) { setError(t('imageCount')); continue; }
        try {
          const data = await new Promise((resolve,reject)=>{const reader = new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=()=>reject(reader.error); reader.readAsDataURL(file);});
          accepted.push({name:file.name || 'image',type:file.type,data:String(data).split(',')[1],preview:data});
        } catch (_) { setError(t('imageRead')); }
      }
      imageRef.current = [...imageRef.current,...accepted]; setImages(imageRef.current); if (keptImages.has(key)) keptImages.set(key,imageRef.current.map(({name,type,data})=>({name,type,data}))); setReading(false); lock.current = false;
    }
    const remove = index => { imageRef.current = imageRef.current.filter((_,i)=>i!==index); setImages(imageRef.current); if (keptImages.has(key)) keptImages.set(key,imageRef.current.map(({name,type,data})=>({name,type,data}))); };
    const clear = () => { imageRef.current = []; setImages([]); keptImages.delete(key); setError(''); };
    const payload = () => images.map(({name,type,data})=>({name,type,data}));
    const zone = {onDragOver:e=>e.preventDefault(),onDrop:e=>{e.preventDefault();addFiles(e.dataTransfer.files);},onPaste:e=>{const files=Array.from(e.clipboardData.files); if(files.length){e.preventDefault();addFiles(files);}}};
    const input = h('input',{ref:fileInput,type:'file',accept:'image/png,image/jpeg,image/gif,image/webp',multiple:true,hidden:true,onChange:e=>{addFiles(e.target.files);e.target.value='';}});
    const button = h('button',{type:'button',className:'composer-btn','aria-label':t('attachImage'),title:t('attachImage'),disabled:busy || reading,onClick:()=>fileInput.current.click()},icon('image'));
    const thumbs = images.length>0 && h('div',{className:'composer-images'},...images.map((image,i)=>h('div',{className:'composer-thumb',key:i},h('img',{src:image.preview,alt:''}),h('button',{type:'button',className:'composer-remove','aria-label':t('removeImage'),title:t('removeImage'),disabled:busy,onClick:()=>remove(i)},'×'))));
    return {images, error, reading, clear, payload, zone, input, button, thumbs};
  }
  function Row({item, triage, profiles, reload, deck, outbox, focusReply}) {
    const rowRef = useRef(null), key = cardDraft('reply',item), entry = outbox && outbox.find(key);
    useEffect(() => { if (focusReply === key && rowRef.current) { const send = rowRef.current.querySelector('.composer-send'); if (send) send.focus(); } }, [focusReply, key]);
    // An abandon reason being written reopens its field after a reload.
    const [reason,setReason,clearReason] = useDraft(cardDraft('abandon',item));
    const [mode,setMode] = useState(() => reason ? 'abandon' : ''), [value,setValue] = useState(''), [pending,setPending] = useState(false), [message,setMessage] = useState('');
    async function action(name, extra) {
      setPending(true); setMessage('');
      try {
        await SDK.fetchJSON(API + name, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({board:item.board,task_id:item.task_id},extra || {}))});
        setValue(''); clearReason(); setMode(''); setMessage(t('doneMessage'));
        await reload().catch(()=>{}); return true;
      } catch (e) { setMessage(readError(e)); return false; }
      finally { setPending(false); }
    }
    const park = h(Menu,{label:t('parkMenu'),disabled:pending},
      button(t('month1'),()=>action('park',{months:1})), button(t('month3'),()=>action('park',{months:3})), button(triage ? t('never') : t('undated'),()=>action('park',{months:null})));
    const extra = triage ? [button(t('resume'),()=>action('resume'),'btn primary',pending),park,button(t('abandon'),()=>setMode('abandon'),'btn ghost',pending)] : [
      h(Composer,{key:'composer',draft:key,busy:pending,placeholder:t('replyPlaceholder'),onSend:(text,images,quick)=>outbox.hold(item,text,images,quick?'ok':'text'),menu:h(Menu,{iconName:'more',ariaLabel:t('moreActions'),disabled:pending},button(t('restart'),()=>outbox.hold(item,'',[],'restart')),button(t('reassign'),()=>setMode('reassign')),button(t('park'),()=>setMode('park')))})];
    const head = [h('div',{className:'card-top',key:'p'},h('span',{className:'ptag'},text(item.project)),cardId(item.board,item.task_id)),
      // What tells this card apart (its title) leads; its first action comes second (docs/pilotage.md).
      h('div',{key:'q'},h('div',{className:'q'},cardTitle(item, triage ? item.idea : item.title || item.question)),!triage && item.title && item.question !== item.title && h('div',{className:'act'},...linked(item.question)),h('div',{className:'sub'},...linked([triage ? item.source : item.sub, triage ? '' : item.since ? t('since',{time:when(item.since)}) : ''].filter(Boolean).join(' · '))))];
    const panels = [
      mode === 'abandon' && h('div',{className:'reply',key:'r'},h('textarea',{value:reason,autoFocus:true,disabled:pending,placeholder:t('abandonPlaceholder'),onChange:e=>setReason(e.target.value)}),button(t('confirmAbandon'),()=>action('abandon',{reason}),'btn primary',pending || !reason.trim())),
      mode === 'reassign' && h('div',{className:'reply',key:'a',style:{display:'flex'}},h('select',{value,onChange:e=>setValue(e.target.value),disabled:pending},h('option',{value:''},t('chooseProfile')),...profiles.map(p=>h('option',{key:p,value:p},text(p)))),button(t('reassign'),()=>action('reassign',{assignee:value}),'btn primary',pending || !value)),
      mode === 'park' && h('div',{className:'reply',key:'k',style:{display:'flex'}},park),
      entry && entry.phase === 'failed' && h('div',{className:'composer-error',key:'e',role:'alert'},t('replyFailed') + ' · ' + text(entry.error)),
      (pending || message) && h('div',{className:'feedback',key:'m',role:'status'},text(pending ? t('sending') : message))];
    const acts = h('div',{className:'acts',key:'x'},...extra);
    // In the deck the card body scrolls inside a fixed frame; actions and navigation never move.
    if (deck) return h('div',{ref:rowRef,className:'ask deck-ask'+(mode ? ' deck-open' : '')},h('div',{className:'deck-body'},...head),h('div',{className:'deck-panels'},...panels),acts);
    return h('div',{ref:rowRef,className:'ask' + (mode === 'reply' || mode === 'abandon' ? ' open' : '')},...head,acts,...panels);
  }

  function Ask({projects, reload}) {
    // A request being written survives a reload: its panel reopens with the text and the project.
    const [value,setValue,clearValue] = useDraft('request'), [project,setProject,clearProject] = useDraft('request-project');
    const [open,setOpen] = useState(() => !!value.trim()), [pending,setPending] = useState(false), [message,setMessage] = useState(''), [sent,setSent] = useState(null), [pickerOpen,setPickerOpen] = useState(false);
    // Images go with the request and land on its card as attachments (owner, 20/12). Not kept as a draft.
    const area = useRef(null), pick = useImages(pending);
    useEffect(()=>{ const show=()=>setOpen(true); window.addEventListener('pilotage-open-request',show); return ()=>window.removeEventListener('pilotage-open-request',show); },[]);
    useEffect(()=>{ if (!open) return; const esc=e=>{if (e.key === 'Escape') { setOpen(false); setPickerOpen(false); }}; window.addEventListener('keydown',esc); return ()=>window.removeEventListener('keydown',esc); },[open]);
    async function send() {
      setPending(true); setMessage('');
      try {
        const r = await SDK.fetchJSON(API + 'feedback', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:value,project:project || null,images:pick.payload()})});
        setSent(r); clearValue(); clearProject(); pick.clear();
        await reload();
      } catch (e) { setMessage(readError(e)); }
      finally { setPending(false); }
    }
    const close = () => { setOpen(false); setPickerOpen(false); setSent(null); setMessage(''); };
    return h('div',{className:'ask-fab'},
      open && h('div',{className:'ask-panel',role:'dialog','aria-label':t('request')},
        h('div',{className:'ask-head'},h('h3',null,t('requestQuestion')),h('button',{type:'button',className:'ask-x','aria-label':t('close'),onClick:close},'×')),
        sent ? h('div',{className:'ask-sent',role:'status'},h('p',{className:'ok'},t('requestSent')),h('p',null,text(t('requestFollowup'))),
            h('div',{className:'ask-row'},h('span',{className:'ask-card'},t('cardPrefix'),cardId(sent.board,sent.task_id)),button(t('another'),()=>setSent(null),'btn'))) :
        h('div',{className:'ask-form',...pick.zone},
          h('textarea',{ref:area,value,autoFocus:true,disabled:pending,placeholder:t('requestPlaceholder'),onChange:e=>setValue(e.target.value),onKeyDown:e=>{if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && value.trim() && !pick.reading) send();}}),
          pick.thumbs,
          h('div',{className:'ask-tools'},pick.input,pick.button,
            h(ProjectPicker,{projects:[{slug:'',name:t('noProject')},...projects],selected:[project],onChange:values=>setProject(values[0]),open:pickerOpen,setOpen:setPickerOpen,single:true,disabled:pending,onKeyboardSelect:()=>area.current && area.current.focus()})),
          pick.error && h('p',{className:'ask-err',role:'alert'},pick.error),
          message && h('p',{className:'ask-err',role:'alert'},text(message)),
          button(pending ? t('sending') : t('send'),send,'btn primary',pending || pick.reading || !value.trim()))),
      h('button',{type:'button',className:'ask-open','aria-expanded':open,onClick:()=>open ? close() : setOpen(true)},open ? t('close') : text(t('requestOpen'))));
  }
  const metrics = [['visites','visits'],['actions','actions'],['inscrits','signups'],['prospects','prospects'],['retours','feedback']];
  function Aspect({item,slug,reload,outbox}) {
    const [busy,setBusy]=useState(false), [error,setError]=useState(''), [created,setCreated]=useState(null);
    async function create() {
      setBusy(true);setError('');
      try { const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug)+'/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({aspect:item.key})}); setCreated(result); await reload(); }
      catch(e) {setError(readError(e));} finally {setBusy(false);}
    }
    const states={ok:t('aspectDone'),encours:t('aspectProgress'),manque:t('missing'),na:t('notApplicable')};
    return h('article',{className:'op-aspect',id:'aspect-'+item.key,role:'tabpanel','aria-labelledby':'tab-'+item.key,tabIndex:0},h('div',{className:'op-aspect-head'},h('span',{className:'op-ico'},icon(item.key)),h('h3',null,text(item.label)),h('span',{className:'op-state op-'+item.state},stateIcon(item.state),states[item.state])),h('p',null,...linked(item.summary)),
      item.key === 'usage' && h('p',{className:'usage-definition'},text((item.about && item.about.counts) || t('definitionMissing')), ' ', text(t('usageSource',{source:(item.about && item.about.source) || '—'}))),
      item.numbers.length>0 && h('div',{className:'op-numbers'},...item.numbers.map((n,i)=>h('div',{key:i,className:'op-number'},h('span',null,text(n.label)),h('strong',null,text(n.value)),n.before != null && h('small',null,text(t('previousWeek',{value:n.before})))))),
      item.checks.length>0 && h('ul',{className:'op-checks'},...item.checks.map((c,i)=>h('li',{key:i},h('span',{'aria-label':c.ok === null ? t('check') : c.ok ? t('yes') : t('no')},c.ok === null ? '…' : c.ok ? '✓' : '✗'),' ',text(c.label),c.detail && h('small',null,' — ',...linked(c.detail))))),
      item.cards.length>0 && h('div',{className:'op-next'},h('strong',null,t('next')),h('ul',null,...item.cards.map(c=>h(NextCard,{key:c.board+c.task_id,card:c,label:CARD_STATUS[c.status] || CARD_STATUS.running,outbox,reload})))),
      h('div',{className:'op-actions'},...item.links.filter(l=>webUrl(l.url)).map((l,i)=>h('a',{key:i,className:'btn',href:l.url,target:'_blank',rel:'noopener'},icon(linkIcon(l.label)),text(l.label))),item.create && !created && button(t('createCard',{title:item.create.title}),create,'btn primary',busy)),
      created && h('p',{role:'status',className:'op-created'},t('cardCreated'),cardId(created.board,created.task_id)),error && h('p',{role:'alert'},text(error)));
  }
  // A next-up card: its number copies to paste in the Kanban; when it waits on the owner,
  // the owner answers here (same /reply as Waiting on you: comment + unblock).
  function NextCard({card, label, outbox, reload}) {
    const [answered,setAnswered]=useState(false), key=cardDraft('reply',card), entry=outbox && outbox.find(key);
    const waiting=card.status==='blocked' && card.me!==false, active=entry && ['held','sending','sent'].includes(entry.phase);
    // The project's data still says « blocked » right after the reply: the field stays away until it changes.
    useEffect(()=>{if(entry && entry.phase==='sent') {setAnswered(true);reload();}},[entry && entry.phase]);
    useEffect(()=>{if(!waiting) setAnswered(false);},[waiting]);
    const send=(value,images,quick)=>outbox.hold(card,value,images,quick?'ok':'text');
    return h('li',{className:'next-card'+(waiting ? ' waiting' : '')},
      h('div',{className:'next-line'},h('span',{className:'next-title'},cardTitle(card, card.title)),h('span',{className:'next-meta'},h('small',{className:'next-status'},stateIcon(waiting ? 'toi' : CARD_STATUS[card.status] ? card.status : 'running'),text(active || answered ? entry?.phase==='sent' || answered ? t('replySent') : t('sending') : waiting ? t('waitingReply') : label)),cardId(card.board,card.task_id))),
      !waiting && card.status==='blocked' && card.reason && h('small',{className:'block-reason'},text(card.reason)),
      waiting && !active && !answered && h(Composer,{onSend:send,draft:key,placeholder:t('replyPlaceholder')}),
      entry && entry.phase==='failed' && h('p',{className:'composer-error',role:'alert'},t('replyFailed') + ' · ' + text(entry.error)));
  }
  function readError(e) {
    const message=String((e && e.message) || '');
    if (e instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(message)) return t('networkReadFailed');
    return /\b404\b/.test(message) ? t('restartRequired') : message || t('readFailed');
  }
  function ReadFailed({what, retry}) {
    return h('div',{className:'read-failed',role:'alert'},h('div',{className:'read-failed-text'},h('b',null,t('readTitle')),h('small',null,what)),button(t('readRetry'),retry,'btn'));
  }
  function ProjectPark({slug,parked,reload,compact=false}) {
    const [error,setError]=useState(''),[busy,setBusy]=useState(false);
    async function run(months) {setBusy(true);setError('');try {await SDK.fetchJSON(API+'projects/'+encodeURIComponent(slug)+'/'+(parked?'reprendre':'de-cote'),{method:'POST',body:JSON.stringify(parked?{}:{months})});await reload();}catch(e){setError(readError(e));}finally{setBusy(false);}}
    return h('div',{className:'park'},parked?button(t('resume'),()=>run(null),'btn',busy):h(Menu,{label:compact?'⋯':t('parkMenu'),ariaLabel:compact?t('park'):undefined,disabled:busy},button(t('month1'),()=>run(1)),button(t('month3'),()=>run(3)),button(t('undated'),()=>run(null))),error&&h('p',{role:'alert'},text(error)));
  }
  function Deck({items,profiles,reload,index,setIndex,all,setAll,outbox,focusReply}) {
    const frame=useRef(null);
    const at=Math.min(index,Math.max(0,items.length-1)),current=items[at];
    const move=d=>setIndex(i=>(Math.min(i,items.length-1)+d+items.length)%items.length);
    useEffect(()=>{const key=e=>{if(/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)||!items.length)return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[items.length]);
    // Each new question lands like the next line on a board; the frame, actions and arrows stay put.
    const shown=current ? current.board+current.task_id : '';
    useEffect(()=>{const runs=frame.current ? enter(frame.current.querySelectorAll('.deck-body,.deck-count b')) : null;return()=>runs&&runs.forEach(r=>r.cancel());},[shown,all]);
    const pad=n=>String(n).padStart(2,'0');
    let x=null;
    return h('section',{className:'section deck-section'},h('div',{className:'section-head'},h('div',null,h('div',{className:'eyebrow'},t('oneAtATime')),h('h2',null,t('waitingOnYou'),h('span',{className:'count'},items.length))),items.length>1&&button(all?t('seeOne'):t('seeAll'),()=>setAll(!all),'btn')),
      !current?h('p',{className:'none'},t('noneWaiting')):all?h('div',{className:'compact-list'},...items.map((item,i)=>h('button',{key:item.board+item.task_id,type:'button',onClick:()=>{setIndex(i);setAll(false);}},h('span',{className:'ptag'},text(item.project)),' ',text(item.title || item.question)))):
      h('div',{className:'deck',ref:frame,onTouchStart:e=>{x=e.touches[0].clientX;},onTouchEnd:e=>{if(x!==null && Math.abs(e.changedTouches[0].clientX-x)>50)move(e.changedTouches[0].clientX<x?1:-1);}},
        h(Row,{key:shown,item:current,profiles,reload,deck:true,outbox,focusReply}),
        h('div',{className:'deck-nav'},button(t('previous'),()=>move(-1),'btn',items.length<2),h('span',{className:'deck-count','aria-live':'polite'},h('b',null,pad(at+1)),' / '+pad(items.length)),button(t('nextCard'),()=>move(1),'btn',items.length<2))));
  }
  // The page compares itself with the version deployed on the VM (overview.version). A client that
  // runs an older copy says so, with the one command that updates it.
  const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i]||0) !== (y[i]||0)) return (x[i]||0) > (y[i]||0); } return false; };
  function VersionBanner({deployed}) {
    if (!deployed || !newer(deployed, VERSION)) return null;
    const desktop = /Electron/i.test(navigator.userAgent || '');
    return h('div',{className:'version-banner',role:'status'},icon('ready','st'),h('span',null,text(t('versionAvailable',{deployed,current:VERSION}))),
      desktop ? [h('span',{key:'t',className:'vb-step'},t('macTerminal')),h(CopyButton,{key:'c',value:'hermes plugins update pilotage',cls:'btn vb-copy',done:t('commandCopied'),title:t('copyCommand')}),h('span',{key:'r',className:'vb-step'},text(t('thenReload')))]
        : h('span',{className:'vb-step'},t('reloadPage')));
  }
  // ── 2.0: one screen. Projects are strips on a rack (left); the chosen one opens in the pane (right).
  const useNarrow = () => {
    const query = '(max-width:899px)';
    const [narrow, setNarrow] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
    useEffect(() => {
      const media = matchMedia(query), on = () => setNarrow(media.matches);
      media.addEventListener('change', on);
      return () => media.removeEventListener('change', on);
    }, []);
    return narrow;
  };
  // One character per tile, like an airport departures board. The text in the page is always the
  // real value: only transform and opacity move, slower and without rotation under reduced motion.
  function Flap({value}) {
    const box = useRef(null), missing = value == null, chars = missing ? ['–','–'] : Array.from(String(value));
    useEffect(() => {
      const calm = reduced();
      const runs = Array.from(box.current ? box.current.querySelectorAll('.flap-digit') : []).map((node, i) => MotionMini.animate(node,
        calm ? {opacity:[0.3,1]} : {transform:['rotateX(-90deg)','none'], opacity:[0,1]},
        {duration:calm ? 0.7 : 0.35, delay:calm ? 0 : i * 0.04}));
      return () => runs.forEach(r => r.cancel());
    }, [value]);
    return h('span',{className:'flap' + (missing ? ' flap-missing' : ''),ref:box,role:'img','aria-label':missing ? t('unmeasured') : String(value)},
      ...chars.map((c, i) => h('span',{key:i + c,className:'flap-digit','aria-hidden':true},c)));
  }
  const measured = k => !!k && !k.missing && k.week != null;
  // Departure board: one line per public product, five figures each. A figure nobody
  // measures shows dashes and an unmeasured label, never 0.
  function Board({products, loading, error, onPick, onRefresh, only, parked, generatedAt}) {
    const away = slug => (parked || []).some(x => x.slug === slug);
    const list = (products || []).filter(p => !only || p.project === only).sort((a, b) => Number(away(a.project)) - Number(away(b.project)));
    const allEmpty = !!products && list.length > 0 && list.every(p => !metrics.some(([key]) => measured((p.kpis || {})[key])));
    if (only && !list.length) return null;   // not a public product: no figures to show
    return h('section',{className:'section departure-board' + (only ? ' board-single' : '')},
      h('div',{className:'section-head'},
        h('div',null,h('h2',null,only ? t('figures') : t('departures')),
          h('p',{className:'caption'},t('lastSeven'),!allEmpty && h('span',{className:'board-legend'},t('legend')))),
        button(t('refresh'),onRefresh,'btn',loading)),
      error && h('p',{role:'alert'},text(error)),
      allEmpty && h('p',{className:'figures-empty'},only ? t('figuresEmpty') : t('figuresEmptyMany',{count:list.length}),!only && h('small',null,text(list.map(p => p.name).join(' · ')))),
      !allEmpty && h('div',{className:'board-head','aria-hidden':true},h('span',null,t('product')),...metrics.map(([key, label]) => h('span',{key,title:key === 'actions' ? undefined : (list.map(p => (p.kpis || {})[key]).find(k => k && k.about && k.about.counts) || {}).about?.counts || (t(label) + ' · ' + (((list[0] || {}).kpis || {})[key]?.about?.source || ''))},t(label)))),
      !allEmpty && (!products ? (error ? null : h('div',{className:'board-loading',role:'status','aria-busy':true,'aria-label':t('sheetLoading')},...[0,1,2].map(i => h('div',{key:i,className:'board-row'},sk('70%','sk-title')))))
        : list.map(p => {
          const kpis = p.kpis || {}, none = !metrics.some(([key]) => measured(kpis[key]));
          return h('div',{className:'board-row' + (none ? ' board-empty' : ''),key:p.slug,'data-slug':p.slug},
            h('div',{className:'board-name'},
              only ? h('strong',null,text(p.name)) : h('button',{type:'button',onClick:() => onPick(p.project)},text(p.name)),
              away(p.project) && h('small',null,t('setAside')),
              none && h('small',{className:'board-none'},t('nothingMeasured'))),
            ...metrics.map(([key, label]) => {
              const k = kpis[key], ok = measured(k);
              return h('div',{className:'board-cell',key,'data-metric':key,title:(k && k.about && k.about.counts) || (((k && k.label) || t(label)) + ' · ' + ((k && k.about && k.about.source) || ''))},
                h('span',{className:'board-label' + (k && k.label ? ' board-custom' : '')},text((k && k.label) || t(label)), k && k.label && k.about && h('small',{className:'board-source'},text(k.about.source))),
                h(Flap,{value:ok ? k.week : null}),
                h('small',{className:'board-prev'},!ok ? t('unmeasured') : k.before == null ? t('beforeUnmeasured')
                  : [k.week > k.before ? '▲' : k.week < k.before ? '▼' : '=',h('span',{key:'w',className:'board-avant'},t('before')),' ' + k.before]),
                key === 'actions' && h('small',{className:'usage-definition'},text((k && k.about && k.about.counts) || t('definitionMissing')), ' · ', text(t('usageSource',{source:(k && k.about && k.about.source) || '—'}))));
            }));
        })),
      h('details',{className:'figures-how'},h('summary',null,t('figuresHow')),
      list.map(p => h('dl',{className:'figures-list',key:p.slug},...metrics.map(([key,label]) => { const k=(p.kpis || {})[key] || {}, about=k.about || {}; return h('div',{key},h('dt',null,text(k.label || t(label))),h('dd',null,h('span',{className:about.counts ? '' : 'figure-muted'},text(about.counts || t('definitionMissing'))),h('small',{className:'figure-muted'},text(t('figureSource',{source:about.source || '—',time:generatedAt ? formatTime(new Date(generatedAt * 1000)) : '—'}))))); })))));
  }
  const mine = p => (p.attend || []).filter(a => a.me).length;
  // 3.6 « Depuis ta dernière visite ». The visit time lives in the page's local storage, never on the
  // server; /overview?since= returns per project the cards delivered, blocked or created since then.
  const VISIT_DWELL = 60000;
  const changed = p => (p.changes && p.changes.total) || 0;
  const visitTotals = data => [...(data.projets || []), ...(data.autres || [])].reduce((sum, p) => {
    const c = p.changes || {};
    return {done:sum.done + (c.done || 0), me:sum.me + (c.me || 0), blocked:sum.blocked + (c.blocked || 0) - (c.me || 0), new:sum.new + (c.new || 0)};
  }, {done:0, me:0, blocked:0, new:0});
  // « 4 livrées, 2 en attente de toi »: only the kinds that changed, each counted word agreeing with its number.
  const changeParts = c => [['done','visitDone'],['me','visitMe'],['blocked','visitBlocked'],['new','visitNew']]
    .filter(([k]) => c[k] > 0).map(([k, key]) => t(key + plural(c[k]), {count:c[k]})).join(', ');
  function visitLabel(ts) {
    const date = new Date(ts * 1000), diff = dayDistance(date), time = formatTime(date);
    return diff === 0 ? t('visitToday',{time}) : diff === 1 ? t('visitYesterday',{time}) : t('visitDay',{date:fmt(date,{weekday:'long',day:'numeric',month:'short'}),time});
  }
  // One thin line under « v3.x · situation à … », with « Tout marquer comme vu » as a text link.
  function VisitLine({data, visit, onSeen}) {
    if (!visit) return null;
    const parts = changeParts(visitTotals(data));
    if (!parts) return null;
    return h('p',{className:'visit-line',role:'status'},
      text(t('queueField',{label:visitLabel(visit)}) + parts + ' · '),
      button(t('visitSeen'),onSeen,'visit-seen'));
  }
  const pill = p => {
    if (!changed(p)) return null;
    const c = p.changes, label = t('visitPill',{parts:changeParts({done:c.done, me:c.me, blocked:c.blocked - c.me, new:c.new})});
    return h('span',{className:'strip-new',title:label,'aria-label':label},'+' + c.total);
  };
  // Where a project stands, in the order the rack shows it.
  const situation = p => p.status === 'toi' ? 'toi' : p.en_cours.length || (p.review || []).length ? 'cours'
    : p.last_delivery && dayDistance(new Date(p.last_delivery.at * 1000)) < 7 ? 'livre' : 'sol';
  // Cards of a project by state, as /overview counts them (delivered: over `done_days`, adjustable).
  const STATE_COUNTS = [['ready','rackReady'],['running','rackRunning'],['review','rackReview'],['blocked','rackBlocked'],['done','rackDone']];
  const DONE_DAYS = [1, 7, 14, 30];
  function stateCounts(p, days) {
    if (!p.counts) return null;
    const states = STATE_COUNTS.filter(([k]) => k !== 'review' || p.counts.review);
    const title = states.map(([k, key]) => p.counts[k] + ' ' + t(key + ('' + plural(p.counts[k]))) + (k === 'done' ? t('rackInDays',{days}) : '')).join(' · ');
    return h('span',{className:'strip-counts',title,'aria-label':title},
      ...states.map(([k]) => h('span',{key:k,className:'sc sc-' + k + (p.counts[k] ? '' : ' zero')},icon(k),p.counts[k])));
  }
  // Posts still waiting for his approval (drafts not validated), counted on each board refresh.
  const comTodoCount = r => ((r && r.posts) || []).filter(p => p.status === 'draft' && !p.validated && !p.discarded).length;
  function useComTodo(enabled, stamp) {
    const [count, setCount] = useState(null), [error,setError] = useState(false), [attempt,setAttempt] = useState(0);
    useEffect(() => {
      if (!enabled) return undefined;
      let live = true;
      SDK.fetchJSON(API + 'communications').then(r => { if (live) { setCount(comTodoCount(r)); setError(false); } }).catch(() => { if (live) { setCount(null); setError(true); } });
      // The open Communications list shares each reload, so « Écarter » lowers the badge at once.
      const shared = e => { setCount(e.detail); setError(false); };
      window.addEventListener('pilotage-com-todo', shared);
      return () => { live = false; window.removeEventListener('pilotage-com-todo', shared); };
    }, [enabled, stamp, attempt]);
    return [count,error,() => setAttempt(n => n+1)];
  }
  function Rack({data, updating, selected, onSelect, counts, narrow, doneDays, onDoneDays, visit, onSeen, onlyChanged, onOnlyChanged, indicators}) {
    const box = useRef(null);
    useEffect(() => { const runs = enter(box.current ? box.current.querySelectorAll('.strip') : [], 0.03); return () => runs && runs.forEach(r => r.cancel()); }, []);
    const parked = data.de_cote || [], filtering = !!visit && onlyChanged;
    const list = data.projets.filter(p => !parked.some(x => x.slug === p.slug) && (!filtering || changed(p)));
    const strip = p => h('button',{key:p.slug,type:'button',className:'strip','data-slug':p.slug,
        'aria-current':selected === '#projet/' + p.slug ? 'page' : undefined,onClick:() => onSelect('#projet/' + p.slug)},
      h(ProjectLogo,{slug:p.slug,name:p.name,size:28}),h('span',{className:'strip-text'},h('span',{className:'strip-name'},h('strong',null,text(p.name)),pill(p)),
        h('small',null,p.last_delivery ? t('rackDelivered',{time:when(p.last_delivery.at)}) : t('rackNoDelivery')),stateCounts(p, data.done_days || doneDays)),
      mine(p) > 0 && h('b',{className:'strip-badge',title:t('rackQuestion' + plural(mine(p)),{count:mine(p)})},mine(p)));
    const of = key => list.filter(p => situation(p) === key);
    const lists = [['trier',t('rackSort'),data.a_trier.length],['hors',t('rackUnassigned'),data.hors_projet.length],['cote',t('rackParked'),parked.length]];
    const [comTodo,comError,retryCom] = useComTodo(config.modules.communications, data.generated_at);
    return h('nav',{className:'rack',ref:box,'aria-label':t('rackProjects')},
      h('header',{className:'rack-header'},h('h1',null,'Pilotage'),
        h('button',{type:'button',className:'rack-search',title:t('searchTitle',{keys:SEARCH_KEYS()}),onClick:openSearch},icon('search'),h('span',null,t('searchButton')),h('kbd',null,SEARCH_KEYS())),
        h('div',null,'v' + VERSION + ' · ' + t('rackAsOf',{time:(dayDistance(new Date(data.generated_at * 1000)) ? fmt(new Date(data.generated_at * 1000),{day:'numeric',month:'short'}) + ' ' : '') + formatTime(new Date(data.generated_at * 1000))}),updating && loadingBox(t('rackUpdating'),'rack-updating',sk('44px','sk-title'))),
        h(VisitLine,{data,visit,onSeen}),
        (config.warnings || []).length ? h('p',{className:'config-warnings',role:'note'},t('configWarnings') + ' ' + config.warnings.join(' · ')) : null),
      h('button',{type:'button',className:'strip strip-home','aria-current':!selected && !narrow ? 'page' : undefined,onClick:() => onSelect(narrow ? '#ensemble' : '')},
        h('strong',null,t('rackOverview')),
        h('span',{className:'rack-counts'},...counts.map(([n, label]) => h('span',{key:label},h('b',null,n),h('small',null,label)))),
        h('span',{className:'strip-more'},t('rackNews'))),
      h('button',{type:'button',className:'strip strip-list ind-rack','aria-current':selected === '#indicateurs' ? 'page' : undefined,onClick:() => onSelect('#indicateurs')},h('span',{className:'ind-rack-label'},icon('analytics'),t('indTitle')),indBadge(indicators)),
      data.done_days && h('div',{className:'rack-legend'},
        ...STATE_COUNTS.slice(0, 3).map(([k, label]) => h('span',{key:k,className:'sc sc-' + k},icon(k),t(label + 'Other'))),
        h('label',{className:'sc sc-done'},icon('done'),t('rackDeliveredIn'),
          h('select',{value:String(doneDays),onChange:e => onDoneDays(Number(e.target.value)),title:t('rackPeriod')},
            ...DONE_DAYS.map(d => h('option',{key:d,value:String(d)},t('rackDays',{days:d}))))),
        visit ? h('label',{className:'visit-only'},h('input',{type:'checkbox',checked:onlyChanged,onChange:e => onOnlyChanged(e.target.checked)}),t('visitOnly')) : null),
      h('div',{className:'rack-groups'},
        filtering && !list.length ? h('p',{className:'visit-nothing'},text(t('visitNothing'))) : null,
        // On a phone only what is moving stays open; the rest unfolds on a tap.
        ...[['toi',t('rackWaiting')],['cours',t('rackInProgress')],['livre',t('rackRecent'),narrow],['sol',t('rackGrounded'),true]].map(([key, label, fold]) => !of(key).length ? null
          : fold ? h('details',{key,className:'rack-group rack-' + key},h('summary',null,label + ' · ' + of(key).length),...of(key).map(strip))
            : h('div',{key,className:'rack-group rack-' + key},h('h2',null,label),...of(key).map(strip))),
        h('div',{className:'rack-group rack-lists'},...lists.filter(([id, , n]) => n || id === 'trier').map(([id, label, n]) =>
          h('button',{type:'button',key:id,className:'strip strip-list','aria-current':selected === '#liste/' + id ? 'page' : undefined,onClick:() => onSelect('#liste/' + id)},label,n != null && h('b',null,n))))),
      // Communications is not a project: it sits apart, pinned at the foot of the column.
      (config.modules.communications || config.modules.requests) && h('footer',{className:'rack-foot'},
        config.modules.communications && h('button',{type:'button',className:'strip strip-foot','aria-current':selected === '#liste/communications' ? 'page' : undefined,onClick:() => onSelect('#liste/communications')},
          icon('comms'),h('span',{className:'strip-foot-label'},'Communications'),
          comTodo > 0 && h('b',{className:'strip-badge',title:t('comTodo' + plural(comTodo),{count:comTodo}),'aria-label':t('comTodo' + plural(comTodo),{count:comTodo})},comTodo)),
        config.modules.communications && comError && h(ReadFailed,{what:t('communicationsReadFailed'),retry:retryCom}),
        config.modules.requests && h('button',{type:'button',className:'strip strip-foot ask-mobile',onClick:()=>window.dispatchEvent(new CustomEvent('pilotage-open-request'))},icon('plus'),h('span',null,t('request')))));
  }
  // « Écarter » asks first (owner, 16/12: « il faudrait une pop up de confirmation »); « Remettre » does not, it undoes.
  // Escape, Annuler and a click outside only close this box, never the post window under it.
  function ConfirmDiscard({post, onCancel, onConfirm}) {
    const cancelButton = useRef(null), cancel = useRef(onCancel);
    cancel.current = onCancel;
    useEffect(() => {
      if (cancelButton.current) cancelButton.current.focus();
      const esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel.current(); } };
      window.addEventListener('keydown',esc,true); return () => window.removeEventListener('keydown',esc,true);
    }, []);
    const channel = {linkedin:'LinkedIn',x:'X',facebook:'Facebook',instagram:'Instagram'}[post.channel] || post.channel;
    const where = [channel,text(post.project_name || post.tag || post.project || ''),post.due_at ? fmt(new Date(post.due_at),{day:'numeric',month:'short'}) : ''].filter(Boolean).join(' · ');
    return h('div',(() => { const b = backdrop(onCancel); return {className:'comms-overlay comms-confirm-overlay',onPointerDown:b.onPointerDown,onClick:e => { e.stopPropagation(); b.onClick(e); }}; })(),
      h('div',{className:'comms-dialog comms-confirm',role:'alertdialog','aria-modal':'true','aria-labelledby':'comms-confirm-title','aria-describedby':'comms-confirm-help'},
        h('h2',{id:'comms-confirm-title'},t('comDiscardAsk')),
        h('p',{className:'comms-confirm-post'},h('small',null,where),h('strong',null,text(post.hook || ''))),
        h('p',{id:'comms-confirm-help',className:'caption'},t('comDiscardHelp')),
        h('div',{className:'comms-dialog-actions'},
          h('button',{type:'button',className:'btn',ref:cancelButton,onClick:onCancel},t('cancel')),
          h('button',{type:'button',className:'btn primary',onClick:onConfirm},icon('minus'),t('comDiscard')))));
  }
  // Ask the gateway to apply the queue now. When it cannot, the hourly check does.
  async function requestSync() {
    if (typeof host === 'undefined' || !host || typeof host.request !== 'function') return false;
    try { await host.request('plugin.pilotage.communications.sync', {}); return true; }
    catch (e) { return false; }
  }
  let syncAskedAt = 0;  // opening a page asks at most once per quarter of an hour
  function CommunicationDialog({post, items, close, load}) {
    const [expected,setExpected] = useState(post.text || ''), [value,setValue] = useDraft('post:' + post.id, expected), [request,setRequest] = useState(null), [sending,setSending] = useState(false), [error,setError] = useState(''), [approved,setApproved] = useState(!!post.validated), [confirming,setConfirming] = useState(false), [later,setLater] = useState(false);
    useEffect(() => { const esc = e => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown',esc); return () => window.removeEventListener('keydown',esc); }, [close]);
    const entry = request && items.find(i => i.id === request.id);
    const pending = sending || items.some(i => ['pending','creating'].includes(i.state) && ['a','b','post_id'].some(k => (i.args || {})[k] === post.id)) || (request && (!entry || entry.state === 'pending' || entry.state === 'creating'));
    useEffect(() => { if (entry && entry.state === 'done') { if (entry.result && entry.result.edited) { setExpected(request.text); setValue(request.text); } if (entry.result && entry.result.validated) setApproved(true); } }, [entry && entry.state, request]);
    const trimmed = value.trim(), changed = value !== expected, count = Array.from(value).length, limit = post.channel === 'x' ? 280 : 3000, valid = !!trimmed && Array.from(trimmed).length <= limit;
    async function submit(validate) {
      setSending(true); setError(''); setRequest(null); setLater(false);
      try {
        const body = {post_id:post.id,expected,text:changed ? trimmed : null,validate};
        const item = await SDK.fetchJSON(API + 'communications/review',{method:'POST',body:JSON.stringify(body)});
        setRequest({id:item.id,text:trimmed}); setLater(!await requestSync()); await load();
      } catch (e) { setError(readError(e)); } finally { setSending(false); }
    }
    async function discard() {
      setConfirming(false); setSending(true); setError('');
      try { await SDK.fetchJSON(API + 'communications/discard',{method:'POST',body:JSON.stringify({post_id:post.id})}); await load(); close(); }
      catch (e) { setError(readError(e)); setSending(false); }
    }
    const channel = post.channel === 'linkedin' ? 'LinkedIn' : 'X';
    const date = post.due_at ? fmt(new Date(post.due_at),{weekday:'long',day:'numeric',month:'short'}) + ' · ' + fmt(new Date(post.due_at),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}) : t('undated');
    const safe = url => typeof url === 'string' && url.startsWith('https://');
    return h('div',Object.assign({className:'comms-overlay'},backdrop(() => close())),
      h('div',{className:'comms-dialog',role:'dialog','aria-modal':'true','aria-labelledby':'comms-dialog-title'},
        h('header',null,h('h2',{id:'comms-dialog-title'},[channel,text(post.project_name || post.tag || post.project || ''),date].filter(Boolean).join(' · ')),h('button',{type:'button',className:'btn','aria-label':t('close'),onClick:close},icon('xmark'))),
        h('p',null,post.status === 'scheduled' ? t('comScheduled') : approved ? t('comApprovedFull') : t('comReview')),
        ...(post.assets || []).filter(a => safe(a.url)).map((a,i) => a.type === 'image' ? h('img',{key:i,src:a.url,alt:t('comImage')}) : a.type === 'video' ? h('video',{key:i,controls:true,preload:'none',poster:safe(a.thumbnail) ? a.thumbnail : undefined,src:a.url}) : null),
        h('textarea',{rows:12,value,onChange:e => setValue(e.target.value),'aria-label':t('comText')}),
        h('p',{className:count > limit ? 'comms-counter over' : 'comms-counter'},post.channel === 'x' ? count + ' / 280' : t('comCharacters' + plural(count),{count})),
        pending && h('p',{role:'status'},t(later ? 'comSyncLater' : 'comSync')),
        entry && entry.state === 'done' && h('p',{role:'status'},entry.result && entry.result.edited ? t('comEdited') : '',entry.result && entry.result.validated ? t('comValidated') : ''),
        (error || (entry && (entry.state === 'failed' || entry.state === 'uncertain') && entry.error)) && h('p',{role:'alert'},text(error || entry.error)),
        h('div',{className:'comms-dialog-actions'},
          h('button',{type:'button',className:'btn',disabled:pending || !changed || !valid,onClick:() => submit(false)},icon('edit'),t('comSave')),
          post.status === 'draft' && !approved && !post.discarded && h('button',{type:'button',className:'btn',disabled:pending || !valid,onClick:() => submit(true)},icon('done'),changed ? t('comSaveApprove') : t('comApprove')),
          post.status === 'draft' && !approved && !post.discarded && h('button',{type:'button',className:'btn',disabled:pending,title:t('comDiscardHelp'),onClick:() => setConfirming(true)},icon('minus'),t('comDiscard')),
          h('button',{type:'button',className:'btn',onClick:close},icon('xmark'),t('close')))),
      confirming && h(ConfirmDiscard,{post,onCancel:() => setConfirming(false),onConfirm:discard}));
  }
  function Communications({scope, onPick}) {
    const [data,setData] = useState(null), [error,setError] = useState(''), [busy,setBusy] = useState('');
    const [onlyTodo,setOnlyTodo] = useState(false), [showDiscarded,setShowDiscarded] = useState(false), [selected,setSelected] = useState(null), [syncing,setSyncing] = useState(false), [syncMessage,setSyncMessage] = useState(''), [confirming,setConfirming] = useState(null);
    const load = useCallback(async () => {
      try { const result = await SDK.fetchJSON(API + 'communications'); setData(result); setError(''); window.dispatchEvent(new CustomEvent('pilotage-com-todo',{detail:comTodoCount(result)})); return result; }
      catch (e) { setError(readError(e)); }
    }, []);
    useEffect(() => { load().then(result => {
      if (!result || Date.now() - (result.synced_at || 0) * 1000 < 900000 || Date.now() - syncAskedAt < 900000) return;
      syncAskedAt = Date.now(); requestSync();
    }); }, [load]);
    const items = (data && data.items) || [];
    const active = items.some(i => i.state === 'pending' || i.state === 'creating');
    useEffect(() => { const timer = setInterval(load, active ? 3000 : 60000); return () => clearInterval(timer); }, [active, load]);
    async function action(path, body, id) {
      setBusy(id); setError('');
      try {
        await SDK.fetchJSON(API + 'communications/' + path,{method:'POST',body:JSON.stringify(body)});
        // Discard and restore stay local; the other changes wait in the queue for Buffer.
        if (path === 'move' || path === 'channel') setSyncMessage(await requestSync() ? '' : t('comSyncLater'));
        await load();
      }
      catch (e) { setError(readError(e)); } finally { setBusy(''); }
    }
    async function manualSync() {
      setSyncing(true); setSyncMessage('');
      try {
        const before = ((await load()) || {}).attempted_at || 0;
        if (!await requestSync()) { setSyncMessage(t('comSyncLater')); return; }
        const end = Date.now() + 90000;
        while (Date.now() < end) {
          await new Promise(resolve => setTimeout(resolve,2000));
          const result = await load();
          if (result && result.attempted_at > before) {
            setSyncMessage(result.error || t('comSyncAt',{time:fmt(new Date(result.attempted_at * 1000),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}));
            return;
          }
        }
        setSyncMessage(t('comSyncContinues'));
      } catch (e) { setError(readError(e)); } finally { setSyncing(false); }
    }
    const all = (data && data.posts) || [], now = Date.now();
    // A set-aside post leaves the list and the count; « Écartés (n) » shows them with « Remettre ».
    const inScope = all.filter(p => scope === 'all' || p.project === scope), discarded = inScope.filter(p => p.discarded);
    const scoped = inScope.filter(p => !p.discarded), todo = p => p.status === 'draft' && !p.validated && !p.discarded;
    const todoCount = scoped.filter(todo).length, listing = showDiscarded && discarded.length;
    const posts = (listing ? discarded : scoped.filter(p => (!onlyTodo || todo(p)) && (todo(p) || !p.due_at || Date.parse(p.due_at) >= now)))
      .sort((a,b) => (a.due_at ? Date.parse(a.due_at) : Infinity) - (b.due_at ? Date.parse(b.due_at) : Infinity));
    const touched = (i,id) => ['a','b','post_id'].some(k => (i.args || {})[k] === id);
    const failures = items.filter(i => i.state === 'failed' || i.state === 'uncertain');
    if (scope !== 'all' && !inScope.length && !error && !syncing && !selected) return null;
    const groups = {};
    posts.forEach(p => { const day = p.due_at ? dayKey(new Date(p.due_at)) : ''; (groups[day] || (groups[day] = [])).push(p); });
    const channel = c => ({linkedin:'LinkedIn',x:'X',facebook:'Facebook',instagram:'Instagram'}[c] || c);
    const movePosts = scoped.filter(p => p.due_at && Date.parse(p.due_at) >= now).sort((a,b) => Date.parse(a.due_at) - Date.parse(b.due_at));
    return h('section',{className:'section communications'},scope !== 'all' && h('h2',null,t('comPlanned')),
      h('div',{className:'comms-toolbar'},h('button',{type:'button',className:'btn',disabled:syncing,onClick:manualSync},icon('refresh-cw'),t('comSynchronize')),
        h('span',{className:'caption'},(data && data.synced_at ? t('comCheckedAt',{time:fmt(new Date(data.synced_at * 1000),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}) : t('comNotSynced')) + ' · ' + t(todoCount > 1 ? 'comTodoOther' : 'comTodoOne',{count:todoCount})),
        h('button',{type:'button',className:'btn','aria-pressed':!!onlyTodo && !listing,onClick:() => { setOnlyTodo(!onlyTodo || !!listing); setShowDiscarded(false); }},icon('done'),t('comReviewCount',{count:todoCount})),
        discarded.length > 0 && h('button',{type:'button',className:'btn','aria-pressed':!!listing,onClick:() => setShowDiscarded(!listing)},icon('minus'),t('comDiscardedCount',{count:discarded.length}))),
      syncMessage && h('p',{role:data && data.error === syncMessage ? 'alert' : 'status'},data && data.error === syncMessage ? text(syncMessage) : syncMessage),
      selected && h(CommunicationDialog,{post:selected,items,close:() => setSelected(null),load}),
      confirming && h(ConfirmDiscard,{post:confirming,onCancel:() => setConfirming(null),onConfirm:() => { setConfirming(null); action('discard',{post_id:confirming.id},confirming.id); }}),
      (error || (data && data.error)) && h('p',{role:'alert'},text(error || data.error)),
      ...failures.map(i => { const p = all.find(p => touched(i,p.id)); return h('p',{role:'alert',key:i.id},text((p ? p.hook + ' : ' : '') + (i.error || t('comSyncFailed')))); }),
      data && !posts.length && h('p',{className:'none'},t('comEmpty')),
      ...Object.keys(groups).sort((a,b) => !a ? 1 : !b ? -1 : a.localeCompare(b)).map(day => h('div',{className:'comms-day',key:day || 'none'},
        h('h3',null,day ? dayLabel(day).join(' · ') : t('undated')),
        ...groups[day].map(p => {
          const peers = movePosts.filter(x => x.channel === p.channel), index = peers.findIndex(x => x.id === p.id);
          const prev = index > 0 ? peers[index - 1] : null, next = index >= 0 ? peers[index + 1] : null;
          const pair = all.find(x => x.id === p.pair), other = p.channel === 'linkedin' ? 'x' : 'linkedin';
          const syncing = items.some(i => (i.state === 'pending' || i.state === 'creating') && touched(i,p.id));
          const disabled = !!busy || syncing;
          const move = (direction, neighbour) => h('button',{type:'button',className:'btn comms-arrow',disabled:disabled || !neighbour || items.some(i => (i.state === 'pending' || i.state === 'creating') && neighbour && touched(i,neighbour.id)),
            'aria-label':neighbour ? t(direction === 'up' ? 'comMoveBefore' : 'comMoveAfter',{hook:neighbour.hook}) : (direction === 'up' ? t('comFirst') : t('comLast')),
            onClick:() => action('move',{post_id:p.id,direction,scope},p.id)},icon(direction === 'up' ? 'up' : 'down'));
          return h('div',{className:'comms-row',key:p.id,'data-post-id':p.id,'data-channel':p.channel,'data-project':p.project || ''},
            h('span',{className:'comms-time'},p.due_at ? fmt(new Date(p.due_at),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}) : '—'),
            h('span',{className:'comms-channel comms-' + p.channel},channelMark(p.channel),' ',channel(p.channel)),
            scope === 'all' && p.project && h('button',{type:'button',className:'comms-project',disabled,onClick:() => onPick(p.project)},text(p.project_name || p.tag || p.project)),
            h('button',{type:'button',className:'comms-hook',title:p.hook,'aria-label':t('comRead',{hook:p.hook}),onClick:() => setSelected(p)},icon('edit'),text(p.hook)),
            h('span',{className:'comms-status' + (todo(p) ? ' comms-todo' : '')},p.discarded ? t('comDiscardedShort') : p.status === 'scheduled' ? t('comScheduled') : p.validated ? t('comApprovedShort') : t('comReview')),
            ...(p.discarded ? [h('button',{type:'button',className:'btn',disabled:!!busy,onClick:() => action('restore',{post_id:p.id},p.id)},icon('refresh-cw'),t('comRestore'))] : [
            pair ? h('span',{className:'comms-pair'},channelMark(pair.channel),channel(pair.channel) + ' · ' + (pair.due_at ? fmt(new Date(pair.due_at),{day:'numeric',month:'short'}) : t('comNoDate'))) :
              h('button',{type:'button',className:'btn',disabled,onClick:() => action('channel',{post_id:p.id,channel:other,action:'add'},p.id)},icon('plus'),channelMark(other),channel(other)),
            (p.validated || p.status === 'scheduled') && h('button',{type:'button',className:'btn',disabled,onClick:() => { if (window.confirm(t('comRemoveConfirm',{channel:channel(p.channel)}))) action('channel',{post_id:p.id,channel:p.channel,action:'remove'},p.id); }},icon('minus'),t('comRemove')),
            todo(p) && h('button',{type:'button',className:'btn',disabled,title:t('comDiscardHelp'),onClick:() => setConfirming(p)},icon('minus'),t('comDiscard')),
            h('span',{className:'comms-moves'},move('up',prev),move('down',next))]), syncing && h('span',{className:'comms-sync',role:'status'},t('comSync')));
        }))));
  }
  // Compact news never unfolds; the complete history is in the side panel.
  function Timeline({projects, onPick}) {
    const byDay = {};
    projects.forEach(p => (p.frise || []).forEach(d => {
      const row = byDay[d.day] || (byDay[d.day] = {items:[]});
      row.items.push(...d.items.map(i => Object.assign({project:p}, i)));
    }));
    const keys = Object.keys(byDay).filter(day => { const n = dayDistance(new Date(day + 'T12:00:00Z')); return n === 0 || n === 1; }).sort().reverse();
    if (!keys.length) return h('p',{className:'none'},t('timelineEmpty'));
    return h('div',{className:'timeline'},...keys.map(day => {
      const d = byDay[day];
      return h('div',{className:'timeline-day',key:day},
        h('h3',null,dayLabel(day).join(' · '),h('span',{className:'timeline-count'},d.items.length > 5 ? ' · ' + t('deliveries' + plural(d.items.length),{count:d.items.length}) : '')),
        ...d.items.slice(0, 5).map((i, n) => h('div',{className:'timeline-line',key:i.board + i.task_id + n},
          onPick && h('button',{type:'button',className:'news-project',onClick:() => onPick(i.project.slug)},text(i.project.name)),
          h('span',{className:'timeline-text',title:i.text},cardTitle(i, i.text)),
          cardId(i.board, i.task_id))));
    }));
  }
  function ProjectPicker({projects, selected, onChange, open, setOpen, single, disabled, onKeyboardSelect}) {
    const [query,setQuery] = useState(''), [active,setActive] = useState(0), root=useRef(null);
    useEffect(() => { if (!open && single) {setQuery('');setActive(0);} },[open,single]);
    useEffect(() => { if (!open) return; const outside=e => { if (root.current && !root.current.contains(e.target)) setOpen(false); }; document.addEventListener('pointerdown',outside); return () => document.removeEventListener('pointerdown',outside); },[open]);
    const fold = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const label = !selected.length ? t('historyProjects') : selected.length === 1 ? ((projects.find(p => p.slug === selected[0]) || {}).name || selected[0]) : t('historyMany',{count:selected.length});
    const matches = projects.filter(p=>fold(p.name + ' ' + p.slug).includes(fold(query.trim())));
    const choose = p => {onChange([p.slug]);setOpen(false);setQuery('');setActive(0);root.current.querySelector('.picker-toggle').focus();};
    const searchKey = e => {
      if (!single || (e.nativeEvent && e.nativeEvent.isComposing)) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); const next=Math.max(0,Math.min(matches.length-1,active+(e.key==='ArrowDown'?1:-1))); setActive(next);
        const options=root.current.querySelectorAll('.picker-choice'); if(options[next]) options[next].scrollIntoView({block:'nearest'});
      } else if (e.key === 'Enter') {e.preventDefault();e.stopPropagation();if(matches[active]) {choose(matches[active]); if(onKeyboardSelect) onKeyboardSelect();}}
    };
    return h('div',{className:'project-picker'+(single ? ' picker-single' : ''),ref:root,onKeyDown:e=>{if(single && open && e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);setQuery('');setActive(0);root.current.querySelector('.picker-toggle').focus();}}},h('div',{className:'picker-field'},
      h('button',{type:'button',className:'picker-toggle','aria-label':single ? t('project') : undefined,'aria-expanded':open,'aria-haspopup':'dialog',disabled:!!disabled,onClick:()=>setOpen(!open)},text(label)),
      !single && selected.length > 0 && h('button',{type:'button',className:'picker-clear','aria-label':t('historyClear'),onClick:()=>onChange([])},'×')),
      open && h('div',{className:'picker-popover',role:'dialog','aria-label':t('project')},
        h('input',{type:'search',value:query,'aria-label':t('historySearch'),placeholder:t('historySearch'),autoFocus:true,role:single?'combobox':undefined,'aria-expanded':single?true:undefined,'aria-controls':single?'request-project-options':undefined,'aria-activedescendant':single && matches[active]?'request-project-option-'+active:undefined,'aria-autocomplete':single?'list':undefined,onChange:e=>{setQuery(e.target.value);setActive(0);},onKeyDown:searchKey}),
        h('div',{className:'picker-options',id:single?'request-project-options':undefined,role:single?'listbox':undefined},...matches.map((p,i)=>single ? h('button',{type:'button',key:p.slug,id:'request-project-option-'+i,role:'option',className:'btn picker-choice','aria-selected':i===active,'data-chosen':selected.includes(p.slug),onMouseMove:()=>setActive(i),onClick:()=>choose(p)},text(p.name)) : h('label',{key:p.slug},h('input',{type:'checkbox',checked:selected.includes(p.slug),onChange:e=>onChange(e.target.checked ? [...selected,p.slug] : selected.filter(s=>s!==p.slug))}),text(p.name))))));
  }
  function HistoryPanel({initialProject, projects, close, onPick}) {
    const [selected,setSelected] = useState(initialProject ? [initialProject] : []), [day,setDay] = useState(''), [pickerOpen,setPickerOpen] = useState(false);
    const [result,setResult] = useState(null), [busy,setBusy] = useState(true), [error,setError] = useState('');
    const limit = () => Math.max(420, innerWidth - 80), clamp = w => Math.max(420, Math.min(limit(), Number(w) || 560));
    const [width,setWidth] = useState(() => clamp(storage.get('historyWidth',560)));
    const panel = useRef(null), drag = useRef(false), widthRef = useRef(width);
    const updateWidth = w => { const v = clamp(w); widthRef.current = v; setWidth(v); return v; };
    useEffect(() => { panel.current.focus(); const animation = !reduced() && MotionMini.animate(panel.current,{transform:['translateX(24px)','none'],opacity:[0,1]},{duration:0.2,ease:'easeOut'}); const resize=()=>updateWidth(widthRef.current); window.addEventListener('resize',resize); return ()=>{window.removeEventListener('resize',resize); if(animation) animation.cancel(); delete document.documentElement.dataset.pilotageResizing;}; },[]);
    useEffect(() => { let live=true; setBusy(true); setError(''); const params=new URLSearchParams(); if(day) params.set('day',day); if(selected.length) params.set('project',selected.join(',')); SDK.fetchJSON(API+'history'+(params.size ? '?'+params.toString() : '')).then(r=>{if(live)setResult(r);}).catch(e=>{if(live)setError(readError(e));}).finally(()=>{if(live)setBusy(false);}); return ()=>{live=false;}; },[day,selected]);
    const filter = value => {setResult(null);setDay('');setSelected(value);};
    const key = e => { if(e.key==='Escape'){e.preventDefault();e.stopPropagation(); if(pickerOpen) { setPickerOpen(false); panel.current.querySelector('.picker-toggle').focus(); } else close(); return;} if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || e.target.closest('.history-resize')) return; const target=e.key==='ArrowLeft' ? result && result.previous : e.key==='ArrowRight' ? result && result.next : null; if(target && !busy){e.preventDefault();setDay(target);} };
    return h('div',Object.assign({className:'history-overlay'},backdrop(() => { if (!drag.current) close(); })),
      h('div',{className:'history-panel',ref:panel,style:{'--history-width':width+'px'},role:'dialog','aria-modal':'true','aria-labelledby':'history-title',tabIndex:-1,onKeyDown:key},
        h('div',{className:'history-resize',role:'separator',tabIndex:0,'aria-orientation':'vertical','aria-label':t('historyWidth'),'aria-valuenow':Math.round(width),'aria-valuemin':420,'aria-valuemax':limit(),
          onPointerDown:e=>{drag.current=true;e.currentTarget.setPointerCapture(e.pointerId);document.documentElement.dataset.pilotageResizing='1';},onPointerMove:e=>{if(drag.current)updateWidth(innerWidth-e.clientX);},onPointerUp:e=>{if(!drag.current)return;updateWidth(innerWidth-e.clientX);storage.set('historyWidth',widthRef.current);drag.current=false;delete document.documentElement.dataset.pilotageResizing;},onPointerCancel:()=>{drag.current=false;delete document.documentElement.dataset.pilotageResizing;},onKeyDown:e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();storage.set('historyWidth',updateWidth(widthRef.current+(e.key==='ArrowLeft'?20:-20)));}}}),
        h('header',{className:'history-header'},h('h2',{id:'history-title'},t('history')),h(ProjectPicker,{projects,selected,onChange:filter,open:pickerOpen,setOpen:setPickerOpen}),h('button',{type:'button',className:'btn history-close','aria-label':t('close'),onClick:close},'×'),
          h('div',{className:'history-date'},h('button',{type:'button',className:'btn','aria-label':t('historyPrevious'),disabled:busy || !result || !result.previous,onClick:()=>setDay(result.previous)},'←'),h('span',{'aria-live':'polite'},result && result.day ? fmt(new Date(result.day+'T12:00:00Z'),{weekday:'long',day:'numeric',month:'long'}) : '—'),h('button',{type:'button',className:'btn','aria-label':t('historyNext'),disabled:busy || !result || !result.next,onClick:()=>setDay(result.next)},'→'))),
        h('div',{className:'history-body'},busy && !result && h('div',{'aria-busy':true},sk('80%','sk-title'),sk('65%','sk-title')),error && h('p',{role:'alert'},text(error)),
          result && !result.items.length && h('p',{className:'none'},t('historyEmpty')),
          result && result.items.length > 0 && h('div',{className:'timeline-day'},...result.items.map((i,n)=>h('div',{className:'timeline-line',key:i.board+i.task_id+n},h('button',{type:'button',className:'news-project',onClick:()=>{onPick(i.project.slug);close();}},text(i.project.name)),h('span',{className:'timeline-text',title:i.text},cardTitle(i, i.text)),cardId(i.board,i.task_id)))))));
  }
  // The four figures above Waiting on you (/metrics, docs/pilotage.md):
  // each tile gives its value over the chosen window and a 14-day curve; a tap lists it by project.
  const METRIC_DAYS = [1, 7, 14, 30];
  const num = (v, digits) => new Intl.NumberFormat(config.language === 'fr' ? 'fr-FR' : 'en-GB', {maximumFractionDigits:digits == null ? 1 : digits}).format(v);
  const duration = h_ => h_ == null ? '—' : h_ < 1 ? Math.max(1, Math.round(h_ * 60)) + ' min' : h_ < 48 ? num(h_) + ' h' : t('metricDaysValue',{value:num(h_ / 24)});
  const share = v => v == null ? '—' : Math.round(v * 100) + ' %';
  const many = (n, one, more) => num(n, 0) + ' ' + (plural(n) === 'Other' ? more : one);
  const METRICS = [
    {key:'livraisons', label:'metricDeliveries', value:(m,d) => t('metricPerDay',{value:num(m.livraisons / d)}), sub:(m,d) => t('metricDeliveredIn',{count:many(m.livraisons,t('metricDeliveredOne'),t('metricDeliveredOther')),days:d}),
      curve:c => c.livraisons, row:(p,d) => [t('metricPerDayShort',{value:num(p.livraisons / d)}), many(p.livraisons,t('metricCardOne'),t('metricCardOther'))], has:p => p.livraisons},
    {key:'idee_livraison_h', label:'metricLeadTime', value:m => duration(m.idee_livraison_h), sub:() => t('metricLeadTimeSub'),
      curve:c => c.idee_livraison_h, row:p => [duration(p.idee_livraison_h), many(p.livraisons,t('metricCardOne'),t('metricCardOther'))], has:p => p.livraisons},
    {key:'attente_h', label:'metricWaiting', value:m => duration(m.attente_h), sub:m => t('metricWaitingSub' + plural(m.attentes),{count:many(m.attentes,t('metricQuestionOne'),t('metricQuestionOther'))}),
      curve:c => c.attente_h, row:p => [duration(p.attente_h), many(p.attentes,t('metricQuestionOne'),t('metricQuestionOther'))], has:p => p.attentes},
    {key:'reprise', label:'metricRetry', value:m => share(m.reprise), sub:m => m.essais ? t('metricRetries' + plural(m.reprises),{reprises:num(m.reprises,0),essais:num(m.essais,0)}) : t('metricNoRetries'),
      curve:c => c.reprise, row:p => [share(p.reprise), t('metricOutOf',{reprises:num(p.reprises,0),essais:num(p.essais,0)})], has:p => p.essais}
  ];
  function Curve({values, days}) {
    const W = 140, H = 36, known = values.filter(v => v != null), max = Math.max(...known, 0) || 1;
    const x = i => (i / Math.max(values.length - 1, 1)) * W, y = v => H - 3 - (v / max) * (H - 6);
    let d = '', pen = false;
    values.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; });
    const last = values.length - 1, lastKnown = values.map((v, i) => v == null ? -1 : i).filter(i => i >= 0).pop();
    return h('svg',{className:'pulse-curve',viewBox:'0 0 ' + W + ' ' + H,preserveAspectRatio:'none','aria-hidden':true},
      days && h('rect',{className:'pulse-window',x:x(Math.max(0, last - days + 1)) - 2,y:0,width:W - x(Math.max(0, last - days + 1)) + 2,height:H}),
      known.length ? h('path',{d,pathLength:1}) : null,
      // a lone day (no value on either side) would draw nothing: give it a dot
      ...values.map((v, i) => v != null && i !== lastKnown && values[i - 1] == null && values[i + 1] == null ? h('circle',{key:i,className:'lone',cx:x(i),cy:y(v),r:1.6}) : null),
      lastKnown != null && h('circle',{cx:x(lastKnown),cy:y(values[lastKnown]),r:2.4}));
  }
  function MetricError({error, retry, stale, label}) {
    const [open,setOpen] = useState(false), [busy,setBusy] = useState(false), root = useRef(null), trigger = useRef(null), pending = useRef(false);
    useEffect(() => {
      if (!open) return;
      const outside = e => { if (root.current && !root.current.contains(e.target)) setOpen(false); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); trigger.current && trigger.current.focus(); } };
      document.addEventListener('pointerdown',outside); document.addEventListener('keydown',key);
      return () => { document.removeEventListener('pointerdown',outside); document.removeEventListener('keydown',key); };
    }, [open]);
    const run = async () => { if (pending.current) return; pending.current=true; setBusy(true); try { await retry(); } finally { pending.current=false; setBusy(false); } };
    return h('span',{className:'metric-error',ref:root},
      h('button',{type:'button',ref:trigger,className:'metric-error-trigger','aria-label':label,'aria-expanded':open,'aria-haspopup':'dialog',onClick:()=>setOpen(v=>!v)},icon('manque')),
      open && h('span',{className:'metric-error-popover',role:'dialog','aria-label':label},
        h('strong',null,t('metricsReadFailed')),h('span',null,text(error)),stale && h('span',null,t('metricsStale')),
        h('button',{type:'button',className:'btn',disabled:busy,onClick:run},t('readRetry'))));
  }
  function Pulse({metrics, metricPending, days, onDays, onPick, indicators, indicatorError, onIndicatorRetry, metricError, onMetricRetry}) {
    const [open, setOpen] = useState(null), box = useRef(null);
    useEffect(() => { const runs = enter(box.current ? box.current.querySelectorAll('.pulse-tile') : [], 0.06); return () => runs && runs.forEach(r => r.cancel()); }, [metrics != null]);
    const w = metrics && metrics.window, shown = metrics && METRICS.find(m => m.key === open);
    return h('section',{className:'pulse',ref:box,'aria-label':t('metricAria')},
      h('div',{className:'pulse-head'},h('span',{className:'pulse-title'},h('span',{className:'eyebrow'},t('metricPace')),metricError && h(MetricError,{error:metricError,retry:onMetricRetry,stale:!!metrics,label:t('metricsErrorLabel')})),
        h('label',{className:'pulse-days'},t('metricOver'),h('select',{value:String(days),onChange:e => onDays(Number(e.target.value)),title:t('metricPeriod')},
          ...METRIC_DAYS.map(d => h('option',{key:d,value:String(d)},t('rackDays',{days:d})))),h('small',null,t('metricCurves'))),
        h('span',{className:'pulse-title compact-autonomy'},h('span',{className:'eyebrow'},t('indEyebrow')),indicatorError && h(MetricError,{error:indicatorError,retry:onIndicatorRetry,stale:!!indicators,label:t('indicatorErrorLabel')}))),
      h('div',{className:'pulse-tiles',role:(!metrics && metricPending) || indicators?.pending ? 'status' : undefined,'aria-busy':(!metrics && metricPending) || indicators?.pending || undefined,'aria-label':(!metrics && metricPending) || indicators?.pending ? t('sheetLoading') : undefined},...METRICS.map(m => h('button',{key:m.key,type:'button',className:'pulse-tile' + (open === m.key ? ' on' : ''),'aria-expanded':open === m.key,disabled:!w,
          onClick:() => setOpen(open === m.key ? null : m.key)},
        h('span',{className:'pulse-label'},text(t(m.label))),
        h('b',{className:'pulse-value'},w ? text(m.value(w, metrics.days)) : metricPending ? sk('60%','sk-title') : '—'),
        w && h('small',{className:'pulse-sub'},text(m.sub(w, metrics.days))),
        w && h(Curve,{values:metrics.curve.map(m.curve),days:Math.min(metrics.days, 14)}))),
        ...indicatorTiles(indicators)),
      indicators && indicators.failed && h(ReadFailed,{what:t('indFailed'),retry:onIndicatorRetry}),
      shown && h('div',{className:'pulse-detail'},
        h('h3',null,text(t('metricByProject',{label:t(shown.label)})),h('small',null,' · ' + t('rackDays',{days:metrics.days}))),
        ...metrics.projects.filter(shown.has).map(p => h('div',{key:p.slug || p.name,className:'pulse-row'},
          p.slug && onPick ? h('button',{type:'button',className:'news-project',onClick:() => onPick(p.slug)},text(p.name)) : h('span',{className:'news-project'},text(p.name)),
          ...shown.row(p, metrics.days).map((v, i) => h(i ? 'small' : 'b',{key:i},text(v))))),
        !metrics.projects.some(shown.has) && h('p',{className:'none'},t('metricEmpty'))));
  }
  const IND_TABS = ['delivery','autonomy','flow','goals'];
  const IND_FIELDS = {
    deliveries:{label:'indDelivered',tab:'delivery'}, without_owner:{label:'indWithout',field:'without_owner_pct',tab:'delivery',kind:'pct',min:true},
    tokens_per_card:{label:'indTokens',tab:'delivery',kind:'compact'}, cost_per_card_usd:{label:'indCost',tab:'delivery',kind:'money'},
    autonomy:{label:'indRequests',short:'indRequestsShort',field:'autonomy_pct',tab:'autonomy',kind:'pct',min:true}, approvals:{label:'indApprovals',tab:'autonomy'},
    correction:{label:'indCorrection',field:'correction_pct',tab:'autonomy',kind:'pct'}, parallelism:{label:'indParallel',tab:'flow',kind:'times',min:true},
    blocked_s:{label:'indBlocked',tab:'flow',kind:'seconds'}, relaunch_minutes:{label:'indRelaunch',field:'relaunch_s',tab:'flow',kind:'seconds'}
  };
  const indValue = (v, kind) => {
    if (v == null || !Number.isFinite(Number(v))) return t('unmeasured');
    if (kind === 'pct') return num(v) + ' %';
    if (kind === 'times') return num(v) + ' ×';
    if (kind === 'money') return new Intl.NumberFormat(config.language === 'fr' ? 'fr-FR' : 'en-US',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:2}).format(v);
    if (kind === 'compact') return new Intl.NumberFormat(config.language === 'fr' ? 'fr-FR' : 'en-US',{notation:'compact',maximumFractionDigits:1}).format(v);
    if (kind === 'seconds') return v < 60 ? num(v,0) + ' s' : duration(v / 3600);
    return num(v,0);
  };
  const indRead = (w, key) => w && w[IND_FIELDS[key].field || key];
  const indMissed = d => (d && Array.isArray(d.missed) ? d.missed : []);
  const indBadge = d => { const n = indMissed(d).length, label = t('indMissed' + plural(n),{count:n}); return n ? h('span',{className:'ind-badge',role:'img','aria-label':label,title:label},icon('manque')) : null; };
  const indGoal = (d, key) => {
    const goal = d && d.goals && d.goals[key], f = IND_FIELDS[key];
    if (goal == null || !f) return null;
    return t('indGoal',{op:f.min ? '≥' : '≤',value:indValue(key === 'relaunch_minutes' ? goal * 60 : goal,f.kind)});
  };
  function indicatorTiles(d) {
    const w = d && d.window, first = d && !w && d.warming;
    return ['without_owner','autonomy','parallelism','tokens_per_card'].map(key => {
      const f = IND_FIELDS[key], goal = indGoal(d,key), missed = !d?.pending && indMissed(d).includes(key);
      const sub = key === 'without_owner' && w && w.without_owner != null && w.deliveries != null ? t('indOf',{n:num(w.without_owner,0),total:num(w.deliveries,0)}) : key === 'autonomy' && w && w.requests ? t('indRequest' + plural(w.requests),{count:num(w.requests,0)}) : '';
      const daily = d && Array.isArray(d.daily) ? d.daily.map(row=>indRead(row,key)) : [];
      return h('div',{key,className:'pulse-tile pulse-indicator'},h('span',{className:'pulse-label'},text(t(f.short || f.label))),
        h('b',{className:'pulse-value' + (missed ? ' ind-missed' : '')},(first || d?.pending) ? sk('60%','sk-title') : text(indValue(indRead(w,key),f.kind))),
        sub && h('small',{className:'pulse-sub'},text(sub)), goal && h('small',{className:'pulse-sub' + (missed ? ' ind-missed' : '')},text(goal + (missed ? ' · ' + t('indMissed') : ''))),
        daily.length > 0 && h(Curve,{values:daily,days:Math.min(daily.length,14)}));
    });
  }
  function IndicatorsTable({columns, rows}) {
    return h('table',{className:'ind-table'},h('thead',null,h('tr',null,...columns.map((c,i) => h('th',{key:i,scope:'col',className:i ? 'ind-num' : ''},text(t(c)))))),
      h('tbody',null,...rows.map((row,i) => h('tr',{key:i},...row.map((cell,j) => h('td',{key:j,'data-label':t(columns[j]),className:j ? 'ind-num' : ''},cell))))));
  }
  // The smallest round step that covers the values in two: 0, 40, 80 rather than 0, 37, 74.
  const TREND_SECONDS = [1,2,5,10,15,30,60,120,300,600,900,1800,3600,7200,10800,14400,21600,43200,86400];
  function trendStep(half, kind) {
    if (kind === 'seconds' && half <= 86400) return TREND_SECONDS.find(v => v >= half);
    const power = 10 ** Math.floor(Math.log10(half)), whole = v => kind || Number.isInteger(v);
    return [1,1.5,2,2.5,3,4,5,6,8,10].map(v => Number((v*power).toPrecision(3))).find(v => v >= half*.9999 && whole(v)) || 1;
  }
  function TrendChart({label, kind, values, dates, goal, goalText, bars, minimum, onRange, loading, pending}) {
    const [selected,setSelected] = useState(null), [brush,setBrush] = useState(null), drag = useRef(null);
    const n = values.length, active = selected == null ? n-1 : Math.min(selected,n-1);
    const measured = v => v != null && Number.isFinite(Number(v));
    const numbers = values.filter(measured).map(Number), bounds = goal == null ? numbers : [...numbers,Number(goal)];
    const share = minimum && kind === 'pct', low = share ? Math.min(80,Math.floor(Math.min(...bounds)/10)*10) : 0;
    const step = share ? (100-low)/2 : trendStep((Math.max(...bounds) || 1)/2,kind), high = low + 2*step;
    const slot = 1000/n, x = i => (i+.5)*slot, y = v => 100 - 100 * (Number(v)-low)/(high-low);
    const todayKey = dayKey(new Date());
    const readout = (dates[active] === todayKey ? t('indTrendToday') : fmt(new Date(dates[active]+'T12:00:00Z'),{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})) + (pending && !measured(values[active]) ? '' : ' · ' + indValue(values[active],kind));
    let pen = false, path = '';
    values.forEach((v,i)=>{ if (!measured(v)) { pen=false; return; } path += (pen?' L':' M')+x(i)+' '+y(v); pen=true; });
    const ticks = [high,low+step,low];
    const indexAt = e => { const r=e.currentTarget.getBoundingClientRect(); return Math.max(0,Math.min(n-1,Math.floor((e.clientX-r.left)/r.width*n))); };
    const pick = e => setSelected(indexAt(e));
    const boundsText = b => { const lo=Math.min(b.from,b.to), hi=Math.max(b.from,b.to), date=i=>fmt(new Date(dates[i]+'T12:00:00Z'),{day:'numeric',month:'short',timeZone:'UTC'}); return date(lo)+' → '+date(hi)+' · '+t('indBrush'+plural(hi-lo+1),{count:hi-lo+1}); };
    const down = e => { if (e.button != null && e.button !== 0) return; const i=indexAt(e); setSelected(i); drag.current={x:e.clientX,y:e.clientY,index:i,id:e.pointerId,mode:''}; if(onRange) setBrush({from:i,to:i}); if(e.pointerType==='mouse' && e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); };
    const move = e => { const d=drag.current; if (!d) { if(e.pointerType==='mouse') pick(e); return; } const dx=e.clientX-d.x, dy=e.clientY-d.y; if (!d.mode && Math.max(Math.abs(dx),Math.abs(dy))>8) { d.mode=Math.abs(dx)>Math.abs(dy)?'horizontal':'vertical'; if(d.mode==='horizontal' && e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(d.id); if(d.mode==='vertical') setBrush(null); } if(d.mode==='horizontal') { const i=indexAt(e); setSelected(i); if(onRange) setBrush({from:d.index,to:i}); } };
    const cancel = () => { drag.current=null; setBrush(null); };
    const up = e => { const d=drag.current; cancel(); if(d && d.mode==='horizontal' && onRange) { const i=indexAt(e); onRange(dates[Math.min(d.index,i)],dates[Math.max(d.index,i)]); } };
    const keyDown = e => { if(e.key==='Escape') { if (drag.current || brush) { e.preventDefault(); e.stopPropagation(); cancel(); } return; } let i=active; if(e.key==='ArrowLeft') i--; else if(e.key==='ArrowRight') i++; else if(e.key==='Home') i=0; else if(e.key==='End') i=n-1; else return; e.preventDefault(); setSelected(Math.max(0,Math.min(n-1,i))); };
    const indices = [0,Math.round((n-1)/3),Math.round(2*(n-1)/3),n-1];
    return h('article',{className:'ind-trend-card','aria-busy':pending || undefined},h('header',{className:'ind-trend-head'},h('strong',null,label),h('span',null,brush ? boundsText(brush) : readout)),
      h('div',{className:'ind-trend-body'},h('div',{className:'ind-trend-y',style:{width:Math.max(...ticks.map(v=>indValue(v,kind).length))+'ch'}},...ticks.map(v=>h('span',{key:v,style:{top:y(v)+'%'}},indValue(v,kind)))),
        h('div',{className:'ind-trend-plot',role:'slider',tabIndex:0,'aria-label':label,'aria-valuemin':0,'aria-valuemax':n-1,'aria-valuenow':active,'aria-valuetext':readout,onKeyDown:keyDown,
          style:{touchAction:'pan-y',cursor:onRange?'crosshair':undefined},onPointerMove:move,onPointerLeave:e=>{if(e.pointerType==='mouse' && !drag.current) setSelected(null);},onPointerDown:down,onPointerUp:up,onPointerCancel:cancel},
          loading && loadingBox(t('sheetLoading'),'ind-trend-wait',sk('80%','sk-title'),sk('55%','sk-title')),
          brush ? h('span',{className:'ind-trend-brush',style:{left:(100*Math.min(brush.from,brush.to)/n)+'%',width:(100*(Math.abs(brush.to-brush.from)+1)/n)+'%'}}) : selected != null && h('span',{className:'ind-trend-hover',style:{left:(100*active/n)+'%',width:(100/n)+'%'}}),
          (brush || selected != null) && h('span',{className:'ind-trend-tag',style:{left:((brush ? (Math.min(brush.from,brush.to)+Math.max(brush.from,brush.to)+1)/2 : active+.5)*100/n)+'%',transform:'translateX(-'+((brush ? (Math.min(brush.from,brush.to)+Math.max(brush.from,brush.to)+1)/2 : active+.5)*100/n)+'%)'}},brush ? boundsText(brush) : readout),
          brush && h('span',{className:'ind-trend-dim',style:{left:0,width:(100*Math.min(brush.from,brush.to)/n)+'%'}}),
          brush && h('span',{className:'ind-trend-dim',style:{left:(100*(Math.max(brush.from,brush.to)+1)/n)+'%',right:0}}),
          ...values.map((v,i)=>!loading && !measured(v) && h('span',{key:i,className:'ind-trend-hole',style:{left:(100*i/n)+'%',width:(100/n)+'%'}})),
          h('svg',{viewBox:'0 0 1000 100',preserveAspectRatio:'none','aria-hidden':'true'},
            ...ticks.map(v=>h('line',{key:'grid-'+v,x1:0,x2:1000,y1:y(v),y2:y(v),className:'ind-trend-gridline',vectorEffect:'non-scaling-stroke'})),
            goal != null && h('line',{x1:0,x2:1000,y1:y(goal),y2:y(goal),className:'ind-trend-goal',vectorEffect:'non-scaling-stroke'}),
            !bars && h('path',{className:'ind-trend-line',d:path,vectorEffect:'non-scaling-stroke'}),
            ...values.map((v,i)=>measured(v) && (bars ? h('line',{key:'value-'+i,className:'ind-trend-bar' + (selected === i ? ' ind-trend-on' : ''),x1:x(i),x2:x(i),y1:100,y2:v===0 ? 98 : y(v),'data-zero':v===0,strokeWidth:slot*.62,opacity:dates[i]===todayKey?.5:1}) : h('line',{key:'value-'+i,className:'ind-trend-dot' + (selected === i ? ' ind-trend-on' : ''),x1:x(i),x2:x(i),y1:y(v),y2:y(v),vectorEffect:'non-scaling-stroke',opacity:dates[i]===todayKey?.5:1}))),
            selected != null && h('line',{x1:x(active),x2:x(active),y1:0,y2:100,className:'ind-trend-guide',vectorEffect:'non-scaling-stroke'}))),
        h('div',{className:'ind-trend-x'},...indices.map(i=>h('span',{key:i,style:i===0?{left:0}:i===n-1?{right:0}:{left:x(i)/10+'%',transform:'translateX(-50%)'}},fmt(new Date(dates[i]+'T12:00:00Z'),{day:'numeric',month:'short',timeZone:'UTC'}))))),
      goalText && h('footer',null,h('span',{className:'ind-trend-swatch'}),goalText));
  }
  function IndicatorsTrend({d, keys, onRange}) {
    const dates = d && (d.dates || (Array.isArray(d.daily) && d.daily.map(row=>row.day))), daily = Array.isArray(d?.daily) ? d.daily : d?.pending && Array.isArray(dates) ? dates.map(()=>null) : null;
    if (!Array.isArray(daily) || !daily.length) return null;
    const enough = key => daily.filter(row=>indRead(row,key)!=null && Number.isFinite(Number(indRead(row,key)))).length >= 2;
    const missing = keys.filter(k=>!enough(k)), day = key => fmt(new Date(key+'T12:00:00Z'),{day:'numeric',month:'short',timeZone:'UTC'});
    return h('section',{className:'ind-trend'},h('h2',null,t('indTrend')),h('p',{className:'caption'},dates.at(-1) === dayKey(new Date()) ? t('indTrendDays',{days:daily.length}) : day(dates[0])+' → '+day(dates.at(-1))),
      h('div',{className:'ind-trend-grid'},...keys.filter(key=>enough(key) || !Array.isArray(d.daily)).map(key=>{const f=IND_FIELDS[key], goal=d.goals && d.goals[key]; return h(TrendChart,{key,onRange,loading:!enough(key),pending:d.pending,label:t(f.label),kind:f.kind,minimum:f.min,values:daily.map(row=>indRead(row,key)),dates,goal:goal == null ? null : goal*(key==='relaunch_minutes'?60:1),goalText:indGoal(d,key),bars:['deliveries','approvals','blocked_s'].includes(key)});})),
      Array.isArray(d.daily) && missing.length>0 && h('p',{className:'caption'},t('indTrendFew',{labels:missing.map(k=>t(IND_FIELDS[k].label)).join(', ')})),keys.includes('tokens_per_card') && enough('tokens_per_card') && h('p',{className:'caption'},t('indTrendUsage')));
  }
  function pendingIndicators(old, known, days, range, todayKey) {
    const end = range ? range.end : todayKey;
    const date = new Date(end + 'T12:00:00Z');
    const start = range ? range.start : (() => { const d = new Date(date); d.setUTCDate(d.getUTCDate() - Math.max(days,14) + 1); return d.toISOString().slice(0,10); })();
    const dates = [];
    for (let d = new Date(start + 'T12:00:00Z'); d <= date; d.setUTCDate(d.getUTCDate()+1)) {
      dates.push(d.toISOString().slice(0,10));
    }
    return {pending:true, warming:true, window:null, previous:null, projects:[], cards:[], approvals:{rules:[]}, dates, daily:dates.every(key => known.has(key)) ? dates.map(key => known.get(key)) : null, goals:old?.goals || {}, missed:old?.missed || []};
  }
  function IndicatorsView({indicators:d, error, retry, days, onDays, point, onPoint, onBack, onPick, range, onRange, onUndo, canUndo}) {
    const [from,setFrom] = useState(range?.start || ''), [to,setTo] = useState(range?.end || '');
    useEffect(() => { setFrom(range?.start || ''); setTo(range?.end || ''); }, [range?.start,range?.end]);
    const [showAll,setShowAll] = useState(false), [showProjects,setShowProjects] = useState(false), tab = IND_TABS.includes(point) ? point : 'delivery';
    const labels = {delivery:'indDelivery',autonomy:'indAutonomy',flow:'indFlow',goals:'indGoals'};
    const pending = !!d?.pending, w = d && d.window, prev = d && d.previous, approvals = (d && d.approvals) || {};
    const choose = key => { onPoint(key); setShowAll(false); setShowProjects(false); };
    const keyDown = (e,i) => { let n; if (e.key === 'ArrowRight') n=(i+1)%IND_TABS.length; else if (e.key === 'ArrowLeft') n=(i+IND_TABS.length-1)%IND_TABS.length; else if (e.key === 'Home') n=0; else if (e.key === 'End') n=IND_TABS.length-1; else return; e.preventDefault(); choose(IND_TABS[n]); e.currentTarget.parentElement.querySelectorAll('[role=tab]')[n].focus(); };
    const since = d && d.recorded_since != null && d.start != null && d.recorded_since > d.start && d.recorded_since < d.end ? t('indSince',{date:fmt(new Date(d.recorded_since*1000),{day:'numeric',month:'short'})}) : '';
    const sub = key => !w ? '' : key === 'deliveries' ? t('indCompleted',{completed:indValue(w.completed),abandoned:indValue(w.abandoned)}) : key === 'without_owner' ? t('indOf',{n:indValue(w.without_owner),total:indValue(w.deliveries)}) : key === 'tokens_per_card' ? t('indTasks') : key === 'cost_per_card_usd' ? t('indPrice') : key === 'autonomy' ? [t('indRequest'+plural(w.requests),{count:indValue(w.requests)}),since].filter(Boolean).join(' · ') : key === 'approvals' ? [approvals.unanswered ? t('indUnanswered',{count:num(approvals.unanswered,0)}) : '',approvals.denied ? t('indDenied',{count:num(approvals.denied,0)}) : '',since].filter(Boolean).join(' · ') : key === 'correction' ? t('indFollow'+plural(w.follow_ups),{count:indValue(w.follow_ups)}) : key === 'blocked_s' ? [w.waits == null ? '' : t('indWait'+plural(w.waits),{count:num(w.waits,0)}),since].filter(Boolean).join(' · ') : key === 'relaunch_minutes' ? t('indRelaunch'+plural(w.relaunches),{count:indValue(w.relaunches)}) : '';
    const figures = {delivery:['deliveries','without_owner','tokens_per_card','cost_per_card_usd'],autonomy:['autonomy','approvals','correction','without_owner'],flow:['parallelism','blocked_s','relaunch_minutes']}[tab] || [];
    const projectRows = (d && d.projects || []).map(p => [p.slug ? h('button',{type:'button',className:'news-project',onClick:() => onPick(p.slug)},text(p.name)) : text(p.name || t('noProject')),...(tab === 'delivery' ? ['deliveries','without_owner','cost_per_card_usd'] : tab === 'autonomy' ? ['autonomy','correction','requests'] : ['parallelism','relaunch_minutes']).map(k => k === 'requests' ? indValue(p.requests) : indValue(indRead(p,k),IND_FIELDS[k].kind))]);
    const projectCols = tab === 'delivery' ? ['indProject','indDelivered','indWithout','indCost'] : tab === 'autonomy' ? ['indProject','indRequests','indCorrection','indRequestCount'] : ['indProject','indParallel','indRelaunch'];
    const cards = d && d.cards || [], allGoals = Object.keys(IND_FIELDS).filter(k => d && d.goals && d.goals[k] != null);
    return h('div',{className:'ind-view'},h('header',{className:'pane-bar ind-header'},h('button',{type:'button',className:'pane-back','aria-label':t('historyBack'),onClick:onBack},'←'),h('h1',null,t('indTitle')),
      h('label',null,t('metricOver'),h('select',{value:range?'custom':String(days),onChange:e=>onDays(Number(e.target.value)),title:t('metricPeriod')},range && h('option',{value:'custom',disabled:true},config.language==='fr'?'Personnalisée':'Custom'),...METRIC_DAYS.map(n=>h('option',{key:n,value:String(n)},t('rackDays',{days:n}))))),
      d && (d.generated_at || pending) && h('small',{className:'ind-computed'},d.generated_at ? t('indComputed',{time:formatTime(new Date(d.generated_at*1000))}) : sk('100%')),
      h('form',{className:'ind-range',onSubmit:e=>{e.preventDefault(); if(from && to && from<=to && to<=dayKey(new Date()) && onRange) onRange(from,to);}},
        h('label',null,config.language==='fr'?'Du ':'From ',h('input',{type:'date',required:true,value:from,max:to||dayKey(new Date()),onChange:e=>setFrom(e.target.value)})),
        h('label',null,config.language==='fr'?' au ':' to ',h('input',{type:'date',required:true,value:to,min:from||undefined,max:dayKey(new Date()),onChange:e=>setTo(e.target.value)})),
        h('button',{type:'submit'},config.language==='fr'?'Appliquer':'Apply'),canUndo && h('button',{type:'button',className:'ind-undo',onClick:onUndo},config.language==='fr'?'Annuler':'Undo')),
      d && d.warming && loadingBox(t('indUpdating'),'ind-refresh',sk('100%'))),
      error && h(MetricError,{error,retry,stale:!!d,label:t('indicatorErrorLabel')}),
      d && d.failed ? h(ReadFailed,{what:t('indFailed'),retry}) : null,
      d && d.errors && d.errors.length ? h('p',{className:'caption'},text(t('indErrors',{errors:d.errors.map(e => t('indError' + e[0].toUpperCase() + e.slice(1))).join(', ')}))) : null,
      h('div',{role:'tablist',className:'op-index ind-tabs','aria-label':t('indTitle')},...IND_TABS.map((key,i)=>h('button',{type:'button',key,id:'ind-tab-'+key,role:'tab','aria-selected':tab===key,'aria-controls':'ind-panel-'+key,tabIndex:tab===key?0:-1,className:'op-chip',onClick:()=>choose(key),onKeyDown:e=>keyDown(e,i)},t(labels[key]),key==='goals' && indBadge(d)))),
      h('div',{role:'tabpanel',id:'ind-panel-'+tab,'aria-labelledby':'ind-tab-'+tab,className:'ind-panel'},
        (w || pending) && figures.length > 0 && h('div',{className:'ind-figures'},...figures.map(key=>{const f=IND_FIELDS[key], v=indRead(w,key), before=indRead(prev,key), goal=indGoal(d,key), missed=!pending && indMissed(d).includes(key); return h('div',{key,className:'ind-figure'},h('span',null,t(f.label)),h('strong',null,pending ? sk('60%','sk-title') : indValue(v,f.kind)),pending ? h('small',null,sk('80%')) : sub(key) && h('small',null,text(sub(key))),pending ? h('small',null,sk('65%')) : before != null && h('small',null,text(t('indBefore',{value:indValue(before,f.kind)}))),goal && h('small',{className:missed?'ind-missed':''},text(goal+(missed?' · '+t('indMissed'):''))));})),
        (w || pending) && tab !== 'goals' && h(IndicatorsTrend,{d,keys:figures,onRange}),
        pending && tab !== 'goals' && h('section',{'aria-busy':true,role:'status','aria-label':t('sheetLoading')},h(IndicatorsTable,{columns:projectCols,rows:Array.from({length:6},()=>projectCols.map(()=>sk('70%','sk-title')))})),
        w && tab !== 'goals' && projectRows.length > 0 && h('section',null,h(IndicatorsTable,{columns:projectCols,rows:projectRows.slice(0,showProjects ? projectRows.length : 6)}),
          !showProjects && projectRows.length > 6 && h('button',{type:'button',className:'btn ind-more',onClick:() => setShowProjects(true)},t('indShowAll',{count:projectRows.length}))),
        pending && tab === 'delivery' && h('section',null,h('h2',null,t('indCards')),h(IndicatorsTable,{columns:['indCard','indResult','indWhen','indRuns','indAgentTime','indTokenLabel','indCostLabel'],rows:Array.from({length:6},()=>Array.from({length:7},()=>sk('70%','sk-title')))})),
        w && tab === 'delivery' && cards.length > 0 && h('section',null,h('h2',null,t('indCards')),h(IndicatorsTable,{columns:['indCard','indResult','indWhen','indRuns','indAgentTime','indTokenLabel','indCostLabel'],rows:cards.slice(0,showAll?cards.length:10).map(c=>[cardTitle(c,c.title),t(c.question?'indQuestion':c.outcome==='abandoned'?'indAbandoned':'indDeliveredResult'),c.at?when(c.at):t('unmeasured'),indValue(c.runs),indValue(c.active_s,'seconds'),indValue(c.tokens,'compact'),indValue(c.cost_usd,'money')])}),!showAll && cards.length>10 && h('button',{type:'button',className:'btn ind-more',onClick:()=>setShowAll(true)},t(d.cards_total > cards.length ? 'indShowLatest' : 'indShowAll',{count:cards.length}))),
        pending && tab === 'autonomy' && h('section',null,h('h2',null,t('indRepeated')),h(IndicatorsTable,{columns:['indRule','indChoice','indTimes','indLast'],rows:Array.from({length:6},()=>Array.from({length:4},()=>sk('70%','sk-title')))})),
        w && tab === 'autonomy' && h('section',null,h('h2',null,t('indRepeated')),(approvals.rules || []).length ? h(IndicatorsTable,{columns:['indRule','indChoice','indTimes','indLast'],rows:approvals.rules.map(r=>[text(r.label),text(r.choice),indValue(r.count),r.last?when(r.last):t('unmeasured')])}) : h('p',{className:'caption'},t('indNoRepeated'))),
        tab === 'goals' && h('section',null,h(IndicatorsTable,{columns:['indIndicator','indPeriod','indPrevious','indGoalLabel','indStatus'],rows:allGoals.map(key=>{const f=IND_FIELDS[key], value=indRead(w,key), missed=indMissed(d).includes(key); return [h('button',{type:'button',className:'news-project',onClick:()=>choose(f.tab)},t(f.label)),pending ? sk('60%','sk-title') : indValue(value,f.kind),pending ? sk('60%','sk-title') : indValue(indRead(prev,key),f.kind),indValue(key==='relaunch_minutes'?d.goals[key]*60:d.goals[key],f.kind),pending ? sk('60%','sk-title') : h('span',{className:missed?'ind-missed':''},t(value==null?'indNotMeasured':missed?'indImprove':'indReached'))];})}),h(IndicatorsTrend,{d,keys:allGoals,onRange}),h('p',{className:'caption'},t('indGoalConfig'))),
        h('details',{className:'figures-how'},h('summary',null,t('figuresHow')),h('ul',null,...t({delivery:'indHowDelivery',autonomy:'indHowAutonomy',flow:'indHowFlow',goals:'indHowGoals'}[tab]).split('|').map(line => h('li',{key:line},text(line)))))));
  }
  // The card's sheet, laid out like the Kanban's task dialog: body, comments, attachments (image thumbnails,
  // click to enlarge) and history on the left, properties on the right. Full screen under 500 px. A card that
  // waits on the owner gets the card row's reply field under its comments (owner, 19/12).
  const RICH = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/;
  const raw = v => v;
  const rich = s => String(s || '').split(RICH).flatMap((part, i) => /^\*\*[^*]+\*\*$/.test(part) ? [h('strong',{key:i},...linked(part.slice(2, -2), raw))]
    : /^`[^`]+`$/.test(part) ? [h('code',{key:i},...linked(part.slice(1, -1), raw))] : linked(part, raw, i + '-'));
  // A card text as blocks (owner, 20/12: « le corps du ticket est illisible […] pas assez de contraste entre les
  // catégories »): a line opening with « **Label:** » starts a field with its own heading, numbered and dashed
  // lines become lists, « > » lines a quote, blank lines separate paragraphs. Inline marks stay rich().
  const FIELD = /^\*\*([^*\n]{1,60}?)\s*:?\*\*\s*:?\s*(.*)$/, OL = /^\s*\d+[.)]\s+(.*)$/, UL = /^\s*[-*•]\s+(.*)$/;
  function richBody(s) {
    const fields = [], open = label => { const f = {label, blocks:[]}; fields.push(f); return f; };
    let field = open(null), block = null;
    const push = (kind, line) => { if (!block || block.kind !== kind) { block = {kind, lines:[]}; field.blocks.push(block); } block.lines.push(line); };
    for (const line of String(s || '').replace(/\r\n?/g, '\n').split('\n')) {
      const m = FIELD.exec(line.trim());
      if (m && /:\s*\*\*|\*\*\s*:/.test(line)) { field = open(m[1]); block = null; if (m[2]) push('p', m[2]); }
      else if (!line.trim()) block = null;
      else if (OL.test(line)) push('ol', OL.exec(line)[1]);
      else if (UL.test(line)) push('ul', UL.exec(line)[1]);
      else if (/^\s*>/.test(line)) push('quote', line.replace(/^\s*>\s?/, ''));
      else if (/^#{1,4}\s/.test(line)) { block = null; push('h', line.replace(/^#{1,4}\s+/, '')); block = null; }
      else push('p', line);
    }
    const lines = ls => ls.flatMap((l, i) => i ? [h('br',{key:'br' + i}), ...rich(l)] : rich(l));
    const render = (b, i) => b.kind === 'ol' || b.kind === 'ul' ? h(b.kind,{key:i},...b.lines.map((l, j) => h('li',{key:j},...rich(l))))
      : b.kind === 'quote' ? h('blockquote',{key:i},...lines(b.lines)) : b.kind === 'h' ? h('h4',{key:i},...rich(b.lines[0])) : h('p',{key:i},...lines(b.lines));
    return fields.filter(f => f.label || f.blocks.length).map((f, i) => h('div',{key:i,className:'rich-field'},
      f.label && h('div',{className:'rich-label'},text(f.label)), ...f.blocks.map(render)));
  }
  const bytes = n => n < 1024 ? n + ' o' : n < 1048576 ? Math.round(n / 1024) + ' Ko' : num(n / 1048576) + ' Mo';
  const attachmentUrl = (card, id) => API + 'card/attachment?board=' + encodeURIComponent(card.board) + '&task_id=' + encodeURIComponent(card.task_id) + '&attachment_id=' + id;
  function blobUrl(value) {
    const raw = atob(value.data), data = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
    return URL.createObjectURL(new Blob([data], {type:value.content_type}));
  }
  function SheetAttachment({card, att, onZoom}) {
    const image = /^image\//.test(att.content_type || ''), [src,setSrc] = useState(''), [error,setError] = useState('');
    useEffect(() => {
      if (!image) return undefined;
      let live = true, url = '';
      SDK.fetchJSON(attachmentUrl(card, att.id)).then(v => { url = blobUrl(v); if (live) setSrc(url); else URL.revokeObjectURL(url); }).catch(e => { if (live) setError(readError(e)); });
      return () => { live = false; if (url) URL.revokeObjectURL(url); };
    }, [card.board, card.task_id, att.id]);
    async function download() {
      try {
        const url = src || blobUrl(await SDK.fetchJSON(attachmentUrl(card, att.id)));
        const a = document.createElement('a'); a.href = url; a.download = att.filename; document.body.appendChild(a); a.click(); a.remove();
        if (!src) setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (e) { setError(readError(e)); }
    }
    return h('li',{className:'sheet-att'},
      image && h('button',{type:'button',className:'sheet-thumb','aria-label':att.filename,disabled:!src,onClick:() => onZoom({src,name:att.filename})},src ? h('img',{src,alt:''}) : null),
      h('div',{className:'sheet-att-meta'},h('span',{className:'sheet-att-name'},att.filename),
        h('button',{type:'button',className:'sheet-icon sheet-att-get','aria-label':t('sheetDownload',{name:att.filename}),title:t('sheetDownload',{name:att.filename}),onClick:download},icon('download'))),
      h('small',null,bytes(att.size || 0) + ' · ' + when(att.created_at)),
      error && h('small',{role:'alert'},error));
  }
  // The opened attachment (owner, 20/12: « faudrait pouvoir zoomer dedans, ça évite de télécharger »): wheel or
  // pinch zooms around the pointer, drag pans, double click toggles, − / + / fit buttons and keys − + 0.
  function ZoomViewer({zoom, close}) {
    const [view,setView] = useState({s:1,x:0,y:0}), img = useRef(null), stage = useRef(null), pointers = useRef(new Map());
    const live = useRef(view); live.current = view;
    const at = (px, py, next) => {
      const v = live.current, s = Math.min(8, Math.max(1, next));
      if (s === 1) return setView({s:1,x:0,y:0});
      const r = img.current.getBoundingClientRect(), cx = r.left + r.width / 2 - v.x, cy = r.top + r.height / 2 - v.y;
      setView({s, x:px - cx - s / v.s * (px - cx - v.x), y:py - cy - s / v.s * (py - cy - v.y)});
    };
    const center = next => { const r = stage.current.getBoundingClientRect(); at(r.left + r.width / 2, r.top + r.height / 2, next); };
    useEffect(() => {
      const el = stage.current;
      const wheel = e => { e.preventDefault(); at(e.clientX, e.clientY, live.current.s * Math.exp(-Math.max(-100, Math.min(100, e.deltaMode ? e.deltaY * 33 : e.deltaY)) * 0.0015)); };
      const key = e => { if (e.key === '+' || e.key === '=') center(live.current.s * 1.5); else if (e.key === '-') center(live.current.s / 1.5); else if (e.key === '0') setView({s:1,x:0,y:0}); };
      el.addEventListener('wheel', wheel, {passive:false}); document.addEventListener('keydown', key);
      return () => { el.removeEventListener('wheel', wheel); document.removeEventListener('keydown', key); };
    }, []);
    const down = e => { if (e.target !== img.current) return; e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, {x:e.clientX, y:e.clientY}); };
    const move = e => {
      const map = pointers.current, old = map.get(e.pointerId); if (!old) return;
      const before = [...map.values()]; map.set(e.pointerId, {x:e.clientX, y:e.clientY}); const after = [...map.values()];
      if (after.length >= 2) {
        const d = p => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mid = p => [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2];
        at(...mid(after), live.current.s * d(after) / Math.max(1, d(before)));
      } else if (live.current.s > 1) setView(v => ({...v, x:v.x + e.clientX - old.x, y:v.y + e.clientY - old.y}));
    };
    const up = e => pointers.current.delete(e.pointerId);
    const tool = (label, name, fn, content) => h('button',{type:'button',className:'sheet-icon','aria-label':label,title:label,onClick:fn},content || icon(name));
    return h('div',{className:'sheet-zoom',role:'dialog','aria-modal':'true','aria-label':zoom.name},
      h('div',Object.assign({className:'sheet-zoom-stage' + (view.s > 1 ? ' zoomed' : ''),ref:stage,onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up,
          onDoubleClick:e => e.target === img.current && at(e.clientX, e.clientY, live.current.s > 1 ? 1 : 2.5)},backdrop(close)),
        h('img',{ref:img,src:zoom.src,alt:zoom.name,draggable:false,style:{transform:'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.s + ')'}})),
      h('div',{className:'sheet-zoom-tools'},
        tool(t('sheetZoomOut'),'minus',() => center(view.s / 1.5)),
        tool(t('sheetZoomFit'),null,() => setView({s:1,x:0,y:0}),h('span',null,Math.round(view.s * 100) + ' %')),
        tool(t('sheetZoomIn'),'plus',() => center(view.s * 1.5))),
      h('button',{type:'button',className:'sheet-icon sheet-close','aria-label':t('sheetZoomClose'),onClick:close},icon('xmark')));
  }
  const isMine = c => typeof c.mine === 'boolean' ? c.mine : String(c.author || '').trim().toLowerCase() === String(config.owner || '').trim().toLowerCase();
  // The question stays first while waiting; otherwise show the newest agent update (owner, 22/12).
  function latestUpdate(card) {
    const task = card.task || card, history = card.history || [], comments = card.comments || [];
    const at = Math.max(0, ...history.filter(x => ['blocked','completed','review_requested'].includes(x.kind)).map(x => Number(x.created_at) || 0)) || task.completed_at || card.completed_at || 0;
    const summary = task.latest_summary ? {kind:'summary',author:task.assignee,body:task.latest_summary,at} : null;
    const agent = comments.filter(c => !isMine(c)).reverse().sort((a,b)=>(Number(b.created_at)||0)-(Number(a.created_at)||0))[0];
    const comment = agent ? {kind:'comment',author:agent.author,body:agent.body,at:agent.created_at} : null;
    const ask = card.status === 'blocked' && !summary && String(card.body || '').match(/\*\*(?:Next action|Prochaine action)\s*:\*\*\s*([\s\S]*?)(?=\n\s*\*\*[^*\n]+:\*\*|$)/i);
    if (ask) return {kind:'ask',author:task.created_by,body:ask[1].trim(),at:task.created_at || card.created_at || 0};
    return ((card.status === 'blocked' || card.status === 'triage' && task.block_kind === 'needs_input') && summary) || (!summary ? comment : !comment || Number(summary.at) >= Number(comment.at) ? summary : comment);
  }
  function sheetPreview(body) {
    const source = String(body || ''), outcome = source.match(/\*\*Outcome:\*\*\s*([^\n]+)/i);
    return (outcome ? outcome[1].split(/(?<=[.!?])\s/)[0] : source.split('\n')[0]).replace(/\*\*/g,'');
  }
  function SheetFold({id,title,preview,open,onToggle,action,children}) {
    const target = 'sheet-fold-' + id;
    return h('section',{className:'sheet-fold'},h('div',{className:'sheet-fold-heading'},h('h3',null,h('button',{type:'button',className:'sheet-fold-button','aria-expanded':open,'aria-controls':target,onClick:onToggle},h('span',{className:'sheet-fold-chevron' + (open ? '' : ' closed'),'aria-hidden':'true'},icon('down')),h('span',{className:'sheet-fold-text'},h('strong',null,title),!open && preview && h('span',{className:'sheet-fold-preview'},preview)))),action),h('div',{id:target,hidden:!open,className:'sheet-fold-content'},open && children));
  }
  function CardSheet({item, close, onChanged, onMissing, onOpen, outbox, focusReply, profiles = []}) {
    const [card,setCard] = useState(null), [error,setError] = useState(''), [zoom,setZoom] = useState(null);
    const [busy,setBusy] = useState(false), [message,setMessage] = useState(''), [zipBusy,setZipBusy] = useState(false), [commenting,setCommenting] = useState('');
    const [editing,setEditing] = useState(false), [models,setModels] = useState(null);
    const panel = useRef(null), file = useRef(null), active = useRef(true);
    const [folds,setFolds] = useState({comments:true,description:true,result:false});
    const [body,setBody,clearBody] = useDraft(cardDraft('body',item), card && card.body || '');
    const [comment,setComment,clearComment] = useDraft(cardDraft('comment',item));
    const query = 'board=' + encodeURIComponent(item.board) + '&task_id=' + encodeURIComponent(item.task_id);
    const read = () => SDK.fetchJSON(API + 'card?' + query);
    const reload = async () => { try { const value = await read(); if (active.current) { setCard(value); setError(''); } } catch (e) { if (active.current) { if (onMissing && /\b404\b/.test(String(e && e.message))) onMissing(); else setError(readError(e)); } } };
    useEffect(() => {
      active.current = true; setCard(null); setError(''); setMessage(''); setEditing(false); setFolds({comments:true,description:true,result:false});
      reload(); const timer = setInterval(reload, 30000); const previous = document.activeElement;
      if (panel.current) panel.current.focus();
      return () => { active.current = false; clearInterval(timer); if (previous && previous.focus) previous.focus(); };
    }, [item.board,item.task_id]);
    async function write(path, fields) {
      setBusy(true); setMessage('');
      try {
        await SDK.fetchJSON(API + path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({board:item.board,task_id:item.task_id},fields))});
        await reload(); if (onChanged) await Promise.resolve(onChanged()); return true;
      } catch (e) { setMessage(readError(e)); return false; } finally { setBusy(false); }
    }
    async function move(next) {
      if (!card || next === card.status || ['running','review','scheduled'].includes(next)) return;
      const old = card; setCard({...card,status:next,task:{...card.task,status:next}});
      if (!await write('card/move',{status:next})) setCard(old);
    }
    const replyKey = cardDraft('reply',item), replyEntry = outbox && outbox.find(replyKey), replying = !!replyEntry && replyEntry.phase !== 'failed';
    useEffect(() => { if (!replying && panel.current && document.activeElement === document.body) panel.current.focus(); }, [replying]); // Escape keeps closing the sheet
    useEffect(() => { if (replyEntry && replyEntry.phase === 'sent') reload(); }, [replyEntry && replyEntry.phase]);
    const reply = (value,images,quick) => {
      const result = outbox ? outbox.hold({...item,title:card.title,fromSheet:true},value,images,quick?'ok':'text') : false;
      if (result === 'held') close();
      return result;
    };
    async function sendComment(requeue) {
      if (!comment.trim() || busy) return;
      setCommenting(requeue ? 'requeue' : 'comment');
      try { if (await write('card/comment',{text:comment,requeue})) clearComment(); } finally { setCommenting(''); }
    }
    async function upload(e) {
      const chosen = e.target.files && e.target.files[0]; e.target.value = ''; if (!chosen) return;
      try {
        const data = await new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(chosen); });
        await write('card/attach',{name:chosen.name,type:chosen.type || 'application/octet-stream',data});
      } catch (err) { setMessage(readError(err)); }
    }
    async function downloadAll() {
      if (zipBusy) return;
      setZipBusy(true); setMessage('');
      try {
        const value = await SDK.fetchJSON(API + 'card/attachments/zip?' + query);
        const url = blobUrl(value);
        const a = document.createElement('a'); a.href = url; a.download = value.filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (e) { setMessage(readError(e)); } finally { setZipBusy(false); }
    }
    const section = (label, content, action, beside) => h('section',{className:'sheet-part'},h('div',{className:'sheet-part-head'},beside ? h('div',{className:'sheet-part-title'},h('h3',null,t(label)),action) : h('h3',null,t(label)),!beside && action),content);
    const meta = (label,value) => value != null && value !== '' ? h('div',{className:'sheet-meta'},h('div',{className:'sheet-meta-label'},t(label)),h('div',{className:'sheet-meta-value'},value)) : null;
    const task = card && (card.task || card), comments = card && card.comments || [];
    const update = card && latestUpdate(card), ordered = [...comments].reverse().sort((a,b)=>(Number(b.created_at)||0)-(Number(a.created_at)||0));
    const ownerReply = update && ordered.find(c => isMine(c) && Number(c.created_at) > Number(update.at));
    const waiting = card && (card.status === 'blocked' || card.status === 'triage' && task.block_kind === 'needs_input');
    const updateState = waiting ? (ownerReply ? 'sheetAnswered' : !['dependency','transient','capability'].includes(task.block_kind) ? 'sheetWaiting' : null) : card && card.status === 'done' ? 'sheetDone' : card && card.status === 'running' ? 'sheetWorking' : null;
    const foldProps = id => ({id,open:folds[id],onToggle:()=>setFolds(f=>({...f,[id]:!f[id]}))});
    const links = card && card.links || {parents:[],children:[]}, linkedTasks = card && card.link_tasks || [];
    const chips = ids => h('div',{className:'sheet-links'},...(ids || []).map(id => { const found = linkedTasks.find(x => x.id === id) || {}; const label = found.title || String(id).replace(/^t_/, '').slice(0,6); return h('button',{key:id,type:'button',className:'btn sheet-link',title:label,onClick:() => onOpen && onOpen({board:item.board,task_id:id,title:label})},stateIcon(found.status),h('span',null,text(label))); }));
    const modelItems = models && models.providers || [];
    const modelLabel = task && [task.model_override,task.provider_override,task.reasoning_effort].filter(Boolean).join(' · ') || t('sheetProfileDefault');
    return h('div',Object.assign({className:'comms-overlay'},backdrop(close)),
      h('div',{className:'comms-dialog queue-sheet card-sheet',ref:panel,role:'dialog','aria-modal':'true','aria-label':item.title || item.task_id,tabIndex:-1,onClick:e=>e.stopPropagation(),onKeyDown:e=>{if(e.key!=='Escape') return; e.stopPropagation(); if (zoom) setZoom(null); else close();}},
        h('header',{className:'sheet-head'},h('div',{className:'sheet-head-row'},
          card && h(Menu,{leading:stateIcon(card.status),label:(CARD_STATUS[card.status] || card.status) + ' ▾',disabled:busy},...['triage','todo','ready','running','blocked','review','done'].map(s=>h('button',{key:s,type:'button',className:'btn' + (s === card.status ? ' on' : ''),'aria-current':s === card.status ? 'true' : undefined,disabled:busy || (s !== card.status && ['running','review'].includes(s)),title:['running','review'].includes(s) && s !== card.status ? t('sheetLocked') : '',onClick:()=>move(s)},stateIcon(s),text(CARD_STATUS[s] || s)))),
          h('span',{className:'sheet-spacer'}),
          h(CopyButton,{value:item.task_id,label:String(item.task_id).replace(/^t_/, '').slice(0,6),cls:'card-id sheet-id sheet-number-copy',title:t('copyCard',{ref:ref(item.board,item.task_id)})}),card && h(Menu,{iconName:'more',ariaLabel:t('moreActions'),disabled:busy},
            button(t('sheetCopyId'),()=>copyText(item.task_id)),button(t('sheetCopyTitle'),()=>copyText(card.title)),button(t('sheetArchive'),async()=>{if(await write('card/archive',{})) close();})),
          h('button',{type:'button',className:'btn sheet-close','aria-label':t('close'),onClick:close},icon('xmark'))),
          h('h2',null,...linked(card ? card.title : item.title || item.task_id))),
        error && h('p',{role:'alert',className:'sheet-error'},text(error)),
        message && h('p',{role:'status',className:'sheet-error'},text(message)),
        !card && !error && loadingBox(t('sheetLoading'),'sheet-loading sheet-columns',h('div',{className:'sheet-main'},sk('55%','sk-title'),...[90,95,85,65].map(w=>sk(w+'%'))),h('aside',{className:'sheet-aside'},...[80,70,85].map(w=>sk(w+'%','sk-title')))),
        card && h('div',{className:'sheet-columns'},
          h('div',{className:'sheet-main'},
            ...(task.diagnostics || []).map((d,i)=>h('div',{key:i,className:'sheet-diagnostic'},h('b',null,text(d.title || d.message || d.kind)),d.detail && h('div',{className:'queue-pre'},rich(d.detail)),...(d.actions || []).filter(a=>a.kind === 'unblock').map(a=>button(a.label,()=>move('ready'),'btn',busy)))),
            h(SheetFold,{...foldProps('description'),id:'description',title:t('queueBody'),preview:sheetPreview(card.body),action:h('button',{type:'button',className:'sheet-icon','aria-label':t('sheetEdit'),title:t('sheetEdit'),disabled:busy || editing,onClick:()=>{setBody(body || card.body || '');setFolds(f=>({...f,description:true}));setEditing(true);}},icon('edit'))},
              editing ? h('div',{className:'sheet-edit'},h('textarea',{value:body,onChange:e=>setBody(e.target.value),rows:6}),h('div',null,button(t('sheetSave'),async()=>{if(await write('card/edit',{body})) {clearBody();setEditing(false);}},'btn primary',busy),button(t('cancel'),()=>{clearBody();setEditing(false);},'btn',busy))) : h('div',{className:'sheet-body rich-body'},richBody(card.body || ''))),
            h('section',{className:'sheet-update'},
              h('div',{className:'sheet-update-head'},h('div',null,h('strong',null,t('sheetLatest')),update && h('span',{className:'sheet-update-byline'},text(update.author || '—'),update.at ? ' · ' + when(update.at) : '')),updateState && h('span',{className:'sheet-update-state'},t(updateState))),
              h('div',{className:'rich-body sheet-update-body'},update ? richBody(update.body) : t('sheetNoNews')),
              ownerReply && h('div',{className:'sheet-update-reply'},t('sheetReplied',{date:when(ownerReply.created_at),body:String(ownerReply.body || '').split('\n')[0]})),
              replying ? h('div',{className:'sheet-reply',role:'status'},h(ReplyStatus,{entry:replyEntry,outbox})) : card.status === 'blocked' ? h('div',{className:'sheet-reply'},replyEntry && replyEntry.phase === 'failed' && h('div',{className:'composer-error',role:'alert'},t('replyFailed') + ' · ' + text(replyEntry.error)),h(Composer,{onSend:reply,busy,draft:replyKey,autoFocus:focusReply === 'sheet:'+replyKey,placeholder:t('replyPlaceholder')})) : h('div',{className:'sheet-edit sheet-reply'},h('textarea',{value:comment,onChange:e=>setComment(e.target.value),onKeyDown:e=>{if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){e.preventDefault();sendComment(false);}},placeholder:t('sheetCommentPlaceholder'),rows:3}),h('div',null,button(commenting === 'comment' ? t('sending') : t('sheetComment'),()=>sendComment(false),'btn primary',busy || !comment.trim()),card.status === 'running' && button(commenting === 'requeue' ? t('sending') : t('sheetRequeue'),()=>sendComment(true),'btn',busy || !comment.trim())))),
            h(SheetFold,{...foldProps('comments'),id:'comments',title:t('sheetComments') + ' (' + comments.length + ')'},comments.length ? h('ol',{className:'sheet-comments'},...ordered.map((c,i)=>h('li',{key:c.id || i},h('div',{className:'sheet-who'},h('b',null,text(c.author || '—')),h('small',null,when(c.created_at))),h('div',{className:'rich-body'},richBody(c.body))))) : h('p',null,t('sheetNoComments'))),
            task.result && h(SheetFold,{...foldProps('result'),id:'result',title:t('sheetResult')},h('div',{className:'rich-body'},richBody(task.result)))),
          h('aside',{className:'sheet-aside'},
            meta('queueAssignee',h(Menu,{label:(task.assignee || t('sheetUnassigned')) + ' ▾',disabled:busy},...profiles.map(p=>button(p,()=>write('reassign',{assignee:p}),'btn',busy)))),
            meta('sheetPriority',task.priority),task.status === 'blocked' && meta('sheetBlockReason',task.block_kind),task.block_recurrences > 0 && meta('sheetRecurrences','×' + task.block_recurrences),task.consecutive_failures > 0 && meta('sheetFailures',task.consecutive_failures),
            meta('queueFailure',task.last_failure_error && h('span',{className:'sheet-mono queue-pre'},...linked(task.last_failure_error))),
            meta('sheetWorkspace',task.workspace_path && h('div',{className:'sheet-ws'},h('div',null,task.workspace_kind && task.workspace_kind !== 'dir' && h('span',{className:'queue-chip sheet-badge'},text(task.workspace_kind)),h('span',{className:'sheet-mono sheet-ws-path'},text(task.workspace_path))),h(CopyButton,{value:task.workspace_path,cls:'card-id sheet-copy'}))),
            meta('plannedModel',h('div',{onClick:()=>{if (!models) SDK.fetchJSON(API + 'card/models').then(setModels).catch(e=>setMessage(readError(e)));}},h(Menu,{label:modelLabel + ' ▾',disabled:busy},
              button(t('sheetProfileDefault'),()=>write('card/edit',{model_override:null,provider_override:null,reasoning_effort:null}),'btn',busy),
              ...modelItems.flatMap(p=>(p.models || []).map(m=>{const name = typeof m === 'string' ? m : m.id || m.model || m.name; return name && button(p.label + ' · ' + name,()=>write('card/edit',{model_override:name,provider_override:p.slug}),'btn',busy);}))))),
            Object.prototype.hasOwnProperty.call(card,'models') && meta('modelsUsed',h('div',null,modelSummary(card),h('details',{className:'sheet-model-runs'},h('summary',null,t('modelsByRun')),(card.runs || []).length ? card.runs.map((run,i)=>h('div',{key:i,className:'sheet-model-run'},[run.started_at ? when(run.started_at) : '',run.profile,modelSummary(run)].filter(Boolean).join(' · '))) : h('div',null,t('modelNotMeasured'))))),
            links.parents && links.parents.length > 0 && meta('sheetBlockedBy',chips(links.parents)),links.children && links.children.length > 0 && meta('sheetBlocks',chips(links.children)),
            meta('sheetCreatedBy',task.created_by),meta('queueCreated',task.created_at && h('span',{title:new Date(task.created_at * 1000).toLocaleString()},when(task.created_at))),task.status === 'running' && meta('sheetWorker',task.worker_pid),
            section('sheetAttachments',h('div',null,h('ul',{className:'sheet-atts'},...(card.attachments || []).map(a=>h(SheetAttachment,{key:a.id,card,att:a,onZoom:setZoom}))),h('input',{ref:file,type:'file',hidden:true,onChange:upload}),h('div',{className:'sheet-att-actions'},button(t('sheetAttach'),()=>file.current && file.current.click(),'btn',busy))),
              (card.attachments || []).length >= 2 && h('button',{type:'button',className:'sheet-icon sheet-download-all',disabled:zipBusy,'aria-busy':zipBusy,'aria-label':zipBusy ? t('sheetPreparing') : t('sheetDownloadAllTitle',{count:card.attachments.length}),title:zipBusy ? t('sheetPreparing') : t('sheetDownloadAllTitle',{count:card.attachments.length}),onClick:downloadAll},icon('download')),true))),
        zoom && h(ZoomViewer,{zoom,close:()=>setZoom(null)})));
  }
  // The queue as a house seen from above. A straight corridor runs from the entrance to the exit: ready cards wait
  // outside, running cards sit at a desk, blocked cards wait in the two rooms next to the exit, delivered cards leave.
  // houseLayout is pure: (width, desks, robots per room, enlarged) → rooms, desks and the way from any spot to the
  // corridor. Wide: entrance on the left, exit on the right. Narrow: entrance on top, exit at the bottom.
  const HOUSE_KINDS = ['ready','scheduled','work','mine','blocked'];
  function houseLayout({width, max, counts = {}, big = false, tall = 0}) {
    const W = Math.max(300,Math.round(width)), vertical = W < (big ? 900 : 640), hall = big ? 20 : 13, label = big ? 30 : 24, half = Math.ceil(Math.max(1,max) / 2);
    const count = kind => counts[kind] || 0, step = vertical ? 70 : 84;
    const perRow = w => Math.max(1,Math.floor((w - 12) / step)), needs = (kind,w) => label + Math.ceil(Math.max(1,count(kind)) / perRow(w)) * 88 + 8;
    let height, mid, rooms, office, cols, rows, exitAt;
    if (!vertical) {
      const yard = Math.round(big ? Math.max(190,W * .19) : Math.min(210,Math.max(108,W * .17))), out = big ? 68 : 52;
      const wait = Math.round(big ? Math.max(190,W * .22) : Math.min(230,Math.max(108,W * .19)));
      const oW = W - yard - out - wait, inner = oW - 14;
      // The number of rows that gives the biggest robots; enlarged, never under a finger's size (the house then grows).
      const room = big ? Math.max(200,tall / 2 - hall - label - 6) : 88; let best = 0; cols = half; rows = 1;
      for (let r = 1; r <= 6; r++) { const c = Math.ceil(half / r), size = big ? Math.min((room / r - 16) * .8,inner / c * .66,104) : Math.min(room / r * .94,inner / c * .66); if (size > best + .5) { best = size; cols = c; rows = r; } }
      if (big && best < 56) { cols = Math.max(1,Math.min(half,Math.floor(inner / 92))); rows = Math.ceil(half / cols); }
      const side = big ? Math.max(label + rows * 92 + 6,needs('ready',yard),needs('scheduled',yard),needs('mine',wait),needs('blocked',wait)) : 0;
      height = big ? Math.max(tall,side * 2 + hall * 2) : 236; mid = Math.round(height / 2) + (big ? 0 : 7); exitAt = W - out;
      office = {x:yard,y:0,w:oW,h:height};
      rooms = {ready:{x:0,y:0,w:yard - 4,h:mid - hall},scheduled:{x:0,y:mid + hall,w:yard - 4,h:height - mid - hall},office,
        mine:{x:yard + oW,y:0,w:wait,h:mid - hall},blocked:{x:yard + oW,y:mid + hall,w:wait,h:height - mid - hall},exit:{x:exitAt,y:0,w:out,h:height}};
    } else {
      const yard = big ? Math.max(needs('ready',W / 2 - 24),needs('scheduled',W / 2 - 24)) : 88, wait = big ? Math.max(needs('mine',W / 2 - 24),needs('blocked',W / 2 - 24)) : 86, out = big ? 44 : 28;
      const inner = W / 2 - hall - 10;
      if (big) { cols = Math.max(1,Math.min(half,Math.floor(inner / 70))); rows = Math.ceil(half / cols); }
      else { cols = half <= 6 ? 2 : half <= 18 ? 3 : 4; cols = Math.min(half,cols); rows = Math.ceil(half / cols); }
      const oH = big ? label + rows * 88 + 8 : label + Math.max(110,Math.min(half <= 8 ? 142 : half <= 18 ? 186 : 228,rows * 64)) + 4;
      height = yard + oH + wait + out; mid = Math.round(W / 2); exitAt = height - out;
      office = {x:0,y:yard,w:W,h:oH};
      rooms = {ready:{x:0,y:0,w:mid - hall,h:yard - 4},scheduled:{x:mid + hall,y:0,w:W - mid - hall,h:yard - 4},office,
        mine:{x:0,y:yard + oH,w:mid - hall,h:wait},blocked:{x:mid + hall,y:yard + oH,w:W - mid - hall,h:wait},exit:{x:0,y:exitAt,w:W,h:out}};
    }
    // Desks: two blocks on either side of the corridor, filled from the entrance.
    const blocks = vertical ? [{x:7,y:office.y + label,w:mid - hall - 9,h:office.h - label - 4},{x:mid + hall + 2,y:office.y + label,w:W - mid - hall - 9,h:office.h - label - 4}]
      : [{x:office.x + 7,y:label,w:office.w - 14,h:mid - hall - label},{x:office.x + 7,y:mid + hall + 2,w:office.w - 14,h:height - mid - hall - 8}];
    const dx = blocks[0].w / cols, dy = Math.min(blocks[0].h,blocks[1].h) / rows, name = big ? 16 : 0;
    const size = Math.floor(Math.min((dy - name) * (big ? .8 : .94),dx * .66,big ? 104 : 58)), desks = [];
    for (let i = 0; i < max; i++) {
      const b = blocks[i % 2], n = i >> 1, c = vertical ? n % cols : Math.floor(n / rows), r = vertical ? Math.floor(n / cols) : n % rows;
      const x = b.x + dx * (c + .5), y = b.y + dy * (r + .5) - name / 2;
      desks.push({x,y,gate:vertical ? b.y + dy * r + 2 : b.x + dx * c + 1});
    }
    // The other rooms: the biggest robots that all fit; past the smallest size, the last place shows « +N ».
    const places = {};
    for (const kind of ['ready','scheduled','mine','blocked']) {
      const r = rooms[kind], n = count(kind), w = r.w - 12, hh = r.h - label - 4;
      let s = big ? 56 : 44, per, lines;
      if (big) { per = perRow(r.w); lines = Math.max(1,Math.ceil(n / per)); }
      else for (;; s -= 4) { per = Math.max(1,Math.floor(w / (s + 6))); lines = Math.max(1,Math.floor(hh / (s + 2))); if (per * lines >= n || s <= 28) break; }
      const pitchX = Math.min(big ? 96 : s + 14,w / per), pitchY = big ? 88 : Math.min(s + 8,hh / lines), cap = per * lines;
      const near = kind === 'ready' && !vertical, x0 = near ? r.x + r.w - 6 : r.x + 6, dir = near ? -1 : 1;
      // Ready cards queue at the door; people waiting sit along the corridor side.
      places[kind] = {size:s,cap,shown:n <= cap ? n : cap - 1,at:i => {
        const x = x0 + dir * pitchX * (i % per + .5), y = r.y + label + pitchY * (Math.floor(i / per) + .5) - name / 2;
        return {x,y,gate:kind === 'ready' || kind === 'scheduled' ? (vertical ? y : x) : vertical ? r.y + r.h - 16 : r.x + r.w - 20};
      }};
    }
    const spot = (kind,i) => kind === 'work' ? desks[i] : places[kind].at(i);
    const length = vertical ? height : W, along = u => vertical ? {x:mid,y:u} : {x:u,y:mid};
    // Way from a spot to the corridor, always through a door or an aisle.
    const toHall = p => [{x:p.x,y:p.y},vertical ? {x:p.x,y:p.gate} : {x:p.gate,y:p.y},along(p.gate)];
    const outside = {before:[along(-40)],after:[along(length + 40)]};
    return {width:W,height,vertical,mid,hall,label,rooms,desks,size,cell:{w:dx,h:dy},places,spot,toHall,outside,entrance:vertical ? office.y : office.x,exit:exitAt};
  }
  const houseKey = item => item.board + '\u0000' + item.task_id;
  // What changed between two readings: who moved, who arrived, who left (delivered or not).
  function houseMoves(prev, next) {
    const index = house => { const m = new Map(); HOUSE_KINDS.forEach(kind => house[kind].forEach(item => m.set(houseKey(item),{kind,item}))); return m; };
    const before = index(prev), after = index(next), done = new Set((next.done || []).map(houseKey)), moves = [];
    after.forEach(({kind,item},key) => { const old = before.get(key); if (!old || old.kind !== kind) moves.push({key,item,from:old ? old.kind : null,to:kind}); });
    before.forEach(({kind,item},key) => { if (!after.has(key)) moves.push({key,item,from:kind,to:done.has(key) ? 'delivered' : kind === 'ready' || kind === 'scheduled' ? 'away' : 'exit'}); });
    return moves;
  }
  // Same shape whatever the API: before the backend restarts, the old answer still fills the desks and the entrance.
  function houseOf(data) {
    const v = data.house;
    if (v) return {work:v.work,ready:v.ready,mine:v.mine,blocked:v.blocked,scheduled:v.scheduled.next,more:v.scheduled.more,done:v.done};
    const work = data.running.by_project.flatMap(p => Array.from({length:p.count},(_,i) => ({board:'',task_id:'',anonymous:(p.slug || p.project) + i,title:p.project,project:p.project,project_slug:p.slug,activity:'think'})));
    work.forEach(item => { item.task_id = 'project:' + item.anonymous; });
    return {work,ready:data.ready,mine:[],blocked:[],scheduled:[],more:0,done:[]};
  }
  // A card keeps its desk between readings; a freed desk is reused, lowest first.
  const houseDesks = new Map();
  function seatDesks(work) {
    const here = new Set(work.map(houseKey));
    houseDesks.forEach((_,key) => { if (!here.has(key)) houseDesks.delete(key); });
    const used = new Set(houseDesks.values());
    work.forEach(item => { const key = houseKey(item), at = houseDesks.get(key); if (at != null && at < Math.max(work.length,seatDesks.max || 0)) return; used.delete(at); let n = 0; while (used.has(n)) n++; used.add(n); houseDesks.set(key,n); });
  }
  const px = (x,y,w,ht,fill,extra) => h('rect',Object.assign({x,y,width:w,height:ht,fill},extra || {}));
  // The robot, drawn on a 24 × 24 grid: four builds per project hash, tinted and dithered like the project's logo
  // pattern, its logo or initials on the chest. All the drawing is here.
  const BOT_SHADE = (() => { const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; let d = ''; for (let y = 0; y < 18; y++) for (let x = 0; x < 28; x++) if (bayer[(y % 4) * 4 + x % 4] < (x / 28 * 9 + y / 18 * 8 - 3)) d += `M${x / 2} ${y / 2}h.5v.5h-.5z`; return d; })();
  function botArt(slug, name, logo, letters) {
    const color = logoPattern(slug || name).color, dark = `color-mix(in srgb,${color} 38%,black)`, light = `color-mix(in srgb,${color} 55%,white)`;
    let hash = 7; for (const c of Array.from(slug || name || '')) hash = Math.imul(hash ^ c.codePointAt(0),16777619) >>> 0;
    const build = (hash >>> 9) % 4, eyes = 'white', glass = `color-mix(in srgb,${color} 12%,black)`;
    const head = [[px(8,3,8,1,light),px(7,4,10,5,color),px(8,5,8,3,glass)],[px(6,3,12,1,light),px(6,4,12,5,color),px(7,5,10,3,glass)],[px(8,1,8,1,light),px(8,2,8,7,color),px(9,4,6,3,glass)],[px(5,4,14,1,light),px(5,5,14,4,color),px(6,5,12,3,glass)]][build];
    const crest = [[px(11.5,0,1,3,dark),px(11,0,2,1,light)],[px(6,0,1,2,light),px(7,1,1,2,color),px(17,0,1,2,light),px(16,1,1,2,color)],[px(6,2,2,3,dark),px(16,2,2,3,dark),px(11,0,2,1,light)],[px(10,1,4,1,light),px(9,2,6,2,color),px(11,0,2,1,light)]][build];
    const top = [5,5,4.5,5.5][build], look = build === 3 ? [8,14] : [9,13];
    const text = projectInitials(name);
    return h('svg',{viewBox:'0 0 24 24',shapeRendering:'crispEdges','aria-hidden':true},
      px(5,22.5,14,1.5,'black',{fillOpacity:.28}),
      h('g',{className:'b-wheels'},px(5,20,4,3,dark),px(15,20,4,3,dark),px(6,21,1,1,light,{className:'b-hub'}),px(16,21,1,1,light,{className:'b-hub'})),
      h('g',{className:'b-body'},
        px(5,10,14,10,color),px(4,11,1,8,dark),px(19,11,1,8,dark),px(5,10,14,1,light),
        h('path',{d:BOT_SHADE,transform:'translate(5 11)',fill:dark,fillOpacity:.75}),
        h('g',{className:'b-arm b-left'},px(1,10,3,3,color),px(1,10,3,1,light),px(1.5,13,2,4,dark),px(1,17,3,2,color)),
        h('g',{className:'b-arm b-right'},px(20,10,3,3,color),px(20,10,3,1,light),px(20.5,13,2,4,dark),px(20,17,3,2,color)),
        px(5.5,10.5,13,9,dark),px(6,11,12,8,'var(--bg)'),
        logo ? h('image',{href:logo.src,x:6.5,y:11.25,width:11,height:7.5,preserveAspectRatio:'xMidYMid meet',style:{imageRendering:'auto'}})
          : letters ? h('text',{x:12,y:15.3,textAnchor:'middle',dominantBaseline:'central',className:'bot-letters',fontSize:7},text)
          : h('path',{d:BOT_SHADE,transform:'translate(6 11) scale(.857 .888)',fill:color})),
      h('g',{className:'b-head'},...crest,...head,h('g',{className:'b-eyes'},px(look[0],top + 1,2,1.5,eyes),px(look[1],top + 1,2,1.5,eyes))));
  }
  // What the worker does now, on its screen (24 × 16 grid).
  function screenArt(activity) {
    const ink = 'var(--amber)', soft = 'var(--muted)', bars = widths => widths.map((w,i) => px(3,2 + i * 3,w,1.5,i % 2 ? soft : ink,{key:i,className:'s-line',style:{animationDelay:i * .35 + 's'}}));
    if (activity === 'write') return bars([14,18,10,16]);
    if (activity === 'run') return h('g',{className:'s-scroll'},...bars([8,14,6,17,11,15,7,13,9,16]));
    if (activity === 'read') return h('g',null,px(5,1,14,14,'white'),...[3,5.5,8,10.5].map((y,i) => px(7,y,i === 3 ? 6 : 10,1,'black',{key:y})),px(5,3,14,2,ink,{className:'s-read',fillOpacity:.45}));
    if (activity === 'browse') return h('g',null,px(2,1,20,2.5,soft),px(3,1.75,1,1,ink),h('circle',{cx:12,cy:9.5,r:4.5,fill:'none',stroke:ink,strokeWidth:1.2}),h('ellipse',{cx:12,cy:9.5,rx:2,ry:4.5,fill:'none',stroke:ink,strokeWidth:.9,className:'s-globe'}),px(7.5,9,9,1,ink));
    if (activity === 'delegate') return h('g',null,px(10,6,4,4,ink),...[[3,2],[17,2],[3,11],[17,11]].map(([x,y],i) => px(x,y,4,3,soft,{key:i,className:'s-blink',style:{animationDelay:i * .3 + 's'}})));
    if (activity === 'think') return h('g',null,...[6,11,16].map((x,i) => px(x,7,2.5,2.5,ink,{key:x,className:'s-blink',style:{animationDelay:i * .3 + 's'}})));
    return null;
  }
  // The building, as one drawing under the robots: ground, rooms, walls with their doors, desks and furniture.
  function HousePlan({layout, work, seats, max, closing, wait}) {
    const {width:W,height:H,vertical,mid,hall,rooms,desks,size,cell,places,entrance,exit} = layout, id = 'house' + W + (size | 0), out = [];
    const o = rooms.office, m = rooms.mine, b = rooms.blocked, k = {fill:'none',className:'plan-wall'};
    const box = (x,y,w,ht,cls) => out.push(h('rect',{key:out.length,x,y,width:w,height:ht,className:cls})), wall = d => out.push(h('path',Object.assign({key:out.length,d},k)));
    const fill = (r,pattern) => out.push(h('rect',{key:out.length,x:r.x,y:r.y,width:r.w,height:r.h,fill:`url(#${id + pattern})`}));
    box(0,0,W,H,'plan-ground'); fill({x:0,y:0,w:W,h:H},'g');
    if (vertical) {
      box(2,entrance,W - 4,exit - entrance,'plan-floor'); fill({x:2,y:entrance,w:W - 4,h:exit - entrance},'f');
      box(mid - hall,0,hall * 2,H,'plan-hall'); fill({x:mid - hall,y:0,w:hall * 2,h:H},'h');
      if (wait) box(m.x + 2,m.y,m.w - 2,m.h,'plan-yours');
      const a = entrance, c = m.y, e = exit, L = 2, R = W - 2, d = e - 30;
      wall(`M${mid - hall} ${a}H${L}V${e}H${mid - hall}M${mid + hall} ${a}H${R}V${e}H${mid + hall}`);
      wall(`M${L} ${c}H${mid - hall}V${d}M${R} ${c}H${mid + hall}V${d}`);
    } else {
      box(entrance,2,exit - entrance,H - 4,'plan-floor'); fill({x:entrance,y:2,w:exit - entrance,h:H - 4},'f');
      box(0,mid - hall,W,hall * 2,'plan-hall'); fill({x:0,y:mid - hall,w:W,h:hall * 2},'h');
      if (wait) box(m.x,2,m.w,m.h - 2,'plan-yours');
      const a = entrance, c = m.x, e = exit, T = 2, B = H - 2, d = e - 34;
      wall(`M${a} ${mid - hall}V${T}H${e}V${mid - hall}M${a} ${mid + hall}V${B}H${e}V${mid + hall}`);
      wall(`M${c} ${T}V${mid - hall}H${d}M${c} ${B}V${mid + hall}H${d}`);
    }
    // Doormats at the entrance and at the exit.
    [entrance,exit].forEach((u,i) => { const s = i ? 'plan-mat out' : 'plan-mat'; vertical ? box(mid - hall + 3,u - 3,hall * 2 - 6,6,s) : box(u - 3,mid - hall + 3,6,hall * 2 - 6,s); });
    // One desk per real slot. Closed: dark, no chair. Closing behind its card: dashed.
    const by = new Map(work.map((item,i) => [seats[i],item]));
    desks.forEach((p,i) => {
      const item = by.get(i), shut = !item && i >= max, s = size, wide = Math.min(cell.w * .94,s * 1.62), x = p.x - wide / 2, act = item ? item.stale ? 'idle' : item.activity || 'think' : null, sw = Math.max(9,wide - s * .74), sh = sw * .7, sx = p.x + wide / 2 - sw - 1, sy = p.y - s * .4;
      out.push(h('g',{key:'d' + i,className:'plan-desk' + (item ? ' on act-' + act : '') + (shut ? ' off' : item && closing.has(houseKey(item)) ? ' over' : ''),shapeRendering:'crispEdges'},
        h('rect',{x,y:p.y - s * .02,width:wide,height:s * .3,rx:1.5,className:'desk-top'}),h('rect',{x,y:p.y + s * .28,width:wide,height:Math.max(2,s * .1),className:'desk-side'}),
        h('rect',{x:sx,y:sy,width:sw,height:sh,rx:1,className:'desk-screen'}),h('rect',{x:sx + sw * .4,y:sy + sh,width:sw * .2,height:Math.max(1,p.y - sy - sh + s * .04),className:'desk-side'}),
        item && h('svg',{x:sx + 1,y:sy + 1,width:Math.max(1,sw - 2),height:Math.max(1,sh - 2),viewBox:'0 0 24 16',preserveAspectRatio:'xMidYMid slice'},screenArt(act)),
        shut && h('path',{d:`M${sx + 1.5} ${sy + 1.5}l${sw - 3} ${sh - 3}M${sx + sw - 1.5} ${sy + 1.5}l${3 - sw} ${sh - 3}`,className:'desk-cross'}),
        !item && !shut && s > 30 && h('rect',{x:p.x - s * .36,y:p.y + s * .08,width:s * .3,height:s * .28,rx:2,className:'desk-chair'})));
    });
    // Seats in the waiting rooms, benches outside.
    ['mine','blocked','scheduled'].forEach(kind => { const place = places[kind]; for (let i = 0; i < Math.max(place.shown,kind === 'scheduled' ? 0 : Math.min(place.cap,3)); i++) { const p = place.at(i), s = place.size; out.push(h('g',{key:kind + i,shapeRendering:'crispEdges'},h('rect',{x:p.x - s * .5,y:p.y + s * .1,width:s,height:s * .22,rx:1.5,className:'plan-seat'}),h('rect',{x:p.x - s * .42,y:p.y + s * .32,width:3,height:s * .16,className:'desk-side'}),h('rect',{x:p.x + s * .42 - 3,y:p.y + s * .32,width:3,height:s * .16,className:'desk-side'}))); } });
    const plant = (x,y) => out.push(h('g',{key:'p' + x + y,transform:`translate(${x} ${y})`,shapeRendering:'crispEdges'},px(-5,-7,10,8,'color-mix(in srgb,var(--ok) 70%,black)'),px(-3,-9,6,2,'var(--ok)'),px(-7,-5,2,4,'var(--ok)'),px(5,-5,2,4,'var(--ok)'),px(-3,-6,3,2,'var(--ok)'),px(1,-3,3,2,'var(--ok)'),px(-4,1,8,2,'color-mix(in srgb,var(--ui-yellow,var(--amber)) 70%,black)'),px(-3,3,6,4,'color-mix(in srgb,var(--ui-yellow,var(--amber)) 50%,black)')));
    if (vertical) { plant(W - 12,o.y + 12); } else { plant(o.x + o.w - 11,14); plant(exit + (W - exit) / 2,H - 14); plant(exit + (W - exit) / 2 - 8,H - 24); }
    const dots = (cells,step,cls) => h('path',{className:cls,d:cells.map(([x,y]) => `M${x * step} ${y * step}h${step}v${step}h-${step}z`).join('')});
    return h('svg',{className:'house-plan',width:W,height:H,viewBox:`0 0 ${W} ${H}`,'aria-hidden':true},
      h('defs',null,h('pattern',{id:id + 'g',width:16,height:16,patternUnits:'userSpaceOnUse'},dots([[0,0],[5,1],[2,4],[7,5],[4,7]],2,'dot-ground')),
        h('pattern',{id:id + 'f',width:24,height:24,patternUnits:'userSpaceOnUse'},h('path',{d:'M0 .5H24M.5 0V24',className:'floor-line'})),
        h('pattern',{id:id + 'h',width:8,height:8,patternUnits:'userSpaceOnUse'},dots([[0,0],[2,2]],2,'dot-hall'))),...out);
  }
  const houseState = (item,kind) => kind === 'work' ? t(item.stale ? 'houseStale' : 'houseDo_' + (item.activity || 'think')) : kind === 'mine' ? t(item.since ? 'houseMineSince' : 'houseMine',{time:when(item.since)}) : kind === 'blocked' ? t(item.since ? 'houseBlockedSince' : 'houseBlocked',{time:when(item.since)}) + (item.reason ? ' · ' + text(item.reason) : '')
    : kind === 'scheduled' ? t(item.until ? 'houseUntil' : 'houseScheduled',{date:when(item.until)}) : item.reason ? t('houseReady',{reason:item.reason}) : t('houseReadyBare');
  const openItem = (item, onPick) => item.anonymous ? item.project_slug && onPick && onPick(item.project_slug) : cardOpener && cardOpener({board:item.board,task_id:item.task_id,title:item.title});
  const itemLabel = (item, kind, closes) => text(item.title) + ' — ' + text(item.project) + ' · ' + houseState(item,kind) + (closes ? ' · ' + t('deskCloses') : '');
  function HouseBot({item, kind, at, size, big, onPick, delay, closes}) {
    const slug = item.project_slug, logo = useLogo(slug), label = itemLabel(item,kind,closes), act = kind === 'work' ? item.stale ? 'idle' : item.activity || 'think' : '';
    const go = () => openItem(item,onPick);
    return h('button',{type:'button',className:'house-bot is-' + kind + (act ? ' act-' + act : '') + (item.stale ? ' stale' : ''),'data-key':houseKey(item),title:label,'aria-label':label,onClick:go,
      style:{left:at.x,top:at.y,width:size,height:size,'--delay':-delay + 's'}},
      h('span',{className:'bot-art'},botArt(slug,item.project,logo,size >= 24)),
      kind === 'mine' ? h('i',{className:'bot-sign mine'},'!') : kind === 'blocked' ? h('i',{className:'bot-sign'},'…') : kind === 'scheduled' ? h('i',{className:'bot-sign z'},'z') : item.stale ? h('i',{className:'bot-sign mine'},'?') : act === 'think' ? h('i',{className:'bot-sign dots'},h('b'),h('b'),h('b')) : act === 'delegate' ? h('i',{className:'bot-waves'},h('b'),h('b')) : null,
      h('i',{className:'bot-parcel','aria-hidden':true}),
      big && h('span',{className:'bot-name'},text(item.project)),
      big && closes && h('span',{className:'bot-closes'},t('deskCloses')));
  }
  const HOUSE_MS = 2600;
  // The desks to draw: `open` take a new card, the others are dark or close after their card.
  function desksOf(data, status) {
    const max = status ? status.limit : data.limit.max, blocked = status ? status.mode === 'blocked' : data.limit.max_spawn === 0;
    return {max, blocked, open:blocked ? 0 : max, drawn:Math.max(max || 0,(status && status.auto && status.auto.max) || 0)};
  }
  // The running cards whose desk closes behind them: those past the open number, highest desks first.
  function closingCards(work, seatOf, open) {
    if (open == null) return new Set();
    return new Set(work.map(item => [houseKey(item),seatOf(item)]).sort((a,b) => (b[1] == null ? 1e9 : b[1]) - (a[1] == null ? 1e9 : a[1])).slice(0,Math.max(0,work.length - open)).map(([key]) => key));
  }
  function DeskNote({desks, running}) {
    if (desks.max == null) return null;
    const closing = Math.max(0,running - desks.open), closed = Math.max(0,Math.max(desks.drawn,running) - Math.max(desks.open,running));
    const parts = [closing > 0 && t('desksClose' + plural(closing),{count:closing}),closed > 0 && t('desksClosed' + plural(closed),{count:closed})].filter(Boolean);
    return parts.length > 0 && h('p',{className:'house-note desks-note'},parts.join(' · '));
  }
  const workLabel = (count, desks) => desks.max == null || desks.blocked ? t('houseLabelWorkOpen',{count}) : t('houseLabelWork',{count,max:desks.max});
  function houseSeats(house, desks) {
    const max = desks.max == null ? house.work.length : desks.open;
    // Blocked, nobody changes desk; lowered, a card past the open desks takes a lower one if there is one.
    seatDesks.max = desks.blocked ? 1e9 : max; seatDesks(house.work);
    const seats = house.work.map(item => houseDesks.get(houseKey(item))), total = Math.max(1,desks.drawn,max,...seats.map(n => n + 1)), closing = closingCards(house.work,item => houseDesks.get(houseKey(item)),max);
    return {max,seats,total,closing};
  }
  function Rooms({data, onPick, big, onEnlarge}) {
    const root = useRef(null), last = useRef(null), [width,setWidth] = useState(0), [tall,setTall] = useState(0), [leaving,setLeaving] = useState([]);
    useEffect(() => { const el = root.current; if (!el) return; const fit = () => { setWidth(el.clientWidth); if (big) setTall(Math.max(0,window.innerHeight - 130)); }; fit(); const watch = new ResizeObserver(fit); watch.observe(el); return () => watch.disconnect(); },[]);
    const house = houseOf(data), desks = data.desks, {max,seats,total,closing} = houseSeats(house,desks);
    const counts = {ready:house.ready.length,scheduled:house.scheduled.length,mine:house.mine.length,blocked:house.blocked.length};
    const layout = houseLayout({width:width || 800,max:total,counts,big,tall}), placed = new Map();
    HOUSE_KINDS.forEach(kind => house[kind].forEach((item,i) => { if (kind !== 'work' && i >= layout.places[kind].shown) return; placed.set(houseKey(item),{item,kind,at:layout.spot(kind,kind === 'work' ? seats[i] : i),size:kind === 'work' ? layout.size : layout.places[kind].size}); }));
    useEffect(() => {
      const before = last.current; last.current = {house,placed,layout,width};
      // First drawing, resize or hidden page: everyone is simply in place.
      if (!before || !before.width || before.width !== width || before.layout.height !== layout.height || document.hidden || !root.current || !root.current.animate) return;
      const bot = key => Array.from(root.current.querySelectorAll('.house-bot')).find(el => el.dataset.key === key);
      const moves = houseMoves(before.house,house), moved = new Set(moves.map(m => m.key)), gone = [];
      const travel = (el,way,end,ms) => {
        const steps = way.filter((p,i) => !i || Math.abs(p.x - way[i-1].x) + Math.abs(p.y - way[i-1].y) > 1), lengths = steps.map((p,i) => i ? Math.hypot(p.x - steps[i-1].x,p.y - steps[i-1].y) : 0), sum = lengths.reduce((a,c) => a + c,0) || 1; let run = 0;
        el.classList.add('moving');
        const motion = el.animate(steps.map((p,i) => { run += lengths[i]; return {offset:Math.min(1,run / sum),transform:`translate(-50%,-50%) translate(${p.x - end.x}px,${p.y - end.y}px)`}; }),{duration:ms,easing:'linear'});
        motion.onfinish = motion.oncancel = () => el.classList.remove('moving');
      };
      const flip = list => list.slice().reverse();
      moves.forEach(move => {
        const from = before.placed.get(move.key), to = placed.get(move.key);
        if (to) {
          const el = bot(move.key); if (!el) return;
          const start = from ? layout.toHall(from.at) : layout.outside.before;
          travel(el,start.concat(flip(layout.toHall(to.at))),to.at,HOUSE_MS);
        } else if (from && !HOUSE_KINDS.includes(move.to)) gone.push(Object.assign({},from,{key:move.key,to:move.to}));
      });
      // Someone slid along the queue or the bench.
      placed.forEach((to,key) => { const from = before.placed.get(key); if (moved.has(key) || !from || from.kind !== to.kind || Math.hypot(from.at.x - to.at.x,from.at.y - to.at.y) < 1) return; const el = bot(key); if (el) travel(el,[from.at,to.at],to.at,700); });
      if (gone.length) { setLeaving(old => old.filter(x => !gone.some(g => g.key === x.key)).concat(gone)); }
    });
    const drop = key => setLeaving(old => old.filter(x => x.key !== key));
    const mineOn = house.mine.length > 0, room = (kind,r,label,more) => h('span',{key:'l' + kind,className:'house-label label-' + kind,style:{left:r.x + 7,top:r.y + (big ? 8 : 5),maxWidth:r.w - 9}},label,more);
    const chips = ['ready','mine','blocked','scheduled'].map(kind => { const p = layout.places[kind], extra = counts[kind] - p.shown; if (extra <= 0) return null; const at = p.at(p.shown); return h('button',{key:'m' + kind,type:'button',className:'house-more',style:{left:at.x,top:at.y,width:p.size,height:p.size},title:t('houseMore',{count:extra}),'aria-label':t('houseMore',{count:extra}),onClick:onEnlarge},'+' + extra); });
    const r = layout.rooms, exitAt = layout.vertical ? {x:layout.mid,y:layout.exit} : {x:layout.exit,y:layout.mid};
    return h('div',{ref:root,className:'house' + (big ? ' big' : '') + (layout.vertical ? ' tight' : ''),style:{height:layout.height}},width > 0 && [
      h(HousePlan,{key:'plan',layout,work:house.work,seats,max,closing,wait:mineOn}),
      room('ready',r.ready,t('houseLabelReady',{count:house.ready.length})),
      room('scheduled',r.scheduled,t('houseLabelScheduled',{count:house.scheduled.length}),house.more > 0 && h('b',{title:t('houseLater',{count:house.more})},' +' + house.more)),
      room('office',r.office,workLabel(house.work.length,desks)),
      room('mine',r.mine,t('houseLabelMine',{count:house.mine.length})),
      room('blocked',r.blocked,t('houseLabelBlocked',{count:house.blocked.length})),
      h('span',{key:'lexit',className:'house-label label-exit',style:layout.vertical ? {left:layout.mid + layout.hall + 8,top:layout.exit + (big ? 14 : 7)} : {left:layout.exit + 7,top:layout.mid - layout.hall - 20}},t('houseLabelExit')),
      ...Array.from(placed,([key,p],i) => h(HouseBot,{key,item:p.item,kind:p.kind,at:p.at,size:p.size,big,onPick,closes:closing.has(key),delay:(Array.from(key).reduce((n,c) => n + c.charCodeAt(0),0) % 23) / 10})),
      ...leaving.map(g => h(HouseLeaver,{key:'gone' + g.key,gone:g,layout,exitAt,done:() => drop(g.key)})),
      ...chips]);
  }
  // A card that left: delivered with its parcel through the exit, or simply gone. Removed once outside.
  function HouseLeaver({gone, layout, exitAt, done}) {
    const ref = useRef(null), delivered = gone.to === 'delivered', logo = useLogo(gone.item.project_slug);
    useEffect(() => {
      const way = layout.toHall(gone.at).concat(gone.to === 'away' ? layout.outside.before : layout.outside.after);
      const lengths = way.map((p,i) => i ? Math.hypot(p.x - way[i-1].x,p.y - way[i-1].y) : 0), sum = lengths.reduce((a,c) => a + c,0) || 1; let run = 0;
      ref.current.animate(way.map((p,i) => { run += lengths[i]; return {offset:Math.min(1,run / sum),transform:`translate(-50%,-50%) translate(${p.x}px,${p.y}px)`}; }),{duration:HOUSE_MS + 600,easing:'linear',fill:'forwards'});
      const timer = setTimeout(done,HOUSE_MS + 1900); return () => clearTimeout(timer);
    },[]);
    return h('span',{'aria-hidden':true},
      h('span',{ref,className:'house-bot house-leaver moving' + (delivered ? ' delivered' : ''),style:{left:0,top:0,width:gone.size,height:gone.size,transform:`translate(-50%,-50%) translate(${gone.at.x}px,${gone.at.y}px)`}},h('span',{className:'bot-art'},botArt(gone.item.project_slug,gone.item.project,logo,gone.size >= 24)),h('i',{className:'bot-parcel'})),
      delivered && h('span',{className:'house-confetti',style:{left:exitAt.x,top:exitAt.y}},...Array.from({length:14},(_,i) => h('i',{key:i,style:{'--x':Math.round(Math.cos(i * 2.4) * (12 + i * 1.6)) + 'px','--y':Math.round(Math.sin(i * 2.4) * (12 + i * 1.6)) + 'px',background:['var(--amber)','var(--ui-green,var(--ok))','var(--ui-blue,var(--ink))','var(--ui-purple,var(--ink))'][i % 4]}}))));
  }
  // The number of desks: one setting, fixed, automatic or blocked. Its state comes from the controller plugin named in
  // the settings, or from this plugin's own API. docs/configuration.md, « Slots controller ».
  // A change applies at once and can be undone; only a restart asks first.
  const AUTO_KEYS = ['min','max','drop','high','swap','rise','calm','low'];
  const slotTarget = target => t(target === 'vm' ? 'slotsTargetVm' : 'slotsTargetHermes');
  const slotsAuto = auto => Object.fromEntries(AUTO_KEYS.map(k => [k,auto[k]]));
  // The setting in place, written as the request that would ask for it.
  function slotsSetting(status) {
    const plan = status.block && status.block.restart;
    if (status.mode === 'blocked') return {mode:'blocked',restart:plan ? {target:plan.target,resume:plan.resume} : null};
    return status.mode === 'auto' && status.auto ? {mode:'auto',auto:slotsAuto(status.auto)} : {mode:'fixed',count:status.limit};
  }
  // What « Undo » would send: nothing for an unknown number, nor for a planned restart (it asks first).
  const slotsBefore = status => { const now = slotsSetting(status); return now.restart || now.mode === 'fixed' && now.count == null ? null : now; };
  const slotsButton = status => status.mode === 'blocked' ? t('slotsBlocked') : status.limit == null ? t('slotsUnknown') : t(status.mode === 'auto' ? 'slotsAutoNow' : 'slotsFixed',{count:status.limit});
  const slotsResume = block => { const b = block.before || {}; return b.mode === 'auto' ? t('slotsResumeAuto') : b.limit == null ? t('slotsResume') : t('slotsResumeFixed',{count:b.limit}); };
  // Why the automatic number is what it is.
  function slotsReason({limit,auto,reading}) {
    if (reading.load == null || reading.swap == null) return t('slotsUnread',{count:limit});
    if (reading.load > auto.high || reading.swap > auto.swap) return limit <= auto.min ? t('slotsBusyMin') : t('slotsBusy',{min:auto.min});
    if (reading.load < auto.low) return limit >= auto.max ? t('slotsCalmMax') : t('slotsCalmUp',{max:auto.max});
    return t('slotsSteady');
  }
  // Tab stays inside a dialog.
  function keepTab(e, root) {
    if (e.key !== 'Tab') return;
    const stops = Array.from(root.querySelectorAll('button:not(:disabled),input')), first = stops[0], end = stops[stops.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
  }
  // − number +. A press counts at once; a typed number counts when the field is left or on Enter, if it is in range.
  function Stepper({name, label, bare, value, min, max, step = 1, unit, onChange}) {
    const [typed,setTyped] = useState(null), [left,setLeft] = useState(false), id = 'slots-' + name;
    const number = typed == null ? value : /^\s*\d+\s*$/.test(typed) ? Number(typed) : NaN, wrong = typed != null && left && !(number >= min && number <= max);
    const commit = () => { setLeft(true); if (typed == null || !(number >= min && number <= max)) return; setTyped(null); if (number !== value) onChange(number,0); };
    const move = by => { setTyped(null); onChange(value == null ? min : Math.max(min,Math.min(max,value + by)),600); };
    return h('div',{className:'slots-field'},!bare && h('label',{htmlFor:id},label),
      h('div',{className:'slots-step'},
        h('button',{type:'button','aria-label':t('slotsMinus',{label}),disabled:value == null || value <= min,onClick:() => move(-step)},'−'),
        h('input',{id,name,type:'text',inputMode:'numeric',autoComplete:'off','aria-label':bare ? label : undefined,'aria-invalid':wrong || undefined,'aria-describedby':wrong ? id + '-wrong' : undefined,value:typed == null ? value == null ? '' : String(value) : typed,
          onChange:e => { setTyped(e.target.value); setLeft(false); },onBlur:commit,onKeyDown:e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') setTyped(null); }}),
        h('button',{type:'button','aria-label':t('slotsPlus',{label}),disabled:value != null && value >= max,onClick:() => move(step)},'+')),
      unit != null && h('span',{className:'slots-unit'},unit),
      wrong && h('p',{id:id + '-wrong',className:'slots-error',role:'alert'},t('slotsRange',{min,max})));
  }
  // What a change did, with its way back. In the panel while it is open, else at the bottom of the page.
  function SlotsSaid({busy, said, onUndo, onDismiss, idle}) {
    return h(Fragment,null,h('div',{className:'undo-copy'},busy ? t('slotsSending') : !said ? idle : said.error ? h('span',{role:'alert',className:'slots-error'},text(said.error)) : text(said.text)),
      !busy && said && said.back && h('button',{type:'button',className:'btn slots-undo-change',onClick:onUndo},t('undoAction')),
      !busy && said && said.error && onDismiss && h('button',{type:'button',className:'btn','aria-label':t('close'),onClick:onDismiss},'×'));
  }
  function SlotsPanel({status, setting, missing, busy, said, opener, onApply, onUndo, onClose}) {
    const panel = useRef(null), closing = useRef(onClose); closing.current = onClose;
    useEffect(() => {
      const on = panel.current.querySelector('[role=radio][tabindex="0"]'); if (on) on.focus({preventScroll:true});
      const runs = enter([panel.current]);
      const key = e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); closing.current(true); } };
      const out = e => { if (e.target.isConnected && !panel.current.contains(e.target) && !(opener.current && opener.current.contains(e.target))) closing.current(false); };
      document.addEventListener('keydown',key); document.addEventListener('click',out);
      return () => { runs && runs.forEach(r => r.cancel()); document.removeEventListener('keydown',key); document.removeEventListener('click',out); };
    },[]);
    const auto = setting.auto || status.auto, reading = status.mode === 'auto' && setting.mode === 'auto' && status.reading, share = v => v == null ? t('slotsNotMeasured') : t('slotsPercent',{value:Math.round(v)});
    const choose = mode => { if (mode === setting.mode || mode === 'auto' && !auto) return; onApply(mode === 'fixed' ? {mode,count:status.limit || 1} : mode === 'auto' ? {mode,auto:slotsAuto(auto)} : {mode,restart:null},'mode',0); };
    // Arrows only move: choosing applies at once, so it takes Enter, Space or a press (ARIA APG, manual activation).
    const move = e => {
      const rows = Array.from(panel.current.querySelectorAll('[role=radio]')), at = rows.indexOf(e.currentTarget);
      const to = {ArrowDown:at + 1,ArrowRight:at + 1,ArrowUp:at - 1,ArrowLeft:at - 1,Home:0,End:rows.length - 1}[e.key];
      if (to != null) { e.preventDefault(); rows[(to + rows.length) % rows.length].focus(); }
    };
    const mode = (name,label,help,off) => h('button',{type:'button',role:'radio','aria-checked':setting.mode === name,'aria-disabled':off || undefined,tabIndex:setting.mode === name ? 0 : -1,'data-mode':name,className:'slots-mode',onClick:() => choose(name),onKeyDown:move},
      h('i',{'aria-hidden':true}),h('span',null,h('b',null,t(label)),h('small',null,help)));
    const rule = (key,label,min,max,more) => h(Stepper,Object.assign({key,name:key,label:t(label),min,max,value:auto[key],onChange:(v,delay) => onApply({mode:'auto',auto:Object.assign({},slotsAuto(auto),{[key]:v})},key,delay)},more));
    const share100 = (key,label,min,max) => rule(key,label,min,max,{value:Math.round(auto[key] * 100),step:10,unit:'%',onChange:(v,delay) => onApply({mode:'auto',auto:Object.assign({},slotsAuto(auto),{[key]:v / 100})},key,delay)});
    return h('div',{className:'slots-layer'},h('div',{ref:panel,id:'slots-panel',className:'slots-panel',role:'dialog','aria-label':t('slotsTitle')},
      h('div',{className:'slots-top'},h('h3',null,t('slotsTitle')),h('button',{type:'button',className:'slots-close','aria-label':t('close'),title:t('close'),onClick:() => onClose(true)},icon('xmark'))),
      h('div',{className:'slots-modes',role:'radiogroup','aria-label':t('slotsTitle')},
        mode('fixed','slotsModeFixed',t('slotsFixedHelp')),
        setting.mode === 'fixed' && h('div',{className:'slots-under'},h(Stepper,{name:'count',label:t('slotsCount'),bare:true,value:setting.count,min:1,max:64,onChange:(count,delay) => onApply({mode:'fixed',count},'count',delay)})),
        mode('auto','slotsModeAuto',auto ? t('slotsAutoHelp') : missing ? t('slotsAutoMissing',{name:missing}) : t('slotsAutoNone'),!auto),
        setting.mode === 'auto' && h('div',{className:'slots-under'},
          h('div',{className:'slots-bounds'},rule('min','slotsMin',1,auto.max),rule('max','slotsMax',auto.min,64)),
          reading && h('p',{className:'slots-reading'},slotsReason(status),h('small',null,text(t('slotsReading',{load:share(reading.load == null ? null : reading.load * 100),swap:share(reading.swap),time:formatTime(new Date(reading.at * 1000))})))),
          h('details',{className:'slots-rules'},h('summary',null,h('span',null,t('slotsRules'),h('small',null,t('slotsRulesNow',{drop:auto.drop,high:Math.round(auto.high * 100),rise:auto.rise,calm:auto.calm})))),
            h('fieldset',null,h('legend',null,t('slotsClose')),share100('high','slotsHigh',Math.round(auto.low * 100) + 1,2000),rule('swap','slotsSwap',10,100,{step:5,unit:'%'}),rule('drop','slotsDrop',1,16,{unit:''})),
            h('fieldset',null,h('legend',null,t('slotsReopen')),share100('low','slotsLow',1,Math.round(auto.high * 100) - 1),rule('calm','slotsCalm',1,120,{unit:t('slotsMinutes')}),rule('rise','slotsRise',1,16,{unit:''})),
            h('p',null,h('small',null,t('slotsRulesHelp'))))),
        mode('blocked','slotsModeBlocked',t('slotsBlockedHelp'))),
      h('div',{className:'slots-foot',role:'status'},h(SlotsSaid,{busy,said,onUndo,idle:t('slotsIdle')}))));
  }
  // Blocked: what is still running, what happens next, and the way out. Always in sight while it lasts.
  function SlotsBlock({status, running, sending, away, editable, onResume, onRestart, onKeep}) {
    const block = status.block, plan = block.restart, target = slotTarget(plan ? plan.target : 'hermes'), idle = running === 0, busy = block.phase === 'restarting' || away;
    const lines = busy ? [t('slotsReconnect',{target})] : block.error ? [t('slotsNoRestart',{target}),slotsLeft(running)]
      : [slotsLeft(running),block.phase === 'waiting' && plan ? t(plan.resume ? 'slotsWillResume' : idle ? 'slotsWillStay' : 'slotsWillStayLater',{target}) : block.phase === 'restoring' ? t('slotsRestoring') : t('slotsNothingNew')];
    if (block.restarted_at && !busy) lines.push(t('slotsRestartedAt',{time:formatTime(new Date(block.restarted_at * 1000))}));
    const press = (label,run,cls) => h('button',{key:label,type:'button',className:'btn' + (cls ? ' ' + cls : ''),disabled:sending,onClick:run},label);
    return h('div',{className:'slots-block' + (block.error && !busy ? ' failed' : ''),role:block.error && !busy ? 'alert' : 'status'},
      h('div',null,h('b',null,block.since ? t('slotsBlockedSince',{time:when(block.since)}) : t('slotsBlockedBare')),h('p',null,text(lines.join(' ')))),
      editable && !busy && h('div',{className:'slots-actions'},
        press(slotsResume(block),onResume,'primary'),
        status.targets.length > 0 && (block.error && plan ? press(t('slotsRetry'),() => onRestart(plan)) : plan ? press(t('slotsKeepRunning'),onKeep) : press(t('slotsAskRestart'),() => onRestart(null)))));
  }
  const slotsLeft = running => running == null ? t('slotsLeftUnknown') : t('slotsLeft' + (running === 0 ? 'Zero' : plural(running)),{count:running});
  // A restart cannot be taken back: it is the only change that asks first.
  function RestartDialog({targets, running, plan, onCancel, onConfirm}) {
    const panel = useRef(null), first = useRef(null), cancel = useRef(onCancel), [target,setTarget] = useState(plan ? plan.target : targets[0]), [resume,setResume] = useState(plan ? plan.resume : true);
    cancel.current = onCancel;
    useEffect(() => {
      const before = document.activeElement; first.current.focus();
      const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel.current(); } else keepTab(e,panel.current); };
      window.addEventListener('keydown',key,true); return () => { window.removeEventListener('keydown',key,true); if (before && before.isConnected) before.focus(); };
    },[]);
    return h('div',Object.assign({className:'comms-overlay comms-confirm-overlay'},backdrop(onCancel)),h('div',{ref:panel,className:'comms-dialog comms-confirm slots-restart',role:'alertdialog','aria-modal':'true','aria-labelledby':'slots-restart-title','aria-describedby':'slots-restart-help'},
      h('h2',{id:'slots-restart-title'},t(running === 0 ? 'slotsRestartNow' : 'slotsRestartLater')),
      h('p',{id:'slots-restart-help'},text(slotsLeft(running) + ' ' + t('slotsChats'))),
      targets.length > 1 && h('fieldset',null,h('legend',null,t('slotsTarget')),...targets.map(goal => h('label',{key:goal},h('input',{type:'radio',name:'slots-target',value:goal,checked:target === goal,onChange:() => setTarget(goal)}),slotTarget(goal)))),
      h('label',null,h('input',{type:'checkbox',checked:resume,onChange:e => setResume(e.target.checked)}),t('slotsThenResume')),
      h('div',{className:'comms-dialog-actions'},h('button',{type:'button',className:'btn',ref:first,onClick:onCancel},t('cancel')),
        h('button',{type:'button',className:'btn primary',onClick:() => onConfirm({target,resume})},t(target === 'vm' ? 'slotsRestartVm' : 'slotsRestartHermes')))));
  }
  // The optional « forge » view of the same queue: a pixel-art workshop on one
  // 640 × 400 canvas, one android per card. Counts, logos and card buttons are HTML.
  // forgeLayout is pure; forgeStage draws and moves.
  // Where each kind waits, in art pixels (x, y are the feet). `cap` androids at most, else the last place is « +N ».
  const FORGE_ROWS = {ready:{x:196,step:-34,y:372,cap:6}, mine:{x:250,step:36,y:372,cap:4}, blocked:{x:412,step:36,y:372,cap:3}};
  // On a phone, further apart: the logos keep a readable size without touching.
  const FORGE_NARROW = {ready:{x:196,step:-52,y:372,cap:4}, mine:{x:248,step:52,y:372,cap:3}, blocked:{x:422,step:52,y:372,cap:2}};
  // The sixteen work stations: two rows of eight, the first eight taken in a checkerboard so a small team spreads out;
  // far enough apart that a logo at someone's feet hides neither the head in front nor a « ! ».
  const FORGE_SEATS = Array.from({length:16},(_,i) => { const col = i % 8, row = (col + (i >> 3)) % 2; return {col,row,x:28 + col * 56,y:row ? 260 : 170}; });
  const FORGE_CAST = ['smith','hologram','courier','welder','grinder','drafter','painter'];
  // Per character: the machine it works at and where that stands, left of or beyond its feet; the work row's speed.
  const FORGE_POST = [[0,-20],[2,0],null,[1,-20],[4,-18],[5,-20],[6,-14]], FORGE_FPS = [10,6,11,6,8,5,6];
  const FORGE_COLOURS = ['#e8565c','#3fb4ec','#8fd92a','#ec7fc0','#f0902c','#b48cff','#3fe0c0','#c2905a','#f2f2f8','#7c8cff'];
  const forgeHash = s => { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.codePointAt(0),16777619) >>> 0; return n; };
  const forgeProject = item => item.project_slug || item.project || '';
  // A project keeps its colour; one that shows up takes a colour nobody holds, while there are free ones.
  const forgeColours = new Map();
  function forgeColour(projects) {
    Array.from(new Set(projects)).sort().forEach(project => {
      if (forgeColours.has(project)) return;
      const held = new Set(forgeColours.values()), near = new Set(projects.map(p => forgeColours.get(p)));
      const taken = held.size < FORGE_COLOURS.length ? held : near, start = forgeHash(project) % FORGE_COLOURS.length;
      const order = FORGE_COLOURS.map((_,i) => FORGE_COLOURS[(start + i) % FORGE_COLOURS.length]);
      forgeColours.set(project,order.find(c => !taken.has(c)) || order[0]);
    });
    return forgeColours;
  }
  // A card keeps its station between readings; a freed one goes to a card still without.
  const forgeSeats = new Map();
  function forgeLayout(house, narrow) {
    const placed = new Map(), chips = [], here = new Set(house.work.map(houseKey));
    forgeSeats.forEach((_,key) => { if (!here.has(key)) forgeSeats.delete(key); });
    const used = new Set(forgeSeats.values()), rest = [];
    house.work.forEach(item => {
      const key = houseKey(item);
      let seat = forgeSeats.get(key);
      if (seat == null) { seat = 0; while (used.has(seat)) seat++; if (seat >= FORGE_SEATS.length) return rest.push(item); used.add(seat); forgeSeats.set(key,seat); }
      placed.set(key,{key,item,kind:'work',seat,x:FORGE_SEATS[seat].x,y:FORGE_SEATS[seat].y});
    });
    if (rest.length) chips.push({kind:'work',x:456,y:80,items:rest});
    for (const kind of ['ready','mine','blocked']) {
      const row = (narrow ? FORGE_NARROW : FORGE_ROWS)[kind], list = house[kind], shown = list.length > row.cap ? row.cap - 1 : list.length;
      list.slice(0,shown).forEach((item,i) => placed.set(houseKey(item),{key:houseKey(item),item,kind,x:row.x + row.step * i,y:row.y}));
      // Above the heads, where a phone's wider-than-a-slot chip covers no android.
      if (shown < list.length) chips.push({kind,x:Math.min(458,Math.max(32,row.x + row.step * shown)),y:row.y - 88,items:list.slice(shown)});
    }
    return {placed,chips};
  }
  // The sprites (960 × 240, frames of 80 px; rows walk, work, rest, the courier's second row runs), read once.
  let forgeArt = null;
  const loadForgeArt = () => forgeArt || (forgeArt = Promise.all(FORGE_CAST.map(name => SDK.fetchJSON(API + 'art/' + name).then(reply => new Promise((done,fail) => {
    const image = new Image(); image.onload = () => done(image); image.onerror = fail; image.src = reply.src;
  })))).catch(error => { forgeArt = null; throw error; }));
  const forgeRnd = i => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;
  // The drawing and the movement: androids walk from where they are to where the last reading puts them.
  function forgeStage(canvas, root) {
    const main = canvas.getContext('2d'), actors = new Map(), tints = new Map(), rnd = forgeRnd;
    let g = main, art = null, picked = null, colours = forgeColours, previous = null, chips = [], frame = 0, last = 0, seen = true;
    const R = (x,y,w,ht,fill) => { g.fillStyle = fill; g.fillRect(Math.round(x),Math.round(y),w,ht); };
    const O = (x,y,r,fill) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); R(x - w,y + j,w * 2,1,fill); } };
    // The decor that never moves, drawn once.
    function paintDecor() {
      R(0,0,640,400,'#140f22');
      for (let ty = 96; ty < 400; ty += 32) for (let tx = 0; tx < 640; tx += 32) {
        const k = rnd(tx * 7 + ty);
        R(tx,ty,32,32,['#2c2250','#2f2454','#2a204c'][k * 3 | 0]); R(tx,ty,32,1,'#41326e'); R(tx,ty,1,32,'#3a2c63'); R(tx + 31,ty,1,32,'#1d1638'); R(tx,ty + 31,32,1,'#1d1638');
        for (const [a,d] of [[3,3],[27,3],[3,27],[27,27]]) { R(tx + a,ty + d,2,2,'#1d1638'); R(tx + a,ty + d,1,1,'#584694'); }
        if (k > .8) { R(tx + 9,ty + 12,8,1,'#1d1638'); R(tx + 16,ty + 13,5,1,'#1d1638'); R(tx + 20,ty + 14,1,5,'#1d1638'); }
        for (let s = 0; s < 6; s++) R(tx + rnd(tx + ty + s) * 30,ty + rnd(tx * 3 + s) * 30,1,1,'#3d2f6b');
      }
      for (let x = 0; x < 640; x += 8) {
        const ht = 84 + rnd(x) * 20 | 0;
        R(x,0,8,ht,'#1c1434'); R(x,ht - 10,8,7,'#3a2b62'); R(x + 1,ht - 12,6,2,'#55408a'); R(x,ht - 3,8,4,'#120d24');
        for (let s = 0; s < 9; s++) R(x + rnd(x + s) * 7,rnd(x * 5 + s) * (ht - 14),2 + rnd(s + x) * 4 | 0,2,['#261b46','#2e2254','#150f2a'][s % 3]);
      }
      for (const [x,y] of [[20,70],[178,62],[332,74],[470,58]]) for (const [dx,ht] of [[0,26],[7,38],[15,22]]) {
        R(x + dx,y + 24 - ht,7,ht,'#5d8f1e'); R(x + dx + 1,y + 21 - ht,4,3,'#b6ff3b'); R(x + dx + 1,y + 24 - ht,2,ht,'#d9ff8a'); R(x + dx + 5,y + 24 - ht,2,ht,'#3d6312');
      }
      R(0,30,480,9,'#4a4368'); R(0,30,480,2,'#8a83ad'); R(0,37,480,2,'#2a2542');
      for (let x = 14; x < 480; x += 56) { R(x,28,7,13,'#6c648f'); R(x + 1,28,2,13,'#aaa3c9'); }
      // The furnace.
      R(222,20,76,84,'#4a2c3a'); R(226,16,68,6,'#6a4050');
      for (let ry = 24; ry < 100; ry += 10) for (let rx = 224; rx < 280; rx += 18) { const o = ((ry / 10) % 2) * 9; R(rx + o,ry,16,8,'#5c3646'); R(rx + o,ry,16,2,'#7a4a5a'); }
      R(238,58,44,46,'#160a10'); R(234,54,52,6,'#8a8fa8');
      // Outside: the cave mouth, the sky, the mountains and the cliff the water falls from.
      g.save(); g.beginPath(); g.moveTo(496,400); g.lineTo(496,150); g.quadraticCurveTo(505,30,590,16); g.lineTo(640,12); g.lineTo(640,400); g.clip();
      ['#4a3f86','#6a4a8e','#9a5f8c','#d17f70','#eea65e','#f8cc75','#fbe39a'].forEach((f,i) => R(490,i * 30,150,31,f)); O(604,150,16,'#fff3c4');
      for (const [x,y] of [[540,70],[600,50]]) { O(x,y,6,'#fbe3c4'); O(x + 9,y + 2,5,'#fbe3c4'); O(x - 9,y + 3,4,'#fbe3c4'); }
      for (let x = 490; x < 640; x++) { R(x,186 - Math.abs((x % 80) - 40),1,220,'#8a5a86'); R(x,226 - Math.abs(((x + 30) % 56) - 28),1,180,'#5c3d72'); }
      for (let x = 490; x < 640; x += 7) { const ht = 10 + rnd(x) * 14 | 0; for (let j = 0; j < ht; j += 3) R(x - j / 4,262 - ht + j,1 + j / 2,3,'#2f4a3a'); }
      R(490,262,150,140,'#33285a');
      R(586,150,54,200,'#4d3a6e'); for (let s = 0; s < 90; s++) R(588 + rnd(s) * 48,156 + rnd(s + 9) * 190,8,3,s % 3 ? '#65508a' : '#33264f');
      R(584,144,56,10,'#5f9a2a'); for (let x = 586; x < 640; x += 5) R(x,150,3,4 + rnd(x) * 8,'#5f9a2a'); R(584,144,56,3,'#8fd92a');
      g.restore();
      g.strokeStyle = '#120d24'; g.lineWidth = 22; g.beginPath(); g.moveTo(492,286); g.lineTo(494,150); g.quadraticCurveTo(505,30,590,14); g.lineTo(650,8); g.stroke();
      g.strokeStyle = '#3a2b62'; g.lineWidth = 12; g.stroke();
      for (let s = 0; s < 34; s++) { const u = s / 34, x = u < .4 ? 492 + u * 5 : 494 + (u - .4) * 240, y = u < .4 ? 286 - u * 340 : 150 - Math.sin((u - .4) * 2.6) * 136; O(x + (rnd(s) - .5) * 10,y + (rnd(s + 3) - .5) * 8,3 + rnd(s + 7) * 4 | 0,s % 2 ? '#4d3a7c' : '#2a1f4a'); }
      // The bridge out.
      R(472,296,168,26,'#5a4470'); for (let x = 472; x < 640; x += 14) { R(x,296,12,26,'#7a5a6a'); R(x,296,12,3,'#a8808a'); R(x + 5,302,2,2,'#2a1f3a'); R(x + 5,314,2,2,'#2a1f3a'); }
      for (let x = 478; x < 640; x += 28) { R(x,274,4,24,'#3a2b4a'); R(x,274,4,2,'#a8808a'); R(x,318,4,16,'#3a2b4a'); }
      R(472,278,168,3,'#c2905a'); R(472,322,168,6,'#2a1f3a');
      // Waiting for a desk: the rope at the entrance. Waiting for the owner: the yellow floor. Stopped: the dull mat.
      R(8,368,208,6,'#201840'); for (let x = 10; x < 216; x += 40) { R(x,366,4,18,'#8a83ad'); R(x - 1,364,6,4,'#ffd45a'); } R(12,370,200,3,'#c2455a');
      R(232,330,156,48,'#7a5a18'); R(235,333,150,42,'#a57c1e'); for (let x = 240; x < 380; x += 12) R(x,337,6,34,'#b98d28');
      R(394,336,112,42,'#1d1638'); R(397,339,106,36,'#3a3160'); for (let x = 402; x < 498; x += 16) R(x,342,2,30,'#2a2247');
    }
    const pose = Object.assign(document.createElement('canvas'),{width:96,height:88}).getContext('2d');
    const decor = document.createElement('canvas'); decor.width = 640; decor.height = 400;
    g = decor.getContext('2d'); paintDecor(); g = main;
    // The machine of a station; t stands still when nobody works there.
    function station(x, y, job, t) {
      R(x + 24,y + 52,44,6,'rgba(0,0,0,.35)');
      if (job === 0) {
        R(x + 34,y + 36,26,7,'#aab0c8'); R(x + 34,y + 36,26,2,'#e4e8f8'); R(x + 28,y + 37,8,4,'#8a90a8'); R(x + 40,y + 43,14,9,'#666c86'); R(x + 36,y + 50,22,6,'#8a90a8');
        R(x + 44,y + 33,10,3,(t * 4 | 0) % 2 ? '#ffd45a' : '#ff7a2b');
        const hit = (t * 10) % 12;
        if (hit >= 6 && hit < 9.5) for (let k = 0; k < 14; k++) { const a = (hit - 6) / 3.5, d = rnd(k) * 3.14; R(x + 48 + Math.cos(d) * a * 24,y + 33 - Math.sin(d) * a * 20,2,2,k % 2 ? '#fff2b0' : '#ffa23b'); }
      } else if (job === 1) {
        R(x + 30,y + 40,38,14,'#4a4368'); R(x + 30,y + 40,38,3,'#8a83ad'); R(x + 34,y + 32,30,8,'#7d86a8'); R(x + 36,y + 34,4,4,'#3b415c'); R(x + 56,y + 34,4,4,'#3b415c');
        O(x + 42,y + 30,(t * 20 | 0) % 3 + 2,'rgba(150,235,255,.55)');
        for (let k = 0; k < 16; k++) { const a = (t * 1.6 + k / 16) % 1; R(x + 42 + (rnd(k) - .5) * 40 * a,y + 30 - Math.sin(a * 3.14) * 20 * rnd(k + 3) + a * 14,2,2,a < .5 ? '#f0ffff' : '#5fd4f5'); }
      } else if (job === 2) {
        R(x + 32,y + 44,36,10,'#3a3160'); R(x + 32,y + 44,36,3,'#6c5aa8'); R(x + 44,y + 52,12,6,'#2a2247');
        R(x + 34,y + 10,32,34,'rgba(110,255,190,.14)'); R(x + 34,y + 10,32,1,'#7dffc0');
        for (let k = 0; k < 6; k++) R(x + 37,y + 14 + k * 5,6 + ((k * 7 + (t * 5 | 0)) % 20),2,'#7dffc0');
        R(x + 34,y + 10 + (t * 30 % 34),32,1,'#e0fff0');
      } else if (job === 4) {
        R(x + 36,y + 40,24,14,'#4a4368'); R(x + 36,y + 40,24,2,'#8a83ad'); O(x + 48,y + 34,11,'#8a83ad'); O(x + 48,y + 34,8,'#c9cbe0');
        for (let k = 0; k < 4; k++) { const a = t * 9 + k * 1.57; R(x + 47 + Math.cos(a) * 6,y + 33 + Math.sin(a) * 6,2,2,'#6c648f'); }
        O(x + 48,y + 34,2,'#2a2247');
        for (let k = 0; k < 16; k++) { const u = (t * 2.2 + rnd(k)) % 1; R(x + 38 - u * 22 * rnd(k + 2),y + 28 - Math.sin(u * 2.6) * 18 * rnd(k + 4) + u * 12,2,2,u < .4 ? '#fff2b0' : '#ff9a2b'); }
      } else if (job === 5) {
        R(x + 38,y + 18,34,28,'#1d3f7a'); R(x + 38,y + 18,34,2,'#7fb4ff'); R(x + 42,y + 24,14,1,'#a9d0ff'); R(x + 42,y + 24,1,14,'#a9d0ff'); R(x + 42,y + 38,24,1,'#a9d0ff'); O(x + 62,y + 30,5,'#a9d0ff'); O(x + 62,y + 30,4,'#1d3f7a');
        R(x + 42 + (t * 9 % 26),y + 21,2,22,'#e0f0ff'); R(x + 42,y + 46,3,10,'#3a3160'); R(x + 65,y + 46,3,10,'#3a3160');
      } else {
        const paint = FORGE_COLOURS[(t / 4 | 0) % 6], old = FORGE_COLOURS[((t / 4 | 0) + 5) % 6], u = (t / 4) % 1;
        R(x + 34,y - 2,36,58,'rgba(140,210,255,.16)'); R(x + 34,y - 2,36,2,'#aaa3c9'); R(x + 34,y - 2,2,58,'#6c648f'); R(x + 68,y - 2,2,58,'#6c648f'); R(x + 51,y,2,12,'#8a90a8');
        R(x + 45,y + 12,14,26,'#140f22'); R(x + 46,y + 13,12,24,old); R(x + 46,y + 13,12,24 * u | 0,paint); R(x + 48,y + 14,2,22,'rgba(255,255,255,.5)');
        g.save(); g.globalAlpha *= .5; for (let k = 0; k < 14; k++) { const q = (t * 1.5 + k / 14) % 1; O(x + 30 + q * 18,y + 24 + (rnd(k) - .5) * 22 * q,1 + q * 3 | 0,paint); } g.restore();
      }
    }
    function gear(x, y, r, a, fill) { for (let k = 0; k < 8; k++) { const b = a + k * .785; R(x + Math.cos(b) * r - 3,y + Math.sin(b) * r - 3,6,6,fill); } O(x,y,r,fill); O(x,y,r * .55 | 0,'#2a2247'); O(x,y,3,'#aaa3c9'); }
    // Gears, fire, smoke, waterfall, birds, conveyor and drone.
    function scenery(t) {
      gear(112,58,18,t,'#6c648f'); gear(140,80,11,-t * 1.6 + .4,'#8a83ad'); gear(404,66,16,-t,'#6c648f');
      for (let k = 0; k < 22; k++) { const u = (t * 1.4 + rnd(k)) % 1, ht = 28 * (1 - u); R(242 + rnd(k + 5) * 34 + Math.sin(t * 6 + k) * 2,104 - u * 38 - ht / 4,4,ht / 3 + 2,u < .35 ? '#fff0a8' : u < .65 ? '#ffa23b' : '#e0453a'); }
      g.fillStyle = `rgba(255,140,50,${.1 + Math.sin(t * 9) * .02 + Math.sin(t * 5) * .02})`; g.beginPath(); g.ellipse(260,112,74,30,0,0,7); g.fill();
      for (let k = 0; k < 10; k++) { const u = (t * .35 + k / 10) % 1; O(452 + Math.sin(k + t) * 6,96 - u * 62,3 + u * 9 | 0,`rgba(220,215,240,${.28 * (1 - u)})`); }
      for (let x = 0; x < 18; x++) { R(592 + x,152,1,208,x % 4 ? '#4aa8d8' : '#7cc8ea'); for (let k = 0; k < 5; k++) R(592 + x,152 + (k * 43 + t * 120 + rnd(x) * 60) % 200,1,7 + rnd(x + k) * 8,'#e8f8ff'); }
      R(590,150,22,4,'#e8f8ff'); R(512,362,128,38,'#2f7fb4');
      for (let k = 0; k < 16; k++) { const u = (t * .5 + rnd(k)) % 1; R(601 + (k % 2 ? 1 : -1) * u * 70,366 + rnd(k + 2) * 30,10 * (1 - u) + 2 | 0,2,'#bfe8fa'); }
      for (let k = 0; k < 20; k++) { const u = (t * .9 + rnd(k)) % 1; O(601 + (rnd(k + 7) - .5) * 40,364 - u * 22,2 + (1 - u) * 4 | 0,`rgba(235,250,255,${.75 * (1 - u)})`); }
      g.drawImage(decor,472,272,168,62,472,272,168,62);
      for (let x = 0; x < 18; x += 3) R(592 + x,328 + (t * 90 + x * 7) % 28,2,6,'#e8f8ff');
      for (let k = 0; k < 3; k++) { const x = 520 + ((t * 14 + k * 40) % 120), y = 60 + k * 22 + Math.sin(t + k) * 5, flap = (t * 5 + k | 0) % 2 ? -3 : 3; R(x,y,3,2,'#3a2b52'); R(x - 4,y + flap,4,2,'#3a2b52'); R(x + 3,y + flap,4,2,'#3a2b52'); }
      R(0,286,470,12,'#161128'); R(0,286,470,2,'#6c648f'); R(0,296,470,2,'#4a4368');
      for (let x = 0; x < 466; x += 14) { const p = x + (t * 22 % 14); R(p,289,3,6,'#8fd92a'); R(p + 3,291,2,2,'#8fd92a'); }
      const x = (t * 40 % 720) - 40, y = 108 + Math.sin(t * 3) * 6 | 0;
      R(x,y,20,10,'#c9cbe0'); R(x,y,20,3,'#f0f2ff'); R(x + 13,y + 4,5,4,(t * 3 | 0) % 2 ? '#ff6b6b' : '#7a2a36'); R(x + 5,y + 10,10,6,'#8fd92a');
      for (const o of [-6,16]) { const blade = (t * 20 | 0) % 2 ? 12 : 5; R(x + o + 5 - blade / 2,y - 4,blade,2,'#fff'); R(x + o + 4,y - 3,2,4,'#666a8c'); }
    }
    // The sheet filled with one colour, drawn one pixel around the sprite: the outline of its project.
    function tint(cast, colour) {
      const key = cast + colour;
      if (!tints.has(key)) {
        const sheet = art[cast], copy = document.createElement('canvas'); copy.width = sheet.width; copy.height = sheet.height;
        const z = copy.getContext('2d'); z.drawImage(sheet,0,0); z.globalCompositeOperation = 'source-in'; z.fillStyle = colour; z.fillRect(0,0,copy.width,copy.height);
        tints.set(key,copy);
      }
      return tints.get(key);
    }
    const alphaOf = a => (picked != null && a.project !== picked ? .18 : 1) * (a.kind === 'blocked' && !a.path.length ? .55 : 1);
    const busy = a => a.kind === 'work' && !a.item.stale && a.item.activity !== 'idle';
    function android(a, t) {
      const here = !a.path.length, colour = colours.get(a.project) || FORGE_COLOURS[0], courier = a.cast === 2, working = here && busy(a), pacing = working && courier;
      let row = 2, fps = 5, flip = a.kind === 'mine' || a.kind === 'blocked', load = false;
      if (!here) { row = a.run && courier ? 1 : 0; fps = a.run ? 20 : 13; flip = a.left; load = a.run; }
      else if (pacing) { row = 0; fps = 11; flip = a.back; load = !a.back; }
      else if (working) { row = 1; fps = FORGE_FPS[a.cast]; }
      const cx = Math.round(a.x), fy = Math.round(a.y), f = ((t + a.phase) * fps | 0) % 12;
      g.save(); g.globalAlpha = alphaOf(a);
      g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(cx,fy,17,5,0,0,7); g.fill();
      g.strokeStyle = colour; g.lineWidth = 2; g.beginPath(); g.ellipse(cx,fy,16,5,0,0,7); g.stroke();
      if (working && (a.cast === 1 || a.cast === 5)) { R(cx - 13,fy - 24,20,5,'#6c5aa8'); R(cx - 9,fy - 19,4,17,'#3a3160'); R(cx + 1,fy - 19,4,17,'#3a3160'); }
      // Body and outline are put together first, so a faded android does not turn into its project's colour.
      const scene = g; g = pose; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,96,88); g.translate(48,8); if (flip) g.scale(-1,1);
      if (art) {
        const outline = tint(a.cast,colour);
        for (const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]) g.drawImage(outline,f * 80,row * 80,80,80,-40 + ox,oy,80,80);
        g.drawImage(art[a.cast],f * 80,row * 80,80,80,-40,0,80,80);
      }
      // The crate carried out.
      if (load) { R(-15,22,9,17,'#140f22'); R(-14,23,7,15,'#8fd92a'); R(-13,25,2,11,'#d9ff8a'); R(-15,22,9,2,'#aab0c8'); }
      g = scene; g.drawImage(pose.canvas,cx - 48,fy - 81);
      g.restore();
      // Only the owner's cards call, with the bouncing « ! ».
      if (a.kind === 'mine' && here && !a.vanish) {
        const b = Math.sin(t * 4 + a.phase * 7) * 3 | 0;
        g.save(); g.globalAlpha = alphaOf(a);
        R(cx - 8,fy - 94 + b,16,20,'#140f22'); R(cx - 6,fy - 92 + b,12,16,'#ffd45a'); R(cx - 1,fy - 89 + b,3,7,'#140f22'); R(cx - 1,fy - 80 + b,3,3,'#140f22');
        g.restore();
      }
    }
    function draw(t) {
      g.drawImage(decor,0,0); scenery(t);
      const floor = [];
      actors.forEach(a => {
        const post = a.kind === 'work' && !a.vanish && FORGE_POST[a.cast];
        if (post) { const seat = FORGE_SEATS[a.seat]; floor.push([seat.y,0,() => { g.save(); g.globalAlpha = alphaOf(a); station(seat.x + post[1],seat.y - 52,post[0],busy(a) && !a.path.length ? t + a.phase : 0); g.restore(); }]); }
        floor.push([a.y,1,() => android(a,t)]);
      });
      floor.sort((a,b) => a[0] - b[0] || a[1] - b[1]).forEach(part => part[2]());
      // Fireflies, above everyone.
      for (let k = 0; k < 44; k++) { const s = 8 + k % 5 * 5; R((rnd(k) * 480 + t * 7 + Math.sin(t + k) * 6) % 480,400 - (rnd(k + 1) * 400 + t * s) % 390,k % 7 ? 1 : 2,k % 7 ? 1 : 2,k % 3 ? '#b6ff3b' : '#ffd45a'); }
    }
    // Along the floor when the height does not change, else through the aisle above the conveyor.
    const way = (from, to) => Math.abs(from.y - to.y) < 2 ? [{x:to.x,y:to.y}] : [{x:from.x,y:282},{x:to.x,y:282},{x:to.x,y:to.y}];
    const length = (from, path) => path.reduce((sum,p,i) => sum + Math.hypot(p.x - (i ? path[i - 1] : from).x,p.y - (i ? path[i - 1] : from).y),0);
    function send(a, path, speed, run) { a.path = path; a.speed = Math.max(speed,length(a,path) / 5); a.run = !!run; a.pace = 0; a.back = false; }
    // A new reading. The first one puts everybody in place; afterwards nobody jumps.
    function update(house, layout, pick, palette) {
      picked = pick; colours = palette; chips = layout.chips;
      const first = !previous, moves = new Map((previous ? houseMoves(previous,house) : []).map(m => [m.key,m]));
      previous = house;
      layout.placed.forEach((to,key) => {
        let a = actors.get(key);
        if (!a) {
          const hash = forgeHash(key);
          // Someone new comes in by the entrance, on the left.
          a = {key,cast:hash % FORGE_CAST.length,phase:(hash % 97) / 40,x:first ? to.x : -30,y:to.y,home:null,path:[],pace:0};
          actors.set(key,a);
        }
        const moved = !a.home || a.home.x !== to.x || a.home.y !== to.y;
        Object.assign(a,{item:to.item,kind:to.kind,seat:to.seat,project:forgeProject(to.item),home:{x:to.x,y:to.y}});
        if (a.vanish || moved) { a.vanish = false; if (first) { a.x = to.x; a.y = to.y; } else send(a,a.x < 0 && to.y < 282 ? [{x:8,y:282},{x:to.x,y:282},{x:to.x,y:to.y}] : way(a,to),90); }
      });
      actors.forEach((a,key) => {
        if (layout.placed.has(key) || a.vanish) return;
        a.vanish = true;
        const move = moves.get(key), to = move && move.to;
        // Still waiting, only past the last place: to the « +N ».
        const hidden = chips.find(chip => chip.items.some(item => houseKey(item) === key));
        if (hidden) { a.kind = hidden.kind; send(a,way(a,{x:hidden.x,y:hidden.kind === 'work' ? FORGE_SEATS[0].y : FORGE_ROWS[hidden.kind].y}),90); }
        else if (to === 'away' || to === 'scheduled') send(a,way(a,{x:-40,y:a.y}),90);
        // Out over the bridge; a delivery runs, its crate in its arms.
        else send(a,[{x:a.x,y:282},{x:462,y:282},{x:492,y:318},{x:680,y:318}],to === 'delivered' ? 150 : 90,to === 'delivered');
      });
    }
    function step(dt) {
      actors.forEach((a,key) => {
        let left = a.speed * dt;
        while (a.path.length && left > 0) {
          const p = a.path[0], d = Math.hypot(p.x - a.x,p.y - a.y);
          if (Math.abs(p.x - a.x) > .5) a.left = p.x < a.x;
          if (d <= left) { a.x = p.x; a.y = p.y; left -= d; a.path.shift(); } else { a.x += (p.x - a.x) * left / d; a.y += (p.y - a.y) * left / d; left = 0; }
        }
        if (a.path.length) return;
        a.run = false;
        if (a.vanish) return void actors.delete(key);
        // The courier works on foot: to and fro in front of its station, shorter when the next one is taken.
        if (a.cast === 2 && busy(a)) {
          const seat = FORGE_SEATS[a.seat], next = Array.from(actors.values()).some(o => o !== a && o.kind === 'work' && FORGE_SEATS[o.seat] && FORGE_SEATS[o.seat].row === seat.row && FORGE_SEATS[o.seat].col === seat.col + 1);
          const reach = next ? (canvas.clientWidth < 560 ? 4 : 20) : 40;
          a.pace = Math.max(0,a.pace + (a.back ? -1 : 1) * 30 * dt);
          if (a.pace >= reach) { a.back = true; a.pace = Math.max(reach,a.pace - 60 * dt); } else if (a.pace <= 0) a.back = false;
          a.x = a.home.x + a.pace;
        } else if (Math.abs(a.x - a.home.x) > .5) send(a,[{x:a.home.x,y:a.home.y}],40);
      });
    }
    // Buttons and logos follow their android's feet.
    function follow() {
      let leaving = 0, walking = 0;
      actors.forEach(a => { if (a.vanish) leaving++; else if (a.path.length) walking++; });
      root.querySelectorAll('.forge-bot, .forge-logo').forEach(el => {
        const a = actors.get(el.dataset.key); if (!a) return;
        const left = (a.x / 6.4).toFixed(2) + '%', top = (a.y / 4).toFixed(2) + '%';
        if (el.style.left !== left) el.style.left = left;
        if (el.style.top !== top) el.style.top = top;
      });
      if (root.dataset.leaving !== String(leaving)) root.dataset.leaving = leaving;
      if (root.dataset.walking !== String(walking)) root.dataset.walking = walking;
    }
    const tick = now => {
      frame = requestAnimationFrame(tick);
      const dt = now - last; if (dt < 33) return; last = now;
      step(Math.min(dt,100) / 1000); draw(now / 1000); follow();
    };
    // The loop runs only while the drawing is on screen and the page visible.
    const run = () => {
      const on = seen && !document.hidden;
      if (on && !frame) { last = performance.now() - 34; frame = requestAnimationFrame(tick); }
      if (!on && frame) { cancelAnimationFrame(frame); frame = 0; }
    };
    const watch = new IntersectionObserver(list => { seen = list[list.length - 1].isIntersecting; run(); });
    watch.observe(canvas); document.addEventListener('visibilitychange',run); run();
    return {
      update:(...reading) => { update(...reading); follow(); },
      art:images => { art = images; },
      stop:() => { cancelAnimationFrame(frame); frame = 0; seen = false; watch.disconnect(); document.removeEventListener('visibilitychange',run); }
    };
  }
  // The swatch of each kind, the colour of its place in the drawing.
  const FORGE_KEY = {work:'#8fd92a',ready:'#c2455a',mine:'#ffd45a',blocked:'#6c5aa8'};
  const forgeSwatch = colour => h('i',{className:'forge-swatch',style:{background:colour},'aria-hidden':true});
  function Forge(props) {
    const {data,onPick,big,onEnlarge} = props, house = houseOf(data);
    const stage = useRef(null), canvas = useRef(null), engine = useRef(null), [picked,setPicked] = useState(null), [failed,setFailed] = useState(false), [narrow,setNarrow] = useState(() => window.innerWidth < 600);
    const layout = forgeLayout(house,!big && narrow);
    const projects = new Map();
    ['work','ready','mine','blocked'].forEach(kind => house[kind].forEach(item => {
      const key = forgeProject(item);
      if (!projects.has(key)) projects.set(key,{key,name:item.project,work:0,ready:0,mine:0,blocked:0});
      projects.get(key)[kind]++;
    }));
    const colours = forgeColour(Array.from(projects.keys())), pick = projects.has(picked) ? picked : null;
    useEffect(() => {
      if (failed) return;
      let alive = true; const scene = forgeStage(canvas.current,stage.current); engine.current = scene;
      loadForgeArt().then(images => { if (alive) scene.art(images); }, () => { if (alive) setFailed(true); });
      return () => { alive = false; engine.current = null; scene.stop(); };
    },[failed]);
    useEffect(() => {
      if (failed || !stage.current) return;
      const observer = new ResizeObserver(entries => setNarrow(entries[0].contentRect.width < 560));
      observer.observe(stage.current); return () => observer.disconnect();
    },[failed]);
    useEffect(() => { if (engine.current) engine.current.update(house,layout,pick,colours); });
    // Without its sprites the forge shows nobody: the house says the same things.
    if (failed) return h(Fragment,null,h('p',{className:'house-note',role:'alert'},t('forgeFailed'),' ',h('button',{type:'button',className:'slots-undo',onClick:() => setFailed(false)},t('readRetry'))),h(Rooms,props));
    const open = item => () => openItem(item,onPick);
    const desks = data.desks, seatOf = item => (layout.placed.get(houseKey(item)) || {}).seat, closing = closingCards(house.work,seatOf,desks.open), taken = new Set(house.work.map(seatOf));
    const shut = FORGE_SEATS.map((at,i) => Object.assign({i},at)).filter(({i}) => desks.open != null && i >= desks.open && i < desks.drawn && !taken.has(i));
    const label = (item,kind) => itemLabel(item,kind,closing.has(houseKey(item)));
    const total = kind => kind === 'work' ? workLabel(house.work.length,desks)
      : t({ready:'houseLabelReady',mine:'houseLabelMine',blocked:'houseLabelBlocked',scheduled:'houseLabelScheduled'}[kind],{count:house[kind].length});
    const counts = p => [['work',t('houseLabelWorkOpen',{count:p.work})],['ready',t('houseLabelReady',{count:p.ready})],['mine',t('houseLabelMine',{count:p.mine})]];
    const hidden = big ? layout.chips : [], seenProjects = new Set(), selected = projects.get(pick);
    const projectLabel = p => [text(p.name),...counts(p).map(c => c[1])].join(', ');
    const clear = () => { const first = Array.from(stage.current.querySelectorAll('.forge-logo')).find(el => el.tabIndex === 0 && el.getAttribute('aria-pressed') === 'true'); setPicked(null); if (first) first.focus(); };
    return h('div',{className:'forge' + (big ? ' big' : '')},
      h('ul',{className:'forge-legend'},...['work','ready','mine','blocked','scheduled'].map(kind => h('li',{key:kind,className:'forge-total-' + kind},FORGE_KEY[kind] && forgeSwatch(FORGE_KEY[kind]),total(kind),
        kind === 'scheduled' && house.more > 0 && h('b',{title:t('houseLater',{count:house.more})},' +' + house.more)))),
      h('div',{className:'forge-view'},h('div',{className:'forge-stage' + (!big && narrow ? ' narrow' : ''),ref:stage},
        h('canvas',{ref:canvas,width:640,height:400,'aria-hidden':true}),
        selected && h('div',{className:'forge-status',role:'status'},h('span',{className:'forge-status-text'},projectLabel(selected)),h('button',{type:'button',className:'forge-picked',title:t('forgeAll'),'aria-label':t('forgeAll'),onClick:clear},
          h('b',null,text(selected.name)),...counts(selected).map(([kind,label]) => h('span',{key:kind,title:label},forgeSwatch(FORGE_KEY[kind]),selected[kind])),icon('xmark'))),
        ...shut.map(({i,x,y}) => h('i',{key:'off' + i,className:'forge-off','aria-hidden':true,style:{left:(x / 6.4) + '%',top:(y / 4) + '%'}})),
        ...Array.from(layout.placed.values(),({key,item,kind}) => h('button',{key,type:'button',className:'forge-bot is-' + kind + (closing.has(key) ? ' closes' : ''),'data-key':key,title:label(item,kind),'aria-label':label(item,kind),onClick:open(item)})),
        h('div',{className:'forge-logos',role:'group','aria-label':t('rackProjects')},...Array.from(layout.placed.values(),({key,item}) => {
          const project = forgeProject(item), p = projects.get(project), first = !seenProjects.has(project); seenProjects.add(project);
          return h('button',{key,type:'button',className:'forge-logo' + (pick != null && pick !== project ? ' off' : ''),'data-key':key,style:{borderColor:colours.get(project)},tabIndex:first ? 0 : -1,'aria-pressed':pick === project,title:projectLabel(p),'aria-label':projectLabel(p),onClick:() => setPicked(pick === project ? null : project)},h(ProjectLogo,{slug:item.project_slug,name:item.project,size:'100%'}));
        })),
        ...layout.chips.map(chip => { const count = chip.items.length, at = {left:(chip.x / 6.4) + '%',top:(chip.y / 4) + '%'};
          // Enlarged, the cards past the last place are listed under the drawing.
          return big ? h('span',{key:'m' + chip.kind,className:'forge-more more-' + chip.kind,style:at},'+' + count)
            : h('button',{key:'m' + chip.kind,type:'button',className:'forge-more more-' + chip.kind,style:at,title:t('houseMore',{count}),'aria-label':t('houseMore',{count}),onClick:onEnlarge},'+' + count); }))),
      houseRest(hidden,total,label,open));
  }
  // Enlarged, the cards listed by state under the drawing.
  function houseRest(chips, total, label, open) {
    return chips.length > 0 && h('div',{className:'house-rest'},...chips.map(chip => h('section',{key:chip.kind},
      h('h3',null,total(chip.kind)),h('ul',null,...chip.items.map(item => h('li',{key:houseKey(item)},h('button',{type:'button',title:label(item,chip.kind),'aria-label':label(item,chip.kind),onClick:open(item)},
        h(ProjectLogo,{slug:item.project_slug,name:item.project,size:26}),h('span',{className:'house-rest-text'},h('span',null,text(item.title)),chip.kind === 'blocked' && item.reason && h('small',{className:'block-reason'},text(item.reason))))))))));
  }
  // The desks as one row of squares, however many there are: a project's logo or initials, or an empty square.
  function Line({data, onPick, big}) {
    const house = houseOf(data), desks = data.desks, {max,seats,total,closing} = houseSeats(house,desks), by = new Map(house.work.map((item,i) => [seats[i],item]));
    const open = item => () => openItem(item,onPick);
    const label = (item,kind) => itemLabel(item,kind,closing.has(houseKey(item)));
    const heading = kind => (kind === 'work' ? workLabel(house.work.length,desks) : t({ready:'houseLabelReady',mine:'houseLabelMine',blocked:'houseLabelBlocked',scheduled:'houseLabelScheduled'}[kind],{count:house[kind].length})) + (kind === 'scheduled' && house.more ? ' +' + house.more : '');
    const chips = big ? ['work','ready','mine','blocked','scheduled'].filter(kind => house[kind].length).map(kind => ({kind,items:house[kind]})) : [];
    return h('div',{className:'line-view'},h('div',{className:'queue-slots',style:{gap:total <= 20 ? 4 : total <= 32 ? 2 : 1}},...Array.from({length:total},(_,i) => {
      const item = by.get(i), closes = item && closing.has(houseKey(item)), cls = 'queue-slot' + (item ? ' busy' + (closes ? ' closes' : '') : i >= max ? ' off' : '');
      const box = h('span',{className:'queue-box'},item && h(ProjectLogo,{slug:item.project_slug,name:item.project,size:'100%'}));
      return item ? h('button',{key:i,type:'button',className:cls,title:label(item,'work'),'aria-label':label(item,'work'),onClick:open(item)},box) : h('span',{key:i,className:cls,'aria-hidden':true},box);
    })),houseRest(chips,heading,label,open));
  }
  // The drawing chosen in the plugin's settings (plugin.yaml, config_schema).
  const House = props => h(config.queue_view === 'Forge' ? Forge : config.queue_view === 'Line' ? Line : Rooms,props);
  function HouseDialog({data, onPick, close}) {
    const panel = useRef(null);
    useEffect(() => { const before = document.activeElement; panel.current.focus(); return () => { if (before && before.isConnected) before.focus(); }; },[]);
    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      keepTab(e,panel.current);
    };
    return h('div',Object.assign({className:'comms-overlay house-overlay'},backdrop(close)),h('div',{ref:panel,className:'house-dialog',role:'dialog','aria-modal':'true','aria-label':t('queueTitle'),tabIndex:-1,onKeyDown:key},
      h('div',{className:'house-head'},h('h2',null,t('queueTitle')),h('button',{type:'button',className:'btn house-size',onClick:close},t('houseReduce'))),
      h(DeskNote,{desks:data.desks,running:houseOf(data).work.length}),h('div',{className:'house-scroll'},h(House,{data,onPick:onPick && (slug => { close(); onPick(slug); }),big:true}))));
  }
  const queueHeadline = (data, desks) => t(desks.blocked ? 'queueBlocked' : desks.max == null ? 'queueUnknownLimit' : data.running.total >= desks.max ? 'queueFull' : 'queueHeadline',{max:desks.max,agents:t('queueAgents' + plural(data.running.total),{running:data.running.total}),queued:t('queueQueued' + (data.counts.ready === 0 ? 'Zero' : plural(data.counts.ready)),{ready:data.counts.ready})});
  function Queue({onPick, refresh}) {
    const [data,setData] = useState(() => { const d = snapshot.get('queue'); return d && d.limit && d.running && d.counts && Array.isArray(d.running.by_project) && ['ready','stale','quota'].every(k=>Array.isArray(d[k])) ? d : null; }), [error,setError] = useState('');
    // The desks: from the controller plugin when one is named and answers, else from the queue itself.
    const controller = config.slots_controller, [remote,setRemote] = useState(() => controller ? snapshot.get('slots') || null : null), [silent,setSilent] = useState(false), [slotsError,setSlotsError] = useState(false);
    // `want`: the setting asked for, shown in the panel until the answer. `said`: what the last change did.
    const [want,setWant] = useState(null), [sending,setSending] = useState(false), [said,setSaid] = useState(null), [asking,setAsking] = useState(null), fade = useRef(null), opener = useRef(null), saving = useRef(false), job = useRef({}), known = useRef(null), sendRef = useRef(null);
    // The open panel or the enlarged drawing sits in the address, so « Back » closes it and a link opens it.
    const [view,setView] = useState(() => (readAddress() || {}).file || '');
    const go = next => { setView(next); const address = readAddress(); if (address && address.file !== next) writeAddress({...address,file:next}); };
    useEffect(() => { const apply = () => { const address = readAddress(); if (address) setView(address.file); }; window.addEventListener('hashchange',apply); window.addEventListener('popstate',apply); return () => { window.removeEventListener('hashchange',apply); window.removeEventListener('popstate',apply); }; },[]);
    const rpc = (method,params,ms) => host && typeof host.request === 'function' ? host.request('plugin.' + config.slots_controller + '.slots.' + method,params,ms) : Promise.reject(Object.assign(new Error(),{code:-32601}));
    const keep = value => { setRemote(value); snapshot.set('slots',value); setSilent(false); setSlotsError(false); };
    const readSlots = () => { if (config.slots_controller && !saving.current) rpc('status',{},9000).then(value => { if (alive.current && !saving.current && value && value.mode) keep(value); }).catch(e => { if (!alive.current) return; if (e && e.code === -32601) setSilent(true); else setSlotsError(true); }); };
    useEffect(() => { readSlots(); return () => clearTimeout(fade.current); },[controller]);
    const status = controller && !silent ? remote : data && data.slots;
    if (!saving.current) known.current = status;
    const lastLoad = useRef(0), alive = useRef(false), flight = useRef(false);
    const load = () => {
      // One reading at a time; one that hangs does not hold the next ones back.
      if (flight.current && Date.now() - lastLoad.current < 10000) return;
      flight.current = true; lastLoad.current = Date.now(); if (alive.current) readSlots();
      SDK.fetchJSON(API + 'queue').then(value=>{if(alive.current){setData(value);snapshot.set('queue',value);setError('');}}).catch(()=>{if(alive.current)setError(t('readFailed'));}).finally(()=>{flight.current=false;});
    };
    useEffect(() => {
      alive.current = true; load();
      const seen = () => { if (!document.hidden) load(); }, timer = setInterval(seen,10000), flush = () => sendRef.current();
      document.addEventListener('visibilitychange',seen); window.addEventListener('pagehide',flush);
      return () => { alive.current = false; clearInterval(timer); document.removeEventListener('visibilitychange',seen); window.removeEventListener('pagehide',flush); flush(); };
    }, []);
    useEffect(() => { if (Date.now() - lastLoad.current >= 10000) load(); }, [refresh]);
    const limit = data && data.limit, running = status && controller && !silent ? status.running : data ? data.running.total : null, desks = data && desksOf(data,status);
    const notes = !limit || limit.max == null ? [] : [limit.per_profile && limit.per_profile < limit.max && t('housePerProfile',{cap:limit.per_profile,max:limit.max})].filter(Boolean);
    const say = value => { clearTimeout(fade.current); setSaid(value); if (value && !value.error) fade.current = setTimeout(() => setSaid(null),8000); };
    // Presses are gathered, then one request at a time; the last choice wins. `params` null: resume.
    const send = () => {
      const j = job.current, task = j.next, before = known.current; clearTimeout(j.timer); j.timer = null;
      if (saving.current || !task) return;
      saving.current = true; j.next = null; j.task = task;
      const used = controller && !silent, action = task.params ? 'set' : 'resume', was = JSON.stringify(slotsSetting(before));
      const request = revision => { const body = Object.assign({revision},task.params); return used ? rpc(action,body,90000) : SDK.fetchJSON(API + 'queue/slots',{method:'POST',body:JSON.stringify(Object.assign({action},body))}); };
      const refuse = error => { clearTimeout(j.timer); j.timer = j.next = null; setWant(null); say({error}); };
      // The automatic number moves on its own: when the setting is still the same, the request goes again.
      request(before.revision).then(r => !r.ok && r.error === 'changed' && r.status && JSON.stringify(slotsSetting(r.status)) === was ? request(r.status.revision) : r).then(r => {
        if (r.status) known.current = r.status;
        if (!alive.current) return;
        if (r.status) used ? keep(r.status) : setData(d => Object.assign({},d,{slots:r.status}));
        if (!r.ok) return refuse(t({changed:'slotsErrChanged',restarting:'slotsErrRestarting',invalid:'slotsErrInvalid'}[r.error] || 'slotsErrFailed'));
        if (j.next) return;
        setWant(null);
        const p = task.params, seconds = limit.interval;
        if (p && p.mode === 'blocked') { say(null); if ((readAddress() || {file:'desks'}).file === 'desks') close(true); return; }  // the banner says it, with its own way back
        const sameBounds = p && p.auto && before.mode === 'auto' && p.auto.min === before.auto.min && p.auto.max === before.auto.max;
        say({key:task.key,back:task.back,text:task.undone ? t('slotsBack') : !p ? t('slotsResumed',{seconds}) : p.auto ? sameBounds ? t('slotsRuleSet') : t('slotsSetAuto',{min:p.auto.min,max:p.auto.max})
          : t('slotsSetFixed' + plural(p.count),{count:p.count,seconds}) + (limit.advised && p.count > limit.advised && p.count > before.limit ? ' ' + t('houseAdvised',{count:limit.advised}) : '')});
      }).catch(() => { if (alive.current) refuse(t('slotsErrFailed')); }).finally(() => {
        saving.current = false; j.task = null;
        if (j.next) { if (!j.timer) sendRef.current(); return; }
        if (alive.current) { setSending(false); lastLoad.current = 0; flight.current = false; load(); }
      });
    };
    sendRef.current = send;
    const apply = (params, key, delay, undone) => {
      const j = job.current, same = [j.next,j.task,said].find(x => x && x.key === key && x.back);
      j.next = {params,key,undone,back:undone ? null : same ? same.back : slotsBefore(known.current)};
      setWant(params); setSending(true); say(null); clearTimeout(j.timer); j.timer = null;
      if (delay) j.timer = setTimeout(() => sendRef.current(),delay); else send();
    };
    const undo = () => { apply(said.back,'undo',0,true); const on = document.getElementById('slots-panel'); if (on) on.querySelector('[role=radio][tabindex="0"]').focus({preventScroll:true}); };
    const close = back => { go(''); sendRef.current(); if (back && opener.current) opener.current.focus({preventScroll:true}); };
    // The gateway goes away while it restarts: expected, not an error.
    const away = slotsError && !!status && !!status.block && (status.block.phase === 'restarting' || status.block.phase === 'waiting' && status.running === 0), editable = !!status && limit && limit.editable, open = view === 'desks' && editable, big = view === 'large';
    const scene = data && Object.assign({},data,{desks}), blocked = data && houseOf(data).blocked || [];
    const rows = (items,kind) => items.map(i=>h('div',{className:'queue-row',key:kind+i.board+i.task_id},
      h('button',{type:'button',className:'queue-row-button',onClick:()=>cardOpener && cardOpener(i)},icon(kind==='ready'?'ready':kind==='stale'?'manque':'blocked','st st-' + (kind==='ready'?'ready':'blocked')),h('span',null,h('b',null,text(i.title),' ',kind==='ready' && !i.assignee && h('span',{className:'queue-unassigned-warning',role:'img','aria-label':t('queueUnassignedWarning'),title:t('queueUnassignedWarning')},icon('manque'))),h(CardModels,{board:i.board,task_id:i.task_id}),h('small',null,text(kind==='ready'?i.reason:kind==='stale'?t('queueSeen',{hours:Math.max(1,Math.round(i.hours))}):[kind==='blocked' && i.reason,i.model,i.provider,i.project,i.since?t('queueSince',{time:when(i.since)}):''].filter(Boolean).join(' · '))))),
      kind==='quota' && h('div',{className:'queue-command'},i.alias && h('small',null,t('queueOther',{alias:i.alias})),h('code',null,i.command),h(CopyButton,{value:i.command,cls:'btn',label:t('copyCommand')}))));
    return h('section',{className:'section queue-section'},
      h('div',{className:'house-head'},h('h2',null,t('queueTitle')),
        data && h('p',null,queueHeadline(data,desks)),
        editable && h('button',{type:'button',ref:opener,className:'btn slots-open' + (status.mode === 'blocked' ? ' blocked' : ''),'aria-haspopup':'dialog','aria-expanded':open,'aria-controls':open ? 'slots-panel' : undefined,onClick:() => open ? close(true) : go('desks')},slotsButton(status),icon(open ? 'up' : 'down')),
        data && h('button',{type:'button',className:'btn house-size','aria-haspopup':'dialog',title:t('houseEnlarge'),'aria-label':t('houseEnlarge'),onClick:() => go('large')},icon('enlarge'),h('span',null,t('houseEnlarge'))),
        open && h(SlotsPanel,{status,setting:want || slotsSetting(status),missing:silent ? controller : '',busy:sending,said,opener,onApply:apply,onUndo:undo,onClose:close})),
      !open && (sending || said) && h('div',{className:'reply-toasts','aria-live':'polite'},h('div',{className:'undo-toast'},h(SlotsSaid,{busy:sending,said,onUndo:undo,onDismiss:() => say(null)}))),
      asking && h(RestartDialog,{targets:status.targets,running,plan:asking.plan,onCancel:() => setAsking(null),onConfirm:restart => { setAsking(null); apply({mode:'blocked',restart},'restart',0); }}),
      slotsError && !away && h('p',{className:'slots-note',role:'alert'},text(t('slotsReadFailed')),' ',h('button',{type:'button',className:'slots-undo',onClick:readSlots},t('readRetry'))),
      data && status && status.block && h(SlotsBlock,{status,running,sending,away,editable,onResume:() => apply(null,'resume',0),onRestart:plan => setAsking({plan}),onKeep:() => apply({mode:'blocked',restart:null},'restart',0)}),
      error && h('p',{role:'alert'},error), !data && !error && loadingBox(t('sheetLoading'),'queue-loading',sk('100%','house-wait' + (config.queue_view === 'Line' ? ' line-wait' : ''))),data && h('div',null,
        ...notes.map(note => h('p',{key:note,className:'house-note'},text(note))),
        h(House,{data:scene,onPick,onEnlarge:() => go('large')}),
        h(DeskNote,{desks,running:houseOf(data).work.length}),
        big && h(HouseDialog,{data:scene,onPick,close:() => go('')}),
        (data.ready.length>0 || data.stale.length>0 || data.quota.length>0 || blocked.length>0) && h('details',{className:'queue-details'},h('summary',null,t('queueDetails')),
          data.ready.length>0 && h('div',null,h('h3',null,t('queueReady')), ...rows(data.ready,'ready')),
          data.stale.length>0 && h('div',null,h('h3',null,t('queueStale',{hours:data.stale_hours})), ...rows(data.stale,'stale')),
          blocked.length>0 && h('div',null,h('h3',null,t('houseLabelBlocked',{count:blocked.length})), ...rows(blocked,'blocked')),
          data.quota.length>0 && h('div',null,h('h3',null,t('queueQuota')), ...rows(data.quota,'quota')))));
  }
  // `part`: a computer shows everything; a phone shows the question on the home screen ('deck')
  // and the board with the news on their own screen ('rest').
  function Overview({data, fresh, error, products, loading, productError, onPick, onHistory, onRefresh, reload, part, onBack, metrics, metricPending, metricError, onMetricRetry, metricDays, onMetricDays, outbox, focusReply, indicators, indicatorError, onIndicatorRetry}) {
    const [index,setIndex] = useState(0), [all,setAll] = useState(false), deckRef = useRef(null), listRef = useRef(null);
    useEffect(() => { if (deckRef.current) deckRef.current.inert = !fresh; }, [fresh,!!data,part]);
    const next = data ? data.a_toi : [], at = Math.min(index,Math.max(0,next.length-1)), parked = data?.de_cote || [];
    useEffect(() => {
      const list = listRef.current, row = list && list.querySelector('[aria-current="true"]');
      if (!row) return;
      const show = () => {
        const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop, bottom = top + row.offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = Math.ceil(bottom - list.clientHeight);
      };
      show();
      // The row grows when its models arrive.
      const grow = new ResizeObserver(show); grow.observe(row);
      return () => grow.disconnect();
    }, [at,all,next.length,part]);
    const pulse = h(Pulse,{metrics,metricPending,days:metricDays,onDays:onMetricDays,onPick,indicators,indicatorError,onIndicatorRetry,metricError,onMetricRetry});
    const deck = data ? h('div',{className:'deck-layout',ref:deckRef,'aria-busy':!fresh},
      h(Deck,{items:data.a_toi,profiles:data.profiles,reload,index,setIndex,all,setAll,outbox,focusReply}),
      !all && next.length > 1 && h('aside',{className:'next-up'},h('h3',null,t('overviewNext')),
        h('div',{className:'next-up-list',ref:listRef},...next.map((i, n) => h('button',{key:i.board + i.task_id,type:'button','aria-current':n === at ? 'true' : undefined,onClick:() => setIndex(n)},
          h('small',null,text(i.project)),h('span',null,text(i.title || i.question)),h(CardModels,{board:i.board,task_id:i.task_id}),i.title && i.question !== i.title && h('em',null,...linked(i.question))))))) : error ? h(LoadError,{error,reload}) : h(PaneSkeleton);
    const queue = h(Queue,{onPick,refresh:data?.generated_at});
    // On a phone the house comes first, so it shows whole without scrolling.
    if (part === 'deck') return h('div',{className:'overview'},queue,pulse,deck);
    return h('div',{className:'overview'},
      part === 'rest' ? h('header',{className:'pane-bar'},
        h('button',{type:'button',className:'pane-back','aria-label':t('historyProjects'),onClick:onBack},'←'),h('h1',null,t('rackOverview'))) : pulse,
      part === 'rest' ? null : queue,
      part === 'rest' ? null : deck,
      config.modules.products && h(Board,{products,loading,error:productError,onPick,onRefresh,parked}),
      h('section',{className:'section news-section'},h('h2',null,t('overviewNews')),
        data ? h(Timeline,{projects:data.projets.filter(p => !parked.some(x => x.slug === p.slug)),onPick}) : h(PaneSkeleton),data && button(t('overviewHistory'),() => onHistory(''),'btn history-open')));
  }
  // Why a project link is off, when its pilotage.json has no note for it.
  // Everything about one project in one place: what waits for the owner, its figures, the work,
  // the checkpoints (public products only), its history, and the set-aside action last.
  // Opens a new Hermes session whose working folder is the project's primary folder: Hermes files
  // sessions under a native project by folder. Public plugin SDK (host.request + host.openSession);
  // hidden where the host cannot open sessions or the project has no folder.
  const canOpenSessions = () => !!host && typeof host.request === 'function' && typeof host.openSession === 'function';
  async function openThread(folder) {
    const created = await host.request('session.create', {cwd:folder, cwd_explicit:true});
    await host.openSession(created.stored_session_id || created.session_id);
  }
  function NewThread({folder}) {
    const [busy, setBusy] = useState(false), [error, setError] = useState('');
    if (!folder || !canOpenSessions()) return null;
    async function open() {
      setBusy(true); setError('');
      try { await openThread(folder); }
      catch (e) { setError(t('newThreadFailed',{error:readError(e)})); setBusy(false); }
    }
    return h('span',{className:'new-thread'},
      h('button',{type:'button',className:'btn new-thread-btn',disabled:busy,title:t('newThreadTitle',{folder:folder.split('/').filter(Boolean).pop() || folder}),onClick:open},icon('thread'),t('newThread')),
      error && h('span',{className:'new-thread-error',role:'alert'},error));
  }
  // Objective: the measurable line of the README's ## Objective section, never invented.
  function ProjectGoal({slug}) {
    const [goal, setGoal] = useState(undefined), [failed,setFailed] = useState(false), [slow,setSlow] = useState(false), [attempt,setAttempt] = useState(0);
    useEffect(() => {
      let live = true; setGoal(undefined); setFailed(false); setSlow(false);
      const timer = setTimeout(() => { if (live) setSlow(true); },1000);
      SDK.fetchJSON(API + 'projects/' + encodeURIComponent(slug)).then(r => { if (live) setGoal(r.objective || null); }, () => { if (live) setFailed(true); });
      return () => { live = false; clearTimeout(timer); };
    }, [slug,attempt]);
    const target = goal && goal.target, vision = goal && goal.vision;
    return h('section',{className:'goal' + (target ? '' : ' goal-none')},
      h('h2',null,icon('strategie'),t('goal')),
      failed ? h(ReadFailed,{what:t('goalReadFailed'),retry:() => setAttempt(n => n+1)}) : goal === undefined ? (slow && loadingBox(t('goalReading'),'goal-reading',sk('70%','sk-title'))) : h('p',{className:'goal-target'},target ? text(target) : t('goalUndefined')),
      !failed && vision && h('p',{className:'goal-vision'},text(vision)));
  }
  // The project's last Desktop sessions, from the same projects.project_sessions call as the sidebar.
  function sessionRows(node) {
    const out = new Map();
    (function walk(v) {
      if (Array.isArray(v)) return v.forEach(walk);
      if (!v || typeof v !== 'object') return;
      if (typeof v.id === 'string' && ('last_active' in v || 'started_at' in v)) { if (!out.has(v.id)) out.set(v.id, v); return; }
      Object.values(v).forEach(walk);
    })(node);
    const at = s => s.last_active || s.started_at || 0;
    return [...out.values()].filter(s => !s.parent_session_id).sort((a, b) => at(b) - at(a));
  }
  function RecentThreads({projectId}) {
    const [rows, setRows] = useState(null), [error, setError] = useState(''), [attempt,setAttempt] = useState(0);
    useEffect(() => {
      if (!projectId || !canOpenSessions()) return undefined;
      let live = true; setRows(null); setError('');
      host.request('projects.project_sessions', {project_id:projectId, limit:20})
        .then(r => live && setRows(sessionRows(r && r.project).slice(0, 5)), e => { if (live) { if (/\b404\b/.test(String(e && e.message))) setRows(false); else setError(readError(e)); } });
      return () => { live = false; };
    }, [projectId,attempt]);
    if (!projectId || !canOpenSessions()) return null;
    const open = id => Promise.resolve(host.openSession(id)).catch(e => setError(t('threadsFailed',{error:readError(e)})));
    return h('section',{className:'section threads'},
      h('h2',null,icon('thread'),t('recentThreads')),
      error ? h(ReadFailed,{what:t('threadsFailed',{error}),retry:() => setAttempt(n => n+1)}) :
      rows === null ? loadingBox(t('sheetLoading'),'threads-loading',...Array.from({length:4},()=>sk('100%','thread-row'))) : rows === false ? null : rows.length === 0 ? h('p',{className:'none'},t('noThreads')) :
      h('ul',{className:'thread-list'},...rows.map(s => h('li',{key:s.id},
        h('button',{type:'button',className:'thread-row',onClick:() => open(s.id)},
          h('time',null,when(s.last_active || s.started_at)),
          h('span',null,text(s.title || s.preview || t('threadUntitled'))))))));
  }
  // New card: a triage card on the project's board, linked to the project; nothing assigned or started.
  function NewCardForm({slug, onClose, reload}) {
    const [title, setTitle, clearTitle] = useDraft('card-title:' + slug), [body, setBody, clearBody] = useDraft('card-text:' + slug), [busy, setBusy] = useState(false), [error, setError] = useState(''), [made, setMade] = useState(null);
    async function create() {
      setBusy(true); setError('');
      try {
        const r = await SDK.fetchJSON(API + 'projects/' + encodeURIComponent(slug) + '/card', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title, text:body})});
        setMade(r); clearTitle(); clearBody();
        if (reload) reload();
      } catch (e) { setError(readError(e)); }
      finally { setBusy(false); }
    }
    return h('section',{className:'new-card',role:'dialog','aria-label':t('newCard')},
      made ? h('div',{role:'status'},h('p',{className:'ok'},t('projectCardCreated',{board:boardNames[made.board] || made.board})),
          h('div',{className:'new-card-actions'},cardId(made.board, made.task_id),button(t('another'),() => setMade(null),'btn'),button(t('close'),onClose,'btn ghost'))) :
      h('div',{className:'new-card-form'},
        h('input',{type:'text',value:title,autoFocus:true,disabled:busy,maxLength:200,placeholder:t('cardTitle'),'aria-label':t('cardTitle'),onChange:e => setTitle(e.target.value)}),
        h('textarea',{value:body,disabled:busy,rows:4,placeholder:t('cardText'),'aria-label':t('cardText'),onChange:e => setBody(e.target.value),
          onKeyDown:e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && title.trim()) create(); }}),
        error && h('p',{className:'ask-err',role:'alert'},text(error)),
        h('div',{className:'new-card-actions'},button(busy ? t('cardCreating') : t('cardCreate'),create,'btn primary',busy || !title.trim()),button(t('cancel2'),onClose,'btn ghost',busy))));
  }
  // Quick search (3.7): ⌥⌘K / Ctrl+Alt+K, the loupe at the top of the column, or the line in the
  // host's Cmd+K palette (Cmd+K itself is the host palette's built-in key and cannot be taken).
  // GET /search answers projects and cards by title or t_ number (20 at most, no card body read);
  // the current project's New thread / New card come first. Arrows, Enter, Escape; same picker look as History.
  const SEARCH_KEYS = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '') ? '\u2325\u2318K' : 'Ctrl+Alt+K';
  let searchOpener = null, searchPending = false;
  function openSearch() {
    if (searchOpener) { searchOpener(); return; }
    searchPending = true;
    if (host && typeof host.navigate === 'function') host.navigate('/pilotage');
  }
  function QuickSearch({project, folder, onProject, onCard, close}) {
    const [query, setQuery] = useState(''), [found, setFound] = useState({q:'', results:[]}), [busy, setBusy] = useState(false), [error, setError] = useState(''), [active, setActive] = useState(0);
    const input = useRef(null), list = useRef(null);
    useEffect(() => {
      const previous = document.activeElement, focus = () => input.current && input.current.focus();
      focus(); const frame = requestAnimationFrame(focus), late = setTimeout(focus, 120);
      return () => { cancelAnimationFrame(frame); clearTimeout(late); if (previous && previous.focus && document.contains(previous)) previous.focus(); };
    }, []);
    useEffect(() => {
      const q = query.trim();
      if (!q) { setFound({q:'', results:[]}); setBusy(false); return; }
      let live = true; setBusy(true);
      const timer = setTimeout(() => SDK.fetchJSON(API + 'search?q=' + encodeURIComponent(q))
        .then(r => { if (live) { setFound({q, results:r.results || []}); setError(''); setActive(0); } })
        .catch(e => { if (live) setError(readError(e)); })
        .finally(() => { if (live) setBusy(false); }), 120);
      return () => { live = false; clearTimeout(timer); };
    }, [query]);
    const words = query.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).filter(Boolean);
    const fits = label => words.every(w => label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(w));
    const actions = !project ? [] : [
      folder && canOpenSessions() && {key:'thread', icon:'thread', label:t('searchNewThread',{project:project.name}), run:() => openThread(folder).catch(e => setError(t('newThreadFailed',{error:readError(e)})))},
      {key:'card', icon:'plus', label:t('searchNewCard',{project:project.name}), run:() => { close(); setTimeout(() => window.dispatchEvent(new CustomEvent('pilotage-new-card')), 0); }}
    ].filter(a => a && fits(a.label + ' ' + (a.key === 'thread' ? 'thread' : 'card carte nouvelle new')));
    const items = actions.map(a => Object.assign({kind:'action'}, a)).concat(found.results.map(r => Object.assign({key:r.kind === 'project' ? 'p:' + r.slug : r.board + ':' + r.task_id}, r)));
    const index = Math.min(active, Math.max(0, items.length - 1));
    useEffect(() => { const row = list.current && list.current.querySelector('[aria-selected="true"]'); if (row && row.scrollIntoView) row.scrollIntoView({block:'nearest'}); }, [index, items.length]);
    function run(item) {
      if (!item) return;
      if (item.kind === 'action') { item.run(); if (item.key === 'thread') close(); return; }
      close();
      if (item.kind === 'project') onProject(item.slug);
      else onCard({board:item.board, task_id:item.task_id, title:item.title});
    }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (items.length) setActive((index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length); }
      else if (e.key === 'Enter') { e.preventDefault(); run(items[index]); }
      else if (e.key === 'Tab') e.preventDefault();
    }
    const row = (item, i) => h('div',{key:item.key,id:'qs-' + i,role:'option','aria-selected':i === index,className:'qs-row is-' + item.kind,
        onMouseMove:() => { if (i !== index) setActive(i); },onMouseDown:e => e.preventDefault(),onClick:() => run(item)},
      item.kind === 'action' ? icon(item.icon) : item.kind === 'project' ? h(ProjectLogo,{slug:item.slug,name:item.name,size:20}) : icon(item.status,'st st-' + item.status),
      h('span',{className:'qs-text'},
        h('span',{className:'qs-title'},text(item.kind === 'action' ? item.label : item.kind === 'project' ? item.name : item.title)),
        item.kind === 'card' && h(CardModels,{board:item.board,task_id:item.task_id}),
        h('small',null,item.kind === 'action' ? t('searchAction') : item.kind === 'project' ? t('searchProject')
          : [item.project && item.project.name, CARD_STATUS[item.status] || item.status].filter(Boolean).join(' · '))));
    const empty = query.trim() && !busy && found.q === query.trim() && !items.length;
    return h('div',Object.assign({className:'comms-overlay qs-overlay'},backdrop(close)),
      h('div',{className:'picker-popover qs-panel',role:'dialog','aria-modal':'true','aria-label':t('searchLabel'),onClick:e => e.stopPropagation()},
        h('div',{className:'qs-field'},icon('search'),
          h('input',{ref:input,type:'search',value:query,role:'combobox','aria-expanded':items.length > 0,'aria-controls':'qs-list','aria-activedescendant':items.length ? 'qs-' + index : undefined,
            'aria-label':t('searchLabel'),placeholder:t('searchPlaceholder'),autoComplete:'off',spellCheck:false,onChange:e => setQuery(e.target.value),onKeyDown:key}),
          h('kbd',null,'Esc')),
        h('div',{className:'picker-options qs-list',id:'qs-list',role:'listbox',ref:list,'aria-busy':busy},
          ...items.map(row),
          empty && h('p',{className:'none'},t('searchEmpty')),
          !query.trim() && !items.length && h('p',{className:'none'},t('searchHint'))),
        error && h('p',{className:'ask-err',role:'alert'},text(error)),
        h('p',{className:'qs-keys','aria-hidden':true},t('searchKeys'))));
  }
  function CheckpointTabs({aspects,slug,reload,point,onPoint,outbox}) {
    const [selected,setSelected] = useState(() => (aspects.find(a => a.key === point) || aspects.find(a => a.state === 'manque') || aspects[0] || {}).key);
    useEffect(() => { if (point && aspects.some(a => a.key === point)) setSelected(point); }, [point, aspects]);
    const choose = key => { setSelected(key); onPoint(key); };
    const current = aspects.find(a => a.key === selected) || aspects.find(a => a.state === 'manque') || aspects[0];
    const states = {ok:t('aspectDone'),encours:t('aspectProgress'),manque:t('missing'),na:t('notApplicable')};
    const onKeyDown = (e, i) => {
      let next;
      if (e.key === 'ArrowRight') next = (i + 1) % aspects.length;
      else if (e.key === 'ArrowLeft') next = (i + aspects.length - 1) % aspects.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = aspects.length - 1;
      else return;
      e.preventDefault(); choose(aspects[next].key);
      e.currentTarget.parentElement.querySelectorAll('[role=tab]')[next].focus();
    };
    return h('div',null,
      h('div',{className:'op-index',role:'tablist','aria-label':t('projectCheckpointsAria')},...aspects.map((a,i) => h('button',{type:'button',key:a.key,id:'tab-'+a.key,role:'tab','aria-selected':!!current && current.key === a.key,'aria-controls':'aspect-'+a.key,tabIndex:current && current.key === a.key ? 0 : -1,className:'op-chip op-'+a.state,onClick:()=>choose(a.key),onKeyDown:e=>onKeyDown(e,i)},text(a.label),h('span',{className:'tab-state'},stateIcon(a.state),states[a.state])))),
      current && h('div',{className:'op-grid'},h(Aspect,{key:current.key,item:current,slug,reload,outbox})));
  }
  function LogoPicker({slug,name,notice,setNotice,error,setError}) {
    const logo = useLogo(slug), [menu,setMenu] = useState(false), [busy,setBusy] = useState(false);
    const wrap = useRef(null), button = useRef(null), input = useRef(null), timer = useRef(null);
    useEffect(()=>()=>clearTimeout(timer.current),[]);
    useEffect(()=>{
      if (!menu) return;
      const close = e => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !wrap.current?.contains(e.target))) { setMenu(false); button.current?.focus(); } };
      document.addEventListener('keydown',close); document.addEventListener('pointerdown',close);
      return ()=>{document.removeEventListener('keydown',close); document.removeEventListener('pointerdown',close);};
    },[menu]);
    async function send(image, previous, show=true) {
      setBusy(true); setError(''); if (!show) setNotice(null);
      try {
        const result = await SDK.fetchJSON(API+'projects/'+encodeURIComponent(slug)+'/logo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image})});
        if (image) logoStore.set(slug,{v:result.logo,src:image.data}); else logoStore.delete(slug);
        saveLogos(); clearTimeout(timer.current);
        if (show) { setNotice({removed:!image,undo:()=>send(oldImage(previous),null,false)}); timer.current=setTimeout(()=>setNotice(null),8000); } else setNotice(null);
      } catch (e) { setError(readError(e)); } finally { setBusy(false); }
    }
    async function choose(e) {
      const file=e.target.files?.[0]; e.target.value=''; if (!file) return;
      if (!['image/png','image/jpeg','image/gif','image/webp','image/svg+xml'].includes(file.type)) {setError(t('logoType'));return;}
      if (file.size>10*1024*1024) {setError(t('imageSize'));return;}
      setBusy(true); setError('');
      try {
        const src = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
        const img = await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});
        const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
        const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
        let w=img.naturalWidth || 1, ht=img.naturalHeight || w;
        if (file.type === 'image/svg+xml') {
          const svg = new DOMParser().parseFromString(await file.text(),'image/svg+xml').documentElement;
          if (!svg.hasAttribute('width') && !svg.hasAttribute('height') && !svg.hasAttribute('viewBox')) w=ht=1;
        }
        const scale=Math.min(128/w,128/ht);
        ctx.drawImage(img,(128-w*scale)/2,(128-ht*scale)/2,w*scale,ht*scale);
        await send({name:'logo.png',type:'image/png',data:canvas.toDataURL('image/png')},logo || null);
      } catch (err) {setError(t('imageRead'));setBusy(false);}
    }
    const oldImage = previous => previous ? {name:'logo.png',type:previous.src.slice(5,previous.src.indexOf(';')),data:previous.src} : null;
    return h('span',{className:'logo-picker menu',ref:wrap},
      h('button',{ref:button,type:'button',className:'logo-button',title:t('logoChoose'),'aria-label':t('logoChoose'),'aria-busy':busy,disabled:busy,onClick:()=>logo ? setMenu(!menu) : input.current?.click()},h(ProjectLogo,{slug,name,size:40}),h('span',{className:'logo-edit','aria-hidden':true},icon('edit'))),
      h('input',{ref:input,type:'file',hidden:true,accept:'image/png,image/jpeg,image/gif,image/webp,image/svg+xml',onChange:choose}),
      menu && h('span',{className:'menu-list'},h('button',{type:'button',className:'btn',onClick:()=>{setMenu(false);input.current?.click();}},t('logoChange')),h('button',{type:'button',className:'btn',onClick:()=>{setMenu(false);send(null,logo);}},t('logoRemove'))));
  }
  function ProjectPane({slug, data, products, loading, productError, onRefresh, reload, onBack, onHistory, generatedAt, point, onPoint, outbox, focusReply}) {
    const OFF = {site:t('offSite'),admin:t('offAdmin'),analytics:t('offAnalytics'),logs:t('offLogs'),
      database:t('offDatabase'),users:t('offUsers'),repo:t('offRepo')};
    const LINKS = [['site','Site'],['admin','Admin'],['analytics','Analytics'],['logs','Logs'],['database',t('linkDatabase')],['users',t('linkUsers')],['repo',t('linkRepo')]];
    const STATUS = {toi:t('statusWaiting'),avance:t('statusProgress'),rien:t('statusNone')};
    const parked = (data.de_cote || []).find(x => x.slug === slug);
    const p = data.projets.find(x => x.slug === slug), isProduct = !!products && products.some(x => x.project === slug);
    const [detail, setDetail] = useState(null), [error, setError] = useState(''), [why, setWhy] = useState(null), [logoNotice,setLogoNotice] = useState(null), [logoError,setLogoError] = useState('');
    useEffect(()=>{setLogoNotice(null);setLogoError('');},[slug]);
    const load = useCallback(async () => {
      try { setDetail(await SDK.fetchJSON(API + 'products/' + encodeURIComponent(slug))); setError(''); }
      catch (e) { setError(readError(e)); }
    }, [slug]);
    useEffect(() => { setDetail(null); if (isProduct) load(); }, [isProduct, load]);
    const name = (p && p.name) || (parked && parked.name) || (detail && detail.name) || slug, status = (p && p.status) || 'rien';
    const waiting = data.a_toi.filter(i => i.project === name), others = ((p && p.attend) || []).filter(a => !a.me);
    const native = (data.projects || []).find(x => x.slug === slug) || {}, [cardOpen, setCardOpen] = useState(() => !!(draftRead('card-title:' + slug) || draftRead('card-text:' + slug)));
    useEffect(() => { const open = () => setCardOpen(true); window.addEventListener('pilotage-new-card', open); return () => window.removeEventListener('pilotage-new-card', open); }, []);
    const lines = items => items && items.length
      ? items.map(i => h('p',{className:'card-line',key:i.board + i.task_id},h('span',null,cardTitle(i, i.text),i.reason && h('small',{className:'block-reason'},text(i.reason))),cardId(i.board, i.task_id)))
      : h('p',{className:'none'},t('projectNothing'));
    return h('div',{className:'project-pane'},
      h('header',{className:'pane-bar'},
        h('button',{type:'button',className:'pane-back','aria-label':t('historyProjects'),onClick:onBack},'←'),
        h(LogoPicker,{key:slug,slug,name,notice:logoNotice,setNotice:setLogoNotice,error:logoError,setError:setLogoError}),h('h1',null,text(name)),
        h('span',{className:'pane-status is-' + status},stateIcon(status),parked ? t('rackParked') : STATUS[status]),
        h('span',{className:'pane-actions'},
          h(NewThread,{folder:native.path}),
          h('button',{type:'button',className:'btn new-card-btn','aria-expanded':cardOpen,onClick:() => setCardOpen(!cardOpen)},icon('plus'),t('newCard')))),
      logoNotice && h('p',{className:'logo-notice',role:'status'},t(logoNotice.removed?'logoRemoved':'logoChanged'),' · ',h('button',{type:'button',onClick:logoNotice.undo},t('logoUndo'))),
      logoError && h('p',{className:'logo-notice',role:'alert'},text(logoError)),
      cardOpen && h(NewCardForm,{slug, reload, onClose:() => setCardOpen(false)}),
      h(ProjectGoal,{slug}),
      p && p.objective && h('p',{className:'op-objective'},...linked(p.objective)),
      h(RecentThreads,{projectId:native.id}),
      detail && h('div',{className:'op-links'},...LINKS.map(([key, label]) => {
        const link = (detail.links && detail.links[key]) || {}, picto = ICONS[key] ? icon(key) : null;
        const reason = link.missing && link.missing !== I18N.fr.projectMissingSentinel ? link.missing : OFF[key];
        return webUrl(link.url) ? h('a',{key,className:'btn',href:link.url,target:'_blank',rel:'noopener'},picto,label)
          : h('button',{key,type:'button',className:'btn op-muted','aria-disabled':'true',title:reason,'aria-label':t('projectUnavailable',{label,reason}),
              'aria-pressed':why && why.key === key,onClick:() => setWhy(why && why.key === key ? null : {key, label, reason})},picto,h('span',null,label));
      })),
      detail && why && h('p',{className:'op-why',role:'status'},h('b',null,text(why.label + ' : ')),text(/[.!?…]$/.test(why.reason) ? why.reason : why.reason + '.')),
      h('section',{className:'section pane-waiting'},
        h('h2',null,t('projectWaitingHere'),h('span',{className:'count'},waiting.length)),
        waiting.length ? waiting.map(i => h(Row,{key:i.board + i.task_id,item:i,profiles:data.profiles,reload,outbox,focusReply}))
          : h('p',{className:'none'},t('projectNoWaiting'))),
      config.modules.products && h(Board,{products,loading,error:productError,onRefresh,only:slug,parked:data.de_cote,generatedAt}),
      h('section',{className:'section'},h('h2',null,t('projectWork')),
        h('div',{className:'work'},
          h('div',null,h('h3',null,t('running')),lines(p && p.en_cours)),
          p && (p.review || []).length > 0 && h('div',null,h('h3',null,t('review')),lines(p.review)),
          h('div',null,h('h3',null,t('next')),lines(p && p.ensuite)),
          others.length > 0 && h('div',null,h('h3',null,t('projectOthers')),lines(others)))),
      isProduct && h('section',{className:'section'},h('h2',null,t('projectCheckpoints')),
        error ? h('p',{role:'alert'},text(error),' ',button(t('projectRetry'),load,'btn'))
          : !detail ? h('div',{className:'op-skeleton','aria-busy':true},sk('80%','sk-title'),sk('60%','sk-title'),sk('70%','sk-title'))
            : h(CheckpointTabs,{key:slug,aspects:detail.aspects,slug,reload:load,point,onPoint,outbox})),
      config.modules.communications && h(Communications,{scope:slug}),
      h('section',{className:'section'},h('h2',null,t('projectTimeline')),
        h(Timeline,{projects:p ? [p] : []}),button(t('overviewHistory'),() => onHistory(slug),'btn')),
      h('section',{className:'section op-park'},
        h('div',null,h('h2',null,t('projectPark')),h('p',{className:'caption'},t('projectParkHelp'))),
        h(ProjectPark,{slug,parked:!!parked,reload})));
  }
  function groupTriage(items) {
    const prefix = item => String(item.idea || '').trim().split(/\s+/).slice(0,2).join(' ');
    const key = item => prefix(item).replace(/[’‘ʼ`]/g,"'").toLocaleLowerCase();
    const counts = new Map();
    items.forEach(item => { const k=key(item); if (prefix(item).split(/\s+/).length === 2) counts.set(k,(counts.get(k)||0)+1); });
    const seen = new Set(), groups = [];
    items.forEach(item => {
      const k=key(item);
      if ((counts.get(k)||0) < 3) groups.push({items:[item]});
      else if (!seen.has(k)) { seen.add(k); groups.push({label:prefix(item),items:items.filter(i => key(i) === k)}); }
    });
    return groups;
  }
  function TriageList({items,profiles,reload}) {
    const groups = groupTriage(items);
    const id = i => i.board + ':' + i.task_id;
    const first = groups.find(g => !g.label);
    const [opened,setOpened] = useState(() => first ? id(first.items[0]) : null);
    const row = i => h('div',{className:'triage-entry',key:id(i)},
      h('button',{type:'button',className:'triage-toggle','aria-expanded':opened === id(i),onClick:()=>setOpened(opened === id(i) ? null : id(i))},
        h('span',{className:'triage-project'},text(i.project || i.source || '')),h('span',{className:'triage-title'},text(i.idea)),h('span',{'aria-hidden':true},'›')),
      opened === id(i) && h(Row,{item:i,triage:true,profiles,reload}));
    return h('div',{className:'triage-list'},...groups.map((g,n) => g.label
      ? h('details',{className:'triage-group',key:'g'+n},h('summary',null,h('strong',null,text(g.label),' …'),h('span',{className:'triage-count'},g.items.length)),...g.items.map(row))
      : row(g.items[0])));
  }
  function ListPane({kind, data, reload, onBack, onPick}) {
    const title = {trier:t('rackSort'),hors:t('rackUnassigned'),cote:t('rackParked'),communications:t('comPlanned')}[kind] || t('rackSort'), parked = data.de_cote || [];
    const empty = h('p',{className:'none'},t('listEmpty'));
    return h('div',{className:'list-pane'},
      h('header',{className:'pane-bar'},
        h('button',{type:'button',className:'pane-back','aria-label':t('historyProjects'),onClick:onBack},'←'),
        h('h1',null,title)),
      kind === 'communications' ? h(Communications,{scope:'all',onPick}) : kind === 'hors' ? h('section',{className:'section'},h('p',{className:'caption'},t('listNoProject') + (config.steward ? ' ' + t('listSteward', {who: config.steward.charAt(0).toUpperCase() + config.steward.slice(1)}) : '')),
          data.hors_projet.length ? data.hors_projet.map(i => h('p',{key:i.board + i.task_id,className:'card-line'},h('span',null,cardTitle(i, i.title)),cardId(i.board, i.task_id))) : empty)
        : kind === 'cote' ? h('section',{className:'section'},
          parked.length ? parked.map(p => h('div',{className:'parked-row',key:p.slug},
            h(ProjectLogo,{slug:p.slug,name:p.name,size:24}),h('strong',null,text(p.name)),
            h('span',null,(p.until ? t('listUntil',{date:dayLabel(p.until).pop()}) : t('comNoDate')) + ' · ' + t('listWaiting' + plural((p.attend || 0)),{count:p.attend || 0})),
            h(ProjectPark,{slug:p.slug,parked:true,reload}))) : empty)
          : h('section',{className:'section'},h('p',{className:'caption'},t('listIdeas')),
            data.a_trier.length ? h(TriageList,{items:data.a_trier,profiles:data.profiles,reload}) : empty));
  }
  // First paint: the rack and the pane drawn in dither, no waiting text.
  function RackSkeleton() {
    return h('nav',{className:'rack','aria-busy':true,'aria-label':t('sheetLoading'),role:'status'},h('header',{className:'rack-header'},h('h1',null,'Pilotage')),
      h('div',{className:'rack-groups'},...[1,2,3,4,5,6].map(i => h('div',{key:i,className:'strip'},sk((50 + i * 7) + '%','sk-title')))));
  }
  function PaneSkeleton() {
    return h('div',{'aria-busy':true,role:'status','aria-label':t('sheetLoading')},h('div',{className:'section'},sk('40%','sk-title'),sk('90%','sk-q'),sk('70%','sk-q')),
      h('div',{className:'section'},sk('30%','sk-title'),sk('95%','sk-title'),sk('95%','sk-title')));
  }
  function LoadError({error,reload}) { return h('div',{className:'load-error'},h('p',{role:'alert'},text(error)),button(t('projectRetry'),reload,'btn primary')); }
  function Body() {
    const [settings, setSettings] = useState(() => config), [configReady, setConfigReady] = useState(() => { try { return !!localStorage.getItem('pilotage:config'); } catch (_) { return false; } }), [configError,setConfigError] = useState(false), [configAttempt,setConfigAttempt] = useState(0);
    useEffect(() => {
      let live = true;
      SDK.fetchJSON(API + 'config').then(value => {
        if (!live) return;
        config = normalizeConfig(value);
        try { localStorage.setItem('pilotage:config', JSON.stringify(config)); } catch (_) {}
        setSettings(config); setConfigError(false);
      }).catch(() => {
        if (live) setConfigError(true);
      }).finally(() => { if (live) setConfigReady(true); });
      return () => { live = false; };
    }, [configAttempt]);
    // Saved in Hermes's plugin settings while the page is open: read again.
    useEffect(() => onEvent ? onEvent('plugin.pilotage.settings.changed',() => setConfigAttempt(n => n + 1)) : undefined,[]);
    const initialAddress = useRef(readAddress());
    const initialHasKeys = initialAddress.current && ADDRESS_KEYS.some(key => initialAddress.current[key]);
    const addressSelection = address => address.projet ? '#projet/' + address.projet : ['indicators','indicateurs'].includes(address.vue) ? '#indicateurs' : address.vue === 'ensemble' ? '#ensemble' : address.vue ? '#liste/' + address.vue : '';
    const addressCard = address => {
      const parts = (address.carte || '').split('~');
      return parts.length === 2 && parts.every(Boolean) ? {board:parts[0],task_id:parts[1],title:''} : null;
    };
    const [sel, setSel] = useState(() => initialHasKeys ? addressSelection(initialAddress.current) : storage.get('page','') || ''), [rawData, setData] = useState(overviewSnapshot), [fresh,setFresh] = useState(false), [error, setError] = useState('');
    const [focusReply,setFocusReply] = useState('');
    const [history, setHistory] = useState(() => initialHasKeys && initialAddress.current.historique ? {project:initialAddress.current.historique === '1' ? '' : initialAddress.current.historique} : null);
    const [point,setPoint] = useState(() => initialHasKeys ? initialAddress.current.point : '');
    const [searchOpen, setSearchOpen] = useState(false), [sheet, setSheet] = useState(() => initialHasKeys ? addressCard(initialAddress.current) : null);
    const box = useOutbox(() => reload()), sheetKey = sheet ? cardDraft('reply',sheet) : '';
    // A cancelled reply takes the focus back to where it was written, never behind an open sheet.
    const outbox = {...box,hold:(...args) => { setFocusReply(''); return box.hold(...args); },
      cancel:id => { const entry = box.entries.find(e => e.id === id); if (entry && entry.phase === 'held') { if (entry.item.fromSheet && !sheetKey) { setFocusReply('sheet:' + entry.key); if (cardOpener) cardOpener(entry.item); } else setFocusReply(!sheetKey ? entry.key : sheetKey === entry.key ? 'sheet:' + entry.key : ''); } box.cancel(id); }};
    const data = rawData && {...rawData,a_toi:rawData.a_toi.filter(item => { const entry=outbox.find(cardDraft('reply',item)); return !entry || entry.phase === 'failed'; })};
    useEffect(() => {
      searchOpener = () => setSearchOpen(true);
      cardOpener = item => { setSheet(item); const address = readAddress(); if (address) writeAddress({...address,carte:item.board + '~' + item.task_id}); };
      if (searchPending) { searchPending = false; setSearchOpen(true); }
      return () => { searchOpener = null; cardOpener = null; };
    }, []);
    const [generatedAt,setGeneratedAt] = useState(() => snapshot.get('products')?.generated_at || null);
    const [products, setProducts] = useState(() => { const p = snapshot.get('products'); return Array.isArray(p?.products) ? p.products : null; }), [productError, setProductError] = useState(''), [loading, setLoading] = useState(false);
    const [doneDays, setDoneDays] = useState(() => DONE_DAYS.includes(Number(storage.get('doneDays', 7))) ? Number(storage.get('doneDays', 7)) : 7);
    const pickDoneDays = d => { setDoneDays(d); storage.set('doneDays', d); };
    const [metricDays, setMetricDays] = useState(() => METRIC_DAYS.includes(Number(storage.get('metricDays', 7))) ? Number(storage.get('metricDays', 7)) : 7);
    const [metrics, setMetrics] = useState(() => periodSnapshot('metrics',metricDays)), [metricPending,setMetricPending] = useState(true), [metricError,setMetricError] = useState(false);
    const [range,setRange] = useState(() => initialAddress.current?.start_date && initialAddress.current?.end_date ? {start:initialAddress.current.start_date,end:initialAddress.current.end_date} : null);
    const [rangeHistory,setRangeHistory] = useState([]);
    const updateRange = (next, remember=true) => { if (remember) setRangeHistory(old => [...old,range]); setRange(next); const address=readAddress(); if(address) writeAddress({...address,start_date:next?.start || '',end_date:next?.end || ''}); };
    const chooseRange = (start,end) => updateRange({start,end});
    const undoRange = () => { if (!rangeHistory.length) return; updateRange(rangeHistory[rangeHistory.length-1],false); setRangeHistory(old=>old.slice(0,-1)); };
    const pickMetricDays = d => { if (d !== metricDays) setMetrics(periodSnapshot('metrics',d)); setMetricDays(d); storage.set('metricDays', d); setRangeHistory([]); updateRange(null,false); };
    const home = useRef(0), pane = useRef(null), narrow = useNarrow();
    // The visit shown stays fixed for this session; the stored one moves on after VISIT_DWELL on the
    // page or when it closes, to the time of the last data displayed (server clock, like the cards).
    const [visit, setVisit] = useState(() => Number(storage.get('lastVisit', 0)) || 0), shown = useRef(0), since = useRef(visit);
    const [onlyChanged, setOnlyChanged] = useState(() => storage.get('onlyChanged', false) === true);
    const pickOnlyChanged = on => { setOnlyChanged(on); storage.set('onlyChanged', on); };
    shown.current = fresh && data ? data.generated_at : 0;
    useEffect(() => {
      const save = () => { if (shown.current) storage.set('lastVisit', shown.current); };
      const hidden = () => { if (document.visibilityState === 'hidden') save(); };
      const timer = setTimeout(save, VISIT_DWELL);
      window.addEventListener('pagehide', save); document.addEventListener('visibilitychange', hidden);
      return () => { clearTimeout(timer); window.removeEventListener('pagehide', save); document.removeEventListener('visibilitychange', hidden); save(); };
    }, []);
    const markSeen = () => { if (!fresh || !data) return; since.current = data.generated_at; setVisit(data.generated_at); storage.set('lastVisit', data.generated_at); reload(); };
    // Pilotage scrolls inside the Webapp pane; a plain document (tests, a bare tab) scrolls the window.
    const scroller = () => { const root = document.querySelector('.pilotage-scroll'); return root && getComputedStyle(root).overflowY !== 'visible' ? root : null; };
    const select = (next, fromAddress = false) => {
      const root = scroller();
      if (!sel && next) home.current = root ? root.scrollTop : window.scrollY;
      setSel(next); storage.set('page', next);
      if (!fromAddress) {
        const address = readAddress();
        if (address) writeAddress({...address,projet:next.startsWith('#projet/') ? next.slice(8) : '',vue:next === '#indicateurs' ? 'indicators' : next === '#ensemble' ? 'ensemble' : next.startsWith('#liste/') ? next.slice(7) : '',carte:'',point:'',file:''});
        setPoint(''); setSheet(null);
      }
      requestAnimationFrame(() => { const y = next ? 0 : home.current; if (root) root.scrollTop = y; else window.scrollTo(0, y); });
    };
    useEffect(() => {
      const apply = () => {
        const address = readAddress();
        if (!address) return;
        const validProject = !address.projet || !fresh || !data || data.projets.some(p => p.slug === address.projet) || (data.de_cote || []).some(p => p.slug === address.projet) || (data.projects || []).some(p => p.slug === address.projet);
        const validList = !address.vue || ['ensemble','trier','hors','cote','indicators','indicateurs'].includes(address.vue) || (address.vue === 'communications' && settings.modules.communications);
        if (!validProject || !validList || (address.carte && !addressCard(address))) {
          if (sel) select('', true);
          setPoint(''); setSheet(null); setHistory(null);
          return;
        }
        const next = addressSelection(address);
        if (next !== sel) select(next, true);
        setPoint(address.point);
        setRange(old => { const next = address.start_date && address.end_date ? {start:address.start_date,end:address.end_date} : null; return old?.start===next?.start && old?.end===next?.end ? old : next; });
        setSheet(previous => {
          const card = addressCard(address);
          return card && previous && card.board === previous.board && card.task_id === previous.task_id ? previous : card;
        });
        setHistory(previous => {
          const project = address.historique === '1' ? '' : address.historique;
          return address.historique ? previous && previous.project === project ? previous : {project} : null;
        });
      };
      window.addEventListener('hashchange', apply); window.addEventListener('popstate', apply);
      return () => { window.removeEventListener('hashchange', apply); window.removeEventListener('popstate', apply); };
    }, [sel, rawData, fresh, settings.modules.communications]);
    useEffect(() => {
      if (initialAddress.current && !initialHasKeys) {
        const next = storage.get('page','') || '';
        writeAddress({projet:next.startsWith('#projet/') ? next.slice(8) : '',vue:next === '#indicateurs' ? 'indicators' : next === '#ensemble' ? 'ensemble' : next.startsWith('#liste/') ? next.slice(7) : ''}, {replace:true});
      }
    }, []);
    const closeSheet = () => { const entry = sheet && outbox.find(cardDraft('reply',sheet)); if (entry && entry.phase === 'failed') outbox.dismiss(entry.id); setSheet(null); const address = readAddress(); if (address) writeAddress({...address,carte:''}); };
    const openHistory = project => { setHistory({project:project || ''}); const address = readAddress(); if (address) writeAddress({...address,historique:project || '1'}); };
    const closeHistory = () => { setHistory(null); const address = readAddress(); if (address) writeAddress({...address,historique:''}); };
    const choosePoint = key => { setPoint(key); const address = readAddress(); if (address) writeAddress({...address,point:key},{replace:true}); };
    useEffect(() => {
      const onClick = e => {
        const a = e.target.closest && e.target.closest('.pilotage a[href]');
        if (!a) return;
        const href = a.getAttribute('href');
        if (href.startsWith('#aspect-')) { e.preventDefault(); const target = document.getElementById(href.slice(1)); target && target.scrollIntoView({behavior:reduced() ? 'auto' : 'smooth',block:'start'}); }
        else openOutside(e, a);
      };
      document.addEventListener('click', onClick, true);
      return () => document.removeEventListener('click', onClick, true);
    }, []);
    // The rack is as tall as what is visible, whether that is the Webapp pane or the window.
    useEffect(() => {
      const outer = document.querySelector('.pilotage-scroll');
      if (!outer) return;
      const fit = () => { const root = scroller(); outer.style.setProperty('--pane-h', (root ? root.clientHeight : innerHeight) + 'px'); };
      fit();
      const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
      watch && watch.observe(outer);
      window.addEventListener('resize', fit);
      return () => { watch && watch.disconnect(); window.removeEventListener('resize', fit); };
    }, []);
    const reload = useCallback(async () => {
      try { const value = await SDK.fetchJSON(API + 'overview?done_days=' + doneDays + (since.current ? '&since=' + since.current : '')); setData(value); syncLogos(value.projects); snapshot.set('overview',{...value,projets:value.projets.map(({changes,...p})=>p)}); setFresh(true); setError(''); } catch (e) { setError(readError(e)); }
    }, [doneDays]);
    // The four figures load on their own: an older API without /metrics simply shows no band.
    const metricsLatest = useRef(null), metricsSequence = useRef(0);
    const loadMetrics = useCallback(async () => {
      setMetricPending(true);
      const sequence = ++metricsSequence.current;
      try {
        const result = await SDK.fetchJSON(API + 'metrics?days=' + metricDays);
        if (sequence !== metricsSequence.current) return;
        metricsLatest.current = result; setMetrics(result); snapshot.set('metrics',{days:metricDays,value:result}); setMetricError('');
      } catch (e) {
        if (sequence !== metricsSequence.current) return;
        const missing = !metricsLatest.current && /\b404\b/.test(String(e && e.message)); if (missing) setMetrics(null);
        setMetricError(missing ? '' : readError(e));
      } finally { if (sequence === metricsSequence.current) setMetricPending(false); }
    }, [metricDays]);
    useEffect(() => { if (!configReady) return; loadMetrics(); const timer = setInterval(loadMetrics, 300000); return () => { clearInterval(timer); metricsSequence.current++; }; }, [configReady, loadMetrics]);
    const savedIndicators = () => { const d = !range && periodSnapshot('indicators',metricDays); return d?.window != null ? d : null; };
    const [indicators,setIndicators] = useState(() => { const saved = savedIndicators(); if (saved) return saved; const prior = snapshot.get('indicators')?.value, rows = snapshot.get('indicator-days'); return pendingIndicators(prior,new Map([...(Array.isArray(rows) ? rows : []),...(Array.isArray(prior?.daily) ? prior.daily : [])].filter(row=>row && row.day).map(row=>[row.day,row])),metricDays,range,dayKey(new Date())); }), [indicatorError,setIndicatorError] = useState(false), [indicatorAttempt,setIndicatorAttempt] = useState(0);
    const indicatorSnapshot = snapshot.get('indicators')?.value, savedDays = snapshot.get('indicator-days');
    const indicatorQuery = useRef(''), indicatorLatest = useRef(indicators || indicatorSnapshot || null), indicatorKnown = useRef(new Map([...(Array.isArray(savedDays) ? savedDays : []),...(Array.isArray(indicatorSnapshot?.daily) ? indicatorSnapshot.daily : [])].filter(row=>row && typeof row.day === 'string').map(row=>[row.day,row])));
    useEffect(() => {
      if (!configReady) return undefined;
      let live = true, timer;
      const query = JSON.stringify([metricDays,range?.start,range?.end]);
      if (indicatorQuery.current !== query) { const kept = savedIndicators(); if (kept) (kept.daily || []).forEach(row=>indicatorKnown.current.set(row.day,row)); const next = kept || pendingIndicators(indicatorLatest.current,indicatorKnown.current,metricDays,range,dayKey(new Date())); indicatorLatest.current = next; setIndicators(next); indicatorQuery.current = query; }
      setIndicatorError(false);
      const load = async () => {
        try {
          const result = await SDK.fetchJSON(API + 'indicators?days=' + metricDays + (range ? '&start_date=' + encodeURIComponent(range.start) + '&end_date=' + encodeURIComponent(range.end) : ''));
          if (!live) return;
          (result.daily || []).forEach(row=>indicatorKnown.current.set(row.day,row)); snapshot.set('indicator-days',[...indicatorKnown.current.values()]);
          if (result.window == null && result.warming && !result.failed) { const prior=indicatorLatest.current || {}; const next=pendingIndicators({...prior,...result,goals:result.goals ?? prior.goals,missed:result.missed ?? prior.missed},indicatorKnown.current,metricDays,range,dayKey(new Date())); indicatorLatest.current=next; setIndicators(next); } else { const next=result.failed ? {...result,warming:false,pending:false} : result; indicatorLatest.current = next; setIndicators(next); } if (!range && result.window != null) snapshot.set('indicators',{days:metricDays,value:result}); setIndicatorError(false);
          timer = setTimeout(load, result.warming ? (result.window == null ? 4000 : 15000) : 300000);
        } catch (e) {
          if (!live) return;
          const missing = /\b404\b/.test(String(e && e.message));
          setIndicators(current => missing || current?.pending ? null : current);
          setIndicatorError(missing ? '' : readError(e));
          if (!missing) timer = setTimeout(load, 300000);
        }
      };
      load(); return () => { live = false; clearTimeout(timer); };
    }, [configReady, metricDays, indicatorAttempt, range?.start, range?.end]);
    const retryIndicators = () => setIndicatorAttempt(n => n+1);
    const loadProducts = useCallback(async () => {
      if (!settings.modules.products) return;
      setLoading(true);
      try { const d = await SDK.fetchJSON(API + 'products'); setProducts(d.products); setGeneratedAt(d.generated_at); snapshot.set('products',{products:d.products,generated_at:d.generated_at}); setProductError(''); }
      catch (e) { setProductError(readError(e)); } finally { setLoading(false); }
    }, [settings.modules.products]);
    useEffect(() => {
      if (!configReady) return;
      let live = true; reload().finally(() => { if (live) loadProducts(); });
      // Refresh every minute, unless a reply is being written.
      const timer = setInterval(() => { if (!Array.from(document.querySelectorAll('.pilotage textarea, .pilotage input[type=text]')).some(a => a === document.activeElement || a.value.trim())) reload(); }, 60000);
      return () => { live = false; clearInterval(timer); };
    }, [configReady, reload, loadProducts]);
    useEffect(() => {
      if (!data || !fresh) return;
      const address = readAddress();
      if (!address) return;
      const projectKnown = !address.projet || data.projets.some(p => p.slug === address.projet) || (data.de_cote || []).some(p => p.slug === address.projet) || (data.projects || []).some(p => p.slug === address.projet);
      const listKnown = !address.vue || ['ensemble','trier','hors','cote','indicators','indicateurs'].includes(address.vue) || (address.vue === 'communications' && settings.modules.communications);
      if (!projectKnown || !listKnown || (address.carte && !addressCard(address))) {
        select('', true); setSheet(null); setHistory(null); setPoint(''); writeAddress({}, {replace:true});
      }
    }, [rawData, fresh, settings.modules.communications]);
    useEffect(() => { const runs = enter(pane.current ? pane.current.children : []); return () => runs && runs.forEach(r => r.cancel()); }, [sel]);
    boardNames = data?.boards || {};
    const today = data && dayKey(new Date(data.generated_at * 1000)), delivered = data ? data.projets.reduce((n, p) => n + (p.frise || []).filter(d => d.day === today).reduce((m, d) => m + d.items.length, 0), 0) : 0;
    const counts = data ? [[data.a_toi.length,t('countWaiting')],[data.counts ? data.counts.running : data.projets.reduce((n, p) => n + p.en_cours.length, 0),t('rackRunningOther')],...(data.counts && data.counts.review ? [[data.counts.review,t('rackReviewOther')]] : []),[delivered,t('countDelivered' + plural(delivered))],[data.a_trier.length,t('countSort')]] : [];
    const asked = sel.startsWith('#projet/') ? sel.slice(8) : '';
    const slug = data && asked && (data.projets.some(p => p.slug === asked) || (data.de_cote || []).some(p => p.slug === asked) || (data.projects || []).some(p => p.slug === asked)) ? asked : '';
    const list = sel.startsWith('#liste/') && (sel !== '#liste/communications' || settings.modules.communications) ? sel.slice(7) : '', indOpen = sel === '#indicateurs', open = slug || list || (indOpen ? 'indicateurs' : '') || (narrow && sel === '#ensemble' ? 'ensemble' : '');
    const common = {data,fresh,error,products,generatedAt,loading,productError,onPick:s => select('#projet/' + s),onHistory:openHistory,onRefresh:loadProducts,reload,metrics,metricPending,metricError,onMetricRetry:loadMetrics,metricDays,onMetricDays:pickMetricDays,point,onPoint:choosePoint,outbox,focusReply,indicators,indicatorError,onIndicatorRetry:retryIndicators};
    return h('div',{className:'pilotage' + (open || asked && !fresh ? ' has-selection' : '')},
      h(VersionBanner,{deployed:data?.version}),
      configError && h(ReadFailed,{what:t('configReadFailed'),retry:() => setConfigAttempt(n => n+1)}),
      error && data && h('p',{className:'stale',role:'alert'},text(error)),
      h('div',{className:'shell'},
        data ? h(Rack,{data,updating:!fresh && !error,selected:open ? sel : '',onSelect:select,counts,narrow,doneDays,onDoneDays:pickDoneDays,visit,onSeen:markSeen,onlyChanged,onOnlyChanged:pickOnlyChanged,indicators}) : h(RackSkeleton),
        h('main',{className:'pane',ref:pane},
          indOpen ? h(IndicatorsView,{indicators,error:indicatorError,retry:retryIndicators,days:metricDays,onDays:pickMetricDays,range,onRange:chooseRange,onUndo:undoRange,canUndo:rangeHistory.length>0,point,onPoint:choosePoint,onBack:() => select(''),onPick:common.onPick})
            : (asked && !slug && !fresh || list && !data) ? (error ? h(LoadError,{error,reload}) : h(PaneSkeleton))
            : slug ? h(ProjectPane,Object.assign({key:slug,slug,onBack:() => select('')}, common))
            : list ? h(ListPane,{key:list,kind:list,data,reload,onPick:common.onPick,onBack:() => select('')})
              : h(Overview,Object.assign({part:!narrow ? 'all' : open ? 'rest' : 'deck',onBack:() => select('')}, common)))),
      h('div',{className:'reply-toasts','aria-live':'polite'},...outbox.entries.filter(entry => entry.key !== sheetKey).map(entry => h(ReplyStatus,{key:entry.id,entry,outbox,onOpen:item => cardOpener(item)}))),
      settings.modules.requests && h(Ask,{projects:data?.projects || [],reload}),
      history && h(HistoryPanel,{key:history.project,initialProject:history.project,projects:data?.projects || [],close:closeHistory,onPick:common.onPick}),
      searchOpen && h(QuickSearch,{project:slug ? {slug, name:((data?.projects || []).find(x => x.slug === slug) || data?.projets.find(x => x.slug === slug) || {name:slug}).name} : null,
        folder:slug ? ((data?.projects || []).find(x => x.slug === slug) || {}).path : null,
        onProject:common.onPick,onCard:item => cardOpener && cardOpener(item),close:() => setSearchOpen(false)}),
      sheet && h(CardSheet,{key:sheet.board + sheet.task_id,item:sheet,close:closeSheet,onChanged:reload,onOpen:cardOpener,focusReply,outbox,profiles:data?.profiles || [],onMissing:() => { setSheet(null); setHistory(null); setPoint(''); select('',true); writeAddress({}, {replace:true}); }}));
  }
  // The Webapp page is a pane, not the document: Pilotage scrolls inside it.
  function Page() { return h('div',{className:'pilotage-scroll'},h(Body)); }

  const CSS = "\n.pilotage-scroll,.pilotage{--r-chip:var(--portal-radius-chip,var(--radius-xs));--r-control:var(--portal-radius-control,var(--radius-sm));--r-card:var(--portal-radius-settings-card,var(--radius-xl));--r-floating:var(--portal-radius-floating,var(--radius-lg));--r-round:var(--portal-radius-round,999px);--bg:var(--portal-page-background,var(--background,Canvas));--panel:var(--ui-bg-card,color-mix(in srgb,CanvasText 4%,transparent));--raised:var(--ui-bg-elevated,var(--bg));--line:var(--ui-stroke-secondary,color-mix(in srgb,CanvasText 16%,transparent));--line-soft:var(--ui-stroke-tertiary,color-mix(in srgb,CanvasText 9%,transparent));--line-strong:var(--ui-stroke-primary,color-mix(in srgb,CanvasText 26%,transparent));--ink:var(--ui-text-primary,CanvasText);--muted:var(--ui-text-secondary,color-mix(in srgb,CanvasText 74%,transparent));--faint:var(--ui-text-quaternary,color-mix(in srgb,CanvasText 36%,transparent));--amber:var(--ui-accent,var(--dt-primary,LinkText));--accent-soft:color-mix(in srgb,var(--amber) 12%,transparent);--red:var(--ui-red,var(--dt-destructive,crimson));--red-text:color-mix(in srgb,var(--red) 80%,var(--ink));--amber-text:color-mix(in srgb,var(--amber) 60%,var(--ink));--on-red:var(--dt-destructive-foreground,Canvas);--ok:var(--ui-green,seagreen);--primary:var(--dt-primary-solid,var(--dt-primary,var(--amber)));--on-primary:var(--dt-primary-solid-foreground,Canvas);--hover:var(--ui-control-hover-background,color-mix(in srgb,var(--ink) 6%,transparent));--dot:color-mix(in srgb,var(--ink) 7%,transparent);--shadow:var(--shadow-nous,0 8px 22px color-mix(in srgb,CanvasText 18%,transparent));--font:var(--font-sans,var(--dt-font-sans,system-ui,sans-serif));--mono:var(--font-mono,var(--dt-font-mono,ui-monospace,monospace))}.pilotage-scroll{position:relative;height:100%;overflow:auto;background:var(--bg);color:var(--ink)}.pilotage{color:var(--ink);background:var(--bg);font:13px/1.5 var(--font);min-height:100%}.pilotage *{box-sizing:border-box;min-width:0}.pilotage a{color:inherit;overflow-wrap:anywhere}.pilotage button,.pilotage select,.pilotage textarea{font:inherit}.pilotage button{cursor:pointer}.pilotage h1,.pilotage h2,.pilotage h3{font-family:var(--font);font-weight:600;line-height:1.15;margin:0}.pilotage h1{font-size:38px}.pilotage h2{font-size:30px}.pilotage h3{font-size:22px}.pilotage p{margin:8px 0;overflow-wrap:anywhere}.pilotage .top{display:flex;align-items:center;justify-content:space-between;gap:15px;border-bottom:1px solid var(--line);padding:20px 0}.pilotage .top>div:first-child{display:flex;align-items:baseline;gap:14px}.pilotage .eyebrow,.pilotage .caption{color:var(--muted);font-size:12px;letter-spacing:.08em}.pilotage .eyebrow{color:var(--amber);margin-bottom:6px}.pilotage .section{border:1px solid var(--line);background:var(--panel);margin-top:20px;padding:20px}.pilotage .section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.pilotage .btn,.pilotage .ask-open,.pilotage .ask-x{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 12px;border:1px solid var(--line-strong);background:transparent;color:inherit;text-decoration:none}.pilotage .btn:hover{background:var(--hover)}.pilotage .btn.primary,.pilotage .ask-open{background:var(--primary);border-color:var(--primary);color:var(--on-primary);font-weight:bold}.pilotage small{font-size:12px}.pilotage :focus-visible{outline:2px solid var(--amber);outline-offset:2px}.pilotage .deck{background:var(--panel);color:var(--ink);border-left:5px solid var(--red);padding:24px}.pilotage .deck .q{font:27px/1.2 var(--font);margin:14px 0}.pilotage .deck .sub{color:var(--muted)}.pilotage .ptag{font-weight:bold;color:var(--amber)}.pilotage .acts,.pilotage .reply,.pilotage .deck-nav,.pilotage .op-actions,.pilotage .op-links{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.pilotage .deck-nav{justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:12px}.pilotage textarea,.pilotage select{background:var(--bg);color:var(--ink);border:1px solid var(--line-strong);padding:10px;max-width:100%;min-height:44px}.pilotage textarea{width:100%;min-height:90px}.pilotage .menu{position:relative}.pilotage .menu-list{position:absolute;z-index:5;right:0;top:100%;background:var(--raised);color:var(--ink);border:1px solid var(--line-strong);min-width:150px;padding:5px;box-shadow:var(--shadow)}.pilotage .menu-list>*{width:100%;justify-content:flex-start}.pilotage .compact-list{display:grid}.pilotage .compact-list button{text-align:left;padding:13px;background:none;border:0;border-bottom:1px solid var(--line);color:inherit;min-height:44px}.pilotage .news p{border-bottom:1px solid var(--line);padding:12px 0}.pilotage time,.pilotage .none{color:var(--muted)}.pilotage details summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.pilotage details summary:before{content:'▸';color:var(--amber);margin-right:12px}.pilotage details[open] summary:before{content:'▾'}.pilotage .count{font:12px var(--mono);color:var(--red-text)}.pilotage .op-back{display:inline-flex;align-items:center;min-height:50px;color:var(--amber)}.pilotage .op-page>h1{font-size:48px;margin:12px 0}.pilotage .op-objective{max-width:850px}.pilotage .op-aspect{display:grid;grid-template-columns:220px minmax(0,1fr);gap:8px 20px;border:1px solid var(--line);background:var(--panel);padding:20px;margin-top:8px}.pilotage .op-aspect>*:not(.op-aspect-head){grid-column:2}.pilotage .op-state{color:var(--amber);font-size:12px}.pilotage .op-manque{color:var(--red-text)}.pilotage .op-numbers{display:flex;gap:8px;flex-wrap:wrap}.pilotage .op-number{border:1px solid var(--line);padding:8px;display:grid}.pilotage .op-number span,.pilotage .op-number small,.pilotage .op-muted{border-style:dashed;border-color:var(--line-strong);color:var(--muted);cursor:not-allowed;font:inherit}.pilotage .op-muted>span{text-decoration:line-through;text-decoration-color:var(--muted);text-decoration-thickness:1px}.pilotage .op-muted .ico{opacity:.5}.pilotage .op-muted:hover{background:transparent}.pilotage .op-muted[aria-pressed=true]{border-color:var(--amber)}.pilotage .op-why{margin:-6px 0 14px;color:var(--muted);font-size:13px}.pilotage .op-why b{color:var(--ink,inherit);font-weight:600}.pilotage .timeline-count{color:var(--muted);letter-spacing:.06em}.pilotage .op-checks,.pilotage .op-next ul{padding-left:20px}.pilotage .op-link{display:grid}.pilotage .ask-fab{position:fixed;right:18px;bottom:18px;z-index:20}.pilotage .ask-panel{background:var(--raised);border:1px solid var(--line-strong);padding:16px;width:min(380px,calc(100vw - 36px));margin-bottom:8px;box-shadow:var(--shadow)}.pilotage .ask-head{display:flex;justify-content:space-between;align-items:center}.pilotage .ask-form{display:grid;gap:8px}.pilotage .ask-tools{display:flex;gap:8px;align-items:center;min-width:0}.pilotage .ask-tools select{flex:1 1 0;min-width:0}.pilotage .ask-tools button.composer-btn:not(.card-id){display:grid;place-items:center;flex:none;min-height:44px;width:44px;padding:0;border:1px solid var(--line-strong);border-radius:var(--r-control);background:transparent;color:var(--ink);cursor:pointer}.pilotage .ask-tools button.composer-btn:disabled{opacity:.45;cursor:default}.pilotage .ask-form .composer-images{padding:4px 0}.pilotage .ask-x{font-size:20px}.pilotage .top:after,.pilotage .op-page:before{content:'';position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,transparent 0%,var(--amber) 50%,transparent 100%);background-size:140px 100%;background-repeat:no-repeat;animation:scan 12s linear infinite}.pilotage .top,.pilotage .op-page{position:relative}@keyframes scan{from{background-position:0 0}to{background-position:100% 0}}@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes flap{from{transform:rotateX(70deg)}to{transform:rotateX(0)}}@media(prefers-reduced-motion:reduce){.pilotage .top:after,.pilotage .op-page:before{animation-duration:20s}.pilotage-scroll{scroll-behavior:auto}}@media(max-width:850px){.pilotage .op-aspect{display:block}.pilotage .op-aspect>*{margin-top:12px}}@media(max-width:430px){.pilotage .top{align-items:flex-start}.pilotage .top>div:first-child{display:block}.pilotage .top h1{font-size:29px}.pilotage .section{padding:14px}.pilotage h2{font-size:25px}.pilotage .deck{padding:16px}.pilotage .deck .q{font-size:23px}.pilotage .op-page>h1{font-size:38px}}@media(max-width:600px){.pilotage .section-head{flex-wrap:wrap}.pilotage .section-head h2{flex:1 1 220px}}.pilotage .ico{width:16px;height:16px;flex:none}.pilotage .btn .ico{margin-right:8px;opacity:.85}.pilotage .sk{display:block;position:relative;overflow:hidden;height:10px;margin:9px 0;background:radial-gradient(var(--dot) 1px,transparent 1.3px) 0 0/4px 4px color-mix(in srgb,var(--ink) 9%,transparent);border-radius:var(--r-chip)}.pilotage .sk-glint{position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--amber) 45%,transparent),transparent);transform:translateX(-110%)}.pilotage .sk-title{height:16px;margin-top:4px}.pilotage .sk-q{height:22px}.pilotage .load-error{padding:40px 0}.pilotage .deck{display:flex;flex-direction:column;height:420px;background:var(--panel) radial-gradient(var(--dot) 1px,transparent 1.2px) 0 0/4px 4px;color:var(--ink);border:1px solid var(--line);border-left:3px solid var(--amber);padding:0}.pilotage .deck-ask{flex:1;min-height:0;display:flex;flex-direction:column;margin:0;padding:0;border:0;background:none}.pilotage .deck-body{flex:1;min-height:0;overflow:auto;padding:22px 24px 8px}.pilotage .deck .ptag{color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase}.pilotage .deck .q{color:var(--ink);font:26px/1.25 var(--font);margin:12px 0}.pilotage .deck .sub{color:var(--muted);font-size:12px}.pilotage .deck-ask>.acts{margin:0;padding:10px 24px 14px}.pilotage .deck-nav{margin:0;padding:10px 24px;border-top:1px solid var(--line);flex:none}.pilotage .deck-count{color:var(--muted);font-size:12px;letter-spacing:.1em}.pilotage .deck-count b{display:inline-block;color:var(--amber);font-size:16px}.pilotage .btn:disabled{opacity:.35;cursor:default}.pilotage .deck-panels{flex:none;padding:0 24px}.pilotage .deck-panels:empty{display:none}.pilotage .deck-panels .reply{margin-top:8px;flex-wrap:nowrap}.pilotage .deck-panels .feedback{margin:6px 0 0}.pilotage .deck textarea{flex:1;height:72px;resize:none;background:var(--bg);color:var(--ink);border:1px solid var(--line);padding:10px}.pilotage .deck .reply{align-items:flex-end}.pilotage .compact-list .ptag{color:var(--amber)}.pilotage .op-page:before{display:none}.pilotage .op-bar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:14px;margin:0 -36px;padding:10px 36px;background:var(--bg);border-bottom:1px solid var(--line);backdrop-filter:blur(6px)}.pilotage .op-bar:after{content:'';position:absolute;left:0;bottom:-1px;width:100%;height:1px;background:linear-gradient(90deg,transparent 0%,var(--amber) 50%,transparent 100%);background-size:140px 100%;background-repeat:no-repeat;animation:scan 12s linear infinite}.pilotage .op-bar h1{flex:1;font-size:26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}.pilotage .op-bar .op-back{gap:6px;min-height:44px;min-width:44px;padding:0 10px 0 4px;text-decoration:none;border:1px solid transparent}.pilotage .op-bar .op-back:hover{border-color:var(--line)}.pilotage .op-bar .op-back .ico{width:20px;height:20px}.pilotage .op-bar .park{flex:none}.pilotage .op-site{margin-top:18px}.pilotage .op-site a{display:inline-flex;align-items:center;gap:8px}.pilotage .op-skeleton{padding-top:18px}.pilotage .op-aspect{scroll-margin-top:84px}.pilotage .op-aspect-head{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 12px;align-content:start}.pilotage .op-aspect-head h3{align-self:end}.pilotage .op-ico{grid-row:span 2;display:grid;place-items:center;width:42px;height:42px;border:1px solid var(--line);color:var(--amber);background:radial-gradient(var(--accent-soft) 1px,transparent 1.2px) 0 0/4px 4px}.pilotage .op-ico .ico{width:22px;height:22px}.pilotage .op-aspect-head .op-state{grid-column:2}.pilotage .card-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.pilotage .card-id{flex:none;font-size:12px;letter-spacing:.06em;color:var(--muted);text-decoration:none;border:1px solid var(--line);padding:2px 7px}.pilotage .card-id:hover{color:var(--amber);border-color:var(--amber)}.pilotage .menu-list .btn{display:flex;width:100%;margin:0;justify-content:flex-start;border-color:transparent;text-align:left;white-space:nowrap}.pilotage .menu-list .btn:hover{border-color:var(--line)}.pilotage .deck .menu-list{top:auto;bottom:calc(100% + 6px);left:0;right:auto;min-width:230px}.pilotage .op-next ul{list-style:none;padding:0;margin:8px 0 0}.pilotage .next-card{border-top:1px solid var(--line);padding:8px 0}.pilotage .next-line{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}.pilotage .next-title{flex:1 1 240px}.pilotage .next-meta{display:inline-flex;align-items:baseline;gap:8px;flex:none}.pilotage .next-status{color:var(--muted)}.pilotage .next-card.waiting .next-status{color:var(--red-text)}.pilotage .next-card .reply{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.pilotage .next-card textarea{flex:1 1 100%;height:70px;resize:vertical;background:var(--bg);color:var(--ink);border:1px solid var(--line);padding:8px}.pilotage .next-reply{margin-top:8px}.pilotage .deck-body{-webkit-mask-image:linear-gradient(to bottom,black calc(100% - 22px),transparent);mask-image:linear-gradient(to bottom,black calc(100% - 22px),transparent);padding-bottom:20px!important}.pilotage .deck-nav{flex-wrap:nowrap!important}.pilotage .deck-nav .btn{white-space:nowrap}@media(max-width:420px){.pilotage .deck-nav .btn{padding-left:10px;padding-right:10px}}.pilotage .op-park{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.pilotage .op-park h2{font-size:22px}.pilotage .op-park .menu-list{top:auto;bottom:calc(100% + 6px)}.pilotage .card-id{display:inline-flex;align-items:center;gap:6px;min-height:28px;background:transparent;font:inherit;font-size:12px;cursor:copy;vertical-align:middle}.pilotage .card-id .ico{width:12px;height:12px;opacity:.75}.pilotage .card-id span{min-width:10ch;text-align:left}.pilotage .card-id.copied{color:var(--ok);border-color:var(--ok)}@media(pointer:coarse){.pilotage .card-id{min-height:36px}}.pilotage .ask-card,.pilotage .op-created{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}.pilotage .ico.st{width:14px;height:14px;margin-right:6px;vertical-align:-2px;flex:none}.pilotage .op-state,.pilotage .next-status,.pilotage .status{display:inline-flex;align-items:center}.pilotage .next-card.waiting .next-status .ico{color:var(--red-text)}.pilotage .op-state.op-ok{color:var(--ok)}.pilotage .op-state.op-manque{color:var(--red-text)}.pilotage .op-state.op-na{color:var(--muted)}.pilotage .version-banner{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:14px;padding:10px 14px;border:1px solid var(--amber);background:var(--accent-soft) radial-gradient(var(--accent-soft) 1px,transparent 1.2px) 0 0/4px 4px;font-size:12px}.pilotage .version-banner>.ico{color:var(--amber)}.pilotage .vb-step{color:var(--muted)}.pilotage .vb-copy{min-height:36px;font-family:var(--mono)}.pilotage .vb-copy .ico{margin-right:8px}.pilotage .vb-copy.copied{border-color:var(--ok);color:var(--ok)}@media(max-width:850px){.pilotage .op-bar{margin:0 -14px;padding:8px 14px;gap:8px}}.pilotage .card-line>span{flex:1 1 auto;overflow-wrap:anywhere}.pilotage .card-line{display:flex;align-items:center;justify-content:space-between;gap:8px}.pilotage .card-line.me>span{color:var(--red-text)}@media(max-width:600px){.pilotage .deck{height:500px}.pilotage .deck-panels{padding:0 16px}.pilotage .deck-panels .reply{flex-wrap:wrap}.pilotage .deck textarea{flex:1 1 100%}.pilotage .deck-body{padding:16px 16px 6px}.pilotage .deck-ask>.acts{padding:8px 16px 12px}.pilotage .deck-nav{padding:8px 16px}.pilotage .deck .q{font-size:21px}.pilotage .op-bar h1{font-size:20px}.pilotage .op-back-label{display:none}.pilotage .op-ico{width:36px;height:36px}}.pilotage{background:var(--bg);color:var(--ink);min-height:100%;font-size:14px}.pilotage *{box-sizing:border-box}.pilotage .section{margin:0 0 32px}.pilotage .section h2{font:600 26px var(--font)}.pilotage .op-links{display:flex;gap:6px;flex-wrap:wrap;margin:15px 0}.pilotage .card-line{display:flex;gap:8px;align-items:center;justify-content:space-between}.pilotage .card-id{font-size:12px}.pilotage .sk{display:block}@media(max-width:899px){.pilotage button:not(.card-id),.pilotage a.btn,.pilotage summary{min-height:44px}.pilotage .deck{height:390px}}@media(max-width:700px){.pilotage .deck{height:390px}.pilotage .deck .q{font-size:19px}}.pilotage .deck-count{white-space:nowrap}@media(max-width:899px){.pilotage .card-id span{min-width:0}}.pilotage .project-pane .ptag{color:var(--amber)}.pilotage .shell{display:grid;grid-template-columns:320px minmax(0,1fr)}.pilotage .rack{position:sticky;top:0;align-self:start;height:var(--pane-h,100vh);overflow-y:auto;padding:20px 16px 16px;border-right:1px solid var(--line);min-width:0;scrollbar-width:thin}.pilotage .rack-header{margin-bottom:16px}.pilotage .rack-header h1{font-size:30px}.pilotage .rack-header span{display:block;margin-top:4px;color:var(--muted);font-size:12px}.pilotage .config-warnings{margin:8px 0 0;padding:6px 8px;border-left:2px solid var(--amber);color:var(--muted);font-size:12px;overflow-wrap:anywhere}.pilotage .strip{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:7px 10px 7px 12px;border:0;border-left:3px solid transparent;border-bottom:1px solid var(--line-soft);background:transparent;color:inherit;font:inherit;text-align:left}.pilotage button.strip:hover{background:var(--hover)}.pilotage .strip[aria-current=page]{background:var(--panel) radial-gradient(var(--dot) 1px,transparent 1.2px) 0 0/4px 4px;border-left-color:var(--amber)}.pilotage .strip-text{display:grid;min-width:0}.pilotage .strip strong{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .strip small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .strip-badge{flex:none;min-width:26px;padding:2px 6px;background:var(--red);color:var(--on-red);font-size:12px;font-weight:700;text-align:center}.pilotage .strip-home{display:block;padding:12px;border:1px solid var(--line);border-left:3px solid var(--line)}.pilotage .strip-home[aria-current=page]{border-left-color:var(--amber)}.pilotage .strip-home>strong{display:block;font:600 19px var(--font)}.pilotage .rack-counts{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;gap:8px;margin-top:10px}.pilotage .rack-counts span{display:grid;min-width:0}.pilotage .rack-counts b{color:var(--amber);font-size:22px;font-weight:600;line-height:1.1}.pilotage .rack-counts span:first-child b{color:var(--red-text)}.pilotage .rack-counts small{max-width:11ch;font-size:12px;line-height:1.25;white-space:normal;overflow:visible}.pilotage .rack-group{margin-top:18px}.pilotage .strip-counts{display:flex;gap:10px;margin-top:3px;color:var(--muted);font:12px/1.2 var(--mono)}.pilotage .sc{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.pilotage .sc .ico{width:12px;height:12px}.pilotage .sc.zero .ico{opacity:.45}.pilotage .sc:not(.zero){color:var(--ink)}.pilotage .sc-running .ico{color:var(--amber)}.sc-blocked .ico{color:var(--red-text)}.sc-ready .ico{color:var(--ui-blue,var(--muted))}.pilotage .sc-blocked:not(.zero){color:var(--red-text)}.pilotage .sc-done .ico{color:var(--ok)}.pilotage .rack-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:14px;padding-left:12px;color:var(--muted);font-size:12px}.pilotage .rack-legend select{font:12px var(--font);color:var(--ink);background:var(--panel);border:1px solid var(--line);padding:2px 4px;min-height:24px;margin-left:2px}.pilotage .rack-group h2,.pilotage .rack-group summary{margin:0 0 4px;padding-left:12px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .rack-toi h2{color:var(--red-text)}.pilotage .rack-group summary{display:flex;align-items:center;min-height:36px;margin:0;cursor:pointer}.pilotage .rack-group summary:hover{color:var(--ink)}.pilotage .rack-lists{border-top:1px solid var(--line);padding-top:6px}.pilotage .strip-list{color:var(--muted)}.pilotage .strip-list b{color:var(--ink);font-weight:600}.pilotage .pane{min-width:0;padding:20px 20px 24px}.pilotage .pane>*>:last-child{margin-bottom:0}.pilotage .stale{margin:0;padding:8px 20px;border-bottom:1px solid var(--red);color:var(--red-text)}.pilotage .deck-layout{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:16px;margin-bottom:32px}.pilotage .deck-layout>:only-child{grid-column:1/-1}.pilotage .deck-layout .section{margin:0;min-width:0}.pilotage .next-up{display:flex;flex-direction:column;min-width:0;border:1px solid var(--line);background:var(--panel);padding:20px 0 0}.pilotage .next-up h3{padding:0 16px 10px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .next-up button{display:grid;gap:3px;padding:8px 16px;border:0;border-top:1px solid var(--line);background:transparent;color:inherit;font:inherit;text-align:left;overflow:hidden}.pilotage .next-up button:hover{background:var(--hover)}.pilotage .next-up small{color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .next-up button span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.4}.pilotage .next-up button em{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;color:var(--muted);font-size:12px;font-style:normal;line-height:1.35}.pilotage .ask .act{margin:2px 0 6px;padding-left:10px;border-left:2px solid var(--amber);color:var(--ink);font-size:14px;line-height:1.4}.pilotage .deck .act{font-size:15px}.pilotage .ask:not(.deck-ask) .q{font-size:16px;font-weight:600;line-height:1.35}.pilotage .departure-board .section-head{align-items:flex-start}.pilotage .departure-board .caption{margin:6px 0 0}.pilotage .board-head,.pilotage .board-row{display:grid;grid-template-columns:minmax(150px,1.5fr) repeat(5,minmax(0,1fr));gap:0 12px;align-items:center}.pilotage .board-head{padding:8px 0;border-bottom:1px solid var(--line);color:var(--muted);font-size:12px;letter-spacing:.12em;text-transform:uppercase}.pilotage .board-row{padding:8px 0;border-bottom:1px solid var(--line-soft)}.pilotage .board-row:last-child{border-bottom:0}.pilotage .board-name{display:grid;justify-items:start;min-width:0}.pilotage .board-name button{max-width:100%;padding:0;border:0;background:none;color:var(--ink);font:inherit;font-weight:600;text-align:left;text-decoration:underline;text-decoration-color:var(--line-strong);text-underline-offset:4px}.pilotage .board-name button:hover{color:var(--amber);text-decoration-color:var(--amber)}.pilotage .board-name small{color:var(--muted);font-size:12px}.pilotage .board-none{display:none}.pilotage .board-cell{display:grid;justify-items:start;gap:3px;min-width:0}.pilotage .board-label{display:none;color:var(--ink);font-size:12px;letter-spacing:.08em;text-transform:uppercase}.pilotage .board-label.board-custom{display:block}.pilotage .board-prev{color:var(--ink);font-size:12px;white-space:nowrap}.pilotage .flap{display:inline-flex;gap:2px;perspective:300px}.pilotage .flap-digit{display:inline-block;min-width:1.15em;padding:2px 0;border:1px solid var(--line);border-radius:var(--r-chip);background:linear-gradient(var(--raised) 0 48%,var(--line-soft) 48% 53%,var(--raised) 53%);color:var(--amber-text);font:600 19px/1.25 var(--mono);text-align:center;transform-origin:50% 50%;backface-visibility:hidden}.pilotage .flap-missing .flap-digit{color:var(--faint);border-color:var(--line-soft)}.pilotage .board-single .board-head{display:none}.pilotage .board-single .board-row{grid-template-columns:repeat(5,minmax(0,1fr));padding-bottom:0}.pilotage .board-single .board-name{display:none}.pilotage .board-single .board-label{display:block}.pilotage .timeline-day+.timeline-day{margin-top:18px}.pilotage .timeline-day h3{padding-bottom:6px;border-bottom:1px solid var(--line);color:var(--amber);font:600 12px/1.4 var(--mono);letter-spacing:.1em;text-transform:uppercase}.pilotage .timeline-line{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line-soft)}.pilotage .timeline-line:has(.news-project){grid-template-columns:150px minmax(0,1fr) auto}.pilotage .news-project{min-width:0;padding:0;border:0;background:none;color:var(--amber);font:inherit;font-size:12px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .news-project:hover{text-decoration:underline}.pilotage .timeline-text{min-width:0;overflow-wrap:anywhere}.pilotage .timeline-line:has(.news-project) .timeline-text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pilotage .news-section h2{margin-bottom:14px}.pilotage .pane-bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:-20px -20px 16px;padding:14px 20px 12px;background:var(--bg);border-bottom:1px solid var(--line)}.pilotage .pane-bar h1{flex:1 1 200px;min-width:0;font-size:30px;overflow-wrap:anywhere}.pilotage .pane-back{display:none;flex:none;width:44px;border:1px solid var(--line-strong);background:transparent;color:inherit;font-size:18px}.pilotage .pane-status{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid var(--line);color:var(--muted);font-size:12px;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}.pilotage .pane-status.is-toi{border-color:var(--red);color:var(--red-text)}.pilotage .pane-status.is-avance{color:var(--amber)}.pilotage .pane-waiting .ptag{display:none}.pilotage .pane-waiting .ask+.ask,.pilotage .list-pane .ask+.ask{margin-top:18px;padding-top:18px;border-top:1px solid var(--line-soft)}.pilotage .strip-more{display:none;margin-top:10px;color:var(--muted);font-size:12px}.pilotage .project-pane .section>h2,.pilotage .list-pane .section>h2{margin-bottom:12px}.pilotage .work{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 32px}.pilotage .work h3{margin-bottom:4px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .work .card-line{margin:0;padding:6px 0;border-bottom:1px solid var(--line-soft)}.pilotage .work .none{margin:6px 0}.pilotage .parked-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;padding:10px 0;border-bottom:1px solid var(--line-soft)}.pilotage .parked-row strong{flex:1 1 200px}.pilotage .parked-row span{color:var(--muted);font-size:12px}.pilotage .list-pane .card-line{padding:6px 0;border-bottom:1px solid var(--line-soft);margin:0}@media(max-width:899px){.pilotage .shell{display:flex;flex-direction:column;padding:12px 12px 72px}.pilotage .rack,.pilotage .pane{display:contents}.pilotage .rack-header{order:1}.pilotage .strip-home{order:2;margin-bottom:20px}.pilotage .deck-layout{order:3;display:block;margin-bottom:20px}.pilotage .next-up{display:none}.pilotage .rack-legend{order:4;margin:0 0 8px}.pilotage .rack-legend select{min-height:36px}.pilotage .rack-groups{order:4;margin-bottom:28px}.pilotage .rack-groups .rack-group:first-child{margin-top:0}.pilotage .strip-more{display:block}.pilotage .rack-group summary{min-height:44px}.pilotage .section{margin-bottom:20px}.pilotage.has-selection .rack{display:none}.pilotage.has-selection .pane{display:block}.pilotage .pane-back{display:inline-flex;align-items:center;justify-content:center}.pilotage .pane-bar{margin:-12px -12px 12px;padding:10px 12px;gap:10px}.pilotage .pane-bar h1{font-size:22px}.pilotage .strip{min-height:52px}.pilotage .strip:has(.strip-badge){justify-content:flex-start}.pilotage .strip-badge{order:-1}.pilotage .rack-counts small{max-width:none}.pilotage .board-head{display:none}.pilotage .board-row,.pilotage .board-single .board-row{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px;padding:12px 0;align-items:start}.pilotage .board-name{grid-column:1/-1;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.pilotage .board-label{display:block;font-size:12px;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.pilotage .flap-digit{font-size:15px;min-width:1.1em}.pilotage .flap{gap:1px}.pilotage .board-avant,.pilotage .flap-missing+.board-prev{display:none}.pilotage .board-empty .board-cell{display:none}.pilotage .board-empty{padding:6px 0}.pilotage .board-none{display:inline}.pilotage .board-single .board-name{display:none}.pilotage .board-single .board-empty .board-cell{display:grid}.pilotage .timeline-line:has(.news-project){grid-template-columns:minmax(0,1fr) auto;gap:0 12px}.pilotage .timeline-line:has(.news-project) .timeline-text{grid-column:1/-1;grid-row:2;padding-bottom:4px}.pilotage .work{grid-template-columns:1fr}}\n.pilotage .pulse{margin-bottom:20px}.pilotage .pulse-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:8px}.pilotage .pulse-head .eyebrow{margin:0}.pilotage .pulse-days{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:12px}.pilotage .pulse-days select{font:12px var(--font);color:var(--ink);background:var(--panel);border:1px solid var(--line);padding:2px 4px}.pilotage .pulse-days small{color:var(--faint)}.pilotage .pulse-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:1px solid var(--line);background:var(--panel)}.pilotage .pulse-tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;padding:14px 16px 10px;border:0;border-left:1px solid var(--line-soft);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.pilotage .pulse-tile:first-child{border-left:0}.pilotage .pulse-tile:hover{background:var(--hover)}.pilotage .pulse-tile.on{background:var(--accent-soft);box-shadow:inset 0 -2px 0 var(--amber)}.pilotage .pulse-label{color:var(--muted);font-size:12px;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.pilotage .pulse-value{font:600 30px/1.1 var(--font);font-variant-numeric:tabular-nums;white-space:nowrap}.pilotage .pulse-sub{color:var(--muted);font-size:12px;line-height:1.3;min-height:2.6em}.pilotage .pulse-curve{width:100%;height:36px;margin-top:6px;overflow:visible}.pilotage .pulse-curve path{fill:none;stroke:var(--amber);stroke-width:1.6;vector-effect:non-scaling-stroke;stroke-linejoin:round}.pilotage .pulse-curve circle{fill:var(--amber)}.pilotage .pulse-curve .pulse-window{fill:var(--accent-soft)}.pilotage .pulse-detail{border:1px solid var(--line);border-top:0;background:var(--panel);padding:14px 16px}.pilotage .pulse-detail h3{font-size:15px;margin-bottom:8px}.pilotage .pulse-detail h3 small{color:var(--muted);font-weight:400}.pilotage .pulse-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 16px;align-items:baseline;padding:6px 0;border-top:1px solid var(--line-soft)}.pilotage .pulse-row .news-project{font-size:13px}.pilotage .pulse-row b{font-variant-numeric:tabular-nums;text-align:right}.pilotage .pulse-row small{color:var(--muted);text-align:right;min-width:8ch}@media(max-width:899px){.pilotage .pulse-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .pulse-tile:nth-child(3){border-left:0}.pilotage .pulse-tile:nth-child(n+3){border-top:1px solid var(--line-soft)}.pilotage .pulse-value{font-size:24px}.pilotage .pulse-tile{padding:12px 12px 8px}.pilotage .pulse-detail .news-project{min-height:44px}}\n/* Shape: the host's radii (Hermes v1), so the page follows the client when it changes. */\n.pilotage .section,.pilotage .op-aspect,.pilotage .next-up,.pilotage .deck,.pilotage .version-banner,.pilotage .strip-home,.pilotage .pulse-tiles,.pilotage .history-panel,.pilotage .comms-dialog{border-radius:var(--r-card)}.pilotage .btn,.pilotage .ask-open,.pilotage .ask-x,.pilotage textarea,.pilotage select,.pilotage input,.pilotage .op-back,.pilotage .pane-back,.pilotage .op-chip,.pilotage .strip,.pilotage .picker-field,.pilotage .picker-toggle,.pilotage .picker-clear,.pilotage .pulse-tile{border-radius:var(--r-control)}.pilotage .strip-home{border-radius:var(--r-card)} /* after .strip: the overview strip is a card */\n.pilotage .flap-digit,.pilotage .op-number,.pilotage .op-ico,.pilotage .card-id,.pilotage .comms-channel,.pilotage .comms-pair,.pilotage .comms-status{border-radius:var(--r-chip)}.pilotage .pane-status,.pilotage .strip-badge{border-radius:var(--r-round)}.pilotage .menu-list,.pilotage .ask-panel,.pilotage .picker-popover{border-radius:var(--r-floating)}.pilotage .next-up button:last-child{border-radius:0 0 var(--r-card) var(--r-card)}.pilotage .history-header{border-radius:var(--r-card) var(--r-card) 0 0}.pilotage .pulse-tiles:has(+ .pulse-detail){border-radius:var(--r-card) var(--r-card) 0 0}.pilotage .pulse-detail{border-radius:0 0 var(--r-card) var(--r-card)}.pilotage .pulse-tile:first-child{border-top-left-radius:var(--r-card);border-bottom-left-radius:var(--r-card)}.pilotage .pulse-tile:last-child{border-top-right-radius:var(--r-card);border-bottom-right-radius:var(--r-card)}.pilotage .pulse-tiles:has(+ .pulse-detail) .pulse-tile{border-bottom-left-radius:0;border-bottom-right-radius:0}@media(max-width:899px){.pilotage .pulse-tile:first-child{border-bottom-left-radius:0}.pilotage .pulse-tile:nth-child(2){border-top-right-radius:var(--r-card)}.pilotage .pulse-tile:nth-child(3){border-bottom-left-radius:var(--r-card)}.pilotage .pulse-tile:last-child{border-top-right-radius:0}.pilotage .pulse-tiles:has(+ .pulse-detail) .pulse-tile:nth-child(3){border-bottom-left-radius:0}}";

  const CSS_COMMS = `
.pilotage .pulse-title{display:inline-flex;align-items:center;gap:6px;min-width:0}.pilotage .metric-error{position:relative;display:inline-flex}.pilotage .metric-error-trigger{display:inline-flex;align-items:center;justify-content:center;border:0;background:transparent;color:var(--red-text);padding:4px;cursor:pointer;border-radius:var(--r-control)}.pilotage .metric-error-trigger .ico{width:16px;height:16px;margin:0}.pilotage .metric-error-popover{position:absolute;z-index:20;top:calc(100% + 6px);left:0;width:min(280px,calc(100vw - 64px));display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px;border:1px solid var(--line);border-radius:var(--r-control);background:var(--raised);color:var(--ink);font-size:13px;box-shadow:var(--shadow)}.pilotage .metric-error-popover span{overflow-wrap:anywhere}
.pilotage .read-failed{display:flex;align-items:center;gap:12px;padding:10px 12px 10px 14px;border:1px solid var(--red);border-left-width:3px;border-radius:var(--r-control);background:var(--panel);color:var(--ink);font-size:14px}
.pilotage .read-failed-text{flex:1;min-width:0}.pilotage .read-failed small{display:block;color:var(--muted);font-size:12px}.pilotage .goal-reading{margin:0;color:var(--muted);font-size:14px}
.pilotage .composer{width:100%;min-width:0;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--raised);padding:5px}
.pilotage .composer-row{display:flex;align-items:flex-end;gap:3px;min-width:0}
.pilotage .composer textarea{flex:1 1 0;min-width:0;width:0;height:36px;min-height:36px;max-height:192px;resize:none;overflow-y:auto;border:0;outline:0;background:transparent;color:var(--ink);padding:8px 3px;line-height:20px}
.pilotage .composer button.composer-btn:not(.card-id){display:grid;place-items:center;flex:none;min-height:36px;height:36px;width:36px;padding:0;border:0;border-radius:var(--r-control);color:var(--ink);background:transparent;cursor:pointer}
.pilotage .composer button.composer-send:not(.card-id){border-radius:var(--r-round);background:var(--primary);color:var(--on-primary)}
.pilotage .composer button.composer-ok:not(.card-id){width:auto;min-width:44px;padding:0 14px;font-weight:600;letter-spacing:.04em}
.pilotage .composer button:disabled{opacity:.45;cursor:default}
.pilotage .composer-images{display:flex;gap:8px;flex-wrap:wrap;padding:4px}
.pilotage .composer-thumb{position:relative;width:56px;height:56px}.pilotage .composer-thumb img{width:100%;height:100%;object-fit:cover;border-radius:var(--r-control)}
.pilotage :is(.composer,.ask-form) button.composer-remove:not(.card-id){position:absolute;top:-4px;right:-4px;min-height:22px;height:22px;width:22px;border:1px solid var(--line-strong);border-radius:var(--r-round);background:var(--raised);color:var(--ink);padding:0;line-height:1}
.pilotage .composer-error{color:var(--red-text);font-size:12px;padding:3px}
/* Project page « Waiting on you here »: the project tag is hidden, so the card number leaves its own line and sits
   at the right of the short « since … » line; the title keeps the full width, down to a phone. */
.pilotage .pane-waiting .ask{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:center}
.pilotage .pane-waiting .ask>*{grid-column:1/-1;order:2}
.pilotage .pane-waiting .ask>.card-top,.pilotage .pane-waiting .ask>.card-top+div{display:contents}
.pilotage .pane-waiting .ask>.card-top+div>*{grid-column:1/-1;order:0}
.pilotage .pane-waiting .ask>.card-top+div>.sub{grid-column:1}
.pilotage .pane-waiting .ask>.card-top>.card-id{grid-column:2;order:1;justify-self:end}
.pilotage .composer textarea::placeholder{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pilotage .deck .composer .menu-list{left:auto;right:0;min-width:150px}
.pilotage .comms-day h3{font-size:18px;margin:18px 0 6px;color:var(--amber)}
.pilotage .comms-row{display:flex;align-items:center;gap:6px;border-top:1px solid var(--line);padding:7px 0;max-width:100%}
.pilotage .comms-time,.pilotage .comms-channel,.pilotage .comms-status,.pilotage .comms-pair{white-space:nowrap;font-size:12px}
.pilotage .comms-channel,.pilotage .comms-pair,.pilotage .comms-status{border:1px solid var(--line);padding:4px}
.pilotage .channel-mark{color:var(--amber);font-weight:700}.pilotage .comms-pair .channel-mark,.pilotage .btn .channel-mark{margin-right:6px}
.pilotage .comms-hook{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-height:40px;text-align:left;border:0;background:transparent;color:inherit}
.pilotage .comms-status.comms-todo{border-color:var(--amber);color:var(--amber)}
.pilotage .comms-toolbar,.pilotage .comms-dialog-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pilotage .comms-toolbar button,.pilotage .comms-dialog button{min-height:40px}
.pilotage .comms-toolbar [aria-pressed=true]{border-color:var(--amber);color:var(--amber)}
.pilotage .comms-overlay{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px}
.pilotage .comms-dialog{background:var(--raised);border:1px solid var(--line-strong);box-shadow:var(--shadow);width:100%;max-width:640px;max-height:90vh;overflow:auto;padding:20px}
.pilotage .comms-dialog header{display:flex;justify-content:space-between;align-items:start;gap:12px}.pilotage .comms-dialog h2{font-size:20px}
.pilotage .comms-dialog img,.pilotage .comms-dialog video{display:block;width:100%;max-height:280px;object-fit:contain;margin:12px 0}
.pilotage .comms-dialog textarea{display:block;width:100%;resize:vertical;color:var(--ink);background:var(--bg);border:1px solid var(--line-strong);padding:10px}
.pilotage .comms-counter.over{color:var(--amber)}
@media(max-width:500px){.pilotage .comms-overlay{padding:0}.pilotage .comms-dialog{width:100%;height:100%;max-height:100vh}}
.pilotage .comms-confirm-overlay{z-index:1001;padding:16px}.pilotage .comms-confirm{max-width:440px;height:auto}.pilotage .comms-confirm h2{font-size:20px;margin-bottom:8px}
.pilotage .comms-confirm-post{display:grid;gap:2px;padding:10px 12px;border-left:2px solid var(--amber);background:var(--panel)}.pilotage .comms-confirm-post small{color:var(--muted);font-size:12px}
.pilotage .comms-confirm .comms-dialog-actions{justify-content:flex-end;margin-top:12px}
.pilotage .comms-project{min-height:40px;max-width:100px;border:0;background:transparent;color:var(--amber);text-align:left;overflow:hidden;text-overflow:ellipsis}
.pilotage .comms-row .btn{min-width:40px;min-height:40px;padding:5px;font-size:12px;white-space:nowrap}
.pilotage .comms-moves{display:flex;gap:2px}.pilotage .comms-sync{color:var(--amber);font-size:12px;flex:none}
/* The request button floats in the corner on every page (3.10.1): the pane keeps room under its last block,
   and on a phone it sits above the pinned Communications footer. */
.pilotage .ask-tools .picker-single{position:relative;flex:1 1 0;min-width:0;max-width:none}
.pilotage .ask-tools .picker-single .picker-field{height:44px}
.pilotage .ask-tools .picker-single .picker-popover{top:auto;bottom:calc(100% + 4px);width:100%;box-sizing:border-box}
.pilotage .ask-tools .picker-choice{display:flex;width:100%;justify-content:flex-start;text-align:left;border:0}
.pilotage .ask-tools .picker-choice[data-chosen=true]{font-weight:600}.pilotage .ask-tools .picker-choice[aria-selected=true]{background:var(--accent-soft);color:var(--ink)}
.pilotage .ask-fab{bottom:calc(80px + env(safe-area-inset-bottom));text-align:right}
.pilotage .ask-panel{text-align:left}
.pilotage .ask-head{gap:8px;margin-bottom:8px}
.pilotage .ask-x{width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:var(--r-control);color:var(--muted);flex:none}
.pilotage .ask-x:hover{background:var(--hover);color:var(--ink)}
.pilotage:has(.ask-fab) .pane{padding-bottom:76px}
@media(max-width:899px){.pilotage:not(.has-selection):has(.rack-foot) .ask-fab{bottom:calc(84px + env(safe-area-inset-bottom))}.pilotage:not(.has-selection):has(.rack-foot) .shell{padding-bottom:148px}}
@media(max-width:899px){.pilotage .comms-row{flex-wrap:wrap}.pilotage .comms-hook{order:1;flex:0 0 100%;white-space:normal;overflow-wrap:anywhere}.pilotage .comms-status,.pilotage .comms-pair,.pilotage .comms-row>.btn,.pilotage .comms-moves,.pilotage .comms-sync{order:2}}
`;

  // 3.3: Communications pinned at the foot of the column; « Nouveau thread » in a project header.
  const CSS_FOOT = `
.pilotage .queue-row-button .queue-unassigned-warning{display:inline-flex;vertical-align:middle;color:var(--amber-text);margin-inline-start:4px}
.pilotage .queue-unassigned-warning .ico{width:16px;height:16px}
.pilotage .ask-project{display:grid;gap:6px;flex:1;min-width:0}
.pilotage .ask-project input,.pilotage .ask-project select{width:100%;min-width:0}
.pilotage .ask-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:16px}
.pilotage .ask-card .card-id:not(.sheet-number-copy){justify-content:flex-start;gap:6px}
.pilotage .ask-card .card-id:not(.sheet-number-copy)>span{position:static;width:auto;height:auto;min-width:0;overflow:visible;clip-path:none}
.pilotage .op-index{display:flex;flex-wrap:wrap;gap:0;border-bottom:1px solid var(--line);margin:14px 0 0}
.pilotage .op-index .op-chip{display:inline-flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:48px;padding:6px 14px;border:0;border-bottom:2px solid transparent;border-radius:var(--r-control);background:transparent;color:var(--muted);text-align:left;white-space:normal}
.pilotage .op-index .op-chip[aria-selected=true]{border-bottom-color:var(--primary);color:var(--ink);background:var(--accent-soft)}
.pilotage .op-index .tab-state{display:inline-flex;align-items:center;gap:4px;font-size:12px}
.pilotage .op-index .op-manque .tab-state{color:var(--red-text)}.pilotage .op-index .op-ok .tab-state{color:var(--ok)}
.pilotage .op-index .op-chip[aria-selected=true] .tab-state{color:var(--ink)}
.pilotage .op-grid .op-aspect{margin-top:0}
@media(max-width:600px){.pilotage .op-index{display:grid;grid-template-columns:1fr 1fr}.pilotage .op-index .op-chip{padding:6px 10px}}
.pilotage .triage-list{border:1px solid var(--line);border-radius:var(--r-card);overflow:hidden}
.pilotage .triage-group>summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;cursor:pointer;color:var(--ink);border-bottom:1px solid var(--line)}
.pilotage .triage-group>summary::-webkit-details-marker{display:none}.pilotage .triage-group>summary:after{content:'›';margin-left:auto;font-size:20px;color:var(--muted)}
.pilotage .triage-count{font:600 12px var(--mono);padding:2px 8px;border-radius:var(--r-chip);border:1px solid var(--line);color:var(--muted)}
.pilotage .triage-toggle{width:100%;min-height:48px;display:flex;align-items:center;gap:12px;padding:8px 14px;border:0;border-bottom:1px solid var(--line-soft);background:var(--panel);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.pilotage .triage-project{color:var(--muted);flex:0 0 170px}.pilotage .triage-title{flex:1;min-width:0}.pilotage .triage-entry .ask{margin:0;padding:12px 14px;border-radius:var(--r-card)}
@media(max-width:600px){.pilotage .triage-toggle{flex-wrap:wrap;gap:2px 10px}.pilotage .triage-project{flex-basis:100%}}
.pilotage .figures-how{margin-top:10px;border-top:1px solid var(--line-soft)}.pilotage .figures-how>summary{min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer;color:var(--muted)}.pilotage .figures-empty{margin:10px 0 0;color:var(--ink)}.pilotage .figures-empty small{display:block;color:var(--muted);font-size:12px;margin-top:4px}
.pilotage .card-id:not(.sheet-number-copy)>span{position:absolute;width:1px;height:1px;min-width:0;overflow:hidden;clip-path:inset(50%)}
.pilotage .card-id:not(.sheet-number-copy){justify-content:center;gap:0}
.pilotage .ask-mobile{display:none}
@media(min-width:600px){.pilotage .rack-foot:not(:has(.strip-foot:not(.ask-mobile))){display:none}}
@media(max-width:599px){
 .pilotage .rack-foot{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}
 .pilotage .rack-foot .ask-mobile{display:flex;justify-content:center;min-width:0;border:1px solid var(--primary)}
 .pilotage .rack-foot .strip-foot{min-width:0}
 .pilotage .ask-open{display:none}
 .pilotage .ask-fab{pointer-events:none;bottom:calc(80px + env(safe-area-inset-bottom))}
 .pilotage .ask-panel{pointer-events:auto}
 .pilotage.has-selection .rack:has(.rack-foot){display:contents}
 .pilotage.has-selection .rack>*:not(.rack-foot){display:none}
 .pilotage.has-selection .rack-foot{position:fixed;left:0;right:0;bottom:0;margin:0;z-index:10}
 .pilotage.has-selection .shell{padding-bottom:100px}
 .pilotage .pulse-tiles .pulse-sub,.pilotage .pulse-tiles svg,.pilotage .pulse-head small{display:none}
 .pilotage .pulse-tile{min-height:60px;padding:8px 12px;justify-content:center}
}
.pilotage .pulse-indicator,.pilotage .pulse-indicator:hover{cursor:default;background:none}
@media(min-width:900px){.pilotage .rack:has(.rack-foot){display:flex;flex-direction:column;padding-bottom:0}.pilotage .rack:has(.rack-foot)>*{flex-shrink:0}}
.pilotage .rack-foot{position:sticky;bottom:0;z-index:2;margin:auto -16px 0;padding:8px 16px 12px;background:var(--bg);border-top:1px solid var(--line-strong)}
.pilotage .rack-groups+.rack-foot{margin-top:auto}
.pilotage .strip-foot{justify-content:flex-start;border-bottom:0;color:var(--ink);font-weight:600}.pilotage .strip-foot .ico{opacity:.85}.pilotage .strip-foot-label{flex:1 1 auto;min-width:0}.pilotage .strip-foot .strip-badge{order:0}
.pilotage .new-thread{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}.pilotage .pane-actions{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}.pilotage .new-card-btn{white-space:nowrap}.pilotage .new-card{margin:0 0 16px;padding:14px;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--raised)}.pilotage .new-card-form{display:grid;gap:8px}.pilotage .new-card input{width:100%;min-height:44px;padding:8px 10px;font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line-strong)}.pilotage .new-card textarea{display:block;width:100%;resize:vertical;padding:8px 10px;font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line-strong)}.pilotage .new-card-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.pilotage .new-card .ok{margin:0 0 10px}.pilotage .goal{margin:0 0 18px;padding:12px 14px;border-left:3px solid var(--amber);background:var(--panel);border-radius:var(--r-chip)}.pilotage .goal h2{display:flex;align-items:center;gap:6px;margin:0 0 4px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .goal h2 .ico{width:12px;height:12px}.pilotage .goal-target{margin:0;font-size:17px;font-weight:600;line-height:1.4;overflow-wrap:anywhere;max-width:850px}.pilotage .goal-none{border-left-color:var(--line-strong)}.pilotage .goal-none .goal-target{color:var(--muted);font-weight:500}.pilotage .goal-vision{margin:6px 0 0;color:var(--muted);font-size:13px;max-width:850px}.pilotage .threads h2{display:flex;align-items:center;gap:6px}.pilotage .thread-list{list-style:none;margin:0;padding:0}.pilotage .thread-list li{border-bottom:1px solid var(--line-soft)}.pilotage .thread-row{display:grid;grid-template-columns:150px minmax(0,1fr);gap:2px 12px;align-items:center;width:100%;padding:8px 6px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;border-radius:var(--r-chip)}.pilotage .thread-row:hover{background:var(--hover)}.pilotage .thread-row time{color:var(--amber);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .thread-row span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(max-width:899px){.pilotage .thread-row{grid-template-columns:1fr}.pilotage .thread-row span{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.pilotage .pane-actions{flex-basis:100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}.pilotage .pane-actions .new-thread{display:contents}.pilotage .pane-actions .btn{justify-content:center;padding-left:8px;padding-right:8px}.pilotage .goal-target{font-size:15px}}.pilotage .new-thread-btn{white-space:nowrap}.pilotage .new-thread-error{flex-basis:100%;color:var(--red-text);font-size:12px}
@media(max-width:899px){.pilotage .rack-foot{order:5;margin:0 -12px;padding:8px 12px calc(10px + env(safe-area-inset-bottom))}.pilotage .rack-groups+.rack-foot{margin-top:0}}
`;
  // 3.6: what changed since the last visit.
  const CSS_VISIT = `
.pilotage .visit-line{margin:3px 0 0;color:var(--muted);font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.pilotage .rack-header .rack-updating{display:inline;white-space:nowrap}
.pilotage .deck-layout[aria-busy=true] .composer button.composer-send:not(.card-id){background:transparent;color:var(--muted)}
.pilotage .rack-header .visit-seen{display:inline;min-height:0;padding:0;border:0;background:none;color:var(--amber);font:inherit;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}
.pilotage .rack-header .visit-seen:hover{color:var(--ink)}
@media(pointer:coarse){.pilotage .rack-header .visit-seen{padding:8px 0}}
.pilotage .strip-name{display:flex;align-items:center;gap:6px;min-width:0}
.pilotage .strip-new{flex:none;padding:0 6px;border:1px solid var(--amber);border-radius:var(--r-round);background:var(--accent-soft);color:var(--amber);font:700 12px/1.4 var(--mono)}
.pilotage .visit-only{display:inline-flex;align-items:center;gap:6px;color:var(--muted);cursor:pointer;white-space:nowrap}.pilotage .visit-only input{margin:0;accent-color:var(--amber)}
.pilotage .visit-nothing{margin:4px 0 10px;padding-left:12px;color:var(--muted);font-size:12px}
@media(max-width:899px){.pilotage .visit-only{min-height:36px}}
`;
  const CSS_HISTORY = `
.pilotage .history-header .history-close{height:36px;min-height:36px;max-height:36px;padding:0 12px}.pilotage .news-section .history-open{margin-top:12px}
.pilotage .usage-definition{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.4;margin-top:6px;color:var(--muted)}
.pilotage .figures-list{margin:18px 0 0}.pilotage .figures-list>div{padding:9px 0;border-top:1px solid var(--line)}.pilotage .figures-list dt{font-weight:700}.pilotage .figures-list dd{margin:2px 0 0}.pilotage .figure-muted,.pilotage .board-source{color:var(--muted)}.pilotage .figures-list small,.pilotage .board-source{display:block;font-size:12px}.pilotage .board-source{overflow-wrap:anywhere;color:var(--ink)}
.pilotage .history-header{flex-wrap:wrap}.pilotage .history-header h2{flex:1 1 auto}.pilotage .history-close,.pilotage .picker-field{height:36px;min-height:36px}.pilotage .picker-field{box-sizing:border-box;align-items:stretch}.pilotage .history-header .picker-field button{min-height:0;height:auto}.pilotage .history-close{display:block}.pilotage .project-picker{position:relative;max-width:48%;flex:0 1 210px}.pilotage .picker-field{display:flex;border:1px solid var(--line-strong);background:var(--bg)}.pilotage .picker-toggle,.pilotage .picker-clear{border:0;background:transparent;color:var(--ink)}.pilotage .picker-toggle{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;padding:0 8px}.pilotage .picker-clear{width:32px;font-size:20px}.pilotage .picker-popover{position:absolute;right:0;top:calc(100% + 4px);width:min(280px,85vw);padding:10px;background:var(--raised);border:1px solid var(--line-strong);box-shadow:var(--shadow);z-index:5}.pilotage .picker-popover input[type=search]{width:100%;padding:6px;color:var(--ink);background:var(--bg);border:1px solid var(--line-strong)}.pilotage .picker-options{max-height:240px;overflow:auto}.pilotage .picker-options label{display:flex;align-items:center;gap:8px;padding:7px}.pilotage .history-date{flex:1 0 100%;display:flex;justify-content:center;align-items:center;gap:12px}.pilotage .history-date .btn{min-height:36px;height:36px}.pilotage .history-date span{text-align:center}

.pilotage .history-overlay{position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.35)}
.pilotage .history-panel{position:fixed;top:0;right:0;bottom:0;width:var(--history-width);background:var(--raised);color:var(--ink);box-shadow:var(--shadow);border-left:1px solid var(--line-strong);display:flex;flex-direction:column;outline:none}
.pilotage .history-header{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:12px;padding:20px;background:var(--raised);border-bottom:1px solid var(--line-strong)}
.pilotage .history-header h2{font-size:24px;flex:1}
.pilotage .history-body{overflow-y:auto;overflow-x:hidden;flex:1;padding:20px}.pilotage .history-body .timeline-line:has(.news-project) .timeline-text{display:block;-webkit-line-clamp:unset;overflow:visible}.pilotage .history-body .timeline-text{white-space:normal;overflow-wrap:anywhere}.pilotage .history-body .timeline-line{height:auto;min-height:40px}
.pilotage .history-resize{position:absolute;top:0;bottom:0;left:-4px;width:8px;cursor:col-resize;z-index:2;touch-action:none}.pilotage .history-resize:hover,.pilotage .history-resize:focus-visible{background:var(--amber);outline:none}
.pilotage .history-back{display:none}
@media(max-width:600px){.pilotage .history-panel{width:100vw}.pilotage .history-resize{display:none}.pilotage .history-back{display:block}.pilotage .history-header{padding:12px;gap:8px}.pilotage .history-header h2{font-size:20px}.pilotage .history-body{padding:14px}}
`;

  const CSS_SEARCH = `
.pilotage .project-logo{display:inline-flex;flex:none;overflow:hidden;border-radius:var(--r-chip);background:var(--panel)}
.pilotage .project-logo img,.pilotage .project-logo svg{width:100%;height:100%;object-fit:contain}
.pilotage .logo-initials{font:bold 12px var(--font);fill:var(--ink);stroke:var(--bg);stroke-width:3px;paint-order:stroke}
.pilotage .strip-text{flex:1}
.pilotage .logo-picker{flex:none}.pilotage .logo-button{position:relative;display:grid;place-items:center;width:44px;height:44px;padding:2px;border:0;background:transparent;color:var(--ink)}
.pilotage .logo-button:focus-visible{outline:2px solid var(--amber);outline-offset:2px}.pilotage .logo-edit{position:absolute;right:0;bottom:0;display:grid;place-items:center;background:var(--bg);border:1px solid var(--line);border-radius:var(--r-chip)}.pilotage .logo-edit .ico{width:12px;height:12px}
.pilotage .logo-picker .menu-list{left:0;right:auto}.pilotage .logo-notice{margin:8px 0;color:var(--ink);white-space:normal}.pilotage .logo-notice button{min-height:44px;text-decoration:underline;border:0;background:none;color:var(--amber);padding:0 6px}

.pilotage .rack-search{display:flex;align-items:center;gap:8px;width:100%;margin-top:12px;padding:0 10px;height:34px;border:1px solid var(--line-strong);border-radius:var(--r-control);background:var(--bg);color:var(--muted);font:inherit;font-size:13px;cursor:pointer;text-align:left}
.pilotage .rack-search span{flex:1;margin:0;color:var(--muted);font-size:13px}
.pilotage .rack-search:hover,.pilotage .rack-search:focus-visible{border-color:var(--amber);color:var(--ink)}
.pilotage kbd{font:inherit;font-size:12px;padding:1px 6px;border:1px solid var(--line-strong);border-radius:var(--r-chip);color:var(--muted);white-space:nowrap}
.pilotage .qs-overlay{align-items:flex-start;padding-top:12vh}
.pilotage .qs-panel{position:relative;right:auto;top:auto;width:min(620px,94vw);padding:0;display:flex;flex-direction:column;max-height:70vh}
.pilotage .qs-field{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line)}
.pilotage .qs-field input[type=search]{flex:1;min-width:0;height:auto;padding:4px 0;border:0;border-radius:0;outline:0;box-shadow:none;background:transparent;color:var(--ink);font:inherit;font-size:16px}
.pilotage .qs-field input[type=search]::-webkit-search-cancel-button{display:none}
.pilotage .qs-list{max-height:none;flex:1;overflow:auto;padding:6px}
.pilotage .qs-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:var(--r-control);cursor:pointer;min-width:0}
.pilotage .qs-row[aria-selected="true"]{background:color-mix(in srgb,var(--amber) 16%,transparent);color:var(--ink)}
.pilotage .qs-text{display:flex;flex-direction:column;min-width:0;flex:1}
.pilotage .qs-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pilotage .qs-text small{color:var(--muted);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pilotage .qs-list .none{padding:10px;margin:0}
.pilotage .qs-keys{margin:0;padding:8px 14px;border-top:1px solid var(--line);color:var(--muted);font-size:12px}
@media(max-width:600px){.pilotage .qs-overlay{padding-top:8px}.pilotage .qs-panel{max-height:calc(100vh - 16px)}.pilotage .qs-keys{display:none}}
`;

  // Last in the cascade: keep every interactive target usable on phones and touch devices.
  const CSS_UNDO = `
.pilotage .reply-toasts{position:fixed;z-index:1050;bottom:24px;left:50%;transform:translateX(-50%);width:min(520px,calc(100vw - 24px));display:flex;flex-direction:column;gap:8px;pointer-events:none}.pilotage .undo-toast{position:relative;width:100%;box-sizing:border-box;background:var(--raised);border:1px solid var(--line-strong);border-radius:var(--r-card);box-shadow:var(--shadow);color:var(--ink);font-size:14px;padding:10px 12px;display:flex;align-items:center;gap:12px;overflow:hidden;pointer-events:auto}.pilotage .sheet-reply .undo-toast{box-shadow:none;outline:none}.pilotage .reply-sent{display:flex;align-items:center;gap:6px}.pilotage .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.pilotage .undo-copy{min-width:0;flex:1}.pilotage .undo-title{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .undo-toast button{min-height:44px;min-width:44px;flex:none}
.pilotage .undo-progress{position:absolute;bottom:0;left:0;right:0;height:2px;background:var(--primary);transform-origin:left;animation:undo-countdown linear forwards}.pilotage .reply-progress-sending{right:auto;width:35%;animation:reply-slide 2.8s ease-in-out infinite!important}
@keyframes undo-countdown{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes reply-slide{from{transform:translateX(-100%)}to{transform:translateX(300%)}}
@media(max-width:760px){.pilotage .reply-toasts{left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));width:auto;transform:none}}
`;
  const CSS_INDICATORS = `
.pilotage .ind-trend{margin-top:28px}.pilotage .ind-trend-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(320px,calc((100% - 12px)/2))),1fr));gap:12px}.pilotage .ind-trend-card{min-width:0;padding:14px;border:1px solid var(--line);border-radius:var(--r-card);background:var(--panel)}.pilotage .ind-trend-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;font-size:12px}.pilotage .ind-trend-head span,.pilotage .ind-trend-card footer{color:var(--muted);font-size:12px}.pilotage .ind-trend-body{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:120px auto;column-gap:8px;margin-top:30px}.pilotage .ind-trend-y{position:relative;min-width:36px;font-size:12px;color:var(--muted);text-align:right}.pilotage .ind-trend-y span{position:absolute;right:0;transform:translateY(-50%);white-space:nowrap}.pilotage .ind-trend-plot{position:relative;min-width:0;touch-action:pan-y}.pilotage .ind-trend-plot:focus-visible{outline:2px solid var(--amber);outline-offset:4px}.pilotage .ind-trend-plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.pilotage .ind-trend-hole{position:absolute;inset-block:0;background:repeating-linear-gradient(135deg,transparent 0 5px,var(--line-soft) 5px 6px)}.pilotage .ind-trend-gridline{stroke:var(--line-soft);stroke-width:1}.pilotage .ind-trend-line{fill:none;stroke:var(--amber);stroke-width:2}.pilotage .ind-trend-dot{stroke:var(--amber);stroke-width:6;stroke-linecap:round}.pilotage .ind-trend-bar{stroke:var(--amber)}.pilotage .ind-trend-goal,.pilotage .ind-trend-guide{stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4}.pilotage .ind-trend-x{grid-column:2;position:relative;height:16px;margin-top:8px;color:var(--muted);font-size:12px}.pilotage .ind-trend-x span{position:absolute;white-space:nowrap}.pilotage .ind-trend-card footer{display:flex;align-items:center;gap:6px;margin-top:10px}.pilotage .ind-trend-swatch{display:inline-block;width:20px;border-top:1px dashed var(--muted)}
.pilotage .ind-table th:first-child{width:32%}.pilotage .ind-panel .figures-how ul{margin:8px 0 0;padding-left:18px;display:grid;gap:6px}.pilotage .ind-badge{display:inline-block;padding:3px 7px;border-radius:var(--r-chip);background:var(--raised);color:var(--red-text);font-size:12px}.pilotage .ind-missed{color:var(--red-text)}.pilotage .ind-rack{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pilotage .ind-view{min-width:0;padding:24px}.pilotage .ind-header{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.pilotage .ind-header label{display:flex;align-items:center;gap:6px}.pilotage .ind-header small{color:var(--muted)}.pilotage .ind-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:20px 0}.pilotage .ind-tabs [aria-selected=true]{border-color:var(--amber);color:var(--ink)}.pilotage .ind-panel{display:grid;gap:24px;min-width:0}.pilotage .ind-figures{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}.pilotage .ind-figure{display:flex;flex-direction:column;min-height:200px;gap:6px;padding:14px;border:1px solid var(--line);border-radius:var(--r-card);min-width:0}.pilotage .ind-figure strong{font-size:24px;font-variant-numeric:tabular-nums}.pilotage .ind-figure small{color:var(--muted)}.pilotage .ind-figure small.ind-missed{color:var(--red-text)}
.pilotage .ind-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:13px}.pilotage .ind-table th,.pilotage .ind-table td{padding:10px 6px;border-bottom:1px solid var(--line);text-align:left;overflow-wrap:anywhere;vertical-align:top}.pilotage .ind-table th{color:var(--muted)}.pilotage .ind-table .ind-num{text-align:right;font-variant-numeric:tabular-nums}.pilotage .ind-panel h2{font-size:16px}.pilotage .ind-panel .figures-how{padding:12px;border:1px solid var(--line);border-radius:var(--r-control)}
.pilotage .ind-rack-label{display:inline-flex;align-items:center;gap:8px;min-width:0}.pilotage .ind-rack-label .ico,.pilotage .ind-badge .ico{flex:none;margin:0}
.pilotage .ind-table .news-project{white-space:normal;text-align:inherit}.pilotage .ind-more{margin-top:12px}
@media(max-width:599px){.pilotage .ind-range>*{order:1}.pilotage .ind-range>:first-child{order:0}.pilotage .ind-range .ind-undo{order:0}.pilotage .ind-trend-head{flex-direction:column;gap:2px}.pilotage .ind-band .ind-band-tiles,.pilotage .ind-band .eyebrow{display:none}.pilotage .ind-band .pulse-head{display:block}.pilotage .ind-view{padding:0}.pilotage .ind-figures{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .ind-table,.pilotage .ind-table tbody,.pilotage .ind-table tr,.pilotage .ind-table td{display:block;width:100%;box-sizing:border-box}.pilotage .ind-table thead{display:none}.pilotage .ind-table tr{border:1px solid var(--line);border-radius:var(--r-card);margin-bottom:10px;padding:8px}.pilotage .ind-table td,.pilotage .ind-table td.ind-num{display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:right;border:0}.pilotage .ind-table td:before{content:attr(data-label);color:var(--muted);text-align:left}.pilotage .ind-table td>*{min-width:0}}
.pilotage .card-title-with-models{display:block;min-width:0}.pilotage .card-models{display:block;min-height:16px;line-height:16px;font-size:12px;color:var(--muted);white-space:normal;overflow-wrap:anywhere}.pilotage .card-models-skeleton{display:inline-block;width:90px;height:10px;border-radius:4px;background:var(--line);vertical-align:middle}.pilotage .timeline-line,.pilotage .card-line{align-items:start}.pilotage .timeline-line:has(.news-project) .timeline-text{display:block;overflow:visible}.pilotage .timeline-line:has(.news-project) .card-title-with-models>:first-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pilotage .history-body .timeline-line:has(.news-project) .card-title-with-models>:first-child{-webkit-line-clamp:unset}.pilotage .sheet-model-runs{margin-top:5px}.pilotage .sheet-model-run{margin-top:5px;overflow-wrap:anywhere}
.pilotage .ind-tabs .op-chip{flex-direction:row;align-items:center;gap:6px;white-space:nowrap}.pilotage .ind-badge{display:inline-flex;align-items:center}.pilotage .ind-trend-hover,.pilotage .ind-trend-brush{position:absolute;top:0;bottom:0;pointer-events:none;background:color-mix(in srgb,var(--amber) 22%,transparent)}.pilotage .ind-trend-brush{border-inline:2px solid var(--amber)}.pilotage .ind-trend-wait{position:absolute;inset:25% 15%;z-index:3;pointer-events:none}.pilotage .ind-trend-card{position:relative}.pilotage .ind-trend-dim{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--panel) 60%,transparent);pointer-events:none;z-index:1}.pilotage .ind-trend-dot.ind-trend-on{stroke-width:10px}.pilotage .ind-trend-bar.ind-trend-on{opacity:1;stroke:color-mix(in srgb,var(--amber) 65%,var(--ink))}.pilotage .ind-trend-tag{position:absolute;bottom:calc(100% + 4px);z-index:2;max-width:100%;white-space:nowrap;font-size:12px;color:var(--ink);background:var(--panel);padding:3px 6px;border-radius:var(--r-chip);pointer-events:none}
`;
  const CSS_TOUCH = `
@media (pointer:coarse),(max-width:760px){
.pilotage :is(button,a[href],select,input,textarea,[role=button],summary,[tabindex="0"]){min-height:44px !important;min-width:44px !important}
.pilotage :is(button.card-open,a.inline-link){display:inline-flex;align-items:center}
.pilotage :is(.composer,.ask-form) button.composer-remove:not(.card-id){top:-14px;right:-14px;width:44px;border:0;background:radial-gradient(circle,var(--raised) 10px,var(--line-strong) 11px,transparent 12px)}
}
`;

export default {
  id: 'pilotage',
  name: 'Pilotage',
  get description() { return t('pluginDescription'); },
  register(ctx) {
    rest = ctx.rest;
    os = ctx.os || null;
    storage = ctx.storage;
    onEvent = ctx.onEvent || null;
    draftSweep();
    const style = document.createElement('style');
    style.dataset.plugin = 'pilotage';
    style.textContent = CSS + CSS_COMMS + CSS_HISTORY + CSS_FOOT + CSS_VISIT + CSS_SEARCH + CSS_UNDO + CSS_INDICATORS + `
.pilotage-scroll,.pilotage-scroll *{-webkit-user-select:text;user-select:text}
.pilotage-scroll :is(button,[role=button],summary,select,svg){-webkit-user-select:none;user-select:none}
html[data-pilotage-resizing] .pilotage-scroll *{-webkit-user-select:none;user-select:none}
.pilotage-scroll:has(.comms-overlay,.history-overlay) *:not(:is(.comms-overlay,.history-overlay) *){-webkit-user-select:none;user-select:none}
.pilotage .card-open{display:inline;min-height:0;padding:0;margin:0;border:0;background:none;color:inherit;font:inherit;text-align:inherit;line-height:inherit;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line-strong);text-underline-offset:3px;overflow-wrap:anywhere}
.pilotage button.card-open{min-height:0}.pilotage .card-open:hover,.pilotage .card-open:focus-visible{text-decoration-color:currentColor;color:var(--ink)}\n.pilotage .inline-link{color:var(--amber);text-decoration:underline;text-decoration-color:currentColor;text-underline-offset:3px;overflow-wrap:anywhere;cursor:pointer}\n.pilotage .inline-link:hover{text-decoration-thickness:2px}
.pilotage .card-sheet{width:min(62rem,94vw);max-width:none;max-height:min(84vh,54rem);padding:0;overflow:hidden;display:flex;flex-direction:column}
.pilotage .card-sheet .sheet-head{flex:none;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:16px 20px 12px;background:var(--raised)}
.pilotage .sheet-head-row{display:flex;align-items:center;gap:8px}.pilotage .sheet-spacer{flex:1}.pilotage .sheet-head h2{margin:0;font-size:18px;line-height:1.35;overflow-wrap:anywhere}
.pilotage .card-sheet .sheet-id{font-size:12px;border:1px solid var(--line);border-radius:var(--r-chip);padding:0 4px;min-height:28px;color:var(--muted);cursor:copy}.pilotage .card-sheet .sheet-id .ico{width:12px;height:12px}.pilotage .sheet-att-actions{display:flex;flex-wrap:wrap;gap:8px}.pilotage .sheet-att-actions .btn{white-space:nowrap}.pilotage .card-sheet .sheet-id:hover{color:var(--amber);border-color:var(--amber)}.pilotage .card-sheet .sheet-id.copied{color:var(--ok)}
.pilotage .ico.st-running{color:var(--amber)}.pilotage .ico.st-blocked{color:var(--red-text)}.pilotage .ico.st-done{color:var(--ok)}.pilotage .ico.st-ready{color:var(--ui-blue,var(--muted))}.pilotage .ico.st-review{color:var(--ui-yellow,var(--amber))}.pilotage .ico.st-scheduled{color:var(--ui-purple,var(--muted))}.pilotage .ico.st-triage,.pilotage .ico.st-todo{color:var(--muted)}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;min-height:36px;padding:0;border:0;background:none;color:var(--muted);border-radius:var(--r-control)}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn:hover{background:var(--hover);color:var(--ink)}
.pilotage .sheet-aside .menu>button{width:100%;justify-content:flex-start;text-align:left}.pilotage .sheet-ws{display:flex;align-items:flex-start;gap:6px}.pilotage .sheet-ws>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:4px}.pilotage .sheet-ws-path{font-size:12px;line-height:1.4;color:var(--muted);overflow-wrap:anywhere}.pilotage .sheet-aside .sheet-meta-value{font-size:13px}
.pilotage .card-sheet .sheet-close{flex:none;height:36px;min-height:36px;width:36px;padding:0;display:inline-flex;align-items:center;justify-content:center}.pilotage .sheet-id,.pilotage .sheet-mono{font-family:var(--mono)}
.pilotage .pulse-value:has(.sk){width:100%}.pilotage .rack-updating{display:inline-block;width:44px}.pilotage .ind-header{position:relative}.pilotage .ind-computed{min-width:110px}.pilotage .ind-refresh{position:absolute;inset:auto 0 -1px}.pilotage .ind-refresh .sk{height:3px;margin:0}.pilotage .threads-loading .sk.thread-row{height:36px}.pilotage .sheet-error{margin:0;padding:8px 20px;color:var(--red-text)}.pilotage .sheet-loading{padding:20px}
.pilotage .sheet-columns{display:flex;min-height:0;flex:1;overflow:hidden}.pilotage .sheet-main{min-width:0;flex:1;overflow-y:auto;padding:8px 20px 20px;display:flex;flex-direction:column;gap:20px}.pilotage .sheet-aside{width:16rem;flex:none;min-width:0;overflow-y:auto;border-left:1px solid var(--line);padding:8px 16px 20px;display:flex;flex-direction:column;gap:16px}
.pilotage .sheet-meta-label,.pilotage .sheet-part h3{margin:0;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.pilotage .sheet-meta-value{margin-top:4px;overflow-wrap:anywhere}.pilotage .sheet-part-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.pilotage .sheet-body{line-height:1.55}.pilotage .sheet-edit{display:grid;gap:8px}.pilotage .sheet-edit textarea{width:100%;resize:vertical}.pilotage .sheet-edit>div{display:flex;gap:8px}
.pilotage .sheet-diagnostic{padding:10px 12px;border:1px solid var(--line-strong);border-radius:var(--r-control)}.pilotage .sheet-comments{list-style:none;margin:0;padding:0;display:grid;gap:12px}.pilotage .sheet-who{display:flex;gap:8px;align-items:baseline}.pilotage .sheet-who small{color:var(--muted)}.pilotage .sheet-badge{padding:1px 6px;font-size:12px}.pilotage .sheet-links{display:grid;gap:4px}.pilotage .card-sheet .sheet-link{display:flex;align-items:flex-start;justify-content:flex-start;gap:6px;width:100%;margin:0;text-align:left;white-space:normal;line-height:1.35}.pilotage .card-sheet .sheet-link .ico.st{margin:2px 0 0;display:inline-block}.pilotage .card-sheet .sheet-link>span{min-width:0;overflow-wrap:anywhere}.pilotage .card-sheet .sheet-head-row .menu>button>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;-webkit-user-select:none;user-select:none}.pilotage .card-sheet .sheet-head-row .menu>button .ico.st{display:inline-block;margin:0}.pilotage .card-sheet .sheet-head-row .menu-list{left:0;right:auto;display:grid;gap:2px}.pilotage .card-sheet .sheet-head-row .menu:last-of-type .menu-list{left:auto;right:0}.pilotage .card-sheet .menu-list .btn{display:flex;align-items:center;justify-content:flex-start;gap:8px;width:100%;text-align:left;-webkit-user-select:none;user-select:none}.pilotage .card-sheet .menu-list .btn .ico.st{display:inline-block;margin:0}.pilotage .card-sheet .menu-list .btn.on{background:var(--accent-soft);color:var(--ink);border-color:transparent}.pilotage .card-sheet .sheet-head-row .sheet-close{border:0;background:none;color:var(--muted);border-radius:var(--r-control)}.pilotage .card-sheet .sheet-head-row .sheet-close:hover{background:var(--hover);color:var(--ink)}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn .ico circle{fill:currentColor}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn .ico,.pilotage .card-sheet .sheet-head-row .sheet-close .ico{display:block;width:20px;height:20px;margin:0}
.pilotage .sheet-atts{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:12px}.pilotage .sheet-att{min-width:0;display:grid;gap:4px}.pilotage .sheet-att small{color:var(--muted)}.pilotage .sheet-thumb{display:block;width:100%;aspect-ratio:4/3;min-height:0;padding:0;border:1px solid var(--line);border-radius:var(--r-control);overflow:hidden;background:var(--panel);cursor:zoom-in}.pilotage button.sheet-thumb{min-height:0}.pilotage .sheet-thumb img{display:block;width:100%;height:100%;object-fit:cover}.pilotage .sheet-att-meta{display:flex;align-items:center;gap:6px;min-width:0}.pilotage .sheet-att-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.pilotage button.sheet-att-get{flex:none;height:32px;min-height:32px;width:32px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.pilotage .sheet-zoom{position:fixed;inset:0;z-index:1100;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:56px 16px 16px;cursor:zoom-out}.pilotage .sheet-zoom img{max-width:100%;max-height:100%;object-fit:contain}.pilotage .sheet-zoom .sheet-close{position:absolute;top:12px;right:12px}
@media(max-width:720px){.pilotage .card-sheet{width:100vw;max-width:none;height:100dvh;max-height:none;border:0;border-radius:0}.pilotage .sheet-columns{display:block;overflow-y:auto}.pilotage .sheet-main,.pilotage .sheet-aside{width:auto;overflow:visible;padding:16px}.pilotage .sheet-aside{border-left:0;border-top:1px solid var(--line)}}
.pilotage .queue-section{min-width:0}.pilotage .queue-section h3{margin:18px 0 8px}.pilotage .queue-row{min-width:0;border-top:1px solid var(--line);padding:10px 0}.pilotage .queue-row-button{display:flex;gap:10px;width:100%;text-align:left;background:none;border:0;color:inherit;cursor:pointer}.pilotage .queue-row-button span{min-width:0}.pilotage .queue-row-button b,.pilotage .queue-row-button small{display:block;overflow-wrap:anywhere}.pilotage .queue-command{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0 0 28px}.pilotage .queue-command code{min-width:0;flex:1 1 100%;overflow-wrap:anywhere}.pilotage .queue-chip{display:inline-flex;align-items:center;padding:6px 10px;border:1px solid var(--line);border-radius:var(--r-chip)}.pilotage .queue-sheet{border-radius:var(--r-card);overflow-wrap:anywhere}.pilotage .queue-status{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pilotage .queue-status>*{margin:0}.pilotage .queue-pre{white-space:pre-wrap;overflow-wrap:anywhere}

.pilotage .overview .pulse-tiles{grid-template-columns:repeat(8,minmax(0,1fr));gap:0}.pilotage .overview .pulse-tile{min-height:0;padding:8px;gap:3px}.pilotage .overview .pulse-sub{display:none}.pilotage .overview .pulse-label{min-height:30px;font-size:12px}.pilotage .overview .pulse-value{font-size:18px}.pilotage .overview .pulse-curve{height:20px}.pilotage .overview .pulse-head{display:flex;align-items:center;gap:8px}.pilotage .overview .compact-autonomy{margin-left:auto}.pilotage .overview .section{margin-top:12px}.pilotage .overview .queue-section{padding:10px 14px}.pilotage .queue-details summary{cursor:pointer;color:var(--muted)}
.pilotage .overview .deck{height:230px}.pilotage .overview .deck-body{padding:10px 16px 4px}.pilotage .overview .deck .q{font-size:20px;margin:4px 0}.pilotage .overview .deck-ask>.acts{padding:4px 16px}.pilotage .overview .deck-nav{padding:4px 16px}.pilotage .overview .pulse-label{white-space:normal;line-height:1.2}.pilotage .overview .pulse{margin-bottom:0}
@media(min-width:900px){.pilotage .overview .deck{height:260px}}
.pilotage .overview .deck-layout{margin-top:12px}.pilotage .overview .deck-layout .deck-section{margin:0}.pilotage .next-up{height:0;min-height:100%}.pilotage .next-up-list{display:flex;flex-direction:column;overflow:auto;min-height:0;position:relative}.pilotage .next-up button{flex:0 0 auto;min-height:44px;align-content:start;cursor:pointer}.pilotage .next-up button[aria-current=true]{background:var(--accent-soft);box-shadow:inset 4px 0 var(--amber)}
@media(max-width:899px){.pilotage .overview .deck{height:390px}.pilotage .overview .pulse-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .overview .pulse-tile{min-height:44px}.pilotage .overview .pulse-label{min-height:0}.pilotage .overview .compact-autonomy{display:none}}
@media(max-width:720px){.pilotage .comms-overlay:has(.card-sheet){padding:0}.pilotage .comms-dialog.card-sheet{width:100%;height:100dvh;max-height:none;border:0;border-radius:0}}
.pilotage .card-sheet .sheet-id{align-self:stretch;min-height:36px;height:auto;padding:0 10px;color:var(--ink)}.pilotage .sheet-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;min-height:36px;padding:0;border:0;border-radius:var(--r-control);background:none;color:var(--muted);cursor:pointer}.pilotage .sheet-icon:hover{background:var(--hover);color:var(--ink)}.pilotage .sheet-icon:disabled{opacity:.45;cursor:default}.pilotage .sheet-icon .ico{display:block;width:18px;height:18px;margin:0}.pilotage .sheet-part-title{display:flex;align-items:center;gap:4px}.pilotage .sheet-part-title .sheet-icon{margin:-8px 0}
.pilotage .sheet-main{gap:0;padding-top:4px}.pilotage .sheet-main>*+*{margin-top:28px}.pilotage .sheet-part-head{margin-bottom:14px}
.pilotage .rich-body{display:grid;gap:14px;font-size:14px;line-height:1.6;color:var(--ink);overflow-wrap:anywhere}.pilotage .rich-field{display:grid;gap:8px}.pilotage .rich-field+.rich-field{padding-top:14px;border-top:1px solid var(--line-soft)}.pilotage .rich-label{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--amber-text)}.pilotage .rich-body p,.pilotage .rich-body h4,.pilotage .rich-body blockquote,.pilotage .rich-body ol,.pilotage .rich-body ul{margin:0}.pilotage .rich-body h4{font-size:14px;font-weight:600}.pilotage .rich-body ol,.pilotage .rich-body ul{display:grid;gap:6px;padding-left:22px}.pilotage .rich-body li::marker{color:var(--muted)}.pilotage .rich-body blockquote{padding:2px 0 2px 12px;border-left:2px solid var(--line-strong)}.pilotage .rich-body code{font-family:var(--mono);font-size:12px;padding:1px 4px;border-radius:var(--r-chip);background:var(--panel)}.pilotage .sheet-comments{gap:20px}.pilotage .sheet-comments>li{display:grid;gap:6px}.pilotage .sheet-comments .rich-body{font-size:13px}.pilotage .sheet-reply{margin-top:28px}
.pilotage .sheet-update{padding:18px;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--panel)}.pilotage .sheet-update-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}.pilotage .sheet-update-head strong{font-size:16px}.pilotage .sheet-update-byline{display:inline-block;margin-left:10px;font-size:12px;color:var(--muted)}.pilotage .sheet-update-state{font-size:12px;font-weight:600;color:var(--ink);background:var(--accent-soft);border:1px solid var(--line);border-radius:var(--r-chip);padding:4px 8px}.pilotage .sheet-update .sheet-update-body{font-size:15px}.pilotage .sheet-update-reply{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:12px}.pilotage .sheet-update .sheet-reply{margin-top:18px}
.pilotage .sheet-main>.sheet-update+.sheet-fold{margin-top:12px}.pilotage .sheet-main>.sheet-fold+.sheet-fold{margin-top:0}.pilotage .sheet-main>.sheet-fold{border-bottom:1px solid var(--line)}.pilotage .sheet-fold-heading{display:flex;align-items:center;gap:4px}.pilotage .sheet-fold-heading h3{flex:1;min-width:0;margin:0}.pilotage .sheet-fold h3 .sheet-fold-button{width:100%;display:flex;align-items:center;gap:12px;text-align:left;min-height:52px;padding:12px 4px;background:none;border:0;color:var(--ink);font:inherit;cursor:pointer}.pilotage .sheet-fold-button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.pilotage .sheet-fold-chevron{display:flex;color:var(--muted)}.pilotage .sheet-fold-chevron.closed{transform:rotate(-90deg)}.pilotage .sheet-fold-text{min-width:0;display:grid;gap:4px}.pilotage .sheet-fold-text strong{font-size:14px}.pilotage .sheet-fold-preview{font-size:12px;font-weight:400;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pilotage .sheet-fold-content{padding:8px 0 18px}.pilotage .sheet-fold-content[hidden]{display:none}.pilotage .sheet-fold-edit{display:flex;justify-content:flex-end;margin-bottom:8px}.pilotage .sheet-fold .sheet-comments{gap:0}.pilotage .sheet-fold .sheet-comments>li{padding:16px 0}.pilotage .sheet-fold .sheet-comments>li:first-child{padding-top:0}.pilotage .sheet-fold .sheet-comments>li+li{border-top:1px solid var(--line-soft)}
.pilotage .sheet-zoom{cursor:default;padding:0;flex-direction:column}.pilotage .sheet-zoom-stage{flex:1;width:100%;min-height:0;display:flex;align-items:center;justify-content:center;padding:56px 16px 72px;overflow:hidden;touch-action:none}.pilotage .sheet-zoom-stage img{max-width:100%;max-height:100%;object-fit:contain;transform-origin:center;cursor:zoom-in;user-select:none;-webkit-user-select:none}.pilotage .sheet-zoom-stage.zoomed img{cursor:grab}.pilotage .sheet-zoom-tools{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;padding:4px;border:1px solid var(--line-strong);border-radius:var(--r-floating);background:var(--raised);box-shadow:var(--shadow)}.pilotage .sheet-zoom-tools .sheet-icon{width:44px;height:44px;min-height:44px;color:var(--ink)}.pilotage .sheet-zoom-tools .sheet-icon:nth-child(2){width:auto;min-width:64px;padding:0 8px;font:600 12px var(--mono)}.pilotage .sheet-zoom>.sheet-close{position:absolute;top:12px;right:12px;width:44px;height:44px;color:var(--ink)}
@media(pointer:coarse),(max-width:899px){.pilotage .sheet-icon,.pilotage .card-sheet .sheet-id{min-height:44px}.pilotage .sheet-icon{height:44px}.pilotage .sheet-icon{width:44px}.pilotage .sheet-part-title .sheet-icon{margin:-12px 0}}
.pilotage .ind-range{display:flex;align-items:center;gap:8px;flex:1 0 100%;flex-wrap:wrap;min-width:0}.pilotage .ind-range input,.pilotage .ind-range button{min-height:44px;max-width:100%;padding:6px 9px;border:1px solid var(--line);border-radius:var(--r-control);background:var(--panel);color:var(--ink);font:inherit}.pilotage .ind-range button{cursor:pointer}.pilotage .ind-range button:hover{background:var(--hover)}
.pilotage .house-head{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}.pilotage .house-head h2{margin:0 6px 0 0}.pilotage .house-head>p{margin:0;flex:1 1 200px;min-width:0;color:var(--muted)}.pilotage .house-note{margin:4px 0 0;color:var(--muted);font-size:13px}.pilotage .house-head>.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;margin:0;padding:0 12px;white-space:nowrap}.pilotage .house-head>.btn .ico{flex:none;width:16px;height:16px;margin:0}
.pilotage .slots-open{font-weight:600}.pilotage .slots-open.blocked{border-color:var(--amber)}.pilotage .slots-panel{position:absolute;right:0;top:calc(100% + 6px);z-index:20;display:flex;flex-direction:column;box-sizing:border-box;width:430px;max-width:100%;max-height:min(620px,76vh);overflow:auto;overscroll-behavior:contain;border:1px solid var(--line-strong);border-radius:var(--r-floating);background:var(--raised);box-shadow:var(--shadow);font-size:14px}.pilotage .slots-panel small{display:block;color:var(--muted);font-size:13px;line-height:1.4}.pilotage .slots-top{display:flex;align-items:center;justify-content:space-between;padding:6px 6px 0 16px}.pilotage .slots-top h3{margin:0;font-size:15px}.pilotage .slots-close{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:var(--r-control);background:none;color:var(--muted);cursor:pointer}.pilotage .slots-close:hover{background:var(--hover);color:var(--ink)}.pilotage .slots-close .ico{margin:0}
.pilotage .slots-modes{display:grid;padding:4px 6px 8px}.pilotage .slots-mode{display:flex;align-items:flex-start;gap:12px;width:100%;min-height:56px;padding:9px 10px;border:0;border-radius:var(--r-control);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.pilotage .slots-mode:hover:not([aria-disabled=true]){background:var(--hover)}.pilotage .slots-mode[aria-disabled=true]{color:var(--muted);cursor:not-allowed}.pilotage .slots-mode b{display:block;font-weight:600}.pilotage .slots-mode i{flex:none;box-sizing:border-box;width:18px;height:18px;margin-top:1px;border:2px solid var(--muted);border-radius:var(--r-round)}.pilotage .slots-mode[aria-checked=true] i{border:6px solid var(--primary);background:var(--on-primary)}.pilotage .slots-mode[aria-disabled=true] i{border-style:dashed}.pilotage .slots-under{display:grid;gap:12px;padding:2px 10px 12px 40px}
.pilotage .slots-field{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.pilotage .slots-field label{flex:1 1 130px}.pilotage .slots-bounds{display:flex;flex-wrap:wrap;gap:12px 20px}.pilotage .slots-bounds .slots-field{display:grid;justify-items:start}.pilotage .slots-unit{width:26px;color:var(--muted)}.pilotage .slots-step{display:inline-flex;flex:none;border:1px solid var(--line-strong);border-radius:var(--r-control);overflow:hidden}.pilotage .slots-step button,.pilotage .slots-step input{box-sizing:border-box;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:0;background:none;color:var(--ink);font:600 16px var(--mono);text-align:center;cursor:pointer}.pilotage .slots-step input{width:56px;border-inline:1px solid var(--line-strong);cursor:text}.pilotage .slots-step :focus-visible,.pilotage .slots-mode:focus-visible{outline-offset:-2px}.pilotage .slots-step button:hover:not(:disabled){background:var(--hover)}.pilotage .slots-step button:disabled{color:var(--muted);cursor:default}.pilotage .slots-step input[aria-invalid]{box-shadow:inset 0 0 0 2px var(--red-text)}.pilotage p.slots-error{flex:1 0 100%;margin:0;font-size:13px}.pilotage .slots-error{color:var(--red-text)}
.pilotage .slots-reading{margin:0}.pilotage .slots-rules{border-top:1px solid var(--line)}.pilotage .slots-rules summary{display:flex;align-items:flex-start;gap:8px;min-height:44px;padding:10px 0;cursor:pointer}.pilotage .slots-rules fieldset{display:grid;gap:8px;min-width:0;margin:0 0 16px;padding:0;border:0}.pilotage .slots-rules legend{padding:0;margin-bottom:8px;font-weight:600}.pilotage .slots-rules p{margin:0}
.pilotage .slots-foot{position:sticky;bottom:0;z-index:1;display:flex;align-items:center;gap:12px;min-height:60px;box-sizing:border-box;margin-top:auto;padding:8px 10px 8px 16px;border-top:1px solid var(--line);background:var(--raised);font-size:13px}.pilotage .slots-foot .btn{flex:none;min-height:44px}
.pilotage .slots-restart fieldset{margin:0;padding:0;border:0}.pilotage .slots-restart legend{padding:0;font-weight:600}.pilotage .slots-restart label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}.pilotage .slots-restart label input{flex:none;width:18px !important;height:18px;min-width:0 !important;min-height:0 !important;margin:0;accent-color:var(--primary)}.pilotage .slots-restart .btn{min-height:44px}
.pilotage .slots-actions{display:flex;flex-wrap:wrap;gap:8px}.pilotage .slots-actions .btn{min-height:44px}.pilotage .slots-block{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;margin:12px 0;padding:12px 14px;border:1px solid var(--amber);border-radius:var(--r-control)}.pilotage .slots-block.failed{border-color:var(--red-text)}.pilotage .slots-block>div:first-child{flex:1 1 280px;min-width:0}.pilotage .slots-block p{margin:2px 0 0}.pilotage .slots-note{margin:8px 0 0;font-size:13px;color:var(--red-text)}.pilotage .slots-undo{min-height:44px;border:0;background:none;padding:0 4px;color:var(--ink);text-decoration:underline;cursor:pointer;font:inherit}
@media(max-width:600px){.pilotage .queue-section .house-head{display:flex}.pilotage .queue-section>.house-head h2,.pilotage .queue-section>.house-head>p{flex:1 0 100%;margin:0}.pilotage .queue-section>.house-head{gap:6px}.pilotage .queue-section>.house-head>.slots-open{flex:1 1 auto}.pilotage .queue-section>.house-head>.btn{min-width:0;gap:6px;padding:0 8px;font-size:14px}.pilotage .queue-section>.house-head>.house-size{width:44px;padding:0}.pilotage .queue-section>.house-head>.house-size span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.pilotage .slots-layer{position:fixed;inset:0;z-index:950;background:rgba(0,0,0,.65)}.pilotage .slots-panel{position:absolute;inset:auto 0 0;width:100%;max-height:85dvh;border-width:1px 0 0;border-radius:var(--r-floating) var(--r-floating) 0 0}.pilotage .slots-rules{margin-left:-24px}.pilotage .slots-foot{padding-bottom:calc(8px + env(safe-area-inset-bottom))}}
.pilotage .house .plan-desk.off .desk-top,.pilotage .house .plan-desk.off .desk-side{fill:color-mix(in srgb,var(--ink) 9%,var(--bg))}.pilotage .house .plan-desk.off .desk-top{stroke:color-mix(in srgb,var(--ink) 26%,var(--bg));stroke-width:1}.pilotage .house .plan-desk.off .desk-screen{fill:var(--bg);stroke:color-mix(in srgb,var(--ink) 34%,var(--bg))}.pilotage .desk-cross{stroke:color-mix(in srgb,var(--ink) 34%,var(--bg));stroke-width:1;fill:none}.pilotage .bot-closes{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);width:max-content;max-width:88px;padding:0 4px;background:var(--bg);border:1px dashed var(--amber);border-radius:var(--r-chip);color:var(--ink);font-size:12px;line-height:14px;text-align:center}.pilotage .forge-off{position:absolute;z-index:1;width:6.6%;height:3.4%;transform:translate(-50%,-62%);box-sizing:border-box;border:2px solid color-mix(in srgb,white 34%,black);border-radius:50%;background:linear-gradient(to top right,transparent 45%,color-mix(in srgb,white 34%,black) 46% 54%,transparent 55%),color-mix(in srgb,black 82%,transparent)}.pilotage .forge-stage button.forge-bot.closes{outline:1px dashed var(--amber);outline-offset:-1px}
.pilotage .line-view{min-width:0;margin:10px 0 8px}.pilotage .queue-slots{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,36px);width:100%;min-width:0}.pilotage .queue-slot{display:flex;align-items:center;justify-content:center;min-width:0;width:100%;height:44px;padding:0;border:0;background:transparent;container-type:inline-size}.pilotage .line-view .queue-slots button.queue-slot{min-width:0 !important;cursor:pointer}.pilotage .queue-box{display:block;box-sizing:border-box;width:100%;max-width:36px;aspect-ratio:1;border:1px dashed var(--line-strong);border-radius:var(--r-chip);overflow:hidden}.pilotage .queue-slot.busy .queue-box{border-style:solid}.pilotage .queue-slot.closes .queue-box{border:1px dashed var(--amber)}.pilotage .queue-slot.off .queue-box{border:1px solid var(--line);background:repeating-linear-gradient(45deg,transparent 0 3px,var(--line-strong) 3px 4px)}.pilotage .queue-slot:focus-visible{outline:2px solid var(--amber);outline-offset:1px}.pilotage .house-wait.line-wait{height:44px}.pilotage .queue-box .logo-initials{font-size:15px}@container (max-width:27px){.pilotage .queue-box .logo-initials{font-size:26px;transform:scaleX(.6);transform-origin:16px 0}}@container (max-width:16px){.pilotage .queue-box{height:24px;aspect-ratio:auto;border-radius:0}.pilotage .queue-box .project-logo{display:none}.pilotage .queue-slot.busy .queue-box{background:var(--ink);border-color:var(--ink)}.pilotage .queue-slot.closes .queue-box{background:var(--amber)}}
.pilotage .house{position:relative;width:100%;margin:10px 0 8px;overflow:hidden;border-radius:var(--r-control)}.pilotage .house.big{margin:0}.pilotage .house-plan{position:absolute;left:0;top:0;display:block}.pilotage .house-wait{display:block;height:236px;border-radius:var(--r-control)}
.pilotage .plan-ground{fill:color-mix(in srgb,var(--ok) 9%,var(--bg))}.pilotage .dot-ground{fill:color-mix(in srgb,var(--ok) 20%,transparent)}.pilotage .plan-floor{fill:color-mix(in srgb,var(--ink) 4%,var(--bg))}.pilotage .floor-line{stroke:var(--line);stroke-width:1;fill:none}.pilotage .plan-hall{fill:color-mix(in srgb,var(--ink) 9%,var(--bg))}.pilotage .dot-hall{fill:color-mix(in srgb,var(--ink) 9%,transparent)}.pilotage .plan-yours{fill:color-mix(in srgb,var(--amber) 20%,transparent)}.pilotage .plan-wall{stroke:color-mix(in srgb,var(--ink) 62%,var(--bg));stroke-width:4;stroke-linecap:square}.pilotage .plan-mat{fill:var(--muted)}.pilotage .plan-mat.out{fill:var(--ok)}
.pilotage .desk-top,.pilotage .plan-seat{fill:color-mix(in srgb,var(--ui-yellow,var(--amber)) 46%,var(--bg))}.pilotage .desk-side{fill:color-mix(in srgb,var(--ui-yellow,var(--amber)) 26%,var(--bg))}.pilotage .desk-screen{fill:color-mix(in srgb,var(--muted) 55%,var(--bg));stroke:color-mix(in srgb,var(--ink) 45%,var(--bg));stroke-width:1}.pilotage .on .desk-screen{fill:black;stroke:color-mix(in srgb,var(--amber) 60%,var(--ink))}.pilotage .on.act-idle .desk-screen{fill:color-mix(in srgb,var(--muted) 55%,var(--bg));stroke:var(--line-strong)}.pilotage .desk-chair{fill:color-mix(in srgb,var(--ink) 28%,var(--bg))}.pilotage .plan-desk:not(.on) .desk-top{fill:color-mix(in srgb,var(--ui-yellow,var(--amber)) 26%,var(--bg))}.pilotage .plan-desk:not(.on) .desk-side{fill:color-mix(in srgb,var(--ui-yellow,var(--amber)) 16%,var(--bg))}.pilotage .plan-desk:not(.on) .desk-screen{fill:color-mix(in srgb,var(--muted) 30%,var(--bg));stroke:none}.pilotage .plan-desk:not(.on) .desk-chair{fill:color-mix(in srgb,var(--ink) 16%,var(--bg))}.pilotage .plan-desk.over .desk-top{stroke:var(--amber);stroke-dasharray:3 2}
.pilotage .house-label{position:absolute;z-index:3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;font-weight:600;letter-spacing:-.02em;color:var(--ink);pointer-events:none}.pilotage .house-label b{pointer-events:auto}.pilotage .house-label.label-exit{color:var(--muted)}.pilotage .house.big .house-label{font-size:14px;line-height:18px}
.pilotage .house button.house-bot,.pilotage .house .house-leaver{position:absolute;z-index:2;box-sizing:border-box;min-width:0 !important;min-height:0 !important;padding:0;border:0;border-radius:var(--r-chip);background:none;transform:translate(-50%,-50%);cursor:pointer;overflow:visible}.pilotage .house button.house-bot:hover,.pilotage .house button.house-bot:focus-visible{z-index:5;background:color-mix(in srgb,var(--ink) 14%,transparent)}.pilotage .house .house-bot.moving{z-index:4}.pilotage .bot-art,.pilotage .bot-art svg{display:block;width:100%;height:100%;overflow:visible}.pilotage .bot-letters{font-family:var(--mono);font-weight:800;fill:var(--ink)}
.pilotage .bot-name{position:absolute;left:50%;top:100%;transform:translateX(-50%);max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;color:var(--ink)}
.pilotage .bot-sign{position:absolute;right:-5px;top:-5px;min-width:14px;height:14px;padding:0 2px;box-sizing:border-box;border:1px solid var(--line-strong);border-radius:var(--r-chip);background:var(--bg);color:var(--ink);font:800 12px/11px var(--mono);text-align:center;font-style:normal}.pilotage .bot-sign.mine{background:var(--amber);border-color:var(--amber);color:var(--bg);--house-dur:2.4s;animation:bot-call 2.4s ease-in-out var(--delay) infinite}.pilotage .bot-sign.z{border:0;background:none;color:var(--ink);--house-dur:3.6s;animation:bot-z 3.6s ease-in-out var(--delay) infinite}.pilotage .bot-sign.dots{display:flex;align-items:center;gap:1px;padding:0 2px}.pilotage .bot-sign.dots b{width:2px;height:2px;background:var(--ink);--house-dur:1.6s;animation:s-blink 1.6s steps(2,jump-none) infinite}.pilotage .bot-sign.dots b:nth-child(2){animation-delay:.3s}.pilotage .bot-sign.dots b:nth-child(3){animation-delay:.6s}
.pilotage .bot-waves{position:absolute;left:50%;top:0}.pilotage .bot-waves b{position:absolute;left:-7px;top:-9px;width:14px;height:14px;box-sizing:border-box;border:2px solid var(--amber);border-radius:50%;clip-path:inset(0 0 50% 0);--house-dur:2s;animation:bot-wave 2s linear infinite}.pilotage .bot-waves b+b{animation-delay:-1s}
.pilotage .bot-parcel{display:none}.pilotage .delivered .bot-parcel{display:block;position:absolute;left:26%;top:58%;width:48%;height:34%;border:1px solid color-mix(in srgb,var(--ui-yellow,var(--amber)) 40%,black);background:linear-gradient(90deg,transparent 42%,white 42% 58%,transparent 58%),color-mix(in srgb,var(--ui-yellow,var(--amber)) 80%,white)}
.pilotage .house-bot :is(.b-head,.b-arm,.b-eyes,.b-body,.b-hub){transform-box:fill-box;transform-origin:center}.pilotage .house-bot .b-arm{transform-origin:50% 0}
.pilotage .is-work .b-head,.pilotage .is-ready .b-head{--house-dur:2.8s;animation:bot-breathe 2.8s steps(2,jump-none) var(--delay) infinite}.pilotage .is-ready .b-eyes,.pilotage .is-mine .b-eyes{--house-dur:5s;animation:bot-look 5s steps(1) var(--delay) infinite}
.pilotage .act-write .b-arm{--house-dur:.5s;animation:bot-type .5s steps(2,jump-none) var(--delay) infinite alternate}.pilotage .act-write .b-right{animation-direction:alternate-reverse}.pilotage .act-run .b-right{--house-dur:.8s;animation:bot-type .8s steps(2,jump-none) var(--delay) infinite alternate}.pilotage .act-read .b-head{--house-dur:3s;animation:bot-scan 3s ease-in-out var(--delay) infinite}.pilotage .act-browse .b-right{--house-dur:2.2s;animation:bot-mouse 2.2s ease-in-out var(--delay) infinite}.pilotage .act-browse .b-eyes{--house-dur:3s;animation:bot-look 3s steps(1) var(--delay) infinite}.pilotage .act-think .b-head{--house-dur:4s;animation:bot-tilt 4s ease-in-out var(--delay) infinite}
.pilotage .act-idle .b-head,.pilotage .is-scheduled .b-head{animation:none;transform:translateY(8%) rotate(7deg)}.pilotage .act-idle .b-eyes,.pilotage .is-scheduled .b-eyes{transform:scaleY(.3)}.pilotage .is-scheduled .bot-art{filter:saturate(.45)}.pilotage .is-mine .b-right{--house-dur:2.4s;animation:bot-raise 2.4s ease-in-out var(--delay) infinite}.pilotage .is-blocked .b-head{--house-dur:6s;animation:bot-tilt 6s ease-in-out var(--delay) infinite}
.pilotage .moving .bot-art{--house-dur:.36s;animation:bot-roll .36s steps(2,jump-none) infinite}.pilotage .moving .b-hub{--house-dur:.3s;animation:bot-spin .3s steps(4) infinite}.pilotage .moving .bot-sign,.pilotage .moving .bot-waves{display:none}
.pilotage .s-line{transform-box:fill-box;transform-origin:left;--house-dur:2.4s;animation:s-grow 2.4s steps(6) infinite}.pilotage .s-scroll{--house-dur:2s;animation:s-scroll 2s steps(5) infinite}.pilotage .s-scroll .s-line{animation:none}.pilotage .s-read{--house-dur:3s;animation:s-read 3s steps(4) infinite}.pilotage .s-globe{transform-box:fill-box;transform-origin:center;--house-dur:2.4s;animation:s-globe 2.4s steps(6) infinite alternate}.pilotage .s-blink{--house-dur:1.6s;animation:s-blink 1.6s steps(2,jump-none) infinite}
.pilotage .house-confetti{position:absolute;z-index:4;pointer-events:none}.pilotage .house-confetti i{position:absolute;width:4px;height:4px;opacity:0;--house-dur:1.3s;--house-loop:1;animation:house-pop 1.3s cubic-bezier(.2,.7,.4,1) 2.7s}
.pilotage .house.tight .bot-name{max-width:68px}
.pilotage .house button.house-more{position:absolute;z-index:2;transform:translate(-50%,-50%);min-width:0 !important;min-height:0 !important;padding:0;border:1px dashed var(--line-strong);border-radius:var(--r-chip);background:var(--bg);color:var(--ink);font:700 12px var(--mono);cursor:pointer}
.pilotage .house-overlay{z-index:950}.pilotage .house-dialog{display:flex;flex-direction:column;gap:10px;box-sizing:border-box;width:min(1500px,100%);max-height:100%;padding:14px 16px 16px;border:1px solid var(--line-strong);border-radius:var(--r-floating);background:var(--bg);outline:none}.pilotage .house-dialog .house-head{flex:none;justify-content:space-between}.pilotage .house-scroll{min-height:0;overflow:auto}
.pilotage .forge{margin:10px 0 8px;min-width:0}.pilotage .forge.big{margin:0}.pilotage .forge-legend{display:flex;flex-wrap:wrap;gap:2px 16px;margin:0 0 8px;padding:0;list-style:none;font-size:13px;color:var(--ink)}.pilotage .forge-legend li{display:flex;align-items:center;gap:6px;margin:0}.pilotage .forge-swatch{flex:none;display:inline-block;width:9px;height:9px;border:1px solid var(--line-strong)}.pilotage .forge-view{overflow-x:auto;overflow-y:hidden}.pilotage .forge-stage{position:relative;width:100%}.pilotage .forge.big .forge-stage{width:max(832px,min(100%,calc((100vh - 270px) * 1.6)));margin:0 auto}.pilotage .forge-stage canvas{display:block;width:100%;height:auto;aspect-ratio:8/5;image-rendering:pixelated;border-radius:var(--r-control)}
.pilotage .forge-stage button.forge-bot{position:absolute;z-index:2;box-sizing:border-box;width:5.3125%;height:17.5%;min-width:0 !important;min-height:0 !important;margin:0;padding:0;border:0;border-radius:var(--r-chip);background:transparent;box-shadow:none;transform:translate(-50%,-97%);cursor:pointer}.pilotage .forge-stage button.forge-bot:not([style]){visibility:hidden}.pilotage .forge-stage button.forge-bot:hover,.pilotage .forge-stage button.forge-bot:focus-visible{z-index:4;background:color-mix(in srgb,white 14%,transparent)}.pilotage .forge-stage button.forge-bot:focus-visible{outline:2px solid white;outline-offset:0}
.pilotage .forge-stage .forge-more{position:absolute;z-index:3;transform:translate(-50%,-50%);min-width:0 !important;min-height:0 !important;margin:0;padding:1px 5px;border:1px dashed color-mix(in srgb,white 70%,transparent);border-radius:var(--r-chip);background:color-mix(in srgb,black 72%,transparent);color:white;font:700 12px/16px var(--mono);white-space:nowrap}.pilotage .forge-stage button.forge-more{cursor:pointer}.pilotage .forge.big .forge-stage .forge-more{font-size:14px;padding:4px 8px}
.pilotage .forge-logos{display:contents}.pilotage .forge-stage button.forge-logo{position:absolute;z-index:3;box-sizing:border-box;width:max(3.6%,min(26px,8%));aspect-ratio:1;min-width:0 !important;min-height:0 !important;margin:2.8125% 0 0;padding:0;border:2px solid;border-radius:var(--r-chip);overflow:visible;background:var(--bg);transform:translate(-50%,-100%);cursor:pointer}.pilotage .forge-logo:not([style*=left]){visibility:hidden}.pilotage .forge-stage button.forge-logo:hover,.pilotage .forge-stage button.forge-logo:focus-visible{z-index:5}.pilotage .forge-logo:focus-visible{outline:2px solid white}.pilotage .forge-logo.off{filter:grayscale(1) brightness(.5)}.pilotage .forge.big .forge-logo::after{content:'';position:absolute;inset:-7px}.pilotage .forge .logo-initials{font-size:15px}.pilotage .forge-stage.narrow button.forge-bot{width:8%}.pilotage .forge-stage.narrow button.forge-picked{font-size:12px}
.pilotage .forge-status{position:absolute;top:2px;left:2px;z-index:6;max-width:96%}.pilotage .forge-status-text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.pilotage .forge-stage button.forge-picked{display:flex;align-items:center;gap:6px;max-width:100%;min-height:44px;padding:2px 6px;border:1px solid color-mix(in srgb,white 40%,transparent);border-radius:var(--r-chip);background:color-mix(in srgb,black 90%,transparent);color:white;font-size:14px;cursor:pointer}.pilotage .forge-picked b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pilotage .forge-picked span{display:inline-flex;align-items:center;gap:3px;flex:none}.pilotage .forge-picked svg{flex:none}
.pilotage .block-reason{display:block;color:var(--muted);font-size:12px;white-space:normal;overflow-wrap:anywhere}.pilotage .house-rest button .house-rest-text{white-space:normal}.pilotage .house-rest button .house-rest-text>span{display:block}.pilotage .house-rest h3{margin:12px 0 6px;font-size:13px}.pilotage .house-rest ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:4px;margin:0;padding:0;list-style:none}.pilotage .house-rest li{min-width:0;margin:0}.pilotage .house-rest button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:4px 10px;border:1px solid var(--line);border-radius:var(--r-control);background:none;color:var(--ink);text-align:left;cursor:pointer}.pilotage .house-rest button span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:599px){.pilotage .forge .forge-stage .forge-more{padding:0 2px;line-height:14px}}
@media (prefers-reduced-motion:reduce){.pilotage .house *{animation-duration:var(--house-dur)!important;animation-iteration-count:var(--house-loop,infinite)!important}}
@keyframes bot-breathe{50%{transform:translateY(5%)}}@keyframes bot-look{0%,60%{transform:none}66%{transform:translateX(-14%)}80%{transform:translateX(14%)}94%{transform:none}97%{transform:scaleY(.2)}}@keyframes bot-type{from{transform:translateY(-22%)}to{transform:none}}@keyframes bot-scan{0%,100%{transform:translateX(-9%)}50%{transform:translateX(9%)}}@keyframes bot-mouse{0%,100%{transform:none}30%{transform:translate(35%,-10%)}65%{transform:translate(-15%,6%)}}@keyframes bot-tilt{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}@keyframes bot-raise{0%,100%{transform:translateY(-62%)}50%{transform:translateY(-84%)}}@keyframes bot-call{0%,70%,100%{transform:none}82%{transform:translateY(-3px)}}@keyframes bot-z{0%,100%{transform:none;opacity:0}50%{transform:translate(2px,-4px);opacity:1}}@keyframes bot-wave{from{transform:scale(.4);opacity:1}to{transform:scale(1.7);opacity:0}}@keyframes bot-roll{50%{transform:translateY(-3%)}}@keyframes bot-spin{to{transform:rotate(360deg)}}
@keyframes s-grow{from{transform:scaleX(.1)}60%,to{transform:none}}@keyframes s-scroll{to{transform:translateY(-15px)}}@keyframes s-read{to{transform:translateY(8px)}}@keyframes s-globe{from{transform:scaleX(1)}to{transform:scaleX(.15)}}@keyframes s-blink{50%{opacity:0}}@keyframes house-pop{0%{opacity:1;transform:none}70%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y))}}
` + CSS_TOUCH;
    document.head.appendChild(style);
    ctx.onDispose(() => style.remove());
    ctx.registerMany([
      {id:'page', area:ROUTES_AREA, title:'Pilotage', data:{path:'/pilotage'}, render:() => h(Page)},
      {id:'nav', area:SIDEBAR_NAV_AREA, order:40, data:{codicon:'pulse', label:'Pilotage', path:'/pilotage'}}
    ]);
    // Quick search: ⌥⌘K / Ctrl+Alt+K through the host's shortcut registry (rebindable in its Shortcuts
    // panel) and one line in its Cmd+K palette. Older clients without the registry get a plain listener.
    const search = [];
    if (sdk.PALETTE_AREA) search.push({id:'search', area:sdk.PALETTE_AREA, data:{id:'pilotage.search', action:sdk.KEYBINDS_AREA ? 'pilotage.search' : undefined,
      label:t('paletteCommand'), keywords:['pilotage','search','find','project','card','recherche','rechercher','projet','carte'], run:() => setTimeout(openSearch, 0)}});
    if (sdk.KEYBINDS_AREA) search.push({id:'search', area:sdk.KEYBINDS_AREA, data:{id:'pilotage.search', category:'view', defaults:['mod+alt+k'], label:t('paletteCommand'), run:openSearch}});
    else {
      const onKey = e => { if ((e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && e.code === 'KeyK') { e.preventDefault(); openSearch(); } };
      document.addEventListener('keydown', onKey); ctx.onDispose(() => document.removeEventListener('keydown', onKey));
    }
    if (search.length) ctx.registerMany(search);
    // Bookmark and Homarr link: `/?pilotage`. A `#/pilotage` deep link does not survive a cold start
    // (the app redirects unknown routes before disk plugins load), a query parameter does.
    const query = new URLSearchParams(location.search);
    if (query.has('pilotage')) {
      query.delete('pilotage');
      const carry = ADDRESS_KEYS.map(key => {
        const alias = ADDRESS_ALIASES[key], value = query.has(alias) ? query.get(alias) : query.get(key);
        return value ? alias + '=' + encodeURIComponent(value) : '';
      }).filter(Boolean).join('&');
      ADDRESS_KEYS.forEach(key => { query.delete(key); query.delete(ADDRESS_ALIASES[key]); });
      history.replaceState(history.state, '', location.pathname + (query.size ? '?' + query : '') + location.hash);
      setTimeout(() => host.navigate('/pilotage' + (carry ? '?' + carry : '')), 0);
    }
  }
};
