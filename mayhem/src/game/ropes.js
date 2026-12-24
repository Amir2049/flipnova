// Ring ropes: three clay ropes on each side of the ring, strung between the corner posts.
// Our own rule (not from Ballistica, which has no ring): walking slowly you slip between the ropes,
// so you can get in and out of the ring; anything heading out FAST (running, thrown, punched, blown
// up) hits the ropes, which stretch and fling it back in, faster. Numbers live in arenaLayout.json.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { LITE } from '../render/lite.js';

const ROPE_COLORS = [0x2fb5a8, 0xf4ecd8, 0xe8473a];   // bottom, middle, top
const K = 170, DAMP = 8;                               // rope spring (visual wobble)

export class Ropes {
  constructor(layout, scene) {
    const R = layout.ring;
    this.cx = R.pos[0]; this.cz = R.pos[2]; this.mat = R.h; this.P = R.post;
    this.cfg = R.ropes; this.heights = R.ropes.heights;
    this.top = this.mat + this.heights[this.heights.length - 1];
    // sides: outward normal (nx, nz) and tangent (tx, tz)
    this.sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([nx, nz]) => ({ nx, nz, tx: -nz, tz: nx, def: 0, vel: 0, u: 0, tubes: [] }));
    this.group = new THREE.Group(); this.group.name = 'ring_ropes';
    this.mats = ROPE_COLORS.map((c) => makeClayMaterial({ color: c }));
    for (const s of this.sides) for (let k = 0; k < this.heights.length; k++) {
      const m = new THREE.Mesh(this._geo(s, k), this.mats[k]);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      s.tubes.push(m); this.group.add(m);
    }
    scene.add(this.group);
    this.cool = new Map();   // body -> { t, side } of its last bounce (no double bounce; leaning on that rope pushes you back)
    this.bounces = 0;
  }

  /** a rope: corner to corner along the side, bowed outward by the side's current stretch */
  _geo(s, k) {
    const P = this.P, y = this.mat + this.heights[k];
    const ax = this.cx + s.nx * P - s.tx * P, az = this.cz + s.nz * P - s.tz * P;
    const bx = this.cx + s.nx * P + s.tx * P, bz = this.cz + s.nz * P + s.tz * P;
    const pts = [];
    const d = s.def * (k === 1 ? 1 : 0.75);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const bow = d * Math.max(0, 1 - Math.abs(u - s.u) / Math.max(s.u, 1 - s.u, 0.01));   // a tent shape at the hit point
      const sag = 0.025 * Math.sin(Math.PI * u);
      pts.push(new THREE.Vector3(ax + (bx - ax) * u + s.nx * bow, y - sag, az + (bz - az) * u + s.nz * bow));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), LITE.on ? 14 : 24, 0.035, LITE.on ? 5 : 6, false); if (s.def === 0) g.userData.rest = g.attributes.position.array.slice(); return g;
  }

  /** test one body: returns the new velocity if it hits the ropes, else null */
  _hit(p, v, key, time, k = 1) {
    const C = this.cfg;
    if (p.y < this.mat - 0.2 || p.y > this.top + 0.75) return null;   // under the ring, or flying over the top rope
    const last = this.cool.get(key), since = time - (last?.t ?? -9);
    for (const s of this.sides) {
      const dx = p.x - this.cx, dz = p.z - this.cz;
      const d = dx * s.nx + dz * s.nz, t = dx * s.tx + dz * s.tz;
      if (Math.abs(t) > this.P + 0.05 || d < this.P - 0.3 || d > this.P + 0.5) continue;
      const vn = v.x * s.nx + v.z * s.nz;
      if (since < 0.7 && last.side === s) {                             // still leaning on the rope it just bounced off:
        if (vn > -2) return { x: v.x - (vn + 2) * s.nx, y: v.y, z: v.z - (vn + 2) * s.nz, vn, side: s, quiet: true };   // it keeps pushing you in
        continue;
      }
      if (vn < C.slowPass) continue;                                    // slow: slip between the ropes
      const out = k * Math.min(C.rebound[1], Math.max(C.rebound[0], vn * 1.05));   // k: RUBBER/HEAVY traits
      this.cool.set(key, { t: time, side: s });
      s.def = Math.min(0.5, 0.06 + vn * 0.035); s.vel = 0; s.u = Math.min(0.95, Math.max(0.05, (t + this.P) / (2 * this.P)));
      this.bounces++;
      return { x: v.x - (vn + out) * s.nx, y: Math.max(v.y, C.lift), z: v.z - (vn + out) * s.nz, vn, side: s };
    }
    return null;
  }

  step(dt, game) {
    const time = game.time;
    for (const f of game.fighters) {
      if (!f.alive || f.heldBy) continue;
      const rag = f.ragdoll.active && !f.ragdoll.pinned;
      const p = f.center(), v = rag ? f.ragdoll.velocity() : f.body.linvel();
      const nv = this._hit(p, v, f, time, f.effects?.mod('rope') ?? 1);
      if (!nv) continue;
      if (rag) f.ragdoll.applyImpulseAll({ x: nv.x - v.x, y: nv.y - v.y, z: nv.z - v.z });
      else f.body.setLinvel({ x: nv.x, y: nv.y, z: nv.z }, true);
      if (nv.quiet) continue;
      if (f.state === 'normal' && nv.vn > 6) f.stun = Math.max(f.stun || 0, 0.15);
      game.audio.play('bounce_pad', { pos: p, vol: Math.min(1, 0.35 + nv.vn / 14), pitch: 0.75 });
      game.camera?.punch?.(Math.min(0.12, nv.vn / 100));
      game.log('rope', { who: f.name, speed: +nv.vn.toFixed(1), state: f.state });
    }
    for (const it of game.items.list) {
      if (it.dead || it.heldBy || !(it.kind === 'crate' || it.kind === 'barrel' || it.kind === 'bomb')) continue;
      const p = it.body.translation(), v = it.body.linvel();
      const nv = this._hit(p, v, it, time);
      if (!nv) continue;
      it.body.setLinvel({ x: nv.x, y: nv.quiet ? v.y : Math.max(v.y, 0.5), z: nv.z }, true);
      if (nv.quiet) continue;
      game.audio.play('bounce_pad', { pos: p, vol: 0.4, pitch: 0.85 });
      game.log('rope', { item: it.kind, speed: +nv.vn.toFixed(1) });
    }
    // the ropes wobble back (render-rate is fine: purely visual)
    for (const s of this.sides) {
      if (Math.abs(s.def) < 0.002 && Math.abs(s.vel) < 0.01) { if (s.def !== 0) { s.def = 0; s.vel = 0; s.moved = true; } continue; }
      s.vel += (-K * s.def - DAMP * s.vel) * dt;
      s.def += s.vel * dt; s.moved = true;
    }
  }
  /** once a picture: the ropes that moved are bent (the same tube, its corners pushed outward) */
  draw() {
    for (const s of this.sides) {
      if (!s.moved) continue; s.moved = false; s.tubes.forEach((m, k) => {
        const G = m.geometry, A = G.attributes.position, R = G.userData.rest, d = s.def * (k === 1 ? 1 : 0.75), w = Math.max(s.u, 1 - s.u, 0.01), a = A.array;
        for (let i = 0; i < a.length; i += 3) { const u = ((R[i] - this.cx) * s.tx + (R[i + 2] - this.cz) * s.tz + this.P) / (2 * this.P), q = Math.max(0, 1 - Math.abs(u - s.u) / w), bow = d * q * (q < 0.85 ? 1 : 1 - (q - 0.85) * 0.5); a[i] = R[i] + s.nx * bow; a[i + 2] = R[i + 2] + s.nz * bow; } A.needsUpdate = true;
      });
    }
  }

  dispose(scene) {
    scene.remove(this.group);
    for (const s of this.sides) for (const m of s.tubes) m.geometry.dispose();
    for (const m of this.mats) m.dispose();
  }
}
