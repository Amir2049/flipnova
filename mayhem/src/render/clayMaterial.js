// Clay material: MeshPhysicalMaterial + shader injections.
//  * triplanar detail in OBJECT (bind-pose) space -> fingerprints stick to moving, skinned puppets
//  * derivative bump (no tangents needed) at two scales: sculpt marks + fine grain
//  * pigment mottle, lint specks, polish-dependent roughness
//  * wrap diffuse with a warm sub-surface terminator (light bleeding through plasticine)
//  * optional stop-motion "boil": vertices shimmer at 12 fps like re-handled clay between frames
import * as THREE from 'three';
import { sharedClayDetail } from './clayTextures.js';

export const clayGlobals = {
  uClayTime: { value: 0 },       // quantised boil time
  uBoilAmp: { value: 0.0012 },   // metres
  uDetailMul: { value: 1.0 },    // global bump multiplier (inspector / quality)
};

const LIGHT_CHUNK = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
  `float clayNL = dot( geometryNormal, directLight.direction );
	float clayWrapNL = saturate( ( clayNL + uClayWrap ) / ( 1.0 + uClayWrap ) );
	vec3 claySSS = mix( uClaySSS, vec3( 1.0 ), smoothstep( -0.15, 0.55, clayNL ) );
	vec3 clayIrr = clayWrapNL * directLight.color * claySSS;
	reflectedLight.directDiffuse += clayIrr * diffuseBRDF * ( 1.0 - F );`
);

const KINDS = {
  clay: { roughness: 0.74, bump: 1.0, micro: 1.0, sheen: 0.35, wrap: 0.32, diffuseRoughness: 0.55, mottle: 0.07, clearcoat: 0 },
  gloss: { roughness: 0.28, bump: 0.12, micro: 0.25, sheen: 0.0, wrap: 0.15, diffuseRoughness: 0.2, mottle: 0.02, clearcoat: 0.6 },
  glass: { roughness: 0.12, bump: 0.05, micro: 0.05, sheen: 0.0, wrap: 0.1, diffuseRoughness: 0.0, mottle: 0.0, clearcoat: 1.0 },
  ground: { roughness: 0.82, bump: 1.25, micro: 1.3, sheen: 0.25, wrap: 0.25, diffuseRoughness: 0.7, mottle: 0.1, clearcoat: 0 },
};

/**
 * @param {object} o
 * @param {THREE.Color|string|number} o.color
 * @param {string} [o.kind] clay|gloss|glass|ground
 * @param {number} [o.scale] detail tiling per metre (object space)
 */
