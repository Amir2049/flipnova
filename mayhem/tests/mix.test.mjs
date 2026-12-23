import { test } from 'node:test'; import assert from 'node:assert/strict';
import { mixOf, mixKey, partOf, mixName, charDef, personaOf, randomMix, PARTS } from '../src/game/mix.js';
import { CHARACTERS } from '../src/game/cast.js';
import { PERSONA } from '../src/game/moves.js';
const K = Object.keys(CHARACTERS), KEY = 'mix:croco.titan.gallo.cacto:0125';

test('mix: a key says everything, and comes back the same', () => {
  const M = mixOf(KEY); assert.deepEqual([M.h, M.b, M.a, M.l], ['croco', 'titan', 'gallo', 'cacto']); assert.deepEqual([...M.p], [0, 1, 2, 5]); assert.equal(mixKey(M), KEY); assert.equal(partOf(KEY, 'a'), 'gallo'); assert.equal(partOf('yeti', 'a'), 'yeti'); assert.ok(Object.isFrozen(M));
});
test('mix: what a stranger sends is checked: anything odd is no mix', () => {
  for (const bad of [null, undefined, 5, {}, '', 'titan', 'mix:', 'mix:titan.titan.titan:0000', 'mix:titan.titan.titan.nobody:0000', 'mix:titan.titan.titan.titan:0006', 'mix:titan.titan.titan.titan:00000', 'mix:constructor.titan.titan.titan:0000', KEY + ' ', '<b>' + KEY, KEY + '\n']) assert.equal(mixOf(bad), null, String(bad));
  assert.equal(charDef('nobody').name, 'TITAN'); assert.equal(personaOf('nobody'), PERSONA.titan);
});
test('mix: legs run, arms hit, the body weighs; nothing is free', () => {
  const T = CHARACTERS.titan, G = CHARACTERS.gallo, own = charDef('mix:titan.titan.titan.titan:0000'); for (const k of ['speed', 'power', 'mass', 'girth']) assert.equal(own[k], T[k]); assert.equal(own.name, 'TITAN');
  const heavy = charDef('mix:gallo.titan.gallo.gallo:0000'); assert.equal(heavy.mass, T.mass); assert.ok(heavy.speed < G.speed - 0.1, 'thin legs under a big body are slower'); assert.ok(heavy.speed > T.speed - 0.05); const weak = charDef('mix:gallo.gallo.titan.gallo:0000'); assert.ok(weak.power < T.power - 0.1 && weak.power > G.power, 'big arms on a small body'); assert.equal(weak.speed, G.speed);
  for (const b of K) for (const a of K) for (const l of K) { const d = charDef(`mix:titan.${b}.${a}.${l}:0000`); assert.ok(d.speed >= 0.9 && d.speed <= 1.12 && d.power >= 0.85 && d.power <= 1.25, `${b} ${a} ${l}: ${d.speed} ${d.power}`); }
});
test('mix: everybody brings his habits along, and names are short enough for the bar', () => {
  const P = personaOf(KEY); assert.equal(P.taunt, PERSONA.croco.taunt); assert.equal(P.finisher, PERSONA.gallo.finisher); assert.equal(P.run, PERSONA.cacto.run); for (const h of K) for (const b of K) { const n = mixName({ h, b }); assert.ok(n.length >= 2 && n.length <= 10, n); }
});
test('mix: a random one uses only what it is given, and at least three different parts when it can', () => {
  let s = 7; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 300; i++) { const M = randomMix(rnd); assert.ok(mixOf(mixKey(M)), mixKey(M)); assert.ok(new Set(PARTS.map((p) => M[p])).size >= 3); const two = randomMix(rnd, ['titan', 'croco'], () => [4]); assert.ok(PARTS.every((p) => ['titan', 'croco'].includes(two[p])) && two.p.every((x) => x === 4)); }
});
