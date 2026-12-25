// How the feel of the bodies looks and sounds (rules and numbers: feel.js). Looks only: it reads the match and never changes it.
//   the scream    a man in the air screams as long as he flies fast, and is cut short by the floor (spaz_node.cc UpdateForGameLOD "fall sound")
//   the bump      a thud in three sizes, stars, a face
//   the burst     he comes apart. The models were sculpted lump by lump on the same bones (mixModel.js), so the pieces are the man himself:
//                 for that moment his bones are led by six loose pieces, which bounce; no new shape, and the replay shows it too
//   TNT           a second boom, splinters, a shaking picture
import * as THREE from 'three';
import { LITE } from '../render/lite.js';
import { voiceOf } from './voice.js';
const PIECES = ['neck', 'upperarmL', 'upperarmR', 'thighL', 'thighR'], ALL = ['hips', ...PIECES], RAD = { hips: 0.24, neck: 0.12, upperarmL: 0.09, upperarmR: 0.09, thighL: 0.1, thighR: 0.1 };
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
export class FeelFx {
  constructor(g) { this.g = g; this.cries = new Map(); this.apart = new Map(); this.said = -99; g.onFeel = (...a) => this.hear(...a); }
  clear() { for (const [f, L] of this.apart) this._whole(f, L); this.apart.clear(); this.cries.clear(); }
  hear(ev, f, x) {
    const g = this.g, A = g.audio, V = g.vfx;
    if (ev === 'bump') {
      const c = f.center(_p), n = x; A.play('body_impact', { pos: c, vol: Math.min(1, 0.55 + 0.12 * n), pitch: n > 5 ? 0.62 : n > 3 ? 0.75 : 0.95 }); if (n > 3) A.play('land_heavy', { pos: c, vol: 0.7, pitch: 0.8 }); V.stars(c, n > 3 ? 6 : 3); V.puff(c.x, c.y - 0.2, c.z, { count: 5, color: 0xd9c49a, size: 0.24, speed: 2.2, flat: true });
      f.anim.faces.push('ouch', 0.9, 6); if (n > 3) { g.camera.shake(0.22); f.hitFlash = 1; } g.rumble(f, Math.min(1, 0.4 + 0.1 * n), 120);
    } else if (ev === 'burst') this._burst(f, x);
    else if (ev === 'tnt') {
      const c = x.clone(); g.camera.shake(1); g.camera.punch(0.09); A.play('explosion', { pos: c, vol: 1, pitch: 0.72 }); V.chunks(c.x, c.y, c.z, 0xc0392b, LITE.on ? 8 : 16);
      g.later(0.25, () => { A.play('explosion', { pos: c, vol: 0.9, pitch: 0.55 }); V.explosion(c.x, c.y + 0.7, c.z, 0.6); g.camera.shake(0.5); }); g.later(0.4, () => { A.play('crate_break', { pos: c, vol: 0.9, pitch: 0.75 }); V.chunks(c.x, c.y + 0.4, c.z, 0x8a5a34, LITE.on ? 5 : 10); });
      if (!g.attract && f && !f.isBot && g.time - this.said > 20) { this.said = g.time; g.ui?.hype?.({ p: 6, key: 'tnt', text: 'KABOOM!', sub: 'red barrels are powder' }, f); }
    } else if (ev === 'blast') g.later(0.32, () => A.play('crate_hit', { pos: x, vol: 0.35, pitch: 0.8 }));      // what it threw up comes down again
  }

  // ------------------------------------------------------------------ the scream
  _cry(f, dt) {
    const g = this.g, L = this.cries.get(f), limp = f.odeI === undefined && f.ragdoll.active, v = limp ? f.ragdoll.velocity(_w) : f.body.linvel(), y = f.body.translation().y, s = v.x * v.x + v.y * v.y + v.z * v.z;
    const up = limp ? Math.abs(v.y) > 1.2 : (f.os ? !(f.os.footing > 0) : !f.grounded), fast = f.alive && !f.parked && !f.heldBy && up && Math.abs(v.y) > 0.3 && (s > 64 || (y < -1.2 && v.y < -4)) && (f.state === 'ko' || y < -1.2);
    if (L) { L.t += dt; if ((!up || !f.alive || f.parked) && L.t > 0.12) { g.audio.cut(L.v, f.alive ? 0.05 : 0.25); this.cries.delete(f); f.cryT = g.time; } else if (f.alive && L.t < 1.5) f.anim.faces.push('scared', 0.15, 6); return; }
    if (fast && g.time - (f.cryT ?? -9) > 1) { const v = g.audio.play('scream', { who: voiceOf(f), pos: f.center(_p), vol: 0.95 }); f.cryT = g.time; this.cries.set(f, { v, t: 0 }); }
  }

