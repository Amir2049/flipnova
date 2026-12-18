import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BalloonBrawl, GemRush } from '../src/game/modesClay.js';
import { EffectSet } from '../src/game/effects.js';

const rng = () => { let s = 1; return { next: () => ((s = (s * 16807) % 2147483647) / 2147483647) }; };
const mk = (name, x) => { const f = { name, alive: true, state: 'normal', effects: new EffectSet(), pos: { x, y: 1, z: 0 }, center() { return this.pos; }, eliminate() { this.alive = false; } }; return f; };
const env = { layout: {}, inside: (x, z) => Math.hypot(x, z) < 8, center: () => ({ x: 0, y: 0, z: 0 }), balloons() {}, popBalloon() {}, gems() {}, gemCollect() {} };

test('balloon brawl: hits pop balloons, third pop grounds you, last flying wins', () => {
  const a = mk('a', 0), b = mk('b', 3), R = new BalloonBrawl('balloons', [a, b], rng()); R.setup(env);
  R.onHit(b, a, 50, 'punch'); assert.equal(R.n.get(b), 2); assert.equal(R.score.get(a), 1);
  R.onHit(b, a, 50, 'punch'); assert.equal(R.n.get(b), 2, 'popping has a 0.8 s cooldown');
  R.step(0.9, {}); R.onHit(b, a, 50, 'punch'); R.step(0.9, {}); R.onHit(b, a, 50, 'punch');
  assert.equal(R.n.get(b), 0); assert.equal(b.alive, false); assert.equal(R.canRespawn(b), false);
  assert.equal(R.step(0.1, {}).winner, a);
});
test('balloon brawl: the fighter with fewest balloons gets the underdog boost', () => {
  const a = mk('a', 0), b = mk('b', 3), c = mk('c', 5), R = new BalloonBrawl('balloons', [a, b, c], rng()); R.setup(env);
  R.onHit(b, a, 50, 'punch'); R.step(0.1, {});
  assert.ok(b.effects.mod('move') > 1); assert.equal(a.effects.mod('move'), 1);
});
test('gem rush: the geyser spits gems that land, get taken, and spill out of a hit fighter', () => {
  const a = mk('a', 0), b = mk('b', 20), R = new GemRush('gemrush', [a, b], rng()); R.setup(env);
  for (let i = 0; i < 600; i++) { R.step(1 / 60, {}); const g = R.gems.find((x) => x.rest); if (g) a.pos = { x: g.x, y: 1, z: g.z }; }
  assert.ok(R.score.get(a) >= 4, 'a collects gems: ' + R.score.get(a));
  const had = R.score.get(a), n = R.gems.length;
  R.onHit(a, b, 40, 'punch');
  assert.equal(R.score.get(a), had - Math.floor(had / 2)); assert.ok(R.gems.length > n);
});
test('gem rush: gold rush in the last 15 s doubles the value', () => {
  const a = mk('a', 30), R = new GemRush('gemrush', [a], rng()); R.setup(env);
  R.step(46, {}); assert.equal(R.gold, true);
  R.step(0.6, {}); assert.equal(R.gems.at(-1).val, 2);
});

import { Meltdown, MELT, RollingPin, PIN } from '../src/game/modesClay.js';
const env2 = () => ({ layout: {}, inside: (x, z, m = 0) => Math.abs(x) < 10 - m && Math.abs(z) < 6 - m, extent: () => ({ x0: -10, x1: 10, z0: -6, z1: 6 }),
  killed: [], kill(f) { this.killed.push(f); f.alive = false; }, flat: [], flatten(f) { this.flat.push(f); }, region: () => ({ setColor() {} }) });

test('meltdown: a tile cracks then melts under you, and lava takes you out', () => {
  const a = mk('a', 0), b = mk('b', 5), E = env2(), R = new Meltdown('meltdown', [a, b], rng()); R.setup(E);
  R.step(MELT.grace - 0.01, {}); R.step(0.02, {}); R.step(MELT.crack, {}); assert.equal(R.cells.get('0,0').state, 1);
  a.pos = { x: 3, y: 1, z: 0 }; R.step(MELT.melt, {}); assert.equal(R.cells.get('0,0').state, 2, 'it keeps melting after you leave');
  a.pos = { x: 0, y: 0.7, z: 0 }; b.pos.y = 0.7; R.step(0.2, {}); assert.ok(!E.killed.includes(a), 'a brief touch only sizzles'); R.step(0.2, {});
  assert.ok(E.killed.includes(a)); assert.ok(E.killed.includes(b), 'standing still melts your own tile too');
});
test('meltdown: a bomb cracks every tile in its blast', () => {
  const a = mk('a', 9), E = env2(), R = new Meltdown('meltdown', [a], rng()); R.setup(E);
  R.step(MELT.grace - 0.01, {}); R.onExplode({ x: 0, y: 0, z: 0 }); R.step(0.05, {});
  assert.ok([...R.cells.values()].filter((c) => c.state === 1).length >= 9);
});
test('rolling pin: the pad launches a pin that flattens grounded rivals but not the baker or a jumper', () => {
  const a = mk('a', -8.4), b = mk('b', 0), c = mk('c', 2), E = env2(), R = new RollingPin('rollingpin', [a, b, c], rng()); R.setup(E);
  a.pos = { x: R.pads[0].x, y: PIN.feet, z: 0 }; b.pos = { x: 0, y: PIN.feet, z: 0 }; c.pos = { x: 2, y: PIN.feet + 1.2, z: 0 };   // c is mid-jump
  for (let i = 0; i < 90; i++) R.step(1 / 30, {});
  assert.ok(E.flat.includes(b)); assert.ok(!E.flat.includes(a)); assert.ok(!E.flat.includes(c)); assert.equal(R.score.get(a), 1);
});
