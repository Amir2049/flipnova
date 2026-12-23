// Asset loading: GLBs -> clay materials; prototypes for instancing; character clones keep skeletons.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clayify } from '../render/clayMaterial.js';
import { worldOf } from './worlds.js';
import { makeClayFxUniforms } from './clayDamage.js';

// The cast: thirteen clay fighters, one clay but thirteen different creatures, all sculpted by script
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
  hueso: { name: 'HUESO', file: 'models/cast/hueso.glb', tagline: 'Dead. Dressed for the party.', speed: 1.1, power: 0.9, mass: 0.85, scale: 1.0,
    palettes: [{}, { hat: 0xb8322c, band: 0x2a2a32, bow: 0x2a2a32, boot: 0x2a2a32 }, { hat: 0x6a4a9c, band: 0xe0508a, bow: 0xe0508a, boot: 0x4a3060 }, { hat: 0x3f7a3a, band: 0xe07a22, bow: 0xe07a22, boot: 0x5a3826 }] },
  croco: { name: 'CROCO', file: 'models/cast/croco.glb', tagline: 'Smiles with all of them.', speed: 0.98, power: 1.15, mass: 1.15, girth: 1.1, scale: 1.0,
    palettes: [{}, { skin: 0x3f8f96, ridge: 0x235a62, trunks: 0xe0b03a, scarf: 0xc8323c }, { skin: 0xc08a3a, ridge: 0x7a5220, trunks: 0x2f5fb8, scarf: 0x2f8a58 }, { skin: 0xb04a6a, ridge: 0x702a42, trunks: 0x2a2a32, scarf: 0xf0e6d0 }] },
  gallo: { name: 'GALLO', file: 'models/cast/gallo.glb', tagline: 'Up at five. Angry by six.', speed: 1.12, power: 0.95, mass: 0.9, scale: 1.0,
    palettes: [{}, { body: 0xa8482a, hackle: 0xe6b03c, tail: 0x2a4a3a }, { body: 0x3a3a44, hackle: 0xc8c4b8, tail: 0x8a2a3a }, { body: 0x5f8fb8, hackle: 0xf0e6d0, tail: 0x2a3a6a }] },
  hongo: { name: 'HONGO', file: 'models/cast/hongo.glb', tagline: 'Wizard. Do not lick.', speed: 0.98, power: 1.0, mass: 0.95, scale: 1.0,
    palettes: [{}, { cap: 0x8a4fc0, robe: 0x2f7a5a }, { cap: 0xe0a030, robe: 0x8a2f3a }, { cap: 0x2f7fb8, robe: 0x4a4e58 }] },
  pulpo: { name: 'PULPO', file: 'models/cast/pulpo.glb', tagline: 'Captain. The ship was not his.', speed: 1.0, power: 1.05, mass: 1.05, scale: 1.0,
    palettes: [{}, { skin: 0x8a5fb8, spot: 0x5a3a8a, coat: 0xa8322c, hat: 0x2a2a32 }, { skin: 0x3fa08a, spot: 0x226a5c, coat: 0x4a3a2c, hat: 0x3a2a20 }, { skin: 0xe0a040, spot: 0xa86a20, coat: 0x2f5a3a, hat: 0x1f3a28 }] },
  buzo: { name: 'BUZO', file: 'models/cast/buzo.glb', tagline: 'Lead boots. Brass opinions.', speed: 0.94, power: 1.15, mass: 1.25, girth: 1.15, scale: 1.0,
    palettes: [{}, { suit: 0x4a7a9a, rubber: 0x22384a, hose: 0x22384a }, { suit: 0x8a9a5a, brass: 0x9a9fa4 }, { suit: 0xb8503a, rubber: 0x2a2a32, hose: 0x2a2a32, brass: 0xb87a4a }] },
  faraon: { name: 'FARAON', file: 'models/cast/faraon.glb', tagline: 'Slept 4,000 years. Woke up like this.', speed: 1.04, power: 1.0, mass: 0.95, scale: 1.0,
    palettes: [{}, { blue: 0xa8322c }, { blue: 0x2f7a5a, turq: 0xc23a30 }, { blue: 0x2a2a32, turq: 0x7a48b8 }] },
  calabaza: { name: 'CALABAZA', file: 'models/cast/calabaza.glb', tagline: 'The crows filed a complaint.', speed: 1.06, power: 0.95, mass: 0.9, scale: 1.0,
    palettes: [{}, { skin: 0xe8dcc0, shirt: 0x4a3a6a, glow: 0x9aff70 }, { skin: 0x7a9a48, shirt: 0xb8702a }, { skin: 0xd8502a, shirt: 0x3a5a4a, denim: 0x5a4030 }] },
};

// the fifth colour of everyone, for three stars in the album: the same clay beaten out of gold. Face and deep holes stay
const GOLD = { gold: true }, KEEP = /eye_white|pupil|iris|mouth|teeth|tongue|bleh|glass|screen|glow|hole|dark|cheek|heart|nostril/, _hsl = {};
// the sixth: midnight clay, for a gold medal against him on the Giant Road (roadBook.js)
const NIGHT = { night: true };
for (const c of Object.values(CHARACTERS)) c.palettes.push(GOLD, NIGHT);
/** every part its own gold, as light or dark as it was, so the drawing of the body survives */
function gilded(src, night) {
  const O = {}; src.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const k = m.name.replace(/^clay_/, ''); if (O[k] || KEEP.test(k)) continue;
    m.color.getHSL(_hsl); if (night) { O[k] = { color: new THREE.Color().setHSL(0.66 + 0.12 * _hsl.l, 0.62, 0.035 + 0.2 * _hsl.l * _hsl.l + 0.05 * _hsl.l), metalness: 0.35, roughness: 0.3, clearcoat: 0.8, sheen: 0 }; continue; }
    const c = new THREE.Color().setHSL(0.112 - 0.03 * (1 - _hsl.l), 0.88, 0.2 + 0.36 * Math.min(1, _hsl.l * 1.25)); O[k] = { color: c, metalness: 0.62, roughness: 0.34, clearcoat: 0.35, sheen: 0 }; } }); return O;
}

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
    if (palette.gold) Object.assign(overrides, (this.gilt ||= {})[key] ||= gilded(src)); else if (palette.night) Object.assign(overrides, (this.dark ||= {})[key] ||= gilded(src, true)); else for (const [k, v] of Object.entries(palette)) overrides[k === 'tint' ? '*' : `${pre}_${k}`] = { color: v };   // tint: every material
    const fx = makeClayFxUniforms();   // per character: dents + squash (game/clayDamage.js)
    clayify(root, overrides, { fx });
    root.userData.clayFx = fx;
    root.getObjectByName('tongue')?.scale.setScalar(1e-3);   // rolled up until a face sticks it out (animator.js)
    return root;
  }
  prop(name) {
    const p = this.props[name];
    if (!p) throw new Error('missing prop ' + name);
    return p.clone();
  }
}
