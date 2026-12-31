const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
const src=fs.readFileSync(process.argv[2],'utf8');
const code=src.slice(src.indexOf('  // Indicators CSV'),src.indexOf('  // End indicators CSV'));
assert(code.includes('function indicatorsCsv'));
const ctx={};
vm.runInNewContext(code+'\nthis.csv=indicatorsCsv;this.cell=csvCell;this.name=indicatorsCsvName;this.columns=IND_CSV_COLUMNS;',ctx);
// RFC 4180 reader, enough to read back what the builder writes.
function parse(text) {
  assert(text.startsWith('\ufeff'), 'UTF-8 BOM'); text=text.slice(1);
  const rows=[]; let row=[], cell='', quoted=false;
  for (let i=0;i<text.length;i++) {
    const ch=text[i];
    if (quoted) { if (ch==='"' && text[i+1]==='"') { cell+='"'; i++; } else if (ch==='"') quoted=false; else cell+=ch; }
    else if (ch==='"') quoted=true; else if (ch===',') { row.push(cell); cell=''; }
    else if (ch==='\r' && text[i+1]==='\n') { row.push(cell); rows.push(row); row=[]; cell=''; i++; }
    else { assert.notEqual(ch,'\n','bare LF outside quotes'); cell+=ch; }
  }
  assert.equal(cell,''); assert.equal(row.length,0,'file ends with CRLF');
  return rows;
}
const d={start:Date.UTC(2026,11,1)/1000,end:Date.UTC(2026,11,15)/1000,cards_total:250,
  daily:[{day:'2026-12-14',deliveries:3,without_owner_pct:66.7,tokens_per_card:1200,cost_per_card_usd:0.42,autonomy_pct:null,approvals:0,correction_pct:null,parallelism:1.5,blocked_s:0,relaunch_s:null}],
  projects:[{slug:'garden',name:'Garden, "beta"',deliveries:2,completed:2,abandoned:0,without_owner:1,without_owner_pct:50,tokens_per_card:null,cost_per_card_usd:null,autonomy_pct:80,requests:5,correction_pct:0,follow_ups:1,parallelism:null,relaunch_s:null,relaunches:0}],
  cards:[
    {board:'default',task_id:'t1',title:'=HYPERLINK("http://example.com")',project:{slug:'garden',name:'Garden'},outcome:'completed',at:Date.UTC(2026,11,14,9,30)/1000,runs:2,active_s:310,tokens:5400,cost_usd:0.12,without_owner:true},
    {board:'default',task_id:'t2',title:'Line one\nline two, with "quotes"',project:null,outcome:'abandoned',at:null,runs:null,active_s:null,tokens:null,cost_usd:null,without_owner:null},
    {board:'default',task_id:'t3',title:'-1 then +2 @here\ttab',project:{slug:'garden'},outcome:'completed',at:Date.UTC(2026,11,13)/1000,runs:1,active_s:0,tokens:0,cost_usd:0,without_owner:false},
  ]};
const daily=parse(ctx.csv('daily',d));
assert.deepEqual(daily[0],[...ctx.columns.daily]);
assert.deepEqual(daily[1],['2026-12-14','3','66.7','1200','0.42','','0','','1.5','0','']);
const projects=parse(ctx.csv('projects',d));
assert.deepEqual(projects[0],[...ctx.columns.projects]);
assert.equal(projects[1][1],'Garden, "beta"');
assert.equal(projects[1][7],'', 'unmeasured is empty, not 0');
const cards=parse(ctx.csv('cards',d));
assert.deepEqual(cards[0],['board','task_id','title','project','outcome','at','runs','active_s','tokens','cost_usd','without_owner']);
assert.deepEqual(cards[1],['default','t1','\'=HYPERLINK("http://example.com")','garden','completed','2026-12-14T09:30:00.000Z','2','310','5400','0.12','true']);
assert.deepEqual(cards[2],['default','t2','Line one\nline two, with "quotes"','','abandoned','','','','','','']);
assert.deepEqual(cards[3],['default','t3','\'-1 then +2 @here\ttab','garden','completed','2026-12-13T00:00:00.000Z','1','0','0','0','false']);
assert.equal(cards.length,4);
for (const lead of ['=','+','-','@','\t','\r']) assert.equal(ctx.cell(lead+'x').replace(/^"|"$/g,'')[0],"'",'prefix '+JSON.stringify(lead));
assert.equal(ctx.cell(-3),'-3','numbers are not prefixed');
assert.equal(ctx.cell(Number.NaN),'');
assert.equal(ctx.cell(undefined),'');
// An empty or missing list still gives its header.
assert.deepEqual(parse(ctx.csv('cards',{})),[[...ctx.columns.cards]]);
assert.equal(ctx.name('daily',d),'pilotage-indicators-daily-2026-12-01_2026-12-14.csv');
assert.equal(ctx.name('cards',{}),'pilotage-indicators-cards.csv');
console.log('indicators csv: ok');
