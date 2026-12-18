import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickGift, applyGift, KILN_GIFTS } from '../src/game/kiln.js';
import { EffectSet } from '../src/game/effects.js';

const rng = (vals) => { let i = 0; return { next: () => vals[i++ % vals.length] }; };
const fighter = (name, x, team) => ({ name, alive: true, team, effects: new EffectSet(), center: () => ({ x, y: 1, z: 0 }) });

test('gift picks follow the weights', () => {
  const total = KILN_GIFTS.reduce((s, g) => s + g[1], 0);
  assert.equal(pickGift(rng([0])), 'giant');
  assert.equal(pickGift(rng([0.999])), 'trap');
  const seen = new Set(); for (let i = 0; i < total; i++) seen.add(pickGift(rng([(i + 0.5) / total]))); assert.equal(seen.size, KILN_GIFTS.length);
});
test('giant, rocket, shrink and mud act through effect channels', () => {
  const a = fighter('a', 0), b = fighter('b', 2), c = fighter('c', 9), all = [a, b, c];
  applyGift('giant', a, all); assert.equal(a.effects.mod('size'), 1.4); assert.equal(a.effects.mod('knock'), 0.5);
  applyGift('rocket', a, all); assert.ok(a.effects.mod('move') > 1.2);
  const hit = applyGift('shrink', a, all); assert.deepEqual(hit, [b]); assert.equal(b.effects.mod('knock'), 2); assert.equal(c.effects.mod('size'), 1);
  const mud = applyGift('mud', a, all); assert.equal(mud.length, 2); assert.ok(c.effects.flag('noRun'));
});
test('mud spares teammates', () => {
  const a = fighter('a', 0, 0), b = fighter('b', 2, 0), c = fighter('c', 4, 1);
  assert.deepEqual(applyGift('mud', a, [a, b, c]), [c]);
});
