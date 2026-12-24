// BEAST WISHES on the screen: the cloud over his head with what he wants in it, and the things themselves (fish that flop,
// a lamp that lights up whoever has it, flies, a light to dance in, an arrow over the one he thinks of). Only reads wishes.js.
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { solid } from '../render/lite.js';
import { FeastFx } from './feastFx.js';
import { FEAST } from './feast.js';
import { Pile, ball, cone, cyl } from '../render/shapes.js';

const _v = new THREE.Vector3(), up = (s) => String(s).toUpperCase(), glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const FISH = [0xff8a3a, 0x4ab0ff, 0xffd24a, 0xff6aa8];

function fish(c) { const P = new Pile(); P.add(ball(0.26, 16, 12), c, { scale: [0.6, 0.85, 1.25] }).add(ball(0.2, 12, 8), 0xfff3dc, { at: [0, -0.07, 0.05], scale: [0.6, 0.75, 1.3] }).add(cone(0.2, 0.3, 4), c, { at: [0, 0, -0.42], rot: [Math.PI / 2, 0, 0], scale: [0.35, 1, 1.2] }).add(cone(0.11, 0.2, 4), c, { at: [0, 0.24, -0.03], rot: [-0.5, 0, 0], scale: [0.35, 1, 1] }); for (const s of [-1, 1]) P.add(ball(0.066, 10, 8), 0xffffff, { at: [s * 0.13, 0.07, 0.2] }).add(ball(0.036, 8, 6), 0x1a1410, { at: [s * 0.175, 0.08, 0.225] }); return P.mesh(); }
function lamp() { const P = new Pile(); P.add(cyl(0.1, 0.13, 0.16), 0x7a4a2a, { at: [0, 0.32, 0] }).add(cyl(0.05, 0.05, 0.12), 0xd8a040, { at: [0, 0.44, 0] }).add(ball(0.07, 10, 8), 0xd8a040, { at: [0, 0.52, 0] }); const G = new THREE.Group(), b = new THREE.Mesh(ball(0.29, 22, 16), solid({ color: 0xfff2a0, emissive: 0xffc52a, emissiveIntensity: 1.5, roughness: 0.4 })), h = new THREE.Mesh(ball(0.6, 20, 14), glow(0xffe27a, 0.2)); h.name = 'halo'; G.add(b, h, P.mesh()); return G; }
function fly(gold) { const P = new Pile(), c = gold ? 0xffc52a : 0x2f8a4a; P.add(ball(0.15, 14, 10), c, { scale: [0.9, 0.85, 1.15] }).add(ball(0.11, 12, 8), gold ? 0xffe27a : 0x1f5a34, { at: [0, 0.03, 0.17] }); for (const s of [-1, 1]) P.add(ball(0.075, 10, 8), 0xff4a3a, { at: [s * 0.075, 0.07, 0.22] }); const G = new THREE.Group(); G.add(P.mesh()); const g = new THREE.CircleGeometry(0.2, 14); g.scale(0.62, 1, 1); g.translate(0, 0.18, 0); for (const s of [-1, 1]) { const w = new THREE.Mesh(g, glow(gold ? 0xfff2b0 : 0xe8f6ff, 0.75)); w.name = 'wing'; w.userData.s = s; w.position.set(s * 0.06, 0.1, 0); G.add(w); } if (gold) { const h = new THREE.Mesh(ball(0.34, 14, 10), glow(0xffd24a, 0.22)); h.name = 'halo'; G.add(h); } G.scale.setScalar(gold ? 1.45 : 1.25); return G; }
function person() { const P = new Pile(); P.add(ball(0.15, 14, 10), 0xffb08a, { at: [0, 0.24, 0] }).add(ball(0.15, 14, 10), 0x4a8aff, { at: [0, -0.02, 0], scale: [1, 1.2, 0.8] }); for (const s of [-1, 1]) P.add(ball(0.055, 8, 6), 0xffb08a, { at: [s * 0.2, 0.14, 0], scale: [1, 2.4, 1], rot: [0, 0, -s * 0.8] }).add(ball(0.06, 8, 6), 0x3a2a4a, { at: [s * 0.08, -0.24, 0], scale: [1, 1.8, 1] }).add(ball(0.03, 8, 6), 0x1a1410, { at: [s * 0.055, 0.26, 0.135] }); P.add(ball(0.04, 8, 6), 0x7a1a1a, { at: [0, 0.18, 0.135] }); return P.mesh(); }
function light() { const P = new Pile(); P.add(cyl(0.14, 0.2, 0.2), 0x5a4a6a, { at: [0, 0.3, 0], rot: [0.2, 0, 0] }); const G = new THREE.Group(), c = new THREE.Mesh(GEO.cone(0.34, 0.6, 20, 1, true), glow(0xffe25a, 0.6)); c.position.y = -0.05; const d = new THREE.Mesh(ball(0.34, 18, 8), glow(0xfff2a0)); d.position.y = -0.34; d.scale.y = 0.16; G.add(P.mesh(), c, d); return G; }

