import test from 'node:test';
import assert from 'node:assert/strict';
import { punchPower, punchHit } from '../src/game/fighter.js';

test('punch_power: 0.7 at the press, 1.0 at 100 ms, 0 after 200 ms (spaz_node.cc)', () => {
  assert.ok(Math.abs(punchPower(0) - 0.7) < 1e-4);
  assert.ok(Math.abs(punchPower(100) - 1.0) < 1e-3);
  assert.equal(punchPower(200), 0);
});

test('standing punch, no spin: (1.2 x 0.2 x 1.2 x 110) x 5 x 0.22 HP, no knockout', () => {
  const h = punchHit({ power: 1, angular: 0, linear: 0 });
  assert.ok(Math.abs(h.total - 1.2 * 0.2 * 1.2 * 110) < 1e-9);
  assert.ok(Math.abs(h.hp - h.total * 1.1) < 1e-9);
  assert.equal(h.koTime, 0);
});

test('running punch: linear momentum x punch_power x 40 dominates and knocks out (max 26 x 40 ms)', () => {
  const h = punchHit({ power: 1, angular: 0, linear: 10 });
  assert.ok(h.hp > 500, 'hp ' + h.hp);
  assert.ok(h.koTime > 0 && h.koTime <= 26 * 0.04 + 1e-9, 'ko ' + h.koTime);
});
