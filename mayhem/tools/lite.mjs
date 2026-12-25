// The light models for phones: the same clay with a tenth of the triangles (meshoptimizer's simplifier, MIT). Nothing is
// drawn anew: corners are left out where the eye does not miss them, the shading and the baked colours stay on the ones that are kept.
//   node tools/lite.mjs [cast maps arena props world_props clay]      public/models/*.glb -> public/models/lite/*.glb
import fs from 'fs'; import path from 'path'; import { MeshoptSimplifier as M } from 'meshoptimizer/simplifier';
const COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, pad = (n) => (n + 3) & ~3;
/** triangles a file may keep, and the least a single piece is left with */
const BUDGET = { cast: 7000, maps: 6500, arena: 34000, props: 12000, world_props: 5000 }, LEAST = 40;

/** budget: triangles, or with `part` the share of them that stays */
export async function lighten(buf, budget, part = false) {
  await M.ready; const jl = buf.readUInt32LE(12), J = JSON.parse(buf.toString('utf8', 20, 20 + jl)), bin = buf.subarray(28 + jl, 28 + jl + buf.readUInt32LE(20 + jl));
  const view = (a) => { const A = J.accessors[a], V = J.bufferViews[A.bufferView], n = COMPS[A.type], T = TYPES[A.componentType], row = n * T.BYTES_PER_ELEMENT, st = V.byteStride || row, at = (V.byteOffset || 0) + (A.byteOffset || 0), out = new Uint8Array(A.count * row); for (let i = 0; i < A.count; i++) out.set(bin.subarray(at + i * st, at + i * st + row), i * row); return { A, n, T, d: new T(out.buffer), norm: !!A.normalized }; };
  const scaleOf = (mi) => { const n = J.nodes.find((x) => x.mesh === mi); return Math.max(...(n?.scale || [1, 1, 1])); };
  const P = J.meshes.flatMap((m, mi) => m.primitives.map((p) => {
    const at = Object.fromEntries(Object.entries(p.attributes).map(([k, a]) => [k, view(a)])), idx = Uint32Array.from(view(p.indices).d), count = at.POSITION.A.count, pos = at.POSITION.d, num = (v, i) => (v.T === Float32Array ? v.d[i] : v.d[i] / (v.T === Uint8Array ? 255 : v.T === Uint16Array ? 65535 : v.T === Int8Array ? 127 : 32767));
    const C = at.COLOR_0, w = 3 + (C ? C.n : 0), X = new Float32Array(count * w); for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) X[i * w + k] = num(at.NORMAL, i * 3 + k); if (C) for (let k = 0; k < C.n; k++) X[i * w + 3 + k] = num(C, i * C.n + k); }
    return { p, at, idx, count, pos, X, w, s: scaleOf(mi), W: [0.35, 0.35, 0.35, ...(C ? Array(C.n).fill(0.25) : [])] };
  }));
  const cut = (q, err) => { if (q.idx.length / 3 <= LEAST) return q.idx; const least = Math.min(q.idx.length, LEAST * 3), e = err / q.s; const [i] = M.simplifyWithAttributes(q.idx, q.pos, 3, q.X, q.w, q.W.map((w) => w * e * 6), null, least, e, ['ErrorAbsolute', 'Prune']); return i.length ? i : q.idx; };
  let lo = 1e-4, hi = 0.6, best = null; const total = P.reduce((s, q) => s + q.idx.length / 3, 0); if (part) budget *= total;
  for (let k = 0; k < 14; k++) { const e = Math.sqrt(lo * hi), r = P.map((q) => cut(q, e)), t = r.reduce((s, i) => s + i.length / 3, 0); if (t > budget) lo = e; else { hi = e; best = { r, t, e }; } }
  const parts = [], views = [], acc = []; let at = 0; const old = J.accessors, put = (d, o, target) => { const b = new Uint8Array(d.buffer, d.byteOffset, d.byteLength); views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...(target ? { target } : {}) }); parts.push(Buffer.from(b), Buffer.alloc(pad(b.length) - b.length)); at += pad(b.length); acc.push({ ...o, bufferView: views.length - 1 }); return acc.length - 1; };
  P.forEach((q, n) => {
    const I = Uint32Array.from(best.r[n]), [map, used] = M.compactMesh(I); for (const [k, u] of Object.entries(q.at)) {
      const v = k === 'NORMAL' && u.T !== Float32Array ? { ...u, T: Float32Array, norm: false, A: { ...u.A, componentType: 5126 }, d: Float32Array.from(u.d, (x) => x / (u.T === Int8Array ? 127 : 32767)) } : u;      // three numbers of two bytes do not line up
      const o = new v.T(used * v.n); for (let i = 0; i < q.count; i++) if (map[i] !== 0xffffffff) for (let c = 0; c < v.n; c++) o[map[i] * v.n + c] = v.d[i * v.n + c]; const A = { componentType: v.A.componentType, count: used, type: v.A.type, ...(v.norm ? { normalized: true } : {}) };
      if (k === 'POSITION') { A.min = [1e9, 1e9, 1e9]; A.max = [-1e9, -1e9, -1e9]; for (let i = 0; i < o.length; i++) { A.min[i % 3] = Math.min(A.min[i % 3], o[i]); A.max[i % 3] = Math.max(A.max[i % 3], o[i]); } }
      if (v.n * v.T.BYTES_PER_ELEMENT % 4) throw new Error('unpadded ' + k); q.p.attributes[k] = put(o, A, 34962);
    }
    q.p.indices = put(used > 65535 ? I : Uint16Array.from(I), { componentType: used > 65535 ? 5125 : 5123, count: I.length, type: 'SCALAR' }, 34963);
  });
  for (const s of J.skins || []) if (s.inverseBindMatrices !== undefined) { const v = view(s.inverseBindMatrices), { bufferView, byteOffset, ...A } = old[s.inverseBindMatrices]; s.inverseBindMatrices = put(v.d, A); }
  delete J.animations; J.accessors = acc; J.bufferViews = views; J.buffers = [{ byteLength: at }];
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(pad(js.length) - js.length, 32)]); const h = Buffer.alloc(20), b = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + at, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); b.writeUInt32LE(at, 0); b.write('BIN\0', 4);
  return { out: Buffer.concat([h, js, b, ...parts]), from: total, to: best.t, err: best.e };
}
if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) {
  const want = process.argv.slice(2), root = path.resolve(import.meta.dirname, '../public/models'), list = [...fs.readdirSync(root + '/cast').map((f) => 'cast/' + f), ...fs.readdirSync(root + '/maps').map((f) => 'maps/' + f), 'arena.glb', 'props.glb', 'world_props.glb'].filter((f) => f.endsWith('.glb') && (!want.length || want.some((w) => f.startsWith(w))));
  let a = 0, b = 0; for (const f of list) { const s = fs.readFileSync(path.join(root, f)), r = await lighten(s, BUDGET[f.split(/[/.]/)[0]]), to = path.join(root, 'lite', f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, r.out); a += s.length; b += r.out.length; console.log(f.padEnd(22), `${Math.round(r.from)} -> ${Math.round(r.to)} triangles, off by ${(r.err * 1000).toFixed(1)} mm at most, ${(r.out.length / 1024).toFixed(0)} kB`); }
  if (!want.length || want.includes('clay')) {      // the marks in the clay: height and dirt of the hand-worked clay, height of the plain one, half the size and worked out here instead of on the phone
    const { generateHandDetail, generateClayDetail } = await import('../src/render/clayTextures.js'), H = generateHandDetail().image, C = generateClayDetail().image, n = 256, o = new Uint8Array(n * n * 4), mean = (d, x, y, c) => (d[(y * 1024 + x * 2) * 4 + c] + d[(y * 1024 + x * 2 + 1) * 4 + c] + d[(y * 1024 + 512 + x * 2) * 4 + c] + d[(y * 1024 + 513 + x * 2) * 4 + c]) / 4;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; o[i] = mean(H.data, x, y, 0); o[i + 1] = mean(H.data, x, y, 1); o[i + 2] = mean(C.data, x, y, 0); o[i + 3] = mean(C.data, x, y, 1); }
    fs.writeFileSync(path.join(root, 'lite/clay.bin'), o); console.log('clay.bin');
  }
  if (a) console.log(`${(a / 1e6).toFixed(1)} MB -> ${(b / 1e6).toFixed(1)} MB`);
}
