import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORLDS, MAP_WORLD, worldOf } from '../src/game/worlds.js';

test('every map belongs to a world, and every world is used', () => {
  const maps = fs.readdirSync(new URL('../src/game/maps/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
  for (const m of [...maps, 'gran']) assert.ok(MAP_WORLD[m] && WORLDS[MAP_WORLD[m]], `map ${m} has no world`);
  for (const w of Object.keys(WORLDS)) assert.ok(Object.values(MAP_WORLD).includes(w), `world ${w} has no map`);
});
test('themed worlds name a light preset that the stage has', () => {
  const stage = fs.readFileSync(new URL('../src/render/stage.js', import.meta.url), 'utf8');
  for (const [k, w] of Object.entries(WORLDS)) if (w.preset) assert.match(stage, new RegExp(`\\n  ${w.preset}: \\{`), `${k}: preset ${w.preset}`);
  assert.equal(worldOf('nope').label, 'CLAY MEADOW');
});
