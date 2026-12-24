// Clay damage: the puppet's clay keeps the marks of the fight.
//  * dents: a hit presses the clay in where it lands (fist, blast side, crate). Bigger hits make
//    deeper, wider dents; hits near an old dent deepen it. How beaten-up someone looks is how
//    hurt they are. A health pack smooths the clay back out; a respawn is a fresh lump.
//  * flatten: a hard landing squashes the whole puppet into a pancake, flat on the ground. It
//    lies there a moment, stunned, then springs back up and wobbles into shape.
// Both run in the clay shader (render/clayMaterial.js, `fx` uniforms): dents in the skin's bind
// space before skinning, the squash in world space about the ground point under the wrestler.
import * as THREE from 'three';

export const MAX_DENTS = 12, MAX_PATCHES = 12;
const DENT_BONES = new Set(['hips', 'spine', 'chest', 'upperarmL', 'upperarmR', 'thighL', 'thighR']);
// landing speeds measured in bot fights (ODE): walking off the ring 5-7 m/s, thrown or blown-up
// fighters 5.7-9 m/s, the respawn drop 12 m/s. Splat from 7.5; stunned flat only from 9.5.
export const FLAT = { minSpeed: 7.5, stunSpeed: 9.5, fullSpeed: 15, height: 0.42, holdMin: 0.3, holdMax: 0.9 };

const ANCHORS = new WeakMap();
export function makeClayFxUniforms() {
  return {
    uDents: { value: Array.from({ length: MAX_DENTS }, () => new THREE.Vector4(0, -99, 0, 0)) },
    uDentR: { value: new Array(MAX_DENTS).fill(0.1) }, uDentN: { value: 0 },
    uSquashW: { value: new THREE.Matrix4() },
    uPatch: { value: Array.from({ length: MAX_PATCHES }, () => new THREE.Vector4(0, -99, 0, 0.1)) }, uPatchC: { value: Array.from({ length: MAX_PATCHES }, () => new THREE.Color(1, 1, 1)) }, uPatchN: { value: 0 },
    uDentTop: { value: 99 },   // bind-space height where dents stop (the neck): the face's thin layers
  };                           // (eyes, mask, brows) would push through each other
}

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Matrix4();

