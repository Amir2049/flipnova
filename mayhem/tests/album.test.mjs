import test from 'node:test';
import assert from 'node:assert/strict';
import { Album, FEATS, goalsOf } from '../src/game/album.js';
import { CHARACTERS } from '../src/game/assets.js';
const box = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
test('every fighter has a feat, and no two are the same', () => { assert.deepEqual(Object.keys(FEATS).sort(), Object.keys(CHARACTERS).sort()); assert.equal(new Set(Object.values(FEATS).map((f) => f.line)).size, 13); });
test('three stars make gold, each star is told once', () => {
  const A = new Album(box()); A.round('titan', { kos: 6, throws: 12 }, true); assert.equal(A.stars('titan'), 0); assert.equal(A.pals('titan'), 4); A.win('titan'); A.round('titan', { kos: 5, throws: 9 }, false);
  assert.equal(A.stars('titan'), 3); assert.ok(A.gold('titan')); assert.equal(A.pals('titan'), 5); assert.deepEqual(A.news.map((x) => [x.i, x.gold]), [[0, false], [1, false], [2, true]]); A.win('titan'); assert.equal(A.news.length, 3); assert.equal(A.total, 3);
});
test('it survives a reload, and a broken save falls back to the one before', () => {
  const S = box(), A = new Album(S); A.win('yeti'); A.match(); A.train(); assert.equal(new Album(S).stars('yeti'), 1); assert.ok(new Album(S).d.trained); S.setItem('mayhem.album', '{"v":1,"f":{"ye'); assert.equal(new Album(S).stars('yeti'), 1);
});
test('nonsense in the save is ignored', () => { const A = new Album(box({ 'mayhem.album': JSON.stringify({ v: 1, f: { titan: { kos: 'many', wins: -4, throws: 1e99 }, nobody: { kos: 5 } }, played: 'x' }) })); assert.equal(A.stars('titan'), 1); assert.equal(A.d.played, 0); assert.equal(A.d.f.nobody, undefined); });
test('no storage at all: the game goes on', () => { const A = new Album({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }); A.win('gallo'); assert.equal(A.stars('gallo'), 1); assert.equal(A.kept, false); });
test('progress never shows more than was asked', () => { const A = new Album(box()); A.round('gallo', { punches: 900 }, false); assert.deepEqual({ v: A.progress('gallo', 2).v, done: A.progress('gallo', 2).done }, { v: 150, done: true }); assert.equal(goalsOf('gallo').length, 3); });
test('one win counts once, and so does one knock-out', () => { const A = new Album(box()); A.round('buzo', { kos: 3 }, true); A.win('buzo'); assert.deepEqual(A.d.f.buzo, { wins: 1, rounds: 1, kos: 3 }); });
test('six colours: gold and midnight open by themselves, and turning skips the locked ones', () => {
  const A = new Album(box()); assert.deepEqual(A.palsOf('titan'), [0, 1, 2, 3]); assert.equal(A.turn('titan', 3, 1), 0); assert.equal(A.turn('titan', 0, -1), 3); assert.equal(A.turn('titan', 5), 0, 'a colour he does not own');
  A.road = { night: (c) => c === 'titan' }; assert.deepEqual(A.palsOf('titan'), [0, 1, 2, 3, 5]); assert.equal(A.turn('titan', 3, 1), 5); assert.equal(A.turn('titan', 5, 1), 0); assert.equal(A.turn('titan', 5), 5); assert.deepEqual(A.palsOf('gallo'), [0, 1, 2, 3]);
});
