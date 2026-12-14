// Procedural, tileable clay-surface detail texture (generated at boot, no external files).
//   R = height  (fingerprint whorls, sculpting-tool scrapes, nail/thumb dents, soft lumps)
//   G = mottle  (low-frequency pigment unevenness of hand-kneaded plasticine)
//   B = specks  (lint & dust picked up by real clay: 0.5 = none, <0.5 dark, >0.5 light)
//   A = polish  (where a finger smoothed the clay it is slightly shinier)
import * as THREE from 'three';

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function makeTileNoise(rand, period) {
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { // x,y in cells, wraps at period
    const xi = Math.floor(x), yi = Math.floor(y), xf = s(x - xi), yf = s(y - yi);
    const w = (a) => ((a % period) + period) % period;
    const a = g[w(yi) * period + w(xi)], b = g[w(yi) * period + w(xi + 1)];
    const c = g[w(yi + 1) * period + w(xi)], d = g[w(yi + 1) * period + w(xi + 1)];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

export function generateClayDetail({ size = 512, seed = 7, prints = 16, scrapes = 12, dents = 40 } = {}) {
  const rand = mulberry32(seed);
  const N = size, H = new Float32Array(N * N), P = new Float32Array(N * N);
  const fbm = (fns, x, y, freq) => { let v = 0, a = 0.5, f = freq, t = 0; for (const fn of fns) { v += fn(x * f / N, y * f / N) * a; t += a; a *= 0.5; f *= 2; } return v / t; };
  const octs = [8, 16, 32, 64].map((p) => makeTileNoise(rand, p));
  const nf = (x, y) => { let v = 0, a = 0.5, t = 0; octs.forEach((fn, i) => { const p = [8, 16, 32, 64][i]; v += fn(x * p / N, y * p / N) * a; t += a; a *= 0.55; }); return v / t; };
  const low = makeTileNoise(rand, 4), low2 = makeTileNoise(rand, 6);

  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = (nf(x, y) - 0.5) * 0.5;

  const wrapD = (d) => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
  const stamp = (cx, cy, R, fn) => {
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = ((Math.round(cx) + dx) % N + N) % N, y = ((Math.round(cy) + dy) % N + N) % N;
      fn(x, y, dx + (Math.round(cx) - cx), dy + (Math.round(cy) - cy));
    }
  };

  // fingerprints: elliptical whorls with ridge period ~4.5px, faded at the rim
  for (let i = 0; i < prints; i++) {
    const cx = rand() * N, cy = rand() * N, R = 26 + rand() * 34, ang = rand() * Math.PI, ecc = 0.55 + rand() * 0.3;
    const per = 3.6 + rand() * 1.4, amp = 0.32 + rand() * 0.2, swirl = (rand() - 0.5) * 0.8;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    stamp(cx, cy, Math.ceil(R), (x, y, dx, dy) => {
      let u = dx * ca + dy * sa, v = (-dx * sa + dy * ca) / ecc;
      const r = Math.hypot(u, v) / R;
      if (r > 1) return;
      const th = Math.atan2(v, u);
      const rr = Math.hypot(u, v) + swirl * th * per / (Math.PI * 2) + (octs[3](x * 64 / N, y * 64 / N) - 0.5) * 3;
      const ridge = Math.sin((rr / per) * Math.PI * 2);
      const m = Math.pow(1 - r, 0.7) * (r < 0.08 ? r / 0.08 : 1);
      H[y * N + x] = H[y * N + x] * (1 - 0.5 * m) + ridge * amp * m;
      P[y * N + x] = Math.max(P[y * N + x], m * 0.8);
    });
  }
  // sculpting tool scrapes: short strokes with parallel tooth lines
  for (let i = 0; i < scrapes; i++) {
    const cx = rand() * N, cy = rand() * N, L = 30 + rand() * 60, W = 5 + rand() * 7, ang = rand() * Math.PI;
    const ca = Math.cos(ang), sa = Math.sin(ang), tooth = 1.8 + rand() * 1.2;
    stamp(cx, cy, Math.ceil(L), (x, y, dx, dy) => {
      const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
      if (Math.abs(u) > L || Math.abs(v) > W) return;
      const m = (1 - Math.pow(Math.abs(u) / L, 4)) * (1 - Math.pow(Math.abs(v) / W, 2));
      const lines = 0.5 + 0.5 * Math.sin(v / tooth * Math.PI * 2);
      H[y * N + x] += (-0.25 - 0.22 * lines) * m;
      P[y * N + x] = Math.max(P[y * N + x], m * 0.5);
    });
  }
  // nail / thumb dents with a little raised rim of pushed clay
  for (let i = 0; i < dents; i++) {
    const cx = rand() * N, cy = rand() * N, R = 3 + rand() * 9, d = 0.35 + rand() * 0.5;
    stamp(cx, cy, Math.ceil(R * 1.5), (x, y, dx, dy) => {
      const r = Math.hypot(dx, dy) / R;
      if (r > 1.5) return;
      const v = r < 1 ? -d * (0.5 + 0.5 * Math.cos(Math.PI * r)) : d * 0.25 * Math.sin((r - 1) / 0.5 * Math.PI);
      H[y * N + x] += v;
    });
  }
  // normalise height into 0..1
  let mn = Infinity, mx = -Infinity;
  for (const v of H) { if (v < mn) mn = v; if (v > mx) mx = v; }
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const h = (H[i] - mn) / (mx - mn);
    const mott = 0.5 * low(x * 4 / N, y * 4 / N) + 0.5 * low2(x * 6 / N, y * 6 / N);
    let speck = 0.5;
    data[i * 4] = h * 255; data[i * 4 + 1] = mott * 255; data[i * 4 + 2] = speck * 255; data[i * 4 + 3] = Math.min(1, P[i]) * 255;
  }
  // lint specks: tiny dark fibres and light dust grains
  for (let i = 0; i < 140; i++) {
    const cx = Math.floor(rand() * N), cy = Math.floor(rand() * N), dark = rand() < 0.7;
    const len = rand() < 0.2 ? 3 + Math.floor(rand() * 6) : 1, ang = rand() * Math.PI;
    for (let k = 0; k < len; k++) {
      const x = ((cx + Math.round(Math.cos(ang) * k)) % N + N) % N, y = ((cy + Math.round(Math.sin(ang) * k)) % N + N) % N;
      data[(y * N + x) * 4 + 2] = dark ? 85 + rand() * 30 : 175 + rand() * 40;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  tex.name = 'clayDetail';
  return tex;
}

let _shared;
export function sharedClayDetail() { return _shared || (_shared = generateClayDetail()); }
