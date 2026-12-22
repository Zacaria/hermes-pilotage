const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[2],'utf8');
const code=src.slice(src.indexOf('  // Project logo store'),src.indexOf('  // End project logo store'));
assert(code.includes('function projectInitials'));
let requests=0, response={logos:{garden:{v:'a',src:'data:image/png;base64,AA=='}}};
const ctx={snapshot:{get:()=>null,set:()=>{}},SDK:{fetchJSON:async()=>{requests++;return response;}},API:'/'};
vm.runInNewContext(code+'\nthis.initials=projectInitials;this.sync=syncLogos;this.store=logoStore;',ctx);
(async()=>{
 assert.equal(ctx.initials('Recipe-box'),'RB'); assert.equal(ctx.initials('Éclair'),'ÉC'); assert.equal(ctx.initials(''),'?' );
 await Promise.all([ctx.sync([{slug:'garden',logo:'a'}]),ctx.sync([{slug:'garden',logo:'a'}])]);
 assert.equal(requests,1); assert.equal(ctx.store.get('garden').v,'a');
 await ctx.sync([{slug:'garden',logo:'a'}]); assert.equal(requests,1);
 await ctx.sync([{slug:'garden'}]); assert.equal(ctx.store.has('garden'),false);
 await ctx.sync([{slug:'garden',logo:null}]); assert.equal(requests,1);
 console.log('project logo initials and sync: ok');
})().catch(e=>{console.error(e);process.exit(1)});
