// Makes the models small for the download. The .glb files in public/ stay as Blender wrote them; the built game gets a copy
// packed with KHR_meshopt_compression (meshoptimizer, MIT). Nothing changes type: what comes out of the loader has the same
// attributes as before, rounded to less than half a millimetre, so the code that cuts and joins bodies sees the same models.
//   node tools/squeeze.mjs dist/models      packs a folder in place
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import os from 'os'; import crypto from 'crypto'; import { lighten } from './lite.mjs'; import { MeshoptEncoder as E } from 'meshoptimizer/encoder';
const COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, GRID = 0.0005;
const pad = (n) => (n + 3) & ~3;

export async function squeeze(buf) {
  if (buf[0] === 0x1f) return buf; await E.ready; const jl = buf.readUInt32LE(12), J = JSON.parse(buf.toString('utf8', 20, 20 + jl)), bin = buf.subarray(28 + jl, 28 + jl + buf.readUInt32LE(20 + jl));
  
  const view = (a) => { const A = J.accessors[a], V = J.bufferViews[A.bufferView], n = COMPS[A.type], T = TYPES[A.componentType], row = n * T.BYTES_PER_ELEMENT, st = V.byteStride || row, at = (V.byteOffset || 0) + (A.byteOffset || 0), out = new Uint8Array(A.count * row); for (let i = 0; i < A.count; i++) out.set(bin.subarray(at + i * st, at + i * st + row), i * row); return { A, n, T, row, d: new T(out.buffer) }; };
  const uses = new Map(), D = new Map(), get = (a) => { if (!D.has(a)) D.set(a, view(a)); return D.get(a); }, prims = J.meshes.flatMap((m) => m.primitives), vertsOf = (p) => [...Object.values(p.attributes), ...(p.targets || []).flatMap((t) => Object.values(t))];
  for (const p of prims) for (const a of [...new Set(vertsOf(p)), p.indices]) uses.set(a, (uses.get(a) || 0) + 1);
  const role = new Map(); for (const p of prims) { for (const [k, a] of Object.entries(p.attributes)) role.set(a, k); for (const t of p.targets || []) for (const [k, a] of Object.entries(t)) role.set(a, k); role.set(p.indices, 'INDEX'); }
  // neighbours next to each other: that is most of the saving. Left alone where two pieces share their points
  for (const p of prims) {
    const V = [...new Set(vertsOf(p))], I = get(p.indices); if (uses.get(p.indices) > 1 || V.some((a) => uses.get(a) > 1)) continue; const idx = Uint32Array.from(I.d), count = get(V[0]).A.count, [map, used] = E.reorderMesh(idx, true, true);
    if (used !== count) continue; I.d = I.T.from(idx); for (const a of V) { const v = get(a), s = v.d, o = new v.T(s.length); for (let i = 0; i < count; i++) for (let k = 0; k < v.n; k++) o[map[i] * v.n + k] = s[i * v.n + k]; v.d = o; }
  }
  const parts = [], views = []; let at = 0; const put = (bytes) => { const o = at; parts.push(Buffer.from(bytes), Buffer.alloc(pad(bytes.length) - bytes.length)); at += pad(bytes.length); return o; }; let raw = 0;
  J.accessors.forEach((A, a) => {
    if (A.sparse || A.bufferView === undefined) throw new Error('an accessor this tool does not know'); const v = get(a), R = role.get(a), n = A.count; let stride = v.row, bytes, mode = 'ATTRIBUTES', filter;
    if (R === 'INDEX') { mode = 'TRIANGLES'; bytes = E.encodeGltfBuffer(new Uint8Array(v.d.buffer), n, stride, mode, 1); }
    else if (!R) bytes = null;                                                       // the bones' rest poses: exact, and tiny
    else {
      let src;
      if (v.T === Float32Array) { let r = 0; for (const x of v.d) r = Math.max(r, Math.abs(x)); const bits = R === 'POSITION' ? Math.max(8, Math.min(20, Math.ceil(Math.log2(Math.max(r, 1e-6) / GRID)) + 1)) : 10; src = E.encodeFilterExp(v.d, n, stride, bits, 'SharedComponent'); filter = 'EXPONENTIAL'; }
      else { const d = v.d; if (v.T === Uint16Array && R.startsWith('COLOR')) for (let i = 0; i < d.length; i++) d[i] = Math.round(d[i] / 257) * 257; if (v.T === Int16Array && R === 'NORMAL') for (let i = 0; i < d.length; i++) d[i] = Math.max(-32767, Math.min(32767, Math.round(d[i] / 64) * 64));
        stride = pad(v.row); src = new Uint8Array(n * stride); const b = new Uint8Array(d.buffer); for (let i = 0; i < n; i++) src.set(b.subarray(i * v.row, (i + 1) * v.row), i * stride); }
      bytes = E.encodeGltfBuffer(src, n, stride, mode, 1);
    }
    const V = J.bufferViews[A.bufferView]; A.bufferView = views.length; delete A.byteOffset;
    if (!bytes) { const b = new Uint8Array(v.d.buffer); views.push({ buffer: 0, byteOffset: put(b), byteLength: b.length }); return; }
    const o = put(bytes); views.push({ buffer: 1, byteOffset: raw, byteLength: n * stride, ...(mode === 'ATTRIBUTES' ? { byteStride: stride } : {}), ...(V.target ? { target: V.target } : {}), extensions: { KHR_meshopt_compression: { buffer: 0, byteOffset: o, byteLength: bytes.length, byteStride: stride, count: n, mode, ...(filter ? { filter } : {}) } } }); raw += pad(n * stride);
  });
  J.bufferViews = views; J.buffers = [{ byteLength: at }, { byteLength: raw, extensions: { KHR_meshopt_compression: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) J[k] = [...new Set([...(J[k] || []), 'KHR_meshopt_compression'])];
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(pad(js.length) - js.length, 32)]); const h = Buffer.alloc(20), b = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + at, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); b.writeUInt32LE(at, 0); b.write('BIN\0', 4);
  return zlib.gzipSync(Buffer.concat([h, js, b, ...parts]), { level: 9 });      // the site sends .glb as it is, so the file is zipped itself (assets.js opens it)
}
/** how many of its triangles a model of the full picture keeps: what is left out moves the surface by 1 to 2 cm on an island and by 1 or 2 mm on a body, the shading stays (docs/specs/2026-12-25-two-and-a-belt-design.md). The light ones (lite/) are thin already */
const KEEP = { arena: 0.42, props: 0.3, world_props: 0.4, cast: 0.38, maps: 0.42 };
/** f: the file's name inside models/. Thinned, packed and zipped; done once a model, kept in the machine's temporary folder */
export async function packed(f, buf) {
  const k = f.startsWith('lite/') ? 0 : KEEP[f.split(/[/.]/)[0]] || 0, name = crypto.createHash('sha256').update(fs.readFileSync(import.meta.filename)).update(fs.readFileSync(path.join(import.meta.dirname, 'lite.mjs'))).update(f).update(buf).digest('hex').slice(0, 24), at = path.join(os.tmpdir(), 'mayhem-models', name);
  if (fs.existsSync(at)) return fs.readFileSync(at); const o = await squeeze(k && buf[0] !== 0x1f ? (await lighten(buf, k, true)).out : buf); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at + '.' + process.pid, o); fs.renameSync(at + '.' + process.pid, at); return o;
}
/** old models nobody loads any more stay behind */
export const OLD = /^models\/(proto\/|titan\.glb|relampago\.glb)/;
export async function squeezeDir(dir) { let a = 0, b = 0, n = 0; for (const f of fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.glb')).sort()) { const p = path.join(dir, f); if (OLD.test('models/' + f)) { fs.rmSync(p); continue; } const s = fs.readFileSync(p), o = await packed(f, s); fs.writeFileSync(p, o); a += s.length; b += o.length; n++; } return `${n} models: ${(a / 1e6).toFixed(1)} MB -> ${(b / 1e6).toFixed(1)} MB`; }
if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) console.log(await squeezeDir(process.argv[2]));
