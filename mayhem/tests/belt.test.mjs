import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUR, Belt, passBelt, strapOf, TITLE } from '../src/game/belt.js';
import { Workshop, START } from '../src/game/workshop.js';
import { mixOf } from '../src/game/mix.js';
const mem = (o = {}) => ({ o, getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = v; } }), dice = (s = 7) => () => ((s = (s * 48271) % 2147483647) / 2147483647);

test('win it, defend it, lose it, take it back', () => {
  const B = new Belt(mem(), dice()); assert.ok(!B.mine && B.fresh); assert.equal(B.rival.key, 'croco'); const easy = B.level;
  assert.equal(B.finish('me').kind, 'won'); assert.ok(B.mine); assert.equal(B.n, 0); assert.ok(B.level > easy);
  const l0 = B.level; let N = B.finish('me'); assert.equal(N.kind, 'kept'); assert.equal(B.n, 1); assert.ok(B.level > l0); assert.ok(!N.record, 'one defence is no record yet'); assert.ok(B.finish('me').record);
  const r = B.rival; N = B.finish({ name: r.name, key: r.key, pal: r.pal }); assert.equal(N.kind, 'lost'); assert.equal(N.was, 2); assert.ok(!B.mine); assert.equal(B.d.best, 2, 'the record stays'); assert.equal(B.rival.name, r.name, 'he is the one to beat now');
  const l1 = B.level; assert.equal(B.finish({ name: 'BOB', key: 'yeti', pal: 1 }).kind, 'missed'); assert.equal(B.rival.name, 'BOB', 'whoever wins wears it'); assert.ok(B.level <= l1); assert.equal(B.finish('me').kind, 'won');
});
test('the longer you lose the gentler he gets, never below the floor; the longer you hold it the harder', () => {
  const B = new Belt(mem(), dice()); for (let i = 0; i < 9; i++) B.finish({ name: B.rival.name, key: B.rival.key, pal: 0 }); assert.ok(B.level >= 0.3 && B.level < 0.5, String(B.level));
  for (let i = 0; i < 30; i++) B.finish('me'); assert.equal(B.level, 1); assert.ok(B.third <= 0.85); assert.equal(B.d.faces.length, TITLE.plates); assert.equal(strapOf(B.n).name, 'BLACK');
});
test('everybody you beat leaves you his parts, the ones you do not have come first', () => {
  const S = mem(), B = new Belt(S, dice()), W = new Workshop({ palsOf: () => [0] }, { medal: () => 0 }, mem()); W.belt = B; B.open = (c) => W.open(c); assert.equal(W.parts.length, START.length); B.finish('me');
  for (let i = 0; i < 8; i++) { const p = B.prize; assert.ok(p && !W.open(p)); assert.equal(B.finish('me').part, p); assert.ok(W.open(p)); } assert.equal(W.parts.length, 13); assert.equal(B.prize, null); assert.ok(B.finish('me').part === null);
  const again = new Belt(S, dice()); assert.equal(again.n, B.n); assert.ok(again.has('yeti'));
});
test('a link carries a fighter; nonsense and nasty names do not get in', () => {
  const A = new Belt(mem(), dice()); A.finish('me'); A.finish('me'); const M = 'mix:titan.croco.pulpo.robot:0123'; assert.ok(mixOf(M));
  for (const [name, key] of [['Omar', 'yeti'], ['عمرو', M]]) { const c = A.code(name, key, 0); assert.match(c, /^[\w-]+$/); const r = Belt.read(c); assert.equal(r.name, name); assert.equal(r.key, key); assert.equal(r.n, 1); assert.ok(r.friend); }
  const evil = (v) => btoa(JSON.stringify(v)); for (const c of ['', 'x', '%%%', null, 'A'.repeat(900), evil({}), evil(['a', 'constructor', 0, 1]), evil(['a', 'nobody', 0, 1]), evil(['a', 5])]) assert.equal(Belt.read(c), null, String(c)?.slice(0, 20));
  const r = Belt.read(evil(['<img src=x onerror=alert(1)>', 'titan', 99, 1e12])); assert.doesNotMatch(r.name, /[<>=]/); assert.equal(r.pal, 0); assert.ok(r.n <= 999);
});
test('a friend\'s dare: beat him and it counts, lose and he has your belt; saying no costs nothing', () => {
  const B = new Belt(mem(), dice()); B.finish('me'); B.finish('me'); assert.ok(B.accept(new Belt(mem()).code('Mona', 'gallo', 2))); assert.equal(B.rival.name, 'Mona'); B.refuse(); assert.notEqual(B.rival.name, 'Mona'); assert.equal(B.n, 1);
  B.accept(new Belt(mem()).code('Mona', 'gallo', 2)); assert.equal(B.finish('me').kind, 'kept'); assert.equal(B.n, 2); B.accept(new Belt(mem()).code('Mona', 'gallo', 2)); assert.equal(B.finish({ name: 'Mona', key: 'gallo', pal: 2 }).kind, 'lost'); assert.equal(B.rival.name, 'Mona'); assert.ok(B.rival.friend); assert.equal(B.d.dare, null);
});
test('a broken save falls back to the copy, a draw takes nothing from anybody', () => {
  const S = mem(), B = new Belt(S, dice()); B.finish('me'); B.finish('me'); S.o['mayhem.belt'] = '{"v":1,'; assert.ok(new Belt(S).mine); S.o['mayhem.belt'] = JSON.stringify({ v: 1, mine: 1, n: -5, holder: { key: '__proto__' }, faces: 'x', beat: [1] }); const C = new Belt(S); assert.equal(C.n, 0); assert.equal(C.d.holder.key, 'croco');
  B.finish(null); assert.ok(B.mine); assert.equal(B.n, 1);
});
test('in a room the belt goes from friend to friend, a bot cannot take it', () => {
  let b = passBelt(null, 2); assert.deepEqual(b, { seat: 2, n: 0 }); b = passBelt(b, 2); assert.equal(b.n, 1); assert.equal(passBelt(b, null), b); assert.deepEqual(passBelt(b, 0), { seat: 0, n: 0 }); assert.equal(passBelt(null, null), null);
});