export class WishesFx extends FeastFx {
  constructor(fx) {
    super(fx); const R = this.R, id = R.W.id, root = fx.root; this.id = id; this.meshes = new Map(); this.flown = [];
    // the cloud: a big puff with two little ones down to his head; what he wants stands in front of it
    const C = (this.cloud = new THREE.Group()), P = new Pile(); for (const [x, y, r] of [[0, 0, 0.78], [-0.62, -0.05, 0.56], [0.62, -0.02, 0.58], [-0.3, 0.42, 0.5], [0.34, 0.4, 0.5], [0, -0.38, 0.56]]) P.add(ball(r, 20, 14), 0xffffff, { at: [x, y, -0.25], scale: [1, 1, 0.42] }); C.add(P.mesh()); this.dots = [0.2, 0.13].map((r) => { const m = new Pile().add(ball(r, 14, 10), 0xffffff).mesh(); root.add(m); return m; }); this.wish = new THREE.Group(); this.wish.position.z = 0.34; C.add(this.wish); root.add(C); this.cs = 0;
    const pic = { people: person, lamp, fish: () => fish(FISH[0]), dance: light, flies: () => fly(true) }[id]; if (pic) { const m = pic(); m.scale.multiplyScalar(id === 'flies' ? 1.15 : 1.35); if (id === 'fish') m.rotation.y = 1.2; this.wish.add(m); }
    if (id === 'lamp') { this.lampM = lamp(); this.lampM.scale.setScalar(1.25); root.add(this.lampM); }
    if (id === 'dance') { this.beam = new THREE.Mesh(GEO.cylinder(0.42, 1, 1, 36, 1, true), glow(0xffffff, 0.2)); this.beam.geometry.translate(0, 0.5, 0); const d = new THREE.CircleGeometry(1, 48), q = new THREE.RingGeometry(0.93, 1, 56); d.rotateX(-Math.PI / 2); q.rotateX(-Math.PI / 2); this.pool = new THREE.Mesh(d, glow(0xffffff, 0.45)); this.edge = new THREE.Mesh(q, glow(0xffffff, 0.95)); for (const m of [this.beam, this.pool, this.edge]) { m.renderOrder = 2; root.add(m); } }
    // the arrow over whoever matters (the one he wants, the one who has the lamp)
    const A = (this.arrow = new THREE.Group()), a = new THREE.Mesh(GEO.cone(0.34, 0.55, 4), glow(0xff3a4a)); a.rotation.x = Math.PI; A.add(a); A.visible = false; this.arrowM = a.material; root.add(A); this.pop = 0;
  }
  points() { const L = super.points(), S = this.R.spotL, l = this.R.lamp; if (this.cs > 0.3) { const C = this.cloud.position; L.push(new THREE.Vector3(C.x, C.y + 0.9, C.z), new THREE.Vector3(C.x + Math.sign(C.x - this.P.x), C.y, C.z)); } if (S) L.push(new THREE.Vector3(S.x, 0.3, S.z)); if (l && !l.on) L.push(new THREE.Vector3(l.x, 0.5, l.z)); return L; }

