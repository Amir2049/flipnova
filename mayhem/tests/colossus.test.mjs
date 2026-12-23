import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Colossus, Clay, COL, GIANT, bodyOf } from '../src/game/colossus.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 10;
/** a round table of radius 10 and fighters who stand where they are put */
function world(n = 4, seed = 3) {
  const F = Array.from({ length: n }, (_, i) => ({ slot: i, name: 'P' + i, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, stats: { damage: 0 }, sig: { cd: 5 }, effects: new EffectSet(), p: { x: Math.sin(i * 1.57) * 6, y: 0.65, z: Math.cos(i * 1.57) * 6 }, center() { return { ...this.p }; } }));
  const calls = [], env = { layout: {}, inside: (x, z, m = 0) => Math.hypot(x, z) <= R - m, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 0, y: 0, z: 0 }), floor: (x, y, z, len) => (Math.hypot(x, z) <= R && y >= 0 && y - len <= 0 ? 0 : null),
    rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; }, shock: (f, S) => calls.push(['shock', f.slot, S.what]), fall: (f) => calls.push(['fall', f.slot]) };
  const g = new Colossus('colossus', F, new RNG(seed)); g.setup(env);
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); const r = g.step(dt); if (r) return r; } return null; };
  const total = () => F.reduce((a, f) => a + g.n(f), 0) + g.lumps.length + g.pot + g.heads.list.reduce((a, h) => a + (h.on ? 0 : h.k), 0);
  return { g, F, env, calls, run, total, give: (f, n) => { while (g.n(f) < n) g.clay.get(f).add(-1); g._fit(f); } };
}
const ev = (g, t) => g.drain().filter((e) => e.type === t);