export function makeClayMaterial(o = {}) {
  const k = { ...KINDS[o.kind || 'clay'], ...o };
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(o.color ?? 0xcc8866),
    roughness: k.roughness,
    metalness: 0,
    sheen: k.sheen,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(o.color ?? 0xcc8866).lerp(new THREE.Color(1, 1, 1), 0.5),
    clearcoat: k.clearcoat,
    clearcoatRoughness: 0.35,
    specularIntensity: 0.55,
    vertexColors: !!o.vertexColors,
  });
  if ('diffuseRoughness' in m) m.diffuseRoughness = k.diffuseRoughness;
  const sss = new THREE.Color(o.color ?? 0xcc8866);
  // terminator tint: saturated, warmer, darker version of albedo (light scattered inside clay)
  const hsl = {}; sss.getHSL(hsl);
  sss.setHSL((hsl.h + 0.98) % 1, Math.min(1, hsl.s * 1.4 + 0.25), Math.max(0.12, hsl.l * 0.65));
  const u = {
    uClayTex: { value: sharedClayDetail() },
    uClayScale: { value: o.scale ?? 2.4 },
    uClayBump: { value: 0.012 * k.bump },
    uClayMicro: { value: 0.0035 * k.micro },
    uClayMottle: { value: k.mottle },
    uClayWrap: { value: k.wrap },
    uClaySSS: { value: new THREE.Vector3(sss.r, sss.g, sss.b) },
    uClaySpecks: { value: o.specks ?? 1.0 },
    uWorldSpace: { value: o.worldSpace ? 1 : 0 },
  };
  m.userData.clay = u;
  m.userData.kind = o.kind || 'clay';
  m.customProgramCacheKey = () => 'clay-v3-' + (o.worldSpace ? 'w' : 'o') + (o.boil === false ? 'nb' : 'b');
  const boil = o.boil !== false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, clayGlobals);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vClayPos; varying vec3 vClayNrm;
        uniform float uClayTime; uniform float uBoilAmp; uniform float uWorldSpace;
        float clayHash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float clayVN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
          return mix(mix(mix(clayHash(i),clayHash(i+vec3(1,0,0)),f.x),mix(clayHash(i+vec3(0,1,0)),clayHash(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(clayHash(i+vec3(0,0,1)),clayHash(i+vec3(1,0,1)),f.x),mix(clayHash(i+vec3(0,1,1)),clayHash(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vClayPos = position; vClayNrm = normal;
        if (uWorldSpace > 0.5) {
          #ifdef USE_INSTANCING
            vClayPos = (modelMatrix * instanceMatrix * vec4(position,1.0)).xyz;
            vClayNrm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          #else
            vClayPos = (modelMatrix * vec4(position,1.0)).xyz; vClayNrm = normalize(mat3(modelMatrix) * normal);
          #endif
        }
        ${boil ? 'transformed += objectNormal * (clayVN(position*38.0 + vec3(uClayTime*1.37)) - 0.5) * 2.0 * uBoilAmp;' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vClayPos; varying vec3 vClayNrm;
        uniform sampler2D uClayTex; uniform float uClayScale, uClayBump, uClayMicro, uClayMottle, uClayWrap, uClaySpecks, uDetailMul;
        uniform vec3 uClaySSS;
        vec4 clayTri(vec3 p, vec3 w){ return texture2D(uClayTex,p.zy)*w.x + texture2D(uClayTex,p.xz)*w.y + texture2D(uClayTex,p.xy)*w.z; }
        vec3 clayPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection) {
          vec3 vSigmaX = normalize(dFdx(surf_pos)); vec3 vSigmaY = normalize(dFdy(surf_pos)); vec3 vN = surf_norm;
          vec3 R1 = cross(vSigmaY, vN); vec3 R2 = cross(vN, vSigmaX);
          float fDet = dot(vSigmaX, R1) * faceDirection;
          vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
          return normalize(abs(fDet) * surf_norm - vGrad); }`)
      .replace('#include <lights_physical_pars_fragment>', LIGHT_CHUNK)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 clayW = pow(abs(normalize(vClayNrm)), vec3(4.0)); clayW /= dot(clayW, vec3(1.0));
        vec4 clayA = clayTri(vClayPos * uClayScale, clayW);
        vec4 clayB = clayTri(vClayPos * uClayScale * 4.7 + 0.37, clayW);
        diffuseColor.rgb *= 1.0 + (clayA.g - 0.5) * 2.0 * uClayMottle + (clayB.g - 0.5) * uClayMottle;
        float claySpeck = (clayB.b - 0.5) * uClaySpecks;
        diffuseColor.rgb = mix(diffuseColor.rgb, claySpeck < 0.0 ? diffuseColor.rgb * 0.35 : diffuseColor.rgb * 1.5 + 0.1, min(1.0, abs(claySpeck) * 2.2));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor - clayA.a * 0.14 + (clayB.r - 0.5) * 0.08, 0.05, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float clayH = clayA.r * uClayBump + clayB.r * uClayMicro;
          clayH *= uDetailMul * 60.0;
          vec2 clayD = vec2(dFdx(clayH), dFdy(clayH));
          normal = clayPerturb(-vViewPosition, normal, clayD, faceDirection);
        }`);
  };
  return m;
}

/** Replace every material of a loaded glTF scene with clay materials (by Blender material name). */
export function clayify(root, overrides = {}) {
  const cache = new Map();
  root.traverse((ob) => {
    if (!ob.isMesh) return;
    const mats = Array.isArray(ob.material) ? ob.material : [ob.material];
    const out = mats.map((src) => {
      const key = src.name;
      if (cache.has(key)) return cache.get(key);
      const kind = src.userData?.kind || (key.includes('eye_white') || key.includes('pupil') ? 'gloss' : 'clay');
      const ov = overrides[key.replace(/^clay_/, '')] || {};
      const m = makeClayMaterial({ color: ov.color ?? src.color, kind, vertexColors: !!ob.geometry.attributes.color, ...ov });
      m.name = key;
      cache.set(key, m);
      return m;
    });
    ob.material = Array.isArray(ob.material) ? out : out[0];
    ob.castShadow = true;
    ob.receiveShadow = true;
  });
  return cache;
}
