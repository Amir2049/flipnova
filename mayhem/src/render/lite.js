// THE LIGHT PICTURE, for phones and slow computers: the same game drawn with about a tenth of the work. Simplified models
// (tools/lite.mjs), each fighter in one piece, a small clay shader, no filters after the picture, a small shadow map.
// Looks only: the simulation never reads any of this, so a light page and a full one play the same match online.
// It is chosen once, before anything is loaded; changing it in the settings takes effect at the next start.
import * as THREE from 'three';

export const LITE = { on: false, only: false };      // only: this build carries no full models (the Android app)
const KEY = 'mayhem.lite', ls = (f) => { try { return f(localStorage); } catch { return null; } };

/** ?lite=1|0, then what the player chose, then what this device is */
export function chooseLite(q = new URLSearchParams(''), only = false) {
  const ask = q.get('lite'), own = ls((s) => s.getItem(KEY)), touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  LITE.only = only; LITE.on = only || (ask !== null ? ask === '1' : own === '1' || own === '0' ? own === '1' : touch || slow() || (!q.get('mizan') && painted())); if (LITE.on) cheapChunks(); return LITE.on;
}
/** no graphics chip at all: the processor paints every dot (an old computer, a remote desktop, a browser with acceleration switched off) */
function painted() {
  try { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'), n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n); } catch { return false; }
}
/** the player's own choice (settings), or null: up to the device */
export const liteChoice = { get: () => { const v = ls((s) => s.getItem(KEY)); return v === '1' ? 'light' : v === '0' ? 'full' : 'auto'; }, set: (v) => ls((s) => (v === 'auto' ? s.removeItem(KEY) : s.setItem(KEY, v === 'light' ? '1' : '0'))) };
/** a computer that ended on the last level of the full picture gets the light one next time */
const slow = () => ls((s) => s.getItem('mayhem.slow')) === '1';
export const markSlow = () => ls((s) => s.setItem('mayhem.slow', '1'));

/** where a model file is: the light twin has the same name in models/lite/ */
export const modelUrl = (f) => (LITE.on ? f.replace(/^models\//, 'models/lite/') : f);

/** a plain coloured thing: a ring, a bubble, a pole */
export function solid(o = {}) {
  if (!LITE.on) return new THREE.MeshStandardMaterial(o); const { roughness, metalness, ...rest } = o; return new THREE.MeshLambertMaterial(rest);
}

// Colour grade in the last line of every shader instead of a pass over the whole screen, and four looks at the shadow map
// instead of five times five on the upper three levels, one on the last two (the chip already blends four neighbours in each look).
function cheapChunks() {
  const C = THREE.ShaderChunk;
  C.tonemapping_pars_fragment += `
    vec3 liteGrade(vec3 c) { c = c * vec3(1.02, 1.0, 0.97) + vec3(0.015, 0.008, 0.014) * (1.0 - c); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.07); return clamp((c - 0.5) * 1.03 + 0.525, 0.0, 1.0); }`;
  C.colorspace_fragment += `
    #if defined( TONE_MAPPING )
      gl_FragColor.rgb = liteGrade(gl_FragColor.rgb);
    #endif`;
  const a = C.shadowmap_pars_fragment, i = a.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), j = a.indexOf(') * 0.2;', i);
  if (i > 0 && j > i) C.shadowmap_pars_fragment = a.slice(0, i) + 'if ( shadowRadius > 0.5 ) { vec2 q = 0.9 / shadowMapSize; shadow = ( texture( shadowMap, shadowCoord.xyz + vec3( q.x, q.y * 0.4, 0.0 ) ) + texture( shadowMap, shadowCoord.xyz + vec3( - q.x * 0.4, q.y, 0.0 ) ) + texture( shadowMap, shadowCoord.xyz + vec3( - q.x, - q.y * 0.4, 0.0 ) ) + texture( shadowMap, shadowCoord.xyz + vec3( q.x * 0.4, - q.y, 0.0 ) ) ) * 0.25; } else shadow = texture( shadowMap, shadowCoord.xyz );' + a.slice(j + 8);
}

/** the light of a small picture beside the match: a face, the belt, the turntable (the light picture has no reflections, so its sky shines more) */
export function smallLight(scene, stage, k) { if (LITE.on) scene.add(new THREE.HemisphereLight(0xffffff, 0xd8b898, k * 3.2)); else { scene.environment = stage.envTex; scene.environmentIntensity = k; } }
