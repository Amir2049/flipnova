// Glow: the bright places of the picture, a quarter as wide and high, blurred twice across and down. (Before 9.0 it was
// sixteen looks around every pixel, and every bright spot stood there sixteen times.) Cheaper as well.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const PICK = `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uTh; varying vec2 vUv;
  vec3 one(vec2 o){ vec3 s = texture2D(tDiffuse, vUv + o * uPx).rgb; if (any(isnan(s)) || any(isinf(s))) return vec3(0.0); s = min(s, vec3(1.0)); float l = mix(max(s.r, max(s.g, s.b)), dot(s, vec3(0.2126, 0.7152, 0.0722)), 0.45); return s * smoothstep(uTh, 1.0, l); }
  void main(){ gl_FragColor = vec4((one(vec2(-1.0, -1.0)) + one(vec2(1.0, -1.0)) + one(vec2(-1.0, 1.0)) + one(vec2(1.0, 1.0))) * 0.25, 1.0); }`;
const BLUR = `uniform sampler2D tDiffuse; uniform vec2 uStep; varying vec2 vUv;
  void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227; c += (texture2D(tDiffuse, vUv + uStep * 1.385).rgb + texture2D(tDiffuse, vUv - uStep * 1.385).rgb) * 0.316; c += (texture2D(tDiffuse, vUv + uStep * 3.231).rgb + texture2D(tDiffuse, vUv - uStep * 3.231).rgb) * 0.0705; gl_FragColor = vec4(c, 1.0); }`;

export class GlowPass extends Pass {
  constructor(finish) {
    super(); this.needsSwap = false; this.finish = finish; const rt = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, ...uniforms }, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false });
    this.a = rt(); this.b = rt(); this.px = new THREE.Vector2(1, 1); this.pick = mat(PICK, { uPx: { value: this.px }, uTh: { value: 0.9 } }); this.blur = mat(BLUR, { uStep: { value: new THREE.Vector2() } }); this.quad = new FullScreenQuad(this.pick); finish.uniforms.tGlow.value = this.a.texture;
  }
  setSize(w, h) { const a = Math.max(2, Math.round(w / 4)), b = Math.max(2, Math.round(h / 4)); this.a.setSize(a, b); this.b.setSize(a, b); this.px.set(1 / w, 1 / h); }
  render(r, write, read) {
    if (!(this.finish.uniforms.uBloom.value > 0)) return; const Q = this.quad, S = this.blur.uniforms, go = (m, from, to) => { Q.material = m; m.uniforms.tDiffuse.value = from; r.setRenderTarget(to); Q.render(r); };
    this.pick.uniforms.uTh.value = this.finish.uniforms.uBloomTh.value; go(this.pick, read.texture, this.a); const x = 1 / this.a.width, y = 1 / this.a.height;
    for (const k of [1, 2.2]) { S.uStep.value.set(x * k, 0); go(this.blur, this.a.texture, this.b); S.uStep.value.set(0, y * k); go(this.blur, this.b.texture, this.a); }
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.pick.dispose(); this.blur.dispose(); this.quad.dispose(); }
}
