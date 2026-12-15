// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { makeClayFxUniforms } from './clayDamage.js';

export const CHARACTERS = {
  titan: { name: 'TITAN', file: 'models/titan.glb', tagline: 'Colossal upper body. Questionable legs.', speed: 0.94, power: 1.25, mass: 1.25, scale: 1.0,
    palettes: [{}, { trunks: 0x2a5bd0, belt: 0xd8d8e0 }, { trunks: 0x2d8a3e, boot: 0x5a3320 }, { trunks: 0x1d1d22, belt: 0xe24a3c }] },
  relampago: { name: 'EL RELÁMPAGO', file: 'models/relampago.glb', tagline: 'Masked high-flyer. All speed, all style.', speed: 1.1, power: 0.9, mass: 0.85, scale: 0.97,
    palettes: [{}, { mask: 0xd23a3a, pants: 0xd23a3a, trim: 0xf2f2f2 }, { mask: 0x2a2a30, pants: 0x2a2a30, trim: 0xe8b830 }, { mask: 0xf0e8d8, pants: 0x7a3fb0, trim: 0x2fb6c0 }] },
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
    this.chars = {};
    Object.keys(CHARACTERS).forEach((k, i) => { this.chars[k] = res[2 + i]; });
    return this;
  }
  /** Clone a character with its own clay materials (so palette swaps don't leak). */
  character(key, palette = {}) {
    const src = this.chars[key].scene;
    const root = SkeletonUtils.clone(src);
    const overrides = {};
    for (const [k, v] of Object.entries(palette)) overrides[`${key}_${k}`] = { color: v };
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
