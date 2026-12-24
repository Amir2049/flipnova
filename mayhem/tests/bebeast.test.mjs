import { test } from 'node:test'; import assert from 'node:assert/strict';
import { BeBeast, TURN } from '../src/game/bebeast.js';
import { TRICKS, BEAST_OF } from '../src/game/tricks.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 8;
/** a round table; people stand where they are put; the dead come back like in game.js */
function world(n = 3, { seed = 3, kind = 'worm', bots = false } = {}) {
  const F = Array.from({ length: n }, (_, i) => ({ slot: i, name: 'P' + i, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, yaw: 0, isBot: bots, input: {}, stats: { damage: 0 }, sig: { cd: 5 }, effects: new EffectSet(), hats: [], lastHitBy: null, p: { x: i - 1, y: 0.65, z: 1 }, center() { return { ...this.p }; }, get parked() { return this.state === 'ledge'; } }));
  const calls = []; let g; const inside = (x, z, m = 0) => Math.hypot(x, z) <= R - m;
  const env = { layout: {}, inside, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 0, y: 0, z: 0 }), floor: (x, y, z, len) => (inside(x, z) && y >= 0 && y - len <= 0 ? 0 : null), rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; }, gravity: () => 20,
    beast: () => kind, skill: () => 0.7, mend: () => calls.push(['mend']), crack: () => calls.push(['crack']), part: () => {}, shock: () => {}, suck: (p, o, s, t) => { calls.push(['suck', o.slot]); const dx = p.x - o.p.x, dz = p.z - o.p.z, d = Math.hypot(dx, dz) || 1; o.p.x += dx / d * s * t; o.p.z += dz / d * s * t; }, lift: (o, p, s, t) => { calls.push(['lift', o.slot]); const dx = p.x - o.p.x, dz = p.z - o.p.z, d = Math.hypot(dx, dz) || 1; o.p.x += dx / d * s * t; o.p.z += dz / d * s * t; }, zap: (o, v, k) => calls.push(['zap', o.slot, k.what, v]), fling: (f, v) => calls.push(['fling', f.slot, v]), hide: (f) => { f.lastPos = { ...f.p }; f.alive = false; f.state = 'dead'; calls.push(['hide', f.slot]); },
    eat: (f, by) => { if (!f.alive) return; f.lastPos = { ...f.p }; f.alive = false; f.state = 'dead'; f.respawnT = g.respawnTime; f.lastHitBy = by; g.onDied(f, by); } };
  g = new BeBeast('bebeast', F, new RNG(seed)); g.setup(env);
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); for (const f of F) if (!f.alive && g.canRespawn(f) && (f.respawnT -= dt) <= 0) { const p = g.spawnFor(f); f.alive = true; f.state = 'normal'; f.lastHitBy = null; const A = g.aims.get(f); f.p = { x: A.x, y: 0.65, z: A.z }; assert.ok(p); g.onSpawned(f); } const r = g.step(dt); if (r) return r; } return null; };
  const begin = () => { run(TURN.change + 0.1); assert.equal(g.phase, 'play'); return g.rider; };
  /** put him at the angle a and let him bite after so many seconds of aim */
  const bite = (a, hold) => { g.B.a = a; const r = g.rider; r.input = { punch: true }; run(hold); r.input = {}; return run(0.4); };
  return { g, F, run, begin, bite, calls, ev: (t) => g.drain().filter((e) => e.type === t) };
}

