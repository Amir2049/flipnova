// What the menus offer (modeCatalog.js FIGHTS, minis.js): few things, each different, and everything they need is there.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { MODES, MODE_KEYS, FIGHTS, SLOW } from '../src/game/modeCatalog.js'; import { MINIS, MINI_KEYS } from '../src/game/minis.js'; import { makeRules } from '../src/game/modes.js'; import { BOSSES } from '../src/game/road.js'; import { VENUES } from '../src/game/venues.js';
const F = (n) => Array.from({ length: n }, (_, i) => ({ slot: i, name: 'f' + i, alive: true, lives: 1, stats: {}, center: () => ({ x: i, y: 1, z: 0 }) }));
test('six fights, BRAWL and 2 VS 2 first: they fit a phone without scrolling, no two are the same rules, none is a mini game as well', () => {
  assert.deepEqual(FIGHTS.map((f) => f.k).slice(0, 2), ['elimination', 'teambrawl']); assert.equal(new Set(FIGHTS.map((f) => f.k)).size, 6); for (const f of FIGHTS) assert.ok(MODES[f.k].label && MODES[f.k].short, f.k);
  const minis = new Set(MINI_KEYS.filter((k) => k !== 'last').map((k) => MINIS[k].mode)); for (const f of FIGHTS) assert.ok(!minis.has(f.k), f.k + ' is a mini game');
});
test('nothing left the catalogue: the numbers of the modes online and the mini games need them', () => {
  assert.equal(MODE_KEYS.length, 36); assert.deepEqual([MODE_KEYS.indexOf('elimination'), MODE_KEYS.indexOf('teambrawl'), MODE_KEYS.indexOf('sky')], [5, 32, 35]); for (const k of Object.keys(MINIS)) assert.ok(MODES[MINIS[k].mode], k); assert.equal(MODES.epic.slow, SLOW);
});
test('no mode hides its spawn points behind the hook of the same name (RUNAROUND did, and could not begin)', () => {
  const env = new Proxy({}, { get: (_, k) => (k === 'L' ? undefined : () => ({})) }); for (const k of ['onslaught', 'laststand', 'ninjafight', 'runaround']) { const L = JSON.parse(fs.readFileSync(new URL(`../src/game/maps/${MODES[k].map}.json`, import.meta.url))), R = makeRules(k, F(2), { next: () => 0.5 }); R.setup(new Proxy({ L: L.points, layout: L, points: L.points }, { get: (t, p) => t[p] ?? env[p] })); assert.ok(R.start === undefined || typeof R.start === 'function', k); }
});
test('every place a menu leads to has its map', () => { for (const m of new Set([...FIGHTS.flatMap((f) => [MODES[f.k].map, ...(MODES[f.k].maps || [])]), ...MINI_KEYS.flatMap((k) => MINIS[k].maps), ...BOSSES.map((b) => b.map)])) assert.ok(VENUES[m] || m === 'gran' || fs.existsSync(new URL(`../src/game/maps/${m}.json`, import.meta.url)) || ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'].includes(m), m); });
test('the maps that are left out of the published game are the ones no menu leads to', async () => { const { unused } = await import('../tools/unused.mjs'), L = fs.readdirSync(new URL('../public/models/maps', import.meta.url)).filter((f) => unused('models/maps/' + f)); assert.deepEqual(L, ['clover.glb', 'forts.glb', 'road.glb', 'strip.glb']); assert.ok(unused('models/lite/maps/road.glb') && !unused('models/arena.glb') && !unused('models/maps/hill.glb')); });
