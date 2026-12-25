// Claymation VFX: every particle is a little clay piece (blob, star, chunk, confetti disc).
// Particles never alpha-fade: they swell and shrink away like replacement clay pieces between frames,
// and their transforms are stepped at the stop-motion rate.
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { LITE } from '../render/lite.js';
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

const extrude = (shape, d = 0.3) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.09, bevelSegments: 3, curveSegments: 10 }); g.center(); return g; };
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
function merge(list) {   // a symbol made of two pieces (! and ?)
  const pos = [], nor = [], uv = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
/** the comic signs, modelled as little clay pieces */
const SIGNS = {
  drop: () => { const g = GEO.lathe([[0, -0.5], [0.24, -0.42], [0.36, -0.2], [0.33, 0.02], [0.16, 0.34], [0.02, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 12); return g; },
  heart: () => { const s = new THREE.Shape(); s.moveTo(0, -0.75); s.bezierCurveTo(-1.35, 0.15, -0.75, 1.0, 0, 0.42); s.bezierCurveTo(0.75, 1.0, 1.35, 0.15, 0, -0.75); return extrude(s, 0.35); },
  zed: () => extrude(poly([[-0.5, 0.55], [0.5, 0.55], [0.5, 0.3], [-0.12, -0.3], [0.5, -0.3], [0.5, -0.55], [-0.5, -0.55], [-0.5, -0.3], [0.12, 0.3], [-0.5, 0.3]]), 0.2),
  bang: () => merge([extrude(poly([[-0.2, 0.9], [0.2, 0.9], [0.11, -0.2], [-0.11, -0.2]]), 0.25).translate(0, 0.35, 0), GEO.sphere(0.21, 10, 8).translate(0, -0.55, 0)]),
  quest: () => { const c = new THREE.CatmullRomCurve3([[-0.36, 0.45], [-0.2, 0.78], [0.16, 0.82], [0.36, 0.5], [0.18, 0.18], [0, 0], [0, -0.2]].map(([x, y]) => new THREE.Vector3(x, y, 0))); return merge([new THREE.TubeGeometry(c, 20, 0.15, 8), GEO.sphere(0.19, 10, 8).translate(0, -0.6, 0)]); },
};
const SIGN = {   // colour, size, life, rise, gravity
  drop: [0x58b8f0, 0.13, 0.7, 1.6, 9], sweat: [0x8fd4ff, 0.11, 0.6, 1.9, 9], heart: [0xf0466e, 0.13, 1.2, 1.1, 0], zed: [0xf4f0ff, 0.17, 1.9, 0.6, 0],
  bang: [0xff4a3a, 0.3, 0.75, 0.5, 0], quest: [0xffd23a, 0.3, 0.95, 0.4, 0],
};

class Pool {
  constructor(scene, geo, mat, max) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = !LITE.on;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.max = max; this.ps = [];
  }
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

const BLAST = {
  normal: { n: 0, size: [0, 0], bits: [0], fire: [0xfff3a0, 0xffd24a, 0xff9a2e, 0xff6a2a], smoke: [0x5a5560, 0x77727c, 0x8e8892, 0x3e3a44] },
  ice: { n: 20, size: [0.12, 0.26], bits: [0xffffff, 0xcdeeff, 0x8fd2ff], fire: [0xffffff, 0xdff6ff, 0x9fdcff, 0x5fb8ff], smoke: [0xf2faff, 0xd4ecfa, 0xb4dcf2, 0xe4f4fc], stain: 0xd6f0ff },
  sticky: { n: 18, size: [0.1, 0.24], bits: [0x6fbf3a, 0x8fe04a, 0x4f9a28], fire: [0xf4ffa0, 0xc4f24a, 0x8fe04a, 0xffd24a], smoke: [0x6a8a4a, 0x86a85e, 0x4e6a3a, 0x9ab87a], stain: 0x6fbf3a },
  impact: { n: 12, size: [0.07, 0.15], bits: [0x3a3a44, 0x8a8e98, 0xc4c8d0], fire: [0xffffff, 0xfff3a0, 0xffd24a, 0xff9a2e], smoke: [0x3e3a44, 0x5a5560, 0x2e2a34, 0x77727c] },
  mine: { n: 14, size: [0.08, 0.2], bits: [0x5a4a3a, 0x7a6248, 0xe8433a], fire: [0xfff3a0, 0xffd24a, 0xff6a2a, 0xff4a2a], smoke: [0x6a5a4a, 0x8a745a, 0x4a3e36, 0x9a866a] },
};
export class VFX {
  constructor(scene, rng, { stepFps = 24 } = {}) {
    this.rng = rng;
    this.stepFps = stepFps;
    this._acc = 0;
    const clay = makeClayMaterial({ color: 0xffffff, scale: 6, boil: false });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.pools = {
      blob: new Pool(scene, GEO.ico(0.5, 2), clay, LITE.on ? 260 : 900),
      fire: new Pool(scene, GEO.ico(0.5, 1), glow, LITE.on ? 110 : 300),
      star: new Pool(scene, starGeometry(), makeClayMaterial({ color: 0xffffff, scale: 6, boil: false, kind: 'gloss' }), 120),
      chunk: new Pool(scene, new THREE.BoxGeometry(1, 0.6, 0.35, 2, 2, 1), clay, LITE.on ? 90 : 200),
      disc: new Pool(scene, GEO.cylinder(0.5, 0.5, 0.12, 10), clay, LITE.on ? 140 : 400),
    };
    this.pools.fire.mesh.castShadow = false;
    for (const [k, make] of Object.entries(SIGNS)) { this.pools[k] = new Pool(scene, make(), k === 'drop' ? this.pools.star.mesh.material : clay, 40); this.pools[k].mesh.castShadow = false; }
  }

  emit(type, o) {
    const pool = this.pools[type]; if (LITE.on && type === 'blob' && pool.ps.length > 70 && (this._skip = !this._skip)) return;      // a crowd of puffs: every second one will do
    if (pool.ps.length >= pool.max) pool.ps.shift();
    const r = this.rng;
    pool.ps.push({
      p: new THREE.Vector3(o.x, o.y, o.z), v: new THREE.Vector3(o.vx || 0, o.vy || 0, o.vz || 0),
      size: o.size || 0.3, life: o.life || 0.8, age: 0, grav: (o.grav ?? 0) * (this.gk ?? 1), drag: o.drag ?? 2,
      rot: o.rot ? new THREE.Vector3(o.rot.x, o.rot.y, o.rot.z) : new THREE.Vector3(r.range(0, 6), r.range(0, 6), r.range(0, 6)), spin: new THREE.Vector3(...(o.spin || [r.range(-6, 6), r.range(-6, 6), r.range(-6, 6)])),
      color: new THREE.Color(o.color ?? 0xffffff), grow: o.grow ?? 0.25, sx: o.sx ?? 1, sy: o.sy ?? 1, bounce: o.bounce, trail: o.trail ? 0 : null,
    });
  }

  /** a comic sign off somebody's head; (ox, oz) = the side it flies to */
  symbol(kind, x, y, z, ox = 0, oz = 0) {
    const r = this.rng;
    if (kind === 'steam') { this.emit('blob', { x, y, z, vx: ox * r.range(1.6, 2.6), vy: r.range(0.6, 1.4), vz: oz * r.range(1.6, 2.6), size: r.range(0.14, 0.24), life: 0.5, drag: 3, grav: -1, color: 0xf6f2ec, grow: 0.5 }); return; }
    const [color, size, life, up, grav] = SIGN[kind], wet = kind === 'drop' || kind === 'sweat', still = kind === 'bang' || kind === 'quest';
    this.emit(kind === 'sweat' ? 'drop' : kind, { x, y, z, vx: wet ? ox * r.range(0.7, 1.6) : ox * 0.25, vy: up * r.range(0.85, 1.15), vz: wet ? oz * r.range(0.7, 1.6) : oz * 0.25, size: size * r.range(0.85, 1.15), life, drag: wet ? 0.4 : 1.6, grav, color, grow: still ? 0.12 : 0.25, rot: { x: -0.55, y: 0, z: r.range(-0.25, 0.25) }, spin: [0, 0, wet ? 0 : r.range(-0.6, 0.6)] });
  }

  puff(x, y, z, { count = 8, color = 0xe8dcc0, size = 0.3, speed = 2, flat = false } = {}) {
    const r = this.rng; if (this.ground && (color === 0xd9c49a || color === 0xe8dcc0)) color = this.ground;      // dust is what the place is made of (stageBits.js)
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
    if (dmg >= 110 && body !== null) this.marks?.add(x + (d ? d.x * 0.8 : 0) + r.range(-0.3, 0.3), z + (d ? d.z * 0.8 : 0) + r.range(-0.3, 0.3), body, 0.16 + 0.26 * heavy);
    if (dmg > 160) for (let i = 0, k = Math.round((LITE.on ? 3 : 7) * heavy); i < k; i++) this.emit('drop', { x, y: y + 0.15, z, vx: r.range(-2.2, 2.2) + (d ? d.x * 2 : 0), vy: r.range(3.5, 7), vz: r.range(-2.2, 2.2) + (d ? d.z * 2 : 0), size: r.range(0.05, 0.1), life: 0.7, drag: 0.3, grav: 16, color: 0xbfe6ff, grow: 0, spin: [0, 0, 0], rot: { x: 0, y: 0, z: 0 } });      // sweat, straight up (spaz_node.cc)
    const bx = d ? x - d.x * 0.18 : x, bz = d ? z - d.z * 0.18 : z;
    this.puff(bx, y, bz, { count: 3, color: 0xffffff, size: 0.18, speed: 1.8 });
  }
  /** a claymation smear: one stretched clay piece from a to b (a fist mid-swing), in the fist's colour, ~2 frames */
  spark(x, y, z) {
    const r = this.rng;
    this.emit('fire', { x, y, z, vx: r.range(-1.5, 1.5), vy: r.range(0.5, 2.5), vz: r.range(-1.5, 1.5), size: r.range(0.03, 0.06), life: r.range(0.15, 0.3), grav: 6, drag: 1, color: r.pick([0xffe066, 0xffb03a, 0xffffff]), grow: 0 });
  }
  stars(c, n) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.emit('star', { x: c.x + Math.cos(a) * 0.4, y: c.y + 0.6, z: c.z + Math.sin(a) * 0.4, vx: Math.cos(a), vy: 2, vz: Math.sin(a), size: 0.13, life: 1.2, drag: 1.5, color: 0xffd23a, spin: [0, 8, 0] }); }
  }
  /** what a blast throws up: stones that bounce, sparks, and lumps that draw a line of smoke behind them (bomb.py Blast) */
  _debris(x, y, z, big = 1) {
    const r = this.rng, L = LITE.on ? 0.5 : 1, floor = y < 1.2;
    for (let i = 0; i < Math.round(5 * big * L) + 1; i++) { const a = r.range(0, 6.283), s = r.range(4, 9) * Math.sqrt(big); this.emit('chunk', { x, y: y + 0.2, z, vx: Math.cos(a) * s, vy: r.range(7, 12), vz: Math.sin(a) * s, size: r.range(0.08, 0.16), life: r.range(0.9, 1.3), drag: 0.25, grav: 20, grow: 0, color: 0x4a4048, bounce: true, trail: true }); }
    for (let i = 0; i < Math.round(9 * big * L); i++) { const a = r.range(0, 6.283), s = r.range(2.5, 8); this.emit('chunk', { x, y: y + 0.1, z, vx: Math.cos(a) * s, vy: r.range(3, 9), vz: Math.sin(a) * s, size: r.range(0.06, 0.13), life: r.range(1.2, 2.2), drag: 0.3, grav: 20, grow: 0, bounce: true, color: floor ? this.ground ?? 0xb79a6e : 0x6a6068 }); }
    for (let i = 0; i < Math.round(12 * big * L); i++) { const a = r.range(0, 6.283), s = r.range(5, 13); this.emit('fire', { x, y: y + 0.2, z, vx: Math.cos(a) * s, vy: r.range(2, 10), vz: Math.sin(a) * s, size: r.range(0.04, 0.09), life: r.range(0.35, 0.8), grav: 16, drag: 0.8, color: r.pick([0xffe066, 0xffb03a, 0xfff6d0]), grow: 0 }); }
    if (floor) { this.marks?.add(x, z, 0x6b5d5a, 0.55 * big); this.marks?.add(x + r.range(-0.6, 0.6), z + r.range(-0.6, 0.6), 0x7d6d66, 0.32 * big); }
  }
  /** kind: a bomb of another sort looks like what is in it (bomb.py Blast: ice sticks, slime, metal) */
  explosion(x, y, z, big = 1, kind = 'normal') {
    const r = this.rng, K = BLAST[kind] || BLAST.normal, L = LITE.on ? 0.5 : 1; this._debris(x, y, z, big);
    for (let i = 0, n = Math.round(K.n * L); i < n; i++) { const a = r.range(0, 6.283), s = r.range(3, 9); this.emit('chunk', { x, y: y + 0.2, z, vx: Math.cos(a) * s, vy: r.range(3, 10), vz: Math.sin(a) * s, size: r.range(...K.size), life: r.range(1.1, 1.9), drag: 0.3, grav: 18, grow: 0, bounce: true, color: r.pick(K.bits), spin: [r.range(-14, 14), r.range(-14, 14), r.range(-14, 14)] }); }
    if (K.stain && y < 1.2) for (let i = 0; i < 5; i++) this.marks?.add(x + r.range(-1.5, 1.5) * big, z + r.range(-1.5, 1.5) * big, K.stain, r.range(0.25, 0.6));
    for (let i = 0; i < 26; i++) {   // fireball core: hot clay blobs
      const d = new THREE.Vector3(r.range(-1, 1), r.range(-0.2, 1), r.range(-1, 1)).normalize().multiplyScalar(r.range(2, 7));
      this.emit('fire', { x, y: y + 0.2, z, vx: d.x, vy: d.y, vz: d.z, size: r.range(0.35, 0.8), life: r.range(0.22, 0.42), drag: 6, color: r.pick(K.fire), grow: 0.5 });
    }
    for (let i = 0; i < 34; i++) {   // rolling smoke: grey clay balls
      const d = new THREE.Vector3(r.range(-1, 1), r.range(0, 1.2), r.range(-1, 1)).normalize().multiplyScalar(r.range(1.5, 5.5));
      this.emit('blob', { x, y: y + 0.3, z, vx: d.x, vy: d.y, vz: d.z, size: r.range(0.45, 0.95), life: r.range(0.7, 1.3), drag: 3.2, grav: -1.2, color: r.pick(K.smoke), grow: 0.35 });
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
    this.marks?.update(dt);
    this._acc += dt;
    for (const pool of Object.values(this.pools)) {
      for (let i = pool.ps.length - 1; i >= 0; i--) {
        const p = pool.ps[i];
        p.age += dt;
        if (p.age >= p.life) { pool.ps.splice(i, 1); continue; }
        p.v.y -= p.grav * dt;
        p.v.multiplyScalar(Math.exp(-p.drag * dt));
        p.p.addScaledVector(p.v, dt);
        if (p.trail !== null && p.age < 0.75 && (p.trail += dt) > 0.035) { p.trail = 0; this.emit('blob', { x: p.p.x, y: p.p.y, z: p.p.z, vy: 0.5, size: 0.2 * (1 - 0.7 * p.age), life: 0.55, drag: 2, grav: -0.8, color: 0x6e6872, grow: 0.2 }); }
        if (p.bounce && p.p.y < 0.05 && p.v.y < 0 && (this.marks?.inside ? this.marks.inside(p.p.x, p.p.z) : Math.abs(p.p.x) < 9 && Math.abs(p.p.z) < 6.5)) { p.p.y = 0.05; p.v.y *= -0.35; p.v.x *= 0.6; p.v.z *= 0.6; p.spin.multiplyScalar(0.5); }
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
