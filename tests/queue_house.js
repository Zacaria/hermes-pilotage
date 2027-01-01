// The house plan and who moves between two readings: pure functions, no browser.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2], 'utf8'), ctx = {};
vm.runInNewContext(src.slice(src.indexOf('  const HOUSE_KINDS'), src.indexOf('  // Same shape whatever the API')) + '\nthis.layout=houseLayout;this.moves=houseMoves;', ctx);
const inside = (p, half, l) => p.x - half >= -1 && p.x + half <= l.width + 1 && p.y - half >= -1 && p.y + half <= l.height + 1;
for (const width of [336, 342, 640, 900, 1200]) for (const max of [1, 12, 16, 64, 70]) for (const big of [false, true]) {
  const counts = {ready:9, scheduled:6, mine:12, blocked:20}, l = ctx.layout({width, max, counts, big, tall:700}), at = JSON.stringify({width, max, big, height:l.height, size:l.size});
  assert.equal(l.desks.length, max, at);
  assert(l.size >= (big ? 44 : max > 16 ? 20 : 26), at);
  l.desks.forEach((d, i) => { assert(inside(d, l.size / 2, l), at); l.desks.slice(i + 1).forEach(o => { assert(Math.abs(o.x - d.x) >= l.size || Math.abs(o.y - d.y) >= l.size - 1, 'overlap ' + at); }); });
  if (!big) assert(l.height <= (l.vertical ? max <= 16 ? 380 : 460 : 240), at);
  if (!l.vertical) assert(l.rooms.office.w >= l.width * (big ? .45 : .5), at);
  for (const kind of Object.keys(counts)) {
    const place = l.places[kind], r = l.rooms[kind];
    assert(big ? place.shown === counts[kind] : place.shown > 0 && place.shown <= counts[kind], kind + at);
    for (let i = 0; i < Math.min(place.cap, counts[kind]); i++) { const p = place.at(i); assert(p.x - place.size / 2 >= r.x - 1 && p.x + place.size / 2 <= r.x + r.w + 1 && p.y + place.size / 2 <= r.y + r.h + 4, kind + i + at); }
  }
  // Both waiting rooms touch the exit; the way out starts on the corridor.
  for (const kind of ['mine', 'blocked']) { const r = l.rooms[kind]; assert(Math.abs((l.vertical ? r.y + r.h : r.x + r.w) - l.exit) <= 1, at); }
  const way = l.toHall(l.spot('work', 0)); assert.equal(way[way.length - 1][l.vertical ? 'x' : 'y'], l.mid);
}
const card = id => ({board:'b', task_id:id}), house = o => Object.assign({ready:[], scheduled:[], work:[], mine:[], blocked:[], done:[]}, o);
const before = house({ready:[card('r')], work:[card('w'), card('k'), card('x')], mine:[card('m')], blocked:[card('b')], scheduled:[card('s')]});
const after = house({ready:[card('n')], work:[card('k'), card('r'), card('m')], mine:[card('x')], done:[card('w'), card('b')]});
const moves = Object.fromEntries(ctx.moves(before, after).map(m => [m.key.split('\u0000')[1], [m.from, m.to]]));
assert.deepEqual(JSON.parse(JSON.stringify(moves)), {n:[null, 'ready'], r:['ready', 'work'], m:['mine', 'work'], x:['work', 'mine'], w:['work', 'delivered'], b:['blocked', 'delivered'], s:['scheduled', 'away']});
console.log('house plan and moves: ok');
