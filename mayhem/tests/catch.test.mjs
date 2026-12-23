import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { CATCH, Hands, catches } from '../src/game/catch.js';
const man = (x, z, yaw, o = {}) => ({ hands: new Hands(), state: 'normal', stun: 0, yaw, sig: { phase: null }, center: (v) => v.set(x, 0, z), ...o });
test('a grab just before the blow catches it, one long before does not', () => {
  const o = man(0, 0, 0), a = man(0, 1, Math.PI); o.hands.press(5); assert.ok(catches(o, a, 5.1)); assert.ok(catches(o, a, 5 + CATCH.window - 0.01)); assert.ok(!catches(o, a, 5 + CATCH.window + 0.02)); assert.ok(!catches(o, a, 4.9));
});
test('mashing the button catches nothing after the first press', () => {
  const h = new Hands(); let open = 0; for (let t = 0; t < 3; t += 0.15) { h.press(t + 10); if (h.open(t + 10.05)) open++; } assert.ok(open <= 2, `${open} presses of 20 counted`); assert.ok(h.press(14)); assert.ok(h.open(14.1));
});
test('not from behind, not dazed, not with full hands, never a colossus', () => {
  const a = man(0, 1, Math.PI); for (const [bad, o] of [['behind', man(0, 0, Math.PI)], ['stun', man(0, 0, 0, { stun: 0.2 })], ['hands', man(0, 0, 0, { holding: {} })], ['down', man(0, 0, 0, { state: 'ko' })], ['big', man(0, 0, 0, { colossus: true })]]) { o.hands.press(1); assert.ok(!catches(o, a, 1.1), bad); }
  const o = man(0, 0, 0); o.hands.press(1); assert.ok(!catches(o, { ...a, colossus: true }, 1.1)); assert.ok(!catches({ ...o, team: 1 }, { ...a, team: 1 }, 1.1)); assert.ok(catches(o, a, 1.1));
});
