import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Colossus, COL } from '../src/game/colossus.js';
import { HEAD } from '../src/game/heads.js';
import { SigState } from '../src/game/signature.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 10, KEYS = ['titan', 'croco', 'gallo', 'yeti'];
function world(seed = 3) {
  const F = KEYS.map((k, i) => ({ slot: i, name: k, ownSig: k, sigKey: k, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, stats: { damage: 0 }, sig: Object.assign(new SigState(), { cd: 5 }), effects: new EffectSet(), p: { x: -6 + 4 * i, y: 0.65, z: 0 }, center() { return this.p; },
    wearMove(key, big) { this.sigKey = key || this.ownSig; this.bigMove = !!key && big; } }));
  const env = { layout: {}, inside: (x, z, m = 0) => Math.hypot(x, z) <= R - m, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 0, y: 0, z: 0 }), floor: (x, y, z, len) => (Math.hypot(x, z) <= R && y >= 0 && y - len <= 0 ? 0 : null), rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; }, shock() {}, fall() {} };
  const g = new Colossus('colossus', F, new RNG(seed)); g.setup(env); g.wellT = 1e9;
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); g.step(dt); } }, total = () => F.reduce((a, f) => a + g.n(f), 0) + g.lumps.length + g.pot + g.heads.list.reduce((a, h) => a + (h.on ? 0 : h.k), 0);
  const put = (h, x, z) => { Object.assign(h, { x, z, y: HEAD.r, vx: 0, vy: 0, vz: 0, landed: true }); };
  return { g, H: g.heads, F, run, total, put, evs: (t) => g.drain().filter((e) => e.type === t) };
}

