// Pilotage, « Ça en est où ? », as a page of the Hermes Webapp (desktop plugin SDK, disk mode).
// Desktop half of the `pilotage` package (plugin.yaml): `hermes plugins install` + `update` bring it
// to ~/.hermes/desktop-plugins/pilotage/ (docs/pilotage.md). Reads
// /api/plugins/pilotage/* (dashboard/plugin_api.py) through ctx.rest, like the Kanban plugin.
// Loaded uncompiled: no JSX; imports only @hermes/plugin-sdk and react.
import { host, ROUTES_AREA, SIDEBAR_NAV_AREA } from '@hermes/plugin-sdk'
import { createElement as h, useCallback, useEffect, useState } from 'react'

  const API = '/api/plugins/pilotage/';
  const VERSION = '1.1.1'; // same as plugin.yaml: shown in the header, tells which update the client runs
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
    return h('a', {href:'#/kanban', className:label ? '' : 'ref', title:'Carte ' + ref(board, id), onClick:e => { e.preventDefault(); openInKanban(board, id); }}, label || ref(board, id));
  }
  function button(label, fn, cls, disabled) {
    return h('button', {type:'button', className:cls || 'btn', onClick:fn, disabled:!!disabled}, text(label));
  }
  function Menu({label, children, disabled}) {
    const [open,setOpen] = useState(false);
    return h('div',{className:'menu'}, button(label,()=>setOpen(!open),'btn ghost',disabled), open && h('div',{className:'menu-list',onClick:()=>setOpen(false)},children));
  }
  function Row({item, triage, profiles, reload}) {
    const [mode,setMode] = useState(''), [value,setValue] = useState(''), [pending,setPending] = useState(false), [message,setMessage] = useState('');
    async function action(name, extra) {
      setPending(true); setMessage('');
      try {
        await SDK.fetchJSON(API + name, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({board:item.board,task_id:item.task_id},extra || {}))});
        setValue(''); setMode(''); setMessage('C’est fait.');
        await reload();
      } catch (e) { setMessage(e.message || 'Une erreur est survenue.'); }
      finally { setPending(false); }
    }
    const park = h(Menu,{label:'Mettre de côté ▾',disabled:pending},
      button('1 mois',()=>action('park',{months:1})), button('3 mois',()=>action('park',{months:3})), button(triage ? 'Jamais' : 'Sans date',()=>action('park',{months:null})));
    const extra = triage ? [button('Reprendre',()=>action('resume'),'btn primary',pending),park,button('Abandonner',()=>setMode('abandon'),'btn ghost',pending)] : [
      button('Répondre',()=>setMode(mode === 'reply' ? '' : 'reply'),'btn primary',pending),
      h(Menu,{label:'Plus',disabled:pending},button('Relancer',()=>action('reply',{text:''})),button('Réaffecter',()=>setMode('reassign')),button('Mettre de côté',()=>setMode('park')),link(item.board,item.task_id,'Ouvrir dans le Kanban'))];
    return h('div',{className:'ask' + (mode === 'reply' || mode === 'abandon' ? ' open' : '')},
      h('div',{className:'ptag'},text(item.project)),
      h('div',null,h('div',{className:'q'},text(triage ? item.idea : item.question)),h('div',{className:'sub'},text([triage ? item.source : item.sub, triage ? '' : [item.assignee, item.since ? 'depuis ' + when(item.since) : ''].filter(Boolean).join(', ')].filter(Boolean).join(' · ')),' ',link(item.board,item.task_id))),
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
      } catch (e) { setMessage(e.message || 'Envoi impossible.'); }
      finally { setPending(false); }
    }
    const close = () => { setOpen(false); setSent(null); setMessage(''); };
    return h('div',{className:'ask-fab'},
      open && h('div',{className:'ask-panel',role:'dialog','aria-label':'Une demande'},
        h('div',{className:'ask-head'},h('h3',null,'Une demande\u00a0?'),h('button',{type:'button',className:'ask-x','aria-label':'Fermer',onClick:close},'×')),
        sent ? h('div',{className:'ask-sent',role:'status'},h('p',{className:'ok'},'Demande envoyée.'),h('p',null,text('Elle part chez builder. Si elle n’est pas claire, sa question arrivera dans « À toi ».')),
            h('div',{className:'ask-row'},link(sent.board,sent.task_id,'Voir la carte ' + ref(sent.board,sent.task_id)),button('Une autre',()=>setSent(null),'btn'))) :
        h('div',{className:'ask-form'},
          h('textarea',{value,autoFocus:true,disabled:pending,placeholder:'Ce que tu veux voir changer, avec tes mots',onChange:e=>setValue(e.target.value),onKeyDown:e=>{if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && value.trim()) send();}}),
          h('select',{value:project,disabled:pending,onChange:e=>setProject(e.target.value),'aria-label':'Projet'},h('option',{value:''},'Sans projet'),...projects.map(p=>h('option',{key:p.slug,value:p.slug},text(p.name)))),
          message && h('p',{className:'ask-err',role:'alert'},text(message)),
          button(pending ? 'Envoi…' : 'Envoyer',send,'btn primary',pending || !value.trim()))),
      h('button',{type:'button',className:'ask-open','aria-expanded':open,onClick:()=>open ? close() : setOpen(true)},open ? 'Fermer' : text('Une demande ?')));
  }
  const metrics = [['visites','Visites'],['actions','Actions'],['inscrits','Inscrits'],['prospects','Prospects'],['retours','Retours']];
  function Kpis({values}) {
    return h('div',{className:'pp-kpis'},...metrics.map(([key,label])=>{const k=values[key] || {}; return h('div',{className:'pp-kpi',key,title:k.missing || k.source || ''},h('span',null,text(k.label || label)),h('strong',null,k.missing ? '—' : k.week),!k.missing && h('small',null,'sem. passée : ',k.before));}));
  }
  function Products() {
    const [data,setData]=useState(null), [error,setError]=useState(''), [busy,setBusy]=useState(false);
    const load=useCallback(async()=>{setBusy(true);try {setData(await SDK.fetchJSON(API+'products'));setError('');} catch(e){setError(readError(e));} finally {setBusy(false);}},[]);
    useEffect(()=>{load();},[load]);
    return h('section',{className:'section pp-section'},h('div',{className:'section-head'},h('h2',null,'Produits publics'),button('Actualiser',load,'btn',busy)),h('p',{className:'pp-caption'},'7 derniers jours'),busy && !data ? h('p',null,'Lecture des chiffres…') : error ? h('p',{role:'alert'},text(error)) : data && h('div',{className:'pp-list'},...data.products.map(p=>h('article',{className:'pp-row',key:p.slug},h('div',null,h('a',{className:'pp-name',href:'#projet/'+encodeURIComponent(p.slug)},text(p.name)),h('div',null,h(Mode,{mode:p.mode}))),h(Kpis,{values:p.kpis}),p.objective && h('p',{className:'pp-objective',title:p.objective},text(p.objective))))));
  }
  function Mode({mode}) { return h('span',{className:'op-mode' + (mode ? '' : ' op-muted')},text(mode ? 'Mode '+mode.mode+' — '+mode.label : 'Mode non choisi')); }
  function Aspect({item,slug,reload}) {
    const [busy,setBusy]=useState(false), [error,setError]=useState(''), [created,setCreated]=useState(null);
    async function create() {
      setBusy(true);setError('');
      try { const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug)+'/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({aspect:item.key})}); setCreated(result); await reload(); }
      catch(e) {setError(e.message || 'Création impossible.');} finally {setBusy(false);}
    }
    const states={ok:'Fait',encours:'En cours',manque:'Manque',na:'Sans objet'};
    const status={running:'En cours',ready:'Prête',todo:'À faire',review:'En revue',blocked:'Bloquée',triage:'À trier',scheduled:'Reportée',done:'Terminée'};
    return h('article',{className:'op-aspect'},h('div',{className:'op-aspect-head'},h('h3',null,text(item.label)),h('span',{className:'op-state op-'+item.state},states[item.state])),h('p',null,text(item.summary)),
      item.numbers.length>0 && h('div',{className:'op-numbers'},...item.numbers.map((n,i)=>h('div',{key:i,className:'op-number'},h('span',null,text(n.label)),h('strong',null,text(n.value)),n.before != null && h('small',null,text('sem. passée : '+n.before))))),
      item.checks.length>0 && h('ul',{className:'op-checks'},...item.checks.map((c,i)=>h('li',{key:i},h('span',{'aria-label':c.ok === null ? 'À vérifier' : c.ok ? 'Oui' : 'Non'},c.ok === null ? '…' : c.ok ? '✓' : '✗'),' ',text(c.label),c.detail && h('small',null,' — ',text(c.detail))))),
      item.cards.length>0 && h('div',{className:'op-next'},h('strong',null,'Ensuite'),h('ul',null,...item.cards.map(c=>h('li',{key:c.board+c.task_id},link(c.board,c.task_id,text(c.title)),' ',h('small',null,text(status[c.status] || c.status)))))),
      h('div',{className:'op-actions'},...item.links.map((l,i)=>h('a',{key:i,className:'btn',href:l.url,target:'_blank',rel:'noopener'},text(l.label))),item.create && !created && button('Créer la carte : '+item.create.title,create,'btn primary',busy)),
      created && h('p',{role:'status'},'Carte créée · ',link(created.board,created.task_id,'Voir la carte')),error && h('p',{role:'alert'},text(error)));
  }
  function Ops({slug}) {
    const [data,setData]=useState(null), [error,setError]=useState('');
    const load=useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug));setData(result);setError('');} catch(e){setError(readError(e));}},[slug]);
    useEffect(()=>{setData(null);load();},[load]);
    if(error && !data) return h('div',null,h('a',{href:'#'},'← Tous les projets'),h('p',{role:'alert'},text(error)));
    if(!data) return h('div',null,h('a',{href:'#'},'← Tous les projets'),h('p',null,'Vérifications en cours…'));
    const labels={site:'Site',admin:'Admin',database:'Base de données',logs:'Logs',users:'Utilisateurs',analytics:'Analytics',repo:'Dépôt'};
    return h('div',{className:'op-page'},h('a',{href:'#',className:'op-back'},'← Tous les projets'),h('h1',null,text(data.name)),data.site && h('p',null,h('a',{href:data.site,target:'_blank',rel:'noopener'},data.site.replace(/^https?:\/\//,"").replace(/\/$/,""))),h(Mode,{mode:data.mode}),data.objective && h('p',{className:'op-objective'},text(data.objective)),h('p',{className:'pp-caption'},'7 derniers jours'),h(Kpis,{values:data.kpis}),h('section',{className:'section'},h('h2',null,'Liens'),h('div',{className:'op-links'},...Object.entries(labels).map(([key,label])=>{const l=data.links[key];return h('div',{className:'op-link',key},l.url ? h('a',{className:'btn',href:l.url,target:'_blank',rel:'noopener'},label) : h('span',{className:'btn op-muted',title:l.missing},label),l.missing && h('small',null,text(l.missing)));}))),h('section',{className:'section'},h('h2',null,'Pilotage par aspect'),h('div',{className:'op-grid'},...(data.aspects || []).map(item=>h(Aspect,{key:item.key,item,slug,reload:load})))));
  }
  function readError(e) {
    const message=String((e && e.message) || '');
    return /\b404\b/.test(message) ? 'Cette partie s’affichera au prochain redémarrage de Hermes.' : message || 'Lecture impossible.';
  }
  function Body() {
    // The app route is the URL hash (HashRouter): the open project lives in plugin storage,
    // and the page's own `#projet/<slug>`, `#` and `/kanban` links are caught here.
    const [hash,setHashState]=useState(()=>storage.get('page',''));
    const setHash=next=>{setHashState(next);storage.set('page',next);const root=document.querySelector('.pilotage-scroll');if(root) root.scrollTop=0;};
    useEffect(()=>{const onClick=e=>{const a=e.target.closest && e.target.closest('.pilotage a[href]');if(!a) return;const href=a.getAttribute('href');
      if(href==='#'||href.startsWith('#projet/')){e.preventDefault();setHash(href==='#'?'':href);} else if(href==='/kanban'){e.preventDefault();host.navigate('/kanban');}};
      document.addEventListener('click',onClick,true);return ()=>document.removeEventListener('click',onClick,true);},[]);
    const [data,setData] = useState(null), [error,setError] = useState('');
    const reload = useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'overview');setData(result);setError('');} catch(e){setError(e.message || 'Lecture impossible.');}},[]);
    useEffect(()=>{reload();const timer=setInterval(()=>{const areas=Array.from(document.querySelectorAll('.pilotage textarea'));if (!areas.some(a=>a === document.activeElement || a.value.trim())) reload();},60000);return ()=>clearInterval(timer);},[reload]);
    if (error && !data) return h('div',{className:'pilotage'},h('div',{className:'wrap'},h('p',null,text(error)),button('Réessayer',reload)));
    if (!data) return h('div',{className:'pilotage'},h('div',{className:'wrap'},'Lecture du Kanban…'));
    boardNames = data.boards || {};
    if (hash.startsWith('#projet/')) return h('div',{className:'pilotage'},h('div',{className:'wrap'},h(Ops,{slug:decodeURIComponent(hash.slice(8))})),h(Ask,{projects:data.projects || [],reload}));
    let dt=new Date(data.generated_at*1000), date=fmt(dt,{weekday:'long',day:'numeric',month:'long'}); date=date.charAt(0).toUpperCase()+date.slice(1);
    return h('div',{className:'pilotage'},h('div',{className:'wrap'},
      h('header',{className:'top'},h('div',null,h('div',{className:'kicker'},'Pilotage'),h('h1',null,text('Ça en est où ?'))),h('div',{className:'meta'},date,' · lu en direct à ',fmt(dt,{hour:'numeric',minute:'2-digit'}).replace(':',' h '),h('br'),h('a',{href:'/kanban'},'Ouvrir le Kanban'),' · v'+VERSION)),
      error && h('p',{role:'alert'},text(error),' ',button('Réessayer',reload)),
      h(Products),
      h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'À toi ',data.a_toi.length>0 && h('span',{className:'count'},data.a_toi.length))),h('div',{className:'panel'},data.a_toi.length ? data.a_toi.map(i=>h(Row,{key:i.board+':'+i.task_id,item:i,profiles:data.profiles,reload})) : h('div',{className:'empty big'},"Rien n'attend de toi.")),
        h('div',{className:'subhead'},h('h3',null,'À trier'),data.a_trier.length>0 && h('span',{className:'count',style:{background:'var(--ink-2)'}},data.a_trier.length)),data.a_trier.length ? h('div',{className:'panel'},...data.a_trier.map(i=>h(Row,{key:i.board+':'+i.task_id,item:i,triage:true,profiles:data.profiles,reload}))) : h('p',{className:'empty small'},'Rien à trier.')),
      h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'Projets')),...data.projets.map(p=>h(Project,{key:p.id,p}))),
      data.autres.length>0 && h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'Autres projets')),h('div',{className:'panel others'},...data.autres.map(p=>h('div',{className:'row',key:p.id},h('div',{className:'name'},text(p.name)),h('div',null,text(p.text),' ',h('span',{className:'when'},when(p.at))),pill(p.status))))),
      data.hors_projet.length>0 && h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'Hors projet')),h('p',{className:'section-note'},'Ces cartes ne sont rattachées à aucun projet.'),h('div',{className:'panel others'},...data.hors_projet.map(i=>h('div',{className:'row',key:i.board+':'+i.task_id},h('div',{className:'name'},text(i.title)),h('span',null,({running:'En cours',blocked:'En attente',ready:'Prête',todo:'À faire',review:'En revue',triage:'À trier'})[i.status] || 'En cours'),link(i.board,i.task_id)))))),
      h(Ask,{projects:data.projects || [],reload}));
  }
  // The Webapp page is a pane, not the document: Pilotage scrolls inside it.
  function Page() { return h('div',{className:'pilotage-scroll'},h(Body)); }

