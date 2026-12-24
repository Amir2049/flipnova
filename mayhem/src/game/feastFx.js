// The beast acts (render/beast.js is his body, feast.js his rules): he swims round the island with his eyes on whoever
// stands badly, comes up under whoever falls, chews with the legs still kicking, swallows, burps, and spits them back.
// Looks and sounds only: it reads the rules and never changes them.
import * as THREE from 'three';
import { BeastMesh, BEAST_OF, POSE, pose0 } from '../render/beast.js';
import { FEAST } from './feast.js';

const _v = new THREE.Vector3(), wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }, up = (s) => String(s).toUpperCase(), DEEP = -7;
const YUM = ['CHOMP!', 'GULP!', 'YUM!', 'CRUNCH!', 'MUNCH!'];

export class FeastFx {
  constructor(fx) {
    this.fx = fx; this.g = fx.g; this.R = fx.R; const L = this.g.belly?.look || {}; this.beast = new BeastMesh(L.skin, L.hat, BEAST_OF[this.g.arena?.mapId] || 'worm'); fx.root.add(this.beast.root); this.T = pose0(); this.P = this.beast.P; this.t = 0; this.eat = null; this.spit = 0; this.lump = -1; this.blink = 2; this.lick = 4; this.burpT = 0; this.n = 0; this.said = {}; this.marks = new Map(); this.rings = []; this.hello = 1.5; this.dive = false;
    const S = this.R.spot(this.R.B.a, FEAST.out); Object.assign(this.P, { x: S.x, z: S.z, y: -9 });
    this.ringG = new THREE.RingGeometry(0.86, 1, 56); this.dotG = new THREE.CircleGeometry(0.16, 24); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(this.ringG, new THREE.MeshBasicMaterial({ color: 0xff4a6a, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 2; fx.root.add(m); this.rings.push(m); }
  }
  say(p, key, text, sub, f = null, every = 0) { const g = this.g; if (g.attract || (every && g.time - (this.said[key] ?? -99) < every)) return; this.said[key] = g.time; g.ui?.hype?.({ p, key, text, sub }, f); }
  /** somebody who plays on this screen */
  mine(f) { const N = this.g.net; return !!f && !f.isBot && !f.enemy && (!N?.on || f.slot === N.me); }
  get mouth() { const P = this.P; return _v.set(P.x + Math.sin(P.yaw) * 1.3, P.y + 0.2, P.z + Math.cos(P.yaw) * 1.3); }
  /** what else has to be in the picture */
  points() {
    const B = this.R.B, L = [], E = this.eat, box = (x, z, o) => { const r = Math.hypot(x, z) || 1; L.push(new THREE.Vector3(x + x / r * o, z < 2 ? 2.7 : 0.2, z + z / r * o), new THREE.Vector3(x + x / r * o, -0.6, z + z / r * o * 0.5)); };      // his whole head, not only his lips
    if (B.mode === 'wide' || B.mode === 'warn') { const p = this.R.spot(B.to, 0.4); box(p.x, p.z, 1.3); } else if (E && E.t < 0.95) box(E.x, E.z, 0.7);
    for (const [f, A] of this.R.aims) if (this.mine(f)) L.push(new THREE.Vector3(A.x, 0.6, A.z)); if (this.g.match?.state === 'intro') box(this.P.x, this.P.z, 0.2); if (this.spit > 0) { const m = this.mouth; L.push(new THREE.Vector3(m.x, 1.6, m.z)); } return L;
  }

  // ------------------------------------------------------------------ what happened
  event(e) {
    const g = this.g, A = g.audio, V = g.vfx, ui = g.ui, f = e.f, me = (x) => this.mine(x);
    switch (e.type) {
      case 'lunge': A.play('windmill_creak', { pos: f.center(_v), vol: 0.7, pitch: 0.55 }); return true;
      case 'missed': this.snapT = 0.35; A.play('stamp', { pos: f.center(_v), vol: 0.9, pitch: 1.5 }); if (me(f)) { ui?.toast?.(f, 'SO CLOSE!', 'catch'); g.rumble?.(f, 0.5, 120); } return true;
      case 'bite': case 'snack': {
        const who = e.type === 'bite' ? e.who : f, p = who.lastPos || who.center(new THREE.Vector3()), B = this.R.B, wide = e.how === 'wide' || e.wide, M = wide && B.mouth ? this.R.spot(B.to, 0.5) : { x: p.x, z: p.z }; this.eat = { t: 0, x: M.x, z: M.z, k: e.k || 1, who, wide, gulped: false }; this.beast.legsOf(who.color.getHex()); this.n++;
        const at = { x: M.x, y: 0.4, z: M.z }; A.play('crate_break', { pos: at, vol: 0.85, pitch: 0.62 }); A.play('splat', { pos: at, vol: 0.8, pitch: 0.75 }); g.camera.shake(0.35 + 0.15 * (e.k || 1)); V.chunks(M.x, Math.max(p.y, -1.2) + 0.6, M.z, who.color.getHex(), 12); V.puff(M.x, -0.4, M.z, { count: 7, size: 0.32, speed: 2.6 });
        if (g.attract) return true; if (me(who)) g.rumble?.(who, 1, 260);
        if (e.type === 'snack') { ui?.toastAt?.({ x: M.x, y: 1.6, z: M.z }, YUM[this.n % YUM.length], 'yum'); if (me(f)) this.say(3, 'self', 'YOU FED YOURSELF TO HIM', 'nobody gets a bite for that', f, 12); return true; }
        ui?.toastAt?.({ x: M.x, y: 1.6, z: M.z }, e.k > 1 ? `${YUM[this.n % YUM.length]} ×2` : YUM[this.n % YUM.length], e.k > 1 ? 'yum big' : 'yum'); if (this.R.wishes) return this.fed(e, M); ui?.bite?.(e.f, who, { x: M.x, y: 0.8, z: M.z }, e.k, e.n); g.hitStop?.(e.last ? 0.12 : 0.05); if (me(e.f)) { g.rumble?.(e.f, 0.7, 160); A.play('powerup_pickup', { vol: 0.7, pitch: 1.2 + 0.12 * Math.min(4, e.n) }); }
        const left = this.R.win - e.n; if (e.last) this.say(15, 'full', 'HE IS FULL!', `${e.f.name} fed him ${e.n} bites`, e.f); else if (left === 1 && this.last !== e.f) { this.last = e.f; this.say(12, 'one', 'ONE MORE BITE!', `and ${e.f.name} wins. ${me(e.f) ? 'Go!' : `Stop ${e.f.name}!`}`, e.f); A.play('bell', { vol: 0.8, pitch: 1.2 }); } else if (e.how === 'giant') this.say(11, 'big', 'GIANT MEAL! ×2', `${e.f.name} threw a giant in`, e.f); else if (e.how === 'wide') this.say(9, 'big', 'RIGHT IN THE MOUTH! ×2', `${e.f.name} has ${e.n} of ${FEAST.win}`, e.f); else if (this.R.top === e.f && this.lead && this.lead !== e.f) this.say(6, 'lead', `${up(e.f.def.name)} TAKES THE LEAD`, `${e.n} of ${FEAST.win} bites`, e.f, 4);
        if (this.R.top) this.lead = this.R.top; return true; }
      case 'stare': A.play('ledge_pull', { pos: f.center(_v), vol: 0.8, pitch: 0.5 }); if (me(f)) this.say(5, 'stare', 'HE SEES YOU!', 'climb before he snaps', f, 8); return true;
      case 'jaws': A.play('windmill_creak', { pos: f.center(_v), vol: 1, pitch: 0.7 }); return true;
      case 'nip': this.snapT = 0.3; A.play('stamp', { pos: f.center(_v), vol: 1, pitch: 0.8 }); return true;
      case 'warn': A.play('windmill_creak', { vol: 1, pitch: 0.42 }); A.play('gulp', { vol: 0.8, pitch: 0.4 }); g.camera.shake(0.3); this.say(8, 'wide', 'HE OPENS WIDE!', 'throw them in: it counts double', null, 5); return true;
      case 'wide': A.play('bomb_fuse', { pos: { x: e.x, y: 1, z: e.z }, vol: 0.5, pitch: 0.45 }); return true;
      case 'shut': this.snapT = 0.3; A.play('stamp', { vol: 0.7, pitch: 0.7 }); this.burpT = 0.6; return true;
      case 'spit': this.spit = 0.5; A.play('pop', { pos: this.mouth, vol: 1, pitch: 0.55 }); A.play('throw', { pos: this.mouth, vol: 0.9, pitch: 0.8 }); { const m = this.mouth; V.puff(m.x, m.y + 0.6, m.z, { count: 8, color: 0xd8f0a0, size: 0.24, speed: 3.4 }); } return true;
      case 'splat': { const c = f.center(_v); A.play('splat', { pos: c, vol: 0.9, pitch: 0.8 }); V.puff(c.x, 0.1, c.z, { count: 10, size: 0.3, speed: 3.6, flat: true }); g.camera.shake(0.25); g.arena.slabs?.dip?.(c.x, c.z, 8); return true; }
      case 'starve': A.play('explosion', { vol: 0.8, pitch: 0.4 }); g.camera.shake(0.8); this.say(13, 'starve', 'HE IS STARVING!', 'the floor cracks and every bite counts double'); return true;
      case 'shrunk': this.fx.skin(f); A.play('pop', { pos: f.center(_v), vol: 0.9, pitch: 0.5 }); { const c = f.center(_v); V.chunks(c.x, c.y + 0.5, c.z, f.color.getHex(), 18); } ui?.colossus?.('off', f); return true;
    }
    return false;
  }
  /** the words over a giant (colossusFx.js) */
  giantSub(f) { return this.mine(f) ? 'throw them all in: nobody can stop you now' : 'a giant in his mouth counts double'; }

  // ------------------------------------------------------------------ once a drawn frame
  /** is he under the island here? (he does not swim through clay) */
  _land(x, z) { return (this.R.env.edge?.(x, z) ?? -9) > -0.95; }
  update(dt) {
    const g = this.g, R = this.R, B = R.B, P = this.P, T = this.T, on = g.match?.state === 'fight'; this.t += dt; this.beast.t = this.t; if (dt <= 0) return;
    this.snapT = Math.max(0, (this.snapT || 0) - dt); this.spit = Math.max(0, this.spit - dt); this.burpT -= dt; let fast = 7, x = B.x, z = B.z, look = B.look, yaw, hole = false, rim = false;
    const S = R.spot(Math.atan2(B.x, B.z), FEAST.out), over = g.match?.state === 'roundEnd' || g.match?.state === 'results';
    Object.assign(T, { open: 0.07 + 0.05 * Math.sin(this.t * 1.7), pitch: 0, roll: 0.05 * Math.sin(this.t * 1.1), lid: 0.2, cross: 0, legs: 0, puff: 0, tongue: 0 });
    // ---- where he is and what he is doing
    const E = this.eat; if (E) E.t += dt;
    if (E && E.t < (E.wide ? 0.55 : FEAST.chew + (over ? 0.5 : 0))) {
      x = E.x; z = E.z; hole = true; fast = 22; const c = E.t / (E.wide ? 0.55 : FEAST.chew), front = z > 3; T.y = E.wide ? 0.5 : E.t < 0.1 ? P.y : front ? -0.5 : 0.55; T.pitch = E.t < 0.12 ? -1 : -0.42 - 0.18 * Math.sin(E.t * 15); T.open = E.t < 0.09 ? 0.6 : c < 0.75 ? 0.1 + 0.2 * Math.abs(Math.sin(E.t * 13)) : 0.02; T.legs = c < 0.62 ? 1 - 0.5 * c : 0; T.kick = P.kick + dt * 24; T.puff = 0.65; T.lid = c < 0.75 ? 0.55 : 0.85; T.roll = 0.16 * Math.sin(E.t * 13);
      const b = Math.floor(E.t * 4.2); if (b !== E.b && c < 0.7) { E.b = b; g.audio.play('crate_hit', { pos: { x, y: 0, z }, vol: 0.4, pitch: 0.6 }); } if (c > 0.72 && !E.gulped) { E.gulped = true; this.lump = 0; g.audio.play('gulp', { pos: { x, y: 0, z }, vol: 1, pitch: 0.55 }); this.burpT = 0.9 + Math.random() * 1.2; }
    } else if (on && B.mode === 'lunge' && B.who) { const c = B.who.center(_v); x = c.x; z = c.z; hole = true; fast = 30; T.y = Math.max(-5.5, Math.min(-1.2, c.y - 2)); T.open = 1; T.pitch = -1.15; T.lid = 0; T.tongue = 1; }
    else if (B.mode === 'wide' || B.mode === 'warn') { const w = B.mode === 'wide', s = R.spot(B.to, 0.75); if (w || Math.hypot(P.x - s.x, P.z - s.z) < 2) { x = s.x; z = s.z; rim = true; } T.y = w ? 0.28 : 0.9 + 0.12 * Math.sin(this.t * 20); T.open = w ? 0.95 + 0.05 * Math.sin(this.t * 9) : Math.min(1, B.t * 0.7); T.pitch = w ? -0.3 + 0.06 * Math.sin(this.t * 6) : -0.25; T.lid = 0; T.tongue = w ? 0.7 + 0.3 * Math.sin(this.t * 6) : 0.2; T.cross = w ? 0.15 : 0; yaw = Math.atan2(-x, -z); }
    else if (B.mode === 'stare') { T.y = z > 3 ? -1.35 : -0.35; T.open = B.jaws ? 1 : 0.12 + 0.1 * Math.sin(this.t * 5); T.pitch = -0.55; T.lid = 0; T.tongue = B.jaws ? 0.4 : 0.8 * Math.abs(Math.sin(this.t * 3)); look = B.who; x = S.x; z = S.z; }
    else {      // he swims round and looks; in front only his eyes come up, or he would hide the fight
      const f = Math.max(0, Math.min(1, (z + 1) / 5)); x = S.x; z = S.z; T.y = 0.15 - 1.75 * f + 0.14 * Math.sin(this.t * 1.9); if ((this.lick -= dt) < 0) { T.tongue = 1; T.open = 0.4; if (this.lick < -0.6) this.lick = 3 + Math.random() * 5; }
      if (g.attract && !on && !over) this.hello = 1;      // behind the title he waits with his mouth open
      if (this.hello > 0 && !on && !over) { this.hello -= dt; T.y += 0.8; T.open = 0.9; T.tongue = 1; T.lid = 0; } if (over) { T.lid = 0.6; T.puff = 0.5; T.y += 0.25; }
    }
    // about to spit: cheeks full, eyes crossed, then out with it
    let soon = 9; for (const [f] of R.aims) if (!f.alive) soon = Math.min(soon, f.respawnT ?? 9); const calm = B.mode === 'prowl' || B.mode === 'stare';
    if (on && calm && !(E && E.t < FEAST.chew) && soon < 0.75) { T.puff = 1; T.open = 0; T.cross = 1; T.pitch = -0.25 - 0.3 * (1 - soon / 0.75); T.lid = 0.05; T.y = Math.max(T.y, z > 3 ? -0.5 : 0.7); } if (this.spit > 0.12) { T.open = 0.9; T.puff = -0.8; T.pitch = 0.05; T.cross = 0.4; T.y = Math.max(T.y, z > 3 ? -0.3 : 0.8); fast = 24; }
    if (this.snapT > 0) { T.open = 0; T.cross = 0.6; fast = 26; } if (this.burpT > -0.35 && this.burpT < 0 && !(E && E.t < FEAST.chew) && B.mode !== 'wide') { if (!this.burped) { this.burped = true; const m = this.mouth; g.audio.play('ledge_pull', { pos: m, vol: 0.8, pitch: 0.42 }); g.vfx.puff(m.x, m.y + 0.3, m.z, { count: 5, color: 0xb8e080, size: 0.26, speed: 1.6 }); } T.open = 0.55; T.lid = 0.7; } else if (this.burpT > 0) this.burped = false;
    // ---- getting there: round the island on top, but under it only down in the deep
    const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), blocked = d > 1.6 && this._land(P.x + dx * 0.5, P.z + dz * 0.5) || d > 4; if (blocked) this.dive = true; const rate = fast > 18 ? 46 : 20;
    if (this.dive) { P.y -= rate * dt; if (P.y < DEEP) { P.x = x; P.z = z; P.y = fast > 18 ? Math.max(DEEP, T.y - 4) : DEEP; this.dive = false; if (hole) g.vfx.puff(x, -1.2, z, { count: 6, size: 0.35, speed: 2.2 }); } }
    else { const k = 1 - Math.exp(-dt * (hole ? 26 : fast)); P.x += dx * k; P.z += dz * k; const w = this._land(P.x, P.z) && !hole && !rim ? Math.min(T.y, -3.2) : T.y; P.y += (w - P.y) * (1 - Math.exp(-dt * fast)); }
    // ---- his face
    const Lk = look?.alive ? look.center(_v) : null, tx = Lk ? Lk.x : 0, tz = Lk ? Lk.z : 0; yaw ??= Math.atan2((B.mode === 'lunge' || E && E.t < 1 ? -P.x : tx - P.x), (B.mode === 'lunge' || E && E.t < 1 ? 6 - P.z : tz - P.z)); if (P.z > 4 && !hole && calm) yaw = Math.atan2(P.x > 0 ? -1 : 1, 0.25);      // in front he turns his face to us and looks at them out of the corner of his eye
    P.yaw += wrap(yaw - P.yaw) * (1 - Math.exp(-dt * 7)); const rel = wrap(Math.atan2(tx - P.x, tz - P.z) - P.yaw); T.ex = Math.max(-1, Math.min(1, rel * 1.4)) + 0.08 * Math.sin(this.t * 0.9); T.ey = Lk ? Math.max(-1, Math.min(0.6, (Lk.y - P.y - 1.4) * 0.35)) : 0; if ((this.blink -= dt) < 0) { T.lid = 1; if (this.blink < -0.1) this.blink = 1.5 + Math.random() * 3.5; }
    for (const k of ['open', 'pitch', 'roll', 'ex', 'ey', 'lid', 'cross', 'legs', 'puff', 'tongue']) P[k] += (T[k] - P[k]) * (1 - Math.exp(-dt * (k === 'open' ? 24 : k === 'ex' || k === 'ey' ? 11 : k === 'legs' ? 30 : 15))); P.kick = T.kick ?? P.kick;
    if (this.lump >= 0) { this.lump += dt * 1.5; if (this.lump > 1.1) this.lump = -1; } P.lump = this.lump; const r = Math.hypot(P.x, P.z) || 1; P.bx = P.x + P.x / r * 1.4; P.bz = P.z + P.z / r * 1.4; P.by = Math.min(-9.5, P.y - 5);
    this.beast.set(P); this._breath(dt, B, on); this._marks(dt);
  }
  /** the wind that goes into him, and the rings that say how far it reaches */
  _breath(dt, B, on) {
    const M = on && B.mode === 'wide' ? B.mouth : null, w = on && B.mode === 'warn' ? this.R.spot(B.to, -0.1) : null, at = M || w; this.rings.forEach((m, i) => { m.visible = !!at; if (!at) return; const u = (this.t * (M ? 1.1 : 0.5) + i / 3) % 1, r = M ? FEAST.suck * (1 - u) + 0.5 * u : FEAST.suck * (0.7 + 0.3 * u); m.position.set(at.x, 0.06, at.z); m.scale.setScalar(r); m.material.opacity = (M ? 0.6 : 0.4) * Math.sin(u * Math.PI); });
    if (!M || (this.airT = (this.airT || 0) - dt) > 0) return; this.airT = 0.035; const V = this.g.vfx, a = Math.atan2(-M.x, -M.z) + (Math.random() - 0.5) * 2.4, r = 2.4 + Math.random() * 2.2, x = M.x + Math.sin(a) * r, z = M.z + Math.cos(a) * r, y = 0.2 + Math.random() * 1.3; V.emit('blob', { x, y, z, vx: (M.x - x) * 2.4, vy: (0.7 - y) * 1.6, vz: (M.z - z) * 2.4, size: 0.07 + Math.random() * 0.09, life: 0.42, drag: 0.2, grav: 0, grow: 0, color: this.g.vfx.ground || 0xffffff });
  }
  /** where the eaten ones are coming down */
  _marks(dt) {
    const A = this.R.aims, g = this.g; for (const [f, m] of this.marks) if (!A.has(f)) { this.fx.root.remove(m); m.children.forEach((c) => c.material.dispose()); this.marks.delete(f); }
    for (const [f, a] of A) {
      if (f.alive) continue; let m = this.marks.get(f); if (!m) { m = new THREE.Group(); for (const G of [this.ringG, this.dotG]) { const q = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: f.color.getHex(), transparent: true, opacity: 0.9, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.renderOrder = 3; m.add(q); } this.fx.root.add(m); this.marks.set(f, m); }
      const show = (f.respawnT ?? 0) < FEAST.aim; m.visible = show; const u = Math.max(0, Math.min(1, (f.respawnT ?? 0) / FEAST.aim)), k = this.mine(f) ? 1 : 0.6; m.position.set(a.x, 0.07, a.z); m.children[0].scale.setScalar((0.55 + 1.5 * u) * (0.7 + 0.3 * k)); m.children[1].scale.setScalar(k * (1 + 0.25 * Math.sin(this.t * 14))); m.children.forEach((c) => { c.material.opacity = k < 1 ? 0.55 : 0.95; });
    }
  }

  // ------------------------------------------------------------------ for the replay
  snap(out) { const a = out || new Float32Array(POSE.length); POSE.forEach((k, i) => { a[i] = this.P[k]; }); return a; }
  show(a, b, u) { const Q = (this.Q ||= pose0()), far = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 4; POSE.forEach((k, i) => { Q[k] = a[i] + (b[i] - a[i]) * (far ? 0 : u); }); this.beast.set(Q); return Q; }
  back() { this.beast.set(this.P); }
  dispose() { this.beast.dispose(); this.ringG.dispose(); this.dotG.dispose(); for (const m of this.rings) m.material.dispose(); for (const m of this.marks.values()) m.children.forEach((c) => c.material.dispose()); }
}
