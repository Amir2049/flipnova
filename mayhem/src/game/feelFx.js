// How the feel of the bodies looks and sounds (rules and numbers: feel.js). Looks only: it reads the match and never changes it.
//   the scream    a man in the air screams as long as he flies fast, and is cut short by the floor (spaz_node.cc UpdateForGameLOD "fall sound")
//   the bump      a thud in three sizes, stars, a face
//   the burst     he comes apart. The models were sculpted lump by lump on the same bones (mixModel.js), so the pieces are the man himself:
//                 for that moment his bones are led by six loose pieces, which bounce; no new shape, and the replay shows it too
//   the ice       white-blue splinters and a crash instead of a splat; the pieces are the man
//   the box       pops up, blinks, goes in a puff; what it gave blinks over his head for the last two seconds (ui.js wornUi) and goes with a falling tone
//   the curse     ticks, faster and faster
//   TNT           a second boom, splinters, a shaking picture
import * as THREE from 'three';
import { LITE } from '../render/lite.js';
import { voiceOf } from './voice.js';
import { FEEL } from './feel.js';
import { POWERUP_COLOR } from './powerups.js';
// the joints that can give, with the chance they do (feel.js parts: neck, waist, shoulder and hip, elbow and knee)
const JOINTS = { spine: 1, neck: 0, upperarmL: 2, upperarmR: 2, thighL: 2, thighR: 2, forearmL: 3, forearmR: 3, shinL: 3, shinR: 3 }, ALL = ['hips', ...Object.keys(JOINTS)], RAD = { hips: 0.24, spine: 0.24, neck: 0.12, upperarmL: 0.09, upperarmR: 0.09, thighL: 0.1, thighR: 0.1, forearmL: 0.08, forearmR: 0.08, shinL: 0.09, shinR: 0.09 };
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
/** a soft round light */
function halo() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), G = x.createRadialGradient(32, 32, 1, 32, 32, 32); G.addColorStop(0, '#fff'); G.addColorStop(0.35, '#999'); G.addColorStop(0.7, '#2a2a2a'); G.addColorStop(1, '#000'); x.fillStyle = G; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export class FeelFx {
  constructor(g) { this.g = g; this.cries = new Map(); this.apart = new Map(); this.said = -99; g.onFeel = (...a) => this.hear(...a); }
  clear() { for (const [f, L] of this.apart) this._whole(f, L); this.apart.clear(); this.cries.clear(); this.rip = null; for (const L of this.flares || []) { L.t = 0; L.m.visible = false; } }
  hear(ev, f, x, how) {
    const g = this.g, A = g.audio, V = g.vfx;
    if (ev === 'bump') {
      const c = f.center(_p), n = x; A.play('body_impact', { pos: c, vol: Math.min(1, 0.55 + 0.12 * n), pitch: n > 5 ? 0.62 : n > 3 ? 0.75 : 0.95 }); if (n > 3) A.play('land_heavy', { pos: c, vol: 0.7, pitch: 0.8 }); V.stars(c, n > 3 ? 6 : 3); V.puff(c.x, c.y - 0.2, c.z, { count: 5, color: 0xd9c49a, size: 0.24, speed: 2.2, flat: true });
      f.anim.faces.push('ouch', 0.9, 6); if (n > 3) { g.camera.shake(0.22); f.hitFlash = 1; } g.rumble(f, Math.min(1, 0.4 + 0.1 * n), 120);
    } else if (ev === 'burst') this._burst(f, x, how);
    else if (ev === 'shieldDown') { const c = f.center(_p); A.play('crate_break', { pos: c, vol: 0.7, pitch: 1.6 }); A.play('powerup_pickup', { pos: c, vol: 0.4, pitch: 0.6 }); this._sparks(c, LITE.on ? 8 : 22, 0x8fd2ff); }
    else if (ev === 'over') { if (f.alive) A.play('powerup_pickup', { pos: f.center(_p), vol: 0.45, pitch: 0.55 }); }
    else if (ev === 'boxGone') { const p = f.body.translation(); V.puff(p.x, p.y, p.z, { count: x ? 9 : 5, color: POWERUP_COLOR[f.pu] ?? 0xe8dcc0, size: 0.22, speed: 2 }); if (x) V.chunks(p.x, p.y, p.z, POWERUP_COLOR[f.pu] ?? 0xc98c4a, 6); A.play('pop', { pos: p, vol: 0.4, pitch: 0.9 }); }
    else if (ev === 'tnt') {
      const c = x.clone(); g.camera.shake(1); g.camera.punch(0.09); A.play('explosion', { pos: c, vol: 1, pitch: 0.72 }); V.chunks(c.x, c.y, c.z, 0xc0392b, LITE.on ? 8 : 16);
      g.later(0.25, () => { A.play('explosion', { pos: c, vol: 0.9, pitch: 0.55 }); V.explosion(c.x, c.y + 0.7, c.z, 0.6); g.camera.shake(0.5); }); g.later(0.4, () => { A.play('crate_break', { pos: c, vol: 0.9, pitch: 0.75 }); V.chunks(c.x, c.y + 0.4, c.z, 0x8a5a34, LITE.on ? 5 : 10); });
      if (!g.attract && f && !f.isBot && g.time - this.said > 20) { this.said = g.time; g.ui?.hype?.({ p: 6, key: 'tnt', text: 'KABOOM!', sub: 'red barrels are powder' }, f); }
    } else if (ev === 'light') this._light(x, how);
    else if (ev === 'blast') g.later(0.32, () => A.play('crate_hit', { pos: x, vol: 0.35, pitch: 0.8 }));      // what it threw up comes down again
  }

  // ------------------------------------------------------------------ the scream
  _cry(f, dt) {
    const g = this.g, L = this.cries.get(f), limp = f.odeI === undefined && f.ragdoll.active, v = limp ? f.ragdoll.velocity(_w) : f.body.linvel(), y = f.body.translation().y, s = v.x * v.x + v.y * v.y + v.z * v.z;
    const up = limp ? Math.abs(v.y) > 1.2 : (f.os ? !(f.os.footing > 0) : !f.grounded), fast = f.alive && !f.parked && !f.heldBy && up && Math.abs(v.y) > 0.3 && (s > 64 || (y < -1.2 && v.y < -4)) && (f.state === 'ko' || y < -1.2);
    if (L) { L.t += dt; if ((!up || !f.alive || f.parked) && L.t > 0.12) { g.audio.cut(L.v, f.alive ? 0.05 : 0.25); this.cries.delete(f); f.cryT = g.time; } else if (f.alive && L.t < 1.5) f.anim.faces.push('scared', 0.15, 6); return; }
    if (fast && g.time - (f.cryT ?? -9) > 1) { const v = g.audio.play('scream', { who: voiceOf(f), pos: f.center(_p), vol: 0.95 }); f.cryT = g.time; this.cries.set(f, { v, t: 0 }); }
  }

  // ------------------------------------------------------------------ a blast lights the floor, and the hot air over it ripples
  _light(c, big = 1) {
    const g = this.g, F = this.flares ||= []; let L = F.find((x) => x.t <= 0) || (F.length < 3 ? null : F.reduce((a, b) => (a.t < b.t ? a : b)));
    if (!L) { const m = new THREE.Mesh(this.disc ||= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.round ||= halo(), color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 2; g.scene.add(m); F.push((L = { m, t: 0 })); }
    const land = g.arena.edgeDistance(c.x, c.z) > -0.5 && c.y < 3; L.t = land ? 0.42 : 0; L.big = big; L.m.visible = land; L.m.position.set(c.x, 0.06, c.z); if (!LITE.on && g.settings.shake > 0) this.rip = { p: new THREE.Vector3(c.x, c.y, c.z), t: 0, k: Math.min(1.3, big) };
  }
  _hot(dt) {
    const g = this.g; for (const L of this.flares || []) { if (L.t <= 0) continue; L.t -= dt; const u = Math.max(0, L.t / 0.42); L.m.visible = L.t > 0; L.m.material.opacity = u * u * 0.85; L.m.scale.setScalar(L.big * (7.5 - 2.5 * u)); }
    const U = g.stage.finish?.uniforms.uRipple?.value, R = this.rip; if (!U) return; if (!R) { U.w = 0; return; } R.t += dt; if (R.t > 0.38) { this.rip = null; U.w = 0; return; } const u = R.t / 0.38, q = _p.copy(R.p).project(g.stage.camera); U.set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5, 0.03 + 0.26 * u * R.k, (1 - u) * R.k * Math.min(1, g.settings.shake));
  }
  /** the curse ticks, faster and faster (spaz.py curse: the ticking of the node) */
  _tick(f, dt) { const t = f.buffs?.curseT ?? 0; if (!(t > 0) || !f.alive) { f.tickT = 0; return; } if ((f.tickT = (f.tickT || 0) - dt) > 0) return; f.tickT = 0.09 + 0.09 * t; this.g.audio.play('countdown_tick', { pos: f.center(_p), vol: 0.55, pitch: 1.7 - 0.12 * t }); }
  /** the round is won: the people behind take pictures (their little lamps go off) */
  _photos(dt) {
    const g = this.g, m = g.match, S = g.arena.venue?.set.folkSeats; if (!S?.length || g.attract || m?.state !== 'roundEnd' || !m.winner || m.endT < 1.1 || !(dt > 0)) return; const r = g.vfx.rng; if (r.next() > dt * 11) return;
    const s = S[Math.floor(r.next() * S.length)]; g.vfx.emit('fire', { x: s.x, y: s.y + 1.25 * s.s, z: s.z + 0.4, size: 0.5 + 0.25 * r.next(), life: 0.09, drag: 0, grow: 0, color: 0xffffff }); if (r.next() < 0.35) g.audio.play('ui_click', { vol: 0.25, pitch: 2.4 });
  }

  // ------------------------------------------------------------------ in pieces
  _sparks(c, n, color) { const V = this.g.vfx, r = V.rng; for (let i = 0; i < n; i++) { const a = r.range(0, 6.283), s = r.range(2, 6); V.emit('fire', { x: c.x, y: c.y, z: c.z, vx: Math.cos(a) * s, vy: r.range(-1, 5), vz: Math.sin(a) * s, size: r.range(0.04, 0.08), life: r.range(0.25, 0.6), grav: 9, drag: 1, color, grow: 0 }); } }
  _burst(f, at, how = 'blast') {
    const g = this.g, B = f.anim.bones, R = g.vfx.rng; if (this.apart.has(f) || !B.hips || !B.neck) return; const c = f.center(new THREE.Vector3()), o = at || c, L = { t: 0, how, rest: ALL.filter((n) => B[n]).map((n) => [B[n], B[n].position.clone(), B[n].quaternion.clone()]), P: null, c, o: new THREE.Vector3(o.x, o.y, o.z) };
    let P = FEEL.parts[how] || FEEL.parts.blast; if (how === 'punch' && R.next() > 0.7) P = FEEL.parts.waist; L.names = ['hips', ...Object.keys(JOINTS).filter((n) => B[n] && R.next() < P[JOINTS[n]])]; if (L.names.length < 2) L.names.push('neck');
    this.apart.set(f, L); if (how === 'ice') { L.ice = true; g.audio.play('crate_break', { pos: c, vol: 1, pitch: 1.45 }); g.audio.play('crate_break', { pos: c, vol: 0.7, pitch: 1.9 }); g.vfx.chunks(c.x, c.y, c.z, 0xcdeeff, LITE.on ? 10 : 24); g.vfx.burst(c.x, c.y, c.z, 0xbfe8ff); g.stage.flash = 0.5; g.camera.shake(0.45); g.hitStop(0.08); return; }
    g.audio.play('splat', { pos: c, vol: 1, pitch: 0.8 }); g.audio.play('pop', { pos: c, vol: 1, pitch: 0.55 }); g.vfx.chunks(c.x, c.y, c.z, f.clayColor('body'), LITE.on ? 6 : 12); for (let i = 0; i < 3; i++) g.vfx.marks?.add(c.x + R.range(-1, 1), c.z + R.range(-1, 1), f.clayColor('body'), 0.45);
  }
  _start(f, L) {
    const B = f.anim.bones, R = this.g.vfx.rng; f.model.updateMatrixWorld(true); L.P = L.names.map((n) => { const p = B[n].getWorldPosition(new THREE.Vector3()), q = B[n].getWorldQuaternion(new THREE.Quaternion()), d = p.clone().sub(L.o); d.y = Math.max(d.y, 0.2); d.normalize(); const k = n === 'hips' ? 4 : n === 'neck' ? 6 : 6.5;
      return { n, b: B[n], p, q, v: new THREE.Vector3(d.x * k + R.range(-1.6, 1.6), (n === 'neck' ? 9 : 6) + R.range(0, 2.4), d.z * k + R.range(-1.6, 1.6)), w: new THREE.Vector3(R.range(-1, 1), R.range(-0.5, 0.5), R.range(-1, 1)).normalize().multiplyScalar(n === 'hips' ? 5 : R.range(9, 15)), r: RAD[n], hit: 0 }; });
  }
  _pieces(f, L, dt) {
    const g = this.g; if (!L.P) this._start(f, L); L.t += dt; const h = Math.min(dt, 0.05);
    for (const P of L.P) {
      P.v.y -= 20 * h; P.p.addScaledVector(P.v, h); const a = P.w.length() * h; if (a > 1e-5) P.q.premultiply(_r.setFromAxisAngle(_u.copy(P.w).normalize(), a));
      if (P.v.y < 0 && P.p.y < 3) { const y = g.modeWorld?.floor(P.p.x, P.p.y + 0.6, P.p.z, 1.4); if (y !== null && y !== undefined && P.p.y < y + P.r) { P.p.y = y + P.r; if (P.v.y < -2) { P.hit++; const head = P.n === 'neck'; if (P.hit < 3) g.audio.play(head ? 'bomb_bounce' : 'land', { pos: P.p, vol: 0.6 / P.hit, pitch: 1.1 }); } P.v.y = P.v.y < -1.4 ? P.v.y * -0.42 : 0; P.v.x *= 0.72; P.v.z *= 0.72; P.w.multiplyScalar(0.6); } }
    }
    for (const P of L.P) { const b = P.b; b.parent.updateWorldMatrix(true, false); b.position.copy(b.parent.worldToLocal(_p.copy(P.p))); b.quaternion.copy(b.parent.getWorldQuaternion(_q).invert().multiply(P.q)); b.updateMatrixWorld(true); }
  }
  _whole(f, L) { for (const [b, p, q] of L.rest) { b.position.copy(p); b.quaternion.copy(q); } }

  update(dt) {
    this._hot(dt); this._photos(dt); if (this.g.slap?.on) for (const f of this.g.fighters) this._tick(f, dt);
    const g = this.g; if (g.slap?.on) for (const f of g.fighters) this._cry(f, dt); else if (this.cries.size) { for (const L of this.cries.values()) g.audio.cut(L.v, 0.05); this.cries.clear(); }
    for (const [f, L] of [...this.apart]) { if (!g.fighters.includes(f) || f.state !== 'ko' || !f.alive) { this._whole(f, L); this.apart.delete(f); } else this._pieces(f, L, dt); }
  }
}