  // ------------------------------------------------------------------ in pieces
  _burst(f, at) {
    const g = this.g, B = f.anim.bones, R = g.vfx.rng; if (this.apart.has(f) || ALL.some((n) => !B[n])) return; const c = f.center(new THREE.Vector3()), o = at || c, L = { t: 0, rest: ALL.map((n) => [B[n], B[n].position.clone(), B[n].quaternion.clone()]), P: null, c, o: new THREE.Vector3(o.x, o.y, o.z) };
    this.apart.set(f, L); g.audio.play('splat', { pos: c, vol: 1, pitch: 0.8 }); g.audio.play('pop', { pos: c, vol: 1, pitch: 0.55 }); g.vfx.chunks(c.x, c.y, c.z, f.clayColor('body'), LITE.on ? 6 : 12); for (let i = 0; i < 3; i++) g.vfx.marks?.add(c.x + R.range(-1, 1), c.z + R.range(-1, 1), f.clayColor('body'), 0.45);
  }
  _start(f, L) {
    const B = f.anim.bones, R = this.g.vfx.rng; f.model.updateMatrixWorld(true); L.P = ALL.map((n) => { const p = B[n].getWorldPosition(new THREE.Vector3()), q = B[n].getWorldQuaternion(new THREE.Quaternion()), d = p.clone().sub(L.o); d.y = Math.max(d.y, 0.2); d.normalize(); const k = n === 'hips' ? 4 : n === 'neck' ? 6 : 6.5;
      return { n, b: B[n], p, q, v: new THREE.Vector3(d.x * k + R.range(-1.6, 1.6), (n === 'neck' ? 9 : 6) + R.range(0, 2.4), d.z * k + R.range(-1.6, 1.6)), w: new THREE.Vector3(R.range(-1, 1), R.range(-0.5, 0.5), R.range(-1, 1)).normalize().multiplyScalar(n === 'hips' ? 5 : R.range(9, 15)), r: RAD[n], hit: 0 }; });
  }
  _pieces(f, L, dt) {
    const g = this.g; if (!L.P) this._start(f, L); L.t += dt; const h = Math.min(dt, 0.05);
    for (const P of L.P) {
      P.v.y -= 20 * h; P.p.addScaledVector(P.v, h); const a = P.w.length() * h; if (a > 1e-5) P.q.premultiply(_r.setFromAxisAngle(_u.copy(P.w).normalize(), a));
      if (P.v.y < 0 && P.p.y < 3) { const y = g.modeWorld?.floor(P.p.x, P.p.y + 0.6, P.p.z, 1.4); if (y !== null && y !== undefined && P.p.y < y + P.r) { P.p.y = y + P.r; if (P.v.y < -2) { P.hit++; const head = P.n === 'neck'; if (P.hit < 3) g.audio.play(head ? 'bomb_bounce' : 'land', { pos: P.p, vol: 0.6 / P.hit, pitch: 1.1 }); } P.v.y = P.v.y < -1.4 ? P.v.y * -0.42 : 0; P.v.x *= 0.72; P.v.z *= 0.72; P.w.multiplyScalar(0.6); } }
    }
    for (const P of L.P) { const b = P.b; b.parent.updateWorldMatrix(true, false); b.position.copy(b.parent.worldToLocal(_p.copy(P.p))); b.quaternion.copy(b.parent.getWorldQuaternion(_q).invert().multiply(P.q)); b.updateMatrixWorld(true); }
  }
  _whole(f, L) { for (const [b, p, q] of L.rest) { b.position.copy(p); b.quaternion.copy(q); } }

  update(dt) {
    const g = this.g; if (g.slap?.on) for (const f of g.fighters) this._cry(f, dt); else if (this.cries.size) { for (const L of this.cries.values()) g.audio.cut(L.v, 0.05); this.cries.clear(); }
    for (const [f, L] of [...this.apart]) { if (!g.fighters.includes(f) || f.state !== 'ko' || !f.alive) { this._whole(f, L); this.apart.delete(f); } else this._pieces(f, L, dt); }
  }
}
