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
}}, setTimeout:fn => timers.push(fn), Map, Set, Date, Object, Array, Number, String, Promise};
const indValue = src.slice(src.indexOf('  const indValue = '), src.indexOf('  const indRead = '));
const marks = src.slice(src.indexOf('  const PROVIDERS = '), src.indexOf('  // The provider\'s logo'));
vm.runInNewContext(i18n + indValue + marks + models + '\nthis.pretty=prettyModel; this.provider=id => (PROVIDERS.find(([re]) => re.test(id)) || [])[1]; this.summary=modelSummary; this.queue=queueCardModels; this.config=config;',ctx);
assert.equal(ctx.summary({models:[{model:'claude-opus-5-6',turns:17,thinking:2,tokens:2100000}]}), 'claude-opus-5-6 · 17 turns · normal thinking · 2.1M\u00a0tokens');
assert.equal(ctx.summary({models:[{model:'alpha',turns:1},{model:'beta',turns:2}],unmeasured:3}), 'alpha · 1 turn\nbeta · 2 turns\nnot measured · 3 turns');
assert.equal(ctx.summary({models:[]}), 'Model not measured');
assert.deepEqual(['claude-sonnet-5-6','claude-opus-5-5[1m]','claude-haiku-5-5','claude-opus-5','gpt-6[1m]'].map(ctx.pretty), ['Sonnet 5.6','Opus 5.5','Haiku 5.5','claude-opus-5','gpt-6']);
assert.deepEqual(['anthropic/claude-fable-5','gpt-6','o3','openai/o4-mini','gemini-3','grok-5','qwen3','deepseek-v4','codestral-2','kimi-k3','some-local-model'].map(ctx.provider),
  ['claude','openai','openai','openai','gemini','grok','qwen','deepseek','mistral','kimi',undefined]);
ctx.config.language='fr';
assert.equal(ctx.summary({models:[{model:'alpha',turns:1,thinking:3,efforts:['high'],tokens:2100000}]}), 'alpha · 1 tour · réflexion intense (effort high) · 2,1\u00a0M\u00a0tokens');
assert.equal(ctx.summary({models:[{model:'alpha',turns:1,efforts:['high']},{model:'beta',turns:2}]}), 'alpha · 1 tour (effort high)\nbeta · 2 tours');
assert.equal(ctx.summary({models:[]}), 'Modèle non mesuré');
(async()=>{
 const values=[];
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
