// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';

// The cast: eight clay fighters, one clay but eight different bodies, all sculpted by script
// (tools/blender/build_cast_clay.py) and driven by the Ballistica-ported movement, punch, grab/throw and knockout
// code. Palette keys are the model's part names (material `<key>_<part>`); `tint` would multiply every material.
// per-mode map sets (tools/blender/build_maps.py); the ids come from src/game/maps/*.json (Vite only: node tests load no art)
let MAP_IDS = [];
try { MAP_IDS = Object.keys(import.meta.glob('./maps/*.json')).map((p) => p.split('/').pop().replace('.json', '')); } catch { /* node */ }

export const CHARACTERS = {
  titan: { name: 'TITAN', file: 'models/cast/titan.glb', tagline: 'Walrus moustache. Immovable.', speed: 0.94, power: 1.25, mass: 1.25, girth: 1.25, scale: 1.0,
    palettes: [{}, { trunks: 0x2a5bd0, band: 0xe8c440 }, { trunks: 0xb8322c, band: 0xeee6d4 }, { trunks: 0x26262c, band: 0x8a4fc0 }] },
  relampago: { name: 'RAYO', file: 'models/cast/relampago.glb', tagline: 'Big head. Bigger ego. Lands on faces.', speed: 1.1, power: 0.9, mass: 0.85, scale: 1.0,
    palettes: [{}, { mask: 0xc8322e, tights: 0xc8322e, glove: 0x2f5fb8 }, { mask: 0x2a2a32, tights: 0x2a2a32 }, { mask: 0x2f8a58, tights: 0x2f8a58 }] },
  cacto: { name: 'CACTO', file: 'models/cast/cacto.glb', tagline: 'Free hugs. Bring tweezers.', speed: 1.0, power: 1.0, mass: 1.0, scale: 1.0,
    palettes: [{}, { skin: 0x3f8f96, petal: 0xf0b030, boot: 0x2f5fb8 }, { skin: 0x8aa63a, petal: 0xe8e4f4, boot: 0x2a2a32 }, { skin: 0x8a5fa8, petal: 0xf6d050, boot: 0x2f8a58 }] },
  yeti: { name: 'YETI', file: 'models/cast/yeti.glb', tagline: 'One eye on you. It is the only one.', speed: 0.96, power: 1.15, mass: 1.2, girth: 1.2, scale: 1.0,
    palettes: [{}, { fur: 0xb86a3a, skin: 0xe0b080 }, { fur: 0x9a78c8, skin: 0xf0a8b8 }, { fur: 0x4a4e58, skin: 0x8ab84a }] },
  robot: { name: 'TORNILLO', file: 'models/cast/robot.glb', tagline: 'Warranty void. So are you.', speed: 1.02, power: 1.1, mass: 1.1, scale: 1.0,
    palettes: [{}, { shell: 0x3f8fa8, glow: 0xffd060 }, { shell: 0xc8423a, glow: 0x9ae8ff }, { shell: 0x6a9a48, glow: 0xff9ac0 }] },
  doble: { name: 'PUNKY', file: 'models/cast/doble.glb', tagline: 'Never takes off the shades. Never.', speed: 1.04, power: 0.95, mass: 0.9, scale: 1.0,
    palettes: [{}, { hair: 0xe0457b, pants: 0x3a5a9a, lace: 0xe0457b }, { hair: 0xf0b030, pants: 0x3a7a4a, lace: 0xf0b030 }, { hair: 0x48a8e0, pants: 0x5a3a86, lace: 0x48a8e0 }] },
  sonrisa: { name: 'BJORN', file: 'models/cast/sonrisa.glb', tagline: 'Viking. The braids are load-bearing.', speed: 1.0, power: 1.0, mass: 1.0, scale: 1.0,
    palettes: [{}, { hair: 0xe0b850, trousers: 0x8a3a34 }, { hair: 0x3a2a24, trousers: 0x3f6f4a }, { hair: 0xd8d4cc, trousers: 0x5a4482 }] },
  casco: { name: 'ROSA', file: 'models/cast/casco.glb', tagline: 'Hair by Tuesday. Knockouts all week.', speed: 1.07, power: 1.05, mass: 1.05, scale: 1.0,
    palettes: [{}, { suit: 0x2f8fc8, scarf: 0x2f8fc8, lace: 0x2f8fc8 }, { suit: 0x4a9a4a, scarf: 0x4a9a4a, lace: 0x4a9a4a }, { suit: 0x7a48b8, scarf: 0x7a48b8, lace: 0x7a48b8 }] },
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
