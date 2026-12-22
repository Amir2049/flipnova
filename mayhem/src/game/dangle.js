// Loose clay: tails, hats, feathers, headband ends. Every chain of `sp_<name><i>` bones the sculpt script hung on a
// character (tools/blender/build_cast_clay.py, dangle()) swings here: each bone keeps the world position of its far
// end, which is pulled back to where the pose wants it, dragged by gravity and left behind by its own inertia.
import * as THREE from 'three';

// k: how hard it springs back (1/s^2), drag: 1/s, grav: m/s^2 down, max: how far it may bend from its pose (rad)
export const LOOSE = {
  default: { k: 170, drag: 8, grav: 2.5, max: 1.0 },
  band: { k: 60, drag: 5, grav: 5, max: 1.5 }, ribbon: { k: 45, drag: 4.5, grav: 5, max: 1.6 }, strip: { k: 50, drag: 4.5, grav: 5, max: 1.5 },
  tail: { k: 130, drag: 7, grav: 0, max: 0.9 }, flower: { k: 260, drag: 7, grav: 0, max: 0.7 }, lamp: { k: 330, drag: 4, grav: 0, max: 0.9 },
  hat: { k: 300, drag: 10, grav: 0, max: 0.4, pop: 0.16 }, cap: { k: 260, drag: 8, grav: 0, max: 0.35, pop: 0.12 },
  comb: { k: 240, drag: 6, grav: 0, max: 0.8 }, wattle: { k: 160, drag: 5, grav: 4, max: 1.0 }, rope: { k: 80, drag: 5, grav: 5, max: 1.3 },
  beard: { k: 170, drag: 7, grav: 1, max: 0.9 }, feather: { k: 140, drag: 6, grav: 0, max: 1.0 }, stem: { k: 320, drag: 6, grav: 0, max: 0.5 },
};
const H = 1 / 120;
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3();
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _e = new THREE.Euler();

export class Dangle {
  constructor(model) {
    this.model = model; this.chains = [];
    const by = new Map();
    model.traverse((o) => { const m = o.isBone && /^sp_([a-z]+)(\d+)$/.exec(o.name); if (m) { if (!by.has(m[1])) by.set(m[1], []); by.get(m[1])[+m[2]] = o; } });
    for (const [name, bones] of by) {
      const links = bones.map((b, i) => ({ b, lq: b.quaternion.clone(), lp: b.position.clone(), len: 0, tip: new THREE.Vector3(), v: new THREE.Vector3() }));
      links.forEach((l, i) => { l.len = links[i + 1] ? links[i + 1].lp.length() : links[i - 1]?.len || 0.16; });
      this.chains.push({ name, T: { ...LOOSE.default, ...LOOSE[name] }, links, up: 0, upV: 0, headY: null, headV: 0 });
    }
    this.live = false;
  }
  /** forget the motion (a respawn or a teleport is not a swing) */
  reset() { this.live = false; }

  /** push: { name: [x, y, z] } turns a chain's pose in the character's own frame, split along its bones */
  step(dt, push = null) {
    if (!this.chains.length) return;
    const n = Math.min(8, Math.max(1, Math.round(dt / H))), h = Math.min(dt, 0.07) / n, sc = this.model.scale.y, mq = this.model.quaternion;
    for (const c of this.chains) {
      const T = c.T, P = push?.[c.name];
      for (let i = 0; i < c.links.length; i++) {
        const l = c.links[i], b = l.b;
        b.quaternion.copy(l.lq); b.position.copy(l.lp);
        b.parent.updateWorldMatrix(true, false);
        b.parent.getWorldQuaternion(_pq);
        _p.copy(l.lp); b.parent.localToWorld(_p);
        _d.set(0, 1, 0).applyQuaternion(l.lq).applyQuaternion(_pq);          // where the pose points it
        if (P) {
          const k = 1 / c.links.length;
          _q.setFromEuler(_e.set(P[0] * k, P[1] * k, P[2] * k, 'YXZ'));
          _d.applyQuaternion(_pq.clone().copy(mq).invert()).applyQuaternion(_q).applyQuaternion(mq);
        }
        const len = l.len * sc;
        _r.copy(_p).addScaledVector(_d, len);                                 // the end at rest
        if (!this.live || _r.distanceToSquared(l.tip) > 1) { l.tip.copy(_r); l.v.set(0, 0, 0); }
        const from = _s.copy(l.tip);
        for (let j = 0; j < n; j++) {
          l.v.addScaledVector(_t.copy(_r).sub(l.tip), T.k * h); l.v.y -= T.grav * h;
          l.v.multiplyScalar(Math.exp(-T.drag * h));
          l.tip.addScaledVector(l.v, h);
        }
        _u.copy(l.tip).sub(_p);
        if (_u.lengthSq() < 1e-8) _u.copy(_d);
        _u.normalize();
        const a = Math.acos(Math.min(1, Math.max(-1, _u.dot(_d))));
        if (a > T.max) { _u.lerp(_d, 1 - T.max / a).normalize(); }
        l.tip.copy(_p).addScaledVector(_u, len);
        l.v.copy(l.tip).sub(from).divideScalar(Math.max(1e-4, h * n)).clampLength(0, 14);
        // turn the bone from its rest direction to the swung one
        b.parent.getWorldQuaternion(_pq).invert();
        _u.applyQuaternion(_pq); _d.set(0, 1, 0).applyQuaternion(l.lq);
        b.quaternion.setFromUnitVectors(_d, _u).multiply(l.lq);
        if (i === 0 && T.pop) this._pop(c, l, _p.y, h * n, sc);
        b.updateMatrixWorld(true);
      }
    }
    this.live = true;
  }

  /** hats leave the head for a moment when it stops dead or drops away */
  _pop(c, l, y, dt, sc) {
    const v = c.headY === null || !this.live || Math.abs(y - c.headY) > 0.6 ? 0 : (y - c.headY) / dt;
    const acc = c.headY === null ? 0 : (v - c.headV) / Math.max(dt, 1e-3);
    c.headY = y; c.headV = v;
    c.upV += Math.max(0, -acc - 14) * dt * 0.75 - 13 * dt;
    c.up += c.upV * dt;
    if (c.up <= 0) { c.up = 0; c.upV = Math.max(0, -c.upV * 0.3); if (c.upV < 0.25) c.upV = 0; }
    if (c.up > c.T.pop) { c.up = c.T.pop; c.upV = 0; }
    if (c.up > 0) { _t.set(0, 1, 0).applyQuaternion(l.lq); l.b.position.copy(l.lp).addScaledVector(_t, c.up / sc); }
  }
}
