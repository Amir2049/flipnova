// What a fight leaves on the floor: flat splats of clay in the colour of who was hit, until the round is over. Looks only,
// one draw call. The oldest makes room for the newest.
import * as THREE from 'three';
const MAX = 44, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
/** one splat: a low lump with fingers running out */
function shape() {
  const N = 26, R = [], P = [0, 1, 0], I = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; R.push(0.62 + 0.2 * Math.max(0, Math.sin(a * 5 + 0.7)) + 0.24 * Math.max(0, Math.sin(a * 3 + 2)) ** 3 + 0.05 * Math.sin(a * 11)); }
  for (const [k, y] of [[0.72, 0.9], [0.93, 0.55], [1, 0]]) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P.push(Math.cos(a) * R[i] * k, y, Math.sin(a) * R[i] * k); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(0, 1 + j, 1 + i); for (const o of [0, N]) I.push(1 + o + i, 1 + o + j, 1 + o + N + i, 1 + o + j, 1 + o + N + j, 1 + o + N + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export class Marks {
  constructor(scene, rng) { this.rng = rng; this.list = []; this.n = 0; this.inside = null; const m = (this.mesh = new THREE.InstancedMesh(shape(), new THREE.MeshLambertMaterial({ color: 0xffffff }), MAX)); m.count = 0; m.receiveShadow = true; m.frustumCulled = false; m.name = 'marks'; scene.add(m); }
  clear() { this.list.length = 0; this.n = 0; this.mesh.count = 0; }
  /** r in metres; it opens in a moment */
  add(x, z, color, r = 0.3) {
    if (!this.inside?.(x, z)) return; const i = this.n++ % MAX, R = this.rng, o = { i, x, z, r: r * R.range(0.8, 1.25), yaw: R.range(0, 6.28), t: 0, k: R.range(0.8, 1.2) }; this.list = this.list.filter((q) => q.i !== i); this.list.push(o); this.mesh.count = Math.min(MAX, this.n);
    this.mesh.setColorAt(i, _c.set(color).multiplyScalar(0.92)); this.mesh.instanceColor.needsUpdate = true; this._put(o);
  }
  _put(o) { const k = Math.min(1, o.t / 0.12), g = o.r * (0.35 + 0.65 * k) * (1 + 0.18 * Math.sin(Math.min(1, o.t / 0.24) * Math.PI)); this.mesh.setMatrixAt(o.i, _m.compose(_p.set(o.x, 0.004 + o.i * 0.0006, o.z), _q.setFromAxisAngle(UP, o.yaw), _s.set(g * o.k, 0.03, g / o.k))); this.mesh.instanceMatrix.needsUpdate = true; }
  update(dt) { if (!this.list.length) return; for (const o of this.list) if (o.t < 0.3) { o.t += dt; this._put(o); } }
}
