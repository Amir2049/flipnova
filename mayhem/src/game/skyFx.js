// The wings of SKY FIGHT (sky.js): two small clay wings on everybody's back, in the colour he plays in. They beat when he
// presses, spread while he glides, and hang when he is out cold. Looks and sounds only.
import * as THREE from 'three';
import { Pile, ball } from '../render/shapes.js';
import { LITE } from '../render/lite.js';
import { voiceOf } from './voice.js';

const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _e = new THREE.Euler(), _r = new THREE.Quaternion();
export class SkyFx {
  constructor(g) { this.g = g; this.group = new THREE.Group(); g.scene.add(this.group); this.map = new Map(); g.onSky = (...a) => this.hear(...a); }
  /** three feathers of clay, the longest on top; it grows along +x from the shoulder */
  _proto(c) { const w = new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.72).getHex(), P = new Pile(); [[0.62, 0.2, 0.10, 0.16], [0.5, 0.05, -0.03, 0.15], [0.36, -0.12, -0.14, 0.13]].forEach(([l, y, a, h], i) => P.add(ball(1, LITE.on ? 10 : 16, LITE.on ? 6 : 10), i ? w : 0xffffff, { at: [l * 0.52, y, -0.015 * i], rot: [0, 0, 0.55 - i * 0.42], scale: [l * 0.58, h * 0.62, 0.055] })); P.add(ball(0.09, 10, 7), c); return P.mesh({ scale: 3 }); }
  _of(f) { let L = this.map.get(f); if (L) return L; const c = f.color?.getHex ? f.color.getHex() : f.color ?? 0xffffff, a = this._proto(c), b = a.clone(); for (const m of [a, b]) { m.castShadow = !LITE.on; m.frustumCulled = false; this.group.add(m); } L = { m: [a, b], k: 0.2, v: 0, n: f.beats || 0 }; this.map.set(f, L); return L; }
  clear() { for (const L of this.map.values()) { for (const m of L.m) this.group.remove(m); L.m[0].geometry.dispose(); L.m[0].material.dispose(); } this.map.clear(); }
  hear(ev, f) { const g = this.g, A = g.audio, c = f.center(_v); if (ev !== 'beat') return; A.play('punch_swing', { pos: c, vol: 0.4, pitch: 0.62 }); if (!f.isBot) A.play('effort_grunt', { who: voiceOf(f), pos: c, vol: 0.18, pitch: 1.25, chance: 0.12 }); f.anim.squashV += 1.6; const V = g.vfx; for (let i = 0; i < (LITE.on ? 1 : 2); i++) V.emit('blob', { x: c.x + V.rng.range(-0.3, 0.3), y: c.y - 0.1, z: -0.25, vx: V.rng.range(-0.8, 0.8), vy: -1.6, vz: 0, size: 0.09, life: 0.45, drag: 3, color: 0xffffff }); }
  update(dt) {
    const g = this.g, on = g.sky.on; if (!on) { if (this.map.size && !g.replay?.playing) this.clear(); return; }
    const w = g.match.state === 'roundEnd' && !g.replay?.playing ? g.match.winner : null; if (w?.alive && g.camera.focus) g.camera.focus = w.center(new THREE.Vector3());      // he flies home: the camera goes with him
    for (const f of this.map.keys()) if (!g.fighters.includes(f)) { const L = this.map.get(f); for (const m of L.m) this.group.remove(m); this.map.delete(f); }
    for (const f of g.fighters) {
      if (!f.model || f.enemy) continue; const L = this._of(f), B = f.anim.bones.chest || f.anim.bones.spine || f.anim.bones.hips, vis = f.model.visible && (!!g.replay?.playing || (f.state !== 'dead' && f.state !== 'out')), d = Math.min(dt, 0.05); if (L.n !== f.beats) { L.n = f.beats; L.v = -26; }
      const awake = f.state === 'normal' && !(f.stun > 0), rest = !awake ? -1.05 : f.grounded ? -0.55 + 0.05 * Math.sin(g.time * 3 + f.id) : 0.55; L.v += ((rest - L.k) * 210 - L.v * 15) * d; L.k = Math.max(-1.3, Math.min(1.3, L.k + L.v * d));
      B.getWorldPosition(_v); B.getWorldQuaternion(_q); const r = f.anim.rest[f.anim.bones.chest ? 'chest' : f.anim.bones.spine ? 'spine' : 'hips']; if (r?.B) _q.multiply(r.B); const s = (f._sz || 1) * 0.95;
      L.m.forEach((m, i) => { m.visible = vis; if (!vis) return; m.position.set(i ? -0.08 : 0.08, 0.16, -0.24).multiplyScalar(s).applyQuaternion(_q).add(_v); _e.set(0, i ? Math.PI - 0.5 : 0.5, (i ? 1 : 1) * L.k); _r.setFromEuler(_e); m.quaternion.copy(_q).multiply(_r); m.scale.setScalar(s); });
    }
  }
}
