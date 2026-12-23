import test from 'node:test'; import assert from 'node:assert/strict';
import { cutSlabs, lump, Floor, SlabShape, BLOWS, FLOOR } from '../src/game/floor.js'; import { Life } from '../src/game/stageLife.js'; import { STAGES, slabsOf } from '../src/game/stages.js'; import { RNG } from '../src/core/rng.js';
const make = (seed = 3, o) => { const r = new RNG(seed); return new Floor(cutSlabs(lump(8, 6.3, 20, 0.05, r), 2.25, r, 2.6), o); };
const outer = (F) => F.cells.filter((c) => !c.solid && c.nb.includes(-1)).sort((a, b) => b.cx - a.cx)[0];
const run = (F, s) => { for (let i = 0; i < s * 120; i++) F.step(1 / 120); };

test('the lump is cut without gaps or overlaps, and the same way every time', () => {
  const F = make(), G = make(); assert.deepEqual(F.cells, G.cells); const n = F.cells.length; assert.ok(n > 25 && n < 60, String(n));
  const sum = F.cells.reduce((s, c) => s + c.area, 0); assert.ok(F.cells.every((c) => c.area > 1.2), 'no slivers'); let hits = 0, N = 0; for (let x = -9; x < 9; x += 0.11) for (let z = -7; z < 7; z += 0.11) { N++; if (F.shape.cellAt(x, z)) hits++; } assert.ok(Math.abs(hits * 0.0121 / sum - 1) < 0.01);
  for (const c of F.cells) for (const k of c.nb) if (k >= 0) assert.ok(F.cells[k].nb.includes(c.id), 'neighbours know each other'); assert.ok(F.cells.filter((c) => c.solid).length >= 5);
});
test('distance to the drop: inside, outside, and at a hole', () => {
  const F = make(), S = F.shape; assert.ok(S.edgeDistance(0, 0) > 5); assert.ok(S.edgeDistance(12, 0) < -3); assert.ok(S.inside(3, 2, 0.5)); const c = F.cells.find((x) => !x.solid && !x.nb.includes(-1)); assert.ok(S.edgeDistance(c.cx, c.cz) > 0);
  F.hit(c.cx, c.cz, { r: 0.01, core: 1 }); run(F, FLOOR.warn + 0.05); assert.equal(c.state, 'gone'); assert.ok(S.edgeDistance(c.cx, c.cz) < -0.5); const E = S.edgePoint(c.cx, c.cz); assert.ok(S.inside(E.x - E.nx * 0.2, E.z - E.nz * 0.2) && !S.inside(E.x + E.nx * 0.2, E.z + E.nz * 0.2), 'the normal points into the hole');
});
test('first a crack, then it shakes, then it is gone; the heart never breaks', () => {
  const F = make(), c = outer(F), t = { r: 0.01 }; F.hit(c.cx, c.cz, t, 'a'); assert.equal(c.state, 'crack'); run(F, 5); assert.equal(c.state, 'crack'); F.hit(c.cx, c.cz, t, 'b'); assert.equal(c.state, 'shake'); assert.equal(c.by, 'b'); assert.ok(F.shape.safeDistance(c.cx, c.cz) < 0 && F.shape.edgeDistance(c.cx, c.cz) > 0, 'still there, not safe'); run(F, FLOOR.warn + 0.05); assert.equal(c.state, 'gone'); assert.deepEqual(F.drain().map((e) => e.type), ['crack', 'shake', 'drop']);
  for (let i = 0; i < 9; i++) F.hit(0, 0, BLOWS.bomb); assert.equal(F.shape.cellAt(0, 0).state, 'ok');
});
test('what is cut off from the heart comes down', () => {
  const F = make(), c = outer(F); for (const k of c.nb) if (k >= 0 && !F.cells[k].solid) F.hit(F.cells[k].cx, F.cells[k].cz, { r: 0.01, core: 1 }); assert.equal(c.state, 'shake'); run(F, FLOOR.cut + 0.05); assert.equal(c.state, 'gone');
  for (const x of F.cells) if (x.state === 'ok') assert.ok(!Number.isNaN(x.cx));
});
test('a giant is too heavy: the slab under him cracks, then goes. Not the heart', () => {
  const F = make(), c = outer(F); for (let i = 0; i < 400; i++) F.weigh(0, 0, 1 / 120); assert.equal(F.shape.cellAt(0, 0).state, 'ok', 'the heart carries him'); for (let i = 0; i < 120; i++) F.weigh(c.cx, c.cz, 1 / 120); assert.equal(c.state, 'ok'); for (let i = 0; i < 48; i++) F.weigh(c.cx, c.cz, 1 / 120); assert.equal(c.state, 'crack'); for (let i = 0; i < 120; i++) F.weigh(c.cx, c.cz, 1 / 120); assert.equal(c.state, 'shake');
});
test('clay grows back from the heart outwards, and ice by itself', () => {
  const F = make(); for (const c of F.cells) F.hit(c.cx, c.cz, { r: 0.01, core: 1 }); run(F, 2); assert.equal(F.left, 0); assert.equal(F.heal(5), 5); run(F, 1); assert.equal(F.cells.filter((c) => !c.solid && c.state === 'ok').length, 5);
  const I = make(3, { back: 6 }), c = outer(I); I.hit(c.cx, c.cz, { r: 0.01, core: 1 }); run(I, 8); assert.equal(c.state, 'ok');
});
test('bots are led round a hole', () => {
  const F = make(9), S = F.shape; const mid = F.cells.filter((c) => !c.solid && !c.nb.includes(-1)).sort((a, b) => b.cx - a.cx)[0]; F.hit(mid.cx, mid.cz, { r: 0.01, core: 1 }); run(F, 1); const far = outer(F); let x = 0, z = 0, n = 0; const to = [far.cx, far.cz];
  while (Math.hypot(to[0] - x, to[1] - z) > 0.3 && n++ < 900) { const w = S.route(x, z, ...to) || { x: to[0], z: to[1] }, d = Math.hypot(w.x - x, w.z - z) || 1; x += (w.x - x) / d * 0.05; z += (w.z - z) / d * 0.05; assert.ok(S.inside(x, z), `fell at ${x} ${z}`); } assert.ok(n < 900);
});

