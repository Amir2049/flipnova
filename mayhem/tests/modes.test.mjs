// Game modes (src/game/modes.js) against the Ballistica rules they port.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ModeRules, DM, KOTH, METEOR } from '../src/game/modes.js';

const mk = (n) => Array.from({ length: n }, (_, i) => ({ name: 'F' + i, alive: true, state: 'normal', lives: 99, hp: 1000 }));
const seq = (...v) => { let i = 0; return { next: () => v[i++ % v.length] }; };

test('deathmatch: 5 kills to win in free-for-all, a kill scores 1, killing yourself costs 1 but never below 0', () => {
  const F = mk(4), r = new ModeRules('deathmatch', F);
  assert.equal(r.toWin, DM.killsPerPlayer);
  assert.equal(r.respawnTime, 3.0);
  r.onDied(F[1], F[0]); r.onDied(F[2], F[0]);
  assert.equal(r.score.get(F[0]), 2);
  r.onDied(F[3], F[3]); assert.equal(r.score.get(F[3]), 0);
  r.onDied(F[0], F[0]); assert.equal(r.score.get(F[0]), 1);
  r.onDied(F[0], null); assert.equal(r.score.get(F[0]), 1);   // no killer: no change
  assert.equal(r.step(0.01, { timeUp: false }), undefined);
  for (let i = 0; i < 4; i++) r.onDied(F[1], F[0]);
  assert.equal(r.step(0.01, { timeUp: false }).winner, F[0]);
});

test('deathmatch: time up, the top score wins and a tie at the top is a draw', () => {
  const F = mk(3), r = new ModeRules('deathmatch', F);
  r.onDied(F[1], F[0]);
  assert.equal(r.step(0.01, { timeUp: true }).winner, F[0]);
  r.onDied(F[0], F[1]);
  assert.equal(r.step(0.01, { timeUp: true }).winner, null);
});

test('king of the hill: only a lone holder counts down, once a second; contested stops the clock', () => {
  const F = mk(3), r = new ModeRules('koth', F);
  let inside = new Set([F[0]]);
  const ctx = { inHill: (f) => inside.has(f), timeUp: false };
  for (let i = 0; i < 121; i++) r.step(1 / 120, ctx);   // just over 1 s
  assert.equal(r.remaining.get(F[0]), KOTH.hold - 1);
  inside = new Set([F[0], F[1]]);
  for (let i = 0; i < 240; i++) r.step(1 / 120, ctx);
  assert.equal(r.remaining.get(F[0]), KOTH.hold - 1);
  assert.equal(r.flagState, 'contested');
  F[1].state = 'ko';   // knocked out on the hill: does not hold it
  for (let i = 0; i < 120; i++) r.step(1 / 120, ctx);
  assert.equal(r.remaining.get(F[0]), KOTH.hold - 2);
  let res;
  for (let i = 0; i < 120 * 40 && !res; i++) res = r.step(1 / 120, ctx);
  assert.equal(res.winner, F[0]);
  assert.equal(r.remaining.get(F[0]), 0);
});

test('meteor shower: no punch, bomb or grab; the drop interval shrinks by 0.9 every 5 s with 3+ players', () => {
  const F = mk(4).map((f) => ({ ...f, lives: 1 })), r = new ModeRules('meteor', F, seq(0.5));
  assert.deepEqual(r.mask({ punch: true, bomb: true, grab: true, jump: true }), { punch: false, bomb: false, grab: false, jump: true });
  assert.equal(r.powerups, false);
  let drops = 0;
  const ctx = { dropBomb: () => drops++, timeUp: false };
  for (let i = 0; i < 120 * 10; i++) r.step(1 / 120, ctx);
  assert.ok(Math.abs(r.meteorTime - METEOR.start * 0.81) < 1e-9, String(r.meteorTime));
  assert.ok(drops >= 3 && drops <= 12, String(drops));   // first cluster at 3 s, then every ~2.2 s, 1-2 bombs each
});

test('meteor shower: ends when one is left; survivors score +50', () => {
  const F = mk(3).map((f) => ({ ...f, lives: 1 })), r = new ModeRules('meteor', F, seq(0.1));
  const ctx = { dropBomb: () => {}, timeUp: false };
  for (let i = 0; i < 240; i++) r.step(1 / 120, ctx);
  F[1].alive = false; F[1].lives = 0; r.onDied(F[1]);
  F[2].alive = false; F[2].lives = 0; r.onDied(F[2]);
  const res = r.step(1 / 120, ctx);
  assert.equal(res.winner, F[0]);
  assert.ok(r.score.get(F[0]) > 50);
});

test('elimination keeps the old rule', () => {
  const F = mk(2).map((f) => ({ ...f, lives: 2 })), r = new ModeRules('elimination', F);
  assert.equal(r.lives, null);
  assert.equal(r.step(0.01, { timeUp: false }), undefined);
  F[1].alive = false; F[1].lives = 0;
  assert.equal(r.step(0.01, { timeUp: false }).winner, F[0]);
});
