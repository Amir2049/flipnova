// THE BEAST: a big soft clay thing that lives under the island (game/feast.js has the rules, game/feastFx.js acts him).
// Everything about how he stands is in one list of numbers, P: whoever keeps that list can show him again (the replay does).
// Procedural clay, no files.
import * as THREE from 'three';
import { makeClayMaterial } from './clayMaterial.js';
import { Pile, ball, cone, cyl } from './shapes.js';

/** the list: head (x y z yaw pitch roll), jaws 0..1, eyes (left-right, up-down), lids 0 wide..1 shut, cross 0..1, legs in his mouth 0..1, how they kick, the lump in his neck (0 head..1 tail, -1 none), swell (cheeks) -1..1, tongue 0..1, where the neck comes from (x y z) */
export const POSE = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'open', 'ex', 'ey', 'lid', 'cross', 'legs', 'kick', 'lump', 'puff', 'tongue', 'bx', 'by', 'bz'];
export const pose0 = () => ({ x: 0, y: -9, z: 9, yaw: 0, pitch: 0, roll: 0, open: 0, ex: 0, ey: 0, lid: 0.15, cross: 0, legs: 0, kick: 0, lump: -1, puff: 0, tongue: 0, bx: 0, by: -10, bz: 9 });
/** what he looks like: he changes with what he has been fed (game/belly.js) */
export const SKINS = {
  plum: { skin: 0x7a45d8, belly: 0xb9a0f5, spot: 0x4fd6c0, horn: 0xffd34a, lip: 0x5a2fae },
  lime: { skin: 0x57b83a, belly: 0xd6ef8a, spot: 0x2f7f3a, horn: 0xff9a3a, lip: 0x3a8a2a },
  berry: { skin: 0xe0457a, belly: 0xffc0d4, spot: 0x8f1f55, horn: 0xfff2d0, lip: 0xa82a5a },
  tiger: { skin: 0xf08a2a, belly: 0xffe0a8, spot: 0x3a2418, horn: 0xffffff, lip: 0xb85a14 },
  night: { skin: 0x2f3a78, belly: 0x8fa0ea, spot: 0xffe25a, horn: 0x9ff0ff, lip: 0x1d2552 },
  gold: { skin: 0xf0b22a, belly: 0xfff0b0, spot: 0xd8503a, horn: 0xff5a7a, lip: 0xb87a10 },
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
const SIZE = 1.5, NECK = 11, half = (r, up) => new THREE.SphereGeometry(r, 40, 18, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);

export class BeastMesh {
  constructor(skin = 'plum', hat = null) {
    const K = SKINS[skin] || SKINS.plum; this.root = new THREE.Group(); this.root.name = 'beast'; this.head = new THREE.Group(); this.root.add(this.head); this.P = pose0(); this.t = 0;
    const clay = (color, o = {}) => makeClayMaterial({ color, kind: 'toy', scale: 1.1, boil: false, ...o });
    // the upper half: a dome with horns, spots, nostrils, a ridge; under it a red palate and the teeth
    const U = new Pile(), D = new Pile(), W = new Pile(); this.up = new THREE.Group(); this.up.position.set(0, 0.02, -0.72); this.low = new THREE.Group(); this.low.position.copy(this.up.position); this.head.add(this.up, this.low);
    const o = [0, 0, 0.72]; U.add(half(1, true), K.skin, { at: o, scale: [1.18, 0.86, 1.16] }).add(new THREE.TorusGeometry(1, 0.085, 10, 48), K.lip, { at: o, rot: [Math.PI / 2, 0, 0], scale: [1.18, 1.16, 1.2] });
    for (const [x, y, z, r] of [[-0.62, 0.55, 0.35, 0.2], [0.72, 0.42, 0.2, 0.16], [0.15, 0.8, 0.05, 0.17], [-0.3, 0.72, -0.3, 0.13], [0.5, 0.62, -0.35, 0.18], [-0.85, 0.3, -0.05, 0.13]]) U.add(ball(r, 14, 10), K.spot, { at: [x, y, z + 0.6], scale: [1, 0.5, 1], rot: [0.4, 0, -x * 0.9] });
    for (const s of [-1, 1]) { U.add(ball(0.13, 12, 9), K.skin, { at: [0.24 * s, 0.4, 1.72], scale: [1, 0.8, 0.8] }).add(ball(0.07, 8, 6), 0x2a1230, { at: [0.25 * s, 0.42, 1.81] }); for (let k = 0; k < 4; k++) U.add(cyl(0.15 - 0.032 * k, 0.18 - 0.032 * k, 0.2, 12), k & 1 ? K.lip : K.horn, { at: [(0.62 + 0.09 * k + 0.02 * k * k) * s, 0.78 + 0.15 * k, 0.42 - 0.03 * k], rot: [-0.15, 0, -0.45 * s - 0.1 * k * s] }); }
    for (let k = 0; k < 4; k++) U.add(cone(0.15, 0.32, 8), K.horn, { at: [0, 0.97 - 0.1 * k * k * 0.5, 0.45 - 0.34 * k], rot: [-0.5 - 0.2 * k, 0, 0], scale: [0.7, 1, 1.2] });
    D.add(half(1, false), K.belly, { at: o, scale: [1.12, 0.62, 1.12] }).add(new THREE.TorusGeometry(1, 0.1, 10, 48), K.lip, { at: o, rot: [Math.PI / 2, 0, 0], scale: [1.14, 1.13, 1.1] });
    // teeth: big in front, small behind, one is missing
    for (let i = 0; i < 11; i++) { if (i === 6) continue; const a = (i - 5) * 0.3, b = 1 - Math.abs(i - 5) * 0.075; W.add(cone(0.13 * b, 0.36 * b, 9), 0xfff8ea, { at: [Math.sin(a) * 1.02, -0.15 * b, 0.72 + Math.cos(a) * 1.0], rot: [Math.PI, 0, 0] }); }
    const T = new Pile(); for (let i = 0; i < 10; i++) { const a = (i - 4.5) * 0.31, b = 1 - Math.abs(i - 4.5) * 0.07; T.add(cone(0.12 * b, 0.3 * b, 9), 0xfff8ea, { at: [Math.sin(a) * 0.97, 0.14 * b, 0.72 + Math.cos(a) * 0.95] }); }
    const add = (p, P, x = {}) => { const m = P.mesh({ scale: 1.1, shadow: true, ...x }); m.castShadow = true; p.add(m); return m; }; add(this.up, U); add(this.low, D); add(this.up, W, { roughness: 0.3, clearcoat: 0.6 }); add(this.low, T, { roughness: 0.3, clearcoat: 0.6 });
    const red = clay(0xa3203a, { side: THREE.DoubleSide, roughness: 0.35 }), dark = clay(0x3a0a18, { side: THREE.DoubleSide }), pal = new THREE.Mesh(half(1, true), red), bed = new THREE.Mesh(half(1, false), red), throat = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), dark);
    pal.position.z = bed.position.z = 0.72; pal.scale.set(1.07, 0.55, 1.05); bed.scale.set(1.02, 0.42, 1.02); this.up.add(pal); this.low.add(bed); throat.position.set(0, 0, 0.12); throat.scale.set(1.3, 0.85, 0.5); this.low.add(throat);
    this.tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.95, 8, 18), clay(0xff7a9a, { roughness: 0.3, clearcoat: 0.5 })); this.tongue.geometry.rotateX(Math.PI / 2); this.tongue.geometry.translate(0, 0, 0.45); this.tongue.scale.set(1.15, 0.45, 1); this.tongue.position.set(0, -0.1, 0.35); this.low.add(this.tongue);
    // eyes: big, wet, never still
    const white = clay(0xffffff, { roughness: 0.18, clearcoat: 1, bump: 0.05 }), black = clay(0x1a1020, { roughness: 0.1, clearcoat: 1, bump: 0 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }), lidM = clay(K.lip); this.eyes = [];
    for (const s of [-1, 1]) { const E = new THREE.Group(); E.position.set(0.43 * s, 0.86, 1.12); E.scale.setScalar(s < 0 ? 1.06 : 0.94); const w = new THREE.Mesh(ball(0.37, 26, 18), white), pu = new THREE.Group(), p = new THREE.Mesh(ball(0.185, 18, 12), black), g = new THREE.Mesh(ball(0.055, 8, 6), glint), lid = new THREE.Mesh(half(0.4, true), lidM); p.position.z = 0.27; p.scale.z = 0.7; g.position.set(0.07, 0.09, 0.38); pu.add(p, g); w.castShadow = true; lid.castShadow = true; E.add(w, pu, lid); this.up.add(E); this.eyes.push({ pu, lid, s }); }
    // the neck: soft rings, one after the other, and a lump that goes down it
    const N = ball(1, 22, 14), nm = clay(0xffffff); this.neck = new THREE.InstancedMesh(N, nm, NECK); this.neck.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NECK * 3), 3); const c = new THREE.Color(); for (let i = 0; i < NECK; i++) { c.set(i & 1 ? K.belly : K.skin).toArray(this.neck.instanceColor.array, i * 3); } this.neck.castShadow = true; this.neck.receiveShadow = true; this.neck.frustumCulled = false; this.root.add(this.neck);
    // somebody's legs, sticking out
    this.legs = new THREE.Group(); this.legMat = clay(0xff8844); const shoe = clay(0x4a2e1e); this.leg = [-1, 1].map((s) => { const L = new THREE.Group(), a = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), this.legMat), f = new THREE.Mesh(ball(0.19, 14, 10), shoe); a.position.y = 0.26; f.position.set(0, 0.6, 0.07); f.scale.set(0.85, 0.7, 1.3); L.add(a, f); L.position.set(0.24 * s, 0, 0); this.legs.add(L); return L; }); this.legs.position.set(0, 0.06, 1.72); this.legs.rotation.x = 1.05; this.head.add(this.legs);
    if (hat) this._hat(hat); this.head.scale.setScalar(SIZE); this.set(this.P);
  }
  _hat(k) {
    const H = new Pile(); if (k === 'party') { H.add(cone(0.42, 0.95, 22), 0xff5aa0, { at: [0, 0.45, 0] }).add(ball(0.13, 10, 8), 0xffe25a, { at: [0, 0.95, 0] }); for (let i = 0; i < 6; i++) H.add(ball(0.06, 8, 6), 0xffffff, { at: [Math.sin(i) * 0.3 * (1 - i * 0.12), 0.12 + i * 0.12, Math.cos(i) * 0.3 * (1 - i * 0.12)] }); }
    else if (k === 'chef') { H.add(cyl(0.4, 0.42, 0.42, 22), 0xffffff, { at: [0, 0.2, 0] }); for (let i = 0; i < 6; i++) H.add(ball(0.26, 12, 9), 0xffffff, { at: [Math.sin(i * 1.047) * 0.27, 0.55, Math.cos(i * 1.047) * 0.27] }); H.add(ball(0.3, 12, 9), 0xffffff, { at: [0, 0.68, 0] }); }
    else if (k === 'crown') { H.add(cyl(0.45, 0.4, 0.3, 26), 0xffc22e, { at: [0, 0.15, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.047; H.add(cone(0.13, 0.36, 6), 0xffc22e, { at: [Math.sin(a) * 0.38, 0.44, Math.cos(a) * 0.38] }).add(ball(0.075, 8, 6), [0xe8303a, 0x3a9af0][i & 1], { at: [Math.sin(a) * 0.44, 0.15, Math.cos(a) * 0.44] }); } }
    else if (k === 'top') H.add(cyl(0.62, 0.62, 0.07, 28), 0x2a2030, { at: [0, 0.03, 0] }).add(cyl(0.4, 0.38, 0.75, 26), 0x2a2030, { at: [0, 0.42, 0] }).add(cyl(0.405, 0.4, 0.14, 26), 0xd83a4a, { at: [0, 0.16, 0] });
    const m = H.mesh({ scale: 1.5 }); m.castShadow = true; m.position.set(0.02, 0.98, 0.62); m.rotation.set(-0.12, 0, 0.14); m.scale.setScalar(1.35); this.up.add(m);
  }
  legsOf(hex) { this.legMat.color.setHex(hex); }

  /** stand like that. P: the list above, as an object */
  set(P) {
    const H = this.head, pf = P.puff; H.position.set(P.x, P.y, P.z); H.quaternion.setFromEuler(_e.set(P.pitch, P.yaw, P.roll, 'YXZ')); H.scale.set(SIZE * (1 + 0.16 * pf), SIZE * (1 - 0.1 * pf), SIZE * (1 + 0.05 * pf));
    this.up.rotation.x = -0.95 * P.open; this.low.rotation.x = 0.42 * P.open;
    for (const { pu, lid, s } of this.eyes) { pu.rotation.set(-P.ey * 0.75, P.ex * 0.8 - 0.55 * P.cross * s, 0); lid.rotation.set(-0.95 + 1.75 * P.lid, 0, 0.16 * s * (P.lid > 0.2 ? 1 : 0)); }
    this.tongue.scale.set(1.15, 0.45, 0.75 + 0.75 * P.tongue); this.tongue.rotation.x = 0.35 * P.tongue - 0.08 + 0.05 * Math.sin(this.t * 7) * P.open;
    this.legs.visible = P.legs > 0.03; if (this.legs.visible) { const k = Math.min(1, P.legs); this.legs.scale.setScalar(0.65 + 0.35 * k); this.legs.position.z = 1.72 - 1.3 * (1 - k); this.leg.forEach((L, i) => { L.rotation.x = 0.75 * Math.sin(P.kick * 1 + i * 2.6); L.rotation.z = (i ? 1 : -1) * (0.18 + 0.22 * Math.sin(P.kick * 0.7 + i)); }); }
    // the neck: from the back of the head down to where he comes from
    _a.set(0, -0.62, -0.62).applyQuaternion(H.quaternion).multiplyScalar(SIZE).add(H.position); _c.set(P.bx, P.by, P.bz); _b.set(0, -0.35, -1.5).applyQuaternion(H.quaternion).multiplyScalar(SIZE * 1.25).add(H.position); _b.y = Math.min(_b.y, H.position.y - 0.8); _b.y -= 1.4;
    for (let i = 0; i < NECK; i++) { const u = i / (NECK - 1), v = 1 - u, x = v * v * _a.x + 2 * u * v * _b.x + u * u * _c.x, y = v * v * _a.y + 2 * u * v * _b.y + u * u * _c.y, z = v * v * _a.z + 2 * u * v * _b.z + u * u * _c.z, L = P.lump >= 0 ? Math.exp(-Math.pow((u - P.lump) * 7, 2)) : 0, r = (1.0 + 0.62 * Math.min(1, u * 1.6)) * (1 + 0.38 * L) * (1 + 0.03 * Math.sin(this.t * 2.4 - i * 0.8)); this.neck.setMatrixAt(i, _m.compose(_s.set(x, y, z), _q.identity(), _c0.set(r, r * 0.82, r))); }
    this.neck.instanceMatrix.needsUpdate = true; this.root.visible = P.y > -7.5;
  }
  dispose() { this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } }); this.neck.dispose(); }
}
const _c0 = new THREE.Vector3();
