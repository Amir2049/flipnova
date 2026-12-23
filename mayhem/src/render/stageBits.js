// The small things of a stage: what flies, swims and rolls past, what the ground keeps of a foot, rings on the sea, breath in
// the cold, hats on the crates. Looks and sounds only. It reads the match (and the list of what happened) and never touches it,
// so two friends online may see different fish. Everything here is procedural clay.
import * as THREE from 'three';
import { makeClayMaterial } from './clayMaterial.js';
import { Pile, ball, cone, cyl } from './shapes.js';

const TAU = Math.PI * 2, SEA = -8.5, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler(), _h = new THREE.Vector3();
const R = (a, b) => a + (b - a) * Math.random(), pick = (L) => L[Math.floor(Math.random() * L.length)];

// ------------------------------------------------------------------ who lives here
const fish = (body, fin, eye = 0x14101a) => (P) => { P.add(ball(0.5, 14, 10), body, { scale: [1.3, 0.8, 0.55] }).add(cone(0.42, 0.6, 8), fin, { at: [-0.85, 0, 0], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.35] }).add(cone(0.24, 0.4, 7), fin, { at: [-0.05, 0.45, 0], scale: [1.2, 1, 0.3] }); for (const s of [-1, 1]) P.add(ball(0.12, 8, 6), 0xffffff, { at: [0.4, 0.12, 0.2 * s] }).add(ball(0.06, 6, 5), eye, { at: [0.45, 0.13, 0.29 * s] }); };
const balloon = (c) => (P) => P.add(ball(0.6, 16, 12), c, { scale: [1, 1.2, 1] }).add(cone(0.12, 0.18, 7), c, { at: [0, -0.78, 0] }).add(cyl(0.015, 0.015, 1.5, 4), 0xffffff, { at: [0, -1.6, 0] });
const bird = (body, wing, beak) => (P) => { P.add(ball(0.32, 12, 8), body, { scale: [0.75, 0.7, 1.4] }).add(ball(0.19, 10, 8), beak, { at: [0, 0.14, 0.5] }).add(cone(0.07, 0.24, 6), 0xffb04a, { at: [0, 0.1, 0.74], rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) P.add(ball(0.5, 10, 6), wing, { at: [0.72 * s, 0.05, 0], scale: [1.5, 0.12, 0.6], rot: [0, 0.25 * s, 0] }); };
const wings = (P, c) => { P.add(ball(0.11, 8, 6), 0x3a2a20, { scale: [0.8, 0.8, 3] }); for (const s of [-1, 1]) P.add(ball(0.34, 10, 6), c, { at: [0.34 * s, 0, 0.13], scale: [1, 0.12, 0.9] }).add(ball(0.23, 8, 6), 0xffffff, { at: [0.27 * s, -0.01, -0.27], scale: [1, 0.12, 0.8] }); };
const SHAPES = {
  bee(P) { P.add(ball(0.3, 12, 8), 0xffcf3a, { scale: [0.8, 0.8, 1.2] }); for (const z of [-0.12, 0.12]) P.add(new THREE.TorusGeometry(0.235, 0.045, 6, 14), 0x3a2416, { at: [0, 0, z] }); for (const s of [-1, 1]) P.add(ball(0.22, 8, 6), 0xffffff, { at: [0.26 * s, 0.24, -0.04], scale: [1.3, 0.2, 0.8], rot: [0, 0, 0.5 * s] }).add(ball(0.05, 6, 5), 0x1a1010, { at: [0.12 * s, 0.07, 0.33] }); },
  duck(P) { P.add(ball(0.7, 16, 10), 0xffe04a, { scale: [0.8, 0.62, 1.1] }).add(ball(0.42, 14, 10), 0xffe04a, { at: [0, 0.62, 0.42] }).add(ball(0.2, 10, 6), 0xff8a2a, { at: [0, 0.55, 0.85], scale: [1.1, 0.4, 0.9] }).add(cone(0.24, 0.5, 8), 0xffe04a, { at: [0, 0.28, -0.8], rot: [-0.9, 0, 0] }); for (const s of [-1, 1]) P.add(ball(0.07, 6, 5), 0x1a1010, { at: [0.2 * s, 0.75, 0.73] }); },
  bal0: balloon(0xff5a7a), bal1: balloon(0x4fc3ff), bal2: balloon(0xffd23a),
  lavafish: fish(0xff6a1c, 0xffd23a), icefish: fish(0x4f9ad0, 0xbfe8ff), gummy: fish(0xff5fa8, 0xffb52e),
  whale(P) { P.add(ball(2.2, 24, 16), 0x3a5a8a, { scale: [1.55, 0.72, 1], dark: 0.3 }).add(ball(2.0, 20, 12), 0xdfeaf4, { at: [0.3, -0.35, 0], scale: [1.4, 0.55, 0.95] }); for (const s of [-1, 1]) P.add(ball(0.15, 8, 6), 0x101018, { at: [2.4, 0.2, 1.2 * s] }).add(ball(0.9, 10, 6), 0x3a5a8a, { at: [-3.9, 1.0, 0.8 * s], scale: [0.7, 0.22, 1.1], rot: [0.5 * s, 0.5 * s, 0.7] }); P.add(cone(0.8, 1.9, 10), 0x3a5a8a, { at: [-3.1, 0.35, 0], rot: [0, 0, 1.1] }); },
  bergy(P) { P.add(ball(1.5, 9, 6), 0xf6fbff, { scale: [1.2, 0.3, 1] }).add(ball(0.5, 12, 9), 0x2b3550, { scale: [0.8, 1.15, 0.75], at: [0, 0.85, 0] }).add(ball(0.42, 10, 8), 0xffffff, { scale: [0.8, 1.05, 0.5], at: [0, 0.8, 0.2] }).add(cone(0.09, 0.24, 6), 0xff9a2e, { at: [0, 1.12, 0.45], rot: [Math.PI / 2, 0, 0] }); },
  ufo(P) { P.add(ball(1.5, 24, 10), 0xc9d2e0, { scale: [1, 0.24, 1] }).add(ball(0.75, 18, 10), 0x7fe8ff, { at: [0, 0.25, 0], scale: [1, 0.85, 1] }).add(ball(0.32, 10, 8), 0x8df078, { at: [0, 0.45, 0.1] }); for (let i = 0; i < 9; i++) P.add(ball(0.13, 7, 5), [0xff5a5a, 0xffd23a, 0x6ee07a][i % 3], { at: [Math.cos(i / 9 * TAU) * 1.32, -0.08, Math.sin(i / 9 * TAU) * 1.32] }); },
  astro(P) { P.add(ball(0.5, 14, 10), 0xf4f4f8, { scale: [0.8, 1, 0.65] }).add(ball(0.42, 14, 10), 0xf4f4f8, { at: [0, 0.75, 0] }).add(ball(0.33, 12, 8), 0xffb03a, { at: [0, 0.76, 0.17] }).add(ball(0.35, 8, 6), 0xc0c4d0, { at: [0, 0.1, -0.38], scale: [1, 1.2, 0.5] }); for (const s of [-1, 1]) P.add(ball(0.2, 8, 6), 0xf4f4f8, { at: [0.55 * s, 0.25, 0.05], scale: [1.4, 0.8, 0.8], rot: [0, 0, 0.6 * s] }).add(ball(0.22, 8, 6), 0xf4f4f8, { at: [0.22 * s, -0.6, 0], scale: [0.8, 1.4, 0.9] }); },
  gumworm(P) { for (let i = 0; i < 9; i++) P.add(ball(0.36, 10, 8), [0xff5f8f, 0xffb52e, 0x54d67a][i % 3], { at: [i * 0.36 - 1.4, 0.45 * Math.sin(i * 0.8), 0] }); for (const s of [-1, 1]) P.add(ball(0.1, 6, 5), 0xffffff, { at: [1.62, 0.2, 0.16 * s] }); },
  bubble(P) { P.add(ball(0.42, 14, 10), 0xe8d8ff).add(ball(0.1, 6, 5), 0xffffff, { at: [-0.18, 0.2, 0.32] }); },
  weed(P) { for (let i = 0; i < 6; i++) P.add(new THREE.TorusGeometry(0.62 - 0.05 * (i % 3), 0.05, 5, 16), [0xa8783c, 0x8a5e2c, 0xc49450][i % 3], { rot: [i * 0.9, i * 1.7, i * 0.5] }); },
  flutter: (P) => wings(P, 0xffb52e), flutter2: (P) => wings(P, 0xff6aa0), bat: bird(0x3a2a34, 0x5a2a3a, 0x3a2a34),
  airship(P) { P.add(ball(1.7, 22, 14), 0xff6a4a, { scale: [1, 1.12, 1] }).add(cone(1.05, 1.2, 14), 0xffcf3a, { at: [0, -1.75, 0], rot: [Math.PI, 0, 0] }); for (let i = 0; i < 6; i++) P.add(ball(0.5, 8, 12), 0xffcf3a, { at: [Math.cos(i / 6 * TAU) * 1.24, 0, Math.sin(i / 6 * TAU) * 1.24], scale: [0.8, 3.1, 0.8] }); P.add(cyl(0.45, 0.36, 0.55, 12), 0xa8713c, { at: [0, -2.9, 0] }); for (const x of [-0.35, 0.35]) P.add(cyl(0.03, 0.03, 0.9, 5), 0x6a4a2c, { at: [x, -2.35, 0] }); },
  vulture: bird(0x3a2a24, 0x4a362c, 0xf0b8a0), gull: bird(0xf4f6fa, 0xdfe6ee, 0xffffff),
};
/** [shape, how it moves, numbers]. round: a circle in the air · past: straight through the picture · leap: out of the sea and back · up: rises · rest: rides on the sea · visit: comes up, breathes, goes */
const LIFE = {      // every place here was chosen with mizan/bitsshot.mjs: it must be in the picture of the game's own camera
  cake: [['bee', 'round', { r: 6.2, y: 2.6, z: -6, w: 0.7, flap: 32 }], ['bee', 'round', { r: 7.4, y: 2, z: -6.5, w: -0.55, flap: 30, ph: 2 }], ['bee', 'round', { r: 4.4, y: 1.8, z: -8, w: 0.9, flap: 34, ph: 4 }], ['duck', 'rest', { x: -10.8, z: -4.6 }], ['bal0', 'up', { x: -9.6, z: -8.2, v: 1.1 }], ['bal1', 'up', { x: 9.8, z: -8.6, v: 0.9, ph: 9 }], ['bal2', 'up', { x: 11.4, z: -6.4, v: 1.25, ph: 17 }]],
  volcano: [['lavafish', 'leap', { x: 10.4, z: -5.4, h: 5.5, every: 6 }], ['lavafish', 'leap', { x: -10.6, z: -5, h: 4.6, every: 8, ph: 3 }], ['lavafish', 'leap', { x: 11.6, z: -7, h: 6, every: 9.5, ph: 5 }], ['bat', 'round', { r: 8, e: 0.22, y: 1.9, z: -8.6, w: 0.8, flap: 13 }], ['bat', 'round', { r: 7, e: 0.22, y: 1.4, z: -8.4, w: -0.9, flap: 14, ph: 2 }]],
  ice: [['icefish', 'leap', { x: -10.6, z: -5, h: 5, every: 7 }], ['icefish', 'leap', { x: 10.4, z: -5.6, h: 6, every: 6, ph: 2 }], ['icefish', 'leap', { x: 11.4, z: -4.8, h: 5.2, every: 6, ph: 2.35 }], ['whale', 'visit', { x: 12.6, z: -8, every: 19 }], ['bergy', 'rest', { x: -11.2, z: -6.2 }], ['gull', 'round', { r: 8, e: 0.22, y: 1.9, z: -8.6, w: 0.36, flap: 5 }], ['gull', 'round', { r: 7, e: 0.22, y: 1.3, z: -8.8, w: 0.42, flap: 6, ph: 2.4 }]],
  moon: [['ufo', 'past', { y: 1.2, z: -8.8, v: 5.5, every: 17, ph: 9 }], ['astro', 'past', { y: -4.6, z: -10, v: 0.9, every: 52, ph: 24, spin: 0.35 }], ['star', 'past', { y: 1, z: -20, v: 46, every: 6, fall: -9 }]],
  jelly: [['gummy', 'leap', { x: 10.4, z: -5, h: 5.5, every: 5.5 }], ['gummy', 'leap', { x: -10.6, z: -5.4, h: 5, every: 7.5, ph: 3 }], ['gumworm', 'visit', { x: -11.6, z: -7, every: 12, h: 1.4, quiet: 1 }], ...[[-10.2, -7, 0], [10.4, -7.6, 5], [-11.4, -5, 9], [11.4, -4.4, 13], [9.4, -9, 17]].map(([x, z, ph]) => ['bubble', 'up', { x, z, v: 1.4, ph }])],
  desert: [['weed', 'past', { y: SEA + 0.6, z: -7.4, v: 4.6, every: 13, roll: 1.4, hop: 1.1 }], ['weed', 'past', { y: SEA + 0.6, z: -11, v: -5.4, every: 17, ph: 6, roll: 1.4, hop: 0.9 }], ['vulture', 'round', { r: 8, e: 0.25, y: 1.8, z: -8.8, w: 0.3, flap: 1.6 }], ['vulture', 'round', { r: 7, e: 0.25, y: 2.3, z: -8.4, w: 0.34, flap: 1.3, ph: 3 }], ['vulture', 'round', { r: 9, e: 0.22, y: 1.3, z: -9, w: -0.3, flap: 1.8, ph: 1 }]],
};
/** dust: what flies up · foot: the print, how it looks when fresh and when old · step: [pitch, volume] of a foot · sea: rings · breath */
export const FEEL = {
  cake: { dust: 0xf7c3d6, foot: [0xd04f80, 0xe0618f], heart: 0xdcc090, step: [0.86, 0.8], ring: 0xffffff, sea: 0xffc0dc, wind: 0.5, drip: 0xf4faff },
  volcano: { dust: 0x6a5c5e, foot: [0xff8a2c, 0x33292d], hot: true, step: [0.78, 1], ring: 0xffd27a, sea: 0xff7a1c, wind: 0.8, drip: 0xff8a2c, sweat: 5 },
  ice: { dust: 0xf4faff, foot: [0x9ccbe6, 0xb4d8ec], heart: 0x6fb2d8, step: [1.5, 0.75], ring: 0xffffff, sea: 0xd8f4ff, wind: 1.5, drip: 0xbfe6ff, breath: 1.7 },
  moon: { dust: 0xd8d4e2, foot: [0x7a7488, 0x8b8599], heart: 0xb98a22, step: [0.62, 0.6], ring: null, sea: 0xffe08a, wind: 0.25, drip: null, slow: 0.4 },
  jelly: { dust: 0xffffff, foot: null, step: [1.25, 0.5], squish: true, ring: 0xffe0ff, sea: 0xe8c0ff, wind: 0.5, drip: 0xd8a8ff },
  desert: { dust: 0xecca8a, foot: [0xb98340, 0xc8924c], heart: 0x96592a, step: [0.7, 0.55], ring: 0xffe2a8, sea: 0xf0cf90, wind: 1.3, drip: 0xecca8a, breath: 0 },
};
/** what lies on the crates and barrels */
const HATS = {
  cake(P, crate) { const c = crate ? 0x4fc3ff : 0xff5a7a; if (crate) P.add(new THREE.BoxGeometry(0.88, 0.05, 0.16), c, { at: [0, 0.44, 0] }).add(new THREE.BoxGeometry(0.16, 0.05, 0.88), c, { at: [0, 0.445, 0] }); for (const s of [-1, 1]) P.add(ball(0.13, 10, 7), c, { at: [0.13 * s, 0.53, 0], scale: [1.3, 0.75, 0.7], rot: [0, 0, 0.4 * s] }); P.add(ball(0.08, 8, 6), 0xffffff, { at: [0, 0.52, 0] }); },
  volcano(P) { P.add(ball(0.2, 8, 6), 0x3a2c30, { at: [0.1, 0.46, 0.05], scale: [1.2, 0.5, 1] }).add(ball(0.09, 7, 5), 0xff7a1c, { at: [-0.16, 0.47, 0.1], scale: [1, 0.6, 1] }).add(ball(0.06, 7, 5), 0xffb03a, { at: [0.02, 0.5, -0.2] }); },
  ice(P, crate) { P.add(ball(0.44, 16, 8), 0xf8fcff, { at: [0, 0.4, 0], scale: [1.02, 0.34, 1.02] }).add(ball(0.2, 10, 6), 0xffffff, { at: [0.14, 0.52, 0.06], scale: [1, 0.55, 1] }); if (crate) for (const [x, z, h] of [[0.43, 0.2, 0.3], [0.43, -0.1, 0.2], [-0.2, 0.43, 0.26], [0.12, 0.43, 0.18]]) P.add(cone(0.05, h, 6), 0xd8f1ff, { at: [x, 0.38 - h / 2, z], rot: [Math.PI, 0, 0] }); },
  moon(P) { P.add(cyl(0.018, 0.018, 0.4, 5), 0xc0c4d0, { at: [0.2, 0.62, 0.2] }).add(ball(0.06, 8, 6), 0xff5a5a, { at: [0.2, 0.83, 0.2] }).add(ball(0.17, 10, 6), 0xc0c4d0, { at: [-0.1, 0.46, -0.05], scale: [1, 0.35, 1] }); },
  jelly(P) { for (const [x, z, c] of [[0, 0, 0xff5f8f], [0.2, 0.14, 0x54d67a], [-0.18, 0.12, 0xffb52e]]) P.add(ball(0.13, 10, 8), c, { at: [x, 0.5, z], scale: [1, 1.1, 1] }); },
  desert(P, crate) { P.add(ball(0.36, 14, 7), 0xe6b86c, { at: [0.04, 0.42, 0], scale: [1.05, 0.26, 0.95] }); if (!crate) P.add(ball(0.1, 8, 6), 0x5fa04a, { at: [0.1, 0.56, 0.05], scale: [0.8, 1.4, 0.8] }).add(ball(0.04, 6, 5), 0xff6aa0, { at: [0.1, 0.71, 0.05] }); },
};

class Many {      // one instanced mesh and who uses which place in it
  constructor(geo, mat, n, root, tint = true) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.castShadow = false; this.n = n; this.L = []; this.m.count = 0; if (tint) this.m.setColorAt(0, _c.set(0xffffff)); root.add(this.m); }
  push(o) { if (this.L.length >= this.n) this.L.shift(); this.L.push(o); return o; }
  draw(fn) { let k = 0; for (const o of this.L) if (fn(o)) { this.m.setMatrixAt(k, _m); this.m.setColorAt(k, _c); k++; } this.m.count = k; if (k) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; } }
}

