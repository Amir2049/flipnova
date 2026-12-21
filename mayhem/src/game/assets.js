// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';

// The cast: toy clay brawlers built by tools/blender/build_cast_toy.py (… rig), all on the one shared
// skeleton that the Ballistica-ported movement, punch, grab/throw and knockout code drives.
// `mat` = material prefix in the glb (clay_<mat>_<part>), used by palette swaps.
// per-mode map sets (tools/blender/build_maps.py); the ids come from src/game/maps/*.json (Vite only: node tests load no art)
let MAP_IDS = [];
try { MAP_IDS = Object.keys(import.meta.glob('./maps/*.json')).map((p) => p.split('/').pop().replace('.json', '')); } catch { /* node */ }

export const CHARACTERS = {
  titan: { name: 'BRUNO', file: 'models/cast/titan.glb', mat: 'tit', tagline: 'Lumberjack. The beard takes the hits.', speed: 0.94, power: 1.25, mass: 1.25, scale: 1.0,
    palettes: [{}, { shirt: 0x2a5bd0, beanie: 0xd8392c }, { shirt: 0x2d8a3e, beanie: 0xe8b830 }, { shirt: 0x2a2a30, beanie: 0xe24a3c, beard: 0x3a2a20 }] },
  relampago: { name: 'COCO', file: 'models/cast/relampago.glb', mat: 'rel', tagline: 'Lifeguard. First in the water, first in the fight.', speed: 1.1, power: 0.9, mass: 0.85, scale: 1.0,
    palettes: [{}, { shorts: 0x2a5bd0, visor: 0x2a5bd0, ring: 0xe8b830 }, { shorts: 0x2d8a3e, visor: 0x2d8a3e, ring: 0xf06aa0 }, { shorts: 0x2a2a30, visor: 0x2a2a30, ring: 0xe24a3c }] },
  doble: { name: 'DOÑA PEPA', file: 'models/cast/doble.glb', mat: 'dob', tagline: 'Grandma. Curlers in. Gloves off.', speed: 1.04, power: 0.95, mass: 0.9, scale: 1.0,
    palettes: [{}, { robe: 0x5a8ad8 }, { robe: 0x6ab06a, curler: 0xe8b830 }, { robe: 0x2a2a30, curler: 0xe24a3c }] },
  sonrisa: { name: 'DJ BAJO', file: 'models/cast/sonrisa.glb', mat: 'son', tagline: 'Hype man. Mic up, volume up.', raised: 'L', speed: 1.0, power: 1.0, mass: 1.0, scale: 1.0,
    palettes: [{}, { suit: 0x2a5bd0, phones: 0xe8b830 }, { suit: 0x2d8a3e, phones: 0xf2eee6 }, { suit: 0x2a2a30, phones: 0xe24a3c }] },
  casco: { name: 'CHISPA', file: 'models/cast/casco.glb', mat: 'cas', tagline: 'Firefighter. Always rushing in.', speed: 1.07, power: 1.05, mass: 1.05, scale: 1.0,
    palettes: [{}, { helmet: 0xd8392c, badge: 0xf2c230 }, { helmet: 0xf2eee6, coat: 0x2a2a30 }, { helmet: 0x2a2a30, coat: 0x7a2a2a, badge: 0xe8b830 }] },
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
