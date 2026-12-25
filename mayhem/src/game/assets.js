// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { LITE, modelUrl } from '../render/lite.js';
import { oneBody, oneProp } from '../render/liteBody.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';
import { CHARACTERS } from './cast.js';
import { mixOf } from './mix.js';
import { MODES, FIGHTS } from './modeCatalog.js';
import { MINIS, MINI_KEYS } from './minis.js';
import { BOSSES } from './road.js';
import { buildMix, buildHead, partMats, PARTS } from './mixModel.js';
export { CHARACTERS };

// per-mode map sets (tools/blender/build_maps.py); the ids come from src/game/maps/*.json (Vite only: node tests load no art)
let MAP_IDS = [], ASKED = null;
/** the maps somebody can get to from a menu. The rest belongs to modes that are on no list: they come only when a check asks (everyMap) */
export const mapsInUse = () => new Set([...FIGHTS.flatMap((F) => [MODES[F.k].map, ...(MODES[F.k].maps || [])]), ...MINI_KEYS.flatMap((k) => MINIS[k].maps), ...BOSSES.map((B) => B.map), 'gran']);
const wanted = () => MAP_IDS.filter((id) => ASKED === 'all' || mapsInUse().has(id));
export const everyMap = () => { ASKED = 'all'; };
try { MAP_IDS = Object.keys(import.meta.glob('./maps/*.json')).map((p) => p.split('/').pop().replace('.json', '')); } catch { /* node */ }

const KEEP = /eye_white|pupil|iris|mouth|teeth|tongue|bleh|glass|screen|glow|hole|dark|cheek|heart|nostril/, _hsl = {};
/** every part its own gold, as light or dark as it was, so the drawing of the body survives */
function gilded(src, night) {
  const O = {}; src.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const k = m.name.replace(/^clay_/, ''); if (O[k] || KEEP.test(k)) continue;
    m.color.getHSL(_hsl); if (night) { O[k] = { color: new THREE.Color().setHSL(0.66 + 0.12 * _hsl.l, 0.62, 0.035 + 0.2 * _hsl.l * _hsl.l + 0.05 * _hsl.l), metalness: 0.35, roughness: 0.3, clearcoat: 0.8, sheen: 0 }; continue; }
    const c = new THREE.Color().setHSL(0.112 - 0.03 * (1 - _hsl.l), 0.88, 0.2 + 0.36 * Math.min(1, _hsl.l * 1.25)); O[k] = { color: c, metalness: 0.62, roughness: 0.34, clearcoat: 0.35, sheen: 0 }; } }); return O;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
/** the built game's models are packed (tools/squeeze.mjs) and zipped; in development they are as Blender wrote them */
async function fetchGLB(file) {
  const url = modelUrl(file), r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return b;
  if (typeof DecompressionStream !== 'undefined') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const { gunzipSync } = await import('three/addons/libs/fflate.module.js'); return gunzipSync(new Uint8Array(b)).buffer;
}
const bytes = new Map(), fetched = (url) => { if (!bytes.has(url)) { const p = fetchGLB(url); bytes.set(url, p); p.catch(() => bytes.delete(url)); } return bytes.get(url); };
export async function loadGLB(url) {
  if (!cache.has(url)) { const p = fetched(url).then((b) => loader.parseAsync(b, '')).then((g) => { bytes.delete(url); return g; }); cache.set(url, p); p.catch(() => cache.delete(url)); }      // a line that dropped may try again
  return cache.get(url);
}

/** the faces on the cards, one small file of finished pictures (made by mizan/facepack.mjs): 'titan:0' -> address. Without it they are drawn when they are needed */
async function loadFaces() {
  try { const r = await fetch('models/faces.bin'); if (!r.ok) return null; const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), L = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); return new Map(Object.entries(L).map(([k, [at, len]]) => [k, URL.createObjectURL(new Blob([new Uint8Array(b, 4 + n + at, len)], { type: 'image/webp' }))])); } catch { return null; }
}

