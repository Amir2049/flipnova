// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';

// The cast: five sports champions modelled by tools/blender/build_cast_sport.py (… rig), all on the one shared
// skeleton that the Ballistica-ported movement, punch, grab/throw and knockout code drives.
// `mat` = material prefix in the glb (clay_<mat>_<part>), used by palette swaps.
// per-mode map sets (tools/blender/build_maps.py); the ids come from src/game/maps/*.json (Vite only: node tests load no art)
let MAP_IDS = [];
try { MAP_IDS = Object.keys(import.meta.glob('./maps/*.json')).map((p) => p.split('/').pop().replace('.json', '')); } catch { /* node */ }

export const CHARACTERS = {
  titan: { name: 'YAMA', file: 'models/cast/titan.glb', mat: 'tit', tagline: 'Sumo. He does not move. You do.', speed: 0.94, power: 1.25, mass: 1.25, scale: 1.0,
    palettes: [{}, { mawashi: 0x2a5bd0, fringe: 0xf2eee6 }, { mawashi: 0x2d8a3e, fringe: 0xe8b830 }, { mawashi: 0x2a2a30, fringe: 0xe24a3c }] },
  relampago: { name: 'DUQUE', file: 'models/cast/relampago.glb', mat: 'rel', tagline: 'Boxer. Fast hands, faster mouth.', speed: 1.1, power: 0.9, mass: 0.85, scale: 1.0,
    palettes: [{}, { gloves: 0x2a5bd0, trunks: 0x2a5bd0 }, { gloves: 0x2d8a3e, trunks: 0x2d8a3e, trim: 0xe8b830 }, { gloves: 0x2a2a30, trunks: 0x2a2a30, trim: 0xe24a3c }] },
  doble: { name: 'SENSEI', file: 'models/cast/doble.glb', mat: 'dob', tagline: 'Karate master. Older than you, faster than you.', speed: 1.04, power: 0.95, mass: 0.9, scale: 1.0,
    palettes: [{}, { band: 0x2a5bd0 }, { band: 0x2d8a3e, belt: 0x7a4a2a }, { band: 0xe8b830, gi: 0x2a2a30, belt: 0xd8392c }] },
  sonrisa: { name: 'TEX', file: 'models/cast/sonrisa.glb', mat: 'son', tagline: 'Rodeo cowboy. Ropes in anyone.', raised: 'L', speed: 1.0, power: 1.0, mass: 1.0, scale: 1.0,
    palettes: [{}, { shirt: 0x2a5bd0, bandana: 0xd8392c }, { shirt: 0x2d8a3e, hat: 0x3a2a20 }, { shirt: 0x2a2a30, hat: 0xe8dcc0, bandana: 0xe24a3c }] },
  casco: { name: 'BLOQUE', file: 'models/cast/casco.glb', mat: 'cas', tagline: 'Hockey enforcer. Checks first, asks never.', speed: 1.07, power: 1.05, mass: 1.05, scale: 1.0,
    palettes: [{}, { jersey: 0x2a5bd0, helmet: 0xf2eee6 }, { jersey: 0x2d8a3e }, { jersey: 0xd8392c, helmet: 0xf2eee6 }] },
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
