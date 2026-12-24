// The picture of a floor of slabs (game/floor.js): one mesh, one draw call. Every slab has its own stretch of vertices, and
// only slabs that move are written again. It reads the rules and never touches them.
import * as THREE from 'three';
import { makeClayMaterial } from './clayMaterial.js';
import { LITE } from './lite.js';
import { RNG } from '../core/rng.js';

const smooth = (P) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], k = Math.min(0.3, 0.3 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]); } return o; };
function around(poly, step) {                        // the outline with round corners, evenly walked: [x, z, nx, nz]
  const P = smooth(smooth(poly)), L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), sum = L.reduce((a, b) => a + b, 0), n = Math.max(12, Math.round(sum / step)), o = []; let i = 0, at = 0;
  for (let k = 0; k < n; k++) { const w = k / n * sum; while (at + L[i] < w) at += L[i++]; const p = P[i], q = P[(i + 1) % P.length], u = (w - at) / (L[i] || 1), dx = (q[0] - p[0]) / (L[i] || 1), dz = (q[1] - p[1]) / (L[i] || 1); o.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, dz, -dx]); }
  return o.map((p, k) => { const a = o[(k + n - 1) % n], b = o[(k + 1) % n], x = p[2] * 2 + a[2] + b[2], z = p[3] * 2 + a[3] + b[3], l = Math.hypot(x, z) || 1; return [p[0], p[1], x / l, z / l]; });
}
const _c = new THREE.Color(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _a = new THREE.Vector3();

/** how each stage's clay is layered. top: colour(s) of the slabs' faces; coat: how far the top colour runs down the sides and how it drips;
 *  layers: [down to (share of the depth), colour, inset]; heart: the colour of what never breaks; deco: small things kneaded into the top */
export const CLAY_LOOK = {
  cake: { tint: 0.55, top: [0xf5709f, 0xf77ca8, 0xef6796], heart: 0xf6dcb0, coat: 0.3, drip: 0.26, layers: [[0.42, 0xf0c078, 0.07], [0.5, 0xfff4e4, 0.02], [0.8, 0xe8b066, 0.07], [0.86, 0xc8324c, 0.03], [1, 0xd99c52, 0.1]], crack: 0x8a4a30, deco: 'sprinkles' },
  volcano: { tint: 1.05, top: [0x4b4145, 0x534649, 0x443b40], heart: 0x7a6a66, coat: 0.22, drip: 0.05, layers: [[0.3, 0xff7a1c, 0.06, 1], [0.62, 0x35292c, 0.02], [0.7, 0xff5a10, 0.07, 1], [1, 0x2a2024, 0.1]], crack: 0xff6a14, glow: 1.6, deco: 'pebbles' },
  ice: { tint: 0.62, top: [0xd4e9f7, 0xc6e2f4, 0xddeef9], heart: 0x8cc8ea, coat: 0.2, drip: 0.12, layers: [[0.5, 0x9ad6f5, 0.06], [0.58, 0xd8f1ff, 0.03], [1, 0x5fb2e2, 0.12]], crack: 0x3c8fc4, kind: 'toy', deco: 'snow' },
  moon: { tint: 0.8, top: [0xaeaaba, 0xa5a0b3, 0xb6b2c1], heart: 0xe8bb3c, coat: 0.24, drip: 0.05, layers: [[0.55, 0xf7cf52, 0.04], [0.62, 0xe0a92e, 0.09], [1, 0xf3c13f, 0.05]], crack: 0x5c5468, deco: 'craters' },
  jelly: { tint: 0.55, top: [0xff5f8f, 0x54d67a, 0xffb52e, 0x9a6bff, 0x3cc2ff], heart: 0xf2f0ff, coat: 0, drip: 0, layers: null, crack: 0xffffff, kind: 'jelly', deco: 'sugar' },
  desert: { tint: 0.72, top: [0xe0ad5a, 0xd9a350, 0xe6b668], heart: 0xb87436, coat: 0.2, drip: 0.08, layers: [[0.36, 0xd98f4a, 0.05], [0.44, 0xf0cb8c, 0.02], [0.74, 0xc06f38, 0.07], [1, 0xa55a2e, 0.1]], crack: 0x6b3d1e, deco: 'pebbles' },
};

export class SlabMesh {
  constructor(floor, id) {
    this.F = floor; const K = (this.K = CLAY_LOOK[id]), rng = new RNG(97), pos = [], col = [], uv = [], emi = [], idx = []; this.cells = []; const ext = floor.shape.lands[0];
    const vert = (x, y, z, c, k, e = 0) => { pos.push(x, y, z); _c.set(c); col.push(_c.r * k, _c.g * k, _c.b * k); uv.push(x, z); emi.push(e); return pos.length / 3 - 1; };
    for (const c of floor.cells) {
      const v0 = pos.length / 3, i0 = idx.length, O = around(c.poly, LITE.on ? 0.36 : 0.2), n = O.length, far = Math.min(1, Math.hypot(c.cx / ext.a, c.cz / ext.b)), D = 1.7 + 2.6 * (1 - far * far) + 0.25 * rng.next(), top = c.solid ? K.heart : K.top[Math.floor(rng.next() * K.top.length)], ph = rng.next() * 6;
      let last = null; const ring = (inset, y, cl, k, e, join = true) => { const r = O.map(([x, z, nx, nz], i) => vert(x - nx * inset, typeof y === 'function' ? y(i) : y, z - nz * inset, cl, k, e)); if (join && last) for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(last[i], last[j], r[j], last[i], r[j], r[i]); } last = r; return r; };
      const cen = vert(c.cx, 0.02, c.cz, top, 1); const inner = (LITE.on ? [0.8] : [0.45, 0.8]).map((s) => O.map(([x, z]) => vert(c.cx + (x - c.cx) * s, 0.015 * (1 - s) + 0.008 * Math.sin(x * 3 + ph) * Math.cos(z * 2.6), c.cz + (z - c.cz) * s, top, 1)));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(cen, inner[0][j], inner[0][i]); if (inner[1]) idx.push(inner[0][i], inner[0][j], inner[1][j], inner[0][i], inner[1][j], inner[1][i]); } last = inner.at(-1);
      if (LITE.on) { ring(0.1, -0.01, top, 1.01); ring(0.02, -0.11, top, 0.92); } else { ring(0.15, 0.004, top, 1); ring(0.075, -0.018, top, 1.02); ring(0.035, -0.06, top, 0.98); ring(0.02, -0.13, top, 0.9); }
      const wave = (i) => 0.5 + 0.5 * Math.sin(i / n * 6.2832 * Math.max(3, Math.round(n / 5)) + ph) * (0.6 + 0.4 * Math.sin(i * 0.7 + ph)); let y0 = -0.13;
      if (K.layers) { ring(0.02, (i) => -K.coat - K.drip * wave(i), top, 0.84); ring(0.05, (i) => -K.coat - 0.05 - K.drip * wave(i), top, 0.6); y0 = -K.coat - 0.06;
        let first = true; for (const [d, cl, ins, e = 0] of K.layers) { const y = -D * d, under = first ? (i) => -K.coat - 0.05 - K.drip * wave(i) : y0; const a = 0.92, b = 0.68; ring(ins, under, cl, a, e, false); ring(ins - 0.015, (typeof under === 'function' ? -K.coat - K.drip - 0.06 + y : y0 + y) / 2, cl, (a + b) / 2, e); ring(ins, y, cl, b, e * 0.7); y0 = y; first = false; } }
      else { ring(0.03, -D * 0.5, top, 0.8); ring(0.1, -D * 0.92, top, 0.62); y0 = -D; }
      ring(0.3, -D - 0.12, K.layers ? K.layers.at(-1)[1] : top, 0.5); const bot = vert(c.cx, -D - 0.2, c.cz, K.layers ? K.layers.at(-1)[1] : top, 0.4); for (let i = 0; i < n; i++) idx.push(bot, last[i], last[(i + 1) % n]);
      if (!c.solid || K.deco === 'sugar' || K.deco === 'sprinkles') this._deco(K.deco, c, rng, vert, idx);
      this.cells.push({ c, v0, v1: pos.length / 3, i0, D, y: 0, vy: 0, tilt: 0, w: 0, ax: rng.next() - 0.5, az: rng.next() - 0.5, crack: 0, state: c.state, bob: 0, bv: 0, splashed: false });
    }
    const g = (this.geo = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aHot', new THREE.Float32BufferAttribute(emi, 1)); this.crk = new THREE.BufferAttribute(new Float32Array(pos.length / 3), 1); g.setAttribute('aCrack', this.crk); g.setIndex(idx); g.computeVertexNormals();
    this.p0 = g.attributes.position.array.slice(); this.n0 = g.attributes.normal.array.slice(); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    this.mat = this._material(K); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'slabs'; this.mesh.receiveShadow = true; this.mesh.castShadow = !LITE.on; this.mesh.frustumCulled = false; this.t = 0;
  }
  /** small things in the top of a slab; they go down with it */
  _deco(kind, c, rng, vert, idx) {
    const J = LITE.on ? 2 : 3, blob = (x, y, z, rx, ry, rz, cl, yaw = 0, m = 7, k = 1) => { if (LITE.on) m = m > 8 ? 8 : 5; const C = Math.cos(yaw), S = Math.sin(yaw), R = []; for (let j = 0; j <= J; j++) { const e = j / J * Math.PI / 2, r = Math.cos(e), row = []; for (let i = 0; i < m; i++) { const a = i / m * 6.2832, px = Math.cos(a) * r * rx, pz = Math.sin(a) * r * rz; row.push(vert(x + px * C + pz * S, y + Math.sin(e) * ry, z - px * S + pz * C, cl, k * (0.86 + 0.14 * j / J))); } R.push(row); } for (let j = 0; j < J; j++) for (let i = 0; i < m; i++) { const q = (i + 1) % m; idx.push(R[j][i], R[j + 1][q], R[j][q], R[j][i], R[j + 1][i], R[j + 1][q]); } };
    const some = (n, r, fn) => { for (let k = 0; k < n; k++) { const i = Math.floor(rng.next() * c.poly.length), p = c.poly[i], q = c.poly[(i + 1) % c.poly.length], u = rng.next(), s = Math.sqrt(rng.next()) * 0.86; fn(c.cx + (p[0] + (q[0] - p[0]) * u - c.cx) * s, c.cz + (p[1] + (q[1] - p[1]) * u - c.cz) * s, rng.next()); } };
    if (kind === 'sprinkles') some(LITE.on ? 6 : 9, 1, (x, z, r) => blob(x, -0.005, z, 0.105, 0.045, 0.035, [0xffe14a, 0x4fc3ff, 0x6ee07a, 0xffffff, 0xff5a5a, 0xa877ff][Math.floor(r * 6)], r * 40));
    if (kind === 'pebbles') some(3, 1, (x, z, r) => blob(x, -0.02, z, 0.09 + 0.09 * r, 0.06 + 0.05 * r, 0.08 + 0.06 * r, this.K.layers[1][1], r * 40, 7, 0.95 + 0.5 * r));
    if (kind === 'snow') some(2, 1, (x, z, r) => blob(x, -0.03, z, 0.28 + 0.25 * r, 0.07, 0.2 + 0.2 * r, 0xffffff, r * 40, 10));
    if (kind === 'craters') some(2, 1, (x, z, r) => { const R = 0.16 + 0.22 * r, m = 14, A = []; for (const [k, y, cl] of [[1.35, 0.0, 0xcfcbd6], [1.08, 0.055, 0xe4e1ea], [0.9, 0.03, 0x9d98a8], [0.55, 0.012, 0x8a8597]]) A.push(Array.from({ length: m }, (_, i) => vert(x + Math.cos(i / m * 6.2832) * R * k, y, z + Math.sin(i / m * 6.2832) * R * k, cl, 1))); const o = vert(x, 0.01, z, 0x86818f, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const q = (i + 1) % m; idx.push(A[j][i], A[j + 1][q], A[j][q], A[j][i], A[j + 1][i], A[j + 1][q]); } for (let i = 0; i < m; i++) idx.push(A[3][i], o, A[3][(i + 1) % m]); });
    if (kind === 'sugar') some(LITE.on ? 6 : 12, 1, (x, z, r) => blob(x, -0.01, z, 0.035, 0.03, 0.035, 0xffffff, r * 9, 5));
  }
  _material(K) {
    const J = K.kind === 'jelly', m = makeClayMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(K.tint || 0.8), kind: J ? 'toy' : K.kind || 'ground', vertexColors: true, scale: 1.3, boil: false, ...(J ? { roughness: 0.16, clearcoat: 1, wrap: 0.55, bump: 0.05 } : {}) }), pre = m.onBeforeCompile, key = m.customProgramCacheKey, U = { uCrackC: { value: new THREE.Color(K.crack) }, uCrackG: { value: K.glow || 0 }, uHotG: { value: 1 }, uJelly: { value: J ? 1 : 0 } }; this.U = U;
    m.customProgramCacheKey = () => key() + '-slab2';
    m.onBeforeCompile = (sh) => { pre(sh); Object.assign(sh.uniforms, U); const lite = LITE.on;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCrack, aHot; varying float vCrack, vHot; varying vec2 vSlab;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrack = aCrack; vHot = aHot; vSlab = uv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vCrack, vHot; varying vec2 vSlab; uniform vec3 uCrackC; uniform float uCrackG, uHotG, uJelly; float slabCr = 0.0;
        vec2 slabH(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
        ${lite ? `float slabCell(vec2 x){ vec2 n = floor(x), f = fract(x); float a = 8.0, b = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + slabH(n + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return 0.5 * (sqrt(b) - sqrt(a)); }` : `float slabCell(vec2 x){ vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.0;             // distance to the nearest border between random cells
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + slabH(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } md = 8.0;
          for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + slabH(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); } return md; }`}`)
        .replace(lite ? '#include <specularmap_fragment>' : '#include <roughnessmap_fragment>', `if (vCrack > 0.01) { vec2 q = vSlab * 1.15 + 0.12 * sin(vSlab.yx * 5.0); float d = slabCell(q), fine = ${lite ? '1.0' : 'slabCell(q * 2.3 + 7.0)'}, w = 0.085 * vCrack; slabCr = max(1.0 - smoothstep(w * 0.45, w, d), step(0.6, vCrack) * 0.8 * (1.0 - smoothstep(0.02, 0.06 * vCrack, fine))); diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.16 * min(vCrack, 1.0)), uCrackC, slabCr * 0.94); }
        ${lite ? '' : '#include <roughnessmap_fragment>'}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uCrackC * slabCr * uCrackG + diffuseColor.rgb * vHot * 1.1 * uHotG; if (uJelly > 0.5) totalEmissiveRadiance += diffuseColor.rgb * 0.12;`);
    }; return m;
  }
  /** somebody landed on it (jelly wobbles) */
  poke(c, v = 1) { const s = this.cells[c.id]; s.bv -= v; }
  /** once a drawn frame; what: a callback when a falling slab goes under (y of the floor below) */
  update(dt, below = -7, splash = null) {
    this.t += dt; const P = this.geo.attributes.position, N = this.geo.attributes.normal; let any = false;
    for (const s of this.cells) {
      const st = s.c.state; if (st !== s.state) { if (st === 'gone' && s.state === 'shake') { s.vy = -0.4; s.w = 0.5 + Math.abs(s.ax); s.splashed = false; } if (st === 'rise') { s.y = -6; s.tilt = 0; s.vy = 0; s.w = 0; } s.state = st; s.still = false; }
      const crack = st === 'crack' ? 0.62 : st === 'shake' || (st === 'gone' && s.y > -20) ? 1 : 0; if (s.crack !== crack) { const k = s.crack < crack ? Math.min(crack, s.crack + dt * 7) : crack; s.crack = k; this.crk.array.fill(k, s.v0, s.v1); this.crk.addUpdateRange(s.v0, s.v1 - s.v0); this.crk.needsUpdate = true; }
      s.bv += (-s.bob * 260 - s.bv * 7) * dt; s.bob += s.bv * dt; const wob = Math.abs(s.bob) + Math.abs(s.bv) * 0.04 > 0.002; let jx = 0, jz = 0;
      if (st === 'shake') { const u = this.t * 46 + s.c.id; jx = 0.035 * Math.sin(u * 1.3); jz = 0.035 * Math.cos(u); s.y = -0.05 - 0.03 * Math.sin(u * 0.7); s.tilt = 0.03 * Math.sin(u * 0.5); }
      else if (st === 'gone') { if (s.y < -26) { if (s.still) continue; s.still = true; } else { s.vy -= 15 * dt; s.y += s.vy * dt; s.tilt += s.w * dt; if (!s.splashed && s.y - s.D < below) { s.splashed = true; splash?.(s.c); } } }
      else if (st === 'rise') { const u = 1 - Math.max(0, s.c.t) / this.F.o.rise, b = u - 1; s.y = -6 * (1 - (1 + 2.2 * b * b * b + 1.2 * b * b)); }
      else { if (s.still && !wob) continue; s.y = 0; s.tilt = 0; s.still = !wob; if (s.crack === 0.62) s.y = -0.025; }
      any = true; const A = P.array, B = N.array, cx = s.c.cx, cz = s.c.cz; _q.setFromAxisAngle(_a.set(s.ax, 0, s.az).normalize(), s.tilt); const sy = 1 - s.bob * 0.35, sx = 1 + s.bob * 0.04; const turn = Math.abs(s.tilt) > 1e-4;
      for (let i = s.v0; i < s.v1; i++) { const k = i * 3; _v.set((this.p0[k] - cx) * sx, this.p0[k + 1], (this.p0[k + 2] - cz) * sx); _v.y = wob ? _v.y * sy - s.bob * 0.35 : _v.y; if (turn) { _v.applyQuaternion(_q); _a.set(this.n0[k], this.n0[k + 1], this.n0[k + 2]).applyQuaternion(_q); B[k] = _a.x; B[k + 1] = _a.y; B[k + 2] = _a.z; } else if (s.turned) { B[k] = this.n0[k]; B[k + 1] = this.n0[k + 1]; B[k + 2] = this.n0[k + 2]; } A[k] = cx + _v.x + jx; A[k + 1] = s.y + _v.y; A[k + 2] = cz + _v.z + jz; }
      if (turn || s.turned) N.addUpdateRange(s.v0 * 3, (s.v1 - s.v0) * 3); P.addUpdateRange(s.v0 * 3, (s.v1 - s.v0) * 3); if (turn || s.turned) N.needsUpdate = true; s.turned = turn;
    }
    if (any) P.needsUpdate = true; if (this.K.layers?.some((l) => l[3])) this.U.uHotG.value = 0.85 + 0.25 * Math.sin(this.t * 2.1);
  }
  /** how high the top of a slab is drawn right now (things that lie on it follow) */
  lift(c) { return this.cells[c.id].y; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
