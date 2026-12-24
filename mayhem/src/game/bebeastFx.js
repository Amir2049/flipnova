// BE THE BEAST on the screen: the monster does what somebody's thumbs tell him, wearing that somebody's own head for a hat;
// a stripe on the floor says where he will bite, and every trick (tricks.js) draws where it reaches before it comes.
// Only reads the rules (bebeast.js).
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { solid } from '../render/lite.js';
import { FeastFx } from './feastFx.js';
import { TURN } from './bebeast.js';
import { NAMES } from './tricks.js';

const _v = new THREE.Vector3(), wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }, up = (s) => String(s).toUpperCase();
const FACE = ['ballL', 'eyeL', 'lidL', 'ballR', 'eyeR', 'lidR', 'browL', 'browR', 'mouth', 'mouthL', 'mouthR'];
const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
/** the floor is not level everywhere: marks lie a finger above it */
const LIFT = 0.07;

export class BeBeastFx extends FeastFx {
  constructor(fx) {
    super(fx); this.hats = new Map(); const g = this.g;
    for (const f of this.R.fighters) { const o = g.assets.head(f.charKey, f.palette), B = new Map(); o.traverse((b) => { if (b.isBone) B.set(b.name, b); }); o.visible = false; const at = this.beast.kind.hat; o.position.set(at[0], at[1] - 0.12, at[2] - 0.05); o.rotation.x = -0.1; o.scale.setScalar(1.15); this.beast.up.add(o); this.hats.set(f, { o, B }); }
    // the stripe: a lane, a round end, and arrows that run along it
    const S = (this.lane = new THREE.Group()); S.visible = false; fx.root.add(S); this.laneM = flat(0xffffff, 0.34); this.edgeM = flat(0xffffff, 0.95);
    const quad = new THREE.PlaneGeometry(1, 1); quad.rotateX(-Math.PI / 2); quad.translate(0, 0, 0.5); this.strip = new THREE.Mesh(quad, this.laneM); this.rails = [-1, 1].map(() => new THREE.Mesh(quad, this.edgeM)); const tip = new THREE.RingGeometry(0.9, 1, 32, 1, Math.PI, Math.PI); tip.rotateX(-Math.PI / 2); this.tip = new THREE.Mesh(tip, this.edgeM); const cap = new THREE.CircleGeometry(1, 32, Math.PI, Math.PI); cap.rotateX(-Math.PI / 2); this.cap = new THREE.Mesh(cap, this.laneM);
    const ch = new THREE.Shape([[-0.5, 0], [0, 0.42], [0.5, 0], [0.5, 0.22], [0, 0.64], [-0.5, 0.22]].map(([x, y]) => new THREE.Vector2(x, y))), cg = new THREE.ShapeGeometry(ch); cg.rotateX(Math.PI / 2); this.arrows = [0, 1, 2].map(() => new THREE.Mesh(cg, this.edgeM)); S.add(this.strip, ...this.rails, this.tip, this.cap, ...this.arrows); S.traverse((o) => { if (o.isMesh) o.renderOrder = 2; });
    // a round mark, a beam of light, a very long tongue, and the arrow over your own monster
    this.disc = new THREE.Group(); this.discM = flat(0xffffff, 0.2); this.rimM = flat(0xffffff, 0.9); const dg = new THREE.CircleGeometry(1, 48), rg = new THREE.RingGeometry(0.95, 1, 64); dg.rotateX(-Math.PI / 2); rg.rotateX(-Math.PI / 2); this.fill = new THREE.Mesh(dg, this.discM); this.disc.add(this.fill, new THREE.Mesh(rg, this.rimM)); this.disc.visible = false; fx.root.add(this.disc);
    this.beam = new THREE.Mesh(GEO.cylinder(0.55, 1, 1, 32, 1, true), flat(0xb8ff7a, 0.3)); this.beam.geometry.translate(0, 0.5, 0); this.beam.visible = false; fx.root.add(this.beam);
    this.lick = 4; this.long = new THREE.Mesh(GEO.capsule(0.26, 1, 6, 14), solid({ color: 0xff7a9a, roughness: 0.35 })); this.long.geometry.rotateX(Math.PI / 2); this.long.geometry.translate(0, 0, 0.5); this.long.visible = false; this.long.castShadow = true; fx.root.add(this.long);
    this.you = new THREE.Mesh(GEO.cone(0.42, 0.72, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.you.rotation.x = Math.PI; this.you.visible = false; fx.root.add(this.you); this.kick = 0; this.burst = 0;
  }
  get name() { return NAMES[this.R.kind]; }
  points() {
    const R = this.R, L = [], P = this.P, box = (x, z, o) => { const r = Math.hypot(x, z) || 1; L.push(new THREE.Vector3(x + x / r * o, z < 2 ? 2.9 : 0.4, z + z / r * o), new THREE.Vector3(x + x / r * o, z > 2 ? -1.6 : -0.6, z + z / r * o * (z > 2 ? 2 : 0.6))); };
    if (this.g.match?.state === 'fight' && R.phase) { box(P.x, P.z, 0.7); for (const a of [1.57, -1.57, 3.14, 0]) { const q = R.spot(a, a ? -0.6 : -1.6); L.push(new THREE.Vector3(q.x, 0, q.z)); } }      // and the whole island: whoever steers him steers by it, it has to stand still
    for (const [f, A] of R.aims) if (this.mine(f)) L.push(new THREE.Vector3(A.x, 0.6, A.z)); return L;
  }

  event(e) {
    const g = this.g, A = g.audio, V = g.vfx, ui = g.attract ? null : g.ui, R = this.R, f = e.f, me = (x) => this.mine(x), css = (x) => '#' + x.color.getHexString(), K = R.K;
    switch (e.type) {
      case 'turn': { this.showHat(null); A.play('bell', { vol: 0.9, pitch: 0.8 }); if (e.prev) this.spit = 0.5;
        const n = R.fighters.length, last = e.no === n; ui?.banner(`<span style="font-size:.6em">${me(f) ? 'YOU ARE THE BEAST!' : `${up(f.name)} IS THE BEAST!`}</span>`, css(f), `${last && n > 1 && !R.hunt ? 'last turn · ' : ''}${me(f) ? `eat them all in ${R.T} seconds · your trick: ${K.name}` : `${this.name}'s trick: ${K.name}`}`, 2.1); return true; }
      case 'lastone': A.play('bell', { vol: 0.9 }); this.say(11, 'lastone', me(f) ? 'YOU ARE THE LAST ONE!' : `${up(f.name)} IS THE LAST ONE!`, 'hold on until the time is up', f); return true;
      case 'leap': A.play('jump', { pos: f.center(_v), vol: 1, pitch: 0.9 }); f.anim?.faces?.push?.('happy', 1, 8); return true;
      case 'inside': { const m = this.mouth; this.eat = { t: 0.5, x: this.P.x, z: this.P.z, k: 1, gulped: true }; this.showHat(f); A.play('gulp', { pos: m, vol: 1, pitch: 0.6 }); A.play('pop', { pos: m, vol: 1, pitch: 0.7 }); V.puff(m.x, m.y + 1.4, m.z, { count: 12, color: f.color.getHex(), size: 0.3, speed: 3.2 }); this.grow = 0; g.camera.shake(0.3); return true; }
      case 'go': ui?.banner(me(f) ? 'EAT!' : 'RUN!', css(f), '', 0.8); A.play('countdown_tick', { pitch: 1.5 }); if (me(f)) g.rumble?.(f, 0.8, 200); return true;
      case 'takeaim': A.play('windmill_creak', { pos: this.mouth, vol: 0.8, pitch: 0.75 }); return true;
      case 'strike': A.play('throw', { pos: this.mouth, vol: 1, pitch: 0.6 }); this.eat = null; return true;
      case 'stuck': { const at = { x: e.x, y: 0.3, z: e.z }; A.play('stamp', { pos: at, vol: 1, pitch: 0.65 }); g.camera.shake(0.3); V.puff(e.x, 0.15, e.z, { count: 10, size: 0.3, speed: 3.2, flat: true }); if (me(f)) { ui?.toastAt?.({ x: e.x, y: 2, z: e.z }, 'STUCK!', 'dmg'); g.rumble?.(f, 0.6, 140); } else this.once('stuck', () => ui?.toastAt?.({ x: e.x, y: 2.2, z: e.z }, 'HIT HIM!', 'score')); return true; }
      case 'gulp': {
        const w = e.who, p = w.lastPos || { x: 0, y: 0, z: 0 }; this.beast.legsOf(w.color.getHex()); this.eat = { t: 0, x: p.x, z: p.z, k: 1, who: w, gulped: false, bit: e.bit }; this.n++; const at = { x: p.x, y: 0.4, z: p.z }; A.play('crate_break', { pos: at, vol: 0.9, pitch: 0.62 }); A.play('splat', { pos: at, vol: 0.8, pitch: 0.75 }); g.camera.shake(0.45); V.chunks(p.x, Math.max(p.y, -1) + 0.6, p.z, w.color.getHex(), 14); g.hitStop?.(0.06); if (g.attract) return true;
        if (me(w)) g.rumble?.(w, 1, 260); if (me(f)) { g.rumble?.(f, 0.7, 160); A.play('powerup_pickup', { vol: 0.8, pitch: 1.1 + 0.1 * Math.min(5, e.meals) }); } ui?.toastAt?.({ x: p.x, y: 1.6, z: p.z }, ['YUM!', 'CRUNCH!', 'GULP!', 'TASTY!'][this.n % 4], 'yum'); ui?.point?.(f, w, { x: p.x, y: 0.8, z: p.z });
        const t = g.time; if (this.lastT !== undefined && t - this.lastT < 0.4) this.say(12, 'two', 'TWO IN ONE BITE!', `${f.name} has ${e.n}`, f); else if (!R.hunt && (e.meals === 3 || e.meals === 5 || e.meals === 7)) this.say(9, 'feast', e.meals === 3 ? 'HE IS HUNGRY!' : e.meals === 5 ? 'WHAT A MONSTER!' : 'NOBODY IS SAFE!', `${e.meals} in one turn`, f); else if (!R.hunt && R.top === f && this.lead !== f && this.lead) this.say(7, 'lead', `${up(f.name)} TAKES THE LEAD`, `${e.n} points`, f, 4); this.lastT = t; if (R.top) this.lead = R.top; return true; }
      case 'tooth': {
        const at = { x: e.x, y: 0.9, z: e.z }; A.play('punch_hit_heavy', { pos: at, vol: 1 }); A.play('ledge_pull', { pos: at, vol: 1, pitch: 0.6 }); g.hitStop?.(0.1); g.camera.shake(0.6); g.camera.punch(0.08); V.chunks(e.x, 1.1, e.z, 0xfff8ea, 14); V.stars({ x: e.x, y: 1.6, z: e.z }, 7); if (g.attract) return true;
        ui?.toastAt?.({ x: e.x, y: 2.2, z: e.z }, R.hunt ? 'A TOOTH! HE HAS LESS TIME' : 'A TOOTH! +1', 'yum big'); ui?.point?.(f, null, at); if (me(f)) { g.rumble?.(f, 1, 220); A.play('powerup_pickup', { vol: 0.8, pitch: 1.4 }); } if (R.rider && me(R.rider)) g.rumble?.(R.rider, 1, 300); this.say(8, 'tooth', 'RIGHT ON THE NOSE!', `a tooth for ${f.name}`, f, 5); return true; }
      case 'tell': { const S = { worm: ['ledge_pull', 0.5], dragon: ['bomb_fuse', 0.6], angler: ['powerup_spawn', 0.6], walrus: ['windmill_creak', 0.5], alien: ['powerup_spawn', 0.4], toad: ['gulp', 0.6] }[R.kind]; A.play(S[0], { pos: this.mouth, vol: 1, pitch: S[1] }); if (!me(f)) { const m = this.mouth; this.once('tell' + R.kind, () => ui?.toastAt?.({ x: m.x, y: Math.max(1.8, m.y + 1.4), z: m.z }, K.dodge, 'dmg'), 3); } return true; }
      case 'trick': {
        const m = this.mouth; this.burst = 1; if (R.kind === 'dragon') { A.play('explosion', { pos: m, vol: 0.9, pitch: 1.3 }); g.camera.shake(0.4); } else if (R.kind === 'walrus') { const q = R.biteAt(0.5); A.play('explosion', { pos: m, vol: 1, pitch: 0.6 }); g.camera.shake(0.8); g.sigs.wave(q.x, 0.08, q.z, 0, 6.283, K.far, 0xffffff); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; V.puff(q.x + Math.sin(a), 0.15, q.z + Math.cos(a), { count: 1, size: 0.34, speed: 3.6, flat: true }); } }
        else if (R.kind === 'angler') A.play('powerup_pickup', { pos: m, vol: 1, pitch: 0.7 }); else if (R.kind === 'toad') A.play('throw', { pos: m, vol: 1, pitch: 1.5 }); else if (R.kind === 'worm') A.play('bomb_fuse', { pos: m, vol: 0.6, pitch: 0.45 }); else A.play('bomb_fuse', { pos: m, vol: 0.5, pitch: 1.6 }); return true; }
      case 'caught': A.play('splat', { pos: f.center(_v), vol: 1, pitch: 1.2 }); if (me(f)) { g.rumble?.(f, 0.9, 200); ui?.toast?.(f, 'STICKY!', 'dmg'); } return true;
      case 'dazed': { const c = f.center(_v); V.stars({ x: c.x, y: c.y + 0.9, z: c.z }, 5); f.anim?.faces?.push?.('dizzy', 1.3, 9); if (me(f)) { ui?.toast?.(f, 'BLINDED!', 'dmg'); g.rumble?.(f, 0.6, 200); } return true; }
    }
    return super.event(e);
  }
  /** a word of advice, a few times a match and not all the time */
  once(k, fn, max = 2) { const S = (this.g._beastSaid ||= {}); if ((S[k] || 0) >= max) return; S[k] = (S[k] || 0) + 1; fn(); }
  showHat(f) { for (const [o, H] of this.hats) H.o.visible = o === f; this.hatOf = f; }

  update(dt) {
    const g = this.g, R = this.R, B = R.B, P = this.P, T = this.T, st = g.match?.state, on = st === 'fight', over = st === 'roundEnd' || st === 'results', f = R.rider; this.t += dt; this.beast.t = this.t; if (dt <= 0) return; const t = this.t;
    this.spit = Math.max(0, this.spit - dt); this.burst = Math.max(0, this.burst - dt * 2.5); const a = B.a, h = R.headAt(), z = h.z, front = Math.max(0, Math.min(1, (z + 1) / 5)), inward = Math.atan2(-Math.sin(a), -Math.cos(a)); let x = h.x, zz = h.z, fast = 12, yaw = inward;
    Object.assign(T, { open: 0.07 + 0.05 * Math.sin(t * 1.7), pitch: 0, roll: 0.05 * Math.sin(t * 1.1), lid: 0.2, cross: 0, legs: 0, puff: 0, tongue: 0, arch: 0 }); T.y = 0.5 - 1.45 * front + 0.12 * Math.sin(t * 1.9); const E = this.eat; if (E) E.t += dt;
    const c = Math.min(1, B.c / TURN.full), nose = 0.55, K = R.K; let lane = 0, w = TURN.r, disc = null, col = f?.color.getHex() ?? 0xffffff, warn = 0;
    if (R.phase === 'change' || !on) { T.y = 1.1 + 0.1 * Math.sin(t * 5); T.open = R.gone ? 0.02 : 0.95; T.tongue = R.gone ? 0 : 1; T.lid = R.gone ? 0.8 : 0; T.puff = R.gone ? 0.6 : 0; if (over) { T.open = 0.5; T.lid = 0.3; T.puff = 0.3; T.y = 0.7; } if (this.spit > 0.1) { T.open = 1; T.puff = -0.6; } }
    else switch (B.mode) {
      case 'prowl': if (f && !g.attract) { const n = this._near(h); if (n) yaw = inward + Math.max(-0.7, Math.min(0.7, wrap(n - inward))); } if (B.z > 4) T.open = 0.15; if (E && E.t < 0.3) T.lid = 0.6; break;
      case 'aim': lane = R.reach; T.y = Math.max(T.y, 0.45 + 0.35 * c); x += Math.sin(a) * 0.7 * c; zz += Math.cos(a) * 0.7 * c; T.open = 0.25 + 0.6 * c; T.pitch = -0.2 - 0.15 * c; T.lid = 0.35; T.tongue = c * 0.6; T.roll = 0.05 * c * Math.sin(t * 42); fast = 16; break;
      case 'strike': fast = 60; T.y = nose + 0.25; T.open = 1; T.pitch = 0.02; T.lid = 0; T.tongue = 0.8; T.arch = Math.min(1, B.ext / 2.4); if (B.got) T.open = 0.4; break;
      case 'stuck': T.y = nose; T.open = 0.02; T.pitch = 0.14 + 0.05 * Math.sin(t * 24); T.cross = 0.9; T.lid = 0.15; T.puff = 0.35; T.arch = Math.min(1, B.ext / 2.4); T.roll = 0.13 * Math.sin(t * 19); fast = 40; break;
      case 'eat': { const u = E ? E.t / TURN.chew : 1; T.y = Math.max(T.y, 0.9); T.open = u < 0.12 ? 0.6 : u < 0.75 ? 0.1 + 0.2 * Math.abs(Math.sin(t * 13)) : 0.02; T.legs = E?.bit && u < 0.65 ? 1 - 0.5 * u : 0; T.kick = P.kick + dt * 24; T.puff = 0.65; T.lid = u < 0.7 ? 0.5 : 0.85; T.pitch = -0.4 - 0.18 * Math.sin(t * 15); T.arch = Math.max(0, Math.min(1, B.ext / 2.4)); if (E && u > 0.7 && !E.gulped) { E.gulped = true; this.lump = 0; g.audio.play('gulp', { pos: this.mouth, vol: 1, pitch: 0.55 }); } break; }
      case 'back': T.y = Math.max(T.y, 0.8); T.open = 0.2; T.arch = Math.max(0, Math.min(1, B.ext / 2.4)); fast = 26; break;
      case 'hurt': T.y = 1.3; T.open = 0.9; T.cross = 1; T.lid = 0; T.roll = 0.4 * Math.sin(t * 21); T.pitch = -0.7; T.tongue = 1; T.arch = Math.max(0, Math.min(1, B.ext / 2.4)); fast = 22; break;
      case 'tell': case 'trick': { const go = B.mode === 'trick', u = go ? 1 : Math.min(1, B.t / K.tell); warn = u; fast = 16; T.lid = 0; col = { worm: 0xff4a6a, dragon: 0xff7a1f, angler: 0xffe25a, walrus: 0x6ac0ff, alien: 0xa8ff5a, toad: 0xff7ac0 }[R.kind];
        if (R.kind === 'worm') { T.y = nose + 0.1; T.open = go ? 0.95 + 0.05 * Math.sin(t * 9) : 0.5 * u; T.pitch = -0.2; T.tongue = 0.6; T.cross = 0.2; disc = R.biteAt(0.5); }
        else if (R.kind === 'dragon') { lane = K.far; w = K.r + 0.15; T.y = 1.1; T.open = go ? 1 : 0.25 * u; T.puff = go ? -0.4 : 0.9 * u; T.pitch = go ? 0.12 : -0.45 * u; T.lid = 0.3; }
        else if (R.kind === 'angler') { disc = R.biteAt(0); T.y = 1.5; T.open = 0.1; T.lid = go ? 1 : 0.6 * u; T.pitch = 0.1; }
        else if (R.kind === 'walrus') { disc = R.biteAt(0.5); T.y = go ? nose - 0.1 : 1 + 2.6 * u; T.pitch = go ? 0.3 : -0.7 * u; T.open = go ? 0.6 : 0.2; fast = go ? 60 : 14; T.arch = 0.5; }
        else if (R.kind === 'alien') { const b = R.beamAt(); disc = b; T.y = 1.3; T.open = go ? 0.8 : 0.2; T.cross = go ? 0.5 : 0; T.roll = 0.1 * Math.sin(t * 13); }
        else { lane = K.far; w = K.r; T.y = 0.95; T.open = go ? 0.75 : 0.35 * u; T.puff = go ? 0 : 0.7 * u; T.pitch = -0.1; } break; }
    }
    // ---- there he goes: he follows the rules' place closely, the thumbs must feel it
    const k = 1 - Math.exp(-dt * (R.phase === 'change' ? 9 : Math.max(26, fast))); P.x += (x - P.x) * k; P.z += (zz - P.z) * k; P.y += (T.y - P.y) * (1 - Math.exp(-dt * fast)); P.yaw += wrap(yaw - P.yaw) * (1 - Math.exp(-dt * 14)); if ((this.blink -= dt) < 0) { T.lid = 1; if (this.blink < -0.1) this.blink = 1.5 + Math.random() * 3.5; }
    const n = this._near(h), rel = n === null ? 0 : wrap(n - P.yaw); T.ex = Math.max(-1, Math.min(1, rel * 1.4)); T.ey = -0.2;
    for (const q of ['open', 'pitch', 'roll', 'ex', 'ey', 'lid', 'cross', 'legs', 'puff', 'tongue', 'arch']) P[q] += (T[q] - P[q]) * (1 - Math.exp(-dt * (q === 'open' ? 26 : q === 'legs' ? 30 : 17))); P.kick = T.kick ?? P.kick; if (this.lump >= 0) { this.lump += dt * 1.5; if (this.lump > 1.1) this.lump = -1; } P.lump = this.lump;
    const o = R.spot(a, 2.5); P.bx = o.x; P.bz = o.z; P.by = Math.min(-9.5 + 6 * P.arch, P.y - 5 + 3 * P.arch); this.beast.set(P); this._hatFace(dt);
    if (this.beast.lamp) { const s = 1 + (R.kind === 'angler' && on ? (B.mode === 'tell' ? 1.1 * warn + 0.2 * Math.sin(t * 30) : 0) : 0) + this.burst * 1.2; this.beast.lamp.scale.setScalar(s); this.beast.halo.scale.setScalar(s * (1 + 5 * this.burst)); this.beast.halo.material.opacity = 0.28 + 0.3 * this.burst; }
    this._signs(on && R.phase === 'play', a, lane, w, disc, col, warn, c); this._breath(dt, B, on); this._marks(dt); this._flames(dt, on && B.mode === 'trick' && R.kind === 'dragon');
    const mine = f && this.mine(f) && on && !g.attract; this.you.visible = !!mine && R.gone; if (mine) { this.you.position.set(P.x, P.y + 4 + 0.18 * Math.sin(t * 5), P.z); this.you.rotation.y = t * 2; this.you.material.color.copy(f.color); }
  }
  /** the way to whoever is nearest: he looks at them */
  _near(h) { let b = null, bd = 1e9; for (const f of this.R.fighters) { if (!f.alive || f === this.R.rider) continue; const c = f.center(_v), d = Math.hypot(c.x - h.x, c.z - h.z); if (d < bd) { bd = d; b = Math.atan2(c.x - h.x, c.z - h.z); } } return b; }
  /** the rider's head sits up there and shouts along */
  _hatFace(dt) { const f = this.hatOf, H = f && this.hats.get(f); if (!H) return; this.grow = Math.min(1, (this.grow ?? 1) + dt * 3); const s = this.grow; H.o.scale.setScalar(1.15 * (s < 1 ? s * (1 + 0.6 * Math.sin(s * Math.PI)) : 1)); H.o.rotation.z = 0.08 * Math.sin(this.t * 6); const m = this.R.B.mode, face = m === 'hurt' || m === 'stuck' ? 'ouch' : m === 'aim' || m === 'tell' ? 'evil' : m === 'eat' || m === 'strike' || m === 'trick' ? 'laugh' : 'happy'; if (this.face !== face) { this.face = face; f.anim.faces.clear(); f.anim.faces.push(face, 60, 20); } f.anim.limp(dt, f._animState()); const B = f.anim.bones; for (const n of FACE) { const a = B[n], b = H.B.get(n); if (a && b) { b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); } } }
  _signs(on, a, len, w, disc, col, warn, c) {
    const S = this.lane, R = this.R, B = R.B, t = this.t; S.visible = on && len > 0; const hot = B.mode === 'trick';
    if (S.visible) { const p = R.spot(a, 0.2), L = Math.max(0.3, len + 0.2 - w * 0.4); S.position.set(p.x, LIFT, p.z); S.rotation.y = a + Math.PI; this.strip.scale.set(w * 2, 1, L); this.rails.forEach((r, i) => { r.position.x = (i ? 1 : -1) * (w - 0.05); r.scale.set(0.1, 1, L); }); this.tip.position.z = this.cap.position.z = L; this.tip.scale.setScalar(w); this.cap.scale.setScalar(w); this.arrows.forEach((m, i) => { const u = ((t * 1.6 + i / 3) % 1); m.position.set(0, 0.01, u * L); m.scale.set(w * 0.9, 1, w * 0.7); }); this.laneM.color.setHex(col); this.edgeM.color.setHex(col).lerp(_w, 0.35); this.laneM.opacity = hot ? 0.5 : 0.22 + 0.2 * (B.mode === 'aim' ? c : warn) + 0.06 * Math.sin(t * 20); }
    const D = this.disc, beam = on && disc && R.kind === 'alien'; D.visible = !!(on && disc) && R.kind !== 'worm'; if (D.visible) { const r = R.kind === 'alien' ? R.K.r : R.K.far; D.position.set(disc.x, LIFT, disc.z); D.scale.set(r, 1, r); this.fill.scale.setScalar(R.kind === 'alien' ? 1 : Math.max(0.02, warn)); this.discM.color.setHex(col); this.rimM.color.setHex(col); this.discM.opacity = hot ? 0.45 : 0.26; }
    this.beam.visible = !!beam; if (beam) { this.beam.position.set(disc.x, 0, disc.z); this.beam.scale.set(R.K.r, 9, R.K.r); this.beam.material.opacity = (hot ? 0.42 : 0.12 + 0.1 * warn) + 0.05 * Math.sin(t * 25); }
    const lick = on && R.kind === 'toad' && hot; this.long.visible = lick || this.tl > 0.4; this.tl = lick ? R.K.far * Math.min(1, B.t / 0.2) : Math.max(0, (this.tl || 0) - 0.55); if (this.long.visible) { const p = R.spot(a, 0.4); this.long.position.set(p.x, 0.95, p.z); this.long.rotation.y = a + Math.PI; this.long.scale.set(1, 1, Math.max(0.1, this.tl)); }
  }
  /** what he sucks in (feast.js has the wind for its open mouth: the same one) */
  _breath(dt, B, on) { const R = this.R, s = on && R.phase === 'play' && R.kind === 'worm' && (B.mode === 'trick' || B.mode === 'tell'), m = s ? R.biteAt(0.5) : null; super._breath(dt, s ? { mode: B.mode === 'trick' ? 'wide' : 'none', mouth: m } : { mode: 'none' }, on); if (s && B.mode === 'tell') this.rings.forEach((q, i) => { q.visible = true; q.position.set(m.x, 0.06, m.z); q.scale.setScalar(R.K.far * (0.75 + 0.125 * i)); q.material.opacity = 0.5; }); }
  _flames(dt, on) { if (!on || (this.fireT = (this.fireT || 0) - dt) > 0) return; this.fireT = 0.012; const R = this.R, a = R.B.a, s = -Math.sin(a), c = -Math.cos(a), p = R.spot(a, 0.4), V = this.g.vfx; for (let i = 0; i < 3; i++) { const v = 15 + Math.random() * 6, w = (Math.random() - 0.5) * 2.6; V.emit('blob', { x: p.x + s * Math.random(), y: 0.9 + Math.random() * 0.3, z: p.z + c * Math.random(), vx: s * v + c * w, vy: 0.3 + Math.random(), vz: c * v - s * w, size: 0.24 + Math.random() * 0.2, life: 0.5, drag: 0.6, grav: -1, grow: 1.2, color: [0xffd24a, 0xff7a1f, 0xff3a1a][i] }); } }
  dispose() { for (const H of this.hats.values()) H.o.removeFromParent(); for (const o of [this.lane, this.disc, this.beam, this.long, this.you]) o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); for (const m of [this.laneM, this.edgeM, this.discM, this.rimM, this.beam.material, this.long.material, this.you.material]) m.dispose(); super.dispose(); }
}
const _w = new THREE.Color(0xffffff);
