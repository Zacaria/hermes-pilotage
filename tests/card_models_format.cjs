const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2] || 'desktop/plugin.js', 'utf8');
const i18n = src.slice(src.indexOf('  const I18N = {'), src.indexOf('  function dayDistance('));
const models = src.slice(src.indexOf('  const modelCache = '), src.indexOf('  const cardTitle = '));
assert(i18n && models);
let requests = [], timers = [], fail = false;
const ctx = {config:{language:'en'}, API:'/api/', SDK:{fetchJSON:async url => {
  requests.push(url);
  if (fail) throw new Error('offline');
  const keys = decodeURIComponent(url.split('cards=')[1]).split(',');
  return {cards:Object.fromEntries(keys.map(key => [key,{models:[{model:'example',turns:1}]}]))};
}}, setTimeout:fn => (timers.push(fn), timers.length), Map, Set, Date, Object, Array, Number, String, Promise};
vm.runInNewContext(i18n + models + '\nthis.summary=modelSummary; this.queue=queueCardModels; this.config=config;',ctx);
assert.equal(ctx.summary({models:[{model:'alpha',turns:1},{model:'beta',turns:2}],unmeasured:3}), 'alpha · 1 turn, beta · 2 turns, not measured · 3 turns');
assert.equal(ctx.summary({models:[]}), 'Model not measured');
ctx.config.language='fr';
assert.equal(ctx.summary({models:[{model:'alpha',turns:1,efforts:['high']},{model:'beta',turns:2}]}), 'alpha · 1 tour (effort high), beta · 2 tours');
assert.equal(ctx.summary({models:[]}), 'Modèle non mesuré');
(async()=>{
 let values=[];
 for(let n=0;n<101;n++) ctx.queue('default','t_'+n,v=>values.push(v));
 assert.equal(timers.length,1);
 while(timers.length) { timers.shift()(); await new Promise(resolve=>setImmediate(resolve)); }
 assert.equal(requests.length,2);
 assert.equal(decodeURIComponent(requests[0].split('cards=')[1]).split(',').length,100);
 assert.equal(values.length,101);
 ctx.queue('default','t_0',v=>values.push(v));
 assert.equal(values.length,102); assert.equal(timers.length,0);
 fail=true; ctx.queue('default','t_0',v=>values.push(v),true);
 timers.shift()(); await new Promise(resolve=>setImmediate(resolve));
 assert.equal(values[102].value.models[0].turns,1); // a failed refresh keeps the last known count
 ctx.queue('default','t_new',v=>values.push(v)); timers.shift()(); await new Promise(resolve=>setImmediate(resolve));
 assert.equal(values[103].error,true);
 console.log('model summaries, batching and cache: ok');
})().catch(err=>{console.error(err);process.exit(1)});
