// What the weapons look and sound like (rules: weapons.js). Every one is a big lump of clay with one clear outline, sits in
// his right hand, leaves a smear when it is swung and falls apart when it is used up. Procedural clay, no files.
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { Pile, ball, cyl, lathe } from '../render/shapes.js';
import { solid } from '../render/lite.js';
import { armPose } from './armPose.js';

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _w = new THREE.Vector3(), _a = new THREE.Vector3();
/** each stands on its grip (origin), along +Y. len = where its far end is (m) */
const MODELS = {
  hammer(P) { P.add(cyl(0.055, 0.065, 1.0, 12), 0xc98a4a, { at: [0, 0.36, 0] }).add(cyl(0.075, 0.075, 0.12, 12), 0x5a3a24, { at: [0, -0.1, 0] }).add(cyl(0.27, 0.27, 0.62, 22), 0xe8433a, { at: [0, 0.92, 0], rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) P.add(cyl(0.31, 0.31, 0.13, 22), 0xffd24a, { at: [0, 0.92, 0.33 * s], rot: [Math.PI / 2, 0, 0] }).add(cyl(0.2, 0.2, 0.03, 18), 0xfff0c0, { at: [0, 0.92, 0.405 * s], rot: [Math.PI / 2, 0, 0] }); return 1.2; },
  bat(P) { P.add(lathe([[0.0, -0.2], [0.085, -0.19], [0.085, -0.13], [0.045, -0.1], [0.05, 0.25], [0.105, 0.75], [0.135, 1.02], [0.11, 1.16], [0, 1.2]], 20), 0xe0a860).add(cyl(0.058, 0.055, 0.26, 14), 0xd8402a, { at: [0, 0.03, 0] }).add(cyl(0.13, 0.121, 0.06, 18), 0xd8402a, { at: [0, 0.9, 0] }); return 1.2; },
  fish(P) { P.add(ball(0.2, 18, 12), 0x5aa6d8, { at: [0, 0.62, 0], scale: [0.62, 2.3, 1.05] }).add(ball(0.18, 16, 10), 0xe8f4f8, { at: [0, 0.6, 0.06], scale: [0.6, 2.1, 0.95] }).add(cyl(0.07, 0.05, 0.3, 10), 0x4a90c4, { at: [0, 0.04, 0] }); for (const s of [-1, 1]) P.add(ball(0.14, 10, 8), 0xff8a5a, { at: [0, -0.12, 0.12 * s], scale: [0.25, 1.1, 0.8], rot: [0.7 * s, 0, 0] }).add(ball(0.075, 10, 8), 0xffffff, { at: [0.1 * s, 0.94, 0.02] }).add(ball(0.036, 8, 6), 0x18121a, { at: [0.165 * s, 0.95, 0.03] }); P.add(ball(0.13, 10, 8), 0xff8a5a, { at: [0, 0.62, -0.22], scale: [0.25, 1.4, 0.8] }).add(ball(0.06, 10, 8), 0xe86a7a, { at: [0, 1.07, 0.03], scale: [1.4, 0.6, 1] }); return 1.1; },
  pan(P) { P.add(cyl(0.045, 0.05, 0.5, 10), 0x8a4a2a, { at: [0, 0.12, 0] }).add(cyl(0.03, 0.03, 0.16, 8), 0x9aa0aa, { at: [0, 0.42, 0] }).add(cyl(0.35, 0.31, 0.09, 30), 0x3f4450, { at: [0, 0.8, 0], rot: [Math.PI / 2, 0, 0] }).add(GEO.torus(0.345, 0.045, 10, 30), 0x5c6472, { at: [0, 0.8, 0.045] }).add(ball(0.2, 14, 8), 0xffffff, { at: [0.03, 0.8, 0.075], scale: [1.05, 0.95, 0.16] }).add(ball(0.09, 12, 8), 0xffb52a, { at: [0.05, 0.82, 0.12], scale: [1, 1, 0.55] }); return 1.15; },
  plunger(P) { P.add(cyl(0.11, 0.11, 0.62, 18), 0x4a7fd0, { at: [0, 0.2, 0] }).add(cyl(0.13, 0.13, 0.08, 18), 0xffd24a, { at: [0, 0.5, 0] }).add(cyl(0.13, 0.13, 0.08, 18), 0xffd24a, { at: [0, -0.08, 0] }).add(cyl(0.045, 0.045, 0.22, 10), 0x5a3a24, { at: [0, 0.02, -0.17], rot: [0.3, 0, 0] }); return 0.9; },
  lolly(P) { P.add(GEO.capsule(0.05, 0.5, 4, 10), 0xe8c890, { at: [0, 0.1, 0], scale: [1.3, 1, 0.6] }).add(GEO.capsule(0.24, 0.42, 8, 20), 0x7fd4ff, { at: [0, 0.8, 0], scale: [1, 1, 0.55] }).add(GEO.capsule(0.245, 0.02, 8, 20), 0xff7ab0, { at: [0, 0.98, 0], scale: [1, 1.05, 0.56] }); for (const x of [-0.09, 0.09]) P.add(GEO.capsule(0.03, 0.36, 4, 8), 0xc8f0ff, { at: [x, 0.72, 0.135] }); return 1.25; },
  tube(P) { P.add(cyl(0.17, 0.17, 1.0, 20), 0x6fae4a, { at: [0, 0.25, 0] }).add(cyl(0.24, 0.17, 0.2, 20), 0x4f8a34, { at: [0, 0.82, 0] }).add(cyl(0.17, 0.24, 0.16, 20), 0x4f8a34, { at: [0, -0.3, 0] }).add(cyl(0.17, 0.17, 0.03, 18), 0x1c1a20, { at: [0, 0.915, 0] }).add(cyl(0.045, 0.045, 0.22, 10), 0x5a3a24, { at: [0, 0.02, -0.24] }); for (const y of [0.05, 0.45]) P.add(cyl(0.185, 0.185, 0.07, 20), 0xffd24a, { at: [0, y, 0] }); return 0.95; },
};
const RIB = 15;      // ribs of the smear
export class WeaponsFx {
  constructor(g) {
    this.g = g; this.group = new THREE.Group(); g.scene.add(this.group); this.proto = {}; this.on3d = new Map(); this.ribs = []; this.ropes = new Map(); this.seen = {};
    this.ringGeo = GEO.torus(0.55, 0.045, 6, 26); this.ringMat = solid({ color: 0xffffff, transparent: true, opacity: 0.85, emissive: 0xffe9a0, emissiveIntensity: 0.6 }); this.beam = new THREE.MeshBasicMaterial({ color: 0xfff2b8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    this.beamGeo = new THREE.CylinderGeometry(0.42, 0.62, 5, 18, 1, true); this.cup = new Pile().add(cyl(0.03, 0.03, 0.3, 8), 0xe8c890, { at: [0, 0.1, 0] }).add(lathe([[0.02, 0.3], [0.08, 0.28], [0.17, 0.36], [0.2, 0.5], [0.16, 0.5], [0, 0.4]], 18), 0xd8402a).mesh({ scale: 3 }); this.cord = new THREE.CylinderGeometry(0.022, 0.022, 1, 6); this.cordMat = solid({ color: 0xf4ecd8 });
    g.onArm = (...a) => this.hear(...a);
  }
  _proto(k) { if (!this.proto[k]) { const P = new Pile(), len = MODELS[k](P), m = P.mesh({ scale: 3.2, shadow: true }); m.castShadow = true; m.userData.len = len; this.proto[k] = m; } return this.proto[k]; }
  /** for a picture or a card */
  model(k) { return this._proto(k).clone(); }
  clear() { for (const o of this.on3d.values()) this.group.remove(o.root); this.on3d.clear(); for (const r of this.ropes.values()) this.group.remove(r); this.ropes.clear(); for (const r of this.ribs) r.visible = false; }
  _of(W) { let o = this.on3d.get(W); if (!o) { const root = new THREE.Group(), mesh = this.model(W.kind); root.add(mesh); const ring = new THREE.Mesh(this.ringGeo, this.ringMat), beam = new THREE.Mesh(this.beamGeo, this.beam); ring.rotation.x = Math.PI / 2; root.add(ring, beam); this.group.add(root); o = { root, mesh, ring, beam, t: 0, spin: this.g.vfx.rng.range(0, 6) }; this.on3d.set(W, o); } return o; }
  update(dt) {
    const L = this.g.arms.list; for (const [W, o] of [...this.on3d]) if (!L.includes(W)) { this.group.remove(o.root); this.on3d.delete(W); }
    let n = 0;
    for (const W of L) {
      const o = this._of(W), m = o.mesh, held = W.state === 'held'; o.t += dt; o.ring.visible = o.beam.visible = false; o.root.visible = true;
      if (held) {
        const f = W.f; if (!f.model) continue; const hide = !!f.holding || !f.model.visible; o.root.visible = !hide; o.root.position.set(0, 0, 0); if (hide) continue; const S = f.swing && { t: f.swing.t, wind: W.A.wind, dur: W.A.dur, style: W.A.style, n: f.swing.n }, k = f._sz || 1;
        this._put(m, f, armPose(W.A.style, S), k); if (W.uses === 1 && !S) m.rotateZ(0.05 * Math.sin(o.t * 26));
        if (S && W.A.style !== 'aim' && S.t > W.A.wind - 0.1 && S.t < W.A.wind + 0.11) this._smear(n++, f, W, S, k);
        this._rope(W, f, m); continue;
      }
      this._rope(W, null, null); const y = W.y; m.scale.setScalar(1.12);
      if (W.state === 'ground') { const bob = 0.1 * Math.sin(o.t * 3.2), left = 16 - W.t, blink = left < 3 && Math.sin(o.t * 22) > 0.2; o.root.position.set(W.x, y, W.z); m.position.set(0, 0.0 + bob, 0); m.quaternion.setFromAxisAngle(_up, o.spin + o.t * 1.6); m.rotateZ(0.42); m.translateY(-0.38); m.visible = !blink; o.ring.visible = o.beam.visible = true; o.ring.position.y = -0.27; o.beam.position.y = 2.1; const q = 1 + 0.08 * Math.sin(o.t * 5); o.ring.scale.set(q, q, 1); }
      else if (W.state === 'thrown') { o.root.position.set(W.x, y, W.z); m.visible = true; m.position.set(0, 0, 0); m.quaternion.setFromAxisAngle(_v.set(W.vz, 0, -W.vx).normalize(), o.t * 19); m.translateY(-0.5); if (dt > 0 && this.g.vfx.rng.next() < dt * 40) this.g.vfx.emit('blob', { x: W.x, y, z: W.z, vy: 0.3, size: 0.14, life: 0.3, drag: 2, color: 0xffffff }); }
      else { o.root.position.set(W.x, y, W.z); m.visible = true; m.position.set(0, 0, 0); m.quaternion.setFromAxisAngle(_up, o.spin + o.t * 5); m.rotateX(o.t * (W.sky ? 3 : 8)); m.translateY(-0.4); }
    }
    for (let i = n; i < this.ribs.length; i++) this.ribs[i].visible = false;
  }
  /** into the hand, pointing where the pose says */
  _put(m, f, P, k) {
    f.handPos('R', _v); m.position.copy(_v); _w.set(P.d[0], P.d[1], P.d[2]).normalize().applyQuaternion(f.model.quaternion); m.quaternion.setFromUnitVectors(_up, _w); m.visible = true;
    _q.setFromAxisAngle(_up, f.yaw); m.quaternion.multiply(_q); m.scale.setScalar(k * 1.06);
  }
  /** the smear of a swing: where the thing was a moment ago, as one flat sickle of clay (solid: the shadow pass would paint a see-through one black) */
  _smear(i, f, W, S, k) {
    let R = this.ribs[i]; if (!R) { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RIB * 6), 3)); for (let j = 0; j + 1 < RIB; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); g.setIndex(idx); R = this.ribs[i] = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); R.frustumCulled = false; this.group.add(R); }
    const a = R.geometry.attributes.position.array, len = this._proto(W.kind).userData.len * k * 1.06, now = armPose(W.A.style, S), arm = 0.55 * k; f.handPos('R', _a);
    for (let j = 0; j < RIB; j++) { const P = armPose(W.A.style, { ...S, t: Math.max(0, S.t - j * 0.0058) }); for (let s = 0; s < 2; s++) { _w.set(P.d[0], P.d[1], P.d[2]).normalize().multiplyScalar(len * (s ? 1.02 : 0.42 + 0.6 * j / (RIB - 1))); _v.set((P.R[0] - now.R[0]) * arm, (P.R[1] - now.R[1]) * arm, (P.R[2] - now.R[2]) * arm).add(_w).applyQuaternion(f.model.quaternion).add(_a); a.set([_v.x, _v.y, _v.z], (j * 2 + s) * 3); } }
    R.geometry.attributes.position.needsUpdate = true; R.material.color.set(W.A.color).lerp(new THREE.Color(1, 1, 1), 0.65); R.visible = true;
  }
  _rope(W, f, m) {
    if (W.kind !== 'plunger') return; let r = this.ropes.get(W); const R = W.rope; if (!r) { r = new THREE.Group(); r.add(this.cup.clone(), new THREE.Mesh(this.cord, this.cordMat)); this.group.add(r); this.ropes.set(W, r); } const [cup, cord] = r.children;
    if (!f) { r.visible = false; return; } r.visible = m.visible; f.handPos('R', _a); _w.set(Math.sin(f.yaw), 0.04, Math.cos(f.yaw)).normalize(); _a.addScaledVector(_w, 0.5);
    if (!R) { cup.position.copy(_a); cup.quaternion.setFromUnitVectors(_up, _w); cord.visible = false; return; }
    _v.set(R.x, R.y, R.z); cup.position.copy(_v); _w.copy(_v).sub(_a); const l = Math.max(0.05, _w.length()); _w.divideScalar(l); cup.quaternion.setFromUnitVectors(_up, _w); cord.visible = true; cord.position.copy(_a).addScaledVector(_w, l / 2); cord.quaternion.setFromUnitVectors(_up, _w); cord.scale.set(1, l, 1);
  }
  // ------------------------------------------------------------------ what is heard and thrown about
  hear(ev, W, f, x, y) {
    const g = this.g, A = g.audio, V = g.vfx, p = { x: W.x, y: W.y, z: W.z }, mine = f && !f.isBot;
    if (ev === 'drop') { g.sigs.trapMark(W.x, W.z, 0.6, 1.25); A.play('powerup_spawn', { pos: p, vol: 0.7, pitch: 0.7 }); if (!g.attract && !this.seen.any) { this.seen.any = 1; g.ui?.hype?.({ p: 4, key: 'arm', text: 'WEAPON DROP!', sub: 'walk over it to pick it up' }, null); } }
    else if (ev === 'land') { if (x.sky) { A.play('land_heavy', { pos: p, vol: 0.8 }); g.camera.shake(0.14); V.puff(p.x, p.y - 0.25, p.z, { count: 12, color: 0xd9c49a, size: 0.3, speed: 3, flat: true }); } else if (x.hard > 3) A.play('bomb_bounce', { pos: p, vol: 0.5, pitch: 0.8 }); }
    else if (ev === 'take') { A.play('powerup_pickup', { pos: p, vol: 0.85, pitch: 0.85 }); V.burst(p.x, p.y + 0.6, p.z, W.A.color); f.anim.squashV += 2; f.anim.faces.push('evil', 0.9, 4); if (mine && g.match?.twist !== 'hammers') g.ui?.toast?.(f, W.A.name + '! ' + W.A.verb, 'arm'); }
    else if (ev === 'swing') { const s = W.A.style; A.play('punch_swing', { pos: p, vol: 0.9, pitch: s === 'over' ? 0.6 : s === 'slap' ? 1.35 : 0.8 }); if (s === 'over') A.play('effort_grunt', { pos: p, vol: 0.55 }); f.anim.faces.push(s === 'aim' ? 'focus' : 'roar', W.A.dur, 4); }
    else if (ev === 'blow') { if (W.kind === 'hammer') { const w = f.effects?.mod('size') ?? 1; A.play('body_impact', { pos: x, vol: 1, pitch: 0.6 }); A.play('land_heavy', { pos: x, vol: 0.9, pitch: 0.7 }); g.camera.shake(0.42); g.sigs.wave(x.x, x.y - 0.5, x.z, 0, 6.283, 1.5 * w, 0xfff2c8); V.puff(x.x, x.y - 0.5, x.z, { count: 14, color: 0xd9c49a, size: 0.34, speed: 4, flat: true }); } }
    else if (ev === 'hit') this._hit(W, f, x, y);
    else if (ev === 'dizzy') { const c = x.center(new THREE.Vector3()); V.stars(c, 6); g.ui?.toast?.(x, 'DIZZY!', 'sig'); }
    else if (ev === 'guard') { const c = f.center(new THREE.Vector3()); A.play('bell', { pos: c, vol: 0.75, pitch: 0.75 }); A.play('crate_hit', { pos: c, vol: 0.8, pitch: 2.1 }); V.impact(c.x + Math.sin(f.yaw) * 0.6, c.y + 0.2, c.z + Math.cos(f.yaw) * 0.6, 200, { x: Math.sin(f.yaw), z: Math.cos(f.yaw) }, 0xffffff); g.hitStop(0.09); g.camera.shake(0.25); g.ui?.toast?.(f, 'BONG!', 'combo'); x.anim.faces.push('shock', 0.9, 8); f.anim.faces.push('laugh', 0.9, 6); }
    else if (ev === 'shot') { const c = f.center(new THREE.Vector3()), d = x.d; if (W.kind === 'tube') { A.play('explosion', { pos: c, vol: 0.55, pitch: 1.5 }); V.puff(c.x + d.x * 0.9, c.y + 0.1, c.z + d.z * 0.9, { count: 12, color: 0xf4f0ea, size: 0.34, speed: 3.4 }); V.puff(c.x - d.x * 0.8, c.y + 0.1, c.z - d.z * 0.8, { count: 8, color: 0xf4f0ea, size: 0.3, speed: 3 }); g.camera.shake(0.3); g.rumble(f, 0.6, 120); } else A.play('bounce_pad', { pos: c, vol: 0.7, pitch: 1.5 }); }
    else if (ev === 'stick') { const c = x.center(new THREE.Vector3()); A.play('pop', { pos: c, vol: 1, pitch: 0.7 }); V.impact(c.x, c.y, c.z, 80, null, x.clayColor('body')); g.hitStop(0.07); x.anim.faces.push('shock', 1, 8); g.ui?.toast?.(f, 'COME HERE!', 'sig'); }
    else if (ev === 'throw') { A.play('throw', { pos: p, vol: 1, pitch: 0.8 }); f.anim.faces.push('roar', 0.5, 4); }
    else if (ev === 'crumble') { V.chunks(p.x, p.y + 0.4, p.z, W.A.color, 9); A.play('crate_break', { pos: p, vol: 0.55, pitch: 1.4 }); }
    else if (ev === 'melt') V.puff(p.x, p.y, p.z, { count: 8, color: W.A.color, size: 0.24, speed: 1.6 });
  }
  _hit(W, f, o, { dir, dmg }) {
    const g = this.g, c = o.center(new THREE.Vector3()), k = W.kind, V = g.vfx, big = dmg > 100; V.impact(c.x, c.y + (k === 'hammer' ? 0.4 : 0.1), c.z, dmg * 1.9, dir, o.clayColor('body')); o.hitFlash = 1; g.splat?.(o, dir, big ? 3 : 1);
    g.hitStop(k === 'hammer' ? 0.13 : k === 'bat' ? 0.12 : big ? 0.09 : 0.045); g.camera.shake(k === 'hammer' ? 0.6 : big ? 0.4 : 0.16); g.camera.kick(new THREE.Vector3(dir.x, 0, dir.z), big ? 1.6 : 0.6); g.camera.punch(big ? 0.07 : 0.02); g.rumble(o, big ? 1 : 0.4, 150); g.rumble(f, big ? 0.5 : 0.25, 70);
    const A = g.audio; A.play(big ? 'punch_hit_heavy' : 'punch_hit', { pos: c, vol: 1, pitch: k === 'fish' ? 1.3 : 0.9 });
    if (k === 'hammer') { o.squashT = 0.9; o.anim.squashV -= 6; } if (k === 'bat') { A.play('crate_hit', { pos: c, vol: 1, pitch: 1.5 }); if (big) A.play('crowd_cheer', { vol: 0.35 }); } if (k === 'fish') { A.play('splat', { pos: c, vol: 0.7, pitch: 1.2 }); for (let i = 0; i < 4; i++) V.symbol('drop', c.x, c.y + 0.4, c.z, dir.x, dir.z); } if (k === 'pan') { A.play('bell', { pos: c, vol: 0.6, pitch: 0.9 }); g.ui?.toast?.(f, 'BONG!', 'combo'); V.stars(c, 5); } if (k === 'lolly') { A.play('crate_hit', { pos: c, vol: 0.9, pitch: 1.8 }); V.chunks(c.x, c.y, c.z, 0xcdeeff, 6); }
  }
}
/** what PUNCH is called with it in the hand (the phone's button) */
export const ARM_WORD = { hammer: 'SMASH', bat: 'SWING', fish: 'SLAP', pan: 'BONG', plunger: 'FIRE', lolly: 'FREEZE', tube: 'FIRE' };
export const ARM_ICON = { hammer: '🔨', bat: '🏏', fish: '🐟', pan: '🍳', plunger: '🪠', lolly: '🍭', tube: '💥' };
export const ARM_KO = { hammer: '{a} hammered {b} flat!', bat: '{a} hit {b} out of the park!', fish: '{a} slapped {b} with a fish!', pan: '{a} served {b} a frying pan!', plunger: '{a} reeled {b} in!', lolly: '{a} put {b} on ice!', tube: '{a} shot {b} off the map!' };