test('colossus: a body grows with every lump, hits harder, is shoved less and is slower', () => {
  let p = bodyOf(COL.min); for (let n = COL.min + 1; n <= COL.cap; n++) { const b = bodyOf(n); assert.ok(b.size > p.size && b.power > p.power && b.knock < p.knock && b.move <= p.move && b.reach >= p.reach, 'lump ' + n); p = b; }
  assert.deepEqual(bodyOf(COL.start).size, 1); assert.ok(GIANT.size > bodyOf(COL.cap).size && GIANT.knock < p.knock && GIANT.move < p.move);
});
test('colossus: what stuck last comes off first, and your own colour melts back in', () => {
  const C = new Clay(0); C.add(2); C.add(3); C.add(0); assert.equal(C.n, COL.start + 3); assert.equal(C.own, COL.start + 1);
  assert.deepEqual([C.pop(), C.pop(), C.pop()], [3, 2, 0]); assert.equal(C.own, COL.start);
});
test('colossus: a hit knocks clay off in his colour; none of it appears or disappears; nobody goes under the least', () => {
  const { g, F, run, total } = world(), was = total(); g.onHit(F[0], F[1], COL.per * 2.2, 'punch');
  assert.equal(g.n(F[0]), COL.start - 2); assert.equal(g.lumps.length, 2); assert.ok(g.lumps.every((l) => l.from === 0)); assert.equal(total(), was);
  g.onHit(F[0], F[1], COL.per * 0.9, 'punch'); assert.equal(g.n(F[0]), COL.start - 3, 'small hits add up');
  g.onHit(F[0], F[1], COL.per * 90, 'blast'); assert.ok(g.n(F[0]) >= COL.min); for (let i = 0; i < 9; i++) g.onHit(F[0], F[1], 900, 'punch'); assert.equal(g.n(F[0]), COL.min); assert.equal(total(), was);
  run(2); assert.ok(g.lumps.every((l) => l.landed || l.to), 'they come to rest'); assert.equal(total(), was);
});
test('colossus: whoever stands over it takes it, and the one who lost it has to wait', () => {
  const { g, F, run } = world(); F[1].p = { x: 0, y: 0.65, z: 5.1 }; F[0].p = { x: 0, y: 0.65, z: 6 };
  g.onHit(F[0], F[1], COL.per * 3, 'punch'); for (const l of g.lumps) { l.x = 0; l.z = 5.5; l.vx = l.vz = 0; }
  run(1.1); assert.equal(g.n(F[1]), COL.start + 3); assert.equal(g.n(F[0]), COL.start - 3); assert.deepEqual(g.clay.get(F[1]).skin, [0, 0, 0]); assert.equal(ev(g, 'scoop').length, 3);
});
test('colossus: a bomb costs a lump that goes to the well, and the last of you is free', () => {
  const { g, F, total } = world(), was = total(); g.onBomb(F[0]); assert.equal(g.n(F[0]), COL.start - 1); assert.equal(g.pot, 1); for (let i = 0; i < 20; i++) g.onBomb(F[0]); assert.equal(g.n(F[0]), COL.min); assert.equal(total(), was);
});
test('colossus: falling costs half, it splashes back onto the land, and nobody comes back with nothing', () => {
  const { g, F, run, give } = world(); give(F[0], 16); F[0].lastPos = { x: 0, y: -3, z: 11 }; F[0].alive = false; g.onDied(F[0], F[1]); assert.equal(g.n(F[0]), 8); assert.equal(g.lumps.length, 8);
  F.forEach((f) => { f.p = { x: -9, y: 0.65, z: 0 }; }); run(1.5); const land = g.lumps.filter((l) => Math.hypot(l.x, l.z) < R).length; assert.equal(land, 8, 'all of it on the island');
  g.onDied(F[0], null); g.onDied(F[0], null); assert.equal(g.n(F[0]), COL.back);
});
test('colossus: the well gives back what was lost, on the beat', () => {
  const { g, run } = world(); g.pot = 5; run(4.05); const [w] = ev(g, 'well'); assert.equal(w.n, COL.spit + COL.more); assert.equal(g.pot, 5 - COL.more); run(COL.beat); assert.equal(ev(g, 'well').length, 1);
});
test('colossus: reach the target, rise untouchable, roar, and survive the clock to win', () => {
  const { g, F, run, give, calls } = world(); give(F[2], COL.target); run(0.05); assert.equal(ev(g, 'rise')[0].f, F[2]); g.onHit(F[2], F[0], 900, 'punch'); assert.equal(g.n(F[2]), COL.target, 'nothing touches him while he grows');
  run(COL.rise + 0.05); assert.ok(F[2].colossus); assert.deepEqual(calls[0], ['shock', 2, 'roar']); assert.equal(F[2].effects.mod('size'), GIANT.size); assert.equal(g.mask({ grab: true }, F[2]).grab, true, 'his hand is free: it reaches for people (climb.js)');
  const r = run(COL.hold[0] + 0.2); assert.equal(r.winner, F[2]); assert.equal(ev(g, 'clock').length, COL.hold[0] - 1);
});
test('colossus: hit him under the line and he bursts; the next clock is shorter', () => {
  const { g, F, run, give, calls, total } = world(); give(F[0], COL.target); run(COL.rise + 0.1); const was = total(); F[0].lastHitBy = F[1];
  let n = 0; while (g.giant && n++ < 40) { g.onHit(F[0], F[1], COL.per * COL.armor * 1.01, 'punch'); run(dt); }
  assert.ok(n >= COL.target - COL.line, 'it takes work: ' + n); assert.equal(g.giant, null); assert.ok(!F[0].colossus); assert.equal(g.n(F[0]), COL.left); assert.ok(calls.some((c) => c[0] === 'fall')); assert.equal(F[1].stats.toppled, 1); assert.equal(F[1].sig.cd, 0); assert.equal(total(), was);
  F.forEach((f, i) => { f.p = { x: -9 + i * 0.1, y: 0.65, z: 0 }; }); g.lumps.length = 0; give(F[1], COL.target); run(COL.rest - 0.2); assert.equal(g.rising, null, 'the clay settles first'); run(0.3 + COL.rise + 0.1); assert.equal(g.giant, F[1]); assert.equal(g.holdMax, COL.hold[1]);
});
test('colossus: thrown off the island he is toppled too', () => {
  const { g, F, run, give } = world(); give(F[0], COL.target); run(COL.rise + 0.1); F[0].lastPos = { x: 0, y: -4, z: 12 }; F[0].alive = false; g.onDied(F[0], F[3]); assert.equal(g.giant, null); assert.equal(g.n(F[0]), COL.left); assert.equal(ev(g, 'toppled')[0].by, F[3]); assert.equal(run(0.1), null, 'the round goes on');
});
test('colossus: when time is up the biggest makes the last stand; whoever brings him down takes the round', () => {
  for (const survive of [true, false]) {
    const { g, F, run, give } = world(); give(F[1], 12); g.clock = COL.length; g.wellT = 99; run(COL.rise + 0.1); assert.equal(g.giant, F[1]); assert.ok(g.final); assert.ok(g.n(F[1]) >= COL.min0); assert.equal(g.holdMax, COL.final);
    if (survive) { assert.equal(run(COL.final + 0.2).winner, F[1]); continue; }
    F[1].lastHitBy = F[2]; let r = null; for (let i = 0; i < 40 && !r; i++) { g.onHit(F[1], F[2], COL.per * COL.armor * 1.01, 'punch'); r = run(dt); } assert.equal(r.winner, F[2]); assert.equal(r.how, 'slayer');
  }
});
test('colossus: the same seed plays the same round', () => {
  const play = () => { const { g, F, run } = world(4, 9); for (let i = 0; i < 12; i++) { g.onHit(F[i % 4], F[(i + 1) % 4], 200 + 40 * i, 'punch'); run(0.4); } return JSON.stringify([g.lumps.map((l) => [l.x, l.y, l.z]), F.map((f) => g.n(f))]); }; assert.equal(play(), play());
});
test('colossus: bots eat what is near, hunt the giant, and a giant keeps away from the rim', () => {
  const { g, F, run, give } = world(); g.wellT = 99; const me = F[0].p; g.lumps.push({ id: 99, from: 2, lost: null, x: me.x + 2, y: 0.16, z: me.z, vx: 0, vy: 0, vz: 0, landed: true, age: 5, lie: 0 }); assert.ok(g.botGoal(F[0]).to); g.lumps.length = 0; assert.ok(g.botGoal(F[0]).chase);
  give(F[3], COL.target); run(COL.rise + 0.1); assert.equal(g.botGoal(F[1]).chase, F[3]); F[3].p = { x: 9, y: 0.65, z: 0 }; assert.deepEqual([g.botGoal(F[3]).to.x, g.botGoal(F[3]).to.z], [0, 0]);
});
