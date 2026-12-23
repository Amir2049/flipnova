// What stands round and under a stage (game/stages.js): the pillar it grows out of, the scenery, a crowd of small clay
// folk who hop when something breaks, and the stage's own creature (the volcano's cone, the worm). Procedural clay, all
// of it. Looks only.
import * as THREE from 'three';
import { makeClayMaterial } from './clayMaterial.js';
import { RNG } from '../core/rng.js';
import { Pile, ball, cyl, cone, lathe } from './shapes.js';

const V = (x, y) => new THREE.Vector2(x, y), TAU = Math.PI * 2, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
/** a hand-pressed lump: a ball pushed about */
function rock(rng, r = 1, k = 0.24, d = 2) { const g = new THREE.IcosahedronGeometry(r, d), a = g.attributes.position, f = [rng.range(1, 3), rng.range(1, 3), rng.range(1, 3), rng.range(0, 6)]; for (let i = 0; i < a.count; i++) { _p.fromBufferAttribute(a, i); const u = 1 + k * Math.sin(_p.x / r * f[0] * 2 + f[3]) * Math.cos(_p.z / r * f[1] * 2 + _p.y / r * f[2]); a.setXYZ(i, _p.x * u, _p.y * u, _p.z * u); } g.computeVertexNormals(); return g; }
const around = (n, r0, r1, rng, fn, back = 0.12) => { for (let i = 0; i < n; i++) { const a = Math.PI * (1 + back) + (i + rng.range(0.15, 0.85)) / n * Math.PI * (1 - 2 * back), r = rng.range(r0, r1); fn(Math.cos(a) * r, Math.sin(a) * r * 0.8, rng, i); } };