test('heads: a blow that floors him takes his head and three lumps; he has no big move; none of the clay is lost', () => {
  const { g, H, F, total } = world(), was = total(); g.onKnock(F[0], F[1], { x: 4, y: 3, z: 0 });
  const h = H.of(F[0]); assert.ok(h && F[0].headless); assert.equal(h.k, HEAD.clay); assert.equal(g.n(F[0]), COL.start - HEAD.clay); assert.ok(h.vx > 0, 'it flies the way of the blow'); assert.equal(F[1].stats.heads, 1); assert.equal(total(), was);
  g.onKnock(F[0], F[1], { x: 4, y: 3, z: 0 }); assert.equal(H.list.length, 1, 'he has only one'); g.onKnock(F[2], null, { x: 1, y: 0, z: 0 }); assert.ok(!F[2].headless, 'a stumble does nothing');
});
test('heads: it bounces, rolls and lies still; he picks it up and the neck holds for a while', () => {
  const { g, H, F, run, total, evs } = world(), was = total(); F.forEach((f, i) => { f.p.z = i ? -6 : 6; }); F[0].p.x = -8; g.onKnock(F[0], F[1], { x: 0, y: 3, z: -4 }); const h = H.of(F[0]); run(3); assert.ok(h.landed && h.bumps >= 1 && Math.abs(h.y - HEAD.r) < 0.02, 'at rest'); assert.ok(evs('headbump').length >= 1);
  F[0].p.x = h.x; F[0].p.z = h.z; run(0.1); assert.ok(!F[0].headless); assert.equal(g.n(F[0]), COL.start); assert.equal(total(), was); assert.equal(evs('headon')[0].how, 'fetch');
  g.onKnock(F[0], F[1], { x: 4, y: 3, z: 0 }); assert.ok(!F[0].headless, 'freshly mended'); run(HEAD.glue); g.onKnock(F[0], F[1], { x: 4, y: 3, z: 0 }); assert.ok(F[0].headless);
});
test('heads: whoever takes it is bigger, has that one\'s big move at once, once, and then it flies home', () => {
  const { g, H, F, run, total, put, evs } = world(), was = total(); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); const h = H.of(F[0]); F[2].p.x = 2; F[2].p.z = 3; put(h, 2, 3); h.age = 1; run(0.02);
  assert.equal(h.on, F[2]); assert.equal(g.n(F[2]), COL.start + 3); assert.equal(F[2].sigKey, 'titan'); assert.equal(F[2].sig.cd, 0); assert.equal(total(), was); assert.equal(evs('wear')[0].owner, F[0]);
  F[2].sig.phase = 'go'; run(0.05); assert.equal(h.on, F[2], 'still on while he uses it'); F[2].sig.phase = null; run(0.02); assert.equal(h.on, null); assert.ok(h.going); assert.equal(F[2].sigKey, 'gallo'); assert.ok(F[2].sig.cd > 3); assert.equal(g.n(F[2]), COL.start);
  run(2); assert.ok(!F[0].headless); assert.equal(g.n(F[0]), COL.start); assert.equal(total(), was);
});
test('heads: floor the wearer and all he wears comes off, his own stays on', () => {
  const { g, H, F, run, total, put } = world(), was = total(); for (const i of [0, 1]) { g.onKnock(F[i], F[3], { x: 1, y: 3, z: 0 }); const h = H.of(F[i]); put(h, F[2].p.x, F[2].p.z); h.age = 1; run(0.02); }
  assert.equal(F[2].hats.length, 2); assert.equal(F[2].sigKey, 'croco', 'the topmost one counts'); g.onKnock(F[2], F[3], { x: 1, y: 3, z: 0 }); assert.equal(F[2].hats.length, 0); assert.ok(!F[2].headless); assert.equal(F[2].sigKey, 'gallo'); assert.equal(H.list.filter((h) => !h.on).length, 2); assert.equal(total(), was);
});
test('heads: a hit loses clay but never the clay of a head he wears', () => {
  const { g, H, F, run, put } = world(); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); const h = H.of(F[0]); put(h, F[2].p.x, F[2].p.z); h.age = 1; run(0.02); for (let i = 0; i < 12; i++) g.onHit(F[2], F[1], 900, 'punch'); assert.equal(g.n(F[2]), COL.min + 3); assert.equal(h.on, F[2]);
});
test('heads: alone, over the edge or worn too long, it goes home by itself', () => {
  const { g, H, F, run, put } = world(); F.forEach((f) => { f.p.z = -7; }); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); let h = H.of(F[0]); put(h, 0, 6); run(HEAD.lie + 2.5); assert.ok(!F[0].headless, 'nobody took it');
  run(HEAD.glue); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); h = H.of(F[0]); Object.assign(h, { x: 14, z: 0, y: 1, vx: 0, vy: 0, vz: 0, landed: false }); run(4); assert.ok(!F[0].headless, 'it fell');
  run(HEAD.glue); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); h = H.of(F[0]); put(h, F[2].p.x, F[2].p.z); h.age = 1; run(0.05); assert.equal(h.on, F[2]); run(HEAD.wear + 2); assert.ok(!F[0].headless && !F[2].hats.length);
});
test('heads: when he falls the next one has a head, and what he wore goes back to its owner', () => {
  const { g, H, F, run, total, put } = world(), was = total(); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); const h = H.of(F[0]); put(h, F[2].p.x, F[2].p.z); h.age = 1; run(0.05); F[2].alive = false; F[2].lastPos = { x: 11, y: -3, z: 0 }; g.onDied(F[2], F[1]); assert.equal(F[2].hats.length, 0); run(3); assert.ok(!F[0].headless); F[2].alive = true;
  run(HEAD.glue); g.onKnock(F[0], F[1], { x: 1, y: 3, z: 0 }); F[0].alive = false; F[0].lastPos = { x: 11, y: -3, z: 0 }; g.onDied(F[0], F[1]); assert.ok(!F[0].headless); assert.equal(H.list.length, 0); assert.equal(total(), was + 2, 'nobody comes back with less than six');
});
test('heads: a colossus loses his too, and it holds his colossal move', () => {
  const { g, H, F, run, put } = world(); while (g.n(F[0]) < COL.target) g.clay.get(F[0]).add(-1); g._fit(F[0]); run(COL.rise + 0.1); assert.ok(F[0].colossus); F[0].lastHitBy = F[1]; F.forEach((f, i) => { if (i) f.p.z = 8; });
  for (let i = 0; i < 40 && g.giant; i++) { g.onHit(F[0], F[1], 200, 'punch'); run(dt); } const h = H.of(F[0]); assert.ok(h?.big); put(h, F[1].p.x, F[1].p.z); h.age = 1; run(0.02); assert.equal(h.on, F[1]); assert.ok(F[1].bigMove); assert.equal(F[1].sigKey, 'titan');
});
test('heads: he grows into a colossus: his own is back first', () => {
  const { g, H, F, run, put } = world(); F.forEach((f, i) => { f.p.z = i ? 8 : -7; }); g.onKnock(F[0], F[1], { x: 0, y: 3, z: -1 }); put(H.of(F[0]), 0, 0); while (g.n(F[0]) < COL.target) g.clay.get(F[0]).add(-1); g._fit(F[0]); run(0.05); assert.equal(g.rising?.f, F[0]); assert.ok(!F[0].headless); assert.equal(H.list.length, 0);
});
