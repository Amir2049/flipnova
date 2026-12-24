// One fighter in one piece, for the light picture (lite.js). The sculpted models are ten to twenty meshes, a colour each;
// here they become one mesh whose corners carry the finished colour (pigment x baked shadow in the creases, worn edges) and
// how much the spot shines. Bones, dents and patches stay as they are. The pieces are kept per fighter and palette.
import * as THREE from 'three';
import { kindOf, numbersOf, makeClayMaterial } from './clayMaterial.js';
import { glossOf } from './liteClay.js';

const _c = new THREE.Color(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), KEEP = 48, made = new Map();
/** what clayMaterial.js does per pixel for the hand-worked clay: creases deeper and richer, edges worn pale */
function bake(p, r, g, b, a, cavity) {
  const V = [r, g, b], P = [p.r, p.g, p.b]; if (!cavity) return P.map((x, i) => x * V[i]); const e = Math.max(-1, Math.min(1, (a - 0.5) * 2)); return P.map((x, i) => { let c = x * Math.max(V[i], 0.02) ** (1 + 0.9 * (1 - x)); return e > 0 ? c + (Math.min(1, c * 1.3 + 0.045) - c) * e : c * 0.42 ** (-e * (1.25 - c)); });
}
/** L: [{ mesh, paint: { name: { color, … } } }] → a geometry in the space of the first one's bind pose, and its colours by name */
function join(L) {
  let nv = 0, ni = 0; for (const { mesh: o } of L) { const G = o.geometry; nv += G.attributes.position.count; ni += G.index ? G.index.count : G.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint16Array(nv * 4), SI = new Uint8Array(nv * 4), SW = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), mats = []; let v = 0, t = 0; const back = L[0].mesh.bindMatrix.clone().invert();
  for (const { mesh: o, paint } of L) {
    const G = o.geometry, A = G.attributes, src = o.material, n = A.position.count, name = src.name, ov = paint[name.replace(/^clay_/, '')] || paint['*'] || {}, kind = kindOf(src, true), k = { ...numbersOf(kind), ...ov }, col = _c.set(ov.color ?? src.color).clone(), shine = glossOf(kind, k), same = _m.multiplyMatrices(back, o.bindMatrix).equals(new THREE.Matrix4()), M = _m.clone();
    mats.push({ name, color: col }); if (k.metalness) col.multiplyScalar(1.12);
    for (let i = 0; i < n; i++) {
      const j = v + i; _v.fromBufferAttribute(A.position, i); if (!same) _v.applyMatrix4(M); _v.toArray(P, j * 3); _v.fromBufferAttribute(A.normal, i); if (!same) _v.transformDirection(M); N[j * 4] = Math.round(_v.x * 127); N[j * 4 + 1] = Math.round(_v.y * 127); N[j * 4 + 2] = Math.round(_v.z * 127);
      const c = A.color, q = c ? bake(col, c.getX(i), c.getY(i), c.getZ(i), c.itemSize > 3 ? c.getW(i) : 0.5, c.itemSize > 3 ? k.cavity || 0 : 0) : [col.r, col.g, col.b]; for (let e = 0; e < 3; e++) C[j * 4 + e] = Math.round(65535 * Math.min(1, q[e])); C[j * 4 + 3] = Math.round(65535 * shine);
      let left = 255; for (let e = 0; e < 4; e++) { SI[j * 4 + e] = A.skinIndex.getComponent(i, e); const w = Math.min(left, Math.round(255 * A.skinWeight.getComponent(i, e))); SW[j * 4 + e] = w; left -= w; } SW[j * 4] += left;
    }
    if (G.index) for (let i = 0; i < G.index.count; i++) I[t++] = v + G.index.getX(i); else for (let i = 0; i < n; i++) I[t++] = v + i; v += n;
  }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); g.computeBoundingSphere(); return { g, mats };
}
/**
 * Replace all skinned meshes under root by one. paintOf(mesh): what the palette does to its materials; id: the same id gives
 * the same colours, so the geometry is shared. root.userData.mats tells who was which colour (clayColor in fighter.js).
 */
