import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG, angleDiff, clamp } from '../src/core/rng.js';

test('RNG is deterministic per seed (MIZAN replays depend on it)', () => {
  const a = new RNG(1234), b = new RNG(1234), c = new RNG(99);
  const sa = Array.from({ length: 50 }, () => a.next()), sb = Array.from({ length: 50 }, () => b.next());
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, Array.from({ length: 50 }, () => c.next()));
  for (const v of sa) assert.ok(v >= 0 && v < 1);
});

test('angleDiff wraps to [-pi, pi]', () => {
  assert.ok(Math.abs(angleDiff(3, -3) - (2 * Math.PI - 6)) < 1e-9);
  assert.ok(Math.abs(angleDiff(0.1, 0.3) - 0.2) < 1e-9);
  assert.equal(clamp(5, 0, 1), 1);
});
