// Claymation VFX: every particle is a little clay piece (blob, star, chunk, confetti disc).
// Particles never alpha-fade: they swell and shrink away like replacement clay pieces between frames,
// and their transforms are stepped at the stop-motion rate.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';

function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.45 : 1, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.16, bevelSegments: 3, curveSegments: 4 });
  g.center();
  return g;
}

class Pool {
  constructor(scene, geo, mat, max) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.max = max; this.ps = [];
  }
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

export class VFX {
  constructor(scene, rng, { stepFps = 24 } = {}) {
    this.rng = rng;
    this.stepFps = stepFps;
    this._acc = 0;
    const clay = makeClayMaterial({ color: 0xffffff, scale: 6, boil: false });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.pools = {
      blob: new Pool(scene, new THREE.IcosahedronGeometry(0.5, 2), clay, 900),
      fire: new Pool(scene, new THREE.IcosahedronGeometry(0.5, 1), glow, 300),
      star: new Pool(scene, starGeometry(), makeClayMaterial({ color: 0xffffff, scale: 6, boil: false, kind: 'gloss' }), 120),
      chunk: new Pool(scene, new THREE.BoxGeometry(1, 0.6, 0.35, 2, 2, 1), clay, 200),
      disc: new Pool(scene, new THREE.CylinderGeometry(0.5, 0.5, 0.12, 10), clay, 400),
    };
    this.pools.fire.mesh.castShadow = false;
  }

  emit(type, o) {
    const pool = this.pools[type];
    if (pool.ps.length >= pool.max) pool.ps.shift();
    const r = this.rng;
    pool.ps.push({
      p: new THREE.Vector3(o.x, o.y, o.z), v: new THREE.Vector3(o.vx || 0, o.vy || 0, o.vz || 0),
      size: o.size || 0.3, life: o.life || 0.8, age: 0, grav: o.grav ?? 0, drag: o.drag ?? 2,
      rot: o.rot ? new THREE.Vector3(o.rot.x, o.rot.y, o.rot.z) : new THREE.Vector3(r.range(0, 6), r.range(0, 6), r.range(0, 6)), spin: new THREE.Vector3(...(o.spin || [r.range(-6, 6), r.range(-6, 6), r.range(-6, 6)])),
      color: new THREE.Color(o.color ?? 0xffffff), grow: o.grow ?? 0.25, sx: o.sx ?? 1, sy: o.sy ?? 1, bounce: o.bounce,
    });
  }

