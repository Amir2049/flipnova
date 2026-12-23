// The arena's ground for the ODE spaz world: the same shapes arena.js gives Rapier (arenaLayout.json),
// as ODE geoms. Land pieces and the ring are convex hulls there; here they are closed triangle meshes
// built from the same rings of points. Everything is terrain + footing (Ballistica footing_material).
import * as THREE from 'three';
import { superellipse } from './arenaShape.js';
import { FLAG } from './odeSpaz.js';

const TERRAIN = FLAG.TERRAIN | FLAG.FOOTING;

/** rings: arrays of [x, y, z] with the same point count, closed loops. Returns flat verts + indices. */
export function ringsToMesh(rings) {
  rings = [...rings].sort((a, b) => b[0][1] - a[0][1]);          // top first
  const n = rings[0].length, verts = [], idx = [];
  for (const r of rings) for (const p of r) verts.push(p[0], p[1], p[2]);
  const centre = (r) => r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]);
  const top = verts.length / 3; verts.push(...centre(rings[0]));
  const bot = verts.length / 3; verts.push(...centre(rings[rings.length - 1]));
  const at = (k, i) => k * n + (i % n);
  for (let i = 0; i < n; i++) {
    idx.push(top, at(0, i), at(0, i + 1));
    for (let k = 0; k + 1 < rings.length; k++) idx.push(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i), at(k + 1, i + 1), at(k, i + 1));
    idx.push(bot, at(rings.length - 1, i + 1), at(rings.length - 1, i));
  }
  // wind every triangle so its normal points away from the solid's centre (ODE wants outward faces)
  let cx = 0, cy = 0, cz = 0; const nv = verts.length / 3;
  for (let i = 0; i < nv; i++) { cx += verts[3 * i] / nv; cy += verts[3 * i + 1] / nv; cz += verts[3 * i + 2] / nv; }
  const v = (i) => new THREE.Vector3(verts[3 * i], verts[3 * i + 1], verts[3 * i + 2]);
  for (let t = 0; t < idx.length; t += 3) {
    const a = v(idx[t]), b = v(idx[t + 1]), c = v(idx[t + 2]);
    const nrm = b.clone().sub(a).cross(c.clone().sub(a));
    const mid = a.add(b).add(c).multiplyScalar(1 / 3).sub(new THREE.Vector3(cx, cy, cz));
    if (nrm.dot(mid) < 0) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  }
  return { verts, idx };
}

export function buildOdeArena(ode, layout, shape) {
  const mesh = (rings) => { const { verts, idx } = ringsToMesh(rings); ode.addTriMesh(verts, idx, TERRAIN, 1); };
  for (const L of layout.slabs ? [] : shape.lands) {      // (the slabs of a stage: slabWorld.js)
    mesh([[0, 1.0], [-0.8, 0.95], [-1.6, 0.84]].map(([y, s]) => {
      const r = [];
      for (let i = 0; i < 64; i++) { const [x, z] = superellipse(L.a * s, L.b * s, L.n, (i / 64) * Math.PI * 2); r.push([L.cx + x, y, L.cz + z]); }
      return r;
    }));
  }
  for (const br of shape.bridges) {
    ode.addBox(br.x0 + br.dx * br.len / 2, -0.1, br.z0 + br.dz * br.len / 2, br.len + 0.6, 0.2, br.hw * 2, -Math.atan2(br.dz, br.dx), TERRAIN, 1);
  }
  const R = layout.ring;
  if (R) {
    mesh([[0, R.skirt], [R.h, 1.0]].map(([y, s]) => {
      const r = [];
      for (let i = 0; i < 48; i++) { const [x, z] = superellipse(R.half * s, R.half * s, R.n, (i / 48) * Math.PI * 2); r.push([R.pos[0] + x, y, R.pos[2] + z]); }
      return r;
    }));
  }
  for (const e of layout.static) {
    const [x, y, z] = e.pos, c = e.col, s = e.scale || 1;
    if (c.box) ode.addBox(x, y + c.box[1] * s, z, c.box[0] * s * 2, c.box[1] * s * 2, c.box[2] * s * 2, e.rot || 0, TERRAIN, 1);
    else if (c.cyl) ode.addCylinder(x, y + c.cyl[1] * s, z, c.cyl[0] * s, c.cyl[1] * s * 2, TERRAIN, 1);
    else ode.addSphere(x, y + c.sphere * s * 0.55, z, c.sphere * s, TERRAIN, 1);
  }
  for (const bz of layout.bouncers) {
    // one solid drum, cap radius down to the ground: a ball can wedge under an overhanging cap
    // (a downward contact normal counts as floor in CollideCallback, friction and all)
    ode.addCylinder(bz.pos[0], 0.39, bz.pos[2], bz.radius * 0.92, 0.78, TERRAIN, 1);
  }
}
