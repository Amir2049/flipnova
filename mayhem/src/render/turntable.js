// The workshop table: one fighter on a turning clay disc, alone in the picture while the game behind it waits. He is the
// real model with the real animator; he shows what he was just given (a new head taunts, new legs run, new arms cheer).
import * as THREE from 'three';
import { makeClayMaterial } from './clayMaterial.js';
import { Animator } from '../game/animator.js';
import { personaOf, partOf, charDef } from '../game/mix.js';

const clay = (hex, o = {}) => makeClayMaterial({ color: hex, scale: 3, boil: false, ...o });
export class Turntable {
  constructor(g) {
    this.g = g; const S = (this.scene = new THREE.Scene()); S.background = new THREE.Color(0x3f9fd0); S.fog = new THREE.Fog(0x3f9fd0, 5.5, 11); S.environment = g.stage.envTex; S.environmentIntensity = 0.42;
    const K = new THREE.DirectionalLight(0xfff0d8, 3.1); K.position.set(-2.2, 4.2, 3.4); K.castShadow = true; K.shadow.mapSize.set(1024, 1024); Object.assign(K.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 11 }); K.shadow.bias = -0.0006; K.shadow.normalBias = 0.02; const R = new THREE.DirectionalLight(0xbfe0ff, 1.7); R.position.set(2.6, 1.8, -2.4); S.add(K, R, new THREE.HemisphereLight(0xe6f2ff, 0xc08a58, 1.05));
    const add = (geo, mat, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s); m.castShadow = o.cast !== false; m.receiveShadow = true; (o.on || S).add(m); return m; };
    add(new THREE.CylinderGeometry(9, 9, 0.4, 64), clay(0xf0b54a, { scale: 1.1 }), 0, -0.42, 0, { cast: false });                                    // the table
    this.disc = new THREE.Group(); S.add(this.disc); add(new THREE.CylinderGeometry(0.86, 0.92, 0.2, 56), clay(0xd0562f), 0, -0.12, 0, { on: this.disc }); add(new THREE.TorusGeometry(0.84, 0.06, 14, 56), clay(0xf7ead0), 0, -0.03, 0, { on: this.disc, r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(new THREE.SphereGeometry(0.055, 14, 10), clay(i % 2 ? 0xffc22e : 0x3d8bff), Math.sin(a) * 0.9, -0.12, Math.cos(a) * 0.9, { on: this.disc }); }
    // what lies about on such a table: lumps, a rolled sausage, a rolling pin, a wire loop
    const cols = [0xe8473a, 0x3d8bff, 0x4ad15a, 0xffc22e, 0x9a5fd0, 0xf5efe2]; [[-1.75, 0.15, 0.2, 0.34], [-1.35, 0.03, 1.05, 0.2], [1.5, 0.1, -0.7, 0.32], [1.95, 0.02, 0.35, 0.22], [-2.3, 0.05, -0.9, 0.26], [1.2, -0.04, 1.2, 0.17]].forEach(([x, y, z, r], i) => add(new THREE.IcosahedronGeometry(r, 5), clay(cols[i], { scale: 2.2 }), x, y, z, { s: [1.1, 0.86, 1] }));
    add(new THREE.CapsuleGeometry(0.09, 1.1, 8, 20), clay(0x4ad15a), 1.75, -0.12, 1.25, { r: [0, 0.5, Math.PI / 2] }); add(new THREE.CylinderGeometry(0.15, 0.15, 1.3, 28), clay(0xb87a42), -1.6, -0.06, -1.7, { r: [0, 0.35, Math.PI / 2] }); add(new THREE.CapsuleGeometry(0.06, 1.9, 6, 14), clay(0xe8473a), -1.6, -0.06, -1.7, { r: [0, 0.35, Math.PI / 2] });
    this.cam = new THREE.PerspectiveCamera(27, 1, 0.1, 40); this.t = 0; this.yaw = 0; this.turn = 0; this.spin = 0; this.held = false; this.show = null; this.queue = null; this.at = 0.27; this.lift = 0;
  }
  /** put this one on the disc. part: what is new about him (h b a l), or null */
  put(key, part = null, quiet = false) {
    const old = this.model; if (this.key === key && old) { if (part) this._act(part); return; } this.key = key; const m = this.g.assets.character(key, charDef(key).palettes[0]); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); this.disc.add(m);
    this.anim = new Animator(m, { scale: 1, style: partOf(key, 'l') === 'relampago' ? 'flyer' : 'brawler', stepFps: this.g.settings.stopMotion, persona: key }); this.P = personaOf(key); this.model = m; if (old) old.removeFromParent();
    if (old) this.anim.squashV = quiet ? 2 : 4.6; if (part) this._act(part); else this.show = null; this._pose(1 / 30);
  }
  _act(part) {
    const F = this.anim.faces; if (part === 'h') { this.show = { name: 'taunt', t: 0, dur: Math.min(3, this.P.taunt.dur) }; } else if (part === 'l') this.show = { name: 'run', t: 0, dur: 1.7 }; else if (part === 'a') this.show = { name: 'win', t: 0, dur: 1.8 }; else { this.show = null; this.anim.squashV -= 7; F.push('jawdrop', 0.7, 7); }
  }
  /** a kick for the disc: full turns come from changing everything at once */
  whirl(v = 9) { this.spin = v; }
  _pose(dt) {
    this.model.position.set(0, 0, 0); this.model.quaternion.identity();      // the animator adds hops and spins to where he stands
    const s = this.show, run = s?.name === 'run', k = run ? Math.min(1, s.t * 5, (s.dur - s.t) * 4) : 0;
    this.anim.update(dt, { act: s && !run ? { name: s.name, t: s.t } : null, speed: 7 * k, maxSpeed: 6.5, grounded: true, vy: 0, gear: k, runGas: k, stick: k, skid: 0, idleT: 0, fight: 0, hurt: 0, accel: k, alive: true, side: 1, lookYaw: 0, yaw: 0, headTwist: 0, hipTwist: 0, punchMs: 1e6, grabMs: 1e6, throwMs: 1e6, falling: 0, fuse: 9, laugh: 0, gloat: 0, grudge: 0, surprise: 0 });
  }
  update(dt) {
    this.t += dt; if (this.show && (this.show.t += dt) >= this.show.dur) this.show = null;
    // it sways so his face stays in sight; a kick or a finger turns it all the way round
    if (!this.held) { this.spin *= Math.exp(-dt * 1.7); if (Math.abs(this.spin) < 0.6) { this.spin = 0; const home = Math.round(this.yaw / (2 * Math.PI)) * 2 * Math.PI + 0.42 * Math.sin(this.t * 0.55); this.yaw += (home - this.yaw) * (1 - Math.exp(-dt * 2.4)); } else this.yaw += this.spin * dt; }
    this.disc.rotation.y = this.yaw; if (this.model) this._pose(dt);
  }
  render() {
    const st = this.g.stage, w = st.w, h = st.h, C = this.cam; C.aspect = w / h; const far = Math.max(5.5, 3.4 / Math.min(1, C.aspect * 0.62)); C.position.set(0, 1.35, far); C.lookAt(0, 0.6 + this.lift, 0); C.setViewOffset(w, h, (0.5 - this.at) * w, 0, w, h); C.updateProjectionMatrix();
    const R = st.renderer; R.setRenderTarget(null); R.render(this.scene, C);
  }
  dispose() { this.scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.model = null; }
}
