// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';

// The cast: five KayKit characters (Kay Lousberg, CC0; see docs/ASSET_LICENSES.md), put on our shared skeleton
// and rounded into clay by tools/blender/import_kaykit.py, then driven by the Ballistica-ported movement, punch,
// grab/throw and knockout code. Their colours come from the KayKit palette texture; a palette `tint` multiplies it.
// per-mode map sets (tools/blender/build_maps.py); the ids come from src/game/maps/*.json (Vite only: node tests load no art)
let MAP_IDS = [];
try { MAP_IDS = Object.keys(import.meta.glob('./maps/*.json')).map((p) => p.split('/').pop().replace('.json', '')); } catch { /* node */ }

export const CHARACTERS = {
  titan: { name: 'BOULDER', file: 'models/cast/kk_caveman.glb', tagline: 'Caveman. Invented the punch. Still testing it.', speed: 0.94, power: 1.25, mass: 1.25, scale: 1.0,
    palettes: [{}, { tint: 0xaec6ff }, { tint: 0xb8f0b0 }, { tint: 0xffd49a }] },
  relampago: { name: 'KAGE', file: 'models/cast/kk_ninja.glb', tagline: 'Ninja. You hear him after he hits you.', speed: 1.1, power: 0.9, mass: 0.85, scale: 1.0,
    palettes: [{}, { tint: 0xaec6ff }, { tint: 0xb8f0b0 }, { tint: 0xffd49a }] },
  doble: { name: 'MAXIMO', file: 'models/cast/kk_superhero.glb', tagline: 'Superhero. Saves the day, ruins your face.', speed: 1.04, power: 0.95, mass: 0.9, scale: 1.0,
    palettes: [{}, { tint: 0xaec6ff }, { tint: 0xb8f0b0 }, { tint: 0xffd49a }] },
  sonrisa: { name: 'GIGGLES', file: 'models/cast/kk_clown.glb', tagline: 'Clown. The pie is the least of your worries.', speed: 1.0, power: 1.0, mass: 1.0, scale: 1.0,
    palettes: [{}, { tint: 0xaec6ff }, { tint: 0xb8f0b0 }, { tint: 0xffd49a }] },
  casco: { name: 'BOLT-9', file: 'models/cast/kk_robot.glb', tagline: 'Robot. Mercy module not installed.', speed: 1.07, power: 1.05, mass: 1.05, scale: 1.0,
    palettes: [{}, { tint: 0xaec6ff }, { tint: 0xb8f0b0 }, { tint: 0xffd49a }] },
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
    for (const [k, v] of Object.entries(palette)) overrides[k === 'tint' ? '*' : `${pre}_${k}`] = { color: v };   // tint: every material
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
