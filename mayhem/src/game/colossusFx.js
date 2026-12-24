// What COLOSSUS looks and sounds like: the lumps, the well, the clay on people's bodies, the giant's clock and crown.
// Everything here only reads the rules (colossus.js); nothing it does can change a round.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { CrownMesh } from './hype.js';
import { COL } from './colossus.js';
import { RoadFx } from './roadFx.js';
import { HeadsFx } from './headsFx.js';
import { FeastFx } from './feastFx.js';
import { BeBeastFx } from './bebeastFx.js';
import { RaiseFx } from './raiseFx.js';
import { WishesFx } from './wishesFx.js';

const RAW = 0xc07a4a, _v = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const clay = (color, kind) => makeClayMaterial({ color, scale: 6, boil: false, ...(kind ? { kind } : {}) });

/** a pinched ball of clay */
let LUMP = null;
function lumpGeo() {
  if (LUMP) return LUMP; const g = new THREE.IcosahedronGeometry(0.17, 3), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i); const n = _v.clone().normalize(), k = 1 + 0.13 * Math.sin(n.x * 5.1 + n.y * 3.3) * Math.cos(n.z * 4.7 - n.y * 2) + 0.05 * Math.sin(n.y * 11 + n.x * 7); _v.multiplyScalar(k); _v.y *= 0.88; a.setXYZ(i, _v.x, _v.y, _v.z); }
  g.computeVertexNormals(); return (LUMP = g);
}

