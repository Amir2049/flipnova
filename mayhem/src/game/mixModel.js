// Cuts the sculpted models apart at the neck, the shoulders and the hips and puts parts of different fighters on one
// skeleton. It works because every fighter was sculpted lump by lump on the same named bones: hardly a triangle
// crosses a joint. The bones of a part come along (the length of his arms, his eyes, his hat), the joint sits where
// the BODY has it, and the hips are as high as the LEGS are long.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { PARTS } from './mix.js';
export { PARTS };

const FACE = ['head', 'ballL', 'eyeL', 'lidL', 'ballR', 'eyeR', 'lidR', 'browL', 'browR', 'mouth', 'mouthL', 'mouthR', 'tongue'];
const BASE = ['root', 'hips', 'spine', 'chest', 'neck', ...FACE, 'upperarmL', 'forearmL', 'handL', 'upperarmR', 'forearmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const SLOT = new Map(BASE.map((n, i) => [n, i])), LOOSE = { h: 32, b: 40 }, SLOTS = 48;      // slots 32.. and 40..: the loose clay of the head and of the body
const TOP = { h: ['neck'], b: ['chest'], a: ['upperarmL', 'upperarmR'], l: ['thighL', 'thighR'] };
const _v = new THREE.Vector3();

const bonesOf = (root) => { const B = new Map(); root.traverse((o) => { if (o.isBone) B.set(o.name, o); }); return B; };
function partOfBone(b) {
  for (let o = b; o?.isBone; o = o.parent) { const n = o.name; if (/^(upperarm|forearm|hand)[LR]$/.test(n)) return 'a'; if (/^(thigh|shin|foot)[LR]$/.test(n)) return 'l'; if (n === 'neck' || n === 'head') return 'h'; if (!FACE.includes(n) && !n.startsWith('sp_')) return 'b'; }
  return 'b';
}
const _cut = new Map();
/** the pieces of one part of one fighter: [{ mat, position, normal, color, skinIndex, skinWeight, side, index }], in his own rest pose */
function cut(scene, key, part) {
  const id = key + ':' + part; if (_cut.has(id)) return _cut.get(id); const out = [], loose = [];
  scene.updateMatrixWorld(true); const B = bonesOf(scene); for (const [n, b] of B) if (n.startsWith('sp_') && partOfBone(b) === part) loose.push(n);
  scene.traverse((m) => {
    if (!m.isSkinnedMesh) return; const g = m.geometry, J = m.skeleton.bones, A = g.attributes, n = A.position.count, own = J.map(partOfBone), dom = new Uint8Array(n);
    for (let i = 0; i < n; i++) { let w = -1; for (let k = 0; k < 4; k++) { const q = A.skinWeight.getComponent(i, k); if (q > w) { w = q; dom[i] = A.skinIndex.getComponent(i, k); } } }
    const I = g.index, T = I ? I.count : n, at = (t) => (I ? I.getX(t) : t), map = new Map(), index = [];
    for (let t = 0; t < T; t += 3) { const q = [at(t), at(t + 1), at(t + 2)]; if (q.filter((v) => own[dom[v]] === part).length < 2) continue; for (const v of q) { if (!map.has(v)) map.set(v, map.size); index.push(map.get(v)); } }
    if (!index.length) return; const c = map.size, P = new Float32Array(c * 3), N = new Float32Array(c * 3), C = A.color ? new Float32Array(c * A.color.itemSize) : null, SI = new Uint8Array(c * 4), SW = new Float32Array(c * 4), side = new Int8Array(c);
    for (const [v, i] of map) {
      const name = J[dom[v]].name, s = /[LR]$/.test(name) && (part === 'a' || part === 'l') ? (name.endsWith('R') ? 1 : 0) : 0; side[i] = s; _v.fromBufferAttribute(A.position, v).toArray(P, i * 3); _v.fromBufferAttribute(A.normal, v).toArray(N, i * 3); if (C) for (let k = 0; k < A.color.itemSize; k++) C[i * A.color.itemSize + k] = A.color.getComponent(v, k);
      for (let k = 0; k < 4; k++) { const j = A.skinIndex.getComponent(v, k), nm = J[j].name; SW[i * 4 + k] = A.skinWeight.getComponent(v, k); const L = loose.indexOf(nm); SI[i * 4 + k] = own[j] !== part ? SLOT.get(part === 'b' ? (own[j] === 'l' ? 'hips' : 'chest') : TOP[part][s]) : L >= 0 ? LOOSE[part] + L : SLOT.get(nm) ?? 0; }
    }
    out.push({ mat: m.material, P, side, normal: new THREE.BufferAttribute(N, 3), color: C && new THREE.BufferAttribute(C, A.color.itemSize), skinIndex: new THREE.BufferAttribute(SI, 4), skinWeight: new THREE.BufferAttribute(SW, 4), index: new THREE.BufferAttribute(c > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1) });
  });
  const R = { list: out, loose, top: TOP[part].map((n) => B.get(n).getWorldPosition(new THREE.Vector3())) }; _cut.set(id, R); return R;
}

/** the materials of a part, the biggest first: [name, triangles, colour] */
export function partMats(chars, key, part) {
  const N = new Map(); for (const q of cut(chars[key].scene, key, part).list) { const n = q.mat.name.replace(/^clay_/, ''), o = N.get(n) || [n, 0, q.mat.color]; o[1] += q.index.count / 3; N.set(n, o); } return [...N.values()].sort((a, b) => b[1] - a[1]);
}
/** only his head: a group with its neck at the origin, his face bones under it (headsFx.js moves them) */
export function buildHead(chars, key) {
  const neck = bonesOf(SkeletonUtils.clone(chars[key].scene)).get('neck'), root = new THREE.Group(), K = cut(chars[key].scene, key, 'h'); neck.removeFromParent(); neck.position.set(0, 0, 0);
  const lift = new THREE.Group(); lift.quaternion.copy(bonesOf(chars[key].scene).get('chest').getWorldQuaternion(new THREE.Quaternion())); lift.add(neck); root.add(lift); root.updateMatrixWorld(true);
  const now = bonesOf(root), bones = Array(SLOTS).fill(neck); BASE.forEach((n, i) => { if (now.has(n)) bones[i] = now.get(n); }); K.loose.forEach((n, k) => { bones[LOOSE.h + k] = now.get(n); });
  const S = new THREE.Skeleton(bones), t = K.top[0]; let top = 0, low = 9, r = 0.1;
  for (const q of K.list) {
    const pos = new Float32Array(q.P); for (let v = 0; v < pos.length; v += 3) { pos[v] -= t.x; pos[v + 1] -= t.y; pos[v + 2] -= t.z; if (Math.hypot(pos[v], pos[v + 2]) < 0.16) top = Math.max(top, pos[v + 1]); low = Math.min(low, pos[v + 1]); r = Math.max(r, Math.abs(pos[v])); }
    const g = new THREE.BufferGeometry(); g.setIndex(q.index); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', q.normal); if (q.color) g.setAttribute('color', q.color); g.setAttribute('skinIndex', q.skinIndex); g.setAttribute('skinWeight', q.skinWeight);
    const m = new THREE.SkinnedMesh(g, q.mat); m.name = 'head'; m.frustumCulled = false; root.add(m); m.bind(S, new THREE.Matrix4());
  }
  root.userData = { top, low, r }; return root;
}

const _fit = new Map(), STEP = 0.035, DIRS = 16, dirOf = (x, z) => (Math.round(Math.atan2(z, x) / (2 * Math.PI) * DIRS) + DIRS) % DIRS;
/** how far a body reaches around the top of a leg, slice by slice from the hip down and all the way round: wide trousers must stay inside it */
function skirt(scene, key) {
  if (_fit.has(key)) return _fit.get(key); const K = cut(scene, key, 'b'), t = bonesOf(scene).get('thighL').getWorldPosition(new THREE.Vector3()), g = Math.sign(t.x) || 1, S = [];
  for (const q of K.list) for (let i = 0; i < q.P.length; i += 3) { const x = (q.P[i] - t.x) * g, z = q.P[i + 2] - t.z, k = Math.round((t.y - q.P[i + 1]) / STEP) + 4, r = Math.hypot(x, z); if (k < 0 || k > 16 || r > 0.34) continue; const s = (S[k] ||= new Float32Array(DIRS)), d = dirOf(x, z); s[d] = Math.max(s[d], r); }
  const top = new Float32Array(DIRS); for (const s of S) if (s) for (let d = 0; d < DIRS; d++) top[d] = Math.max(top[d], s[d]);
  const R = S.map((s) => s && s.map((r, d) => (r > 0.6 * top[d] ? r : 0))); _fit.set(key, R); return R;       // where the body curves in underneath, the leg is free
}
/** a leg's top tucked in under the body it now belongs to. pos is already in place, tops its hip joints */
function tuck(pos, side, F, tops) {
  for (let v = 0; v < side.length; v++) {
    const t = tops[side[v]], i = v * 3, k = (t.y - pos[i + 1]) / STEP + 4, a = F[Math.floor(k)], b = F[Math.ceil(k)]; if (!a && !b) continue; const g = Math.sign(t.x) || 1, x = (pos[i] - t.x) * g, z = pos[i + 2] - t.z, r = Math.hypot(x, z), d = dirOf(x, z);
    let lim = 9; for (const s of [a, b]) if (s) for (const e of [d, (d + 1) % DIRS, (d + DIRS - 1) % DIRS]) if (s[e] > 0) lim = Math.min(lim, s[e]); if (lim > 8 || (a && !a[d] && b && !b[d])) continue;
    lim = Math.max(0.03, lim - 0.03); if (r > lim) { pos[i] = t.x + g * x / r * lim; pos[i + 2] = t.z + z / r * lim; }
  }
}
/** a bit of neck between a body that ends low and a head that starts high (a beard used to hide it). In the clay the body has up there */
function neckPiece(H, B, S, slot) {
  const t = H.top[0], c = B.neck ||= (() => { let top = -9, best = null, bd = 9; for (const q of B.list) for (let i = 0; i < q.P.length; i += 3) { const r = Math.hypot(q.P[i] - B.at.x, q.P[i + 2] - B.at.z), y = q.P[i + 1] - B.at.y; if (r < 0.1) top = Math.max(top, y); const d = r + Math.abs(y); if (d < bd) { bd = d; best = q; } } return { top, best }; })();
  let low = 9; for (const q of H.list) for (let i = 0; i < q.P.length; i += 3) if (Math.hypot(q.P[i] - t.x, q.P[i + 2] - t.z) < 0.1) low = Math.min(low, q.P[i + 1] - t.y);
  if (low > 1 || low < c.top - 0.03) return null; const a = c.top - 0.07, b = low + 0.08, g = new THREE.CylinderGeometry(0.085, 0.1, b - a, 18, 3); g.translate(0, (a + b) / 2, 0); const n = g.attributes.position.count, ix = new Uint8Array(n * 4).fill(slot), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) w[i * 4] = 1; g.deleteAttribute('uv'); g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); const col = c.best.color; if (col) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * col.itemSize).fill(1), col.itemSize));
  const p = S.bones[slot].getWorldPosition(new THREE.Vector3()); g.translate(p.x, p.y, p.z); const m = new THREE.SkinnedMesh(g, c.best.mat); m.name = 'mix_neck'; return m;
}