export class ClayDamage {
  constructor(model, uniforms) {
    this.model = model; this.u = uniforms;
    this.meshes = [];
    let neck = Infinity;
    model.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      if (/headparts|mouth/.test(o.name)) {   // lowest point of the head parts = the neck line
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) neck = Math.min(neck, _v.fromBufferAttribute(a, i).applyMatrix4(o.bindMatrix).y);
      } else if (o.geometry.attributes.position.count > 800) this.meshes.push(o);   // dents land on the body
    });
    // ...on the trunk and upper limbs: fists are held up in front, so the vertex nearest a chest
    // hit is often a hand; a dent in a fist reads as nothing
    this.allowed = new Map();
    for (const m of this.meshes) {
      const ok = new Set(m.skeleton.bones.map((b, i) => (DENT_BONES.has(b.name) ? i : -1)).filter((i) => i >= 0));
      const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, n = m.geometry.attributes.position.count;
      const keep = [];
      for (let i = 0; i < n; i += 3) {
        let w = 0;
        for (let k = 0; k < 4; k++) if (ok.has(si.getComponent(i, k))) w += sw.getComponent(i, k);
        if (w > 0.6) keep.push(i);
      }
      this.allowed.set(m, keep);
    }
    if (neck === Infinity) {   // one-mesh characters (the toy cast): the neck line is the neck bone's rest height
      model.updateMatrixWorld(true);
      model.traverse((o) => { if (o.isBone && o.name === 'neck') neck = o.getWorldPosition(_v).y - model.position.y; });
    }
    this.neckY = neck; uniforms.uDentTop.value = neck;
    // dents stay a little under the neck line (the shader cuts them there): the cast's big heads sit
    // right on top of the collar, so a chest-height fist would otherwise dent the face edge
    for (const [m, keep] of this.allowed) {
      const a = m.geometry.attributes.position;
      this.allowed.set(m, keep.filter((i) => _v.fromBufferAttribute(a, i).applyMatrix4(m.bindMatrix).y < neck - 0.04));
    }
    this.dents = [];          // { p: bind-space centre, depth, target, r }
    this.flat = 0; this.flatV = 0; this.hold = 0; this.t = 0;
  }

  /** nearest skinned vertex to a world point -> its bind-space position */
  _bindPoint(world) {
    this.model.updateMatrixWorld(true);
    let best = Infinity, bm = null, bi = 0;
    for (const m of this.meshes) {
      for (const i of this.allowed.get(m)) {
        m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld);
        const d = _v.distanceToSquared(world);
        if (d < best) { best = d; bm = m; bi = i; }
      }
    }
    if (!bm) return null;
    return new THREE.Vector3().fromBufferAttribute(bm.geometry.attributes.position, bi).applyMatrix4(bm.bindMatrix);
  }

  /** press a dent in at a world point; dmg on the 1000-HP scale */
  dent(world, dmg, cause = 'hit') {
    if (dmg < 30) return null;
    const p = this._bindPoint(world);
    if (!p) return null;
    const k = Math.min(1, dmg / 600), wide = cause === 'blast' ? 1.5 : 1;
    const depth = 0.015 + 0.045 * k, r = (0.075 + 0.055 * k) * wide;
    const near = this.dents.find((d) => d.p.distanceTo(p) < Math.max(d.r, r) * 0.6);
    if (near) {
      near.target = Math.min(0.08, near.target + depth * 0.6); near.r = Math.max(near.r, r);
      near.depth = Math.max(near.depth, near.target * 0.8);
      return near;
    }
    let d;
    if (this.dents.length < MAX_DENTS) { d = { p, depth: 0, target: 0, r }; this.dents.push(d); }
    else {   // full: fold it into the closest one
      d = this.dents.reduce((a, b) => (a.p.distanceTo(p) < b.p.distanceTo(p) ? a : b));
      d.p.lerp(p, 0.5); d.r = Math.max(d.r, r);
    }
    d.target = Math.min(0.08, d.target + depth);
    d.depth = d.target * 0.8;            // most of it at once, the rest squishes in over a few frames
    return d;
  }

  /** spots for stuck-on clay: well apart, all over the trunk and the limbs (the same for every copy of a character) */
  _anchors() {
    const key = this.meshes[0]?.geometry; if (!key) return []; if (ANCHORS.has(key)) return ANCHORS.get(key);
    const P = []; for (const m of this.meshes) { const a = m.geometry.attributes.position, K = this.allowed.get(m); for (let i = 0; i < K.length; i += 5) P.push(new THREE.Vector3().fromBufferAttribute(a, K[i]).applyMatrix4(m.bindMatrix)); }
    const out = []; if (P.length) { let c = P.reduce((a, b) => (b.z > a.z ? b : a)); for (let n = 0; n < MAX_PATCHES; n++) { out.push(c); let bd = -1; for (const p of P) { const d = Math.min(...out.map((o) => o.distanceToSquared(p))) * (p.z > 0 ? 1.5 : 1); if (d > bd) { bd = d; c = p; } } } }
    ANCHORS.set(key, out); return out;
  }
  /** other people's clay on him, oldest first (hex colours). The newest one swells into place */
  patches(cols) {
    const A = this._anchors(), n = Math.min(cols.length, A.length); this.u.uPatchN.value = n;
    for (let i = 0; i < n; i++) { const k = cols.length > A.length ? cols.length - 1 - ((cols.length - 1 - i) % A.length) : i, V = this.u.uPatch.value[i]; const same = V.y > -90 && i < (this._pn || 0); V.set(A[i].x, A[i].y, A[i].z, same ? V.w : 0.02); this.u.uPatchC.value[i].set(cols[k]); }
    this._pn = n;
  }

  /** health pack: the clay smooths back out */
  heal() { for (const d of this.dents) d.target = 0; }
  clear() { this.dents = []; this.flat = 0; this.flatV = 0; this.hold = 0; this._write(); }

  /** squash flat; a in 0..1 (how hard), held for `hold` seconds before it springs back */
  flatten(a, hold) { this.flat = Math.max(this.flat, a); this.flatV = 0; this.hold = Math.max(this.hold, hold); }
  get flattened() { return this.hold > 0; }

  update(dt, pivot) {
    this.t += dt;
    for (let i = 0; i < (this._pn || 0); i++) { const V = this.u.uPatch.value[i], w = 0.098 + 0.022 * ((i * 7) % 3); V.w += (w - V.w) * Math.min(1, 9 * dt); }
    for (const d of this.dents) {
      const rate = d.target > d.depth ? 14 : 4;   // press in fast, smooth out slowly
      d.depth += (d.target - d.depth) * Math.min(1, rate * dt);
    }
    this.dents = this.dents.filter((d) => d.target > 0 || d.depth > 0.0008);
    if (this.hold > 0) this.hold -= dt;
    else {
      // springs back past round (a stretch), then wobbles: under-damped, ~2.5 Hz
      this.flatV += (-this.flat * 240 - this.flatV * 7) * dt;
      this.flat += this.flatV * dt;
      if (Math.abs(this.flat) < 0.002 && Math.abs(this.flatV) < 0.02) { this.flat = 0; this.flatV = 0; }
    }
    let sy = 1 - (1 - FLAT.height) * this.flat;
    if (this.hold > 0) sy *= 1 + 0.03 * Math.sin(this.t * 31);   // quivering pancake
    sy = Math.max(0.3, sy);
    const sxz = 1 / Math.sqrt(sy);                                 // keeps its volume: spreads out
    if (this.flat === 0) this.u.uSquashW.value.identity();
    else {
      _m.makeTranslation(pivot.x, pivot.y, pivot.z);
      _s.makeScale(sxz, sy, sxz);
      this.u.uSquashW.value.copy(_m).multiply(_s).multiply(_m.makeTranslation(-pivot.x, -pivot.y, -pivot.z));
    }
    this._write();
  }

  _write() {
    const D = this.u.uDents.value, R = this.u.uDentR.value; this.u.uDentN.value = Math.min(MAX_DENTS, this.dents.length);
    for (let i = 0; i < MAX_DENTS; i++) {
      const d = this.dents[i];
      if (d) { D[i].set(d.p.x, d.p.y, d.p.z, d.depth); R[i] = d.r; } else { D[i].set(0, -99, 0, 0); R[i] = 0.1; }
    }
  }

  /** for tests/tools */
  info() { return { dents: this.dents.map((d) => ({ p: d.p.toArray().map((x) => +x.toFixed(3)), depth: +d.depth.toFixed(4), r: +d.r.toFixed(3) })), flat: +this.flat.toFixed(3), hold: +Math.max(0, this.hold).toFixed(2) }; }
}
