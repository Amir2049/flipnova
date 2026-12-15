import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTurnState, turnStep, INERTIA } from '../src/game/spazTurn.js';

const inp = (o) => ({ mx: 0, mz: 0, run: 0, holding: false, footing: true, knockout: false, recentThrow: false, speed: 0, ...o });
const deg = (r) => (r * 180) / Math.PI;

test('inertias come from the Ballistica mass shapes', () => {
  assert.ok(Math.abs(INERTIA.torso - 0.4 * (5 * 3.65 * (4 / 3) * Math.PI * 0.008) * 0.04) < 1e-9);
});

test('walking: the stand joint turns the torso to the stick within ~0.1 s and settles there', () => {
  const s = newTurnState(0); s.balance = 255;
  for (let i = 0; i < 12; i++) turnStep(s, inp({ mx: 1 }));
  assert.ok(Math.abs(deg(s.torso) - 90) < 5, deg(s.torso));
  for (let i = 0; i < 100; i++) turnStep(s, inp({ mx: 1 }));
  assert.ok(Math.abs(deg(s.torso) - 90) < 0.5);
  assert.ok(Math.abs(s.wT) < 0.05);
});

test('running fast: a reversed stick is filtered, so the run bends round instead of flipping', () => {
  const s = newTurnState(0); s.balance = 255; s.runGas = 1; s.nz = 1;
  for (let i = 0; i < 12; i++) turnStep(s, inp({ mz: -1, run: 1, speed: 6 }));
  assert.ok(Math.abs(deg(s.torso)) < 10, deg(s.torso));        // ~0.1 s in: still facing the old way
  for (let i = 0; i < 200; i++) turnStep(s, inp({ mz: -1, run: 1, speed: 6 }));
  assert.ok(Math.abs(Math.abs(deg(s.torso)) - 180) < 10, deg(s.torso));
});

test('stick released: the stand body keeps the torso where it points (no drift)', () => {
  const s = newTurnState(0.7); s.balance = 255;
  for (let i = 0; i < 300; i++) turnStep(s, inp({}));
  assert.ok(Math.abs(s.torso - 0.7) < 1e-3);
});

test('no balance (just landed / knocked out): no turning torque', () => {
  const s = newTurnState(0); s.balance = 0;
  turnStep(s, inp({ mx: 1, footing: false }));
  assert.equal(s.torso, 0);
});