  puff(x, y, z, { count = 8, color = 0xe8dcc0, size = 0.3, speed = 2, flat = false } = {}) {
    const r = this.rng;
    for (let i = 0; i < count; i++) {
      const a = r.range(0, Math.PI * 2), s = r.range(0.4, 1) * speed;
      this.emit('blob', { x: x + Math.cos(a) * 0.15, y, z: z + Math.sin(a) * 0.15, vx: Math.cos(a) * s, vy: flat ? r.range(0.2, 0.9) : r.range(0.5, 2.2), vz: Math.sin(a) * s,
        size: size * r.range(0.6, 1.3), life: r.range(0.4, 0.75), drag: 4.5, color: _c.set(color).offsetHSL(0, 0, r.range(-0.05, 0.05)).getHex(), grav: -0.6 });
    }
  }
  /**
   * a blow landing at (x,y,z). dir = the way the fist travels (world, optional), body = the victim's clay colour.
   * One big flat clay "smack" star at the contact, stars and clay crumbs sprayed on through the victim in a cone,
   * a small puff left behind on the attacker's side (not over the victim's face). Counts scale with the damage.
   */
  impact(x, y, z, dmg, dir = null, body = null) {
    const r = this.rng, heavy = Math.min(1, dmg / 400);
    const d = dir && Math.hypot(dir.x, dir.z) > 1e-3 ? _p.set(dir.x, 0, dir.z).normalize().clone() : null;
    // the smack: a big flat star, turned to face up and back toward the high game camera, held for ~3 stop-motion frames
    _q.setFromUnitVectors(_s.set(0, 0, 1), new THREE.Vector3(0, 0.75, 0.66).normalize());
    _e.setFromQuaternion(_q);
    this.emit('star', { x, y: y + 0.05, z, size: 0.34 + 0.3 * heavy, life: 0.12 + 0.06 * heavy, grow: 0.15, drag: 0, rot: { x: _e.x, y: _e.y, z: r.range(0, 1.2) }, spin: [0, 0, 0], sy: 1, color: r.pick([0xfff2b0, 0xffe27a]) });
    const n = 4 + Math.min(7, (dmg / 70) | 0);
    for (let i = 0; i < n; i++) {
      let vx, vz; const s = r.range(3.5, 7), e = r.range(-0.1, 0.8);
      if (d) { const a = Math.atan2(d.z, d.x) + r.range(-0.75, 0.75); vx = Math.cos(a) * Math.cos(e) * s; vz = Math.sin(a) * Math.cos(e) * s; }
      else { const a = r.range(0, Math.PI * 2); vx = Math.cos(a) * Math.cos(e) * s; vz = Math.sin(a) * Math.cos(e) * s; }
      this.emit('star', { x, y, z, vx, vy: Math.sin(e) * s + 1.5, vz, size: r.range(0.08, 0.14), life: r.range(0.3, 0.5), drag: 5, color: r.pick([0xffd23a, 0xfff2b0, 0xff9e3a]) });
    }
    // clay crumbs knocked off the victim: they fly on the way the blow went, fall and bounce
    const crumbs = 2 + Math.round(5 * heavy);
    for (let i = 0; i < crumbs; i++) {
      const a = (d ? Math.atan2(d.z, d.x) : r.range(0, 6.28)) + r.range(-0.9, 0.9), s = r.range(2, 4.5);
      this.emit('chunk', { x, y, z, vx: Math.cos(a) * s, vy: r.range(2, 4.5), vz: Math.sin(a) * s, size: r.range(0.05, 0.09), life: r.range(0.7, 1.1), drag: 0.6, grav: 18, grow: 0, bounce: true,
        color: _c.set(body ?? 0xc98a5c).offsetHSL(0, 0, r.range(-0.08, 0.04)).getHex() });
    }
    const bx = d ? x - d.x * 0.18 : x, bz = d ? z - d.z * 0.18 : z;
    this.puff(bx, y, bz, { count: 3, color: 0xffffff, size: 0.18, speed: 1.8 });
  }
  /** a claymation smear: one stretched clay piece from a to b (a fist mid-swing), in the fist's colour, ~2 frames */
  smear(a, b, color = 0xfff1d6, width = 0.16) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
    _q.setFromUnitVectors(_s.set(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len)); _e.setFromQuaternion(_q);
    this.emit('blob', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, size: width, sy: (len + width * 0.6) / width, life: 0.085, grow: 0.01, drag: 0, rot: { x: _e.x, y: _e.y, z: _e.z }, spin: [0, 0, 0], color });
  }
  spark(x, y, z) {
    const r = this.rng;
    this.emit('fire', { x, y, z, vx: r.range(-1.5, 1.5), vy: r.range(0.5, 2.5), vz: r.range(-1.5, 1.5), size: r.range(0.03, 0.06), life: r.range(0.15, 0.3), grav: 6, drag: 1, color: r.pick([0xffe066, 0xffb03a, 0xffffff]), grow: 0 });
  }
  stars(c, n) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.emit('star', { x: c.x + Math.cos(a) * 0.4, y: c.y + 0.6, z: c.z + Math.sin(a) * 0.4, vx: Math.cos(a), vy: 2, vz: Math.sin(a), size: 0.13, life: 1.2, drag: 1.5, color: 0xffd23a, spin: [0, 8, 0] }); }
  }
  explosion(x, y, z) {
    const r = this.rng;
    for (let i = 0; i < 26; i++) {   // fireball core: hot clay blobs
      const d = new THREE.Vector3(r.range(-1, 1), r.range(-0.2, 1), r.range(-1, 1)).normalize().multiplyScalar(r.range(2, 7));
      this.emit('fire', { x, y: y + 0.2, z, vx: d.x, vy: d.y, vz: d.z, size: r.range(0.35, 0.8), life: r.range(0.22, 0.42), drag: 6, color: r.pick([0xfff3a0, 0xffd24a, 0xff9a2e, 0xff6a2a]), grow: 0.5 });
    }
    for (let i = 0; i < 34; i++) {   // rolling smoke: grey clay balls
      const d = new THREE.Vector3(r.range(-1, 1), r.range(0, 1.2), r.range(-1, 1)).normalize().multiplyScalar(r.range(1.5, 5.5));
      this.emit('blob', { x, y: y + 0.3, z, vx: d.x, vy: d.y, vz: d.z, size: r.range(0.45, 0.95), life: r.range(0.7, 1.3), drag: 3.2, grav: -1.2, color: r.pick([0x5a5560, 0x77727c, 0x8e8892, 0x3e3a44]), grow: 0.35 });
    }
    for (let i = 0; i < 12; i++) {
      const a = r.range(0, Math.PI * 2), s = r.range(5, 10);
      this.emit('star', { x, y: y + 0.3, z, vx: Math.cos(a) * s, vy: r.range(3, 8), vz: Math.sin(a) * s, size: r.range(0.1, 0.18), life: 0.7, drag: 2, grav: 12, color: r.pick([0xffd23a, 0xff7a3a]) });
    }
    this.puff(x, y, z, { count: 16, color: 0xd9c49a, size: 0.4, speed: 6, flat: true });
  }
  poof(x, y, z) {
    const r = this.rng;
    for (let i = 0; i < 22; i++) {
      const d = new THREE.Vector3(r.range(-1, 1), r.range(-0.3, 1), r.range(-1, 1)).normalize().multiplyScalar(r.range(1.5, 4));
      this.emit('blob', { x, y, z, vx: d.x, vy: d.y, vz: d.z, size: r.range(0.35, 0.7), life: r.range(0.6, 1.0), drag: 3.5, grav: -1, color: r.pick([0xf4f0ea, 0xe6e0d6, 0xd0c8be]), grow: 0.4 });
    }
    this.stars({ x, y: y - 0.3, z }, 6);
  }
  chunks(x, y, z, color, n) {
    const r = this.rng;
    for (let i = 0; i < n; i++) {
      this.emit('chunk', { x: x + r.range(-0.3, 0.3), y: y + r.range(-0.2, 0.4), z: z + r.range(-0.3, 0.3), vx: r.range(-5, 5), vy: r.range(3, 9), vz: r.range(-5, 5),
        size: r.range(0.12, 0.26), life: r.range(1.2, 1.8), drag: 0.4, grav: 20, color: _c.set(color).offsetHSL(0, 0, r.range(-0.08, 0.05)).getHex(), grow: 0, bounce: true });
    }
    this.puff(x, y, z, { count: 10, color: 0xd9c49a, size: 0.35, speed: 3 });
  }
  burst(x, y, z, color) {
    const r = this.rng;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; this.emit('star', { x, y, z, vx: Math.cos(a) * 4, vy: r.range(2, 5), vz: Math.sin(a) * 4, size: 0.11, life: 0.7, drag: 3, color }); }
  }
  confetti(c, n = 60) {
    const r = this.rng;
    for (let i = 0; i < n; i++) {
      this.emit('disc', { x: c.x + r.range(-1, 1), y: c.y + r.range(2, 4), z: c.z + r.range(-1, 1), vx: r.range(-3, 3), vy: r.range(2, 7), vz: r.range(-3, 3), size: r.range(0.08, 0.13),
        life: r.range(2, 3.2), drag: 2.2, grav: 4, color: r.pick([0xff5a4a, 0xffd23a, 0x4ac0ff, 0x6fdc6a, 0xff7ad8, 0xffffff]), grow: 0, spin: [r.range(-9, 9), r.range(-9, 9), r.range(-9, 9)] });
    }
  }

  update(dt) {
    this._acc += dt;
    for (const pool of Object.values(this.pools)) {
      for (let i = pool.ps.length - 1; i >= 0; i--) {
        const p = pool.ps[i];
        p.age += dt;
        if (p.age >= p.life) { pool.ps.splice(i, 1); continue; }
        p.v.y -= p.grav * dt;
        p.v.multiplyScalar(Math.exp(-p.drag * dt));
        p.p.addScaledVector(p.v, dt);
        if (p.bounce && p.p.y < 0.05 && p.v.y < 0 && Math.abs(p.p.x) < 9 && Math.abs(p.p.z) < 6.5) { p.p.y = 0.05; p.v.y *= -0.35; p.v.x *= 0.6; p.v.z *= 0.6; p.spin.multiplyScalar(0.5); }
        p.rot.addScaledVector(p.spin, dt);
      }
    }
    const step = this.stepFps > 0 ? 1 / this.stepFps : 0;
    if (step && this._acc < step) return;
    this._acc = step ? this._acc % step : 0;
    for (const pool of Object.values(this.pools)) {
      let k = 0;
      for (const p of pool.ps) {
        const t = p.age / p.life;
        // swell in, hold, shrink out (claymation replacement-piece feel)
        const sc = p.size * (t < p.grow ? 0.4 + 0.6 * (t / Math.max(p.grow, 1e-3)) : 1 - Math.pow((t - p.grow) / (1 - p.grow), 2) * 0.98);
        _s.set(sc * p.sx, sc * p.sy, sc);
        _q.setFromEuler(_e.set(p.rot.x, p.rot.y, p.rot.z));
        _m.compose(p.p, _q, _s);
        pool.mesh.setMatrixAt(k, _m);
        pool.mesh.setColorAt(k, p.color);
        k++;
      }
      pool.mesh.count = k;
      pool.mesh.instanceMatrix.needsUpdate = true;
      if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
    }
  }
  clear() { for (const pool of Object.values(this.pools)) { pool.ps.length = 0; pool.mesh.count = 0; } }
}
