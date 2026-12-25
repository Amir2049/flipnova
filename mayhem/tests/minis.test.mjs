// The mini games: the list itself, the cards, the stars, what each game changes in its rules, and the book of games won.
import { VENUES } from '../src/game/venues.js';
import test from 'node:test'; import assert from 'node:assert/strict';
import { MINIS, MINI_KEYS, ALL_MINIS, OFF, STARS, cards, champion, isMini, shuffle, stageOf } from '../src/game/minis.js';
import { makeRules, MODES } from '../src/game/modes.js';
import { MiniBook } from '../src/game/miniBook.js';
import { STAGES } from '../src/game/stages.js';
import fs from 'node:fs';

const rng = (s = 7) => () => ((s = (s * 48271) % 2147483647) / 2147483647);
const F = (n) => Array.from({ length: n }, (_, i) => ({ slot: i, name: 'P' + i, alive: true, lives: 1, isBot: i > 0, state: 'normal', stats: {}, center: () => ({ x: i * 2, y: 0.6, z: 0 }) }));

test('seventeen games on the list, each with a name, one line, a colour, two or three buttons and a place that exists', () => {
  assert.equal(MINI_KEYS.length, 17); assert.equal(ALL_MINIS.length, 20); assert.ok([...OFF].every((k) => isMini(k) && !MINI_KEYS.includes(k))); const names = new Set();
  for (const k of MINI_KEYS) {
    const M = MINIS[k]; assert.ok(MODES[M.mode], k); assert.ok(M.name && !names.has(M.name), k); names.add(M.name); assert.ok(M.line.length <= 72, `${k}: ${M.line.length} letters`); assert.match(M.color, /^#[0-9a-f]{6}$/);
    const b = Object.keys(M.keys); assert.ok(b.length >= 1 && b.length <= 3 && b.every((x) => ['move', 'punch', 'grab', 'bomb', 'jump'].includes(x)), k); assert.ok(M.time <= 60, k);
    for (const m of M.maps) assert.ok(STAGES[m] || VENUES[m] || fs.existsSync(new URL(`../src/game/maps/${m}.json`, import.meta.url)) || m === 'arena', `${k} on ${m}`);
  }
});
test('every game says how it is won: the number on its card is the number in its rules', () => { for (const k of MINI_KEYS) { const M = MINIS[k], n = M.line.match(/First to (\d+)/); if (n) assert.equal(+n[1], M.win, k); } });
test('a shuffled list holds every game once, begins with the one asked for, and seldom repeats a sort', () => {
  let same = 0; for (let s = 1; s < 40; s++) { const L = shuffle(rng(s), 'gems'); assert.equal(L[0], 'gems'); assert.deepEqual([...L].sort(), [...MINI_KEYS].sort()); for (let i = 1; i < 12; i++) if (MINIS[L[i]].tag === MINIS[L[i - 1]].tag) same++; } assert.equal(same, 0);
});
test('three cards: different sorts, nothing played before, no team game for three', () => {
  for (let s = 1; s < 40; s++) { const L = shuffle(rng(s)), played = L.slice(0, s % 9), C = cards(L, played, 3); assert.equal(C.length, 3); assert.equal(new Set(C.map((k) => MINIS[k].tag)).size, 3); for (const k of C) { assert.ok(!played.includes(k)); assert.ok(!MINIS[k].team); } }
  assert.equal(cards(shuffle(rng(3)), MINI_KEYS.slice(), 4).length, 3, 'when all are played they come round again');
});
test('three stars win, but only alone in front', () => {
  assert.equal(champion(new Map([['a', 2], ['b', 1]])), null); assert.deepEqual(champion(new Map([['a', 1], ['b', STARS]])), ['b', STARS]); assert.equal(champion(new Map([['a', 3], ['b', 3]])), null); assert.deepEqual(champion(new Map([['a', 3], ['b', 4]])), ['b', 4]);
});
test('a place for every round', () => { for (const k of MINI_KEYS) for (let r = 0; r < 9; r++) assert.ok(MINIS[k].maps.includes(stageOf(k, r))); assert.ok(isMini('gems') && !isMini('constructor') && !isMini('nope')); });
test('the short numbers reach the rules, and only in a mini game', () => {
  const make = (k, mini) => makeRules(MINIS[k].mode, F(4), { next: rng(5) }, { mini }); assert.equal(make('gems', 'gems').length, MINIS.gems.time); assert.notEqual(make('gems', null).length, MINIS.gems.time);
  assert.equal(make('hill', 'hill').hold, MINIS.hill.win); assert.equal(make('hunt', 'hunt').hunt, true); assert.ok(!make('hunt', null).hunt); assert.equal(make('race', 'race').laps, 1); assert.equal(make('last', 'last').lives, 1);
});
test('the book: a stamp for the first win, kept on the device, and nothing strange gets in', () => {
  const m = new Map(), S = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, B = new MiniBook(S); assert.ok(B.fresh); B.saw('gems'); assert.ok(!B.fresh); assert.equal(B.win('gems'), true); assert.equal(B.win('gems'), false); assert.equal(B.win('nope'), false); assert.equal(B.count, 1);
  const C = new MiniBook(S); assert.ok(C.has('gems')); assert.equal(C.d.won.gems, 2); for (const k of MINI_KEYS) C.win(k); assert.ok(C.all);
  m.set('mayhem.minis', JSON.stringify({ won: Object.fromEntries(ALL_MINIS.map((k) => [k, 1])) })); assert.equal(new MiniBook(S).count, 17); m.set('mayhem.minis', '{"won":{"freeze":2}}'); assert.equal(new MiniBook(S).count, 1, 'a game that went off the list still counts');
  m.set('mayhem.minis', '{"won":{"gems":"x","__proto__":5,"hunt":-3},"seen":[]}'); const D = new MiniBook(S); assert.equal(D.count, 0); m.set('mayhem.minis', 'not json'); assert.equal(new MiniBook(S).count, 0);
});
test('winning new games opens the parts of the other eight, the last of them before all of them are won', async () => {
  const { Workshop, START } = await import('../src/game/workshop.js'), mem = () => ({ getItem: () => null, setItem() {} }), W = new Workshop({ palsOf: () => [0] }, { medal: () => 0 }, mem()), B = new MiniBook(mem()); W.book = B; assert.equal(W.parts.length, START.length); const seen = [];
  for (const k of MINI_KEYS) { const was = W.parts.length; B.win(k); const o = W.opened(B.count); if (o) { seen.push(o); assert.ok(W.open(o)); assert.equal(W.parts.length, was + 1); } else assert.equal(W.parts.length, was); } assert.equal(seen.length, 8); assert.equal(W.parts.length, 13);
});
