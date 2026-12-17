import test from 'node:test';
import assert from 'node:assert/strict';
import { TraitLogic, THEFT, TRAITS, comboName } from '../src/game/traits.js';
import { EffectSet } from '../src/game/effects.js';

const setup = () => { const L = new TraitLogic(), a = { n: 'A' }, b = { n: 'B' }, c = { n: 'C' }; L.register(a, 'rubber'); L.register(b, 'heavy'); L.register(c, 'heavy'); return { L, a, b, c }; };
const ripe = (L) => L.step(THEFT.pickDelay + 0.01);

test('a thrown wrestler drops their trait, once', () => {
  const { L, a } = setup();
  assert.ok(L.drop(a, { x: 0, y: 1, z: 0 }));
  assert.deepEqual(L.traitsOf(a), []);
  assert.equal(L.drop(a, { x: 0, y: 1, z: 0 }), null, 'nothing left to drop');
  assert.equal(L.blobs.length, 1);
});

test('nobody can pick a blob up during the pop-out delay', () => {
  const { L, a, b } = setup();
  const bl = L.drop(a, { x: 0, y: 1, z: 0 });
  assert.equal(L.touch(b, bl).result, null);
});

test('the owner takes it back; a thief steals it and holds two traits', () => {
  let { L, a, b } = setup();
  let bl = L.drop(a, { x: 0, y: 1, z: 0 }); ripe(L);
  assert.equal(L.touch(a, bl).result, 'reclaim');
  assert.deepEqual(L.traitsOf(a), ['rubber']);
  ({ L, a, b } = setup());
  bl = L.drop(a, { x: 0, y: 1, z: 0 }); ripe(L);
  assert.equal(L.touch(b, bl).result, 'steal');
  assert.deepEqual(L.traitsOf(b), ['heavy', 'rubber']);
  assert.deepEqual(L.traitsOf(a), []);
});

test('you cannot take a trait you already have', () => {
  const { L, b, c } = setup();
  const bl = L.drop(b, { x: 0, y: 1, z: 0 }); ripe(L);
  assert.equal(L.touch(c, bl).result, null, 'C is already heavy');
  assert.equal(L.blobs.length, 1, 'blob stays for its owner');
});

test('a stolen trait goes home after its time, and an untouched blob seeps home', () => {
  let { L, a, b } = setup();
  const bl = L.drop(a, { x: 0, y: 1, z: 0 }); ripe(L); L.touch(b, bl);
  const ev = L.step(THEFT.stealDur);
  assert.ok(ev.some((e) => e.type === 'timeout' && e.thief === b && e.owner === a));
  assert.deepEqual(L.traitsOf(a), ['rubber']); assert.deepEqual(L.traitsOf(b), ['heavy']);
  ({ L, a } = setup());
  L.drop(a, { x: 0, y: 1, z: 0 });
  assert.ok(L.step(THEFT.blobLife + 0.01).some((e) => e.type === 'expire'));
  assert.deepEqual(L.traitsOf(a), ['rubber']);
});

test('one stolen trait at a time: a new steal sends the old one home', () => {
  const L = new TraitLogic(), a = {}, b = {}, t = {};
  L.register(a, 'rubber'); L.register(b, 'heavy'); L.register(t, 'mystery');
  TRAITS.mystery = { mods: {} };
  const b1 = L.drop(a, { x: 0, y: 0, z: 0 }), b2 = L.drop(b, { x: 0, y: 0, z: 0 }); ripe(L);
  L.touch(t, b1);
  const r = L.touch(t, b2);
  assert.equal(r.result, 'steal'); assert.equal(r.back, a);
  assert.deepEqual(L.traitsOf(t), ['mystery', 'heavy']);
  assert.deepEqual(L.traitsOf(a), ['rubber']);
  delete TRAITS.mystery;
});

test('traits compose by channel: RUBBER + HEAVY multiply, no pair-specific code', () => {
  const e = new EffectSet();
  e.add('trait', { dur: 1, mods: TRAITS.heavy.mods }); e.add('stolen', { dur: 1, mods: TRAITS.rubber.mods });
  assert.ok(Math.abs(e.mod('spring') - 1.3 * 0.85) < 1e-9);
  assert.equal(e.mod('slamPush'), 1.5);
  assert.ok(e.flag('slamBounce'));
  assert.ok(comboName('rubber', 'heavy').startsWith('BOUNCE QUAKE'));
});
