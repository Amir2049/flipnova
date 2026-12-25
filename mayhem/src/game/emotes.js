// What a clay face throws off: stars round a knocked-out head, tears, sweat, steam, hearts, Zzz, ! and ?
// (which face makes which: SYMBOLS in expressions.js). Little clay pieces like everything else.
import { rnd } from '../core/rng.js';
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { SYMBOLS } from './expressions.js';

const _h = new THREE.Vector3();
export class Emotes {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.name = 'emotes'; scene.add(this.group); this.halo = new Map();
    this.mat = makeClayMaterial({ color: 0xffd23a, kind: 'gloss', scale: 6, boil: false }); this.geo = null;
  }
  clear() { for (const h of this.halo.values()) this.group.remove(h); this.halo.clear(); }

  update(dt, g) {
    for (const f of g.fighters) {
      const seen = f.model.visible && f.alive && !f.sunk;
      let h = this.halo.get(f);
      const ko = seen && f.state === 'ko', out = ko || (seen && !!g.slap?.on && g.slap.dizzy(f));      // knocked out, or the next good blow sends him flying (slapstick.js)
      if (out) {      // three stars going round
        if (!h) {
          this.geo ??= g.vfx.pools.star.mesh.geometry;
          h = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(this.geo, this.mat); m.scale.setScalar(0.105); h.add(m); }
          this.group.add(h); this.halo.set(f, h); h.userData.t = 0;
        }
        h.userData.t += dt; f.headPos(_h); h.position.set(_h.x, _h.y + 0.48, _h.z);
        const T = h.userData.t, k = Math.min(1, T * 5);
        h.children.forEach((m, i) => { const a = T * 5.5 + i * 2.094; m.scale.setScalar(ko ? 0.105 : 0.13 + 0.015 * Math.sin(T * 14)); m.position.set(Math.cos(a) * 0.36 * k, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.36 * k); m.rotation.y = -a; });
      } else if (h) { this.group.remove(h); this.halo.delete(f); }
      if (!seen || ko) continue;
      const S = SYMBOLS[f.anim.faces.name], v = g.vfx; if (!S) { f._emo = null; continue; }
      const [kind, rate] = S, fresh = f._emo !== f.anim.faces.name; f._emo = f.anim.faces.name;
      if (rate === 0) { if (fresh && g.time - (f._bangT ?? -9) > 0.9) { f._bangT = g.time; f.headPos(_h); v.symbol(kind, _h.x, _h.y + 0.55, _h.z); } continue; }
      f._emoAcc = (f._emoAcc || 0) + dt * rate;
      while (f._emoAcc >= 1) { f._emoAcc--; f.headPos(_h); const c = Math.cos(f.yaw), s = Math.sin(f.yaw), q = rnd() < 0.5 ? 1 : -1, fw = kind === 'drop' ? 0.24 : 0.02, sd = kind === 'steam' ? 0.24 : kind === 'zed' || kind === 'heart' ? 0.12 : 0.2;
        v.symbol(kind, _h.x + s * fw + c * sd * q, _h.y + (kind === 'drop' ? 0.1 : kind === 'steam' ? 0.16 : 0.32), _h.z + c * fw - s * sd * q, c * q, -s * q); }
    }
    for (const [f, h] of [...this.halo]) if (!g.fighters.includes(f)) { this.group.remove(h); this.halo.delete(f); }
  }
}
