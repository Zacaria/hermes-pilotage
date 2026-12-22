(function () {
  'use strict';
  const SDK = window.__HERMES_PLUGIN_SDK__;
  if (!SDK) return;
  const h = SDK.React.createElement;
  const {useState, useEffect, useCallback} = SDK.hooks;
  const webUrl = u => { try { if (typeof u !== 'string' || /[\s\x00-\x1f\x7f\\]/.test(u)) return null; const x = new URL(u); return (x.protocol === 'http:' || x.protocol === 'https:') && !x.username && !x.password && /^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(u) ? u : null; } catch (e) { return null; } };
  const API = '/api/plugins/pilotage/';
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
  const OPEN_KEY = 'pilotage.openTask';
  const store = (key, value) => { try { value ? sessionStorage.setItem(key, value) : sessionStorage.removeItem(key); } catch (_e) {} };
  function openPendingCard() {
    let id = null;
    try { id = sessionStorage.getItem(OPEN_KEY); } catch (_e) {}
    if (!id) return;
    const deadline = Date.now() + 15000;
    (function tick() {
      const card = location.pathname.startsWith('/kanban') && document.querySelector('[data-task-id="' + CSS.escape(id) + '"]');
      if (card) { store(OPEN_KEY, null); card.scrollIntoView({block:'center'}); card.click(); }
      else if (Date.now() < deadline) setTimeout(tick, 300);
      else store(OPEN_KEY, null);
    })();
  }
  openPendingCard();
  function link(board, id, label) {
    return h('a', {href:'/kanban', className:label ? '' : 'ref', title:'Carte ' + ref(board, id), onClick:() => {
      localStorage.setItem('hermes.kanban.selectedBoard', board); store(OPEN_KEY, id); setTimeout(openPendingCard, 0);
    }}, label || ref(board, id));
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
    return h('div',{className:'pp-kpis'},...metrics.map(([key,label])=>{const k=values[key] || {}; return h('div',{className:'pp-kpi',key,title:k.missing || k.source || ''},h('span',null,text(k.label || label)),h('strong',null,k.missing ? '—' : k.week),!k.missing && h('small',null,'sem. passée : ',k.before),key === 'actions' && h('small',{className:'usage-definition'},text((k.about && k.about.counts) || 'Définition absente du pilotage.json du produit'), ' · ', text('Source : ' + ((k.about && k.about.source) || '—'))));}));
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
      item.key === 'usage' && h('p',{className:'usage-definition'},text((item.about && item.about.counts) || 'Définition absente du pilotage.json du produit'), ' · ', text('Source : ' + ((item.about && item.about.source) || '—'))),
      item.numbers.length>0 && h('div',{className:'op-numbers'},...item.numbers.map((n,i)=>h('div',{key:i,className:'op-number'},h('span',null,text(n.label)),h('strong',null,text(n.value)),n.before != null && h('small',null,text('sem. passée : '+n.before))))),
      item.checks.length>0 && h('ul',{className:'op-checks'},...item.checks.map((c,i)=>h('li',{key:i},h('span',{'aria-label':c.ok === null ? 'À vérifier' : c.ok ? 'Oui' : 'Non'},c.ok === null ? '…' : c.ok ? '✓' : '✗'),' ',text(c.label),c.detail && h('small',null,' — ',text(c.detail))))),
      item.cards.length>0 && h('div',{className:'op-next'},h('strong',null,'Ensuite'),h('ul',null,...item.cards.map(c=>h('li',{key:c.board+c.task_id},link(c.board,c.task_id,text(c.title)),' ',h('small',null,text(status[c.status] || c.status)))))),
      h('div',{className:'op-actions'},...item.links.filter(l=>webUrl(l.url)).map((l,i)=>h('a',{key:i,className:'btn',href:l.url,target:'_blank',rel:'noopener'},text(l.label))),item.create && !created && button('Créer la carte : '+item.create.title,create,'btn primary',busy)),
      created && h('p',{role:'status'},'Carte créée · ',link(created.board,created.task_id,'Voir la carte')),error && h('p',{role:'alert'},text(error)));
  }
  function Ops({slug}) {
    const [data,setData]=useState(null), [error,setError]=useState('');
    const load=useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug));setData(result);setError('');} catch(e){setError(readError(e));}},[slug]);
    useEffect(()=>{setData(null);load();},[load]);
    if(error && !data) return h('div',null,h('a',{href:'#'},'← Tous les projets'),h('p',{role:'alert'},text(error)));
    if(!data) return h('div',null,h('a',{href:'#'},'← Tous les projets'),h('p',null,'Vérifications en cours…'));
    const labels={site:'Site',admin:'Admin',database:'Base de données',logs:'Logs',users:'Utilisateurs',analytics:'Analytics',repo:'Dépôt'};
    return h('div',{className:'op-page'},h('a',{href:'#',className:'op-back'},'← Tous les projets'),h('h1',null,text(data.name)),webUrl(data.site) && h('p',null,h('a',{href:data.site,target:'_blank',rel:'noopener'},data.site.replace(/^https?:\/\//,"").replace(/\/$/,""))),h(Mode,{mode:data.mode}),data.objective && h('p',{className:'op-objective'},text(data.objective)),h('p',{className:'pp-caption'},'7 derniers jours'),h(Kpis,{values:data.kpis}),h('section',{className:'section'},h('h2',null,'Liens'),h('div',{className:'op-links'},...Object.entries(labels).map(([key,label])=>{const l=data.links[key];return h('div',{className:'op-link',key},webUrl(l.url) ? h('a',{className:'btn',href:l.url,target:'_blank',rel:'noopener'},label) : h('span',{className:'btn op-muted',title:l.missing},label),l.missing && h('small',null,text(l.missing)));}))),h('section',{className:'section'},h('h2',null,'Pilotage par aspect'),h('div',{className:'op-grid'},...(data.aspects || []).map(item=>h(Aspect,{key:item.key,item,slug,reload:load})))));
  }
  function readError(e) {
    const message=String((e && e.message) || '');
    return /\b404\b/.test(message) ? 'Cette partie s’affichera au prochain redémarrage de Hermes.' : message || 'Lecture impossible.';
  }
  function Page() {
    const [hash,setHash]=useState(location.hash);
    useEffect(()=>{const update=()=>setHash(location.hash);window.addEventListener('hashchange',update);return ()=>window.removeEventListener('hashchange',update);},[]);
    const [data,setData] = useState(null), [error,setError] = useState('');
    const reload = useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'overview');setData(result);setError('');} catch(e){setError(e.message || 'Lecture impossible.');}},[]);
    useEffect(()=>{reload();const timer=setInterval(()=>{const areas=Array.from(document.querySelectorAll('.pilotage textarea'));if (!areas.some(a=>a === document.activeElement || a.value.trim())) reload();},60000);return ()=>clearInterval(timer);},[reload]);
    if (error && !data) return h('div',{className:'pilotage'},h('div',{className:'wrap'},h('p',null,text(error)),button('Réessayer',reload)));
    if (!data) return h('div',{className:'pilotage'},h('div',{className:'wrap'},'Lecture du Kanban…'));
    boardNames = data.boards || {};
    if (hash.startsWith('#projet/')) return h('div',{className:'pilotage'},h('div',{className:'wrap'},h(Ops,{slug:decodeURIComponent(hash.slice(8))})),h(Ask,{projects:data.projects || [],reload}));
    let dt=new Date(data.generated_at*1000), date=fmt(dt,{weekday:'long',day:'numeric',month:'long'}); date=date.charAt(0).toUpperCase()+date.slice(1);
    return h('div',{className:'pilotage'},h('div',{className:'wrap'},
      h('header',{className:'top'},h('div',null,h('div',{className:'kicker'},'Pilotage'),h('h1',null,text('Ça en est où ?'))),h('div',{className:'meta'},date,' · lu en direct à ',fmt(dt,{hour:'numeric',minute:'2-digit'}).replace(':',' h '),h('br'),h('a',{href:'/kanban'},'Ouvrir le Kanban'))),
      error && h('p',{role:'alert'},text(error),' ',button('Réessayer',reload)),
      h(Products),
      h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'À toi ',data.a_toi.length>0 && h('span',{className:'count'},data.a_toi.length))),h('div',{className:'panel'},data.a_toi.length ? data.a_toi.map(i=>h(Row,{key:i.board+':'+i.task_id,item:i,profiles:data.profiles,reload})) : h('div',{className:'empty big'},"Rien n'attend de toi.")),
        h('div',{className:'subhead'},h('h3',null,'À trier'),data.a_trier.length>0 && h('span',{className:'count',style:{background:'var(--ink-2)'}},data.a_trier.length)),data.a_trier.length ? h('div',{className:'panel'},...data.a_trier.map(i=>h(Row,{key:i.board+':'+i.task_id,item:i,triage:true,profiles:data.profiles,reload}))) : h('p',{className:'empty small'},'Rien à trier.')),
      h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'Projets')),...data.projets.map(p=>h(Project,{key:p.id,p}))),
      data.autres.length>0 && h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'Autres projets')),h('div',{className:'panel others'},...data.autres.map(p=>h('div',{className:'row',key:p.id},h('div',{className:'name'},text(p.name)),h('div',null,text(p.text),' ',h('span',{className:'when'},when(p.at))),pill(p.status))))),
      data.hors_projet.length>0 && h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,'Hors projet')),h('p',{className:'section-note'},'Ces cartes ne sont rattachées à aucun projet.'),h('div',{className:'panel others'},...data.hors_projet.map(i=>h('div',{className:'row',key:i.board+':'+i.task_id},h('div',{className:'name'},text(i.title)),h('span',null,({running:'En cours',blocked:'En attente',ready:'Prête',todo:'À faire',review:'En revue',triage:'À trier'})[i.status] || 'En cours'),link(i.board,i.task_id)))))),
      h(Ask,{projects:data.projects || [],reload}));
  }
  window.__HERMES_PLUGINS__.register('pilotage',Page);
})();