  /** somebody went in: the feast's own noise, and the words of this game */
  fed(e) { const g = this.g; g.hitStop?.(0.05); if (this.mine(e.f)) { g.rumble?.(e.f, 0.7, 160); const G = g.belly?.feed(e.k); if (G && g.ui) g.ui.gift = G; } return true; }
  event(e) {
    const g = this.g, A = g.audio, V = g.vfx, ui = g.attract ? null : g.ui, f = e.f, me = (x) => this.mine(x), R = this.R, sub = `${e.n} of ${R.W.win}`;
    switch (e.type) {
      case 'wanted': this.pop = 1; this._think(f); A.play('gulp', { vol: 0.9, pitch: 0.75 }); A.play('bell', { vol: 0.7, pitch: 1.1 }); this.say(9, 'wanted', me(f) ? 'HE WANTS YOU!' : `HE WANTS ${up(f.name)}!`, me(f) ? 'stay alive: a point' : 'throw them in: 3 points', f); if (me(f)) g.rumble?.(f, 0.8, 220); f.anim?.faces?.push?.('shock', 1.2, 9); return true;
      case 'escaped': A.play('powerup_pickup', { vol: 0.6, pitch: 0.9 }); if (me(f)) ui?.toast?.(f, 'ESCAPED! +1', 'score'); return true;
      case 'point': {
        const n = e.why, big = n === 'wanted', mine = me(f), c = f.center(_v), at = e.at ? { x: e.at.x, y: 0.9, z: e.at.z } : { x: c.x, y: c.y + 0.6, z: c.z }; if (g.attract) return true;
        if (n === 'fish') ui?.point?.(f, 'fishy', at); else if (n === 'fly') { ui?.point?.(f, e.k > 2 ? 'buzz gold' : 'buzz', at); } else if (n === 'person' || n === 'wanted') { const w = R.fighters.find((x) => x.slot === R.eaten.get(f).at(-1)); ui?.point?.(f, w, at); } if (e.k > 1 && n !== 'fly') ui?.toastAt?.({ x: at.x, y: 2.3, z: at.z }, `+${e.k}`, big ? 'yum big' : 'yum');
        if (e.last) this.say(15, 'full', 'HE HAS WHAT HE WANTED!', `${f.name} brought it`, f); else if (e.left <= Math.max(1, Math.round(R.W.win * 0.12)) && !(this.near ||= new Set()).has(f)) { this.near.add(f); this.say(12, 'one', `${up(f.name)} IS ALMOST THERE!`, mine ? 'a little more!' : `stop ${f.name}!`, f); A.play('bell', { vol: 0.8, pitch: 1.2 }); } else if (big) this.say(10, 'wanted', 'JUST WHAT HE WANTED! +3', sub, f); else if (R.top === f && this.lead && this.lead !== f) this.say(6, 'lead', `${up(f.name)} TAKES THE LEAD`, sub, f, 6);
        if (R.top) this.lead = R.top; if (mine && (n === 'fly' || n === 'fish')) A.play('gem', { vol: 0.8, pitch: e.k > 2 ? 1.5 : 1 + 0.03 * e.n }); return true; }
      case 'hop': A.play('pop', { pos: { x: e.x, y: 0, z: e.z }, vol: 0.5, pitch: 1.4 }); V.puff(e.x, 0.1, e.z, { count: 5, color: 0xbfe6ff, size: 0.2, speed: 2.6 }); return true;
      case 'took': A.play(this.id === 'lamp' ? 'powerup_pickup' : 'grab', { pos: f.center(_v), vol: 0.8, pitch: this.id === 'lamp' ? 1.2 : 1.1 + 0.15 * e.n }); if (this.id === 'lamp') { this.pop = 1; if (this.had !== f) this.say(4, 'lamp', me(f) ? 'YOU HAVE THE LAMP!' : `${up(f.name)} HAS THE LAMP`, me(f) ? 'hold on to it' : 'hit them and take it', f, 3); this.had = f; } if (me(f)) g.rumble?.(f, 0.3, 70); return true;
      case 'dropped': case 'spilled': A.play('ledge_slip', { pos: f.center(_v), vol: 0.9 }); if (me(f)) ui?.toast?.(f, 'DROPPED IT!', 'dmg'); return true;
      case 'lampback': A.play('pop', { pos: this.mouth, vol: 1, pitch: 0.8 }); return true;
      case 'given': { const m = fish(FISH[this.flown.length % 4]); this.fx.root.add(m); this.flown.push({ m, t: 0, x: e.x, y: e.y, z: e.z, tx: e.mx, tz: e.mz }); A.play('throw', { pos: { x: e.x, y: 1, z: e.z }, vol: 0.7, pitch: 1.3 }); return true; }
      case 'alone': if (me(f)) A.play('ui_click', { vol: 0.6 }); f.anim?.faces?.push?.('happy', 0.8, 5); return true;
      case 'beat': { this.pop = 1; const c = f.center(_v); A.play('stamp', { pos: c, vol: 0.4, pitch: e.n % 2 ? 1.25 : 1.6 }); V.puff(c.x, 0.1, c.z, { count: 4, color: f.color.getHex(), size: 0.18, speed: 2.4, flat: true }); f.anim?.faces?.push?.(e.n % 4 < 2 ? 'laugh' : 'grin', 0.6, 5); if (f.anim) f.anim.squashV -= 2.6; return true; }
      case 'golden': A.play('powerup_spawn', { vol: 0.9, pitch: 1.3 }); this.say(5, 'gold', 'A GOLDEN FLY!', '3 points', null, 6); return true;
      case 'caughtfly': A.play('stamp', { pos: e, vol: 0.7, pitch: 1.7 }); V.puff(e.x, e.y, e.z, { count: e.gold ? 14 : 6, color: e.gold ? 0xffc52a : 0x8ad86a, size: 0.2, speed: 2.6 }); if (e.gold) this.say(8, 'gold', 'GOT THE GOLDEN FLY! +3', f.name, f); return true;
      case 'warn': if (this.id === 'fish') { A.play('windmill_creak', { vol: 1, pitch: 0.42 }); this.say(7, 'wide', 'HIS MOUTH OPENS!', 'bring him the fish', null, 9); return true; } break;
      case 'starve': A.play('explosion', { vol: 0.8, pitch: 0.4 }); g.camera.shake(0.8); this.say(13, 'starve', 'HE IS STARVING!', 'the floor cracks and every point counts double'); return true;
    }
    return super.event(e);
  }
  giantSub(f) { return this.mine(f) ? 'throw them all in: nobody can stop you now' : 'a giant in his mouth counts double'; }
  /** the face in the cloud */
  _think(f) { this.wish.clear(); if (!f) return; const o = this.g.assets.head(f.charKey, f.palette), B = new THREE.Box3().setFromObject(o), s = B.getSize(new THREE.Vector3()), c = B.getCenter(new THREE.Vector3()), k = 1.15 / Math.max(s.x, s.y, 0.1); o.scale.multiplyScalar(k); o.position.sub(c.multiplyScalar(k)); this.wish.add(o); }