const SEA = -9;
/** folk: one little body, looking to +Z. K: colours */
const FOLK = {
  cake(P) { P.add(ball(0.5, 14, 10), 0xd98f4e, { scale: [0.8, 1, 0.55], at: [0, 0.5, 0] }).add(ball(0.42, 14, 10), 0xe09a58, { at: [0, 1.25, 0] }); for (const s of [-1, 1]) P.add(ball(0.17, 8, 6), 0xd98f4e, { at: [0.5 * s, 0.75, 0.05], scale: [1.4, 0.8, 0.8] }).add(ball(0.06, 6, 5), 0x2a1a12, { at: [0.15 * s, 1.32, 0.37] }); for (const y of [0.3, 0.55, 0.8]) P.add(ball(0.06, 6, 5), 0xffffff, { at: [0, y, 0.3] }); P.add(new THREE.TorusGeometry(0.15, 0.03, 5, 10, Math.PI), 0xffffff, { at: [0, 1.2, 0.36], rot: [0, 0, Math.PI] }); },
  volcano(P) { P.add(ball(0.5, 14, 10), 0xd8402a, { scale: [0.95, 0.9, 0.85], at: [0, 0.55, 0] }); for (const s of [-1, 1]) P.add(cone(0.11, 0.34, 8), 0xffd27a, { at: [0.26 * s, 1.08, 0], rot: [0, 0, -0.35 * s] }).add(ball(0.13, 8, 6), 0xffffff, { at: [0.18 * s, 0.68, 0.36] }).add(ball(0.06, 6, 5), 0x1a0a0a, { at: [0.18 * s, 0.68, 0.48] }); P.add(ball(0.12, 8, 5), 0x4a0c08, { at: [0, 0.42, 0.4], scale: [1.4, 0.6, 0.5] }); },
  ice(P) { P.add(ball(0.55, 14, 10), 0x2b3550, { scale: [0.8, 1.15, 0.75], at: [0, 0.62, 0] }).add(ball(0.46, 12, 8), 0xffffff, { scale: [0.8, 1.05, 0.5], at: [0, 0.56, 0.22] }).add(cone(0.1, 0.26, 7), 0xff9a2e, { at: [0, 0.92, 0.52], rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) P.add(ball(0.06, 6, 5), 0x101018, { at: [0.15 * s, 1.03, 0.42] }).add(ball(0.2, 8, 6), 0x2b3550, { at: [0.46 * s, 0.6, 0], scale: [0.35, 1.5, 0.8], rot: [0, 0, 0.3 * s] }).add(ball(0.14, 7, 5), 0xff9a2e, { at: [0.17 * s, 0.04, 0.2], scale: [1, 0.4, 1.5] }); },
  moon(P) { P.add(ball(0.42, 14, 10), 0x7fe06a, { scale: [0.85, 1, 0.8], at: [0, 0.45, 0] }).add(ball(0.44, 14, 10), 0x8df078, { at: [0, 1.05, 0], scale: [1.15, 0.85, 1] }).add(ball(0.24, 12, 8), 0xffffff, { at: [0, 1.1, 0.33] }).add(ball(0.12, 8, 6), 0x20123a, { at: [0, 1.1, 0.52] }); for (const s of [-1, 1]) P.add(cyl(0.025, 0.025, 0.4, 5), 0x7fe06a, { at: [0.2 * s, 1.55, 0], rot: [0, 0, -0.35 * s] }).add(ball(0.09, 7, 6), 0xffd23a, { at: [0.28 * s, 1.76, 0] }); },
  jelly(P) { P.add(ball(0.46, 14, 10), 0xff6a8a, { at: [0, 0.45, 0] }).add(ball(0.38, 14, 10), 0xff6a8a, { at: [0, 1.08, 0] }); for (const s of [-1, 1]) P.add(ball(0.16, 8, 6), 0xff6a8a, { at: [0.28 * s, 1.42, 0] }).add(ball(0.055, 6, 5), 0x3a1020, { at: [0.13 * s, 1.15, 0.34] }).add(ball(0.17, 8, 6), 0xff6a8a, { at: [0.43 * s, 0.68, 0.1] }); P.add(ball(0.08, 6, 5), 0xffc0d0, { at: [0, 1.02, 0.36] }); },
  desert(P) { P.add(ball(0.4, 14, 10), 0xc98a4c, { scale: [0.75, 1.35, 0.7], at: [0, 0.6, 0] }).add(ball(0.34, 14, 10), 0xd49a5a, { at: [0, 1.32, 0.04] }).add(ball(0.28, 10, 8), 0xf2d6a4, { scale: [0.75, 1.4, 0.5], at: [0, 0.6, 0.2] }).add(ball(0.08, 6, 5), 0x3a2418, { at: [0, 1.28, 0.38] }); for (const s of [-1, 1]) P.add(ball(0.12, 7, 5), 0x5a3a22, { at: [0.14 * s, 1.4, 0.24] }).add(ball(0.05, 6, 5), 0x120a06, { at: [0.14 * s, 1.41, 0.34] }).add(ball(0.09, 6, 5), 0xc98a4c, { at: [0.26 * s, 1.56, 0] }); },
};
const seatOf = { cake: 0xfff0f6, volcano: 0x3a2c30, ice: 0xeaf6ff, moon: 0xb9b4c4, jelly: 0x6fe0b0, desert: 0xd9a868 };

/** the scenery. Each fills P (matte), G (shiny or glowing) and may add things that move */
const SETS = {
  cake(S, P, G, r) {
    S.pillar([[2.3, -1.4], [2.4, -5.4], [2.6, -6.6], [5.6, -6.8], [5.9, -7.1], [5.9, -8.4], [5.7, -8.7], [9.6, -8.75], [10.1, -8.5], [10.3, -8.6], [10, -9.1], [0, -9.2]], [[-2.2, 0xe8b066], [-3.0, 0xfff4e4], [-4.4, 0xd99c52], [-4.9, 0xc8324c], [-6.5, 0xe8b066], [-7.3, 0x8a4c2a], [-8.72, 0x6e3a20], [-99, 0xb8d8ea]]);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; P.add(ball(0.5, 12, 9), 0xfff4f8, { at: [Math.cos(a) * 5.6, -6.7, Math.sin(a) * 4.6], scale: [1, 0.8, 1] }); G.add(ball(0.32, 12, 9), 0xe0203c, { at: [Math.cos(a) * 5.6, -6.15, Math.sin(a) * 4.6] }); }
    around(9, 15, 24, r, (x, z, q, i) => { const h = q.range(5, 10); P.add(cyl(0.5, 0.5, h), [0x6ec6ff, 0xffd84a, 0xa877ff, 0x6ee07a][i % 4], { at: [x, SEA + h / 2, z] }); for (let k = 0; k < 5; k++) P.add(new THREE.TorusGeometry(0.52, 0.09, 6, 18), 0xffffff, { at: [x, SEA + h * (k + 0.6) / 5, z], rot: [Math.PI / 2 + 0.35, 0.1, 0] }); P.add(cyl(0.05, 0.05, 0.5, 6), 0x3a2a20, { at: [x, SEA + h + 0.2, z] }); S.flame(x, SEA + h + 0.75, z, 0.55); });
    around(8, 25, 40, r, (x, z, q, i) => { const n = 3 + (i % 3), R = q.range(2.2, 3.4); for (let k = 0; k < n; k++) P.add(cyl(R, R, 0.9, 28), [0xffb3cf, 0xb8e6c8, 0xffe3a0, 0xd4b8ff][(i + k) % 4], { at: [x, SEA + 0.7 + k * 2.1, z] }).add(cyl(R * 1.04, R * 1.04, 0.5, 28), 0xfff6ea, { at: [x, SEA + 1.4 + k * 2.1, z] }).add(cyl(R, R, 0.8, 28), [0xffb3cf, 0xb8e6c8, 0xffe3a0, 0xd4b8ff][(i + k) % 4], { at: [x, SEA + 2.0 + k * 2.1, z] }); });
    for (const [x, z, s] of [[-13.5, -3.5, 1.5], [14.5, -2, 1.7], [-15, 5, 1.2]]) { G.add(ball(s, 22, 16), 0xe3203a, { at: [x, SEA + 1 + s, z] }); P.add(new THREE.TorusGeometry(s * 1.3, 0.07, 6, 18, 1.4), 0x4f8a34, { at: [x + s * 1.3, SEA + 1 + s * 1.7, z], rot: [0, 0, 1.6] }); }
  },
  volcano(S, P, G, r) {
    S.pillar([[2.5, -1.2], [2.5, -3], [2.9, -5], [3.8, -7], [5.4, -8.4], [6.8, -9.2]], [[-3, 0x4b4145], [-5, 0x3a2f33], [-7.4, 0x2c2226], [-99, 0x5a2014]]);
    P.add(lathe([[24, 0], [17, 3.4], [11, 8.4], [6.8, 14], [4.8, 18.6], [4.0, 19.2], [3.2, 18.2], [0, 17.4]], 44), 0x5a3a36, { at: [0, SEA, -42], dark: 0.35 }); G.add(ball(3.4, 20, 8), 0xff7a1c, { at: [0, SEA + 17.6, -42], scale: [1, 0.35, 1] });
    for (const [a, w] of [[-0.25, 1.1], [0.35, 0.8], [0.05, 1.4]]) { const pts = [[4.5, 18.7], [6.9, 14.3], [11.2, 8.7], [17.4, 3.5], [24, 0.3]].map(([R, y]) => new THREE.Vector3(Math.sin(a + 0.1 * Math.sin(y)) * R, SEA + y, -42 + Math.cos(a + 0.1 * Math.sin(y)) * R)); G.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, w, 8), 0xff6a14); } S.crater = [0, SEA + 19, -42];
    around(12, 15, 30, r, (x, z, q) => { const n = q.int(3, 6), h = q.range(3, 9); for (let k = 0; k < n; k++) { const H = h * q.range(0.5, 1), a = k / n * TAU; P.add(cyl(0.75, 0.85, H, 6), k & 1 ? 0x4a3d42 : 0x3a3034, { at: [x + Math.cos(a) * 1.2, SEA + H / 2, z + Math.sin(a) * 1.2] }); } });
    for (const [x, z, s] of [[-14, 2, 1.6], [14.5, 1, 1.9], [-12.5, 8.5, 1.1], [13, 8, 1.2]]) P.add(rock(r, s), 0x40343a, { at: [x, SEA + 0.6, z], dark: 0.3 });
  },
  ice(S, P, G, r) {
    G.add(rock(r, 6.5, 0.16, 3), 0x8fd0f2, { at: [0, -11.6, 0], scale: [1.2, 0.8, 0.95] }); S.pillar([[2.6, -1.1], [2.5, -3.2], [2.9, -5.2], [4, -7], [6, -9.2]], [[-2.4, 0xcdeaf9], [-4.4, 0xa3d8f4], [-99, 0x74bfe8]], true);
    around(11, 20, 44, r, (x, z, q) => { const h = q.range(5, 15), w = h * q.range(0.35, 0.6); G.add(new THREE.ConeGeometry(w, h, q.int(5, 7), 2), 0xbfe4f8, { at: [x, SEA + h * 0.42, z], rot: [q.range(-0.12, 0.12), q.range(0, 6), q.range(-0.12, 0.12)], dark: 0.35 }); P.add(new THREE.ConeGeometry(w * 0.5, h * 0.46, 6, 2), 0xffffff, { at: [x, SEA + h * 0.74, z], rot: [0, q.range(0, 6), 0] }); });
    for (const [x, z, s] of [[-14, 1, 2.2], [14.5, -1, 2.6], [-12, 8.6, 1.5], [12.6, 8.2, 1.7], [-18, -6, 2.4], [18, -7, 2.8]]) P.add(rock(r, s, 0.1), 0xf6fbff, { at: [x, SEA + 0.2, z], scale: [1.25, 0.28, 1], dark: 0.25 });
    P.add(cyl(0.12, 0.12, 5, 8), 0x8a5a32, { at: [0, -6.4, -13.5] }).add(ball(1.4, 18, 10), 0xe8e2d4, { at: [0, SEA + 0.6, -13.5], scale: [1.6, 0.5, 1] }).add(ball(1.4, 18, 10), 0xc0392b, { at: [0, SEA + 0.4, -13.5], scale: [1.7, 0.45, 1.05] });
    S.banner(1.3, -4.7, -13.5);
  },
  moon(S, P, G, r) {
    P.add(ball(9.5, 48, 30), 0xf2c94a, { at: [0, -16.2, 0], scale: [1.35, 1, 1.05], dark: 0.45 }); for (let i = 0; i < 15; i++) { const a = r.range(0, TAU), e = r.range(0.42, 1.15), x = Math.cos(a) * Math.cos(e), z = Math.sin(a) * Math.cos(e), y = Math.sin(e), s = r.range(0.5, 1.3); P.add(ball(s, 14, 8), 0xd09f2c, { at: [x * 9.45 * 1.35, -16.2 + y * 9.45, z * 9.45 * 1.05], scale: [1, 0.55, 1] }); }
    S.pillar([[2.5, -1.2], [2.1, -3.6], [2.5, -5.6], [4.6, -7.4]], [[-99, 0xe0a92e]]);
    G.add(ball(13, 44, 28), 0x3f8fe0, { at: [-24, 7, -72] }); for (let i = 0; i < 13; i++) { const a = r.range(-1.3, 1.3), e = r.range(-0.9, 0.9), s = r.range(2.6, 5.4); P.add(ball(s, 14, 10), i % 3 ? 0x5fc25a : 0xffffff, { at: [-24 + Math.sin(a) * Math.cos(e) * 12, 7 + Math.sin(e) * 12, -72 + Math.cos(a) * Math.cos(e) * 12], scale: [1, 0.62, 0.45], rot: [-e, a, 0] }); }
    G.add(ball(3.6, 28, 18), 0xff9a5a, { at: [27, 13, -66] }); P.add(new THREE.TorusGeometry(5.6, 0.7, 8, 48), 0xffd9a8, { at: [27, 13, -66], rot: [1.25, 0.3, 0], scale: [1, 1, 0.3] });
    const R = [13.5, -6, -9]; P.add(lathe([[0, 6.4], [0.5, 5.6], [1.05, 4], [1.25, 2.4], [1.15, 0.8], [0.8, 0], [0, 0]], 26), 0xf4f4f8, { at: R }).add(lathe([[0, 6.5], [0.55, 5.6], [0.95, 4.5], [0, 4.4]], 26), 0xe0344a, { at: R }).add(ball(0.42, 14, 10), 0x4ab8ff, { at: [R[0], R[1] + 3.3, R[2] + 1.05], scale: [1, 1, 0.5] }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; P.add(ball(0.8, 10, 8), 0xe0344a, { at: [R[0] + Math.cos(a) * 1.35, R[1] + 0.6, R[2] + Math.sin(a) * 1.35], scale: [0.28, 1.4, 0.8], rot: [0, -a, 0] }); } P.add(ball(4, 24, 14), 0xc9c5d2, { at: [13.5, -9.8, -9], dark: 0.4 });
    S.stars(420);
  },
  jelly(S, P, G, r) {
    S.pillar([[2.3, -1.2], [2.5, -4.6], [3, -6], [4.6, -6.6], [5.2, -8.2], [8.6, -8.6], [9, -8.9], [0, -9.2]], [[-3, 0xff5f8f], [-5.8, 0xffb52e], [-8.4, 0x54d67a], [-99, 0xffffff]], true);
    around(12, 15, 27, r, (x, z, q, i) => { const h = q.range(5, 10), R = q.range(1.4, 2.4), cl = [0xff5f8f, 0x54d67a, 0xffb52e, 0x9a6bff, 0x3cc2ff][i % 5]; P.add(cyl(0.17, 0.17, h, 8), 0xffffff, { at: [x, SEA + h / 2, z] }); G.add(ball(R, 24, 18), cl, { at: [x, SEA + h + R * 0.7, z], scale: [1, 1, 0.45] }); P.add(new THREE.TorusGeometry(R * 0.55, R * 0.09, 6, 26), 0xffffff, { at: [x, SEA + h + R * 0.7, z + R * 0.36] }); });
    around(14, 28, 44, r, (x, z, q, i) => { const s = q.range(3, 6); G.add(ball(s, 24, 16), [0xff8fb0, 0x8fe8a8, 0xffd070, 0xbfa0ff, 0x8fdcff][i % 5], { at: [x, SEA, z], scale: [1, q.range(0.9, 1.6), 1] }); });
    for (const [x, z, c] of [[-13.6, 0, 0xff5f8f], [14, 1.5, 0x3cc2ff], [-12.6, 8, 0xffb52e], [13, 8, 0x9a6bff]]) G.add(new THREE.CapsuleGeometry(0.9, 1.5, 8, 18), c, { at: [x, SEA + 1, z], rot: [0.3, 0, 1.2] });
  },
  desert(S, P, G, r) {
    S.pillar([[2.7, -1.2], [3.1, -2.6], [2.9, -4.2], [3.8, -5.6], [4.4, -7.4], [7.5, -9.2]], [[-2, 0xe0a45a], [-3.2, 0xc06f38], [-4.4, 0xf0cb8c], [-5.8, 0xc97a40], [-7.4, 0xa55a2e], [-99, 0xe2b878]]);
    for (const [x, z, h, a] of [[-17, -34, 15, 0.2], [2, -44, 21, 0.7], [21, -36, 12, 0.4]]) { P.add(new THREE.ConeGeometry(h * 0.85, h, 4, 8), 0xe3b468, { at: [x, SEA + h / 2, z], rot: [0, a, 0], dark: 0.25 }); P.add(new THREE.ConeGeometry(h * 0.17, h * 0.2, 4, 2), 0xffe9b0, { at: [x, SEA + h * 0.905, z], rot: [0, a, 0] }); }
    around(9, 15, 26, r, (x, z, q, i) => { const h = q.range(3, 6.4), g = [0x5fa04a, 0x6fb055][i & 1]; P.add(new THREE.CapsuleGeometry(0.62, h, 8, 14), g, { at: [x, SEA + h / 2, z] }); for (const s of [-1, 1]) if (q.next() < 0.75) { const y = SEA + h * q.range(0.35, 0.6); P.add(new THREE.CapsuleGeometry(0.3, 0.8, 6, 10), g, { at: [x + s * 0.95, y, z], rot: [0, 0, Math.PI / 2] }).add(new THREE.CapsuleGeometry(0.3, 1.2, 6, 10), g, { at: [x + s * 1.45, y + 0.7, z] }); } P.add(ball(0.24, 8, 6), 0xff6aa0, { at: [x, SEA + h + 0.7, z] }); });
    for (const [x, z, s] of [[-14, 3, 2], [14.5, 2, 2.3], [13.4, 8.4, 1.3], [-13, 8.6, 1.2]]) P.add(rock(r, s, 0.14), 0xcf8748, { at: [x, SEA + 0.3, z], scale: [1.1, 0.9, 1], dark: 0.35 });
  },
};
const LOOKS = { cake: { splash: 0xffc0dc }, volcano: { splash: 0xff7a1c, glow: 1.4 }, ice: { splash: 0xe8f8ff }, moon: { splash: 0xffe08a }, jelly: { splash: 0xff9ad0 }, desert: { splash: 0xf0cf90 } };

