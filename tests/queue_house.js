// The Forge's floors and who moves between two readings: pure functions, no browser.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2], 'utf8'), ctx = {};
vm.runInNewContext(src.slice(src.indexOf('  const HOUSE_KINDS'), src.indexOf('  // Same shape whatever the API')) + '\nthis.layout=houseLayout;this.moves=houseMoves;', ctx);
for (const width of [336, 342, 640, 900, 1200]) for (const max of [1, 12, 16, 64, 70]) for (const big of [false, true]) {
  const counts = {ready:9, scheduled:6, mine:12, blocked:20}, l = ctx.layout({width, max, counts, big, tall:540}), at = JSON.stringify({width, max, big, height:l.height});
  assert.equal(l.desks.length, max, at);
  assert.equal(l.tall, !big && width < 640, at);
  if (!big) assert.equal(l.width, width, at);
  // Benches fill both decks, one android each: no two targets overlap, all stay in the picture.
  const spots = l.desks.concat(...Object.keys(counts).map(kind => {
    const place = l.places[kind];
    assert(big ? place.shown === counts[kind] : place.shown > 0 && place.shown <= counts[kind], kind + at);
    return Array.from({length:Math.min(counts[kind], place.shown + 1)}, (_, i) => place.at(i));
  }));
  assert(max < 2 || new Set(l.desks.map(d => d.deck)).size === 2, at);
  spots.forEach((d, i) => {
    const pixel = l.width / (l.tall ? 360 : 640);
    assert([62,48,38,30].some(size => Math.abs(d.art / pixel - size) < 1e-6), 'sprite size ' + d.art / pixel + at);
    assert(d.x - d.w / 2 >= -d.w / 2 && d.x + d.w / 2 <= l.width + 1 && d.y <= l.height + 1 && d.y - d.h >= -1, 'outside ' + JSON.stringify(d) + at);
    assert(!big || Math.min(d.w, d.h) >= 44, 'finger ' + at);
    spots.slice(i + 1).forEach(o => assert(Math.abs(o.x - d.x) >= (o.w + d.w) / 2 - 1 || (o.y > d.y ? o.y - d.y >= o.h - 1 : d.y - o.y >= d.h - 1), 'overlap ' + JSON.stringify([d, o]) + at));
  });
  assert(l.desks[0].art >= (big ? 44 : max > 16 ? 26 : 44), 'art ' + l.desks[0].art + at);
  l.desks.forEach(d => assert(d.bench.x + d.bench.size / 2 <= l.width + 1, 'bench cut ' + JSON.stringify(d) + at));
  // A way starts and ends on the two places, and changes deck through the stairs.
  const a = l.spot('work', 0), b = l.spot('mine', 0), way = l.way(a, b);
  assert.deepEqual([way[0].x, way[0].y, way[way.length - 1].x, way[way.length - 1].y], [a.x, a.y, b.x, b.y]);
  assert.equal(l.way(a, l.spot('scheduled', 0)).length, 4); assert(l.way(l.enter, a).length > 4, at);
}
const card = id => ({board:'b', task_id:id}), house = o => Object.assign({ready:[], scheduled:[], work:[], mine:[], blocked:[], done:[]}, o);
const before = house({ready:[card('r')], work:[card('w'), card('k'), card('x')], mine:[card('m')], blocked:[card('b')], scheduled:[card('s')]});
const after = house({ready:[card('n')], work:[card('k'), card('r'), card('m')], mine:[card('x')], done:[card('w'), card('b')]});
const moves = Object.fromEntries(ctx.moves(before, after).map(m => [m.key.split('\u0000')[1], [m.from, m.to]]));
assert.deepEqual(JSON.parse(JSON.stringify(moves)), {n:[null, 'ready'], r:['ready', 'work'], m:['mine', 'work'], x:['work', 'mine'], w:['work', 'delivered'], b:['blocked', 'delivered'], s:['scheduled', 'away']});
console.log('forge floors and moves: ok');