const CSS = "@import url(\"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Newsreader:ital,wght@0,400;0,500;1,400&display=swap\");\n\n.pilotage{\n  --paper:#f6f3ec; --card:#fffdf8; --ink:#1d1d1b; --ink-2:#4a4740; --ink-3:#7a766c;\n  --line:#e3ddcf; --line-2:#efe9dc;\n  --forest:#2f5d46; --forest-bg:#e6efe8; --clay:#b5603b; --clay-bg:#f6e7de; --grey:#8a8578; --grey-bg:#eeebe4;\n  --serif:\"Newsreader\",Georgia,\"Times New Roman\",serif;\n  --sans:\"Inter\",system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;\n}\n.pilotage *{box-sizing:border-box}\n\n .pilotage{margin:0;font:15px/1.5 var(--sans);color:var(--ink);-webkit-font-smoothing:antialiased}\n.pilotage a{color:inherit}\n.pilotage a.ref{font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink-3);white-space:nowrap}\n.pilotage .ask .sub a.ref{display:block;margin-top:2px}\n.pilotage button{font:inherit;cursor:pointer}\n.pilotage .wrap{max-width:1120px;margin:0 auto;padding:28px 32px 64px}\n.pilotage .top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:1px solid var(--line);padding-bottom:18px;margin-bottom:28px}\n.pilotage .kicker{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--forest);font-weight:600}\n.pilotage h1{font:500 46px/1.05 var(--serif);margin:6px 0 0;letter-spacing:-.01em}\n.pilotage .meta{font-size:13px;color:var(--ink-3);text-align:right}\n.pilotage .meta a{color:var(--ink-2)}\n.pilotage h2{font:500 26px/1.2 var(--serif);margin:0;display:flex;align-items:center;gap:10px}\n.pilotage .count{font:600 13px/1 var(--sans);background:var(--clay);color:#fff;border-radius:999px;padding:4px 9px}\n.pilotage .section{margin-bottom:40px}\n.pilotage .section-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px}\n.pilotage .panel{background:var(--card);border:1px solid var(--line);border-radius:12px}\n.pilotage .ask{display:grid;grid-template-columns:150px 1fr auto;gap:18px;align-items:center;padding:16px 20px;border-top:1px solid var(--line-2)}\n.pilotage .ask:first-child{border-top:0}\n.pilotage .ptag{font-size:13px;font-weight:600;color:var(--ink-2)}\n.pilotage .ask .q{font-size:16px;line-height:1.45}\n.pilotage .ask .sub{font-size:13px;color:var(--ink-3);margin-top:3px}\n.pilotage .acts{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}\n.pilotage .btn{border:1px solid var(--line);background:#fff;border-radius:8px;padding:8px 14px;font-size:14px;font-weight:500;color:var(--ink);white-space:nowrap}\n.pilotage .btn:hover{border-color:var(--ink-3)}\n.pilotage .btn.primary{background:var(--ink);border-color:var(--ink);color:var(--paper)}\n.pilotage .btn.ghost{border-color:transparent;background:transparent;color:var(--ink-2);padding:8px 10px}\n.pilotage .reply{grid-column:2 / -1;display:none;gap:8px}\n.pilotage .ask.open .reply{display:flex}\n.pilotage .reply textarea{flex:1;min-height:64px;border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;background:#fff;resize:vertical}\n.pilotage .subhead{display:flex;align-items:baseline;gap:10px;margin:22px 0 10px}\n.pilotage .subhead h3{font:500 19px/1.2 var(--serif);margin:0}\n.pilotage .empty{padding:18px 20px;color:var(--ink-2)}\n.pilotage .empty.big{padding:30px 24px;font:400 26px/1.25 var(--serif);color:var(--forest)}\n.pilotage .empty.small{font-size:14px;color:var(--ink-3);padding:0}\n.pilotage .example-note{font-size:12px;color:var(--ink-3);margin:-4px 0 8px}\n.pilotage .project{background:var(--card);border:1px solid var(--line);border-radius:12px;margin-bottom:16px;overflow:hidden}\n.pilotage .p-head{display:flex;align-items:center;gap:14px;padding:18px 22px 4px}\n.pilotage .p-name{font:500 25px/1.15 var(--serif);margin:0}\n.pilotage .status{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;border-radius:999px;padding:4px 11px 4px 9px}\n.pilotage .status::before{content:\"\";width:8px;height:8px;border-radius:50%;background:currentColor}\n.pilotage .s-avance{color:var(--forest);background:var(--forest-bg)}\n.pilotage .s-toi{color:var(--clay);background:var(--clay-bg)}\n.pilotage .s-rien{color:var(--grey);background:var(--grey-bg)}\n.pilotage .p-head .spacer{flex:1}\n.pilotage .toggle{border:1px solid var(--line);background:#fff;border-radius:8px;padding:7px 12px;font-size:14px;font-weight:500;color:var(--ink-2)}\n.pilotage .toggle[aria-expanded=\"true\"]{background:var(--ink);color:var(--paper);border-color:var(--ink)}\n.pilotage .frise-bar{display:none;width:100%;border:0;border-top:1px solid var(--line-2);background:transparent;padding:13px 16px;font-size:14.5px;font-weight:600;color:var(--forest);text-align:left}\n.pilotage .frise-bar::after{content:\" ▾\"}\n.pilotage .frise-bar[aria-expanded=\"true\"]::after{content:\" ▴\"}\n.pilotage .goal{padding:2px 22px 0;font:italic 400 18px/1.4 var(--serif);color:var(--ink-2)}\n.pilotage .goal .tag{font:500 11px/1 var(--sans);font-style:normal;letter-spacing:.04em;color:var(--ink-3);border:1px dashed var(--line);border-radius:6px;padding:3px 6px;margin-left:8px;vertical-align:3px;white-space:nowrap}\n.pilotage .fields{display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr;gap:0;margin:16px 0 0;border-top:1px solid var(--line-2)}\n.pilotage .field{padding:14px 22px 16px;border-left:1px solid var(--line-2)}\n.pilotage .field:first-child{border-left:0}\n.pilotage .label{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);font-weight:600;margin-bottom:5px}\n.pilotage .field p{margin:0;font-size:14.5px;line-height:1.45}\n.pilotage .field p + p{margin-top:6px}\n.pilotage .when{display:block;font-size:12.5px;color:var(--ink-3);margin-top:3px}\n.pilotage .none{color:var(--ink-3)}\n.pilotage .me{color:var(--clay);font-weight:600}\n.pilotage .clients{display:flex;flex-wrap:wrap;gap:6px 22px;padding:11px 22px;border-top:1px solid var(--line-2);background:#fbf8f1;font-size:14px}\n.pilotage .clients .label{margin:0;align-self:center}\n.pilotage .clients b{font-weight:600}\n.pilotage .frise{display:none;border-top:1px solid var(--line);background:#fbf9f3;padding:6px 22px 18px}\n.pilotage .project.open .frise{display:block}\n.pilotage .day{display:grid;grid-template-columns:150px 1fr;gap:18px;padding:14px 0;border-top:1px solid var(--line-2)}\n.pilotage .day:first-child{border-top:0}\n.pilotage .day-label{font:500 17px/1.25 var(--serif)}\n.pilotage .day-label small{display:block;font:400 12.5px/1.4 var(--sans);color:var(--ink-3)}\n.pilotage .day ul{list-style:none;margin:0;padding:0}\n.pilotage .day li{position:relative;padding-left:16px;font-size:14.5px;line-height:1.5}\n.pilotage .day li + li{margin-top:7px}\n.pilotage .day li::before{content:\"\";position:absolute;left:0;top:.62em;width:6px;height:6px;border-radius:50%;background:var(--forest)}\n.pilotage .day li a{color:var(--ink-3);font-size:13px;text-decoration:none;border-bottom:1px solid var(--line);margin-left:4px;white-space:nowrap}\n.pilotage .who{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}\n.pilotage .chip{font-size:12px;color:var(--ink-2);background:var(--grey-bg);border-radius:999px;padding:2px 9px}\n.pilotage .frise-foot{font-size:13px;color:var(--ink-3);padding-top:8px}\n.pilotage .others .row{display:grid;grid-template-columns:170px 1fr auto;gap:16px;padding:12px 20px;border-top:1px solid var(--line-2);align-items:baseline;font-size:14.5px}\n.pilotage .others .row:first-child{border-top:0}\n.pilotage .others .name{font:500 17px/1.2 var(--serif)}\n.pilotage .others .when{display:inline;margin:0}\n\n\n\n\n\n\n\n@media (max-width:720px){\n.pilotage .wrap{padding:18px 16px 48px}\n.pilotage .top{flex-direction:column;align-items:flex-start;gap:6px}\n.pilotage .meta{text-align:left}\n.pilotage h1{font-size:36px}\n.pilotage .ask{grid-template-columns:1fr;gap:6px;padding:14px 16px}\n.pilotage .acts{justify-content:flex-start;margin-top:6px}\n.pilotage .acts .btn.primary{flex:1;text-align:center}\n.pilotage .reply{grid-column:1;flex-direction:column}\n.pilotage .p-head{flex-wrap:wrap;padding:16px 16px 2px;gap:8px 10px}\n.pilotage .p-head .spacer{display:none}\n.pilotage .toggle{display:none}\n.pilotage .frise-bar{display:block}\n.pilotage .goal{padding:4px 16px 0;font-size:17px}\n.pilotage .fields{grid-template-columns:1fr}\n.pilotage .field{border-left:0;border-top:1px solid var(--line-2);padding:12px 16px}\n.pilotage .field:first-child{border-top:0}\n.pilotage .clients{padding:11px 16px}\n.pilotage .frise{padding:4px 16px 16px}\n.pilotage .day{grid-template-columns:1fr;gap:6px}\n.pilotage .others .row{grid-template-columns:1fr;gap:2px;padding:12px 16px}\n  \n}\n\n.pilotage {background:var(--paper); min-height:100%;}\n.pilotage .menu {position:relative}\n.pilotage .menu-list {position:absolute;z-index:3;right:0;min-width:190px;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px;box-shadow:0 6px 20px #0002}\n.pilotage .menu-list button,.pilotage .menu-list a {display:block;width:100%;text-align:left;border:0;background:none;padding:8px;color:var(--ink);font:inherit;text-decoration:none;white-space:nowrap}\n.pilotage .menu-list button:hover,.pilotage .menu-list a:hover {background:var(--grey-bg)}\n.pilotage .feedback {grid-column:2 / -1;color:var(--forest);font-size:13px}.pilotage button:disabled{opacity:.55;cursor:wait}.pilotage select{max-width:100%;padding:8px;border:1px solid var(--line);border-radius:8px}.pilotage .section-note{color:var(--ink-3);font-size:13px}\n\n.pilotage .wrap{padding-bottom:104px}\n.pilotage .ask-fab{position:fixed;right:24px;bottom:24px;z-index:40;display:flex;flex-direction:column;align-items:flex-end;gap:12px}\n.pilotage .ask-open{border:0;border-radius:999px;background:var(--forest);color:#fff;padding:12px 20px;font:600 15px/1 var(--sans);box-shadow:0 8px 24px #1d1d1b33}\n.pilotage .ask-open[aria-expanded=\"true\"]{background:var(--ink)}\n.pilotage .ask-panel{width:360px;max-width:calc(100vw - 32px);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px 18px;box-shadow:0 14px 40px #1d1d1b2e}\n.pilotage .ask-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}\n.pilotage .ask-head h3{font:500 22px/1.2 var(--serif);margin:0}\n.pilotage .ask-x{border:0;background:none;font-size:22px;line-height:1;color:var(--ink-3);padding:2px 6px}\n.pilotage .ask-form{display:flex;flex-direction:column;gap:10px}\n.pilotage .ask-form textarea{min-height:110px;border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;background:#fff;resize:vertical}\n.pilotage .ask-form select{width:100%;background:#fff;font:inherit;font-size:14px}\n.pilotage .ask-form .btn.primary{align-self:flex-end}\n.pilotage .ask-err{margin:0;color:var(--clay);font-size:13px}\n.pilotage .ask-sent p{margin:0 0 8px;font-size:14px;color:var(--ink-2)}\n.pilotage .ask-sent .ok{font:500 20px/1.25 var(--serif);color:var(--forest)}\n.pilotage .ask-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px;font-size:14px}\n/* Produits publics et page de suivi */\n.pilotage .pp-caption{font-size:13px;color:var(--ink-3);margin:0 0 10px}\n.pilotage .pp-list{display:grid;gap:8px}\n.pilotage .pp-row{display:grid;grid-template-columns:minmax(140px,1fr) minmax(0,4fr);gap:2px 20px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 18px;min-width:0}\n.pilotage .pp-name{font:500 21px/1.2 var(--serif);color:var(--forest)}\n.pilotage .pp-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;min-width:0}\n.pilotage .pp-kpi{min-width:0;display:flex;flex-direction:column;font-size:12px;color:var(--ink-3);overflow-wrap:anywhere}\n.pilotage .pp-kpi strong{font:500 23px/1.2 var(--serif);color:var(--ink)}\n.pilotage .pp-kpi small{font-size:11px}\n.pilotage .pp-objective{grid-column:1/-1;margin:5px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink-3);font-size:12px}\n.pilotage .op-back{display:inline-block;margin-bottom:20px;color:var(--forest)}\n.pilotage .op-page h1{margin-bottom:14px}.pilotage .op-objective{font:italic 20px/1.4 var(--serif);color:var(--ink-2)}\n.pilotage .op-page>.pp-kpis{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:35px}\n.pilotage .op-page>.pp-kpis strong{font-size:32px}\n.pilotage .op-links{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}\n.pilotage .op-link{display:flex;flex-direction:column;align-items:flex-start;max-width:180px;gap:4px}\n.pilotage .op-link a{text-decoration:none}.pilotage .op-link small{font-size:11px;color:var(--ink-3)}\n.pilotage .op-muted{color:var(--grey);background:var(--grey-bg)}\n.pilotage .op-state{font-size:12px;font-weight:600;color:var(--grey)}\n.pilotage .op-state:before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:currentColor;margin-right:6px}\n.pilotage .op-ok{color:var(--forest)}.pilotage .op-encours,.pilotage .op-manque{color:var(--clay)}\n.pilotage .op-manque:before{background:transparent;border:1px solid currentColor}\n@media(max-width:720px){.pilotage .pp-row{grid-template-columns:1fr;padding:14px;gap:10px}.pilotage .pp-kpis{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.pilotage .pp-objective{grid-column:auto}.pilotage .op-item{grid-template-columns:1fr;gap:3px}.pilotage .op-page>.pp-kpis{padding:14px}.pilotage .op-page .section-head{gap:10px;flex-wrap:wrap}}\n\n/* Pilotage par aspect */\n.pilotage .op-page,.pilotage .op-page *{min-width:0;overflow-wrap:anywhere}\n.pilotage .op-mode{display:inline-block;font-size:12px;color:var(--forest);background:var(--forest-bg);border-radius:999px;padding:3px 9px;margin:5px 0}\n.pilotage .op-mode.op-muted{color:var(--grey);background:var(--grey-bg)}\n.pilotage .op-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}\n.pilotage .op-aspect{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}\n.pilotage .op-aspect-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}\n.pilotage .op-aspect h3{font:500 21px/1.2 var(--serif);margin:0}\n.pilotage .op-aspect p{margin:10px 0;color:var(--ink-2)}\n.pilotage .op-number{display:flex;flex-wrap:wrap;gap:4px 10px;border-top:1px solid var(--line-2);padding:5px 0;font-size:13px}\n.pilotage .op-number strong{margin-left:auto}\n.pilotage .op-number small,.pilotage .op-checks small,.pilotage .op-next small{color:var(--ink-3);font-size:12px;line-height:1.4}\n.pilotage .op-number small{flex-basis:100%;text-align:right}\n.pilotage .op-checks,.pilotage .op-next ul{padding-left:0;list-style:none;font-size:13px}.pilotage .op-checks li,.pilotage .op-next li{margin:5px 0}\n.pilotage .op-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.pilotage .op-actions .btn{white-space:normal;text-align:left;text-decoration:none;max-width:100%}\n@media(max-width:899px){.pilotage .op-grid{grid-template-columns:minmax(0,1fr)}}\n@media (max-width:720px){\n.pilotage .ask-fab{right:16px;bottom:16px}\n.pilotage .ask-panel{width:calc(100vw - 32px)}\n}\n\n.pilotage-scroll{height:100%;overflow:auto;background:var(--paper,#f6f3ec)}\n/* Webapp: keep « Une demande ? » above the status bar. */\n.pilotage .ask-fab{bottom:44px}\n";

export default {
  id: 'pilotage',
  name: 'Pilotage',
  description: 'Ça en est où ? Produits publics, ce qui attend ta réponse, les projets et leur frise.',
  register(ctx) {
    rest = ctx.rest;
    storage = ctx.storage;
    const style = document.createElement('style');
    style.dataset.plugin = 'pilotage';
    style.textContent = CSS;
    document.head.appendChild(style);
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