export function oneBody(root, paintOf, fx, id) {
  const L = []; root.traverse((o) => { if (o.isSkinnedMesh) L.push({ mesh: o, paint: paintOf(o) }); }); if (!L.length) return root;
  let B = made.get(id); if (B) made.delete(id); else B = join(L); made.set(id, B); if (made.size > KEEP) { const [old] = made.keys(); made.get(old).g.dispose(); made.delete(old); }      // (a disposed one that is still on somebody goes up again by itself)
  const first = L[0].mesh, m = new THREE.SkinnedMesh(B.g, makeClayMaterial({ color: 0xffffff, kind: 'hand', vertexColors: true, baked: true, fx })); m.name = 'body'; m.material.name = 'body'; m.bind(first.skeleton, first.bindMatrix); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  const home = first.parent, gone = L.map((q) => q.mesh); m.position.copy(first.position); m.quaternion.copy(first.quaternion); m.scale.copy(first.scale); for (const o of gone) o.removeFromParent(); home.add(m); root.userData.mats = B.mats; quiet(root); return root;
}
/** fifty bones a fighter are not things to draw: the renderer walks past a bone until something is hung on it (a hat, a crown) */
function quiet(root) { const deep = (o) => { let any = !o.isBone; for (const c of o.children) any = deep(c) || any; if (o.isBone) o.visible = any; return any; }; deep(root); }
const hang = THREE.Bone.prototype.add; THREE.Bone.prototype.add = function (...L) { hang.apply(this, L); if (L.some((o) => !o.isBone || o.visible)) for (let p = this; p?.isBone && !p.visible; p = p.parent) p.visible = true; return this; };

/** the finished colour of one still mesh, corner by corner, written into the big arrays */
function pour(o, M, out) {
  const G = o.geometry, A = G.attributes, m = o.material, n = A.position.count, v = out.v, c = m.color || _c.set(0xffffff), kind = m.userData.kind || kindOf(m), gloss = m.userData.clay?.uClayGloss?.value ?? glossOf(kind, numbersOf(kind)), N = new THREE.Matrix3().getNormalMatrix(M), flip = M.determinant() < 0;
  for (let i = 0; i < n; i++) {
    const j = v + i; _v.fromBufferAttribute(A.position, i).applyMatrix4(M).toArray(out.P, j * 3); _v.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize(); out.N[j * 4] = Math.round(_v.x * 127); out.N[j * 4 + 1] = Math.round(_v.y * 127); out.N[j * 4 + 2] = Math.round(_v.z * 127);
    const q = A.color; out.C[j * 4] = 65535 * Math.min(1, c.r * (q ? q.getX(i) : 1)); out.C[j * 4 + 1] = 65535 * Math.min(1, c.g * (q ? q.getY(i) : 1)); out.C[j * 4 + 2] = 65535 * Math.min(1, c.b * (q ? q.getZ(i) : 1)); out.C[j * 4 + 3] = 65535 * gloss;
  }
  const I = G.index, T = I ? I.count : n; for (let t = 0; t < T; t += 3) { const a = v + (I ? I.getX(t) : t), b = v + (I ? I.getX(t + 1) : t + 1), d = v + (I ? I.getX(t + 2) : t + 2); out.I[out.t++] = a; out.I[out.t++] = flip ? d : b; out.I[out.t++] = flip ? b : d; } out.v += n;
}
/** many still meshes → one, in the space `back` leads to (the inverse of a world matrix) */
export function heap(L, back, o = {}) {
  let nv = 0, ni = 0; for (const m of L) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
  const out = { P: new Float32Array(nv * 3), N: new Int8Array(nv * 4), C: new Uint16Array(nv * 4), I: nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v: 0, t: 0 }; for (const m of L) pour(m, new THREE.Matrix4().multiplyMatrices(back, m.matrixWorld), out);
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(out.I, 1)); g.setAttribute('position', new THREE.BufferAttribute(out.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(out.N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(out.C, 4, true)); return new THREE.Mesh(g, makeClayMaterial({ color: 0xffffff, vertexColors: true, baked: true, ...o }));
}
let _prop = null;
/** a crate, a barrel, a flower: its pieces become one mesh; all of them share one material */
export function oneProp(o) {
  o.updateMatrixWorld(true); const L = []; o.traverse((m) => { if (m.isMesh) L.push(m); }); if (!L.length) return o; const m = heap(L, o.matrixWorld.clone().invert(), { kind: 'clay', scale: 2.2 }); if (_prop) m.material.dispose(); m.material = _prop ||= m.material; m.name = o.name; m.userData = o.userData; m.castShadow = m.receiveShadow = true; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); return m;
}
/** a whole place that stands still: the ground (it takes craters), what stands on it, what lies far behind. keep: things that move */
export function onePlace(root, keep = []) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), B = { ground: [], set: [], far: [] }; const still = (o) => { for (let p = o; p && p !== root; p = p.parent) if (keep.includes(p)) return false; return true; };
  root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.visible && !Array.isArray(o.material) && !o.material.transparent && !o.material.isShaderMaterial && still(o)) B[/grass|earth/.test(o.material.name) ? 'ground' : o.castShadow ? 'set' : 'far'].push(o); });
  for (const [k, L] of Object.entries(B)) { if (!L.length) continue; const m = heap(L, back, k === 'ground' ? { kind: 'ground', worldSpace: true, craters: true, scale: 1.1 } : { kind: 'clay', scale: k === 'far' ? 0.4 : 1.6 }); m.name = 'place_' + k; m.receiveShadow = k !== 'far'; m.castShadow = k === 'set'; for (const o of L) o.removeFromParent(); root.add(m); }
  return root;
}
