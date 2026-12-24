import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Wishes, WISH } from '../src/game/wishes.js';
import { FEAST } from '../src/game/feast.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 8;
function world(kind, n = 3, { seed = 3, bots = false } = {}) {
  const F = Array.from({ length: n }, (_, i) => ({ slot: i, name: 'P' + i, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, yaw: 0, isBot: bots, input: {}, stats: { damage: 0 }, sig: { cd: 5 }, effects: new EffectSet(), hats: [], lastHitBy: null, p: { x: 3 * i - 3, y: 0.65, z: -4 }, center() { return { ...this.p }; }, get parked() { return this.state === 'ledge'; } }));
  let g; const inside = (x, z, m = 0) => Math.hypot(x, z) <= R - m;
  const env = { layout: {}, inside, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 0, y: 0, z: 0 }), floor: (x, y, z, len) => (inside(x, z) && y >= 0 && y - len <= 0 ? 0 : null), rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; }, gravity: () => 20, beast: () => kind, skill: () => 0.7, shock: () => {}, suck: () => {}, fling: () => {},
    eat: (f) => { if (!f.alive) return; f.lastPos = { ...f.p }; f.alive = false; f.state = 'dead'; f.respawnT = g.respawnTime; g.onDied(f, f.lastHitBy); } };
  g = new Wishes('wishes', F, new RNG(seed)); g.setup(env);
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); for (const f of F) if (!f.alive && (f.respawnT -= dt) <= 0) { const p = g.spawnFor(f); f.alive = true; f.state = 'normal'; f.lastHitBy = null; f.p = { x: p?.x ? 0 : 0, y: 0.65, z: 0 }; g.onSpawned(f); } const r = g.step(dt); if (r) return r; } return null; };
  const push = (f, by) => { f.lastHitBy = by; f.p = { x: R + 1, y: -2, z: 0 }; };
  return { g, F, run, push, ev: (t) => g.drain().filter((e) => e.type === t) };
}
test('wishes: six beasts, six different wishes, and each says what to do', () => { const W = Object.values(WISH); assert.equal(new Set(W.map((w) => w.id)).size, 6); for (const w of W) assert.ok(w.win > 0 && w.say.length < 24 && w.how.length < 48); });
test('wishes: GOBBLER wants the leader: he counts three, anybody else one, and whoever outlives it has a point', () => {
  const { g, F, run, push } = world('worm'); const [a, b, c] = F; g.pts.set(b, 4); run(0.1); assert.equal(g.wanted, b); push(b, a); run(0.1); assert.equal(g.pts.get(a), 3); assert.equal(g.wanted, null); push(c, a); run(0.1); assert.equal(g.pts.get(a), 4);
  run(3); assert.ok(g.wanted && g.wanted !== b, 'never the same one twice'); const w = g.wanted, n = g.pts.get(w); g.nextOpen = 99; run(WISH.worm.time + 0.2); assert.equal(g.pts.get(w), n + 1);
});
test('wishes: CINDER wants people, and seven are enough', () => {
  const { g, F, run, push } = world('dragon'); const [a, b] = F; g.pts.set(a, 6); push(b, a); const r = run(0.2); assert.equal(r?.winner, a); assert.equal(r.how, 'wish');
});
test('wishes: fish are picked up, three at most, dropped by a blow, and a point each at his open mouth', () => {
  const { g, F, run } = world('walrus'); const [a, b] = F; g.nextOpen = 99; F.forEach((f, i) => (f.p = { x: 0, y: 9, z: i })); const nap = () => (g.nextOpen = 99); run(9, nap); assert.ok(g.things.filter((o) => o.lies).length >= 5);
  run(4, () => { nap(); const o = g.things.find((q) => !q.on && q.lies); if (o && g.load(a) < 3) a.p = { x: o.x, y: 0.65, z: o.z }; }); assert.equal(g.load(a), 3); const o = g.things.find((q) => !q.on && q.lies); if (o) { a.p = { x: o.x, y: 0.65, z: o.z }; run(0.1, nap); assert.equal(g.load(a), 3); }
  g.onHit(a, b, 60, 'punch'); assert.equal(g.load(a), 0); assert.equal(g.drain().filter((e) => e.type === 'spilled').length, 1); run(4, () => { nap(); const q = g.things.find((x) => !x.on && x.lies); if (q && g.load(a) < 2) a.p = { x: q.x, y: 0.65, z: q.z }; }); const n = g.load(a); assert.ok(n >= 2);
  g.B.mode = 'wide'; g.B.t = 0.5; g.B.mouth = { x: 0, z: -7.8 }; a.p = { x: 0, y: 0.65, z: -5.7 }; run(1); assert.equal(g.pts.get(a), n); assert.equal(g.load(a), 0); assert.ok(a.alive);
});
test('wishes: the light counts only for whoever is alone in it', () => {
  const { g, F, run } = world('alien'); const [a, b, c] = F; c.p = { x: 0, y: 0.65, z: 7 }; const at = (f, dx) => (f.p = { x: g.spotL.x + dx, y: 0.65, z: g.spotL.z }); g.nextOpen = 99; b.p = { x: 0, y: 9, z: 90 }; const far = () => { b.p = { x: g.spotL.x > 0 ? -6 : 6, y: 0.65, z: 0 }; c.p = { ...b.p }; at(a, 0.2); g.nextOpen = 99; };
  run(2.05, far); assert.equal(g.pts.get(a), 4); run(2, () => { at(a, 0.2); at(b, -0.2); g.nextOpen = 99; c.p = { x: g.spotL.x > 0 ? -6 : 6, y: 0.65, z: 0 }; }); assert.equal(g.pts.get(a), 4); assert.equal(g.pts.get(b), 0);
});
test('wishes: a second with the lamp is a point; a blow and it is gone, a fall and it comes back', () => {
  const { g, F, run, push } = world('angler'); const [a, b] = F; g.nextOpen = 99; a.p = { x: 0, y: 0.65, z: 0 }; run(3.1, () => (g.nextOpen = 99)); assert.equal(g.lamp.on, a); assert.ok(g.pts.get(a) >= 2); g.onHit(a, b, 60, 'punch'); assert.equal(g.lamp.on, null); a.p = { x: 5, y: 0.65, z: 5 };
  run(2, () => (g.nextOpen = 99)); assert.ok(Math.hypot(g.lamp.x, g.lamp.z) < R, 'it stays on the land'); b.p = { x: g.lamp.x, y: 0.65, z: g.lamp.z }; run(0.1); assert.equal(g.lamp.on, b); push(b, null); run(2.5, () => (g.nextOpen = 99)); assert.ok(g.lamp.on !== b || b.alive); assert.ok(g.env.inside(g.lamp.x, g.lamp.z, 0));
});
test('wishes: flies run away, and the golden one is worth three', () => {
  const { g, F, run } = world('toad'); const [a, b, c] = F; b.p = { x: 0, y: 9, z: 0 }; c.p = { x: 0, y: 9, z: 0 }; a.p = { x: 0, y: 9, z: 0 }; g.goldT = 0; run(5); assert.ok(g.things.length >= 3); const gold = g.things.find((o) => o.gold); assert.ok(gold); a.p = { x: gold.x, y: 0.65, z: gold.z }; run(0.05); assert.equal(g.pts.get(a), 3); assert.ok(!g.things.includes(gold));
});
test('wishes: played by the same dice it is the same game', () => {
  const play = () => { const o = []; for (const k of Object.keys(WISH)) { const { g, F, run } = world(k, 4, { seed: 9 }); run(20, () => F.forEach((f, i) => { if (f.alive) { const G = g.botGoal(f, f.center()); if (G?.to) { const dx = G.to.x - f.p.x, dz = G.to.z - f.p.z, d = Math.hypot(dx, dz) || 1; f.p.x += dx / d * 4 * dt; f.p.z += dz / d * 4 * dt; } } })); o.push([...g.pts.values()], g.things.length); } return JSON.stringify(o); }; const a = play(); assert.equal(a, play()); assert.ok(/[1-9]/.test(a));
});
test('wishes: nobody is the giant while there is something to carry, and hungry he pays double', () => {
  const { g, F, run } = world('toad'); g.clay.get(F[0]).own = 25; run(2); assert.equal(g.giant, null); g.starving = true; g.add(F[1], 1, 'fly'); assert.equal(g.pts.get(F[1]) % 2, 0);
});
