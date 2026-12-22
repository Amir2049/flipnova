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

/**
 * The cast's clay (same channels as above): plasticine flattened by thumbs and a paddle. Overlapping flat facets with a
 * lip of pushed-up clay between them, tool drags running along each facet, a few fingerprints, hairline cracks.
 */
export function generateHandDetail({ size = 512, seed = 21, facets = 26, cracks = 4 } = {}) {
  const rand = mulberry32(seed), N = size, H = new Float32Array(N * N), P = new Float32Array(N * N), M = new Float32Array(N * N);
  const nz = [6, 16, 48, 128].map((p) => { const f = makeTileNoise(rand, p); return (x, y) => f(x * p / N, y * p / N); });
  const wrapD = (d) => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
  const cells = Array.from({ length: facets }, (_, i) => {
    const a = rand() * Math.PI, g = Math.floor(Math.sqrt(facets)) || 1;
    return { x: ((i % g) + 0.15 + rand() * 0.7) * N / g, y: (Math.floor(i / g) + 0.15 + rand() * 0.7) * N / Math.ceil(facets / g), h: rand() * 0.3, tx: (rand() - 0.5) * 0.011, ty: (rand() - 0.5) * 0.011,
      ca: Math.cos(a), sa: Math.sin(a), per: 5 + rand() * 7, drag: rand() < 0.6 ? 0.05 + rand() * 0.09 : 0, print: rand() < 0.3 ? 4.2 + rand() * 1.2 : 0, k: 0.8 + rand() * 0.5, seam: rand() < 0.45 ? 1 : 0.15, ph: rand() * 100 };
  });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wx = x + (nz[1](x, y) - 0.5) * 34 + (nz[2](x, y) - 0.5) * 9, wy = y + (nz[1](y, x) - 0.5) * 34 + (nz[2](y, x) - 0.5) * 9;   // wobbly borders
    let d1 = 1e9, d2 = 1e9, c = null;
    for (const q of cells) { const d = Math.hypot(wrapD(wx - q.x), wrapD(wy - q.y)) * q.k; if (d < d1) { d2 = d1; d1 = d; c = q; } else if (d < d2) d2 = d; }
    const dx = wrapD(x - c.x), dy = wrapD(y - c.y), u = dx * c.ca + dy * c.sa, v = -dx * c.sa + dy * c.ca, e = d2 - d1;
    const inside = Math.min(1, e / 16);
    let h = c.h + dx * c.tx + dy * c.ty + 0.12 * c.seam * Math.exp(-((e - 5) ** 2) / 22) - 0.3 * c.seam * Math.exp(-(e * e) / 5);    // a lip, then the seam
    if (c.drag) h += c.drag * inside * (nz[3](v * 2.2 + c.ph, u * 0.06) - 0.5) * 2.6;                              // parallel drags of a tool
    if (c.print) { const r = Math.hypot(u, v * 1.5); if (r < 34) h += 0.075 * (1 - r / 34) * Math.sin(r / c.print * 6.283 + nz[1](x, y) * 5); }
    H[y * N + x] = h + (nz[0](x, y) - 0.5) * 0.35 + (nz[2](x, y) - 0.5) * 0.12 + (nz[3](x, y) - 0.5) * 0.08;
    P[y * N + x] = 0.55 * inside * (0.4 + 0.6 * nz[0](y, x));
    // what the marks do to the colour: dirt in the seam, a pale lip, streaks along the drag, a faint blotch. 0.5 = the pure pigment
    M[y * N + x] = 0.5 + 0.1 * Math.exp(-((e - 5) ** 2) / 22) - 0.3 * c.seam * Math.exp(-(e * e) / 6) + (c.drag ? 0.3 : 0.1) * inside * (nz[3](v * 1.4 + c.ph, u * 0.05) - 0.5) + 0.12 * (nz[0](x, y) - 0.5) + 0.12 * (nz[2](x, y) - 0.5);
  }
  for (let i = 0; i < cracks; i++) {                                                                               // hairline cracks where it dried
    let x = rand() * N, y = rand() * N, a = rand() * 6.283; const L = 40 + rand() * 70;
    for (let k = 0; k < L; k++) {
      a += (rand() - 0.5) * 0.7; x += Math.cos(a); y += Math.sin(a);
      const w = 1.6 * Math.sin(Math.PI * k / L);
      for (let j = -3; j <= 3; j++) for (let l = -3; l <= 3; l++) { const q = (((Math.round(y) + j) % N + N) % N) * N + ((Math.round(x) + l) % N + N) % N; const dk = Math.exp(-(j * j + l * l) / (0.4 + w)); M[q] -= 0.035 * dk; H[q] -= 0.075 * Math.exp(-(j * j + l * l) / (0.4 + w)); }
    }
  }
  const s = [...H].sort((a, b) => a - b), lo = s[Math.floor(s.length * 0.004)], hi = s[Math.floor(s.length * 0.996)], data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { data[i * 4] = 255 * Math.min(1, Math.max(0, (H[i] - lo) / (hi - lo))); data[i * 4 + 1] = 255 * Math.min(1, Math.max(0, M[i])); data[i * 4 + 2] = 128; data[i * 4 + 3] = 255 * P[i]; }
  for (let i = 0; i < 60; i++) { const q = Math.floor(rand() * N * N); data[q * 4 + 2] = rand() < 0.7 ? 95 : 170; }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; t.name = 'handDetail';
  return t;
}

let _hand;
export function sharedHandDetail() { return _hand || (_hand = generateHandDetail()); }
