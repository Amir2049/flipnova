// What the kits look and sound like (rules: kits.js, poses: kitPose.js): what flies, what lies on the floor, what stands there,
// the long arm, the whip, the glove on its spring, the little row of shots at your feet. Procedural clay, every shape made once,
// everything that comes and goes is taken from a shelf and put back. Looks only.
import { voiceOf } from './voice.js';
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { Pile, ball, cyl, cone } from '../render/shapes.js';
import { LITE } from '../render/lite.js';
import { QUICK_ACT, kitPose } from './kitPose.js';

const PI = Math.PI, _v = new THREE.Vector3(), _a = new THREE.Vector3(), _w = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1);
const eyes = (P, x, y, z, r = 0.05) => { for (const s of [-1, 1]) P.add(ball(r, 10, 8), 0xffffff, { at: [x * s, y, z] }).add(ball(r * 0.5, 8, 6), 0x2a1a14, { at: [x * s, y, z + r * 0.75] }); };
const bone = (P, c, at, rot, k = 1) => { const M = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(k, k, k)); P.add(GEO.capsule(0.055, 0.3, 4, 10), c, { at, rot, scale: k }); for (const y of [-1, 1]) for (const x of [-1, 1]) { const q = new THREE.Vector3(0.05 * x, 0.19 * y, 0).applyMatrix4(M); P.add(ball(0.075 * k, 10, 8), c, { at: [q.x, q.y, q.z] }); } };
/** what flies looks along +Z, what stands stands on y = 0 */
const MODELS = {
  spine(P) { P.add(cone(0.085, 0.62, 8), 0xf4f0c8, { at: [0, 0, 0.1], rot: [PI / 2, 0, 0] }).add(cyl(0.09, 0.05, 0.14, 8), 0x5fbf4a, { at: [0, 0, -0.24], rot: [PI / 2, 0, 0] }); },
  snow(P) { P.add(ball(0.26, 16, 12), 0xf4faff).add(ball(0.15, 10, 8), 0xdcecfa, { at: [0.12, 0.1, 0.06] }).add(ball(0.14, 10, 8), 0xffffff, { at: [-0.12, -0.06, 0.1] }); },
  bone(P) { bone(P, 0xfff4dc, [0, 0, 0], [0, 0, 0], 1.35); },
  bubble(P) { P.add(ball(0.3, 16, 12), 0xaee6ff).add(ball(0.09, 8, 6), 0xffffff, { at: [-0.12, 0.17, 0.15] }).add(ball(0.045, 8, 6), 0xffffff, { at: [-0.02, 0.24, 0.13] }); },
  seed(P) { P.add(ball(0.13, 10, 8), 0xffd06a, { scale: [0.75, 0.5, 1.45] }).add(ball(0.09, 8, 6), 0xff7a22, { at: [0, 0, -0.16], scale: [0.8, 0.6, 1.5] }); },
  wrap(P) { P.add(cyl(0.2, 0.2, 0.2, 18), 0xf2e6c4, { rot: [0, 0, PI / 2] }).add(cyl(0.09, 0.09, 0.21, 12), 0xc9b88a, { rot: [0, 0, PI / 2] }).add(new THREE.BoxGeometry(0.17, 0.025, 0.55), 0xf2e6c4, { at: [0, 0.18, -0.26], rot: [-0.12, 0, 0] }); },
  pot(P) { P.add(ball(0.2, 14, 10), 0xb58ae0, { scale: [1, 0.95, 1] }).add(cyl(0.1, 0.13, 0.12, 12), 0x8a5ac0, { at: [0, 0.2, 0] }).add(ball(0.09, 10, 8), 0xe8433a, { at: [0, 0.28, 0], scale: [1, 0.8, 1] }); for (const a of [0, 2.1, 4.2]) P.add(ball(0.05, 8, 6), 0xf0dcff, { at: [0.18 * Math.sin(a), 0.03, 0.18 * Math.cos(a)] }); },
  pup(P) { P.add(cyl(0.3, 0.36, 0.16, 18), 0xc8643a, { at: [0, 0.08, 0] }).add(GEO.capsule(0.23, 0.36, 6, 16), 0x4fae3e, { at: [0, 0.5, 0] }).add(ball(0.11, 10, 8), 0xff6aa8, { at: [0.03, 0.94, 0] }).add(ball(0.05, 8, 6), 0xffe25a, { at: [0.03, 1.02, 0.03] }); for (const s of [-1, 1]) P.add(GEO.capsule(0.08, 0.16, 4, 10), 0x5fc04c, { at: [0.3 * s, 0.5, 0], rot: [0, 0, 0.9 * s] }).add(GEO.capsule(0.075, 0.12, 4, 10), 0x5fc04c, { at: [0.38 * s, 0.64, 0] }); for (let i = 0; i < 10; i++) { const a = 0.9 + i * 0.5; P.add(cone(0.025, 0.1, 5), 0xf4f0c8, { at: [0.235 * Math.sin(a), 0.36 + 0.1 * (i % 4), 0.235 * Math.cos(a)], rot: [PI / 2 * Math.cos(a), 0, -PI / 2 * Math.sin(a)] }); } eyes(P, 0.085, 0.62, 0.2, 0.06); P.add(ball(0.05, 8, 6), 0x2a1a14, { at: [0, 0.5, 0.22], scale: [1, 0.9, 0.4] }); },
  shroom(P) { P.add(cyl(0.17, 0.24, 0.5, 16), 0xfbeed8, { at: [0, 0.25, 0] }).add(ball(0.46, 20, 12), 0x5fd08a, { at: [0, 0.56, 0], scale: [1, 0.62, 1] }); for (let i = 0; i < 6; i++) { const a = i * 1.05; P.add(ball(0.085, 10, 8), 0xffffff, { at: [0.36 * Math.sin(a), 0.66, 0.36 * Math.cos(a)], scale: [1, 0.7, 1] }); } P.add(ball(0.11, 10, 8), 0xffffff, { at: [0, 0.83, 0], scale: [1, 0.5, 1] }); eyes(P, 0.07, 0.3, 0.19, 0.045); },
  scare(P) { P.add(cyl(0.045, 0.05, 1.15, 8), 0x8a5a34, { at: [0, 0.58, 0] }).add(cyl(0.04, 0.04, 1.15, 8), 0x8a5a34, { at: [0, 0.86, 0], rot: [0, 0, PI / 2] }).add(cyl(0.2, 0.28, 0.55, 12), 0x5a7ac8, { at: [0, 0.68, 0] }).add(ball(0.27, 16, 12), 0xff8a22, { at: [0, 1.22, 0], scale: [1.08, 0.88, 1] }).add(cone(0.24, 0.34, 14), 0x6a4424, { at: [0, 1.55, 0], rot: [0, 0, 0.14] }).add(cyl(0.38, 0.4, 0.05, 18), 0x7a5230, { at: [0, 1.41, 0] }); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) P.add(cone(0.035, 0.26, 5), 0xf0d070, { at: [0.63 * s, 0.86 + 0.05 * (i - 1.5), 0.03 * (i % 2)], rot: [0, 0, s * (-PI / 2 + 0.25 * (i - 1.5))] }); P.add(cone(0.055, 0.09, 3), 0xffe25a, { at: [0.1 * s, 1.27, 0.25], rot: [0.2, 0, 0] }); } for (let i = 0; i < 7; i++) P.add(cone(0.04, 0.28, 5), 0xf0d070, { at: [0.2 * Math.sin(i * 0.9), 0.36, 0.2 * Math.cos(i * 0.9)], rot: [PI, 0, 0] }); P.add(ball(0.1, 10, 6), 0xffe25a, { at: [0, 1.12, 0.24], scale: [1.4, 0.45, 0.4] }); },
  heap(P) { const c = 0xfff4dc; bone(P, c, [0.1, 0.09, 0.3], [PI / 2, 0, 1.2]); bone(P, c, [-0.25, 0.09, 0.1], [PI / 2, 0, 0.3]); bone(P, c, [0.28, 0.1, -0.12], [PI / 2, 0, -0.5]); bone(P, c, [0.02, 0.2, 0.02], [PI / 2, 0, 0.9]); bone(P, c, [-0.1, 0.12, -0.26], [PI / 2, 0, 1.7]); P.add(ball(0.23, 16, 12), c, { at: [0, 0.42, 0.04], scale: [1, 0.95, 1] }).add(ball(0.13, 12, 8), c, { at: [0, 0.29, 0.15], scale: [1.1, 0.7, 0.9] }); for (const s of [-1, 1]) P.add(ball(0.068, 10, 8), 0x2a1a14, { at: [0.09 * s, 0.44, 0.21], scale: [1, 1.1, 0.6] }); },
  ice(P) { P.add(cyl(1, 1, 0.024, 44), 0xbfeaff, { at: [0, 0.012, 0] }).add(GEO.torus(0.97, 0.035, 6, 44), 0xf4fcff, { at: [0, 0.015, 0], rot: [PI / 2, 0, 0] }); for (const [x, z, l, r] of [[-0.3, 0.2, 0.5, 0.5], [0.2, 0.42, 0.34, 0.4], [0.34, -0.3, 0.6, 0.55], [-0.4, -0.42, 0.3, 0.6]]) P.add(new THREE.BoxGeometry(l, 0.01, 0.035), 0xffffff, { at: [x, 0.027, z], rot: [0, r, 0] }); },
  ink(P) { P.add(cyl(0.86, 0.9, 0.024, 36), 0x2c2440, { at: [0, 0.012, 0] }); for (let i = 0; i < 9; i++) { const a = i * 0.698, r = 0.12 + 0.07 * ((i * 5) % 3); P.add(cyl(r, r * 1.1, 0.022, 14), 0x2c2440, { at: [(0.88 - 0.02 * (i % 2)) * Math.sin(a), 0.011, 0.88 * Math.cos(a)] }); } P.add(cyl(0.22, 0.22, 0.01, 18), 0x574a78, { at: [-0.3, 0.028, -0.2], }).add(cyl(0.1, 0.1, 0.01, 14), 0x574a78, { at: [0.05, 0.028, -0.4] }); },
  ties(P) { for (let i = 0; i < 4; i++) P.add(GEO.torus(0.25 - 0.015 * i, 0.055, 6, 20), i % 2 ? 0xe4d5a8 : 0xf6ecd0, { at: [0, 0.08 + 0.11 * i, 0], rot: [PI / 2 + 0.16 * (i % 2 ? 1 : -1), 0, 0] }); P.add(ball(0.1, 10, 8), 0xf6ecd0, { at: [0.1, 0.3, 0.25] }); },
  glove(P) { P.add(ball(0.27, 18, 12), 0xe8433a, { scale: [1, 0.95, 1.12] }).add(ball(0.12, 10, 8), 0xe8433a, { at: [0.2, 0.06, -0.04] }).add(cyl(0.2, 0.2, 0.12, 16), 0xf4f0ea, { at: [0, 0, -0.28], rot: [PI / 2, 0, 0] }); },
  strip(P) { P.add(new THREE.BoxGeometry(0.17, 0.03, 0.34, 2, 1, 2), 0xf2e6c4); },
  tipbag(P) { P.add(cyl(0.15, 0.15, 0.19, 16), 0xf2e6c4, { rot: [0, 0, PI / 2] }).add(cyl(0.07, 0.07, 0.2, 10), 0xc9b88a, { rot: [0, 0, PI / 2] }); },
  halo(P) { P.add(GEO.torus(1, 0.03, 6, 48), 0x6fe89a, { rot: [PI / 2, 0, 0] }); },
};
const FLAT = new Set(['ice', 'ink', 'halo']), FLIES = { spine: 0, snow: 7, bone: 15, bubble: 1, seed: 12, wrap: 10, pot: 5 };
const LINKS = 11;
export class KitsFx {
  constructor(g) { this.g = g; this.group = new THREE.Group(); this.group.name = 'kits'; g.scene.add(this.group); this.proto = {}; this.shelf = {}; this.on3d = new Map(); this.worn = new Map(); this.long = new Map(); this.pips = new Map(); this.t = 0; g.onKit = (...a) => this.hear(...a); }
  _proto(k) { if (!this.proto[k]) { const P = new Pile(); MODELS[k](P); const m = P.mesh({ scale: 2.6, shadow: true }); m.castShadow = !FLAT.has(k); this.proto[k] = m; } return this.proto[k]; }
  /** one from the shelf, or a new one */
  take(k) { const L = (this.shelf[k] ||= []), m = L.pop() || this._proto(k).clone(); m.userData.k = k; m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0); this.group.add(m); return m; }
  give(m) { m.visible = false; this.group.remove(m); this.shelf[m.userData.k]?.push(m); }
  /** for a card or a picture */
  model(k) { return this._proto(k).clone(); }
  clear() {
    for (const m of this.on3d.values()) this.give(m); this.on3d.clear(); for (const [f, L] of this.long) { for (const m of L.all) L.beads ? this.group.remove(m) : this.give(m); if (f.anim?.hideHand === 'R') f.anim.hideHand = null; } this.long.clear();
    for (const W of this.worn.values()) for (const k in W) this.give(W[k]); this.worn.clear(); for (const L of this.pips.values()) this.group.remove(L.root); this.pips.clear(); for (const f of this.g.fighters) f.kitAct = null;
  }
  _keep(o, k) { let m = this.on3d.get(o); if (!m) { m = this.take(k); m.userData.t0 = this.t; this.on3d.set(o, m); } this.live.add(o); return m; }
  update(dt) {
    const g = this.g, K = g.kits, V = g.vfx; this.t += dt; const on = K.on && !g.replay?.playing; this.group.visible = on; this.live = new Set(); if (!on) return; const t = g.time;
    for (const s of K.shots) {
      const m = this._keep(s, s.kind), p = FLIES[s.kind], big = s.kind === 'bubble' ? Math.min(1, 0.35 + s.t * 3) * (1 + 0.06 * Math.sin(this.t * 9 + s.id)) : Math.min(1, 0.5 + s.t * 8); m.position.set(s.x, s.y + (s.kind === 'bubble' ? 0.1 * Math.sin(this.t * 3 + s.id) : 0), s.z); m.scale.setScalar(big * (s.solo && s.kind === 'spine' ? 0.8 : 1)); m.rotation.set(0, s.yaw, 0);
      if (s.kind === 'bone') { m.rotateX(PI / 2); m.rotateZ(this.t * p); } else if (p > 1) m.rotateX(this.t * p); if (s.kind === 'snow') m.position.y += 0.28 * Math.sin(Math.min(1, s.out / s.A.range) * PI);
      if (dt > 0 && V.rng.next() < dt * (LITE.on ? 14 : 34)) { if (s.kind === 'seed') V.emit('fire', { x: s.x, y: s.y, z: s.z, size: 0.13, life: 0.2, drag: 2, color: 0xff9a2e }); else if (s.kind !== 'bubble') V.emit('blob', { x: m.position.x, y: m.position.y, z: m.position.z, size: s.kind === 'spine' ? 0.07 : 0.12, life: 0.24, drag: 2, color: { spine: 0xcfe8a0, snow: 0xffffff, bone: 0xfff4dc, wrap: 0xf2e6c4, pot: 0xc9a2f0 }[s.kind] }); }
      if (s.lob) this._mark(s);
    }
    for (const Z of K.zones) { const m = this._keep(Z, Z.kind), a = Z.life - Z.t, k = Math.min(1, a * 5) * Math.min(1, Z.t * 2.5); m.position.set(Z.x, Z.y + 0.035, Z.z); m.scale.set(Z.r * k, 1, Z.r * k); m.rotation.y = Z.id; if (dt > 0 && Z.kind === 'ink' && V.rng.next() < dt * 5) { const q = V.rng.range(0, 6.28), r = V.rng.range(0, Z.r * 0.8); V.emit('blob', { x: Z.x + Math.cos(q) * r, y: Z.y + 0.08, z: Z.z + Math.sin(q) * r, vy: 0.9, size: 0.1, life: 0.4, drag: 2, color: 0x2c2440 }); } }
    for (const P of K.puts) this._stand(P, dt);
    for (const [o, m] of this.on3d) if (!this.live.has(o)) { this.give(m); this.on3d.delete(o); }
    for (const f of g.fighters) { if (f.enemy || !f.model) continue; this._wear(f, dt); this._long(f); if (!f.isBot) this._pips(f); }
    for (const [f, W] of [...this.worn]) if (!g.fighters.includes(f)) { for (const k in W) this.give(W[k]); this.worn.delete(f); }
    for (const [f, L] of [...this.pips]) if (!g.fighters.includes(f)) { this.group.remove(L.root); this.pips.delete(f); }
  }
  /** where a thrown pot will land */
  _mark(s) { const m = this._keep(s.mark ||= { s }, 'halo'), k = s.A.splash * (0.55 + 0.45 * s.t / s.A.fly); m.position.set(s.x1, s.y1 + 0.02, s.z1); m.scale.set(k, 1, k); }
  _stand(P, dt) {
    const m = this._keep(P, P.kind), a = P.t, left = P.Q.life - a, pop = a < 0.3 ? 1.25 * Math.sin(Math.min(1, a / 0.24) * 1.7) : 1, k = Math.max(0.02, pop * Math.min(1, left * 4)), w = this.t; m.position.set(P.x, P.y + 0.02, P.z); m.rotation.set(0, P.yaw, 0);
    if (P.kind === 'pup') { const s = 1 + 0.05 * Math.sin(w * 7) + (P.kick > this.t ? 0.2 * (P.kick - this.t) / 0.15 : 0); m.scale.set(k / Math.sqrt(s), k * s, k / Math.sqrt(s)); }
    else if (P.kind === 'scare') { m.rotation.z = 0.07 * Math.sin(w * 3 + P.id); m.scale.setScalar(k * 1.12); }
    else { const s = 1 + 0.07 * Math.sin(w * 5); m.scale.set(k * 1.15 / Math.sqrt(s), k * 1.15 * s, k * 1.15 / Math.sqrt(s)); const h = this._keep(P.halo ||= { P }, 'halo'); h.position.set(P.x, P.y + 0.04, P.z); const r = P.Q.r * Math.min(1, a * 4) * (0.96 + 0.04 * Math.sin(w * 5)); h.scale.set(r, 1, r); if (dt > 0 && this.g.vfx.rng.next() < dt * 5) { const q = this.g.vfx.rng.range(0, 6.28), d = this.g.vfx.rng.range(0.4, P.Q.r); this.g.vfx.emit('heart', { x: P.x + Math.cos(q) * d, y: P.y + 0.2, z: P.z + Math.sin(q) * d, vy: 1.1, size: 0.15, life: 0.7, color: 0x6fe89a, grow: 0.05 }); } }
  }
  /** what somebody has on him: the bubble, the bandage round his feet, himself as a heap of bones */
  _wear(f, dt) {
    let W = this.worn.get(f); const E = f.effects, vis = f.alive && f.state !== 'dead', k = f._sz || 1, need = { heap: vis && E.has('apart'), ties: vis && E.has('wrap'), coat: vis && !!f.coat }; if (!W) { if (!need.heap && !need.ties && !need.coat) return this._trail(f, dt); this.worn.set(f, (W = {})); } const p = f.model.position;
    for (const n in need) { if (need[n] && !W[n]) W[n] = n === 'coat' ? this._coat() : this.take(n); else if (!need[n] && W[n]) { this.give(W[n]); delete W[n]; } }
    if (W.heap) { const q = f.body.translation(), w = this.t * 40; W.heap.position.set(q.x + 0.02 * Math.sin(w), q.y - 0.66 + 0.03 * Math.abs(Math.sin(w * 0.7)), q.z); W.heap.rotation.y = f.yaw + 0.1 * Math.sin(w * 0.5); W.heap.scale.setScalar(k * 1.2); }
    if (W.ties) { W.ties.position.copy(p); W.ties.rotation.y = this.t * 0.6; W.ties.scale.setScalar(k * 1.1); }
    if (W.coat) { const c = f.body.translation(), u = 1 + 0.03 * Math.sin(this.t * 6), low = f.coat.hp / f.coat.max; W.coat.position.set(c.x, c.y + 0.12, c.z); W.coat.scale.set(0.86 * k * u, 0.98 * k / u, 0.86 * k * u); W.coat.visible = f.coat.t > 1 || Math.sin(this.t * 26) > -0.2; if (low < 0.5) W.coat.rotation.z = 0.1 * Math.sin(this.t * 30); }
    this._trail(f, dt);
  }
  _coat() { const L = (this.shelf.coat ||= []), S = this.g.sigs, m = L.pop() || new THREE.Mesh(S.geo.ball, (this.film ||= Object.assign(S.mat.bubble.clone(), { opacity: 0.24 }))); m.userData.k = 'coat'; m.castShadow = false; m.visible = true; this.group.add(m); return m; }
  _trail(f, dt) {
    if (!(dt > 0) || !f.alive) return; const V = this.g.vfx, r = V.rng, p = f.model.position, E = f.effects; if (f.kitQ && f.kitQ.k !== 'hueso' && r.next() < dt * 50) V.puff(p.x, p.y + 0.2, p.z, { count: 1, color: { titan: 0xd9c49a, relampago: 0x6fd8ff, croco: 0xd9c49a, pulpo: 0x2c2440, calabaza: 0xf0d070 }[f.kitQ.k] || 0xffffff, size: 0.3, speed: 0.6 });
    if (E.has('ink') && r.next() < dt * 9) V.emit('blob', { x: p.x + r.range(-0.3, 0.3), y: p.y + 0.5, z: p.z + r.range(-0.3, 0.3), vy: -1, size: 0.09, life: 0.35, drag: 1, color: 0x2c2440 }); if (E.has('chill') && r.next() < dt * 9) V.emit('blob', { x: p.x + r.range(-0.3, 0.3), y: p.y + 1.1, z: p.z + r.range(-0.3, 0.3), vy: -0.5, size: 0.08, life: 0.5, drag: 2, color: 0xd8f4ff });
    if (E.has('turbo') && r.next() < dt * 16) V.puff(p.x, p.y + 1.5, p.z, { count: 1, color: 0xffffff, size: 0.2, speed: 1 }); if (E.has('tombcurse') && r.next() < dt * 7) V.emit('blob', { x: p.x + r.range(-0.35, 0.35), y: p.y + 0.3, z: p.z + r.range(-0.35, 0.35), vy: 1.4, size: 0.1, life: 0.6, drag: 1, color: 0x3fc0b0 });
  }
  /** what is longer than his arm: a tentacle, a bandage, a glove on a spring */
  _long(f) {
    const K = f.kitA, A = K?.A, st = A?.style, show = K && (st === 'whip' || st === 'lash' || st === 'spring') && f.model.visible; let L = this.long.get(f); if (!show) { if (L) { for (const m of L.all) L.beads ? this.group.remove(m) : this.give(m); if (L.st !== 'lash' && f.anim.hideHand === 'R') f.anim.hideHand = null; this.long.delete(f); } return; }
    if (!L) { const S = this.g.sigs; L = { st, all: [], beads: st !== 'lash' }; if (st === 'whip') { const c = f.clayColor('body'), P = (this.arm ||= {})[c] ||= Object.assign(S.mat.snow.clone(), { onBeforeCompile: S.mat.snow.onBeforeCompile, customProgramCacheKey: S.mat.snow.customProgramCacheKey }); P.color.set(c); for (let i = 0; i < 18; i++) L.all.push(this._bead(S.geo.bead, P)); for (let i = 0; i < 6; i++) L.all.push(this._bead(S.geo.bead, S.mat.bone)); f.anim.hideHand = 'R'; } else if (st === 'spring') { for (let i = 0; i < LINKS - 1; i++) L.all.push(this._bead(S.geo.coil, S.mat.steel)); const gl = this._proto('glove').clone(); this.group.add(gl); L.all.push(gl); f.anim.hideHand = 'R'; } else { for (let i = 0; i < LINKS - 1; i++) L.all.push(this.take('strip')); L.all.push(this.take('tipbag')); } this.long.set(f, L); }
    const t = K.t, w = A.wind, reach = (K.end ?? A.reach) * (f.effects?.mod('reach') ?? 1), sz = f._sz || 1; f.handPos('R', _a); const c = f.body.translation(), back = Math.max(0, (t - w - 0.08) / Math.max(0.1, A.dur - w - 0.16)); const y = c.y + 0.16;
    if (st === 'whip') { const u = Math.min(1, Math.max(0, (t - w + 0.1) / 0.16)), a = f.yaw - 1.35 + 2.7 * u, e = Math.min(1, Math.max(0, (t - w + 0.13) / 0.08)) * (1 - Math.min(1, back)); L.all.forEach((m, i) => { const suck = i >= 18, s = suck ? 0.3 + (i - 18) * 0.13 : (i + 1) / 18, b = a - (0.95 - 1.25 * u) * s * s, r = reach * s * e, q = Math.min(1, s * 1.8 * e + 0.05), th = 0.17 - 0.1 * s; m.position.set(_a.x + (c.x + Math.sin(b) * r - _a.x) * q, _a.y + (y - _a.y) * s - (suck ? th * 0.75 : 0), _a.z + (c.z + Math.cos(b) * r - _a.z) * q); m.scale.setScalar(e > 0.02 ? sz * (suck ? th * 0.62 : th * 1.06) : 0.001); }); return; }
    const e = Math.min(1, Math.max(0, (t - w + 0.06) / 0.07)) * (1 - Math.min(1, back)), dx = Math.sin(K.yaw), dz = Math.cos(K.yaw), l = Math.max(0.12, reach * e); _v.set(c.x + dx * l, y, c.z + dz * l); if (e <= 0) _v.copy(_a).add(_w.set(dx * 0.12, 0, dz * 0.12));
    L.all.forEach((m, i) => { const s = (i + 1) / LINKS, last = i === LINKS - 1; m.position.lerpVectors(_a, _v, last ? 1 : s); if (st === 'lash') { const wv = Math.sin(s * 9 - t * 40) * 0.13 * (1 - s) * e; m.position.y += wv; m.rotation.set(0, K.yaw, 0); if (!last) { m.scale.set(sz, 1, Math.max(0.05, l / LINKS / 0.3)); m.rotateX(-0.6 * Math.cos(s * 9 - t * 40) * (1 - s) * e); } else m.scale.setScalar(sz); } else { m.quaternion.setFromUnitVectors(_z, _w.copy(_v).sub(_a).normalize()); m.scale.setScalar(last ? sz * 1.1 : 1.25 * sz); } });
  }
  _bead(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = !LITE.on; this.group.add(m); return m; }
  /** your shots, as a row of dots at your feet */
  _pips(f) {
    const n = f.kit?.atk.clip || 0, show = n > 1 && f.alive && f.state === 'normal' && this.g.match?.state === 'fight' && !f.arm; let L = this.pips.get(f); if (!L) { if (!show) return; const D = (this.disc ||= new THREE.CircleGeometry(0.085, 14).rotateX(-PI / 2)), B = (this.black ||= new THREE.MeshBasicMaterial({ color: 0x2a1a14 })), C = (this.pipc ||= {})[f.color.getHex()] ||= new THREE.MeshBasicMaterial({ color: f.color.clone().lerp(new THREE.Color(1, 1, 1), 0.45) }), root = new THREE.Group(), all = []; for (let i = 0; i < n; i++) { const b = new THREE.Mesh(D, B), d = new THREE.Mesh(D, C); b.scale.setScalar(1.35); d.position.y = 0.012; const o = new THREE.Group(); o.position.x = (i - (n - 1) / 2) * 0.27; o.add(b, d); root.add(o); all.push(d); } this.group.add(root); this.pips.set(f, (L = { root, all })); }
    L.root.visible = show; if (!show) return; const p = f.model.position; L.root.position.set(p.x, p.y + 0.06, p.z + 0.62); L.all.forEach((d, i) => { const k = Math.min(1, Math.max(0, f.ammo - i)); d.visible = k > 0.03; d.scale.setScalar(k >= 1 ? 1 : 0.75 * k); });
  }

  // ------------------------------------------------------------------ heard, felt and thrown about
  act(f, style, dur, wind = 0.1) { f.kitAct = { style, dur, wind, t0: this.g.time, n: 0 }; }
  hear(ev, f, x = {}) {
    const g = this.g, A = g.audio, V = g.vfx, c = f.center(new THREE.Vector3()), me = !f.isBot, at = x.s || c;
    if (ev === 'attack') { const s = x.A.style, S = { knee: ['punch_swing', 0.8, 0.8], fling: ['throw', 0.7, 1.4], over: ['throw', 0.8, 1], spring: ['windmill_creak', 0.5, 2.2], bite: ['effort_grunt', 0.5, 0.7], peck: ['punch_swing', 0.4, 1.8], lob: ['throw', 0.8, 0.8], whip: ['punch_swing', 0.9, 0.65], spray: ['pop', 0.45, 1.5], lash: ['punch_swing', 0.8, 1.35], spit: ['pop', 0.7, 0.7] }[s]; if (S) A.play(S[0], { pos: c, vol: S[1], pitch: S[2] }); f.anim.faces.push(s === 'spray' || s === 'lob' ? 'focus' : 'roar', Math.min(0.5, x.A.dur), 4); }
    else if (ev === 'empty') { if (me && g.time - (f.kitClick ?? -9) > 0.35) { f.kitClick = g.time; A.play('ui_back', { vol: 0.35 }); f.anim.squashV -= 1; } }
    else if (ev === 'blow') { if (x.A.style === 'spring') A.play('bounce_pad', { pos: c, vol: 0.6, pitch: 1.5 }); else if (x.A.style === 'bite') A.play('crate_hit', { pos: c, vol: 0.45, pitch: 1.6 }); else if (x.A.style === 'lash') { A.play('balloon_pop', { pos: c, vol: 0.4, pitch: 1.5 }); } }
    else if (ev === 'hit') this._hit(f, x);
    else if (ev === 'tip') { const q = x.on.center(new THREE.Vector3()); V.stars(q, 4); if (me) g.ui?.toast?.(f, 'THE TIP!', 'combo'); }
    else if (ev === 'behind') { if (me && g.time - (f.kitBack ?? -9) > 1.2) { f.kitBack = g.time; g.ui?.toast?.(f, 'BACKSTAB!', 'combo'); } }
    else if (ev === 'miss' || ev === 'stop') { const s = x.s; if (!s) return; if (s.kind === 'bubble') { A.play('pop', { pos: s, vol: 0.4, pitch: 1.5 }); for (let i = 0; i < 5; i++) V.emit('blob', { x: s.x, y: s.y, z: s.z, vx: V.rng.range(-2, 2), vy: V.rng.range(0, 2), vz: V.rng.range(-2, 2), size: 0.08, life: 0.25, drag: 4, color: 0xaee6ff }); } else if (ev === 'miss') V.puff(s.x, s.y, s.z, { count: 2, color: { snow: 0xffffff, spine: 0xcfe8a0, bone: 0xfff4dc, seed: 0xff9a2e, wrap: 0xf2e6c4 }[s.kind] || 0xffffff, size: 0.16, speed: 1.2 }); if (s.kind === 'snow') V.puff(s.x, s.y, s.z, { count: 7, color: 0xffffff, size: 0.2, speed: 2.4 }); }
    else if (ev === 'burst') { const s = x.s; A.play('splat', { pos: s, vol: 0.8, pitch: 0.9 }); A.play('crate_break', { pos: s, vol: 0.35, pitch: 1.8 }); V.puff(s.x1, s.y1 + 0.2, s.z1, { count: LITE.on ? 9 : 16, color: 0xc9a2f0, size: 0.36, speed: 3.4, flat: true }); V.chunks(s.x1, s.y1 + 0.2, s.z1, 0x8a5ac0, 5); g.sigs.wave(s.x1, s.y1 + 0.05, s.z1, 0, 6.283, x.r, 0xc9a2f0); g.camera.shake(0.1); }
    else if (ev === 'quick') this._quick(f, x, c, me);
    else if (ev === 'bump' || ev === 'roll') { const q = x.on.center(new THREE.Vector3()); A.play('body_impact', { pos: q, vol: 1, pitch: 0.65 }); A.play('bounce_pad', { pos: q, vol: 0.7, pitch: 0.7 }); V.stars(q, 5); g.hitStop(0.11); g.camera.shake(0.5); g.camera.punch(0.06); f.anim.squashV += 6; if (ev === 'roll') { f.jolt = { x: 1, z: 0, a: 1 }; V.puff(c.x, c.y - 0.5, c.z, { count: 12, color: 0xd9c49a, size: 0.34, speed: 3.5, flat: true }); } }
    else if (ev === 'coat') { A.play('gulp', { pos: c, vol: 0.7, pitch: 1.4 }); A.play('powerup_pickup', { pos: c, vol: 0.5, pitch: 1.3 }); f.anim.squashV += 3; }
    else if (ev === 'coated') { A.play('bomb_bounce', { pos: c, vol: 0.7, pitch: 1.7 }); f.anim.squashV += 2; V.puff(c.x, c.y, c.z, { count: 4, color: 0xaee6ff, size: 0.18, speed: 2 }); }
    else if (ev === 'uncoat') { A.play('balloon_pop', { pos: c, vol: x.pop ? 0.9 : 0.45, pitch: 0.9 }); V.puff(c.x, c.y, c.z, { count: 9, color: 0xaee6ff, size: 0.2, speed: 3 }); }
    else if (ev === 'together') { A.play('crate_hit', { pos: c, vol: 0.8, pitch: 1.7 }); A.play('jump', { pos: c, vol: 0.7, pitch: 0.8 }); V.chunks(c.x, c.y - 0.3, c.z, 0xfff4dc, 6); g.sigs.wave(c.x, c.y - 0.6, c.z, 0, 6.283, 1.5, 0xfff4dc); f.anim.squashV += 7; f.anim.faces.push('laugh', 0.8, 5); }
    else if (ev === 'flap') { A.play('punch_swing', { pos: c, vol: 0.8, pitch: 0.6 }); A.play('jump', { pos: c, vol: 0.6, pitch: 1.5 }); for (let i = 0; i < 6; i++) V.emit('blob', { x: c.x + V.rng.range(-0.4, 0.4), y: c.y, z: c.z + V.rng.range(-0.4, 0.4), vx: V.rng.range(-1, 1), vy: -0.6, vz: V.rng.range(-1, 1), size: 0.12, life: 0.7, drag: 2, color: i % 2 ? 0xffffff : 0xffb43a }); f.anim.squashV += 3; this.act(f, 'show', 0.25); }
    else if (ev === 'slip') { A.play('ledge_slip', { pos: c, vol: 0.6 }); f.anim.faces.push('shock', 0.7, 6); if (me) g.ui?.toast?.(f, 'WHOOOA!', 'combo'); }
    else if (ev === 'inked') { A.play('splat', { pos: c, vol: 0.5, pitch: 0.7 }); f.anim.faces.push('ouch', 0.5, 4); }
    else if (ev === 'pup') { x.q.kick = this.t + 0.15; A.play('throw', { pos: x.q, vol: 0.4, pitch: 1.9 }); }
    else if (ev === 'boo') { const q = x.q; A.play('explosion', { pos: q, vol: 0.75, pitch: 1.35 }); A.play('crate_break', { pos: q, vol: 0.7, pitch: 0.8 }); for (let i = 0; i < 18; i++) V.emit(i % 3 ? 'blob' : 'fire', { x: q.x, y: q.y + 0.8, z: q.z, vx: V.rng.range(-5, 5), vy: V.rng.range(1, 6), vz: V.rng.range(-5, 5), size: 0.2, life: 0.5, drag: 3, color: i % 2 ? 0xf0d070 : 0xff8a22 }); V.chunks(q.x, q.y + 1, q.z, 0xff8a22, 7); g.sigs.wave(q.x, q.y + 0.1, q.z, 0, 6.283, q.Q.r, 0xff9a3a); g.camera.shake(0.4); if (me) g.ui?.toast?.(f, 'BOO!', 'sig'); }
    else if (ev === 'unput') { const q = x.q; A.play('pop', { pos: q, vol: 0.6, pitch: 0.8 }); V.puff(q.x, q.y + 0.4, q.z, { count: 7, color: { pup: 0x5fbf4a, shroom: 0x5fd08a, scare: 0xf0d070 }[q.kind], size: 0.24, speed: 2 }); }
    else if (ev === 'healing') { V.emit('heart', { x: c.x, y: c.y + 0.9, z: c.z, vy: 1.3, size: 0.2, life: 0.6, color: 0x6fe89a, grow: 0.1 }); A.play('gem', { pos: c, vol: 0.25, pitch: 1.2 }); }
    else if (ev === 'clang') { A.play('bell', { pos: c, vol: 0.45, pitch: 1.5 }); V.spark(c.x, c.y + 0.2, c.z); }
    else if (ev === 'prick') { const q = x.on.center(new THREE.Vector3()); A.play('balloon_pop', { pos: q, vol: 0.45, pitch: 1.5 }); x.on.hitFlash = 0.6; if (!x.on.isBot) g.ui?.toast?.(x.on, 'OUCH!', 'combo'); }
    else if (ev === 'ate') { A.play('bomb_bounce', { pos: c, vol: 0.35, pitch: 1.9 }); }
    else if (ev === 'tomb') { const q = x.on.center(new THREE.Vector3()); A.play('windmill_creak', { pos: q, vol: 0.8, pitch: 0.6 }); V.burst(q.x, q.y + 0.4, q.z, 0x3fc0b0); x.on.anim.faces.push('shock', 1, 6); if (!x.on.isBot) g.ui?.toast?.(x.on, 'CURSED!', 'combo'); }
    else if (ev === 'thing') { A.play('crate_hit', { pos: x.at, vol: 0.7 }); V.impact(x.at.x, x.at.y, x.at.z, 40, null, null); }
  }
  _hit(f, { on: o, A: K, dir, strong, dmg }) {
    const g = this.g, A = g.audio, V = g.vfx, q = o.center(new THREE.Vector3()), big = strong || dmg > 105, s = K.style; V.impact(q.x, q.y + 0.1, q.z, dmg * (big ? 2 : 1.5), dir, o.clayColor('body')); o.hitFlash = big ? 1 : 0.7; g.splat?.(o, dir, big ? 2 : 1); if (big) o.jolt = { x: dir.z, z: -dir.x, a: strong ? 1 : 0.5 };
    A.play(big ? 'punch_hit_heavy' : 'punch_hit', { pos: q, vol: big ? 1 : Math.min(0.9, 0.45 + dmg / 150), pitch: s === 'peck' ? 1.5 : s === 'whip' ? 1.15 : 1 }); if (s === 'whip' || s === 'over' && f.kit?.ak === 'yeti') A.play('splat', { pos: q, vol: 0.55, pitch: 1.3 }); if (s === 'over' && f.kit?.ak === 'hueso') A.play('crate_hit', { pos: q, vol: 0.6, pitch: 1.8 });
    g.hitStop(strong ? 0.1 : big ? 0.07 : dmg > 55 ? 0.04 : 0.018); g.camera.shake(strong ? 0.42 : big ? 0.28 : 0.1); if (big) { g.camera.kick(new THREE.Vector3(dir.x, 0, dir.z), strong ? 1.4 : 0.7); V.stars(q, 3); } if (strong) { g.camera.punch(0.05); f.anim.faces.push('laugh', 0.6, 3); } g.rumble(o, big ? 0.9 : 0.35, 100); g.rumble(f, big ? 0.45 : 0.2, 60); if (K.heal) V.emit('heart', { x: q.x, y: q.y + 0.5, z: q.z, vx: -dir.x * 3, vy: 1.6, vz: -dir.z * 3, size: 0.17, life: 0.5, color: 0xff6a7a, grow: 0.1 });
  }
  _quick(f, { k, Q, p }, c, me) {
    const g = this.g, A = g.audio, V = g.vfx, act = QUICK_ACT[k]; if (act) this.act(f, act, Q.dur || 0.42, 0.12); if (me) g.ui?.toast?.(f, Q.name + '!', 'sig'); f.anim.faces.push(k === 'calabaza' || k === 'hueso' ? 'laugh' : 'roar', 0.6, 5); f.anim.squashV += 4;
    if (k === 'titan') { A.play('effort_grunt', { who: voiceOf(f), pos: c, vol: 1 }); A.play('punch_swing', { pos: c, vol: 1, pitch: 0.55 }); }
    else if (k === 'relampago') { A.play('punch_swing', { pos: c, vol: 1, pitch: 1.5 }); V.burst(c.x, c.y, c.z, 0x6fd8ff); }
    else if (k === 'croco') { A.play('effort_grunt', { who: voiceOf(f), pos: c, vol: 1 }); A.play('punch_swing', { pos: c, vol: 0.9, pitch: 0.7 }); }
    else if (k === 'hueso') { A.play('crate_break', { pos: c, vol: 0.9, pitch: 1.6 }); V.chunks(c.x, c.y, c.z, 0xfff4dc, 9); }
    else if (k === 'gallo') { A.play('windmill_creak', { pos: c, vol: 1, pitch: 2.1 }); A.play('effort_grunt', { who: voiceOf(f), pos: c, vol: 0.9 }); g.sigs.wave(c.x, c.y - 0.2, c.z, 0, 6.283, Q.r, 0xffe25a); g.sigs.wave(c.x, c.y - 0.55, c.z, 0, 6.283, Q.r * 0.75, 0xffb43a); g.camera.shake(0.3); V.puff(c.x, c.y - 0.4, c.z, { count: 16, color: 0xffffff, size: 0.3, speed: 5, flat: true }); }
    else if (k === 'pulpo') { A.play('splat', { pos: c, vol: 1, pitch: 0.6 }); V.puff(p.x, p.y, p.z, { count: 14, color: 0x2c2440, size: 0.36, speed: 2.4 }); }
    else if (k === 'yeti') { A.play('crate_hit', { pos: c, vol: 0.9, pitch: 1.9 }); A.play('gem', { pos: c, vol: 0.6, pitch: 0.7 }); V.puff(c.x, c.y - 0.5, c.z, { count: 14, color: 0xffffff, size: 0.3, speed: 4, flat: true }); }
    else if (k === 'robot') { A.play('windmill_creak', { pos: c, vol: 0.8, pitch: 1.9 }); A.play('powerup_pickup', { pos: c, vol: 0.7, pitch: 1.2 }); V.puff(c.x, c.y + 0.8, c.z, { count: 9, color: 0xffffff, size: 0.28, speed: 2 }); }
    else if (k === 'faraon') A.play('throw', { pos: c, vol: 1, pitch: 1.2 });
    else if (k === 'calabaza') { A.play('jump', { pos: c, vol: 0.9, pitch: 0.9 }); V.puff(p.x, p.y - 0.3, p.z, { count: 9, color: 0xf0d070, size: 0.26, speed: 2.4 }); }
    else if (k === 'cacto' || k === 'hongo') { A.play('pop', { pos: c, vol: 0.9, pitch: 0.7 }); A.play('stamp', { pos: c, vol: 0.5, pitch: 1.2 }); }
  }
  /** what the animator is told (fighter._animState): his attack, or the quick move */
  static pose(f) { const K = f.kitA, a = f.kitAct, t = f.game.time; if (a && t >= a.t0 && t - a.t0 < a.dur) return { t: t - a.t0, wind: a.wind, dur: a.dur, style: a.style, n: a.n }; return K ? { t: K.t, wind: K.A.wind, dur: K.A.dur, style: K.A.style, n: K.n } : null; }
}
export { kitPose };
/** how somebody went, by the attack that did it (ui.js howLine) */
export const KIT_KO = { 'FLYING KNEE': '{a} kneed {b} out!', 'THREE SPINES': '{a} made a pincushion of {b}!', 'LITTLE BROTHER': '{a}\'s little brother got {b}!', SNOWBALLS: '{a} snowballed {b}!', 'SPRING FIST': '{a} sprang {b} into next week!', 'FETCH!': '{a} threw a bone at {b}!', CHOMP: '{a} took a bite out of {b}!', 'PECK PECK': '{a} pecked {b} to pieces!', 'SPORE POTS': '{a} potted {b}!', 'LONG SLAP': '{a} slapped {b} from over there!', BUBBLES: '{a} bubbled {b} away!', 'BANDAGE WHIP': '{a} whipped {b}!', 'HOT SEEDS': '{a} spat {b} out!', 'BELLY BUMP': '{a} bellied {b} away!', SWITCHEROO: '{a} ran {b} through!', 'FALL APART': '{a} tripped {b} with himself!', 'DEATH ROLL': '{a} rolled {b}!', 'WAKE UP!': '{a} shouted {b} down!', WRAP: '{a} wrapped {b} up!', SCARECROW: '{b} was scared to bits by {a}!' };