export class StageSet {
  constructor(id, world) {
    this.id = id; this.w = world; this.K = LOOKS[id]; this.root = new THREE.Group(); this.root.name = 'set'; this.r = new RNG(31 + id.length * 7); this.t = 0; this.joy = 0; this.flames = []; this.shots = [];
    const P = new Pile(), G = new Pile(); SETS[id](this, P, G, this.r); this.folkSeats = this._seats(P);
    this.root.add(P.mesh({ shadow: true })); if (G.idx.length) this.root.add(G.mesh({ roughness: 0.22, clearcoat: 0.8, bump: 0.1, ...(id === 'volcano' ? { emissive: 1 } : {}) }));
    if (id === 'volcano') { const m = this.root.children.at(-1).material; m.emissive = new THREE.Color(0xff5a10); m.emissiveIntensity = 1.5; }
    if (this.flames.length) this._flames(); this._folk(); if (id === 'desert') this._worm(); if (id === 'volcano') this._lava();
  }
  /** what the stage grows out of: an outline turned round, coloured by height */
  pillar(P, bands, shiny = false) { const q = new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.15).getPoints(P.length * 5).map((p) => V(Math.max(0, p.x), p.y)), g = new THREE.LatheGeometry(q.reverse(), 56), a = g.attributes.position, C = []; for (let i = 0; i < a.count; i++) { const y = a.getY(i), n = 1 + 0.018 * Math.sin(a.getX(i) * 2.3 + y * 3) * Math.cos(a.getZ(i) * 2.1), b = bands.find(([h]) => y > h) || bands.at(-1); a.setX(i, a.getX(i) * n); a.setZ(i, a.getZ(i) * n); _c.set(b[1]).multiplyScalar(0.62 + 0.38 * Math.min(1, Math.max(0, (y + 9) / 7))); C.push(_c.r, _c.g, _c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, makeClayMaterial({ color: 0xffffff, kind: shiny ? 'gloss' : 'ground', vertexColors: true, scale: 0.9, boil: false })); m.receiveShadow = true; m.scale.set(1.12, 1, 0.9); this.root.add(m); }
  /** a cloth that waves */
  banner(x, y, z) { const g = new THREE.PlaneGeometry(2.4, 1.5, 12, 3); this.flag = new THREE.Mesh(g, makeClayMaterial({ color: 0xffffff, kind: 'toy', scale: 1, boil: false, side: THREE.DoubleSide })); this.flag.position.set(x, y, z); this.root.add(this.flag); }
  flame(x, y, z, s) { this.flames.push([x, y, z, s]); }
  _flames() { const g = lathe([[0, 1.3], [0.12, 0.95], [0.34, 0.45], [0.36, 0.15], [0.2, -0.12], [0, -0.2]], 12); this.fire = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffc93a }), this.flames.length); this.fire.frustumCulled = false; this.root.add(this.fire); }
  stars(n) { const p = []; for (let i = 0; i < n; i++) { const a = this.r.range(0, TAU), y = this.r.range(-0.75, 0.85), k = Math.sqrt(1 - y * y); p.push(Math.cos(a) * k * 150, y * 150, Math.sin(a) * k * 150); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6dc, size: 0.75, fog: false, sizeAttenuation: true })); m.frustumCulled = false; this.root.add(m); }
  /** three stands of little folk behind and beside the stage */
  _seats(P) { const L = [], c = seatOf[this.id]; for (const [x, z, n, y, w] of [[-9.4, -12.2, 7, -1.5, 3.6], [0, -13.4, 9, -1.1, 4.6], [9.4, -12.2, 7, -1.5, 3.6]]) { P.add(ball(1, 26, 14), c, { at: [x, y - 0.8, z], scale: [w, 0.85, 1.5], dark: 0.45 }).add(cone(w * 0.62, 6, 18), c, { at: [x, y - 4.1, z], rot: [Math.PI, 0, 0], scale: [1, 1, 0.45], dark: -0.5 }); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1; L.push({ x: x + u * w * 0.86, y: y - 0.05 - 0.36 * u * u, z: z + (i & 1 ? 0.45 : -0.35), s: this.r.range(0.72, 0.95), ph: this.r.range(0, 6), hop: 0, v: 0 }); } } return L; }
  _folk() { const P = new Pile(); FOLK[this.id](P); const n = this.folkSeats.length; this.folk = new THREE.InstancedMesh(P.geo(), makeClayMaterial({ color: 0xffffff, kind: 'toy', vertexColors: true, scale: 3, boil: false }), n); this.folk.castShadow = false; this.folk.frustumCulled = false; const T = { cake: [0xffffff, 0xf4d8c0, 0xd8b090], volcano: [0xffffff, 0xffc890, 0xd890c0], ice: [0xffffff, 0xe4ecff, 0xffffff], moon: [0xffffff, 0xc8f0ff, 0xffe0ff], jelly: [0xffffff, 0xffff90, 0xb0ffd0, 0xc8b0ff], desert: [0xffffff, 0xffe8c8, 0xe0c0a0] }[this.id]; for (let i = 0; i < n; i++) this.folk.setColorAt(i, _c.set(T[i % T.length])); this.root.add(this.folk);
    const F = new Pile(); F.add(cyl(0.022, 0.022, 0.95, 5), 0xf4ecd8, { at: [0, 0.47, 0] }); const g = F.geo(); this.poles = new THREE.InstancedMesh(g, makeClayMaterial({ color: 0xffffff, kind: 'toy', vertexColors: true, scale: 3, boil: false }), 9); const c = new THREE.PlaneGeometry(0.62, 0.36, 5, 1); c.translate(0.32, 0.75, 0); this.cloth = new THREE.InstancedMesh(c, makeClayMaterial({ color: 0xffffff, kind: 'toy', scale: 3, boil: false, side: THREE.DoubleSide }), 9); this.cloth0 = c.attributes.position.array.slice(); for (const m of [this.poles, this.cloth]) { m.frustumCulled = false; m.castShadow = false; m.count = 0; this.root.add(m); }
    this.eye = { x: 0, z: 0 }; this.mood = { duck: 0, oh: 0, blow: 0, wave: -1, party: 0, flag: 0, bored: 0 }; this.colour = new THREE.Color(0xffffff); }
  /** something happened: they jump */
  cheer(k = 1) { this.joy = Math.min(1.6, this.joy + k); this.mood.bored = 0; for (const s of this.folkSeats) if (Math.random() < 0.35 + 0.5 * k && s.hop <= 0.01) s.v = 2.4 + 2.2 * Math.random() * k; }
  /** they go down behind the edge of their stand (the worm!) */
  duck(t) { this.mood.duck = t; this.mood.bored = 0; }
  /** somebody fell: everybody stretches and holds his breath */
  oh() { this.mood.oh = 0.9; this.mood.bored = 0; }
  /** a blast: candles go out, folk lean back */
  blow(k) { this.mood.blow = Math.max(this.mood.blow, k); if (k > 0.5) for (const f of this.flames) f.out = Math.random() < 0.75 ? 1.2 + Math.random() * 3.5 : 0; }
  /** the wave goes round, from one end to the other; party: with clay confetti in the winner's colour */
  wave(party = false) { this.mood.wave = 0; if (party) this.mood.party = 2.6; this.mood.bored = 0; }
  /** one of them cannot take it */
  faint() { const s = this.folkSeats[Math.floor(Math.random() * this.folkSeats.length)]; s.out = 3.4; }
  /** little flags in somebody's colour */
  flags(f) { this.mood.flag = f ? 1 : 0; if (f) this.colour.set(f.color?.getHex ? f.color.getHex() : f.color ?? 0xffffff); }
  /** whom they look at: the giant, else whoever hangs on by his fingers, else the middle of the fight */
  _watch(dt, g) {
    let x = 0, z = 0, n = 0, best = null; for (const f of g?.fighters || []) { if (!f.alive) continue; const t = f.body.translation(); if (f.colossus || (f.state === 'ledge' && !best)) best = t; x += t.x; z += t.z; n++; if (f.state === 'ledge') this.mood.oh = Math.max(this.mood.oh, 0.15); }
    if (best) { x = best.x; z = best.z; } else if (n) { x /= n; z /= n; } const k = 1 - Math.exp(-3.5 * dt); this.eye.x += (x - this.eye.x) * k; this.eye.z += (z - this.eye.z) * k;
    if (g?.match?.rules?.clayRules && this.mood.flag < 1 && g.match.state === 'fight') { let l = null; for (const f of g.fighters) if ((f.clayN || 0) >= 15 && (!l || f.clayN > l.clayN)) l = f; if (l) { this.mood.flag = 0.6; this.colour.set(l.color?.getHex ? l.color.getHex() : l.color ?? 0xffffff); } else this.mood.flag = 0; }
  }
  _people(dt, g) {
    const M = this.mood, V = g?.vfx, live = dt > 0 && V; this._watch(dt, g); for (const k of ['duck', 'oh', 'blow', 'party']) M[k] = Math.max(0, M[k] - dt * (k === 'blow' ? 1.6 : 1)); if (M.wave >= 0 && (M.wave += dt) > 3.4) M.wave = M.party > 0 ? 0 : -1; M.bored += dt; let nf = 0; const slow = this.id === 'moon' ? 0.4 : 1;
    this.folkSeats.forEach((s, i) => {
      const w = M.wave >= 0 && Math.abs(M.wave * 9 - 14 - s.x) < 0.8; if (w && s.hop <= 0.01) s.v = 4.2 * Math.sqrt(slow);
      s.v -= 15 * slow * dt; s.hop = Math.max(0, s.hop + s.v * dt); if (s.hop <= 0) { s.v = this.joy > 0.25 && !s.out && Math.sin(this.t * 3 + s.ph) > 0.6 ? 2 + 2 * this.joy : 0; if (s.up) { s.sq = 0.3; s.up = false; } } else s.up = true;
      s.sq = Math.max(0, (s.sq || 0) - dt * 2); s.low = (s.low || 0) + ((M.duck > 0 ? 1 : 0) - (s.low || 0)) * Math.min(1, dt * (M.duck > 0 ? 9 : 2.5 + (i % 4))); s.out = Math.max(0, (s.out || 0) - dt); s.fall = (s.fall || 0) + ((s.out > 0 ? 1 : 0) - (s.fall || 0)) * Math.min(1, dt * 6);
      const still = M.oh > 0, b = (still ? 0.16 : 0.05 * Math.sin(this.t * 2.2 + s.ph)) + (s.hop > 0 ? 0.12 : 0) - s.sq - 0.06 * s.fall, yaw = Math.atan2(this.eye.x - s.x, this.eye.z - s.z) + (still ? 0 : 0.1 * Math.sin(this.t * 0.9 + s.ph));
      _q.setFromEuler(_e.set(-0.34 * M.blow - 1.35 * s.fall, yaw, still ? 0 : 0.07 * Math.sin(this.t * 1.7 + s.ph), 'YXZ')); _m.compose(_p.set(s.x, s.y + s.hop - 1.15 * s.low * s.s, s.z), _q, _s.set(s.s * (1 - b * 0.5), s.s * (1 + b), s.s * (1 - b * 0.5))); this.folk.setMatrixAt(i, _m);
      if (M.flag > 0 && i % 3 === 1 && nf < 9 && s.fall < 0.3) { const a = 0.35 * Math.sin(this.t * (3 + 3 * M.flag) + s.ph) * (0.5 + M.flag * 0.5); _q.setFromEuler(_e.set(0, yaw * 0.4, a)); _m.compose(_p.set(s.x + 0.42 * s.s, s.y + s.hop + 0.55 * s.s - 1.15 * s.low * s.s, s.z + 0.12), _q, _s.setScalar(s.s * (0.9 + 0.35 * M.flag))); this.poles.setMatrixAt(nf, _m); this.cloth.setMatrixAt(nf, _m); nf++; }
      if (live && M.party > 0 && Math.random() < dt * 1.6) V.emit('disc', { x: s.x, y: s.y + 1.6, z: s.z, vx: (Math.random() - 0.5) * 3, vy: 5 + 3 * Math.random(), vz: 2 + 3 * Math.random(), size: 0.12 + 0.08 * Math.random(), life: 1.9, drag: 1.1, grav: 5 * slow, color: Math.random() < 0.6 ? this.colour.getHex() : 0xffffff });
    });
    if (live && M.bored > 9 && this.joy < 0.05) { M.bored = 7.2; const s = this.folkSeats[Math.floor(this.t * 7) % this.folkSeats.length]; V.symbol('zed', s.x, s.y + 1.7, s.z, 0.6, 0); }      // nothing happens: one of them nods off
    this.folk.instanceMatrix.needsUpdate = true; this.poles.count = this.cloth.count = nf; if (nf) { this.poles.instanceMatrix.needsUpdate = this.cloth.instanceMatrix.needsUpdate = true; this.cloth.material.color.copy(this.colour); const A = this.cloth.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = this.cloth0[i * 3]; A.array[i * 3 + 2] = 0.1 * x / 0.6 * Math.sin(this.t * 9 - x * 9); } A.needsUpdate = true; }
  }

  // ------------------------------------------------------------------ the creatures
  _worm() {
    const P = []; const n = 30; for (let i = 0; i <= n; i++) P.push([0.78 + 0.09 * Math.cos(i * 1.6) - 0.12 * (i / n), i / n * 9]); P.push([0.82, 9.25], [0.6, 9.5], [0.42, 9.1], [0.2, 8.4], [0, 8.2]);
    const g = lathe(P, 26), a = g.attributes.position, C = []; for (let i = 0; i < a.count; i++) { const y = a.getY(i), r = Math.hypot(a.getX(i), a.getZ(i)), mouth = y > 8.1 && r < 0.62; _c.set(mouth ? 0x8a1f38 : Math.cos(y / 9 * 30 * 1.6) > 0 ? 0xe8709a : 0xd4557f); C.push(_c.r, _c.g, _c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const W = (this.worm = new THREE.Group()), body = new THREE.Mesh(g, makeClayMaterial({ color: 0xffffff, kind: 'toy', vertexColors: true, scale: 1.4, boil: false })); body.castShadow = true; W.add(body); this.wormGeo = g; this.worm0 = a.array.slice();
    const T = new Pile(); for (let i = 0; i < 9; i++) { const t = i / 9 * TAU; T.add(cone(0.1, 0.34, 8), 0xfff6e0, { at: [Math.cos(t) * 0.66, 9.5, Math.sin(t) * 0.66], rot: [Math.sin(t) * -0.6, 0, Math.cos(t) * 0.6] }); } for (const s of [-1, 1]) T.add(ball(0.27, 14, 10), 0xffffff, { at: [0.42 * s, 8.75, 0.72] }).add(ball(0.13, 10, 8), 0x1a0f14, { at: [0.42 * s, 8.75, 0.95] }).add(ball(0.3, 12, 6), 0xd4557f, { at: [0.42 * s, 8.95, 0.7], scale: [1, 0.55, 1], rot: [0.5, 0, -0.35 * s] }); this.wormHead = T.mesh({ scale: 3 }); W.add(this.wormHead); W.visible = false; this.root.add(W); this.wormT = 9;
    this.bump = new THREE.Mesh(ball(1, 22, 12), makeClayMaterial({ color: 0xe6b86c, kind: 'ground', scale: 1.6, boil: false })); this.bump.visible = false; this.bump.castShadow = true; this.root.add(this.bump);
  }
  _lava() { this.blob = new THREE.Mesh(rock(this.r, 0.85, 0.12), new THREE.MeshBasicMaterial({ color: 0xff8a24 })); this.blob.visible = false; this.root.add(this.blob); }
  life(e) { if (e.type === 'hunt') this.duck(3.2); if (e.type === 'aim' && this.id === 'volcano') this.cheer(0.8); if (e.type === 'hit' && this.worm) { this.worm.position.set(e.x, 0, e.z); this.worm.rotation.y = Math.atan2(-e.x * 0.3, 6 - e.z); this.wormT = 0; } }
  update(dt, g) {
    this.t += dt; this.joy = Math.max(0, this.joy - dt * 0.5); const L = this.w.life;
    this._people(dt, g);
    if (this.fire) { this.flames.forEach((F, i) => { const [x, y, z, s] = F, was = F.out > 0; if (was) { F.out -= dt; if (g?.vfx && dt > 0 && Math.random() < dt * 5) g.vfx.emit('blob', { x, y, z, vx: 0.2, vy: 1.5, vz: 0, size: 0.22, life: 1.1, drag: 0.5, grow: 0.8, color: 0xd8d4d8 }); } F.k = (F.k ?? 1) + ((F.out > 0 ? 0 : 1) - (F.k ?? 1)) * Math.min(1, dt * (F.out > 0 ? 18 : 5)); const f = 1 + 0.16 * Math.sin(this.t * 11 + i * 2) + 0.08 * Math.sin(this.t * 23 + i), k = Math.max(0.001, F.k * s); _q.setFromEuler(_e.set(0.12 * Math.sin(this.t * 7 + i), 0, 0.12 * Math.cos(this.t * 6 + i * 1.4))); _m.compose(_p.set(x, y, z), _q, _s.set(k * (2 - f), k * f * 1.2, k * (2 - f))); this.fire.setMatrixAt(i, _m); }); this.fire.instanceMatrix.needsUpdate = true; }
    if (this.flag) { const A = this.flag.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const u = (A.getX(i) + 1.2) / 2.4; A.setZ(i, 0.34 * u * Math.sin(this.t * 5 - u * 6)); } A.needsUpdate = true; this.flag.geometry.computeVertexNormals(); }
    if (this.blob) { const on = L.phase === 'aim' && L.at; this.blob.visible = !!on; if (on) { const u = 1 - Math.max(0, L.t) / L.t0, C = this.crater; this.blob.position.set(C[0] + (L.at.x - C[0]) * u, C[1] + (0 - C[1]) * u + 52 * u * (1 - u), C[2] + (L.at.z - C[2]) * u); this.blob.rotation.set(this.t * 7, this.t * 5, 0); this.blob.scale.setScalar(2.6 - 1.7 * u); if (g && dt > 0) g.vfx.emit('fire', { x: this.blob.position.x, y: this.blob.position.y, z: this.blob.position.z, vx: 0, vy: 1, vz: 0, size: 0.9 - 0.3 * u, life: 0.5, drag: 1, grow: -0.4, color: 0xff7a1c }); } }
    if (this.worm) {
      const hunt = L.at && (L.phase === 'hunt' || L.phase === 'aim'); this.bump.visible = !!hunt; if (hunt) { const k = L.phase === 'aim' ? 1.15 + 0.25 * Math.abs(Math.sin(this.t * 24)) : 1; this.bump.position.set(L.at.x, -0.16, L.at.z); this.bump.scale.set(0.95 * k, 0.5 * k, 0.85 * k); if (g && dt > 0 && g.vfx.rng.next() < dt * 22) g.vfx.puff(L.at.x, 0.1, L.at.z, { count: 1, color: 0xe2c078, size: 0.3, speed: 2.4, flat: true }); }
      this.wormT += dt; const T = this.wormT, up = T < 0.16 ? T / 0.16 : T < 0.85 ? 1 : 1 - Math.min(1, (T - 0.85) / 0.45); this.worm.visible = T < 1.3;
      if (this.worm.visible) { const A = this.wormGeo.attributes.position, sway = 0.5 * Math.sin(T * 9) * up, y0 = -10 + 5.6 * up * (2 - up) ; this.worm.position.y = y0; const bend = (y) => { const q = Math.max(0, y - 4) / 5; return q * q * sway; }; for (let i = 0; i < A.count; i++) { const k = i * 3; A.array[k] = this.worm0[k] + bend(this.worm0[k + 1]); } A.needsUpdate = true; this.wormHead.position.x = bend(9); }
    }
  }
  dispose() { this.root.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); o.material.dispose(); } }); }
}
