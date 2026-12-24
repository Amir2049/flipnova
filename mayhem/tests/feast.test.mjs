import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Feast, FEAST } from '../src/game/feast.js';
import { COL } from '../src/game/colossus.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 8;
/** a round table and fighters who stand where they are put; dead ones come back like in game.js */
function world(n = 3, seed = 3) {
  const F = Array.from({ length: n }, (_, i) => ({ slot: i, name: 'P' + i, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, isBot: false, input: { mx: 0, mz: 0 }, stats: { damage: 0 }, sig: { cd: 5 }, effects: new EffectSet(), hats: [], lastHitBy: null, p: { x: i - 1, y: 0.65, z: 0 }, center() { return { ...this.p }; }, get parked() { return this.state === 'ledge'; } }));
  const calls = []; let g; const inside = (x, z, m = 0) => Math.hypot(x, z) <= R - m;
  const env = { layout: {}, inside, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 0, y: 0, z: 0 }), floor: (x, y, z, len) => (inside(x, z) && y >= 0 && y - len <= 0 ? 0 : null), rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; }, gravity: () => 20,
    shock: (f, S) => calls.push(['shock', f.slot, S.what]), fall: () => {}, fling: (f, v) => calls.push(['fling', f.slot, v]), nip: (f) => { calls.push(['nip', f.slot]); f.state = 'normal'; f.p.y = -0.8; }, suck: (p, o) => calls.push(['suck', o.slot]),
    eat: (f) => { if (!f.alive) return; f.lastPos = { ...f.p }; f.alive = false; f.state = 'dead'; f.t = g.respawnTime; g.onDied(f, f.lastHitBy); } };
  g = new Feast('feast', F, new RNG(seed)); g.setup(env);
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); for (const f of F) if (!f.alive && (f.t -= dt) <= 0) { const p = g.spawnFor(f); f.alive = true; f.state = 'normal'; f.lastHitBy = null; f.p = { x: p.x, y: p.y, z: p.z }; f.grounded = false; g.onSpawned(f); } const r = g.step(dt); if (r) return r; } return null; };
  const push = (f, by, x = R + 0.6, z = 0) => { f.lastHitBy = by; f.grounded = false; f.p = { x, y: -0.6, z }; run(0.05); f.p.y = -1.6; return run(0.05); };
  return { g, F, run, push, calls };
}
const ev = (g, t) => g.drain().filter((e) => e.type === t);

