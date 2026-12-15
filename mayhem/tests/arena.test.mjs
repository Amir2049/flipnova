import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ArenaShape, superellipse } from '../src/game/arenaShape.js';

const LAYOUT = JSON.parse(fs.readFileSync(new URL('../src/game/arenaLayout.json', import.meta.url)));
const shape = new ArenaShape(LAYOUT);

test('superellipse hits its axis radii', () => {
  const [x0] = superellipse(8, 5, 3, 0);
  const [, z1] = superellipse(8, 5, 3, Math.PI / 2);
  assert.ok(Math.abs(x0 - 8) < 1e-9 && Math.abs(z1 - 5) < 1e-9);
});

test('centre of the mesa and of each islet is solid ground', () => {
  assert.ok(shape.inside(0, 0, 2));
  for (const it of LAYOUT.islets) assert.ok(shape.inside(it.c[0], it.c[1], 1), `islet ${it.c}`);
});

test('bridges connect mesa and islets without gaps (walkable all the way)', () => {
  for (const it of LAYOUT.islets) {
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const x = (it.c[0] * i) / steps, z = (it.c[1] * i) / steps;
      assert.ok(shape.inside(x, z, 0.25), `gap at ${x.toFixed(2)},${z.toFixed(2)}`);
    }
  }
});

test('the void beside a bridge is not ground', () => {
  for (const br of LAYOUT.bridges) {
    const mx = (br.from[0] + br.to[0]) / 2, mz = (br.from[1] + br.to[1]) / 2;
    assert.ok(!shape.inside(mx, mz + br.hw + 0.4), 'south of bridge');
    assert.ok(!shape.inside(mx, mz - br.hw - 0.4), 'north of bridge');
  }
});

test('spawns, dynamic props and set pieces sit on solid ground', () => {
  for (const s of LAYOUT.spawns) assert.ok(shape.inside(s[0], s[2], 1.0), `spawn ${s}`);
  for (const d of LAYOUT.dynamic) assert.ok(shape.inside(d.pos[0], d.pos[2], 0.5), `${d.type} ${d.pos}`);
  for (const s of LAYOUT.static) assert.ok(shape.inside(s.pos[0], s.pos[2], 0.2), `${s.type} ${s.pos}`);
  for (const b of LAYOUT.bouncers) assert.ok(shape.inside(b.pos[0], b.pos[2], b.radius), 'bouncer');
  for (const s of LAYOUT.seesaws) assert.ok(shape.inside(s.pos[0], s.pos[2], 1.0), 'seesaw');
});

test('spawns are clear of the ring apron and spread apart', () => {
  const R = LAYOUT.ring, ext = R.half * R.skirt + 0.4;
  for (const s of LAYOUT.spawns) assert.ok(Math.abs(s[0] - R.pos[0]) > ext || Math.abs(s[2] - R.pos[2]) > ext, `spawn on ring ${s}`);
  for (let i = 0; i < LAYOUT.spawns.length; i++) for (let j = i + 1; j < LAYOUT.spawns.length; j++) {
    const a = LAYOUT.spawns[i], b = LAYOUT.spawns[j];
    assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 4, 'spawns too close');
  }
});

test('ring corner posts stand on the canvas', () => {
  const R = LAYOUT.ring;
  for (const p of LAYOUT.static.filter((s) => s.type === 'post')) {
    const u = Math.abs((p.pos[0] - R.pos[0]) / R.half) ** R.n + Math.abs((p.pos[2] - R.pos[2]) / R.half) ** R.n;
    assert.ok(u ** (1 / R.n) < 0.93, `post ${p.pos} off the mat`);
    assert.ok(Math.abs(p.pos[1] - R.h) < 0.05, 'post height = mat height');
  }
});

test('power-up zones contain ground', () => {
  for (const z of LAYOUT.powerupZones) {
    const [[x0, x1], [z0, z1]] = z.rect;
    assert.ok(shape.inside((x0 + x1) / 2, (z0 + z1) / 2, 1.2), `zone ${z.rect}`);
  }
});

test('homeFor routes islet points to their islet, everything else to the mesa', () => {
  for (const it of LAYOUT.islets) assert.deepEqual(shape.homeFor(it.c[0] + 0.5, it.c[1]), it.c);
  assert.deepEqual(shape.homeFor(2, 1), [0, 0]);
});
