// Small clay shapes, and a Pile: many of them baked into one mesh, each with its own colour.
import * as THREE from 'three';
import * as GEO from './geo.js';
import { makeClayMaterial } from './clayMaterial.js';
import { LITE } from './lite.js';

const V = (x, y) => new THREE.Vector2(x, y), _p = new THREE.Vector3(), _c = new THREE.Color();
/** many small shapes baked into one mesh, each with its own colour */
export class Pile {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; }
  add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, dark = 0 } = {}) {
    const S = Array.isArray(scale) ? scale : [scale, scale, scale], M = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...S)), N = new THREE.Matrix3().getNormalMatrix(M), p = geo.attributes.position, n = geo.attributes.normal, o = this.pos.length / 3; _c.set(color);
    let lo = 1e9, hi = -1e9; if (dark) { geo.computeBoundingBox(); lo = geo.boundingBox.min.y; hi = geo.boundingBox.max.y; }
    for (let i = 0; i < p.count; i++) { const k = dark ? 1 - dark * (1 - (p.getY(i) - lo) / (hi - lo || 1)) : 1; _p.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(_p.x, _p.y, _p.z); _p.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(_p.x, _p.y, _p.z); this.col.push(_c.r * k, _c.g * k, _c.b * k); }
    if (geo.index) for (const i of geo.index.array) this.idx.push(o + i); else for (let i = 0; i < p.count; i++) this.idx.push(o + i); return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); return g; }
  mesh(o = {}) { const m = new THREE.Mesh(this.geo(), makeClayMaterial({ color: 0xffffff, kind: 'toy', vertexColors: true, scale: o.scale ?? 0.6, boil: false, ...o })); m.castShadow = false; m.receiveShadow = !!o.shadow; return m; }
}
export const ball = (r = 1, w = 18, h = 12) => GEO.sphere(r, w, h), cyl = (a, b, h, n = 22) => GEO.cylinder(a, b, h, n, LITE.on ? 1 : 3), cone = (r, h, n = 18) => GEO.cone(r, h, n, LITE.on ? 1 : 4), lathe = (P, n = 40) => { const g = GEO.lathe(P.map(([x, y]) => V(x, y)), n); return g; };
