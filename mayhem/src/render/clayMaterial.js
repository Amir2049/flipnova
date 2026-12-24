// Clay material: MeshPhysicalMaterial + shader injections.
//  * triplanar detail in OBJECT (bind-pose) space -> fingerprints stick to moving, skinned puppets
//  * derivative bump (no tangents needed) at two scales: sculpt marks + fine grain
//  * pigment mottle, lint specks, polish-dependent roughness
//  * wrap diffuse with a warm sub-surface terminator (light bleeding through plasticine)
//  * optional stop-motion "boil": vertices shimmer at 12 fps like re-handled clay between frames
//  * optional `fx` (characters, game/clayDamage.js): dents pressed into the bind-pose clay, and a
//    world-space squash matrix (flattened on hard landings), and patches: other people's clay stuck
//    on top of his own (COLOSSUS), each a flat lump in its owner's colour
import * as THREE from 'three';
import { sharedClayDetail, sharedHandDetail } from './clayTextures.js';
import { LITE } from './lite.js';
import { liteClay } from './liteClay.js';

export const clayGlobals = {
  uClayTime: { value: 0 },       // quantised boil time
  uBoilAmp: { value: 0.0012 },   // metres
  uDetailMul: { value: 1.0 },    // global bump multiplier (inspector / quality)
};

// Blast craters pressed into the ground clay (world x, z, radius, depth). Shading only: a bowl,
// a pushed-up rim and a darker hollow through the bump normal; the colliders stay as they are.
export const MAX_CRATERS = 16;
export const clayCraters = { uCraters: { value: Array.from({ length: MAX_CRATERS }, () => new THREE.Vector4(0, 0, 0, 0)) }, uCraterN: { value: 0 } };
let craterNext = 0;
export function addCrater(x, z, r, depth) {
  const n = LITE.on ? 6 : MAX_CRATERS; clayCraters.uCraters.value[craterNext].set(x, z, r, depth); clayCraters.uCraterN.value = Math.max(clayCraters.uCraterN.value, craterNext + 1);
  craterNext = (craterNext + 1) % n;
}
export function clearCraters() { for (const v of clayCraters.uCraters.value) v.set(0, 0, 0, 0); craterNext = 0; clayCraters.uCraterN.value = 0; }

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
  toy: { roughness: 0.5, bump: 0.22, micro: 0.3, sheen: 0.25, wrap: 0.3, diffuseRoughness: 0.35, mottle: 0.025, clearcoat: 0.12 },   // the modelled cast (tools/blender/toy_kit.py): firm, smooth, a soft sheen
  // the cast: plasticine worked by hand (docs/research/bombsquad-style-study.md, third pass). Matte, paddled flat by
  // thumbs, dragged by tools, dark and richer in the creases, worn pale on the edges. `cavity` is how much of that is in the colour
  hand: { roughness: 0.66, bump: 1.25, micro: 0.8, sheen: 0.3, wrap: 0.28, diffuseRoughness: 0.6, mottle: 0.0, clearcoat: 0, cavity: 1.0 },
  // hand-beaten metal over clay (Tornillo, the diver's helmet)
  metal: { roughness: 0.36, bump: 1.1, micro: 0.4, sheen: 0.0, wrap: 0.1, diffuseRoughness: 0.2, mottle: 0.1, clearcoat: 0.15, cavity: 1.0, metalness: 0.72 },
  ground: { roughness: 0.82, bump: 1.25, micro: 1.3, sheen: 0.25, wrap: 0.25, diffuseRoughness: 0.7, mottle: 0.1, clearcoat: 0 },
};

/**
 * @param {object} o
 * @param {THREE.Color|string|number} o.color
 * @param {string} [o.kind] clay|gloss|glass|ground
 * @param {number} [o.scale] detail tiling per metre (object space)
 */
