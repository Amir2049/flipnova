// THE BEAST: a big soft clay thing that lives under the island (game/feast.js has the rules, game/feastFx.js acts him).
// Everything about how he stands is in one list of numbers, P: whoever keeps that list can show him again (the replay does).
// Procedural clay, no files.
import * as THREE from 'three';
import { makeClayMaterial } from './clayMaterial.js';
import { Pile, ball, cone, cyl } from './shapes.js';
export { BEAST_OF } from '../game/tricks.js';

/** the list: head (x y z yaw pitch roll), jaws 0..1, eyes (left-right, up-down), lids 0 wide..1 shut, cross 0..1, legs in his mouth 0..1, how they kick, the lump in his neck (0 head..1 tail, -1 none), swell (cheeks) -1..1, tongue 0..1, where the neck comes from (x y z), and whether it arches over the rim 0..1 */
export const POSE = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'open', 'ex', 'ey', 'lid', 'cross', 'legs', 'kick', 'lump', 'puff', 'tongue', 'bx', 'by', 'bz', 'arch'];
export const pose0 = () => ({ x: 0, y: -9, z: 9, yaw: 0, pitch: 0, roll: 0, open: 0, ex: 0, ey: 0, lid: 0.15, cross: 0, legs: 0, kick: 0, lump: -1, puff: 0, tongue: 0, bx: 0, by: -10, bz: 9, arch: 0 });
/** what he looks like: he changes with what he has been fed (game/belly.js) */
export const SKINS = {
  plum: { skin: 0x7a45d8, belly: 0xb9a0f5, spot: 0x4fd6c0, horn: 0xffd34a, lip: 0x5a2fae },
  lime: { skin: 0x57b83a, belly: 0xd6ef8a, spot: 0x2f7f3a, horn: 0xff9a3a, lip: 0x3a8a2a },
  berry: { skin: 0xe0457a, belly: 0xffc0d4, spot: 0x8f1f55, horn: 0xfff2d0, lip: 0xa82a5a },
  tiger: { skin: 0xf08a2a, belly: 0xffe0a8, spot: 0x3a2418, horn: 0xffffff, lip: 0xb85a14 },
  night: { skin: 0x2f3a78, belly: 0x8fa0ea, spot: 0xffe25a, horn: 0x9ff0ff, lip: 0x1d2552 },
  gold: { skin: 0xf0b22a, belly: 0xfff0b0, spot: 0xd8503a, horn: 0xff5a7a, lip: 0xb87a10 },
};
/** Every world has its own beast. Same mouth, same list of numbers; another animal.
 *  K: his own colours (until he has earned a coat); up/low: how the two halves of the skull are stretched; eyes: x y z size;
 *  teeth: big fangs (n, r, h); neck: how thick; hat: where it sits */