/** the flyers, swimmers and rollers of a place */
class Life {
  constructor(list, root) {
    this.root = new THREE.Group(); this.root.name = 'bits'; root.add(this.root); this.t = 0; this.own = [];
    this.mat = this._own(makeClayMaterial({ color: 0xffffff, kind: 'toy', vertexColors: true, scale: 2, boil: false })); const G = {}, geo = (k) => { if (!G[k]) { const P = new Pile(); SHAPES[k](P); G[k] = this._own(P.geo()); } return G[k]; };
    this.actors = list.map(([shape, how, o]) => { const star = shape === 'star', m = new THREE.Mesh(star ? this._own(ball(0.35, 8, 6)) : geo(shape), star ? this._own(new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false })) : this.mat); m.castShadow = false; m.visible = false; this.root.add(m); return { m, how, o, t: o.ph || 0, n: 0, dir: 1, star }; });
  }
  _own(x) { this.own.push(x); return x; }
  ring() {} splash() {}
  dispose() { for (const x of this.own) x.dispose(); }
  _act(a, dt, g) {
    const { m, o } = a; a.t += dt; const T = a.t, V = g?.vfx;
    switch (a.how) {
      case 'round': { const p = T * o.w + (o.ph || 0) * 2, d = Math.sign(o.w), x = Math.cos(p) * o.r, e = o.e ?? 0.6, z = o.z + Math.sin(p) * o.r * e; m.visible = true; m.position.set(x, o.y + 0.4 * Math.sin(T * 1.3 + (o.ph || 0)), z); m.rotation.set(0, Math.atan2(-Math.sin(p) * d, Math.cos(p) * e * d), -0.25 * d); const f = Math.sin(T * o.flap); m.scale.set(1 - 0.12 * Math.abs(f), 1 + (o.flap > 20 ? 0.25 : 1.6) * f * (o.flap < 3 && Math.sin(T * 0.5) > 0 ? 0.15 : 0.55), 1); break; }
      case 'up': { const L = 22 / o.v, u = (T % L) / L; m.visible = true; m.position.set(o.x + 0.8 * Math.sin(T * 0.7 + (o.ph || 0)), SEA + u * 22, o.z); m.rotation.z = 0.12 * Math.sin(T * 0.9); const s = Math.min(1, u * 8) * Math.min(1, (1 - u) * 14); m.scale.setScalar(Math.max(0.001, s)); break; }
      case 'rest': m.visible = true; m.position.set(o.x + 0.5 * Math.sin(T * 0.21), SEA + 0.12 * Math.sin(T * 1.4), o.z + 0.4 * Math.cos(T * 0.17)); m.rotation.set(0.07 * Math.sin(T * 1.1), 0.7 + 0.5 * Math.sin(T * 0.13), 0.09 * Math.sin(T * 1.6)); break;
      case 'leap': { const D = 1.5, u = (T % o.every) / D, n = Math.floor(T / o.every); m.visible = u < 1; if (n !== a.n) { a.n = n; a.dir = Math.random() < 0.5 ? -1 : 1; a.x = o.x + R(-1.4, 1.4); a.z = o.z + R(-1, 1); a.wet = false; if (V) this.splash(a.x - 1.5 * a.dir, a.z, 0.7, g, 0); } if (!m.visible) { if (!a.wet && V && a.x !== undefined) { a.wet = true; this.splash(a.x + 1.5 * a.dir, a.z, 0.9, g, 0.16); } break; } if (a.x === undefined) { m.visible = false; break; } const vy = (1 - 2 * u) * 4 * o.h; m.position.set(a.x + (u - 0.5) * 3 * a.dir, SEA - 0.3 + 4 * o.h * u * (1 - u), a.z); m.rotation.set(0, a.dir > 0 ? 0 : Math.PI, Math.atan2(vy, 3) + 0.15 * Math.sin(T * 20)); m.scale.setScalar(1.1); break; }
      case 'visit': { const U = T % o.every, up = Math.min(1, Math.max(0, U - 1) / 1.4) * Math.min(1, Math.max(0, 8 - U) / 1.6), n = Math.floor(T / o.every); m.visible = up > 0.01; m.position.set(o.x + U * 0.22, SEA - (o.h || 2.4) * (1 - up) + 0.1 * Math.sin(T * 1.8), o.z); m.rotation.set(0, -0.35, 0.05 * Math.sin(T * 1.2) + 0.3 * (1 - up)); if (!o.quiet && V && U > 3 && U < 4.3) { for (let i = 0; i < 2; i++) V.emit('drop', { x: m.position.x + 0.9, y: SEA + 1.4, z: o.z, vx: R(-0.8, 0.8), vy: R(5, 7.5), vz: R(-0.8, 0.8), size: R(0.2, 0.34), life: 1.1, grav: 11, drag: 0.2, color: 0xe4f6ff }); if (a.n !== n) { a.n = n; this.ring(o.x + 1, o.z, 2.6); g.audio.play('ledge_slip', { pos: m.position, vol: 0.25, pitch: 0.5 }); } } break; }
      case 'past': { const U = T % o.every, span = 34, x = (U * Math.abs(o.v) - span) * Math.sign(o.v); m.visible = Math.abs(x) < span && T > 1; if (!m.visible) break; m.position.set(x, o.y + (o.fall ? o.fall * (x + span) / (2 * span) : 0) + (o.hop ? o.hop * Math.abs(Math.sin(U * 2.6)) : 0.35 * Math.sin(U * 1.2)), o.z); if (o.roll) m.rotation.set(0, 0, -x * o.roll); else if (o.sway) m.rotation.set(0, U * 0.15, 0.07 * Math.sin(U * 0.8)); else if (o.spin) m.rotation.set(U * o.spin * 0.6, U * o.spin, 0.4); else m.rotation.set(0, U * 2.2, 0.1 * Math.sin(U * 1.7)); if (a.star && V) V.emit('fire', { x, y: m.position.y, z: o.z, size: 0.55, life: 0.35, drag: 0, grow: -0.5, color: 0xfff0b0 }); if (o.hop && V && Math.random() < dt * 8) V.puff(x, SEA + 0.1, o.z, { count: 1, color: 0xf0cf90, size: 0.3, speed: 1 }); break; }
    }
  }
  /** what the place does to who stands in it */
  _bodies(dt, g) {
    const K = this.K, V = g.vfx, fight = g.match?.state !== 'intro';
    for (const f of g.fighters) {
      if (!f.alive || !f.model.visible || f.sunk) continue; const v = f.body.linvel(), sp = Math.hypot(v.x, v.z); let k = (this.puffT.get(f) ?? R(0, 1.5)) - dt * (0.6 + sp * 0.16);
      if (K.breath && k <= 0) { k = K.breath; f.headPos(_h); const s = f._sz || 1, a = f.yaw; for (let i = 0; i < 3; i++) V.emit('blob', { x: _h.x + Math.sin(a) * 0.3 * s, y: _h.y - 0.05, z: _h.z + Math.cos(a) * 0.3 * s, vx: Math.sin(a) * (0.8 + i * 0.25) + v.x * 0.4, vy: 0.25, vz: Math.cos(a) * (0.8 + i * 0.25) + v.z * 0.4, size: (0.08 + 0.03 * i) * s, life: 0.65, drag: 2.2, grav: -0.5, grow: 0.9, color: 0xffffff }); }
      if (K.sweat && k <= 0) { k = K.sweat * R(0.5, 1); if (fight) { f.headPos(_h); V.symbol('sweat', _h.x, _h.y + 0.3, _h.z, Math.cos(f.yaw), -Math.sin(f.yaw)); } }
      this.puffT.set(f, k); let w = this.wet.get(f) || 0;
      if (w > 0 && f.state === 'normal') { this.wet.set(f, w - dt); if (K.drip && Math.random() < dt * 9 * Math.min(1, w)) { const t = f.body.translation(); V.emit('drop', { x: t.x + R(-0.25, 0.25), y: t.y + R(-0.2, 0.5), z: t.z + R(-0.25, 0.25), vy: 0.3, size: R(0.07, 0.13), life: 0.55, grav: 11, drag: 0.2, color: K.drip }); } }
    }
  }
}
/** the older maps: who flies over them, and what a foot kicks up there */
export const LAND = {
  meadow: { dust: null, step: [1, 1], life: [['flutter', 'round', { r: 3.2, y: 1.7, z: -0.25, w: 0.9, flap: 21 }], ['flutter2', 'round', { r: 4.6, y: 2, z: 0.1, w: -0.7, flap: 19, ph: 2 }], ['gull', 'round', { r: 9, y: 3.2, z: -1.6, w: 0.3, flap: 5 }], ['gull', 'round', { r: 7.5, y: 4, z: -1.6, w: 0.34, flap: 6, ph: 2 }], ['airship', 'past', { y: -3.4, z: -2, v: 0.9, every: 60, ph: 28, sway: 1 }]] },
  frost: { dust: 0xf4faff, step: [1.45, 0.75], breath: 1.7, life: [['gull', 'round', { r: 9, y: 3.2, z: -1.6, w: 0.3, flap: 5 }], ['gull', 'round', { r: 7, y: 3.9, z: -1.6, w: 0.36, flap: 6, ph: 2 }], ['gull', 'round', { r: 8, y: 2.4, z: -1.7, w: 0.33, flap: 5.5, ph: 4 }]] },
  dunes: { dust: 0xecca8a, step: [0.72, 0.6], life: [['vulture', 'round', { r: 8, y: 3.2, z: -1.6, w: 0.3, flap: 1.6 }], ['vulture', 'round', { r: 10, y: 4, z: -1.7, w: 0.24, flap: 1.3, ph: 3 }]] },
  lava: { dust: 0x6a5c5e, step: [0.8, 1], life: [['bat', 'round', { r: 7, y: 3, z: -1.4, w: 0.8, flap: 13 }], ['bat', 'round', { r: 6, y: 3.6, z: -1.5, w: -0.9, flap: 14, ph: 2 }], ['bat', 'round', { r: 8, y: 2.6, z: -1.5, w: 0.7, flap: 12, ph: 4 }]] },
  candy: { dust: 0xf7c3d6, step: [1.15, 0.7], life: [['bee', 'round', { r: 5, y: 3.4, z: -1.1, w: 0.7, flap: 32 }], ['bee', 'round', { r: 6, y: 2.8, z: -1.2, w: -0.6, flap: 30, ph: 2 }], ['bal0', 'up', { x: -13, z: -1.5, v: 1.1 }], ['bal1', 'up', { x: 13, z: -1.7, v: 0.9, ph: 9 }]] },
};
export class MapBits extends Life {
  /** depth: how far the ground reaches to the back. In LAND z is counted in that */
  constructor(world, depth, root) { super(LAND[world].life.map(([a, b, o]) => [a, b, { ...o, z: o.z * Math.max(6, depth) }]), root); this.id = world; this.K = LAND[world]; this.puffT = new Map(); this.wet = new Map(); }
  update(dt, g) { this.t += dt; const V = g?.vfx; if (V && V.ground !== this.K.dust) { V.ground = this.K.dust; V.gk = 1; } for (const a of this.actors) this._act(a, dt, g); if (this.K.breath && V && dt > 0 && !g.replay?.playing) this._bodies(dt, g); }
}

