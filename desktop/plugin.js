// motion/mini 12.43.0, MIT — https://github.com/motiondivision/motion
var MotionMini=(()=>{var M=Object.defineProperty;var oe=Object.getOwnPropertyDescriptor;var re=Object.getOwnPropertyNames;var ie=Object.prototype.hasOwnProperty;var ne=(t,e)=>{for(var o in e)M(t,o,{get:e[o],enumerable:!0})},ae=(t,e,o,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of re(e))!ie.call(t,i)&&i!==o&&M(t,i,{get:()=>e[i],enumerable:!(r=oe(e,i))||r.enumerable});return t};var se=t=>ae(M({},"__esModule",{value:!0}),t);var le={};ne(le,{animate:()=>L});var h=()=>{};function B(t){let e;return()=>(e===void 0&&(e=t()),e)}var D=t=>t;var d=t=>t*1e3,g=t=>t/1e3;var P=t=>Array.isArray(t)&&typeof t[0]=="number";var z=(t,e,o=10)=>{let r="",i=Math.max(Math.round(e/o),2);for(let m=0;m<i;m++)r+=Math.round(t(m/(i-1))*1e4)/1e4+", ";return`linear(${r.substring(0,r.length-2)})`};var me=t=>t!==null;function j(t,{repeat:e,repeatType:o="loop"},r,i=1){let m=t.filter(me),c=i<0||e&&o!=="loop"&&e%2===1?0:m.length-1;return!c||r===void 0?m[c]:r}var V=class{constructor(){this.updateFinished()}get finished(){return this._finished}updateFinished(){this._finished=new Promise(e=>{this.resolve=e})}notifyFinished(){this.resolve()}then(e,o){return this.finished.then(e,o)}};function w(t){for(let e=1;e<t.length;e++)t[e]??(t[e]=t[e-1])}var S=t=>t.startsWith("--");function q(t,e,o){S(e)?t.style.setProperty(e,o):t.style[e]=o}var H={};function A(t,e){let o=B(t);return()=>H[e]??o()}var $=A(()=>window.ScrollTimeline!==void 0,"scrollTimeline");var E=A(()=>{try{document.createElement("div").animate({opacity:0},{easing:"linear(0, 1)"})}catch{return!1}return!0},"linearEasing");var x=([t,e,o,r])=>`cubic-bezier(${t}, ${e}, ${o}, ${r})`;var C={linear:"linear",ease:"ease",easeIn:"ease-in",easeOut:"ease-out",easeInOut:"ease-in-out",circIn:x([0,.65,.55,1]),circOut:x([.55,0,1,.45]),backIn:x([.31,.01,.66,-.59]),backOut:x([.33,1.53,.69,.99])};function F(t,e){if(t)return typeof t=="function"?E()?z(t,e):"ease-out":P(t)?x(t):Array.isArray(t)?t.map(o=>F(o,e)||C.easeOut):C[t]}function _(t,e,o,{delay:r=0,duration:i=300,repeat:m=0,repeatType:u="loop",ease:c="easeOut",times:s}={},n=void 0){let a={[e]:o};s&&(a.offset=s);let l=F(c,i);Array.isArray(l)&&(a.easing=l);let p={delay:r,duration:i,easing:Array.isArray(l)?"linear":l,fill:"both",iterations:m+1,direction:u==="reverse"?"alternate":"normal"};return n&&(p.pseudoElement=n),t.animate(a,p)}function U(t){return typeof t=="function"&&"applyToOptions"in t}function Z({type:t,...e}){return U(t)&&E()?t.applyToOptions(e):(e.duration??(e.duration=300),e.ease??(e.ease="easeOut"),e)}var y=class extends V{constructor(e){if(super(),this.finishedTime=null,this.isStopped=!1,this.manualStartTime=null,!e)return;let{element:o,name:r,keyframes:i,pseudoElement:m,allowFlatten:u=!1,finalKeyframe:c,onComplete:s}=e;this.isPseudoElement=!!m,this.allowFlatten=u,this.options=e,h(typeof e.type!="string",`Mini animate() doesn't support "type" as a string.`,"mini-spring");let n=Z(e);this.animation=_(o,r,i,n,m),n.autoplay===!1&&this.animation.pause(),this.animation.onfinish=()=>{if(this.finishedTime=this.time,!m){let a=j(i,this.options,c,this.speed);this.updateMotionValue&&this.updateMotionValue(a),q(o,r,a),this.animation.cancel()}s?.(),this.notifyFinished()}}play(){this.isStopped||(this.manualStartTime=null,this.animation.play(),this.state==="finished"&&this.updateFinished())}pause(){this.animation.pause()}complete(){this.animation.finish?.()}cancel(){try{this.animation.cancel()}catch{}}stop(){if(this.isStopped)return;this.isStopped=!0;let{state:e}=this;e==="idle"||e==="finished"||(this.updateMotionValue?this.updateMotionValue():this.commitStyles(),this.isPseudoElement||this.cancel())}commitStyles(){let e=this.options?.element;!this.isPseudoElement&&e?.isConnected&&this.animation.commitStyles?.()}get duration(){let e=this.animation.effect?.getComputedTiming?.().duration||0;return g(Number(e))}get iterationDuration(){let{delay:e=0}=this.options||{};return this.duration+g(e)}get time(){return g(Number(this.animation.currentTime)||0)}set time(e){let o=this.finishedTime!==null;this.manualStartTime=null,this.finishedTime=null,this.animation.currentTime=d(e),o&&this.animation.pause()}get speed(){return this.animation.playbackRate}set speed(e){e<0&&(this.finishedTime=null),this.animation.playbackRate=e}get state(){return this.finishedTime!==null?"finished":this.animation.playState}get startTime(){return this.manualStartTime??Number(this.animation.startTime)}set startTime(e){this.manualStartTime=this.animation.startTime=e}attachTimeline({timeline:e,rangeStart:o,rangeEnd:r,observe:i}){return this.allowFlatten&&this.animation.effect?.updateTiming({easing:"linear"}),this.animation.onfinish=null,e&&$()?(this.animation.timeline=e,o&&(this.animation.rangeStart=o),r&&(this.animation.rangeEnd=r),D):i(this)}};var b=class{constructor(e){this.stop=()=>this.runAll("stop"),this.animations=e.filter(Boolean)}get finished(){return Promise.all(this.animations.map(e=>e.finished))}getAll(e){return this.animations[0][e]}setAll(e,o){for(let r=0;r<this.animations.length;r++)this.animations[r][e]=o}attachTimeline(e){let o=this.animations.map(r=>r.attachTimeline(e));return()=>{o.forEach((r,i)=>{r&&r(),this.animations[i].stop()})}}get time(){return this.getAll("time")}set time(e){this.setAll("time",e)}get speed(){return this.getAll("speed")}set speed(e){this.setAll("speed",e)}get state(){return this.getAll("state")}get startTime(){return this.getAll("startTime")}get duration(){return J(this.animations,"duration")}get iterationDuration(){return J(this.animations,"iterationDuration")}runAll(e){this.animations.forEach(o=>o[e]())}play(){this.runAll("play")}pause(){this.runAll("pause")}cancel(){this.runAll("cancel")}complete(){this.runAll("complete")}};function J(t,e){let o=0;for(let r=0;r<t.length;r++){let i=t[r][e];i!==null&&i>o&&(o=i)}return o}var T=class extends b{then(e,o){return this.finished.finally(e).then(()=>{})}};var X=new WeakMap,I=(t,e="")=>`${t}:${e}`;function R(t){let e=X.get(t);return e||(e=new Map,X.set(t,e)),e}function Y(t,e){if(t?.inherit&&e){let{inherit:o,...r}=t;return{...e,...r}}return t}function k(t,e){let o=t?.[e]??t?.default??t;return o!==t?Y(o,t):o}var Q=["borderTopLeftRadius","borderTopRightRadius","borderBottomRightRadius","borderBottomLeftRadius"];var ee=new Set(["borderWidth","borderTopWidth","borderRightWidth","borderBottomWidth","borderLeftWidth","borderRadius",...Q,"width","maxWidth","height","maxHeight","top","right","bottom","left","inset","insetBlock","insetBlockStart","insetBlockEnd","insetInline","insetInlineStart","insetInlineEnd","padding","paddingTop","paddingRight","paddingBottom","paddingLeft","paddingBlock","paddingBlockStart","paddingBlockEnd","paddingInline","paddingInlineStart","paddingInlineEnd","margin","marginTop","marginRight","marginBottom","marginLeft","marginBlock","marginBlockStart","marginBlockEnd","marginInline","marginInlineStart","marginInlineEnd","fontSize","backgroundPositionX","backgroundPositionY"]);function O(t,e){for(let o=0;o<t.length;o++)typeof t[o]=="number"&&ee.has(e)&&(t[o]=t[o]+"px")}function N(t,e,o){if(t==null)return[];if(t instanceof EventTarget)return[t];if(typeof t=="string"){let r=document;e&&(r=e.current);let i=o?.[t]??r.querySelectorAll(t);return i?Array.from(i):[]}return Array.from(t).filter(r=>r!=null)}function v(t,e){let o=window.getComputedStyle(t);return S(e)?o.getPropertyValue(e):o[e]}function te(t,e,o,r){if(t==null)return[];let i=N(t,r),m=i.length;h(!!m,"No valid elements provided.","no-valid-elements");let u=[];for(let s=0;s<m;s++){let n=i[s],a={...o};typeof a.delay=="function"&&(a.delay=a.delay(s,m));for(let l in e){let p=e[l];Array.isArray(p)||(p=[p]);let f={...k(a,l)};f.duration&&(f.duration=d(f.duration)),f.delay&&(f.delay=d(f.delay));let W=R(n),G=I(l,f.pseudoElement||""),K=W.get(G);K&&K.stop(),u.push({map:W,key:G,unresolvedKeyframes:p,options:{...f,element:n,name:l,allowFlatten:!a.type&&!a.ease}})}}for(let s=0;s<u.length;s++){let{unresolvedKeyframes:n,options:a}=u[s],{element:l,name:p,pseudoElement:f}=a;!f&&n[0]===null&&(n[0]=v(l,p)),w(n),O(n,p),!f&&n.length<2&&n.unshift(v(l,p)),a.keyframes=n}let c=[];for(let s=0;s<u.length;s++){let{map:n,key:a,options:l}=u[s],p=new y(l);n.set(a,p),p.finished.finally(()=>n.delete(a)),c.push(p)}return c}var pe=t=>{function e(o,r,i){return new T(te(o,r,i,t))}return e},L=pe();return se(le);})();
// >>> havesome-factories (scripts/embed_factories.py): do not edit by hand
// havesome-factories 0.7.0, MIT, https://github.com/Zacaria/havesome-factories
// Built from src/: do not edit, change the version instead.
var HavesomeFactories = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.js
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // src/kit.js
  var h;
  var Fragment;
  var useEffect;
  var useRef;
  var useState;
  function setReact(React) {
    ({ createElement: h, Fragment, useEffect, useRef, useState } = React);
  }
  var px = (x, y, w, ht, fill, extra) => h("rect", Object.assign({ x, y, width: w, height: ht, fill }, extra || {}));
  var LABELS = {
    ready: "Ready · {count}",
    scheduled: "Scheduled · {count}",
    work: "At work · {count}",
    workOf: "At work · {count}/{slots}",
    mine: "Waiting on you · {count}",
    blocked: "Other blocked · {count}",
    exit: "Exit",
    statusReady: "ready",
    statusScheduled: "scheduled",
    statusWork: "at work",
    statusMine: "waiting on you",
    statusBlocked: "blocked",
    more: "{count} more, enlarge to see them",
    later: "{count} more scheduled later",
    closes: "closes after this card",
    private: "Private",
    thinkingLight: "light thinking",
    thinkingNormal: "normal thinking",
    thinkingIntense: "intense thinking",
    delivered: "Done",
    free: "free",
    projects: "Projects",
    allProjects: "Show every project",
    failed: "This scene could not load: the queue is shown instead.",
    retry: "Retry"
  };
  var labeller = (labels) => (key, params = {}) => String((labels && labels[key]) ?? LABELS[key]).replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
  var workLabel = (t, count, desks) => desks.max == null || desks.blocked ? t("work", { count }) : t("workOf", { count, slots: desks.max });
  var itemLabel = (t, item, kind, closes) => [[item.title, item.project].filter(Boolean).join(" — "), item.status || t("status" + kind[0].toUpperCase() + kind.slice(1)), item.thinking && t(["thinkingLight", "thinkingNormal", "thinkingIntense"][item.thinking - 1]), closes && t("closes")].filter(Boolean).join(" · ");
  var moreProps = (t, count, onMore) => ({ title: t("more", { count }), ...onMore && { type: "button", "aria-label": t("more", { count }), onClick: () => onMore() } });

  // src/about.js
  var webUrl = (url) => {
    try {
      return /^https?:$/.test(new URL(url).protocol) ? url : null;
    } catch {
      return null;
    }
  };
  function aboutOf({ about }) {
    if (!about) return null;
    if (about.private) return { private: true };
    const links = (about.links || []).filter((one) => one && webUrl(one.url)).map(({ kind, url, label }) => ({ kind, url, label: label || url.replace(/^https?:\/\//i, "").replace(/\/$/, "") }));
    return about.name || links.length ? { name: about.name, links } : null;
  }
  function useBubble({ house, t, onCard }) {
    const root = useRef(null), node = useRef(null), done = useRef(false), timer = useRef(0), pointer = useRef(""), [open, setOpen] = useState(null);
    const keep = () => {
      clearTimeout(timer.current);
      timer.current = 0;
    }, hide = () => {
      keep();
      done.current = false;
      setOpen(null);
    };
    const show = (item2, kind, el, hover = false) => {
      keep();
      const frame = root.current.getBoundingClientRect(), r = el.getBoundingClientRect();
      setOpen({ id: item2.id, kind, el, hover, rect: r, x: r.left + r.width / 2 - frame.left, top: r.top - frame.top, bottom: r.bottom - frame.top });
    };
    const item = open && house[open.kind].find((one) => one.id === open.id), about = item && aboutOf(item);
    useEffect(() => {
      if (open && (!about || !open.el.isConnected)) hide();
    });
    useEffect(() => keep, []);
    useEffect(() => {
      if (!open) return;
      const press = (e) => {
        const path = e.composedPath();
        if (!path.includes(node.current) && !path.includes(open.el)) hide();
      };
      const key = (e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        if (node.current && node.current.contains(e.composedPath()[0])) open.el.focus();
        hide();
      };
      const move = (e) => {
        const path = e.composedPath(), { left, right, top, bottom } = open.rect;
        if (path.includes(node.current) || path.includes(open.el) || e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) return keep();
        if (!timer.current) timer.current = setTimeout(hide, 200);
      };
      if (open.hover) document.addEventListener("pointermove", move, true);
      document.addEventListener("pointerdown", press, true);
      document.addEventListener("keydown", key, true);
      return () => {
        keep();
        document.removeEventListener("pointermove", move, true);
        document.removeEventListener("pointerdown", press, true);
        document.removeEventListener("keydown", key, true);
      };
    }, [open]);
    const inside = (el) => !!el && !!node.current && node.current.contains(el);
    const card = (item2, kind, label) => {
      const press = onCard && (() => onCard(item2.original)), about2 = aboutOf(item2);
      if (!about2) return press ? ["button", { type: "button", title: label, "aria-label": label, onClick: press }] : ["span", item2.title || item2.project || item2.thinking ? { role: "img", title: label, "aria-label": label } : { "aria-hidden": true }];
      const shown = () => open && open.id === item2.id;
      return ["button", {
        type: "button",
        "aria-label": label + " · " + (about2.private ? t("private") : about2.name || about2.links[0].label),
        "aria-expanded": !!shown(),
        onPointerDown: (e) => {
          pointer.current = e.pointerType;
        },
        onPointerEnter: (e) => {
          if (e.pointerType === "mouse" && !shown()) show(item2, kind, e.currentTarget, true);
        },
        onFocus: (e) => {
          if (e.currentTarget.matches(":focus-visible")) show(item2, kind, e.currentTarget);
        },
        onBlur: (e) => {
          done.current = false;
          if (!inside(e.relatedTarget)) hide();
        },
        onKeyDown: (e) => {
          pointer.current = "";
          const first = node.current && node.current.querySelector("a");
          if (e.key === "Tab" && !e.shiftKey && shown() && first && !done.current) {
            e.preventDefault();
            first.focus();
          }
        },
        // By touch, the first press shows the bubble; the second one opens the card, or closes the bubble.
        onClick: (e) => {
          const touch = pointer.current === "touch";
          if (touch ? shown() : press) {
            hide();
            return press && press();
          }
          show(item2, kind, e.currentTarget);
        }
      }];
    };
    const place = (el) => {
      node.current = el;
      if (!el) return;
      el.style.left = Math.max(4, Math.min(root.current.clientWidth - el.offsetWidth - 4, open.x - el.offsetWidth / 2)) + "px";
      el.style.top = (open.top - el.offsetHeight - 6 >= 0 ? open.top - el.offsetHeight - 6 : open.bottom + 6) + "px";
    };
    const bubble = about && h(
      "div",
      { ref: place, className: "about", role: "group", "aria-label": about.private ? t("private") : about.name || about.links[0].label },
      about.private && h("span", { className: "about-name" }, h("svg", { viewBox: "0 0 24 24", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true }, h("rect", { x: 4, y: 11, width: 16, height: 10, rx: 2 }), h("path", { d: "M8 11V7a4 4 0 0 1 8 0v4" })), t("private")),
      about.name && h("b", { className: "about-name" }, about.name),
      !about.private && about.links.map(({ kind, url, label }, i) => h(
        "a",
        {
          key: i,
          href: url,
          target: "_blank",
          rel: "noopener noreferrer",
          onKeyDown: (e) => {
            if (e.key !== "Tab") return;
            const links = node.current.querySelectorAll("a");
            if (e.shiftKey && e.currentTarget === links[0] || !e.shiftKey && e.currentTarget === links[links.length - 1]) {
              e.preventDefault();
              done.current = !e.shiftKey;
              open.el.focus();
            }
          },
          onBlur: (e) => {
            if (e.relatedTarget !== open.el && !inside(e.relatedTarget)) hide();
          }
        },
        kind === "github" ? h("svg", { viewBox: "0 0 16 16", width: 16, height: 16, fill: "currentColor", "aria-hidden": true }, h("path", { d: "M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" })) : h("svg", { viewBox: "0 0 24 24", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" })),
        h("span", null, label)
      ))
    );
    return { root, card, bubble };
  }

  // src/queue-layout.js
  var HOUSE_KINDS = ["ready", "scheduled", "work", "mine", "blocked"];
  function houseLayout({ width, max, counts = {}, big = false, tall = 0 }) {
    const W = Math.max(300, Math.round(width)), vertical = W < (big ? 900 : 640), hall = big ? 20 : 13, label = big ? 30 : 24, half = Math.ceil(Math.max(1, max) / 2);
    const count = (kind) => counts[kind] || 0, step = vertical ? 70 : 84;
    const perRow = (w) => Math.max(1, Math.floor((w - 12) / step)), needs = (kind, w) => label + Math.ceil(Math.max(1, count(kind)) / perRow(w)) * 88 + 8;
    let height, mid, rooms, office, cols, rows, exitAt;
    if (!vertical) {
      const yard = Math.round(big ? Math.max(190, W * 0.19) : Math.min(210, Math.max(108, W * 0.17))), out = big ? 68 : 52;
      const wait = Math.round(big ? Math.max(190, W * 0.22) : Math.min(230, Math.max(108, W * 0.19)));
      const oW = W - yard - out - wait, inner = oW - 14;
      const room = big ? Math.max(200, tall / 2 - hall - label - 6) : 88;
      let best = 0;
      cols = half;
      rows = 1;
      for (let r = 1; r <= 6; r++) {
        const c = Math.ceil(half / r), size2 = big ? Math.min((room / r - 16) * 0.8, inner / c * 0.66, 104) : Math.min(room / r * 0.94, inner / c * 0.66);
        if (size2 > best + 0.5) {
          best = size2;
          cols = c;
          rows = r;
        }
      }
      if (big && best < 56) {
        cols = Math.max(1, Math.min(half, Math.floor(inner / 92)));
        rows = Math.ceil(half / cols);
      }
      const side = big ? Math.max(label + rows * 92 + 6, needs("ready", yard), needs("scheduled", yard), needs("mine", wait), needs("blocked", wait)) : 0;
      height = big ? Math.max(tall, side * 2 + hall * 2) : 236;
      mid = Math.round(height / 2) + (big ? 0 : 7);
      exitAt = W - out;
      office = { x: yard, y: 0, w: oW, h: height };
      rooms = {
        ready: { x: 0, y: 0, w: yard - 4, h: mid - hall },
        scheduled: { x: 0, y: mid + hall, w: yard - 4, h: height - mid - hall },
        office,
        mine: { x: yard + oW, y: 0, w: wait, h: mid - hall },
        blocked: { x: yard + oW, y: mid + hall, w: wait, h: height - mid - hall },
        exit: { x: exitAt, y: 0, w: out, h: height }
      };
    } else {
      const yard = big ? Math.max(needs("ready", W / 2 - 24), needs("scheduled", W / 2 - 24)) : 88, wait = big ? Math.max(needs("mine", W / 2 - 24), needs("blocked", W / 2 - 24)) : 86, out = big ? 44 : 28;
      const inner = W / 2 - hall - 10;
      if (big) {
        cols = Math.max(1, Math.min(half, Math.floor(inner / 70)));
        rows = Math.ceil(half / cols);
      } else {
        cols = half <= 6 ? 2 : half <= 18 ? 3 : 4;
        cols = Math.min(half, cols);
        rows = Math.ceil(half / cols);
      }
      const oH = big ? label + rows * 88 + 8 : label + Math.max(110, Math.min(half <= 8 ? 142 : half <= 18 ? 186 : 228, rows * 64)) + 4;
      height = yard + oH + wait + out;
      mid = Math.round(W / 2);
      exitAt = height - out;
      office = { x: 0, y: yard, w: W, h: oH };
      rooms = {
        ready: { x: 0, y: 0, w: mid - hall, h: yard - 4 },
        scheduled: { x: mid + hall, y: 0, w: W - mid - hall, h: yard - 4 },
        office,
        mine: { x: 0, y: yard + oH, w: mid - hall, h: wait },
        blocked: { x: mid + hall, y: yard + oH, w: W - mid - hall, h: wait },
        exit: { x: 0, y: exitAt, w: W, h: out }
      };
    }
    const blocks = vertical ? [{ x: 7, y: office.y + label, w: mid - hall - 9, h: office.h - label - 4 }, { x: mid + hall + 2, y: office.y + label, w: W - mid - hall - 9, h: office.h - label - 4 }] : [{ x: office.x + 7, y: label, w: office.w - 14, h: mid - hall - label }, { x: office.x + 7, y: mid + hall + 2, w: office.w - 14, h: height - mid - hall - 8 }];
    const dx = blocks[0].w / cols, dy = Math.min(blocks[0].h, blocks[1].h) / rows, name = big ? 16 : 0;
    const size = Math.floor(Math.min((dy - name) * (big ? 0.8 : 0.94), dx * 0.66, big ? 104 : 58)), desks = [];
    for (let i = 0; i < max; i++) {
      const b = blocks[i % 2], n = i >> 1, c = vertical ? n % cols : Math.floor(n / rows), r = vertical ? Math.floor(n / cols) : n % rows;
      const x = b.x + dx * (c + 0.5), y = b.y + dy * (r + 0.5) - name / 2;
      desks.push({ x, y, gate: vertical ? b.y + dy * r + 2 : b.x + dx * c + 1 });
    }
    const places = {};
    for (const kind of ["ready", "scheduled", "mine", "blocked"]) {
      const r = rooms[kind], n = count(kind), w = r.w - 12, hh = r.h - label - 4;
      let s = big ? 56 : 44, per, lines;
      if (big) {
        per = perRow(r.w);
        lines = Math.max(1, Math.ceil(n / per));
      } else for (; ; s -= 4) {
        per = Math.max(1, Math.floor(w / (s + 6)));
        lines = Math.max(1, Math.floor(hh / (s + 2)));
        if (per * lines >= n || s <= 28) break;
      }
      const pitchX = Math.min(big ? 96 : s + 14, w / per), pitchY = big ? 88 : Math.min(s + 8, hh / lines), cap = per * lines;
      const near = kind === "ready" && !vertical, x0 = near ? r.x + r.w - 6 : r.x + 6, dir = near ? -1 : 1;
      places[kind] = { size: s, cap, shown: n <= cap ? n : cap - 1, at: (i) => {
        const x = x0 + dir * pitchX * (i % per + 0.5), y = r.y + label + pitchY * (Math.floor(i / per) + 0.5) - name / 2;
        return { x, y, gate: kind === "ready" || kind === "scheduled" ? vertical ? y : x : vertical ? r.y + r.h - 16 : r.x + r.w - 20 };
      } };
    }
    const spot = (kind, i) => kind === "work" ? desks[i] : places[kind].at(i);
    const length = vertical ? height : W, along = (u) => vertical ? { x: mid, y: u } : { x: u, y: mid };
    const toHall = (p) => [{ x: p.x, y: p.y }, vertical ? { x: p.x, y: p.gate } : { x: p.gate, y: p.y }, along(p.gate)];
    const outside = { before: [along(-40)], after: [along(length + 40)] };
    return { width: W, height, vertical, mid, hall, label, rooms, desks, size, cell: { w: dx, h: dy }, places, spot, toHall, outside, entrance: vertical ? office.y : office.x, exit: exitAt };
  }
  var houseKey = (item) => item.id;
  function houseMoves(prev, next) {
    const index = (house) => {
      const m = /* @__PURE__ */ new Map();
      HOUSE_KINDS.forEach((kind) => house[kind].forEach((item) => m.set(houseKey(item), { kind, item })));
      return m;
    };
    const before = index(prev), after = index(next), done = new Set((next.done || []).map(houseKey)), moves = [];
    after.forEach(({ kind, item }, key) => {
      const old = before.get(key);
      if (!old || old.kind !== kind) moves.push({ key, item, from: old ? old.kind : null, to: kind });
    });
    before.forEach(({ kind, item }, key) => {
      if (!after.has(key)) moves.push({ key, item, from: kind, to: done.has(key) ? "delivered" : kind === "ready" || kind === "scheduled" ? "away" : "exit" });
    });
    return moves;
  }

  // src/state.js
  function stateToHouse(state = {}, options = {}) {
    state ||= {};
    options ||= {};
    const house = { ready: [], scheduled: [], work: [], mine: [], blocked: [], more: state.later || 0, done: (state.done || []).map((id) => ({ id })) };
    for (const card of state.cards || []) {
      if (!HOUSE_KINDS.includes(card.room)) continue;
      const item = { ...card, original: card };
      for (const field of ["title", "project", "activity", "about", "model", "aura", "turns", "thinking"]) if (options[field] === false) delete item[field];
      if (card.room !== "work" || ![1, 2, 3].includes(item.thinking)) delete item.thinking;
      if (item.project) {
        const key = item.project, project = state.projects?.[key];
        item.project_slug = key;
        item.project = project?.name;
        item.logo = project?.logo;
        item.colour = project?.colour;
      }
      house[card.room].push(item);
    }
    const max = state.slots == null ? null : state.slots;
    return { house, desks: { max, blocked: max === 0, open: max, drawn: max == null ? 0 : max + (state.closedSlots || 0) } };
  }

  // src/logo.js
  function projectInitials(name) {
    const words = String(name || "").split(/[\s\-_.]+/u).filter(Boolean);
    return (words.length > 1 ? Array.from(words[0])[0] + Array.from(words[1])[0] : Array.from(words[0] || "").slice(0, 2).join("")).toUpperCase();
  }
  var logoPaths = /* @__PURE__ */ new Map();
  function logoPattern(slug) {
    if (logoPaths.has(slug)) return logoPaths.get(slug);
    let hash = 2166136261;
    for (const c of Array.from(slug || "")) hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], direction = hash % 4;
    let d = "";
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const level = [15 - x, x, 15 - y, y][direction];
      if (bayer[y % 4 * 4 + x % 4] <= level) d += `M${x * 2} ${y * 2}h2v2h-2z`;
    }
    const value = { d, color: ["var(--amber)", "var(--blue)", "var(--purple)", "var(--green)", "var(--yellow)"][hash % 5] };
    logoPaths.set(slug, value);
    return value;
  }
  function ProjectLogo({ item, size }) {
    const pattern = logoPattern(item.project_slug);
    return h("span", { className: "project-logo", "aria-hidden": true, style: { width: size, height: size } }, item.logo ? h("img", { src: item.logo, alt: "" }) : h("svg", { viewBox: "0 0 32 32" }, h("path", { d: pattern.d, fill: item.colour || pattern.color }), item.project && h("text", { x: 16, y: 17, textAnchor: "middle", dominantBaseline: "central", className: "logo-initials" }, projectInitials(item.project))));
  }

  // src/moves.js
  var HOUSE_MS = 2600;
  function useSize(root, big) {
    const [width, setWidth] = useState(0), [tall, setTall] = useState(0);
    useEffect(() => {
      const el = root.current;
      if (!el) return;
      const fit = () => {
        setWidth(el.clientWidth);
        if (big) setTall(Math.max(0, window.innerHeight - 130));
      };
      fit();
      const watch = new ResizeObserver(fit);
      watch.observe(el);
      return () => watch.disconnect();
    }, []);
    return { width, tall };
  }
  function useMoves({ root, house, placed, layout, width }) {
    const last = useRef(null), [leaving, setLeaving] = useState([]);
    useEffect(() => {
      const before = last.current;
      last.current = { house, placed, layout, width };
      if (!before || !before.width || before.width !== width || before.layout.height !== layout.height || document.hidden || !root.current || !root.current.animate) return;
      const bot = (key) => Array.from(root.current.querySelectorAll(".house-bot")).find((el) => el.dataset.key === key);
      const moves = houseMoves(before.house, house), moved = new Set(moves.map((m) => m.key)), gone = [];
      const travel = (el, way, end, ms) => {
        const steps = way.filter((p, i) => !i || Math.abs(p.x - way[i - 1].x) + Math.abs(p.y - way[i - 1].y) > 1), lengths = steps.map((p, i) => i ? Math.hypot(p.x - steps[i - 1].x, p.y - steps[i - 1].y) : 0), sum = lengths.reduce((a, c) => a + c, 0) || 1;
        let run = 0;
        el.classList.add("moving");
        const motion = el.animate(steps.map((p, i) => {
          run += lengths[i];
          return { offset: Math.min(1, run / sum), transform: `translate(-50%,-50%) translate(${p.x - end.x}px,${p.y - end.y}px)` };
        }), { duration: ms, easing: "linear" });
        motion.onfinish = motion.oncancel = () => el.classList.remove("moving");
      };
      const flip = (list) => list.slice().reverse();
      moves.forEach((move) => {
        const from = before.placed.get(move.key), to = placed.get(move.key);
        if (to) {
          const el = bot(move.key);
          if (!el) return;
          const start = from ? layout.toHall(from.at) : layout.outside.before;
          travel(el, start.concat(flip(layout.toHall(to.at))), to.at, HOUSE_MS);
        } else if (from && !HOUSE_KINDS.includes(move.to)) gone.push(Object.assign({}, from, { key: move.key, to: move.to }));
      });
      placed.forEach((to, key) => {
        const from = before.placed.get(key);
        if (moved.has(key) || !from || from.kind !== to.kind || Math.hypot(from.at.x - to.at.x, from.at.y - to.at.y) < 1) return;
        const el = bot(key);
        if (el) travel(el, [from.at, to.at], to.at, 700);
      });
      if (gone.length) {
        setLeaving((old) => old.filter((x) => !gone.some((g) => g.key === x.key)).concat(gone));
      }
    });
    const drop = (key) => setLeaving((old) => old.filter((x) => x.key !== key));
    return [leaving, drop];
  }
  function HouseLeaver({ gone, layout, exitAt, art, done }) {
    const ref = useRef(null), delivered = gone.to === "delivered";
    useEffect(() => {
      const way = layout.toHall(gone.at).concat(gone.to === "away" ? layout.outside.before : layout.outside.after);
      const lengths = way.map((p, i) => i ? Math.hypot(p.x - way[i - 1].x, p.y - way[i - 1].y) : 0), sum = lengths.reduce((a, c) => a + c, 0) || 1;
      let run = 0;
      ref.current.animate(way.map((p, i) => {
        run += lengths[i];
        return { offset: Math.min(1, run / sum), transform: `translate(-50%,-50%) translate(${p.x}px,${p.y}px)` };
      }), { duration: HOUSE_MS + 600, easing: "linear", fill: "forwards" });
      const timer = setTimeout(done, HOUSE_MS + 1900);
      return () => clearTimeout(timer);
    }, []);
    return h(
      "span",
      { "aria-hidden": true },
      h("span", { ref, className: "house-bot house-leaver moving" + (delivered ? " delivered" : ""), style: { left: 0, top: 0, width: gone.size, height: gone.tall || gone.size, transform: `translate(-50%,-50%) translate(${gone.at.x}px,${gone.at.y}px)` } }, h("span", { className: "bot-art" }, art), h("i", { className: "bot-parcel" })),
      delivered && h("span", { className: "house-confetti", style: { left: exitAt.x, top: exitAt.y } }, ...Array.from({ length: 14 }, (_, i) => h("i", { key: i, style: { "--x": Math.round(Math.cos(i * 2.4) * (12 + i * 1.6)) + "px", "--y": Math.round(Math.sin(i * 2.4) * (12 + i * 1.6)) + "px", background: ["var(--amber)", "var(--green)", "var(--blue)", "var(--purple)"][i % 4] } })))
    );
  }

  // src/queue.js
  var houseDesks = /* @__PURE__ */ new Map();
  function seatDesks(work) {
    const here = new Set(work.map(houseKey));
    houseDesks.forEach((_, key) => {
      if (!here.has(key)) houseDesks.delete(key);
    });
    const used = new Set(houseDesks.values());
    work.forEach((item) => {
      const key = houseKey(item), at = houseDesks.get(key);
      if (at != null && at < Math.max(work.length, seatDesks.max || 0)) return;
      used.delete(at);
      let n = 0;
      while (used.has(n)) n++;
      used.add(n);
      houseDesks.set(key, n);
    });
  }
  var BOT_SHADE = (() => {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    let d = "";
    for (let y = 0; y < 18; y++) for (let x = 0; x < 28; x++) if (bayer[y % 4 * 4 + x % 4] < x / 28 * 9 + y / 18 * 8 - 3) d += `M${x / 2} ${y / 2}h.5v.5h-.5z`;
    return d;
  })();
  function botArt({ id, project_slug, project: name, logo, colour }, letters) {
    const seed = project_slug || id;
    const color = colour || logoPattern(seed).color, dark = `color-mix(in srgb,${color} 38%,black)`, light2 = `color-mix(in srgb,${color} 55%,white)`;
    let hash = 7;
    for (const c of Array.from(seed)) hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
    const build = (hash >>> 9) % 4, eyes2 = "white", glass = `color-mix(in srgb,${color} 12%,black)`;
    const head2 = [[px(8, 3, 8, 1, light2), px(7, 4, 10, 5, color), px(8, 5, 8, 3, glass)], [px(6, 3, 12, 1, light2), px(6, 4, 12, 5, color), px(7, 5, 10, 3, glass)], [px(8, 1, 8, 1, light2), px(8, 2, 8, 7, color), px(9, 4, 6, 3, glass)], [px(5, 4, 14, 1, light2), px(5, 5, 14, 4, color), px(6, 5, 12, 3, glass)]][build];
    const crest = [[px(11.5, 0, 1, 3, dark), px(11, 0, 2, 1, light2)], [px(6, 0, 1, 2, light2), px(7, 1, 1, 2, color), px(17, 0, 1, 2, light2), px(16, 1, 1, 2, color)], [px(6, 2, 2, 3, dark), px(16, 2, 2, 3, dark), px(11, 0, 2, 1, light2)], [px(10, 1, 4, 1, light2), px(9, 2, 6, 2, color), px(11, 0, 2, 1, light2)]][build];
    const top = [5, 5, 4.5, 5.5][build], look = build === 3 ? [8, 14] : [9, 13];
    const text = projectInitials(name);
    return h(
      "svg",
      { viewBox: "0 0 24 24", shapeRendering: "crispEdges", "aria-hidden": true },
      px(5, 22.5, 14, 1.5, "black", { fillOpacity: 0.28 }),
      h("g", { className: "b-wheels" }, px(5, 20, 4, 3, dark), px(15, 20, 4, 3, dark), px(6, 21, 1, 1, light2, { className: "b-hub" }), px(16, 21, 1, 1, light2, { className: "b-hub" })),
      h(
        "g",
        { className: "b-body" },
        px(5, 10, 14, 10, color),
        px(4, 11, 1, 8, dark),
        px(19, 11, 1, 8, dark),
        px(5, 10, 14, 1, light2),
        h("path", { d: BOT_SHADE, transform: "translate(5 11)", fill: dark, fillOpacity: 0.75 }),
        h("g", { className: "b-arm b-left" }, px(1, 10, 3, 3, color), px(1, 10, 3, 1, light2), px(1.5, 13, 2, 4, dark), px(1, 17, 3, 2, color)),
        h("g", { className: "b-arm b-right" }, px(20, 10, 3, 3, color), px(20, 10, 3, 1, light2), px(20.5, 13, 2, 4, dark), px(20, 17, 3, 2, color)),
        px(5.5, 10.5, 13, 9, dark),
        px(6, 11, 12, 8, "var(--bg)"),
        logo ? h("image", { href: logo, x: 6.5, y: 11.25, width: 11, height: 7.5, preserveAspectRatio: "xMidYMid meet", style: { imageRendering: "auto" } }) : letters && name ? h("text", { x: 12, y: 15.3, textAnchor: "middle", dominantBaseline: "central", className: "bot-letters", fontSize: 7 }, text) : h("path", { d: BOT_SHADE, transform: "translate(6 11) scale(.857 .888)", fill: color })
      ),
      h("g", { className: "b-head" }, ...crest, ...head2, h("g", { className: "b-eyes" }, px(look[0], top + 1, 2, 1.5, eyes2), px(look[1], top + 1, 2, 1.5, eyes2)))
    );
  }
  function screenArt(activity) {
    const ink = "var(--amber)", soft = "var(--muted)", bars = (widths) => widths.map((w, i) => px(3, 2 + i * 3, w, 1.5, i % 2 ? soft : ink, { key: i, className: "s-line", style: { animationDelay: i * 0.35 + "s" } }));
    if (activity === "write") return bars([14, 18, 10, 16]);
    if (activity === "run") return h("g", { className: "s-scroll" }, ...bars([8, 14, 6, 17, 11, 15, 7, 13, 9, 16]));
    if (activity === "read") return h("g", null, px(5, 1, 14, 14, "white"), ...[3, 5.5, 8, 10.5].map((y, i) => px(7, y, i === 3 ? 6 : 10, 1, "black", { key: y })), px(5, 3, 14, 2, ink, { className: "s-read", fillOpacity: 0.45 }));
    if (activity === "browse") return h("g", null, px(2, 1, 20, 2.5, soft), px(3, 1.75, 1, 1, ink), h("circle", { cx: 12, cy: 9.5, r: 4.5, fill: "none", stroke: ink, strokeWidth: 1.2 }), h("ellipse", { cx: 12, cy: 9.5, rx: 2, ry: 4.5, fill: "none", stroke: ink, strokeWidth: 0.9, className: "s-globe" }), px(7.5, 9, 9, 1, ink));
    if (activity === "delegate") return h("g", null, px(10, 6, 4, 4, ink), ...[[3, 2], [17, 2], [3, 11], [17, 11]].map(([x, y], i) => px(x, y, 4, 3, soft, { key: i, className: "s-blink", style: { animationDelay: i * 0.3 + "s" } })));
    if (activity === "think") return h("g", null, ...[6, 11, 16].map((x, i) => px(x, 7, 2.5, 2.5, ink, { key: x, className: "s-blink", style: { animationDelay: i * 0.3 + "s" } })));
    return null;
  }
  function HousePlan({ layout, work, seats, max, closing, wait }) {
    const { width: W, height: H, vertical, mid, hall, rooms, desks, size, cell, places, entrance, exit } = layout, id = "house" + W + (size | 0), out = [];
    const o = rooms.office, m = rooms.mine, b = rooms.blocked, k = { fill: "none", className: "plan-wall" };
    const box = (x, y, w, ht, cls) => out.push(h("rect", { key: out.length, x, y, width: w, height: ht, className: cls })), wall = (d) => out.push(h("path", Object.assign({ key: out.length, d }, k)));
    const fill = (r, pattern) => out.push(h("rect", { key: out.length, x: r.x, y: r.y, width: r.w, height: r.h, fill: `url(#${id + pattern})` }));
    box(0, 0, W, H, "plan-ground");
    fill({ x: 0, y: 0, w: W, h: H }, "g");
    if (vertical) {
      box(2, entrance, W - 4, exit - entrance, "plan-floor");
      fill({ x: 2, y: entrance, w: W - 4, h: exit - entrance }, "f");
      box(mid - hall, 0, hall * 2, H, "plan-hall");
      fill({ x: mid - hall, y: 0, w: hall * 2, h: H }, "h");
      if (wait) box(m.x + 2, m.y, m.w - 2, m.h, "plan-yours");
      const a = entrance, c = m.y, e = exit, L = 2, R = W - 2, d = e - 30;
      wall(`M${mid - hall} ${a}H${L}V${e}H${mid - hall}M${mid + hall} ${a}H${R}V${e}H${mid + hall}`);
      wall(`M${L} ${c}H${mid - hall}V${d}M${R} ${c}H${mid + hall}V${d}`);
    } else {
      box(entrance, 2, exit - entrance, H - 4, "plan-floor");
      fill({ x: entrance, y: 2, w: exit - entrance, h: H - 4 }, "f");
      box(0, mid - hall, W, hall * 2, "plan-hall");
      fill({ x: 0, y: mid - hall, w: W, h: hall * 2 }, "h");
      if (wait) box(m.x, 2, m.w, m.h - 2, "plan-yours");
      const a = entrance, c = m.x, e = exit, T = 2, B = H - 2, d = e - 34;
      wall(`M${a} ${mid - hall}V${T}H${e}V${mid - hall}M${a} ${mid + hall}V${B}H${e}V${mid + hall}`);
      wall(`M${c} ${T}V${mid - hall}H${d}M${c} ${B}V${mid + hall}H${d}`);
    }
    [entrance, exit].forEach((u, i) => {
      const s = i ? "plan-mat out" : "plan-mat";
      vertical ? box(mid - hall + 3, u - 3, hall * 2 - 6, 6, s) : box(u - 3, mid - hall + 3, 6, hall * 2 - 6, s);
    });
    const by = new Map(work.map((item, i) => [seats[i], item]));
    desks.forEach((p, i) => {
      const item = by.get(i), shut = !item && i >= max, s = size, wide = Math.min(cell.w * 0.94, s * 1.62), x = p.x - wide / 2, act = item ? item.stale ? "idle" : item.activity || "think" : null, sw = Math.max(9, wide - s * 0.74), sh = sw * 0.7, sx = p.x + wide / 2 - sw - 1, sy = p.y - s * 0.4;
      out.push(h(
        "g",
        { key: "d" + i, className: "plan-desk" + (item ? " on act-" + act : "") + (shut ? " off" : item && closing.has(houseKey(item)) ? " over" : ""), shapeRendering: "crispEdges" },
        h("rect", { x, y: p.y - s * 0.02, width: wide, height: s * 0.3, rx: 1.5, className: "desk-top" }),
        h("rect", { x, y: p.y + s * 0.28, width: wide, height: Math.max(2, s * 0.1), className: "desk-side" }),
        h("rect", { x: sx, y: sy, width: sw, height: sh, rx: 1, className: "desk-screen" }),
        h("rect", { x: sx + sw * 0.4, y: sy + sh, width: sw * 0.2, height: Math.max(1, p.y - sy - sh + s * 0.04), className: "desk-side" }),
        item && h("svg", { x: sx + 1, y: sy + 1, width: Math.max(1, sw - 2), height: Math.max(1, sh - 2), viewBox: "0 0 24 16", preserveAspectRatio: "xMidYMid slice" }, screenArt(act)),
        shut && h("path", { d: `M${sx + 1.5} ${sy + 1.5}l${sw - 3} ${sh - 3}M${sx + sw - 1.5} ${sy + 1.5}l${3 - sw} ${sh - 3}`, className: "desk-cross" }),
        !item && !shut && s > 30 && h("rect", { x: p.x - s * 0.36, y: p.y + s * 0.08, width: s * 0.3, height: s * 0.28, rx: 2, className: "desk-chair" })
      ));
    });
    ["mine", "blocked", "scheduled"].forEach((kind) => {
      const place = places[kind];
      for (let i = 0; i < Math.max(place.shown, kind === "scheduled" ? 0 : Math.min(place.cap, 3)); i++) {
        const p = place.at(i), s = place.size;
        out.push(h("g", { key: kind + i, shapeRendering: "crispEdges" }, h("rect", { x: p.x - s * 0.5, y: p.y + s * 0.1, width: s, height: s * 0.22, rx: 1.5, className: "plan-seat" }), h("rect", { x: p.x - s * 0.42, y: p.y + s * 0.32, width: 3, height: s * 0.16, className: "desk-side" }), h("rect", { x: p.x + s * 0.42 - 3, y: p.y + s * 0.32, width: 3, height: s * 0.16, className: "desk-side" })));
      }
    });
    const plant = (x, y) => out.push(h("g", { key: "p" + x + y, transform: `translate(${x} ${y})`, shapeRendering: "crispEdges" }, px(-5, -7, 10, 8, "color-mix(in srgb,var(--ok) 70%,black)"), px(-3, -9, 6, 2, "var(--ok)"), px(-7, -5, 2, 4, "var(--ok)"), px(5, -5, 2, 4, "var(--ok)"), px(-3, -6, 3, 2, "var(--ok)"), px(1, -3, 3, 2, "var(--ok)"), px(-4, 1, 8, 2, "color-mix(in srgb,var(--yellow) 70%,black)"), px(-3, 3, 6, 4, "color-mix(in srgb,var(--yellow) 50%,black)")));
    if (vertical) {
      plant(W - 12, o.y + 12);
    } else {
      plant(o.x + o.w - 11, 14);
      plant(exit + (W - exit) / 2, H - 14);
      plant(exit + (W - exit) / 2 - 8, H - 24);
    }
    const dots = (cells, step, cls) => h("path", { className: cls, d: cells.map(([x, y]) => `M${x * step} ${y * step}h${step}v${step}h-${step}z`).join("") });
    return h(
      "svg",
      { className: "house-plan", width: W, height: H, viewBox: `0 0 ${W} ${H}`, "aria-hidden": true },
      h(
        "defs",
        null,
        h("pattern", { id: id + "g", width: 16, height: 16, patternUnits: "userSpaceOnUse" }, dots([[0, 0], [5, 1], [2, 4], [7, 5], [4, 7]], 2, "dot-ground")),
        h("pattern", { id: id + "f", width: 24, height: 24, patternUnits: "userSpaceOnUse" }, h("path", { d: "M0 .5H24M.5 0V24", className: "floor-line" })),
        h("pattern", { id: id + "h", width: 8, height: 8, patternUnits: "userSpaceOnUse" }, dots([[0, 0], [2, 2]], 2, "dot-hall"))
      ),
      ...out
    );
  }
  function HouseBot({ item, kind, at, size, big, card, t, delay, closes }) {
    const [tag, props] = card(item, kind, closes), act = kind === "work" ? item.stale ? "idle" : item.activity || "think" : "";
    return h(
      tag,
      {
        ...props,
        className: "house-bot is-" + kind + (act ? " act-" + act : "") + (item.stale ? " stale" : ""),
        "data-key": houseKey(item),
        style: { left: at.x, top: at.y, width: size, height: size, "--delay": -delay + "s" }
      },
      h("span", { className: "bot-art" }, botArt(item, size >= 24)),
      kind === "mine" ? h("i", { className: "bot-sign mine" }, "!") : kind === "blocked" ? h("i", { className: "bot-sign" }, "…") : kind === "scheduled" ? h("i", { className: "bot-sign z" }, "z") : item.stale ? h("i", { className: "bot-sign mine" }, "?") : act === "think" ? h("i", { className: "bot-sign dots" }, h("b"), h("b"), h("b")) : act === "delegate" ? h("i", { className: "bot-waves" }, h("b"), h("b")) : null,
      h("i", { className: "bot-parcel", "aria-hidden": true }),
      big && item.project && h("span", { className: "bot-name" }, item.project),
      big && closes && h("span", { className: "bot-closes" }, t("closes"))
    );
  }
  function closingCards(work, seatOf, open) {
    if (open == null) return /* @__PURE__ */ new Set();
    return new Set(work.map((item) => [houseKey(item), seatOf(item)]).sort((a, b) => (b[1] == null ? 1e9 : b[1]) - (a[1] == null ? 1e9 : a[1])).slice(0, Math.max(0, work.length - open)).map(([key]) => key));
  }
  function houseSeats(house, desks) {
    const max = desks.max == null ? house.work.length : desks.open;
    seatDesks.max = desks.blocked ? 1e9 : max;
    seatDesks(house.work);
    const seats = house.work.map((item) => houseDesks.get(houseKey(item))), total = Math.max(1, desks.drawn, max, ...seats.map((n) => n + 1)), closing = closingCards(house.work, (item) => houseDesks.get(houseKey(item)), max);
    return { max, seats, total, closing };
  }
  function Queue({ house, desks, t, card, big, onMore }) {
    const root = useRef(null), { width, tall } = useSize(root, big);
    const { max, seats, total, closing } = houseSeats(house, desks);
    const counts = { ready: house.ready.length, scheduled: house.scheduled.length, mine: house.mine.length, blocked: house.blocked.length };
    const layout = houseLayout({ width: width || 800, max: total, counts, big, tall }), placed = /* @__PURE__ */ new Map();
    HOUSE_KINDS.forEach((kind) => house[kind].forEach((item, i) => {
      if (kind !== "work" && i >= layout.places[kind].shown) return;
      placed.set(houseKey(item), { item, kind, at: layout.spot(kind, kind === "work" ? seats[i] : i), size: kind === "work" ? layout.size : layout.places[kind].size });
    }));
    const [leaving, drop] = useMoves({ root, house, placed, layout, width });
    const mineOn = house.mine.length > 0, room = (kind, r2, label, more) => h("span", { key: "l" + kind, className: "house-label label-" + kind, style: { left: r2.x + 7, top: r2.y + (big ? 8 : 5), maxWidth: r2.w - 9 } }, label, more);
    const chips = ["ready", "mine", "blocked", "scheduled"].map((kind) => {
      const p = layout.places[kind], extra = counts[kind] - p.shown;
      if (extra <= 0) return null;
      const at = p.at(p.shown);
      return h(onMore ? "button" : "span", { key: "m" + kind, ...moreProps(t, extra, onMore), className: "house-more", style: { left: at.x, top: at.y, width: p.size, height: p.size } }, "+" + extra);
    });
    const r = layout.rooms, exitAt = layout.vertical ? { x: layout.mid, y: layout.exit } : { x: layout.exit, y: layout.mid };
    return h("div", { ref: root, className: "house" + (big ? " big" : "") + (layout.vertical ? " tight" : ""), style: { height: layout.height } }, width > 0 && [
      h(HousePlan, { key: "plan", layout, work: house.work, seats, max, closing, wait: mineOn }),
      room("ready", r.ready, t("ready", { count: house.ready.length })),
      room("scheduled", r.scheduled, t("scheduled", { count: house.scheduled.length }), house.more > 0 && h("b", { title: t("later", { count: house.more }) }, " +" + house.more)),
      room("office", r.office, workLabel(t, house.work.length, desks)),
      room("mine", r.mine, t("mine", { count: house.mine.length })),
      room("blocked", r.blocked, t("blocked", { count: house.blocked.length })),
      h("span", { key: "lexit", className: "house-label label-exit", style: layout.vertical ? { left: layout.mid + layout.hall + 8, top: layout.exit + (big ? 14 : 7) } : { left: layout.exit + 7, top: layout.mid - layout.hall - 20 } }, t("exit")),
      ...Array.from(placed, ([key, p], i) => h(HouseBot, { key, item: p.item, kind: p.kind, at: p.at, size: p.size, big, card, t, closes: closing.has(key), delay: Array.from(key).reduce((n, c) => n + c.charCodeAt(0), 0) % 23 / 10 })),
      ...leaving.map((g) => h(HouseLeaver, { key: "gone" + g.key, gone: g, layout, exitAt, art: botArt(g.item, g.size >= 24), done: () => drop(g.key) })),
      ...chips
    ]);
  }

  // src/forge-layout.js
  var FORGE_COLOURS = ["#e8565c", "#3fb4ec", "#8fd92a", "#ec7fc0", "#f0902c", "#b48cff", "#3fe0c0", "#c2905a", "#f2f2f8", "#7c8cff"];
  var forgeHash = (s) => {
    let n = 2166136261;
    for (const c of String(s)) n = Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0;
    return n;
  };
  var forgeProject = (item) => item.project_slug || "";
  var forgeColours = /* @__PURE__ */ new Map();
  function forgeColour(projects) {
    Array.from(new Set(projects)).sort().forEach((project) => {
      if (forgeColours.has(project)) return;
      const held = new Set(forgeColours.values()), near = new Set(projects.map((p) => forgeColours.get(p)));
      const taken = held.size < FORGE_COLOURS.length ? held : near, start = forgeHash(project) % FORGE_COLOURS.length;
      const order = FORGE_COLOURS.map((_, i) => FORGE_COLOURS[(start + i) % FORGE_COLOURS.length]);
      forgeColours.set(project, order.find((c) => !taken.has(c)) || order[0]);
    });
    return forgeColours;
  }
  var SIDES = ["ready", "scheduled", "mine", "blocked"];
  var LABEL = 22;
  var NAMED = 76;
  var BACK = 21;
  var HALL = 24;
  var WALL = 20;
  var LOW = 12;
  var forgeSeats = /* @__PURE__ */ new Map();
  function seatCards(work, places) {
    const here = new Set(work.map(houseKey));
    forgeSeats.forEach((seat, key) => {
      if (!here.has(key) || seat >= places) forgeSeats.delete(key);
    });
    const used = new Set(forgeSeats.values()), rest = [];
    work.forEach((item) => {
      const key = houseKey(item);
      if (forgeSeats.has(key)) return;
      let seat = 0;
      while (used.has(seat)) seat++;
      if (seat >= places) return rest.push(item);
      used.add(seat);
      forgeSeats.set(key, seat);
    });
    return rest;
  }
  function forgeWalls(rooms, W, H, vertical, big) {
    const { ready, scheduled, work, mine, hall, blocked, exit } = rooms, feet = (r) => r.y + (big ? LABEL + 66 : r.h - (vertical ? 9 : 30)), doors = [], walls = [];
    const side = (a, b, kind, x, y) => doors.push({ a, b, kind, x, from: y - 17, to: y + 5, pa: { x: a === "outside" ? -40 : x - 10, y }, pb: { x: x + 10, y } });
    const face = (a, b, kind, x, y, tall, wide = 12) => doors.push({ a, b, kind, flat: true, y, tall, from: x - wide, to: x + wide, pa: { x, y: y - 2 }, pb: { x, y: y + tall + 4 } });
    const cut = (flat, kind, line, from, to, tall) => {
      doors.filter((d) => d.kind && !d.flat === !flat && (flat ? d.y : d.x) === line && d.from > from && d.to < to).sort((a, b) => a.from - b.from).forEach((d) => {
        walls.push({ kind, flat, [flat ? "y" : "x"]: line, from, to: d.from, tall });
        from = d.to;
      });
      walls.push({ kind, flat, [flat ? "y" : "x"]: line, from, to, tall });
    };
    const across = (kind, y, from, to, tall = WALL) => cut(true, kind, y, from, to, tall), down = (kind, x, from, to) => cut(false, kind, x, from, to), end = W - 3;
    side("outside", "ready", "ready", 3, feet(ready));
    if (vertical) {
      side("ready", "scheduled", "scheduled", scheduled.x, feet(ready));
      face("ready", "work", "ready", ready.w - 17, work.y, WALL);
      face("work", "hall", null, hall.x + hall.w / 2, mine.y, WALL);
      side("mine", "hall", "mine", hall.x, feet(mine));
      side("hall", "blocked", "blocked", blocked.x, feet(blocked));
      face("hall", "exit", null, hall.x + hall.w / 2, exit.y, LOW);
      across("ready", BACK, 0, ready.w, LOW);
      across("scheduled", BACK, scheduled.x, W, LOW);
      across("ready", work.y, 0, ready.w);
      across("scheduled", work.y, scheduled.x, W);
      for (const [kind, r] of [["mine", mine], ["blocked", blocked]]) {
        across(kind, r.y, r.x, r.x + r.w);
        across(kind, exit.y, r.x, r.x + r.w, LOW);
      }
      down("ready", 3, BACK, work.y);
      down("scheduled", scheduled.x, BACK, work.y);
      down("scheduled", end, BACK, work.y);
      down("mine", 3, mine.y, exit.y);
      down("mine", hall.x, mine.y, exit.y);
      down("blocked", blocked.x, blocked.y, exit.y);
      down("blocked", end, blocked.y, exit.y);
    } else {
      const aisle = hall.y + hall.h - 5;
      side("ready", "work", "ready", work.x, feet(ready));
      face("ready", "scheduled", "scheduled", ready.w - 19, scheduled.y, WALL);
      side("work", "mine", "mine", mine.x, feet(mine));
      side("work", "hall", null, hall.x, aisle);
      side("work", "blocked", "blocked", blocked.x, feet(blocked));
      side("hall", "exit", null, exit.x, aisle);
      across("ready", BACK, 0, ready.w, LOW);
      across("scheduled", scheduled.y, 0, scheduled.w);
      across("mine", BACK, mine.x, exit.x, LOW);
      across("mine", hall.y, mine.x, exit.x, LOW);
      across("blocked", blocked.y, blocked.x, exit.x);
      for (const x of [3, work.x]) {
        down("ready", x, BACK, scheduled.y);
        down("scheduled", x, scheduled.y, H);
      }
      for (const x of [mine.x, exit.x]) {
        down("mine", x, BACK, hall.y + LOW);
        down("blocked", x, blocked.y, H);
      }
    }
    return { walls, doors, out: vertical ? { x: hall.x + hall.w / 2, y: H + 60 } : { x: exit.x + exit.w / 2, y: 92 } };
  }
  function forgeWay(doors, from, to) {
    const reached = /* @__PURE__ */ new Map([[from, null]]), queue = [from], way = [];
    while (queue.length && !reached.has(to)) {
      const at = queue.shift();
      doors.forEach((d) => {
        const next = d.a === at ? d.b : d.b === at ? d.a : null;
        if (next && !reached.has(next)) {
          reached.set(next, { at, d });
          queue.push(next);
        }
      });
    }
    for (let room = to; reached.get(room); room = reached.get(room).at) {
      const { d } = reached.get(room), [before, after] = d.b === room ? [d.pa, d.pb] : [d.pb, d.pa];
      way.unshift(before, { ...after, room });
    }
    return way;
  }
  function forgeLayout(house, desks, { width, big = false, tall = 0 }) {
    const z = big && width >= 1120 ? 2 : 1, W = Math.max(300, Math.floor(width / z)), counts = Object.fromEntries(SIDES.map((kind) => [kind, house[kind].length]));
    const total = Math.max(1, desks.drawn || 0, desks.open || 0, house.work.length), base = houseLayout({ width: W, max: total, counts });
    const vertical = big ? W < 520 : base.vertical, half = Math.floor(W / 2), out = vertical ? 28 : 52;
    const yard = vertical ? half : Math.round(Math.min(210, Math.max(132, W * 0.17))), wait = vertical ? W - half : Math.round(Math.min(230, Math.max(162, W * 0.19)));
    const officeW = vertical ? W : W - yard - wait - out, minRow = big ? 78 : vertical ? 46 : 60, minPitch = big ? 62 : 54;
    const per = (w) => Math.max(1, Math.floor((w - 6) / (big ? 50 : 44))), needs = (kind, w) => LABEL + 16 + Math.ceil(Math.max(1, counts[kind]) / per(w)) * 78 + 4;
    const workNeeds = (w) => LABEL + Math.ceil(total / Math.floor((w - 8) / minPitch)) * minRow + 6;
    let H, rooms;
    if (vertical) {
      const top = big ? Math.max(needs("ready", half), needs("scheduled", half)) : 88, side = half - HALL / 2, low = big ? Math.max(needs("mine", side), needs("blocked", side)) : 86;
      H = Math.round(big ? Math.max(tall / z, top + low + out + workNeeds(W)) : base.height);
      const y = H - out - low;
      rooms = { ready: { x: 0, y: 0, w: half, h: top }, scheduled: { x: half, y: 0, w: W - half, h: top }, work: { x: 0, y: top, w: W, h: y - top }, mine: { x: 0, y, w: side, h: low }, hall: { x: side, y, w: HALL, h: low }, blocked: { x: side + HALL, y, w: W - side - HALL, h: low }, exit: { x: 0, y: H - out, w: W, h: out } };
    } else {
      const top = big ? Math.max(needs("ready", yard), needs("mine", wait) + HALL / 2) : 0, low = big ? Math.max(needs("scheduled", yard), needs("blocked", wait) + HALL / 2) : 0;
      H = Math.round(big ? Math.max(tall / z, top + low, workNeeds(officeW)) : base.height);
      const mid = Math.round(big ? Math.max(top, Math.min(H - low, H / 2)) : H / 2), x = yard + officeW;
      rooms = { ready: { x: 0, y: 0, w: yard, h: mid }, scheduled: { x: 0, y: mid, w: yard, h: H - mid }, work: { x: yard, y: 0, w: officeW, h: H }, mine: { x, y: 0, w: wait, h: mid - HALL / 2 }, hall: { x, y: mid - HALL / 2, w: wait, h: HALL }, blocked: { x, y: mid + HALL / 2, w: wait, h: H - mid - HALL / 2 }, exit: { x: W - out, y: 0, w: out, h: H } };
    }
    const work = rooms.work, inner = work.w - 8, most = Math.max(1, Math.floor(inner / minPitch)), lines = Math.max(1, Math.floor((work.h - LABEL) / minRow));
    let rows = lines, best = 0;
    for (let r = 1; r <= lines; r++) {
      const cols2 = Math.ceil(total / r), room = Math.min(inner / cols2 / 62, (work.h - LABEL) / r / (vertical ? 52 : 84));
      if (cols2 <= most && room > best + 0.01) {
        best = room;
        rows = r;
      }
    }
    const cols = Math.min(most, Math.ceil(total / rows)), places = Math.min(total, cols * rows), pitch = inner / cols, rowH = (work.h - LABEL) / rows, shift = rows > 1 ? Math.min(6, pitch * 0.1) : 0;
    const roomy = rowH >= 74, scale = big || roomy && !vertical && pitch >= 58 ? 1 : 0.8;
    const spot = (x, y, dir, scale2, under, pitch2, rowH2) => ({ x: Math.round(x), y: Math.round(y), dir, scale: scale2, under, name: under && pitch2 * z >= NAMED ? Math.floor(Math.min(pitch2 * z - 6, 130)) : 0, w: Math.floor(Math.min(big ? 60 : 46, pitch2 - 2)), h: Math.floor(Math.min(big ? 56 : 50, rowH2 - 5)) });
    const seats = Array.from({ length: places }, (_, i) => {
      const row = i % rows, col = Math.floor(i / rows);
      return spot(work.x + 4 + pitch * (col + 0.5) + (row % 2 ? shift : -shift), work.y + LABEL + rowH * row + Math.min(rowH - (roomy ? 30 : 8), rowH / 2 + 34), row % 2 ? -1 : 1, scale, roomy, pitch, rowH);
    });
    const rest = seatCards(house.work, places), placed = /* @__PURE__ */ new Map(), chips = [];
    house.work.forEach((item) => {
      const key = houseKey(item), seat = forgeSeats.get(key);
      if (seat != null) placed.set(key, { key, item, kind: "work", seat, ...seats[seat] });
    });
    if (rest.length) chips.push({ kind: "work", items: rest, x: work.x + work.w - 24, y: work.y + 12 });
    for (const kind of SIDES) {
      const r = rooms[kind], list = house[kind], n = per(r.w), shown = !big && list.length > n ? n - 1 : list.length, roomy2 = big || !vertical;
      const step = Math.min(92, (r.w - 8) / Math.min(n, Math.max(1, shown < list.length ? n : list.length)));
      const at = (i) => {
        const x = 4 + step * (i % n + 0.5), y = big ? LABEL + 16 + 78 * (Math.floor(i / n) + 1) - 28 : r.h - (roomy2 ? 30 : 9);
        return spot(kind === "ready" && !vertical ? r.x + r.w - x : r.x + x, r.y + y, 1, big ? 1 : 0.8, roomy2, step, big ? 78 : 60);
      };
      list.slice(0, shown).forEach((item, i) => placed.set(houseKey(item), { key: houseKey(item), item, kind, ...at(i) }));
      if (shown < list.length) chips.push({ kind, items: list.slice(shown), x: at(shown).x, y: at(shown).y - 18 });
    }
    return { width: W, height: H, z, vertical, big, rooms, ...forgeWalls(rooms, W, H, vertical, big), seats, placed, chips };
  }

  // src/art/haiku.webp
  var haiku_default = "data:image/webp;base64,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";

  // src/art/sonnet.webp
  var sonnet_default = "data:image/webp;base64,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";

  // src/art/opus.webp
  var opus_default = "data:image/webp;base64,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";

  // src/art/gpt.webp
  var gpt_default = "data:image/webp;base64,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";

  // src/art/other.webp
  var other_default = "data:image/webp;base64,UklGRliAAABXRUJQVlA4TEyAAAAv38UbEDULg0ZSxMD9nX/RLQsSIkKR27aNu3tixyvqK939ZgkSkMO011TSXVBChZjBICGrYWlIoIN035iyaxYmXA2SDWTbKdD3LNqYGWU1ZNqIU7ZVs2mJRmH9x8S7EZ6kTgbLQr7gDmRnKrlbTmLMjWPbyPGMf6B3uISFXHRRKdouvGKRYfHYyfgGv5QV+f8dSY6EBydOnDhx4cSJCxcu3Lhx48HCwsI6XE1NVcu8H5LJkpfG9DTSLR4oKVLeXmAMK7kEGYqUW9MhvPSBBLJjHloPJ5YmeCDXbyVcd4Fcg8YkkC0ktBfIiK11MgW6kC7REWNkCiUppAMIrx2L6iDy3nuvM6yT9xLqMzwAM5Jt0dblxc3Dmx8//rH9ED//IC7DkCRZtHV4uLm5uLj5re0v9vPl/sOibStqc1iSwLIZHvrymNH+4ZkAQJWjOYonVjyxYsWKFSveWLHiiRUrVjyxYsWKN974ix3fb3jdo1Wyz0xTtcaNDLPJyHAko0wqv+iZjmSGL1JseqY2TaIvvnpV31FkeqY2dXQcTZWZYWRoU0eGrcOtkpntlaGjMdsqVd0Y1syk4JnZHpOSVZXqQJHrQPExo8ptemU62sj0jSlSpKo29TPbKqffmCn6qtrUz7AXKHqBDFvbrr15+eGbb774oiR9qIePeqJyOFwuh8vl8j+IDKJc/gfhQpIk0SpuXv7873+ax8PFxf2HxEhy3GZGtBX6xC41XC5J5+83AiBHsp1tu/LIK68EsvKVr4yADZBgAAxYA2AGDIAZMAAGXHu6s6ov25bnQoOEBi0dBoxwKgJsNThQ8pHAObT2oYUFS3AcH0pvYYWjnahYKxALzjmnYuoTsRdULFArKgJ4OCetPTZwqiEleJEBto/MWXnxsBYeNtpjREULTmvr0ZTo6E+Pjp6zchcoAUkBFPFbQAqgAMqgmFHR0U87rW3HVq6Ojo4enfXk41MGC00ZKFQKoADKoJhR0dFH9x8SJMltmz0ck0LJIHkIFwD6aXf6vzWSnIkVK1as8EqxYsWKFSvuuOOOFStW3LFixYoVK37jX/yG3eo16X1j7fFdZMadqjZzn5mZmZmZme0MFfSZ2W2GjuYP6CovmRlk6ipP2JGZ+XChy2xPVbuOIzN7qiNXHUQztWbGiA4yM/sYIjPla2a2O5jZw//gpmrLzGx3mz0XKaCBbW9t2yqHy+Xy4k1X3nQ7NHhwuRwOh8PhnAuF8xwMh8tlmrFti7atzo0HL968+fDlH+wP5MfwefPi/sOCZLdtc3BJDztBEiBd/jgtADBZkiTHz+9s53fq5Z3f2c9+di0nP8c5zn72s2s5xUlLnOOc5zjnuU/azvU/0szeex6RtJ/9OQSJeEr8FSqFaUkts2or7GCWWC/uaryraSIviWlv/JD4wUgsi45MlDwtnrOE9k85dngYjdN8WSiqtMwWKoM+CSNlh48hFYG9SJHd2qVkluINBEGVH2waj2w6OnpJrQazJgb+KLIC+pWwqF6SgiztUqnBkgfxGKIDKhrerEWhjMPsldAxAelaMrCgmGxtvUVoOdn4Ib3AMyh6gghtdslZMo+z+CzW4nXg3io6W8ts1ctspg/kBQAkR5Jt23Js2LBhw4Ydrb23oy0SbdFoi0Jb673RUii3QBItPGiLwQtvhRovUShxYsdUA0iSJEmGHTt2HDhw4UL3NF68Ahw8EUqYE+OE+BoVTuy4/7Jg24paaR/BIclrCwwyQ+w/O/P/LXLkKJ6444477rjjiRVPPPHEHXfccccTTzxxx4r3JUm6s62q/xPPtpmZmbnLNZZ218yeTcyME7SZ4aBNx/fUVQfHoF0ze8zcdTXBMsMLmDo0LhwzyBQxbVGbjplUliLTMY1JVVvHzHeR8XDMbEdHkpmeQIrMzD5cCG8MY7aPmUHRE8AQIEmQtFycnJwcnJzcvM8/Pl6GKUmSaKu4eHj48OHDj9/nP348XNx/V5AktcpgzgKecIEXv6w9vbt9/Gcf/3mswtAxs9iR2TcaHUOr4+Dbtr99v5U+hpjSXQ60AzSEw7UrpPYMkvZCPw20HD2uPdss7Rxme0sOB6k3NewarZbvp4+mjkaadpzdKLVjdOSlaQ/025DmdZQb426ZHWzZagQf798NGR3VURxImZn9InNIu8PswDK4jWiYx95gz0eaGQ7Y4offcqhmwiMDaPlp49FG0DGvB44OWO13u6bUfpHtjq+uOoiOeGTUG+UboP7YlyYK4RKrH/9YqiueqARnSwVT0kTDSjkL+9tMOmHwJ/4STpMn8w196GKzs/1LzmqEhOyWA/X8dKKYPPnHP/6xWJdS84jbs7ltaMuvYZJr56cTB3fLCgW7x9ZSHyw+7gc92sdJw/dbfSQxH/MOcjPtiSPMCn2qVTZsH29qUbMKSQhhv9vTGhNTCCNgC3u4wqfLaSe2RZ3pflzhKb9ov5QwhBBOWK6evzsxo1XkzDU4O8mal3Mr7l666KqN4sec0EgM2rARwwghv3v++sS+3Qcsre8ka64Jh5LF9KHL9VJv+zsPGcoZG8aeVJ3oVaYmHA1m8tuoQtp91Bn6bWDTPBzDnjBtuzrXSFut9qOkS1dpnnA2tKEkDg+k1kSDkIpp2ZatLWF7WkWbmdt2vzj7zvAqCCGU1hmn/CDfF7UmALFCDBje4bczYwpzIBxVoUteM5aNrSb6xT4Pvl3eG/FAp1gJ65ODqTERl8eWqLcBtWBr1W2nXBSZiPP9dLXZVFJgQhRjhCeTg9j2JwA1s+UAiTD24TODcpmWQqqQyVqtlhhapRB5tcBJ/aDXNRWnJwL+sBRwwIBEUR0pM7EwmtEVeqHH9Yo1ZObsOwar3Y7306V+On3mlt/bmT0KGb6/0CcHxPMEovnVMEKCxYsz3YSgxNUNUJgqb4alejLsix50dF/kNb2NQVXKlVaJUEwtkhFudfuw8cjFzgGsbQudmz3b3bDWNh09LhgTIYplqb59v/zgPNlMKQ/zHs2vPM85+y/eOhyYxvIBQzKETKJxGrMJ4iHbnZKFGh3i7objiBql0qWEI84IpZRdtStrtw4HNbYRkLzDzdbp2ptL2+GQ6VVo0qSdW9zbk4OrGwB/c0Z/jieTF7cbhwXXOFobCNoMZhBz56I8GNNUqNU2by/0gZRNRAjnCfvy/rJqoyfp7tKyzmt+HfOj2+kjA6sFUQgfu2HhANxdDpmQlBjFmDF8ZB2QtY68w0MpCAOGKURzcd9FS7t3+0qNFou5HVm2W5xaDqzgj1age0IYpYyQZAwvbjXGRfaOzbVg0XVCyQQg4dddYQy4pH7UKJDTMZ4rX3Cpuww22GB5+cUV5skIR8N6SMO9V2tsDWYDazk4ObFXEMQm7bvttJESHaqS0xX29wWmhORXSQ0hmsSMhkkYj+JwzcJhDtnn0EpozRD8EQTx89Fe/V8npIgZ6bWllC6lwxvmnEvKOOXxcX6mm/zD2Iwvum0zvLIYX8VBZSx6BwzCHP//RyU6s+3trtJvTTe/p6CkYsx4WB+ic50newSnOiws7AupCKkf5Otv53Ybtg7tUx06/FRD3WvrJb4lhIjye5VBA0qBGaOG8+O9cK7oH26YbNmwBtRB+VulIBabh3ArGrGQDq3btfvhtLO/H0hMDLKAEeGMKpaELEmGop+OIxP+8C1EMGbsK+U8QVC9V5/5w3JEhZ9oNc5O3fGOU14QKKOG1QK2kFCejGlIWDgY4zEiRq0WPI31hECsmRgQYLoKKWAjku3m+2nvwO57ggDp/LppTaZDsTfjNKnXGYtH6riV7O2leVgMJByeICR0sOWH2HMpoYx0lTd90+XcIoG9orxHOEc0TGJaZ4Swd62O6+7YpOpAYOXNbtW8urcuRfSho8tkS7nNdUWAHrwpDTGK1blh9fpFLftDZije98IASQ8MOEnC6/URvHRq3zXF4pJA9BA3MNrakenLhlfr7hwHYVwxWHJOqGaclBkjhFzcfaqOi/f8tr6ZSTwVLWEstCIylsTciG+Ys9niAHoIIdfzXDewwkBkuPZIHHNsHXXG45fJ14sahVI4cgP5HMIdgVek1MKYHJcCdKf5N10cMoxrwqIrNi0YrXiYhApoAyf//t3kuPEYkKL6GkoUeGXsQYHpGvHc99qLOXVdd8Nzgb+bKr8SiiBoTpIkTA5qrg7AJWkB2AZtg2nFnQVeUa36EHuig3NGr+w7jgOcrYC7iXUTJiHldTayxyaH6hdderyGbfHNu5KUBV65GBBg1CFtNHY9x8urlcatbBLCKaYJrVArw2V/eYrW/IYQAdZYGkJISGm5PkxpR9ewYXSERiMTpvamPBfjyUN85xq21Ye30gwbXLz9o0fdDS+KJCEEy6jMWYnXEzJ5Xu9ds2nc44SYAna9HI075UNiRYcKSW/dOsOCK7FF5CKEpBsEgaLSAzkWHXHrlP57OIZ7mWwcoNgBcvvB95wZYwenwIi+FzZyK8JKaRdJ5HouppRaQTiPeaQYS5g21WjOMBfZq59fLLmNnSkhHek3xbV1Lxr2rhBFuW0TWQw8RSkWmBowcqM8CXmC8XxxnJt36L4gBylu/V9cRYH8zobssBcEUngiCNxIKEONchULQ1MZ3aszHr7QZF9rp4XKbUkr2mapHJYaog03St908ejR5eVIIAXrM8WMcQJikhFurDdnZ5VpR96CJ9SmooZCy+xIQgFLQ8tCars7xYt7jncstwR319QYVv+5q9qU3fyl/X1PykB4AhAgkqjMQkqtg49p+ODRXiMd56avnqu+BpqX/y1zL9GwmVYD5HmRRddFmBCiJOacYeFFKIoiTAyneNgw3fusnczQhpC/cX4Hx93lqt4UIFuyLCeB3JTIEwEwGhIyipBCUqIokooTQrQejqI5P/h8Zsx7A+TwuQpsw9Ty6xOd4Wv3XfSEGPaiTSHkg4GayVoNoUgGEkVYK2oRW1SLL37ypT2gR96w5aJYFGDti/bEZoSxCiQ2xrhCShkJF1PCy5Iwlt8Mpfj0zk5mKOjC1zjojFzuAOzOVPGh+pjZWSfymg4IwKUMLGCtGAs5H+P784fEjL/2jl2FsemHZfN6ukXv7jJShmqrlChnCQ1DY+3Lu7Rvp2fv0AOLi3vLTawEtGiNxCx5g8HYtqHevDE7e0JGSrqBxFgpLVyEVCSl5hxjwjk3KsJvWkwbBdhjXk65aFbepbsU0fP9t2skahhrz/OQIYSYCDzOOQ5IDMh5DZsyY6zO4teuAo34CUTDVMLnhb+zaWc+s5yRbWvceJ5B+YdhK2FkGU2AYqSkjJM/04rH5TIH5kPc4ixrft2peb02DWIGGxDEG/Ci66nX1w/J9ahudPT9tvSkUlgIsUmMMVjWWMw5UYqVy4xxzhgD7g4P4qHeYVYeyYJeZwaUshU8iDmESP/kRulb7WmklJJCQHMVRmKMIylcKbVS2gpeSyVVMuHWbCZUIaQZsJLFi71sexSI7JceXKuvzC8KFKkIqEVeSygItKYSKcIZpQwwDJ1c2bElOc4Oi6cdz/WEkBJZFYToiDCmaJlxtpXnButA9O0SS8d73YlNLDElD0aYEKo542EYv+twLdoNvnbR1ZGqRJsRpgSIBKIWpUUdDV5pQ4zSitJRHGyD8f06eRD4uiUgaZvQ5kU65yrAHI5QCKF8uF3943/Wz3nQSMfzIgDkahiSAyQJqCC8Xmfh5Nmx2hk68rN6E4tgCnOp5LFDSllDHy6RS6vVmPKmpubmahgHzaZ3BWPBFYoQ0Dwpt8gYLwOB7qza3ex0d/T5xdnKlnC9o07GgSxfdnjA2gt+jlROOPsntPCCCLtCoAdbwmy0JNwi1dxi+SGMg6eW6/XJ2dnPHun3S3fBAqYfvjjowyAlrkIGBmbpAVZHZAbR3XkX9C3LQqtKJCxCiRQZEOilcCfDDLVYZmGYTM6+164fZnrCm46Opg4Pcq2/tzQXHcjwrvU4O+8wKFLKYb3CFTCGopKaRAhRJDWlRinCCOMxj0bX3bb9LDLqDDM9ybLWFaQrIZYooQiRmClMEsa36vX3unTbBjEzs77uOMv7TRwAYVaEcFrjIeWEbIX3XbMRfH99fftBGmOFpXAjMMQ3SGJiUYJ2KrUinJcwjcNk8oXy9WtnoFeizwE6vFK8GsCaQFoO9mQyC2dJhyO8KU/3MxgSA5vnuUpVCCFaRgaUvGJFIG3+c8ZZmZAyS8KwPjlQ+2v38DiZeXuzaHiHKFOIZ/eWz0wbkoAhxOcl1gFmYeHcZ7oSRQi5Vo+4gXCFEKrdiBDCy7gQjLMQ+gKd7GcqfKuwIAg4mGnn1S2bpMxcclrzkf2IpkkzyEwyzmxvb0gdqUhsCFAqQJqVjIC7CUXEAiGMGNAnllkymzQ72vxWOHrM/Phjf/ypeRzyapcylFykak1LB6zfJeT+IYy14+9tbG4Kz1ouIoSsgBIFGIAgBESB1EPGQk5YUk/YmF99MA7ECy0dMDC5/1zcqxExOaFISSqp2L/6gfBVQAU6ees7rx0Maw1pjXJ2zIuI5XwUKA6N8DWUkDOsBD7AihQvvd7ZdXR2gi/qzKbEJhr2lFLQoE3LQEqKpUSElzRNEs6JIS/YNdnckcmKnYdscRGSFoXnCaqiyALFmDFKDTW8t2zbxGk6bZNGWOta4NZw4AkXUjYpNXyd6YLwlfOY86Re5zzcmm1XMko3X3N1vcDkVImDOx/YpSGexY0PiKSiu1hk+sWDf/e73/3CPXbMrcHKkPfg0I8Qq0CIE0ifCedhEoJvMNzrnVbY73/SOc6G3tACC1pDz9ZtObuFiR0Wv2pTIg2sdoVNb8OSOAwbTVZgUA4hDDkPY/BVtuhUM9KZyXZd/TDf/4rOI43MxV0QDrZSq3+2kJE53vHiBX8bITy8KbR5zNmIUKQebEEhDPvb6AoMTgjUYKF1U9WHGeN/uV9pkv76Z0vVZ+KcBV5o7ZSnBBK5JKHI3Vaow087/C7CKhJO0wsK/I2lJAXXGYFsVmflckisI0lixhJjfGzv+fynH/Ppl7Chx7Lop3VhW7fUiibNoIP/zptKeXdHNps5CTxvQxlCjJERPGKuKWbxIYmlcYTzOksmv+X4WmobG4868rIZHbZAY6WEEBEhhkiJGYu5klIihBVlGGutSuGlv6hhV5/ZsOggjZFUikaBRSldIQ0hOOJxTHkY1xnbuqhhCybKRhnatz8DajY9iQIhvJqsGGOozF1BQTc9lTdY3+qcbYWc8LBOCA8H8Q38qGscBsb0k4gHtpaLOWLjtVwCBNHOJFsBmUT3HK+2fm5V3Od2OfTg2JUYJSXY2k4qSpcIiSGjcWArYDUG5Vgm8/USZp5CocC1iXf8ZdCx99HFwjVi6RpWpzwPYaxdxxNXMMaAghAuyK1gAzkcoMziDJ0MzU7zfMnZ2X8eMleD7UeAiZd4WDKbpgb+IDTJhMw9p6YCrWs5cxwPXUEZQIW0IfBNCbIZNN4phwx8GZZNsu7PpufHDAWmrwtWFO74NiVY5ACXT9qIze7kOzMZhR6MMfKaTYG0Bs3VVHQNQ6DaGAL5m3HOYigWYXHMOqse5vnxANvGtH0ucV81l+a5ew5SUiMgn86uT/qtn44G2iL2pjwh4KsukgoGJqSgqdahNmtxcrRmhjS1A7zahW/6pkeVEBqaL8JQb7gZEUjkMJRQZIRzSoHvX2iofuZuake/Ceq3jjrOaeFSCk16uQoOYwN3c7OidZnFFMeJVZFcMNzShg3Ag7UX3GcfrHU0dCWEkCUCqYR0SwSghHAhOAPXGk+SkPNH/Pcwb2M/Hv6/f5mPn6rxRT5Hz8exY6PfwmYzQj8OhWgXQfJWsJ4wXu3tbpcjBD+N0EBqQjg08MGUcujgxhBW54ZSalgYJ1sjxvcKTItrk9ubvK8AJ6zVSDZpnLnt6uqiF3hNRyo46jM6qHGIUkLxbKHRwPOiaMq4KdVm0/q4+rxP+1zIwxHHTxk/GZ5iTOyO0ZtGWU1f18f622dNnTnjBFEESQOV0IAH8jzSGuocrRUjwN1wQx7XnDWrs6NbnPKUDQ4m9SfRXw5OrRYGxMJozl3rq40efErnxBNCKWqAWSpQEpQDm2GjKC9kAvXsgKuuer51BbgcaBSfr8IrtvP2ylIxFebNzy5PQbkfCXWPFJ60cKGXEq4VBJZAk+uE8BBMfr3Xe90pG47457d8R2xGWjY9aJpOQXZCsJWMPgWD8TgJebzFJicfcahff0xTm8H6U085RwdUKyWFa/1d0DcSIqEhGwJyx0hUSShP4q3JsdpVUhtYHFXR79zjeVrrjeXBq+FLOPauSGEgUZPYGA4xLogEwbMYeFb3OpPjMCzy7Yjt4U5zyUFMRBu8Ymzr/fo5Fl0DFC6Q8LWFakAfCrIrxlAeWlAKCkiOT9of38zPhXcXxsP3UyPeWte33qK3OI6zsYHAHQ5qBAIVJkKYVyCoEuFTovbwcOTRyssPax49DFnA9bM3FhaT3D74fnV6ups35Tj7y2ITIArglkoIlsYowuOYx6BLTKDuPPKMKR626qq7CAtCf8R+2Dai8zuzGivd4fi1+yASgQqUTXExgQBlJgpQhkZtUAQbhrPS8//y8/4rwQ0LMjw8PDycBiXaueKrzs8HuSUIAuHJK1Qg+1UiFx78wE00hrOhhDHGoSFEnEwe7N3sCI9j1z9r//1khLGMwKxLwWJegguUguASL5jrAmsxeAjlQfP14jtt2wt29pxBROgKSkXI8wLkigiKp5QrFSEc1zBGSmnKLHAry+L4R/4p1fYUDl4uvakjlpdFFGmoXYJgkAMopXghqbGOq3BeLkOLYIz5yfCJcEOuEforwiPCWapAvFPJsygjGbs+MzOz7UBsoijSGssCaQB6ATVRzqFVPD/HkzDmR5yizy81b9wF4+E8v0F+plermSzbra+v3vbaArApFdBgGhhTUAveio1jwvKUzrjy5tUdauOT5sf29vYNDk6ReCXwd3bWwcKFo87GhuM4UlNuwJurP+MFZEAi4PpyeVy1OmvKw4x5tXm3rI2/+3iiLzrVNUbed/W2i8BYG5hSIwMFp+UwgoQO9jel4zj+536uXH3YEY/Y2s+xw5PPd4kGJbZzyAy7/zZ/4fy85+QWqXEJKhIZCFoqCl1jPGbGkLDOOYGawBhODsUn7Zk6hiMa/783JTBGAkebUiJtwKgNuxouSsPgVvtkCZzGjdnkBZPnN+xlwdHXru4jFGkcaSHcoMDX0EpY+NdMCMa4xGNKObXIL33fjj47SGRhvzP0Qq9sbYHwG+NSSWv4OlOaUloIOILiQDuA1FUf1v1hEe4I34/Yn29Q41gp3/enTxaLX7S9s3Du3HxTBLWa9WcFdOowypwDjSu0YbRDpis8RRhvgxYrXdVqGyj0+oLjeY4nAoE0NHkBYRw2mzkdzKGnNL/PwRHH+8qTUyK3/aLFme2usvS9d/oXYfHugS4XRN5sXHrXXw49Jbp57e6/4PsTku/nOH1yZnt7e+ZNneZUc9kRmxYjjBApj9cnFn5ACLPTbFbLd44fKI5nPD2cNavV6el+t5cTz/OEqhjsRqRAoCNNoQ0ncCwSJyEzFBILHtZHcPeIzkHv9PB6u/nPOjMltOehSgXKySkh4ISiiYau4GA2Dhm3qhhIJlqcvOB0V7edQsornJyf39u4eyAEsogJXGqwy7WGZ42SxPCSVpyXx7S/dPXt2MVUdDstXrK6ZFVMedqqUKWSvArn40pEGIacMXi8/LDqlGqzexcjRakfqU/oo4gDRArT96tfBFQ6W7rT6dOnvS8PgmAIb4mgRnDqd+nU1NS173RRT8+i/xnZ28nHV+iyFXSapu1Wq/VFXdPubnfpZt/r/RRCEcYYdIH4asPDw1H052c9ZoUrnmarnh51poxOXPzx+AGarHT5flpN/cxpZmZm/WW2X9s7k0PPDVANnwJGs0ijKad5yW63Ou91Zva88TnxyQfG1yhxAEfqTxeL951Zf4fP/N7v/d4e8LwzZ7xb0jyHlUXrBzUoZDRKDaXf2Lr5Ruukxn1JYnxvGwl/fPdGQA+prjxOJltba7fX90+fdjxPQolPYiJTHr97JDwJiTGUQuPOyU/Mnr62eGSnQtOla+/tNZsywiCdpe4ujIHrUKSIgW11FWOgZK6BkhT17zi7cBIxoyCs9bi9xbt7KlIVYDSqpISL0QrOoicJFBKyesgmz/77tH38fobv++1qu1187fkLe6VPjs7NBacoNVB75GUGP7cM3u7Hm+Pai+zwWVOaItyC1B95PMWYIl16dWVl5c53Tv3iy/hp1b9F552v+qpW60Y+YKuA7Zl/2y36gIX5XjlAGT/ClekVi1X/i4pp2jEvrbYtZsJasfhF69sWN8/I92/x+1/+UhyE4aXxyJ3DIj/ey8Q0OYV8BXDOr6776fR06hcyba+ttS2ePDnnS0/5y1/OGYfh58LGZaTxUmalbmV6eqXAVK00TS9ZOnduaWnpe1dve9FDLoJ47Wtf++JPPuc5c+5jH3cOL3OzATodEuH7fppWi8sn9q4vjNGqbElEuUw45yEL4ReEfIQj9XrC44N69uyL+4Qrf4007XV98qdbW4FQRklNCBBnpXkZTskRaCUAYQmUWFGU0uSF1JyDMWImK91q7x89uuxRA+0Xl6jgHpsYPkIOr0lOeJLEA9Fe/lf8ysqcX3CZNdrt9u5nLcrc0gxA+HdKRwjEsqfQHd/6Vnn6fk9VmqTZB2sxAwsDmtysXC0zv5tdLfWf58D3+StXq/a+cd7DLvW+Sz30SA+c957z3nfoM+d97iWfIZ2eHse18BcI7y2Pd6MibZi789UszvXs697NzWXyn0sHXxt56a1HXrjhW+d/8stDv7mFPx5r8XGPGwdBOP7eT+HhUIQ0vdrVbnazO6/cqHi3G12t87yrdQzZO5c79L7PP/i5sR998Ogzfz3yTM9bfubg+wXKVztu1lE5LFzmoRvRBcjZKysrt2h/TDu92tXS6j26/3GPH/qh7P+eIXuv857fGtfdcZxNvfHy+Enjx7ZR6xwgv1qtFovt9gwUgRyoVp7rCgSerCbjzCFxQqDfIrr2Ee/4lbnpdnu6uD7TNW0vnM0JClwhCVYFWVAoQ8EYvGKKU8VYbE1Y+P1/eb/TUFPSxWJx/fjGsWNKaXgxL6FEG05pwQoYAuVx4wTYLV9P/n2K6N4d8+ZWLGbmzXVmXbzHT6GMdPvkyenpk8Vi8YuKELOn7HSF+2ak8ME5R0bG83A+eFzKNM5Xf/9kGYanrxkN44Y+d0v3v/sF3R/3Ste/0a9cmesASu5aLrLzkgkKRzdg56lE8VRHuavd2WLxPqXa9e+u/ahrP+Ln9P7p9P6pP+fnrHnDHFCcuKqlrtNkntoisYw/+JSDq4D9+htZxQFzna9c6Xnbz+95y0/9qZ/f9W9OgIYzkctxhdFeyiHG8ug42HnKcZxm94SQnH0KOLru5OrvQ+rqb3P117n66133bgHO7d3SK9hzPiowyyqKg0GTIIlC1zEevv9n/Iz/5P3vf1+P+mvf8jZSP+0lqfE94VVbqEP3Fp/cxS4WXfT368YU6Q2Xj5/5nu+5//5D7yfzavvc8GWyG8LffcOPyVLM+Lt/zMOf9/DD370+/e6XvCTiBx1BI/fUmveTTvZP3HbPGx5++OEf87vf8Hmf93AGHO4XOeEJtOUkWb2WreTOT04UxXmos5O0gYP3r33bq3/Zq9/l6nf7X218l42/ZOMve9XJ+pNbdB1kKyUoOy6cjmkPB3AS++rVYdiTdY0fATq+cOj+ixcv3n//hz98YwfI5+avORbaeABIPSj7FJyKe0YvADB/I6XjF1Lg1lvngaJUlVD7lCIL1BaG5kfRwWAhFfUeDDvO/jOkbj1zJo2mqDPLWFFyhc13iv50LhganUxCLglozZGHdMVZoKuDkMcB3pfTgRo6izaeWqBcnkowOw5IR+m24zjASX+i39z9cT//N//mK1eudL5Wx3pGLgAL49t4OHOOj7NCkzaCdTDGtEwtnV1OiW73/V3mppve8ra1Pm972xfRCrve8Iat2+7pc3vDxNf+xPHO3e/cOqJGJK6CG9951xr1a99AVhZ8Q9byFh5zw1nZgP/IZG3buODFb9uVpbaSCiWv0Qv/XjrGCtb1o0d/decndL3yf3a+svyr5xwF54y+vnfKMHNPJCITahz0CyBtvealtUNvk6H79X0dMMY5UHR6JIsZIDpOHTJfhSDH8cLa0dIDS70DpbWHe0fdbawofqNago8X2xDRMASwwup6V0gA/LpO88Qt954iVb7c2zqD80O5nIc9PGTDzUwJaK7Op4iSA9JS9/g4bp5/hNSa4YknnggCgkwkOOxCDt+++KaRdgEsOugJRXGqE+CX/JIEjRvV031v9Iqv84ovQ9Ov/JVz2MGD16xfTuXz+55yJsAyYrGDAXGTvNievLr91aSIrU6A4ZllnVb0dfjQaw6lAMAYY0RlneM4VbywALZ8wifc9vLDGcpSsZcReANwHE9ekGttW3E4ARNlB3zFvbsnm689s/v4a1/72qT1ut2v0x3l1KlcY6XkMZM7w1wZIt28XUh1RXdfY/qHL7W2bj11tnwYdDC5g0Fl6RisXD4BxZTCAIBvXHtoyVo3XTc83n9gldcc+p0PLU4MoCRVUx0dQBWMDsviKmbfffctlmVtfXzb5QfeSFADGCuYqUv2BV0ZotR2FAwOs83u1hNn+4aXX0YI9Tb3/oDmxD7WzeFmtPPxABSbDnpIwcB56ikw/EsC4GC8rNM0NzcHHEMfxEYVmWAVxXEA03U4aVUdB6x9w8/9B17x5X72K758PvkV75w/68u99aOeX13PrBowQerUYDb/AawQ5X3KU1WaEyXIS295S3/O7972uzP/IUpYzGJOIE4eqqOxkdrJvLTi6KADgF9ydzlDby73tYZ1Ranm4mGDH6sLoiqu8++dkCSlmz5yfusNG7obpueu6q5vjoMB5cCo6DzMEJ1qVQwo/evnn1g3nDt37uap9dO+4acvswNxtRIBoFOsCkB1gk1ZL7zwwA03k5p6240DOrt1S5cqAim9Ma4CgIffXe5tHp+auuGG9XMef+4XYCo4y0lLD4lJu0Udp4rOf/+9HSj7MFheBmzaPPLIu9/9JlIvvfTSAqvoeDCb39xC9Smlyna1fsBTuEq/j8xlZGKxYGhwlIJZciF58H5aDheBDh/vSfv60JrMsDhmFuoJBxvGrf9xf7wvPImNVGK6J9feXX7gSUqPP1C4qE8M4OwUVaHAB1QSd+V0z2Pfo4lSiIPB8iNb3/Wuqb0pAAaEGFyQIbJfE4yicDMRS+rGh266arpr1671aQ/BeGggvGfax3AA+wyjNpNk5hVW1+//cx5+17ve9RgAA+Li58ysAwpUHQcoDUfH7P33v+l3T01NnbsjjeIB3RNzNFsHUV5zuf///8Df70Hfr8a3UtfxzCrGAICbln8VLSp4+bnLl5/rNNQUY8EgFipzCp5QsD58GHfFhNQVzv+ok3S9gDG3ODiODIhPcYQyQcuRAz3jb3QwC7r+rd43rHnbzleGP+3Mr184t/QgfQrjUonSvH0jHUE+isePhyM2atdO7SOKMkg1qnj4pjXD5XPnpqae3HZoQOEYu9loJvEwLr9QE0ox0ymOLFd1SokSx+IBOK0IXYFn6i6MDWMfwUHIkiGUnP0XSSULh50YSM2o+ObwQolm0zmuKUnTliXLMsaJqq7rmFXYgTitE7oSD8tGzdhXbiKE5iVu9zt/w2/4iWvV47iKB0B6YSgYHkJ68Of90NuDrvryL3/iT//gPc8DCaamYHxv0uq0bukftj05NTX13v5w0yA3dzLdUZwqniBgDABIyT+9d1gq77zlllt27lx7sPaQvsAqpwZFXL0x2ahWcRWAX/LPsawOkjdrPu76P/UV3+avWfcu686u+xP51wb/Vu3Mdna2t7efdLUvzb9fEOSW/nba2rXn7NoGLhc5jiM0zeYMdyEpP9SdTt1887m9eGFACA0aKRpWsnH53snpKUdwJJTSQCglNRgAHBVkLnfXGY1elmkLHh1R0w2DKCtcu53UyhCmORLAuOokkQKnD8C/r8sG76GJ7gALBoHUagZCUluGhcL0JABAEiwp9+nVO0YM9AUPbI2b4TjSCBDCaRYsYMy2OZz7skxXdQarAiDca23n5v2eg2p3mCX0sMu9xHbAk5QFaVH/VV2jdPTCbU9O7dp1865nUiwY3FgsFqNIxPkJ3XGcF146+6V0Xf6Duk5uDYok71ckVUxsAamUnbKceUCQ4fkGcdP5Sdef/LYN73b0V8N/StNpvyD5ct8+Nn/bbPizpaWlcydtoz+/zOfzBFJGliwjjqAT0ute97ozF/JL7EC6BV6VLMVjmExdRce6kWTKkjUGocwZeUWWuVM5EeZtOL8yjeiFXFJzyhIitO0ChHLKe9ZgDTntqzEADzfHtSP2S31Bk8MHLnEfYs/qqmPQb+hQRpyy2JZzIxMzvzNyK2SKB8WhVEYCQoUxuTCNJ06VC1Y1J67JYeyE4vp3HOfXZOgh99dhlhUxXGoKNJ7CQkqC+iVrxynrxp/x0/rTvXfcMz/BDmoBNBDdIGAY8aOeX5aTUBJh9a/o7W6bumHqX3/514LqteRa4kmsxEyoviydSKKDETWGYbw/9u9/iau4yTqY/QW7714zPPHOyeHh4eV2tZU+azpekv1G8MyvfYjECICT55pIliEssKQcrLSRkpuByW9/G4x6++NNIGYjUWvNWKi8JEM4MgJhoawMIMpiZL5NP0excFg5VRTdIAhcU1cQ2oIEmPZSkmV2AOkLg+PfzlNboOhlVgFiwDBMsDoqWcJSuQAvXRoZ+bZpAs7t38zl4/kcoOHUEAZFL+T5IlsWlrglC0I4Io+NFQbAxwX+Lg9BvMmnBHBwIvjw7SBBwlIUaC7gyMVicU+7t3UXPc7K7js2MZiRvF61VCrFsc0krwPY6UJBchLU56xrtm7d2sMCnNDiawOmpxQQWMLWO0AZHkG6uS5Sfl7yGTfESSSFSEY1Qa099ObeodzbnLqXVHPJ9zvzt7GZi4sc8sXEds5JYhCSIYRpXSMyl29bVm7aH1870+7IoCwJanGHWQZBIzkIdM6SLSnJacNKxULyQKLe6ro0UZ9ILOyfM13b92ObYfjE1pFlYQkJIyOXkt4tgj4AR1PWTZvUBcmPIk5QBJ3c8oxq+77P2MW8JLeXlgojIxVZOpyEBlBdSl1D10Gzk6M4Jnm9qqodthRLRkiQKyMjsM3lxrl5k66kJ3cXsSZjRMSUUtiYooDRAgZwAmpbciFJs2y+XakpXNuyJgaxVTHjlugzgQmcQiHlHZOwrmOsswkN4VvRdXZzI+Ys4nkMppvVkVADGd/TdVZV/UwvN6tNhGo4Qf1Ffc22beua/sGy+g59TzVNH9eePL653LwzINmu62qmjlIchKwRSpdGCgMoaZH6OGh8sBRKtWjwIgYRJL7FWWMylMmIlFXnPur5LeYm7CyVFhb2aG7A2KVSiVyCxFayZFkWBAEhK9/K7UCs9sQTq8AcrZ6qqn6pFPuMJipJjSyPyYW2heBMq5W7fWf4xFI8ZdEOz9gxLQbbez6juAAtof2e9wjtsgFyx6Mu7JDeVWMMwkxEzGiw9LVMFgUlRmPiVUOwULkMIYQjsyPc0nskRweDl4mCmIYd24HrYevSpUspXwVWURRDKgiKGWiY1iwVOw4GIBSiTpbd1CHHSc1HpA+MS5SgOMVLi/4+FPiLhBmtMAgChmHsDKfToomyVbfQ4o139Q/btq0frENrrcexq/58czJFUerejKdLMrnRluEIlMoD6JBVpsqqrm0oynlIUYh7Ji5+EESOgSCEMqmxKs+DnOdotzI4LV+CgKHC5hK1KeqGDC/JcqHdloGbO3C+0/14/DospK6XV9USJd9mvDlnWh6hefiKstfMjd1/GA+Ry6g+DTUAtTakNtqIYJ41ce64yOXjhLOCbJmM4VKYuYdSWal7x0Hv+ajxqiMVCkhCgrwC5YJQkEQ+3JT5VISfi7u6mGDTNTKRTL8hqrYaMJpuyJdWVmSOI5Q2KUXUGIZP7jkl8pobuK4m0lAHIZR+4ANXTR/7JN0TYbHJ/EEQJHxpHeJhTZdUjwBL2Gs+65Oyafixr/WezxxHKyV1EtSh973vfYcI2s52DZxnKN5iNVCDVaUty7IsUMdRw/yo5zcn/v/5JgallZQ/zKrr3SDZgWseVSQ0BiGsJ2mgqR7OyRMJmtdqBYFdKtEuU5UJzFYeySOkoDDHhFFV1LXbwlK4gkVGtSniOA7ca7IU9XJbhnB2RJiIgpzXpR9+vAkOuhZQFj2LItT3LclwLKWBI+0DTGKbE5WXfywJz1raCkRFJSb1B6iqxvhxq5pHMhxDbSRYArKQqfk2WYo04JBYi7RMO+mnHr2u0JB7jeMMNI3X+MRWz5eRxBmTi5wgtPWQTEOroUcvs1Zd73rX84NKO5gR02N+OmgX2hWmehQyNAm8PpTQPIFQwq8wd+aU5nMtJGVLdN/2aS8yqq0xYoNDMoSSwrILwOHWrpbaFiZvqNTNZJtRbW91Ea3AEVkQBGixrqbnrLvu9TsxlpIVVNppFMeB70Y663CPWsgAwI2DPbnczM4SMH+JxSAjqe/HfsAw5sTEhCCswHYVqHbOVA+7MAJTN7ogMgwtYKZgmHAuP6GUBUFwgOiv4lzl6e/2QzQsJ7a950O/oVMvqow5ivMIQSgT9Kqt5Uqw0T9fHhHOCu61dqKio55REXCG6T0fTfVtvTHBFajYiCzLEEmRG5fikjZAGkpmYytCegcU3Oq73n3ItJ42fZrD0cLmVbqKiS1m8cLy8vIiJwFTIy8G1Y993499jyBvicVU2iFI1RN5SS0+Qx2H5p/cs0P/3ZaSSZbT29OCcId2uslRE8fXy5pcf2shiZTufpthAs0lCVSXcUfzSEhzIZTbko7z6MOy87MtLEGUpiYt3WPOKQiNQTgL65j8/u3FuZrNev3/I5Hf6LzR1aeC2Od1y3Kwo+vXgSBm9FwnaT+BBt0NMpP6fhyovqdInKOUDVYBaqxVQ94cfUzBHKyMGpfoYuw4WE0xTUV3dN04Zeam9q5hS2e8H5pHNwioNT1fi7FFx5jATcTpq3bv+SS2uUieIJwxhAH16MkwqFdHV7N9X52rcx1Mvg1nR2ahPA/0IN4EKhoFCGMfRmvuO/SuD3O9lhYTaX7s08Wb4j2rexjftktxKUxQtyesvnRjenXOJyQkAEDEa8yf9PiphSEfhl7yet0u6apm663Nrc03f5IxObCtzWrb5aZcfOFH5rLzqi1+YtwmJiJ199VipGo/EhwX001O+jZs3qim19dkIlUfbatqwPeeT8xorhu7xfKJOkJwpFKpjMjCs9sXxmgQJpuJ1ZIq7ktwJhRJhnUHuLYf5qBd1/lxnQFhZ4hh7bUnphTEMY9ledowuKYFQp+Zy2XlQhHzyGgUaUHE4sehUbAUhWU5QY/8nNTQ7rtbSGGPiUgKc8S+rOC/5BmFQJqsoJj+qJ7zLfMaqDn50Q1ByrgrkkG0bxqWxCoK11i1+Vy4ZD1B3ylh45qey2SD/tk4VgPX5QPV93ls1aV9ipIntFuubKYoQO3Yx9sGJWoNIpxu5z38cTephvZ6wRlVhcTlaQOIGH1kVju3wq5oYw6lzzsEQGLr6qOjc7ruOPpcFS8P5031YhaPK2eFPLbedpK756X+oLDuCFMNNbLf709o+GohgqcK/ThMc2PCz59cnbwxrBbr5J6vmbxGOp42qrQhucjkQplxaC1PX1GyrWSrsV3yPUVoKw6r5Ju493z83IyMFjrDrJxuNgy5E2t6SiNDqXzsGJzYH/j8Qg7YfO3GRAsd6NMC4g2Roh/zLIKVsvUMLOjEnljdm7OA0e0XLawgAQkGQFZ6Hp4DoczJ3Kxh2m4rpyXkJ4wavhtE3aIK6GJzpg4rEqGRDWIPo67m3Jl3GtgUQy+x5e3cMIGrmSGj+ozuWNCSuAkBbdnzGK8ZL1zDbm4LjL/aCL/BlvR5QsDeWTiEA02XjzwrgIAOkgBFndoM0n79VTkUN09NLU/ffvvtFVKd3pFLkNKYRI7jseF7sWxIB8jruswxx3v5e3rJKu3JT9elZUNZiLCzw44FSQuxBy/lJeF2iLkr+1kJscagwhkXq3aPydt+YLbYNoRQFgQLPmPMNg/tBOdFYRLfjuPQsaAsSQhxKThSbTM38ybRgRPqi0LkXZ9ENR0LQotDsysKrya2QSuHVYyWh7iqJFFkW0GRCranzFYgElagrNuBGOZsnVRsocXcwkUDl7nYEwtCWXhmxBCZVSb7HyEubZNpRkYMe0Y2YDvzgo2DYnl2tt6G0zOR7UY58sqbcP5agEeMguzYrqYGrid6PKPaAUYWrEsKB1fkKy56WFNB12xdKlxH/38mhn92KyUEHkmKgw4acivE4WoREuyD1iAJ+nNI3rWu+/LGLgFQyitnqFCQ5aRXSGIZDxeCCGLZtEJqH7CXyZdSel2a+j5N00DRRIQWK9/BiHlIZGcDVrqkn2e0YrXWIaZtiqZPZsp5VaUNZ6Esy7Cpz15sKz2Sz+xJYZJAI9EazXolrbEQIpDr9SBIXf8w2cNmHL7tNCNThJhFDZEGvBr4cex2wJYMoWXQ8bMAAMaImYDONS9IRYVNQn3LWBnCOhKgjO3e8/HUPdmq0y0AjDEmSOlqGmT1lLvEhbo2rFSawqyxymt2OJTDvwnBBC0tKRFi9WZTPTKfxePgCEQFS0psbYbPNXg2xpgAx1wVg+xoocaLe0VeY1Rbw4JlWU1DhrLw3mwsvBbyReMNypbepMq+ybK/MRinG95JDL4xed5hmq3IR8NFT/ynre1u2/XedUPf8OqvG540DCOfN4wEvWhQUnTs3bzznWKdqPqdT+IMDh3r5NdoOP/VykhK5/jTa/efDB8DgmgHEg4/m3ghUVGRZdPjA9/nHcMgOIK8cp9c080cmcY2+sZsQK5B8aaJdlwKUkvtGKzANidV9IA5aHs5GkE6k1jI4EcuCiIxhDVppxAoz1gytBR4H0tZXnGPrs+5AP+569J9pISvJ7qwT1BktLxnD3ppFeSAdKw051KSI8E0V7ddkQkX9uhzgFS31Gv6TL9Z5i+v8grfpSHEHdaLJplgufBLkQwrqAwn72HIUq+wA4A8TS51SQlkUNIItuwkI7nBEdNji2LUfi01Ykjy7Tq0CCbFTCe2tqd5mH6tYgHloASvyToE8ahHZV+QZ/IoIhkF2f+IqnlidcLTNKq0zmPlOiqjMSij8r4ppgilXx41M7iSNKVOfd11xXZdrph1YPv6GBgkjxYNH7GUJhzvHfqGdcNzqPym3kPNxJbSKqXk/UYtXXdxcpOnjXTBqvcvdexPsrZmbyWMbXYeV1wLpDYszrZU4F+OmYibQAvnPur5FUkI2EoiEwm4aQnt6ih/mCUF2wguxqhWX+2AN0lULy8fgyMFTiCxE1vVL2bJBWVkoU1dh0toaUS8ehJBaGvEpWAo2rRAzoFyO8lJMhKUFU3dozG0tKjXSouv6R8iQapYLJEI5jAywpLmLIgITKr73ibgcqI5KY5lQQHBNAerWhQEvOa6Lg+Gf9v6g/7hqqFHnEdNOZTDFWJUHOfq3czKHec8lr7MbSHFqRcsaETXhNlFzdUoJ1uydcMV5BJs/tRGhkRCdiiZU58pCfC1Vu04plBJCNhCdYgKY4mtLYa8R/futDSUsoI/ZF/r1Ek5cGq4eQZEal9s7bkclzJNEIKhoapJgyGRLaFtEZolCQ+7T/sICkvfnS/LSGl+HcHw4hjZahktfzPgF28/UiVVg8fdckjELNVn0CUOPaT5dDP7HkHS0d13d0bdo65AgJ4XL5s8r2n05GgpSl5HFK/1f0IcxzmOuvrcPXIsravnV8zXXWKiMwT+ZXOYBcSamrKegen52qR8wtrn4OoECLxMpXftg593XkT19VXNYmBTXzUHHrNki+BUKrqrgjBIffIPsae4N7rH9QtzcVMVXlryvSAdccQ6KBAS54mgVOuBuqIYV6R3OYQhtJochEmOojHYphdpmOBnbmge8cAROwkgjhd5GyJYdoYIFOcMzF9yBndc7/noqC5bgjxCYaoavYmJ3mm2Pdkdbt+V9tA+0kNDBJMl5qLmWnGRuPTOkhGyKs+QBC167u5nLmmfoZIHZRwhqpf4xotqEcK5R8TaZ8BmVMaPGQqeoCsnLGiNpTkkXkC7foN0oVo8o8cv/Yk1t1BGD8h4pmiaxWTprZezhcS0SY+YGiVxTwctcw0d0BT60iNszOUDxf1GPmDk7xX4XhF3jAxtNZhxHZ0k9pbGsoOfhm7ofdohpojqOheTaIJRmPQeYrQKRsSeBUqAkqfRjGr7fny5aJptl7xMAWSOXLM3+81+2v3jUpyvHYH+vtq6DVSi6R6GVx49USmkOElYkUAgJi49tU0aBo8gkwipWjOeyNiluMToz8A6QpcuFXSXAYFHT1e0JeMpQyxqr05uTzkdkcPxFwrowPeo+mgiW3m6x7Ef21VL5ggOhPISCXB9esbFu9c339gdtGeU1I8EOX+OoOGNrBApSqJC1HNIWGdaLBKlNOdRC1aghG03culNsPXnNjQbhnXNQrdZq3KXRIFmCqo1GsyiiVgt0gshBakxS3WrXDkiLxZJ6HdE7u/vPNVniLGRN9u6g9QiZ/MldFxJgoisegwwjBvZJAQCT1gIXtpNwtOjIikgD3mqpaFLiMObeBcxGxHAmk9P9DwxCaU9nZq0UsyofMFvp99weM8ltUdXHBwyZPLT97lCYUKqdq8/6hblb2XqMq8wvuRsEs66dX7cu5nJAV7tf8lnAqwywsMcG+yidCRFAYHQbZLPYasIDIXjjCJP3IciYKiVLY5Goti27TwFNaZnzeee7Ro/ZZoyPN8zTVN0e88nNOoyhDM1AYEgsiAjW8Y8DXR+Qus0ptjXPF6NYwoIIUIVyJFWYqsFtDii9wEPKiAXNvbL4Y7wktJ7ESsIAl4DEUuvKcXZBx8wtPanIMHkERJkQvvo4jXlX0Cj8EGve28UdaWENFJ6saG2xmiIyjfGaIwA+kLGBQNgGscITi3FgWVjQdXu6D0f2oVs6+tG64b+4Tmgv+UMc8TUdkQfJASdBkTWGTJQdBD5GoInUFk6LQZzLi1rlP3/d8cpAjQFF9O86RdTKSEnVJyMHvTGafRzZAezJCVNqdW4E5U05/lVEptCvOJ/NjhhQ6wJEAmuBOwrpudFSSWdq9OTVq60PCaO44xaRboZJqt/8InucNNLfaE/3Tu8ymfEZJV4Cdzn0wOtD35QXShVduuCuPxG7EgpT5awog9jKh37s5YcA2jd7wiAxLGma/g2wBf17SClkeWkJl8MRj2eFL325p6iSFk2EobVIlLZdk3TFEXTC72UOP/IE3v7fQgSFY2VOoQSOjsdmaaB6selRXDQExX5oEZL8kzXplAxQnVYQGWJ1fzLfEALnBNbHza4vVwYq/FCCPsEua2vR8GLtlT1Ija00myw5IVLQVppLpQRQmzoAo3W629i+wefeORNaZfUr9x111hfFDDVTDorgPrTXlkky8/IsiUgS+89n/AO1/ZtPwg70b5R3/DIecCuG/yvypip2Shod0eDoLGpOprQfjWAS3LSnHrdkqz6zEc9v25iS7slvmymR3ST6EmzjNnDrCw334wIbiRROuSUjPMZLbL9Em9YVjPFyNNGYquKtMovgdkppCGOHhXYE9b3D7MScJ+nVjRJtQglpaTpH/2jU1JqTxjYjJkRrTLF4T/4Bz9yck26bdeD778Y2qVsFObebrdbMDUPVjm1B0zmvtYtYwlzbbRnIsURuQV3eJsQRC0nAReg3DaKQYtG7/nQloM0cy00hMZQTUwiopkAAEd3Fh+6/2Rvd32fG3bccDJB6UqSg2SEZHlGi0IqhYn81B54ZzJGX4bHvikGPoWtC4Jcl4W2pYc2Hd/9W331hHJ5tYbdTlxmDld1WujibQjAaERPOdiAoeUU6bJ8zLJQkoscEte2bV8Fn3H3LWdfwh2WUsYKK3gafJZg1eimGumcUySO/dg+mCxZlmxZchqjayFVdmr7fOsHvPnNp55IkQTpdsvOUCYt14GAKy4ag6xt9JS+zqAalmUhNJ+EG2bQcm1Sv5vu8E0/u2lDrXG/g85wthKCoTI9R6lPZt8XDTF3qEzMG8eesSxrPgldwx2havux2bnnnd3GFYc7JRv3k0dZmZgjkG3QkeheuXjxe7Y+Xr/rxlbv+UTLmZNexsPvfGdX9NJtG3J2bOzuevkms5Q9jsXFzLex4ndcjTgP52Wvjdjv7EWMyPXO50aYYsQiJAvCUtFNbGlQnVYGLiDxfuf6hYjBP8RWlHb71R8bHW1hJ80pELTCHu9J+7o33Lw+54n+5ot+w8U0wFJbltEqUwyxsKkc3sK91m4Ne/sksG9CkxhRpAVvJd+Rx9pIkOWC7ql0mGJXe1NpXFAIjMw6Ni2rvMY1PgWcJVU1V+71wqG3LrtMEKgkBKfMkSIQAtY9OnZA8mbrFHYdS0WCJVAEAC/fxhABa7Ot72OyBn07ZhLbyZmZJCJNpzgS4L29tDAw1P+ez7i3f7C6w8JLEWWUXQwBK99qZ9U2j+aa7ZONhm+N5QyOVNNg9TAQA4qVBebrvrrpFOKjC2ufZJoqV0ER8MNc2/E2KurUIsP4vJLkpDiFgmWl6MQ2uCdkbNu/46EXxl1qDnEwljP95jDXXxRDVoDqEehLv/TlG06e3Jg++DXL5rMYAABwkpYKhYsf53Py5MkfdnXOjqvz7tjWaa1mL28sbDDdnknshmFIrpeMYNMxVRRT12kIiNAWClxLy4QUD0TRDNsiYkSww6x5t4Jh2IWaRB2nmd1pjpWEMTjUn37Rl0+dJ3WV+xVAkq1k2Q1XQ0PG1Jlp5k0bYBOrYrxvaqS5EW3AYLtkY6FNiwSmGJIiHzB+HOz590aWxj5y8QTCQ98XlZVxBwE/Ii5yKQ2i2XeVHbvrBr6v4yq9IkBV9Pa4qm2rfAL8PYc+svZF99qzKGOFz9+eMfCdAsEwKJpcU2y/XRBRGZ/Rj+oZ0+wOzdT1aq6qknQd6Yx+yd1rDnW1FvpHlZXK4wIUvl4FKN603czAqDRkMcUtVDGuVqt42fQ0jbHtUWdabz031o48siZU6atKO8yRQsK9FrxKTapFNQoCn2dnagZRXjAaiS1/DYFq23ek47/nlYd3G3mWUnmsH2zy41PQfS96w5O7SHMN7yV91jAkOc25vdPX+Ph0mj2/48EHz5Pa8XLKcukBtnIpIBrXTuETvRjUn3TbNYtOs14XBE73Up/8A8yQ5zW63FEvFENo4DArBz0ltoYhkdGP51l8+OwNFP/BVT4L2EhykuW9wKTGs63P/a2x3tun6ejjWyGK4b7BmFRVScsNVDW2saGwDqt0wM6CpyW2YcDYce/5LHR1NqmVhjIPJwGIJRIyER220zcil2by3eC6uu66rj6ZXJIzxGNT9CcSDiaUedftPR9yYcQEeCWbJJ2GOcIuWXTRM2rgNVpRGiuuQEI74FSiz+k6IDJEVrqOoMEk2Y8feRGQLHdOEtTCQ2nrDDhUWrroqcGTQGSq0oDSm2sruBjHd+pJuJB0PvHzG4lMold3qfaRpMV5Vii0S4SQZu0ZS85zHh0NESaAb0Pn8yopQJ+IIwAg0tzAtqN01Nl2ibQQhZAuzK2ri6ZAL+9eBwVAXzhHsXXXOlef7dQeOTJL6zrASsLDZ3dsffLmk9umeptf9e+l7DuyxMbBh1sJi/hgpo1iROkS5VJUT2w9PUP1v5JEGq1wNQE/uz0yads8H4beIJG7MnTJ5pR0EOd0lkA4yUoz0mJSPElx/uSG9Guu6M96IHSjaGJw5aOfOjS3wU7Kts3RKBIp4UTZYSkZi/sTW5enGuhpetdk4JXd6H0zHL7yBTf97EQEesymUF0kNhnwzpfJbMpz6VI6m+4r3Xdn1uiCUo/telwbqldVfxAmZgkHAM1lbDWao2ZG0LJty7JxCD5RxHAjyD1jP/I3dz7w6Z25urKdjJP84yf54afHWs/2zIDkbELDUgSBCQCg3A2w0Sj8y0MQA2OANB34+9ODyIN5/t3fpeCZ1OMm/v9jg7qRTVGJWeJxLwJe0wJ11JnmwfP0WflU81C95lkYCVHWIvVCufm1u+DnPfBVlw7riT/+SP/4XtvuQXHi5cYUqnrPwp7WeaVN9XhPCvWxgJTRnp5e6G+e23tV2tc932nWp9+pWwJN+byiOMM9w7Zb+obHX0b9w2uSdlIm5JafrfSOuNhWCo6bUFbX5z5ywcLAN1Wsf5+9kD/qsCx95v3vmKNnmooiWRYQeUW9gxksXOt4tjXlpNk44CgKoWm3OYJso/HDzk91SvrTEeDdaLQ9XvboR5X1oqgWtclsJDntNuFJZpKeA0kFp6Cumc6Z1Ey6Zy29/MmJl09HLzkyU8Comp6wGZtOz+KS2NY1LQldulk3J2xIfS/u8j3v+cIvfNWnf/oDbCed+u2d/O2n21kjp368mJiLxHXdgExlirRavDbjj8tnwMelybngm4t0d/m033zVq171wKentc7fnPrx/b61RXcHEI9PwrNAZXRR0O71EUAtOL/Pgs+c53l2CbY4dZvznvxTj/u7v4vq707+7fNiTzJJ9CQfN0vhMmdsfa385R2vd1sdCW1A57rOWeuhxkiPnam+U3PvnPkJxG/vNXYv2l2ng048flCQWh2lxbAuYzW5bRwcOzgZpI5w1SALItKaMQjTnIXe1k/vcfubrmaDe7wv7Qs4AdNF3q6fFRMkbZ675ZbucKjTHPrqYrHl8lkopZdW2mcTP/7zpsfni6uZ76zMF2sxZryb92tGRdNglQ8leoiEcNhHE4neOJUxT3N9rjq4zGd1mJNuw6NkinNHFWNyuH968w27rmFjer5LXcZHDxS1XB22UT7yno/BCoOecz2cpZR3+6v+m9Rcr9pZTcI9k1/ZNfsv9crgn/yyRM+c5rokoJiXpsVxRo9xkxB4vKgYebSALSv6s/S0jjKhELPE4yJern84IePLzY1qJ0a7Agf77OIDtFQhiTdeI08UD6wWoyhLl2a+T6E39jeUxXzeqP7FxI8/xONOzpXKgA4Zgw6EFggDkM5uBde9OcwiX2rZOfex2M2B9XoLc7mxjygrDks4pH+z5Ucd16NWQ79/s6U3q6k3/XYfhO6yx865uetmEKdVTy7LsqzTID68U48rfewr2YQMktfL0yjS7okL7ivBSEOXYr7hXX755RxCwRKQNAM6rc4obf2AdLQ2HH7zm7++LPfc5BpW8LGPdTuXv4mT0u55HbBANE1x1c3e9VZatxFeefLIH/zg7ngthlyRm+dZZwk56SHoKNnb1ZNud9qTROZv2ZO6i9etRV9OFeWc68+FUKGbLuJw/vXe4eX+4fGrcjZ2p86fYQ1lrsVTZY5+1kDcs2Gf5Hut3XnUJ3PFXgF73XXbjyS9B9od5ST1n3b3/P6//VvB5NcukjtuwPBALHNMHT2dDfILcE0zdb2txFajZyDSPNOPeTHUeF7jNW2OQPIJGaFHlfzi0gXAAJBmvF+sgr8bACh99jyxWBwl8wl9uqEj0nI8tSJuJJyOnkQiLOoLYrGzACuAAm64zj0A5lTnckpuv6ab6579IEuqzRMpJ1MUhfTwRVbfa0ahprkry5haOFnzcg0C1jKnFOaaQrZeKwJCYN6DG07i2MTL9QvfswzEVU+j2Cs2m2VsX0ccmhb5hrddQxgiiVQNY7DcbXXHndZ7uyxC+v/7Tf1L7SF1LVlrs5tdYttq6Qunki8f7HmmKQI1GyW21mOOnF/s0m6IMbqcu2ckPdt3pjxfS9BpZR35N9dXU8XKF4JBbbJnV7fLMMZss7XDEOPuyzej/7q59fPDLbvd+43rhq39w1Xp7/w492KK6dJ2cp2qK/I5iP1rgZZxY8r7NXMikyt3QhVXi6uro6Sq1ZSTTJKZZM+lLwTAdQEtoRyCjES+Cs4Z+Rag6Xki2E/VxFQzwmXfE4PAjn1yL7FNapGDWYVA0B9bOagOKlIKPw5sHgIgsaXlIEb6s8m75P3az4Kn2pQivaBgnVU4XfM+FrxXkEK8uB5xBOdetDmlFMJuuBiLAb0Ew4/N0Lb9vdwWogz2O5yie8wqiVZi4cLm1ORkzY4oCM0WEqDueBd3Xhg19mkK3N7z8Vhk6MSqoSiJrbZqUvfz5P1G4sLm1Jsf+eET5Hl/z3JDXcNQpDrtIcDS/gVagfOPfnTPen0+wW4Kmyvii7hD+bIaHTHbyo+tNT5dsjY55+azFYzjuGVZtgqI5B+76yPJl2vxzQkZgMFvssLjLlYUcprHZd/twOy/DtCy3B195JHe5u6HNzbfNHPfbBf3hALcokaH1rw52jtPBnjAb/bE0f1Zqjf6th1rUUibwY+t6gkOBqA6MaEseLxJxhFJaIHEwismb97OGQTb2wQp2NCfFUOVVomnZJumb/slOy75IMWRWdaykpykrk0miR7A1ftS2twFILNl0fQ8b5V9fobVdariJa27JzOkPhr7EZvmJDX7X/+8Vde90B77isBOcOvlSbnGJYQxERJAWMHPP2dG13WR1sFv5PlxvJfgCBxIl5uWgs04sfWy0LxTiiS6D8ZEBUml8WLcbwZ0hS4TNqzn9/N8Cjk813s+l6lMLY1iYXPG+zE/6ZK3DJU0Zkw2Ri25mBXr9EpxF/CtxS0dNPZCWicsjOI0W3hqq9r3z4P8ypCAcuVAXsEd1MSpiQlc1Pi5se3+c28rSBbkmLXZxWEcB6Avv6Y7EKR36DY1ghYEgRrrahoQez7q+WVotfAud4neQ32H7j5VH+CxSTk0de7APV7GzAFUNe49nzs81S6pcUnFBCfJ1SdTZaKM0gyONLXFU9YeGozdzCGot4gETU/PD5O5oGRbMNW3xYi6RVIHqvfByUZ9GiV9bzKboYJfQQ03WCUgrB8AtEySU9bugjUPABCD2GdUk48pAseAiE3f7SyTRJrdWWu9G5wLx2sACLbVEAPEWA3j9tBD18/scbUgCkki6UMIpyvD8iIQs7KQWVJ4XRSsNzGmlEKF6eKD9TT8/PF5HQDQsku8YdXZ9Gp+fn6upYUez2urRcpYlt/rConG9LZWxEhtcBzt55BTLZoehYYw6E0xLVUF3ziXci3BrPdA6y+MOkogNQc0Gg3u1F7V57NrMx7PAmyswdFRspvPOrCYUAjqME5KBMDYUfKElvCmfI2MpJmHWNHzTPP9n9M3nLtq+oHxgI/e/tIaUs14OhLNwPZtVS0Fd4RxXGLiko3LFpuE0qVk+RjUI9dveVrmzpsWc3nUsAC4Ayaon7j9xEMqnmtFUaRpNHw/9gMMK4YBLfnP3iTmIVe4UfM311b62OUg1oexPfISW+lYvdA0JvW5A6YYBgwNP9b0FHJJYj+3q1yHOlnRq0bVbAshHfTUE4ABwXo9upxzmKd6mM4Zgo5uBKv3eEwc+wdIOqjOSqosWwaJyNNoNmdxxqU4WK+X42PY9Jn+8qETD0kzXdGb3g/0P+nx0w9n6vN658131OcBUD2qKt5qJDanFpRIsOCSt8DMAiWSra5OIgvrTtE0RTH1ySv6vhRExtBK+GEIPlcsImBeq4TG2HZiyyFFT622PI2cyC7ZVYC81sK+MTurEBzaULz3CSSUvIIxBos6SGxdJS+1ZViBM5MsWLiptzu1sc/GnL5GSrOAr6OmPm1ZKXimQWuxFtg+I/KlUsz4pCXByZ/bdXeLDPW95KDHq6FGo7nwWEuGl49hOM/m2Prhw4fT0prwFh20TDO85x6NPrsN33Vmu7QEbXRxpu9L5XOSuIBmdOgCqJMEpcCdIFTzKqAmdJ2U/4Ueq0cigEvWc+RFk1YsRzJ9qTL5uZ994gSJTDVcTLkORTtcj1CwHruPpZTOTi3J+IP96QafDTkbdH5gROvRySU0K9MLa262jBVIVmljRCjvf3NqYWBZsmZ3KRQbcOrm+iu+N/0dM8+sy1nf56q8D6/Tu04n8kQuzfkO3eu+1YWcqFZVL3W9JC2aKaEyQoKzFlg1YgUhm0lsDVnQ9dNOUfRMsZVKESG0Lgzt8z/B6jIUx2BkbxB90CDHNpAsw5lPlU9/lhL5JZ9MTKmN2jtT1yWvBGwQeNKNVDQDKc86rKM7GBzwDqw2OG6J0Mpp7jPzrAPe2Wv6zYa0p9v9XoVZB4bdfD3gWKSOp6BJAA5GvBtopktFPfw40GVoiN4HKxAXtZIKPF4LqfyAN60SnGMATJ5OVt//tr6cc+d61SQZjaK9HjVGdkyFb5oCu7TG6R7M9Erad405VCnNyU0KYMy7pP+/nVHa3PUJ66bnzvW5abAahpfNwKe3DnOsI52+jdRy/YmKrvPsXco2udRt18oCykLAdyNB3/TMwyfJbrWuzjnDq7EfgHbK9zzofT0frMgzYinwRI8/fOHUwmPLVmxpR1SCmdf7Yx/72G5opOi7tt6wMe/Jq/2e35g+04OT2M50c7q1ethz8YEPNLEaftTzG/K8aZrn01nYQBi6nC0UzVTIcBy4BHNfmus488MN3fNMMVVNZIMpFU5dq8zJrptn59VZG6Bia4e1iGAA6uRKrJUuD6f8WSRRQTTUtjk4TrOL0UcRkHGoRk0SY2SeE6wZdsZQkIEPXBM88NFoyzBu4VAdfpdhKLUnntxgB5nW4YVLbgp7uS8eTStp6uL171sTXdRpldDucP2YBqPLl6ZFb7gCFZ0v2RTeqPny+allMRiwafEJZ7fu2rFj18k16p6ilzHNCjsuqZEFxydP91SmR9K5TzMX3n0zZZszuNEkEAhwU++wdeu2G24497uffF+Rd+ldcvskynjl4OQHu5H6t81THn5j5Qo55zTATOsex5D0cj//0c3itpfPU1rXrG/Wp2kcPo49IMxaC1qqPDLSjuzY21P0Xn755TdlGUn3Pjh2bAhhXj7UP2x718mrfX7YD9u7bZ1PqjrzP/dw9/Pd6y4uee8O+GLR48NQLEvlmoZI3AnjecXK3GX6HrHY2pw0C6v6/PD8fBV4tJhtdIlKuTVWfOfYFu3j3QoSVQQmQKtxV2YEJtU2D6yKpHxWxVphIz+mNcju++4XViNWEa1xZI/ZOWFo20WIhbko4Z9ZqiD085xlnXbm5xWLQPRR3gs1LQQAKByh+XJ5ZDypzZ85N9QGsV0TQWBtEnLGEWTyjVundp0/f/7iAjWkbuDHFHEcOLdXTqQW8dYjXVqDohiFPB+GzXUWEnb3D4+fe3HHg7v6uuuG9wIxCJhMmDkS43Q3Zvozd+7JE5WyOx+naRrXCt6VKOhtvnTDnKv67Njx4NSb+g5eXvYCxs9o8siTjE+mVt2VZyDUPaZhvVzsIixNlg9C8daPOL7xxMe3UVydPtLVOvdNfIl8p/yZaQ5e+3pSZTgyvUrmJWK858fBbMld97pwrujIWevtV3Rb6waS8+d/WCq89G9240jd3B7t/rB7XSHxfA3oxcxrVSQ4PNNayMhw8mRMBAgOhKAxvJRErGkAABwVG6EvvLTE8DnqmBxN4SqVjzOrJPOTlYr1yUrqeklYCRqDaWkHO50Ahom6beMBshCjHxFKaoyjdNxfF3r3uDQBNv/lggynb1w/qC0xVEQaCTVVAOZif3Pq5qldJx/c9fJV6fG9ZLZcRqfzsa+xlQpc+qjn99bKkQIbxr5fnDNDzzu2TOA46G+27rr55h0b0gR5dR2ILu1YHJO4ujxC7nzK9K/ZuSefYul3eoM3JNzWN6X6Ijzfny7cfW7Zy2KCIkVjqasMZ2d1cso7imzQQEKZGvug+rNfuvXm8yd3nH9TB1U/zpf8PdbKkTRnYc0nTcIk9wQlM3vOgLLi4Sxb772YlrZuveHmkyd/2Ncvr+PbhZOCu7VrOPvDrkplfAQQe1wtq3//FgXLe0yvjj9lBI57XUvmwHEQrOC3di/mYcsygAiMBkUV3nYYjjh+tMmGuNwWIlR+jjuH6hWp8W2V+uyi7pKoWWY+sbTBhBUNNpSFcHiRAtZkSkE7HpPbxtPdN7dOHiOtVe1AYpu8X5GmvbqDDW5S/1FqkUkZPfatH4P88impb+jr7tp18oV3remmzNQ1BEFA65CQRPtqiqdf/3ylkuYoFKtDrdGM2aQ3YHD81CMnt20j6Rr1HVBWHMd0NHBspMuXdLoLSWp+zc7TTx9m9f01/dVi8xBFHv/Gv/wz3jS19Xef37r8//UfAM8u0a7cOHa3L1I7JJUjrEik938831dGxyEh+/kWcfny5Re2Pn7+XSnxCckqlYc1DY/UcdfVJknyfpkcw18ykaBhnKFH8vHnXu7rblvXvfz4n6Xz69N79kw/1qM9LX5HZbyy0GLcrPggEHne1cQYzRD89Vt5zFlwnD3dU/LS5RNtAZveGP3IHbg74pbT6hy0GzaZmFD5PSTq90GSTkxlfFZJbMmYia52TjId8buqO8xqcIBlIjjINOjaKgQmLhy2K1Awom/6OoI+xumJrUnWzvC8jI7PigBUCSodJSjeNObjlVkmG2IaBiyb7/6E9c2ub/zGqa9f6B3dGNEMPfeZ76CVSuVEejG/vYtTgYuh7cerWd083A6C5fk33fvTf/qXvvjwzKd5VI9CJToxrx8ZuRNNErQ1vvMZN3zpSeu8Jkug0G/64Z5WV9Q7vLq3z+M7yse/QGT8ONPRWqTVpctopGBYqThFT6lpAYRl9j67FLntE16+7Ym+YduyzsQxk9imNBRPSyTEnjC2xez0ug4UlgQ48uKv70vv+aJHPmfr27rrjVLIiS5tDzcJ7z8Mj8wumHYQ0QASEM0woJUsileENWEpuKQkNTIcV4x/0EzDHxCO4WI2DRX1PrqjDItU+qamAkP5rAmXGxUaRztvVXbOGroX59DRzrNgvf5ThIjqSGlKJpaCaR/b3gcLRsR/nSQkOU5iy9PHg814aRSApPX/E9YjpmMkY/nohwum2VvnJlA92efvf0156+W+4dwGd6HTiGGmf/txHGKuUqmkF5GGZ8dxZjUAKNFDHdTu3Uly/P5Dh3Syypea6WQlrUjy85KaRaUwvvN0stT3WqRAGMIYDO8+c/H++02XsTMbPAZfzaaYI5WfN8POwArUE9vMPOjwxx9EsgtwCMji8vLwMEFuvDH0KQNg5QhsVBGsTIO9fky/JUKKXn4UvK9hGM08kwLH2YVlsZXYTlcqj3H7JXikgiOmxIBs9MinFWm0rexzyqtFW1Tyxygmu1dmulyxID7qpHE8Bgz/enSbOaXX//3GIHivQc12kZDX7zsyLo1GszuhNCnmHuToCKeXRtYToUHUDxQMBi4wtzSn25WKTNJz1RIEg+w/0Ut98o/oURumKa6SxdmE9NcR8SWu46583N0/Z2E0qwj5FfyFbaAemgu1zqiz9Y0v/OX96jJtbKhsw7/q1nilYuxPISSGqcbxRz2/gxJDAACAXZcKJOws+3yL5KCcZwvj8DmbVOGgugEuDtUMxCKtGEhT/UwTa88qFmmlYMeYJZkLyFGLX2nh8EYHvAd5z0xebyRGYikmWzsAUB8fHzGwcGkgKGsChZCtAt9niD0HV8MgsEXdomCl2fEK1kN7UAHrbkCXBiPJqfvsMbbk2fH8/lBMwx+QZ/UP/mky2KSEpHBUmZvUuAaSGNKqeNPbb6GR2G6fHV8ZS9LJ+w1ylqBSgBuZjKB1w8wIifUBckn5qpuxK9vZSp2gl9ZckNzHHQyYIPDcDK2G/Ec9v/oCeNpwvucFuI5S06y23jRXXKVdDcWS1Nto5M65VNXAIEv4FiS2zjNd2soRo9GuVOBkRE6xwnSynemfSyBpX0cLIQI/Cx4gGZ81SJLe/7oM2LCQUMiIvLpMhndTmC1FJpF0ktsd3QkPTTt3YuAvgHu79z5QfdovZSmVSnbIAplCP0YRqdlhNRsHL51TrPMseg9MAXzar/AIlnTKamJpZLwC8LMMAwaNHfzVoZbFCOpEdSnccbh+3+w4p4vi8wfrFefwXzkRakocjur4i7fhiIhp/PKzkzyeJanqI+NwTFrVGG5gjBjqoOfe5oqEQUNH/W5dUQ2GNKJ0z5VnVMZlY+l1ryW5rhUwjMq4tB4faNLCVUCIS641AcdQGm7SpN4Vr9iueFNDkhlh8iHPu0G2fQ2w8sEj4xwrkShHtTj2WoMVUwbeeNhr8sxjMckRg5XH5d+sUEoeW+nwxRSjqD6tAnKWddxiJ+WDlYNJqEpScfS9JDgrIHbZvDMrd44nb9pZptVtIgpo6AieIGF8Xh+M3oITWy9z8rwarcpgRoAxxzmIRNJpTDquGmWhRjZYzNxyNTfIMlYafR6Ik/8HfgaOjHOKQ5TrB2FFZwlaDHIth62cnCK0OCJr/vSMIwFjl3IlC8SawFUpJmZGdspwepVnsi4lr7XXBMqPbLq2gmGIu2uJYdTMyTln/WdpNQR9EUmNIxRrbrpXdQSvc8lcRttWs8hWAx6AyaHFDhkPddinsCOh9sjPa7U+X0XiS4Nu0IZBAjVdoTBY0hpTtpOWfTkr25HgYowGdfdbKXi6ppOMG2zKS3J3QNQrLQIgJBHBHD/iiPLvhtEojJNgDp6oOMakGJv7BxuWxXlFLnuTLW+3FDQsDEkm8aMkiS1JqZiNWS/EIFS10EeNpsXuguzZ0lWCw06PH7xTwklkZByCaSOK47kcFoLNdelFttlynoM8kRvfN0sy4ZQrB+Es1tkPhjlY2XyzefgCQocwQ1UlSt9S7QH8U+8gtBTj4wizsz+vINOws7hs+HS+sb01UHL4awdo9sLAH4B70YurmbcKaHL8oFxrdJb/LdheuS6xDRlG9bPOrSwwP9UB6SXrL+fjCmP8vJN4Tt9b1SDv8uuq4Lj6IjsOScYrRyjg2CTFn+YRs36MgwGMBK+ByXEZyOMrTzoJaJinFnrLv2Z48fm2nX1dFGoKRRJ2OAgrDicRe9zYHGTq3Q+zjQpH1Etmj5NpNACCUKKIW4MNo7P03CzaVo6J1wROW2mTcNUZCmusyftgcAB4mkt7LQgCO0fctVRSPeNDWIbkDtbROGUVi/sjN8tHbNcVIn1zktAREp5hYf7Qttyc76Cdkmg8igz9M0kWFuC4dbbQ4plsi6bkCV/lCahlnVNIgNyBomfndC4/Ix3hIWTsHz9YMHSjkwuFFQmITPaoeYkx9xGaLVXv9dlCjVN57iH73ZOG+g21E4QiQbWieZ87SEwhGkLUK4NElrUoFKEijxlFzc9OHALxluCF9HM4sP29HId3dvvq8XWn4RTkwpM2CU3hsXX8qpbREiv1v6xrX51DBiv36Kr8vKbCrciywxV0s5SNCRLio5ccVTZ932dzM9NpW+DgP9rlu0LStpJwYiuqcamV/WMRAJz1GeI1JvvIr2Rf/822Yt155z/XNCQ4AnGauSSYvpsdglc96dH7ScyZrUKbMafmoA9VVyirmthKpHWk5ZlFN3PwUZ/xHM47btWbk1eQmspUfwdtK/D90gBwq2VU09md4zsRAPK4BeUin63VAKO0hRVBgWv3z0mlVZ7JbegNZ6O2AYyDB+tGYutAKMD2ahRkcTXaMP01QZYnvHAy+7c2rftZnsXMY05rVcX70SYXNSuV1EgpPuaPbT1XCUNa8DOTjjBeGedIVs4utng/LmWHc4ljM6SHb9urHEHj8fHxnWXFMCYvx4xYeNcyi38NgsQVCDzCZybUPMYn24Yi/6OVnzejLCqG4Ugjz6/msACMWzlAeOtRyxSKIIDbx++sNBylobA0whxQ4jmfs80kd+1FHbXZFHNnt647Z7hJY4YjWSHoj3p+1U8dHCyTD0PqIOOX4lxr31OED1XhCMnc3AzJeJHnPfrix75ZdSTIn+HOFQG5y8kz0FPAjgckVScNO7d/587xNoWwUijyfEDPWrF55UMyhJc+3kYBV6BPB8Te8/GzmxJdoYEa7MGDXd6x04mtfp8sXGqvmrT5CGWao4a8AqHR8rzsbifjOMkSReZ8PvGtzjrJZu3K3X0HCZzhG27hytaE0wv9e/6rN8QEVeZZBuFXHOsburR3Nic4q95mWzRrUHqLMwS88LQczC1x+sp4ZTzJKRuOcjImxNLL2CoYMzJwMQGWX3E2SkG1LHCKPE5iSJOKMg1H6qtqVoSIS+JJHnC9XbRsi4ZcAPWRyu2KVDNo+CUmS12vO0v45HvViOQe/ZVclQZj2zSsNisdGT9o1AzWqUljl2C75UeDwls6KBCao3szSlhyva4W930o6dVnSQjkHRSVSovn+TCxDWm/mGGOKAvypUt8jNzp1Lt0cezORJ5XS6WBGVERkL7ddMbHx63VxFY+IsjTo3xIlY3GMV9UhJVLpCxKwVpbrC6Jq+EAtku2jo4pyp/32GPPvz6x1WWZtIphyKgqffE1/dGVSxCuNIFnVgfwtDL9OXPmjE3k8zpayIFQLIBamIIHvIAMYg1bemj49iHMIDM1VKR8FymO/A0Hf96Msw9jB7cCOy6Z+iDEDVAiEmpPu+2lynJzziAYDtUQQtb1k4SmEUuJJwLXxppNg2OhH4eOXJAaMxKyDE6WCzKEI1APTX1QYZmDwk09oUxRWpGBYczMYPSoJZRJbBIw0S4H06QOMqVcKX1mDllWQ4IQKlwbSTKEl2BBV/cOEn+oKIZesajlmPAFjdAQZEFvyCuznNia+exP6eZwxB7aIDTPUk5brJblSyTPjLmSWEJIISoWxXhg4h3hsxTRM3VBXkGrq89INc4o8rSVHbaU8nvOwhU4UgA8lvXxcc4ZInLvyZp3mzGRdGZSRvuNOx97LL2IkSNDaxaN8h7t6STQGoS1ysIKJCVhc0B1j6Tvz7HtUBh5+90LUjolLGkjZkIlloQPNuxBpl5+fc7lAqrevb5LDkgE7HzweQgNZUsSkZIapeVSAaBYHXTeMgbBastoRUTsz7Xrh/dGwChLJMee9IxghBsREL+uPHCMED4JXFbUo3lZlg+3AFHOS5YMISS5dLiqmdlAsMuckmKPqV+XvJoM4bSOFYLhUFuW2y1RZWJGr/RCXtdhCKa2CIvUFFriOBeeUigUTuuO4zQkS16BNElicZBoVwWKYShGe80g5zoWOcp/E9tJrtbwjh7uKt3xPzfckNbSzTP3FhWjjARLHvvQq5Oa3JszMD0ZUYxML4gH8KbXc8K+7V7otRqKsr8lDhtc3jE1jefdwNuer5WXBOvspRGZ9WLIocrqusjuj2jlFlknYu6LVvu0mFrSub7roGiSyPKIlNjyHrVSfZUXlX3lMuXrECo0BrJB/Xb7ty89/MADaTr3oYaBICNJbd0VLSvh15/mgZ5AROVe28aPmlazKB41aoohWJal6LRYiwkGHWYRZjL6dazqhd1PiyIJQm1B/uBpqlB0zyAqbb6J/IC13lDzA7L4tu8qj8pyPQ1FczMItQtwZJZaYEdZMweZfiu7nLPF0sBxfEAYgxA6Tg0hkrPtlmkzvg0qeT0ILzQFz4tGi56dw8SuXpML09ujJaNmSCjzjj5CFK3Bot+b/WbotQAWeTvD0DtPDFpItoyWKZqmGR61TlzfrZmkEYpLBL2ocO02QgIc+/AHdWKTe1MZNYJUdMmc85zHTE5AwKQNLnngQGLb6rr6Zd8u54u0EhkzAkoZCYJlnT0rf/yeZlBUjznNGZ33YxpZftKZcp8keu9oW52waIqOjGiEtOnquub+W8rNMmpbMoQjxpcNvO0ApfXMf37yHAenWjkmA/YGDEspr7KHvGI/vWtPiW2KOUv+9gMRUBSlLJMydF6Nqd3BhsEbAqwHX7UOR54IOImkfV8Nw0Uu9HERyJfZNHufs2Df2D0h5mX57OHtYqtKYllQbiNrZAR7Ismg0u98PUO/IE3hCLXVtkyhUyB5pT3n2Ywfu6zCLhhYX9B6nYpWPTt7IxmRs2TrtBlGSEKS1CxLsnz20kgq1yTI/jHSZ0ABrDHpePSNjGn9mYuybOkmLfsinBO+63O7vTMtnlJLKZfLSJblAoSce/WA4Gw93DRHq0UtyIFnCO3GqBfSFelddx/vLK8YEf1n7gCHIzSCvLIC5TZqhyFz7gDmnFpTIsqAfmfMnNo9o3PCWz3Ni4qR6YmssCQXJls872mBGya2E/ktSLAgHKvLsqWktubA/b3RXsXeYyh3q+TWibP1pvzGe8g16ILgDkUPtXpMHo4iUCs3kSXX6xT+YMRNLgi9iGB/b7PwQdMz58qIFsD91/cACg7tYnd/MoNpe/rS50grHxVITkehOUfDEgRBrowoe8VchyG4PXnnImtf981GAUI4dtRAlmXVx6CU2JoqEw9CrAlACyzAflFTszibegCN1ad1jzeT5SZCCFlwZGTk0tlkLlYfPPqtXAD6UluacbBm+7FPN6qLZHm+xfMZjP+j/+h0i9aev+VwZVp8EBYK7ru/JXlSusWBDXO7ojiOmvVg8Cyy5t1Mw4utxx8/014k5/jpamGEy2WErBVYkKSmAl0vEZIn6gghqalHAd1klFoQ9Ica9KkoeaYp4vItBUkX6RPhSWxBvlwWZLgiy5ZcZ/HMt2+Kv7A7dQqvEPpKLi7zJVEMF/1nqFDaY+WzRtF0mxJCglwfo7D92KsONm8ZLTBHLjqU3tfluuh5JqBoyysVsI2wXmbglZe9nRUxfxaO1d8qhiaQECKRR0bgmMTODWW1MhiDKo8uR2K1EmsnthasVE7M6Byy6rTIKoUfr8qKAYdhmEsyEveOAo5LAJHJVsQoQ3jcFcXRRjPTwAKXnxhM+iUGXFsQEGo7bpjZztpjhbP1hpfBqHxnd+4eX1LRfFavAkBZS1tkuV0FMeHyGqaIxDXKzSYGveeTLYA4sGRZ86thFo6+vWv5pElAsbdandhCK7KTqtWJr6lCL+2pyrQZwRKkZlP37Djb6+Z7CqP0xuOmaUZYbt9u7ad19Bd6XmJ7S5mrlSGUH0UcAMotQ5smjWFsNFVyY+kwzHVqe8S7LhCFkUoD3sGRRBT0SKBxVLNtO/bdQedjYMp14Mn/NUp1m12Z/lRT/FSjjNptS5af9L2ABollaaG4lZP75s9vTT5Lijk4iiCEpyPT80AZIUumzPQMBlkr6R07KQIy7vwy5XrSrTS0ljxSqdSBzm1py7IsW5xuMpqmiVYFkggCyrRJq0uIo2VDqHHs2xG6D57Q9w8N6Y6E6Nm1qMwZ1aFsdIlngS23C/W6ICkZj7DDD4rWijz9Dp4PabQkC6Fv/4KMDId8uTwxoSj5tjznPgCTi7WAgSSJ446KfEanvpouTJ9uedkovv3tXcvr93oa7ffUnPovDEzKaTZR4+P/ldp5q8pS27KkJtcQe8+nlHmIb6c1bzWzIOpjhe/uYp4VNY2PEtu50TmuTC61W7agpjKz6R1VpkTUZ/mKHvibxRCtnbDPh+n8I5cr0qldbDuOVZbwrkhR6Dk11LbGxuqWcpRXVX8wYj0My1lICTxdLgg/yNokbYq5DqFZahcKMsmJE+NzDloAuT8m2z3zZ7BOQ2To/Trw+wR4aUwZOhqF+8tIgFCGBVSrlelxiUFp3Nc/3m6XlknrzclrHIMn4POA1j8fkiTU1PeakV4dsioFykGR69mCpi2JnVRCxvZdx4Jwt047nzaiFmTsy3NZS4fqXlcQL7MJhUPtMdnijAb5e2cp10otcKX9LK35fkgfycLrvvplX5Dlnl81aly5jFBIAQwTqlfzyLIsq/nsqqnGsa26iW2tYGw3Q1olo9boaPI6q623P/52zwv5UXrSrlrjuLIlH0tzB4MYYOqTV9QdA8lWs9k0RD/jxUBEKZrs5peO55F0aT63s6SL2tet0kLmU0Z+YqK2L2/ULBk5m+wrhlikbakTZ9/N5rMBQjxT+fKNONxMxzmH5L1n5RU/mFz55LeaXnGm2UTWmGVZDYdnVNJ2B6V+KzfjONT09yJUWWA4sqxQXktolspbktq2AF/wwecctD62gmE4X6u4lIcSBuenr7Omp2fmXD1Sff8ygrBSw0NDER9ySLAeRZKjICTgDGfCHdQQno4qAWTgf90MXMuyZFg/XVU4hCSCI1jWDMB4aCg7VXQzBC1d2F1AR1dFdRSNQZiE2AzKCJX3lcuSMNusZt1xiOcUqxjGdL1uoWajIVKVFyUoTya2239dsZW6TmYjT7GaPSOpvEQraXdQpPJ0oSAYrOtpZDGLpwjCZBSSePQqC9Wjb9+2TYxEEWd8H8sEFwkQwtnBIYWvswonyO22RCDbMx8rkNlAp82M3kFMzzOfrdePv/XZx1s4y0XCsrWawUkFecTY5KBH9VwSla/OgRO/xDSLLLLIS3x7AubcdSGAIOjGJv3dNFbQ0a9ILbrUlJBFaWa/qQWhKOJBqt/59fic9145/d6um10IUt1gKZchNGVSisNuTk5/BC9O7QLH1Z8Op3fXpIKFmpOJbasYnbYgrFOOtipG7BZBEBBrlIWxMYMO7hG9asLCBIOHIaAY7NwBXZYty5rWibKhKNwxS5blw/QLs1oAibQc7Cgz9cI0OhylymchPJ7hSmxTMoxyGSF5tlJxMm+dgfPEOtIBixKnPFWTrIKFEJp09jdYGX5wP91l9tJWYpRjBPhyGRXOwktjAoL55CiKwZGLpLATfO/5hHn5rPSsGYZmll8/dnSb9/jTOs4WCSnTir3k2qDAhLGg7Gu2LSTVjtI7sQz2T88n92h06B2gPf/84cbpoaxKKI9yZakgy/Jncpuecab52njXCwpEvb3DUtJ80beFdln+eLtstttx5zTN1SbbtMlP60iSuBqpMjJY3TuKs/l7iAYOWQVLKs9MsIZBDwAwdlhlX96QpGbO1vgUyrwi+bwkGYoky5zTaDxdh3DMkWVXz2IxYYe/TYU7B8KlsoJJdYBedX2fDd1fNclGkcSzHETHicet3LRMz57xkRUVNK6HJeczaJziOG4SY0NaWhV6zzzTSVaxSjdsVmc5VIDQkugBHRWdmHb7jx6HDkaCjGqKQjCW1SY1MzMj1etGZrhdPw/LRVMPcwe1tNQWEMeFdQRQwwZnPDWxVChY7bbiOEr5bL0hep43V802BMPv00bDqkC+XC5zXBkZgwFAMQxj30R+ui4nuU1d12zf95TpVCFqVM9+PO+JFMet+UY1l1uXy235LITFBfG//hV3QXs3Qrjf/jZlpNwX/V1wlWZTIhDHYR3ntPChNqbFvZvN/MQExo5Ry+OvGRoaGrSoKgZXltpt5ExgnCVtlqDLSLDuE6Sc+I89AYNTrGzJENYlDpUdZwLsbzSUbL75dycVFyZz2kK7blzoij+yxvxTJ3/3cylPp2LUAfEsZ4o5iuc4aZOeds9wEyMUDSqDQLK46nFdT7AEylZdRoaiYJaKVfV1tFLp7KLC4jKyBImT5nVCTtm85aNshlKblDhPAwq8r8lKUr1SkcscxookSbp++jvOnEkvm3bLSNinyF2hUkHCFYwoT24qjsNKkmQY5ULBwFjX8aaFgrUarFQqkoOATKvSXK2Wd4wmN9FILS09CuamUxCtiYCnA13HJim9Ctic30auzOXzHFfXKgjDumoWUpzqLfR47vB7+hkIWbA+L804cxMYZD4+bg4JFpIezRkiyD/zDApYKEuSxBlGjoxmrCBEFdNxOa3HMhgohEaWC4JgLXHOQJ3zwgvdh8rtMXaN6LH+ot7R1TnnP86nL+rUFIyq/wUG5xE7xr+myE369wXW5afvSWsVjkdosJxhtOuwbjkDdIlqmd4uiaA/ko7TtgLBVjmUGAQNr+VungWbhDLGGQlE4aBlObSSlkUHgDl9U7/5gBPkQpm77AnhCwjMLSoShJblAIAx5tpWYRpshtBcQVa5zKElCp/oljz6NmhZtNLFanoxRXZu2HqrRxk244s3wMqvE2UOwQop9gYXRM+KiPSbUBSFgxABPJE9Nc/luS5dBy1lkIOFsAJlMgAGuXK78vna7Ehld4YLDT5/COO8wlpye0mqTgw4dnuzqEljbfaZv3xb3/Af/AfrRFqZlhzAMwZny8UY2XAs+p/XHlbD5qloJSEL4CRnul4uL5WtAd/QcblsQTgWbQhdUredQ1W7ysBrxjSiGINmEcITsMDV2vv0zZmfwd5S3mLBn985A/82uV63aDmFy7TeAChtlipt+fLYGITTGLzmVoYnThQkjms69BKg9PbxM/U0d17kNc1sbeq17RBwGRVgcXGYIkI2t+tj9XYZcdVcxV8cKsjH6vN4UGOBUNq0O7RUzVkUJghtjltcxrVcPLEUg8zwa3rMT/yJb0tJUkGeqA4NmEbNtayo15r6Aa/vmz78E1PKtKRgqRvdiYX2Tei9ThhukO1xZ4QsL+3pvJ0Il9GtXQESj6AOWAhCWBEm8MCLMsqCXIjWt/qbTqnHHure37w9fzNJTysKmsUlSWpXLhUkpbp5C/OWkCAjw7AocBbbKaYNOzUQFvLK5k5US21pZmaSYOgdzHb70u2wMF1WMlxtf3JJFcPDZNsYUzy66R5vSEjiwuEaNMw/coe8JJyVITxmsTnz3whO2zIMY3Jws4DuOAq7WKkMwM04tjf0t9an691XzmOQlcciDOCP9A593SfXD1P96VcsWpsSWPxVWUNEMEl5fWvqX0g5z6WBdJ2Ch7DVQuPdx3qzbh7nm3Lxt8BIBIpSmMMlp7vyg3R/VxRTeC0YLGKWZR3cOCJPbMJVQX5YSkpft7aVlrudYK4xpx0z3jMOfNxKRUrSF66Txi4JePPGtiY4VEjZv8GnHvUM95UGrv1EHEFL02lOhcNDm5tnCPmuf7yH9LAjpGC3WHuGF/OS1B7LftnhanUzPalmkJfQdZ1m22c8Y7dSFFxgl5Ykjnwm+2kuyAknRQnyvr/v/d2sNYiBh//yR0h9ZJHTc57PlZTc36wfpvpNj9wlT19H0Iu1rNYmhiCdcXdY+8L/tMbu9HzDd3c6n7hpkUHpS9ellLXRZ7yGu85Iwg4YGpqQW2g8+q+6+kjSQyzlgpfXjslIbf4gBMad6a4CRaCDxhf+4Esv/YCXPozB0CaQl9B0p/yBe9Pyd/7YaGBR5jPvFfRC/k+sXbj4C370XT3WQ9dJ+c09naIL8w+tm+7I4QKkgGgbbA5YSFC2E3y4k/qUT7l4IYVs9hb/w0k56gs3/Acbfdb7XP+yhr4p3BJ3vn/y6y9e/+ErXIpTvVacPEFdJ33FG1S692DP9Gaiy8Dv3jevXLz++utTgM35tN7A8nAC/vC69Oar0g3uevHK6NQgBcApcdfjTz755NT69G/DIBcffikprYle29c6OZZS+s1Cn3nfoS6TGRL2IERjSbnw8Hd2ar7zXT/6v75+eBhsUubtdZMsIXW2r7AEQm9gjUkknFeNC5kH7X7qBi993Hh7ah12OELz/jr62r05BkGAE9RDd20jtW647bM3yRnA5ORiUu60euJJbBj0Wc9yPjkv5OlGJchffsOLu17c2Kc/PbTcATY3/1Nn9APO7VKTJ7v33qd2a7poSaAPTzMiLaYeJLWu+/5hsLm5/n+qv/bqnI05faRQfGq35vvaJJOMCfPyJGyof42bb96167bdE/haof76h146d40gZWcve+d9BY+WnsRlYdtedl/etTF94YV17m6ck7TVFV3oD7s2pj12YazwP19YnhkezpxeaY5PwKDZFbbu2HH+43y+53u+52qdi8u5HPNQ3/DTU06/1aWklW65RE47+oZt/c3rmvQEpxdtQoBlEUiK6WRe2RU9dp50so3p8Kb4oZzsip7obSVtJQnPYDxEw+AX4EAnsVitoNm3VKUNNpj5XppLiGXm95m9UaOuOlCwnLaiXd/zxjd+nPs9b1zn3rppNQN/QfDbeuLJWjNMcW7c7Bw/hstM9/Ba8siuXS8+eEN3AJuZDqlv9Df8vz3xhoH1CLxv8TFH5HCmaYoI0jJNODjhro19XtxBOtxf/MJmT+5+Re+h4CPbfuLZCpfH3KCOL0h+zl9KIfaWaZaQIZY/7ehz8bVjjW3pHV79QFnJl908X39c1b0DXEQCAvhB3CO7XtxF6oWrcn5iNdeFcWhL8Pqrmv/9SCFlv+6FH/bYJ752XQRmWxffEwYaKNTaS1O93RdfvvzGy33D95x/440LOdzsYnBvKkkohTT9/7bPnT9//oXoe37gAv0ZOibtAEJX8SRMwHj4wR0nf9gLaMeLN906NHAlpK5W36hO0DM1B2fE0lV18bxQTdxiNb6QO3vlG5gb3DvtEiM/b5fP/WjU7X5tDc6dEMT0A6bOntv2wPm1Q3vXG3/Y8KYVu/9OdJ2U5NA9XHcMC4PdB0Fe6B1untr24OXndj04lRabOUFde7RvCJJOTyJk+TzeTt7PbqiD/uUnVkDcditKlce2XQ/sQL0H286/sS9NyJudLb1NKe10ensydTd4a1WVeYuIP5cGqG6Wyy/WN8/w8PmXt978rnU+18pVB3Zv6RvQqytWOf1z/Luqt751qLLOSnDgakKXt24798CLL5e3nT95P87hNoe2vLnL7kySmZS3O27vop6OxXPWY2eVN8JQsEmieMXX9IYe0x/+8resd//gI6985SuHcwAAxh3wqVOLhEPIu69cqdetlExQgEb+tsRQCcLeTsHXWcbUyRceefGGXb+hukn5GAQzo+BTQ3R6uDM5DDiEQhZ7dtG/a9bJ7VAtwhEbVEwPf260FXFsab6N3DTBAGHl392f7l2TPvY5aw6tDxvV/3p4k14+3hVRdxOcz45hePzK/rgbqNAz64a13an1zbr0e54Irmq+Z9dxsHlZSEkp6yGFoKOc5v1n8LcAmSotLI5AKcTwMo3Itfrlqfe8UL53ffjmb0Z4c4fqu8+cYRcJptOeea21Apy5sLvKYwqCwRFVysUia+3z3n/zCWvDcPK91w4JsPvKmePUajCC0isvL1dz1ReTCwZbdzuow9Z7XyjvQPde9z3nf2Auhs+cubCoJJgf/XIU3XTTTbc98tgRZZgocmgwGFaroiiLCsuyipIn4BwYSWRGkpKaaYkaIE0iJyyVygUnaZxUSBRNX7BCICipJOULFyZvv/32Ot6kWhsEzeJTQxl0cU8pUAK6Fuqek3C3nPeTK7CaDOP58Y9rtGvuboYbLW6uFZvLIGAsGouKwjqsoixyzqbWm1YyWkMau18ZLLZyYfLGGy/cSlDzF269lV3YzLV9FCWfz1vWMtFoNJXJZKI6AficGm14fvLGyXn1groINveXcnFRYVmlEc1kMqmopVs94aGntNSouUU+eeGCeqN+rcAqNOn6MtFoJhOPRpeBCnAuXPgJVy5cuXH+wpUrkwvZcRZpl6bTmDSiyclFllXSMpmb/PYQUag3HVFKYp5DKMlFqAZy9Zqr67rjdMATLMvqtGCEHopQmsLonD+RQjKFNullQ8laGLN4n8B0QaJxI9WEvU0aqVRNI2a74l9IQTH8CDYlNP+7KM3Pz/8udlMb12ZeDZZlga2r0TR8fHqe0vTzzz9/GG/mGygpjpskLxmG0SSVSlJ4P6y/pWY5LB2en09xnn/e+l2bGZYjZRhGspwv31KpJimHwou9+1tqUEr8+eVrBcMwahken0wmk01Ss9hgnUgOH54+/jyl48fT5RzeZ5Q5jqvVasszEqX5+YxulJNEB4poAECWZ6GKwdBgqwUAQBUvbPJDOcV4EPyvjMlf8hhjTPGJKNt1uukPT2mQeLquhOZC19LjfqWdLu2ZRTqUEoIxgXeCKSWUML4WHvcrzjjZjGcu6UCsBJRQml8m0E7gWgtWFmi+jMOUYgy3Hi9kDZtzftVoDkt3W5oWMnLf2u22tTf9zgI=";

  // src/art/drone.webp
  var drone_default = "data:image/webp;base64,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";

  // src/art/props.webp
  var props_default = "data:image/webp;base64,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";

  // src/art/skyline.webp
  var skyline_default = "data:image/webp;base64,UklGRpQ5AABXRUJQVlA4TIg5AAAvHsITAN+gqG0kZzJ7/b7Hn2ilobZtG8l0qvv23/UqpW0jSfPSXbbo+q/x4PxHXS8BhQSICEEICUEgVIhATD4yg4gkpZobO9+ctQ/UN8qvNSfhsI2kwGEvApKbvf4LPp5PCRH9n4A5V/7GiNj7t9bKzAR+mZk7M5Akxs495wQqpLU8vnNOjTFGxFogySZ2JzKBpMEGsIPNFiCAlI3m1DE+jcK2JVQgHkvBsUFdlABREoDYemHq4tE+9Yhmu/lk1AADhXipVtXsxqfRHs21AapeRLNPbkAAN491OJZ9d5RuIoKI4linMi+L/5odHCPiE8FZp/9/LyTJENjc2/zXN9cuoh11A1APYjho20iQYv6wp3v/ECJiAtr6Sm+7TVTpj+4HL6qTI7dC5WD1RZJV1vNUGtcPfaQUqYeooKIfSA14lG9uZl5mmcGYcXRHfqyoOuiiTzWUpKCIxBF0bpP0IHlmlVSKQoxK6Y5KClVUB4o8m2Tm1rATdM3KM6LAtyRJliRJtoUs6pk9636//f/n3e/V3REm/GDmHrX+ICImwLdt27bdNrZVau19zAmQlGxHrL33/3/d3Q6JIoA5x+it1YcxAO1PiIgJCEwrnW40zcCapfHYw5XGc0MU+Nf+R5ZZ0w093YmdynUKuQINlMyiaSp6mjVXBleahlkw0Ip/139AKKbTTVMxVHt0jTWBHTulqUZno9EJ3Yk28Nv2bEE00tzX48WJtsLHn/7HVgdo5F2zjnFz/hJgm9lESYPukJapRhPXNIGVjWyCAkIikPy787du5faH8q/HGyQjQk3XlMYe3YlGG5ugxvTkaiMbDG0lO3FFdnSWZpaxUM42ddbzuDLWrNmx+o//0X+dTdohO9vobGYrU2V0ZyaTGdluME1KEckkiWTOCYoQUGkipKKJSFLCJpN1wrSH0ExDTjMjmk6sirfTQJuzCDi2dTVJJqZNBuVEToQSSXSQmUyMIbuShHMEAQ1Mjyyr2sDM2/rtng4Se9TLXdySRB6PnWzT7TBBjyQ72Q4JasqpxAkI1BKRpiRGLVQInJCGjnvX2RkbVaGjpDT/R58558SZJracSVREmmTGaDpraCISiSQRkmSSOeIowSLZJh1pBmmTqAkRqYp2ZnQm6ZlImiSEJJI4giCrlUpbp05WNBm0TULPlXrMJMnOoNN20oiOJJGjoMFgwJQySCRB0VSCadLYNEnsVCY1Q1enmpEjQtB43QQkAkNHhAgIswgQCImFvhGt4TwMTXNm0i0zrrGjZoUumpBpGxnahcDxTmtk5HUcY/zjv3/IKklD0YjHmKwme7JSZ3RHJBM6wYyKjGRksoup2R7sCUlOJOdEMglnJolMG3VEyGTWoNKILmeSzPQ+k7a0PYlUYyRH7sQkaREgK6HDkE1jRCRpzoyyJtOYhNnsCDnu2QRiVCjiNhGQROYcViYjkpjmPsnMqIoyVBKR+zBNqIiIgQCuRQNR+FQKAUg4SyDQHMhjo6PdkMTK0HY6JytJRzMNCaTDaKdwaFuJECvDGXd1lBbZbOaaaDaJED0ROKRm3yXJTEjbyUWimbSTmpkShpYkIZNHDkcy54xJTrRyodKEybY1TUNCtToaGapxqM60KXk7eQsWgmEmkbaGo0kDra00nVlN0UnblCSZeDyDaZMIkWnakACjCZpsYruhdhKRRtpm5pwkmWhFkpI27UTamGmCGrKDZj9zAYIgLhXOEUSI820kknOS2JHJjBmMWJkoptEwqSBB/8UoJeR/GDGhqfem0HqkY2NUVIMKt5VKUka3FJ2JJNOZVN1TWjZJEzRC2FtMmETORJLMSCJZwhHasRqJybSJ52FkZoa0Mp3M6CRHMDzISTIhDZES1r05VISGGGmykgbpkJaTaZh0htCZVCSQ4Kaj+d3Dv/8h9w5aM3WikSQ2k860lpImGcKKjYkROjoJYC67V0kQcRlQFAUQQRFRAHGZzEkjNrKaDhMiTUdnJGk0HgTuews52/e3gpSdrJHR3dEcQSxkR9wSUeusU1kiN3BOTuK0ZIaSo5MZJFtOM9fULBES8uEkZk6SQD1PyqTGokQFS7fdtrQh2R0mS0JOcjKJxO16/op7JS2ZDkYYmUlIJsqmU0zWvW3VqLaaJMc9gwXxHVBiqDAqbSJiIUn0mGSURQNjmKbSJEMrimuBwBFRi4BpgYiiKBAFEOhCEo2mnelkDa0yncAUM3CQka6Hbk8hfzdNK6g87pJf1RGJ7KxROmyJOlnJQgedJpJEdHcN1kmzmUZ0lIFtbrnlfm6SHJJJQnOrtExIrGlmY6L5x+ZOphCtZpK4R0Pu45wk8bANno4hzR4mKypasVoyybZDjGi6uTfKSZOZhrif//Rv/KNnp0Mx4eE09zqVSsggmSQrSqVEzpCdRNvEZFAys2F8cpZoFAiIzwXhU4egQEhOgpiaTqZGkpLubU3VTLShDUJVuqlG85xR2t1VIEDCdqDDjlEbrRNTiXDKOSE1ZqaSkFTSsabOMd3jHpk8nnw450SSGNLbaJqtYJNGN4r+Go1LLOYSmqYZGnC7CUGEtIhqdCDdaqAr0UqySeqe6GlCmRal57CDUUmKNJKESIb58v8hFPHV0vR0KhvTPNa0TUSSacaCEjaEIOKO2kkgJWWqIQQg+iQRCiggBw2Igtt2QoYKnWgDTZHmjruV40LBUG5HbugPAEmQFjSe77eQoKh0pAnVqIiKuDQOiXMocZlWhCSTSdI0BNeg3Wc9FtFzZShpOgoCJUCjNC1INsR1qmmnSWxWCeZylvRGAcIARahRXPrnAN4fVtfrC4CkEjuRjh0qEU1FR0hqYckmOHMk3o4ljmM1E8Q8tSAJjnYjNU0mtkkyMyGJKZUMi9kNGl2UOjiRxronibpUFHEW54BCJJIiiKCEzNConIqDJCorwOuf1MCy/q1Kt2lzLlgJjZoNAUrdEfP90mbsRJOGIBdOWjoEaggIRKIhJe0ZkolJDS6X2WHHmitNY2xnk87lFkFkDAEeBikE0VBiMlkm8V3Ps5W5YqDB1OCyRYQYq2XPjfHt9fs9mJEdxiYRbbKNOmti1hRza7AozWoM6YFmYjNatBhAHWIMIZpauaRhkku6M5hJJM60BbZ1KD1WatDGiD0WeWXbNg0ChCKCAhEKSAFoYBBAUdpAEJJrkkAlWwyoCEWXtdOJToQnQVxGAEJieglthMxciaKjCNytiNFIDUjDuGYmEhsiaXdMMpXs2Iam0bgnNG2rOXcDbhSayx3N1XjuOEXMFTpZ96i7EuELCXWk1N7bkkou3QbQFU0yDdKTNCQSFjEbS+P1T34pMUFiYgSDQJID1TUhA7oJCUybyXOZ5q50ZjKpuAmNe2DcwtFqomRnhJmr2w0xnVhrekVajezUsGinShu9bAmkSLJJ4jkGldbUe6UxM/ZpziGnc8TnkYhIfu+S4Zh0VCgdEgBBiGqQViLGjnsymyOZJhLRcWvWuG+PK3rW42w6LkdEEQSRF43GV3JNTDTinPRQ00WdJVIb01FAEQqiEXiuDqilZJEIBE50UGmbnpUKktHGIs35/ZJ2tI4k7hmgKWCNnq+M3mH7Bn+FhMas3/7eRFudlaSdacomnaRTbgOOwOlESAKpXcmodJsq+DVHM/hYZG40To4bHJMQDElImyJOUXnUEBuBCUQFGQSIuAzgCARBSSTFgahNL0kzk6Zl8G0QnocQKsHv/ERuo50dIdHOBCH0ANZsOpeRhYYQj5eJiTADk3tk6EaD2VypNDmvOPA66Y10QtsOHUFuj1dEr2ywjshIBMglUImdQFSTNJFbSisapIhk9RStlElAAjRk30oNtLyNmRaq8SLNRjOYRMycTGbMnCEaQAiIRpLukEqrE8SAhQCNhRsFIUcdUC5Jfh/80ZpJepKJRM6XZEgiChYtbQu6XRBgPo04i3McQKMlNWk4M8kQ2QQvXsH1BAs3+oabNitRMycZJonHBqcdiKKaWTVPjUKxOkWb7l2BcI6GtIlM6bonBBUmtd9HB2B+z1SD1KDjCca3dlgF9mkm6QSNKh3ZzkaSbRBNPYYW4TjTyawgGoKxORpES4YihIgzirZnkpmZdEgkjY0AzKVEGgkrO+xK4v6QMset92esGta+gmxtzy6WZGaGm0RnkSh5IU0liqrQAAcxSXJrxKjemgBjzXa7uDXFbOR3YDoYQkKT2sxtHR0LjdqKEr8SxT1tjyZzzsyZmTlTScsFbqeBabOC0NG0IQryb/zX//ajJe+bkYG2sYNMOu6zNzLexv2KcP4x5hMaq8kwu5TGgLX0+mNz2sakYSLJzJiTiaSRdCYJ58oNyaBiM+1kAhhESEdGxAJHhzOVVo3CnEkmiUySyUxmkgKYy0aKZJLkCOl+BxXq9f4cN3Lnno33kDG7MaybqCRkXkC70eRxTCW/nEkNQckUd9Ct/fu0E/O6x0tkHK+rlOFR6/vidgNq0IYEg5QZySYlUgAHUy7KGIQYPhyTvM7MZCb87TTUc7BSb8e/2j0plX/73XShJmF2BzuC9TjSlFnPh7n117f3FBKJuOkx7CVOY3nMRCENmh0Ir2+qaZKRBF5k2kpLmkYKEwjRtjhjeK4o7cYjbICmeDnQiAYnzz60Odc0GZrxoaC66HW+MnMMvSK2R/QNJwURo0axX//A7KDRML/gl5ntTEZ11vmth/yyJ83VCNGU28tgihrf/WAHWj3fL9PMiceRmZzhHBGJzGlu47HBtum+ICmCSLzPQ+WpYTAPIdpgIBBENV1sxKphIK5BSDUjAyFGko7Po4kNDhCIECGCCEjqblDEDYHGdwlyF9JpTEFkEJ9mvpSs07tQg8SR+SfZV4AkGRH3DATqFbdQJes+ZBkmY8VbIdG0GCCQmjWLQd/SOxaCNAyZqHvjbRNEYROhFVJRxTgJQrcxpXYg3xl19NajRwz5LV2JxyZICAifT6QX/0B35Ns751RK4n02NH5+Rq8T/cbNpcCECg0oj+8TiJJhOhso3k3a1Oyk76JJCUQQAYhzFNGKUIJGpQTVOMOsSlRpRLKpJgLxdUXj9nexzd9JeAKh+vduDucqEhX3JnX/y0WiUWHb0zZi1IdCENygp0oTHxwMrSk9n9losa2wbVUe0ocm3ZNQSL2t7FBEpSWwmgYaXN+A94CU2/6iCMK20luMxM/LkSqNdAsgKtTHKz5PHya/dDOuWCRo/AoP0kpzxBw3IhBJZERvqRJVpqOM0ZmJIBEioIFIBIgU1AZIUJTG26byivfpRUgr5xi2F+r4QoVA4q/xcZK45wcgMCqI94XMaeNtK/FchEr5IIqAYAnrPESAd4DEUlrqI8zWHFpvoyEl454S29wqmkSlRPWu6QY6zBfoZ6FA4gJxfZJpSpK8NvJZI0G1nmCERxqBprcQxJ+arnQO1WU0AY0w++MpyMpg0T0QnwbdMBISoWQQ6e9KSEoqLqKEEc5RgDj8Qx8rohXGqiA1QYpQSKZNz19AkyUlfYCCSOLegEgk2bhLgMiLxlGUJkjMqSS9BYvLoWpuaYoQlSQiKSSngGkUIjdAiOJC5TZF3CtlQi63eAwheshUARnuhuZN6rkEW7c2cQ7ZJYZpXq8VoU9SZKqN5Bkg3SVTApGQZiYE+SjukzE2mRg3CUSSmdeeEk1o8n3uCyaSIyjyJjVBcObb769kNSIdnZ20h6EFhRWpO8x+fQdS5Sh1HyHqfWYk415AMMMtqjhC3qEJCCgk00aDicErVb99LdEJmUh6ZKJPkmHamIYI0yHAkhQ6AaJIkOA4Nml3HFrRIXmhcnv5IsmQW0TizXh7uskZQ7gb+KBdgSTb9oQZndB6n8xcCYpyV8dl6vwWyBcZ3+qAvpkRkqjE2zwQGveRSYZEIAvSQwFIQMfYtifkLlMfBpKklJwwSySoqoJE32fvQ6zcdEyqzXIHkLpt3NtV995SS9xb9TYhiAiDVhAqUFAq4llRKIHqmKKvuaUZuT2L4lwn7qXwzSth2RpCEYqgAQVPuk0pIqLw9Q+ekyOaBKFGfDhPZQ6uIsb0vseQ0dl2R2NvvpyZmRaNIQTgRzX9bkvQikxEe9PPL9znwbpXbsQsr7/8Hxr3aI99DDJ4CIj4VMBvQdzjnr5BIKPFNZk0ETcNIBRRrmGpHJqKDAjzPDYtjHsTdd8iVCWEcF2ScD0jSXNZESkYd0lEICidg2bcq+JMg5TlrAvJPAjohbUrZ0UasGlUVmNVEckBJLtXIrQ4475GRbQVkpHeInNFOpVIk+TJkxZuV/D9DY357NuXuhMZnJnObAKUb4+dcW9aAsT5N0TcS454nEioeyppBeJtkAY1AhDX4pwIQuQm9JgEVdO44hUv/TVTkTJJIhJlpW+FNQ7RGU5CmnlnbSHOMFopUfdBUknCUCoImVWie3sf4zHFh7zPQNg6nK+LUkEqIvWN62QMrDvCVwcNL06uJBQZIrVmUFYIYtqoWlmhKvilhGAgiUhgFIwE3OCLiMhQ0rgUuId57SSm2b5UDYP1K7onXdpUUqgFIYSYhu/XKakixmOSuF/SeNu/T85DZSKygCAI6CJCrGAopaTBkUCYaec8YGZaSdKQKFDo5rUlx75t+81JLp/OutfzjIytxwYVNYXbPRBoMggJVaShOPLmvBZN2RejiUZlMsRo2+qiZeNe3OHzVLwNpDTByCoIEqSZXhOaTptIbmndFcFkrHFuAOv2bCCeg7YZgRva38dPkJ6twbp9ZrcvFQKTXVRQcBCAMKThKqQem4cGojvrcRCZmafNpCxAAcIXI5BsoKshnuuxImM8FxeiCaWHpH5tQtqPH8/p9MLe0gfbKNG4dzWaCmxsPEZqETlraC6+A8w1tc2XuQhEKp5jcx2pexAYcPGRhAB5yO98PgsvdJeiIo/U1oGkgY6Gqt0wCrdyJrAFjprzem9AOO3wvu7nq5XZMzJwjETR/JBg6rMh95J7KU0iVSiQCxDaVluCPDxG2kCtT4RW6rEkhAgQEF0gx3OQt8KeZtow7ucSGfRWgiSZ10poBPISSegRqQDGQ5CUWilDUDKLBjJLEuqe0TCsaYASYJtAA/HYypDq1KfZmB2NiXPTfhRtRfU44AJj52wb4/7dY1sRRrRKIJoMSDpuaooY8TZCjABp82BsECAGJrfZWWNtJtuD0OQHb4PwjL7zeUQDE/eGMC1a9Qiir4AEGZ9G4n1lyxoEx0xoaMZ9pLYnm7NaN1IzWo3cuL2oGDQNJefCr4tV7yeTepU+xDyevD7h9fXf3FZuN+59mNB03UuIDyc0v/0NIXeJkGIsQqh/xXmjRECrkIFLbTAtOdEjIfMgvKDYVJ06qbuw8WLqOSMeCyWpqbinYsEeb6aGeiiDtothBuBDGzIPIHFpDHJgjKOmNfk9qzvgtBQvSsRXPYJ6NKWNx4S6DG4q97rp2LQXEPJqdN8kqBgl3WSDRKUSMezNeOqxiZv7QTbluElHA+K8opM+iIZecCFGhiRRQsrONKMpcIToqCXpJoIEbW+KmA+K5HtTJIQSziy+YAjQCp00QBWR5JY2ZyMxdBPPook2vyQfa1/zbfe2G4FZaiHTWwqOI67aVr2sjM2hO71zO26pcSMVjzFgVI3Bx58MgNTHdR8ZTtY39Wxs8QPeflzE2Tt4RTPz1Gg0ZNJe3DgGIyIhpuzOLQnEBmkU0XgbMZiN5yadEGvKSdMh1aclEaiG4Pp+oQ/4SErqMuLLQXyayk/CjI8bfMVjo5EkzKnWQEsyfm+/3+afv3l9pOf8Fa370e3TuAzGJtEng5i6+eNVSzIMwC1KFYMmh9b9RTQ6porQCXJ3pFbHLtHcgv/j+7P38VB1V9xeD0FAe90r5N0Sl+iqJcnIDriQoYKA9t4SGlR8GGTRkRDQHM0sSnQRkRRjSdxbSdW5khA/FjKEtlwz0Slcp8kv3UubeCwyqHjfJLd6VHMVXQigD0Li/lDTxOfTpBoNROIhU/oSiOE2gbu2G/cQSCLBHhtgcIwmjSFPdKBY2ziOZnabGQYsIjIEEjso5CY0KJNWV8JQ4sRBnaC2OJxRZ19+V9kLv2Eag1fLfHVGkkgYWv6dTocK7qd+NAPgzQRxj59Xaq6t1ToMKN1BGi0ihBLicT0WsVdingZL6RQj1aQfmTmUu41Pwz2/rtf3WgzNpwO4MG8wMFilHWO0BpWpMhXukdHMrSJJGPizAdQAs8sZEEFklCA5VJRz6BoKdei0QQyuzMCBg4358qm1v/hDiZzdFo0Rw6wSXKetCCIKnRJIKpEImShStxDxaVkyU+l9EksGzKX5GgMEDiF4jMWQR40yr3z7Nbh8GugQqcwbN2mTzff2sb3fuU2ezyhpKiMb97rnIuOHg5IZ2+BTN6joNY7b6jk89Q3yst/+bMltFNoEzKXpi3Oot25sodWleUnUZPVdj429LurTIpABBsXX68WFm8hzIKSEbqNj1eg1VfSGVGS7TPi6/fmC0Z0cDFLt0pjP620oNChNxY0PuREaZIg1FuJwj7l6pGXGHKygSvWiwade/P9YNOFDQMENBBoR+c5lQFgYg3NVpmszXG4HMAago4Q8yU3Up3OjW0WvJWQGFOfIOOM2OwUznrf58owsFLHe7igIMBh/gjgXGJSRx5LJUJLESbCQEsSw8xCSxKf1NoNW7hsYst9Nc47G48BSQmLMNcddHpQgoQqz9gfzZpx+vox1PBg8gKgaba4HeXNEEhRuw2yb5hgePGUsHNyKUrnV231qRR2yNGQh8976doOSBtRP1iBpB1y4CtKu7+Tte3T6gNuzkdenNbi+Jj6cRgHqCEgTccuDscxmztM1nh8NQrvYBhSXAtwBei0AASb1QCDIOKdz+HT8MGYHVaRRQCHdAUKtjk8j4Kv+a3Ol9H0UQApwiy+Pt6GR5MWiRherpYUanMufPKBd9XyRX5RIqBeVbCWo3gbj7XUkSki2iHoAjroRiVND4Ph8hY5wAaJlaWABRR/74TGuz4JkD/AcCCH0um+qX/lTvwui2wJCe74YNSiMmjZvtdW4v48WJSBkbvp0Hz89FMNCACFQgAEaSO3djJtJefXa69XrQsZzA4hBAdWnAVy362kUnGswYau7Q8IoYwDhXDufyB2MAngOdS+/cHkTgBsUw45zOS7YlOT4BfkFv4ijiwTHDw8uf2mLgVbuHOHuCobdpimeKOrgXO8mmRB3IzqqVBIkDhCaSySuSJ76jSRrc7e27VksclTv6udfdOr//e87Hw7ADswj3JRsECVmfpTnbXDO874j4TcHBm3OqYbCETSBnDBQz3vbnxwMkDiH0wCKUeVgyTQKfxnekqgU421O10sPjQPz+XligHNBzIS5FtyemfNBP2nih0c9hkEWNJ8+hAg5hA2Iwrhfx30WBBQRcVkNN5zrfPC8ejRMGMUXBRUKBYj3f8blE2ougbqa0A00IFZttXCJ+DXotjRdaIBq1mLrbATWbrMHBsXlmts5PVA2Qz5i38bUt/14/6H3G5fibp8+Pc7hsp4VkVJAQcIOdp7+1OMxkQEa8WkNCIrHkYRyIUKIic/9hcc9qY/+XgOOy08PukhCEVeGC3VAg87TwemDQb015EIBASbA7X56PC4HrgcTziGQq3h7/Lm2nCzUK6BcKYJNCEC041zvsGMlFQjSJqQR59ARUiSq7u/WK1JDAkgBoYMb6BaQ6p1i/tH1JIsMlAehIo2PwXdE8ekd5vrK8yepVBAFSBRJ1Pp8WIzz5vhwzNSWbn8GIaZGFjQQSoDQz8JlATfPPjRCnf7kQDiDhQokRJIijovjh90hJCeuJy0E0Snuxw8FjGjJEZQkQR2PXz84OjKAQIBQEBDSBgIixsebYi4FKAAi4joKIgRJInZhl6O5PRHXQkFAOEdBoME4geCJIsbUbVUCA/jGuHL3IcTg+gDGaUmxSio70IEgc1zm6VzMGn+m5FEyR3I1IEQNoIAE0G7z4+NRp52IkntQT9Ar42v77UJi5mrOQNPP8j1lrZXmehyDz89DIoyNjWQbEXEWlz7VgHFV0ES+tz7GdkyyRzQJoAZgRn2Fai4jkGnkAOJaSlIOB9fDoSqKJhAUQfhcEFBJZmBh9WinkeJQAyIFisGnIgMG5wSzsRPzwmOMSQpg8KlAfDo+E5cuQoZbLp+Vr4uE4lzOw6U5C/KTslze3IN0csdgiJhpFOeiBsU4PSGAAooQX65Rq8aFE+jaunHfN3g6xWUaqmtcHG/Ftc4AlnVlaIABg68OqpvubtshhHMQwa4NBsVXazSCCJSoIHzqGELUp+eWxHMqWQIiIdJFxKdRAhRCXybREDGqpZKUESkoKAQYXHpYat8ONvee+wj7/fTVwfzsixoXXQ12SwnZKCniz20AqVRKmnE131v55BwhJNo3ul7gWX6sYgABBQJEkK8tu/h8VGpjDtmIMpIGoMeNQ4dvp09FWhEa4tpzpJqzaZrr8clZwApOKSDlSaD0ZLKIXk7F2A765o9X7+5AUFA0POwm7mj6yWPco8HMXNNCkVOcMl/yvD/vWo+4r8vg2NRdIVYrIAQSEsLF5yNdyNyV/UgMMP4Oi8v6UmqcOAK9idBjfl0Tz3s7HzUYnyBS8djLyOmP7EVQuoeyT1BI3hTrXrOpASJBF0TRVUEbmdkFjHQlcX7V6OLYp7g1g/ZzfqQfiF2//R1gexGqF9b928YHbDNrhzZgrhW+OF4OJM6LwXncC4RweMXiy5buZhiQ2ICFNKcGRtP43rl+oiXQMGkTg1Alg8rL4rbfdnRAa6FtcFNPEVIjzkF83l+ogRgi6WnO++Tv5lh9GtRntdf9BbAQlEvYx4nm4cPohZvm86beNnST+UiAZpoIqd292isy86Z31Z4PxncwJUAXfHo8w1nhQejfbEzoSj2z1E9tha2uRxQU0fx9jQkddTSBWE4jzKfii/Vxd8k3LtuqViK5xTmMFhaXeeiaMkPQIZluPwsJoCUzPs1TZthbqttToyHEUiDHjXOkW7SAZxfZNH5NZ/ah2cuTnqxM9i0cImMAxYAxxgxLK2KEHuy//a0ngQAMRIpRjaoYYAeex9bM51yTJvkoFAVgzhHUh5GMpjR6C1BSjSU0OMh6RDiptx6QGNWA6NZezDjHWLlwIECjAAYmtrIGPJdoAhKyHCDk7xjopchKUBJkky6uB+RKkObpI0ZGkBd7KSRNkBOaxyiii2dLaXeQAIGRYWhOkmYWkic0JKlIUiQ9Cd2FkEB6fMhOpO9B3QUmTafnnyQ19XaTf20bDe/+Pv76Rv9JqAUsC4aytGebi7mTdXv84OvpldFCBhAcC2DAjl5GAzROzf7Oasgn70dxWXzxCDIZ+/puS26MBMXSMAe8er39aL9Xut+3gmotbg4HgO7tn9wX9nBQ+HK4tJDEBRQ4bYgAAwoQUL4gUFIfCVoeXR2HBuyrPsDQ0JMpTziACCD/pQwi7o0ILFqMNF8XLPU+W4qGnaTBut0sid0L7QfBFjFjeGVWeygjPBBRtpdUMPlVSTIDtALKaFxpZXDrBazcB3NwEJpVQIdaW6QJCxbQfdPfEEEKX+xOAkgSdXFWJEzJMLfrNFJGHcexaeu1RlcqkfyTF2YtKyfQoABn2B70ksd8mZG6bXC9JwHEpbh0QymtIZSTiRrTEGhEhHA5GkUJmYtoSxJAeXcpv8jOC2vcRla43/oJ0O/39RMbKWTxz++AOq2RqoHDnCMFQcR10/ztJE84JELSTQPZVy2AZEzMUzwWURkbejEli1FbdZDuTxQFR0gKegYQ7f4tSiDhpRqVt/XO/isJeIwuyEcoZHl5rr7xMVg3/vaG8FdIEBFpPh1qlA4ppAgECXSZerrrI5GvkyQ+LR1UxZgSRIIOpiBFIzPQgELQKXK6y1vOtdY9pZPO1VdXt+6ReN+KQBIQTl/uQeVJbC9seOrxKmkXvQQI0NCMOPDQ1CAovfIy1+NFFUEaFIEGwWjzWYIiQ0TCLiii5pEOWoIAF/E2gAKhfo1OjjlK7keSSl3HkdCFCBDJPXjwHJMPRrCaAZMgLVcROUvaLG7GUfP3d0LQZy26RC8pbDrs7HfXOBZeOD7PcL0f2A33sWTSnwV5oQaoY9woeaxUd4OH362rnSgFwviTYHpvSPf3uZI2TUwzHcJUCKJ+QQ2OyIoDiCmpQf2JClGN7MORgCick+buocfi9ux8fP+53dFgottrjgc0DUiEua7cMvMV+UgyG8+p1Q31OhePwGuRR+O0OOvEpw9AxON4jJKG+utvKh30IpCgHkvSbrT0+lzr1orJ7EIharWE1PsJsu/Tj7+1hPhyBhlJMcfr0tjxJHetuT9gdoyfQK37RmcNby1zPPqdQSQBUAK2SUIfsYFmNTQgAZHCp8YU1ckQ96RXlqvdjntreA2eL+zPbXJs7IcMolvf6+eCVFTQcZMBC26icaStvOY6RuZzZL9xzoIsctuxAiM6aWQR9jvazwa6w03vgMbd8PEwslEUEYEsHydJToJmdjZEQ1Bqk/0bW0bIfONxW5URz13brpd8zI2HVWPyjt4VHieQ0jSBaSTA+Sx7c5YgCTTMztYYZjry2CakxkrckiZfv9jryFM6DIsIpTK7w2PoCOiHIN0PupPkkHph1DWrrMiNCAhBIQETCNdhvKEXFSlj0VhwwFxaAhLs8yU/AtZ7qlm5HQfjHkCIsHwU6bUn6erM78d7yKhDQw/oaloQhGBIMC4/lFKqYBlo2nFYgAdNv0wNqDcNSgZphDnpAuoEotNChCKCaG97VUxCCHID4hwhSEJKPFSv4hAPYKx5az4NmovbBAIUGY0bGURRmqLdBhOs0l7/r0h+v0AXKSyTtI7Fc3E1FwFF7ESQZ+hKiIB04kmPaRP64FfW/KVX8oEEQzz4B2bTIe7R0dOyRUK4dnpP0TvsCTQLtGTqsWiekiYSiGAlEFirm09Nnk09HsfzmaWOjgYY4LQg7oWQ+nmCGaUIIPXoFfEUikLnVRjadSusGUBXo8pAW91EFhHO6nis5wURgSgIAUFBBAhIp5idlXNBGOLU0cv+iQAmS500XO4SyOnEvVqUFB3KozmnQlD31JBGlZ3Wuinh85QAJEKEUAKSkBDii6m3GniUt2J2BAQnSTbiOUTi7cY8/Jp53LQOD0osMEie2ujDpwEQIAUIEiDTzCkSAo0IY/WsSDMIBdxz60Oxx9xIVJqPElroZbzvgDx8f5QZw+yN1F3rVT8/pgm0yysh/S9DNEIR4Ryt6cWn9ZycUyJomJ79vIXljX1meVKT7Fi7ZkI2thAl0A10vz6ooMmaDNt8WqLsLtKoQkcuQfr0mKQ+1NyWqi04hIT9IM5iBohIuHS47jZNBzaIVFBWQcHVyEZ410FqlTJICjQAxmQNPbnUTAV5lwdAkkgQLQSI9JR8a1FAuM4GgcRACLsU0rcGSW4xSeWpeWgMAqSQsFmGaSMM056Hxvy2Y5g9l0tEx6ZJICYxhaYO7TJ0S4SuqwQFfowW/fYP5+02qY0/5+/8+kH9JwzylWQOAgoDDIDzwaCAiTj3naRIquc0SCAipFO06SZvItka2GhYEXQ/vTUiCkiRLd9qBxQpMTONrLJJPRQGDwThUop7PM8vS1VerjCtEJGhG2gi6UTItnVPKQKEbQdLUkgAsu8Titv4Zc4KQCACEOFaHJ5fTdwrQv3UQ4GmKgEDuKFGUxHnAMwcV6bN93mIBKh5jStqG8Woo8TMVLQG1CQpZTIb0AMnYymjI9TMJVkgBo3riAlBGIPSiR3oB4RzgwRX9elGhpg3KJwDkYBIQhSFUCJBClKDofMw0JwVyQFxlgdAYKZemVXxGIx8UEJYEEBA+KLRSIMYYQJeLd3LXpqt0kzeJMnD42UIQbohEhkJqoTl4G+5IAqQoABGQVciNY0a/x+H4BHe0on4Q6KA9ILs1bE8p57PaXrcUhmUAiAFiPhqgEYASQwRQEoiLNSptVpr1Hq+slLdYZDqlEp+rYtUL63Hv0BfyD6IQJdrv0hac85eXKcN4asgIgjDXSH7o2sRaYuxGlObGlxGp6CpY2YF8X0RBIqSJqGMNSO8UuMXAwUE4hwc8kn2Y97/U7YgKdC/j4jLvf36f/w/sp6jnuryONzEZoCj0YQAHkBsCGIuTwpCOQli6CQhtxQxDb1qVpMwRr530zSlilihuiDQnZG2twbf55KwCkCBBqKupjoKDkUidSpFk1sQYKCeG70Yx+g+lqtWHU/W3u3UjNgmJZPjeK7nXHURIdTH19d1VSU7VEuJBi3SE1riOcF09aBadBaBpom//0r6sKVtMyDwHDce18yMOUwaaSJAUXIxS6YAMUlxHqc24GJVdENyH2OQLgUspFJ9+OFrVipxL+eJEN3HdMZo/b6upO4yIUaAlFMQQUThHIVPIw9ig+APIdR3ZKlgqSlm5qOMEO8DsMa87bhD6HSAgEgAlCIrYtd0ELASFKnEtUQ75HUC/M+L8LcX1nzZbi+834ilKdbOFXJw+pA3rAWFCCYglODiy3MSBjXGsU56vi/kTQk9DstTZm99CkWLsCE4mnMEoqG7efEre7fvNV4mvDEsFgm6YPIAIv2Svv05EECQ9NfNUlYAj9pop91DHtJU0sZzmvT29hrUaCZAy4elJAQopKnnoIAiBAEi8fU0Ju6zKAagGwIK15MkhPOk0Audhvtod+8vQAJE/E3hQIAB0U3kTaDAkiGAJqRmjpox0IQODhXPkTZBEW/7RI7OFF3MZUEiPg+zCATO4Uw8RlzmsBEjH0Pl9lyfK3UB65kHpGXcBXUAtGepWiA7BBYK554cjwFN+PQfozmPbR9TexMiNaSxGY1InqRySx8OQQPTndrGLJQMQ2h7rl90B6tN4gE12CeUh2tkKZCTNHsYz/He4AKIyF1YGEhSCAHsfevtqCm8OhgxJACPUxMiIdFKD9Eu09yagO5ugiTyZlpsv0by+Akkx1+0BMQYBA1E3qRAQHR1N68JkxCS3PKUEIOmpLCzV5tbSCEiGgaSST2HuosoiOjk4LGATDKhm3TmjcVcXSGDJhicBOkkoNFWgYYOoAadgDbXaRD3iJD6ML3Vh0EhCkoGCV5z3RaaHhp+/c6f/+Bt3b6Rv37n1w/y5/zB+7f8fwJEJI3xPJ4Lg3Apq4arQW/oA/F5jITkefBgCGZSEaGwBeZsLjsgpAqhmiAjgSZrIQikuOwDeoUIDqKcnlMSLerDAFWIaMZ9LYSgt7fJYaASIV+NxnMEgSwBUkMqqJgHMIZ0TpCIkZIIF01khdIqIZkgAoFSpgTiXKxxS7xDDvhvLySafUAvzXW6R7buDQwyCWlu6QeQ3hONSvh66IspPk1ixBS1AE34DhqvcEc9uAwRefpQ4A4EGKBJUggskFabanVDSTcuA4u0gGYA4/kTIW2/FVC0B1osZhUHSRRZeJgQggKCcJ3QbmhAmptQzyl9EoBgsliYE11SeZN6KwMkL7YSEalAkNard4ZTCKVBOMcBGDgMb+YZ2L8auxH9Bgic5HI31woKXw0piwhuci41kFvEVxFmM9+d2dnEY5D4sYBEXG5UCwoIDTGCoXvxxeyvfL3+1ChZCp9KkK42Z4fVDX+1oLksgNEEzNzn3v36ktGgqqLpFgpowWIReAhTIMRlS4F2UERoYgJq9baRCOqxKKtG5Lyqu7ducS6GCKXXQTCQsWaYy/twztru33g8eyk9I1mp7BVFtCyhUZS4VhKiKCIIiAD1aQIhCoJcHBYc7b57dSfHnmZUH8RlBqMeG4GoPzdGH4KcFzBJCGqvt15/Uj5+Mrv4eH2u4/Gu4/vfXi1V55afSRW5onOx7Lc2KUJj2DwXQpAkOimW/n5dm85+D/RVsdlAihQCUnwaKlIjBKGg4CgybbFUb4FwWQOIOEcQlEKGWQy5GRgb1wUJAhDiLEA5XUu5A0U7fH8p6a9vA8h//ouP1/4DQi9UevmWID0rGg+PjbyLLghAV592YGvu3/26uEq/uTh7U6CDlay3Eef0z4gMvSbtaSfjOQRtty/6z+/6M78NyOjv+sb/+f0bNf7xf04YTQv5SQIFhAIkgjRCgDduL4ybkeJVgEhpoSGUivvk+m7WuBdj1Dg26lmJPASBzAsojWkc1AEEQZIboMiYAYTPA4wCLWSR5s0X14TKU5o0RApA0CdcDm3gSTOez28Am3jVIKKudZ0EAnkUY0w24VsS93HCF8B7PniEQSALKfs/TqoEPeR0F8yOoKT6/SCAqORHIRASiZGHVFOiViBGAex3esAGPL/JlMhE7j/qLbgRBJmxkUQoktX9wVnJ9/WMFKimjWjcm3WPqNFshWrOQeJxryWZREVSiKIW4iwCLHIDK4MADViEFBSBb9L1mMw5aA7vH8mF5Z9LCQKBwDVohDoXoZXT1Cj6/bZr9DPN6Ak90ooycFUskigVoyjlXPE83GkAXwx+Z4EKQECJuL0PO4sf0gVFKKC5EBE/DxWJ930giz1UBrao+/kNiksBd6SN+tMlcX99ioCyIt6GAJS2IpDe65CkZFOsCY0UeiNXGmRSZOegkdTbBKFZ59GEloiV5rLUW43nx288FDoRYrtnFIwFqXtv7V6/Qvj+to8OdlQk3gugl381AkUor1IbsICkZ3ybAwMrvP32kQgCIdC6R+IxERoS9K9/5GdIzFlH7mwavEUIEoK6F0GJuk14DhX3STbO31fTfNY0Ko00ErklgZbE/kH+jfj4/2L+fQrH/yeFTD3ms9FAZQq0eqG7UDxGaSThsrcEEIgBpqHuaVBEAy1NFII6hC9nzkR3GvPSMbo2deHgbok2xH32gar9vd/AnFvfAhAgpd5njhx1hzE+vm911K8vz20iFMF6OOpOh6BsMwjoojq9je/W/UWAW0y9Ds6ZfTrLugfVoFKftuvX/MsBKzRoB8btoYBBPFaQKgRK8/XUY+ntRtK9+r+m/vH5oKFEpCHJg+SZQUC4lLkMRATqfZIP+Gt2l/0HDReD/t8PgUo1CAQRQBIBFAApUqmKaNNAaNpuGM2nqtziHpIm+WdB0Z+/iceYJBz5lo8X8i6ND1Vc3zlEc44ApXIr0r02AfY2RDr4yz0q/DF+IwLoMQPq3aMXgnhCLTqYzyMCdyCCrsdeGkGKFIKUk/m+UfdCGpTcIM61u01oI00b95IGajSgrwgJfPTqvZvumXZ9OIQgQkRvIFc8J1KCiIjCOeKyIgnkg65v9bF6dss5mEGnR6IJRIC5lCuANAgKKalUQwrNA1WAHian7iji+m5bKto9UcSHtLESZVrWUJth34yxZQxufGhIJGkgpUDco22v/ImxmoVzVOmy2sawKeZclWwsScxqVYAFvSRHH/8J8AcQ8W9QEPKcUspMGklEk5Jpjj2hvWGM7vza1DvRSdIAFyId4+MWxo37S89C4jiYa16S8Xw5Jt6PLeTpshVk3ASZOAKCFCnGuMen9eu/9e0njM1fupRFqIGUpoUABLqP9zVUfHpmk6uTJR27sclsZitVAlEkIsRjROWWaPrHkZTXR+TbTe31YKFDAYm7aTQEROr0SLgUAfE4+z/TMLtZnLXUaUgCHkXdaQykugZWepq95ziAbaA4aQCBHIBAJOYmnjOkRKAo8V9/t9V+t7sREFBU3HuKTZwF0YWABKIQAPeVbxsgDbzoYKpXXb3/KUNASXO//frnC+KeVpQ2uaedVd5IDdaklzZq+DvZ7gUCalCASKjM+q0evHyQBRoEMbhM5NzSDkDu8/07aWT+MZ6T59u3ufYXlZTDJi8vu+4fD4IYkdnZeVcIQRP5x6eY+eP7Vv9hlJlzfOPnC91g7NN492LdqIcm/G0201uI9+0/xzcgcIS4AoggjjLQVVHAwNxSmWrNHJhFuIxIxKfBiQ9zEV1pUoj3AjB0DuhlOS5/aKYUUgRxjvg0gnApBXHpq8sxhZAAgoTz/vzmKSUGnBliIe1DJ1shpEkCiQSI66SoTINwA88750CraAdVI6ZKAPEGQUggmm5KOgDdLoLMGL2F/WaAgvTvvFivf0C2SsZzCEIqkGBRqdUgqrtbKRoCahpg8N5sB74dnLc8/DDQH+QuMgBuHRRQcvxCgoy7+h0g2SQ8lgEk2A/fCGSXlJizY24BfALl4p4IREARtO9JPXVkFzKPO3QIfvt/RwwoEkCiQPi8gVw0mLG3qma2g27EkhuhCnBURsIUIdCKEAiqFURsh6alVtJQQIJAqbPHv8vffyJ1/29r8rjB4gP8nqY2NKCZPB68jG3uoApjGkiazIy4yLrBDeyVxGlIbqYHTrBaVrf7wJDjw/BHEuF34eOnROi/6F9gcNUhc3jk9rGhEAkquR7yCUPgmfBpc1sdC4gAokhBQcFtreEACAb3HRX3+zF49g1Y6yYvG0HiLBARSSBEJebc/+EXwD52VFCMxjVACHMW14oAJKDdCteGbu9/jP7y/G07EOSAkgIgv3WwBKDIhMxOGm/bQjO/9eOFXxkvyg77TTm09bKIeK5d9TGkjGDtowAK2AELA046ANHWa6MRBB0gEbV/zd1b+YFuz0pTsr29s/dWzWUp8bae8w7fIHGWCc25lOLThwAN8gIQON3/2rD/ZPaDhkJ8HnWDAHPdQkLIMAIHBCBA2G4lMghEA02yoxIJ2mPw6cVsPYYBfgIzYHjpUD16gwgQxHO4uaafNVnbGjqIhpvZR4dw6eeQSkdIjeOgvIGoxt3HoR+0OoRncQ76SOXyT1F6QUVAIFqj+TZ+vcL/3L7n16v/OgifGOIFQBy3LPRKBEFA+Okb+shdrTy3qqR+TyMzsjusGW2p3+a+ab19rzx+CIs3y/yuoPq3iRFSqEKJ57QPKHLz1TYCgpJ+H3xVKBCUSva//xufD6L+BETc1jARRCU1Mq2YjhQSAIECdmairGfJDUm6q709m3qKALqFpeIeP58vL1uRQCPO4euJGSWAf/Lxytv7v3jeP170/zb53yCifjbiMIKh+q54m/lKACkg1j670C0rCdp0ghDJXvWYcyGadoemRyAwBkWlgqjZvwdIvqmPICTMOQoIegSg4QbxjTCBJ1UfrmfbXq9kwEDXqLoBhND1IgCBQuLjSuM56C3BxIKWQ8AiApSAnIByAQIqRaK9fBwR33dcFSGBAP4hahBR1vvH6zeiiPoZ5BZK+LyQeDvGfPpO9VGv01/9IuHcbwQr+idm40036Td+yzsnFK4jFEhV3IOAhh0QE9xDXD5LSE+AgIAiHnUCoejW+5DrPYSzryBkvHlu2YfqmQYWWVqHa+jZ67kRvv+HFBEAgQIQHBQJdAyDUAtEAxIwdthZoITLE/E2llTrPb79MQx1c8IxP3z/kEipfJDGPQ/33FqAcA4BiDhHsjxTRD5FfDolzPQ2O8tw1v3nsJJYLQNUD64NZPFpBKalJEAzbNuCgC66iY3dbSDdUMMRowpi4EpBxvzSAUqMCI1PEKCtZrSAnaPA+6iimYHiyZ2PROSpAnAPcJ1r1mkEiLQF0Lyq0w0IqKuIZvuN3m+hnvAA6pfQG/0npn/K76QiQopRuFZwMDGRyBoR5yQAg3O5s/UrlQSIuDc7EHjUbTt6rmWLsD8iIiA+jTRMg9f5KA+0IBGXSRRAETB9BIWIs1ApWotlfPrqD+A2HulA9HMo9oKe25r9Z7DNUlAAuxafx/05Sur8hZw8NjKSZP8ANs7j5cl1VWqHMRKRhgPmLAbK4KQA";

  // src/forge-art.js
  var HEROES = { haiku: haiku_default, sonnet: sonnet_default, opus: opus_default, gpt: gpt_default, other: other_default };
  var ART = { ...HEROES, drone: drone_default, props: props_default, skyline: skyline_default };
  var heroOf = (item) => Object.hasOwn(HEROES, item.model) ? item.model : "other";
  var auraOf = (item) => Math.max(0, Math.min(3, Math.floor(item.aura) || 0));
  var HEADS = {
    haiku: { r: 14, at: [[7, -40], [8, -39], [9, -35], [9, -39], [6, -33], [7, -38], [5, -33], [7, -29]] },
    sonnet: { r: 14, at: [[6, -44], [10, -41], [8, -41], [9, -40], [9, -41], [7, -38], [7, -35], [6, -44]] },
    opus: { r: 14, at: [[3, -47], [4, -47], [19, -46], [23, -45], [4, -47], [6, -47], [12, -47], [5, -47]] },
    gpt: { r: 23, at: [[8, -42], [6, -42], [8, -43], [10, -42], [10, -38], [8, -37], [6, -42], [7, -42]] },
    other: { r: 18, at: [[4, -43], [5, -43], [4, -43], [5, -43], [9, -43], [7, -42], [10, -40], [4, -43]] }
  };
  var loading = null;
  var loadForgeArt = () => loading || (loading = Promise.all(Object.entries(ART).map(([name, url]) => new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done([name, image]);
    image.onerror = () => fail(new Error("The « " + name + " » image could not load"));
    image.src = url;
  }))).then(Object.fromEntries).catch((error) => {
    loading = null;
    throw error;
  }));
  var board = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
  function rgbOf(colour) {
    const g = board(1, 1).getContext("2d");
    g.fillStyle = colour;
    g.fillRect(0, 0, 1, 1);
    const rgb = Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)), top = Math.max(...rgb, 1);
    return top < 150 ? rgb.map((v) => v * 150 / top + 12) : rgb;
  }
  var sheets = /* @__PURE__ */ new Map();
  function heroSheet(art, name, colour, scale) {
    const id = [name, colour, scale].join(" ");
    if (sheets.has(id)) return sheets.get(id);
    const image = art[name];
    let sheet = board(image.width, image.height), g = sheet.getContext("2d", { willReadFrequently: true });
    g.drawImage(image, 0, 0);
    const data = g.getImageData(0, 0, sheet.width, sheet.height), d = data.data, rgb = rgbOf(colour);
    for (let i = 0; i < d.length; i += 4) if (!d[i] && !d[i + 2] && d[i + 1]) {
      const t = d[i + 1] / 255;
      for (let j = 0; j < 3; j++) d[i + j] = t < 0.68 ? rgb[j] * t / 0.68 : rgb[j] + (255 - rgb[j]) * (t - 0.68) / 0.32 * 0.65;
    }
    g.putImageData(data, 0, 0);
    if (scale !== 1) {
      const w = Math.round(image.width / 8 * scale), h2 = Math.round(image.height * scale), small = board(w * 8, h2);
      g = small.getContext("2d", { willReadFrequently: true });
      g.imageSmoothingQuality = "high";
      for (let i = 0; i < 8; i++) g.drawImage(sheet, i * image.width / 8, 0, image.width / 8, image.height, i * w, 0, w, h2);
      sheet = small;
    }
    const value = { canvas: sheet, w: sheet.width / 8, h: sheet.height, auras: /* @__PURE__ */ new Map() };
    sheets.set(id, value);
    return value;
  }
  var FLAMES = [null, { up: 5, side: 1, colours: ["#ffd84a", "#fff1a8"] }, { up: 10, side: 2, colours: ["#ff7a18", "#ffd84a"] }, { up: 18, side: 4, colours: ["#ff2946", "#ff9a3d"] }];
  var AURA = { left: 8, top: 22 };
  function auraOfFrame(sheet, frame, level, flicker, low, build) {
    const id = frame * 100 + level * 10 + flicker;
    if (sheet.auras.has(id) || !build) return sheet.auras.get(id);
    const { side, colours } = FLAMES[level], up = FLAMES[level].up * (low ? 0.7 : 1), w = Math.ceil(sheet.w / 2), h2 = Math.ceil(sheet.h / 2), W = w + AURA.left * 2, H = h2 + AURA.top;
    const source = sheet.canvas.getContext("2d").getImageData(frame * sheet.w, 0, sheet.w, sheet.h).data, body = new Uint8Array(W * H), heat = new Float32Array(W * H);
    let seed = frame * 7919 + level * 104729 + flicker * 1299709 + 1;
    const rnd3 = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w; x++) if (source[(Math.min(sheet.h - 1, y * 2) * sheet.w + Math.min(sheet.w - 1, x * 2)) * 4 + 3] > 128) body[(y + AURA.top) * W + x + AURA.left] = 1;
    const lick = Array.from({ length: W }, (_, x) => 0.45 + rnd3() * 0.75 + (x % 5 === flicker ? 0.25 : 0)), patches = Array.from({ length: W * H }, () => rnd3() > 0.7);
    for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) {
      let near = 0;
      for (let s = -side; s <= side; s++) if (body[y * W + x + s]) near = Math.max(near, 1 - Math.abs(s) / (side + 1) * 0.55);
      if (level === 1 && !patches[(y >> 2) * W + (x + (y >> 3) >> 1)]) near = 0;
      const below = y < H - 1 ? Math.max(heat[(y + 1) * W + x], heat[(y + 1) * W + x + (rnd3() < 0.5 ? -1 : 1)] - 0.12) : 0;
      heat[y * W + x] = Math.max(near, below - (0.6 + rnd3() * 0.8) / (up * lick[x]));
    }
    const canvas = board(W, H), g = canvas.getContext("2d"), cells = g.createImageData(W, H), inks = colours.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
    heat.forEach((v, i) => {
      if (v > 0.12) {
        const ink = inks[v > 0.6 ? 1 : 0];
        for (let n = 0; n < 3; n++) cells.data[i * 4 + n] = ink[n];
        cells.data[i * 4 + 3] = 255;
      }
    });
    g.putImageData(cells, 0, 0);
    sheet.auras.set(id, canvas);
    return canvas;
  }

  // src/forge-decor.js
  var ZONES = { work: "#ff4fa3", ready: "#43d9ff", scheduled: "#7c80ff", mine: "#ffc53d", blocked: "#ff3b4e", exit: "#3ddc97" };
  var SKY = 30;
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var rnd = (i) => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;
  var WALLS = {
    ready: { cap: "#9fc6d8", edge: "#4e7488", side: "#2a4152" },
    scheduled: { cap: "#8d86c9", edge: "#565093", side: "#39346a" },
    mine: { cap: "#c98f4e", edge: "#7d4f28", side: "#4e2f1c" },
    blocked: { cap: "#f0ecf4", edge: "#8d2438", side: "#c8304a" }
  };
  var THICK = 6;
  function paintFace(R, kind, x, y, w, h2, lit) {
    const right = x + w, block = (a, b, c, d, fill, alpha) => {
      const from = Math.max(x, a), to = Math.min(right, a + c);
      if (to > from) R(from, b, to - from, d, fill, alpha);
    };
    if (kind === "ready") {
      R(x, y, w, h2, "#17293a");
      R(x, y, w, h2 - 2, "#43d9ff", 0.22);
      for (let a = x + 2; a < right; a += 14) {
        for (let i = 0; i < h2 - 3; i++) block(a + 8 - i * 0.6, y + i, 2, 1, "#c9f4ff", 0.4);
        block(a - 2, y, 1.5, h2, "#7fa9bd");
      }
      R(x, y + h2 - 2, w, 2, "#5d8397");
    } else if (kind === "scheduled") {
      R(x, y, w, h2, "#25214a");
      for (let row = 0; row * 4 < h2; row++) for (let a = x - (row % 2 ? 5 : 0); a < right; a += 10) block(a + 0.5, y + row * 4 + 0.5, 9, Math.min(3.5, h2 - row * 4 - 0.5), rnd(a * 3 + row * 17) > 0.75 ? "#5a53a0" : "#463f82");
    } else if (kind === "mine") {
      R(x, y, w, h2, "#5e3a20");
      for (let a = x + 1.5; a < right - 1; a += 11) {
        block(a, y + 1, 9.5, h2 - 3, lit ? "#ffdf92" : "#a08a63");
        block(a + 4.5, y + 1, 0.5, h2 - 3, "#7d4f28");
        block(a, y + 1 + Math.round((h2 - 3) / 2), 9.5, 0.5, "#7d4f28");
        if (lit) block(a + 2, y + 2, 5.5, h2 - 5, "#fff3cf", 0.5);
      }
    } else {
      const board2 = Math.min(8, h2 - 3), at = y + (h2 > 14 ? 4 : 1);
      for (let a = x + 5; a < right; a += 26) {
        block(a, y, 2.5, h2, "#7a7690");
        block(a - 1.5, y + h2 - 1.5, 5.5, 1.5, "#4c4862");
      }
      R(x, at, w, board2, "#ece8f1");
      for (let i = 0; i < board2; i++) for (let a = x - 14 + i; a < right; a += 12) block(a, at + i, 6, 1, "#e0334b");
      R(x, at + board2, w, 1, "#8d2438");
    }
  }
  function paintWall(R, { kind, flat, x, y, from, to, tall }, waiting) {
    const { cap, edge, side } = WALLS[kind], long = to - from, lit = kind === "mine" && waiting;
    if (long <= 0) return;
    if (flat) {
      R(from, y + tall, long, 3, "#07060f", 0.45);
      paintFace(R, kind, from, y + 3, long, tall - 3, lit);
      R(from, y, long, 3, cap);
      R(from, y + 2.5, long, 0.5, edge);
    } else {
      const left = x - THICK / 2, end = Math.min(9, long);
      R(left + THICK, from + 3, 3, long - 3, "#07060f", 0.4);
      R(left, from, THICK, long - end, cap);
      R(left + THICK - 1, from, 1, long - end, edge);
      R(left, from, 0.5, long - end, edge);
      for (let b = from + 4; b < to - end - 1; b += kind === "blocked" ? 6 : 10) R(left + 0.5, b, THICK - 1.5, kind === "blocked" ? 3 : 0.5, kind === "blocked" ? "#e0334b" : edge);
      R(left, to - end, THICK, end, side);
      R(left + 1, to - end + 1, THICK - 2, end - 2, lit ? "#ffdf92" : edge);
      R(left - 1, to, THICK + 2, 1.5, "#07060f", 0.45);
    }
  }
  function forgeDoor(R, { kind, flat, x, y, from, to, tall }, open) {
    const { cap, edge, side } = WALLS[kind], long = Math.round((to - from) * (1 - open)), lamp = ZONES[kind], post = (a, b, h2) => {
      R(a - 1, b - 1, 7, h2 + 2, "#0b0918");
      R(a, b, 5, h2, edge);
      R(a, b, 5, 4, lamp);
      R(a + 1, b + 1, 2, 1, "#ffffff");
    };
    if (flat) {
      if (long > 1) {
        R(from, y + 4, long, tall - 4, side);
        R(from, y + 4, long, 2, cap);
        R(from + 1, y + 8, long - 2, tall - 10, edge);
        if (long > 9) {
          R(from + 3, y + 9, long - 6, 4, lamp);
          R(from + long - 5, y + tall - 5, 2, 2, "#ffffff");
        }
      }
      post(from - 3, y - 3, tall + 2);
      post(to - 2, y - 3, tall + 2);
    } else {
      if (long > 1) {
        R(x - 1, from, 3, long, side);
        R(x - 1, from, 2, long, cap);
        for (let b = from + 4; b < from + long - 3; b += 6) R(x - 1, b, 2, 3, lamp);
      }
      post(x - 3, from - 8, 9);
      post(x - 3, to - 4, 9);
    }
  }
  function forgeDecor({ width: W, height: H, vertical, rooms, seats, walls, doors }, art, waiting) {
    const canvas = Object.assign(document.createElement("canvas"), { width: W * 2, height: H * 2 }), g = canvas.getContext("2d", { alpha: false });
    g.scale(2, 2);
    g.imageSmoothingEnabled = false;
    const R = (x, y, w, h2, fill, alpha = 1) => {
      g.globalAlpha = alpha;
      g.fillStyle = fill;
      g.fillRect(x, y, w, h2);
      g.globalAlpha = 1;
    };
    const dither = (x, y, w, h2, fill, alpha, level) => {
      if (w < 1 || h2 < 1) return;
      const c = Object.assign(document.createElement("canvas"), { width: w, height: h2 }), z = c.getContext("2d"), dots = z.createImageData(w, h2), rgba = [...[1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16)), alpha * 255];
      for (let j = 0; j < h2; j++) for (let i = 0; i < w; i++) if (BAYER[j % 4 * 4 + i % 4] / 16 < level(i / w, j / h2)) {
        const k = (j * w + i) * 4;
        for (let n = 0; n < 4; n++) dots.data[k + n] = rgba[n];
      }
      z.putImageData(dots, 0, 0);
      g.drawImage(c, x, y);
    };
    const prop = (n, x, y, shade = 0.42) => {
      const c = Object.assign(document.createElement("canvas"), { width: 108, height: 108 }), z = c.getContext("2d");
      z.drawImage(art.props, n * 108, 0, 108, 108, 0, 0, 108, 108);
      z.globalCompositeOperation = "source-atop";
      z.fillStyle = `rgba(12,10,28,${shade})`;
      z.fillRect(0, 0, 108, 108);
      g.drawImage(c, Math.round(x - 27), Math.round(y - 54), 54, 54);
    };
    R(0, 0, W, H, "#151229");
    for (let y = SKY, row = 0; y < H; y += 16, row++) for (let x = row % 2 ? -16 : 0; x < W; x += 32) {
      const k = rnd(x * 7 + y * 3);
      R(x, y, 32, 16, ["#17142c", "#19162f", "#151229"][k * 3 | 0]);
      R(x, y, 32, 0.5, "#25203f");
      R(x, y, 0.5, 16, "#25203f");
      if (k > 0.8) R(x + 6 + k * 10, y + 7, 9, 0.5, "#0e0c1e");
    }
    for (let i = 0; i < W / 46; i++) {
      const x = Math.round(rnd(i + 3) * W), w = 5 + rnd(i) * 12 | 0, y = SKY + rnd(i + 9) * (H - SKY) * 0.6 | 0;
      dither(x, y, w, Math.min(H - y, 34 + rnd(i + 5) * 50 | 0), ["#ff4fa3", "#43d9ff", "#7c5cff"][i % 3], 0.2, (u, v) => 0.55 * Math.sin(v * Math.PI));
    }
    g.save();
    g.beginPath();
    g.rect(0, 0, W, SKY - 3);
    g.clip();
    for (let x = 0, i = 0; x < W; x += 271, i++) {
      g.save();
      g.translate(i % 2 ? x + 271.5 : x, -11);
      g.scale(i % 2 ? -1 : 1, 1);
      g.drawImage(art.skyline, 0, 0, 271.5, 40);
      g.restore();
    }
    g.restore();
    R(0, SKY - 3, W, 4, "#2b2549");
    R(0, SKY - 3, W, 1, "#4a4074");
    R(0, SKY + 1, W, 1, "#0c0a1a");
    walls.slice().sort((a, b) => (a.flat ? a.y : a.to) - (b.flat ? b.y : b.to)).forEach((wall) => paintWall(R, wall, waiting));
    doors.forEach(({ flat, x, y, from, to, tall }) => flat ? R(from + 2, y + tall, to - from - 4, 3, "#4a4074", 0.9) : [-9, 4].forEach((a) => R(x + a, from + 3, 4, to - from - 6, "#4a4074", 0.9)));
    R(0, H - 2.5, W, 2.5, "#4a4074");
    R(0, H - 2.5, W, 0.5, "#8a7fc0");
    const e = rooms.exit;
    if (vertical) {
      for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) R(W / 2 + s * (5 - k) - 0.5, e.y + 12 + i * 5 + k, 1.5, 1.5, ZONES.exit, 0.4 + i * 0.25);
    } else {
      const y = rooms.hall.y + rooms.hall.h - 6;
      for (let x = rooms.hall.x + 10; x < e.x - 4; x += 12) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) R(x + k, y + s * (2 - k), 1, 1, ZONES.exit, 0.75);
      prop(4, e.x + e.w / 2, 86, 0.15);
      R(e.x + 10, 87, e.w - 20, 5, ZONES.exit, 0.8);
      dither(e.x + 6, 92, e.w - 12, 30, ZONES.exit, 0.5, (u, v) => 0.5 * (1 - v));
      prop(5, e.x + e.w / 2 - 4, H - 6, 0.2);
      const w = rooms.work;
      for (const [n, x, y2, free] of [[0, 62, 10, 230], [7, 112, 12, 280], [3, 168, 12, 330], [1, 240, 14, 400], [2, 270, 14, 430]]) if (w.w >= free) prop(n, w.x + w.w - x, SKY + y2);
    }
    for (const { x, y, scale } of seats) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px2 = x + a * 15 * scale, py = y + b * 5 * scale;
      R(px2 - (a > 0 ? 4 : 0), py, 4.5, 1, ZONES.work, 0.4);
      R(px2, py - (b > 0 ? 2 : 0), 1, 3, ZONES.work, 0.4);
    }
    return canvas;
  }

  // src/forge-stage.js
  var NO_PROJECT = "#a39cc4";
  var HALO = "#c9b2ff";
  var CYAN = "#6ff2ff";
  var INK = "#0b0918";
  var FIGHT = 3.6;
  var rnd2 = (i) => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;
  var HERO = (p) => p < 0.45 ? 0 : p < 0.58 ? 4 : p < 0.72 ? 5 : p < 0.82 ? 6 : p < 0.9 ? 7 : 0;
  var DRONE = (p, t) => p < 0.45 ? (t * 9 | 0) % 3 : p < 0.6 ? 3 : p < 0.66 ? 4 : p < 0.72 ? 5 : p < 0.8 ? 6 : p < 0.88 ? 7 : -1;
  function forgeStage(canvas, root) {
    const g = canvas.getContext("2d", { alpha: false }), actors = /* @__PURE__ */ new Map(), opened = /* @__PURE__ */ new Map();
    let art = null, layout = null, decor = null, decorKey = "", shut = [], picked = null, colours = /* @__PURE__ */ new Map(), previous = null, nodes = [], spare = 0, frame = 0, last = 0, seen = true;
    const R = (x, y, w, h2, fill) => {
      g.fillStyle = fill;
      g.fillRect(Math.round(x), Math.round(y), w, h2);
    };
    const ring = (x, y, rx, ry, fill, size = 1, from = 0, to = 1) => {
      const n = Math.ceil((rx + ry) * 3.2);
      for (let i = Math.floor(n * from); i < n * to; i++) {
        const a = i / n * Math.PI * 2;
        R(x + Math.cos(a) * rx - size / 2, y + Math.sin(a) * ry - size / 2, size, size, fill);
      }
    };
    const colourOf2 = (a) => a.project ? colours.get(a.project) || NO_PROJECT : NO_PROJECT;
    const fights = (a) => a.kind === "work" && !a.path.length && !a.vanish && !a.item.stale && a.item.activity !== "idle";
    const alphaOf = (a) => (picked != null && a.project !== picked ? 0.16 : 1) * (a.kind === "scheduled" && !a.path.length ? 0.5 : 1) * (1 - a.gone);
    function strike(a, p, to) {
      const { x, y, dir, scale: s } = a, at = (dx, dy) => [x + dir * dx * s, y + dy * s];
      if (a.hero === "haiku") {
        for (let i = 0; i < 3; i++) ring(x, y - 4 - i * 5 * s, (24 - i * 4) * s, (7 - i) * s, i ? CYAN : "#e9ffff", i ? 1 : 2, (p * 1.3 + i * 0.3) % 1, (p * 1.3 + i * 0.3) % 1 + 0.5);
      } else if (a.hero === "sonnet") {
        const [cx, cy] = at(8, -26);
        for (let i = 0; i < 46; i++) {
          const u = i / 46, b = -1.5 + u * 2.7;
          if (u > p * 1.6 || u < p * 1.6 - 0.95) continue;
          const thick = Math.sin(u * Math.PI) * 6 * s;
          for (let r = 0; r < thick + 1; r++) R(cx + dir * Math.cos(b) * (31 * s - r), cy + Math.sin(b) * (27 * s - r), 1.5, 1.5, r < 1 || r > thick - 1 ? "#38c8ff" : "#f2ffff");
        }
      } else if (a.hero === "opus") {
        const [hx, hy] = at(17, -36);
        for (let k = -1; k <= 1; k++) for (let i = 0; i < 16; i++) {
          const u = i / 15;
          if (u > p * 3) break;
          R(hx + (to.x - hx) * u, hy + (to.y - hy) * u + k * 5 * Math.sin(u * Math.PI), 2, k ? 1 : 2, k ? "#8f9dff" : "#eafcff");
        }
        if (p > 0.25) {
          ring(to.x, to.y, 12 * s, 12 * s, "#a878ff", 1.5);
          ring(to.x, to.y, (9 + p * 2) * s, (9 + p * 2) * s, "#6f4dff", 1);
        }
      } else if (a.hero === "gpt") {
        const [mx, my] = at(26, -46), n = p < 0.6 ? 9 - p * 6 : 0;
        for (let i = 0; i < n; i++) R(mx + dir * i * 1.4 - 1, my - (n - i) / 2.4, 2, Math.max(1, (n - i) / 1.2), i < 3 ? "#fff3c0" : i < 6 ? "#ffc53d" : "#ff7a18");
        for (let i = 0; i < 9; i++) {
          const u = i / 8;
          if (Math.abs(u - p * 1.8) < 0.3) R(mx + (to.x - mx) * u, my + (to.y - my) * u, 3, 1.5, "#ffd98a");
        }
      } else {
        const [cx, cy] = at(33, -30);
        for (let i = 0; i < 2; i++) {
          const q = p - i * 0.25;
          if (q > 0) ring(cx, cy, (4 + q * 13) * s, (5 + q * 17) * s, i ? "#8f9dff" : CYAN, i ? 1 : 2);
        }
      }
    }
    function screens(a, t, front) {
      for (let i = 0; i < 4; i++) {
        const b = t * 0.7 + a.phase * 6 + i * Math.PI / 2, near = Math.sin(b);
        if (near > 0 !== front) continue;
        const w = near > 0 ? 9 : 7, h2 = near > 0 ? 7 : 5, x = Math.round(a.x + Math.cos(b) * 25 * a.scale - w / 2), y = Math.round(a.y - 34 * a.scale + near * 8 - h2 / 2);
        R(x, y, w, h2, "#0d3550");
        R(x, y, w, 1, CYAN);
        R(x, y + h2 - 1, w, 1, "#2f9fc4");
        R(x, y, 1, h2, "#2f9fc4");
        R(x + w - 1, y, 1, h2, "#2f9fc4");
        R(x + 2, y + 2, w - 4 - (i + (t | 0)) % 3, 1, CYAN);
        if (h2 > 5) R(x + 2, y + 4, w - 5, 1, "#4cc4e6");
      }
    }
    function lightning(a, t) {
      const beat = Math.floor(t * 3 + a.phase * 9);
      for (let k = 0; k < 2; k++) {
        let x = a.x + (k ? 1 : -1) * (13 + rnd2(beat + k) * 6) * a.scale, y = a.y - 58 * a.scale;
        for (let i = 0; i < 6; i++) {
          const nx = x + (rnd2(beat * 3 + k * 7 + i) - 0.5) * 13, ny = y + 9 * a.scale;
          for (let j = 0; j <= 6; j++) R(x + (nx - x) * j / 6, y + (ny - y) * j / 6, 1, 2, i % 2 ? "#ffd9e2" : "#ffffff");
          x = nx;
          y = ny;
        }
      }
    }
    function halo(a, t, level, x, y, pose, flip) {
      const { r, at } = HEADS[a.hero], s = a.scale, to = [at[pose][0] * s * (flip ? -1 : 1), at[pose][1] * s], near = a.halo && !a.path.length ? 0.16 : 1;
      a.halo = to.map((v, i) => near === 1 ? v : a.halo[i] + (v - a.halo[i]) * near);
      const cx = x + a.halo[0], cy = y + a.halo[1], R0 = (r + [-1, 0, 2][level - 1]) * s, turn = t / 24 + a.phase;
      g.fillStyle = `rgba(140,100,255,${[0.12, 0.3, 0.6][level - 1]})`;
      g.beginPath();
      g.arc(cx, cy, R0, 0, 7);
      g.fill();
      if (level > 1) ring(cx, cy, R0, R0, INK, 4);
      if (level > 1) ring(cx, cy, R0, R0, HALO, 2);
      else for (let i = 0; i < 12; i++) {
        const b = (i / 12 + turn) * Math.PI * 2;
        const dx = cx + Math.cos(b) * R0, dy = cy + Math.sin(b) * R0;
        R(dx - 2, dy - 2, 4, 4, INK);
        R(dx - 1, dy - 1, 2, 2, (i + t / 1.5 | 0) % 12 < 4 ? "#f6f0ff" : HALO);
      }
      if (level === 3) for (let i = 0; i < 12; i++) {
        const b = (i / 12 + turn) * Math.PI * 2, long = i % 2 ? 2 : 5;
        for (let j = 0; j < long; j++) R(cx + Math.cos(b) * (R0 + 3 + j) - 1, cy + Math.sin(b) * (R0 + 3 + j) - 1, 2, 2, HALO);
      }
      if (level > 1) {
        const light2 = (t / 8 + a.phase) % 1;
        ring(cx, cy, R0, R0, "#f6f0ff", 2, light2, light2 + 0.09 * level);
      }
    }
    const sign = (a, fill, ink) => {
      const x = Math.round(a.x + 13 * a.scale), y = Math.round(a.y - 50 * a.scale) - 8;
      R(x - 1, y - 1, 14, 16, INK);
      R(x, y, 12, 14, fill);
      return (dx, dy, w, h2) => R(x + dx, y + dy, w, h2, ink);
    };
    function hero(a, t) {
      const here = !a.path.length, fighting = fights(a), p = fighting ? (t / FIGHT + a.phase) % 1 : 0, { dir, scale: s } = a, floats = a.hero === "opus";
      let pose = fighting ? HERO(p) : 0, flip = here ? dir < 0 : a.left, dx = 0;
      if (!here) pose = floats ? 2 + (t * 5 | 0) % 2 : 1 + (t * (a.run ? 13 : 9) | 0) % 3;
      else if (fighting && a.hero === "haiku" && p < 0.42) {
        dx = Math.sin(p / 0.42 * Math.PI * 2) * 5;
        pose = 1 + (t * 7 | 0) % 3;
        flip = Math.cos(p / 0.42 * Math.PI * 2) * dir < 0;
      }
      const grey = a.kind === "blocked" && here, x = Math.round(a.x + dx), lift = floats ? Math.round(4 + Math.sin(t * 1.7 + a.phase * 9) * 2) : here && !fighting && a.kind !== "blocked" && Math.sin(t * 2.4 + a.phase * 20) > 0.3 ? 0.5 : 0, y = Math.round(a.y) + 1 - lift;
      const sheet = heroSheet(art, a.hero, grey ? "#7d7a90" : colourOf2(a), s), level = a.kind === "scheduled" || grey ? 0 : auraOf(a.item);
      g.save();
      g.globalAlpha = alphaOf(a);
      g.fillStyle = "rgba(4,3,12,.6)";
      g.beginPath();
      g.ellipse(x, a.y, 15 * s, 4.5 * s, 0, 0, 7);
      g.fill();
      ring(x, a.y, 16 * s, 5 * s, colourOf2(a), 1.5);
      if (floats && fighting) screens(a, t, false);
      g.save();
      g.translate(x, y);
      if (flip) g.scale(-1, 1);
      if (a.burns !== sheet) {
        a.burns = sheet;
        a.flames = null;
      }
      if (level) {
        const began = performance.now(), flames = auraOfFrame(sheet, pose, level, (t * 7 + a.phase * 5 | 0) % 3, !a.under, spare > 0 || !a.flames);
        spare -= performance.now() - began;
        if (flames) a.flames = flames;
        if (a.flames) g.drawImage(a.flames, -sheet.w / 4 - AURA.left, -sheet.h / 2 - AURA.top);
      }
      if (a.item.thinking && !a.vanish) {
        g.restore();
        halo(a, t, a.item.thinking, x, y, pose, flip);
        g.save();
        g.translate(x, y);
        if (flip) g.scale(-1, 1);
      } else a.halo = null;
      if (grey) g.filter = "brightness(.78) saturate(.4)";
      g.drawImage(sheet.canvas, pose * sheet.w, 0, sheet.w, sheet.h, -sheet.w / 4, -sheet.h / 2, sheet.w / 2, sheet.h / 2);
      g.restore();
      if (level === 3) lightning(a, t);
      if (level) for (let i = 0; i < level * 2; i++) {
        const u = (t * 0.5 + rnd2(i + a.phase * 50)) % 1;
        R(x + (rnd2(i * 3 + a.phase * 9) - 0.5) * 38 * s, y - 12 - u * (34 + level * 9) * s, 1, u < 0.5 ? 2 : 1, level === 3 ? "#ff7a8a" : "#ffd84a");
      }
      if (floats && fighting) screens(a, t, true);
      if (a.run) {
        const bx = x + (flip ? -15 : 7), by = y - 22 * s;
        R(bx - 1, by - 1, 11, 10, INK);
        R(bx, by, 9, 8, "#ffd98a");
        R(bx + 4, by, 1.5, 8, "#3ddc97");
        R(bx, by, 9, 1, "#fff6da");
      }
      if (fighting) fight(a, t, p);
      if (here && !a.vanish) state(a, t, y);
      g.restore();
    }
    function fight(a, t, p) {
      const { x, y, dir, scale: s } = a, high = a.hero === "gpt" ? 45 : a.hero === "opus" ? 38 : 31, q = p > 0.92 ? p - 1 : p, enter = Math.min(1, (q + 0.08) / 0.16);
      const to = { x: x + dir * (37 - (p > 0.45 && p < 0.6 ? (p - 0.45) * 30 : 0)) * s, y: y - high * s - (1 - enter) * 34 + (p < 0.6 || p > 0.9 ? Math.sin(t * 3.1 + a.phase * 20) * 2 : (p - 0.6) * 24) }, shape = p > 0.92 ? (t * 9 | 0) % 3 : DRONE(p, t);
      if (shape >= 0) {
        g.save();
        g.globalAlpha *= shape === 7 ? 0.6 : Math.max(0.15, enter);
        g.translate(Math.round(to.x), Math.round(to.y));
        if (dir < 0) g.scale(-1, 1);
        g.drawImage(art.drone, shape * 72, 0, 72, 60, -18 * s, -15 * s, 36 * s, 30 * s);
        g.restore();
      }
      if (p >= 0.57 && p < 0.73) strike(a, (p - 0.57) / 0.16, to);
    }
    function state(a, t, y) {
      if (a.kind === "mine" || a.kind === "work" && a.item.stale) {
        const jump = a.kind === "mine" ? Math.max(0, Math.sin(t * 3 + a.phase * 9)) * 3 : 0;
        g.save();
        g.translate(0, -Math.round(jump));
        const ink = sign(a, "#ffc53d", INK);
        if (a.kind === "mine") {
          ink(5, 2, 2, 6);
          ink(5, 10, 2, 2);
        } else {
          ink(3, 2, 6, 2);
          ink(7, 4, 2, 3);
          ink(5, 7, 2, 2);
          ink(5, 10, 2, 2);
        }
        g.restore();
      } else if (a.kind === "blocked") {
        const w = 17 * a.scale;
        for (let i = 0; i < 4; i++) {
          const x2 = a.x - w + i * w * 2 / 3;
          R(x2, a.y - 44 * a.scale, 1.5, 46 * a.scale, (t * 1.5 + i | 0) % 4 ? "#ff3b4e" : "#ff8a96");
        }
        R(a.x - w - 2, a.y - 45 * a.scale, w * 2 + 5, 2, "#8d1f35");
        R(a.x - w - 2, a.y + 2, w * 2 + 5, 2, "#8d1f35");
        const x = Math.round(a.x + 15 * a.scale), sy = Math.round(a.y - 47 * a.scale);
        for (let j = -7; j <= 7; j++) {
          const w2 = Math.round(Math.sqrt(52 - j * j));
          if (w2) R(x - w2, sy + j, w2 * 2, 1, "#ff3b4e");
        }
        R(x - 4, sy - 1, 8, 3, "#fff");
      } else if (a.kind === "scheduled") for (let i = 0; i < 2; i++) {
        const u = (t * 0.28 + a.phase * 3 + i * 0.5) % 1, x = Math.round(a.x + 11 + u * 6), zy = Math.round(y - 38 * a.scale - u * 12);
        g.globalAlpha = Math.sin(u * Math.PI) * 0.95;
        for (const [dx, dy, w] of [[0, 0, 5], [3, 1, 1], [2, 2, 1], [1, 3, 1], [0, 4, 5]]) R(x + dx, zy + dy, w, 1, "#c9ccff");
      }
    }
    function draw(t) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(decor, 0, 0);
      g.scale(2, 2);
      g.imageSmoothingEnabled = false;
      const { width: W, height: H } = layout;
      spare = 6;
      for (let i = 0; i < Math.min(40, W / 16); i++) {
        const u = (t * (0.9 + rnd2(i) * 0.5) + rnd2(i + 7)) % 1;
        g.fillStyle = "rgba(160,190,255,.15)";
        g.fillRect(rnd2(i + 20) * W - u * 14, u * H, 0.5, 7);
      }
      layout.doors.filter((d) => d.kind).forEach((d) => {
        const near = Array.from(actors.values()).some((a) => a.path.length && [d.pa, d.pb].some((p) => Math.hypot(p.x - a.x, p.y - a.y) < 30)), key = d.a + d.b, open = Math.max(0, Math.min(1, (opened.get(key) || 0) + (near ? 0.2 : -0.1)));
        opened.set(key, open);
        forgeDoor(R, d, open);
      });
      shut.forEach(({ x, y, scale: s }) => {
        g.globalAlpha = 0.75;
        g.drawImage(art.props, 6 * 108, 0, 108, 108, Math.round(x - 21 * s), Math.round(y + 5 - 42 * s), 42 * s, 42 * s);
        g.globalAlpha = 1;
      });
      Array.from(actors.values()).sort((a, b) => a.y - b.y || a.x - b.x).forEach((a) => hero(a, t));
    }
    const length = (from, path) => path.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? path[i - 1] : from).x, p.y - (i ? path[i - 1] : from).y), 0);
    function send(a, path, run2) {
      a.path = path;
      a.run = !!run2;
      a.speed = Math.max(run2 ? 150 : 90, length(a, path) / 5);
    }
    function update(house, next, closed, pick, palette) {
      const resized = !layout || layout.width !== next.width || layout.height !== next.height, moves = new Map((previous ? houseMoves(previous, house) : []).map((m) => [m.key, m]));
      const still = !previous || resized;
      previous = house;
      layout = next;
      shut = closed;
      picked = pick;
      colours = palette;
      if (resized) {
        canvas.width = next.width * 2;
        canvas.height = next.height * 2;
      }
      const key = [next.width, next.height, next.seats.length, next.vertical, house.mine.length > 0].join(" ");
      if (key !== decorKey) {
        decorKey = key;
        decor = null;
      }
      layout.placed.forEach((to, key2) => {
        let a = actors.get(key2);
        if (!a) {
          a = { key: key2, phase: forgeHash(key2) % 997 / 997, ...layout.doors[0].pa, room: "outside", gone: 0, path: [], home: null };
          actors.set(key2, a);
        }
        const moved = !a.home || a.home.x !== to.x || a.home.y !== to.y || a.vanish;
        Object.assign(a, { item: to.item, kind: to.kind, dir: to.dir, scale: to.scale, under: to.under, hero: heroOf(to.item), project: forgeProject(to.item), home: { x: to.x, y: to.y }, vanish: false });
        if (still) Object.assign(a, { x: to.x, y: to.y, path: [], run: false, room: a.kind, gone: 0 });
        else if (moved) send(a, [...forgeWay(layout.doors, a.room, a.kind), a.home]);
      });
      actors.forEach((a, key2) => {
        if (layout.placed.has(key2) || a.vanish) return;
        if (still) return void actors.delete(key2);
        a.vanish = true;
        const to = moves.get(key2)?.to, chip = layout.chips.find((c) => c.items.some((item) => houseKey(item) === key2));
        send(a, chip ? [...forgeWay(layout.doors, a.room, chip.kind), { x: chip.x, y: chip.y + 18 }] : to === "away" ? forgeWay(layout.doors, a.room, "outside") : [...forgeWay(layout.doors, a.room, "exit"), layout.out], to === "delivered");
      });
      nodes = Array.from(root.querySelectorAll(".forge-bot, .forge-logo"));
      follow();
    }
    function step(dt) {
      actors.forEach((a, key) => {
        let left = a.speed * dt;
        while (a.path.length && left > 0) {
          const p = a.path[0], d = Math.hypot(p.x - a.x, p.y - a.y);
          if (Math.abs(p.x - a.x) > 0.5) a.left = p.x < a.x;
          if (d <= left) {
            a.x = p.x;
            a.y = p.y;
            left -= d;
            a.path.shift();
            if (p.room) a.room = p.room;
          } else {
            a.x += (p.x - a.x) * left / d;
            a.y += (p.y - a.y) * left / d;
            left = 0;
          }
        }
        a.gone = Math.max(0, Math.min(1, a.gone + (a.vanish && a.room === "exit" && !a.path.length ? dt : -dt) * 5));
        if (!a.path.length && a.vanish && (a.room !== "exit" || a.gone === 1)) actors.delete(key);
      });
    }
    function follow() {
      let leaving = 0, walking = 0;
      actors.forEach((a) => {
        if (a.vanish) leaving++;
        else if (a.path.length) walking++;
      });
      nodes.forEach((el) => {
        const a = actors.get(el.dataset.key);
        if (!a) return;
        const plate = el.classList.contains("forge-logo"), x = plate && !a.under ? a.x - a.dir * 15 : a.x, left = (x * layout.z).toFixed(1) + "px", top = ((a.y + (plate ? a.under ? 7 : 5 : 3)) * layout.z).toFixed(1) + "px";
        if (el.style.left !== left) el.style.left = left;
        if (el.style.top !== top) el.style.top = top;
        if (plate && el.hasAttribute("data-walks") !== a.path.length > 0) el.toggleAttribute("data-walks");
      });
      if (root.dataset.leaving !== String(leaving)) root.dataset.leaving = leaving;
      if (root.dataset.walking !== String(walking)) root.dataset.walking = walking;
    }
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const dt = now - last;
      if (dt < 33 || !layout) return;
      last = now;
      step(Math.min(dt, 100) / 1e3);
      follow();
      if (!art) return;
      decor ||= forgeDecor(layout, art, previous.mine.length > 0);
      draw(now / 1e3);
    };
    const run = () => {
      const on = seen && !document.hidden;
      if (on && !frame) {
        last = performance.now() - 34;
        frame = requestAnimationFrame(tick);
      }
      if (!on && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const watch = new IntersectionObserver((list) => {
      seen = list[list.length - 1].isIntersecting;
      run();
    });
    watch.observe(canvas);
    document.addEventListener("visibilitychange", run);
    run();
    return {
      update,
      art: (images) => {
        art = images;
      },
      stop: () => {
        cancelAnimationFrame(frame);
        frame = 0;
        seen = false;
        watch.disconnect();
        document.removeEventListener("visibilitychange", run);
      }
    };
  }

  // src/forge.js
  var KINDS = ["work", "ready", "mine", "blocked", "scheduled"];
  var swatch = (kind) => h("i", { className: "forge-swatch", style: { background: ZONES[kind] }, "aria-hidden": true });
  function Forge(props) {
    const { house, desks, t, card, big, onMore, onError } = props;
    const root = useRef(null), stage = useRef(null), canvas = useRef(null), engine = useRef(null), [size, setSize] = useState(null), [picked, setPicked] = useState(null), [failed, setFailed] = useState(false);
    const layout = forgeLayout(house, desks, { width: size?.width || 800, big, tall: size?.tall }), { z, rooms } = layout, placed = Array.from(layout.placed.values());
    const projects = /* @__PURE__ */ new Map();
    KINDS.forEach((kind) => house[kind].forEach((item) => {
      const key = forgeProject(item);
      if (!key) return;
      if (!projects.has(key)) projects.set(key, { key, name: item.project, colour: item.colour, work: 0, ready: 0, mine: 0, blocked: 0, scheduled: 0 });
      projects.get(key)[kind]++;
    }));
    const colours = new Map(forgeColour(Array.from(projects.keys()))), pick = projects.has(picked) ? picked : null;
    projects.forEach((p) => {
      if (p.colour) colours.set(p.key, p.colour);
    });
    const seatOf = (item) => (layout.placed.get(houseKey(item)) || {}).seat, closing = closingCards(house.work, seatOf, desks.open), taken = new Set(house.work.map(seatOf));
    const shut = layout.seats.filter((_, i) => desks.open != null && i >= desks.open && !taken.has(i));
    useEffect(() => {
      if (failed) return;
      const el = root.current, fit = () => setSize((old) => {
        const width = el.clientWidth, tall = Math.max(0, window.innerHeight - 130);
        return old && old.width === width && (!big || old.tall === tall) ? old : { width, tall };
      });
      fit();
      const watch = new ResizeObserver(fit);
      watch.observe(el);
      return () => watch.disconnect();
    }, [failed, big]);
    useEffect(() => {
      if (failed) return;
      let alive = true;
      const scene = forgeStage(canvas.current, stage.current);
      engine.current = scene;
      loadForgeArt().then((images) => {
        if (alive) scene.art(images);
      }, (error) => {
        if (alive) {
          setFailed(true);
          if (onError) onError(error);
        }
      });
      return () => {
        alive = false;
        engine.current = null;
        scene.stop();
      };
    }, [failed]);
    useEffect(() => {
      if (engine.current && size) engine.current.update(house, layout, shut, pick, colours);
    });
    if (failed) return h(Fragment, null, h("p", { className: "house-note", role: "alert" }, t("failed"), " ", h("button", { type: "button", className: "house-retry", onClick: () => setFailed(false) }, t("retry"))), h(Queue, props));
    const total = (kind) => kind === "work" ? workLabel(t, house.work.length, desks) : t(kind, { count: house[kind].length });
    const counts = (p) => ["work", "ready", "mine"].map((kind) => [kind, t(kind, { count: p[kind] })]), projectLabel = (p) => [p.name, ...counts(p).map((c) => c[1])].filter(Boolean).join(", ");
    const at = (x, y) => ({ left: x * z, top: y * z }), seen = /* @__PURE__ */ new Set(), selected = projects.get(pick), down = layout.vertical;
    const clear = () => {
      const first = Array.from(stage.current.querySelectorAll(".forge-logo")).find((el) => el.tabIndex === 0 && el.getAttribute("aria-pressed") === "true");
      setPicked(null);
      if (first) first.focus();
    };
    return h(
      "div",
      { ref: root, className: "forge" + (big ? " big" : "") + (z > 1 ? " twice" : "") + (layout.vertical ? " slim" : "") },
      h(
        "div",
        { ref: stage, className: "forge-stage", style: { width: layout.width * z, height: layout.height * z } },
        h("canvas", { ref: canvas, "aria-hidden": true }),
        ...KINDS.map((kind) => h(
          "span",
          { key: kind, className: "forge-label label-" + kind + (kind === "mine" && house.mine.length ? " calls" : ""), style: { ...at(rooms[kind].x + (layout.vertical ? 3 : 5), rooms[kind].y + (kind === "work" || rooms[kind].y ? 5 : 4)), maxWidth: rooms[kind].w * z - (layout.vertical ? 5 : 10) } },
          swatch(kind),
          h("span", null, total(kind)),
          kind === "scheduled" && house.more > 0 && h("b", { title: t("later", { count: house.more }) }, "+" + house.more)
        )),
        h("span", { key: "exit", className: "forge-label label-exit", style: down ? at(5, rooms.exit.y + 9) : at(rooms.exit.x + 4, 4) }, t("exit"), h("b", { "aria-hidden": true }, down ? "↓" : "→")),
        ...shut.map(({ x, y }, i) => h("i", { key: "off" + i, className: "forge-off", "aria-hidden": true, style: at(x, y) })),
        ...placed.map(({ key, item, kind, w, h: tall }) => {
          const [tag, attrs] = card(item, kind, closing.has(key));
          return h(tag, { key, ...attrs, className: "forge-bot is-" + kind + (closing.has(key) ? " closes" : ""), "data-key": key, "data-hero": heroOf(item), "data-aura": auraOf(item), style: { width: w * z, height: tall * z } });
        }),
        h("div", { key: "logos", className: "forge-logos", role: "group", "aria-label": t("projects") }, ...placed.filter(({ item }) => forgeProject(item)).map(({ key, item, name, under }) => {
          const project = forgeProject(item), p = projects.get(project), first = !seen.has(project), label = projectLabel(p);
          seen.add(project);
          return h(
            "button",
            { key, type: "button", className: "forge-logo" + (under ? "" : " beside") + (pick != null && pick !== project ? " off" : ""), "data-key": key, style: { borderColor: colours.get(project), maxWidth: name && p.name ? name : void 0 }, tabIndex: first ? 0 : -1, "aria-pressed": pick === project, title: label, "aria-label": label, onClick: () => setPicked(pick === project ? null : project) },
            (item.logo || !(name && p.name)) && h(ProjectLogo, { item }),
            name > 0 && p.name && h("span", { className: "forge-name" }, p.name)
          );
        })),
        ...layout.chips.map((chip) => h(onMore ? "button" : "span", { key: "more" + chip.kind, ...moreProps(t, chip.items.length, onMore), className: "forge-more more-" + chip.kind, style: at(chip.x, chip.y) }, "+" + chip.items.length)),
        selected && h("div", { key: "status", className: "forge-status" + (down ? " down" : ""), role: "status", style: down ? void 0 : { right: (layout.width - rooms.mine.x) * z + 2 } }, h("span", { className: "forge-status-text" }, projectLabel(selected)), h(
          "button",
          { type: "button", className: "forge-picked", title: t("allProjects"), "aria-label": t("allProjects"), onClick: clear },
          h("b", null, selected.name),
          ...counts(selected).map(([kind, label]) => h("span", { key: kind, title: label }, swatch(kind), selected[kind])),
          h("svg", { className: "ico", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, h("path", { d: "M18 6 6 18M6 6l12 12" }))
        ))
      )
    );
  }

  // src/workshop-layout.js
  var BOT = { w: 30, h: 23, left: 14, foot: 22 };
  var SIDES2 = ["ready", "scheduled", "mine", "blocked"];
  var TITLE = 15;
  var BELT = 16;
  var NEXT = 55;
  var STATION = 34;
  function workshopLayout({ width, max, counts = {}, big = false, tall = 0 }) {
    const W = Math.max(300, Math.round(width)), total = Math.max(1, max), queue = houseLayout({ width: W, max: total, counts, big, tall });
    const vertical = queue.vertical, title = big ? 26 : TITLE, near = big ? 72 : NEXT, side = 2;
    const count = (kind) => counts[kind] || 0, per = (w) => Math.max(1, Math.floor((w - 2) / near)), line = BOT.h * side + (big ? 18 : 0);
    const needs = (kind, w) => title + Math.ceil(Math.max(1, count(kind)) / per(w)) * line + 4;
    const nameOf = (scale2) => scale2 < 1.5 ? 0 : big ? 32 : vertical ? 11 : 13;
    const fit = (w, room, stations) => {
      for (const scale2 of big ? [6, 5, 4, 3, 2] : [3, 2, 1.5, 1]) {
        const rowH2 = BOT.h * scale2 + nameOf(scale2), most = Math.max(1, Math.floor((w - 8) / (STATION * scale2)));
        const rows2 = Math.ceil(stations / most), last = scale2 === (big ? 2 : 1);
        if (rows2 * rowH2 <= room || last) {
          const lines = big || !last ? rows2 : Math.min(rows2, Math.max(1, Math.floor(room / rowH2)));
          return { scale: scale2, rows: lines, cols: Math.ceil(stations / lines), rowH: rowH2 };
        }
      }
    };
    let H, rooms, grid, belt = null, bands;
    if (vertical) {
      const half = Math.round(W / 2), out = big ? 72 : 56, low = Math.round((W - out) / 2);
      const top = big ? Math.max(needs("ready", half), needs("scheduled", half)) : 65, down = big ? Math.max(needs("mine", low), needs("blocked", low)) : 64;
      const room = Math.max(0, queue.height - top - down - title - (big ? 6 : 0));
      grid = fit(W, room, total);
      const oH = title + grid.rows * grid.rowH + (big ? 6 : 0);
      H = top + oH + down;
      rooms = {
        ready: { x: 0, y: 0, w: half, h: top },
        scheduled: { x: half, y: 0, w: W - half, h: top },
        office: { x: 0, y: top, w: W, h: oH },
        mine: { x: 0, y: top + oH, w: low, h: down },
        blocked: { x: low, y: top + oH, w: low, h: down },
        exit: { x: low * 2, y: top + oH, w: W - low * 2, h: down }
      };
      bands = [{ y: top + title, h: oH - title }];
    } else {
      const clamp = (v, low2, high2) => Math.round(Math.max(low2, Math.min(high2, v)));
      const yard = big ? clamp(W * 0.19, 110, 310) : clamp(W * 0.137, 118, 180), wait = big ? clamp(W * 0.19, 110, 310) : clamp(W * 0.157, 140, 196), out = big ? 90 : clamp(W * 0.065, 60, 80);
      const oW = W - yard - wait - out, half = Math.ceil(total / 2);
      const high = (queue.height - BELT) / 2, room = Math.max(0, high - title - (big ? 6 : 0));
      grid = fit(oW, room, half);
      const h2 = Math.floor(big ? Math.max(high, title + grid.rows * grid.rowH + 6, needs("ready", yard), needs("scheduled", yard), needs("mine", wait), needs("blocked", wait)) : high), low = h2 + BELT;
      H = h2 * 2 + BELT;
      belt = { y: h2, h: BELT };
      rooms = { ready: { x: 0, y: 0, w: yard, h: h2 }, scheduled: { x: 0, y: low, w: yard, h: h2 }, office: { x: yard, y: 0, w: oW, h: H }, mine: { x: W - out - wait, y: 0, w: wait, h: h2 }, blocked: { x: W - out - wait, y: low, w: wait, h: h2 }, exit: { x: W - out, y: 0, w: out, h: H } };
      bands = [{ y: title, h: h2 - title }, { y: low + title, h: h2 - title }];
    }
    const place = (x, foot, scale2) => ({ x: Math.round(x), y: Math.round(foot) - (BOT.foot - BOT.h / 2) * scale2, foot: Math.round(foot) });
    const { scale, rows, cols, rowH } = grid, cell = (rooms.office.w - 8) / cols, pitch = bands[0].h / rows, wide = Math.min(cell / scale - 1, 46);
    const screenW = Math.max(Math.min(9, wide - 14), Math.min(14, wide - 28)), above = (pitch - nameOf(scale)) / scale - 1, screenH = Math.max(6, Math.min(9, Math.floor((above - 8) / 3))), base = Math.max(4, Math.min(9, Math.floor(above - screenH * 3 - 1)));
    const desks = Array.from({ length: total }, (_, i) => {
      const band = bands[i % bands.length], n = Math.floor(i / bands.length), row = Math.floor(n / cols), left = rooms.office.x + 4 + cell * (n % cols), mid = left + cell / 2;
      const foot = Math.round(band.y + pitch * (row + 1) - nameOf(scale) - scale), x0 = Math.round(mid - wide * scale / 2);
      return { ...place(x0 + 15 * scale, foot, scale), left: x0, mid: Math.round(mid), name: foot + scale };
    });
    const places = {};
    for (const kind of SIDES2) {
      const r = rooms[kind], n = count(kind), cols2 = per(r.w), lines = big ? Math.max(1, Math.ceil(n / cols2)) : Math.max(1, Math.floor((r.h - title - 2) / line)), cap = cols2 * lines, step = (r.w - 2) / cols2;
      places[kind] = { size: BOT.w * side, cap, shown: n <= cap ? n : cap - 1, at: (i) => {
        const col = i % cols2, row = Math.floor(i / cols2), x = kind === "ready" ? r.x + r.w - step * (col + 0.5) : r.x + step * (col + 0.5);
        return place(x, big ? r.y + title + line * (row + 1) - 20 : r.y + r.h - 4 - line * row, side);
      } };
    }
    const along = belt && belt.y + BELT - 3 - (BOT.foot - BOT.h / 2) * 2, gate = rooms.exit.y + rooms.exit.h - 30;
    return {
      width: W,
      height: H,
      vertical,
      rooms,
      belt,
      desks,
      scale,
      cell,
      rowH: pitch,
      wide,
      named: nameOf(scale) > 0,
      screen: { w: screenW, h: screenH, base },
      side,
      places,
      spot: (kind, i) => kind === "work" ? desks[i] : places[kind].at(i),
      toHall: (p) => belt ? [{ x: p.x, y: p.y }, { x: p.x, y: along }] : [{ x: p.x, y: p.y }],
      outside: belt ? { before: [{ x: -50, y: along }], after: [{ x: W + 50, y: along }] } : { before: [{ x: -50, y: 38 }], after: [{ x: W - 20, y: gate }, { x: W + 50, y: gate }] }
    };
  }

  // src/workshop-art.js
  var BAYER2 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function part(draw, outline = true) {
    const cells = /* @__PURE__ */ new Map(), key = (x, y) => (y + 40) * 100 + x + 50;
    const r = (x, y, w, ht, tone) => {
      for (let j = 0; j < ht; j++) for (let i = 0; i < w; i++) cells.set(key(x + i, y + j), tone);
    };
    const line = (x0, y0, x1, y1, tone) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) r(Math.round(x0 + (x1 - x0) * i / n) - 1, Math.round(y0 + (y1 - y0) * i / n) - 1, 2, 2, tone);
    };
    const plate = (x, y, w, ht) => {
      r(x, y, w, ht, "c");
      r(x, y, w, 1, "l");
      for (let j = 1; j < ht; j++) for (let i = 0; i < w; i++) if ((i / w * 0.6 + j / ht * 0.6) * 0.82 - 0.12 > (BAYER2[(j & 3) * 4 + (i & 3)] + 0.5) / 16) r(x + i, y + j, 1, 1, "d");
    };
    draw({ r, line, plate });
    const tones = /* @__PURE__ */ new Map(), add = (tone, x, y) => {
      if (!tones.has(tone)) tones.set(tone, /* @__PURE__ */ new Map());
      const rows = tones.get(tone);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push(x);
    };
    if (outline) {
      const edge = /* @__PURE__ */ new Set();
      cells.forEach((_, k) => [1, -1, 100, -100].forEach((d) => {
        if (!cells.has(k + d)) edge.add(k + d);
      }));
      edge.forEach((k) => add("ink", k % 100 - 50, Math.floor(k / 100) - 40));
    }
    cells.forEach((tone, k) => add(tone, k % 100 - 50, Math.floor(k / 100) - 40));
    return Array.from(tones, ([tone, rows]) => {
      let d = "";
      rows.forEach((xs, y) => {
        xs.sort((a, b) => a - b);
        for (let i = 0, from = 0; i < xs.length; i++) if (xs[i + 1] !== xs[i] + 1) {
          d += `M${xs[from]} ${y}h${i - from + 1}v1h-${i - from + 1}z`;
          from = i + 1;
        }
      });
      return h("path", { key: tone, d, fill: `var(--${tone})` });
    });
  }
  var head = (x, y, w, ht, vx, vy, vw) => ({ r }) => {
    r(x, y, w, ht, "s");
    r(vx, vy, vw, 3, "ink");
  };
  var eyes = (x, y, w) => ["w-eyes", part(({ r }) => {
    r(x + 1, y + 1, 2, 1, "eye");
    r(x + w - 3, y + 1, 2, 1, "eye");
  }, false)];
  var arm = (x, y) => [["w-hand", part(({ r, line }) => {
    line(x, y, x + 1, y + 5, "a");
    r(x, y + 5, 3, 2, "s");
  })], ["w-call", part(({ r, line }) => {
    line(x, y, x + 1, y - 4, "a");
    r(x, y - 7, 3, 3, "s");
  })]];
  var HALO2 = { rx: 9, ry: 7 };
  function haloOf([cx, cy], level) {
    const inside = (x, y, more) => Math.hypot((x + 0.5 - cx) / (HALO2.rx + more), (y + 0.5 - cy) / (HALO2.ry + more)) < 1, groups = ["", "", "", ""], cell = (x, y) => `M${x} ${y}h1v1h-1z`;
    let disc = "";
    for (let y = cy - 10; y < cy + 10; y++) for (let x = Math.floor(cx) - 13; x < cx + 13; x++) {
      const edge = (more) => inside(x, y, more) && !(inside(x - 1, y, more) && inside(x + 1, y, more) && inside(x, y - 1, more) && inside(x, y + 1, more)), turn = (Math.atan2(y + 0.5 - cy, x + 0.5 - cx) / Math.PI / 2 + 1) % 1;
      if (inside(x, y, 0)) disc += cell(x, y);
      if (edge(0) && (level > 1 || Math.floor(turn * 24) % 2) || level > 2 && edge(2) && Math.floor(turn * 24) % 2) groups[Math.floor(turn * 4)] += cell(x, y);
    }
    return h("g", { className: "w-halo", "data-level": level }, h("path", { d: disc, className: "w-glow" }), ...groups.map((d, i) => h("g", { key: i, style: { animationDelay: i * 1.5 - 6 + "s" } }, h("path", { d }))));
  }
  var ROBOTS = {
    haiku: () => ({ tile: [-5, -14], head: [0.5, -17], float: true, parts: [
      ["", part(({ r, plate }) => {
        [-9, 9].forEach((x) => r(x - 1, -17, 3, 3, "iron"));
        r(-9, -14, 19, 2, "iron");
        r(-4, -19, 9, 4, "s");
        r(-4, -19, 9, 3, "ink");
        plate(-6, -15, 12, 12);
        r(-5, -3, 2, 2, "iron");
        r(3, -3, 2, 2, "iron");
      })],
      ["w-blade", part(({ r }) => [-9, 9].forEach((x) => r(x - 3, -18, 7, 1, "s")))],
      ["w-blade w-turned", part(({ r }) => [-9, 9].forEach((x) => r(x - 1, -18, 3, 1, "s")))],
      eyes(-4, -19, 9)
    ] }),
    sonnet: () => ({ tile: [-5, -14], head: [0, -17], parts: [
      ["w-leg", part(({ r }) => r(-5, -3, 3, 3, "iron"))],
      ["w-leg w-other", part(({ r }) => r(2, -3, 3, 3, "iron"))],
      ["", part(({ r, plate }) => {
        r(-8, -14, 2, 7, "a");
        r(-9, -8, 3, 2, "s");
        plate(-6, -15, 12, 12);
      })],
      ["w-head", [...part((draw) => {
        head(-5, -20, 10, 5, -4, -19, 8)(draw);
        draw.r(3, -21, 1, 1, "a");
      }), h("g", { key: "eyes", className: "w-eyes" }, eyes(-4, -19, 8)[1])]],
      ...arm(7, -13)
    ] }),
    opus: () => ({ tile: [-5, -15], head: [0, -18], parts: [
      ["", part(({ r, plate }) => {
        r(-11, -4, 22, 4, "iron");
        r(-10, -3, 20, 2, "ink");
        r(-10, -16, 20, 12, "d");
        plate(-10, -16, 4, 12);
        plate(6, -16, 4, 12);
        r(-6, -16, 12, 1, "l");
        r(-12, -15, 2, 7, "a");
        r(-12, -8, 3, 2, "s");
      })],
      ["w-track", part(({ r }) => {
        for (let i = 0; i < 5; i++) r(-9 + i * 4, -2, 2, 1, "s");
      }, false)],
      ["w-track w-turned", part(({ r }) => {
        for (let i = 0; i < 5; i++) r(-8 + i * 4, -2, 2, 1, "s");
      }, false)],
      ["w-head", [...part(head(-5, -21, 10, 5, -4, -20, 8)), h("g", { key: "eyes", className: "w-eyes" }, eyes(-4, -20, 8)[1])]],
      ...arm(11, -14)
    ] }),
    gpt: () => ({ tile: [-5, -14], head: [4, -18], parts: [
      ["", part(({ r, plate }) => {
        r(-7, -3, 14, 3, "iron");
        r(-5, -2, 2, 1, "s");
        r(3, -2, 2, 1, "s");
        plate(-6, -15, 12, 12);
      })],
      ["", part(({ r, line }) => {
        line(-4, -15, -7, -19, "a");
        r(-8, -20, 3, 3, "c");
      })],
      ["w-hand w-tool", [...part(({ r, line }) => {
        line(-5, -18, 3, -19, "a");
        r(2, -21, 6, 5, "s");
        r(3, -20, 4, 3, "ink");
        r(8, -19, 2, 1, "sun");
      }), h("g", { key: "eyes", className: "w-eyes" }, part(({ r }) => r(4, -19, 2, 1, "eye"), false))]]
    ] }),
    other: () => ({ tile: [-5, -13], head: [0, -15], parts: [
      ["w-leg", part(({ r }) => r(-4, -2, 3, 2, "iron"))],
      ["w-leg w-other", part(({ r }) => r(1, -2, 3, 2, "iron"))],
      ["", part(({ plate }) => plate(-6, -14, 12, 12))],
      ["w-head", [...part(head(-6, -17, 12, 3, -6, -17, 12)), h("g", { key: "eyes", className: "w-eyes" }, eyes(-6, -17, 12)[1])]],
      ...arm(7, -11)
    ] })
  };
  var built = /* @__PURE__ */ new Map();
  var robotOf = (model) => {
    if (!built.has(model)) built.set(model, ROBOTS[model]());
    return built.get(model);
  };
  var GROUNDS = { dark: "#0b0e13", light: "#ffffff", grey: "#767676" };
  var grounds = /* @__PURE__ */ new Map();
  var light = (r, g, b) => {
    const [x, y, z] = [r, g, b].map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  var LEVELS = { dark: light(11, 14, 19), light: 1, grey: light(118, 118, 118) };
  function groundOf(data, size) {
    const alpha = (x, y) => x < 0 || y < 0 || x >= size || y >= size ? 0 : data[(y * size + x) * 4 + 3], lost = { dark: 0, light: 0, grey: 0 };
    let edge = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (alpha(x, y) < 128 || Math.min(alpha(x - 1, y), alpha(x + 1, y), alpha(x, y - 1), alpha(x, y + 1)) >= 128) continue;
      edge++;
      const i = (y * size + x) * 4, own = light(data[i], data[i + 1], data[i + 2]);
      for (const name in lost) {
        const [a, b] = [own, LEVELS[name]].sort((p, q) => q - p);
        if ((a + 0.05) / (b + 0.05) < 2) lost[name]++;
      }
    }
    if (!edge || lost.dark <= edge * 0.15) return "dark";
    if (lost.light <= edge * 0.15) return "light";
    return Object.keys(lost).sort((a, b) => lost[a] - lost[b])[0];
  }
  function readGround(url) {
    if (!grounds.has(url)) grounds.set(url, new Promise((done) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onerror = () => done("grey");
      image.onload = () => {
        try {
          const size = 32, canvas = Object.assign(document.createElement("canvas"), { width: size, height: size }), g = canvas.getContext("2d", { willReadFrequently: true }), w = image.naturalWidth || 1, ht = image.naturalHeight || 1, k = (size - 2) / Math.max(w, ht);
          g.drawImage(image, (size - w * k) / 2, (size - ht * k) / 2, w * k, ht * k);
          done(groundOf(g.getImageData(0, 0, size, size).data, size));
        } catch {
          done("grey");
        }
      };
      image.src = url;
    }).then((name) => {
      grounds.set(url, name);
      return name;
    }));
    return grounds.get(url);
  }
  function Tile({ at: [x, y], logo, name }) {
    const [, seen] = useState(0), ground = logo ? readGround(logo) : "dark";
    useEffect(() => {
      let here = true;
      if (ground.then) ground.then(() => here && seen((n) => n + 1));
      return () => {
        here = false;
      };
    }, [logo]);
    if (!logo && !name) return null;
    const known = ground.then ? "grey" : ground;
    return h(
      "g",
      { className: "w-tile", "data-ground": logo ? known : "none" },
      px(x, y, 10, 10, GROUNDS[known]),
      logo ? h("image", { href: logo, x: x + 0.5, y: y + 0.5, width: 9, height: 9, preserveAspectRatio: "xMidYMid meet" }) : h("text", { x: x + 5, y: y + 5.3, textAnchor: "middle", dominantBaseline: "central", fontSize: 6.4, className: "w-letters" }, projectInitials(name))
    );
  }
  function Robot({ item, model, colour, halo }) {
    const { tile, head: middle, float, parts } = robotOf(model), tiled = h(Tile, { key: "tile", at: tile, logo: item.logo, name: item.project });
    const at = Math.max(1, parts.findIndex(([name]) => /head|blade|tool/.test(name)));
    const drawn = parts.map(([name, paths], i) => h("g", { key: i, className: name || void 0 }, paths));
    drawn.splice(at, 0, tiled);
    return h(
      "svg",
      { className: "w-robot", viewBox: `${-BOT.left} ${-BOT.foot} ${BOT.w} ${BOT.h}`, shapeRendering: "crispEdges", "aria-hidden": true, style: { "--own": colour } },
      px(-9, -1, 18, 2, "black", { fillOpacity: 0.28 }),
      h("g", { className: float ? "w-float" : void 0 }, halo && haloOf(middle, halo), drawn),
      h("g", { className: "w-bar" }, ...Array.from({ length: 8 }, (_, i) => px(-12 + i * 3, -3, 3, 3, i % 2 ? "#fff" : "var(--red)", { key: i })))
    );
  }

  // src/workshop.js
  var SHOWN = ["ready", "mine", "blocked", "scheduled"];
  var turnsOf = ({ turns }) => Number.isFinite(turns) && turns >= 0 ? Math.floor(turns) : null;
  var levelOf = (item) => {
    const turns = turnsOf(item);
    return turns == null ? auraOf(item) : turns < 20 ? 0 : turns < 50 ? 1 : turns < 100 ? 2 : 3;
  };
  function Plan({ layout, work, seats, max, closing, wait, stuck }) {
    const { width: W, height: H, rooms, belt, desks, scale: s, wide, screen } = layout, id = "shop" + W, out = [];
    const box = (r, cls) => out.push(h("rect", { key: out.length, x: r.x, y: r.y, width: r.w, height: r.h, className: cls })), o = rooms.office, wall = (d) => out.push(h("path", { key: out.length, d, className: "shop-wall" }));
    box({ x: 0, y: 0, w: W, h: H }, "plan-floor");
    [rooms.ready, rooms.exit].forEach((r) => {
      box(r, "plan-ground");
      out.push(h("rect", { key: out.length, x: r.x, y: r.y, width: r.w, height: r.h, fill: `url(#${id}g)` }));
    });
    out.push(h("rect", { key: "grid", x: o.x, y: o.y, width: o.w, height: o.h, fill: `url(#${id}f)` }));
    box(rooms.scheduled, "shop-later");
    if (wait) box(rooms.mine, "shop-yours");
    if (stuck) box(rooms.blocked, "shop-stuck");
    if (belt) {
      const y = belt.y;
      box({ x: 0, y, w: W, h: belt.h }, "plan-hall");
      out.push(h("path", { key: "belt", d: `M-14 ${y + belt.h / 2}H${W}`, className: "shop-belt" }));
      [o.x, rooms.mine.x, rooms.exit.x].forEach((x) => wall(`M${x} 0V${y}M${x} ${y + belt.h}V${H}`));
    } else wall(`M0 ${o.y}H${W}M0 ${rooms.mine.y}H${W}M${rooms.scheduled.x} 0V${o.y}M${rooms.blocked.x} ${rooms.mine.y}V${H}M${rooms.exit.x} ${rooms.mine.y}V${H}`);
    const e = rooms.exit, floor = H - 5;
    [[-1, 0], [0, 0], [-1, 1]].forEach(([i, j]) => {
      if (j && !belt) return;
      const x = Math.round(e.x + e.w / 2 + i * 18 + 1), y = floor - 13 - j * 14;
      out.push(h("g", { key: "box" + i + j, shapeRendering: "crispEdges" }, px(x - 1, y - 1, 18, 15, "black"), px(x, y, 16, 13, "#c08a45"), px(x, y, 16, 2, "#e5b774"), px(x + 6, y, 4, 13, "#93652c")));
    });
    const by = new Map(work.map((item, i) => [seats[i], item]));
    desks.forEach((d, i) => {
      const item = by.get(i), shut = !item && i >= max, level = item ? levelOf(item) : 0, act = item ? item.stale ? "idle" : item.activity || "think" : null;
      const x = d.left, y = d.foot, w = wide * s, sw = screen.w * s, sh = screen.h * s, sx = x + w - sw;
      const pile = Array.from({ length: item ? Math.min(3, level + 1) : 1 }, (_, n) => y - (screen.base + screen.h * (n + 1)) * s);
      out.push(h(
        "g",
        { key: "d" + i, className: "plan-desk" + (item ? " on act-" + act : "") + (level === 3 ? " hot" : "") + (shut ? " off" : item && closing.has(houseKey(item)) ? " over" : ""), "data-screens": item ? pile.length : 0, shapeRendering: "crispEdges" },
        h("rect", { x, y: y - 8 * s, width: w, height: 5 * s, className: "desk-top" }),
        h("rect", { x, y: y - 3 * s, width: w, height: 2 * s, className: "desk-side" }),
        ...pile.map((top, n) => h(
          "g",
          { key: n, className: item && "shop-screen" },
          h("rect", { x: sx, y: top, width: sw, height: sh, className: "desk-screen" }),
          item && h("svg", { x: sx + 2, y: top + 2, width: Math.max(1, sw - 4), height: Math.max(1, sh - 4), viewBox: "0 0 24 16", preserveAspectRatio: "xMinYMid slice" }, screenArt(act))
        )),
        shut && h("path", { d: `M${sx + 2} ${pile[0] + 2}l${sw - 4} ${sh - 4}M${sx + sw - 2} ${pile[0] + 2}l${4 - sw} ${sh - 4}`, className: "desk-cross" })
      ));
    });
    const dots = (cells, step, cls) => h("path", { className: cls, d: cells.map(([x, y]) => `M${x * step} ${y * step}h${step}v${step}h-${step}z`).join("") });
    return h(
      "svg",
      { className: "house-plan", width: W, height: H, viewBox: `0 0 ${W} ${H}`, "aria-hidden": true },
      h(
        "defs",
        null,
        h("pattern", { id: id + "g", width: 16, height: 16, patternUnits: "userSpaceOnUse" }, dots([[1, 1], [5, 5]], 2, "dot-ground")),
        h("pattern", { id: id + "f", width: 24, height: 24, patternUnits: "userSpaceOnUse" }, h("path", { d: "M0 .5H24M.5 0V24", className: "floor-line" }))
      ),
      ...out
    );
  }
  var colourOf = (item) => item.colour || logoPattern(item.project_slug || item.id).color;
  var drawing = (item, halo) => h(Robot, { item, model: heroOf(item), colour: colourOf(item), halo });
  function Bot({ item, kind, at, size, tall, big, card, delay, closes }) {
    const [tag, props] = card(item, kind, closes), act = kind === "work" ? item.stale ? "idle" : item.activity || "think" : "";
    return h(
      tag,
      {
        ...props,
        className: "house-bot shop-bot is-" + kind + (act ? " act-" + act : "") + (item.stale ? " stale" : ""),
        "data-key": houseKey(item),
        "data-robot": heroOf(item),
        style: { left: at.x, top: at.y, width: size, height: tall, "--delay": -delay + "s" }
      },
      drawing(item, item.thinking),
      kind === "mine" ? h("i", { className: "bot-sign mine" }, "!") : kind === "scheduled" ? h("i", { className: "bot-sign z" }, "z") : item.stale ? h("i", { className: "bot-sign mine" }, "?") : null,
      big && kind !== "work" && item.project && h("span", { className: "bot-name" }, item.project)
    );
  }
  function Workshop({ house, desks, delivered, t, card, big, onMore }) {
    const root = useRef(null), { width, tall } = useSize(root, big), { max, seats, total, closing } = houseSeats(house, desks);
    const counts = Object.fromEntries(HOUSE_KINDS.map((kind) => [kind, house[kind].length]));
    const layout = workshopLayout({ width: width || 800, max: total, counts, big, tall }), placed = /* @__PURE__ */ new Map();
    HOUSE_KINDS.forEach((kind) => house[kind].forEach((item, i) => {
      if (kind !== "work" && i >= layout.places[kind].shown) return;
      const scale = kind === "work" ? layout.scale : layout.side;
      placed.set(houseKey(item), { item, kind, at: layout.spot(kind, kind === "work" ? seats[i] : i), size: 30 * scale, tall: 23 * scale });
    }));
    const [leaving, drop] = useMoves({ root, house, placed, layout, width }), r = layout.rooms, exit = { x: r.exit.x + r.exit.w / 2, y: layout.belt ? layout.belt.y : r.exit.y + 30 };
    const room = (kind, r2, ...text) => h("span", { key: "l" + kind, className: "house-label label-" + kind, style: { left: r2.x + 6, top: r2.y + (big ? 6 : 1), maxWidth: r2.w - 8 } }, ...text);
    const label = (d, i) => {
      const at = seats.indexOf(i), item = house.work[at], text = item ? big && (closing.has(houseKey(item)) ? t("closes") : item.project) : i < max && t("free");
      if (!layout.named || !text) return null;
      return h("span", { key: "n" + i, "aria-hidden": true, className: "shop-name" + (item ? "" : " free"), style: { left: d.mid, top: d.name, maxWidth: layout.cell } }, item ? h("span", null, text) : text);
    };
    const chips = SHOWN.map((kind) => {
      const p = layout.places[kind], extra = counts[kind] - p.shown;
      if (extra <= 0) return null;
      const at = p.at(p.shown);
      return h(onMore ? "button" : "span", { key: "m" + kind, ...moreProps(t, extra, onMore), className: "house-more", style: { left: at.x, top: at.y, width: 44, height: 44 } }, "+" + extra);
    });
    return h("div", { ref: root, className: "house shop" + (big ? " big" : "") + (layout.vertical ? " tight" : ""), style: { height: layout.height } }, width > 0 && [
      h(Plan, { key: "plan", layout, work: house.work, seats, max, closing, wait: counts.mine > 0, stuck: counts.blocked > 0 }),
      room("ready", r.ready, t("ready", { count: counts.ready })),
      room("scheduled", r.scheduled, t("scheduled", { count: counts.scheduled }), house.more > 0 && h("b", { title: t("later", { count: house.more }) }, " +" + house.more)),
      room("office", r.office, workLabel(t, counts.work, desks)),
      room("mine", r.mine, t("mine", { count: counts.mine })),
      room("blocked", r.blocked, t("blocked", { count: counts.blocked })),
      room("exit", r.exit, t(delivered == null ? "exit" : "delivered"), delivered != null && h("b", null, delivered)),
      ...layout.desks.map(label),
      ...Array.from(placed, ([key, p]) => h(Bot, { key, ...p, big, card, closes: closing.has(key), delay: Array.from(key).reduce((n, c) => n + c.charCodeAt(0), 0) % 23 / 10 })),
      ...leaving.map((g) => h(HouseLeaver, { key: "gone" + g.key, gone: g, layout, exitAt: exit, art: drawing(g.item), done: () => drop(g.key) })),
      ...chips
    ]);
  }

  // src/style.js
  var css = `
.hsf{--ink:var(--factory-ink,CanvasText);--muted:var(--factory-muted,color-mix(in srgb,CanvasText 74%,transparent));--bg:var(--factory-bg,Canvas);--panel:var(--factory-panel,color-mix(in srgb,CanvasText 4%,transparent));--line:var(--factory-line,color-mix(in srgb,CanvasText 16%,transparent));--line-strong:var(--factory-line-strong,color-mix(in srgb,CanvasText 26%,transparent))}
.hsf{--amber:var(--factory-accent,light-dark(#a8540a,#ff9d5c));--ok:var(--factory-ok,light-dark(#2a7d4f,#3ddc97));--yellow:var(--factory-yellow,light-dark(#a67c00,#f2c84b));--green:var(--factory-green,var(--ok));--blue:var(--factory-blue,light-dark(#2f6fc4,#5b9dff));--purple:var(--factory-purple,light-dark(#7a4fc9,#b38cff))}
.hsf{--r-chip:var(--factory-radius-chip,2px);--r-control:var(--factory-radius-control,3px);--font:var(--factory-font,system-ui,sans-serif);--mono:var(--factory-mono,ui-monospace,monospace);position:relative;color:var(--ink);font:14px/1.5 var(--font)}
.hsf *{box-sizing:border-box;min-width:0}
.hsf button{font:inherit;cursor:pointer}
.hsf h3{font-family:var(--font);font-weight:600;line-height:1.15}
.hsf :focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.hsf .ico{width:16px;height:16px;flex:none}
.hsf .house-note{margin:4px 0 0;color:var(--muted);font-size:13px}
.hsf .house-retry{min-height:44px;border:0;background:none;padding:0 4px;color:var(--ink);text-decoration:underline}
.hsf .project-logo{display:inline-flex;flex:none;overflow:hidden;border-radius:var(--r-chip);background:var(--panel)}
.hsf .project-logo img,.hsf .project-logo svg{width:100%;height:100%;object-fit:contain}
.hsf .logo-initials{font:bold 12px var(--font);fill:var(--ink);stroke:var(--bg);stroke-width:3px;paint-order:stroke}
.hsf .house .plan-desk.off .desk-top,.hsf .house .plan-desk.off .desk-side{fill:color-mix(in srgb,var(--ink) 9%,var(--bg))}
.hsf .house .plan-desk.off .desk-top{stroke:color-mix(in srgb,var(--ink) 26%,var(--bg));stroke-width:1}
.hsf .house .plan-desk.off .desk-screen{fill:var(--bg);stroke:color-mix(in srgb,var(--ink) 34%,var(--bg))}
.hsf .desk-cross{stroke:color-mix(in srgb,var(--ink) 34%,var(--bg));stroke-width:1;fill:none}
.hsf .bot-closes{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);width:max-content;max-width:88px;padding:0 4px;background:var(--bg);border:1px dashed var(--amber);border-radius:var(--r-chip);color:var(--ink);font-size:12px;line-height:14px;text-align:center}
.hsf .house{position:relative;width:100%;margin:10px 0 8px;overflow:hidden;border-radius:var(--r-control)}
.hsf .house.big{margin:0}
.hsf .house-plan{position:absolute;left:0;top:0;display:block}
.hsf .plan-ground{fill:color-mix(in srgb,var(--ok) 9%,var(--bg))}
.hsf .dot-ground{fill:color-mix(in srgb,var(--ok) 20%,transparent)}
.hsf .plan-floor{fill:color-mix(in srgb,var(--ink) 4%,var(--bg))}
.hsf .floor-line{stroke:var(--line);stroke-width:1;fill:none}
.hsf .plan-hall{fill:color-mix(in srgb,var(--ink) 9%,var(--bg))}
.hsf .dot-hall{fill:color-mix(in srgb,var(--ink) 9%,transparent)}
.hsf .plan-yours{fill:color-mix(in srgb,var(--amber) 20%,transparent)}
.hsf .plan-wall{stroke:color-mix(in srgb,var(--ink) 62%,var(--bg));stroke-width:4;stroke-linecap:square}
.hsf .plan-mat{fill:var(--muted)}
.hsf .plan-mat.out{fill:var(--ok)}
.hsf .desk-top,.hsf .plan-seat{fill:color-mix(in srgb,var(--yellow) 46%,var(--bg))}
.hsf .desk-side{fill:color-mix(in srgb,var(--yellow) 26%,var(--bg))}
.hsf .desk-screen{fill:color-mix(in srgb,var(--muted) 55%,var(--bg));stroke:color-mix(in srgb,var(--ink) 45%,var(--bg));stroke-width:1}
.hsf .on .desk-screen{fill:black;stroke:color-mix(in srgb,var(--amber) 60%,var(--ink))}
.hsf .on.act-idle .desk-screen{fill:color-mix(in srgb,var(--muted) 55%,var(--bg));stroke:var(--line-strong)}
.hsf .desk-chair{fill:color-mix(in srgb,var(--ink) 28%,var(--bg))}
.hsf .plan-desk:not(.on) .desk-top{fill:color-mix(in srgb,var(--yellow) 26%,var(--bg))}
.hsf .plan-desk:not(.on) .desk-side{fill:color-mix(in srgb,var(--yellow) 16%,var(--bg))}
.hsf .plan-desk:not(.on) .desk-screen{fill:color-mix(in srgb,var(--muted) 30%,var(--bg));stroke:none}
.hsf .plan-desk:not(.on) .desk-chair{fill:color-mix(in srgb,var(--ink) 16%,var(--bg))}
.hsf .plan-desk.over .desk-top{stroke:var(--amber);stroke-dasharray:3 2}
.hsf .house-label{position:absolute;z-index:3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;font-weight:600;letter-spacing:-.02em;color:var(--ink);pointer-events:none}
.hsf .house-label b{pointer-events:auto}
.hsf .house-label.label-exit{color:var(--muted)}
.hsf .house.big .house-label{font-size:14px;line-height:18px}
.hsf .house .house-bot:is(button,span),.hsf .house .house-leaver{position:absolute;z-index:2;box-sizing:border-box;min-width:0 !important;min-height:0 !important;padding:0;border:0;border-radius:var(--r-chip);background:none;transform:translate(-50%,-50%);cursor:pointer;overflow:visible}
.hsf .house button.house-bot:hover,.hsf .house button.house-bot:focus-visible{z-index:5;background:color-mix(in srgb,var(--ink) 14%,transparent)}
.hsf .house .house-bot.moving{z-index:4}
.hsf .bot-art,.hsf .bot-art svg{display:block;width:100%;height:100%;overflow:visible}
.hsf .bot-letters{font-family:var(--mono);font-weight:800;fill:var(--ink)}
.hsf .bot-name{position:absolute;left:50%;top:100%;transform:translateX(-50%);max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;color:var(--ink)}
.hsf .bot-sign{position:absolute;right:-5px;top:-5px;min-width:14px;height:14px;padding:0 2px;box-sizing:border-box;border:1px solid var(--line-strong);border-radius:var(--r-chip);background:var(--bg);color:var(--ink);font:800 12px/11px var(--mono);text-align:center;font-style:normal}
.hsf .bot-sign.mine{background:var(--amber);border-color:var(--amber);color:var(--bg);--house-dur:2.4s;animation:hsf-bot-call 2.4s ease-in-out var(--delay) infinite}
.hsf .bot-sign.z{border:0;background:none;color:var(--ink);--house-dur:3.6s;animation:hsf-bot-z 3.6s ease-in-out var(--delay) infinite}
.hsf .bot-sign.dots{display:flex;align-items:center;gap:1px;padding:0 2px}
.hsf .bot-sign.dots b{width:2px;height:2px;background:var(--ink);--house-dur:1.6s;animation:hsf-s-blink 1.6s steps(2,jump-none) infinite}
.hsf .bot-sign.dots b:nth-child(2){animation-delay:.3s}
.hsf .bot-sign.dots b:nth-child(3){animation-delay:.6s}
.hsf .bot-waves{position:absolute;left:50%;top:0}
.hsf .bot-waves b{position:absolute;left:-7px;top:-9px;width:14px;height:14px;box-sizing:border-box;border:2px solid var(--amber);border-radius:50%;clip-path:inset(0 0 50% 0);--house-dur:2s;animation:hsf-bot-wave 2s linear infinite}
.hsf .bot-waves b+b{animation-delay:-1s}
.hsf .bot-parcel{display:none}
.hsf .delivered .bot-parcel{display:block;position:absolute;left:26%;top:58%;width:48%;height:34%;border:1px solid color-mix(in srgb,var(--yellow) 40%,black);background:linear-gradient(90deg,transparent 42%,white 42% 58%,transparent 58%),color-mix(in srgb,var(--yellow) 80%,white)}
.hsf .house-bot :is(.b-head,.b-arm,.b-eyes,.b-body,.b-hub){transform-box:fill-box;transform-origin:center}
.hsf .house-bot .b-arm{transform-origin:50% 0}
.hsf .is-work .b-head,.hsf .is-ready .b-head{--house-dur:2.8s;animation:hsf-bot-breathe 2.8s steps(2,jump-none) var(--delay) infinite}
.hsf .is-ready .b-eyes,.hsf .is-mine .b-eyes{--house-dur:5s;animation:hsf-bot-look 5s steps(1) var(--delay) infinite}
.hsf .act-write .b-arm{--house-dur:.5s;animation:hsf-bot-type .5s steps(2,jump-none) var(--delay) infinite alternate}
.hsf .act-write .b-right{animation-direction:alternate-reverse}
.hsf .act-run .b-right{--house-dur:.8s;animation:hsf-bot-type .8s steps(2,jump-none) var(--delay) infinite alternate}
.hsf .act-read .b-head{--house-dur:3s;animation:hsf-bot-scan 3s ease-in-out var(--delay) infinite}
.hsf .act-browse .b-right{--house-dur:2.2s;animation:hsf-bot-mouse 2.2s ease-in-out var(--delay) infinite}
.hsf .act-browse .b-eyes{--house-dur:3s;animation:hsf-bot-look 3s steps(1) var(--delay) infinite}
.hsf .act-think .b-head{--house-dur:4s;animation:hsf-bot-tilt 4s ease-in-out var(--delay) infinite}
.hsf .act-idle .b-head,.hsf .is-scheduled .b-head{animation:none;transform:translateY(8%) rotate(7deg)}
.hsf .act-idle .b-eyes,.hsf .is-scheduled .b-eyes{transform:scaleY(.3)}
.hsf .is-scheduled .bot-art{filter:saturate(.45)}
.hsf .is-mine .b-right{--house-dur:2.4s;animation:hsf-bot-raise 2.4s ease-in-out var(--delay) infinite}
.hsf .is-blocked .b-head{--house-dur:6s;animation:hsf-bot-tilt 6s ease-in-out var(--delay) infinite}
.hsf .moving .bot-art{--house-dur:.36s;animation:hsf-bot-roll .36s steps(2,jump-none) infinite}
.hsf .moving .b-hub{--house-dur:.3s;animation:hsf-bot-spin .3s steps(4) infinite}
.hsf .moving .bot-sign,.hsf .moving .bot-waves{display:none}
.hsf .s-line{transform-box:fill-box;transform-origin:left;--house-dur:2.4s;animation:hsf-s-grow 2.4s steps(6) infinite}
.hsf .s-scroll{--house-dur:2s;animation:hsf-s-scroll 2s steps(5) infinite}
.hsf .s-scroll .s-line{animation:none}
.hsf .s-read{--house-dur:3s;animation:hsf-s-read 3s steps(4) infinite}
.hsf .s-globe{transform-box:fill-box;transform-origin:center;--house-dur:2.4s;animation:hsf-s-globe 2.4s steps(6) infinite alternate}
.hsf .s-blink{--house-dur:1.6s;animation:hsf-s-blink 1.6s steps(2,jump-none) infinite}
.hsf .house-confetti{position:absolute;z-index:4;pointer-events:none}
.hsf .house-confetti i{position:absolute;width:4px;height:4px;opacity:0;--house-dur:1.3s;--house-loop:1;animation:hsf-house-pop 1.3s cubic-bezier(.2,.7,.4,1) 2.7s}
.hsf .house.tight .bot-name{max-width:68px}
.hsf .house .house-more:is(button,span){position:absolute;z-index:2;transform:translate(-50%,-50%);min-width:0 !important;min-height:0 !important;padding:0;border:1px dashed var(--line-strong);border-radius:var(--r-chip);background:var(--bg);color:var(--ink);font:700 12px var(--mono);cursor:pointer}
.hsf .forge{margin:10px 0 8px;min-width:0}
.hsf .forge.big{margin:0}
.hsf .forge-stage{position:relative;margin:0 auto;overflow:hidden;border-radius:var(--r-control);background:#151229;color:#f4f2ff}
.hsf .forge-stage canvas{display:block;width:100%;height:100%}
.hsf .forge.big .forge-stage canvas{image-rendering:pixelated}
.hsf .forge-label{position:absolute;z-index:4;display:flex;align-items:center;gap:5px;padding:0 5px;border-radius:var(--r-chip);background:rgb(11 9 24/.86);font-size:12px;line-height:18px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;pointer-events:none}
.hsf .forge.slim .forge-label{gap:4px;padding:0 3px;letter-spacing:-.04em}
.hsf .forge-label>span{overflow:hidden;text-overflow:ellipsis}
.hsf .forge-label b{pointer-events:auto}
.hsf .forge-label.calls{background:#ffc53d;color:#140f22}
.hsf .forge-label.calls .forge-swatch{background:#140f22!important}
.hsf .label-exit b{color:#3ddc97}
.hsf .forge.twice .forge-label{font-size:14px;line-height:22px}
.hsf .forge-swatch{flex:none;display:inline-block;width:8px;height:8px}
.hsf .forge-off{position:absolute;width:1px;height:1px}
.hsf .forge-stage .forge-bot:is(button,span){position:absolute;z-index:2;box-sizing:border-box;min-width:0 !important;min-height:0 !important;margin:0;padding:0;border:0;border-radius:var(--r-chip);background:transparent;box-shadow:none;transform:translate(-50%,-100%);cursor:pointer}
.hsf .forge-stage span.forge-bot{cursor:default}
.hsf .forge-stage :is(.forge-bot,.forge-logo):not([style*=left]){visibility:hidden}
.hsf .forge-stage button.forge-bot:hover,.hsf .forge-stage button.forge-bot:focus-visible{background:rgb(255 255 255/.12)}
.hsf .forge-stage button:focus-visible{outline:2px solid white;outline-offset:0}
.hsf .forge-stage .forge-bot:is(button,span).closes{outline:1px dashed #ffc53d;outline-offset:-1px}
.hsf .forge-logos{display:contents}
.hsf .forge-logo[data-walks]{opacity:0;pointer-events:none}
.hsf .forge-stage button.forge-logo{position:absolute;z-index:3;display:flex;align-items:center;box-sizing:border-box;height:20px;min-width:0 !important;min-height:0 !important;margin:0;padding:0;border:2px solid;border-radius:var(--r-chip);background:#0b0918;color:#f4f2ff;font-size:12px;line-height:16px;font-weight:600;transform:translateX(-50%);cursor:pointer}
.hsf .forge-stage button.forge-logo.beside{height:17px;border-width:1.5px;transform:translate(-50%,-100%)}
.hsf .forge-logo::after{content:'';position:absolute;inset:-5px}
.hsf .forge-logo .project-logo{height:100%;aspect-ratio:1;border-radius:0}
.hsf .forge-name{overflow:hidden;padding:0 5px;text-overflow:ellipsis;white-space:nowrap}
.hsf .forge.big button.forge-logo{height:24px}
.hsf .forge.twice button.forge-logo{height:30px;font-size:14px}
.hsf .forge.big .forge-logo::after{inset:-9px}
.hsf .forge-stage button.forge-logo:hover,.hsf .forge-stage button.forge-logo:focus-visible{z-index:5}
.hsf .forge-logo.off{filter:grayscale(1) brightness(.4)}
.hsf .forge .logo-initials{font-size:17px}
.hsf .forge-stage .forge-more{position:absolute;z-index:3;transform:translate(-50%,-50%);min-width:0 !important;min-height:0 !important;margin:0;padding:0 6px;border:1px dashed rgb(255 255 255/.6);border-radius:var(--r-chip);background:rgb(11 9 24/.86);color:white;font:700 12px/16px var(--mono);white-space:nowrap}
.hsf .forge-stage button.forge-more::after{content:'';position:absolute;inset:-4px}
.hsf .forge-status{position:absolute;top:2px;z-index:6;max-width:96%}
.hsf .forge-status.down{top:auto;bottom:2px;left:2px}
.hsf .forge-status-text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hsf .forge-stage button.forge-picked{display:flex;align-items:center;gap:8px;max-width:100%;min-height:44px;padding:2px 10px;border:1px solid rgb(255 255 255/.4);border-radius:var(--r-chip);background:rgb(11 9 24/.94);color:white;font-size:13px;cursor:pointer}
.hsf .forge-picked b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hsf .forge-picked span{display:inline-flex;align-items:center;gap:4px;flex:none}
.hsf .shop{--red:var(--factory-red,light-dark(#b3261a,#ff6f61));--floor:color-mix(in srgb,var(--ink) 4%,var(--bg))}
.hsf .shop-later{fill:color-mix(in srgb,var(--ink) 8%,var(--bg))}
.hsf .shop-yours{fill:color-mix(in srgb,var(--yellow) 26%,var(--bg))}
.hsf .shop-stuck{fill:color-mix(in srgb,var(--red) 22%,var(--bg))}
.hsf .shop-wall{fill:none;stroke:color-mix(in srgb,var(--ink) 58%,var(--bg));stroke-width:2}
.hsf .shop-belt{fill:none;stroke:color-mix(in srgb,var(--ink) 28%,var(--bg));stroke-width:8;stroke-dasharray:2 12;--house-dur:.7s;animation:hsf-w-belt .7s linear infinite}
.hsf .shop .plan-desk .desk-screen{stroke-width:2;transform-box:fill-box}
.hsf .shop .on:not(.act-idle) .desk-screen{fill:#05070a;stroke:color-mix(in srgb,var(--yellow) 45%,white)}
.hsf .shop .on.act-idle .desk-screen{fill:#05070a}
.hsf .shop .on.hot .desk-screen{stroke:#ff5a4a}
.hsf .shop .on .desk-screen+svg{--amber:#ffd257;--muted:#9fb4c4}
.hsf .shop-screen{--house-dur:.5s;--house-loop:1;animation:hsf-w-land .5s steps(4) 1}
.hsf .shop-screen>svg{--house-loop:infinite}
.hsf .shop .house-label{z-index:6;font-size:11.5px;line-height:14px;text-shadow:0 0 3px var(--bg),0 0 3px var(--bg)}
.hsf .shop.big .house-label{font-size:14px;line-height:20px}
.hsf .shop.big.tight .house-label{font-size:12px}
.hsf .shop .label-exit{color:var(--ink)}
.hsf .shop .label-exit b{color:var(--ok);display:block;font-size:15px;line-height:18px;text-align:center}
.hsf .shop.big .bot-name{max-width:70px;line-height:15px}
.hsf .shop-name{position:absolute;z-index:6;transform:translateX(-50%);overflow:hidden;padding:0 1px;background:var(--floor);color:var(--ink);font-size:11.5px;font-weight:700;letter-spacing:-.02em;line-height:12px;white-space:nowrap;text-align:center;text-overflow:ellipsis;pointer-events:none}
.hsf .shop.tight .shop-name{font-size:11px;line-height:11px}
.hsf .shop.big .shop-name{font-size:13px;line-height:16px}
.hsf .shop-name span{display:block;overflow:hidden;font-size:12px;font-weight:400;text-overflow:ellipsis}
.hsf .shop-name.free{color:var(--muted);font-weight:500}
.hsf .shop .bot-sign{left:3px;right:auto;top:0}
.hsf .shop .bot-sign.mine{background:color-mix(in srgb,var(--yellow) 40%,#ffc53d);border-color:#0b0e13;color:#0b0e13}
.hsf .shop .moving .w-bar{display:none}
.hsf .w-robot{display:block;width:100%;height:100%;overflow:visible;--c:var(--own);--ink:#0b0e13;--iron:#66727e;--sun:#ffc53d;--eye:#fff;--l:color-mix(in srgb,var(--c) 58%,white);--s:color-mix(in srgb,var(--c) 70%,white);--a:color-mix(in srgb,var(--c) 66%,black);--d:color-mix(in srgb,var(--c) 50%,black)}
@supports (color:oklch(from red l c h)){.hsf .w-robot{--c:oklch(from var(--own) max(l,.52) c h)}}
.hsf .w-halo{fill:var(--purple)}
.hsf .w-halo .w-glow{opacity:.16}
.hsf .w-halo[data-level="2"] .w-glow{opacity:.28}
.hsf .w-halo[data-level="3"] .w-glow{opacity:.42}
.hsf .w-halo g{--house-dur:6s;animation:hsf-w-halo 6s ease-in-out infinite}
.hsf .w-tile image{image-rendering:auto}
.hsf .w-letters{font-family:var(--font);font-weight:800;fill:var(--l)}
.hsf :is(.w-call,.w-turned,.w-bar){visibility:hidden}
.hsf .is-mine:not(.moving) .w-call,.hsf .is-blocked .w-bar{visibility:visible}
.hsf .is-mine:not(.moving) .w-hand:not(.w-tool){visibility:hidden}
.hsf .is-mine .w-call,.hsf .is-mine .w-tool{--house-dur:1.6s;animation:hsf-w-nod 1.6s steps(1) var(--delay) infinite}
.hsf .w-eyes{--house-dur:4s;animation:hsf-w-blink 4s steps(1) var(--delay) infinite}
.hsf .w-float{--house-dur:2.1s;animation:hsf-w-float 2.1s steps(1) var(--delay) infinite}
.hsf .w-blade{--house-dur:.24s;animation:hsf-w-turn .24s steps(1) infinite}
.hsf .w-blade.w-turned{animation-delay:-.12s}
.hsf .is-work:not(.act-idle) .w-hand{--house-dur:.9s;animation:hsf-w-type .9s steps(1) var(--delay) infinite}
.hsf .is-work:not(.act-idle) .w-tool{animation-name:hsf-w-press}
.hsf .is-work.act-run .w-hand{--house-dur:.5s;animation-duration:.5s}
.hsf .is-work.act-think .w-hand{--house-dur:2.4s;animation-duration:2.4s}
.hsf :is(.is-work,.is-ready):not(.act-idle) .w-head{--house-dur:2.6s;animation:hsf-w-nod 2.6s steps(1) var(--delay) infinite}
.hsf .moving :is(.w-leg,.w-track){--house-dur:.36s;animation:hsf-w-lift .36s steps(1) infinite}
.hsf .moving .w-track{--house-dur:.3s;animation-name:hsf-w-turn}
.hsf .moving :is(.w-other,.w-track.w-turned){animation-delay:-.18s}
.hsf .is-scheduled .w-robot{filter:saturate(.5) brightness(.72)}
.hsf .is-blocked .w-robot>g:not(.w-bar){filter:saturate(.35) brightness(.8)}
.hsf .is-blocked .w-robot{--eye:#ff8578}
.hsf .stale .w-robot{filter:saturate(.45)}
.hsf :is(.is-scheduled,.stale,.act-idle) .w-robot{--eye:#66727e}
.hsf :is(.is-scheduled,.stale,.act-idle,.is-blocked):not(.moving) :is(.w-blade,.w-float,.w-eyes){animation:none}
.hsf .shop .delivered .bot-parcel{left:auto;right:-2px;top:44%;width:18px;height:15px}
@media (prefers-reduced-motion:reduce){.hsf .house *{animation-duration:var(--house-dur)!important;animation-iteration-count:var(--house-loop,infinite)!important}}
@keyframes hsf-w-halo{0%,to{opacity:.5}50%{opacity:1}}
@keyframes hsf-w-belt{to{stroke-dashoffset:-14}}
@keyframes hsf-w-land{from{transform:translateY(-6px);opacity:0}}
@keyframes hsf-w-lift{50%,99%{transform:translateY(-1px)}}
@keyframes hsf-w-nod{50%,99%{transform:translateY(1px)}}
@keyframes hsf-w-float{50%,99%{transform:translateY(-1px)}}
@keyframes hsf-w-type{0%{transform:none}25%{transform:translateY(-2px)}50%{transform:translateY(-1px)}75%{transform:translateY(-3px)}}
@keyframes hsf-w-press{0%{transform:none}25%{transform:translateY(2px)}50%{transform:none}75%{transform:translateY(1px)}}
@keyframes hsf-w-turn{0%{visibility:visible}50%,to{visibility:hidden}}
@keyframes hsf-w-blink{0%{opacity:1}94%,to{opacity:0}}
@keyframes hsf-bot-breathe{50%{transform:translateY(5%)}}
@keyframes hsf-bot-look{0%,60%{transform:none}66%{transform:translateX(-14%)}80%{transform:translateX(14%)}94%{transform:none}97%{transform:scaleY(.2)}}
@keyframes hsf-bot-type{from{transform:translateY(-22%)}to{transform:none}}
@keyframes hsf-bot-scan{0%,100%{transform:translateX(-9%)}50%{transform:translateX(9%)}}
@keyframes hsf-bot-mouse{0%,100%{transform:none}30%{transform:translate(35%,-10%)}65%{transform:translate(-15%,6%)}}
@keyframes hsf-bot-tilt{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes hsf-bot-raise{0%,100%{transform:translateY(-62%)}50%{transform:translateY(-84%)}}
@keyframes hsf-bot-call{0%,70%,100%{transform:none}82%{transform:translateY(-3px)}}
@keyframes hsf-bot-z{0%,100%{transform:none;opacity:0}50%{transform:translate(2px,-4px);opacity:1}}
@keyframes hsf-bot-wave{from{transform:scale(.4);opacity:1}to{transform:scale(1.7);opacity:0}}
@keyframes hsf-bot-roll{50%{transform:translateY(-3%)}}
@keyframes hsf-bot-spin{to{transform:rotate(360deg)}}
@keyframes hsf-s-grow{from{transform:scaleX(.1)}60%,to{transform:none}}
@keyframes hsf-s-scroll{to{transform:translateY(-15px)}}
@keyframes hsf-s-read{to{transform:translateY(8px)}}
@keyframes hsf-s-globe{from{transform:scaleX(1)}to{transform:scaleX(.15)}}
@keyframes hsf-s-blink{50%{opacity:0}}
@keyframes hsf-house-pop{0%{opacity:1;transform:none}70%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y))}}
.hsf .house span.house-bot,.hsf .house span.house-more{cursor:default}
.hsf .house span.house-more{display:grid;place-items:center}
.hsf .about{position:absolute;z-index:20;display:grid;max-width:min(260px,calc(100% - 8px));padding:8px 12px;border:1px solid var(--line-strong);border-radius:var(--r-control);background:var(--bg);color:var(--ink);font-size:14px;box-shadow:0 8px 22px color-mix(in srgb,black 30%,transparent)}
.hsf .about-name{display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}
.hsf .about svg{flex:none}
.hsf .about a{display:flex;align-items:center;gap:8px;min-height:44px;color:inherit;text-decoration:none}
.hsf .about a:last-child{margin-bottom:-8px}
.hsf .about a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:underline;text-underline-offset:3px}
`;

  // src/index.js
  var SCENES = { queue: Queue, forge: Forge, workshop: Workshop };
  var factories = [
    { id: "queue", name: "Queue", options: ["title", "project", "activity", "about"] },
    { id: "forge", name: "Forge", options: ["title", "project", "activity", "about", "model", "aura", "thinking"] },
    { id: "workshop", name: "Workshop", options: ["title", "project", "activity", "about", "model", "aura", "turns", "thinking"] }
  ];
  function Factory({ factory, state, labels, options, big = false, onCard, onMore, onError }) {
    const { id, options: drawn } = factories.find((one) => one.id === factory) || factories[0], { house, desks } = stateToHouse(state, drawn.includes("thinking") ? options : { ...options, thinking: false }), t = labeller(labels), { root, card, bubble } = useBubble({ house, t, onCard });
    return h(
      "div",
      { ref: root, className: "hsf" },
      h(SCENES[id], { house, desks, t, big, delivered: state?.delivered, onMore, onError, card: (item, kind, closes) => card(item, kind, itemLabel(t, item, kind, closes)) }),
      bubble
    );
  }
  var withReact = (React) => {
    setReact(React);
    return Factory;
  };
  var index_default = { version: "0.7.0", css, factories, withReact };
  return __toCommonJS(index_exports);
})();
HavesomeFactories = HavesomeFactories.default;
export { HavesomeFactories };
// <<< havesome-factories
// Pilotage, a status page in the Hermes Webapp (desktop plugin SDK, disk mode).
// Desktop half of the `pilotage` package (plugin.yaml): `hermes plugins install` + `update` bring it
// to ~/.hermes/desktop-plugins/pilotage/ (docs/pilotage.md). Reads
// /api/plugins/pilotage/* (dashboard/plugin_api.py) through ctx.rest, like the Kanban plugin.
// Loaded uncompiled: no JSX; imports only @hermes/plugin-sdk and react.
import * as sdk from '@hermes/plugin-sdk'
import { Component, createElement as h, Fragment, useCallback, useEffect, useRef, useState } from 'react'
const { host, ROUTES_AREA, SIDEBAR_NAV_AREA } = sdk;
// The animated views of the queue; each one's name is a value of the « Queue view » setting. Line is this plugin's own.
const Factory = HavesomeFactories.withReact({createElement:h, Fragment, useEffect, useRef, useState});
const factoryNamed = name => HavesomeFactories.factories.find(f => f.name === name);

  const API = '/api/plugins/pilotage/';
  const VERSION = '3.55.0'; // same as plugin.yaml: shown in the header, tells which update the client runs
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
  ICONS['act-write'] = ICONS.edit; ICONS['act-read'] = ICONS.readme; ICONS['act-browse'] = ICONS.site; ICONS['act-think'] = ICONS.more; ICONS['act-delegate'] = ICONS.repo;
  ICONS['act-run'] = '<path d="m4 6 6 6-6 6"/><path d="M12 19h8"/>'; ICONS['act-idle'] = '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>';
  ICONS['act-stale'] = '<path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/>';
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
  const defaultConfig = () => ({language:'en', timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', owner:'user', queue_view:'Line', modules:{requests:false,products:false,communications:false}, steward:null, warnings:[]});
  function normalizeConfig(value) {
    const defaults = defaultConfig(), raw = value && typeof value === 'object' ? value : {};
    let timezone = typeof raw.timezone === 'string' ? raw.timezone : defaults.timezone;
    try { new Intl.DateTimeFormat('en-GB',{timeZone:timezone}); } catch (_) { timezone = defaults.timezone; }
    const modules = raw.modules && typeof raw.modules === 'object' ? raw.modules : {};
    return {language:raw.language === 'fr' ? 'fr' : 'en', timezone, owner:typeof raw.owner === 'string' ? raw.owner : defaults.owner,
      queue_view:factoryNamed(raw.queue_view) ? raw.queue_view : 'Line',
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
      plannedModel:'Planned model', modelsUsed:'Models used', modelsByRun:'By run', modelTurnOne:'{count} turn', modelTurnOther:'{count} turns', modelTokens:'{count}\u00a0tokens', modelEffort:'effort {effort}', thinkingLight:'Light thinking', thinkingNormal:'Normal thinking', thinkingIntense:'Intense thinking', thinkingSetting:'set to {effort}', modelNotMeasured:'Model not measured', modelReadFailed:'Could not read models',
      indTrend:'Trend', indTrendDays:'last {days} days', indTrendToday:'today, so far', indTrendFew:'Not enough measured days yet: {labels}.', indTrendUsage:'Tokens are counted on the day usage was first seen.',
      rackUpdating:'updating…', indBrushOne:'{count} day', indBrushOther:'{count} days',
      queueDetails:'Queue details',
      queueUnassignedWarning:'No profile assigned to this ready card',
      indTitle:'Indicators', indEyebrow:'AUTONOMY', indMissedOne:'{count} goal missed', indMissedOther:'{count} goals missed', indMissed:'missed', indDelivery:'Delivery', indAutonomy:'Autonomy', indFlow:'Flow', indGoals:'Goals', indWithout:'Delivered without you', indRequests:'Requests without intervention', indParallel:'Average parallelism', indTokens:'Tokens per delivered card', indDelivered:'Cards delivered', indApprovals:'Approvals by hand', indCorrection:'Correction rate', indBlocked:'Blocked with nothing else running', indRelaunch:'Median relaunch delay', indCost:'Cost per completed card', indOf:'{n} of {total} cards', indCompleted:'{completed} completed, questions included · {abandoned} abandoned', indTasks:'chats and scheduled tasks included', indPrice:'API price equivalent', indRequestCount:'Requests', indRequestOne:'{count} request', indRequestOther:'{count} requests', indFollowOne:'{count} follow-up message', indFollowOther:'{count} follow-up messages', indWaitOne:'{count} wait on you', indWaitOther:'{count} waits on you', indRelaunchOne:'{count} relaunch', indRelaunchOther:'{count} relaunches', indUnanswered:'{count} unanswered', indDenied:'{count} denied', indSince:'measured since {date}', indComputed:'computed at {time}', indUpdating:'updating', indBefore:'before: {value}', indGoal:'goal {op} {value}', indProject:'Project', indCards:'Cards', indCard:'Card', indResult:'Result', indWhen:'When', indRuns:'Runs', indAgentTime:'Agent time', indTokenLabel:'Tokens', indCostLabel:'Cost', indDeliveredResult:'Delivered', indQuestion:'Question', indAbandoned:'Abandoned', indShowAll:'Show all ({count})', indShowLatest:'Show the {count} latest', indRepeated:'Approvals you repeat', indNoRepeated:'No repeated approvals.', indRule:'Rule', indChoice:'Choice', indTimes:'Times', indLast:'Last', indIndicator:'Indicator', indPeriod:'Period', indPrevious:'Previous', indGoalLabel:'Goal', indStatus:'Status', indReached:'Reached', indImprove:'To improve', indNotMeasured:'Not measured', indGoalConfig:'Goals are set in pilotage.yaml, section goals.', indErrors:'Part of the data could not be read: {errors}.', indHowDelivery:'A delivered card is a finished card that is not a question to you.|Without you: the card never waited on you and carries no comment of yours.|Tokens per card: every token of the period, chats and scheduled tasks included, divided by the delivered cards.|Cost: what the card’s runs would cost at the API price, subscriptions included, averaged over every completed card, questions included.', indHowAutonomy:'A request counts as handled without intervention when the agent asked you no question and no approval.|An approval left unanswered until it expires is not counted as an approval.|Correction rate: the share of your follow-up messages that correct the agent (« no », « wrong », « revert »…).|Only the date, the rule and your choice are recorded, never the command.', indHowFlow:'Parallelism: the mean number of agents at work, over the time when at least one works.|Blocked: a question or an approval is open while no agent works.|Relaunch delay: the time between the end of an agent’s answer and your next message on the same subject, up to four hours.', indHowGoals:'A goal is reached or missed over the chosen period; the previous one has the same length.', indRequestsShort:'Without intervention', indFailed:'The indicators could not be calculated.', indErrorSessions:'sessions', indErrorBoards:'boards', indErrorEvents:'questions and approvals', indErrorPricing:'prices',
      metricsErrorLabel:'Pace figures error', indicatorErrorLabel:'Indicators error', metricsStale:'Last successful figures are shown and may be out of date.',
      replyHeld:'Sending your reply in {count} s', replyHeldSpoken:'Your reply leaves in a few seconds. You can cancel.', replySending:'Sending your reply…', replyFailed:'Reply not sent', replyKept:'Your text is kept.', openCard:'Open the card', undoAction:'Undo',
      readTitle:'Could not read', readRetry:'Retry', goalReading:'Reading the objective…', goalReadFailed:'This project’s objective could not be read.', networkReadFailed:'Could not read. Check the connection.', metricsReadFailed:'The figures could not be read.', configReadFailed:'The settings could not be read.', communicationsReadFailed:'The communications count could not be read.',
      sheetLatest:'Latest update', sheetNoNews:'No news from the agent yet.', sheetWaiting:'Waiting for your answer', sheetAnswered:'You replied', sheetWorking:'An agent is on it', sheetDone:'Done', sheetReplied:'Your reply, {date}: {body}',
      sheetSave:'Save', sheetLoading:'Loading…', sheetEdit:'Edit description', sheetResult:'Result', sheetComment:'Comment', sheetCommentPlaceholder:'Add a comment…', sheetRequeue:'Note & requeue', sheetStatus:'Status', sheetLocked:'This status is managed by the dispatcher.', sheetCopyId:'Copy id', sheetCopyTitle:'Copy title', sheetArchive:'Archive', sheetProfileDefault:'Profile default', sheetUnassigned:'Unassigned', sheetPriority:'Priority', sheetBlockReason:'Block reason', sheetRecurrences:'Block recurrences', sheetFailures:'Consecutive failures', sheetWorkspace:'Workspace', sheetBlockedBy:'Blocked by', sheetBlocks:'Blocks', sheetCreatedBy:'Created by', sheetWorker:'Worker pid', sheetAttach:'Attach a file',
      logoChoose:'Project image: choose or change', logoChange:'Change image', logoRemove:'Remove image', logoChanged:'Image changed', logoRemoved:'Image removed', logoUndo:'Undo', logoType:'Choose a PNG, JPEG, GIF, WebP or SVG image.',
      attachImage:'Attach an image', removeImage:'Remove image', moreActions:'More actions', imageType:'Choose a PNG, JPEG, GIF or WebP image.', imageSize:'Images must be at most 10 MB.', imageCount:'You can attach up to 4 images.', imageRead:'Could not read the image.',
      searchButton:'Search', searchLabel:'Quick search', searchPlaceholder:'Project or card title', searchEmpty:'Nothing found.',
      searchHint:'A few letters of a project or a card', searchProject:'Project', searchAction:'Action', searchNewThread:'New thread · {project}',
      searchNewCard:'New card · {project}', searchKeys:'↑ ↓ to move · Enter to open · Esc to close', paletteCommand:'Pilotage: search a project or a card', searchTitle:'Search a project or a card ({keys})',
      slotsApply:'Apply', slotsDesksOne:'{count} desk', slotsDesksOther:'{count} desks', slotsAutoSummary:'Auto, {min} to {max}', slotsNewRule:'New Auto rule', slotsInPlace:'In place: {setting}',
      slotsFixed:'Desks: {count}', slotsAutoNow:'Desks: {count} · Auto', slotsBlocked:'Desks: blocked', slotsUnknown:'Desks', slotsTitle:'Number of desks', slotsModeFixed:'Fixed', slotsModeAuto:'Auto', slotsModeBlocked:'Blocked', slotsFixedHelp:'Always the same number of cards at once.', slotsAutoHelp:'The number follows the load of the machine.', slotsBlockedHelp:'Nothing new starts, running cards finish.', slotsCount:'Number of desks', slotsMinus:'{label}: less', slotsPlus:'{label}: more', slotsRange:'From {min} to {max}.', slotsMin:'Minimum', slotsMax:'Maximum', slotsAutoNone:'Auto needs the load check: set queue.auto in pilotage.yaml and create its cron job (docs/configuration.md).', slotsReading:'Now: load {load}, overflow memory {swap}, read at {time}.', slotsPercent:'{value} %', slotsNotMeasured:'not measured', slotsUnread:'The load cannot be read: the number stays at {count}.', slotsBusyMin:'Machine under heavy load: already at the minimum.', slotsBusy:'Machine under heavy load: desks close, down to {min}.', slotsCalmMax:'Machine calm: every desk is open.', slotsCalmUp:'Machine calm: desks reopen, up to {max}.', slotsSteady:'Normal load: nothing to change.', slotsRules:'When desks close and reopen', slotsRulesNow:'Close {drop} from {high} % load. Reopen {rise} after {calm} calm min.', slotsClose:'Close desks', slotsReopen:'Reopen desks', slotsHigh:'Load above', slotsSwap:'Overflow memory above', slotsDrop:'Desks closed at a time', slotsLow:'Load below', slotsCalm:'Calm for', slotsRise:'Desks reopened at a time', slotsMinutes:'min', slotsRulesHelp:'100 % load: every processor is busy. Overflow memory: what spills to disk when memory is full.', slotsSending:'Applying…', slotsSetFixedOne:'{count} desk, within {seconds} s.', slotsSetFixedOther:'{count} desks, within {seconds} s.', slotsSetAuto:'Auto, from {min} to {max} desks.', slotsRuleSet:'Auto rule changed.', slotsResumed:'Cards start again within {seconds} s.', slotsBack:'Back to the setting of before.', slotsErrChanged:'The setting was changed elsewhere: here is the current one.', slotsErrRestarting:'The restart has already started. Wait for it to finish.', slotsErrInvalid:'This setting was refused. Check the values.', slotsErrFailed:'Hermes refused the change. Nothing has changed.', slotsReconnect:'{target} is restarting. This page reconnects by itself.', slotsBlockedSince:'Desks blocked since {time}', slotsBlockedBare:'Desks blocked', slotsLeftZero:'No card is running.', slotsLeftOne:'{count} card is finishing.', slotsLeftOther:'{count} cards are finishing.', slotsLeftUnknown:'Running cards: not measured.', slotsNothingNew:'Nothing new starts until you resume.', slotsWillResume:'{target} restarts once nothing runs, then cards start again.', slotsWillStay:'{target} restarts within two minutes. The desks stay blocked afterwards.', slotsWillStayLater:'{target} restarts once nothing runs. The desks stay blocked afterwards.', slotsRestoring:'The setting of before is not back yet. A new try is under way.', slotsNoRestart:'{target} did not restart. The desks stay blocked.', slotsRestartedAt:'Restarted at {time}.', slotsAskRestart:'Restart…', slotsRetry:'Try again…', slotsKeepRunning:'Do not restart', slotsRestartNow:'Restart now?', slotsRestartLater:'Restart when running cards are done?', slotsChats:'Chats in progress are cut: the restart does not wait for them.', slotsTarget:'What to restart', slotsTargetHermes:'Hermes', slotsTargetVm:'The whole machine', slotsThenResume:'Start cards again afterwards', slotsRestartHermes:'Restart Hermes', slotsRestartVm:'Restart the machine', slotsResumeFixed:'Resume ({count} desks)', slotsResumeAuto:'Resume (Auto)', slotsResume:'Resume', deskCloses:'closes after this card', deskFree:'free', desksCloseOne:'{count} desk closes after its card', desksCloseOther:'{count} desks close after their card', desksClosedOne:'{count} desk closed', desksClosedOther:'{count} desks closed', queueBlocked:'{agents} · blocked · {queued}', rackReviewOne:'in review', rackReviewOther:'in review',
      sceneFailed:'This view could not load: Line is shown instead.', sceneAllProjects:'Show every project', houseEnlarge:'Enlarge', houseReduce:'Reduce', houseLabelReady:'Ready · {count}', houseLabelScheduled:'Scheduled · {count}', houseLabelWork:'At work · {count}/{max}', houseLabelWorkOpen:'At work · {count}', houseLabelMine:'Waiting on you · {count}', houseLabelBlocked:'Other blocked · {count}', houseLabelExit:'Exit', houseMore:'{count} more, enlarge to see them', houseLater:'{count} more scheduled later', houseDo_write:'writing', houseDo_run:'running a command', houseDo_read:'reading', houseDo_browse:'browsing the web', houseDo_delegate:'has delegated', houseDo_think:'thinking', houseDo_idle:'silent for a while', houseStale:'no news', houseMine:'waiting on you', houseMineSince:'waiting on you since {time}', houseBlocked:'blocked', houseBlockedSince:'blocked since {time}', houseScheduled:'scheduled', houseUntil:'scheduled: {date}', houseReady:'ready: {reason}', houseReadyBare:'ready', housePerProfile:'Each profile is limited to {cap} cards at a time: the {max} desks fill up only with several profiles.', houseAdvised:'Hermes advises at most {count} desks for this machine’s memory.',
      queueUnknownLimit:'{agents} · global limit unknown · {queued}', queueTitle:'Queue', queueField:'{label}: ', queueSince:'since {time}', queueHeadline:'{agents} out of {max} · {queued}', queueFull:'{agents} out of {max}: limit reached · {queued}', queueAgentsOne:'{running} agent at work', queueAgentsOther:'{running} agents at work', queueQueuedZero:'no cards queued', queueQueuedOne:'{ready} card queued', queueQueuedOther:'{ready} cards queued', queueReady:'Ready without an agent', queueStale:'No news for {hours}\u00a0h', queueSeen:'last seen {hours}\u00a0h ago', queueQuota:'Waiting for quota', queueOther:'other provider: {alias}', queueAssignee:'Profile', queueCreated:'Created', queueStarted:'Started', queueHeartbeat:'Last heartbeat', queueParents:'Parents', queueFailure:'Last failure', queueBody:'Description', queueComments:'Last comments', queueKanban:'Open Kanban', sheetOpen:'Open the card « {title} »', sheetComments:'Comments', sheetNoComments:'No comments yet.', sheetAttachments:'Attachments', sheetHistory:'History', sheetCompleted:'Completed', sheetDownload:'Download {name}', sheetDownloadAll:'Download all', sheetPreparing:'Preparing…', sheetDownloadAllTitle:'Download the {count} attachments (zip)', sheetZoomClose:'Close the image', sheetZoomIn:'Zoom in', sheetZoomOut:'Zoom out', sheetZoomFit:'Fit to screen',                 pluginDescription:"Project status, public products, questions and timelines.",
      listEmpty:"Nothing here.", listNoProject:"Cards without a project.", listSteward:"{who} attaches them.", listIdeas:"Ideas left without a follow-up. Resume, set aside or abandon.", listUntil:"until {date}", listWaitingOne:"{count} question waiting", listWaitingOther:"{count} questions waiting", countWaiting:"Waiting on you", countDeliveredOne:"delivered today", countDeliveredOther:"delivered today", countSort:"to sort",
      offSite:"No site connected", offAdmin:"No admin page specified", offAnalytics:"No analytics connected", offLogs:"No logs specified", offDatabase:"No database specified", offUsers:"No users page specified", offRepo:"No remote repository", linkDatabase:"Database", linkUsers:"Users", linkRepo:"Repository", statusWaiting:"Waiting on you", statusProgress:"Moving", statusNone:"Nothing planned", projectNothing:"Nothing.", newThread:"New thread", newThreadTitle:"New Hermes session in {folder}", newThreadFailed:"Could not open a session: {error}", goal:"Objective", goalUndefined:"Objective to be defined", recentThreads:"Recent threads", noThreads:"No thread in this project yet.", threadsFailed:"Threads unavailable: {error}", threadUntitled:"Untitled thread", newCard:"New card", cardTitle:"Title", cardText:"Text (optional)", cardCreate:"Create the card", cardCreating:"Creating…", cardCreated:"Card created:", projectCardCreated:"Card created in triage on {board}. Nothing is assigned or started.", cancel2:"Cancel", comTodoOne:"1 post to approve", comTodoOther:"{count} posts to approve", projectWaitingHere:"Waiting on you ", projectNoWaiting:"Nothing is waiting on you on this project.", projectWork:"Work", projectOthers:"Waiting on someone else", projectCheckpoints:"Checkpoints", projectCheckpointsAria:"Checkpoints", figuresHow:"How it is calculated", figuresEmpty:"Nothing measured yet.", figuresEmptyMany:"Nothing measured across {count} products.", projectRetry:"Retry", projectTimeline:"Timeline", projectPark:"Set this project aside", projectParkHelp:"It leaves Latest news; its questions remain in Waiting on you.", projectUnavailable:"{label} unavailable: {reason}", projectMissingSentinel:"Not yet specified",
      overviewNext:"Pick a card", overviewNews:"Latest news", overviewHistory:"See history",
      metricDaysValue:"{value} d", metricDeliveries:"Deliveries", metricPerDay:"{value} / day", metricPerDayShort:"{value} / d", metricDeliveredIn:"{count} in {days} days", metricDeliveredOne:"card delivered", metricDeliveredOther:"cards delivered", metricCardOne:"card", metricCardOther:"cards", metricLeadTime:"Idea to delivery", metricLeadTimeSub:"median, from card creation to delivery", metricWaiting:"Waiting on you", metricWaitingSubOne:"median, across {count} answered", metricWaitingSubOther:"median, across {count} answered", metricQuestionOne:"question", metricQuestionOther:"questions", metricRetry:"Retry rate", metricRetriesOne:"{reprises} attempt out of {essais} to retry", metricRetriesOther:"{reprises} attempts out of {essais} to retry", metricNoRetries:"no answered attempts", metricOutOf:"{reprises} out of {essais}", metricAria:"Deliveries, lead times, waiting and retries", metricPace:"PACE", metricOver:"over ", metricPeriod:"Period for the four figures", metricCurves:"14-day trends", metricByProject:"{label} by project", metricEmpty:"Nothing in this period.",
      historyWidth:"Panel width", historyBack:"Back", history:"History", historyProjects:"All projects", historyEmpty:"No deliveries in this period.", historyPrevious:"Previous day", historyNext:"Next day", historySearch:"Search projects", historyClear:"Clear projects", historyMany:"{count} projects", definitionMissing:"No definition in the product’s pilotage.json", figureSource:"Source: {source} · last 7 days compared with the previous 7 · read at {time}", usageSource:"Source: {source}",
      timelineEmpty:"Nothing delivered yesterday or today.", deliveriesOne:"{count} delivery", deliveriesOther:"{count} deliveries",
      comPlanned:"Planned communications", comSynchronize:"Sync", comNotSynced:"Not yet checked in Buffer", comSyncFailed:"Sync failed.", comEmpty:"No planned communications.", comFirst:"Already first", comLast:"Already last", comApprovedShort:"Approved · scheduled 7 days before", comNoDate:"no date", comRemove:"Remove", comSyncLater:"The sync could not start now. Queued changes will be applied at the next hourly check.", comSyncContinues:"Sync continues in the background.", comSyncAt:"Sync completed at {time}", comCheckedAt:"Checked in Buffer at {time}", comTodoOne:"{count} to review", comTodoOther:"{count} to review", comReviewCount:"To review ({count})", comMoveBefore:"Move before “{hook}”", comMoveAfter:"Move after “{hook}”", comRead:"Read “{hook}”", comRemoveConfirm:"Remove this post from {channel}? It becomes a draft in Buffer; nothing is deleted.",
      comScheduled:"Scheduled", comApprovedFull:"Approved · scheduled 7 days before its date", comReview:"To review", comImage:"Post image", comText:"Post text", comSync:"Syncing with Buffer…", comEdited:"Updated in Buffer. ", comValidated:"Approved: Buffer will schedule it 7 days before its date.", comSave:"Save to Buffer", comSaveApprove:"Save and approve", comApprove:"Approve", comCharactersOne:"{count} character", comCharactersOther:"{count} characters", comDiscard:"Set aside", comDiscardAsk:"Set this post aside?", comRestore:"Put back", comDiscardedCount:"Set aside ({count})", comDiscardedShort:"Set aside", comDiscardHelp:"Leaves the review list; the draft stays in Buffer.",
      rackRunningOne:'in progress', rackRunningOther:'in progress', rackReadyOne:'ready', rackReadyOther:'ready', rackBlockedOne:'blocked', rackBlockedOther:'blocked', rackDoneOne:'delivered', rackDoneOther:'delivered', rackInDays:' in {days} days', rackDelivered:'delivered {time}', rackNoDelivery:'no deliveries', rackQuestionOne:'1 question for you', rackQuestionOther:'{count} questions for you', rackSort:'To sort', rackUnassigned:'No project', rackParked:'Set aside', rackProjects:'Projects', rackAsOf:'status at {time}', configWarnings:'pilotage.yaml ignored:', rackOverview:'Overview', rackNews:'Departure board · Latest news →', rackDeliveredIn:'delivered in', rackPeriod:'Period counted for delivered cards', rackDays:'{days} d', rackWaiting:'Waiting on you', rackInProgress:'In progress', rackRecent:'Recently delivered', rackGrounded:'On the ground',
      visitToday:'Since your visit today {time}', visitYesterday:'Since your visit yesterday {time}', visitDay:'Since your visit on {date}, {time}', visitDoneOne:'{count} delivered', visitDoneOther:'{count} delivered', visitMeOne:'{count} waiting on you', visitMeOther:'{count} waiting on you', visitBlockedOne:'{count} blocked', visitBlockedOther:'{count} blocked', visitNewOne:'{count} new', visitNewOther:'{count} new', visitSeen:'Mark all as seen', visitPill:'{parts} since your visit', visitOnly:'Only what changed', visitNothing:'Nothing changed since your visit.',
      todayAt:'today, {time}', yesterday:'yesterday', today:'Today', Yesterday:'Yesterday', timeSeparator:':',
      copy:'Copy "{value}"', copied:'Copied', copyFailed:'Could not copy', copyCard:'Copy {ref} (paste into Kanban)',
      running:'In progress', ready:'Ready', todo:'To do', review:'In review', blocked:'Blocked', triage:'To sort', scheduled:'Deferred', done:'Done',
      doneMessage:'Done.', parkMenu:'Set aside ▾', month1:'1 month', month3:'3 months', never:'Never', undated:'No date', resume:'Resume', abandon:'Abandon', restart:'Restart', reassign:'Reassign', park:'Set aside', since:'since {time}',
      replyPlaceholder:'Your reply goes back with the card', abandonPlaceholder:'Why abandon?', sendUnblock:'Send and unblock', replyOk:'Reply OK and unblock', confirmAbandon:'Confirm abandonment', chooseProfile:'Choose a profile',
      request:'A request', requestQuestion:'A request?', requestOpen:'A request?', close:'Close', cancel:'Cancel', requestSent:'Request sent.', requestFollowup:'If more detail is needed, the question will appear in Waiting on you.', cardPrefix:'Card ', another:'Another', requestPlaceholder:'What would you like to change, in your own words', project:'Project', noProject:'No project', sending:'Sending…', send:'Send',
      visits:'Visits', actions:'Usage', signups:'Sign-ups', prospects:'Prospects', feedback:'Feedback', aspectDone:'Done', aspectProgress:'In progress', missing:'Missing', notApplicable:'Not applicable', previousWeek:'last week: {value}', check:'To check', yes:'Yes', no:'No', next:'Next up', createCard:'Create card: {title}', cardCreated:'Card created · ',
      replySent:'Reply sent, the card is moving again.', waitingReply:'Waiting on you', cancel:'Cancel', restartRequired:'This section will appear after Hermes restarts.', readFailed:'Could not load.', oneAtATime:'ONE AT A TIME', waitingOnYou:'Waiting on you ', seeOne:'One at a time', seeAll:'See all', noneWaiting:'Nothing is waiting on you.', previous:'← Previous', nextCard:'Next →',
      versionAvailable:'Version {deployed} available (this page: {current}).', macTerminal:'In a Mac terminal:', commandCopied:'Command copied', copyCommand:'Copy command', thenReload:'then Cmd+R.', reloadPage:'Reload the page.', unmeasured:'not measured', figures:'Its figures', departures:'Departure board', lastSeven:'Last 7 days · compared with the previous 7', legend:' · – – : not measured', refresh:'Refresh', product:'Product', setAside:'set aside', nothingMeasured:'nothing measured', beforeUnmeasured:'before: not measured', before:' before'
    },
    fr: {
      plannedModel:'Modèle prévu', modelsUsed:'Modèles utilisés', modelsByRun:'Par passage', modelTurnOne:'{count} tour', modelTurnOther:'{count} tours', modelTokens:'{count}\u00a0tokens', modelEffort:'effort {effort}', thinkingLight:'Réflexion légère', thinkingNormal:'Réflexion normale', thinkingIntense:'Réflexion intense', thinkingSetting:'réglage\u00a0{effort}', modelNotMeasured:'Modèle non mesuré', modelReadFailed:'Lecture des modèles impossible',
      indTrend:'Évolution', indTrendDays:'{days} derniers jours', indTrendToday:'aujourd’hui, en cours', indTrendFew:'Pas encore assez de jours mesurés : {labels}.', indTrendUsage:'Les tokens sont comptés le jour où leur usage est apparu.',
      rackUpdating:'mise à jour…', indBrushOne:'{count} jour', indBrushOther:'{count} jours',
      queueDetails:'Détails de la file',
      queueUnassignedWarning:'Aucun profil assigné à cette carte prête',
      indTitle:'Indicateurs', indEyebrow:'L’AUTONOMIE', indMissedOne:'{count} objectif manqué', indMissedOther:'{count} objectifs manqués', indMissed:'manqué', indDelivery:'Livraison', indAutonomy:'Autonomie', indFlow:'Flux', indGoals:'Objectifs', indWithout:'Livrées sans toi', indRequests:'Demandes sans intervention', indParallel:'Parallélisme moyen', indTokens:'Tokens par carte livrée', indDelivered:'Cartes livrées', indApprovals:'Validations manuelles', indCorrection:'Taux de correction', indBlocked:'Bloqué sans autre travail', indRelaunch:'Délai de relance médian', indCost:'Coût par carte terminée', indOf:'{n} sur {total} cartes', indCompleted:'{completed} terminées, questions comprises · {abandoned} abandonnées', indTasks:'chats et tâches planifiées compris', indPrice:'équivalent au tarif API', indRequestCount:'Demandes', indRequestOne:'{count} demande', indRequestOther:'{count} demandes', indFollowOne:'{count} message de suivi', indFollowOther:'{count} messages de suivi', indWaitOne:'{count} attente de toi', indWaitOther:'{count} attentes de toi', indRelaunchOne:'{count} relance', indRelaunchOther:'{count} relances', indUnanswered:'{count} sans réponse', indDenied:'{count} de refus', indSince:'mesuré depuis le {date}', indComputed:'calculé à {time}', indUpdating:'mise à jour en cours', indBefore:'avant : {value}', indGoal:'objectif {op} {value}', indProject:'Projet', indCards:'Cartes', indCard:'Carte', indResult:'Résultat', indWhen:'Quand', indRuns:'Essais', indAgentTime:'Temps agent', indTokenLabel:'Tokens', indCostLabel:'Coût', indDeliveredResult:'Livrée', indQuestion:'Question', indAbandoned:'Abandonnée', indShowAll:'Tout voir ({count})', indShowLatest:'Voir les {count} dernières', indRepeated:'Validations que tu répètes', indNoRepeated:'Aucune validation répétée.', indRule:'Règle', indChoice:'Choix', indTimes:'Fois', indLast:'Dernière', indIndicator:'Indicateur', indPeriod:'Période', indPrevious:'Avant', indGoalLabel:'Objectif', indStatus:'État', indReached:'Atteint', indImprove:'À améliorer', indNotMeasured:'Non mesuré', indGoalConfig:'Les objectifs sont définis dans pilotage.yaml, section goals.', indErrors:'Une partie des données n’a pas pu être lue : {errors}.', indHowDelivery:'Une carte livrée est une carte terminée qui n’est pas une question pour toi.|Sans toi : la carte ne t’a jamais attendu et ne porte aucun commentaire de toi.|Tokens par carte : tous les tokens de la période, chats et tâches planifiées compris, divisés par les cartes livrées.|Coût : ce que les essais de la carte coûteraient au tarif API, abonnements compris, en moyenne sur toutes les cartes terminées, questions comprises.', indHowAutonomy:'Une demande est sans intervention quand l’agent ne t’a posé aucune question ni demandé de validation.|Une validation restée sans réponse jusqu’à son expiration ne compte pas comme une validation.|Taux de correction : la part de tes messages de suivi qui corrigent l’agent (« non », « il manque », « erreur »…).|Seuls la date, la règle et ton choix sont enregistrés, jamais la commande.', indHowFlow:'Parallélisme : le nombre moyen d’agents au travail, sur le temps où au moins un travaille.|Bloqué : une question ou une validation est ouverte alors qu’aucun agent ne travaille.|Délai de relance : le temps entre la fin d’une réponse et ton message suivant sur le même sujet, jusqu’à quatre heures.', indHowGoals:'Un objectif est atteint ou manqué sur la période choisie ; la période d’avant a la même durée.', indRequestsShort:'Sans intervention', indFailed:'Les indicateurs n’ont pas pu être calculés.', indErrorSessions:'sessions', indErrorBoards:'tableaux', indErrorEvents:'questions et validations', indErrorPricing:'tarifs',
      metricsErrorLabel:'Erreur des chiffres de rythme', indicatorErrorLabel:'Erreur des indicateurs', metricsStale:'Les derniers chiffres obtenus sont affichés et peuvent être périmés.',
      replyHeld:'Envoi de ta réponse dans {count} s', replyHeldSpoken:'Ta réponse part dans quelques secondes. Tu peux annuler.', replySending:'Envoi de ta réponse en cours…', replyFailed:'Réponse non envoyée', replyKept:'Ton texte est gardé.', openCard:'Ouvrir la carte', undoAction:'Annuler',
      readTitle:'Lecture impossible', readRetry:'Réessayer', goalReading:'Lecture de l’objectif…', goalReadFailed:'L’objectif de ce projet n’a pas pu être lu.', networkReadFailed:'Lecture impossible. Vérifie la connexion.', metricsReadFailed:'Les chiffres n’ont pas pu être lus.', configReadFailed:'Les réglages n’ont pas pu être lus.', communicationsReadFailed:'Le nombre de communications n’a pas pu être lu.',
      sheetLatest:'Dernier point', sheetNoNews:"Pas encore de nouvelles de l'agent.", sheetWaiting:'En attente de ta réponse', sheetAnswered:'Tu as répondu', sheetWorking:'Un agent y travaille', sheetDone:'Terminé', sheetReplied:'Ta réponse, {date} : {body}',
      sheetSave:'Enregistrer', sheetLoading:'Chargement…', sheetEdit:'Modifier la description', sheetResult:'Résultat', sheetComment:'Commenter', sheetCommentPlaceholder:'Ajouter un commentaire…', sheetRequeue:'Note et relance', sheetStatus:'Statut', sheetLocked:'Ce statut est géré par le répartiteur.', sheetCopyId:'Copier l’identifiant', sheetCopyTitle:'Copier le titre', sheetArchive:'Archiver', sheetProfileDefault:'Par défaut du profil', sheetUnassigned:'Non affectée', sheetPriority:'Priorité', sheetBlockReason:'Motif du blocage', sheetRecurrences:'Blocages répétés', sheetFailures:'Échecs consécutifs', sheetWorkspace:'Espace de travail', sheetBlockedBy:'Bloquée par', sheetBlocks:'Bloque', sheetCreatedBy:'Créée par', sheetWorker:'PID de l’agent', sheetAttach:'Joindre un fichier',
      logoChoose:'Image du projet : choisir ou modifier', logoChange:'Changer l’image', logoRemove:'Retirer l’image', logoChanged:'Image modifiée', logoRemoved:'Image retirée', logoUndo:'Annuler', logoType:'Choisis une image PNG, JPEG, GIF, WebP ou SVG.',
      attachImage:'Joindre une image', removeImage:'Retirer l’image', moreActions:'Plus d’actions', imageType:'Choisis une image PNG, JPEG, GIF ou WebP.', imageSize:'Une image ne peut pas dépasser 10 Mo.', imageCount:'4 images maximum.', imageRead:'Impossible de lire l’image.',
      searchButton:'Rechercher', searchLabel:'Recherche rapide', searchPlaceholder:'Projet ou titre de carte', searchEmpty:'Rien trouvé.',
      searchHint:'Quelques lettres d’un projet ou d’une carte', searchProject:'Projet', searchAction:'Action', searchNewThread:'Nouveau thread · {project}',
      searchNewCard:'Nouvelle carte · {project}', searchKeys:'↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer', paletteCommand:'Pilotage : rechercher un projet ou une carte', searchTitle:'Rechercher un projet ou une carte ({keys})',
      slotsApply:'Appliquer', slotsDesksOne:'{count} poste', slotsDesksOther:'{count} postes', slotsAutoSummary:'Auto, {min} à {max}', slotsNewRule:'Nouvelle règle pour Auto', slotsInPlace:'En place : {setting}',
      slotsFixed:'Postes : {count}', slotsAutoNow:'Postes : {count} · Auto', slotsBlocked:'Postes : bloqués', slotsUnknown:'Postes', slotsTitle:'Nombre de postes', slotsModeFixed:'Fixe', slotsModeAuto:'Auto', slotsModeBlocked:'Bloqué', slotsFixedHelp:'Toujours le même nombre de cartes en même temps.', slotsAutoHelp:'Le nombre suit la charge de la machine.', slotsBlockedHelp:'Rien de nouveau ne démarre, les cartes en cours finissent.', slotsCount:'Nombre de postes', slotsMinus:'{label} : moins', slotsPlus:'{label} : plus', slotsRange:'De {min} à {max}.', slotsMin:'Minimum', slotsMax:'Maximum', slotsAutoNone:'Auto demande le relevé de charge : règle queue.auto dans pilotage.yaml et crée sa tâche cron (docs/configuration.md).', slotsReading:'Maintenant : charge {load}, mémoire de secours {swap}, relevé à {time}.', slotsPercent:'{value}\u00a0%', slotsNotMeasured:'non mesuré', slotsUnread:'Charge illisible : le nombre reste à {count}.', slotsBusyMin:'Machine très chargée : déjà au minimum.', slotsBusy:'Machine très chargée : des postes ferment, jusqu’à {min}.', slotsCalmMax:'Machine calme : tous les postes sont ouverts.', slotsCalmUp:'Machine calme : des postes rouvrent, jusqu’à {max}.', slotsSteady:'Charge normale : rien à changer.', slotsRules:'Quand fermer et rouvrir des postes', slotsRulesNow:'Fermer : {drop} dès {high}\u00a0% de charge. Rouvrir : {rise} après {calm} min de calme.', slotsClose:'Fermer des postes', slotsReopen:'Rouvrir des postes', slotsHigh:'Charge au-dessus de', slotsSwap:'Mémoire de secours au-dessus de', slotsDrop:'Postes fermés à la fois', slotsLow:'Charge en dessous de', slotsCalm:'Calme pendant', slotsRise:'Postes rouverts à la fois', slotsMinutes:'min', slotsRulesHelp:'100\u00a0% de charge : tous les processeurs sont occupés. Mémoire de secours : ce qui déborde sur le disque quand la mémoire est pleine.', slotsSending:'Application…', slotsSetFixedOne:'{count} poste, d’ici {seconds} s.', slotsSetFixedOther:'{count} postes, d’ici {seconds} s.', slotsSetAuto:'Auto, de {min} à {max} postes.', slotsRuleSet:'Règle d’Auto modifiée.', slotsResumed:'Les cartes repartent d’ici {seconds} s.', slotsBack:'Réglage d’avant remis.', slotsErrChanged:'Le réglage a été changé ailleurs : voici celui en place.', slotsErrRestarting:'Le redémarrage est déjà parti. Attends qu’il se termine.', slotsErrInvalid:'Ce réglage est refusé. Vérifie les valeurs.', slotsErrFailed:'Hermes a refusé le changement. Rien n’a changé.', slotsReconnect:'{target} redémarre. Cette page se reconnecte toute seule.', slotsBlockedSince:'Postes bloqués depuis {time}', slotsBlockedBare:'Postes bloqués', slotsLeftZero:'Aucune carte ne tourne.', slotsLeftOne:'{count} carte finit.', slotsLeftOther:'{count} cartes finissent.', slotsLeftUnknown:'Cartes en cours : non mesuré.', slotsNothingNew:'Rien de nouveau ne démarre tant que tu ne reprends pas.', slotsWillResume:'{target} redémarre dès que plus rien ne tourne, puis les cartes repartent.', slotsWillStay:'{target} redémarre d’ici deux minutes. Les postes restent bloqués ensuite.', slotsWillStayLater:'{target} redémarre dès que plus rien ne tourne. Les postes restent bloqués ensuite.', slotsRestoring:'Le réglage d’avant n’est pas encore remis. Un nouvel essai est en cours.', slotsNoRestart:'{target} n’a pas redémarré. Les postes restent bloqués.', slotsRestartedAt:'Redémarré à {time}.', slotsAskRestart:'Redémarrer…', slotsRetry:'Réessayer…', slotsKeepRunning:'Ne plus redémarrer', slotsRestartNow:'Redémarrer maintenant ?', slotsRestartLater:'Redémarrer quand les cartes auront fini ?', slotsChats:'Les discussions en cours seront coupées : le redémarrage ne les attend pas.', slotsTarget:'Quoi redémarrer', slotsTargetHermes:'Hermes', slotsTargetVm:'Toute la machine', slotsThenResume:'Relancer les cartes ensuite', slotsRestartHermes:'Redémarrer Hermes', slotsRestartVm:'Redémarrer la machine', slotsResumeFixed:'Reprendre ({count} postes)', slotsResumeAuto:'Reprendre (Auto)', slotsResume:'Reprendre', deskCloses:'ferme après cette carte', deskFree:'libre', desksCloseOne:'{count} poste ferme après sa carte', desksCloseOther:'{count} postes ferment après leur carte', desksClosedOne:'{count} poste fermé', desksClosedOther:'{count} postes fermés', queueBlocked:'{agents} · bloqué · {queued}', rackReviewOne:'en revue', rackReviewOther:'en revue',
      sceneFailed:'Cette vue n’a pas pu se charger : Line s’affiche à la place.', sceneAllProjects:'Montrer tous les projets', houseEnlarge:'Agrandir', houseReduce:'Réduire', houseLabelReady:'Prêtes · {count}', houseLabelScheduled:'Planifiées · {count}', houseLabelWork:'Au travail · {count}/{max}', houseLabelWorkOpen:'Au travail · {count}', houseLabelMine:'À toi · {count}', houseLabelBlocked:'Autres bloquées · {count}', houseLabelExit:'Sortie', houseMore:'{count} de plus, agrandis pour les voir', houseLater:'{count} autres planifiées plus tard', houseDo_write:'écrit', houseDo_run:'lance une commande', houseDo_read:'lit', houseDo_browse:'cherche sur le web', houseDo_delegate:'a délégué', houseDo_think:'réfléchit', houseDo_idle:'silencieux depuis un moment', houseStale:'sans nouvelles', houseMine:'à toi', houseMineSince:'à toi depuis {time}', houseBlocked:'bloquée', houseBlockedSince:'bloquée depuis {time}', houseScheduled:'planifiée', houseUntil:'prévue {date}', houseReady:'prête : {reason}', houseReadyBare:'prête', housePerProfile:'Chaque profil est limité à {cap} cartes à la fois : les {max} postes ne se remplissent qu’avec plusieurs profils.', houseAdvised:'Hermes conseille {count} postes au plus pour la mémoire de cette machine.',
      queueUnknownLimit:'{agents} · limite globale inconnue · {queued}', queueTitle:'File', queueField:'{label} : ', queueSince:'depuis {time}', queueHeadline:'{agents} sur {max} · {queued}', queueFull:'{agents} sur {max} : limite atteinte · {queued}', queueAgentsOne:'{running} agent au travail', queueAgentsOther:'{running} agents au travail', queueQueuedZero:'aucune carte en file', queueQueuedOne:'{ready} carte en file', queueQueuedOther:'{ready} cartes en file', queueReady:'Prêtes sans agent', queueStale:'Sans nouvelles depuis {hours}\u00a0h', queueSeen:'dernier signe il y a {hours}\u00a0h', queueQuota:'En attente de quota', queueOther:'autre fournisseur : {alias}', queueAssignee:'Profil', queueCreated:'Créée', queueStarted:'Démarrée', queueHeartbeat:'Dernier signe', queueParents:'Cartes parentes', queueFailure:'Dernier échec', queueBody:'Description', queueComments:'Derniers commentaires', queueKanban:'Ouvrir le Kanban', sheetOpen:'Ouvrir la fiche « {title} »', sheetComments:'Commentaires', sheetNoComments:'Aucun commentaire.', sheetAttachments:'Pièces jointes', sheetHistory:'Historique', sheetCompleted:'Terminée', sheetDownload:'Télécharger {name}', sheetDownloadAll:'Tout télécharger', sheetPreparing:'Préparation…', sheetDownloadAllTitle:'Télécharger les {count} pièces jointes (zip)', sheetZoomClose:'Fermer l’image', sheetZoomIn:'Zoomer', sheetZoomOut:'Dézoomer', sheetZoomFit:'Ajuster à l’écran',                 pluginDescription:"Ça en est où ? Produits publics, ce qui est à toi, les projets et leur frise.",
      listEmpty:"Rien ici.", listNoProject:"Des cartes sans projet.", listSteward:"{who} les rattache.", listIdeas:"Des idées restées sans suite. Reprendre, mettre de côté ou abandonner.", listUntil:"jusqu’au {date}", listWaitingOne:"{count} question en attente", listWaitingOther:"{count} questions en attente", countWaiting:"à toi", countDeliveredOne:"livrée aujourd’hui", countDeliveredOther:"livrées aujourd’hui", countSort:"à trier",
      offSite:"Pas de site branché", offAdmin:"Pas d’admin déclarée", offAnalytics:"Pas d’analytics branché", offLogs:"Pas de logs déclarés", offDatabase:"Pas de base déclarée", offUsers:"Pas de page utilisateurs déclarée", offRepo:"Pas de dépôt distant", linkDatabase:"Base de données", linkUsers:"Utilisateurs", linkRepo:"Dépôt", statusWaiting:"À toi", statusProgress:"Avance", statusNone:"Rien de prévu", projectNothing:"Rien.", newThread:"Nouveau thread", newThreadTitle:"Nouvelle session Hermes dans {folder}", newThreadFailed:"Impossible d'ouvrir une session : {error}", goal:"Objectif", goalUndefined:"Objectif à définir", recentThreads:"Threads récents", noThreads:"Aucun thread dans ce projet pour l’instant.", threadsFailed:"Threads indisponibles : {error}", threadUntitled:"Thread sans titre", newCard:"Nouvelle carte", cardTitle:"Titre", cardText:"Texte (facultatif)", cardCreate:"Créer la carte", cardCreating:"Création…", cardCreated:"Carte créée :", projectCardCreated:"Carte créée en triage sur {board}. Rien n’est assigné ni lancé.", cancel2:"Annuler", comTodoOne:"1 post à valider", comTodoOther:"{count} posts à valider", projectWaitingHere:"À toi sur ce projet ", projectNoWaiting:"Rien n’attend de toi sur ce projet.", projectWork:"Le travail", projectOthers:"Attend quelqu’un d’autre", projectCheckpoints:"Les points de contrôle", projectCheckpointsAria:"Points de contrôle", figuresHow:"Comment c’est calculé", figuresEmpty:"Rien de mesuré pour l’instant.", figuresEmptyMany:"Rien de mesuré sur {count} produits.", projectRetry:"Réessayer", projectTimeline:"La frise", projectPark:"Mettre ce projet de côté", projectParkHelp:"Il quitte les Dernières nouvelles ; ses questions restent dans « À toi ».", projectUnavailable:"{label} indisponible : {reason}", projectMissingSentinel:"Pas encore renseigné",
      overviewNext:"Choisir une carte", overviewNews:"Dernières nouvelles", overviewHistory:"Voir l’historique",
      metricDaysValue:"{value} j", metricDeliveries:"Livraisons", metricPerDay:"{value} / jour", metricPerDayShort:"{value} / j", metricDeliveredIn:"{count} en {days} j", metricDeliveredOne:"carte livrée", metricDeliveredOther:"cartes livrées", metricCardOne:"carte", metricCardOther:"cartes", metricLeadTime:"De l’idée à la livraison", metricLeadTimeSub:"médiane, de la carte créée à la carte livrée", metricWaiting:"Attente de toi", metricWaitingSubOne:"médiane, sur {count} répondue", metricWaitingSubOther:"médiane, sur {count} répondues", metricQuestionOne:"question", metricQuestionOther:"questions", metricRetry:"Taux de reprise", metricRetriesOne:"{reprises} essai sur {essais} à reprendre", metricRetriesOther:"{reprises} essais sur {essais} à reprendre", metricNoRetries:"aucun essai répondu", metricOutOf:"{reprises} sur {essais}", metricAria:"Livraisons, délais, attente et reprises", metricPace:"LE RYTHME", metricOver:"sur ", metricPeriod:"Période des quatre chiffres", metricCurves:"courbes sur 14 j", metricByProject:"{label} par projet", metricEmpty:"Rien sur cette période.",
      historyWidth:"Largeur du panneau", historyBack:"Retour", history:"Historique", historyProjects:"Tous les projets", historyEmpty:"Aucune livraison sur cette période.", historyPrevious:"Jour précédent", historyNext:"Jour suivant", historySearch:"Rechercher un projet", historyClear:"Effacer les projets", historyMany:"{count} projets", definitionMissing:"Définition absente du pilotage.json du produit", figureSource:"Source : {source} · 7 derniers jours comparés aux 7 précédents · lu à {time}", usageSource:"Source : {source}",
      timelineEmpty:"Rien de livré hier ni aujourd’hui.", deliveriesOne:"{count} livraison", deliveriesOther:"{count} livraisons",
      comPlanned:"Communications prévues", comSynchronize:"Synchroniser", comNotSynced:"Pas encore relu dans Buffer", comSyncFailed:"Synchronisation impossible.", comEmpty:"Aucune communication prévue.", comFirst:"Déjà en premier", comLast:"Déjà en dernier", comApprovedShort:"Validé · part 7 j avant", comNoDate:"sans date", comRemove:"Retirer", comSyncLater:"Synchronisation impossible à lancer maintenant. Les changements en attente seront appliqués à la prochaine vérification horaire.", comSyncContinues:"La synchro continue en arrière-plan.", comSyncAt:"Synchro terminée à {time}", comCheckedAt:"Relu dans Buffer à {time}", comTodoOne:"{count} à valider", comTodoOther:"{count} à valider", comReviewCount:"À valider ({count})", comMoveBefore:"Passer avant « {hook} »", comMoveAfter:"Passer après « {hook} »", comRead:"Lire « {hook} »", comRemoveConfirm:"Retirer ce post de {channel} ? Il redevient un brouillon dans Buffer, rien n’est supprimé.",
      comScheduled:"Programmé", comApprovedFull:"Validé · part 7 j avant sa date", comReview:"À valider", comImage:"Visuel du post", comText:"Texte du post", comSync:"Synchro Buffer…", comEdited:"Corrigé dans Buffer. ", comValidated:"Validé : Buffer le programmera 7 jours avant sa date.", comSave:"Enregistrer dans Buffer", comSaveApprove:"Enregistrer et valider", comApprove:"Valider", comCharactersOne:"{count} caractère", comCharactersOther:"{count} caractères", comDiscard:"Écarter", comDiscardAsk:"Écarter ce post ?", comRestore:"Remettre", comDiscardedCount:"Écartés ({count})", comDiscardedShort:"Écarté", comDiscardHelp:"Sort de « À valider » ; le brouillon reste dans Buffer.",
      rackRunningOne:'en cours', rackRunningOther:'en cours', rackReadyOne:'prête', rackReadyOther:'prêtes', rackBlockedOne:'bloquée', rackBlockedOther:'bloquées', rackDoneOne:'livrée', rackDoneOther:'livrées', rackInDays:' en {days} j', rackDelivered:'livré {time}', rackNoDelivery:'aucune livraison', rackQuestionOne:'1 question pour toi', rackQuestionOther:'{count} questions pour toi', rackSort:'À trier', rackUnassigned:'Hors projet', rackParked:'De côté', rackProjects:'Projets', rackAsOf:'situation à {time}', configWarnings:'pilotage.yaml ignoré :', rackOverview:'Vue d’ensemble', rackNews:'Tableau des départs · Dernières nouvelles →', rackDeliveredIn:'livrées en', rackPeriod:'Période comptée pour les cartes livrées', rackDays:'{days} j', rackWaiting:'À toi', rackInProgress:'En cours', rackRecent:'Livré récemment', rackGrounded:'Au sol',
      visitToday:'Depuis ta visite d’aujourd’hui {time}', visitYesterday:'Depuis ta visite d’hier {time}', visitDay:'Depuis ta visite du {date}, {time}', visitDoneOne:'{count} livrée', visitDoneOther:'{count} livrées', visitMeOne:'{count} en attente de toi', visitMeOther:'{count} en attente de toi', visitBlockedOne:'{count} bloquée', visitBlockedOther:'{count} bloquées', visitNewOne:'{count} nouvelle', visitNewOther:'{count} nouvelles', visitSeen:'Tout marquer comme vu', visitPill:'{parts} depuis ta visite', visitOnly:'Seulement ce qui a changé', visitNothing:'Rien n’a changé depuis ta visite.',
      todayAt:'aujourd’hui, {time}', yesterday:'hier', today:'Aujourd’hui', Yesterday:'Hier', timeSeparator:' h ',
      copy:'Copier « {value} »', copied:'Copié', copyFailed:'Copie impossible', copyCard:'Copier {ref} (à coller dans le Kanban)',
      running:'En cours', ready:'Prête', todo:'À faire', review:'En revue', blocked:'Bloquée', triage:'À trier', scheduled:'Reportée', done:'Terminée',
      doneMessage:'C’est fait.', parkMenu:'Mettre de côté ▾', month1:'1 mois', month3:'3 mois', never:'Jamais', undated:'Sans date', resume:'Reprendre', abandon:'Abandonner', restart:'Relancer', reassign:'Réaffecter', park:'Mettre de côté', since:'depuis {time}',
      replyPlaceholder:'Ta réponse, elle repart avec la carte', abandonPlaceholder:'Pourquoi abandonner ?', sendUnblock:'Envoyer et débloquer', replyOk:'Répondre OK et débloquer', confirmAbandon:'Confirmer l’abandon', chooseProfile:'Choisir un profil',
      request:'Une demande', requestQuestion:'Une demande\u00a0?', requestOpen:'Une demande ?', close:'Fermer', cancel:'Annuler', requestSent:'Demande envoyée.', requestFollowup:'Si une précision est nécessaire, la question arrivera dans « À toi ».', cardPrefix:'Carte ', another:'Une autre', requestPlaceholder:'Ce que tu veux voir changer, avec tes mots', project:'Projet', noProject:'Sans projet', sending:'Envoi…', send:'Envoyer',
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
  const logoStore = new Map(Object.entries(snapshot.get('logos') || {})), logoListeners = new Set(), logoWaiting = new Set();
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
    for (const p of projects) if (p.logo && !logoStore.has(p.slug)) logoWaiting.add(p.slug);
    logoNotify();
    if (!logoPending) {
      const revision = logoRevision;
      logoPending = SDK.fetchJSON(API+'logos').then(r=>{
        if (revision !== logoRevision) return;
        logoStore.clear(); Object.entries(r.logos || {}).forEach(([slug,value])=>logoStore.set(slug,value)); saveLogos();
      }).catch(()=>{}).finally(()=>{logoPending=null; logoWaiting.clear(); logoNotify();});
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
      : logoWaiting.has(slug) ? sk('100%','logo-loading') : h('svg',{viewBox:'0 0 32 32'},h('path',{d:pattern.d,fill:pattern.color}),h('text',{x:16,y:17,textAnchor:'middle',dominantBaseline:'central',className:'logo-initials'},projectInitials(name))));
  }
  // Model summaries are shared by all mounted card rows and refreshed only while visible.
  const modelCache = new Map(), modelPending = new Map(), modelFlights = new Set();
  let modelBatchTimer = null;
  const modelTurns = count => t(count === 1 ? 'modelTurnOne' : 'modelTurnOther',{count});
  const thinkingKey = level => ['thinkingLight','thinkingNormal','thinkingIntense'][level - 1];
  function modelSummary({models = [],unmeasured = 0}) {
    const parts = models.map(m => {
      const level = thinkingKey(m.thinking), effort = m.efforts && m.efforts.length ? ' (' + t('modelEffort',{effort:m.efforts.join(', ')}) + ')' : '';
      return [m.model,modelTurns(m.turns) + (!level ? effort : ''),level && t(level).toLowerCase() + effort,m.tokens && t('modelTokens',{count:indValue(m.tokens,'compact')})].filter(Boolean).join(' · ');
    });
    if (parts.length && unmeasured) parts.push(t('unmeasured') + ' · ' + modelTurns(unmeasured));
    return parts.join('\n') || t('modelNotMeasured'); // one model per line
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
    return h('span',{ref:node,className:'card-models' + (!result ? ' card-models-loading' : ''),role:!result ? 'status' : undefined,'aria-label':!result ? t('sheetLoading') : undefined},!result ? sk('240px','card-models-sk') : result.error ? t('modelReadFailed') : modelSummary(result.value));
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
    const thumbs = (images.length>0 || reading) && h('div',{className:'composer-images'},...images.map((image,i)=>h('div',{className:'composer-thumb',key:i},h('img',{src:image.preview,alt:''}),h('button',{type:'button',className:'composer-remove','aria-label':t('removeImage'),title:t('removeImage'),disabled:busy,onClick:()=>remove(i)},'×'))),reading && loadingBox(t('sheetLoading'),'composer-thumb composer-reading',sk('100%','composer-reading-sk')));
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

  function Ask({projects, reload, loading}) {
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
            h(ProjectPicker,{loading,projects:[{slug:'',name:t('noProject')},...projects],selected:[project],onChange:values=>setProject(values[0]),open:pickerOpen,setOpen:setPickerOpen,single:true,disabled:pending,onKeyboardSelect:()=>area.current && area.current.focus()})),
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
    if (only && products && !list.length) return null;   // not a public product: no figures to show
    return h('section',{className:'section departure-board' + (only ? ' board-single' : '')},
      h('div',{className:'section-head'},
        h('div',null,h('h2',null,only ? t('figures') : t('departures')),
          h('p',{className:'caption'},t('lastSeven'),!allEmpty && h('span',{className:'board-legend'},t('legend')))),
        button(t('refresh'),onRefresh,'btn',loading),
        products && loading && loadingBox(t('sheetLoading'),'board-refresh',sk('100%'))),
      error && h('p',{role:'alert'},text(error)),
      allEmpty && h('p',{className:'figures-empty'},only ? t('figuresEmpty') : t('figuresEmptyMany',{count:list.length}),!only && h('small',null,text(list.map(p => p.name).join(' · ')))),
      !allEmpty && h('div',{className:'board-head','aria-hidden':true},h('span',null,t('product')),...metrics.map(([key, label]) => h('span',{key,title:key === 'actions' ? undefined : (list.map(p => (p.kpis || {})[key]).find(k => k && k.about && k.about.counts) || {}).about?.counts || (t(label) + ' · ' + (((list[0] || {}).kpis || {})[key]?.about?.source || ''))},t(label)))),
      !allEmpty && (!products ? (error ? null : loadingBox(t('sheetLoading'),'board-loading',...Array.from({length:only ? 1 : 3},(_,i) => h('div',{key:i,className:'board-row'},
        !only && h('div',{className:'board-name'},sk('70%','board-sk-name')),
        ...metrics.map(([key]) => h('div',{key,className:'board-cell'},h('span',{className:'board-label'},sk('70%','board-sk-label')),sk('55%','board-sk-value'),sk('75%','board-sk-prev')))))))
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
  let comLast = null;
  function useComTodo(enabled, stamp) {
    const [count, setCount] = useState(null), [error,setError] = useState(false), [attempt,setAttempt] = useState(0);
    useEffect(() => {
      if (!enabled) return undefined;
      let live = true;
      SDK.fetchJSON(API + 'communications').then(r => { if (live) { comLast = r; setCount(comTodoCount(r)); setError(false); } }).catch(() => { if (live) { setCount(null); setError(true); } });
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
          comTodo === null && !comError && loadingBox(t('sheetLoading'),'strip-badge-loading',sk('26px','strip-badge-sk')),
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
        ...(post.assets || []).filter(a => safe(a.url)).map((a,i) => a.type === 'image' || a.type === 'video' ? h(CommunicationMedia,{key:i,asset:a,poster:safe(a.thumbnail) ? a.thumbnail : undefined}) : null),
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
  function CommunicationMedia({asset, poster}) {
    const [loading,setLoading] = useState(asset.type === 'image' || !!poster);
    useEffect(() => {
      setLoading(asset.type === 'image' || !!poster);
      if (asset.type !== 'video' || !poster) return undefined;
      const probe = new Image(); probe.onload = probe.onerror = () => setLoading(false); probe.src = poster;
      return () => { probe.onload = probe.onerror = null; };
    }, [asset.url, asset.type, poster]);
    return h('div',{className:'comms-media' + (loading ? ' is-loading' : '')},
      loading && loadingBox(t('sheetLoading'),'comms-media-loading',sk('100%','comms-media-sk')),
      asset.type === 'image' ? h('img',{src:asset.url,alt:t('comImage'),onLoad:()=>setLoading(false),onError:()=>setLoading(false),style:loading ? {visibility:'hidden',position:'absolute'} : null}) :
        h('video',{controls:true,preload:'none',poster,src:asset.url}));
  }
  function Communications({scope, onPick}) {
    const [data,setData] = useState(comLast), [error,setError] = useState(''), [busy,setBusy] = useState('');
    const [onlyTodo,setOnlyTodo] = useState(false), [showDiscarded,setShowDiscarded] = useState(false), [selected,setSelected] = useState(null), [syncing,setSyncing] = useState(false), [syncMessage,setSyncMessage] = useState(''), [confirming,setConfirming] = useState(null);
    const load = useCallback(async () => {
      try { const result = await SDK.fetchJSON(API + 'communications'); comLast = result; setData(result); setError(''); window.dispatchEvent(new CustomEvent('pilotage-com-todo',{detail:comTodoCount(result)})); return result; }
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
    if (scope !== 'all' && data && !inScope.length && !error && !syncing && !selected) return null;
    const groups = {};
    posts.forEach(p => { const day = p.due_at ? dayKey(new Date(p.due_at)) : ''; (groups[day] || (groups[day] = [])).push(p); });
    const channel = c => ({linkedin:'LinkedIn',x:'X',facebook:'Facebook',instagram:'Instagram'}[c] || c);
    const movePosts = scoped.filter(p => p.due_at && Date.parse(p.due_at) >= now).sort((a,b) => Date.parse(a.due_at) - Date.parse(b.due_at));
    return h('section',{className:'section communications'},scope !== 'all' && h('h2',null,t('comPlanned')),
      h('div',{className:'comms-toolbar'},h('button',{type:'button',className:'btn',disabled:syncing,onClick:manualSync},icon('refresh-cw'),t('comSynchronize')),
        (!data && !error || syncing) ? loadingBox(t('sheetLoading'),'caption comms-caption-loading',sk('200px')) : data && h('span',{className:'caption'},(data.synced_at ? t('comCheckedAt',{time:fmt(new Date(data.synced_at * 1000),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}) : t('comNotSynced')) + ' · ' + t(todoCount > 1 ? 'comTodoOther' : 'comTodoOne',{count:todoCount})),
        data ? h('button',{type:'button',className:'btn','aria-pressed':!!onlyTodo && !listing,onClick:() => { setOnlyTodo(!onlyTodo || !!listing); setShowDiscarded(false); }},icon('done'),t('comReviewCount',{count:todoCount})) : !error && h('button',{type:'button',className:'btn comms-review-loading',disabled:true,'aria-label':t('sheetLoading')},sk('100px')),
        discarded.length > 0 && h('button',{type:'button',className:'btn','aria-pressed':!!listing,onClick:() => setShowDiscarded(!listing)},icon('minus'),t('comDiscardedCount',{count:discarded.length}))),
      syncMessage && h('p',{role:data && data.error === syncMessage ? 'alert' : 'status'},data && data.error === syncMessage ? text(syncMessage) : syncMessage),
      selected && h(CommunicationDialog,{post:selected,items,close:() => setSelected(null),load}),
      confirming && h(ConfirmDiscard,{post:confirming,onCancel:() => setConfirming(null),onConfirm:() => { setConfirming(null); action('discard',{post_id:confirming.id},confirming.id); }}),
      (error || (data && data.error)) && h('p',{role:'alert'},text(error || data.error)),
      ...failures.map(i => { const p = all.find(p => touched(i,p.id)); return h('p',{role:'alert',key:i.id},text((p ? p.hook + ' : ' : '') + (i.error || t('comSyncFailed')))); }),
      !data && !error && loadingBox(t('sheetLoading'),'comms-day comms-loading',h('h3',null,sk('120px')),...Array.from({length:4},(_,i)=>h('div',{className:'comms-row',key:i},h('span',{className:'comms-time'},sk('40px')),h('span',{className:'comms-channel'},sk('70px')),h('span',{className:'comms-hook'},sk('80%')),h('span',{className:'comms-status'},sk('65px')),h('span',{className:'comms-moves'},sk('80px'))))),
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
  function TimelineSkeleton({rows=5, projects=true}) {
    return loadingBox(t('sheetLoading'),'timeline-skeleton timeline-day',
      h('h3',null,sk('160px')),
      ...Array.from({length:rows},(_,i)=>h('div',{className:'timeline-line',key:i},
        projects && h('span',{className:'news-project'},sk('80%')),
        h('span',{className:'timeline-text'},sk('90%'),sk('65%')),
        h('span',{className:'timeline-id'},sk('72px')))));
  }
  function ProjectPicker({projects, selected, onChange, open, setOpen, single, disabled, onKeyboardSelect, loading}) {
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
        h('div',{className:'picker-options',id:single?'request-project-options':undefined,role:single?'listbox':undefined},...matches.map((p,i)=>single ? h('button',{type:'button',key:p.slug,id:'request-project-option-'+i,role:'option',className:'btn picker-choice','aria-selected':i===active,'data-chosen':selected.includes(p.slug),onMouseMove:()=>setActive(i),onClick:()=>choose(p)},text(p.name)) : h('label',{key:p.slug},h('input',{type:'checkbox',checked:selected.includes(p.slug),onChange:e=>onChange(e.target.checked ? [...selected,p.slug] : selected.filter(s=>s!==p.slug))}),text(p.name))),loading && loadingBox(t('sheetLoading'),'picker-loading',...Array.from({length:4},(_,i)=>h('div',{className:'picker-loading-row',key:i},sk('75%')))))));
  }
  function HistoryPanel({initialProject, projects, close, onPick, loading}) {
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
        h('header',{className:'history-header'},h('h2',{id:'history-title'},t('history')),h(ProjectPicker,{loading,projects,selected,onChange:filter,open:pickerOpen,setOpen:setPickerOpen}),h('button',{type:'button',className:'btn history-close','aria-label':t('close'),onClick:close},'×'),
          h('div',{className:'history-date'},h('button',{type:'button',className:'btn','aria-label':t('historyPrevious'),disabled:busy || !result || !result.previous,onClick:()=>setDay(result.previous)},'←'),h('span',{'aria-live':'polite'},result && result.day ? fmt(new Date(result.day+'T12:00:00Z'),{weekday:'long',day:'numeric',month:'long'}) : busy && !error ? sk('160px') : '—'),h('button',{type:'button',className:'btn','aria-label':t('historyNext'),disabled:busy || !result || !result.next,onClick:()=>setDay(result.next)},'→'))),
        h('div',{className:'history-body'},error ? h('p',{role:'alert'},text(error)) : busy ? h(TimelineSkeleton,{rows:5,projects:true}) :
          result && !result.items.length ? h('p',{className:'none'},t('historyEmpty')) :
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
        w ? h('small',{className:'pulse-sub'},text(m.sub(w, metrics.days))) : metricPending && h('small',{className:'pulse-sub'},sk('75%','pulse-sub-sk')),
        w ? h(Curve,{values:metrics.curve.map(m.curve),days:Math.min(metrics.days, 14)}) : metricPending && sk('100%','pulse-curve pulse-curve-sk'))),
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
    const w = d && d.window, first = d && !w && (d.warming || d.pending);
    return ['without_owner','autonomy','parallelism','tokens_per_card'].map(key => {
      const f = IND_FIELDS[key], goal = indGoal(d,key), missed = !d?.pending && indMissed(d).includes(key);
      const sub = key === 'without_owner' && w && w.without_owner != null && w.deliveries != null ? t('indOf',{n:num(w.without_owner,0),total:num(w.deliveries,0)}) : key === 'autonomy' && w && w.requests ? t('indRequest' + plural(w.requests),{count:num(w.requests,0)}) : '';
      const daily = d && Array.isArray(d.daily) ? d.daily.map(row=>indRead(row,key)) : [];
      return h('div',{key,className:'pulse-tile pulse-indicator'},h('span',{className:'pulse-label'},text(t(f.short || f.label))),
        h('b',{className:'pulse-value' + (missed ? ' ind-missed' : '')},first ? sk('60%','sk-title') : text(indValue(indRead(w,key),f.kind))),
        sub && h('small',{className:'pulse-sub'},text(sub)), goal && h('small',{className:'pulse-sub' + (missed ? ' ind-missed' : '')},text(goal + (missed ? ' · ' + t('indMissed') : ''))),
        first && h('small',{className:'pulse-sub'},sk('75%','pulse-sub-sk')),
        daily.length > 0 ? h(Curve,{values:daily,days:Math.min(daily.length,14)}) : first && sk('100%','pulse-curve pulse-curve-sk'));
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
    const image = /^image\//.test(att.content_type || ''), [src,setSrc] = useState(''), [error,setError] = useState(''), [loaded,setLoaded] = useState(false), [thumbFailed,setThumbFailed] = useState(false), [downloading,setDownloading] = useState(false);
    useEffect(() => {
      if (!image) return undefined;
      let live = true, url = '';
      SDK.fetchJSON(attachmentUrl(card, att.id)).then(v => { url = blobUrl(v); if (live) setSrc(url); else URL.revokeObjectURL(url); }).catch(e => { if (live) { setThumbFailed(true); setError(readError(e)); } });
      return () => { live = false; if (url) URL.revokeObjectURL(url); };
    }, [card.board, card.task_id, att.id]);
    async function download() {
      if (downloading) return;
      setDownloading(true); setError('');
      try {
        const url = src || blobUrl(await SDK.fetchJSON(attachmentUrl(card, att.id)));
        const a = document.createElement('a'); a.href = url; a.download = att.filename; document.body.appendChild(a); a.click(); a.remove();
        if (!src) setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (e) { setError(readError(e)); } finally { setDownloading(false); }
    }
    return h('li',{className:'sheet-att'},
      image && h('button',{type:'button',className:'sheet-thumb','aria-label':att.filename,disabled:!loaded,onClick:() => onZoom({src,name:att.filename})},!loaded && !thumbFailed && loadingBox(t('sheetLoading'),'sheet-thumb-loading',sk('100%','sheet-thumb-sk')),src && h('img',{src,alt:'',onLoad:()=>setLoaded(true),onError:()=>{setThumbFailed(true);setError(t('imageRead'));},style:loaded ? null : {display:'none'}})),
      h('div',{className:'sheet-att-meta'},h('span',{className:'sheet-att-name'},att.filename),
        h('button',{type:'button',className:'sheet-icon sheet-att-get','aria-label':t('sheetDownload',{name:att.filename}),title:t('sheetDownload',{name:att.filename}),disabled:downloading,'aria-busy':downloading,onClick:download},downloading ? sk('18px','sheet-icon-sk') : icon('download'))),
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
    // The stage is also the backdrop, so one press handler serves both. The picture takes the capture: captured by
    // the stage, a double click would land on the stage and no longer toggle the zoom.
    const back = backdrop(close);
    const down = e => { back.onPointerDown(e); if (e.target !== img.current) return; e.target.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, {x:e.clientX, y:e.clientY}); };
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
      h('div',{className:'sheet-zoom-stage' + (view.s > 1 ? ' zoomed' : ''),ref:stage,onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up,onClick:back.onClick,
          onDoubleClick:e => e.target === img.current && at(e.clientX, e.clientY, live.current.s > 1 ? 1 : 2.5)},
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
    const [editing,setEditing] = useState(false), [models,setModels] = useState(null), [modelsLoading,setModelsLoading] = useState(false);
    const panel = useRef(null), file = useRef(null), active = useRef(true), modelsPending = useRef(false);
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
    const statusMenu = () => h(Menu,{leading:stateIcon(card.status),label:(CARD_STATUS[card.status] || card.status) + ' ▾',disabled:busy},...['triage','todo','ready','running','blocked','review','done'].map(s=>h('button',{key:s,type:'button',className:'btn' + (s === card.status ? ' on' : ''),'aria-current':s === card.status ? 'true' : undefined,disabled:busy || (s !== card.status && ['running','review'].includes(s)),title:['running','review'].includes(s) && s !== card.status ? t('sheetLocked') : '',onClick:()=>move(s)},stateIcon(s),text(CARD_STATUS[s] || s))));
    const modelLabel = task && [task.model_override,task.provider_override,task.reasoning_effort].filter(Boolean).join(' · ') || t('sheetProfileDefault');
    return h('div',Object.assign({className:'comms-overlay'},backdrop(close)),
      h('div',{className:'comms-dialog queue-sheet card-sheet',ref:panel,role:'dialog','aria-modal':'true','aria-label':item.title || item.task_id,tabIndex:-1,onClick:e=>e.stopPropagation(),onKeyDown:e=>{if(e.key!=='Escape') return; e.stopPropagation(); if (zoom) setZoom(null); else close();}},
        h('header',{className:'sheet-head'},h('div',{className:'sheet-head-row'},
          h('h2',null,...(!card && !item.title && !error ? [sk('60%','sheet-title-sk')] : linked(card ? card.title : item.title || item.task_id))),h('div',{className:'sheet-tools'},
          h(CopyButton,{value:item.task_id,label:String(item.task_id).replace(/^t_/, '').slice(0,6),cls:'card-id sheet-id sheet-number-copy',title:t('copyCard',{ref:ref(item.board,item.task_id)})}),card && h(Menu,{iconName:'more',ariaLabel:t('moreActions'),disabled:busy},
            button(t('sheetCopyId'),()=>copyText(item.task_id)),button(t('sheetCopyTitle'),()=>copyText(card.title)),button(t('sheetArchive'),async()=>{if(await write('card/archive',{})) close();})),
          h('button',{type:'button',className:'btn sheet-close','aria-label':t('close'),onClick:close},icon('xmark')))),
          h(CardModels,{board:item.board,task_id:item.task_id}),(card || !error) && h('div',{className:'sheet-status-mobile'},h('div',{className:'sheet-meta-label'},t('sheetStatus')),card ? statusMenu() : sk('100%','sheet-status-sk'))),
        error && h('p',{role:'alert',className:'sheet-error'},text(error)),
        message && h('p',{role:'status',className:'sheet-error'},text(message)),
        !card && !error && loadingBox(t('sheetLoading'),'sheet-loading sheet-columns',h('div',{className:'sheet-main'},...[30,45].flatMap(head=>[sk(head+'%','sk-title'),...[90,95,85,65].map(w=>sk(w+'%'))])),h('aside',{className:'sheet-aside'},h('div',{className:'sheet-status-aside'},sk('60px'),sk('100%','sheet-status-sk')),...[80,70,85].map(w=>sk(w+'%','sk-title')))),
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
            h('div',{className:'sheet-status-aside'},meta('sheetStatus',statusMenu())),
            meta('queueAssignee',h(Menu,{label:(task.assignee || t('sheetUnassigned')) + ' ▾',disabled:busy},...profiles.map(p=>button(p,()=>write('reassign',{assignee:p}),'btn',busy)))),
            meta('sheetPriority',task.priority),task.status === 'blocked' && meta('sheetBlockReason',task.block_kind),task.block_recurrences > 0 && meta('sheetRecurrences','×' + task.block_recurrences),task.consecutive_failures > 0 && meta('sheetFailures',task.consecutive_failures),
            meta('queueFailure',task.last_failure_error && h('span',{className:'sheet-mono queue-pre'},...linked(task.last_failure_error))),
            meta('sheetWorkspace',task.workspace_path && h('div',{className:'sheet-ws'},h('div',null,task.workspace_kind && task.workspace_kind !== 'dir' && h('span',{className:'queue-chip sheet-badge'},text(task.workspace_kind)),h('span',{className:'sheet-mono sheet-ws-path'},text(task.workspace_path))),h(CopyButton,{value:task.workspace_path,cls:'card-id sheet-copy'}))),
            meta('plannedModel',h('div',{onClick:e=>{const toggle=e.target.closest('button[aria-expanded]'); if (!toggle || toggle.getAttribute('aria-expanded') !== 'false' || models || modelsPending.current) return; modelsPending.current=true; setModelsLoading(true); SDK.fetchJSON(API + 'card/models').then(setModels).catch(e=>setMessage(readError(e))).finally(()=>{modelsPending.current=false;setModelsLoading(false);});}},h(Menu,{label:modelLabel + ' ▾',disabled:busy},
              button(t('sheetProfileDefault'),()=>write('card/edit',{model_override:null,provider_override:null,reasoning_effort:null}),'btn',busy),
              modelsLoading && loadingBox(t('sheetLoading'),'sheet-models-loading',...Array.from({length:4},(_,i)=>h('div',{className:'sheet-model-loading-row',key:i},sk('85%')))),
              ...modelItems.flatMap(p=>(p.models || []).map(m=>{const name = typeof m === 'string' ? m : m.id || m.model || m.name; return name && button(p.label + ' · ' + name,()=>write('card/edit',{model_override:name,provider_override:p.slug}),'btn',busy);}))))),
            Object.prototype.hasOwnProperty.call(card,'models') && meta('modelsUsed',h('details',{className:'sheet-model-runs'},h('summary',null,t('modelsByRun')),(card.runs || []).length ? card.runs.map((run,i)=>h('div',{key:i,className:'sheet-model-run'},[run.started_at ? when(run.started_at) : '',run.profile,modelSummary(run)].filter(Boolean).join(' · '))) : h('div',null,t('modelNotMeasured')))),
            links.parents && links.parents.length > 0 && meta('sheetBlockedBy',chips(links.parents)),links.children && links.children.length > 0 && meta('sheetBlocks',chips(links.children)),
            meta('sheetCreatedBy',task.created_by),meta('queueCreated',task.created_at && h('span',{title:new Date(task.created_at * 1000).toLocaleString()},when(task.created_at))),task.status === 'running' && meta('sheetWorker',task.worker_pid),
            section('sheetAttachments',h('div',null,h('ul',{className:'sheet-atts'},...(card.attachments || []).map(a=>h(SheetAttachment,{key:a.id,card,att:a,onZoom:setZoom}))),h('input',{ref:file,type:'file',hidden:true,onChange:upload}),h('div',{className:'sheet-att-actions'},button(t('sheetAttach'),()=>file.current && file.current.click(),'btn',busy))),
              (card.attachments || []).length >= 2 && h('button',{type:'button',className:'sheet-icon sheet-download-all',disabled:zipBusy,'aria-busy':zipBusy,'aria-label':zipBusy ? t('sheetPreparing') : t('sheetDownloadAllTitle',{count:card.attachments.length}),title:zipBusy ? t('sheetPreparing') : t('sheetDownloadAllTitle',{count:card.attachments.length}),onClick:downloadAll},zipBusy ? sk('18px','sheet-icon-sk') : icon('download')),true))),
        zoom && h(ZoomViewer,{zoom,close:()=>setZoom(null)})));
  }
  // The queue. Its cards by room: ready, scheduled, at work, waiting on the owner, other blocked.
  const HOUSE_KINDS = ['ready','scheduled','work','mine','blocked'];
  const houseKey = item => item.board + '\u0000' + item.task_id;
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
  const houseState = (item,kind) => kind === 'work' ? t(item.stale ? 'houseStale' : 'houseDo_' + (item.activity || 'think')) : kind === 'mine' ? t(item.since ? 'houseMineSince' : 'houseMine',{time:when(item.since)}) : kind === 'blocked' ? t(item.since ? 'houseBlockedSince' : 'houseBlocked',{time:when(item.since)}) + (item.reason ? ' · ' + text(item.reason) : '')
    : kind === 'scheduled' ? t(item.until ? 'houseUntil' : 'houseScheduled',{date:when(item.until)}) : item.reason ? t('houseReady',{reason:item.reason}) : t('houseReadyBare');
  const openItem = (item, onPick) => item.anonymous ? item.project_slug && onPick && onPick(item.project_slug) : cardOpener && cardOpener({board:item.board,task_id:item.task_id,title:item.title});
  const itemLabel = (item, kind, closes) => text(item.title) + ' — ' + text(item.project) + ' · ' + houseState(item,kind) + (closes ? ' · ' + t('deskCloses') : '');
  // The desks to draw: `open` take a new card, the others are dark or close after their card.
  function desksOf(data, status) {
    const max = status ? status.limit : data.limit.max, blocked = status ? status.mode === 'blocked' : data.limit.max_spawn === 0;
    return {max, blocked, open:blocked ? 0 : max, drawn:Math.max(max || 0,(status && status.auto && status.auto.max) || 0)};
  }
  // The running cards whose desk closes behind them: those past the open number, highest desks first.
  const closingCards = (work, open) => new Set(work.map(houseKey).sort((a,b) => houseDesks.get(b) - houseDesks.get(a)).slice(0,Math.max(0,work.length - open)));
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
    const seats = house.work.map(item => houseDesks.get(houseKey(item))), total = Math.max(1,desks.drawn,max,...seats.map(n => n + 1)), closing = closingCards(house.work,max);
    return {max,seats,total,closing};
  }
  // The number of desks: one setting, fixed, automatic or blocked, from the queue API.
  // Draft changes are applied together; a restart asks first.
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
    const stops = Array.from(root.querySelectorAll('button:not(:disabled),input,a[href]')), first = stops[0], end = stops[stops.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
  }
  // − number +. An out-of-range number never reaches the draft; `onWrong` tells the panel.
  function Stepper({name, label, value, min, max, step = 1, unit, onChange, onWrong}) {
    const [typed,setTyped] = useState(null), [left,setLeft] = useState(false), id = 'slots-' + name;
    const number = typed == null ? value : /^\s*\d+\s*$/.test(typed) ? Number(typed) : NaN, invalid = typed != null && !(number >= min && number <= max), wrong = invalid && left;
    const move = by => { setTyped(null); setLeft(false); onWrong(name,false); onChange(value == null ? min : Math.max(min,Math.min(max,value + by))); };
    return h('div',{className:'slots-field'},h('label',{htmlFor:id},label),
      h('div',{className:'slots-step'},
        h('button',{type:'button','aria-label':t('slotsMinus',{label}),disabled:value == null || value <= min,onClick:() => move(-step)},'−'),
        h('input',{id,name,type:'text',inputMode:'numeric',autoComplete:'off','aria-invalid':wrong || undefined,'aria-describedby':wrong ? id + '-wrong' : undefined,value:typed == null ? value == null ? '' : String(value) : typed,
          onChange:e => { const s = e.target.value, n = /^\s*\d+\s*$/.test(s) ? Number(s) : NaN, bad = !(n >= min && n <= max); setTyped(s); setLeft(false); onWrong(name,bad); if (!bad) onChange(n); },onBlur:() => { if (invalid) setLeft(true); else setTyped(null); },onKeyDown:e => { if (e.key === 'Enter' && invalid) { e.preventDefault(); setLeft(true); } if (e.key === 'Escape' && invalid) { e.preventDefault(); e.stopPropagation(); setTyped(null); setLeft(false); onWrong(name,false); } }}),
        h('button',{type:'button','aria-label':t('slotsPlus',{label}),disabled:value != null && value >= max,onClick:() => move(step)},'+')),
      unit != null && h('span',{className:'slots-unit'},unit),
      wrong && h('p',{id:id + '-wrong',className:'slots-error',role:'alert'},t('slotsRange',{min,max})));
  }
  // What a change did, with its way back, at the bottom of the page.
  function SlotsSaid({busy, said, onUndo, onDismiss}) {
    return h(Fragment,null,h('div',{className:'undo-copy'},busy ? t('slotsSending') : said.error ? h('span',{role:'alert',className:'slots-error'},text(said.error)) : text(said.text)),
      !busy && said && said.back && h('button',{type:'button',className:'btn slots-undo-change',onClick:onUndo},t('undoAction')),
      !busy && said && said.error && onDismiss && h('button',{type:'button',className:'btn','aria-label':t('close'),onClick:onDismiss},'×'));
  }
  function SlotsPanel({status, busy, said, opener, onApply, onClose, limit, running, clearError}) {
    const panel = useRef(null), closing = useRef(onClose); closing.current = onClose;
    const [draft,setDraft] = useState({}), [wrong,setWrong] = useState({}), [reset,setReset] = useState(0);
    const current = slotsSetting(status), selected = draft.mode || current.mode, count = draft.count !== undefined ? draft.count : status.limit, auto = status.auto ? {...slotsAuto(status.auto),...draft.auto} : null;
    const setting = selected === 'fixed' ? {mode:'fixed',count} : selected === 'auto' ? auto ? {mode:'auto',auto:slotsAuto(auto)} : null : current.mode === 'blocked' ? current : {mode:'blocked',restart:null};
    const changed = !!setting && !(selected === 'fixed' && count == null) && JSON.stringify(setting) !== JSON.stringify(current), unavailable = !changed || busy || Object.values(wrong).some(Boolean);
    useEffect(() => {
      const on = panel.current.querySelector('[role=radio][tabindex="0"]'); if (on) on.focus({preventScroll:true});
      const runs = enter([panel.current]);
      const key = e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); closing.current(true); } };
      const out = e => { if (e.target.isConnected && panel.current && !panel.current.contains(e.target) && !(opener.current && opener.current.contains(e.target))) closing.current(false); };
      document.addEventListener('keydown',key); document.addEventListener('click',out);
      return () => { runs && runs.forEach(r => r.cancel()); document.removeEventListener('keydown',key); document.removeEventListener('click',out); };
    },[]);
    const edit = changes => { clearError(); setDraft(d => ({...d,...changes})); };
    const choose = mode => { if (mode === selected) return; setWrong({}); edit({mode,...(mode === 'fixed' && draft.count === undefined ? {count:status.limit ?? 1} : {})}); };
    const move = e => {
      const rows = Array.from(panel.current.querySelectorAll('[role=radio]')), at = rows.indexOf(e.currentTarget);
      const to = {ArrowDown:at + 1,ArrowRight:at + 1,ArrowUp:at - 1,ArrowLeft:at - 1,Home:0,End:rows.length - 1}[e.key];
      if (to != null) { e.preventDefault(); const next = rows[(to + rows.length) % rows.length]; choose(next.dataset.mode); next.focus(); }
    };
    const mode = (name,label) => h('button',{type:'button',role:'radio','aria-checked':selected === name,tabIndex:selected === name ? 0 : -1,'data-mode':name,className:'slots-mode' + (name === 'auto' && !auto ? ' unavailable' : ''),onClick:() => choose(name),onKeyDown:move},t(label));
    const onWrong = (name,bad) => { setWrong(w => ({...w,[name]:bad})); clearError(); };
    const editAuto = (key,value) => { clearError(); setDraft(d => ({...d,auto:{...d.auto,[key]:value}})); };
    const rule = (key,label,min,max,more) => h(Stepper,Object.assign({key,name:key,label:t(label),min,max,value:auto[key],onWrong,onChange:v => editAuto(key,v)},more));
    const share100 = (key,label,min,max) => rule(key,label,min,max,{value:Math.round(auto[key] * 100),step:10,unit:'%',onChange:v => editAuto(key,v / 100)});
    const reading = status.mode === 'auto' && selected === 'auto' && status.reading, share = v => v == null ? t('slotsNotMeasured') : t('slotsPercent',{value:Math.round(v)});
    const describe = value => value.mode === 'fixed' ? value.count == null ? t('slotsNotMeasured') : t('slotsDesks' + plural(value.count),{count:value.count}) : value.mode === 'auto' ? t('slotsAutoSummary',{min:value.auto.min,max:value.auto.max}) : t('slotsModeBlocked');
    const onlyRules = changed && setting.mode === 'auto' && current.mode === 'auto' && setting.auto.min === current.auto.min && setting.auto.max === current.auto.max;
    const message = busy ? t('slotsSending') : said && said.error ? said.error : changed ? onlyRules ? t('slotsNewRule') : describe(current) + ' → ' + describe(setting) : t('slotsInPlace',{setting:describe(current)});
    const help = selected === 'fixed' ? count != null && running != null && count < running ? t('desksClose' + plural(running-count),{count:running-count}) : limit.advised && count > limit.advised && count > status.limit ? t('houseAdvised',{count:limit.advised}) : t('slotsFixedHelp') : selected === 'auto' ? auto ? t('slotsAutoHelp') : t('slotsAutoNone') : t('slotsBlockedHelp');
    const submit = e => { e.preventDefault(); if (!unavailable) onApply(setting).then(result => { if (result === 'changed') { setDraft({}); setWrong({}); setReset(n => n + 1); } }); };
    return h('div',{className:'slots-layer'},h('form',{ref:panel,id:'slots-panel',className:'slots-panel',role:'dialog','aria-label':t('slotsTitle'),onSubmit:submit},
      h('div',{className:'slots-row'},h('div',{className:'slots-modes',role:'radiogroup','aria-label':t('slotsTitle')},mode('fixed','slotsModeFixed'),mode('auto','slotsModeAuto'),mode('blocked','slotsModeBlocked')),h('button',{type:'button',className:'slots-close','aria-label':t('close'),title:t('close'),onClick:() => onClose(true)},icon('xmark'))),
      h('p',{className:'slots-help'},text(help)),
      selected === 'fixed' && h(Stepper,{key:'count-' + reset,name:'count',label:t('slotsCount'),value:count,min:1,max:64,onWrong,onChange:count => edit({count})}),
      selected === 'auto' && auto && h('div',{key:'auto-' + reset,className:'slots-auto'},
        h('div',{className:'slots-bounds'},rule('min','slotsMin',1,auto.max),rule('max','slotsMax',auto.min,64)),
        reading && h('p',{className:'slots-reading'},slotsReason(status),h('small',null,text(t('slotsReading',{load:share(reading.load == null ? null : reading.load * 100),swap:share(reading.swap),time:formatTime(new Date(reading.at * 1000))})))),
        h('details',{className:'slots-rules'},h('summary',null,h('span',null,t('slotsRules'),h('small',null,t('slotsRulesNow',{drop:auto.drop,high:Math.round(auto.high * 100),rise:auto.rise,calm:auto.calm})))),
          h('fieldset',null,h('legend',null,t('slotsClose')),share100('high','slotsHigh',Math.round(auto.low * 100) + 1,2000),rule('swap','slotsSwap',10,100,{step:5,unit:'%'}),rule('drop','slotsDrop',1,16,{unit:''})),
          h('fieldset',null,h('legend',null,t('slotsReopen')),share100('low','slotsLow',1,Math.round(auto.high * 100) - 1),rule('calm','slotsCalm',1,120,{unit:t('slotsMinutes')}),rule('rise','slotsRise',1,16,{unit:''})),h('p',null,h('small',null,t('slotsRulesHelp'))))),
      h('div',{className:'slots-foot'},h('span',{role:said && said.error ? 'alert' : 'status',className:said && said.error ? 'slots-error' : ''},text(message)),h('button',{type:'submit',className:'btn primary','aria-disabled':unavailable},t('slotsApply')))));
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
  const lineAct = item => item.stale ? 'stale' : item.activity || 'think';
  // Model and turns, in words: the bubble and the button's label say the same.
  function modelWords(item, kind) {
    const read = (modelCache.get(item.board + ':' + item.task_id) || {}).value, {turns} = modelLook(item), models = read && read.models || [];
    const level = models.length && thinkingKey(models[0].thinking), tokens = models.length && !read.unmeasured && models.every(m => m.tokens != null) && models.reduce((sum,m) => sum + m.tokens,0);
    return [modelName(item),turns != null && modelTurns(turns),!thinkingWords(item,kind) && level && t(level).toLowerCase(),tokens && t('modelTokens',{count:indValue(tokens,'compact')}),kind === 'work' && read && !models.length && !read.unmeasured && t('modelNotMeasured')].filter(Boolean);
  }
  // How hard a card at work thinks, as measured, then the setting it runs with.
  function thinkingWords(item, kind) {
    const read = (modelCache.get(item.board + ':' + item.task_id) || {}).value, thinking = read && read.thinking, key = thinking && thinkingKey(thinking.level);
    return kind === 'work' && key ? [t(key),thinking.effort && t('thinkingSetting',{effort:thinking.effort})].filter(Boolean).join(' · ') : '';
  }
  function LineTip({item, kind, closes, button, onGone}) {
    const tip = useRef(null);
    // In the top layer, so neither the enlarged view nor the page cuts it.
    useEffect(() => { if (tip.current.showPopover) tip.current.showPopover(); },[]);
    // Placed again at each drawing: models arrive after it opens.
    useEffect(() => {
      const el = tip.current, place = () => {
        if (!button.isConnected) return onGone();
        const r = button.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return onGone();
        const b = el.getBoundingClientRect(); el.style.left = Math.max(8,Math.min(innerWidth-b.width-8,r.left+r.width/2-b.width/2)) + 'px'; el.style.top = (r.top >= b.height+14 ? r.top-b.height-6 : Math.min(innerHeight-b.height-8,r.bottom+6)) + 'px';
      };
      place(); window.addEventListener('scroll',place,true); window.addEventListener('resize',place);
      return () => { window.removeEventListener('scroll',place,true); window.removeEventListener('resize',place); };
    });
    const parts = [text(item.project),houseState(item,kind),closes && t('deskCloses'),...modelWords(item,kind)].filter(Boolean);
    // The card's button already says all this to a screen reader.
    const words = thinkingWords(item,kind);
    return h('div',{ref:tip,className:'line-tip',popover:'manual','aria-hidden':true},h('strong',null,text(item.title)),words && h('div',{className:'line-tip-thinking'},words),h('div',{className:'line-tip-meta'},parts.join(' · ')),!modelCache.has(item.board + ':' + item.task_id) && sk('120px','line-tip-sk'));
  }
  function Line({data, onPick, big, onEnlarge}) {
    const house = houseOf(data), items = HOUSE_KINDS.flatMap(kind => house[kind]);
    useModelLooks(items,true);
    const [opened,setOpened] = useState(null), timer = useRef(null), pointer = useRef('');
    const hide = () => { clearTimeout(timer.current); timer.current = null; setOpened(null); };
    useEffect(() => () => clearTimeout(timer.current),[]);
    useEffect(() => {
      if (!opened) return;
      const key = e => { if (!opened.wrapper.isConnected) return hide(); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); } };
      const outside = e => { if (!opened.wrapper.contains(e.target)) hide(); };
      document.addEventListener('keydown',key,true); document.addEventListener('pointerdown',outside,true);
      return () => { document.removeEventListener('keydown',key,true); document.removeEventListener('pointerdown',outside,true); };
    },[opened]);
    const desks = data.desks, {max,seats,total,closing} = houseSeats(house,desks), by = new Map(house.work.map((item,i) => [seats[i],item]));
    const heading = kind => (kind === 'work' ? workLabel(house.work.length,desks) : t({ready:'houseLabelReady',mine:'houseLabelMine',blocked:'houseLabelBlocked',scheduled:'houseLabelScheduled'}[kind],{count:house[kind].length})) + (kind === 'scheduled' && house.more ? ' +' + house.more : '');
    const turns = item => { if (!modelCache.has(item.board + ':' + item.task_id)) return sk(null,'line-turns line-turns-sk'); const look = modelLook(item), n = (look.turns >= 1 ? 1 : 0) + look.aura; return h('span',{className:'line-turns','aria-hidden':true},...Array.from({length:4},(_,i) => h('i',{key:i,className:i < n ? 'filled' : ''}))); };
    const act = item => { const a = lineAct(item); return icon('act-' + a,'line-act is-' + a + (!['idle','stale'].includes(a) ? ' pulse' : '')); };
    const cell = (item,kind,variant) => {
      const key = kind + ':' + houseKey(item), closes = kind === 'work' && closing.has(houseKey(item)), label = modelName(item), isOpen = opened && opened.key === key;
      const show = wrapper => { clearTimeout(timer.current); const button = wrapper.querySelector('button'); setOpened({key,wrapper,button}); };
      const buttonLabel = [itemLabel(item,kind,closes),thinkingWords(item,kind),...modelWords(item,kind)].filter(Boolean).join(' · ');
      const level = kind === 'work' && modelLook(item).thinking, dots = [1,2,3].includes(level) && h('span',{className:'line-thinking','aria-hidden':true},...Array.from({length:level},(_,i) => h('i',{key:i})));
      const logo = h('span',{className:'line-logo' + (closes ? ' closes' : '')},h(ProjectLogo,{slug:item.project_slug,name:item.project,size:'100%'}));
      return h('span',{key,className:'line-cell ' + variant,onPointerMove:e => { if (e.pointerType !== 'mouse') return; if (isOpen) clearTimeout(timer.current); else show(e.currentTarget); },onPointerLeave:e => { if (e.pointerType === 'mouse') { clearTimeout(timer.current); timer.current = setTimeout(hide,200); } },onKeyUp:e => { if (e.key === 'Tab' && e.target.matches('button')) show(e.currentTarget); },onBlur:hide},
        h('button',{type:'button',className:'line-card','aria-label':buttonLabel,onPointerDown:e => { pointer.current = e.pointerType; },onClick:e => { if (pointer.current === 'touch' && !isOpen) { show(e.currentTarget.parentElement); pointer.current = ''; return; } pointer.current = ''; hide(); openItem(item,onPick); }},
          logo,variant === 'desk' && h('span',{className:'line-footer'},act(item),label ? h('span',null,label) : !modelCache.has(item.board + ':' + item.task_id) && sk('32px','line-label-sk'),dots),variant === 'desk' && turns(item),variant === 'register' && h('span',{className:'line-register-copy'},h('span',{className:'line-title'},text(item.title)),h('span',{className:'line-meta'},act(item),h('span',null,[houseState(item,kind),label].filter(Boolean).join(' · ')),!label && !modelCache.has(item.board + ':' + item.task_id) && sk('32px','line-label-sk'),dots,closes && h('span',null,'· ' + t('deskCloses')))),variant === 'register' && turns(item)),
        isOpen && h(LineTip,{item,kind,closes,button:opened.button,onGone:hide}));
    };
    const room = kind => {
      const list = house[kind], shown = !big && list.length > 12 ? list.slice(0,11) : list, more = list.length - shown.length, moreLabel = t('houseMore',{count:more});
      return h('section',{key:kind,className:'line-room is-' + kind},h('h3',null,heading(kind)),h('div',{className:'line-small'},...shown.map(item => cell(item,kind,'small')),more > 0 && (onEnlarge ? h('button',{type:'button',className:'line-more',title:moreLabel,'aria-label':moreLabel,onClick:onEnlarge},'+' + more) : h('span',{className:'line-more',title:moreLabel},'+' + more))));
    };
    const work = h('section',{className:'line-room is-work'},h('h3',null,heading('work')),big ? h('div',{className:'line-register'},...Array.from(by.keys()).sort((a,b)=>a-b).map(i => cell(by.get(i),'work','register'))) : h(Fragment,null,
      h('div',{className:'line-desks'},...Array.from({length:total},(_,i) => i).filter(i => total <= 16 || by.has(i)).map(i => by.has(i) ? cell(by.get(i),'work','desk') : h('span',{key:i,className:'line-empty' + (i >= max ? ' off' : ''),'aria-hidden':true}))),
      total > 16 && h('div',{className:'line-empties'},...Array.from({length:total},(_,i) => i).filter(i => !by.has(i)).map(i => h('span',{key:i,className:'line-empty' + (i >= max ? ' off' : ''),'aria-hidden':true})))));
    return h('div',{className:'line-view'},big ? h(Fragment,null,work,...['mine','blocked','ready','scheduled'].filter(k => k !== 'blocked' || house[k].length).map(room)) : h('div',{className:'line-rail'},room('scheduled'),room('ready'),work,h('div',{className:'line-column'},room('mine'),house.blocked.length > 0 && room('blocked'))));
  }
  const MODEL_FAMILIES = ['haiku','sonnet','opus','gpt'];
  const modelRaw = item => { const read = (modelCache.get(item.board + ':' + item.task_id) || {}).value, models = read && read.models || []; return models.length ? models[0].model : item.planned_model; };
  const modelName = item => { const name = modelRaw(item); if (!name) return ''; const family = MODEL_FAMILIES.find(f => name.toLowerCase().includes(f)); return family ? family === 'gpt' ? 'GPT' : family[0].toUpperCase() + family.slice(1) : name; };
  // A card's model family, its turns once read, and how long it has worked, 0 to 3: 20, 50 then 100 turns.
  function modelLook(item) {
    const read = (modelCache.get(item.board + ':' + item.task_id) || {}).value, known = read || {}, models = known.models || [], name = modelRaw(item);
    const turns = models.reduce((sum,m) => sum + m.turns,known.unmeasured || 0);
    return {model:name ? MODEL_FAMILIES.find(f => name.toLowerCase().includes(f)) || 'other' : undefined, turns:read && turns, aura:[20,50,100].filter(n => turns >= n).length, thinking:known.thinking && [1,2,3].includes(known.thinking.level) ? known.thinking.level : undefined};
  }
  function useModelLooks(items, on) {
    const [,redraw] = useState(0), keys = on ? items.filter(item => item.board && item.task_id).map(item => item.board + ' ' + item.task_id).join(',') : '';
    useEffect(() => {
      if (!keys) return;
      let mounted = true; const seen = () => { if (mounted) redraw(n => n + 1); };
      const ask = force => { if (!document.hidden) keys.split(',').forEach(key => queueCardModels(...key.split(' '),seen,force)); };
      ask(false); const timer = setInterval(() => ask(true),60000), shown = () => ask(false); document.addEventListener('visibilitychange',shown);
      return () => { mounted = false; clearInterval(timer); document.removeEventListener('visibilitychange',shown); };
    },[keys]);
  }
  // The queue in the terms of havesome-factories (README, « Contract »).
  function Scene({factory, data, onPick, big, onEnlarge, onError}) {
    useLogo();
    const house = houseOf(data), {max,open,drawn} = data.desks, models = factory.options.includes('model'), projects = {}, cards = [];
    HOUSE_KINDS.forEach(room => house[room].forEach(item => {
      const project = item.project_slug || item.project, logo = logoStore.get(item.project_slug);
      if (project) projects[project] = {name:text(item.project),logo:logo && logo.src};
      // The title goes to the bubble alone: the scene adds the bubble's name to what a screen reader says, and would read it twice.
      const words = models && thinkingWords(item,room);
      cards.push({id:houseKey(item),room,project,about:{name:text(item.title) + (words ? '\n' + words : '')},activity:item.activity,stale:item.stale,status:houseState(item,room),item,...(models && modelLook(item))});
    }));
    useModelLooks(cards.map(card => card.item),models);
    // The bubble name already includes the level for screen readers.
    const labels = {thinkingLight:'',thinkingNormal:'',thinkingIntense:'',ready:t('houseLabelReady'),scheduled:t('houseLabelScheduled'),work:t('houseLabelWorkOpen'),workOf:t('houseLabelWork',{max:'{slots}'}),mine:t('houseLabelMine'),blocked:t('houseLabelBlocked'),
      exit:t('houseLabelExit'),more:t('houseMore'),later:t('houseLater'),closes:t('deskCloses'),free:t('deskFree'),projects:t('rackProjects'),allProjects:t('sceneAllProjects')};
    return h(Factory,{factory:factory.id,labels,big,onError,onMore:onEnlarge,onCard:card => openItem(card.item,onPick),
      state:{slots:max == null ? undefined : open,closedSlots:max == null ? 0 : Math.max(0,drawn - open),cards,projects,later:house.more,done:house.done.map(houseKey)}});
  }
  // A scene that cannot be drawn gives way to Line, which needs no image.
  class SceneOrLine extends Component {
    constructor(props) { super(props); this.state = {failed:false}; }
    static getDerivedStateFromError() { return {failed:true}; }
    componentDidCatch(error) { console.error('Pilotage: the ' + this.props.factory.name + ' view failed',error); }
    render() {
      if (!this.state.failed) return h(Scene,{...this.props,onError:() => this.setState({failed:true})});
      return h(Fragment,null,h('p',{className:'house-note',role:'alert'},t('sceneFailed'),' ',h('button',{type:'button',className:'slots-undo',onClick:() => this.setState({failed:false})},t('readRetry'))),h(Line,this.props));
    }
  }
  // The drawing chosen in the plugin's settings (plugin.yaml, config_schema).
  const House = props => { const factory = factoryNamed(config.queue_view); return factory ? h(SceneOrLine,{key:factory.id,factory,...props}) : h(Line,props); };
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
    const [sending,setSending] = useState(false), [said,setSaid] = useState(null), [asking,setAsking] = useState(null), fade = useRef(null), opener = useRef(null), saving = useRef(false), known = useRef(null), viewRef = useRef('');
    // The open panel or the enlarged drawing sits in the address, so « Back » closes it and a link opens it.
    const [view,setView] = useState(() => (readAddress() || {}).file || '');
    viewRef.current = view;
    const go = next => { viewRef.current = next; setView(next); const address = readAddress(); if (address && address.file !== next) writeAddress({...address,file:next}); };
    useEffect(() => { const apply = () => { const address = readAddress(); if (address) setView(address.file); }; window.addEventListener('hashchange',apply); window.addEventListener('popstate',apply); return () => { window.removeEventListener('hashchange',apply); window.removeEventListener('popstate',apply); }; },[]);
    useEffect(() => () => clearTimeout(fade.current),[]);
    const status = data && data.slots;
    if (!saving.current) known.current = status;
    const lastLoad = useRef(0), alive = useRef(false), flight = useRef(false);
    const load = () => {
      // One reading at a time; one that hangs does not hold the next ones back.
      if (flight.current && Date.now() - lastLoad.current < 10000) return;
      flight.current = true; lastLoad.current = Date.now();
      SDK.fetchJSON(API + 'queue').then(value=>{if(alive.current){setData(value);snapshot.set('queue',value);setError('');}}).catch(()=>{if(alive.current)setError(t('readFailed'));}).finally(()=>{flight.current=false;});
    };
    useEffect(() => {
      alive.current = true; load();
      const seen = () => { if (!document.hidden) load(); }, timer = setInterval(seen,10000);
      document.addEventListener('visibilitychange',seen);
      return () => { alive.current = false; clearInterval(timer); document.removeEventListener('visibilitychange',seen); };
    }, []);
    useEffect(() => { if (Date.now() - lastLoad.current >= 10000) load(); }, [refresh]);
    const limit = data && data.limit, running = data ? data.running.total : null, desks = data && desksOf(data,status);
    const notes = !limit || limit.max == null ? [] : [limit.per_profile && limit.per_profile < limit.max && t('housePerProfile',{cap:limit.per_profile,max:limit.max})].filter(Boolean);
    const say = value => { clearTimeout(fade.current); setSaid(value); if (value && !value.error) fade.current = setTimeout(() => setSaid(null),8000); };
    const close = back => { go(''); if (said && said.error) say(null); if (back && opener.current) opener.current.focus({preventScroll:true}); };
    const apply = async (params, undone = false) => {
      if (saving.current || !known.current) return 'busy';
      const before = known.current, back = undone ? null : slotsBefore(before), action = params ? 'set' : 'resume', was = JSON.stringify(slotsSetting(before));
      const request = revision => { const body = Object.assign({revision},params); return SDK.fetchJSON(API + 'queue/slots',{method:'POST',body:JSON.stringify(Object.assign({action},body))}); };
      saving.current = true; setSending(true); say(null);
      try {
        let r = await request(before.revision);
        if (!r.ok && r.error === 'changed' && r.status && JSON.stringify(slotsSetting(r.status)) === was) r = await request(r.status.revision);
        if (r.status) known.current = r.status;
        if (!alive.current) return r.error;
        if (r.status) setData(d => Object.assign({},d,{slots:r.status}));
        if (!r.ok) { say({error:t({changed:'slotsErrChanged',restarting:'slotsErrRestarting',invalid:'slotsErrInvalid'}[r.error] || 'slotsErrFailed')}); return r.error; }
        if (viewRef.current === 'desks') close(true);
        if (params && params.mode === 'blocked') say(null);
        else {
          const sameBounds = params && params.auto && before.mode === 'auto' && params.auto.min === before.auto.min && params.auto.max === before.auto.max;
          say({back,text:undone ? t('slotsBack') : !params ? t('slotsResumed',{seconds:limit.interval}) : params.auto ? sameBounds ? t('slotsRuleSet') : t('slotsSetAuto',{min:params.auto.min,max:params.auto.max}) : t('slotsSetFixed' + plural(params.count),{count:params.count,seconds:limit.interval})});
        }
        return 'ok';
      } catch (_) { if (alive.current) say({error:t('slotsErrFailed')}); return 'failed'; }
      finally { saving.current = false; if (alive.current) { setSending(false); lastLoad.current = 0; flight.current = false; load(); } }
    };
    const undo = () => { if (said && said.back) apply(said.back,true); if (opener.current) opener.current.focus({preventScroll:true}); };
    // The gateway goes away while it restarts: expected, not an error.
    const away = !!error && !!status && !!status.block && (status.block.phase === 'restarting' || status.block.phase === 'waiting' && running === 0), editable = !!status && limit && limit.editable, open = view === 'desks' && editable, big = view === 'large';
    useEffect(() => { if (!open && said && said.error && !sending) say(null); },[open]);
    const scene = data && Object.assign({},data,{desks}), blocked = data && houseOf(data).blocked || [];
    const rows = (items,kind) => items.map(i=>h('div',{className:'queue-row',key:kind+i.board+i.task_id},
      h('button',{type:'button',className:'queue-row-button',onClick:()=>cardOpener && cardOpener(i)},icon(kind==='ready'?'ready':kind==='stale'?'manque':'blocked','st st-' + (kind==='ready'?'ready':'blocked')),h('span',null,h('b',null,text(i.title),' ',kind==='ready' && !i.assignee && h('span',{className:'queue-unassigned-warning',role:'img','aria-label':t('queueUnassignedWarning'),title:t('queueUnassignedWarning')},icon('manque'))),h(CardModels,{board:i.board,task_id:i.task_id}),h('small',null,text(kind==='ready'?i.reason:kind==='stale'?t('queueSeen',{hours:Math.max(1,Math.round(i.hours))}):[kind==='blocked' && i.reason,i.model,i.provider,i.project,i.since?t('queueSince',{time:when(i.since)}):''].filter(Boolean).join(' · '))))),
      kind==='quota' && h('div',{className:'queue-command'},i.alias && h('small',null,t('queueOther',{alias:i.alias})),h('code',null,i.command),h(CopyButton,{value:i.command,cls:'btn',label:t('copyCommand')}))));
    return h('section',{className:'section queue-section'},
      h('div',{className:'house-head'},h('h2',null,t('queueTitle')),
        data ? h('p',null,queueHeadline(data,desks)) : !error && h('p',null,sk('220px','house-head-sk')),
        editable && h('button',{type:'button',ref:opener,className:'btn slots-open' + (status.mode === 'blocked' ? ' blocked' : ''),'aria-haspopup':'dialog','aria-expanded':open,'aria-controls':open ? 'slots-panel' : undefined,onClick:() => open ? close(true) : go('desks')},slotsButton(status),icon(open ? 'up' : 'down')),
        data && h('button',{type:'button',className:'btn house-size','aria-haspopup':'dialog',title:t('houseEnlarge'),'aria-label':t('houseEnlarge'),onClick:() => go('large')},icon('enlarge'),h('span',null,t('houseEnlarge'))),
        open && h(SlotsPanel,{status,limit,running,busy:sending,said,opener,onApply:apply,onClose:close,clearError:() => { if (said && said.error) say(null); }})),
      !open && (sending || said) && h('div',{className:'reply-toasts','aria-live':'polite'},h('div',{className:'undo-toast'},h(SlotsSaid,{busy:sending,said,onUndo:undo,onDismiss:() => say(null)}))),
      asking && h(RestartDialog,{targets:status.targets,running,plan:asking.plan,onCancel:() => setAsking(null),onConfirm:restart => { setAsking(null); apply({mode:'blocked',restart}); }}),
      data && status && status.block && h(SlotsBlock,{status,running,sending,away,editable,onResume:() => apply(null),onRestart:plan => setAsking({plan}),onKeep:() => apply({mode:'blocked',restart:null})}),
      error && !away && h('p',{role:'alert'},error), !data && !error && loadingBox(t('sheetLoading'),'queue-loading',config.queue_view === 'Line' ? h(LineSkeleton) : sk('100%','house-wait')),data && h('div',null,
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
  function LineSkeleton() {
    const room = (kind, n) => h('section',{className:'line-room is-' + kind},h('h3',null,sk('70px')),h('div',{className:'line-small'},...Array.from({length:n},(_,i) => h('span',{key:i,className:'line-cell small'},h('span',{className:'line-logo'},sk('100%','line-logo-sk'))))));
    return h('div',{className:'line-view line-wait'},h('div',{className:'line-rail'},room('scheduled',4),room('ready',3),
      h('section',{className:'line-room is-work'},h('h3',null,sk('90px')),h('div',{className:'line-desks'},...Array.from({length:12},(_,i) => h('span',{key:i,className:'line-cell desk'},h('span',{className:'line-logo'},sk('100%','line-logo-sk')),h('span',{className:'line-footer'},sk('36px')),sk(null,'line-turns line-turns-sk'))))),
      h('div',{className:'line-column'},room('mine',2))));
  }
  // `part`: a computer shows everything; a phone shows the question on the home screen ('deck')
  // and the board with the news on their own screen ('rest').
  function DeckSkeleton() {
    return loadingBox(t('sheetLoading'),'deck-layout deck-skeleton',
      h('section',{className:'section deck-section'},h('div',{className:'section-head'},h('div',null,sk('100px'),sk('180px','sk-title'))),
        h('div',{className:'deck'},h('div',{className:'deck-ask'},h('div',{className:'deck-body'},sk('100px'),sk('80%','sk-q'),sk('60%')),
          h('div',{className:'acts'},sk('120px','deck-action-sk'),sk('90px','deck-action-sk'))),
          h('div',{className:'deck-nav'},sk('80px','deck-action-sk'),sk('45px'),sk('80px','deck-action-sk')))),
      h('aside',{className:'next-up'},h('h3',null,sk('90px')),h('div',{className:'next-up-list'},...Array.from({length:5},(_,i)=>h('div',{className:'next-up-sk-row',key:i},sk('70%'),sk('90%'))))));
  }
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
          h('small',null,text(i.project)),h('span',null,text(i.title || i.question)),h(CardModels,{board:i.board,task_id:i.task_id}),i.title && i.question !== i.title && h('em',null,...linked(i.question))))))) : error ? h(LoadError,{error,reload}) : h(DeckSkeleton);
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
        data ? h(Timeline,{projects:data.projets.filter(p => !parked.some(x => x.slug === p.slug)),onPick}) : !error && h(TimelineSkeleton,{rows:5,projects:true}),data && button(t('overviewHistory'),() => onHistory(''),'btn history-open')));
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
      h('button',{type:'button',className:'btn new-thread-btn',disabled:busy,title:t('newThreadTitle',{folder:folder.split('/').filter(Boolean).pop() || folder}),onClick:open},busy ? sk('16px','new-thread-sk') : icon('thread'),t('newThread')),
      error && h('span',{className:'new-thread-error',role:'alert'},error));
  }
  // Objective: the measurable line of the README's ## Objective section, never invented.
  function ProjectGoal({slug}) {
    const [goal, setGoal] = useState(undefined), [failed,setFailed] = useState(false), [attempt,setAttempt] = useState(0);
    useEffect(() => {
      let live = true; setGoal(undefined); setFailed(false);
      SDK.fetchJSON(API + 'projects/' + encodeURIComponent(slug)).then(r => { if (live) setGoal(r.objective || null); }, () => { if (live) setFailed(true); });
      return () => { live = false; };
    }, [slug,attempt]);
    const target = goal && goal.target, vision = goal && goal.vision;
    return h('section',{className:'goal' + (target ? '' : ' goal-none')},
      h('h2',null,icon('strategie'),t('goal')),
      failed ? h(ReadFailed,{what:t('goalReadFailed'),retry:() => setAttempt(n => n+1)}) : goal === undefined ? loadingBox(t('goalReading'),'goal-reading',sk('70%','goal-target-sk'),sk('50%','goal-vision-sk')) : h('p',{className:'goal-target'},target ? text(target) : t('goalUndefined')),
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
    const [query, setQuery] = useState(''), [found, setFound] = useState({q:'', results:[]}), [error, setError] = useState(''), [active, setActive] = useState(0);
    const input = useRef(null), list = useRef(null);
    useEffect(() => {
      const previous = document.activeElement, focus = () => input.current && input.current.focus();
      focus(); const frame = requestAnimationFrame(focus), late = setTimeout(focus, 120);
      return () => { cancelAnimationFrame(frame); clearTimeout(late); if (previous && previous.focus && document.contains(previous)) previous.focus(); };
    }, []);
    useEffect(() => {
      const q = query.trim();
      if (!q) { setFound({q:'', results:[]}); return; }
      let live = true;
      const timer = setTimeout(() => SDK.fetchJSON(API + 'search?q=' + encodeURIComponent(q))
        .then(r => { if (live) { setFound({q, results:r.results || []}); setError(''); setActive(0); } })
        .catch(e => { if (live) setError(readError(e)); }), 120);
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
    const q = query.trim(), waiting = !!q && found.q !== q && !error;
    const empty = q && !error && found.q === q && !items.length;
    const placeholder = i => h('div',{className:'qs-row qs-loading-row',key:i},
      sk('20px','qs-loading-icon'),h('span',{className:'qs-text'},sk(['62%','48%','72%','55%'][i % 4],'qs-loading-title'),sk(['35%','28%','40%','32%'][i % 4],'qs-loading-sub'),sk('24%','qs-loading-sub')));
    return h('div',Object.assign({className:'comms-overlay qs-overlay'},backdrop(close)),
      h('div',{className:'picker-popover qs-panel',role:'dialog','aria-modal':'true','aria-label':t('searchLabel'),onClick:e => e.stopPropagation()},
        h('div',{className:'qs-field'},icon('search'),
          h('input',{ref:input,type:'search',value:query,role:'combobox','aria-expanded':items.length > 0,'aria-controls':'qs-list','aria-activedescendant':items.length ? 'qs-' + index : undefined,
            'aria-label':t('searchLabel'),placeholder:t('searchPlaceholder'),autoComplete:'off',spellCheck:false,onChange:e => { setError(''); setQuery(e.target.value); },onKeyDown:key}),
          h('kbd',null,'Esc')),
        h('div',{className:'picker-options qs-list',id:'qs-list',role:'listbox',ref:list,'aria-busy':waiting},
          ...items.map(row),
          waiting && loadingBox(t('sheetLoading'),'qs-loading' + (items.length ? ' qs-loading-sticky' : ''),...Array.from({length:items.length ? 1 : 4},(_,i) => placeholder(i))),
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
  function LogoPicker({slug,name,setNotice,setError}) {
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
      h('button',{ref:button,type:'button',className:'logo-button',title:t('logoChoose'),'aria-label':t('logoChoose'),'aria-busy':busy,disabled:busy,onClick:()=>logo ? setMenu(!menu) : input.current?.click()},busy ? loadingBox(t('sheetLoading'),'logo-picker-loading',sk('40px','logo-tile-sk')) : h(ProjectLogo,{slug,name,size:40}),h('span',{className:'logo-edit','aria-hidden':true},icon('edit'))),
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
        h(LogoPicker,{key:slug,slug,name,setNotice:setLogoNotice,setError:setLogoError}),h('h1',null,text(name)),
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
      isProduct && !detail && !error && loadingBox(t('sheetLoading'),'op-links op-links-loading',...LINKS.map(([key]) => h('span',{key,className:'btn op-link-sk'},sk('64px')))),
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
          : !detail ? loadingBox(t('sheetLoading'),'op-skeleton',
              h('div',{className:'op-index'},...Array.from({length:6},(_,i) => h('span',{key:i,className:'op-chip op-chip-sk'},sk('75px')))),
              h('div',{className:'op-aspect'},h('div',{className:'op-aspect-head'},sk('130px','sk-title')),h('div',null,sk('90%'),sk('80%'),sk('65%'))))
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
    return h('nav',{className:'rack rack-skeleton','aria-busy':true,'aria-label':t('sheetLoading'),role:'status'},h('header',{className:'rack-header'},h('h1',null,'Pilotage'),sk('100%','rack-search-sk'),sk('50%')),
      h('div',{className:'strip-home'},sk('45%','sk-title'),h('div',{className:'rack-counts'},...[1,2,3,4].map(i=>h('span',{key:i},sk('32px','sk-title'),sk('42px'))))),
      h('div',{className:'rack-groups'},...[1,2,3,4,5,6].map(i => h('div',{key:i,className:'strip'},sk('28px','rack-logo-sk'),h('span',{className:'strip-text'},sk('120px'),sk('90px'),sk('140px'))))));
  }
  function ProjectSkeleton() {
    return loadingBox(t('sheetLoading'),'project-pane project-skeleton',
      h('header',{className:'pane-bar'},sk('40px','project-logo-sk'),sk('180px','sk-title'),sk('90px','project-status-sk')),
      h('section',{className:'goal'},sk('70%','sk-title'),sk('50%')),
      h('section',{className:'section threads'},sk('140px','sk-title'),...Array.from({length:4},(_,i)=>h('div',{className:'thread-row',key:i},sk('100px'),sk('80%')))),
      h('section',{className:'section work'},h('div',null,sk('140px','sk-title'),...Array.from({length:4},(_,i)=>h('div',{className:'card-line',key:i},sk('70%'),sk('70px'))))));
  }
  function ListSkeleton() {
    return loadingBox(t('sheetLoading'),'list-pane list-skeleton',h('header',{className:'pane-bar'},sk('180px','sk-title')),
      h('section',{className:'section'},...Array.from({length:6},(_,i)=>h('div',{className:'card-line',key:i},sk('70%'),sk('70px')))));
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
        data ? h(Rack,{data,updating:!fresh && !error,selected:open ? sel : '',onSelect:select,counts,narrow,doneDays,onDoneDays:pickDoneDays,visit,onSeen:markSeen,onlyChanged,onOnlyChanged:pickOnlyChanged,indicators}) : error ? h('nav',{className:'rack'},h('header',{className:'rack-header'},h('h1',null,'Pilotage'))) : h(RackSkeleton),
        h('main',{className:'pane',ref:pane},
          indOpen ? h(IndicatorsView,{indicators,error:indicatorError,retry:retryIndicators,days:metricDays,onDays:pickMetricDays,range,onRange:chooseRange,onUndo:undoRange,canUndo:rangeHistory.length>0,point,onPoint:choosePoint,onBack:() => select(''),onPick:common.onPick})
            : (asked && !slug && !fresh || list && !data) ? (error ? h(LoadError,{error,reload}) : asked ? h(ProjectSkeleton) : h(ListSkeleton))
            : slug ? h(ProjectPane,Object.assign({key:slug,slug,onBack:() => select('')}, common))
            : list ? h(ListPane,{key:list,kind:list,data,reload,onPick:common.onPick,onBack:() => select('')})
              : h(Overview,Object.assign({part:!narrow ? 'all' : open ? 'rest' : 'deck',onBack:() => select('')}, common)))),
      h('div',{className:'reply-toasts','aria-live':'polite'},...outbox.entries.filter(entry => entry.key !== sheetKey).map(entry => h(ReplyStatus,{key:entry.id,entry,outbox,onOpen:item => cardOpener(item)}))),
      settings.modules.requests && h(Ask,{projects:data?.projects || [],reload,loading:!data && !error}),
      history && h(HistoryPanel,{key:history.project,initialProject:history.project,projects:data?.projects || [],loading:!data && !error,close:closeHistory,onPick:common.onPick}),
      searchOpen && h(QuickSearch,{project:slug ? {slug, name:((data?.projects || []).find(x => x.slug === slug) || data?.projets.find(x => x.slug === slug) || {name:slug}).name} : null,
        folder:slug ? ((data?.projects || []).find(x => x.slug === slug) || {}).path : null,
        onProject:common.onPick,onCard:item => cardOpener && cardOpener(item),close:() => setSearchOpen(false)}),
      sheet && h(CardSheet,{key:sheet.board + sheet.task_id,item:sheet,close:closeSheet,onChanged:reload,onOpen:cardOpener,focusReply,outbox,profiles:data?.profiles || [],onMissing:() => { setSheet(null); setHistory(null); setPoint(''); select('',true); writeAddress({}, {replace:true}); }}));
  }
  // The Webapp page is a pane, not the document: Pilotage scrolls inside it.
  function Page() { return h('div',{className:'pilotage-scroll'},h(Body)); }

  const CSS = "\n.pilotage-scroll,.pilotage{--r-chip:var(--portal-radius-chip,var(--radius-xs));--r-control:var(--portal-radius-control,var(--radius-sm));--r-card:var(--portal-radius-settings-card,var(--radius-xl));--r-floating:var(--portal-radius-floating,var(--radius-lg));--r-round:var(--portal-radius-round,999px);--bg:var(--portal-page-background,var(--background,Canvas));--panel:var(--ui-bg-card,color-mix(in srgb,CanvasText 4%,transparent));--raised:var(--ui-bg-elevated,var(--bg));--line:var(--ui-stroke-secondary,color-mix(in srgb,CanvasText 16%,transparent));--line-soft:var(--ui-stroke-tertiary,color-mix(in srgb,CanvasText 9%,transparent));--line-strong:var(--ui-stroke-primary,color-mix(in srgb,CanvasText 26%,transparent));--ink:var(--ui-text-primary,CanvasText);--muted:var(--ui-text-secondary,color-mix(in srgb,CanvasText 74%,transparent));--faint:var(--ui-text-quaternary,color-mix(in srgb,CanvasText 36%,transparent));--amber:var(--ui-accent,var(--dt-primary,LinkText));--accent-soft:color-mix(in srgb,var(--amber) 12%,transparent);--red:var(--ui-red,var(--dt-destructive,crimson));--red-text:color-mix(in srgb,var(--red) 80%,var(--ink));--amber-text:color-mix(in srgb,var(--amber) 60%,var(--ink));--on-red:var(--dt-destructive-foreground,Canvas);--ok:var(--ui-green,seagreen);--primary:var(--dt-primary-solid,var(--dt-primary,var(--amber)));--on-primary:var(--dt-primary-solid-foreground,Canvas);--hover:var(--ui-control-hover-background,color-mix(in srgb,var(--ink) 6%,transparent));--dot:color-mix(in srgb,var(--ink) 7%,transparent);--shadow:var(--shadow-nous,0 8px 22px color-mix(in srgb,CanvasText 18%,transparent));--font:var(--font-sans,var(--dt-font-sans,system-ui,sans-serif));--mono:var(--font-mono,var(--dt-font-mono,ui-monospace,monospace));--factory-ink:var(--ink);--factory-muted:var(--muted);--factory-bg:var(--bg);--factory-panel:var(--panel);--factory-line:var(--line);--factory-line-strong:var(--line-strong);--factory-accent:var(--amber);--factory-ok:var(--ok);--factory-yellow:var(--ui-yellow,var(--amber));--factory-green:var(--ok);--factory-blue:var(--ui-blue,var(--amber));--factory-purple:var(--ui-purple,var(--amber));--factory-radius-chip:var(--r-chip);--factory-radius-control:var(--r-control);--factory-font:var(--font);--factory-mono:var(--mono)}.pilotage-scroll{position:relative;height:100%;overflow:auto;background:var(--bg);color:var(--ink)}.pilotage{color:var(--ink);background:var(--bg);font:13px/1.5 var(--font);min-height:100%}.pilotage *{box-sizing:border-box;min-width:0}.pilotage a{color:inherit;overflow-wrap:anywhere}.pilotage button,.pilotage select,.pilotage textarea{font:inherit}.pilotage button{cursor:pointer}.pilotage h1,.pilotage h2,.pilotage h3{font-family:var(--font);font-weight:600;line-height:1.15;margin:0}.pilotage h1{font-size:38px}.pilotage h2{font-size:30px}.pilotage h3{font-size:22px}.pilotage p{margin:8px 0;overflow-wrap:anywhere}.pilotage .top{display:flex;align-items:center;justify-content:space-between;gap:15px;border-bottom:1px solid var(--line);padding:20px 0}.pilotage .top>div:first-child{display:flex;align-items:baseline;gap:14px}.pilotage .eyebrow,.pilotage .caption{color:var(--muted);font-size:12px;letter-spacing:.08em}.pilotage .eyebrow{color:var(--amber);margin-bottom:6px}.pilotage .section{border:1px solid var(--line);background:var(--panel);margin-top:20px;padding:20px}.pilotage .section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.pilotage .btn,.pilotage .ask-open,.pilotage .ask-x{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 12px;border:1px solid var(--line-strong);background:transparent;color:inherit;text-decoration:none}.pilotage .btn:hover{background:var(--hover)}.pilotage .btn.primary,.pilotage .ask-open{background:var(--primary);border-color:var(--primary);color:var(--on-primary);font-weight:bold}.pilotage small{font-size:12px}.pilotage :focus-visible{outline:2px solid var(--amber);outline-offset:2px}.pilotage .deck{background:var(--panel);color:var(--ink);border-left:5px solid var(--red);padding:24px}.pilotage .deck .q{font:27px/1.2 var(--font);margin:14px 0}.pilotage .deck .sub{color:var(--muted)}.pilotage .ptag{font-weight:bold;color:var(--amber)}.pilotage .acts,.pilotage .reply,.pilotage .deck-nav,.pilotage .op-actions,.pilotage .op-links{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.pilotage .deck-nav{justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:12px}.pilotage textarea,.pilotage select{background:var(--bg);color:var(--ink);border:1px solid var(--line-strong);padding:10px;max-width:100%;min-height:44px}.pilotage textarea{width:100%;min-height:90px}.pilotage .menu{position:relative}.pilotage .menu-list{position:absolute;z-index:5;right:0;top:100%;background:var(--raised);color:var(--ink);border:1px solid var(--line-strong);min-width:150px;padding:5px;box-shadow:var(--shadow)}.pilotage .menu-list>*{width:100%;justify-content:flex-start}.pilotage .compact-list{display:grid}.pilotage .compact-list button{text-align:left;padding:13px;background:none;border:0;border-bottom:1px solid var(--line);color:inherit;min-height:44px}.pilotage .news p{border-bottom:1px solid var(--line);padding:12px 0}.pilotage time,.pilotage .none{color:var(--muted)}.pilotage details summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.pilotage details summary:before{content:'▸';color:var(--amber);margin-right:12px}.pilotage details[open] summary:before{content:'▾'}.pilotage .count{font:12px var(--mono);color:var(--red-text)}.pilotage .op-back{display:inline-flex;align-items:center;min-height:50px;color:var(--amber)}.pilotage .op-page>h1{font-size:48px;margin:12px 0}.pilotage .op-objective{max-width:850px}.pilotage .op-aspect{display:grid;grid-template-columns:220px minmax(0,1fr);gap:8px 20px;border:1px solid var(--line);background:var(--panel);padding:20px;margin-top:8px}.pilotage .op-aspect>*:not(.op-aspect-head){grid-column:2}.pilotage .op-state{color:var(--amber);font-size:12px}.pilotage .op-manque{color:var(--red-text)}.pilotage .op-numbers{display:flex;gap:8px;flex-wrap:wrap}.pilotage .op-number{border:1px solid var(--line);padding:8px;display:grid}.pilotage .op-number span,.pilotage .op-number small,.pilotage .op-muted{border-style:dashed;border-color:var(--line-strong);color:var(--muted);cursor:not-allowed;font:inherit}.pilotage .op-muted>span{text-decoration:line-through;text-decoration-color:var(--muted);text-decoration-thickness:1px}.pilotage .op-muted .ico{opacity:.5}.pilotage .op-muted:hover{background:transparent}.pilotage .op-muted[aria-pressed=true]{border-color:var(--amber)}.pilotage .op-why{margin:-6px 0 14px;color:var(--muted);font-size:13px}.pilotage .op-why b{color:var(--ink,inherit);font-weight:600}.pilotage .timeline-count{color:var(--muted);letter-spacing:.06em}.pilotage .op-checks,.pilotage .op-next ul{padding-left:20px}.pilotage .op-link{display:grid}.pilotage .ask-fab{position:fixed;right:18px;bottom:18px;z-index:20}.pilotage .ask-panel{background:var(--raised);border:1px solid var(--line-strong);padding:16px;width:min(380px,calc(100vw - 36px));margin-bottom:8px;box-shadow:var(--shadow)}.pilotage .ask-head{display:flex;justify-content:space-between;align-items:center}.pilotage .ask-form{display:grid;gap:8px}.pilotage .ask-tools{display:flex;gap:8px;align-items:center;min-width:0}.pilotage .ask-tools select{flex:1 1 0;min-width:0}.pilotage .ask-tools button.composer-btn:not(.card-id){display:grid;place-items:center;flex:none;min-height:44px;width:44px;padding:0;border:1px solid var(--line-strong);border-radius:var(--r-control);background:transparent;color:var(--ink);cursor:pointer}.pilotage .ask-tools button.composer-btn:disabled{opacity:.45;cursor:default}.pilotage .ask-form .composer-images{padding:4px 0}.pilotage .ask-x{font-size:20px}.pilotage .top:after,.pilotage .op-page:before{content:'';position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,transparent 0%,var(--amber) 50%,transparent 100%);background-size:140px 100%;background-repeat:no-repeat;animation:scan 12s linear infinite}.pilotage .top,.pilotage .op-page{position:relative}@keyframes scan{from{background-position:0 0}to{background-position:100% 0}}@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes flap{from{transform:rotateX(70deg)}to{transform:rotateX(0)}}@media(prefers-reduced-motion:reduce){.pilotage .top:after,.pilotage .op-page:before{animation-duration:20s}.pilotage-scroll{scroll-behavior:auto}}@media(max-width:850px){.pilotage .op-aspect{display:block}.pilotage .op-aspect>*{margin-top:12px}}@media(max-width:430px){.pilotage .top{align-items:flex-start}.pilotage .top>div:first-child{display:block}.pilotage .top h1{font-size:29px}.pilotage .section{padding:14px}.pilotage h2{font-size:25px}.pilotage .deck{padding:16px}.pilotage .deck .q{font-size:23px}.pilotage .op-page>h1{font-size:38px}}@media(max-width:600px){.pilotage .section-head{flex-wrap:wrap}.pilotage .section-head h2{flex:1 1 220px}}.pilotage .ico{width:16px;height:16px;flex:none}.pilotage .btn .ico{margin-right:8px;opacity:.85}.pilotage .sk{display:block;position:relative;overflow:hidden;height:10px;margin:9px 0;background:radial-gradient(var(--dot) 1px,transparent 1.3px) 0 0/4px 4px color-mix(in srgb,var(--ink) 9%,transparent);border-radius:var(--r-chip)}.pilotage .sk-glint{position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--amber) 45%,transparent),transparent);transform:translateX(-110%)}.pilotage .sk-title{height:16px;margin-top:4px}.pilotage .sk-q{height:22px}.pilotage .load-error{padding:40px 0}.pilotage .deck{display:flex;flex-direction:column;height:420px;background:var(--panel) radial-gradient(var(--dot) 1px,transparent 1.2px) 0 0/4px 4px;color:var(--ink);border:1px solid var(--line);border-left:3px solid var(--amber);padding:0}.pilotage .deck-ask{flex:1;min-height:0;display:flex;flex-direction:column;margin:0;padding:0;border:0;background:none}.pilotage .deck-body{flex:1;min-height:0;overflow:auto;padding:22px 24px 8px}.pilotage .deck .ptag{color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase}.pilotage .deck .q{color:var(--ink);font:26px/1.25 var(--font);margin:12px 0}.pilotage .deck .sub{color:var(--muted);font-size:12px}.pilotage .deck-ask>.acts{margin:0;padding:10px 24px 14px}.pilotage .deck-nav{margin:0;padding:10px 24px;border-top:1px solid var(--line);flex:none}.pilotage .deck-count{color:var(--muted);font-size:12px;letter-spacing:.1em}.pilotage .deck-count b{display:inline-block;color:var(--amber);font-size:16px}.pilotage .btn:disabled{opacity:.35;cursor:default}.pilotage .deck-panels{flex:none;padding:0 24px}.pilotage .deck-panels:empty{display:none}.pilotage .deck-panels .reply{margin-top:8px;flex-wrap:nowrap}.pilotage .deck-panels .feedback{margin:6px 0 0}.pilotage .deck textarea{flex:1;height:72px;resize:none;background:var(--bg);color:var(--ink);border:1px solid var(--line);padding:10px}.pilotage .deck .reply{align-items:flex-end}.pilotage .compact-list .ptag{color:var(--amber)}.pilotage .op-page:before{display:none}.pilotage .op-bar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:14px;margin:0 -36px;padding:10px 36px;background:var(--bg);border-bottom:1px solid var(--line);backdrop-filter:blur(6px)}.pilotage .op-bar:after{content:'';position:absolute;left:0;bottom:-1px;width:100%;height:1px;background:linear-gradient(90deg,transparent 0%,var(--amber) 50%,transparent 100%);background-size:140px 100%;background-repeat:no-repeat;animation:scan 12s linear infinite}.pilotage .op-bar h1{flex:1;font-size:26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}.pilotage .op-bar .op-back{gap:6px;min-height:44px;min-width:44px;padding:0 10px 0 4px;text-decoration:none;border:1px solid transparent}.pilotage .op-bar .op-back:hover{border-color:var(--line)}.pilotage .op-bar .op-back .ico{width:20px;height:20px}.pilotage .op-bar .park{flex:none}.pilotage .op-site{margin-top:18px}.pilotage .op-site a{display:inline-flex;align-items:center;gap:8px}.pilotage .op-skeleton{padding-top:18px}.pilotage .op-aspect{scroll-margin-top:84px}.pilotage .op-aspect-head{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 12px;align-content:start}.pilotage .op-aspect-head h3{align-self:end}.pilotage .op-ico{grid-row:span 2;display:grid;place-items:center;width:42px;height:42px;border:1px solid var(--line);color:var(--amber);background:radial-gradient(var(--accent-soft) 1px,transparent 1.2px) 0 0/4px 4px}.pilotage .op-ico .ico{width:22px;height:22px}.pilotage .op-aspect-head .op-state{grid-column:2}.pilotage .card-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.pilotage .card-id{flex:none;font-size:12px;letter-spacing:.06em;color:var(--muted);text-decoration:none;border:1px solid var(--line);padding:2px 7px}.pilotage .card-id:hover{color:var(--amber);border-color:var(--amber)}.pilotage .menu-list .btn{display:flex;width:100%;margin:0;justify-content:flex-start;border-color:transparent;text-align:left;white-space:nowrap}.pilotage .menu-list .btn:hover{border-color:var(--line)}.pilotage .deck .menu-list{top:auto;bottom:calc(100% + 6px);left:0;right:auto;min-width:230px}.pilotage .op-next ul{list-style:none;padding:0;margin:8px 0 0}.pilotage .next-card{border-top:1px solid var(--line);padding:8px 0}.pilotage .next-line{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}.pilotage .next-title{flex:1 1 240px}.pilotage .next-meta{display:inline-flex;align-items:baseline;gap:8px;flex:none}.pilotage .next-status{color:var(--muted)}.pilotage .next-card.waiting .next-status{color:var(--red-text)}.pilotage .next-card .reply{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.pilotage .next-card textarea{flex:1 1 100%;height:70px;resize:vertical;background:var(--bg);color:var(--ink);border:1px solid var(--line);padding:8px}.pilotage .next-reply{margin-top:8px}.pilotage .deck-body{-webkit-mask-image:linear-gradient(to bottom,black calc(100% - 22px),transparent);mask-image:linear-gradient(to bottom,black calc(100% - 22px),transparent);padding-bottom:20px!important}.pilotage .deck-nav{flex-wrap:nowrap!important}.pilotage .deck-nav .btn{white-space:nowrap}@media(max-width:420px){.pilotage .deck-nav .btn{padding-left:10px;padding-right:10px}}.pilotage .op-park{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.pilotage .op-park h2{font-size:22px}.pilotage .op-park .menu-list{top:auto;bottom:calc(100% + 6px)}.pilotage .card-id{display:inline-flex;align-items:center;gap:6px;min-height:28px;background:transparent;font:inherit;font-size:12px;cursor:copy;vertical-align:middle}.pilotage .card-id .ico{width:12px;height:12px;opacity:.75}.pilotage .card-id span{min-width:10ch;text-align:left}.pilotage .card-id.copied{color:var(--ok);border-color:var(--ok)}@media(pointer:coarse){.pilotage .card-id{min-height:36px}}.pilotage .ask-card,.pilotage .op-created{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}.pilotage .ico.st{width:14px;height:14px;margin-right:6px;vertical-align:-2px;flex:none}.pilotage .op-state,.pilotage .next-status,.pilotage .status{display:inline-flex;align-items:center}.pilotage .next-card.waiting .next-status .ico{color:var(--red-text)}.pilotage .op-state.op-ok{color:var(--ok)}.pilotage .op-state.op-manque{color:var(--red-text)}.pilotage .op-state.op-na{color:var(--muted)}.pilotage .version-banner{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:14px;padding:10px 14px;border:1px solid var(--amber);background:var(--accent-soft) radial-gradient(var(--accent-soft) 1px,transparent 1.2px) 0 0/4px 4px;font-size:12px}.pilotage .version-banner>.ico{color:var(--amber)}.pilotage .vb-step{color:var(--muted)}.pilotage .vb-copy{min-height:36px;font-family:var(--mono)}.pilotage .vb-copy .ico{margin-right:8px}.pilotage .vb-copy.copied{border-color:var(--ok);color:var(--ok)}@media(max-width:850px){.pilotage .op-bar{margin:0 -14px;padding:8px 14px;gap:8px}}.pilotage .card-line>span{flex:1 1 auto;overflow-wrap:anywhere}.pilotage .card-line{display:flex;align-items:center;justify-content:space-between;gap:8px}.pilotage .card-line.me>span{color:var(--red-text)}@media(max-width:600px){.pilotage .deck{height:500px}.pilotage .deck-panels{padding:0 16px}.pilotage .deck-panels .reply{flex-wrap:wrap}.pilotage .deck textarea{flex:1 1 100%}.pilotage .deck-body{padding:16px 16px 6px}.pilotage .deck-ask>.acts{padding:8px 16px 12px}.pilotage .deck-nav{padding:8px 16px}.pilotage .deck .q{font-size:21px}.pilotage .op-bar h1{font-size:20px}.pilotage .op-back-label{display:none}.pilotage .op-ico{width:36px;height:36px}}.pilotage{background:var(--bg);color:var(--ink);min-height:100%;font-size:14px}.pilotage *{box-sizing:border-box}.pilotage .section{margin:0 0 32px}.pilotage .section h2{font:600 26px var(--font)}.pilotage .op-links{display:flex;gap:6px;flex-wrap:wrap;margin:15px 0}.pilotage .card-line{display:flex;gap:8px;align-items:center;justify-content:space-between}.pilotage .card-id{font-size:12px}.pilotage .sk{display:block}@media(max-width:899px){.pilotage button:not(.card-id),.pilotage a.btn,.pilotage summary{min-height:44px}.pilotage .deck{height:390px}}@media(max-width:700px){.pilotage .deck{height:390px}.pilotage .deck .q{font-size:19px}}.pilotage .deck-count{white-space:nowrap}@media(max-width:899px){.pilotage .card-id span{min-width:0}}.pilotage .project-pane .ptag{color:var(--amber)}.pilotage .shell{display:grid;grid-template-columns:320px minmax(0,1fr)}.pilotage .rack{position:sticky;top:0;align-self:start;height:var(--pane-h,100vh);overflow-y:auto;padding:20px 16px 16px;border-right:1px solid var(--line);min-width:0;scrollbar-width:thin}.pilotage .rack-header{margin-bottom:16px}.pilotage .rack-header h1{font-size:30px}.pilotage .rack-header span{display:block;margin-top:4px;color:var(--muted);font-size:12px}.pilotage .config-warnings{margin:8px 0 0;padding:6px 8px;border-left:2px solid var(--amber);color:var(--muted);font-size:12px;overflow-wrap:anywhere}.pilotage .strip{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:7px 10px 7px 12px;border:0;border-left:3px solid transparent;border-bottom:1px solid var(--line-soft);background:transparent;color:inherit;font:inherit;text-align:left}.pilotage button.strip:hover{background:var(--hover)}.pilotage .strip[aria-current=page]{background:var(--panel) radial-gradient(var(--dot) 1px,transparent 1.2px) 0 0/4px 4px;border-left-color:var(--amber)}.pilotage .strip-text{display:grid;min-width:0}.pilotage .strip strong{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .strip small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .strip-badge{flex:none;min-width:26px;padding:2px 6px;background:var(--red);color:var(--on-red);font-size:12px;font-weight:700;text-align:center}.pilotage .strip-home{display:block;padding:12px;border:1px solid var(--line);border-left:3px solid var(--line)}.pilotage .strip-home[aria-current=page]{border-left-color:var(--amber)}.pilotage .strip-home>strong{display:block;font:600 19px var(--font)}.pilotage .rack-counts{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;gap:8px;margin-top:10px}.pilotage .rack-counts span{display:grid;min-width:0}.pilotage .rack-counts b{color:var(--amber);font-size:22px;font-weight:600;line-height:1.1}.pilotage .rack-counts span:first-child b{color:var(--red-text)}.pilotage .rack-counts small{max-width:11ch;font-size:12px;line-height:1.25;white-space:normal;overflow:visible}.pilotage .rack-group{margin-top:18px}.pilotage .strip-counts{display:flex;gap:10px;margin-top:3px;color:var(--muted);font:12px/1.2 var(--mono)}.pilotage .sc{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.pilotage .sc .ico{width:12px;height:12px}.pilotage .sc.zero .ico{opacity:.45}.pilotage .sc:not(.zero){color:var(--ink)}.pilotage .sc-running .ico{color:var(--amber)}.sc-blocked .ico{color:var(--red-text)}.sc-ready .ico{color:var(--ui-blue,var(--muted))}.pilotage .sc-blocked:not(.zero){color:var(--red-text)}.pilotage .sc-done .ico{color:var(--ok)}.pilotage .rack-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:14px;padding-left:12px;color:var(--muted);font-size:12px}.pilotage .rack-legend select{font:12px var(--font);color:var(--ink);background:var(--panel);border:1px solid var(--line);padding:2px 4px;min-height:24px;margin-left:2px}.pilotage .rack-group h2,.pilotage .rack-group summary{margin:0 0 4px;padding-left:12px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .rack-toi h2{color:var(--red-text)}.pilotage .rack-group summary{display:flex;align-items:center;min-height:36px;margin:0;cursor:pointer}.pilotage .rack-group summary:hover{color:var(--ink)}.pilotage .rack-lists{border-top:1px solid var(--line);padding-top:6px}.pilotage .strip-list{color:var(--muted)}.pilotage .strip-list b{color:var(--ink);font-weight:600}.pilotage .pane{min-width:0;padding:20px 20px 24px}.pilotage .pane>*>:last-child{margin-bottom:0}.pilotage .stale{margin:0;padding:8px 20px;border-bottom:1px solid var(--red);color:var(--red-text)}.pilotage .deck-layout{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:16px;margin-bottom:32px}.pilotage .deck-layout>:only-child{grid-column:1/-1}.pilotage .deck-layout .section{margin:0;min-width:0}.pilotage .next-up{display:flex;flex-direction:column;min-width:0;border:1px solid var(--line);background:var(--panel);padding:20px 0 0}.pilotage .next-up h3{padding:0 16px 10px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .next-up button{display:grid;gap:3px;padding:8px 16px;border:0;border-top:1px solid var(--line);background:transparent;color:inherit;font:inherit;text-align:left;overflow:hidden}.pilotage .next-up button:hover{background:var(--hover)}.pilotage .next-up small{color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .next-up button span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.4}.pilotage .next-up button em{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;color:var(--muted);font-size:12px;font-style:normal;line-height:1.35}.pilotage .ask .act{margin:2px 0 6px;padding-left:10px;border-left:2px solid var(--amber);color:var(--ink);font-size:14px;line-height:1.4}.pilotage .deck .act{font-size:15px}.pilotage .ask:not(.deck-ask) .q{font-size:16px;font-weight:600;line-height:1.35}.pilotage .departure-board .section-head{align-items:flex-start}.pilotage .departure-board .caption{margin:6px 0 0}.pilotage .board-head,.pilotage .board-row{display:grid;grid-template-columns:minmax(150px,1.5fr) repeat(5,minmax(0,1fr));gap:0 12px;align-items:center}.pilotage .board-head{padding:8px 0;border-bottom:1px solid var(--line);color:var(--muted);font-size:12px;letter-spacing:.12em;text-transform:uppercase}.pilotage .board-row{padding:8px 0;border-bottom:1px solid var(--line-soft)}.pilotage .board-row:last-child{border-bottom:0}.pilotage .board-name{display:grid;justify-items:start;min-width:0}.pilotage .board-name button{max-width:100%;padding:0;border:0;background:none;color:var(--ink);font:inherit;font-weight:600;text-align:left;text-decoration:underline;text-decoration-color:var(--line-strong);text-underline-offset:4px}.pilotage .board-name button:hover{color:var(--amber);text-decoration-color:var(--amber)}.pilotage .board-name small{color:var(--muted);font-size:12px}.pilotage .board-none{display:none}.pilotage .board-cell{display:grid;justify-items:start;gap:3px;min-width:0}.pilotage .board-label{display:none;color:var(--ink);font-size:12px;letter-spacing:.08em;text-transform:uppercase}.pilotage .board-label.board-custom{display:block}.pilotage .board-prev{color:var(--ink);font-size:12px;white-space:nowrap}.pilotage .flap{display:inline-flex;gap:2px;perspective:300px}.pilotage .flap-digit{display:inline-block;min-width:1.15em;padding:2px 0;border:1px solid var(--line);border-radius:var(--r-chip);background:linear-gradient(var(--raised) 0 48%,var(--line-soft) 48% 53%,var(--raised) 53%);color:var(--amber-text);font:600 19px/1.25 var(--mono);text-align:center;transform-origin:50% 50%;backface-visibility:hidden}.pilotage .flap-missing .flap-digit{color:var(--faint);border-color:var(--line-soft)}.pilotage .board-single .board-head{display:none}.pilotage .board-single .board-row{grid-template-columns:repeat(5,minmax(0,1fr));padding-bottom:0}.pilotage .board-single .board-name{display:none}.pilotage .board-single .board-label{display:block}.pilotage .timeline-day+.timeline-day{margin-top:18px}.pilotage .timeline-day h3{padding-bottom:6px;border-bottom:1px solid var(--line);color:var(--amber);font:600 12px/1.4 var(--mono);letter-spacing:.1em;text-transform:uppercase}.pilotage .timeline-line{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line-soft)}.pilotage .timeline-line:has(.news-project){grid-template-columns:150px minmax(0,1fr) auto}.pilotage .news-project{min-width:0;padding:0;border:0;background:none;color:var(--amber);font:inherit;font-size:12px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pilotage .news-project:hover{text-decoration:underline}.pilotage .timeline-text{min-width:0;overflow-wrap:anywhere}.pilotage .timeline-line:has(.news-project) .timeline-text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pilotage .news-section h2{margin-bottom:14px}.pilotage .pane-bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:-20px -20px 16px;padding:14px 20px 12px;background:var(--bg);border-bottom:1px solid var(--line)}.pilotage .pane-bar h1{flex:1 1 200px;min-width:0;font-size:30px;overflow-wrap:anywhere}.pilotage .pane-back{display:none;flex:none;width:44px;border:1px solid var(--line-strong);background:transparent;color:inherit;font-size:18px}.pilotage .pane-status{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid var(--line);color:var(--muted);font-size:12px;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}.pilotage .pane-status.is-toi{border-color:var(--red);color:var(--red-text)}.pilotage .pane-status.is-avance{color:var(--amber)}.pilotage .pane-waiting .ptag{display:none}.pilotage .pane-waiting .ask+.ask,.pilotage .list-pane .ask+.ask{margin-top:18px;padding-top:18px;border-top:1px solid var(--line-soft)}.pilotage .strip-more{display:none;margin-top:10px;color:var(--muted);font-size:12px}.pilotage .project-pane .section>h2,.pilotage .list-pane .section>h2{margin-bottom:12px}.pilotage .work{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 32px}.pilotage .work h3{margin-bottom:4px;color:var(--muted);font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase}.pilotage .work .card-line{margin:0;padding:6px 0;border-bottom:1px solid var(--line-soft)}.pilotage .work .none{margin:6px 0}.pilotage .parked-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;padding:10px 0;border-bottom:1px solid var(--line-soft)}.pilotage .parked-row strong{flex:1 1 200px}.pilotage .parked-row span{color:var(--muted);font-size:12px}.pilotage .list-pane .card-line{padding:6px 0;border-bottom:1px solid var(--line-soft);margin:0}@media(max-width:899px){.pilotage .shell{display:flex;flex-direction:column;padding:12px 12px 72px}.pilotage .rack,.pilotage .pane{display:contents}.pilotage .rack-header{order:1}.pilotage .strip-home{order:2;margin-bottom:20px}.pilotage .deck-layout{order:3;display:block;margin-bottom:20px}.pilotage .next-up{display:none}.pilotage .rack-legend{order:4;margin:0 0 8px}.pilotage .rack-legend select{min-height:36px}.pilotage .rack-groups{order:4;margin-bottom:28px}.pilotage .rack-groups .rack-group:first-child{margin-top:0}.pilotage .strip-more{display:block}.pilotage .rack-group summary{min-height:44px}.pilotage .section{margin-bottom:20px}.pilotage.has-selection .rack{display:none}.pilotage.has-selection .pane{display:block}.pilotage .pane-back{display:inline-flex;align-items:center;justify-content:center}.pilotage .pane-bar{margin:-12px -12px 12px;padding:10px 12px;gap:10px}.pilotage .pane-bar h1{font-size:22px}.pilotage .strip{min-height:52px}.pilotage .strip:has(.strip-badge){justify-content:flex-start}.pilotage .strip-badge{order:-1}.pilotage .rack-counts small{max-width:none}.pilotage .board-head{display:none}.pilotage .board-row,.pilotage .board-single .board-row{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px;padding:12px 0;align-items:start}.pilotage .board-name{grid-column:1/-1;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.pilotage .board-label{display:block;font-size:12px;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.pilotage .flap-digit{font-size:15px;min-width:1.1em}.pilotage .flap{gap:1px}.pilotage .board-avant,.pilotage .flap-missing+.board-prev{display:none}.pilotage .board-empty .board-cell{display:none}.pilotage .board-empty{padding:6px 0}.pilotage .board-none{display:inline}.pilotage .board-single .board-name{display:none}.pilotage .board-single .board-empty .board-cell{display:grid}.pilotage .timeline-line:has(.news-project){grid-template-columns:minmax(0,1fr) auto;gap:0 12px}.pilotage .timeline-line:has(.news-project) .timeline-text{grid-column:1/-1;grid-row:2;padding-bottom:4px}.pilotage .work{grid-template-columns:1fr}}\n.pilotage .pulse{margin-bottom:20px}.pilotage .pulse-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:8px}.pilotage .pulse-head .eyebrow{margin:0}.pilotage .pulse-days{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:12px}.pilotage .pulse-days select{font:12px var(--font);color:var(--ink);background:var(--panel);border:1px solid var(--line);padding:2px 4px}.pilotage .pulse-days small{color:var(--faint)}.pilotage .pulse-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:1px solid var(--line);background:var(--panel)}.pilotage .pulse-tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;padding:14px 16px 10px;border:0;border-left:1px solid var(--line-soft);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.pilotage .pulse-tile:first-child{border-left:0}.pilotage .pulse-tile:hover{background:var(--hover)}.pilotage .pulse-tile.on{background:var(--accent-soft);box-shadow:inset 0 -2px 0 var(--amber)}.pilotage .pulse-label{color:var(--muted);font-size:12px;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.pilotage .pulse-value{font:600 30px/1.1 var(--font);font-variant-numeric:tabular-nums;white-space:nowrap}.pilotage .pulse-sub{color:var(--muted);font-size:12px;line-height:1.3;min-height:2.6em}.pilotage .pulse-curve{width:100%;height:36px;margin-top:6px;overflow:visible}.pilotage .pulse-curve path{fill:none;stroke:var(--amber);stroke-width:1.6;vector-effect:non-scaling-stroke;stroke-linejoin:round}.pilotage .pulse-curve circle{fill:var(--amber)}.pilotage .pulse-curve .pulse-window{fill:var(--accent-soft)}.pilotage .pulse-detail{border:1px solid var(--line);border-top:0;background:var(--panel);padding:14px 16px}.pilotage .pulse-detail h3{font-size:15px;margin-bottom:8px}.pilotage .pulse-detail h3 small{color:var(--muted);font-weight:400}.pilotage .pulse-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 16px;align-items:baseline;padding:6px 0;border-top:1px solid var(--line-soft)}.pilotage .pulse-row .news-project{font-size:13px}.pilotage .pulse-row b{font-variant-numeric:tabular-nums;text-align:right}.pilotage .pulse-row small{color:var(--muted);text-align:right;min-width:8ch}@media(max-width:899px){.pilotage .pulse-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .pulse-tile:nth-child(3){border-left:0}.pilotage .pulse-tile:nth-child(n+3){border-top:1px solid var(--line-soft)}.pilotage .pulse-value{font-size:24px}.pilotage .pulse-tile{padding:12px 12px 8px}.pilotage .pulse-detail .news-project{min-height:44px}}\n/* Shape: the host's radii (Hermes v1), so the page follows the client when it changes. */\n.pilotage .section,.pilotage .op-aspect,.pilotage .next-up,.pilotage .deck,.pilotage .version-banner,.pilotage .strip-home,.pilotage .pulse-tiles,.pilotage .history-panel,.pilotage .comms-dialog{border-radius:var(--r-card)}.pilotage .btn,.pilotage .ask-open,.pilotage .ask-x,.pilotage textarea,.pilotage select,.pilotage input,.pilotage .op-back,.pilotage .pane-back,.pilotage .op-chip,.pilotage .strip,.pilotage .picker-field,.pilotage .picker-toggle,.pilotage .picker-clear,.pilotage .pulse-tile{border-radius:var(--r-control)}.pilotage .strip-home{border-radius:var(--r-card)} /* after .strip: the overview strip is a card */\n.pilotage .flap-digit,.pilotage .op-number,.pilotage .op-ico,.pilotage .card-id,.pilotage .comms-channel,.pilotage .comms-pair,.pilotage .comms-status{border-radius:var(--r-chip)}.pilotage .pane-status,.pilotage .strip-badge{border-radius:var(--r-round)}.pilotage .menu-list,.pilotage .ask-panel,.pilotage .picker-popover{border-radius:var(--r-floating)}.pilotage .next-up button:last-child{border-radius:0 0 var(--r-card) var(--r-card)}.pilotage .history-header{border-radius:var(--r-card) var(--r-card) 0 0}.pilotage .pulse-tiles:has(+ .pulse-detail){border-radius:var(--r-card) var(--r-card) 0 0}.pilotage .pulse-detail{border-radius:0 0 var(--r-card) var(--r-card)}.pilotage .pulse-tile:first-child{border-top-left-radius:var(--r-card);border-bottom-left-radius:var(--r-card)}.pilotage .pulse-tile:last-child{border-top-right-radius:var(--r-card);border-bottom-right-radius:var(--r-card)}.pilotage .pulse-tiles:has(+ .pulse-detail) .pulse-tile{border-bottom-left-radius:0;border-bottom-right-radius:0}@media(max-width:899px){.pilotage .pulse-tile:first-child{border-bottom-left-radius:0}.pilotage .pulse-tile:nth-child(2){border-top-right-radius:var(--r-card)}.pilotage .pulse-tile:nth-child(3){border-bottom-left-radius:var(--r-card)}.pilotage .pulse-tile:last-child{border-top-right-radius:0}.pilotage .pulse-tiles:has(+ .pulse-detail) .pulse-tile:nth-child(3){border-bottom-left-radius:0}}";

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
.pilotage .qs-loading-sticky{position:sticky;bottom:-6px;z-index:1;background:var(--raised)}
.pilotage .qs-loading-row{cursor:default;min-height:71px;box-sizing:border-box}
.pilotage .qs-loading-icon.sk{height:20px;flex:none;margin:0;border-radius:var(--r-control)}
.pilotage .qs-loading-title.sk{height:12px;margin:3px 0 6px}
.pilotage .qs-loading-sub.sk{height:8px;margin:4px 0}
.pilotage .goal-reading .goal-target-sk{height:23.8px;margin:0}
.pilotage .goal-reading .goal-vision-sk{height:16px;margin:6px 0 0}
.pilotage .new-thread-sk.sk{display:inline-block;height:16px;margin:0;vertical-align:middle;flex:none}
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
@media(max-width:599px){.pilotage .ind-range>*{order:1}.pilotage .ind-range>:first-child{order:0}.pilotage .ind-range .ind-undo{order:0}.pilotage .ind-trend-head{flex-direction:column;gap:2px}.pilotage .ind-view{padding:0}.pilotage .ind-figures{grid-template-columns:repeat(2,minmax(0,1fr))}.pilotage .ind-table,.pilotage .ind-table tbody,.pilotage .ind-table tr,.pilotage .ind-table td{display:block;width:100%;box-sizing:border-box}.pilotage .ind-table thead{display:none}.pilotage .ind-table tr{border:1px solid var(--line);border-radius:var(--r-card);margin-bottom:10px;padding:8px}.pilotage .ind-table td,.pilotage .ind-table td.ind-num{display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:right;border:0}.pilotage .ind-table td:before{content:attr(data-label);color:var(--muted);text-align:left}.pilotage .ind-table td>*{min-width:0}}
.pilotage .card-title-with-models{display:block;min-width:0}.pilotage .card-models{display:block;min-height:16px;line-height:16px;font-size:12px;color:var(--muted);white-space:pre-line;overflow-wrap:anywhere}.pilotage .card-models-sk.sk{display:inline-block;max-width:100%;height:10px;margin:0;vertical-align:middle}.pilotage .timeline-line,.pilotage .card-line{align-items:start}.pilotage .timeline-line:has(.news-project) .timeline-text{display:block;overflow:visible}.pilotage .timeline-line:has(.news-project) .card-title-with-models>:first-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pilotage .history-body .timeline-line:has(.news-project) .card-title-with-models>:first-child{-webkit-line-clamp:unset}.pilotage .sheet-head .card-models{font-size:13px;line-height:18px}.pilotage .sheet-model-run{margin-top:5px;white-space:pre-line;overflow-wrap:anywhere}
.pilotage .ind-tabs .op-chip{flex-direction:row;align-items:center;gap:6px;white-space:nowrap}.pilotage .ind-badge{display:inline-flex;align-items:center}.pilotage .ind-trend-hover,.pilotage .ind-trend-brush{position:absolute;top:0;bottom:0;pointer-events:none;background:color-mix(in srgb,var(--amber) 22%,transparent)}.pilotage .ind-trend-brush{border-inline:2px solid var(--amber)}.pilotage .ind-trend-wait{position:absolute;inset:25% 15%;z-index:3;pointer-events:none}.pilotage .ind-trend-card{position:relative}.pilotage .ind-trend-dim{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--panel) 60%,transparent);pointer-events:none;z-index:1}.pilotage .ind-trend-dot.ind-trend-on{stroke-width:10px}.pilotage .ind-trend-bar.ind-trend-on{opacity:1;stroke:color-mix(in srgb,var(--amber) 65%,var(--ink))}.pilotage .ind-trend-tag{position:absolute;bottom:calc(100% + 4px);z-index:2;max-width:100%;white-space:nowrap;font-size:12px;color:var(--ink);background:var(--panel);padding:3px 6px;border-radius:var(--r-chip);pointer-events:none}
`;
  // Skeletons take the place and size of the component they announce (docs/hermes-shape-and-icons.md, « Loading states »).
  const CSS_LOADING = `
/* figures, logos, project page */
.pilotage .logo-loading.sk{height:100%;margin:0}.pilotage .logo-tile-sk.sk{height:40px;margin:0}.pilotage .logo-picker-loading{width:40px;height:40px}.pilotage .strip-badge-loading{flex:none}.pilotage .strip-badge-sk.sk{height:20px;margin:0;border-radius:var(--r-round)}
.pilotage .departure-board .section-head{position:relative}.pilotage .board-refresh{position:absolute;left:0;right:0;bottom:-3px}.pilotage .board-refresh .sk{height:3px;margin:0}.pilotage .board-loading .board-label{width:100%}.pilotage .board-loading .sk{margin:0}.pilotage .board-sk-value.sk{height:28px}.pilotage .board-sk-label.sk,.pilotage .board-sk-prev.sk{height:10px}
.pilotage .op-link-sk .sk,.pilotage .op-chip-sk .sk{margin:0}.pilotage .op-chip-sk{display:inline-flex;align-items:center}.pilotage .op-skeleton{padding-top:0}.pilotage .pulse-value .sk{height:1.1em;margin:0}.pilotage .pulse-sub-sk.sk{margin:0}.pilotage .pulse-curve-sk.sk{margin-top:6px;margin-bottom:0;height:36px}.pilotage .overview .pulse-curve-sk.sk{height:20px}
@media(max-width:899px){.pilotage .strip:has(.strip-badge-loading){justify-content:flex-start}.pilotage .strip-badge-loading{order:-1}.pilotage .board-sk-value.sk{height:23px}.pilotage .pulse-tiles .pulse-curve-sk{display:none}}


/* history, overview, first paint */
.pilotage .timeline-skeleton h3 .sk{max-width:100%;margin:0}.pilotage .timeline-skeleton .timeline-line .sk{max-width:100%;margin:4px 0}.pilotage .timeline-skeleton .timeline-id{min-height:28px;display:flex;align-items:center}.pilotage .picker-loading-row{min-height:44px;padding:8px 12px}.pilotage .picker-loading-row .sk{margin:8px 0}.pilotage .deck-skeleton .deck-action-sk{height:36px;margin:0}.pilotage .deck-skeleton .next-up-sk-row{padding:8px 16px;border-top:1px solid var(--line);min-height:56px}.pilotage .deck-skeleton .next-up-sk-row .sk{margin:4px 0}.pilotage .rack-skeleton .rack-search-sk{height:44px}.pilotage .rack-skeleton .rack-logo-sk{height:28px;flex:none;margin:0}.pilotage .rack-skeleton .strip{justify-content:flex-start}.pilotage .rack-skeleton .strip-text .sk{margin:3px 0;max-width:100%}.pilotage .project-skeleton .project-logo-sk{height:40px;flex:none;margin:0}.pilotage .project-skeleton .project-status-sk{height:28px}.pilotage .project-skeleton .thread-row{min-height:36px}.pilotage .project-skeleton .card-line,.pilotage .list-skeleton .card-line{min-height:40px}.pilotage .project-skeleton .card-line .sk,.pilotage .list-skeleton .card-line .sk{max-width:100%}


/* communications, card sheet, images, line */
.pilotage .comms-caption-loading .sk,.pilotage .comms-review-loading .sk{margin:0;max-width:100%}.pilotage .comms-loading .comms-row .sk{max-width:100%}.pilotage .comms-loading .comms-hook{flex:1}.pilotage .comms-loading .comms-moves{min-width:80px}
.pilotage .comms-media{position:relative;max-width:100%}.pilotage .comms-media-loading,.pilotage .comms-media-sk.sk{height:200px;margin:0}.pilotage .comms-media.is-loading video{position:absolute;inset:0;width:100%;height:200px}.pilotage .comms-media.is-loading .comms-media-loading{position:relative;z-index:1;pointer-events:none}.pilotage .comms-media img,.pilotage .comms-media video{max-width:100%}
.pilotage .sheet-status-sk.sk{height:40px;margin:0}.pilotage .sheet-status-mobile .sheet-meta-label{flex:none}.pilotage .sheet-status-mobile .sheet-status-sk.sk{height:44px}.pilotage .sheet-loading{min-height:min(560px,60vh)}.pilotage .sheet-title-sk.sk{height:26px;margin:4px 0}.pilotage .sheet-model-loading-row{display:flex;align-items:center;min-height:44px;padding:9px 12px}.pilotage .sheet-model-loading-row .sk{margin:0}.pilotage .sheet-thumb-loading,.pilotage .sheet-thumb-sk.sk{width:100%;height:100%;margin:0}.pilotage .sheet-icon-sk.sk{height:18px;margin:0}.pilotage .composer-reading-sk.sk{height:100%;margin:0;border-radius:var(--r-control)}
.pilotage .house-head-sk.sk{max-width:100%;margin:17px 0}.pilotage .line-wait .sk{margin:3px 0}.pilotage .line-logo-sk.sk{height:100%;margin:0}.pilotage .line-turns.line-turns-sk.sk{display:block;width:calc(100% - 4px);height:3px;margin:0}.pilotage .register .line-turns.line-turns-sk.sk{width:40px}.pilotage .line-label-sk.sk{display:inline-block;height:10px;margin:0;flex:none}.pilotage .line-tip-sk.sk{height:10px;margin:5px 0 0;max-width:100%}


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
    style.textContent = HavesomeFactories.css + CSS + CSS_COMMS + CSS_HISTORY + CSS_FOOT + CSS_VISIT + CSS_SEARCH + CSS_UNDO + CSS_INDICATORS + `
.pilotage-scroll,.pilotage-scroll *{-webkit-user-select:text;user-select:text}
.pilotage-scroll :is(button,[role=button],summary,select,svg){-webkit-user-select:none;user-select:none}
html[data-pilotage-resizing] .pilotage-scroll *{-webkit-user-select:none;user-select:none}
.pilotage-scroll:has(.comms-overlay,.history-overlay) *:not(:is(.comms-overlay,.history-overlay) *){-webkit-user-select:none;user-select:none}
.pilotage .card-open{display:inline;min-height:0;padding:0;margin:0;border:0;background:none;color:inherit;font:inherit;text-align:inherit;line-height:inherit;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line-strong);text-underline-offset:3px;overflow-wrap:anywhere}
.pilotage button.card-open{min-height:0}.pilotage .card-open:hover,.pilotage .card-open:focus-visible{text-decoration-color:currentColor;color:var(--ink)}\n.pilotage .inline-link{color:var(--amber);text-decoration:underline;text-decoration-color:currentColor;text-underline-offset:3px;overflow-wrap:anywhere;cursor:pointer}\n.pilotage .inline-link:hover{text-decoration-thickness:2px}
.pilotage .card-sheet{width:min(62rem,94vw);max-width:none;max-height:min(84vh,54rem);padding:0;overflow:hidden;display:flex;flex-direction:column}
.pilotage .card-sheet .sheet-head{flex:none;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:16px 20px 12px;background:var(--raised)}
.pilotage .sheet-head-row{display:flex;align-items:flex-start;gap:8px}.pilotage .sheet-head h2{flex:1;min-width:0;margin:0;font-size:18px;line-height:1.35;overflow-wrap:anywhere}.pilotage .sheet-tools{display:flex;align-items:flex-start;gap:8px;flex:none}.pilotage .sheet-status-mobile{display:none}.pilotage .card-sheet .sheet-head{position:relative;z-index:2}.pilotage .card-sheet :is(.sheet-status-mobile,.sheet-status-aside) .menu>button{width:100%;justify-content:flex-start;text-align:left}.pilotage .card-sheet :is(.sheet-status-mobile,.sheet-status-aside) .menu>button>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.pilotage .card-sheet :is(.sheet-status-mobile,.sheet-status-aside) .ico.st{flex:none;margin:0}.pilotage .card-sheet :is(.sheet-status-mobile,.sheet-status-aside) .menu-list{left:0;right:auto;min-width:100%;width:max-content;max-width:100%;display:grid;gap:2px}.pilotage .card-sheet :is(.sheet-status-mobile,.sheet-status-aside) .menu-list .btn{white-space:nowrap}
.pilotage .card-sheet .sheet-id{font-size:12px;border:1px solid var(--line);border-radius:var(--r-chip);padding:0 4px;min-height:28px;color:var(--muted);cursor:copy}.pilotage .card-sheet .sheet-id .ico{width:12px;height:12px}.pilotage .sheet-att-actions{display:flex;flex-wrap:wrap;gap:8px}.pilotage .sheet-att-actions .btn{white-space:nowrap}.pilotage .card-sheet .sheet-id:hover{color:var(--amber);border-color:var(--amber)}.pilotage .card-sheet .sheet-id.copied{color:var(--ok)}
.pilotage .ico.st-running{color:var(--amber)}.pilotage .ico.st-blocked{color:var(--red-text)}.pilotage .ico.st-done{color:var(--ok)}.pilotage .ico.st-ready{color:var(--ui-blue,var(--muted))}.pilotage .ico.st-review{color:var(--ui-yellow,var(--amber))}.pilotage .ico.st-scheduled{color:var(--ui-purple,var(--muted))}.pilotage .ico.st-triage,.pilotage .ico.st-todo{color:var(--muted)}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;min-height:36px;padding:0;border:0;background:none;color:var(--muted);border-radius:var(--r-control)}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn:hover{background:var(--hover);color:var(--ink)}
.pilotage .sheet-aside .menu>button{width:100%;justify-content:flex-start;text-align:left}.pilotage .sheet-ws{display:flex;align-items:flex-start;gap:6px}.pilotage .sheet-ws>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:4px}.pilotage .sheet-ws-path{font-size:12px;line-height:1.4;color:var(--muted);overflow-wrap:anywhere}.pilotage .sheet-aside .sheet-meta-value{font-size:13px}
.pilotage .card-sheet .sheet-close{flex:none;height:36px;min-height:36px;width:36px;padding:0;display:inline-flex;align-items:center;justify-content:center}.pilotage .sheet-id,.pilotage .sheet-mono{font-family:var(--mono)}
.pilotage .pulse-value:has(.sk){width:100%}.pilotage .rack-updating{display:inline-block;width:44px}.pilotage .ind-header{position:relative}.pilotage .ind-computed{min-width:110px}.pilotage .ind-refresh{position:absolute;inset:auto 0 -1px}.pilotage .ind-refresh .sk{height:3px;margin:0}.pilotage .threads-loading .sk.thread-row{height:36px}.pilotage .sheet-error{margin:0;padding:8px 20px;color:var(--red-text)}.pilotage .sheet-loading{padding:20px}
.pilotage .sheet-columns{display:flex;min-height:0;flex:1;overflow:hidden}.pilotage .sheet-main{min-width:0;flex:1;overflow-y:auto;padding:8px 20px 20px;display:flex;flex-direction:column;gap:20px}.pilotage .sheet-aside{width:16rem;flex:none;min-width:0;overflow-y:auto;border-left:1px solid var(--line);padding:8px 16px 20px;display:flex;flex-direction:column;gap:16px}
.pilotage .sheet-meta-label,.pilotage .sheet-part h3{margin:0;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.pilotage .sheet-meta-value{margin-top:4px;overflow-wrap:anywhere}.pilotage .sheet-part-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.pilotage .sheet-body{line-height:1.55}.pilotage .sheet-edit{display:grid;gap:8px}.pilotage .sheet-edit textarea{width:100%;resize:vertical}.pilotage .sheet-edit>div{display:flex;gap:8px}
.pilotage .sheet-diagnostic{padding:10px 12px;border:1px solid var(--line-strong);border-radius:var(--r-control)}.pilotage .sheet-comments{list-style:none;margin:0;padding:0;display:grid;gap:12px}.pilotage .sheet-who{display:flex;gap:8px;align-items:baseline}.pilotage .sheet-who small{color:var(--muted)}.pilotage .sheet-badge{padding:1px 6px;font-size:12px}.pilotage .sheet-links{display:grid;gap:4px}.pilotage .card-sheet .sheet-link{display:flex;align-items:flex-start;justify-content:flex-start;gap:6px;width:100%;margin:0;text-align:left;white-space:normal;line-height:1.35}.pilotage .card-sheet .sheet-link .ico.st{margin:2px 0 0;display:inline-block}.pilotage .card-sheet .sheet-link>span{min-width:0;overflow-wrap:anywhere}.pilotage .card-sheet .sheet-tools .menu-list{left:auto;right:0}.pilotage .card-sheet .menu-list .btn{display:flex;align-items:center;justify-content:flex-start;gap:8px;width:100%;text-align:left;-webkit-user-select:none;user-select:none}.pilotage .card-sheet .menu-list .btn .ico.st{display:inline-block;margin:0}.pilotage .card-sheet .menu-list .btn.on{background:var(--accent-soft);color:var(--ink);border-color:transparent}.pilotage .card-sheet .sheet-head-row .sheet-close{border:0;background:none;color:var(--muted);border-radius:var(--r-control)}.pilotage .card-sheet .sheet-head-row .sheet-close:hover{background:var(--hover);color:var(--ink)}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn .ico circle{fill:currentColor}.pilotage .card-sheet .sheet-head-row .menu>button.composer-btn .ico,.pilotage .card-sheet .sheet-head-row .sheet-close .ico{display:block;width:20px;height:20px;margin:0}
.pilotage .sheet-atts{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:12px}.pilotage .sheet-att{min-width:0;display:grid;gap:4px}.pilotage .sheet-att small{color:var(--muted)}.pilotage .sheet-thumb{display:block;width:100%;aspect-ratio:4/3;min-height:0;padding:0;border:1px solid var(--line);border-radius:var(--r-control);overflow:hidden;background:var(--panel);cursor:zoom-in}.pilotage button.sheet-thumb{min-height:0}.pilotage .sheet-thumb img{display:block;width:100%;height:100%;object-fit:cover}.pilotage .sheet-att-meta{display:flex;align-items:center;gap:6px;min-width:0}.pilotage .sheet-att-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.pilotage button.sheet-att-get{flex:none;height:32px;min-height:32px;width:32px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.pilotage .sheet-zoom{position:fixed;inset:0;z-index:1100;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:56px 16px 16px;cursor:zoom-out}.pilotage .sheet-zoom img{max-width:100%;max-height:100%;object-fit:contain}.pilotage .sheet-zoom .sheet-close{position:absolute;top:12px;right:12px}
@media(max-width:720px){.pilotage .sheet-head-row{flex-direction:column}.pilotage .sheet-head-row h2{order:2;width:100%}.pilotage .sheet-tools{order:1;width:100%}.pilotage .sheet-tools .sheet-id{margin-right:auto}.pilotage .sheet-status-mobile{display:flex;align-items:center;gap:12px}.pilotage .sheet-status-mobile .menu{flex:1;min-width:0}.pilotage .sheet-status-aside{display:none}.pilotage .card-sheet{width:100vw;max-width:none;height:100dvh;max-height:none;border:0;border-radius:0}.pilotage .sheet-columns{display:block;overflow-y:auto}.pilotage .sheet-main,.pilotage .sheet-aside{width:auto;overflow:visible;padding:16px}.pilotage .sheet-aside{border-left:0;border-top:1px solid var(--line)}}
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
.pilotage .sheet-main>.sheet-update+.sheet-fold{margin-top:12px}.pilotage .sheet-main>.sheet-fold+.sheet-fold{margin-top:0}.pilotage .sheet-main>.sheet-fold{border-bottom:1px solid var(--line)}.pilotage .sheet-fold-heading{display:flex;align-items:center;gap:4px}.pilotage .sheet-fold-heading h3{flex:1;min-width:0;margin:0}.pilotage .sheet-fold h3 .sheet-fold-button{width:100%;display:flex;align-items:center;gap:12px;text-align:left;min-height:52px;padding:12px 4px;background:none;border:0;color:var(--ink);font:inherit;cursor:pointer}.pilotage .sheet-fold-button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.pilotage .sheet-fold-chevron{display:flex;color:var(--muted)}.pilotage .sheet-fold-chevron.closed{transform:rotate(-90deg)}.pilotage .sheet-fold-text{min-width:0;display:grid;gap:4px}.pilotage .sheet-fold-text strong{font-size:14px}.pilotage .sheet-fold-preview{font-size:12px;font-weight:400;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pilotage .sheet-fold-content{padding:8px 0 18px}.pilotage .sheet-fold-content[hidden]{display:none}.pilotage .sheet-fold .sheet-comments{gap:0}.pilotage .sheet-fold .sheet-comments>li{padding:16px 0}.pilotage .sheet-fold .sheet-comments>li:first-child{padding-top:0}.pilotage .sheet-fold .sheet-comments>li+li{border-top:1px solid var(--line-soft)}
.pilotage .sheet-zoom{cursor:default;padding:0;flex-direction:column}.pilotage .sheet-zoom-stage{flex:1;width:100%;min-height:0;display:flex;align-items:center;justify-content:center;padding:56px 16px 72px;overflow:hidden;touch-action:none}.pilotage .sheet-zoom-stage img{max-width:100%;max-height:100%;object-fit:contain;transform-origin:center;cursor:zoom-in;user-select:none;-webkit-user-select:none}.pilotage .sheet-zoom-stage.zoomed img{cursor:grab}.pilotage .sheet-zoom-stage.zoomed img:active{cursor:grabbing}.pilotage .sheet-zoom-tools{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;padding:4px;border:1px solid var(--line-strong);border-radius:var(--r-floating);background:var(--raised);box-shadow:var(--shadow)}.pilotage .sheet-zoom-tools .sheet-icon{width:44px;height:44px;min-height:44px;color:var(--ink)}.pilotage .sheet-zoom-tools .sheet-icon:nth-child(2){width:auto;min-width:64px;padding:0 8px;font:600 12px var(--mono)}.pilotage .sheet-zoom>.sheet-close{position:absolute;top:12px;right:12px;width:44px;height:44px;color:var(--ink)}
@media(pointer:coarse),(max-width:899px){.pilotage .sheet-icon,.pilotage .card-sheet .sheet-id{min-height:44px}.pilotage .sheet-icon{height:44px}.pilotage .sheet-icon{width:44px}.pilotage .sheet-part-title .sheet-icon{margin:-12px 0}}
.pilotage .ind-range{display:flex;align-items:center;gap:8px;flex:1 0 100%;flex-wrap:wrap;min-width:0}.pilotage .ind-range input,.pilotage .ind-range button{min-height:44px;max-width:100%;padding:6px 9px;border:1px solid var(--line);border-radius:var(--r-control);background:var(--panel);color:var(--ink);font:inherit}.pilotage .ind-range button{cursor:pointer}.pilotage .ind-range button:hover{background:var(--hover)}
.pilotage .house-head{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}.pilotage .house-head h2{margin:0 6px 0 0}.pilotage .house-head>p{margin:0;flex:1 1 200px;min-width:0;color:var(--muted)}.pilotage .house-note{margin:4px 0 0;color:var(--muted);font-size:13px}.pilotage .house-head>.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;margin:0;padding:0 12px;white-space:nowrap}.pilotage .house-head>.btn .ico{flex:none;width:16px;height:16px;margin:0}
.pilotage .slots-open{font-weight:600}.pilotage .slots-open.blocked{border-color:var(--amber)}.pilotage .slots-panel{position:absolute;right:0;top:calc(100% + 6px);z-index:20;display:flex;flex-direction:column;gap:6px;box-sizing:border-box;width:360px;max-width:100%;max-height:min(620px,76vh);padding:10px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line-strong);border-radius:var(--r-floating);background:var(--raised);box-shadow:var(--shadow);font-size:14px}.pilotage .slots-panel small{display:block;color:var(--muted);font-size:13px;line-height:1.4}.pilotage .slots-row{display:flex;align-items:center;gap:4px}.pilotage .slots-close{flex:none;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:var(--r-control);background:none;color:var(--muted);cursor:pointer}.pilotage .slots-close:hover{background:var(--hover);color:var(--ink)}.pilotage .slots-close .ico{margin:0}
.pilotage .slots-modes{flex:1;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--line-strong);border-radius:var(--r-control)}.pilotage .slots-panel .slots-mode{min-width:0;min-height:44px;padding:0 4px;border:0;border-radius:var(--r-control);background:none;color:var(--ink);font:inherit;text-align:center;cursor:pointer}.pilotage .slots-panel .slots-mode:hover{background:var(--hover)}.pilotage .slots-panel .slots-mode.unavailable{color:var(--muted)}.pilotage .slots-panel .slots-mode[aria-checked=true]{background:var(--accent-soft);box-shadow:inset 0 0 0 2px var(--line-strong);font-weight:700}.pilotage .slots-help{margin:0;color:var(--muted);font-size:13px;line-height:1.3}.pilotage .slots-auto{display:grid;gap:8px}
.pilotage .slots-field{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.pilotage .slots-field label{flex:1 1 130px}.pilotage .slots-bounds{display:flex;flex-wrap:wrap;gap:8px 12px}.pilotage .slots-bounds .slots-field{display:grid;justify-items:start}.pilotage .slots-unit{width:26px;color:var(--muted)}.pilotage .slots-step{display:inline-flex;flex:none;border:1px solid var(--line-strong);border-radius:var(--r-control);overflow:hidden}.pilotage .slots-step button,.pilotage .slots-step input{box-sizing:border-box;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:0;background:none;color:var(--ink);font:600 16px var(--mono);text-align:center;cursor:pointer}.pilotage .slots-step input{width:56px;border-inline:1px solid var(--line-strong);cursor:text}.pilotage .slots-step :focus-visible,.pilotage .slots-mode:focus-visible{outline-offset:-2px}.pilotage .slots-step button:hover:not(:disabled){background:var(--hover)}.pilotage .slots-step button:disabled{color:var(--muted);cursor:default}.pilotage .slots-step input[aria-invalid]{box-shadow:inset 0 0 0 2px var(--red-text)}.pilotage p.slots-error{flex:1 0 100%;margin:0;font-size:13px}.pilotage .slots-error{color:var(--red-text)}
.pilotage .slots-reading{margin:0}.pilotage .slots-rules{border-top:1px solid var(--line)}.pilotage .slots-rules summary{display:flex;align-items:flex-start;gap:8px;min-height:44px;padding:10px 0;cursor:pointer}.pilotage .slots-rules fieldset{display:grid;gap:8px;min-width:0;margin:0 0 16px;padding:0;border:0}.pilotage .slots-rules legend{padding:0;margin-bottom:8px;font-weight:600}.pilotage .slots-rules p{margin:0}
.pilotage .slots-foot{position:sticky;bottom:0;z-index:1;display:flex;align-items:center;gap:12px;min-height:60px;box-sizing:border-box;margin-top:auto;padding:6px 0 0;border-top:1px solid var(--line);background:var(--raised);font-size:13px}.pilotage .slots-foot>span{flex:1;min-width:0}.pilotage .slots-foot .btn{flex:none;min-height:44px}.pilotage .slots-panel .btn[aria-disabled=true]{cursor:default;background:var(--panel);color:var(--muted);border-color:var(--line-strong)}
.pilotage .slots-restart fieldset{margin:0;padding:0;border:0}.pilotage .slots-restart legend{padding:0;font-weight:600}.pilotage .slots-restart label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}.pilotage .slots-restart label input{flex:none;width:18px !important;height:18px;min-width:0 !important;min-height:0 !important;margin:0;accent-color:var(--primary)}.pilotage .slots-restart .btn{min-height:44px}
.pilotage .slots-actions{display:flex;flex-wrap:wrap;gap:8px}.pilotage .slots-actions .btn{min-height:44px}.pilotage .slots-block{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;margin:12px 0;padding:12px 14px;border:1px solid var(--amber);border-radius:var(--r-control)}.pilotage .slots-block.failed{border-color:var(--red-text)}.pilotage .slots-block>div:first-child{flex:1 1 280px;min-width:0}.pilotage .slots-block p{margin:2px 0 0}.pilotage .slots-undo{min-height:44px;border:0;background:none;padding:0 4px;color:var(--ink);text-decoration:underline;cursor:pointer;font:inherit}
@media(max-width:600px){.pilotage .queue-section .house-head{display:flex}.pilotage .queue-section>.house-head h2,.pilotage .queue-section>.house-head>p{flex:1 0 100%;margin:0}.pilotage .queue-section>.house-head{gap:6px}.pilotage .queue-section>.house-head>.slots-open{flex:1 1 auto}.pilotage .queue-section>.house-head>.btn{min-width:0;gap:6px;padding:0 8px;font-size:14px}.pilotage .queue-section>.house-head>.house-size{width:44px;padding:0}.pilotage .queue-section>.house-head>.house-size span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.pilotage .slots-layer{position:fixed;inset:0;z-index:950;background:rgba(0,0,0,.65)}.pilotage .slots-panel{position:absolute;inset:auto 0 0;width:100%;max-height:85dvh;border-width:1px 0 0;border-radius:var(--r-floating) var(--r-floating) 0 0}.pilotage .slots-panel{padding-bottom:calc(10px + env(safe-area-inset-bottom))}}
.pilotage .line-view{container-type:inline-size;min-width:0;margin:10px 0 8px}
.pilotage .hsf .about-name{white-space:pre-line}.pilotage .line-thinking{display:inline-flex;flex:none;flex-direction:column-reverse;gap:2px;height:13px;margin-left:2px}.pilotage .register .line-thinking{margin:0 4px}.pilotage .line-thinking i{width:3px;height:3px;border-radius:50%;background:color-mix(in srgb,var(--ui-purple,var(--ink)) 65%,var(--ink))}
.pilotage .line-rail{display:flex;flex-wrap:wrap;gap:16px 0}.pilotage .line-rail>*{flex:1 1 104px;box-sizing:border-box;min-width:0;border-left:1px solid var(--line);padding:0 12px}.pilotage .line-rail>:first-child{border:0;padding-left:0}.pilotage .line-rail>:last-child{padding-right:0}.pilotage .line-rail>.is-scheduled{flex-basis:122px}.pilotage .line-rail>.is-work{flex:0 1 560px}.pilotage .line-column{display:grid;align-content:start;gap:12px}.pilotage .line-room h3{margin:0 0 8px;color:var(--muted);font-size:12px;font-weight:400}.pilotage .line-room.is-mine:has(.line-cell) h3{color:var(--red-text)}
.pilotage .line-desks{display:grid;grid-template-columns:repeat(auto-fill,minmax(60px,1fr));max-width:540px;gap:8px 4px}.pilotage .line-cell{min-width:0}.pilotage .line-card{box-sizing:border-box;cursor:pointer;background:none;color:var(--ink);border:0;padding:0;font:inherit}.pilotage .line-card:focus-visible,.pilotage .line-more:focus-visible{outline:2px solid var(--amber);outline-offset:1px}.pilotage .desk .line-card{width:100%;display:flex;align-items:flex-start;flex-direction:column;gap:2px;min-width:0!important}.pilotage .line-logo{display:block;width:40px;max-width:100%;aspect-ratio:1;border:1px solid var(--line-strong);border-radius:var(--r-chip);overflow:hidden}.pilotage .line-logo.closes{border:1px dashed var(--amber)}.pilotage .line-logo .logo-initials{font-size:15px}.pilotage .line-footer{display:flex;align-items:center;width:100%;min-width:0;color:var(--muted);font-size:12px}.pilotage .line-footer span:not(.line-thinking){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pilotage .line-act{width:14px;height:14px;flex:none;color:var(--amber);margin:0 2px 0 0}.pilotage .line-act.is-idle{color:var(--muted)}.pilotage .line-act.is-stale{color:var(--red-text)}
@keyframes line-pulse{0%,100%{color:var(--amber)}50%{color:color-mix(in srgb,var(--amber) 45%,var(--bg))}}.pilotage .line-act.pulse{animation:line-pulse 3.2s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.pilotage .line-act.pulse{animation-duration:3.2s!important;animation-iteration-count:infinite!important}}
.pilotage .line-turns{display:flex;gap:2px;width:calc(100% - 4px);height:3px}.pilotage .line-turns i{flex:1;background:var(--line-strong)}.pilotage .line-turns i.filled{background:var(--amber)}.pilotage .line-empty{display:block;width:40px;max-width:100%;aspect-ratio:1;border:1px dashed var(--line-strong);border-radius:var(--r-chip)}.pilotage .line-empty.off{border-style:solid;background:repeating-linear-gradient(45deg,transparent 0 3px,var(--line-strong) 3px 4px)}.pilotage .line-empties{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.pilotage .line-empties .line-empty{width:22px}
.pilotage .line-small{display:flex;flex-wrap:wrap;align-items:center}.pilotage .small .line-card,.pilotage .line-more{display:grid;place-items:center;min-width:26px;min-height:26px;padding:2px}.pilotage .small .line-logo{width:22px}.pilotage .small .logo-initials{font-size:26px;transform:scaleX(.6);transform-origin:16px 0}.pilotage .line-more{border:1px solid var(--line-strong);border-radius:var(--r-chip);background:none;color:var(--ink);font:inherit;font-size:12px;cursor:pointer}
.pilotage .line-register{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:28px}.pilotage .register .line-card{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;border-top:1px solid var(--line);text-align:left}.pilotage .register .line-logo{width:28px;flex:none}.pilotage .line-register-copy{flex:1;min-width:0}.pilotage .line-title,.pilotage .line-meta{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pilotage .line-meta{display:flex;align-items:center;color:var(--muted);font-size:12px}.pilotage .line-meta span:not(.line-thinking){min-width:0;overflow:hidden;text-overflow:ellipsis}.pilotage .register .line-turns{width:40px;flex:none}.pilotage .line-view>.line-room:not(:first-child){margin-top:16px}
.pilotage .line-tip[popover]{position:fixed;inset:auto;margin:0;padding:12px;width:max-content;max-width:min(290px,calc(100vw - 16px));border:1px solid var(--line-strong);border-radius:var(--r-control);background:var(--raised);color:var(--ink);box-shadow:var(--shadow);font-size:13px;line-height:1.4;overflow-wrap:anywhere}.pilotage .line-tip-meta{margin-top:6px;color:var(--muted)}
@container(max-width:760px){.pilotage .line-desks{max-width:none}.pilotage .line-rail>.is-work{order:-1;flex:0 0 100%;border:0;padding:0}.pilotage .line-rail>.is-scheduled{padding-left:0;border:0}.pilotage .line-desks{grid-template-columns:repeat(8,minmax(0,1fr))}}
@container(max-width:640px){.pilotage .line-register{grid-template-columns:minmax(0,1fr)}}
@container(max-width:560px){.pilotage .line-rail{flex-direction:column;flex-wrap:nowrap;gap:8px}.pilotage .line-rail .line-column{display:contents}.pilotage .line-rail .line-room{flex:none;border:0;padding:0}.pilotage .line-rail .is-mine{order:1}.pilotage .line-rail .is-blocked{order:2}.pilotage .line-rail .is-scheduled{order:3}.pilotage .line-rail .is-ready{order:4}.pilotage .line-footer{justify-content:center}.pilotage .line-footer span:not(.line-thinking){display:none}}
@media(pointer:coarse),(max-width:760px){.pilotage .line-small{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));column-gap:6px}.pilotage .line-room:not(.is-work) h3{margin-bottom:0}.pilotage .small .line-card{place-items:center start;padding:0}.pilotage .small .line-card,.pilotage .line-more{min-width:0!important;width:100%;min-height:44px}.pilotage .small .line-logo{width:28px}.pilotage .line-desks .line-card{min-width:0!important}}
.pilotage .house-wait{display:block;height:236px;border-radius:var(--r-control)}
.pilotage .house-overlay{z-index:950}.pilotage .house-dialog{display:flex;flex-direction:column;gap:10px;box-sizing:border-box;width:min(1500px,100%);max-height:100%;padding:14px 16px 16px;border:1px solid var(--line-strong);border-radius:var(--r-floating);background:var(--bg);outline:none}.pilotage .house-dialog .house-head{flex:none;justify-content:space-between}.pilotage .house-scroll{min-height:0;overflow:auto}
.pilotage .block-reason{display:block;color:var(--muted);font-size:12px;white-space:normal;overflow-wrap:anywhere}
` + CSS_LOADING + CSS_TOUCH;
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
