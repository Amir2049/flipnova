import test from 'node:test'; import assert from 'node:assert/strict';
import { CLIMB, REACH, Ride, Reach } from '../src/game/climb.js';
const DT = 1 / 120; const run = (q, s, inp = () => ({})) => { const ev = []; for (let t = 0; t < s - 1e-9; t += DT) { const e = q.step(DT, inp(t)); if (e) ev.push([e, +(t + DT).toFixed(2)]); if (e === 'hop' || e === 'slip') break; } return ev; };

test('left alone he reaches the top, once, and his arms give out in the end', () => {
  const q = new Ride(), ev = run(q, 9); assert.deepEqual(ev.map((e) => e[0]), ['top', 'slip']);
  assert.ok(Math.abs(ev[0][1] - 0.12 - CLIMB.up) < 0.05); assert.ok(Math.abs(ev[1][1] - CLIMB.hold) < 0.05);
});
test('a swinging arm does not climb, and punching tires', () => {
  const a = new Ride(), ev = run(a, 9, () => ({ punch: true })), hits = ev.filter((e) => e[0] === 'hit').length;
  assert.ok(!a.top && hits >= 4 && hits <= 7, `${hits} blows from below`); assert.ok(ev.at(-1)[1] < CLIMB.hold - 1);
});
test('climbing first pays: more clay from the top than from below in the same ride', () => {
  const clay = (wait) => { const q = new Ride(); let n = 0; for (let t = 0; t < 9; t += DT) { const e = q.step(DT, { punch: !wait || q.top }); if (e === 'hit') n += q.top ? 2 : 1; if (e === 'slip') break; } return n; };
  assert.ok(clay(true) > clay(false), `${clay(true)} against ${clay(false)}`);
});
test('JUMP leaves at once, but not in the first moment', () => { const q = new Ride(); assert.equal(q.step(DT, { hop: true }), null); run(q, 0.2); assert.equal(q.step(DT, { hop: true }), 'hop'); });
test('a landing shakes him down the back and can throw him off', () => { const q = new Ride(); run(q, 0.8); const u = q.u; assert.equal(q.shake(CLIMB.stomp), false); assert.ok(q.u < u); q.shake(CLIMB.stomp); assert.equal(q.shake(CLIMB.stomp), true); });
test('the hand shows itself before it closes, holds, throws, and then waits', () => {
  const H = new Reach(); assert.equal(H.start(), true); assert.equal(H.start(), false); let t = 0, ev = null; while (!ev && t < 2) { ev = H.step(DT); t += DT; }
  assert.equal(ev, 'take'); assert.ok(t >= REACH.wind - 1e-6 && REACH.wind >= 0.3); H.got({}); ev = null; t = 0; while (!ev && t < 2) { ev = H.step(DT); t += DT; } assert.equal(ev, 'throw'); assert.ok(Math.abs(t - REACH.hold) < 0.03);
  H.end(); assert.equal(H.start(), false); for (let i = 0; i < REACH.cd / DT + 2; i++) H.step(DT); assert.equal(H.start(), true);
});
test('an empty hand is free again sooner than one that threw', () => { const H = new Reach(); H.start(); while (H.step(DT) !== 'take'); H.got(null); assert.equal(H.phase, null); assert.equal(H.cd, REACH.miss); assert.ok(REACH.miss < REACH.cd); });