export class StageBits extends Life {
  constructor(id, world, root) {
    super(LIFE[id], root); this.id = id; this.w = world; this.K = FEEL[id]; this.last = null; this.hats = {}; this.wet = new Map(); this.puffT = new Map();
    const flat = this._own(new THREE.CircleGeometry(1, 12)); flat.rotateX(-Math.PI / 2); const fm = this._own(this.K.hot ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : makeClayMaterial({ color: 0xffffff, kind: 'ground', scale: 3, boil: false })); fm.polygonOffset = true; fm.polygonOffsetFactor = -2; fm.polygonOffsetUnits = -2; this.feet = new Many(flat, fm, 90, this.root); this.feet.m.receiveShadow = !this.K.hot;
    const rg = this._own(new THREE.RingGeometry(0.86, 1, 40)); rg.rotateX(-Math.PI / 2); this.rings = new Many(rg, this._own(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })), 24, this.root);
    this.bob = new Many(this._own(new THREE.IcosahedronGeometry(1, 1)), this._own(makeClayMaterial({ color: 0xffffff, kind: 'toy', scale: 2, boil: false })), 30, this.root);
  }
  dispose() { super.dispose(); this.feet.m.dispose(); this.rings.m.dispose(); this.bob.m.dispose(); }

  // ------------------------------------------------------------------ called by the game
  /** a foot comes down (fighter.js). Returns [pitch, volume] for its sound */
  foot(f, t, sp, g) {
    const K = this.K, c = this.w.shape.cellAt(t.x, t.z), y = t.y - 0.65; if (!c || y > 0.5) return K.step; f._foot = -(f._foot || 1); const sz = (f._sz || 1), ox = Math.cos(f.yaw) * 0.13 * f._foot * sz, oz = -Math.sin(f.yaw) * 0.13 * f._foot * sz, x = t.x + ox, z = t.z + oz;
    if (K.foot) this.feet.push({ x, z, yaw: f.yaw, s: (0.13 + 0.05 * sz) * (f.colossus ? 1.25 : 1), t: 0, c, solid: c.solid });
    if (K.squish) this.w.mesh.poke(c, 0.28 * sz); else if (f.colossus) this.w.mesh.poke(c, 0.5);
    if (sp > 4.2 && Math.random() < 0.75) g.vfx.emit(this.id === 'jelly' ? 'star' : 'blob', { x, y: 0.08, z, vx: -Math.sin(f.yaw) * R(0.4, 1.2) + R(-0.4, 0.4), vy: R(0.7, 1.6), vz: -Math.cos(f.yaw) * R(0.4, 1.2) + R(-0.4, 0.4), size: this.id === 'jelly' ? 0.07 : R(0.08, 0.16) * sz, life: R(0.3, 0.55), drag: 3, grav: 2, color: this.id === 'volcano' && Math.random() < 0.4 ? 0xff7a1c : K.dust });
    return K.step;
  }
  ring(x, z, s = 1, y = SEA) { if (this.K.ring) for (let i = 0; i < 2; i++) this.rings.push({ x, z, y, s: s * (1 + i * 0.7), t: -0.16 * i, life: 1.5 }); }
  splash(x, z, s, g, vol = 0.5) { const V = g.vfx; this.ring(x, z, s); for (let i = 0; i < 7 * s; i++) { const a = Math.random() * TAU; V.emit('blob', { x: x + Math.cos(a) * 0.3, y: SEA, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * R(0.6, 2) * s, vy: R(3.5, 7) * Math.sqrt(s), vz: Math.sin(a) * R(0.6, 2) * s, size: R(0.12, 0.28) * s, life: 0.9, grav: 14, drag: 0.3, color: this.K.sea }); } if (vol) g.audio.play('splat', { pos: { x, y: SEA, z }, vol, pitch: this.id === 'desert' ? 0.45 : this.id === 'volcano' ? 0.55 : 0.9 }); }
  /** a slab went under: rings, and a few crumbs of it that float for a while */
  fell(c, color, g) { this.ring(c.cx, c.cz, 1.9); if (this.id === 'moon') return; for (let i = 0; i < 3; i++) this.bob.push({ x: c.cx + R(-1, 1), z: c.cz + R(-1, 1), s: R(0.16, 0.34), t: -0.3 * i, ph: R(0, 6), c: color }); }
  /** what a new crate wears here */
  hat(kind) { const k = kind === 'crate' ? 'crate' : 'barrel'; if (!this.hats[k]) { const P = new Pile(); HATS[this.id](P, k === 'crate'); this.hats[k] = this._own(P.geo()); } const m = new THREE.Mesh(this.hats[k], this.mat); m.castShadow = true; m.name = 'hat'; return m; }

  // ------------------------------------------------------------------ every drawn frame
  update(dt, g) {
    this.t += dt; for (const a of this.actors) this._act(a, dt, g); this._marks(dt); if (!g?.vfx || dt <= 0 || g.replay?.playing) return; this._heard(g); this._bodies(dt, g); this._floor(dt, g); this._air(dt, g);
  }
  _marks(dt) {
    const K = this.K;
    this.feet.L = this.feet.L.filter((o) => (o.t += dt) < 7 && (o.c.state === 'ok' || o.c.state === 'crack'));
    if (K.foot) this.feet.draw((o) => { const u = o.t / 7, k = u > 0.75 ? (1 - u) * 4 : 1; _q.setFromEuler(_e.set(0, o.yaw, 0)); _m.compose(_p.set(o.x, 0.024, o.z), _q, _s.set(o.s * 0.62 * k, 1, o.s * k)); _c.set(!K.hot && o.solid && K.heart ? K.heart : K.foot[0]); if (K.hot) _c.lerp(new THREE.Color(K.foot[1]), Math.min(1, u * 2.6)); return true; });
    this.rings.L = this.rings.L.filter((o) => (o.t += dt) < o.life);
    if (K.ring) this.rings.draw((o) => { if (o.t < 0) return false; const u = o.t / o.life, s = o.s * (0.5 + 1.9 * Math.sqrt(u)); _q.identity(); _m.compose(_p.set(o.x, o.y + 0.02 + 0.06 * (1 - u), o.z), _q, _s.set(s, 1, s)); _c.set(K.ring).lerp(new THREE.Color(K.sea), u); return u < 0.98; });
    this.bob.L = this.bob.L.filter((o) => (o.t += dt) < 8);
    this.bob.draw((o) => { if (o.t < 0.9) return false; const u = Math.min(1, (o.t - 0.9) * 2) * Math.min(1, (8 - o.t) * 1.2); _q.setFromEuler(_e.set(o.t * 0.4 + o.ph, o.ph, 0.4 * Math.sin(o.t * 1.6))); _m.compose(_p.set(o.x, SEA - 0.5 * (1 - u) + 0.12 * Math.sin(o.t * 1.9 + o.ph), o.z), _q, _s.set(o.s * 1.2, o.s * 0.8, o.s)); _c.set(o.c); return true; });
  }
  /** the list of what happened since the last frame */
  _heard(g) {
    const E = g.events, S = this.w.set; let i = E.length; while (i > 0 && E[i - 1] !== this.last && E.length - i < 60) i--; const fresh = this.last ? E.slice(i) : []; this.last = E.at(-1) || null;
    for (const e of fresh) {
      if (e.type === 'eliminated' && e.cause === 'fall') { const f = g.fighters.find((x) => x.name === e.who), t = f?.lastPos; if (t) { this.later = [...(this.later || []), { t: 0.12, x: t.x, z: t.z, s: 1.5 }]; this.wet.set(f, 3.4); } S.oh(); }
      else if (e.type === 'mode_colossus') { S.blow(1); S.faint(); S.flags(g.fighters.find((x) => x.name === e.who)); }
      else if (e.type === 'mode_toppled') { S.wave(); S.flags(null); }
      else if (e.type === 'stage_hit') S.blow(0.6); else if (e.type === 'slab') S.blow(0.2);
      else if (e.type === 'round_end') { S.wave(true); S.flags(g.fighters.find((x) => x.name === e.winner)); } else if (e.type === 'round_start') S.flags(null);
      else if (e.type === 'catch' || e.type === 'ledge_yank' || e.type === 'ride_on') S.cheer(0.7);
    }
    if (this.later?.length) { for (const s of this.later) s.t -= 1 / 60; for (const s of this.later) if (s.t <= 0) this.splash(s.x, s.z, s.s, g, 0.9); this.later = this.later.filter((s) => s.t > 0); }
  }
  /** cracked slabs trickle, and what a crate wears is put on */
  _floor(dt, g) {
    for (const c of this.w.F.cells) if (c.state === 'crack' && Math.random() < dt * 0.55 || c.state === 'shake' && Math.random() < dt * 14) this._crumb(c, g);
    for (const it of g.items.list) if (!it.hatted && (it.kind === 'crate' || it.kind === 'barrel') && it.mesh) { it.hatted = true; it.mesh.add(this.hat(it.kind)); }
  }
  _crumb(c, g) { const i = Math.floor(Math.random() * c.poly.length), p = c.poly[i], q = c.poly[(i + 1) % c.poly.length], u = Math.random(); g.vfx.emit('chunk', { x: p[0] + (q[0] - p[0]) * u, y: -0.25, z: p[1] + (q[1] - p[1]) * u, vx: R(-0.3, 0.3), vy: 0, vz: R(-0.3, 0.3), size: R(0.05, 0.13), life: 1.3, grav: 12, drag: 0.1, grow: 0, color: this.w.color(c) }); }
  /** smoke of the crater, bubbles in the lava, dust devils */
  _air(dt, g) {
    const V = g.vfx, C = this.w.set.crater; if (C && Math.random() < dt * 3.4) V.emit('blob', { x: C[0] + R(-1.6, 1.6), y: C[1], z: C[2], vx: R(0.4, 1.4), vy: R(2, 3.2), vz: 0, size: R(1.4, 2.4), life: 3.4, drag: 0.25, grav: -0.3, grow: 1.1, color: pick([0x5a4a4e, 0x6c5a5c, 0x4a3c42]) });
    if (this.id === 'volcano' && Math.random() < dt * 1.6) { const a = R(0, TAU), x = Math.cos(a) * R(11, 16), z = Math.sin(a) * R(8, 13); V.emit('fire', { x, y: SEA + 0.1, z, vy: 0.5, size: 0.25, life: 0.7, drag: 0, grow: 2.4, color: 0xffa03a }); this.rings.push({ x, z, y: SEA, s: 0.6, t: -0.6, life: 1.1 }); }
    if (this.id === 'desert') { this.devil = (this.devil ?? 5) - dt; if (this.devil < 0) { const u = -this.devil / 5, x = -15 + 30 * u, a = this.t * 13; for (let i = 0; i < 2; i++) { const h = Math.random(); V.emit('blob', { x: x + Math.cos(a + i * 3 + h * 4) * (0.4 + h), y: SEA + h * 3.4, z: -11 + Math.sin(a + i * 3 + h * 4) * (0.4 + h), vx: 3, vy: 1.6, vz: 0, size: 0.24 + 0.2 * h, life: 0.5, drag: 1, color: 0xe9c988 }); } if (u >= 1) this.devil = R(9, 16); } }
    if (this.id === 'ice' && Math.random() < dt * 2.2) { const c = pick(this.w.F.cells); if (c.state === 'ok') V.emit('star', { x: c.cx + R(-0.8, 0.8), y: 0.08, z: c.cz + R(-0.6, 0.6), size: 0.1, life: 0.35, drag: 0, grow: 0.6, spin: [0, 0, 3], color: 0xffffff }); }
  }
}
