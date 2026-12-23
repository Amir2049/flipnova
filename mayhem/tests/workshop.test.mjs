import test from 'node:test';
import assert from 'node:assert/strict';
import { Workshop, botLook, START } from '../src/game/workshop.js';
import { mixOf, mixKey } from '../src/game/mix.js';
import { CHARACTERS } from '../src/game/cast.js';
import { BOSSES } from '../src/game/road.js';
const mem = (o = {}) => ({ o, getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = v; } });
const album = { palsOf: (c) => (c === 'titan' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]) }, road = (won = []) => ({ medal: (i) => (won.includes(BOSSES[i]?.char) ? 1 : 0) });

test('five are open at the start, a beaten giant leaves his parts', () => {
  const A = new Workshop(album, road(), mem()), B = new Workshop(album, road(['yeti']), mem()); assert.deepEqual(A.parts.sort(), [...START].sort()); assert.ok(!A.open('yeti') && B.open('yeti') && !B.open('gallo'));
  const M = A.take(0); assert.equal(A.change(M, 'h', { char: 'yeti' }), null); assert.equal(B.change(M, 'h', { char: 'yeti' }).h, 'yeti');
});
test('what is built is kept, three at most, and a broken save falls back to the copy', () => {
  const S = mem(), W = new Workshop(album, road(), S); let M = W.take(0); M = W.change(M, 'a', { char: 'pulpo' }); W.put(M); M = W.change(M, 'a', { pal: 2 }); W.put(M); W.take(1); const again = new Workshop(album, road(), S); assert.deepEqual(again.mine, W.mine); assert.equal(again.mine.length, 2); assert.equal(mixOf(again.mine[0]).a, 'pulpo'); assert.equal(mixOf(again.mine[0]).p[2], 2);
  S.o['mayhem.workshop'] = '{"v":1,"keys":['; assert.equal(new Workshop(album, road(), S).mine.length, 1); S.o['mayhem.workshop'] = JSON.stringify({ v: 1, at: 99, keys: ['mix:nobody.titan.titan.titan:0000', 7, null, mixKey(M)] }); const C = new Workshop(album, road(), S); assert.deepEqual(C.mine, []); assert.equal(C.d.at, 0);
});
test('gold clay only on the part whose fighter earned it', () => {
  const W = new Workshop(album, road(), mem()); let M = { h: 'titan', b: 'croco', a: 'titan', l: 'pulpo', p: [0, 0, 0, 0] }; assert.equal(W.change(M, 'b', { pal: 4 }), null); M = W.change(M, 'h', { pal: 4 }); assert.equal(M.p[0], 4); assert.equal(W.change(M, 'h', { char: 'croco' }).p[0], 0);
});
test('bots: anybody at all, the same ones from the same dice, nobody twice among the thirteen', () => {
  let s = 1; const dice = () => ((s = (s * 48271) % 2147483647) / 2147483647), run = () => { s = 77; const T = []; for (let i = 0; i < 12; i++) T.push(botLook(dice, T).char); return T; }, L = run(); assert.deepEqual(L, run());
  for (const c of L) assert.ok(CHARACTERS[c] || mixOf(c), c); const plain = L.filter((c) => CHARACTERS[c]); assert.equal(new Set(plain).size, plain.length); assert.ok(plain.length < L.length, 'some of them are mixes');
});
