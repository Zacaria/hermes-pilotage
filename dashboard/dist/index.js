(() => {
  // biome-ignore lint/suspicious/noRedundantUseStrict: loaded as a classic script, not a module
  'use strict';
  const SDK = window.__HERMES_PLUGIN_SDK__;
  if (!SDK) return;
  const h = SDK.React.createElement;
  const {useState, useEffect, useCallback} = SDK.hooks;
  // biome-ignore lint/suspicious/noControlCharactersInRegex: refuses addresses that hold them
  const webUrl = u => { try { if (typeof u !== 'string' || /[\s\x00-\x1f\x7f\\]/.test(u)) return null; const x = new URL(u); return (x.protocol === 'http:' || x.protocol === 'https:') && !x.username && !x.password && /^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(u) ? u : null; } catch (_e) { return null; } };
  const API = '/api/plugins/pilotage/';
  const I18N = {
    en: {
      "Yesterday": "Yesterday",
      "abandon": "Abandon",
      "abandonPlaceholder": "Why abandon?",
      "actions": "Usage",
      "another": "Another",
      "aspectDone": "Done",
      "blocked": "Blocked",
      "cardCreated": "Card created · ",
      "cardPrefix": "Card ",
      "check": "To check",
      "chooseProfile": "Choose a profile",
      "close": "Close",
      "confirmAbandon": "Confirm abandonment",
      "createCard": "Create card: {title}",
      "definitionMissing": "No definition in the product’s pilotage.json",
      "done": "Done",
      "doneMessage": "Done.",
      "feedback": "Feedback",
      "linkDatabase": "Database",
      "linkRepo": "Repository",
      "linkUsers": "Users",
      "missing": "Missing",
      "month1": "1 month",
      "month3": "3 months",
      "never": "Never",
      "next": "Next up",
      "no": "No",
      "noProject": "No project",
      "noneWaiting": "Nothing is waiting on you.",
      "notApplicable": "Not applicable",
      "park": "Set aside",
      "parkMenu": "Set aside ▾",
      "previousWeek": "last week: {value}",
      "project": "Project",
      "prospects": "Prospects",
      "queueKanban": "Open Kanban",
      "rackProjects": "Projects",
      "rackUnassigned": "No project",
      "readFailed": "Could not load.",
      "readRetry": "Retry",
      "ready": "Ready",
      "reassign": "Reassign",
      "refresh": "Refresh",
      "replyPlaceholder": "Your reply goes back with the card",
      "request": "A request",
      "requestFollowup": "If more detail is needed, the question will appear in Waiting on you.",
      "requestOpen": "A request?",
      "requestPlaceholder": "What would you like to change, in your own words",
      "requestQuestion": "A request?",
      "requestSent": "Request sent.",
      "restart": "Restart",
      "restartRequired": "This section will appear after Hermes restarts.",
      "resume": "Resume",
      "review": "In review",
      "running": "In progress",
      "scheduled": "Deferred",
      "send": "Send",
      "sendUnblock": "Send and unblock",
      "sending": "Sending…",
      "signups": "Sign-ups",
      "since": "since {time}",
      "statusNone": "Nothing planned",
      "statusProgress": "Moving",
      "statusWaiting": "Waiting on you",
      "timeSeparator": ":",
      "today": "Today",
      "todayAt": "today, {time}",
      "todo": "To do",
      "triage": "To sort",
      "undated": "No date",
      "usageSource": "Source: {source}", "before": " before", "usageNone": "No usage in the last 14 days.",
      "visits": "Visits",
      "waitingOnYou": "Waiting on you ",
      "webAdmin": "Admin",
      "webAllProjects": "← All projects",
      "webAnalytics": "Analytics",
      "webAspects": "Overview by aspect",
      "webChecking": "Checking…",
      "webCloseTimeline": "Close timeline",
      "webCreateError": "Could not create.",
      "webError": "Something went wrong.",
      "webLast7": "Last 7 days",
      "webLastDelivery": "Last delivery",
      "webLinks": "Links",
      "webLoading": "Reading Kanban…",
      "webLogs": "Logs",
      "webMore": "More",
      "webMoreOne": "And {count} more.",
      "webMoreOther": "And {count} more.",
      "webNoDelivery": "No deliveries",
      "webNoMode": "No mode selected",
      "webNoProjectCards": "These cards are not attached to a project.",
      "webNothing": "Nothing",
      "webNothingCurrent": "Nothing in progress",
      "webNothingSort": "Nothing to sort.",
      "webOlder": "Older days are in Kanban.",
      "webOtherProjects": "Other projects",
      "webPublicProducts": "Public products",
      "webReadAt": "read live at",
      "webReadingFigures": "Reading figures…",
      "webReply": "Reply",
      "webSeeCard": "View card ",
      "webSendError": "Could not send.",
      "webSite": "Site",
      "webTimeline": "View timeline",
      "webTimelineDays": "View timeline by day",
      "webTitle": "How is it going?",
      "webViewCard": "View card",
      "webWaiting": "Waiting",
      "yes": "Yes",
      "yesterday": "yesterday"
    },
    fr: {
      "Yesterday": "Hier",
      "abandon": "Abandonner",
      "abandonPlaceholder": "Pourquoi abandonner ?",
      "actions": "Usages",
      "another": "Une autre",
      "aspectDone": "Fait",
      "blocked": "Bloquée",
      "cardCreated": "Carte créée · ",
      "cardPrefix": "Carte ",
      "check": "À vérifier",
      "chooseProfile": "Choisir un profil",
      "close": "Fermer",
      "confirmAbandon": "Confirmer l’abandon",
      "createCard": "Créer la carte : {title}",
      "definitionMissing": "Définition absente du pilotage.json du produit",
      "done": "Terminée",
      "doneMessage": "C’est fait.",
      "feedback": "Retours",
      "linkDatabase": "Base de données",
      "linkRepo": "Dépôt",
      "linkUsers": "Utilisateurs",
      "missing": "Manque",
      "month1": "1 mois",
      "month3": "3 mois",
      "never": "Jamais",
      "next": "Ensuite",
      "no": "Non",
      "noProject": "Sans projet",
      "noneWaiting": "Rien n’attend de toi.",
      "notApplicable": "Sans objet",
      "park": "Mettre de côté",
      "parkMenu": "Mettre de côté ▾",
      "previousWeek": "sem. passée : {value}",
      "project": "Projet",
      "prospects": "Prospects",
      "queueKanban": "Ouvrir le Kanban",
      "rackProjects": "Projets",
      "rackUnassigned": "Hors projet",
      "readFailed": "Lecture impossible.",
      "readRetry": "Réessayer",
      "ready": "Prête",
      "reassign": "Réaffecter",
      "refresh": "Actualiser",
      "replyPlaceholder": "Ta réponse, elle repart avec la carte",
      "request": "Une demande",
      "requestFollowup": "Si une précision est nécessaire, la question arrivera dans « À toi ».",
      "requestOpen": "Une demande ?",
      "requestPlaceholder": "Ce que tu veux voir changer, avec tes mots",
      "requestQuestion": "Une demande ?",
      "requestSent": "Demande envoyée.",
      "restart": "Relancer",
      "restartRequired": "Cette partie s’affichera au prochain redémarrage de Hermes.",
      "resume": "Reprendre",
      "review": "En revue",
      "running": "En cours",
      "scheduled": "Reportée",
      "send": "Envoyer",
      "sendUnblock": "Envoyer et débloquer",
      "sending": "Envoi…",
      "signups": "Inscrits",
      "since": "depuis {time}",
      "statusNone": "Rien de prévu",
      "statusProgress": "Avance",
      "statusWaiting": "À toi",
      "timeSeparator": " h ",
      "today": "Aujourd’hui",
      "todayAt": "aujourd’hui, {time}",
      "todo": "À faire",
      "triage": "À trier",
      "undated": "Sans date",
      "usageSource": "Source : {source}", "before": " avant", "usageNone": "Aucun usage sur les 14 derniers jours.",
      "visits": "Visites",
      "waitingOnYou": "À toi ",
      "webAdmin": "Admin",
      "webAllProjects": "← Tous les projets",
      "webAnalytics": "Analytics",
      "webAspects": "Pilotage par aspect",
      "webChecking": "Vérifications en cours…",
      "webCloseTimeline": "Fermer la frise",
      "webCreateError": "Création impossible.",
      "webError": "Une erreur est survenue.",
      "webLast7": "7 derniers jours",
      "webLastDelivery": "Dernière livraison",
      "webLinks": "Liens",
      "webLoading": "Lecture du Kanban…",
      "webLogs": "Logs",
      "webMore": "Plus",
      "webMoreOne": "Et {count} de plus.",
      "webMoreOther": "Et {count} de plus.",
      "webNoDelivery": "Aucune livraison",
      "webNoMode": "Mode non choisi",
      "webNoProjectCards": "Ces cartes ne sont rattachées à aucun projet.",
      "webNothing": "Rien",
      "webNothingCurrent": "Rien en cours",
      "webNothingSort": "Rien à trier.",
      "webOlder": "Jours plus anciens dans le Kanban.",
      "webOtherProjects": "Autres projets",
      "webPublicProducts": "Produits publics",
      "webReadAt": "lu en direct à",
      "webReadingFigures": "Lecture des chiffres…",
      "webReply": "Répondre",
      "webSeeCard": "Voir la carte ",
      "webSendError": "Envoi impossible.",
      "webSite": "Site",
      "webTimeline": "Voir la frise",
      "webTimelineDays": "Voir la frise par jour",
      "webTitle": "Ça en est où ?",
      "webViewCard": "Voir la carte",
      "webWaiting": "Attend",
      "yes": "Oui",
      "yesterday": "hier"
    },
    de: {
      "Yesterday": "Gestern",
      "abandon": "Verwerfen",
      "abandonPlaceholder": "Warum verwerfen?",
      "actions": "Nutzung",
      "another": "Eine weitere",
      "aspectDone": "Erledigt",
      "blocked": "Blockiert",
      "cardCreated": "Karte erstellt · ",
      "cardPrefix": "Karte ",
      "check": "Zu prüfen",
      "chooseProfile": "Profil wählen",
      "close": "Schließen",
      "confirmAbandon": "Verwerfen bestätigen",
      "createCard": "Karte erstellen: {title}",
      "definitionMissing": "Keine Definition in der pilotage.json des Produkts",
      "done": "Erledigt",
      "doneMessage": "Erledigt.",
      "feedback": "Feedback",
      "linkDatabase": "Datenbank",
      "linkRepo": "Repository",
      "linkUsers": "Benutzer",
      "missing": "Fehlt",
      "month1": "1 Monat",
      "month3": "3 Monate",
      "never": "Nie",
      "next": "Als Nächstes",
      "no": "Nein",
      "noProject": "Ohne Projekt",
      "noneWaiting": "Nichts wartet auf dich.",
      "notApplicable": "Nicht zutreffend",
      "park": "Zurückstellen",
      "parkMenu": "Zurückstellen ▾",
      "previousWeek": "Vorwoche: {value}",
      "project": "Projekt",
      "prospects": "Interessenten",
      "queueKanban": "Kanban öffnen",
      "rackProjects": "Projekte",
      "rackUnassigned": "Ohne Projekt",
      "readFailed": "Laden fehlgeschlagen.",
      "readRetry": "Erneut versuchen",
      "ready": "Bereit",
      "reassign": "Neu zuweisen",
      "refresh": "Aktualisieren",
      "replyPlaceholder": "Deine Antwort geht mit der Karte zurück",
      "request": "Eine Anfrage",
      "requestFollowup": "Falls mehr Details nötig sind, erscheint die Frage unter „Du bist dran“.",
      "requestOpen": "Eine Anfrage?",
      "requestPlaceholder": "Was du ändern möchtest, in deinen Worten",
      "requestQuestion": "Eine Anfrage?",
      "requestSent": "Anfrage gesendet.",
      "restart": "Neu starten",
      "restartRequired": "Dieser Bereich erscheint nach dem nächsten Neustart von Hermes.",
      "resume": "Fortsetzen",
      "review": "In Prüfung",
      "running": "In Arbeit",
      "scheduled": "Zurückgestellt",
      "send": "Senden",
      "sendUnblock": "Senden und entsperren",
      "sending": "Wird gesendet…",
      "signups": "Anmeldungen",
      "since": "seit {time}",
      "statusNone": "Nichts geplant",
      "statusProgress": "In Bewegung",
      "statusWaiting": "Du bist dran",
      "timeSeparator": ":",
      "today": "Heute",
      "todayAt": "heute, {time}",
      "todo": "Offen",
      "triage": "Triage",
      "undated": "Kein Datum",
      "usageSource": "Quelle: {source}",
      "before": " zuvor",
      "usageNone": "Keine Nutzung in den letzten 14 Tagen.",
      "visits": "Besuche",
      "waitingOnYou": "Du bist dran ",
      "webAdmin": "Admin",
      "webAllProjects": "← Alle Projekte",
      "webAnalytics": "Analytics",
      "webAspects": "Überblick nach Aspekt",
      "webChecking": "Prüfe…",
      "webCloseTimeline": "Zeitleiste schließen",
      "webCreateError": "Erstellung fehlgeschlagen.",
      "webError": "Etwas ist schiefgelaufen.",
      "webLast7": "Letzte 7 Tage",
      "webLastDelivery": "Letzte Lieferung",
      "webLinks": "Links",
      "webLoading": "Kanban wird gelesen…",
      "webLogs": "Logs",
      "webMore": "Mehr",
      "webMoreOne": "Und {count} weitere.",
      "webMoreOther": "Und {count} weitere.",
      "webNoDelivery": "Keine Lieferungen",
      "webNoMode": "Kein Modus gewählt",
      "webNoProjectCards": "Diese Karten gehören zu keinem Projekt.",
      "webNothing": "Nichts",
      "webNothingCurrent": "Nichts in Arbeit",
      "webNothingSort": "Nichts zu sortieren.",
      "webOlder": "Ältere Tage stehen im Kanban.",
      "webOtherProjects": "Andere Projekte",
      "webPublicProducts": "Öffentliche Produkte",
      "webReadAt": "live gelesen um",
      "webReadingFigures": "Zahlen werden gelesen…",
      "webReply": "Antworten",
      "webSeeCard": "Karte ansehen ",
      "webSendError": "Senden fehlgeschlagen.",
      "webSite": "Website",
      "webTimeline": "Zeitleiste ansehen",
      "webTimelineDays": "Zeitleiste tageweise ansehen",
      "webTitle": "Wie läuft es?",
      "webViewCard": "Karte ansehen",
      "webWaiting": "Wartet",
      "yes": "Ja",
      "yesterday": "gestern"
    }
  };
  let config = {language:'en',timezone:undefined,modules:{}};
  function t(key, vars = {}) { return (I18N[config.language][key] || I18N.en[key] || key).replace(/\{(\w+)\}/g, (m,k) => Object.hasOwn(vars,k) ? String(vars[k]) : m); }
  const typo = s => config.language === 'fr' ? String(s == null ? '' : s).replace(/\s*([:;?!€%»])/g, '\u00a0$1') : String(s == null ? '' : s);
  const text = s => typo(s);
  const fmt = (date, options) => new Intl.DateTimeFormat(config.language === 'fr' ? 'fr-FR' : config.language === 'de' ? 'de-DE' : 'en-GB', Object.assign({timeZone:config.timezone}, options)).format(date);
  const dayKey = date => new Intl.DateTimeFormat('en-CA', {timeZone:config.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  const time = date => fmt(date,{hour:'numeric',minute:'2-digit'}).replace(':',t('timeSeparator'));
  const plural = n => (config.language === 'fr' ? n > 1 : n !== 1) ? 'Other' : 'One';
  function dayDistance(date) {
    const today = Date.parse(dayKey(new Date()) + 'T00:00:00Z');
    return Math.round((today - Date.parse(dayKey(date) + 'T00:00:00Z')) / 86400000);
  }
  function when(ts) {
    if (!ts) return '';
    const date = new Date(ts * 1000), diff = dayDistance(date);
    if (diff === 0) return t('todayAt',{time:time(date)});
    if (diff === 1) return t('yesterday');
    return fmt(date, {weekday:'long',day:'numeric',month:'short'});
  }
  function dayLabel(day) {
    const date = new Date(day + 'T12:00:00Z'), diff = dayDistance(date);
    return [diff === 0 ? t('today') : diff === 1 ? t('Yesterday') : fmt(date,{weekday:'long'}), fmt(date,{day:'numeric',month:'short'})];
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
    return h('a', {href:webUrl(location.origin + '/kanban'), className:label ? '' : 'ref', title:t('cardPrefix') + ref(board, id), onClick:() => {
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
        setValue(''); setMode(''); setMessage(t('doneMessage'));
        await reload();
      } catch (_e) { setMessage(t('webError')); }
      finally { setPending(false); }
    }
    const park = h(Menu,{label:t('parkMenu'),disabled:pending},
      button(t('month1'),()=>action('park',{months:1})), button(t('month3'),()=>action('park',{months:3})), button(triage ? t('never') : t('undated'),()=>action('park',{months:null})));
    const extra = triage ? [button(t('resume'),()=>action('resume'),'btn primary',pending),park,button(t('abandon'),()=>setMode('abandon'),'btn ghost',pending)] : [
      button(t('webReply'),()=>setMode(mode === 'reply' ? '' : 'reply'),'btn primary',pending),
      h(Menu,{label:t('webMore'),disabled:pending},button(t('restart'),()=>action('reply',{text:''})),button(t('reassign'),()=>setMode('reassign')),button(t('park'),()=>setMode('park')),link(item.board,item.task_id,t('queueKanban')))];
    return h('div',{className:'ask' + (mode === 'reply' || mode === 'abandon' ? ' open' : '')},
      h('div',{className:'ptag'},text(item.project)),
      h('div',null,h('div',{className:'q'},text(triage ? item.idea : item.question)),h('div',{className:'sub'},text([triage ? item.source : item.sub, triage ? '' : [item.assignee, item.since ? t('since',{time:when(item.since)}) : ''].filter(Boolean).join(', ')].filter(Boolean).join(' · ')),' ',link(item.board,item.task_id))),
      h('div',{className:'acts'},...extra),
      (mode === 'reply' || mode === 'abandon') && h('div',{className:'reply'},h('textarea',{value,disabled:pending,placeholder:mode === 'reply' ? t('replyPlaceholder') : t('abandonPlaceholder'),onChange:e=>setValue(e.target.value)}),button(mode === 'reply' ? t('sendUnblock') : t('confirmAbandon'),()=>action(mode === 'reply' ? 'reply' : 'abandon', mode === 'reply' ? {text:value} : {reason:value}),'btn primary',pending || !value.trim())),
      mode === 'reassign' && h('div',{className:'reply',style:{display:'flex'}},h('select',{value,onChange:e=>setValue(e.target.value),disabled:pending},h('option',{value:''},t('chooseProfile')),...profiles.map(p=>h('option',{key:p,value:p},text(p)))),button(t('reassign'),()=>action('reassign',{assignee:value}),'btn primary',pending || !value)),
      mode === 'park' && h('div',{className:'reply',style:{display:'flex'}},park),
      message && h('div',{className:'feedback',role:'status'},text(message)));
  }
  function pill(status) { const statuses = {toi:t('statusWaiting'),avance:t('statusProgress'),rien:t('statusNone')}; return h('span',{className:'status s-' + status},statuses[status] || statuses.rien); }
  function field(label, children) { return h('div',{className:'field'},h('div',{className:'label'},label),children); }
  function lines(items, empty) { return items.length ? items.map((s,i)=>h('p',{key:i,className:s.me ? 'me' : ''},text(typeof s === 'string' ? s : s.text),s.reason && h('small',{className:'block-reason'},text(s.reason)))) : h('p',{className:'none'},empty); }
  function Project({p}) {
    const [open,setOpen] = useState(false);
    const toggle = label => h('button',{type:'button',className:label === 'mobile' ? 'frise-bar' : 'toggle','aria-expanded':open,onClick:()=>setOpen(!open)},open ? t('webCloseTimeline') : label === 'mobile' ? t('webTimelineDays') : t('webTimeline'));
    return h('article',{className:'project' + (open ? ' open' : '')},
      h('div',{className:'p-head'},h('h3',{className:'p-name'},text(p.name)),pill(p.status),h('span',{className:'spacer'}),toggle('desktop')),
      p.objective && h('p',{className:'goal'},text(p.objective)),
      h('div',{className:'fields'},
        field(t('webLastDelivery'),p.last_delivery ? h('p',null,text(p.last_delivery.text),h('span',{className:'when'},when(p.last_delivery.at))) : h('p',{className:'none'},t('webNoDelivery'))),
        field(t('running'),lines(p.en_cours,t('webNothingCurrent'))),(p.review || []).length > 0 && field(t('review'),lines(p.review)),field(t('next'),lines(p.ensuite,t('statusNone'))),field(t('webWaiting'),lines(p.attend,t('webNothing')))),
      toggle('mobile'),h('div',{className:'frise'},...p.frise.map(d=>{const [label,date]=dayLabel(d.day); return h('div',{className:'day',key:d.day},h('div',{className:'day-label'},label,h('small',null,date)),h('div',null,h('ul',null,...d.items.map((i,n)=>h('li',{key:n},text(i.text),' ',link(i.board,i.task_id))),d.more > 0 && h('li',null,t(plural(d.more) === 'One' ? 'webMoreOne' : 'webMoreOther',{count:d.more}))),h('div',{className:'who'},...d.who.map(w=>h('span',{className:'chip',key:w},text(w))))));}),h('div',{className:'frise-foot'},t('webOlder'))));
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
      } catch (_e) { setMessage(t('webSendError')); }
      finally { setPending(false); }
    }
    const close = () => { setOpen(false); setSent(null); setMessage(''); };
    return h('div',{className:'ask-fab'},
      open && h('div',{className:'ask-panel',role:'dialog','aria-label':t('request')},
        h('div',{className:'ask-head'},h('h3',null,t('requestQuestion')),h('button',{type:'button',className:'ask-x','aria-label':t('close'),onClick:close},'×')),
        sent ? h('div',{className:'ask-sent',role:'status'},h('p',{className:'ok'},t('requestSent')),h('p',null,text(t('requestFollowup'))),
            h('div',{className:'ask-row'},link(sent.board,sent.task_id,t('webSeeCard') + ref(sent.board,sent.task_id)),button(t('another'),()=>setSent(null),'btn'))) :
        h('div',{className:'ask-form'},
          h('textarea',{value,autoFocus:true,disabled:pending,placeholder:t('requestPlaceholder'),onChange:e=>setValue(e.target.value),onKeyDown:e=>{if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && value.trim()) send();}}),
          h('select',{value:project,disabled:pending,onChange:e=>setProject(e.target.value),'aria-label':t('project')},h('option',{value:''},t('noProject')),...projects.map(p=>h('option',{key:p.slug,value:p.slug},text(p.name)))),
          message && h('p',{className:'ask-err',role:'alert'},text(message)),
          button(pending ? t('sending') : t('send'),send,'btn primary',pending || !value.trim()))),
      h('button',{type:'button',className:'ask-open','aria-expanded':open,onClick:()=>open ? close() : setOpen(true)},open ? t('close') : text(t('requestOpen'))));
  }
  const usageWords = {
    fr:{launch:['lancement','lancements'],daily:['jour d’utilisation','jours d’utilisation'],analysis:['analyse','analyses'],visit:['visite','visites'],view:['contenu ouvert','contenus ouverts'],click:['clic','clics'],upload:['fichier envoyé','fichiers envoyés'],feedback:['retour envoyé','retours envoyés'],signup:['inscription','inscriptions'],download:['téléchargement','téléchargements'],start:['partie lancée','parties lancées'],success:['partie réussie','parties réussies'],fail:['partie ratée','parties ratées'],quit:['abandon','abandons'],chapter:['chapitre terminé','chapitres terminés'],session_end:['session terminée','sessions terminées'],crash:['plantage','plantages']},
    en:{launch:['launch','launches'],daily:['day of use','days of use'],analysis:['analysis','analyses'],visit:['visit','visits'],view:['content opened','content opened'],click:['click','clicks'],upload:['file uploaded','files uploaded'],feedback:['feedback sent','feedback sent'],signup:['sign-up','sign-ups'],download:['download','downloads'],start:['game started','games started'],success:['game won','games won'],fail:['game lost','games lost'],quit:['game abandoned','games abandoned'],chapter:['chapter completed','chapters completed'],session_end:['session ended','sessions ended'],crash:['crash','crashes']},
    de:{launch:['Start','Starts'],daily:['Nutzungstag','Nutzungstage'],analysis:['Analyse','Analysen'],visit:['Besuch','Besuche'],view:['Inhalt geöffnet','Inhalte geöffnet'],click:['Klick','Klicks'],upload:['Datei hochgeladen','Dateien hochgeladen'],feedback:['Feedback gesendet','Feedback gesendet'],signup:['Anmeldung','Anmeldungen'],download:['Download','Downloads'],start:['Spiel gestartet','Spiele gestartet'],success:['Spiel gewonnen','Spiele gewonnen'],fail:['Spiel verloren','Spiele verloren'],quit:['Spiel abgebrochen','Spiele abgebrochen'],chapter:['Kapitel abgeschlossen','Kapitel abgeschlossen'],session_end:['Sitzung beendet','Sitzungen beendet'],crash:['Absturz','Abstürze']}
  };
  function usageDetail(figure) {
    if (Array.isArray(figure.events)) return figure.events.length ? figure.events.map(e => {
      const words = usageWords[config.language] || usageWords.en;
      return h('span',{className:'usage-item',key:e.code != null ? 'code:' + e.code : 'event:' + e.event},h('b',null,e.week),' ',text(e.code != null ? e.label : Object.hasOwn(words,e.event) ? words[e.event][plural(e.week) === 'One' ? 0 : 1] : e.event),h('small',null,t('before'),' ',e.before));
    }) : t('usageNone');
    const about = figure.about || {};
    return [text(about.counts || t('definitionMissing')), ' · ', text(t('usageSource',{source:about.source || '—'}))];
  }
  function UsageSummary({values}) {
    const useCases = (values.actions?.events || []).filter(e => e.code != null && e.week > 0);
    return useCases.length > 0 ? h('div',{className:'pp-usage'},text(useCases.map(e => e.week + ' ' + e.label).join(' · '))) : null;
  }
  function Kpis({values}) {
    const metrics = [['visites',t('visits')],['actions',t('actions')],['inscrits',t('signups')],['prospects',t('prospects')],['retours',t('feedback')]];
    return h('div',{className:'pp-kpis'},...metrics.map(([key,label])=>{const k=values[key] || {}, figure=h('strong',null,k.missing ? '—' : k.week); return h('div',{className:'pp-kpi',key,title:k.missing || k.source || ''},h('span',null,text(k.label || label)),key === 'actions' && !k.missing && k.week != null ? h('details',{name:'pp-usage'},h('summary',null,figure),h('div',{className:'usage-detail'},usageDetail(k))) : figure,!k.missing && h('small',null,t('previousWeek',{value:k.before})));}));
  }
  function Products() {
    const [data,setData]=useState(null), [error,setError]=useState(''), [busy,setBusy]=useState(false);
    const load=useCallback(async()=>{setBusy(true);try {setData(await SDK.fetchJSON(API+'products'));setError('');} catch(e){setError(readError(e));} finally {setBusy(false);}},[]);
    useEffect(()=>{load();},[load]);
    return h('section',{className:'section pp-section'},h('div',{className:'section-head'},h('h2',null,t('webPublicProducts')),button(t('refresh'),load,'btn',busy)),h('p',{className:'pp-caption'},t('webLast7')),busy && !data ? h('p',null,t('webReadingFigures')) : error ? h('p',{role:'alert'},text(error)) : data && h('div',{className:'pp-list'},...data.products.map(p=>h('article',{className:'pp-row',key:p.slug},h('div',null,h('button',{type:'button',className:'pp-name',onClick:()=>{location.hash='#projet/'+encodeURIComponent(p.slug);}},text(p.name)),h('div',null,h(Mode,{mode:p.mode}))),h(Kpis,{values:p.kpis}),h(UsageSummary,{values:p.kpis}),p.objective && h('p',{className:'pp-objective',title:p.objective},text(p.objective))))));
  }
  function Mode({mode}) { return h('span',{className:'op-mode' + (mode ? '' : ' op-muted')},text(mode ? 'Mode '+mode.mode+' — '+mode.label : t('webNoMode'))); }
  function Aspect({item,slug,reload}) {
    const [busy,setBusy]=useState(false), [error,setError]=useState(''), [created,setCreated]=useState(null);
    async function create() {
      setBusy(true);setError('');
      try { const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug)+'/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({aspect:item.key})}); setCreated(result); await reload(); }
      catch(_e) {setError(t('webCreateError'));} finally {setBusy(false);}
    }
    const states={ok:t('aspectDone'),encours:t('running'),manque:t('missing'),na:t('notApplicable')};
    const status={running:t('running'),ready:t('ready'),todo:t('todo'),review:t('review'),blocked:t('blocked'),triage:t('triage'),scheduled:t('scheduled'),done:t('done')};
    return h('article',{className:'op-aspect'},h('div',{className:'op-aspect-head'},h('h3',null,text(item.label)),h('span',{className:'op-state op-'+item.state},states[item.state])),h('p',null,text(item.summary)),
      item.key === 'usage' && h('p',{className:'usage-definition'},usageDetail({events:item.events,about:item.about})),
      item.numbers.length>0 && h('div',{className:'op-numbers'},...item.numbers.map((n,i)=>h('div',{key:i,className:'op-number'},h('span',null,text(n.label)),h('strong',null,text(n.value)),n.before != null && h('small',null,text(t('previousWeek',{value:n.before})))))),
      item.checks.length>0 && h('ul',{className:'op-checks'},...item.checks.map((c,i)=>h('li',{key:i},h('span',{'aria-label':c.ok === null ? t('check') : c.ok ? t('yes') : t('no')},c.ok === null ? '…' : c.ok ? '✓' : '✗'),' ',text(c.label),c.detail && h('small',null,' — ',text(c.detail))))),
      item.cards.length>0 && h('div',{className:'op-next'},h('strong',null,t('next')),h('ul',null,...item.cards.map(c=>h('li',{key:c.board+c.task_id},link(c.board,c.task_id,text(c.title)),' ',h('small',null,text(status[c.status] || c.status)))))),
      h('div',{className:'op-actions'},...item.links.filter(l=>webUrl(l.url)).map((l,i)=>h('a',{key:i,className:'btn',href:l.url,target:'_blank',rel:'noopener'},text(l.label))),item.create && !created && button(t('createCard',{title:item.create.title}),create,'btn primary',busy)),
      created && h('p',{role:'status'},t('cardCreated'),link(created.board,created.task_id,t('webViewCard'))),error && h('p',{role:'alert'},text(error)));
  }
  function Ops({slug}) {
    const [data,setData]=useState(null), [error,setError]=useState('');
    const load=useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'products/'+encodeURIComponent(slug));setData(result);setError('');} catch(e){setError(readError(e));}},[slug]);
    useEffect(()=>{setData(null);load();},[load]);
    if(error && !data) return h('div',null,button(t('webAllProjects'),()=>{location.hash='';}),h('p',{role:'alert'},text(error)));
    if(!data) return h('div',null,button(t('webAllProjects'),()=>{location.hash='';}),h('p',null,t('webChecking')));
    const labels={site:t('webSite'),admin:t('webAdmin'),database:t('linkDatabase'),logs:t('webLogs'),users:t('linkUsers'),analytics:t('webAnalytics'),repo:t('linkRepo')};
    return h('div',{className:'op-page'},button(t('webAllProjects'),()=>{location.hash='';},'op-back'),h('h1',null,text(data.name)),webUrl(data.site) && h('p',null,h('a',{href:data.site,target:'_blank',rel:'noopener'},data.site.replace(/^https?:\/\//,"").replace(/\/$/,""))),h(Mode,{mode:data.mode}),data.objective && h('p',{className:'op-objective'},text(data.objective)),h('p',{className:'pp-caption'},t('webLast7')),h(Kpis,{values:data.kpis}),h('section',{className:'section'},h('h2',null,t('webLinks')),h('div',{className:'op-links'},...Object.entries(labels).map(([key,label])=>{const l=data.links[key];return h('div',{className:'op-link',key},webUrl(l.url) ? h('a',{className:'btn',href:l.url,target:'_blank',rel:'noopener'},label) : h('span',{className:'btn op-muted',title:l.missing},label),l.missing && h('small',null,text(l.missing)));}))),h('section',{className:'section'},h('h2',null,t('webAspects')),h('div',{className:'op-grid'},...(data.aspects || []).map(item=>h(Aspect,{key:item.key,item,slug,reload:load})))));
  }
  function readError(e) {
    const message=String((e?.message) || '');
    return /\b404\b/.test(message) ? t('restartRequired') : t('readFailed');
  }
  function Page() {
    const [ready,setReady]=useState(false);
    useEffect(()=>{SDK.fetchJSON(API+'config').then(c=>{config={language:['en','fr','de'].includes(c.language) ? c.language : 'en',timezone:c.timezone,modules:c.modules || {}}; try {new Intl.DateTimeFormat('en-GB',{timeZone:config.timezone});} catch (_) {config.timezone=undefined;}},()=>{}).finally(()=>setReady(true));},[]);
    const [hash,setHash]=useState(location.hash);
    useEffect(()=>{const update=()=>setHash(location.hash);window.addEventListener('hashchange',update);return ()=>window.removeEventListener('hashchange',update);},[]);
    const [data,setData] = useState(null), [error,setError] = useState('');
    const reload = useCallback(async()=>{try {const result=await SDK.fetchJSON(API+'overview');setData(result);setError('');} catch(_e){setError(t('readFailed'));}},[]);
    useEffect(()=>{if (!ready) return; reload();const timer=setInterval(()=>{const areas=Array.from(document.querySelectorAll('.pilotage textarea'));if (!areas.some(a=>a === document.activeElement || a.value.trim())) reload();},60000);return ()=>clearInterval(timer);},[reload,ready]);
    if (!ready) return null;
    if (error && !data) return h('div',{className:'pilotage'},h('div',{className:'wrap'},h('p',null,text(error)),button(t('readRetry'),reload)));
    if (!data) return h('div',{className:'pilotage'},h('div',{className:'wrap'},t('webLoading')));
    boardNames = data.boards || {};
    if (config.modules.products && hash.startsWith('#projet/')) return h('div',{className:'pilotage'},h('div',{className:'wrap'},h(Ops,{slug:decodeURIComponent(hash.slice(8))})),config.modules.requests && h(Ask,{projects:data.projects || [],reload}));
    let dt=new Date(data.generated_at*1000), date=fmt(dt,{weekday:'long',day:'numeric',month:'long'}); date=date.charAt(0).toUpperCase()+date.slice(1);
    return h('div',{className:'pilotage'},h('div',{className:'wrap'},
      h('header',{className:'top'},h('div',null,h('div',{className:'kicker'},'Pilotage'),h('h1',null,text(t('webTitle')))),h('div',{className:'meta'},date,' · '+t('webReadAt')+' ',time(dt),h('br'),h('a',{href:webUrl(location.origin + '/kanban')},t('queueKanban')))),
      error && h('p',{role:'alert'},text(error),' ',button(t('readRetry'),reload)),
      config.modules.products && h(Products),
      h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,t('waitingOnYou'),data.a_toi.length>0 && h('span',{className:'count'},data.a_toi.length))),h('div',{className:'panel'},data.a_toi.length ? data.a_toi.map(i=>h(Row,{key:i.board+':'+i.task_id,item:i,profiles:data.profiles,reload})) : h('div',{className:'empty big'},t('noneWaiting'))),
        h('div',{className:'subhead'},h('h3',null,t('triage')),data.a_trier.length>0 && h('span',{className:'count',style:{background:'var(--ink-2)'}},data.a_trier.length)),data.a_trier.length ? h('div',{className:'panel'},...data.a_trier.map(i=>h(Row,{key:i.board+':'+i.task_id,item:i,triage:true,profiles:data.profiles,reload}))) : h('p',{className:'empty small'},t('webNothingSort'))),
      h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,t('rackProjects'))),...data.projets.map(p=>h(Project,{key:p.id,p}))),
      data.autres.length>0 && h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,t('webOtherProjects'))),h('div',{className:'panel others'},...data.autres.map(p=>h('div',{className:'row',key:p.id},h('div',{className:'name'},text(p.name)),h('div',null,text(p.text),' ',h('span',{className:'when'},when(p.at))),pill(p.status))))),
      data.hors_projet.length>0 && h('section',{className:'section'},h('div',{className:'section-head'},h('h2',null,t('rackUnassigned'))),h('p',{className:'section-note'},t('webNoProjectCards')),h('div',{className:'panel others'},...data.hors_projet.map(i=>h('div',{className:'row',key:i.board+':'+i.task_id},h('div',{className:'name'},text(i.title)),h('span',null,({running:t('running'),blocked:t('blocked'),ready:t('ready'),todo:t('todo'),review:t('review'),triage:t('triage')})[i.status] || t('running')),link(i.board,i.task_id)))))),
      config.modules.requests && h(Ask,{projects:data.projects || [],reload}));
  }
  window.__HERMES_PLUGINS__.register('pilotage',Page);
})();