test('feast: whoever falls is eaten, and whoever sent him there has a bite', () => {
  const { g, F, push } = world(); assert.equal(push(F[1], F[0]), null); assert.equal(g.bites.get(F[0]), 1); assert.equal(g.score.get(F[0]), 1); assert.ok(!F[1].alive); const E = g.drain(); assert.ok(E.some((e) => e.type === 'lunge' && e.f === F[1])); assert.equal(E.find((e) => e.type === 'bite').who, F[1]); assert.equal(g.B.mode, 'eat');
});
test('feast: walk off by yourself and nobody gets anything', () => { const { g, F, push } = world(); push(F[1], null); assert.deepEqual([...g.bites.values()], [0, 0, 0]); assert.equal(ev(g, 'snack').length, 1); });
test('feast: five bites win', () => {
  const { g, F, push, run } = world(); let r = null; for (let i = 0; i < FEAST.win && !r; i++) { r = push(F[1], F[0]); if (!r && i < FEAST.win - 1) run(g.respawnTime + 0.1, () => { F[2].p = { x: 0, y: 0.65, z: 0 }; g.nextOpen = 9; }); F[1].grounded = true; }
  assert.equal(r.winner, F[0]); assert.equal(r.how, 'feast'); assert.equal(g.bites.get(F[0]), FEAST.win);
});
test('feast: he spits you out where you point, and you come down like a cannonball', () => {
  const { g, F, push, run, calls } = world(); push(F[1], F[0]); F[1].input.mx = 1; const A = g.aims.get(F[1]), x = A.x; run(0.3); assert.ok(A.x > x + 1.5); run(g.respawnTime); const v = calls.find((c) => c[0] === 'fling'); assert.equal(v[1], 1); assert.ok(v[2].y > 0);
  const s = ev(g, 'spit')[0], m = g.mouthAt(); assert.ok(Math.abs((s.x - m.x) / FEAST.fly - v[2].x) < 1); assert.ok(Math.hypot(s.x, s.z) < R, 'the mark stays on the island'); F[1].grounded = true; F[1].p.y = 0.65; run(0.4); assert.ok(calls.some((c) => c[2] === 'spat'));
});
test('feast: he opens wide at the back or the side, sucks, and what goes in counts double', () => {
  const { g, F, run, calls } = world(); g.nextOpen = 0; run(0.02); assert.equal(g.B.mode, 'warn'); run(3); assert.equal(g.B.mode, 'wide'); const M = g.B.mouth; assert.ok(M.z < R * 0.3, 'never in front');
  F[2].p = { x: M.x * 0.65, y: 0.65, z: M.z * 0.65 }; run(0.1); assert.ok(calls.some((c) => c[0] === 'suck' && c[1] === 2)); F[2].lastHitBy = F[1]; F[2].p = { x: M.x * 0.95, y: 0.65, z: M.z * 0.95 }; run(0.02); assert.equal(g.bites.get(F[1]), 2); assert.equal(ev(g, 'bite')[0].how, 'wide');
  run(FEAST.open); assert.equal(g.B.mode, 'prowl'); g.nextOpen = 0; run(3.2); assert.notEqual(g.B.mouth.x, M.x, 'another place');
});
test('feast: hang on by your fingers and he comes, looks, and snaps', () => {
  const { g, F, run, calls } = world(); F[0].state = 'ledge'; F[0].grounded = false; F[0].p = { x: R + 0.2, y: -0.8, z: 0 }; F[0].edge = { x: R, z: 0 }; F[0].lastHitBy = F[2]; const n = []; run(6, () => { if (!F[0].alive) return; n.push(g.B.mode); if (F[0].state === 'normal') F[0].p.y -= 4 * dt; });
  assert.ok(n.includes('stare')); assert.ok(calls.some((c) => c[0] === 'nip')); assert.equal(g.bites.get(F[2]), 1);
});
test('feast: catch the rim and his jaws close on nothing', () => { const { g, F, run } = world(); F[0].grounded = false; F[0].p = { x: R + 0.4, y: -0.6, z: 0 }; run(0.03); F[0].state = 'ledge'; run(0.03); const E = g.drain(); assert.ok(E.some((e) => e.type === 'missed')); assert.ok(F[0].alive); });
test('feast: a giant is a giant for a while, wins nothing by it, and is a double meal', () => {
  const { g, F, run, push } = world(); const big = () => { while (g.n(F[2]) < COL.target) g.clay.get(F[2]).add(-1); g._fit(F[2]); g.nextOpen = 99; }; big(); run(COL.rise + 0.1); assert.ok(F[2].colossus); assert.equal(run(FEAST.hold + 0.1), null); assert.ok(!F[2].colossus); assert.equal(g.n(F[2]), COL.left); assert.equal(ev(g, 'shrunk').length, 1);
  g.lumps.length = 0; big(); run(FEAST.rest + COL.rise + 0.1); assert.ok(F[2].colossus); push(F[2], F[0]); assert.equal(g.bites.get(F[0]), 2); assert.ok(!F[2].colossus);
});
test('feast: it always ends', () => { const { g, F, run } = world(); g.clock = FEAST.starve - 0.01; run(0.05); assert.ok(g.starving); g.bites.set(F[1], 2); g.clock = FEAST.end; const r = run(0.05); assert.equal(r.winner, F[1]); });
