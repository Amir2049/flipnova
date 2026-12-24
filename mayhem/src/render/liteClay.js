// Clay for the light picture (lite.js): one look at one small texture, a bump from it, light that wraps round the shape,
// a spot of shine for eyes and glaze. No environment, no boil. The names inside match clayMaterial.js where it matters:
// dents, squash, stuck-on patches and craters work the same.
import * as THREE from 'three';
import { liteSet } from './liteSet.js';

/** one texture for all of the clay (tools/lite.mjs): r, g = height and dirt of the hand-worked clay, b, a = the plain clay's. Grey until it has arrived */
let _tex = null;
function detail() {
  if (_tex) return _tex; const t = (_tex = new THREE.DataTexture(new Uint8Array(4 * 256 * 256).fill(128), 256, 256, THREE.RGBAFormat)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.name = 'liteClay'; t.needsUpdate = true;
  fetch('models/lite/clay.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b?.byteLength === 262144) { t.image.data.set(new Uint8Array(b)); t.needsUpdate = true; } }).catch(() => { /* smooth clay, then */ });
  return t;
}

const LIGHT = `
varying vec3 vViewPosition;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float nl = dot( geometryNormal, directLight.direction ), w = saturate( ( nl + uClayWrap ) / ( 1.0 + uClayWrap ) );
	vec3 deep = material.diffuseColor / ( max( material.diffuseColor.r, max( material.diffuseColor.g, material.diffuseColor.b ) ) + 0.12 );      // light that went through the clay takes its colour along
	reflectedLight.directDiffuse += directLight.color * w * mix( deep * 0.8, vec3( 1.0 ), smoothstep( -0.15, 0.55, nl ) ) * BRDF_Lambert( material.diffuseColor );
	if ( material.specularStrength > 0.02 ) { float s = saturate( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) ); s *= s; s *= s; s *= s; float t = s * s; t *= t;
		reflectedLight.directDiffuse += directLight.color * saturate( nl * 4.0 ) * ( s * 0.045 + t * 0.34 ) * material.specularStrength; }
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;
const VERT_PARS = `#include <common>
  varying vec2 vClayUv; varying float vClayDent; uniform float uClayScale;
  #ifdef CLAY_CRATERS
    varying vec3 vClayW;
  #endif
  #ifdef CLAY_FX
    varying vec4 vPatch; uniform vec4 uPatch[CLAY_PATCHES]; uniform vec3 uPatchC[CLAY_PATCHES]; uniform int uPatchN, uDentN;
    uniform vec4 uDents[CLAY_DENTS]; uniform float uDentR[CLAY_DENTS]; uniform mat4 uSquashW; uniform float uDentTop;
  #endif`;
const VERT = `#include <begin_vertex>
  vClayDent = 0.0;
  #ifdef CLAY_WORLD
    #ifdef USE_INSTANCING
      vec3 clayP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
    #else
      vec3 clayP = (modelMatrix * vec4(position, 1.0)).xyz;
    #endif
    vClayUv = (clayP.xz + clayP.y * vec2(0.5, 0.62)) * uClayScale;
    #ifdef CLAY_CRATERS
      vClayW = clayP;
    #endif
  #else
    vClayUv = vec2(position.x + 0.62 * position.z, position.y + 0.47 * position.z) * uClayScale;      // seen a little from the side: no face of a body is flat to it
  #endif
  #ifdef CLAY_FX
  {
    vec3 clayBP = (bindMatrix * vec4(position, 1.0)).xyz; vPatch = vec4(0.0, 0.0, 0.0, 9.0);
    for (int i = 0; i < CLAY_DENTS; i++) { if (i >= uDentN) break; vec3 dd = clayBP - uDents[i].xyz; float q = clamp(1.0 - dot(dd, dd) / (uDentR[i] * uDentR[i]), 0.0, 1.0); vClayDent += uDents[i].w * q * q; }
    vClayDent *= 1.0 - smoothstep(uDentTop - 0.05, uDentTop + 0.01, clayBP.y); transformed -= objectNormal * vClayDent;
    for (int i = 0; i < CLAY_PATCHES; i++) { if (i >= uPatchN) break; vec3 dp = clayBP - uPatch[i].xyz; float d = length(dp) / uPatch[i].w; if (d < vPatch.w + 0.12) vPatch = vec4(uPatchC[i], min(d, vPatch.w)); }
    transformed += objectNormal * 0.032 * clamp(1.35 * (1.0 - vPatch.w * vPatch.w), 0.0, 1.0);
  }
  #endif`;
const FRAG_PARS = `#include <common>
  varying vec2 vClayUv; varying float vClayDent; uniform sampler2D uClayTex; uniform float uClayBump, uClayMottle, uClayWrap, uDetailMul, uClayGloss; float clayGloss = 0.0; vec4 clayA;
  #ifdef CLAY_FX
    varying vec4 vPatch;
  #endif
  #ifdef CLAY_CRATERS
    varying vec3 vClayW; uniform vec4 uCraters[CLAY_CRATERS]; uniform int uCraterN;
  #endif`;
const COLOUR = `
  clayGloss = uClayGloss;
  #ifdef CLAY_BAKED                 // rgb: the finished colour, a: how much it shines (liteBody.js)
    diffuseColor.rgb *= vColor.rgb; clayGloss = vColor.a;
  #elif defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
    diffuseColor.rgb *= vColor.rgb;
  #endif
  #ifdef CLAY_FX
    if (vPatch.w < 1.12) { diffuseColor.rgb = vPatch.w < 1.0 ? vPatch.rgb * (1.06 - 0.22 * vPatch.w * vPatch.w) : diffuseColor.rgb * mix(0.62, 1.0, (vPatch.w - 1.0) / 0.12); clayGloss *= 0.3; }
  #endif
  clayA = texture2D(uClayTex, vClayUv);
  #ifndef CLAY_HAND
    clayA = clayA.barg;
  #endif
  diffuseColor.rgb *= 1.0 + (clayA.g - 0.5) * uClayMottle * (1.0 - 0.8 * min(1.0, clayGloss * 1.5)) - min(vClayDent * 9.0, 0.3);
  #ifdef CLAY_CRATERS
    vec2 clayTilt = vec2(0.0);
    for (int i = 0; i < CLAY_CRATERS; i++) { if (i >= uCraterN) break; vec4 c = uCraters[i]; vec2 dp = vClayW.xz - c.xy; float d2 = dot(dp, dp) / (c.z * c.z + 1e-6); if (d2 > 1.7 || c.z <= 0.0) continue;
      float b = max(0.0, 1.0 - d2), l = max(0.0, 1.0 - 9.0 * (d2 - 1.1) * (d2 - 1.1)); diffuseColor.rgb *= 1.0 - 0.42 * b * b + 0.18 * l; clayTilt += dp / c.z * b * 1.1; }
  #endif`;
const BUMP = `#include <normal_fragment_maps>
  {
    float clayH = (clayA.r * uClayBump * uDetailMul * 60.0) * (1.0 - 0.9 * min(1.0, clayGloss * 1.5)) - vClayDent * 5.0;
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float lx = dot(px, px), ly = dot(py, py);
    if (lx > 1e-14 && ly > 1e-14) { px *= inversesqrt(lx); py *= inversesqrt(ly); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
      vec3 nn = abs(det) * normal - sign(det) * (dFdx(clayH) * r1 + dFdy(clayH) * r2); if (dot(nn, nn) > 1e-12) normal = normalize(nn); }
    #ifdef CLAY_CRATERS
      normal = normalize(normal + mat3(viewMatrix) * vec3(-clayTilt.x, 0.0, -clayTilt.y));
    #endif
  }`;
const GLOSS = { clay: 0.06, gloss: 0.9, glass: 1, toy: 0.22, hand: 0.05, metal: 0.55, ground: 0 };
/** how much a material shines, 0..1 */
export const glossOf = (kind, k = {}) => Math.min(1, Math.max(GLOSS[kind] ?? 0.05, (k.clearcoat || 0) * 0.9, (k.metalness || 0) * 0.8));

/** the light twin of makeClayMaterial. k: its kind's numbers with the caller's own on top */
export function liteClay(o, k, clayGlobals, clayCraters) {
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(o.color ?? 0xcc8866), vertexColors: !!o.vertexColors }), fx = o.fx || null, world = !!o.worldSpace, craters = !!o.craters && world, baked = !!o.baked;
  const u = { uClayTex: { value: detail() }, uClayScale: { value: (o.scale ?? 2.4) * (k.cavity ? 1 : 0.8) }, uClayBump: { value: 0.012 * k.bump }, uClayMottle: { value: 2 * k.mottle + (k.cavity ? 0.9 * k.cavity : 0) }, uClayWrap: { value: k.wrap }, uClayGloss: { value: glossOf(o.kind || 'clay', k) }, uDetailMul: clayGlobals.uDetailMul };
  m.userData.kind = o.kind || 'clay'; if (!fx && !baked && u.uClayGloss.value < 0.5) return liteSet(m, u, { world, craters, hand: !!k.cavity }, clayCraters);      // everything that is not a fighter and does not shine
  m.userData.clay = u; m.customProgramCacheKey = () => 'lite2' + (world ? 'w' : '') + (fx ? 'f' : '') + (craters ? 'c' : '') + (baked ? 'b' : '') + (k.cavity ? 'h' : '');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, fx || {}, craters ? clayCraters : {}); m.userData.shader = sh;
    sh.defines = { ...(sh.defines || {}), ...(world ? { CLAY_WORLD: '' } : {}), ...(baked ? { CLAY_BAKED: '' } : {}), ...(k.cavity ? { CLAY_HAND: '' } : {}), ...(craters ? { CLAY_CRATERS: clayCraters.uCraters.value.length } : {}), ...(fx ? { CLAY_FX: '', CLAY_DENTS: fx.uDents.value.length, CLAY_PATCHES: fx.uPatch.value.length } : {}) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <begin_vertex>', VERT);
    if (fx) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = viewMatrix * (uSquashW * (modelMatrix * mvPosition));')).replace('#include <worldpos_vertex>', THREE.ShaderChunk.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = uSquashW * (modelMatrix * worldPosition);'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_PARS).replace('#include <color_fragment>', COLOUR).replace('#include <normal_fragment_maps>', BUMP).replace('#include <lights_lambert_pars_fragment>', LIGHT)
      .replace('#include <opaque_fragment>', `
        #ifdef CLAY_FX      // fighters: light from behind on their edges, so that they stand out from any floor
        { vec3 clayV = normalize(vViewPosition); float clayR = 1.0 - saturate(dot(normal, clayV)); clayR *= clayR; float clayUp = smoothstep(-0.25, 0.75, dot(normal, normalize(mat3(viewMatrix) * vec3(0.25, 0.8, -0.55))));
          outgoingLight = outgoingLight * 1.1 + clayR * clayUp * 0.95 * mix(diffuseColor.rgb, vec3(1.0, 0.95, 0.86), 0.55); }
        #endif
        #include <opaque_fragment>`)
      .replace('#include <lights_lambert_fragment>', 'LambertMaterial material; material.diffuseColor = diffuseColor.rgb; material.specularStrength = clayGloss;');
  };
  return m;
}
