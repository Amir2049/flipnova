import test from 'node:test';
import assert from 'node:assert/strict';
import { AutoLevel, LEVELS } from '../src/render/levels.js';
/** plays `sec` seconds on a device where level l takes cost(l) seconds a frame */
const play = (A, cost, sec) => { const seen = [A.level]; for (let t = 0; t < sec;) { const dt = cost(A.level); t += dt; const l = A.feed(dt); if (l !== null) seen.push(l); } return seen; };
test('a fast computer stays on the best picture', () => { assert.deepEqual(play(new AutoLevel(0), () => 1 / 60, 120), [0]); });
test('a slow phone goes down until it runs well, and stays there', () => {
  const cost = [0.09, 0.06, 0.035, 0.0166, 0.0166], A = new AutoLevel(1), seen = play(A, (l) => cost[l], 200);
  assert.equal(A.level, 3); assert.ok(seen.length <= 6, 'it does not keep changing its mind: ' + seen);
});
test('a phone that could do better climbs back up', () => { const A = new AutoLevel(3); play(A, (l) => (l >= 1 ? 1 / 60 : 0.04), 200); assert.equal(A.level, 1); });
test('a phone locked at 30 frames to save battery keeps the nice picture', () => { const A = new AutoLevel(2); play(A, () => 1 / 30, 60); assert.equal(A.level, 2); assert.ok(A.done); });
test('a tab that was away does not count as a slow device', () => { const A = new AutoLevel(0); for (let i = 0; i < 400; i++) assert.equal(A.feed(i % 40 ? 1 / 60 : 5), null); assert.equal(A.level, 0); });
test('every level asks for no more than the one above it', () => { for (let i = 1; i < LEVELS.length; i++) for (const k of ['ratio', 'ao', 'msaa', 'shadow']) assert.ok(LEVELS[i][k] <= LEVELS[i - 1][k], LEVELS[i].name + ' ' + k); });
test('a device so slow that every frame takes half a second still goes down', () => { const cost = [0.5, 0.45, 0.35, 0.12, 0.08], A = new AutoLevel(0); play(A, (l) => cost[l], 40); assert.ok(A.level >= 3, 'level ' + A.level); });
test('three slow loads far apart change nothing', () => { const A = new AutoLevel(0); for (let i = 0; i < 600; i++) assert.equal(A.feed(i % 150 ? 1 / 60 : 0.6), null); });
test('a settled phone that grows hot gets the smallest picture', () => { const A = new AutoLevel(1); play(A, () => 1 / 30, 60); assert.ok(A.done && A.half); assert.equal(A.level, 1); play(A, (l) => (l < 4 ? 0.07 : 0.033), 20); assert.equal(A.level, 4); });
test('a phone that holds about thirty with a sharp picture keeps it and shows a steady thirty; one that cannot goes on down', () => {
  const A = new AutoLevel(1, 2); play(A, (l) => [0.05, 0.04, 0.032, 0.025, 0.02][l], 60); assert.equal(A.level, 2); assert.ok(A.half && A.done); const B = new AutoLevel(1, 2); play(B, (l) => [0.09, 0.07, 0.05, 0.03, 0.02][l], 60); assert.equal(B.level, 3); assert.ok(B.half);
});
