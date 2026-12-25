// SKY FIGHT: the arena, the wings, and the bot that flies, without a picture
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sky, SKY, skyBot } from '../src/game/sky.js'; import { VENUES, VENUE_KEYS, venueLayout } from '../src/game/venues.js'; import { MODES, MODE_KEYS, ARENAS, STAND, FIGHTS } from '../src/game/modeCatalog.js';
const L = venueLayout('sky');
/** a man in the air as the second engine has him: gravity, his own speed, and what the wings do */
const man = (x, y, o = {}) => { const f = { p: { x, y, z: 0 }, v: { x: 0, y: 0, z: 0 }, alive: true, state: 'normal', stun: 0, buffs: { frozen: 0 }, input: { mx: 0, mz: 0 }, bombsOut: 0, bombCap: 1, punchCD: 0, stats: {}, ...o }; f.center = () => ({ ...f.p }); f.body = { translation: () => ({ ...f.p }), linvel: () => ({ ...f.v }), setLinvel: (v) => { f.v = { ...v }; } }; return f; };
const world = (...F) => { const g = { settings: { mode: 'sky' }, match: { state: 'fight' }, fighters: F, items: { list: [] }, time: 0, arena: { lands: [{ cx: 0, cz: 0, a: L.island.a, b: L.island.b }], layout: L } }; g.sky = new Sky(g); return g; };
const fall = (g, f, dt = 1 / 60) => { g.time += dt; f.v.y -= 18 * dt; f.v.x += (f.input.mx * 5 - f.v.x) * Math.min(1, 3 * dt); g.sky.step(dt); f.p.x += f.v.x * dt; f.p.y += f.v.y * dt; const h = g.sky.floor(f.p.x - f.v.x * dt, f.p.y - f.v.y * dt); f.grounded = h !== null && f.p.y < h + 0.62 && f.v.y <= 0; if (f.grounded) { f.p.y = h + 0.62; f.v.y = 0; } };
test('the arena of the sky: seen from the side, everything on one line, and no other fight travels there', () => {
  assert.ok(L.side && L.static.length === 5 && L.spawns.length === 4); assert.ok(!VENUE_KEYS.includes('sky') && !ARENAS.includes('sky') && VENUES.sky.machine === 'none');
  for (const p of [...L.spawns, ...L.static.map((s) => s.pos)]) assert.equal(p[2], 0); for (const p of L.spawns) assert.ok(Math.abs(p[0]) < L.island.a - 1);
  assert.ok(STAND.has('sky') && MODES.sky.plain && MODE_KEYS.at(-1) === 'sky' && FIGHTS.some((f) => f.k === 'sky')); });
test('the floor under somebody: the island he is above, not the one over his head', () => {
  const g = world(man(0, 1)), [x, , w] = VENUES.sky.M.isles[2]; assert.equal(g.sky.floor(0, 1), 0); assert.ok(Math.abs(g.sky.floor(x, 5) - 4) < 1e-9); assert.equal(g.sky.floor(x, 2), 0); assert.equal(g.sky.floor(L.island.a + 1 + 0 * w, 0.5), null); });
test('beats lift him, up to the top and no higher; asleep or in the ice his wings do nothing; the wind at the side blows back', () => {
  const f = man(0, 1), g = world(f); for (let i = 0; i < 600; i++) { if (i % 10 === 0) g.sky.beat(f, f.p, f.v); fall(g, f); } assert.ok(f.p.y > 6 && f.p.y < SKY.top + 1.5, String(f.p.y)); assert.equal(f.beats, 60);
  f.stun = 1; f.v = { x: 0, y: 0, z: 0 }; g.sky.beat(f, f.p, f.v); assert.equal(f.v.y, 0); f.stun = 0; f.p.x = SKY.side + 1; f.v.x = 3; for (let i = 0; i < 60; i++) { f.p.y = 5; f.v.y = 0; g.sky.step(1 / 60); } assert.ok(f.v.x < 0);
  g.settings.mode = 'classic'; g.sky.step(1 / 60); assert.ok(!f.wings && !g.sky.beat(f, f.p, f.v)); });
test('a bot over the void flies home, and goes to where the other one is', () => {
  let s = 5; const rng = { next: () => (s = (s * 16807) % 2147483647) / 2147483647 };
  for (const [x, y, ex, ey] of [[9, 0.5, 0, 0.62], [-9, 0, 4, 0.62], [0, 0.62, 5.2, 4.7], [-5, 0.62, 0, 7]]) { const f = man(x, y), e = man(ex, ey), g = world(f, e), B = { f, g, skill: 0.7 }, o = {}; e.grounded = true; let was = false, near = 99, low = 9; for (let i = 0; i < 480; i++) { g.time += 0; skyBot(B, 1 / 60, o, rng); f.input = { mx: o.mx, mz: 0 }; if (o.jump && !was) g.sky.beat(f, f.p, f.v); was = o.jump; o.bomb = false; fall(g, f); near = Math.min(near, Math.hypot(f.p.x - ex, f.p.y - ey)); low = Math.min(low, f.p.y); } assert.ok(low > -4, `${x},${y}: fell to ${low}`); assert.ok(near < 1.6, `${x},${y} -> ${ex},${ey}: came no nearer than ${near}`); } });
