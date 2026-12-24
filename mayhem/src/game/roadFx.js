// What the Giant Road looks and sounds like on top of COLOSSUS (colossusFx.js): the ice, the steam, the whirlpool, the
// clay in a chick's beak, the clocks under the hunters who have grown. It reads the rules (road.js) and never changes them.
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { solid } from '../render/lite.js';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { ROAD } from './road.js';
const _v = new THREE.Vector3(), _p = new THREE.Vector3();

function whirlMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uA;
      void main(){ float r = length(vP), a = atan(vP.y, vP.x); float s = sin(a * 5.0 + r * 9.0 + uT * 9.0); float k = smoothstep(0.35, 0.75, s) * smoothstep(1.0, 0.8, r) * smoothstep(0.08, 0.2, r);
        gl_FragColor = vec4(mix(vec3(0.36, 0.2, 0.72), vec3(0.86, 0.76, 1.0), smoothstep(0.75, 1.0, s)), k * uA);
        #include <colorspace_fragment>
      }` });
}

export class RoadFx {
  constructor(fx, lumpGeo, clockMat) {
    this.fx = fx; this.g = fx.g; this.R = fx.R; this.t = 0; this.homeT = -9; this.homeN = 0; const root = fx.root;
    const G = GEO.ico(1, 1), a = G.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + 0.09 * Math.sin(a.getX(i) * 7 + a.getY(i) * 5) * Math.cos(a.getZ(i) * 6); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); }
    this.ice = new THREE.Mesh(G, solid({ color: 0xbfe9ff, emissive: 0x2f6f9a, emissiveIntensity: 0.25, transparent: true, opacity: 0.5, roughness: 0.12, metalness: 0.05, flatShading: true, depthWrite: false })); this.ice.visible = false; this.ice.renderOrder = 3; root.add(this.ice);
    this.whirl = new THREE.Mesh(new THREE.CircleGeometry(1, 64), whirlMat()); this.whirl.rotation.x = -Math.PI / 2; this.whirl.visible = false; this.whirl.renderOrder = 2; root.add(this.whirl);
    const mat = makeClayMaterial({ color: this.R.boss.color.getHex(), kind: 'toy', scale: 5, boil: false }); this.beak = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(lumpGeo, mat); m.visible = false; m.castShadow = true; root.add(m); return m; });
    this.rings = this.R.hunters.map((h) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 72), clockMat(h.color.getHex())); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 2; root.add(m); return m; });
  }
  say(p, text, sub, f) { if (!this.g.attract) this.g.ui?.hype?.({ p, key: 'road', text, sub }, f); }
  event(e) {
    const g = this.g, A = g.audio, V = g.vfx, ui = g.ui, f = e.f, c = f?.center(_v);
    switch (e.type) {
      case 'home': { this.homeN = this.t - this.homeT < 0.8 ? Math.min(8, this.homeN + 1) : 0; this.homeT = this.t; this.fx.skin(f); A.play('gulp', { pos: c, vol: 0.5, pitch: 0.6 + 0.05 * this.homeN }); V.puff(e.x, e.y, e.z, { count: 3, color: f.color.getHex(), size: 0.2, speed: 1.6 }); if (!g.attract) ui?.toastAt?.({ x: c.x, y: c.y + 1.2, z: c.z }, '+1', 'heal'); return true; }
      case 'stolen': A.play('pop', { pos: c, vol: 0.6, pitch: 1.6 }); return true;
      case 'thorns': A.play('crate_break', { pos: c, vol: 0.6, pitch: 1.6 }); if (!g.attract) ui?.toast?.(f, 'OUCH! NOT THE FRONT', 'dmg'); return true;
      case 'shell': A.play('crate_hit', { pos: c, vol: 0.9, pitch: 1.5 }); V.chunks(c.x, c.y + 0.5, c.z, 0xcdeeff, 5); this.hit = 1; return true;
      case 'cracked': A.play('crate_break', { pos: c, vol: 1, pitch: 1.2 }); A.play('explosion', { pos: c, vol: 0.5, pitch: 1.5 }); V.chunks(c.x, c.y + 0.6, c.z, 0xcdeeff, 26); g.camera.shake(0.5); g.hitStop?.(0.07); f.anim.faces.push('dizzy', 1.5, 8); this.say(10, 'THE ICE IS BROKEN!', 'now hit him', f); return true;
      case 'steam': A.play('bomb_fuse', { pos: c, vol: 1, pitch: 0.6 }); f.anim.faces.push('dizzy', ROAD.heat, 6); return true;
      case 'tide': A.play('splat', { vol: 0.8, pitch: 0.4 }); { const B = g.camera.bounds, x = e.side > 0 ? B.x[0] + 3 : B.x[1] - 3; for (let i = 0; i < 12; i++) V.puff(x, 0.2, B.z[0] + 2 + (B.z[1] - B.z[0] - 4) * i / 11, { count: 3, color: 0x9fe0f2, size: 0.4, speed: 2.4 }); } this.say(6, e.side > 0 ? '▶ WAVE! ▶' : '◀ WAVE! ◀', 'jump when it is there', null); return true;
      case 'whirl': A.play('gulp', { pos: c, vol: 1, pitch: 0.4 }); return true;
      case 'mob': A.play('pop', { pos: c, vol: 0.7, pitch: 0.7 }); return true;
      case 'mobdown': A.play('pop', { pos: e, vol: 0.8, pitch: 1.1 }); return true;
      case 'over': this.fx.skin(f); A.play('crowd_cheer', { vol: 1 }); g.camera.shake(0.4); this.say(11, 'OVER THE EDGE!', `that cost him ${e.n} clay`, e.by || f); return true;
      case 'back': A.play('land_heavy', { pos: c, vol: 1, pitch: 0.6 }); g.camera.shake(0.5); ui?.colossus?.('on', f); return true;
      case 'power': A.play('explosion', { pos: c, vol: 0.6, pitch: 0.7 }); A.play('crowd_cheer', { vol: 1 }); g.camera.shake(0.45); V.confetti(c, 30); this.fx.skin(f); this.say(12, 'GIANT AGAINST GIANT!', `${f.name} has ${e.t} seconds`, f); if (!f.isBot) g.rumble?.(f, 1, 260); return true;
      case 'unpower': this.fx.skin(f); A.play('pop', { pos: c, vol: 0.9, pitch: 0.5 }); V.chunks(c.x, c.y + 0.5, c.z, f.color.getHex(), 14); return true;
      case 'phase': A.play('explosion', { pos: c, vol: 0.8, pitch: 0.5 }); A.play('crowd_cheer', { vol: 0.7 }); g.camera.shake(0.7); g.hitStop?.(0.08); V.chunks(c.x, c.y + 0.6, c.z, f.color.getHex(), 22); f.anim.faces.push('roar', 1.3, 9); this.say(13, e.line, e.i === 1 ? 'one third is gone' : e.i === 2 ? 'the last third!' : 'finish him', f); ui?.colossus?.('on', f); return true;
      case 'apart': A.play('crate_break', { pos: c, vol: 1, pitch: 0.8 }); A.play('crowd_cheer', { vol: 1 }); g.camera.shake(0.7); V.chunks(c.x, c.y + 0.6, c.z, 0xf6efd2, 30); this.say(14, 'HE FELL APART!', 'take his bones before he does', f); return true;
      case 'halfminute': A.play('bell', { vol: 0.9 }); this.say(7, '30 SECONDS LEFT', '', null); return true;
      case 'beaten': this.fx.skin(f); A.play('land_heavy', { pos: c, vol: 1, pitch: 0.45 }); A.play('explosion', { pos: c, vol: 0.9, pitch: 0.6 }); A.play('crowd_cheer', { vol: 1 }); g.camera.shake(1); g.hitStop?.(0.14); V.chunks(c.x, c.y + 0.6, c.z, f.color.getHex(), 40); V.confetti(c, 80); ui?.colossus?.('off', f); if (e.by && !e.by.isBot) g.rumble?.(e.by, 1, 400); return true;
      case 'escaped': A.play('gulp', { vol: 1, pitch: 0.5 }); ui?.colossus?.('off', f); return true;
    }
    return false;
  }
  update(dt) {
    const R = this.R, B = R.boss, V = this.g.vfx; this.t += dt; const c = B.center(_v), x = c.x, y = c.y, z = c.z, on = B.alive;
    this.hit = Math.max(0, (this.hit || 0) - dt * 5); this.ice.visible = on && R.shell > 0; if (this.ice.visible) { const k = 0.6 + 0.4 * R.shell / (R.P.shell || 1), s = 1.18 + 0.12 * this.hit; this.ice.position.set(x, y + 0.42, z); this.ice.scale.set(s, 1.42 * (1 + 0.06 * this.hit), s); this.ice.material.opacity = 0.2 + 0.32 * k; this.ice.rotation.y = B.yaw || 0; }
    this.steamT = (this.steamT || 0) - dt; if (on && R.hot > 0 && this.steamT <= 0) { this.steamT = 0.07; V.puff(x, y + 1, z, { count: 3, color: 0xffffff, size: 0.36, speed: 2.6 }); }
    const w = R.pull, U = this.whirl.material.uniforms; U.uA.value += ((w ? (w.t > 2 ? 0.45 : 0.85) : 0) - U.uA.value) * Math.min(1, dt * 8); this.whirl.visible = U.uA.value > 0.02; U.uT.value = this.t; if (this.whirl.visible) { this.whirl.position.set(x, (R.env.floor(x, y + 0.4, z, 8) ?? 0) + 0.06, z); this.whirl.scale.setScalar(7.5); }
    let k = 0; for (const m of R.env.mobs?.() || []) for (let i = 0; i < (m.load || 0) && k < this.beak.length; i++, k++) { m.headPos(_p); const M = this.beak[k]; M.visible = true; M.position.set(_p.x, _p.y + 0.28 + 0.26 * i, _p.z); M.rotation.y = this.t * 2 + i; } for (; k < this.beak.length; k++) this.beak[k].visible = false;
    R.hunters.forEach((h, i) => { const t = R.powers.get(h), M = this.rings[i]; M.visible = !!t && h.alive; if (!M.visible) return; const p = h.center(_p), fy = R.env.floor(p.x, p.y + 0.4, p.z, 8); M.visible = fy !== null; M.position.set(p.x, (fy ?? 0) + 0.05, p.z); M.scale.setScalar(2.05); const q = M.material.uniforms; q.uF.value = t / ROAD.power; q.uT.value = this.t; q.uHot.value = t < 3 ? 1 : 0; });
  }
  dispose() { this.ice.geometry.dispose(); this.whirl.geometry.dispose(); this.whirl.material.dispose(); for (const r of this.rings) { r.geometry.dispose(); r.material.dispose(); } }
}