/** the ring on the ground under the giant: it runs out with his clock */
function clockMat(color) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uF: { value: 1 }, uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uHot: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uF, uT, uHot; uniform vec3 uC;
      void main(){ float r = length(vP), a = atan(vP.x, vP.y) / 6.28318; a = a < 0.0 ? a + 1.0 : a;
        float band = smoothstep(0.74, 0.76, r) * smoothstep(1.0, 0.98, r), on = step(a, uF), line = smoothstep(0.93, 0.95, r) * band;
        vec3 c = mix(uC, vec3(1.0, 0.25, 0.12), uHot * (0.5 + 0.5 * sin(uT * 18.0)));
        gl_FragColor = vec4(mix(c, vec3(1.0), 0.85 * line), band * mix(0.22, 0.95, on));
        #include <colorspace_fragment>
      }` });
}

export class ColossusFx {
  constructor(g, rules) {
    this.g = g; this.R = rules; this.root = new THREE.Group(); g.scene.add(this.root); this.t = 0; this.look = new Map(); this.waves = []; this.chain = new Map(); this.dryT = 0;
    const N = COL.max + 8; this.mesh = new THREE.InstancedMesh(lumpGeo(), makeClayMaterial({ color: 0xffffff, kind: 'toy', scale: 5, boil: false }), N);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; this.root.add(this.mesh);
    this._well(); this.crown = new CrownMesh(g.scene); this.crown.big = true;
    this.disc = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 72), clockMat(0xffffff)); this.disc.rotation.x = -Math.PI / 2; this.disc.visible = false; this.disc.renderOrder = 2; this.root.add(this.disc);
    this.road = rules.boss ? new RoadFx(this, lumpGeo(), clockMat) : null;
    this.heads = new HeadsFx(this); this.feast = rules.raises ? new RaiseFx(this) : rules.turns ? new BeBeastFx(this) : rules.wishes ? new WishesFx(this) : rules.feast ? new FeastFx(this) : null;
    for (const f of rules.fighters) this.skin(f);
  }
  colorOf(slot) { return slot < 0 ? RAW : this.R.fighters.find((f) => f.slot === slot)?.color.getHex() ?? RAW; }

  // ------------------------------------------------------------------ the well: a clay mouth that swells before it spits
  _well() {
    const W = this.R.well, G = (this.well = new THREE.Group()); G.position.set(W.x, W.y, W.z);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.15, 14, 40), clay(0x9a5230)); lip.rotation.x = Math.PI / 2; lip.scale.z = 0.8; lip.position.y = 0.07;
    const in0 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 36), clay(0x4a2414)); in0.position.y = 0.06;
    this.belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), clay(RAW)); this.belly.position.y = 0.05; this.belly.scale.set(1, 0.2, 1);
    this.glow = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.94, 48), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false })); this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = 0.035;
    for (const m of [lip, in0, this.belly]) { m.castShadow = true; m.receiveShadow = true; } G.add(lip, in0, this.belly, this.glow); this.root.add(G); this.bel = 0.2;
  }

  /** other people's clay shows on his body */
  skin(f) { const S = this.R.clay.get(f)?.skin; if (S) f.clay?.patches(S.map((s) => this.colorOf(s))); }

  // ------------------------------------------------------------------ the rules' events: one sound, one look each
  event(e) {
    if (this.feast?.event(e)) return true;
    const g = this.g, A = g.audio, V = g.vfx, ui = g.ui, f = e.f, c = f?.center(_v), css = f && '#' + f.color.getHexString();
    switch (e.type) {
      case 'chip': this.skin(f); A.play('splat', { pos: c, vol: Math.min(0.9, 0.35 + 0.14 * e.n), pitch: e.giant ? 0.75 : 1.25 }); V.chunks(c.x, c.y, c.z, f.color.getHex(), 3 + e.n * 2); if (!g.attract) ui?.toastAt?.({ x: c.x, y: c.y + (e.giant ? 1.2 : 0.5), z: c.z }, `-${e.n}`, 'dmg'); return true;
      case 'spent': this.skin(f); return true;
      case 'splash': this.skin(f); A.play('gulp', { vol: 0.5, pitch: 0.8 }); return true;
      case 'scoop': {
        const K = this.chain.get(f) || { n: 0, t: -9 }; K.n = this.t - K.t < 0.9 ? Math.min(K.n + 1, 12) : 0; K.t = this.t; this.chain.set(f, K); this.skin(f);
        A.play('pop', { pos: c, vol: f.isBot ? 0.28 : 0.55, pitch: 0.85 + 0.07 * K.n }); f.anim?.faces?.push?.('happy', 0.5, 2); V.puff(e.x, e.y, e.z, { count: 2, color: this.colorOf(e.from), size: 0.13, speed: 1.2 }); f._szV = (f._szV || 0) + 1.3;      // a bite: the body bulges
        if (e.n === COL.target - 3 && !this.R.giant && !g.attract) { ui?.toast?.(f, '3 TO GO!', 'score'); A.play('bell', { vol: 0.55, pitch: 1.3 }); } return true; }
      case 'well': { const W = this.R.well; A.play('gulp', { pos: W, vol: 0.55, pitch: 0.7 }); A.play('pop', { pos: W, vol: 0.6, pitch: 0.6 }); V.puff(W.x, W.y + 0.3, W.z, { count: 6, color: RAW, size: 0.26, speed: 2.6 }); this.spit = 1; return true; }
      case 'dry': V.puff(e.x, e.y, e.z, { count: 3, color: 0xcbb59a, size: 0.16, speed: 0.8 }); return true;
      case 'rise': this.skin(f); this.beats = 0; A.play('bell', { vol: 0.9, pitch: 0.55 }); if (!g.attract) { ui?.hype?.({ p: 12, key: 'rise', text: e.final ? 'LAST STAND!' : 'SOMETHING IS GROWING…', sub: e.final ? `time is up · ${f.def.name} is the biggest` : 'get away from it' }, f); ui?.colossus?.('rise', f); } return true;
      case 'colossus': {
        A.play('explosion', { pos: c, vol: 0.7, pitch: 0.55 }); A.play('crowd_cheer', { vol: 1 }); g.camera.shake(0.6); g.camera.punch(0.12); V.confetti(c, 40); this.max = this.R.n(f);
        if (!g.attract) { ui?.hype?.({ p: 13, key: 'colossus', text: this.feast ? `${f.def.name.toUpperCase()} IS A GIANT!` : `${f.def.name.toUpperCase()} IS THE COLOSSUS!`, sub: this.feast ? this.feast.giantSub(f) : `${Math.round(e.hold)} seconds to bring it down` }, f); ui?.colossus?.('on', f); } if (!f.isBot) g.rumble?.(f, 1, 260); return true; }
      // the last seconds count down over his head: that is where everyone looks
      case 'clock': if (e.left <= 5) { A.play('countdown_tick', { vol: 0.95, pitch: 1 + 0.08 * (5 - e.left) }); if (!g.attract) { f.headPos(_p); ui?.toastAt?.({ x: _p.x, y: _p.y + 1, z: _p.z }, String(e.left), 'tick'); } } else A.play('countdown_tick', { vol: 0.35, pitch: 0.8 }); return true;
      case 'toppled': {
        this.skin(f); A.play('land_heavy', { pos: c, vol: 1, pitch: 0.5 }); A.play('crowd_cheer', { vol: 1 }); A.play('splat', { pos: c, vol: 1, pitch: 0.6 }); g.camera.shake(0.8); g.camera.punch(0.14); g.hitStop?.(0.09); V.chunks(c.x, c.y + 0.6, c.z, f.color.getHex(), 26);
        if (!g.attract) { ui?.colossus?.('off', f); ui?.hype?.({ p: 14, key: 'toppled', text: this.feast ? 'GIANT DOWN!' : 'COLOSSUS DOWN!', sub: e.by ? `${e.by.def.name} did it · clay for everyone` : 'clay for everyone' }, e.by || f); } if (e.by && !e.by.isBot) g.rumble?.(e.by, 1, 260); return true; }
      case 'reign': if (!g.attract) ui?.colossus?.('off', f); return true;
    }
    return this.heads.event(e) || this.road?.event(e) || false;
  }
  /** a ring of clay dust rolls out (the roar, a footfall) */
  shock(f, S) {
    const c = f.center(_v), y = c.y - 0.6, g = this.g, roar = S.what === 'roar'; g.sigs.wave(c.x, y + 0.08, c.z, 0, 6.283, S.r, roar ? f.color.getHex() : 0xe8d3a8); g.camera.shake(roar ? 0.5 : 0.32);
    for (let i = 0; i < (roar ? 18 : 10); i++) { const a = i / (roar ? 18 : 10) * 6.283; g.vfx.puff(c.x + Math.sin(a) * 0.9, y + 0.1, c.z + Math.cos(a) * 0.9, { count: 1, color: 0xb89a6c, size: 0.3, speed: 3.4, flat: true }); }
    if (!roar) g.audio.play('stamp', { pos: c, vol: 0.85, pitch: 0.7 });
  }

  // ------------------------------------------------------------------ once a drawn frame
  update(dt) {
    const g = this.g, R = this.R; this.t += dt; this._lumps(dt); this.heads.update(dt); this.road?.update(dt); this.feast?.update(dt);
    // the well swells up in the last second and a half
    const w = R.wellT, near = w < 1.5 && g.match?.state === 'fight' ? 1 - w / 1.5 : 0, pot = Math.min(1, R.pot / 10); this.spit = Math.max(0, (this.spit || 0) - dt * 2.5);
    const want = 0.2 + 0.35 * pot + near * (0.5 + 0.12 * Math.sin(this.t * 26)) - 0.3 * this.spit; this.bel += (want - this.bel) * Math.min(1, dt * 14); this.belly.scale.set(1 - 0.12 * near, Math.max(0.06, this.bel), 1 - 0.12 * near); this.glow.material.opacity = near * 0.75; this.glow.scale.setScalar(1 + 0.5 * (1 - near));
    const G = R.giant || R.rising?.f, up = !!R.giant; this.crown.update(dt, up ? G : null, this.t); this.disc.visible = !!G && G.alive;
    if (G) {
      const c = G.center(_v), y = R.env.floor(c.x, c.y + 0.4, c.z, 8), U = this.disc.material.uniforms; this.disc.visible &&= y !== null; this.disc.position.set(c.x, (y ?? 0) + 0.05, c.z);
      const s = up ? 2.15 : 2.15 * Math.min(1, R.rising.t / COL.rise); this.disc.scale.setScalar(Math.max(0.01, s)); U.uF.value = up ? Math.max(0, R.hold / R.holdMax) : 1; U.uC.value.copy(G.color); U.uT.value = this.t; U.uHot.value = up && R.hold < 5 ? 1 : 0;
      if (R.rising) { const b = Math.floor(R.rising.t / 0.38); if (b !== this.beats) { this.beats = b; const p = G.center(_p); g.audio.play('stamp', { pos: p, vol: 0.9, pitch: 0.75 + 0.14 * b }); g.camera.shake(0.18 + 0.1 * b); g.vfx.puff(p.x, p.y - 0.5, p.z, { count: 8, color: G.color.getHex(), size: 0.3, speed: 3, flat: true }); } }
    }
  }
  _lumps(dt) {
    let k = 0; const L = this.R.lumps, seen = new Set(), C = this.mesh.instanceColor.array;
    for (const l of L) {
      if (k >= this.mesh.instanceMatrix.count) break; seen.add(l.id); let o = this.look.get(l.id); if (!o) this.look.set(l.id, (o = { x: l.x, y: l.y, z: l.z, sq: 0, a: l.id * 2.4, was: false }));
      const vx = (l.x - o.x) / Math.max(dt, 1e-3), vy = (l.y - o.y) / Math.max(dt, 1e-3), vz = (l.z - o.z) / Math.max(dt, 1e-3), sp = Math.hypot(vx, vy, vz); o.x = l.x; o.y = l.y; o.z = l.z;
      if (l.landed && !o.was) o.sq = 1; o.was = l.landed; o.sq = Math.max(0, o.sq - dt * 3.2); if (!l.landed) o.a += dt * 7;
      const left = COL.lie - l.lie, pop = Math.min(1, l.age * 9), dry = l.landed && left < 3 ? 0.55 + 0.45 * (left / 3) + 0.1 * Math.abs(Math.sin(this.t * 9)) : 1, big = pop * dry * (l.from < 0 ? 0.95 : 1.05);
      if (l.home && !l.to) { const w = 0.5 + 0.5 * Math.sin(this.t * 9 + l.id); _q.setFromAxisAngle(UP, Math.atan2(vx, vz)); _s.set(big * (1.1 - 0.15 * w), big * (0.75 + 0.35 * w), big * (1.35 - 0.45 * w)); _m.compose(_p.set(l.x, l.y - 0.04 + 0.05 * w, l.z), _q, _s); this.mesh.setMatrixAt(k, _m); _c.set(this.colorOf(l.from)); C[k * 3] = _c.r; C[k * 3 + 1] = _c.g; C[k * 3 + 2] = _c.b; k++; continue; }      // it crawls home like a caterpillar
      const q = 0.38 * o.sq * Math.cos((1 - o.sq) * 11), hop = l.landed ? 0.035 * Math.abs(Math.sin(this.t * 3 + l.id * 1.7)) : 0;
      if (l.to && sp > 2) { _p.set(vx, vy, vz).normalize(); _q.setFromUnitVectors(UP, _p); const e = Math.min(1.7, 1 + sp * 0.08); _s.set(big / Math.sqrt(e), big * e, big / Math.sqrt(e)); }     // pulled out like chewing gum
      else { _q.setFromAxisAngle(_p.set(Math.sin(l.id), l.landed ? 4 : 0.6, Math.cos(l.id * 1.3)).normalize(), o.a); _s.set(big * (1 + q * 0.6), big * (1 - q), big * (1 + q * 0.6)); }
      _m.compose(_p.set(l.x, l.y - 0.02 + hop, l.z), _q, _s); this.mesh.setMatrixAt(k, _m); _c.set(this.colorOf(l.from)); if (l.landed && left < 3) _c.lerp(_v2, 0.6 * (1 - left / 3)); C[k * 3] = _c.r; C[k * 3 + 1] = _c.g; C[k * 3 + 2] = _c.b; k++;
    }
    for (const id of this.look.keys()) if (!seen.has(id)) this.look.delete(id);
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
  dispose() { this.feast?.dispose(); this.heads.dispose(); this.road?.dispose(); this.g.scene.remove(this.root, this.crown.group); for (const f of this.R.fighters) f.clay?.patches([]); this.mesh.dispose(); this.disc.geometry.dispose(); this.disc.material.dispose(); }
}
const _v2 = new THREE.Color(0xb9a68c);