export const KINDS = {
  worm: { name: 'GOBBLER', up: [1, 1, 1], low: [1, 1, 1], eyes: [[-0.43, 0.86, 1.12, 1.06], [0.43, 0.86, 1.12, 0.94]], hat: [0.02, 0.98, 0.62], neck: 1 },
  dragon: { name: 'CINDER', K: { skin: 0xd8382a, belly: 0xffc56a, spot: 0x8a1c1c, horn: 0x3a2a30, lip: 0x9a2320 }, up: [0.88, 0.72, 1.32], low: [0.86, 0.85, 1.26], eyes: [[-0.5, 0.74, 0.72, 0.84], [0.5, 0.74, 0.72, 0.84]], hat: [0, 0.72, 0.28], neck: 0.92, brow: true },
  angler: { name: 'GLIMMER', K: { skin: 0x16808e, belly: 0x9af0d8, spot: 0xff7ac8, horn: 0xffe25a, lip: 0x0e5564 }, up: [1.12, 0.92, 0.94], low: [1.2, 1.35, 1.04], eyes: [[-0.86, 0.62, 0.98, 0.86], [0.86, 0.62, 0.98, 0.86]], hat: [0, 0.92, 0.12], neck: 0.88, teeth: 'needles' },
  walrus: { name: 'TUSKER', K: { skin: 0xe9f1fa, belly: 0x9fc6ea, spot: 0xc4d9ee, horn: 0xfff3d6, lip: 0x7f9fc8 }, up: [1.12, 1.05, 0.96], low: [1.02, 0.9, 0.9], eyes: [[-0.36, 0.86, 1.14, 0.68], [0.36, 0.86, 1.14, 0.68]], hat: [0, 1.0, 0.5], neck: 1.12, teeth: 'tusks' },
  alien: { name: 'ZORBLE', K: { skin: 0x9ad83a, belly: 0xe6ffb0, spot: 0x5a2fae, horn: 0xc86aff, lip: 0x4f8f22 }, up: [1.05, 0.8, 1], low: [1.02, 0.85, 1], eyes: [[-0.72, 1.55, 0.85, 0.78], [0, 1.86, 0.7, 1.08], [0.72, 1.55, 0.85, 0.78]], hat: [0, 0.72, 0.2], neck: 0.8, teeth: 'pegs', stalks: true },
  toad: { name: 'SAND BUMP', K: { skin: 0xc99a4a, belly: 0xffeec2, spot: 0x8a5a2a, horn: 0x7f9f3a, lip: 0x9a6a2e }, up: [1.36, 0.66, 0.92], low: [1.34, 1.25, 0.95], eyes: [[-0.86, 0.72, 0.78, 1.22], [0.86, 0.72, 0.78, 1.22]], hat: [0, 0.62, 0.55], neck: 1.22, teeth: 'none', tongue: 1.35 },
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
const SIZE = 1.5, NECK = 11, half = (r, up) => new THREE.SphereGeometry(r, 40, 18, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);

export class BeastMesh {
  constructor(skin = 'plum', hat = null, kind = 'worm') {
    const D0 = this.kind = KINDS[kind] || KINDS.worm, K = (skin === 'plum' && D0.K) || SKINS[skin] || SKINS.plum, worm = D0 === KINDS.worm; this.root = new THREE.Group(); this.root.name = 'beast'; this.head = new THREE.Group(); this.root.add(this.head); this.P = pose0(); this.t = 0;
    const clay = (color, o = {}) => { const m = makeClayMaterial({ color, kind: 'toy', scale: 1.1, boil: false, ...o }); if (o.side !== undefined) m.side = o.side; return m; };
    // the upper half: a dome with horns, spots, nostrils, a ridge; under it a red palate and the teeth
    const U = new Pile(), D = new Pile(), W = new Pile(); this.up = new THREE.Group(); this.up.position.set(0, 0.02, -0.72); this.low = new THREE.Group(); this.low.position.copy(this.up.position); this.head.add(this.up, this.low); const skull = new THREE.Group(), jaw = new THREE.Group(); skull.scale.set(...D0.up); jaw.scale.set(...D0.low); this.up.add(skull); this.low.add(jaw);
    const o = [0, 0, 0.72]; U.add(half(1, true), K.skin, { at: o, scale: [1.18, 0.86, 1.16] }).add(new THREE.TorusGeometry(1, 0.085, 10, 48), K.lip, { at: o, rot: [Math.PI / 2, 0, 0], scale: [1.18, 1.16, 1.2] });
    for (const [x, y, z, r] of [[-0.62, 0.55, 0.35, 0.2], [0.72, 0.42, 0.2, 0.16], [0.15, 0.8, 0.05, 0.17], [-0.3, 0.72, -0.3, 0.13], [0.5, 0.62, -0.35, 0.18], [-0.85, 0.3, -0.05, 0.13]]) U.add(ball(r, 14, 10), K.spot, { at: [x, y, z + 0.6], scale: [1, 0.5, 1], rot: [0.4, 0, -x * 0.9] });
    for (const s of [-1, 1]) { if (kind !== 'dragon' && kind !== 'walrus') U.add(ball(0.13, 12, 9), K.skin, { at: [0.24 * s, 0.4, 1.72], scale: [1, 0.8, 0.8] }).add(ball(0.07, 8, 6), 0x2a1230, { at: [0.25 * s, 0.42, 1.81] }); if (worm) for (let k = 0; k < 4; k++) U.add(cyl(0.15 - 0.032 * k, 0.18 - 0.032 * k, 0.2, 12), k & 1 ? K.lip : K.horn, { at: [(0.62 + 0.09 * k + 0.02 * k * k) * s, 0.78 + 0.15 * k, 0.42 - 0.03 * k], rot: [-0.15, 0, -0.45 * s - 0.1 * k * s] }); }
    if (worm) for (let k = 0; k < 4; k++) U.add(cone(0.15, 0.32, 8), K.horn, { at: [0, 0.97 - 0.1 * k * k * 0.5, 0.45 - 0.34 * k], rot: [-0.5 - 0.2 * k, 0, 0], scale: [0.7, 1, 1.2] });
    D.add(half(1, false), K.belly, { at: o, scale: [1.12, 0.62, 1.12] }).add(new THREE.TorusGeometry(1, 0.1, 10, 48), K.lip, { at: o, rot: [Math.PI / 2, 0, 0], scale: [1.14, 1.13, 1.1] });
    // teeth: big in front, small behind, one is missing
    const T = new Pile(), ivory = 0xfff8ea, tk = D0.teeth || 'fangs';
    if (tk === 'fangs') {
      for (let i = 0; i < 11; i++) { if (i === 6) continue; const a = (i - 5) * 0.3, b = 1 - Math.abs(i - 5) * 0.075; W.add(cone(0.13 * b, 0.36 * b, 9), ivory, { at: [Math.sin(a) * 1.02, -0.15 * b, 0.72 + Math.cos(a) * 1.0], rot: [Math.PI, 0, 0] }); }
      for (let i = 0; i < 10; i++) { const a = (i - 4.5) * 0.31, b = 1 - Math.abs(i - 4.5) * 0.07; T.add(cone(0.12 * b, 0.3 * b, 9), ivory, { at: [Math.sin(a) * 0.97, 0.14 * b, 0.72 + Math.cos(a) * 0.95] }); }
    } else if (tk === 'needles') {
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, h = [0.3, 0.5, 0.36][i % 3]; W.add(cone(0.075, h, 7), ivory, { at: [Math.sin(a) * 1.02, -h * 0.42, 0.72 + Math.cos(a) * 1.0], rot: [Math.PI, 0, 0] }); }
      for (let i = 0; i < 10; i++) { const a = (i - 4.5) * 0.33, h = [0.62, 0.38, 0.5][i % 3]; T.add(cone(0.085, h, 7), ivory, { at: [Math.sin(a) * 1.04, h * 0.4, 0.72 + Math.cos(a) * 1.02], rot: [0.16 * Math.cos(a), 0, -0.16 * Math.sin(a)] }); }
    } else if (tk === 'pegs') for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.5; W.add(cyl(0.12, 0.13, 0.2, 12), ivory, { at: [Math.sin(a) * 0.98, -0.08, 0.72 + Math.cos(a) * 0.96] }); if (i !== 2) T.add(cyl(0.13, 0.12, 0.2, 12), ivory, { at: [Math.sin(a + 0.22) * 0.96, 0.1, 0.72 + Math.cos(a + 0.22) * 0.94] }); }
    else if (tk === 'tusks') { for (let i = 0; i < 4; i++) W.add(cyl(0.12, 0.11, 0.16, 10), ivory, { at: [(i - 1.5) * 0.2, -0.06, 1.68] }); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.42; T.add(ball(0.11, 10, 8), ivory, { at: [Math.sin(a) * 0.95, 0.04, 0.72 + Math.cos(a) * 0.93] }); } }
    const add = (p, P, x = {}) => { const m = P.mesh({ scale: 1.1, shadow: true, ...x }); m.castShadow = true; p.add(m); return m; }; add(skull, U); add(jaw, D); const wet = { roughness: 0.3, clearcoat: 0.6 }; if (tk !== 'none') { add(skull, W, wet); add(jaw, T, wet); } this._own(kind, K, add);
    const red = clay(0xa3203a, { side: THREE.DoubleSide, roughness: 0.35 }), dark = clay(0x3a0a18, { side: THREE.DoubleSide }), pal = new THREE.Mesh(half(1, true), red), bed = new THREE.Mesh(half(1, false), red), throat = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), dark);
    pal.position.z = bed.position.z = 0.72; pal.scale.set(1.08, 0.36, 1.06); bed.scale.set(1.04, 0.3, 1.04); skull.add(pal); jaw.add(bed); throat.position.set(0, 0, 0.12); throat.scale.set(1.3, 0.85, 0.5); jaw.add(throat);
    this.tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.95, 8, 18), clay(0xff7a9a, { roughness: 0.3, clearcoat: 0.5 })); this.tongue.geometry.rotateX(Math.PI / 2); this.tongue.geometry.translate(0, 0, 0.45); this.tongue.scale.set(1.15, 0.45, 1); this.tongue.position.set(0, -0.1, 0.35); this.low.add(this.tongue);
    // eyes: big, wet, never still
    const white = clay(0xffffff, { roughness: 0.18, clearcoat: 1, bump: 0.05 }), black = clay(0x1a1020, { roughness: 0.1, clearcoat: 1, bump: 0 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }), lidM = clay(K.lip); this.eyes = [];
    for (const [ex, ey, ez, er] of D0.eyes) { const s = Math.sign(ex), E = new THREE.Group(); E.position.set(ex, ey, ez); E.scale.setScalar(er); const w = new THREE.Mesh(ball(0.37, 26, 18), white), pu = new THREE.Group(), p = new THREE.Mesh(ball(0.185, 18, 12), black), g = new THREE.Mesh(ball(0.055, 8, 6), glint), lid = new THREE.Mesh(half(0.4, true), lidM); p.position.z = 0.27; p.scale.z = 0.7; g.position.set(0.07, 0.09, 0.38); pu.add(p, g); w.castShadow = true; lid.castShadow = true; E.add(w, pu, lid); this.up.add(E); this.eyes.push({ pu, lid, s }); }
    // the neck: soft rings, one after the other, and a lump that goes down it
    const N = ball(1, 22, 14), nm = clay(0xffffff); this.neck = new THREE.InstancedMesh(N, nm, NECK); this.neck.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NECK * 3), 3); const c = new THREE.Color(); for (let i = 0; i < NECK; i++) { c.set(i & 1 ? K.belly : K.skin).toArray(this.neck.instanceColor.array, i * 3); } this.neck.castShadow = true; this.neck.receiveShadow = true; this.neck.frustumCulled = false; this.root.add(this.neck);
    // somebody's legs, sticking out
    this.legs = new THREE.Group(); this.legMat = clay(0xff8844); const shoe = clay(0x4a2e1e); this.leg = [-1, 1].map((s) => { const L = new THREE.Group(), a = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), this.legMat), f = new THREE.Mesh(ball(0.19, 14, 10), shoe); a.position.y = 0.26; f.position.set(0, 0.6, 0.07); f.scale.set(0.85, 0.7, 1.3); L.add(a, f); L.position.set(0.24 * s, 0, 0); this.legs.add(L); return L; }); this.legs.position.set(0, 0.06, 1.72); this.legs.rotation.x = 1.05; this.head.add(this.legs);
    if (hat) this._hat(hat); this.head.scale.setScalar(SIZE); this.set(this.P);
  }
  /** what only this one has */
  _own(kind, K, add) {
    const U = new Pile(), D = new Pile(), W = new Pile(), wet = { roughness: 0.25, clearcoat: 0.7 };
    if (kind === 'dragon') {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 5; k++) W.add(cyl(0.17 - 0.032 * k, 0.2 - 0.032 * k, 0.3, 12), k & 1 ? 0x5a4048 : K.horn, { at: [(0.42 + 0.1 * k) * s, 0.72 + 0.17 * k - 0.012 * k * k, 0.16 - 0.24 * k], rot: [-0.95, 0, -0.3 * s] });      // swept back
        U.add(ball(0.2, 14, 10), K.skin, { at: [0.27 * s, 0.32, 2.1], scale: [1, 0.85, 1] }).add(ball(0.1, 10, 8), 0x2a0a10, { at: [0.29 * s, 0.37, 2.25] });
        U.add(ball(0.3, 14, 10), K.spot, { at: [0.5 * s, 1.03, 0.78], scale: [1.35, 0.34, 1.1], rot: [0.3, 0, 0.5 * s] });      // an angry brow
        for (let k = 0; k < 3; k++) U.add(cone(0.16 - 0.03 * k, 0.5 - 0.1 * k, 7), 0xff9a2a, { at: [(0.98 - 0.02 * k) * s, 0.28 - 0.22 * k, 0.3 - 0.06 * k], rot: [-0.7, 0, -1.25 * s], scale: [1, 1, 0.45] });      // frills of flame
      }
      for (let k = 0; k < 6; k++) U.add(cone(0.17 - 0.012 * k, 0.5 - 0.035 * k, 8), k & 1 ? 0xffd24a : 0xff7a1f, { at: [0, 0.8 - 0.028 * k * k, 0.82 - 0.3 * k], rot: [-0.55 - 0.1 * k, 0, 0], scale: [0.6, 1, 1.1] });
    } else if (kind === 'angler') {
      for (let k = 0; k < 9; k++) { const u = k / 8, a = u * 2.2; U.add(ball(0.09 - 0.03 * u, 10, 8), K.skin, { at: [0, 0.85 + Math.sin(a) * 0.95, 0.45 + (1 - Math.cos(a)) * 0.98] }); }      // the rod, and the lamp on it
      this.lamp = new THREE.Mesh(ball(0.25, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff3a0 })); this.lamp.position.set(0, 1.42, 2.06); this.up.add(this.lamp);
      this.halo = new THREE.Mesh(ball(0.42, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe25a, transparent: true, opacity: 0.28, depthWrite: false })); this.halo.position.copy(this.lamp.position); this.up.add(this.halo);
      for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) U.add(ball(0.5 - 0.07 * k, 14, 9), k & 1 ? K.belly : K.spot, { at: [(1.22 + 0.2 * k) * s, 0.2 + 0.22 * k, 0.2 - 0.14 * k], scale: [0.7, 0.2, 0.5], rot: [0.2, 0.35 * s, 0.75 * s] }); }
      for (let k = 0; k < 5; k++) U.add(ball(0.2 + 0.05 * (2 - Math.abs(k - 2)), 12, 8), K.spot, { at: [0, 0.86 + 0.1 * (2 - Math.abs(k - 2)), 0.25 - 0.26 * k], scale: [0.3, 1.3, 0.8] });      // the sail on his back
    } else if (kind === 'walrus') {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 7; k++) { const u = k / 6; W.add(ball(0.21 - 0.13 * u, 14, 10), K.horn, { at: [(0.42 + 0.1 * Math.sin(u * 2.6)) * s, 0.02 - 1.28 * u, 1.78 + 0.16 * Math.sin(u * 3)], scale: [1, 1.5, 1] }); }
        U.add(ball(0.42, 18, 12), K.belly, { at: [0.33 * s, 0.32, 1.66], scale: [1, 0.78, 0.75] });      // cheeks with whiskers
        for (let k = 0; k < 6; k++) W.add(ball(0.035, 6, 5), 0x4a5a78, { at: [(0.2 + 0.13 * (k % 3)) * s, 0.24 + 0.16 * (k > 2), 1.98 - 0.035 * (k % 3)] });
        for (let k = 0; k < 3; k++) W.add(cyl(0.012, 0.03, 0.62, 6), 0x5a6a88, { at: [(0.86 + 0.02 * k) * s, 0.36 - 0.14 * k, 1.66], rot: [0, 0, (-1.35 - 0.22 * k) * s] });
        U.add(ball(0.24, 14, 10), K.skin, { at: [0.98 * s, 0.78, 0.45], scale: [0.6, 1, 0.8] });
      }
      U.add(ball(0.17, 14, 10), 0x3a4058, { at: [0, 0.6, 1.92], scale: [1.35, 0.8, 0.8] });
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + 0.62 * Math.sqrt(i / 26); U.add(ball(0.24, 10, 7), i % 3 ? K.skin : K.spot, { at: [Math.sin(a) * r * 1.1, 1.02 - 0.42 * r * r, 0.42 + Math.cos(a) * r * 0.75], scale: [0.8, 0.75, 1.15], rot: [0.4, a, 0] }); }      // wool
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.34; D.add(ball(0.24, 10, 7), i & 1 ? K.skin : K.spot, { at: [Math.sin(a) * 0.95, -0.42, 0.68 + Math.cos(a) * 0.78], scale: [0.8, 1.5, 0.8] }); }
    } else if (kind === 'alien') {
      for (const [x, y, z, r] of this.kind.eyes) { const n = 5; for (let k = 0; k < n; k++) { const u = k / n; U.add(ball(0.15, 10, 8), k & 1 ? K.belly : K.skin, { at: [x * (0.55 + 0.45 * u), 0.55 + (y - 0.28 * r - 0.55) * u, z - 0.12 + 0.02 * k] }); } }
      for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) U.add(ball(0.09, 8, 6), K.horn, { at: [(0.95 + 0.14 * k) * s, 0.45 + 0.2 * k - 0.025 * k * k, 0.3 - 0.1 * k] }); W.add(ball(0.2, 14, 10), 0xff6ad0, { at: [1.62 * s, 0.98, -0.16] }); }
      for (const [x, y, z, r] of [[-0.8, 0.35, 1.35, 0.2], [0.75, 0.28, 1.5, 0.15], [0.98, 0.3, 0.9, 0.19], [-1.05, 0.2, 0.8, 0.13]]) U.add(new THREE.TorusGeometry(r, 0.06, 8, 20), K.spot, { at: [x, y, z], rot: [0.5, x * 0.9, 0] });      // craters
    } else if (kind === 'toad') {
      for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt(i / 22), x = Math.sin(a) * r * 1.3, z = 0.62 + Math.cos(a) * r * 0.85; if (Math.abs(Math.abs(x) - 0.86) < 0.36 && z > 0.45) continue; U.add(ball(0.1 + 0.07 * ((i * 7) % 5) / 4, 10, 8), i % 4 ? K.spot : K.horn, { at: [x, 0.6 * Math.sqrt(Math.max(0, 1 - r * r * 0.86)), z] }); }
      for (const s of [-1, 1]) { U.add(ball(0.5, 18, 12), K.skin, { at: [0.86 * s, 0.62, 0.66], scale: [1, 0.95, 0.95] }); D.add(ball(0.5, 18, 12), K.belly, { at: [0.88 * s, -0.78, 0.95], scale: [1, 0.72, 0.9] }); }
      W.add(cyl(0.08, 0.11, 0.5, 9), 0x4f8f3a, { at: [-0.12, 0.8, 0.02], rot: [0, 0, 0.12] }).add(ball(0.2, 12, 9), 0x5aa544, { at: [-0.15, 1.12, 0.02], scale: [0.8, 1.3, 0.8] }).add(ball(0.09, 9, 7), 0xff6ab0, { at: [-0.16, 1.4, 0.02] });      // a cactus has taken root on him
    } else return;
    for (const [g, P, o] of [[this.up, U], [this.low, D], [this.up, W, wet]]) if (P.idx.length) add(g, P, o);
  }
  _hat(k) {
    const H = new Pile(); if (k === 'party') { H.add(cone(0.42, 0.95, 22), 0xff5aa0, { at: [0, 0.45, 0] }).add(ball(0.13, 10, 8), 0xffe25a, { at: [0, 0.95, 0] }); for (let i = 0; i < 6; i++) H.add(ball(0.06, 8, 6), 0xffffff, { at: [Math.sin(i) * 0.3 * (1 - i * 0.12), 0.12 + i * 0.12, Math.cos(i) * 0.3 * (1 - i * 0.12)] }); }
    else if (k === 'chef') { H.add(cyl(0.4, 0.42, 0.42, 22), 0xffffff, { at: [0, 0.2, 0] }); for (let i = 0; i < 6; i++) H.add(ball(0.26, 12, 9), 0xffffff, { at: [Math.sin(i * 1.047) * 0.27, 0.55, Math.cos(i * 1.047) * 0.27] }); H.add(ball(0.3, 12, 9), 0xffffff, { at: [0, 0.68, 0] }); }
    else if (k === 'crown') { H.add(cyl(0.45, 0.4, 0.3, 26), 0xffc22e, { at: [0, 0.15, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.047; H.add(cone(0.13, 0.36, 6), 0xffc22e, { at: [Math.sin(a) * 0.38, 0.44, Math.cos(a) * 0.38] }).add(ball(0.075, 8, 6), [0xe8303a, 0x3a9af0][i & 1], { at: [Math.sin(a) * 0.44, 0.15, Math.cos(a) * 0.44] }); } }
    else if (k === 'top') H.add(cyl(0.62, 0.62, 0.07, 28), 0x2a2030, { at: [0, 0.03, 0] }).add(cyl(0.4, 0.38, 0.75, 26), 0x2a2030, { at: [0, 0.42, 0] }).add(cyl(0.405, 0.4, 0.14, 26), 0xd83a4a, { at: [0, 0.16, 0] });
    const m = H.mesh({ scale: 1.5 }); m.castShadow = true; m.position.set(...this.kind.hat); m.rotation.set(-0.12, 0, 0.14); m.scale.setScalar(1.35); this.up.add(m);
  }
  legsOf(hex) { this.legMat.color.setHex(hex); }

  /** stand like that. P: the list above, as an object */
  set(P) {
    const H = this.head, pf = P.puff; H.position.set(P.x, P.y, P.z); H.quaternion.setFromEuler(_e.set(P.pitch, P.yaw, P.roll, 'YXZ')); H.scale.set(SIZE * (1 + 0.16 * pf), SIZE * (1 - 0.1 * pf), SIZE * (1 + 0.05 * pf));
    this.up.rotation.x = -0.95 * P.open; this.low.rotation.x = 0.42 * P.open;
    for (const { pu, lid, s } of this.eyes) { pu.rotation.set(-P.ey * 0.75, P.ex * 0.8 - 0.55 * P.cross * s, 0); lid.rotation.set(-0.95 + 1.75 * P.lid, 0, 0.16 * s * (P.lid > 0.2 ? 1 : 0)); }
    this.tongue.scale.set(1.15, 0.45, (0.75 + 0.75 * P.tongue) * (this.kind.tongue || 1)); this.tongue.rotation.x = 0.2 * P.tongue - 0.08 + 0.05 * Math.sin(this.t * 7) * P.open;
    this.legs.visible = P.legs > 0.03; if (this.legs.visible) { const k = Math.min(1, P.legs); this.legs.scale.setScalar(0.65 + 0.35 * k); this.legs.position.z = 1.72 - 1.3 * (1 - k); this.leg.forEach((L, i) => { L.rotation.x = 0.75 * Math.sin(P.kick * 1 + i * 2.6); L.rotation.z = (i ? 1 : -1) * (0.18 + 0.22 * Math.sin(P.kick * 0.7 + i)); }); }
    // the neck: from the back of the head down to where he comes from
    _a.set(0, -0.86, -0.78).applyQuaternion(H.quaternion).multiplyScalar(SIZE).add(H.position); _c.set(P.bx, P.by, P.bz); _b.set(0, -0.35, -1.5).applyQuaternion(H.quaternion).multiplyScalar(SIZE * 1.25).add(H.position); _b.y = Math.min(_b.y, H.position.y - 0.8); _b.y -= 1.4; if (P.arch > 0.01) { const k = P.arch; _b.x += ((_a.x + _c.x) / 2 - _b.x) * k; _b.z += ((_a.z + _c.z) / 2 - _b.z) * k; _b.y += (3.4 - _b.y) * k; }
    for (let i = 0; i < NECK; i++) { const u = i / (NECK - 1), v = 1 - u, x = v * v * _a.x + 2 * u * v * _b.x + u * u * _c.x, y = v * v * _a.y + 2 * u * v * _b.y + u * u * _c.y, z = v * v * _a.z + 2 * u * v * _b.z + u * u * _c.z, L = P.lump >= 0 ? Math.exp(-Math.pow((u - P.lump) * 7, 2)) : 0, r = this.kind.neck * (0.94 + 0.68 * Math.min(1, u * 1.6)) * (1 + 0.38 * L) * (1 + 0.03 * Math.sin(this.t * 2.4 - i * 0.8)); this.neck.setMatrixAt(i, _m.compose(_s.set(x, y, z), _q.identity(), _c0.set(r, r * 0.82, r))); }
    this.neck.instanceMatrix.needsUpdate = true; this.root.visible = P.y > -7.5;
  }
  dispose() { this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } }); this.neck.dispose(); }
}
const _c0 = new THREE.Vector3();
