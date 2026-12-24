// The cheapest clay there is, for everything in the light picture that is not a fighter: the scenery, the people on the stands, the floor, the machines.
// A fighter covers a twentieth of the screen, the arena all of the rest, so this is where a phone's graphics chip spends its time. The light is worked out
// once for each corner of a shape (toned and graded there too); a dot on the screen only mixes two finished colours by the shadow, over one look at the
// clay texture (and one at the painted floor). Looks only.
import * as THREE from 'three';

const LIT = `
  uniform vec3 diffuse, emissive; uniform float uClayScale, uClayWrap;
  varying vec2 vClayUv; varying vec3 vSun, vShade;
  #ifdef CLAY_CRATERS
    varying vec3 vClayW;
  #endif
  #ifdef CLAY_TONED
    #include <tonemapping_pars_fragment>
    vec3 toned( vec3 c ) { c = ACESFilmicToneMapping( c ); return liteGrade( mix( pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055, c * 12.92, vec3( lessThanEqual( c, vec3( 0.0031308 ) ) ) ) ); }
  #endif`;
const VERTEX = `
  #include <common>
  #include <batching_pars_vertex>
  #include <uv_pars_vertex>
  #include <color_pars_vertex>
  #include <fog_pars_vertex>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  #include <lights_pars_begin>
  #include <shadowmap_pars_vertex>
  ${LIT}
  void main() {
    #include <uv_vertex>
    #include <color_vertex>
    #include <morphinstance_vertex>
    #include <morphcolor_vertex>
    #include <batching_vertex>
    #include <beginnormal_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    #include <worldpos_vertex>
    #include <shadowmap_vertex>
    #include <fog_vertex>
    #ifdef CLAY_WORLD
      vec4 clayP = vec4( position, 1.0 );
      #ifdef USE_INSTANCING
        clayP = instanceMatrix * clayP;
      #endif
      clayP = modelMatrix * clayP; vClayUv = ( clayP.xz + clayP.y * vec2( 0.5, 0.62 ) ) * uClayScale;
      #ifdef CLAY_CRATERS
        vClayW = clayP.xyz;
      #endif
    #else
      vClayUv = vec2( position.x + 0.62 * position.z, position.y + 0.47 * position.z ) * uClayScale;
    #endif
    vec3 N = normalize( transformedNormal ), albedo = diffuse, deep, sun = vec3( 0.0 ), sky = ambientLightColor;
    #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
      albedo *= vColor.rgb;
    #endif
    deep = albedo / ( max( albedo.r, max( albedo.g, albedo.b ) ) + 0.12 );      // light that went through the clay takes its colour along
    #if NUM_HEMI_LIGHTS > 0
      for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) sky += mix( hemisphereLights[ i ].groundColor, hemisphereLights[ i ].skyColor, 0.5 * dot( N, hemisphereLights[ i ].direction ) + 0.5 );
    #endif
    #if NUM_DIR_LIGHTS > 0
      for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { float nl = dot( N, directionalLights[ i ].direction ), w = saturate( ( nl + uClayWrap ) / ( 1.0 + uClayWrap ) ); vec3 l = directionalLights[ i ].color * w * mix( deep * 0.8, vec3( 1.0 ), smoothstep( -0.15, 0.55, nl ) ); if ( i == 0 ) sun = l; else sky += l; }
    #endif
    vShade = albedo * sky * RECIPROCAL_PI + emissive; vSun = vShade + albedo * sun * RECIPROCAL_PI;
    #if defined( CLAY_TONED ) && defined( USE_MAP )      // a picture: what this light makes of a light grey. In finished colours light is very nearly a plain factor
      vShade = toned( vShade * 0.62 ) * 1.27; vSun = toned( vSun * 0.62 ) * 1.27;
    #elif defined( CLAY_TONED )
      vShade = toned( vShade ); vSun = toned( vSun );
    #endif
  }`;
const FRAGMENT = `
  uniform float opacity, uClayBump, uClayMottle; uniform sampler2D uClayTex;
  varying vec2 vClayUv; varying vec3 vSun, vShade;
  #ifdef CLAY_CRATERS
    varying vec3 vClayW; uniform vec4 uCraters[ CLAY_CRATERS ]; uniform int uCraterN;
  #endif
  #include <common>
  #include <uv_pars_fragment>
  #include <map_pars_fragment>
  #include <fog_pars_fragment>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  void main() {
    #ifdef USE_SHADOWMAP
      vec3 c = mix( vShade, vSun, getShadowMask() );
    #else
      vec3 c = vSun;
    #endif
    vec4 a = texture2D( uClayTex, vClayUv );
    #ifndef CLAY_HAND
      a = a.barg;
    #endif
    float k = 1.0 + ( a.g - 0.5 ) * uClayMottle + ( a.r - 0.5 ) * uClayBump;      // dirt in the hollows, light on the heights
    #ifdef CLAY_CRATERS
      for ( int i = 0; i < CLAY_CRATERS; i ++ ) { if ( i >= uCraterN ) break; vec4 q = uCraters[ i ]; vec2 dp = vClayW.xz - q.xy; float d2 = dot( dp, dp ) / ( q.z * q.z + 1e-6 ); if ( d2 > 1.7 || q.z <= 0.0 ) continue; float b = max( 0.0, 1.0 - d2 ), l = max( 0.0, 1.0 - 9.0 * ( d2 - 1.1 ) * ( d2 - 1.1 ) ); k *= 1.0 - 0.42 * b * b + 0.18 * l + 0.25 * b * dot( dp, vec2( 0.4, -0.5 ) ) / q.z; }
    #endif
    #ifdef CLAY_TONED
      #ifdef USE_MAP
        vec3 t = sqrt( texture2D( map, vMapUv ).rgb ); c *= mix( vec3( dot( t, vec3( 0.3, 0.59, 0.11 ) ) ), t, 0.86 );      // (the film curve pales strong colours a little)
      #endif
      gl_FragColor = vec4( c * mix( 1.0, k, 0.5 ), opacity );
    #else
      #ifdef USE_MAP
        c *= texture2D( map, vMapUv ).rgb;
      #endif
      gl_FragColor = vec4( c * k, opacity );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    #endif
    #include <fog_fragment>
    #include <premultiplied_alpha_fragment>
  }`;

/** turns a MeshLambertMaterial (its colour, picture and glow stay what they are) into this. u: the clay's numbers; o: { world, craters, hand } */
export function liteSet(m, u, { world, craters, hand }, clayCraters) {
  m.customProgramCacheKey = () => 'set1' + (world ? 'w' : '') + (craters ? 'c' : '') + (hand ? 'h' : '');
  const v = { ...u, uClayBump: { value: u.uClayBump.value * 26 }, uClayMottle: { value: u.uClayMottle.value * 0.9 } }; m.userData.clay = v;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, v, craters ? clayCraters : {}); m.userData.shader = sh; const own = sh.toneMapping === THREE.ACESFilmicToneMapping;
    sh.defines = { ...(sh.defines || {}), ...(world ? { CLAY_WORLD: '' } : {}), ...(hand ? { CLAY_HAND: '' } : {}), ...(own ? { CLAY_TONED: '' } : {}), ...(craters ? { CLAY_CRATERS: clayCraters.uCraters.value.length } : {}) };
    sh.vertexShader = VERTEX; sh.fragmentShader = FRAGMENT;
  };
  return m;
}