/** a scene like the ones the loader gives: bones, and one group of meshes a part (part_h, part_b, part_a, part_l) */
export function buildMix(chars, M) {
  const root = SkeletonUtils.clone(chars[M.b].scene), gone = []; root.traverse((o) => { if (o.isMesh) gone.push(o); }); for (const o of gone) o.removeFromParent();
  const B = bonesOf(root), graft = (part, top, onto) => { const was = B.get(top), mine = part === 'b' ? was : bonesOf(SkeletonUtils.clone(chars[M[part]].scene)).get(top), p = was.position.clone(); if (mine !== was) { was.removeFromParent(); mine.removeFromParent(); B.get(onto).add(mine); if (part === 'l') mine.position.x = p.x; else mine.position.copy(p); } };
  graft('h', 'neck', 'chest'); for (const s of ['L', 'R']) { graft('a', 'upperarm' + s, 'chest'); graft('l', 'thigh' + s, 'hips'); }
  B.get('hips').position.copy(bonesOf(chars[M.l].scene).get('hips').position); root.updateMatrixWorld(true);
  const now = bonesOf(root), pieces = PARTS.map((p) => cut(chars[M[p]].scene, M[p], p)), bones = Array(SLOTS).fill(now.get('root')); BASE.forEach((n, i) => { if (now.has(n)) bones[i] = now.get(n); });
  PARTS.forEach((p, i) => { if (LOOSE[p]) pieces[i].loose.forEach((n, k) => { bones[LOOSE[p] + k] = now.get(n); }); });
  const S = new THREE.Skeleton(bones);
  PARTS.forEach((p, i) => {
    const G = new THREE.Group(), K = pieces[i], off = TOP[p].map((n, s) => now.get(n).getWorldPosition(new THREE.Vector3()).sub(K.top[s])); G.name = 'part_' + p; root.add(G);
    for (const q of K.list) {
      const pos = new Float32Array(q.P); for (let v = 0; v < q.side.length; v++) { const o = off[q.side[v]] || off[0]; pos[v * 3] += o.x; pos[v * 3 + 1] += o.y; pos[v * 3 + 2] += o.z; }
      if (p === 'l' && M.l !== M.b && M.b !== 'hueso') tuck(pos, q.side, skirt(chars[M.b].scene, M.b), TOP.l.map((n) => now.get(n).getWorldPosition(new THREE.Vector3())));
      const g = new THREE.BufferGeometry(); g.setIndex(q.index); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', q.normal); if (q.color) g.setAttribute('color', q.color); g.setAttribute('skinIndex', q.skinIndex); g.setAttribute('skinWeight', q.skinWeight);
      const m = new THREE.SkinnedMesh(g, q.mat); m.name = 'mix_' + p; G.add(m); m.bind(S, new THREE.Matrix4());
    }
    if (p === 'b' && M.h !== M.b) { K.at ||= bonesOf(chars[M.b].scene).get('neck').getWorldPosition(new THREE.Vector3()); const m = neckPiece(pieces[0], K, S, SLOT.get('neck')); if (m) { G.add(m); m.bind(S, new THREE.Matrix4()); } }
  });
  return root;
}
