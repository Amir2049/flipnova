import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MODES, MODE_KEYS } from '../src/game/modeCatalog.js';
import { STAGES, layoutOf } from '../src/game/stages.js';
import { VENUES } from '../src/game/venues.js';
import { BOSSES } from '../src/game/road.js';
import { MAP_WORLD, WORLDS } from '../src/game/worlds.js';

const known = (id) => !!STAGES[id] || !!VENUES[id] || id === 'gran' || fs.existsSync(new URL(`../src/game/maps/${id}.json`, import.meta.url));

test('a mode that goes round the stages starts on its own map, then a stage it has not had', () => {
  let n = 0;
  for (const k of MODE_KEYS) {
    const M = MODES[k]; if (!M.maps) continue; n++;
    assert.equal(M.maps[0], M.map, k); assert.equal(new Set(M.maps).size, M.maps.length, k + ' repeats a map');
    for (const id of M.maps) assert.ok(known(id), k + ': no such map ' + id);
      }
  assert.equal(n, 14);
  for (const k of ['elimination', 'deathmatch', 'teambrawl', 'colossus']) for (const id of MODES[k].maps) assert.ok(!STAGES[id], `${k}: a fight stands on a solid floor, not on ${id}`);
});

test('where people come back to life the floor grows back too', () => {
  for (const k of ['keepaway', 'chosenone', 'freezetag', 'balloons']) assert.ok(MODES[k].back > 0, k);
  for (const k of ['elimination', 'meteor', 'hotclay']) assert.equal(MODES[k].back, undefined, k);
});

test('every giant and every stage stands on a map that exists, in a world with its own life', () => {
  for (const b of BOSSES) assert.ok(known(b.map), b.char + ' ' + b.map);
  for (const id of Object.keys(STAGES)) { assert.ok(WORLDS[MAP_WORLD[id]], id); assert.ok(layoutOf(id).points.flag, id + ': nowhere to put the flag'); }
});
