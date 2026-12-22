import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Grip, LEDGE, catches } from '../src/game/ledge.js';
import { ArenaShape } from '../src/game/arenaShape.js';
import { Hype } from '../src/game/hype.js';
const dt = 1 / 120, run = (q, s, inp = {}) => { for (let t = 0; t < s; t += dt) { const e = q.step(dt, inp); if (e) return [e, +t.toFixed(2)]; } return null; };

test('ledge: hands catch only just under the rim, falling, not too fast outward, three times a life', () => {
  const ok = { out: 0.4, y: -0.6, vy: -3, vOut: 2, n: 0 }; assert.ok(catches(ok)); assert.ok(catches({ ...ok, n: 2 }));
  assert.ok(!catches({ ...ok, out: 1.5 })); assert.ok(catches({ ...ok, out: 1.5, inward: 1 })); assert.ok(!catches({ ...ok, out: 2, inward: 1 }));       // the stick toward the land stretches the arms
  for (const bad of [{ out: 1.4 }, { y: -2 }, { y: 0.1 }, { vy: 1 }, { vOut: 12 }, { n: 3 }]) assert.ok(!catches({ ...ok, ...bad }), JSON.stringify(bad));
});
test('ledge: nobody acts: he slips when the grip is gone, sooner every time', () => {
  const t = LEDGE.grips.map((_, n) => run(new Grip(n), 9)); t.forEach(([e, s], i) => { assert.equal(e, 'slip'); assert.ok(Math.abs(s - LEDGE.grips[i]) < 0.05); }); assert.ok(t[0][1] > t[1][1] && t[1][1] > t[2][1]);
});
test('ledge: jump climbs, and so does pushing toward the land for a moment; a blow on the way up sends him back', () => {
  for (const inp of [{ climb: true }, { inward: 1 }]) { const q = new Grip(0); assert.equal(run(q, 2, inp)[0], 'climb'); assert.equal(run(q, 2)[0], 'up'); }
  const q = new Grip(0); run(q, 1, { climb: true }); run(q, 0.2); assert.equal(q.hit(LEDGE.punch), false); assert.equal(q.phase, 'hang'); assert.equal(q.hit(LEDGE.punch), false); assert.equal(q.hit(LEDGE.punch), true);
  assert.equal(new Grip(2).hit(LEDGE.punch), true);
});
test('ledge: a pull has a wind-up you can see', () => { const q = new Grip(0); assert.equal(run(q, 1, { pull: true })[0], 'wind'); const [e, t] = run(q, 1); assert.equal(e, 'pull'); assert.ok(t >= LEDGE.wind - 0.02); });
test('ledge: the nearest rim point is on the rim and faces out, on every map', () => {
  const maps = ['src/game/arenaLayout.json', ...fs.readdirSync('src/game/maps').map((f) => 'src/game/maps/' + f)];
  for (const m of maps) { const S = new ArenaShape(JSON.parse(fs.readFileSync(m))); let n = 0;
    for (let i = 0; i < 400; i++) { const x = -22 + (i % 20) * 2.3, z = -11 + Math.floor(i / 20) * 1.15, d = S.edgeDistance(x, z); if (Math.abs(d) > 0.8) continue; n++;
      const E = S.edgePoint(x, z); assert.ok(Math.abs(S.edgeDistance(E.x, E.z)) < 0.05, `${m} ${x},${z}: ${S.edgeDistance(E.x, E.z)}`); assert.ok(Math.abs(Math.hypot(E.nx, E.nz) - 1) < 1e-6); }
    assert.ok(n > 5, m + n); }
});
test('ledge: being dragged down is a headline of its own', () => { const H = new Hype(), r = H.ko({ slot: 1 }, { slot: 0, hp: 900 }, 1, { how: 'yank' }); assert.equal(r.head.key, 'yank'); });