test('bebeast: one of them jumps into his mouth, and is not on the island any more', () => {
  const { g, F, begin, calls } = world(); const r = begin(); assert.ok(!r.alive); assert.ok(calls.some((c) => c[0] === 'fling' && c[1] === r.slot)); assert.ok(calls.some((c) => c[0] === 'hide' && c[1] === r.slot)); assert.equal(F.filter((f) => f.alive).length, 2); assert.equal(g.canRespawn(r), false);
});
test('bebeast: the stick is where round the island he swims', () => {
  const { g, run, begin } = world(); const r = begin(); r.input = { mx: 1, mz: 0 }; run(3); assert.ok(Math.abs(g.B.a - Math.PI / 2) < 0.05); r.input = { mx: 0, mz: 1 }; run(0.4); assert.ok(g.B.a < Math.PI / 2 - 0.3 && g.B.a > 0.5);
});
test('bebeast: a tap bites near the rim, a held bite reaches far, and a bite is a point', () => {
  const { g, F, begin, bite, run } = world(); const r = begin(), [a, b] = F.filter((f) => f !== r); a.p = { x: R - 1.8, y: 0.65, z: 0 }; b.p = { x: -5, y: 0.65, z: 0 };
  bite(Math.PI / 2, 0.02); assert.ok(!a.alive); assert.equal(g.pts.get(r), 1); assert.deepEqual(g.eaten.get(r), [a.slot]); run(1); a.p = { x: -7, y: 0.65, z: 3 }; a.invuln = 9; b.p = { x: R - 6.3, y: 0.65, z: 0 }; b.invuln = 0;
  bite(Math.PI / 2, 0.02); assert.ok(b.alive); run(2); bite(Math.PI / 2, TURN.full + 0.05); assert.ok(!b.alive); assert.equal(g.pts.get(r), 2);
});
test('bebeast: he never bites without a warning, and a jump is over his nose', () => {
  const { g, F, begin, run } = world(); const r = begin(), [a, b] = F.filter((f) => f !== r); b.p = { x: -5, y: 0.65, z: 0 }; a.p = { x: R - 1.8, y: 2, z: 0 }; g.B.a = Math.PI / 2; r.input = { punch: true }; run(dt * 2); r.input = {}; run(TURN.tell - 0.05); assert.equal(g.B.mode, 'aim'); run(0.5); assert.ok(a.alive); assert.equal(g.B.mode, 'stuck');
});
test('bebeast: he missed: his chin lies there, and a fist takes a tooth out. Once', () => {
  const { g, F, begin, bite, ev } = world(); const r = begin(), [a, b] = F.filter((f) => f !== r); a.p = { x: 0, y: 0.65, z: 5 }; b.p = { x: 0, y: 0.65, z: -5 }; bite(Math.PI / 2, 0.5); assert.equal(g.B.mode, 'stuck'); const h = g.headAt();
  assert.equal(g.beastHit({ x: h.x, y: 0.7, z: h.z + 6 }, 0.3, a), false); assert.equal(g.beastHit({ x: h.x, y: 0.7, z: h.z + 1.2 }, 0.3, r), false); assert.equal(g.beastHit({ x: h.x, y: 0.7, z: h.z + 1.2 }, 0.3, a), true); assert.equal(g.beastHit({ x: h.x, y: 0.7, z: h.z + 1.2 }, 0.3, b), false); assert.equal(g.pts.get(a), 1); assert.equal(g.B.mode, 'hurt'); assert.equal(ev('tooth').length, 1);
});
test('bebeast: everybody has exactly one turn, whoever is behind goes last, and most points win', () => {
  const { g, F, run } = world(4); const seen = []; let last = null, res = null; for (let i = 0; i < 9e4 && !res; i++) { res = run(dt); if (g.phase === 'play' && g.rider !== last) { last = g.rider; seen.push(last); if (seen.length < 4) assert.ok([...g.left].every((f) => f !== last)); g._add(last, seen.length === 2 ? 5 : 1); } }
  assert.equal(new Set(seen).size, 4); assert.equal(res.winner, seen[1]); assert.equal(res.how, 'turns');
  const w = world(3); w.run(0.1); w.g._add(w.g.left[0], 3); const rich = w.g.left[0]; assert.equal(w.g.next(), rich);
});
test('bebeast: level at the end: whoever was eaten less, else nobody', () => { const { g, F } = world(2); g._add(F[0], 2); g._add(F[1], 2); assert.equal(g._winner(), null); F[0].stats.eaten = 1; assert.equal(g._winner(), F[1]); });
test('bebeast: whoever falls while he swims there is his point; between turns nobody has it', () => {
  const { g, F, run, begin } = world(); const f0 = F[0]; run(0.2); const o = F.find((f) => f !== g.rider); o.p = { x: 12, y: -2, z: 0 }; run(dt * 2); assert.ok(!o.alive); assert.ok([...g.pts.values()].every((v) => v === 0)); const r = begin(); const a = F.find((f) => f !== r && f.alive); a.p = { x: 12, y: -2, z: 0 }; run(dt * 2); assert.equal(g.pts.get(r), 1); assert.ok(f0);
});
for (const kind of Object.values(BEAST_OF)) test(`bebeast: ${kind}: ${TRICKS[kind].name} catches who does nothing, and not who does the right thing`, () => {
  const K = TRICKS[kind], go = (smart) => {
    const { g, F, run, begin, calls } = world(3, { kind }); const r = begin(), [a, b] = F.filter((f) => f !== r); b.p = { x: -7, y: 0.65, z: 3 }; b.yaw = Math.PI; b.invuln = 9; g.B.a = Math.PI / 2; const d = kind === 'alien' ? K.far : 2.6; a.p = { x: R - d, y: 0.65, z: 0 }; a.yaw = Math.PI / 2; g.B.cool = 0; r.input = { grab: true }; run(dt * 2); r.input = {}; assert.equal(g.B.mode, 'tell'); assert.ok(g.B.cool > 6);
    run(K.tell + K.t + 0.1, () => { if (!smart) return; if (kind === 'walrus') a.grounded = g.B.t < 0.5 && g.B.mode === 'tell'; else if (kind === 'angler') a.yaw = -Math.PI / 2; else a.p.z += 5.2 * dt; if (kind === 'worm') a.p.x -= 4 * dt; }); return !a.alive || calls.some((c) => c[0] === 'zap' && c[1] === a.slot);
  }; assert.equal(go(false), true, 'he stood there'); assert.equal(go(true), false, 'he got away');
});
test('bebeast: hit his nose while he sucks, and it is over', () => { const { g, F, run, begin } = world(3, { kind: 'worm' }); const r = begin(), a = F.find((f) => f !== r); for (const f of F) if (f !== r) f.p = { x: -6, y: 0.65, z: 0 }; g.B.a = Math.PI / 2; g.B.cool = 0; r.input = { grab: true }; run(0.8); const h = g.headAt(); assert.equal(g.B.mode, 'trick'); assert.ok(g.beastHit({ x: h.x - 1.4, y: 0.6, z: h.z }, 0.3, a)); assert.equal(g.B.mode, 'hurt'); });
test('bebeast: the same seed is the same game', () => { const go = () => { const { g, F, run } = world(4, { bots: true, seed: 11 }); run(60, () => { for (const f of F) if (f.alive) { f.p.x += Math.sin(g.clock * (1 + f.slot)) * dt * 2; f.p.z += Math.cos(g.clock * (1.3 + f.slot)) * dt * 2; } }); return JSON.stringify([...g.pts.values(), g.B.a, g.clock]); }; assert.equal(go(), go()); });
test('bebeast: a bot at the wheel eats people', () => { const { g, run } = world(4, { bots: true, seed: 5 }); run(TURN.change + 24); assert.ok(g.pts.get(g.fighters.find((f) => g.eaten.get(f).length) || g.fighters[0]) > 0); });