  update(dt) {
    super.update(dt); const g = this.g, R = this.R, P = this.P, t = this.t, st = g.match?.state, on = st === 'fight', cam = g.stage.camera; if (dt <= 0) return; this.pop = Math.max(0, this.pop - dt * 3);
    // ---- the cloud
    const front = P.z > 2.5, busy = this.eat && this.eat.t < FEAST.chew, show = (on || st === 'intro') && !g.attract && !busy && P.y > -4 && !(this.id === 'face' && on && !R.wanted), want = show ? (front ? 0.62 : 1) * (1 + 0.25 * this.pop) : 0; this.cs += (want - this.cs) * (1 - Math.exp(-dt * 9)); const C = this.cloud; C.visible = this.cs > 0.03;
    if (C.visible) { const r = Math.hypot(P.x, P.z) || 1, side = P.x > 1 ? -1 : 1; const off = P.z > -3 && Math.abs(P.x) > 4; C.position.set(P.x + side * (off ? 0.9 : 2.7), Math.max(P.y, -0.6) + (off ? 3 : front ? 2.4 : 1.5) + 0.08 * Math.sin(t * 2), P.z - 0.2); C.scale.setScalar(this.cs * 1.15); C.quaternion.copy(cam.quaternion); this.wish.rotation.set(0, 0.45 * Math.sin(t * 1.5), 0.06 * Math.sin(t * 3)); }
    this.dots.forEach((m, i) => { m.visible = C.visible && this.cs > 0.4; const u = i ? 0.42 : 0.6; m.position.set(P.x + (C.position.x - P.x) * u, P.y + 1.1 + (C.position.y - 0.35 - P.y - 1.1) * u, P.z + 0.3); m.scale.setScalar(this.cs); });
    // ---- his things
    const seen = new Set(), stack = new Map(); for (const o of R.things) {
      seen.add(o.id); let m = this.meshes.get(o.id); if (!m) { m = o.kind === 'fish' ? fish(FISH[o.id % 4]) : fly(o.gold); m.traverse((q) => { if (q.isMesh && !q.material.transparent) q.castShadow = true; }); if (o.kind === 'fish') m.scale.setScalar(1.35); this.fx.root.add(m); this.meshes.set(o.id, m); }
      if (o.kind === 'fly') { m.position.set(o.x, o.y + 0.1 * Math.sin(t * 7 + o.id), o.z); m.rotation.y = Math.atan2(o.vx, o.vz); m.children.forEach((w) => { if (w.name === 'wing') { w.rotation.set(-0.5, 0, w.userData.s * (0.9 + 0.7 * Math.sin(t * 60 + o.id))); } else if (w.name === 'halo') w.scale.setScalar(1 + 0.2 * Math.sin(t * 9)); }); continue; }
      if (o.on) { const n = stack.get(o.on) || 0; stack.set(o.on, n + 1); const c = o.on.center(_v), s = o.on._sz || 1; m.position.set(c.x, c.y + 0.75 * s + 0.62 + n * 0.36 + 0.03 * Math.sin(t * 14 + n), c.z); m.rotation.set(0, o.on.yaw + (n % 2 ? 1.4 : 1.75), 0.2 * Math.sin(t * 13 + n * 2)); }
      else { const flop = o.lies ? Math.abs(Math.sin(t * 7 + o.id * 1.7)) : 0; m.position.set(o.x, o.y + 0.02 + 0.28 * flop, o.z); m.rotation.set(o.lies ? 0 : -Math.atan2(o.vy, 5), o.id * 2.3 + (o.lies ? Math.floor(t * 2.2 + o.id) * 0.6 : 0), o.lies ? 1.35 + 0.35 * Math.sin(t * 14 + o.id) : 0); }
    }
    for (const [id, m] of this.meshes) if (!seen.has(id)) { this._bin(m); this.meshes.delete(id); }
    for (let i = this.flown.length - 1; i >= 0; i--) { const F = this.flown[i]; F.t += dt * 2.4; if (F.t >= 1) { this._bin(F.m); this.flown.splice(i, 1); g.audio.play('gulp', { pos: this.mouth, vol: 0.8, pitch: 0.9 + 0.1 * (i % 4) }); continue; } const u = F.t; F.m.position.set(F.x + (P.x - F.x) * u, F.y + 1.6 * Math.sin(u * Math.PI) * 0.8 + (P.y + 0.3 - F.y) * u, F.z + (P.z - F.z) * u); F.m.rotation.set(u * 9, u * 5, 0); F.m.scale.setScalar(1.35); }
    let who = R.wanted; const L = R.lamp; if (L) { const m = this.lampM; if (L.on) { const c = L.on.center(_v); who = L.on; m.position.set(c.x, c.y + 0.75 * (L.on._sz || 1) + 0.75 + 0.05 * Math.sin(t * 6), c.z); } else m.position.set(L.x, L.y + (L.lies ? 0.1 * Math.abs(Math.sin(t * 4)) : 0), L.z); m.rotation.set(0.12 * Math.sin(t * 5), t * 1.2, 0.12 * Math.sin(t * 4)); const h = m.getObjectByName('halo'); h.scale.setScalar(1 + 0.15 * Math.sin(t * 8) + 0.9 * this.pop); }
    const A = this.arrow; A.visible = !!who?.alive && on; if (A.visible) { const c = who.center(_v), y = c.y + 0.75 * (who._sz || 1) + (L ? 1.85 : 1.0) + 0.14 * Math.sin(t * 8); A.position.set(c.x, y, c.z); A.rotation.y = t * 3; A.scale.setScalar(1.25 + 0.7 * this.pop); this.arrowM.color.set(L ? 0xffd24a : 0xff3a4a); }
    if (this.beam) { const S = R.spotL, c = S.on ? S.on.color : null, hot = R.crowd > 1; for (const m of [this.beam, this.pool, this.edge]) { m.visible = on || st === 'intro'; m.position.set(S.x, m === this.beam ? 0 : m === this.pool ? 0.06 : 0.075, S.z); if (c) m.material.color.copy(c).lerp(_w, 0.25); else m.material.color.setHex(hot ? 0xff5a4a : 0xfff2b0); } const k = S.r * (1 + 0.1 * this.pop); this.beam.scale.set(k, 11, k); this.pool.scale.set(k, 1, k); this.edge.scale.set(k, 1, k); this.beam.material.opacity = 0.16 + 0.12 * this.pop; this.pool.material.opacity = (hot ? 0.3 : 0.42) + 0.2 * this.pop; }
  }
  _bin(m) { m.removeFromParent(); m.traverse((q) => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); }
  dispose() { for (const m of this.meshes.values()) this._bin(m); for (const F of this.flown) this._bin(F.m); for (const m of [this.lampM, this.beam, this.pool, this.edge, this.arrow, ...this.dots]) if (m) this._bin(m); if (this.id !== 'face') this._bin(this.cloud); else this.cloud.removeFromParent(); super.dispose(); }
}
const _w = new THREE.Color(0xffffff);
