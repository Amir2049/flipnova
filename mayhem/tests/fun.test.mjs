import { test } from 'node:test'; import assert from 'node:assert/strict';
import { TWISTS, TWIST, Pick, picker, deal, fitting, applyTwist, swapMoves } from '../src/game/twists.js';
import { Hype, HYPE, awards } from '../src/game/hype.js';
import { isOut } from '../src/game/ghosts.js';
import { speedAt } from '../src/game/replay.js';
import { EffectSet } from '../src/game/effects.js';
import { makeRules, MODES, MODE_KEYS } from '../src/game/modes.js';
const seq = (...v) => { let i = 0; return { next: () => v[i++ % v.length] }; };
const F = (slot, o = {}) => ({ slot, id: slot, isBot: false, alive: true, state: 'normal', lives: 1, charKey: ['titan', 'gallo', 'buzo', 'yeti'][slot], effects: new EffectSet(), buffs: { bombs: 0 }, ...o });

test('twist: every mode that is not co-op has at least three cards, and none asks for a button the mode takes away', () => {
  for (const k of MODE_KEYS) {
    if (MODES[k].kind === 'coop') continue;
    const r = makeRules(k, [0, 1, 2, 3].map((i) => F(i, { team: i % 2 })), seq(0.3)), fit = fitting(r); assert.ok(fit.length >= 3, k + ' ' + fit);
    const can = r.mask({ punch: true, bomb: true, grab: true, jump: true });
    if (!can.punch) assert.ok(!fit.includes('showtime') && !fit.includes('swap'), k); if (!can.bomb) assert.ok(!fit.includes('rain') && !fit.includes('bombs'), k);
    const last = fit[0]; for (let i = 0; i < 20; i++) { const d = deal(r, seq(i / 20, 0.7, 0.2), last); assert.equal(new Set(d).size, Math.min(3, fit.length - 1)); assert.ok(!d.includes(last)); }
  }
});
test('twist: the player with the fewest stars picks; nobody does before the first star; ties do not give it twice in a row', () => {
  const f = [F(0, { isBot: true }), F(1), F(2), F(3)], w = (a) => new Map(f.map((x, i) => [x, a[i]]));
  assert.equal(picker(f, w([0, 0, 0, 0])), null); assert.equal(picker(f, w([1, 2, 0, 1])), f[2]);
  assert.equal(picker(f, w([0, 0, 0, 1])), f[1]); assert.equal(picker(f, w([0, 0, 0, 1]), 1), f[2]); assert.equal(picker(f, w([0, 1, 1, 1]), 0), f[0]);
});
test('twist: a held button picks nothing, moving and pressing does, the clock picks for you, a bot is quick', () => {
  const run = (p, s, i) => { for (let t = 0; t < s; t += 1 / 60) { const r = p.step(1 / 60, i); if (r) return r; } return null; };
  const p = new Pick(F(0), ['moon', 'tiny', 'turbo'], seq(0)); run(p, 1, { punch: true }); assert.equal(p.done, null);
  run(p, 0.1, {}); run(p, 0.3, { mx: 1 }); assert.equal(p.i, 2); run(p, 0.05, {}); run(p, 0.05, { punch: true }); assert.equal(p.done, 'turbo'); assert.equal(run(p, 2, {}), 'turbo');
  const q = new Pick(F(0), ['moon', 'tiny', 'turbo'], seq(0)); assert.ok(run(q, TWIST.time + TWIST.show + 0.2, {}));
  const b = new Pick(F(0), ['moon', 'tiny', 'turbo'], seq(0.9), true); assert.equal(run(b, TWIST.botTime + TWIST.show + 0.2, {}), 'turbo');
});
test('twist: the rule is the same for everybody and goes away with the round', () => {
  const f = [F(0), F(1), F(2, { alive: false }), F(3, { enemy: true })]; applyTwist('moon', {}, f, 1 / 120, {});
  assert.equal(f[0].effects.mod('grav'), TWISTS.moon.mods.grav); assert.equal(f[1].effects.mod('grav'), TWISTS.moon.mods.grav); assert.equal(f[2].effects.mod('grav'), 1); assert.equal(f[3].effects.mod('grav'), 1);
  f[0].effects.tick(0.4); assert.equal(f[0].effects.mod('grav'), 1);
  let n = 0; const st = {}; for (let t = 0; t < 20; t += 0.05) applyTwist('rain', st, f, 0.05, { rng: seq(0.5), rain: () => n++ }); assert.ok(n >= 7 && n <= 14, 'bombs ' + n);
  const S = swapMoves([F(0), F(1), F(2), F(3)]); for (const [x, k] of S) assert.notEqual(k, x.charKey);
});
test('hype: first, double, triple, revenge, crown and its fall, own goal', () => {
  const H = new Hype(), a = { slot: 0, hp: 900 }, b = { slot: 1, hp: 900 };
  assert.equal(H.ko({ slot: 1 }, a, 1).head.key, 'first'); assert.equal(H.ko({ slot: 2 }, a, 3).head.key, 'double');
  const t = H.ko({ slot: 3 }, a, 5); assert.equal(t.head.key, 'triple'); assert.equal(t.crowned, true); assert.equal(H.crown, 0);
  const r = H.ko({ slot: 0 }, b, 30); assert.equal(r.head.key, 'crownfall'); assert.equal(r.crownFell, true); assert.equal(H.crown, null);
  assert.equal(H.ko({ slot: 1 }, a, 60).head.key, 'revenge'); assert.equal(H.ko({ slot: 2 }, null, 80, { self: true }).head.key, 'oops'); assert.equal(H.ko({ slot: 2 }, null, 90).head, null);
  assert.equal(H.ko({ slot: 3 }, { slot: 1, hp: HYPE.clutch - 1 }, 120).head.key, 'clutch'); assert.equal(H.ko({ slot: 3 }, { slot: 2, hp: 0, ghost: true }, 150).head.key, 'beyond');
});
test('awards: everybody gets exactly one, all different, and the numbers decide', () => {
  const A = awards([{ kos: 9, falls: 0, damage: 4000, taken: 500 }, { kos: 1, falls: 7, damage: 900, taken: 900 }, { kos: 0, falls: 2, damage: 100, taken: 3500 }, { kos: 1, falls: 1, damage: 400, taken: 400, taunts: 8 }]);
  assert.deepEqual(A.map((x) => x.title), ['WRECKING BALL', "GRAVITY'S BEST FRIEND", 'PUNCHBAG', 'SHOW-OFF']);
  const Z = awards([{}, {}, {}, {}]); assert.equal(new Set(Z.map((x) => x.title)).size, 4);
});
test('ghosts: only who is really out haunts, never in co-op; the replay is slowest at the blow', () => {
  const r = (coop, can) => ({ coop, canRespawn: () => can });
  assert.equal(isOut(F(0, { state: 'dead', lives: 0 }), r(false, true)), true); assert.equal(isOut(F(0, { state: 'dead', lives: 1 }), r(false, true)), false); assert.equal(isOut(F(0, { state: 'dead', lives: 1 }), r(false, false)), true);
  assert.equal(isOut(F(0, { state: 'dead', lives: 0 }), r(true, true)), false); assert.equal(isOut(F(0), r(false, false)), false);
  assert.ok(speedAt(0) < speedAt(-1) && speedAt(0) < speedAt(0.5));
});
test('bots on a bridge walk along the planks, both ways, and come back to the middle', async () => {
  const { ArenaShape } = await import('../src/game/arenaShape.js'); const S = new ArenaShape({ island: { a: 7, b: 5.6, n: 2.4 }, islets: [{ c: [13.6, 0.6], a: 3.2, b: 2.8, n: 2.4 }], bridges: [{ from: [6.8, 0.6], to: [10.4, 0.6], hw: 0.75 }] });
  const a = S.onPlanks(8.7, 0.6, 1, 0.3); assert.ok(a.x > 0.9 && Math.abs(a.z) < 0.05); const b = S.onPlanks(8.7, 1.1, -1, 0); assert.ok(b.x < -0.5 && b.z < -0.3); assert.equal(S.onPlanks(3, 0, 1, 0), null); assert.equal(S.onPlanks(13.6, 0.6, 1, 0), null);
});
test('freeze tag: falling off is not being caught, a thawed runner has 1.5 s, IT counts to three first', () => {
  const at = [[0, 0], [9, 0], [0, 9]], f = [0, 1, 2].map((i) => F(i, { buffs: { frozen: 0 }, center: () => ({ x: at[i][0], y: 0.7, z: at[i][1] }), freeze(t) { this.buffs.frozen = t; } })), r = makeRules('freezetag', f, seq(0));
  r.setup({ layout: {}, mark() {} }); assert.equal(r.it, f[0]); r.step(0.1, {}); assert.ok(f[0].effects.mod('move') < 0.5);
  for (let i = 0; i < 31; i++) r.step(0.1, {}); f[0].effects.tick(1); r.step(0.01, {}); assert.ok(f[0].effects.mod('move') > 0.9);
  at[1] = [0.5, 0]; r.step(0.01, {}); assert.ok(r.frozen.has(f[1])); f[2].alive = false; assert.equal(r.step(0.01, {}), undefined);
  f[2].alive = true; at[0] = [-5, 0]; at[2] = [0.9, 0]; r.step(0.01, {}); assert.ok(!r.frozen.has(f[1]));
  at[0] = [0.4, 0]; at[2] = [9, 9]; r.step(0.01, {}); assert.ok(!r.frozen.has(f[1])); for (let i = 0; i < 16; i++) r.step(0.1, {}); assert.ok(r.frozen.has(f[1]));
});
test('paint: a bomb and a knock-out both splash the colour of whoever did it, squares are never counted twice', () => {
  const f = [0, 1].map((i) => F(i, { state: 'ko', center: () => ({ x: 0, y: 0.7, z: 0 }), color: {}, lastPos: { x: 1, y: 0, z: 0 } })), r = makeRules('paint', f, seq(0));
  r.setup({ layout: {}, inside: () => true }); r.onExplode({ x: 0, y: 0, z: 0 }, f[0]); const a = r.score.get(f[0]); assert.ok(a > 12); r.onDied(f[0], f[1]);
  const b = r.score.get(f[1]); assert.ok(b > 6); assert.equal(r.score.get(f[0]) + b, r.cells.size); r.onExplode({ x: 0, y: 0, z: 0 }, null); assert.equal(r.score.get(f[0]) + r.score.get(f[1]), r.cells.size);
});