test('the first rival can fight, and losing twice makes the next one gentler', () => {
  const b = new Belt(null, () => 0.3); const first = b.easy, l = b.level; assert.ok(first > 0 && first <= 0.25 && l >= 0.5); for (let i = 0; i < 3; i++) b.finish({ name: 'CROCO', key: 'croco', pal: 0 }); assert.ok(b.easy > first); b.finish('me'); assert.equal(b.easy, 0, 'whoever has won once is taken seriously'); assert.ok(b.level > l);
  for (let i = 0; i < 4; i++) b.finish('me'); assert.equal(b.easy, 0); for (let i = 0; i < 9; i++) b.finish({ name: 'YETI', key: 'yeti', pal: 0 }); assert.ok(b.easy >= 0.4 && b.easy <= 1);
});
test('the world tour: the next arena after every fight, a stamp for every arena won on, once', () => {
  const S = mem(), b = new Belt(S, () => 0.3); assert.equal(b.stage, TOUR[0]); const lost = b.finish({ name: 'CROCO', key: 'croco', pal: 0 }); assert.equal(lost.stage, TOUR[0]); assert.equal(lost.stamp, null); assert.equal(b.stage, TOUR[1]);
  const n = TOUR.length; for (let i = 1; i < n; i++) { const N = b.finish('me'); assert.equal(N.stamp, TOUR[i]); assert.ok(!N.world); } assert.equal(new Belt(S).d.tour.length, n - 1, 'kept on the device'); const N = b.finish('me'); assert.equal(N.stamp, TOUR[0]); assert.ok(N.world); assert.equal(b.finish('me').stamp, null);
});