export function makeClayMaterial(o = {}) {
  const k = { ...KINDS[o.kind || 'clay'], ...o }; if (LITE.on) return liteClay(o, k, clayGlobals, clayCraters);
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(o.color ?? 0xcc8866),
    roughness: k.roughness,
    metalness: k.metalness || 0,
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
    uClayTex: { value: k.cavity ? sharedHandDetail() : sharedClayDetail() },
    uClayCavity: { value: k.cavity || 0 },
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
  const fx = o.fx || null, craters = !!o.craters && !!o.worldSpace;
  m.customProgramCacheKey = () => 'clay-v6-' + (k.cavity ? 'h' : '') + (o.worldSpace ? 'w' : 'o') + (o.boil === false ? 'nb' : 'b') + (fx ? 'fx' : '') + (craters ? 'cr' : '');
  const boil = o.boil !== false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, clayGlobals, fx || {});
    if (k.cavity) sh.defines = { ...(sh.defines || {}), CLAY_HAND: '' };
    m.userData.shader = sh;   // for tools (lookdev / MIZAN inspection)
    if (fx) sh.defines = { ...(sh.defines || {}), CLAY_FX: '', CLAY_DENTS: fx.uDents.value.length, CLAY_PATCHES: fx.uPatch.value.length };
    if (craters) { Object.assign(sh.uniforms, clayCraters); sh.defines = { ...(sh.defines || {}), CLAY_CRATERS: MAX_CRATERS }; }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vClayPos; varying vec3 vClayNrm; varying float vClayDent;
        #ifdef CLAY_FX
          varying vec3 vClayBP; uniform vec4 uPatch[CLAY_PATCHES]; uniform int uPatchN;
          uniform vec4 uDents[CLAY_DENTS]; uniform float uDentR[CLAY_DENTS]; uniform mat4 uSquashW; uniform float uDentTop;
        #endif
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
        ${boil ? 'transformed += objectNormal * (clayVN(position*38.0 + vec3(uClayTime*1.37)) - 0.5) * 2.0 * uBoilAmp;' : ''}
        vClayDent = 0.0;
        #ifdef CLAY_FX
        {
          #ifdef USE_SKINNING
            vec3 clayBP = (bindMatrix * vec4(position, 1.0)).xyz;
          #else
            vec3 clayBP = position;
          #endif
          for (int i = 0; i < CLAY_DENTS; i++) {
            vec3 dd = clayBP - uDents[i].xyz; float rr = uDentR[i];
            float q = clamp(1.0 - dot(dd, dd) / (rr * rr), 0.0, 1.0);
            vClayDent += uDents[i].w * q * q;
          }
          vClayDent *= 1.0 - smoothstep(uDentTop - 0.05, uDentTop + 0.01, clayBP.y);   // none on the head
          transformed -= objectNormal * vClayDent;
          vClayBP = clayBP; float clayUpq = 0.0;                                        // stuck-on lumps stand proud of the skin
          for (int i = 0; i < CLAY_PATCHES; i++) { if (i >= uPatchN) break; vec3 dp = clayBP - uPatch[i].xyz; float rp = uPatch[i].w;
            clayUpq = max(clayUpq, clamp(1.35 * (1.0 - dot(dp, dp) / (rp * rp)), 0.0, 1.0)); }
          transformed += objectNormal * 0.032 * clayUpq;
        }
        #endif`)
      .replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
        `#ifdef CLAY_FX
          mvPosition = viewMatrix * (uSquashW * (modelMatrix * mvPosition));
        #else
          mvPosition = modelViewMatrix * mvPosition;
        #endif`))
      .replace('#include <worldpos_vertex>', THREE.ShaderChunk.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;',
        `worldPosition = modelMatrix * worldPosition;
        #ifdef CLAY_FX
          worldPosition = uSquashW * worldPosition;
        #endif`));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vClayPos; varying vec3 vClayNrm; varying float vClayDent;
        uniform sampler2D uClayTex; uniform float uClayScale, uClayBump, uClayMicro, uClayMottle, uClayWrap, uClaySpecks, uDetailMul, uClayCavity;
        uniform vec3 uClaySSS;
        #ifdef CLAY_FX
          varying vec3 vClayBP; uniform vec4 uPatch[CLAY_PATCHES]; uniform vec3 uPatchC[CLAY_PATCHES]; uniform int uPatchN;
        #endif
        #ifdef CLAY_CRATERS
          uniform vec4 uCraters[CLAY_CRATERS];
          // height (m) of the crater field at a world xz; hollow = how far inside a bowl (0..1)
          // returns the height slope (dh/dx, dh/dz); hollow = how far inside a bowl, lip = on the rim
          vec2 clayCraterG(vec2 p, out float hollow, out float lip) {
            vec2 g = vec2(0.0); hollow = 0.0; lip = 0.0;
            for (int i = 0; i < CLAY_CRATERS; i++) {
              vec4 c = uCraters[i];
              if (c.z <= 0.0) continue;
              vec2 dp = p - c.xy; float len = max(length(dp), 1e-4), d = len / c.z;
              float b = clamp(1.0 - d * d, 0.0, 1.0);
              float l = exp(-pow((d - 1.05) / 0.16, 2.0));
              // h = -w b^2 (bowl) + 0.6 w l (pushed-up lip); dh/dd, then along the radius
              float dhdd = 4.0 * c.w * b * d - 0.6 * c.w * l * 2.0 * (d - 1.05) / (0.16 * 0.16);
              g += dhdd * dp / (len * c.z);
              hollow = max(hollow, b); lip = max(lip, l);
            }
            return g;
          }
        #endif
        vec4 clayTri(vec3 p, vec3 w){ return texture2D(uClayTex,p.zy)*w.x + texture2D(uClayTex,p.xz)*w.y + texture2D(uClayTex,p.xy)*w.z; }
        vec3 clayPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection) {
          vec3 dpx = dFdx(surf_pos), dpy = dFdy(surf_pos);
          if (dot(dpx, dpx) < 1e-14 || dot(dpy, dpy) < 1e-14) return surf_norm;   // degenerate quad at a silhouette: no NaN normal
          vec3 vSigmaX = normalize(dpx); vec3 vSigmaY = normalize(dpy); vec3 vN = surf_norm;
          vec3 R1 = cross(vSigmaY, vN); vec3 R2 = cross(vN, vSigmaX);
          float fDet = dot(vSigmaX, R1) * faceDirection;
          vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
          vec3 n = abs(fDet) * surf_norm - vGrad;
          return dot(n, n) > 1e-12 ? normalize(n) : surf_norm; }`)
      .replace('#include <lights_physical_pars_fragment>', LIGHT_CHUNK)
      // HDR fireflies: one NaN/Inf or extreme sample at a silhouette survives the 4x MSAA resolve as a white dot
      // after tone mapping (seen on every wrestler's outline at game distance). Sanitise and cap the radiance.
      .replace('#include <opaque_fragment>', `outgoingLight = (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) ? diffuseColor.rgb * 0.4 : min(outgoingLight, vec3(6.0));
        #ifdef CLAY_FX      // fighters: light from behind on their edges, so that they stand out from any floor
        { vec3 clayV = normalize(vViewPosition); float clayR = 1.0 - saturate(dot(normal, clayV)); clayR *= clayR; float clayUp = smoothstep(-0.25, 0.75, dot(normal, normalize(mat3(viewMatrix) * vec3(0.25, 0.8, -0.55))));
          outgoingLight = outgoingLight * 1.04 + clayR * clayUp * 1.05 * mix(diffuseColor.rgb, vec3(1.0, 0.95, 0.86), 0.55); }
        #endif
        #include <opaque_fragment>`)
      .replace('#include <color_fragment>', `
        #if defined(CLAY_HAND) && defined(USE_COLOR_ALPHA)
          // baked per vertex (tools/blender/build_cast_clay.py): rgb = occlusion x paint, a = curvature (0.5 flat, 1 edge, 0 crease).
          // occlusion as a power of the pigment: creases get deeper and richer, not grey
          diffuseColor.rgb *= pow(max(vColor.rgb, vec3(0.02)), vec3(1.0) + 0.9 * (1.0 - diffuseColor.rgb));
          float clayE = clamp((vColor.a - 0.5) * 2.0, -1.0, 1.0);
          diffuseColor.rgb = clayE > 0.0 ? mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.3 + 0.045, vec3(1.0)), clayE * uClayCavity)
                                         : diffuseColor.rgb * pow(vec3(0.42), -clayE * uClayCavity * (1.25 - diffuseColor.rgb));
        #else
          #include <color_fragment>
        #endif
        #ifdef CLAY_FX   // newest on top; a thumbed edge, a dark seam where it meets his own clay
          for (int i = 0; i < CLAY_PATCHES; i++) { if (i >= uPatchN) break;
            vec3 dp = vClayBP - uPatch[i].xyz; float ap = atan(dp.y, dp.x + dp.z) * 3.0 + float(i) * 1.7;
            float dq = length(dp) / uPatch[i].w * (1.0 + 0.07 * sin(ap) + 0.05 * sin(ap * 1.9 + 1.0));
            if (dq < 1.12) diffuseColor.rgb = dq < 1.0 ? uPatchC[i] * (1.06 - 0.22 * dq * dq) : diffuseColor.rgb * mix(0.62, 1.0, (dq - 1.0) / 0.12); }
        #endif
        vec3 clayW = pow(abs(normalize(vClayNrm)), vec3(4.0)); clayW /= dot(clayW, vec3(1.0));
        vec4 clayA = clayTri(vClayPos * uClayScale, clayW);
        vec4 clayB = clayTri(vClayPos * uClayScale * 4.7 + 0.37, clayW);
        diffuseColor.rgb *= 1.0 + (clayA.g - 0.5) * 2.0 * uClayMottle + (clayB.g - 0.5) * uClayMottle;
        #ifdef CLAY_HAND   // the marks themselves hold dirt in the grooves and catch wear on the ridges
          { float clayC = (clayA.g - 0.5) * 1.5 + (clayB.g - 0.5) * 0.6;
            diffuseColor.rgb *= clamp(vec3(1.0) + clayC * uClayCavity * (1.15 - 0.5 * diffuseColor.rgb), 0.45, 1.35); }
        #endif
        float claySpeck = (clayB.b - 0.5) * uClaySpecks;
        diffuseColor.rgb = mix(diffuseColor.rgb, claySpeck < 0.0 ? diffuseColor.rgb * 0.35 : diffuseColor.rgb * 1.5 + 0.1, min(1.0, abs(claySpeck) * 2.2));
        diffuseColor.rgb *= 1.0 - min(vClayDent * 9.0, 0.3);
        #ifdef CLAY_CRATERS
          float clayHollow, clayLip; vec2 clayCrG = clayCraterG(vClayPos.xz, clayHollow, clayLip);
          float clayUp = smoothstep(0.5, 0.8, normalize(vClayNrm).y);
          clayCrG *= clayUp; clayHollow *= clayUp; clayLip *= clayUp;
          diffuseColor.rgb *= 1.0 - 0.38 * clayHollow * clayHollow - 0.1 * clayHollow;   // the pressed-in clay is darker, smudged
          diffuseColor.rgb *= 1.0 + 0.2 * clayLip;       // the squeezed-up lip catches light
        #endif   // pressed-in clay: a darker, smudged hollow`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor - clayA.a * 0.14 + (clayB.r - 0.5) * 0.08, 0.05, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float clayH = clayA.r * uClayBump + clayB.r * uClayMicro;
          clayH *= uDetailMul * 60.0;
          clayH -= vClayDent * 5.0;
   // dent walls catch the light (the vertex normals don't know about the dent)
          vec2 clayD = vec2(dFdx(clayH), dFdy(clayH));
          normal = clayPerturb(-vViewPosition, normal, clayD, faceDirection);
          #ifdef CLAY_CRATERS   // tilt by the crater's slope (world heightfield normal (-gx, 1, -gz))
            vec2 clayTilt = clayCrG * 2.5; clayTilt *= min(1.0, 0.85 / max(length(clayTilt), 1e-4));   // capped: never tips past the view
            normal = normalize(normal + mat3(viewMatrix) * vec3(-clayTilt.x, 0.0, -clayTilt.y));
            { vec3 clayV = normalize(vViewPosition); float clayNV = dot(normal, clayV);   // keep it facing the camera
              if (clayNV < 0.15) normal = normalize(normal + clayV * (0.15 - clayNV)); }
          #endif
        }`);
  };
  return m;
}

/** the kind of clay a Blender material is */
export const kindOf = (src, fx = null) => { const n = src.name, raw = src.userData?.kind || (src.map ? 'clay' : (n.includes('eye_white') || n.includes('pupil') ? 'gloss' : 'clay')); return fx && raw === 'clay' ? 'hand' : raw; };      // the cast is made of the hand-worked clay
export const numbersOf = (kind) => KINDS[kind] || KINDS.clay;

/** Replace every material of a loaded glTF scene with clay materials (by Blender material name). */
export function clayify(root, overrides = {}, extra = {}) {
  const cache = new Map();
  root.traverse((ob) => {
    if (!ob.isMesh) return;
    const mats = Array.isArray(ob.material) ? ob.material : [ob.material];
    const out = mats.map((src) => {
      const key = src.name;
      if (cache.has(key)) return cache.get(key);
      const kind = kindOf(src, extra.fx);
      const ov = overrides[key.replace(/^clay_/, '')] || overrides['*'] || {};
      // a textured model keeps its texture as the clay colour; a palette colour tints it
      const m = makeClayMaterial({ color: ov.color ?? (src.map ? 0xffffff : src.color), kind, vertexColors: !!ob.geometry.attributes.color, ...extra, ...ov });
      if (src.map) { m.map = src.map; m.map.colorSpace = THREE.SRGBColorSpace; }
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