export class Assets {
  /** first: the fighters the first fight needs (null: all, and every map). The rest comes behind it: see all() */
  async load(onProgress = () => {}, first = null) {
    const keys = first || Object.keys(CHARACTERS), files = ['models/arena.glb', 'models/props.glb', ...keys.map((k) => CHARACTERS[k].file)];
    let n = 0; const faces = loadFaces();
    const res = await Promise.all(files.map(async (f) => { const g = await loadGLB(f); onProgress(++n / files.length, f); return g; }));
    this.arena = res[0];
    clayify(this.arena.scene, { grass: { kind: 'ground', worldSpace: true, scale: 1.2, craters: true }, earth: { kind: 'ground', worldSpace: true, scale: 0.9, craters: true },
      mountain: { kind: 'ground', scale: 0.25, boil: false }, snow: { scale: 0.4, boil: false }, cloud: { scale: 0.35 } });
    this.props = {};
    clayify(res[1].scene);
    res[1].scene.children.forEach((o) => { o.position.set(0, 0, 0); this.props[o.name] = LITE.on ? oneProp(o) : o; });
    // world set dressing (tools/blender/build_world_props.py); optional, the worlds just go bare without it
    try { const wp = await loadGLB('models/world_props.glb'); clayify(wp.scene); wp.scene.children.slice().forEach((o) => { o.position.set(0, 0, 0); this.props[o.name] = LITE.on ? oneProp(o) : o; }); }
    catch (e) { console.warn('world props missing: ' + e.message); }
    this.chars = {};
    keys.forEach((k, i) => { this.chars[k] = res[2 + i]; });
    this.maps = {}; this.faces = await faces; if (!first) await this.all(); return this;
  }
  /** whose models are here */
  get here() { return Object.keys(this.chars); }
  /** the other fighters and the maps. calm: () => a promise for a moment when a hiccup hurts nobody. Asking a second time hurries it */
  all(calm = null) {
    if (!calm) this.hurry = true; return (this._all ||= this._rest(calm).then(() => { this.whole = true; return this; }, (e) => { this._all = null; throw e; }));
  }
  async _rest(calm) {
    const chars = Object.keys(CHARACTERS).filter((k) => !this.chars[k]), rest = [...chars.map((k) => CHARACTERS[k].file), ...wanted().map((id) => `models/maps/${id}.glb`)]; for (const f of rest) fetched(f).catch(() => {}); const ease = async () => { if (calm && !this.hurry) await calm(() => this.hurry); };
    for (const k of chars) { await fetched(CHARACTERS[k].file); await ease(); this.chars[k] = await loadGLB(CHARACTERS[k].file); }
    // per-mode maps (models/maps/<id>.glb): same clay ground; a map that is missing falls back to the main arena
    for (const id of wanted()) {
      if (this.maps[id]) continue; try {
        await fetched(`models/maps/${id}.glb`).catch(() => {}); await ease();
        const g = await loadGLB(`models/maps/${id}.glb`);
        const w = worldOf(id), tint = (c) => (c != null ? { color: c } : {});   // the map's world recolours its clay
        clayify(g.scene, { grass: { kind: 'ground', worldSpace: true, scale: 1.2, craters: true, ...tint(w.grass) }, earth: { kind: 'ground', worldSpace: true, scale: 0.9, craters: true, ...tint(w.earth) } });
        this.maps[id] = g;
      } catch (e) { console.warn('map ' + id + ' missing: ' + e.message); }
    }
  }
  /** what a palette of his does to his materials: { "titan_trunks": { color }, … } */
  _paint(key, palette = {}) {
    const O = {}; if (palette.gold) return Object.assign(O, (this.gilt ||= {})[key] ||= gilded(this.chars[key].scene)); if (palette.night) return Object.assign(O, (this.dark ||= {})[key] ||= gilded(this.chars[key].scene, true));
    for (const [k, v] of Object.entries(palette)) O[k === 'tint' ? '*' : `${CHARACTERS[key].mat || key}_${k}`] = { color: v }; return O;      // tint: every material
  }
  /** Clone a character with its own clay materials (so palette swaps don't leak). A `mix:` key is somebody made of parts (mix.js). */
  character(key, palette = {}) {
    const M = mixOf(key), root = SkeletonUtils.clone(M ? this._mix(key, M) : this.chars[key].scene);
    let S = null; root.traverse((o) => { if (!o.isSkinnedMesh) return; if (S) o.bind(S, o.bindMatrix); else S = o.skeleton; });      // one skeleton for all of his meshes, not one each
    const fx = makeClayFxUniforms();   // per character: dents + squash (game/clayDamage.js)
    if (LITE.on) { const own = M && Object.fromEntries(PARTS.map((p, i) => ['part_' + p, this._paint(M[p], CHARACTERS[M[p]].palettes[M.p[i]])])), one = M ? null : this._paint(key, palette); oneBody(root, (o) => one || own[o.parent.name] || {}, fx, key + (M ? '' : JSON.stringify(palette))); }      // (liteBody.js: all of him in one piece)
    else if (M) PARTS.forEach((p, i) => clayify(root.getObjectByName('part_' + p), this._paint(M[p], CHARACTERS[M[p]].palettes[M.p[i]]), { fx })); else clayify(root, this._paint(key, palette), { fx });
    root.userData.clayFx = fx;
    root.getObjectByName('tongue')?.scale.setScalar(1e-3);   // rolled up until a face sticks it out (animator.js)
    return root;
  }
  /** the colours a part of his comes in: [{ pal, css, same }]. Colours that change nothing on this part are left out */
  swatches(key, part, pals) {
    const mats = partMats(this.chars, key, part), P = pals.map((p) => [p, this._paint(key, CHARACTERS[key].palettes[p])]), col = (O, m) => new THREE.Color(O[m[0]]?.color ?? m[2]).getHexString(); const lead = mats.find((m) => P.some(([p, O]) => p < 4 && col(O, m) !== col(P[0][1], m))) || mats[0], out = [], seen = new Map();
    for (const [pal, O] of P) { const id = mats.map((m) => col(O, m)).join(); const s = seen.get(id); if (s) { s.same.push(pal); continue; } const e = { pal, css: '#' + col(O, lead), same: [pal] }; seen.set(id, e); out.push(e); } return out;
  }
  /** his head alone (heads.js), in his colours. userData: top, low, r = its size over and round the neck */
  head(key, palette = {}) {
    const M = mixOf(key), k = M ? M.h : key, o = buildHead(this.chars, k), d = o.userData, pal = M ? CHARACTERS[k].palettes[M.p[0]] : palette, fx = makeClayFxUniforms(); if (LITE.on) { const paint = this._paint(k, pal); oneBody(o, () => paint, fx, 'head:' + k + JSON.stringify(pal)); } else clayify(o, this._paint(k, pal), { fx }); o.userData = d; o.getObjectByName('tongue')?.scale.setScalar(1e-3); return o;
  }
  /** the assembled body of a mix, kept for the last few that were looked at */
  _mix(key, M) {
    const C = (this.mixes ||= new Map()), k = PARTS.map((p) => M[p]).join('.'); let s = C.get(k); if (s) { C.delete(k); C.set(k, s); return s; }
    s = buildMix(this.chars, M); C.set(k, s); if (C.size > 24) { const [old] = C.keys(); C.delete(old); } return s;
  }
  prop(name) {
    const p = this.props[name];
    if (!p) throw new Error('missing prop ' + name);
    return p.clone();
  }
}
