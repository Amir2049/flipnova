// Renderer, lighting and post-processing for the claymation look.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clayGlobals } from './clayMaterial.js';
import { levelAt } from './levels.js';
import { LITE } from './lite.js';
import { GlowPass } from './glow.js';

// "Miniature set" final pass: tilt-shift focus band, colour grade, vignette, film grain.
// 4x-MSAA silhouettes throw one-pixel fireflies (NaN, or a grazing highlight far over 1). Tone mapping turns both into
// white dots, so they go before it: no pixel may be brighter than the brightest of its eight neighbours.
const DespeckleShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    bool bad(vec4 s){ return any(isnan(s)) || any(isinf(s)); }
    void main(){
      ivec2 p = ivec2(gl_FragCoord.xy), hi = textureSize(tDiffuse, 0) - 1; vec4 c = texelFetch(tDiffuse, p, 0); vec3 m = vec3(0.0);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        if (x == 0 && y == 0) continue;
        vec4 s = texelFetch(tDiffuse, clamp(p + ivec2(x, y), ivec2(0), hi), 0); if (!bad(s)) m = max(m, min(s.rgb, vec3(4.0)));
      }
      gl_FragColor = bad(c) ? vec4(m * 0.7, 1.0) : vec4(min(c.rgb, m), c.a);
    }`,
};

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null }, tGlow: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uFocusY: { value: 0.5 }, uFocusW: { value: 0.28 }, uBlur: { value: 2.2 },
    uLift: { value: new THREE.Vector3(0.02, 0.012, 0.03) }, uGain: { value: new THREE.Vector3(1.02, 1.0, 0.96) },
    uSat: { value: 1.16 }, uContrast: { value: 1.09 }, uVignette: { value: 0.32 }, uGrain: { value: 0.035 },
    uWarm: { value: 0.04 }, uBloom: { value: 0.0 }, uBloomTh: { value: 0.78 }, uRipple: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tGlow; uniform vec2 uRes; uniform float uTime, uFocusY, uFocusW, uBlur, uSat, uContrast, uVignette, uGrain, uWarm, uBloom, uBloomTh;
    uniform vec3 uLift, uGain; uniform vec4 uRipple; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    // a 4x-MSAA edge pixel can resolve to NaN/Inf (a shader evaluated off its triangle at the pixel centre); clamp()
    // of NaN turned those into white dots on every silhouette. Bad taps are dropped, a bad centre takes its neighbours.
    bool bad(vec3 s){ return any(isnan(s)) || any(isinf(s)); }
    vec3 tap(vec2 uv){ vec3 s = texture2D(tDiffuse, uv).rgb; return bad(s) ? vec3(0.0) : s; }
    void main(){
      float d = max(0.0, abs(vUv.y - uFocusY) - uFocusW) / (1.0 - uFocusW);
      float r = uBlur * smoothstep(0.0, 1.0, d) * 3.0;
      vec2 at = vUv;      // the hot air of a blast bends what is behind it (bomb.py: the distortion of a Blast). xy: where, z: how wide by now, w: how strong
      if (uRipple.w > 0.001) { vec2 e = (vUv - uRipple.xy) * vec2(uRes.x / uRes.y, 1.0); float l = length(e), k = (l - uRipple.z) / 0.045; at -= e / max(l, 0.001) * exp(-k * k) * uRipple.w * 0.03; }
      vec3 c = texture2D(tDiffuse, at).rgb;
      if (bad(c)) {
        vec2 px = 1.0 / uRes; vec3 a = vec3(0.0); float n = 0.0;
        for (int i = 0; i < 8; i++) { float an = float(i) * 0.785398; vec3 s = texture2D(tDiffuse, vUv + vec2(cos(an), sin(an)) * px * 1.5).rgb; if (!bad(s)) { a += s; n += 1.0; } }
        c = n > 0.0 ? a / n : vec3(0.5);
      }
      if (r > 0.05) {
        vec3 acc = c; float wsum = 1.0;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.39996; float rr = sqrt(float(i) + 0.5) / sqrt(12.0) * r;
          vec2 o = vec2(cos(a), sin(a)) * rr / uRes;
          acc += tap(vUv + o); wsum += 1.0;
        }
        c = acc / wsum;
      }
      if (uBloom > 0.0) c += texture2D(tGlow, vUv).rgb * uBloom * 1.7;      // glow.js
      // grade (display space): lift/gain, warm shadows, saturation, contrast
      c = c * uGain + uLift * (1.0 - c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += vec3(uWarm, uWarm * 0.4, -uWarm * 0.6) * (1.0 - l) * 0.6;
      c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      c *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q));
      c += (h(vUv * uRes + fract(uTime * 7.13) * 100.0) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

// Painted-backdrop sky dome: colour by view direction. Below the horizon it falls off to a deep
// "abyss" tone so the floating island reads clearly against it (a pale backdrop made everything mush).
const SkyShader = {
  uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uAbyss: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
  fragmentShader: `uniform vec3 uTop, uHor, uAbyss; varying vec3 vDir;
    void main(){ float y = normalize(vDir).y;
      vec3 c = y > 0.0 ? mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.6)) : mix(uHor, uAbyss, pow(clamp(-y / 0.75, 0.0, 1.0), 0.55));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export const LIGHT_PRESETS = {
  // warm late-morning studio sun on the set, cool sky bounce
  studio: { key: [0xfff0d8, 3.1], keyDir: [-5, 11, 6], fill: [0x9fc4ff, 0.55], fillDir: [6, 4, -5], hemi: [0xd9e8ff, 0xc9a77e, 0.58], env: 0.3, exposure: 1.0, bg: 0x9fd3f2, fog: 0xa9d4ee, sky: [0x5fa8e0, 0xcfe8f6, 0x1d5f93] },
  golden: { key: [0xffc98f, 3.4], keyDir: [-8, 6, 3], fill: [0x8fa8ff, 0.7], fillDir: [7, 3, -6], hemi: [0xffd9b8, 0x8c6a5a, 0.6], env: 0.28, exposure: 0.95, bg: 0xf4b98a, fog: 0xf1c7a0, sky: [0x8a9ad8, 0xffd2a8, 0x6a4a78] },
  overcast: { key: [0xf2f4ff, 1.6], keyDir: [-2, 12, 3], fill: [0xdfe8ff, 0.5], fillDir: [4, 6, -4], hemi: [0xe6eeff, 0xb5a690, 1.25], env: 0.45, exposure: 1.05, bg: 0xc9d6e2, fog: 0xd3dde6, sky: [0xa9b8c8, 0xdfe6ec, 0x56687a] },
  portrait: { key: [0xffe2c0, 3.6], keyDir: [-4, 9, 7], fill: [0x8fa0c8, 0.25], fillDir: [6, 2, 3], hemi: [0x4a4a58, 0x1a1414, 0.35], env: 0.18, exposure: 1.0, bg: 0x141214, fog: 0x141214, sky: [0x141214, 0x1c1a1e, 0x0c0b0d] },   // dark stop-motion photo set (lookdev only)
  frost: { key: [0xf4f8ff, 2.8], keyDir: [-5, 10, 6], fill: [0x9fc4ff, 0.8], fillDir: [6, 4, -5], hemi: [0xe8f2ff, 0x8fa6bf, 0.8], env: 0.35, exposure: 1.0, bg: 0xcfe2f2, fog: 0xdbe8f4, sky: [0x8fb4d8, 0xeef4fb, 0x4a6a8a] },
  dunes: { key: [0xffd49a, 3.4], keyDir: [-7, 8, 4], fill: [0xa8b8ff, 0.5], fillDir: [7, 3, -6], hemi: [0xffe2b8, 0xb4733f, 0.6], env: 0.28, exposure: 1.0, bg: 0xf2c88f, fog: 0xf0cf9a, sky: [0x6aa8d8, 0xf8dcae, 0x9a6a3a] },
  lava: { key: [0xffe0c4, 2.9], keyDir: [-6, 9, 5], fill: [0xff8a4a, 0.9], fillDir: [4, -3, 3], hemi: [0xd0b4b0, 0xff8a4a, 0.85], env: 0.26, exposure: 1.05, bg: 0x3a1a18, fog: 0x4a2018, sky: [0x1e0e10, 0x8a2a14, 0xff4a10] },
  candy: { key: [0xfff0f6, 3.0], keyDir: [-5, 11, 6], fill: [0xb8a0ff, 0.7], fillDir: [6, 4, -5], hemi: [0xffe0f0, 0xc98aa8, 0.65], env: 0.32, exposure: 1.0, bg: 0xf9d2e6, fog: 0xf6dcea, sky: [0xb89aff, 0xffe0ef, 0x7a5ab8] },
  // the arenas of the fight (game/venues.js): a hall at night, an arcade, a factory
  night: { key: [0xfff2dc, 3.6], keyDir: [-3, 12, 5], fill: [0x7a94ff, 0.9], fillDir: [6, 4, -6], hemi: [0xb8c4f4, 0x6a5a78, 0.62], env: 0.26, exposure: 1.0, bg: 0x141c3e, fog: 0x1a2450, sky: [0x0c1230, 0x2a3872, 0x0a0f28] },
  arcade: { key: [0xfff0f4, 3.2], keyDir: [-4, 12, 6], fill: [0xff5ac8, 1.0], fillDir: [7, 3, -5], hemi: [0xb0a4ff, 0x7a4ab0, 0.7], env: 0.28, exposure: 1.0, bg: 0x150a3c, fog: 0x1e0f52, sky: [0x0c0628, 0x43208a, 0x0a0522] },
  hall: { key: [0xfff0d8, 3.2], keyDir: [-5, 12, 6], fill: [0x9fd0ff, 0.7], fillDir: [6, 4, -5], hemi: [0xdfeaf4, 0x8a8078, 0.65], env: 0.3, exposure: 1.0, bg: 0x5a6c7e, fog: 0x64788c, sky: [0x3a4a5a, 0x8aa0b4, 0x28323c] },
  // the stages (game/stages.js)
  party: { key: [0xfff0da, 3.1], keyDir: [-5, 11, 6], fill: [0x9fd0ff, 0.6], fillDir: [6, 4, -5], hemi: [0xe4f2ff, 0xe8b8c8, 0.62], env: 0.32, exposure: 1.0, bg: 0x9fdcf4, fog: 0xb8e6f6, sky: [0x4fb4ea, 0xd4f2fb, 0x3a9ac8] },
  forge: { key: [0xffe0c4, 3.1], keyDir: [-6, 9, 5], fill: [0xff8a4a, 1.0], fillDir: [4, -3, 3], hemi: [0xccaeb0, 0xff8a4a, 0.85], env: 0.27, exposure: 1.05, bg: 0x4a1f26, fog: 0x7a2f22, sky: [0x2c1630, 0xc2481e, 0xff5a14] },
  space: { key: [0xfff6e4, 3.4], keyDir: [-6, 9, 5], fill: [0x7a8cff, 1.0], fillDir: [6, 3, -5], hemi: [0x9aa0e0, 0x8a6a3a, 0.55], env: 0.26, exposure: 1.0, bg: 0x0d0a26, fog: 0x140f33, sky: [0x070518, 0x2c1f63, 0x0b0820] },
  dusk: { key: [0xff9e7a, 2.2], keyDir: [-9, 4, -2], fill: [0x6f7dff, 1.1], fillDir: [8, 5, 4], hemi: [0x8e8fd8, 0x5a4a55, 0.7], env: 0.25, exposure: 1.0, bg: 0x6e6aa8, fog: 0x8c84b4, sky: [0x3d3a78, 0xe59a8a, 0x272545] },
};

