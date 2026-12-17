// Clay shaping rules (clayBeds.js BedLogic) and the effect set (effects.js): pure logic, no rendering.
import { test } from 'node:test';
import assert from 'node:assert';
import { EffectSet, ADAPT } from '../src/game/effects.js';
import { BedLogic, CLAY } from '../src/game/clayBeds.js';
import LAYOUT from '../src/game/arenaLayout.json' with { type: 'json' };
import { ArenaShape } from '../src/game/arenaShape.js';

test('effects refresh instead of stacking, and multiply per channel', () => {
  const e = new EffectSet();
  e.add('mud', { dur: 0.2, tags: ['slow'], mods: { move: 0.5 } });
  e.add('mud', { dur: 0.2, tags: ['slow'], mods: { move: 0.5 } });
  assert.equal(e.mod('move'), 0.5);
  e.add('cold', { dur: 1, mods: { move: 0.8 } });
  assert.ok(Math.abs(e.mod('move') - 0.4) < 1e-9);
  assert.ok(e.has('slow'));
  e.tick(0.3);
  assert.ok(!e.has('slow')); assert.ok(Math.abs(e.mod('move') - 0.8) < 1e-9);
});

test('repeat-effect resistance shortens re-applications down to a floor, and decays', () => {
  const e = new EffectSet(); let now = 0;
  const d = [];
  for (let i = 0; i < 6; i++) { d.push(e.add('freeze', { dur: 4, adapt: true, now })); e.tick(d.at(-1)); now += d.at(-1) + 0.5; }
  assert.equal(d[0], 4);
  for (let i = 1; i < d.length; i++) assert.ok(d[i] <= d[i - 1]);
  assert.ok(Math.abs(d.at(-1) - 4 * ADAPT.floor) < 1e-9);
  now += ADAPT.window + 1;
  assert.equal(e.add('freeze', { dur: 4, adapt: true, now }), 4);
});

test('a bed: slam makes a spring, blast makes wider mud, both revert', () => {
  const b = new BedLogic({ pos: [0, 0, 0], r: 1 });
  assert.ok(b.slam()); assert.equal(b.state, 'spring');
  assert.ok(!b.blast(), 'just reshaped: ignores the next change for a moment');
  for (let t = 0; t < CLAY.reshapeAfter + 0.05; t += 0.05) b.step(0.05);
  assert.ok(b.blast()); assert.equal(b.state, 'mud'); assert.ok(b.r > 1.4);
  let reverted = false;
  for (let t = 0; t < CLAY.mud.dur + 0.1; t += 0.05) if (b.step(0.05) === 'revert') reverted = true;
  assert.ok(reverted); assert.equal(b.state, 'soft'); assert.equal(b.r, 1);
});

test('clay beds sit on ground, clear of spawns', () => {
  const shape = new ArenaShape(LAYOUT);
  for (const d of LAYOUT.clayBeds) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, r = d.r * CLAY.mud.grow;
      assert.ok(shape.edgeDistance ? shape.edgeDistance(d.pos[0] + Math.cos(a) * r, d.pos[2] + Math.sin(a) * r) > 0 : true, `bed ${d.pos} spills off the island`);
    }
    for (const s of LAYOUT.spawns) assert.ok(Math.hypot(s[0] - d.pos[0], s[2] - d.pos[2]) > d.r * CLAY.mud.grow + 0.5, `bed ${d.pos} on spawn ${s}`);
  }
});
