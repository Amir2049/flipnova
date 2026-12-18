// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';

// The cast: toy clay wrestlers built by tools/blender/build_cast_proto.py (… rig), all on the one shared
// skeleton that the Ballistica-ported movement, punch, grab/throw and knockout code drives.
// `mat` = material prefix in the glb (clay_<mat>_<part>), used by palette swaps.
// per-mode map sets (tools/blender/build_maps.py); the ids come from src/game/maps/*.json (Vite only: node tests load no art)
let MAP_IDS = [];
try { MAP_IDS = Object.keys(import.meta.glob('./maps/*.json')).map((p) => p.split('/').pop().replace('.json', '')); } catch { /* node */ }

export const CHARACTERS = {
  titan: { name: 'TITAN', file: 'models/cast/titan.glb', mat: 'tit', tagline: 'Walrus moustache. Immovable.', speed: 0.94, power: 1.25, mass: 1.25, scale: 1.0,
    palettes: [{}, { trunks: 0x2a5bd0, band: 0xd8d8e0 }, { trunks: 0x2d8a3e, boot: 0x5a3320 }, { trunks: 0x1d1d22, band: 0xe24a3c }] },
  relampago: { name: 'EL RELÁMPAGO', file: 'models/cast/relampago.glb', mat: 'rel', tagline: 'Masked high-flyer. All speed, all style.', speed: 1.1, power: 0.9, mass: 0.85, scale: 0.97,
    palettes: [{}, { mask: 0xd23a3a, pants: 0xd23a3a }, { mask: 0x2a2a30, pants: 0x2a2a30, bolt: 0xe8b830 }, { mask: 0xf0e8d8, pants: 0x7a3fb0 }] },
  doble: { name: 'DOBLE', file: 'models/cast/doble.glb', mat: 'dob', tagline: 'Two faces. Never where you think.', speed: 1.04, power: 0.95, mass: 0.9, scale: 0.97,
    palettes: [{}, { tunic: 0xc23a3a, cape: 0xc23a3a }, { tunic: 0x2f6fd0, cape: 0x2f6fd0, lining: 0xf2c14e }, { tunic: 0x2a2a30, cape: 0x2a2a30, lining: 0xe24a3c }] },
  sonrisa: { name: 'SONRISA', file: 'models/cast/sonrisa.glb', mat: 'son', tagline: 'The mascot who jumped the rail.', raised: 'L', speed: 1.0, power: 1.0, mass: 1.0, scale: 0.97,
    palettes: [{}, { jersey: 0x2a5bd0, shorts: 0xefe6d2 }, { jersey: 0x2d8a3e, foam: 0xe8b830 }, { jersey: 0x1d1d22, foam: 0xe24a3c }] },
  casco: { name: 'CASCO', file: 'models/cast/casco.glb', mat: 'cas', tagline: 'Never takes the helmet off.', speed: 1.07, power: 1.05, mass: 1.05, scale: 0.97,
    palettes: [{}, { stripe: 0x2fb6c0, glove: 0x2fb6c0, trim: 0x2fb6c0 }, { stripe: 0xe8b830, glove: 0xe8b830, trim: 0xe8b830, leather: 0x3a2a5a }, { helmet: 0x2a2a30, pad: 0x2a2a30, shoulder: 0x2a2a30, stripe: 0xe24a3c, glove: 0xe24a3c, trim: 0xe24a3c }] },
};

const loader = new GLTFLoader();
const cache = new Map();
export async function loadGLB(url) {
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url));
  return cache.get(url);
}

export class Assets {
  async load(onProgress = () => {}) {
    const files = ['models/arena.glb', 'models/props.glb', ...Object.values(CHARACTERS).map((c) => c.file)];
    let n = 0;
    const res = await Promise.all(files.map(async (f) => { const g = await loadGLB(f); onProgress(++n / files.length, f); return g; }));
    this.arena = res[0];
    clayify(this.arena.scene, { grass: { kind: 'ground', worldSpace: true, scale: 1.2, craters: true }, earth: { kind: 'ground', worldSpace: true, scale: 0.9, craters: true },
      mountain: { kind: 'ground', scale: 0.25, boil: false }, snow: { scale: 0.4, boil: false }, cloud: { scale: 0.35 } });
    this.props = {};
    clayify(res[1].scene);
    res[1].scene.children.forEach((o) => { o.position.set(0, 0, 0); this.props[o.name] = o; });
    // world set dressing (tools/blender/build_world_props.py); optional, the worlds just go bare without it
    try { const wp = await loadGLB('models/world_props.glb'); clayify(wp.scene); wp.scene.children.slice().forEach((o) => { o.position.set(0, 0, 0); this.props[o.name] = o; }); }
    catch (e) { console.warn('world props missing: ' + e.message); }
    this.chars = {};
    Object.keys(CHARACTERS).forEach((k, i) => { this.chars[k] = res[2 + i]; });
    // per-mode maps (models/maps/<id>.glb): same clay ground; a map that is missing falls back to the main arena
    this.maps = {};
    await Promise.all(MAP_IDS.map(async (id) => {
      try {
        const g = await loadGLB(`models/maps/${id}.glb`);
        const w = worldOf(id), tint = (c) => (c != null ? { color: c } : {});   // the map's world recolours its clay
        clayify(g.scene, { grass: { kind: 'ground', worldSpace: true, scale: 1.2, craters: true, ...tint(w.grass) }, earth: { kind: 'ground', worldSpace: true, scale: 0.9, craters: true, ...tint(w.earth) } });
        this.maps[id] = g;
      } catch (e) { console.warn('map ' + id + ' missing: ' + e.message); }
    }));
    return this;
  }
  /** Clone a character with its own clay materials (so palette swaps don't leak). */
  character(key, palette = {}) {
    const src = this.chars[key].scene;
    const root = SkeletonUtils.clone(src);
    const overrides = {};
    const pre = CHARACTERS[key].mat || key;
    for (const [k, v] of Object.entries(palette)) overrides[`${pre}_${k}`] = { color: v };
    const fx = makeClayFxUniforms();   // per character: dents + squash (game/clayDamage.js)
    clayify(root, overrides, { fx });
    root.userData.clayFx = fx;
    return root;
  }
  prop(name) {
    const p = this.props[name];
    if (!p) throw new Error('missing prop ' + name);
    return p.clone();
  }
}