test('a colossus is born: the floor around him cracks but holds; he comes apart: it closes again', () => {
  const F = make(), n = F.quake(0, 0, 5.4, 'him'); assert.ok(n > 5); assert.equal(F.cells.filter((c) => c.state === 'crack').length, n); assert.ok(F.cells.every((c) => !c.solid || c.state === 'ok')); assert.equal(F.quake(0, 0, 5.4), 0, 'a crack is not cracked twice'); run(F, 3); assert.equal(F.left, 1, 'nothing falls by itself');
  const c = F.cells.find((c) => c.state === 'crack'); assert.equal(F.mend(), n); assert.equal(c.state, 'ok'); F.hit(c.cx, c.cz, { r: 0.01 }); assert.equal(c.state, 'crack', 'as good as new');
});

test('the volcano aims at whoever has the most clay, the worm at whoever is nearest the edge, on a beat and never without a warning', () => {
  const run = (id, folk, T = 40) => { const F = new Floor(slabsOf(id), STAGES[id].floor), L = new Life(id, STAGES[id], F), ev = []; for (let t = 0; t < T; t += 1 / 120) { L.step(1 / 120, folk); for (const e of L.drain()) ev.push({ ...e, t }); } return ev; };
  const folk = [{ x: 1, z: 0, n: 9, up: true }, { x: -5, z: 0, n: 4, up: true }, { x: 7, z: 0, n: 30, up: false }];
  const V = run('volcano', folk), aim = V.filter((e) => e.type === 'aim'), hit = V.filter((e) => e.type === 'hit'); assert.ok(aim.length >= 4); assert.ok(aim.every((e) => e.x === 1 && e.z === 0)); hit.forEach((h, i) => { assert.ok(h.t - aim[i].t > 1.5, 'time to walk away'); assert.equal(h.x, aim[i].x); });
  const W = run('desert', folk), w = W.find((e) => e.type === 'hit'); assert.ok(w && w.x < -3, 'the one at the edge'); assert.equal(run('cake', folk).length, 0); assert.deepEqual(run('desert', folk), W, 'no dice');
  assert.equal(run('volcano', [{ x: 0, z: 0, n: 9, up: false }]).length, 0, 'nobody there, nothing to shoot at');
});
