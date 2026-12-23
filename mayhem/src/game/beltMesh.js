// The belt itself, in clay: a strap that gets a better colour, a golden plate, and a stud for every defence. It is measured to
// whoever wears it (thin, fat, octopus, giant) and hangs on his hips, so it goes wherever the body goes.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { strapOf, TITLE } from './belt.js';

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), W = 128;
/** the ring round the waist in the bind pose: { y, x, z (middle), rx, rz }, and the bone it hangs on */
export function waistOf(model) {
  let S = null; const P = []; model.updateMatrixWorld(true);
  model.traverse((o) => { if (!o.isSkinnedMesh) return; S ||= o.skeleton; const own = new Set(o.skeleton.bones.map((b, i) => (/^(hips|spine|chest|root|thigh[LR])$/.test(b.name) ? i : -1)).filter((i) => i >= 0)), G = o.geometry.attributes; for (let k = 0; k < G.position.count; k++) { let best = 0, w = -1; for (let j = 0; j < 4; j++) { const x = G.skinWeight.getComponent(k, j); if (x > w) { w = x; best = G.skinIndex.getComponent(k, j); } } if (own.has(best)) P.push(_v.fromBufferAttribute(G.position, k).applyMatrix4(o.bindMatrix).clone()); } });
  const at = (n) => { const i = S.bones.findIndex((b) => b.name === n); return i < 0 ? null : { bone: S.bones[i], inv: S.boneInverses[i], p: new THREE.Vector3().setFromMatrixPosition(_m.copy(S.boneInverses[i]).invert()) }; };
  const hip = at('hips'), sp = at('spine') || hip, y = hip.p.y + 0.35 * Math.max(0.04, sp.p.y - hip.p.y), near = P.filter((p) => Math.abs(p.y - y) < 0.06), Q = near.length > 20 ? near : P;
  const edge = (f) => { const a = Q.map(f).sort((x, z) => x - z); return a[Math.floor(a.length * 0.985)] ?? 0.2; }, x0 = -edge((p) => -p.x), x1 = edge((p) => p.x), z0 = -edge((p) => -p.z), z1 = edge((p) => p.z);
  return { bone: hip.bone, inv: hip.inv, y, x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: Math.max(0.1, (x1 - x0) / 2), rz: Math.max(0.1, (z1 - z0) / 2) };
}
/** a belt round an oval, looking at +Z. n: defences */
export function makeBelt(n, rx = 0.3, rz = 0.24, h = 0.13) {
  const G = new THREE.Group(), C = (color, kind = 'gloss', o = {}) => makeClayMaterial({ color, kind, scale: 7, boil: false, ...o }), strap = C(strapOf(n).color, 'clay'), gold = C(0xffc02a, 'gloss', { metalness: 0.45, roughness: 0.32 }), red = C(0xe8433a), edge = C(0xffe9b0);
  // the strap: a flat band, a little thicker than the body, its rims rounded
  const prof = [[0, -0.5], [0.8, -0.5], [1, -0.4], [1, 0.4], [0.8, 0.5], [0, 0.5]], pos = [], idx = [], T = 0.035;
  for (let i = 0; i <= W; i++) { const a = i / W * 6.283185, s = Math.sin(a), c = Math.cos(a), l = Math.hypot(s / rx, c / rz), nx = s / rx / l, nz = c / rz / l; for (const [t, y] of prof) pos.push(s * rx + nx * t * T, y * h, c * rz + nz * t * T); }
  const R = prof.length; for (let i = 0; i < W; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); strap.side = THREE.DoubleSide; G.add(new THREE.Mesh(g, strap));
  const put = (o, a, out = T) => { const s = Math.sin(a), c = Math.cos(a), l = Math.hypot(s / rx, c / rz), nx = s / rx / l, nz = c / rz / l; o.position.set(s * rx + nx * out, o.position.y, c * rz + nz * out); o.rotation.y = Math.atan2(nx, nz); G.add(o); return o; };
  // the plate: a fat golden coin with a rim and a red star
  const big = Math.min(0.15, Math.max(0.105, rx * 0.46)), plate = new THREE.Group(), disc = (r, d, m, z, s = 36) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, d, s), m); e.rotation.x = Math.PI / 2; e.position.z = z; plate.add(e); return e; };
  disc(big, 0.04, gold, 0.02); const rim = new THREE.Mesh(new THREE.TorusGeometry(big * 0.9, big * 0.11, 10, 36), gold); rim.position.z = 0.04; plate.add(rim); disc(big * 0.76, 0.02, edge, 0.045);
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = big * (i % 2 ? 0.27 : 0.6); st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const star = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2 }), red); star.position.z = 0.055; plate.add(star); put(plate, 0, T * 0.7);
  // two side plates, then one stud a defence, right and left in turn
  const reach = Math.atan2((big + 0.055) / rx, 1) + 0.12; for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(h * 0.44, 18, 14), gold); p.scale.set(1, 0.95, 0.4); put(p, s * reach); }
  for (let i = 0; i < Math.min(TITLE.plates, n); i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(h * 0.25, 14, 10), i % 4 < 2 ? edge : gold); p.scale.z = 0.7; put(p, (i % 2 ? -1 : 1) * (reach + 0.42 + 0.37 * Math.floor(i / 2))); }
  G.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return G;
}
export class BeltMesh {
  constructor() { this.group = null; this.f = null; }
  /** f: the fighter who wears it (null: nobody), n: defences */
  put(f, n = 0) { this.take(); if (!f) return; this.f = f; this.n = n; this.group = wear(f.model, n); }
  take() { if (!this.group) return; this.group.removeFromParent(); this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.group = null; this.f = null; }
}
/** straps it on a model */
export function wear(model, n) {
  const w = waistOf(model), G = makeBelt(n, w.rx * 1.02, w.rz * 1.03, Math.min(0.17, Math.max(0.11, w.rx * 0.42)));
  _m.makeTranslation(w.x, w.y, w.z).premultiply(w.inv).decompose(G.position, G.quaternion, G.scale); w.bone.add(G); return G;
}