export class Stage {
  constructor(canvas, { level = 0, width, height, keep = false } = {}) {
    this.canvas = canvas; this.level = level; const { shadow: sm } = levelAt(level), lite = LITE.on;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: lite, alpha: !lite, stencil: false, powerPreference: lite ? 'default' : 'high-performance', preserveDrawingBuffer: keep }));      // (keeping the last picture is for screenshots; it costs phones a copy per frame)
    r.debug.checkShaderErrors = keep;      // asking the driver whether a shader is right makes it finish at once; only the measuring scripts ask
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.3, 300);
    this.envTex = null; if (!lite) { const pm = new THREE.PMREMGenerator(r); this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; } this.scene.environment = this.envTex;      // (the light picture has none: a brighter sky light stands in for it)

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x886644, 0.7);
    this.key = new THREE.DirectionalLight(0xffffff, 3);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(sm, sm);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 4;
    this.fill = new THREE.DirectionalLight(0xffffff, 0.5);
    this.scene.add(this.hemi, this.key, this.key.target, this.fill);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(250, lite ? 16 : 32, lite ? 10 : 16), new THREE.ShaderMaterial({ ...SkyShader, uniforms: THREE.UniformsUtils.clone(SkyShader.uniforms), side: THREE.BackSide, depthWrite: false, fog: false }));
    this.sky.renderOrder = 1e4; this.sky.frustumCulled = false;      // after everything solid: it only fills what is still empty
    this.scene.add(this.sky);
    this.setShadowBounds(14);

    this.finish = lite ? { uniforms: THREE.UniformsUtils.clone(FinishShader.uniforms) } : new ShaderPass(FinishShader); this.grade = {};
    this.setLevel(this.level);
    this.post = true;
    this.applyPreset('studio');
    this.resize(width, height);
  }

  /** build the picture for one of LEVELS; can change in the middle of a match */
  setLevel(i) {
    const L = levelAt(i), r = this.renderer, K = this.key.shadow; this.level = i; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, L.ratio));
    if (K.mapSize.x !== L.shadow) { K.mapSize.set(L.shadow, L.shadow); K.map?.dispose(); K.map = null; r.shadowMap.needsUpdate = true; }
    if (LITE.on) { K.radius = L.soft; r.shadowMap.autoUpdate = L.every === 1; this.every = L.every; if (this.w) this.resize(this.w, this.h); return; }
    this.gtao?.dispose(); this.gtao = null; this.composer?.dispose();
    const C = (this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: L.msaa })));
    C.addPass(this.renderPass ||= new RenderPass(this.scene, this.camera));
    if (L.clean) C.addPass(this.clean ||= new ShaderPass(DespeckleShader));
    if (L.ao) {
      const G = (this.gtao = new GTAOPass(this.scene, this.camera, 1, 1)); G.blendIntensity = 0.85;
      G.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: L.ao });
      G.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); C.addPass(G);
    }
    C.addPass(this.output ||= new OutputPass()); this.glow?.dispose(); C.addPass((this.glow = new GlowPass(this.finish))); C.addPass(this.finish); this.setGrade(this.grade);
    if (this.w) this.resize(this.w, this.h);
  }

  setShadowBounds(half, center = new THREE.Vector3()) {
    const c = this.key.shadow.camera;
    c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 1; c.far = 80;
    c.updateProjectionMatrix();
    this._shadowCenter = center.clone();
  }

  applyPreset(name) {
    const p = LIGHT_PRESETS[name] || LIGHT_PRESETS.studio;
    this.presetName = name;
    this.key.color.set(p.key[0]); this.key.intensity = p.key[1];
    this._keyDir = new THREE.Vector3(...p.keyDir).normalize();
    this.fill.color.set(p.fill[0]); this.fill.intensity = p.fill[1];
    this.fill.position.set(...p.fillDir);
    this.hemi.color.set(p.hemi[0]); this.hemi.groundColor.set(p.hemi[1]); this.hemi.intensity = LITE.on ? p.hemi[2] + 1.5 * p.env : p.hemi[2];
    this.scene.environmentIntensity = p.env;
    this.renderer.toneMappingExposure = this.exposure = p.exposure;
    this.scene.background = new THREE.Color(p.bg);
    const [st, sh, sa] = p.sky || [p.bg, p.fog, p.bg];
    const U = this.sky.material.uniforms; U.uTop.value.set(st); U.uHor.value.set(sh); U.uAbyss.value.set(sa);
    this.scene.fog = new THREE.Fog(p.fog, 40, 120);
    this.updateKey();
  }

  /** a world's colour grade on top of the lighting preset (worlds.js): saturation, warmth, contrast, bloom */
  setGrade(gr = {}) {
    const U = this.finish?.uniforms; if (!U) return; this.grade = gr;
    U.uSat.value = gr.sat ?? 1.16; U.uWarm.value = gr.warm ?? 0.04; U.uContrast.value = gr.contrast ?? 1.09; U.uVignette.value = (gr.vignette ?? 0.32) * 0.6;
    U.uBloom.value = levelAt(this.level).bloom ? gr.bloom ?? 0.3 : 0; U.uBloomTh.value = gr.threshold ?? 0.9;
  }

  updateKey(center = this._shadowCenter) {
    this.key.target.position.copy(center);
    this.key.position.copy(center).addScaledVector(this._keyDir, 30);
  }

  resize(w, h) {
    w = w || this.canvas.clientWidth || window.innerWidth;
    h = h || this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    const pr = this.renderer.getPixelRatio();
    this.finish.uniforms.uRes.value.set(w * pr, h * pr);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }

  render(dt = 0, time = 0, boilFps = 12) {
    this.sky.position.copy(this.camera.position);
    clayGlobals.uClayTime.value = boilFps > 0 ? Math.floor(time * boilFps) : 0;
    this.finish.uniforms.uTime.value = time;
    { const P = this.renderer.info.programs; if (P && P.length !== this._progs) { for (const p of P) if (!p.kept) { p.kept = true; p.usedTimes++; } this._progs = P.length; } }      // a shader that was made once stays: making it again at the next round is a hitch
    if (LITE.on) { const r = this.renderer; r.toneMappingExposure = this.exposure * (1 + (this.flash || 0) * 0.35); if (this.every > 1 && (this._n = (this._n || 0) + 1) % this.every === 0) r.shadowMap.needsUpdate = true; r.render(this.scene, this.camera); return; }
    if (this.post) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }
}
