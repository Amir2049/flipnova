import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Raise, RAISE, KIND_LIST, girth } from '../src/game/raise.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 8;
function world(n = 4, seed = 3) {
  const F = Array.from({ length: n }, (_, i) => ({ slot: i, name: 'P' + i, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, yaw: 0, isBot: false, input: {}, stats: { damage: 0 }, sig: { cd: 5 }, effects: new EffectSet(), hats: [], lastHitBy: null, p: { x: 0, y: 9, z: 3 * i }, center() { return this.p; } }));
  let g; const inside = (x, z, m = 0) => Math.hypot(x, z) <= R - m, log = [];
  const env = { layout: {}, inside, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 0, y: 0, z: 0 }), floor: (x, y, z, len) => (inside(x, z) && y >= 0 && y - len <= 0 ? 0 : null), rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; },
    put: (f, x, z, yaw) => { f.p = { x, y: 0.65, z }; f.yaw = yaw; }, zap: (o) => log.push(['zap', o.slot]), lunge: () => {}, shock: (f, S) => log.push([S.what, f.slot]), eat: (f, by) => { f.alive = false; f.state = 'dead'; f.respawnT = g.respawnTime; g.onDied(f, by); } };
  g = new Raise('raise', F, new RNG(seed)); g.setup(env);
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); for (const f of F) { if (!f.alive && (f.respawnT -= dt) <= 0) { f.alive = true; f.state = 'normal'; f.p = { x: 0, y: 0.65, z: 0 }; g.onSpawned(f); } g.mask({ mx: 0, mz: 0, ...f.input }, f); } const r = g.step(dt); if (r) return r; } return null; };
  const ride = () => { run(RAISE.time + 0.1); assert.equal(g.phase, 'mount'); run(RAISE.mount); assert.equal(g.phase, 'fight'); F.forEach((f, i) => (f.p = { x: -6 + 4 * i, y: 0.65, z: 0 })); };
  return { g, F, run, ride, log, ev: () => g.drain() };
}
test('raise: everybody has another animal, and a nest on the land', () => { const { g, F } = world(4); assert.equal(new Set(F.map((f) => g.kindOf.get(f))).size, 4); assert.ok(KIND_LIST.length >= 6); for (const N of g.nests.values()) assert.ok(Math.hypot(N.x, N.z) < R); });
test('raise: only the clay above his own is eaten, and only beside his nest', () => {
  const { g, F, run } = world(2), [a, b] = F, N = g.nests.get(a); g.clay.get(a).own = RAISE.keep + 5; run(1); assert.equal(g.fed.get(a), 0); a.p = { x: N.x, y: 0.65, z: N.z }; run(2); assert.equal(g.fed.get(a), 5); assert.equal(g.n(a), RAISE.keep); assert.equal(g.fed.get(b), 0); assert.equal(g.mass(a), RAISE.egg + Math.round(5 * RAISE.worth));
});
test('raise: a fist gets clay out of somebody else’s, three times, and then it is angry', () => {
  const { g, F, run } = world(2), [a, b] = F, N = g.nests.get(a); g.fed.set(a, 10); const hit = () => g.beastHit({ x: N.ox, z: N.oz }, 0.3, b); assert.ok(!g.beastHit({ x: 0, z: 0 }, 0.3, b)); assert.ok(!g.beastHit({ x: N.ox, z: N.oz }, 0.3, a), 'not his own');
  for (let k = 0; k < 5; k++) { hit(); run(RAISE.raid.gap + 0.05); } assert.equal(g.fed.get(a), 10 - 3 * RAISE.raid.n); assert.ok(N.mad > 0); run(RAISE.raid.mad); hit(); assert.equal(g.fed.get(a), 10 - 4 * RAISE.raid.n);
});
test('raise: the bell puts everybody on his own, as big as it was fed', () => { const { g, F, ride, ev } = world(3); g.fed.set(F[1], 12); ride(); assert.equal(g.n(F[1]), RAISE.egg + Math.round(12 * RAISE.worth)); assert.equal(g.n(F[0]), RAISE.egg); assert.equal(ev().filter((e) => e.type === 'mounted').length, 3); assert.ok(girth(20) > girth(8)); });
test('raise: a bite takes two, from behind twice as many, and out of reach nothing', () => {
  const { g, F, run, ride } = world(2), [a, b] = F; g.fed.set(b, 12); ride(); const bite = () => { a.input = {}; run(1); g.lumps.length = 0; const n = g.n(b); a.input = { punch: true }; run(0.3); a.input = {}; g.lumps.length = 0; return n - g.n(b); };
  a.p = { x: 0, y: 0.65, z: 0 }; b.p = { x: 0, y: 0.65, z: 1.8 }; a.yaw = 0; b.yaw = Math.PI; assert.equal(bite(), RAISE.take); b.yaw = 0; assert.equal(bite(), RAISE.take * 2); b.p.z = 6; assert.equal(bite(), 0); b.p.z = -1.8; assert.equal(bite(), 0, 'behind his own back');
});
test('raise: holding the button is one bite, not many', () => { const { g, F, run, ride, ev } = world(2), [a, b] = F; ride(); b.p = { x: 6, y: 0.65, z: 0 }; a.p = { x: -6, y: 0.65, z: 0 }; ev(); a.input = { punch: true }; run(3); assert.equal(ev().filter((e) => e.type === 'snap').length, 1); });
test('raise: whoever has nothing left is swallowed, is back soon, and nobody is ever out', () => {
  const { g, F, run, ride } = world(2), [a, b] = F; ride(); g.clay.get(b).own = 4; g.clay.get(b).skin = []; a.p = { x: 0, y: 0.65, z: 0 }; b.p = { x: 0, y: 0.65, z: 1.5 }; a.yaw = 0; const n = g.n(a); run(0.5); a.input = { punch: true }; run(0.3); a.input = {}; assert.ok(!b.alive); assert.ok(g.n(a) >= n + 2); run(RAISE.back + 0.1); assert.ok(b.alive); assert.ok(g.n(b) >= 1);
});
test('raise: only a heavy one breaks the floor', () => { const { g, F, run, ride, log } = world(2), [a, b] = F; g.fed.set(a, 20); ride(); log.length = 0; for (const f of [a, b]) { f.grounded = false; f.airT = 0.5; } run(0.1); for (const f of [a, b]) { f.grounded = true; f.airT = 0; } run(0.05); assert.deepEqual(log.filter((x) => x[0] !== 'zap'), [['stomp', 0], ['hop', 1]]); });
test('raise: time is up and the biggest has won', () => { const { g, F, run, ride } = world(3); g.fed.set(F[2], 9); ride(); const r = run(RAISE.fight + 1); assert.equal(r?.winner, F[2]); assert.equal(r.how, 'raised'); });
test('raise: the same dice, the same game', () => {
  const play = () => { const { g, F, run } = world(4, 11), o = []; F.forEach((f, i) => (f.p = { x: i - 1.5, y: 0.65, z: 1 })); run(60, () => F.forEach((f) => { f.isBot = true; if (!f.alive) return; const G = g.botGoal(f, f.p); const q = G?.to || G?.chase?.p; if (q) { const dx = q.x - f.p.x, dz = q.z - f.p.z, d = Math.hypot(dx, dz) || 1; f.p.x += dx / d * 4 * dt; f.p.z += dz / d * 4 * dt; f.yaw = Math.atan2(dx, dz); } })); for (const f of F) o.push(g.mass(f), +f.p.x.toFixed(6)); return o; };
  const a = play(); assert.deepEqual(a, play()); assert.ok(Math.max(...a) > RAISE.egg);
});
test('raise: a fall in the rodeo costs five lumps, not half the animal', () => { const { g, F, run, ride } = world(2), [a] = F; g.fed.set(a, 20); ride(); const n = g.n(a); a.lastPos = { ...a.p }; a.alive = false; a.state = 'dead'; a.respawnT = 1; g.onDied(a, null); assert.equal(g.n(a), n - RAISE.fall); });
