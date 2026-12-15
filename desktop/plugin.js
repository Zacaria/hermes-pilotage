// motion/mini 12.43.0, MIT — https://github.com/motiondivision/motion
var MotionMini=(()=>{var M=Object.defineProperty;var oe=Object.getOwnPropertyDescriptor;var re=Object.getOwnPropertyNames;var ie=Object.prototype.hasOwnProperty;var ne=(t,e)=>{for(var o in e)M(t,o,{get:e[o],enumerable:!0})},ae=(t,e,o,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of re(e))!ie.call(t,i)&&i!==o&&M(t,i,{get:()=>e[i],enumerable:!(r=oe(e,i))||r.enumerable});return t};var se=t=>ae(M({},"__esModule",{value:!0}),t);var le={};ne(le,{animate:()=>L});var h=()=>{};function B(t){let e;return()=>(e===void 0&&(e=t()),e)}var D=t=>t;var d=t=>t*1e3,g=t=>t/1e3;var P=t=>Array.isArray(t)&&typeof t[0]=="number";var z=(t,e,o=10)=>{let r="",i=Math.max(Math.round(e/o),2);for(let m=0;m<i;m++)r+=Math.round(t(m/(i-1))*1e4)/1e4+", ";return`linear(${r.substring(0,r.length-2)})`};var me=t=>t!==null;function j(t,{repeat:e,repeatType:o="loop"},r,i=1){let m=t.filter(me),c=i<0||e&&o!=="loop"&&e%2===1?0:m.length-1;return!c||r===void 0?m[c]:r}var V=class{constructor(){this.updateFinished()}get finished(){return this._finished}updateFinished(){this._finished=new Promise(e=>{this.resolve=e})}notifyFinished(){this.resolve()}then(e,o){return this.finished.then(e,o)}};function w(t){for(let e=1;e<t.length;e++)t[e]??(t[e]=t[e-1])}var S=t=>t.startsWith("--");function q(t,e,o){S(e)?t.style.setProperty(e,o):t.style[e]=o}var H={};function A(t,e){let o=B(t);return()=>H[e]??o()}var $=A(()=>window.ScrollTimeline!==void 0,"scrollTimeline");var E=A(()=>{try{document.createElement("div").animate({opacity:0},{easing:"linear(0, 1)"})}catch{return!1}return!0},"linearEasing");var x=([t,e,o,r])=>`cubic-bezier(${t}, ${e}, ${o}, ${r})`;var C={linear:"linear",ease:"ease",easeIn:"ease-in",easeOut:"ease-out",easeInOut:"ease-in-out",circIn:x([0,.65,.55,1]),circOut:x([.55,0,1,.45]),backIn:x([.31,.01,.66,-.59]),backOut:x([.33,1.53,.69,.99])};function F(t,e){if(t)return typeof t=="function"?E()?z(t,e):"ease-out":P(t)?x(t):Array.isArray(t)?t.map(o=>F(o,e)||C.easeOut):C[t]}function _(t,e,o,{delay:r=0,duration:i=300,repeat:m=0,repeatType:u="loop",ease:c="easeOut",times:s}={},n=void 0){let a={[e]:o};s&&(a.offset=s);let l=F(c,i);Array.isArray(l)&&(a.easing=l);let p={delay:r,duration:i,easing:Array.isArray(l)?"linear":l,fill:"both",iterations:m+1,direction:u==="reverse"?"alternate":"normal"};return n&&(p.pseudoElement=n),t.animate(a,p)}function U(t){return typeof t=="function"&&"applyToOptions"in t}function Z({type:t,...e}){return U(t)&&E()?t.applyToOptions(e):(e.duration??(e.duration=300),e.ease??(e.ease="easeOut"),e)}var y=class extends V{constructor(e){if(super(),this.finishedTime=null,this.isStopped=!1,this.manualStartTime=null,!e)return;let{element:o,name:r,keyframes:i,pseudoElement:m,allowFlatten:u=!1,finalKeyframe:c,onComplete:s}=e;this.isPseudoElement=!!m,this.allowFlatten=u,this.options=e,h(typeof e.type!="string",`Mini animate() doesn't support "type" as a string.`,"mini-spring");let n=Z(e);this.animation=_(o,r,i,n,m),n.autoplay===!1&&this.animation.pause(),this.animation.onfinish=()=>{if(this.finishedTime=this.time,!m){let a=j(i,this.options,c,this.speed);this.updateMotionValue&&this.updateMotionValue(a),q(o,r,a),this.animation.cancel()}s?.(),this.notifyFinished()}}play(){this.isStopped||(this.manualStartTime=null,this.animation.play(),this.state==="finished"&&this.updateFinished())}pause(){this.animation.pause()}complete(){this.animation.finish?.()}cancel(){try{this.animation.cancel()}catch{}}stop(){if(this.isStopped)return;this.isStopped=!0;let{state:e}=this;e==="idle"||e==="finished"||(this.updateMotionValue?this.updateMotionValue():this.commitStyles(),this.isPseudoElement||this.cancel())}commitStyles(){let e=this.options?.element;!this.isPseudoElement&&e?.isConnected&&this.animation.commitStyles?.()}get duration(){let e=this.animation.effect?.getComputedTiming?.().duration||0;return g(Number(e))}get iterationDuration(){let{delay:e=0}=this.options||{};return this.duration+g(e)}get time(){return g(Number(this.animation.currentTime)||0)}set time(e){let o=this.finishedTime!==null;this.manualStartTime=null,this.finishedTime=null,this.animation.currentTime=d(e),o&&this.animation.pause()}get speed(){return this.animation.playbackRate}set speed(e){e<0&&(this.finishedTime=null),this.animation.playbackRate=e}get state(){return this.finishedTime!==null?"finished":this.animation.playState}get startTime(){return this.manualStartTime??Number(this.animation.startTime)}set startTime(e){this.manualStartTime=this.animation.startTime=e}attachTimeline({timeline:e,rangeStart:o,rangeEnd:r,observe:i}){return this.allowFlatten&&this.animation.effect?.updateTiming({easing:"linear"}),this.animation.onfinish=null,e&&$()?(this.animation.timeline=e,o&&(this.animation.rangeStart=o),r&&(this.animation.rangeEnd=r),D):i(this)}};var b=class{constructor(e){this.stop=()=>this.runAll("stop"),this.animations=e.filter(Boolean)}get finished(){return Promise.all(this.animations.map(e=>e.finished))}getAll(e){return this.animations[0][e]}setAll(e,o){for(let r=0;r<this.animations.length;r++)this.animations[r][e]=o}attachTimeline(e){let o=this.animations.map(r=>r.attachTimeline(e));return()=>{o.forEach((r,i)=>{r&&r(),this.animations[i].stop()})}}get time(){return this.getAll("time")}set time(e){this.setAll("time",e)}get speed(){return this.getAll("speed")}set speed(e){this.setAll("speed",e)}get state(){return this.getAll("state")}get startTime(){return this.getAll("startTime")}get duration(){return J(this.animations,"duration")}get iterationDuration(){return J(this.animations,"iterationDuration")}runAll(e){this.animations.forEach(o=>o[e]())}play(){this.runAll("play")}pause(){this.runAll("pause")}cancel(){this.runAll("cancel")}complete(){this.runAll("complete")}};function J(t,e){let o=0;for(let r=0;r<t.length;r++){let i=t[r][e];i!==null&&i>o&&(o=i)}return o}var T=class extends b{then(e,o){return this.finished.finally(e).then(()=>{})}};var X=new WeakMap,I=(t,e="")=>`${t}:${e}`;function R(t){let e=X.get(t);return e||(e=new Map,X.set(t,e)),e}function Y(t,e){if(t?.inherit&&e){let{inherit:o,...r}=t;return{...e,...r}}return t}function k(t,e){let o=t?.[e]??t?.default??t;return o!==t?Y(o,t):o}var Q=["borderTopLeftRadius","borderTopRightRadius","borderBottomRightRadius","borderBottomLeftRadius"];var ee=new Set(["borderWidth","borderTopWidth","borderRightWidth","borderBottomWidth","borderLeftWidth","borderRadius",...Q,"width","maxWidth","height","maxHeight","top","right","bottom","left","inset","insetBlock","insetBlockStart","insetBlockEnd","insetInline","insetInlineStart","insetInlineEnd","padding","paddingTop","paddingRight","paddingBottom","paddingLeft","paddingBlock","paddingBlockStart","paddingBlockEnd","paddingInline","paddingInlineStart","paddingInlineEnd","margin","marginTop","marginRight","marginBottom","marginLeft","marginBlock","marginBlockStart","marginBlockEnd","marginInline","marginInlineStart","marginInlineEnd","fontSize","backgroundPositionX","backgroundPositionY"]);function O(t,e){for(let o=0;o<t.length;o++)typeof t[o]=="number"&&ee.has(e)&&(t[o]=t[o]+"px")}function N(t,e,o){if(t==null)return[];if(t instanceof EventTarget)return[t];if(typeof t=="string"){let r=document;e&&(r=e.current);let i=o?.[t]??r.querySelectorAll(t);return i?Array.from(i):[]}return Array.from(t).filter(r=>r!=null)}function v(t,e){let o=window.getComputedStyle(t);return S(e)?o.getPropertyValue(e):o[e]}function te(t,e,o,r){if(t==null)return[];let i=N(t,r),m=i.length;h(!!m,"No valid elements provided.","no-valid-elements");let u=[];for(let s=0;s<m;s++){let n=i[s],a={...o};typeof a.delay=="function"&&(a.delay=a.delay(s,m));for(let l in e){let p=e[l];Array.isArray(p)||(p=[p]);let f={...k(a,l)};f.duration&&(f.duration=d(f.duration)),f.delay&&(f.delay=d(f.delay));let W=R(n),G=I(l,f.pseudoElement||""),K=W.get(G);K&&K.stop(),u.push({map:W,key:G,unresolvedKeyframes:p,options:{...f,element:n,name:l,allowFlatten:!a.type&&!a.ease}})}}for(let s=0;s<u.length;s++){let{unresolvedKeyframes:n,options:a}=u[s],{element:l,name:p,pseudoElement:f}=a;!f&&n[0]===null&&(n[0]=v(l,p)),w(n),O(n,p),!f&&n.length<2&&n.unshift(v(l,p)),a.keyframes=n}let c=[];for(let s=0;s<u.length;s++){let{map:n,key:a,options:l}=u[s],p=new y(l);n.set(a,p),p.finished.finally(()=>n.delete(a)),c.push(p)}return c}var pe=t=>{function e(o,r,i){return new T(te(o,r,i,t))}return e},L=pe();return se(le);})();
// Pilotage, « Ça en est où ? », as a page of the Hermes Webapp (desktop plugin SDK, disk mode).
// Desktop half of the `pilotage` package (plugin.yaml): `hermes plugins install` + `update` bring it
// to ~/.hermes/desktop-plugins/pilotage/ (docs/pilotage.md). Reads
// /api/plugins/pilotage/* (dashboard/plugin_api.py) through ctx.rest, like the Kanban plugin.
// Loaded uncompiled: no JSX; imports only @hermes/plugin-sdk and react.
import { host, ROUTES_AREA, SIDEBAR_NAV_AREA } from '@hermes/plugin-sdk'
import { createElement as h, useCallback, useEffect, useState } from 'react'

  const API = '/api/plugins/pilotage/';
  const VERSION = '1.2.0'; // same as plugin.yaml: shown in the header, tells which update the client runs
  let rest = null, storage = null;
  // ctx.rest takes the path under /api/plugins/pilotage and an object body; it throws `Error("409: …")`.
  const SDK = {fetchJSON: (url, opts) => rest(url.slice(API.length - 1), opts && opts.body ? {method: opts.method, body: JSON.parse(opts.body)} : {})};
  const typo = s => String(s == null ? '' : s).replace(/\s*([:;?!€%»])/g, '\u00a0$1');
  const text = s => typo(s);
  const fmt = (date, options) => new Intl.DateTimeFormat('fr-FR', Object.assign({timeZone:'Europe/Paris'}, options)).format(date);
  const dayKey = date => new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  function dayDistance(date) {
    const today = Date.parse(dayKey(new Date()) + 'T00:00:00Z');
    return Math.round((today - Date.parse(dayKey(date) + 'T00:00:00Z')) / 86400000);
  }
  function when(ts) {
    if (!ts) return '';
    const date = new Date(ts * 1000), diff = dayDistance(date);
    if (diff === 0) return 'aujourd’hui, ' + fmt(date, {hour:'numeric',minute:'2-digit'}).replace(':',' h ');
    if (diff === 1) return 'hier';
    return fmt(date, {weekday:'long',day:'numeric',month:'short'});
  }
  function dayLabel(day) {
    const date = new Date(day + 'T12:00:00Z'), diff = dayDistance(date);
    return [diff === 0 ? 'Aujourd’hui' : diff === 1 ? 'Hier' : fmt(date,{weekday:'long'}), fmt(date,{day:'numeric',month:'short'})];
  }
  // Card reference shown on the page: « t_xxxx · Nom du board ».
  let boardNames = {};
  const ref = (board, id) => id + ' · ' + (boardNames[board] || board);
  // The Kanban tab has no deep link: pick the board, then click the card once it renders.
  // The Kanban page has no deep link: open it, pick the card's board in its board menu,
  // then click the card (its short id). Best effort; the reference stays visible on the page.
  let pendingOpen = null;
  function openInKanban(board, id) {
    const short = String(id).replace(/^t_/, '').slice(0, 6), name = boardNames[board] || board;
    const deadline = Date.now() + 15000, token = pendingOpen = {};
    let menuTries = 0;
    host.navigate('/kanban');
    (function tick() {
      if (pendingOpen !== token || Date.now() > deadline) return;
      const card = Array.from(document.querySelectorAll('span.font-mono')).filter(s => s.textContent === short).map(s => s.closest('[role="button"],button')).find(Boolean);
      if (card) { pendingOpen = null; card.scrollIntoView({block:'center'}); card.click(); return; }
      const trigger = Array.from(document.querySelectorAll('button[aria-haspopup="menu"][aria-label]')).find(b => b.querySelector('.codicon-project'));
      if (trigger && menuTries < 4 && !trigger.getAttribute('aria-label').endsWith(': ' + name)) {
        const item = Array.from(document.querySelectorAll('[role="menuitem"]')).find(i => i.textContent.trim().startsWith(name));
        if (item) { item.click(); menuTries = 4; }
        else { menuTries++; trigger.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, button:0, pointerType:'mouse'})); }
      }
      setTimeout(tick, 300);
    })();
  }
  function link(board, id, label) {
    return h('a', {href:'#/kanban', className:label ? '' : 'ref', title:'Ouvrir dans le Kanban', onClick:e => { e.preventDefault(); openInKanban(board, id); }}, label || 'Ouvrir dans le Kanban');
  }
  function button(label, fn, cls, disabled) {
    return h('button', {type:'button', className:cls || 'btn', onClick:fn, disabled:!!disabled}, text(label));
  }
  function Menu({label, children, disabled, ariaLabel}) {
    const [open,setOpen] = useState(false);
    return h('div',{className:'menu'}, h('button',{type:'button',className:'btn ghost',onClick:()=>setOpen(!open),disabled:!!disabled,'aria-label':ariaLabel||undefined,'aria-expanded':open},text(label)), open && h('div',{className:'menu-list',onClick:()=>setOpen(false)},children));
  }
  function Row({item, triage, profiles, reload}) {
    const [mode,setMode] = useState(''), [value,setValue] = useState(''), [pending,setPending] = useState(false), [message,setMessage] = useState('');
    async function action(name, extra) {
      setPending(true); setMessage('');
      try {
        await SDK.fetchJSON(API + name, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({board:item.board,task_id:item.task_id},extra || {}))});
        setValue(''); setMode(''); setMessage('C’est fait.');
        await reload();
      } catch (e) { setMessage(readError(e)); }
      finally { setPending(false); }
    }
    const park = h(Menu,{label:'Mettre de côté ▾',disabled:pending},
      button('1 mois',()=>action('park',{months:1})), button('3 mois',()=>action('park',{months:3})), button(triage ? 'Jamais' : 'Sans date',()=>action('park',{months:null})));
    const extra = triage ? [button('Reprendre',()=>action('resume'),'btn primary',pending),park,button('Abandonner',()=>setMode('abandon'),'btn ghost',pending)] : [
      button('Répondre',()=>setMode(mode === 'reply' ? '' : 'reply'),'btn primary',pending),
      h(Menu,{label:'Plus',disabled:pending},button('Relancer',()=>action('reply',{text:''})),button('Réaffecter',()=>setMode('reassign')),button('Mettre de côté',()=>setMode('park')),link(item.board,item.task_id,'Ouvrir dans le Kanban'))];
    return h('div',{className:'ask' + (mode === 'reply' || mode === 'abandon' ? ' open' : '')},
      h('div',{className:'ptag'},text(item.project)),
      h('div',null,h('div',{className:'q'},text(triage ? item.idea : item.question)),h('div',{className:'sub'},text([triage ? item.source : item.sub, triage ? '' : item.since ? 'depuis ' + when(item.since) : ''].filter(Boolean).join(' · ')), )),
      h('div',{className:'acts'},...extra),
      (mode === 'reply' || mode === 'abandon') && h('div',{className:'reply'},h('textarea',{value,disabled:pending,placeholder:mode === 'reply' ? 'Ta réponse, elle repart avec la carte' : 'Pourquoi abandonner ?',onChange:e=>setValue(e.target.value)}),button(mode === 'reply' ? 'Envoyer et débloquer' : 'Confirmer l’abandon',()=>action(mode === 'reply' ? 'reply' : 'abandon', mode === 'reply' ? {text:value} : {reason:value}),'btn primary',pending || !value.trim())),
      mode === 'reassign' && h('div',{className:'reply',style:{display:'flex'}},h('select',{value,onChange:e=>setValue(e.target.value),disabled:pending},h('option',{value:''},'Choisir un profil'),...profiles.map(p=>h('option',{key:p,value:p},text(p)))),button('Réaffecter',()=>action('reassign',{assignee:value}),'btn primary',pending || !value)),
      mode === 'park' && h('div',{className:'reply',style:{display:'flex'}},park),
      message && h('div',{className:'feedback',role:'status'},text(message)));
  }
  const statuses = {toi:'Attend ta réponse',avance:'Avance',rien:'Rien de prévu'};
  function pill(status) { return h('span',{className:'status s-' + status},statuses[status] || statuses.rien); }
  function field(label, children) { return h('div',{className:'field'},h('div',{className:'label'},label),children); }
  function lines(items, empty) { return items.length ? items.map((s,i)=>h('p',{key:i,className:s.me ? 'me' : ''},text(typeof s === 'string' ? s : s.text))) : h('p',{className:'none'},empty); }
  function Project({p}) {
    const [open,setOpen] = useState(false);
    const toggle = label => h('button',{type:'button',className:label === 'mobile' ? 'frise-bar' : 'toggle','aria-expanded':open,onClick:()=>setOpen(!open)},open ? 'Fermer la frise' : label === 'mobile' ? 'Voir la frise par jour' : 'Voir la frise');
    return h('article',{className:'project' + (open ? ' open' : '')},
      h('div',{className:'p-head'},h('h3',{className:'p-name'},text(p.name)),pill(p.status),h('span',{className:'spacer'}),toggle('desktop')),
      p.objective && h('p',{className:'goal'},text(p.objective)),
      h('div',{className:'fields'},
        field('Dernière livraison',p.last_delivery ? h('p',null,text(p.last_delivery.text),h('span',{className:'when'},when(p.last_delivery.at))) : h('p',{className:'none'},'Aucune livraison')),
        field('En cours',lines(p.en_cours,'Rien en cours')),field('Ensuite',lines(p.ensuite,'Rien de prévu')),field('Attend',lines(p.attend,'Rien'))),
      toggle('mobile'),h('div',{className:'frise'},...p.frise.map(d=>{const [label,date]=dayLabel(d.day); return h('div',{className:'day',key:d.day},h('div',{className:'day-label'},label,h('small',null,date)),h('div',null,h('ul',null,...d.items.map((i,n)=>h('li',{key:n},text(i.text),' ',link(i.board,i.task_id))),d.more > 0 && h('li',null,'Et ',d.more,' de plus.')),h('div',{className:'who'},...d.who.map(w=>h('span',{className:'chip',key:w},text(w))))));}),h('div',{className:'frise-foot'},'Jours plus anciens dans le Kanban.')));
  }
  function Ask({projects, reload}) {
    const [open,setOpen] = useState(false), [value,setValue] = useState(''), [project,setProject] = useState(''), [pending,setPending] = useState(false), [message,setMessage] = useState(''), [sent,setSent] = useState(null);
    useEffect(()=>{ if (!open) return; const esc=e=>{if (e.key === 'Escape') setOpen(false);}; window.addEventListener('keydown',esc); return ()=>window.removeEventListener('keydown',esc); },[open]);
    async function send() {
      setPending(true); setMessage('');
      try {
        const r = await SDK.fetchJSON(API + 'feedback', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:value,project:project || null})});
        setSent(r); setValue(''); setProject('');
        await reload();
      } catch (e) { setMessage(readError(e)); }
      finally { setPending(false); }
    }
    const close = () => { setOpen(false); setSent(null); setMessage(''); };
    return h('div',{className:'ask-fab'},
      open && h('div',{className:'ask-panel',role:'dialog','aria-label':'Une demande'},
        h('div',{className:'ask-head'},h('h3',null,'Une demande\u00a0?'),h('button',{type:'button',className:'ask-x','aria-label':'Fermer',onClick:close},'×')),
        sent ? h('div',{className:'ask-sent',role:'status'},h('p',{className:'ok'},'Demande envoyée.'),h('p',null,text('Si une précision est nécessaire, la question arrivera dans « À toi ».')),
            h('div',{className:'ask-row'},link(sent.board,sent.task_id,'Voir la carte'),button('Une autre',()=>setSent(null),'btn'))) :
        h('div',{className:'ask-form'},
          h('textarea',{value,autoFocus:true,disabled:pending,placeholder:'Ce que tu veux voir changer, avec tes mots',onChange:e=>setValue(e.target.value),onKeyDown:e=>{if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && value.trim()) send();}}),
          h('select',{value:project,disabled:pending,onChange:e=>setProject(e.target.value),'aria-label':'Projet'},h('option',{value:''},'Sans projet'),...projects.map(p=>h('option',{key:p.slug,value:p.slug},text(p.name)))),
          message && h('p',{className:'ask-err',role:'alert'},text(message)),
          button(pending ? 'Envoi…' : 'Envoyer',send,'btn primary',pending || !value.trim()))),
      h('button',{type:'button',className:'ask-open','aria-expanded':open,onClick:()=>open ? close() : setOpen(true)},open ? 'Fermer' : text('Une demande ?')));
  }
  const metrics = [['visites','Visites'],['actions','Actions'],['inscrits','Inscrits'],['prospects','Prospects'],['retours','Retours']];
  function Kpis({values={}}) {
    return h('div',{className:'pp-kpis'},...metrics.map(([key,label])=>{const k=values[key]; const missing=!k || k.missing || k.week == null; const max=missing ? 1 : Math.max(1,Number(k.week)||0,Number(k.before)||0); return h('div',{className:'pp-kpi',key},h('span',null,text(k?.label || label)),h('strong',null,missing?'non mesuré':text(k.week)),!missing && h('small',null,text('avant : '+(k.before ?? 'non mesuré'))),!missing && h('div',{className:'meter','aria-hidden':true},h('i',{className:'ghostbar',style:{width:(100*(Number(k.before)||0)/max)+'%'}}),h('i',{className:'fillbar',style:{width:(100*(Number(k.week)||0)/max)+'%'}})));}));
  }
  function Products({parked}) {
    const [data,setData]=useState(null), [error,setError]=useState(''), [busy,setBusy]=useState(false);
    const load=useCallback(async()=>{setBusy(true);try {setData(await SDK.fetchJSON(API+'products'));setError('');} catch(e){setError(readError(e));} finally {setBusy(false);}},[]);
    useEffect(()=>{load();},[load]);
    const isParked=p=>parked.some(x=>x.slug===p.project);
    const list=[...(data?.products || [])].sort((a,b)=>Number(isParked(a))-Number(isParked(b)));
    return h('section',{className:'section products-section'},h('div',{className:'section-head'},h('div',null,h('div',{className:'eyebrow'},'01 / TABLEAU DES DÉPARTS'),h('h2',null,'Les produits publics cette semaine')),button('Actualiser',load,'btn',busy)),h('p',{className:'caption'},'Cette semaine · semaine précédente'),busy && !data ? h('p',null,'Lecture des chiffres…') : error ? h('p',{role:'alert'},text(error)) : h('div',{className:'product-grid'},...list.map(p=>h('article',{className:'product-tile'+(isParked(p)?' parked':''),key:p.slug},h('div',{className:'product-name desktop-product'},h('a',{href:'#projet/'+encodeURIComponent(p.slug)},text(p.name)),isParked(p)&&h('small',null,'de côté')),h('div',{className:'desktop-product'},h(Kpis,{values:p.kpis})),h('details',{className:'mobile-product'},h('summary',null,h('strong',null,text(p.name)),isParked(p)&&h('small',null,'de côté'),h('span',{className:'compact-metrics'},...['visites','actions','retours'].map(key=>{const k=p.kpis?.[key];return h('span',{key},key+' : '+(!k||k.missing||k.week==null?'non mesuré':k.week));}))),h('a',{href:'#projet/'+encodeURIComponent(p.slug)},'Voir le projet ↗'),h(Kpis,{values:p.kpis}))))));
  }
  function Mode({mode}) { return h('span',{className:'op-mode' + (mode ? '' : ' op-muted')},text(mode ? 'Mode '+mode.mode+' — '+mode.label : 'Mode non choisi')); }
  function Aspect({item,slug,reload}) {
    const [busy,setBusy]=useState(false), [error,setError]=useState(''), [created,setCreated]=useState(null);
    async function create() {
      setBusy(true);setError('');
      try { const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug)+'/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({aspect:item.key})}); setCreated(result); await reload(); }
      catch(e) {setError(readError(e));} finally {setBusy(false);}
    }
    const states={ok:'Fait',encours:'En cours',manque:'Manque',na:'Sans objet'};
    const status={running:'En cours',ready:'Prête',todo:'À faire',review:'En revue',blocked:'Bloquée',triage:'À trier',scheduled:'Reportée',done:'Terminée'};
    return h('article',{className:'op-aspect'},h('div',{className:'op-aspect-head'},h('h3',null,text(item.label)),h('span',{className:'op-state op-'+item.state},states[item.state])),h('p',null,text(item.summary)),
      item.numbers.length>0 && h('div',{className:'op-numbers'},...item.numbers.map((n,i)=>h('div',{key:i,className:'op-number'},h('span',null,text(n.label)),h('strong',null,text(n.value)),n.before != null && h('small',null,text('sem. passée : '+n.before))))),
      item.checks.length>0 && h('ul',{className:'op-checks'},...item.checks.map((c,i)=>h('li',{key:i},h('span',{'aria-label':c.ok === null ? 'À vérifier' : c.ok ? 'Oui' : 'Non'},c.ok === null ? '…' : c.ok ? '✓' : '✗'),' ',text(c.label),c.detail && h('small',null,' — ',text(c.detail))))),
      item.cards.length>0 && h('div',{className:'op-next'},h('strong',null,'Ensuite'),h('ul',null,...item.cards.map(c=>h('li',{key:c.board+c.task_id},link(c.board,c.task_id,text(c.title)),' ',h('small',null,text(status[c.status] || 'En cours')))))),
      h('div',{className:'op-actions'},...item.links.map((l,i)=>h('a',{key:i,className:'btn',href:l.url,target:'_blank',rel:'noopener'},text(l.label))),item.create && !created && button('Créer la carte : '+item.create.title,create,'btn primary',busy)),
      created && h('p',{role:'status'},'Carte créée · ',link(created.board,created.task_id,'Voir la carte')),error && h('p',{role:'alert'},text(error)));
  }
  function Ops({slug, parked, reloadOverview}) {
    const [data,setData]=useState(null), [error,setError]=useState('');
    const load=useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug));setData(result);setError('');} catch(e){setError(readError(e));}},[slug]);
    useEffect(()=>{setData(null);load();},[load]);
    if(error && !data) return h('div',null,h('a',{href:'#'},'← Tous les projets'),h('p',{role:'alert'},text(error)));
    if(!data) return h('div',null,h('a',{href:'#'},'← Tous les projets'),h('p',null,'Vérifications en cours…'));
    const labels={site:'Site',admin:'Admin',database:'Base de données',logs:'Logs',users:'Utilisateurs',analytics:'Analytics',repo:'Dépôt'};
    return h('div',{className:'op-page'},h('a',{href:'#',className:'op-back'},'← Tous les projets'),h('h1',null,text(data.name)),h(ProjectPark,{slug:data.project || slug,parked:parked.some(p=>p.slug===(data.project || slug)),reload:reloadOverview}),data.site && h('p',null,h('a',{href:data.site,target:'_blank',rel:'noopener'},data.site.replace(/^https?:\/\//,"").replace(/\/$/,""))),h(Mode,{mode:data.mode}),data.objective && h('p',{className:'op-objective'},text(data.objective)),h('p',{className:'pp-caption'},'7 derniers jours'),h(Kpis,{values:data.kpis}),h('section',{className:'section'},h('h2',null,'Liens'),h('div',{className:'op-links'},...Object.entries(labels).map(([key,label])=>{const l=data.links[key];return h('div',{className:'op-link',key},l.url ? h('a',{className:'btn',href:l.url,target:'_blank',rel:'noopener'},label) : h('span',{className:'btn op-muted',title:l.missing},label),l.missing && h('small',null,text(l.missing)));}))),h('section',{className:'section'},h('h2',null,'Les points de contrôle'),h('div',{className:'op-grid'},...(data.aspects || []).map(item=>h(Aspect,{key:item.key,item,slug,reload:load})))));
  }
  function readError(e) {
    const message=String((e && e.message) || '');
    return /\b404\b/.test(message) ? 'Cette partie s’affichera au prochain redémarrage de Hermes.' : message || 'Lecture impossible.';
  }
  function ProjectPark({slug,parked,reload,compact=false}) {
    const [error,setError]=useState(''),[busy,setBusy]=useState(false);
    async function run(months) {setBusy(true);setError('');try {await SDK.fetchJSON(API+'projects/'+encodeURIComponent(slug)+'/'+(parked?'reprendre':'de-cote'),{method:'POST',body:JSON.stringify(parked?{}:{months})});await reload();}catch(e){setError(readError(e));}finally{setBusy(false);}}
    return h('div',{className:'park'},parked?button('Reprendre',()=>run(null),'btn',busy):h(Menu,{label:compact?'⋯':'Mettre de côté ▾',ariaLabel:compact?'Mettre de côté':undefined,disabled:busy},button('1 mois',()=>run(1)),button('3 mois',()=>run(3)),button('Sans date',()=>run(null))),error&&h('p',{role:'alert'},text(error)));
  }
  function Deck({items,profiles,reload}) {
    const [index,setIndex]=useState(0),[all,setAll]=useState(false);const current=items[Math.min(index,Math.max(0,items.length-1))];
    const move=d=>setIndex(i=>(i+d+items.length)%items.length);
    useEffect(()=>{const key=e=>{if(/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)||!items.length)return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[items.length]);
    let x=null;
    return h('section',{className:'section deck-section'},h('div',{className:'section-head'},h('div',null,h('div',{className:'eyebrow'},'02 / UNE CHOSE À LA FOIS'),h('h2',null,'À toi ',h('span',{className:'count'},items.length))),button(all?'Une à la fois':'Tout voir',()=>setAll(!all),'btn')),!current?h('p',null,'Rien n’attend de toi.'):all?h('div',{className:'compact-list'},...items.map((item,i)=>h('button',{key:item.board+item.task_id,type:'button',onClick:()=>{setIndex(i);setAll(false);}},text(item.project+' — '+item.question)))):h('div',{className:'deck',onTouchStart:e=>{x=e.touches[0].clientX;},onTouchEnd:e=>{if(x!==null && Math.abs(e.changedTouches[0].clientX-x)>50)move(e.changedTouches[0].clientX<x?1:-1);}},h(Row,{key:current.board+current.task_id,item:current,profiles,reload}),h('div',{className:'deck-nav'},button('← Précédente',()=>move(-1)),h('span',null,(Math.min(index,items.length-1)+1)+' / '+items.length),button('Suivante →',()=>move(1)))));
  }
  function News({projects,reload,parked}) {
    const order={toi:0,avance:1,rien:2}, labels={toi:'Attend ta réponse',avance:'Avance',rien:'Rien de prévu'};
    const list=projects.filter(p=>!parked.some(x=>x.slug===p.slug)).slice().sort((a,b)=>(order[a.status]??2)-(order[b.status]??2));
    return h('section',{className:'section news-section'},h('div',{className:'section-head'},h('div',null,h('div',{className:'eyebrow'},'03 / PROJETS'),h('h2',null,'Dernières nouvelles'))),h('div',{className:'project-grid'},...list.map(p=>h('article',{className:'pp-row project-card',key:p.slug},h('div',{className:'project-card-head'},h('a',{className:'pp-name',href:'#projet/'+encodeURIComponent(p.slug)},text(p.name),' ↗'),h(ProjectPark,{slug:p.slug,reload,compact:true})),h('div',{className:'project-state '+p.status},labels[p.status]||labels.rien),h('p',{className:'last-delivery'},p.last_delivery?text(p.last_delivery.text):'Aucune livraison enregistrée.'),p.last_delivery&&h('time',null,when(p.last_delivery.at)),h('details',{className:'project-history'},h('summary',null,'Voir la frise et les attentes'),h(Project,{p}))))));
  }
  function Body() {
    const [hash,setHashState]=useState(()=>storage.get('page',''));
    const setHash=next=>{setHashState(next);storage.set('page',next);const root=document.querySelector('.pilotage-scroll');if(root) root.scrollTop=0;};
    useEffect(()=>{const onClick=e=>{const a=e.target.closest && e.target.closest('.pilotage a[href]');if(!a)return;const href=a.getAttribute('href');if(href==='#'||href.startsWith('#projet/')){e.preventDefault();setHash(href==='#'?'':href);}else if(href==='/kanban'){e.preventDefault();host.navigate('/kanban');}};document.addEventListener('click',onClick,true);return()=>document.removeEventListener('click',onClick,true);},[]);
    const [data,setData]=useState(null),[error,setError]=useState('');
    useEffect(()=>{if(!data || matchMedia('(prefers-reduced-motion: reduce)').matches)return;const nodes=document.querySelectorAll('.flight');if(!nodes.length)return;const animation=MotionMini.animate(nodes,{opacity:[0.6,1]},{duration:0.7});return()=>animation.cancel();},[data,hash]);
    const reload=useCallback(async()=>{try{setData(await SDK.fetchJSON(API+'overview'));setError('');}catch(e){setError(readError(e));}},[]);
    useEffect(()=>{reload();const timer=setInterval(()=>{if(!Array.from(document.querySelectorAll('.pilotage textarea')).some(a=>a===document.activeElement||a.value.trim()))reload();},60000);return()=>clearInterval(timer);},[reload]);
    if(!data)return h('div',{className:'pilotage'},h('div',{className:'wrap'},error?text(error):'Lecture en cours…',error&&button('Réessayer',reload)));
    boardNames=data.boards||{};const parked=data.de_cote||[];
    if(hash.startsWith('#projet/'))return h('div',{className:'pilotage'},h('div',{className:'wrap'},h(Ops,{slug:decodeURIComponent(hash.slice(8)),parked,reloadOverview:reload})),h(Ask,{projects:data.projects||[],reload}));
    const dt=new Date(data.generated_at*1000);
    return h('div',{className:'pilotage'},h('div',{className:'wrap'},h('header',{className:'top'},h('div',null,h('h1',null,'Pilotage'),h('span',{className:'eyebrow'},'TOUR DE CONTRÔLE')),h('div',{className:'meta'},'v'+VERSION,' · situation à ',fmt(dt,{hour:'numeric',minute:'2-digit'}).replace(':',' h '))),error&&h('p',{role:'alert'},text(error)),h(Products,{parked}),h(Deck,{items:data.a_toi,profiles:data.profiles,reload}),h(News,{projects:data.projets,reload,parked}),h('section',{className:'section'},h('details',null,h('summary',null,h('h2',null,'À trier ',h('span',{className:'count'},data.a_trier.length))),...data.a_trier.map(i=>h(Row,{key:i.board+i.task_id,item:i,triage:true,profiles:data.profiles,reload})))),parked.length>0&&h('section',{className:'section'},h('h2',null,'De côté'),...parked.map(p=>h('div',{className:'parked-row',key:p.slug},h('strong',null,text(p.name)),h('span',null,p.until?text('jusqu’au '+fmt(new Date(typeof p.until==='number'?p.until*1000:p.until),{day:'numeric',month:'long'})):'sans date',' · ',text((p.attend||0)+' question'+((p.attend||0)>1?'s':'')+' en attente')),h(ProjectPark,{slug:p.slug,parked:true,reload})))),data.hors_projet.length>0&&h('section',{className:'section'},h('details',null,h('summary',null,h('h2',null,'Hors projet ',h('span',{className:'count'},data.hors_projet.length))),...data.hors_projet.map(i=>h('p',{key:i.board+i.task_id},text(i.title),' · ',link(i.board,i.task_id,'Ouvrir dans le Kanban')))))),h(Ask,{projects:data.projects||[],reload}));
  }
  // The Webapp page is a pane, not the document: Pilotage scrolls inside it.
  function Page() { return h('div',{className:'pilotage-scroll'},h(Body)); }

const CSS = "\n.pilotage-scroll{height:100%;overflow:auto;background:#0b141a}.pilotage{--bg:#0b141a;--panel:#111f26;--line:#344049;--ink:#f3e9d3;--muted:#a9aaa0;--amber:#e7ad5a;--red:#e86c4d;color:var(--ink);background:var(--bg);font:13px/1.5 'JetBrains Mono',ui-monospace,monospace;min-height:100%}.pilotage *{box-sizing:border-box;min-width:0}.pilotage .wrap{max-width:1460px;margin:auto;padding:0 36px 100px}.pilotage a{color:inherit;overflow-wrap:anywhere}.pilotage button,.pilotage select,.pilotage textarea{font:inherit}.pilotage button{cursor:pointer}.pilotage h1,.pilotage h2,.pilotage h3{font-family:Fraunces,Georgia,serif;font-weight:500;line-height:1.15;margin:0}.pilotage h1{font-size:38px}.pilotage h2{font-size:30px}.pilotage h3{font-size:22px}.pilotage p{margin:8px 0;overflow-wrap:anywhere}.pilotage .top{display:flex;align-items:center;justify-content:space-between;gap:15px;border-bottom:1px solid var(--line);padding:20px 0}.pilotage .top>div:first-child{display:flex;align-items:baseline;gap:14px}.pilotage .eyebrow,.pilotage .meta,.pilotage .caption{color:var(--muted);font-size:10px;letter-spacing:.08em}.pilotage .eyebrow{color:var(--amber);margin-bottom:6px}.pilotage .section{border:1px solid var(--line);background:var(--panel);margin-top:20px;padding:20px}.pilotage .section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.pilotage .btn,.pilotage .ask-open,.pilotage .ask-x{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 12px;border:1px solid #77847c;background:transparent;color:inherit;text-decoration:none}.pilotage .btn:hover{background:#ffffff12}.pilotage .btn.primary,.pilotage .ask-open{background:var(--red);border-color:var(--red);color:#171d1b;font-weight:bold}.pilotage :focus-visible{outline:2px solid var(--amber);outline-offset:2px}.pilotage .product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--line)}.pilotage .product-tile{background:#14232a;padding:14px}.pilotage .parked{opacity:.6}.pilotage .product-name a,.pilotage a.pp-name{text-decoration:none}.pilotage .product-name a:hover,.pilotage a.pp-name:hover{text-decoration:underline}.pilotage .product-name{display:flex;justify-content:space-between;gap:8px;font:20px Fraunces,Georgia,serif;min-height:48px}.pilotage .product-name small{font:10px ui-monospace;color:var(--amber)}.pilotage .pp-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.pilotage .product-tile .pp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .pp-kpi{border-top:1px solid var(--line);padding:7px 0;display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--muted)}.pilotage .pp-kpi strong{font-size:16px;color:var(--ink);overflow-wrap:anywhere}.pilotage .pp-kpi small{font-size:9px}.pilotage .meter{height:7px;position:relative;background:#26383c;overflow:hidden}.pilotage .meter i{position:absolute;height:3px;left:0;display:block}.pilotage .ghostbar{top:0;background:repeating-linear-gradient(90deg,#9aa49a 0 2px,transparent 2px 4px)}.pilotage .fillbar{bottom:0;background:repeating-linear-gradient(90deg,#e7ad5a 0 3px,transparent 3px 4px);transform-origin:left;animation:fill 2s ease-out}.pilotage .deck{background:#e9dfc9;color:#18262a;border-left:5px solid var(--red);padding:24px}.pilotage .deck .q{font:27px/1.2 Fraunces,Georgia,serif;margin:14px 0}.pilotage .deck .sub{color:#455952}.pilotage .ptag{font-weight:bold;color:#934d36}.pilotage .acts,.pilotage .reply,.pilotage .deck-nav,.pilotage .op-actions,.pilotage .op-links{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.pilotage .deck-nav{justify-content:space-between;align-items:center;border-top:1px solid #aeb4a3;padding-top:12px}.pilotage textarea,.pilotage select{background:#f8f2e7;color:#18262a;border:1px solid #77847c;padding:10px;max-width:100%;min-height:44px}.pilotage textarea{width:100%;min-height:90px}.pilotage .menu{position:relative}.pilotage .menu-list{position:absolute;z-index:5;right:0;top:100%;background:#213239;color:#f3e9d3;border:1px solid #76847c;min-width:150px;padding:5px;box-shadow:0 8px 15px #0008}.pilotage .menu-list>*{width:100%;justify-content:flex-start}.pilotage .compact-list{display:grid}.pilotage .compact-list button{text-align:left;padding:13px;background:none;border:0;border-bottom:1px solid var(--line);color:inherit;min-height:44px}.pilotage .board-head,.pilotage .pp-row{display:grid;grid-template-columns:1.2fr .65fr 1.6fr 1fr 1fr auto;gap:14px;align-items:start}.pilotage .board-head{font-size:9px;color:var(--muted);padding:12px;border-bottom:1px solid var(--line)}.pilotage .pp-row{padding:14px 10px;border-bottom:1px solid var(--line);font-size:11px}.pilotage .pp-name{font-weight:bold;font-size:13px;color:var(--ink)}.pilotage .flight{color:var(--amber);background:#263336;padding:6px;font-weight:bold;animation:flap 1s ease-out}.pilotage .flight.toi{color:var(--red)}.pilotage .mobile-label{display:none}.pilotage .news p{border-bottom:1px solid var(--line);padding:12px 0}.pilotage time,.pilotage .none{color:var(--muted)}.pilotage details summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.pilotage details summary:before{content:'▸';color:var(--amber);margin-right:12px}.pilotage details[open] summary:before{content:'▾'}.pilotage .count{font:12px ui-monospace;color:var(--red)}.pilotage .parked-row{display:flex;align-items:center;gap:20px;flex-wrap:wrap;border-top:1px solid var(--line);padding:12px}.pilotage .op-back{display:inline-flex;align-items:center;min-height:50px;color:var(--amber)}.pilotage .op-page>h1{font-size:48px;margin:12px 0}.pilotage .op-page>.pp-kpis{margin:25px 0}.pilotage .op-objective{max-width:850px}.pilotage .op-aspect{display:grid;grid-template-columns:220px minmax(0,1fr);gap:8px 20px;border:1px solid #46534e;background:#18282d;padding:20px;margin-top:8px}.pilotage .op-aspect>*:not(.op-aspect-head){grid-column:2}.pilotage .op-state{color:var(--amber);font-size:11px}.pilotage .op-manque{color:var(--red)}.pilotage .op-numbers{display:flex;gap:8px;flex-wrap:wrap}.pilotage .op-number{border:1px solid var(--line);padding:8px;display:grid}.pilotage .op-number span,.pilotage .op-number small,.pilotage .op-muted{color:var(--muted)}.pilotage .op-checks,.pilotage .op-next ul{padding-left:20px}.pilotage .op-link{display:grid}.pilotage .ask-fab{position:fixed;right:18px;bottom:18px;z-index:20}.pilotage .ask-panel{background:#18282d;border:1px solid #76847c;padding:16px;width:min(380px,calc(100vw - 36px));margin-bottom:8px;box-shadow:0 8px 25px #0008}.pilotage .ask-head{display:flex;justify-content:space-between;align-items:center}.pilotage .ask-form{display:grid;gap:8px}.pilotage .ask-x{font-size:20px}.pilotage .top:after,.pilotage .op-page:before{content:'';position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,transparent 0%,#a87d45 50%,transparent 100%);background-size:140px 100%;background-repeat:no-repeat;animation:scan 12s linear infinite}.pilotage .top,.pilotage .op-page{position:relative}@keyframes scan{from{background-position:0 0}to{background-position:100% 0}}@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes flap{from{transform:rotateX(70deg)}to{transform:rotateX(0)}}@media(prefers-reduced-motion:reduce){.pilotage .top:after,.pilotage .op-page:before{animation-duration:20s}.pilotage .flight,.pilotage .fillbar{animation:none}.pilotage-scroll{scroll-behavior:auto}}@media(max-width:850px){.pilotage .wrap{padding:0 14px 90px}.pilotage .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .board-head{display:none}.pilotage .pp-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:16px 0}.pilotage .pp-row>div:not(.park){grid-column:1/-1}.pilotage .mobile-label{display:block;color:var(--muted)}.pilotage .op-aspect{display:block}.pilotage .op-aspect>*{margin-top:12px}.pilotage .pp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:430px){.pilotage .top{align-items:flex-start}.pilotage .top>div:first-child{display:block}.pilotage .top h1{font-size:29px}.pilotage .meta{text-align:right}.pilotage .section{padding:14px}.pilotage h2{font-size:25px}.pilotage .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .product-tile{padding:9px}.pilotage .product-tile .pp-kpis{grid-template-columns:1fr 1fr}.pilotage .product-name{font-size:16px}.pilotage .deck{padding:16px}.pilotage .deck .q{font-size:23px}.pilotage .op-page>h1{font-size:38px}}\n";

export default {
  id: 'pilotage',
  name: 'Pilotage',
  description: 'Ça en est où ? Produits publics, ce qui attend ta réponse, les projets et leur frise.',
  register(ctx) {
    rest = ctx.rest;
    storage = ctx.storage;
    const style = document.createElement('style');
    style.dataset.plugin = 'pilotage';
    style.textContent = CSS + `.pilotage .project-history{grid-column:1/-1}.pilotage .project-history .frise{display:none}.pilotage .project-history .project.open .frise{display:block}.pilotage .project-history .frise-bar{display:none}.pilotage .project-history .toggle{min-height:44px;background:transparent;color:inherit;border:1px solid #77847c}.pilotage .project-history .field{margin:12px 0}.pilotage .project-history .label{color:#a9aaa0}.pilotage .project-history .day{border-top:1px solid #344049;padding:10px 0}@media(max-width:430px){.pilotage .product-grid{grid-template-columns:1fr}.pilotage .product-tile .pp-kpis{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.pilotage .product-name{min-height:0;margin-bottom:4px}.pilotage .pp-kpi strong{font-size:11px}.pilotage .product-tile .pp-kpi{font-size:9px}.pilotage .product-tile .pp-kpi small{font-size:8px}.pilotage .project-history .frise-bar{display:none}}`;
    style.textContent += `
.pilotage-scroll{height:calc(100% - 78px);overflow:auto}.pilotage .wrap{padding-bottom:120px}.pilotage .mobile-product{display:none}
.pilotage .product-tile .pp-kpis{display:block}.pilotage .product-tile .pp-kpi{display:grid;grid-template-columns:1fr auto auto;align-items:baseline;gap:4px 6px}.pilotage .product-tile .pp-kpi strong{font:600 14px 'JetBrains Mono',ui-monospace,monospace;text-align:right;animation:flap 1s ease-out}.pilotage .product-tile .pp-kpi strong:first-of-type:last-child{font-size:10px;color:var(--muted)}.pilotage .product-tile .meter{grid-column:1/-1}.pilotage .product-tile .pp-kpi small{text-align:right}
.pilotage .project-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line)}.pilotage .pp-row.project-card{display:block;background:#14232a;padding:14px 18px;border:0;min-width:0}.pilotage .project-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.pilotage .project-card-head .btn{font-size:10px;padding:4px 6px}.pilotage .project-state{color:var(--amber);font-size:10px;margin-top:3px}.pilotage .project-state.toi{color:var(--red)}.pilotage .project-state.rien{color:#a7afa8}.pilotage .project-state:before{content:'●';margin-right:7px}.pilotage .project-card .last-delivery{color:var(--muted);font-size:11px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.pilotage .project-card time{font-size:10px}.pilotage .project-history summary{font-size:10px;color:var(--muted)}
@media(max-width:850px){.pilotage .project-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.pilotage .wrap{padding-bottom:110px}.pilotage .desktop-product{display:none}.pilotage .mobile-product{display:block}.pilotage .product-grid{grid-template-columns:1fr}.pilotage .product-tile{padding:0 10px}.pilotage .mobile-product summary{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center;min-height:44px;font-size:10px}.pilotage .mobile-product summary:before{margin-right:0}.pilotage .mobile-product summary strong{font:600 12px 'JetBrains Mono',ui-monospace,monospace}.pilotage .mobile-product summary{display:grid;grid-template-columns:auto 1fr;padding:6px 0}.pilotage .mobile-product summary strong{grid-column:2}.pilotage .mobile-product .compact-metrics{grid-column:2;display:flex;flex-wrap:wrap;gap:0 10px;color:var(--muted)}.pilotage .section-head{flex-wrap:wrap}.pilotage .section-head h2{flex:1 1 220px}.pilotage .compact-metrics{display:flex;gap:3px 8px;flex-wrap:wrap;color:var(--muted);font-size:9px}.pilotage .mobile-product .pp-kpis{display:block}.pilotage .project-grid{grid-template-columns:1fr}.pilotage .pp-row.project-card{padding:10px 12px}.pilotage .project-card .last-delivery{margin:4px 0}.pilotage .project-history summary{min-height:30px}}
@media(prefers-reduced-motion:reduce){.pilotage .product-tile .pp-kpi strong{animation:none}}
`;
    document.head.appendChild(style);
    const font=document.createElement('link');font.rel='stylesheet';font.href='https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=JetBrains+Mono:wght@400;500;600;700&display=swap';document.head.appendChild(font);ctx.onDispose(()=>font.remove());
    ctx.onDispose(() => style.remove());
    ctx.registerMany([
      {id:'page', area:ROUTES_AREA, title:'Pilotage', data:{path:'/pilotage'}, render:() => h(Page)},
      {id:'nav', area:SIDEBAR_NAV_AREA, order:40, data:{codicon:'pulse', label:'Pilotage', path:'/pilotage'}}
    ]);
    // Bookmark and Homarr link: `/?pilotage`. A `#/pilotage` deep link does not survive a cold start
    // (the app redirects unknown routes before disk plugins load), a query parameter does.
    const query = new URLSearchParams(location.search);
    if (query.has('pilotage')) {
      query.delete('pilotage');
      history.replaceState(history.state, '', location.pathname + (query.size ? '?' + query : '') + location.hash);
      setTimeout(() => host.navigate('/pilotage'), 0);
    }
  }
};
