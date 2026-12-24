// BE THE BEAST: everybody has one turn as the monster. Whoever's turn it is jumps into his mouth and steers him:
//   the stick is where round the island he swims; hold PUNCH and he takes aim (the longer, the further), let go and he bites;
//   GRAB is the trick that only this beast has (tricks.js). Whoever he eats, or whoever falls, is a point for him
//   miss, and his chin lies on the island for a moment: hit it, and one of his teeth is a point for YOU
// When everybody has had a turn, most points win. Whoever is behind goes last, and knows what it takes.
// As a mini game (`hunt`, minis.js) there is one turn only: whoever has the fewest stars is the beast, whoever he eats is out,
// and he wins if he gets everybody; if not, everybody who still stands has won.
// Render-free (tests/bebeast.test.mjs). bebeastFx.js draws it. Built on the clay, the rim and the spitting of feast.js.
import { Colossus } from './colossus.js';
import { Feast, FEAST } from './feast.js';
import { TRICKS } from './tricks.js';

export const TURN = {
  time: [0, 30, 32, 27, 23], change: 2.3, jump: 0.75,      // seconds a turn, by players; between turns; the leap into his mouth
  swim: 12, creep: 0.17,                             // m/s round the rim; how much of it while he takes aim
  near: 1.9, far: 6.0, full: 1.0, tell: 0.3,          // how deep he bites: a tap, a full charge (after so many seconds); never without a warning
  r: 0.98, high: 1.7, fast: 0.15, per: 0.028,        // width of the bite; over it you can jump; seconds it takes, and more for every metre
  chew: 1.0, stuck: 0.7, more: 0.55, back: 0.28,       // mouth full; chin on the floor after a miss, longer after a long one; and back
  hurt: 1.05, head: 1.45,                            // a tooth lost; how big his head is for a fist
  bite: 3,                                          // (a hunt) seconds a tooth costs him
  trick: 6.5, first: 2, spit: 1.15,                   // seconds between tricks; before the first one; the eaten one points where he lands
};
const TAU = 6.283185307179586, wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

export class BeBeast extends Feast {
  constructor(key, fighters, rng) {
    super(key, fighters, rng); this.turns = true; this.pts = new Map(fighters.map((f) => [f, 0])); this.teeth = new Map(fighters.map((f) => [f, 0]));
    const D = fighters.slice(); for (let i = D.length - 1; i > 0; i--) { const j = Math.floor(this.rng.next() * (i + 1)); [D[i], D[j]] = [D[j], D[i]]; } this.draw = D; this.left = D.slice();      // the draw decides between equals
    this.rider = null; this.prev = null; this.phase = null; this.t = 0; this.T = TURN.time[Math.min(4, fighters.length)]; this.no = 0; this.was = {}; this.brain = { t: 0, on: null };
    Object.assign(this.B, { a: Math.PI, mode: 'change', ext: 0, c: 0, cool: 0 }); this.meals = 0;
  }
  get respawnTime() { return TURN.chew + TURN.spit; }
  get lives() { return this.hunt ? 2 : 99; }
  get clockLeft() { return this.phase === 'play' ? Math.max(0, this.T - this.t) : this.T; }
  setup(env) { super.setup(env); this.kind = env.beast?.() || 'worm'; this.K = TRICKS[this.kind]; }
  _fit(f, size = 0) { super._fit(f, size); this.score.set(f, this.pts?.get(f) || 0); }
  _add(f, n) { const v = this.pts.get(f) + n; this.pts.set(f, v); this.score.set(f, v); const L = this._first(); if (L !== this.top) { if (this.top) this.tops++; this.top = L; } return v; }
  _first() { let b = null; for (const f of this.fighters) { const n = this.pts.get(f), m = b ? this.pts.get(b) : 0; if (n > m || (b && f === this.top && n === m)) b = f; } return b; }
  /** who is next: whoever has most, so that the last one to go is the one who has to catch up */
  next() { if (this.hunt) return this.left.slice().sort((a, b) => (this.env.stars?.(a) || 0) - (this.env.stars?.(b) || 0) || !!a.isBot - !!b.isBot || this.draw.indexOf(a) - this.draw.indexOf(b))[0]; return this.left.slice().sort((a, b) => this.pts.get(b) - this.pts.get(a) || this.draw.indexOf(a) - this.draw.indexOf(b))[0] || null; }
  canRespawn(f) { return f !== this.rider && (!this.hunt || f.lives > 0); }

  // ------------------------------------------------------------------ whose turn
  _change() {
    const B = this.B, n = this.next(); this.prev = this.rider; this.rider = n; this.left = this.left.filter((f) => f !== n); this.no++; this.phase = 'change'; this.t = 0; this.jumped = false; this.gone = false; this.meals = 0;
    B.mode = 'change'; B.t = 0; B.ext = 0; B.c = 0; B.trick = null; B.mouth = null; B.cool = TURN.first; this.was = { punch: true, grab: true }; this.brain = { t: 0, on: null }; this.aims.delete(n); this.flying.delete(n);
    if (this.prev) { this.aims.set(this.prev, { x: 0, z: 0 }); this.prev.respawnT = 0.35; } this.env.mend?.();
    this.events.push({ type: 'turn', f: n, prev: this.prev, no: this.no, of: this.fighters.length });
  }
  _changing(dt) {
    const B = this.B, f = this.rider; this._swim(dt, Math.PI, 1.8);
    if (!this.jumped && this.t > 0.3 && f.alive && f.state === 'normal' && !f.heldBy) {      // he leaps in
      this.jumped = true; const m = this.spot(B.a, 0.9), c = f.center(), T = TURN.jump, g = this.env.gravity?.() ?? 20; if (f.holding) f.dropHeld?.(); this.env.fling?.(f, { x: (m.x - c.x) / T, y: (1.2 - c.y) / T + g * T / 2, z: (m.z - c.z) / T }); this.events.push({ type: 'leap', f });
    }
    if (!this.gone && this.t > 0.35 + TURN.jump) { this.gone = true; if (f.alive) { this.heads.died(f); this.env.hide?.(f); } this.events.push({ type: 'inside', f }); }
    if (this.t > TURN.change) { this.phase = 'play'; this.t = 0; B.mode = 'prowl'; B.t = 0; this.events.push({ type: 'go', f }); }
  }

  // ------------------------------------------------------------------ one step
  step(dt, ctx) {
    this.rest = 9;                                   // nobody grows into a giant here: he is the giant
    Colossus.prototype.step.call(this, dt, ctx); if (!this.phase) this._change();
    this.t += dt; this._aim(dt); this._cannon(dt); const B = this.B; B.t += dt; this._falling();
    if (this.phase === 'change') { this._changing(dt); return; }
    this._ride(dt);
    if (this.hunt) {
      const L = this.fighters.filter((f) => f !== this.rider && (f.alive || f.lives > 0)); if (L.length !== this.leftN) { if (L.length === 1 && this.leftN > 1) this.events.push({ type: 'lastone', f: L[0] }); this.leftN = L.length; }
      if (!L.length) return { winner: this.rider, how: 'hunt' }; if (this.t >= this.T && B.mode !== 'strike' && B.mode !== 'trick') return { winner: L[0], winners: L, how: 'escaped' }; return;
    }
    if (this.t >= this.T && B.mode !== 'strike' && B.mode !== 'trick') { if (this.left.length) this._change(); else return { winner: this._winner(), how: 'turns' }; }
  }
  /** most points; between equals, whoever was eaten less; else nobody */
  _winner() { const S = this.fighters.slice().sort((a, b) => this.pts.get(b) - this.pts.get(a) || this._ate(a) - this._ate(b)), [a, b] = S; return b && this.pts.get(a) === this.pts.get(b) && this._ate(a) === this._ate(b) ? null : a; }
  _ate(f) { return f.stats?.eaten || 0; }
  _falling() {
    for (const f of this.fighters) { if (!f.alive || f.parked || f.heldBy || f === this.rider) continue; const c = f.center(); if (c.y < FEAST.deep && !this.env.inside(c.x, c.z, -0.05)) this.env.eat?.(f, this.phase === 'play' ? this.rider : null); }
  }
  onDied(f) {
    Colossus.prototype.onDied.call(this, f, null); this.flying.delete(f); const r = this.phase === 'play' ? this.rider : null, bit = this.biting === f; if (f === r) return;
    if (f.stats) f.stats.eaten = (f.stats.eaten || 0) + 1; const c = this.fighters.find((o) => o !== f && o !== this.rider && o.alive)?.center() || { x: 0, z: 0 }; this.aims.set(f, { x: c.x, z: c.z });
    if (!r) { this.events.push({ type: 'snack', f }); return; }
    const n = this._add(r, 1); this.bites.set(r, this.bites.get(r) + 1); this.eaten.get(r).push(f.slot); this.meals++; if (r.stats) r.stats.bites = (r.stats.bites || 0) + 1; this.events.push({ type: 'gulp', f: r, who: f, n, bit, meals: this.meals });
  }

  // ------------------------------------------------------------------ the beast, steered
  /** metres his mouth is in over the rim (less than nothing: he waits outside) */
  get depth() { return this.B.ext; }
  /** the point the bite is at, and where his head is */
  biteAt(d = this.B.ext) { return this.spot(this.B.a, -d); }
  headAt() { return this.spot(this.B.a, 1.1 - this.B.ext); }
  get reach() { const c = Math.min(1, this.B.c / TURN.full); return Math.min(TURN.near + (TURN.far - TURN.near) * c, this.rimAt(this.B.a) - 0.3); }
  _go(mode) { this.B.mode = mode; this.B.t = 0; }
  _ride(dt) {
    const B = this.B, f = this.rider, I = f.isBot ? this._think(dt) : f.input || {}, hit = I.punch && !this.was.punch, trick = I.grab && !this.was.grab, down = !!I.punch; this.was = { punch: !!I.punch, grab: !!I.grab }; B.cool = Math.max(0, B.cool - dt);
    const l = Math.sqrt((I.mx || 0) * (I.mx || 0) + (I.mz || 0) * (I.mz || 0)), swim = (k) => { if (l > 0.3) this._swim(dt, Math.atan2(I.mx, I.mz), k * TURN.swim / FEAST.speed * Math.min(1, l)); };
    if (hit) this.want = 0.25; else this.want = Math.max(0, (this.want || 0) - dt);      // a press a little early still counts
    switch (B.mode) {
      case 'prowl': B.ext = -0.4; swim(1); if (trick && B.cool <= 0) { B.trick = this.kind; B.done = new Set(); this._go('tell'); B.cool = TURN.trick; this.events.push({ type: 'tell', f }); } else if (this.want > 0) { this.want = 0; B.c = 0; this._go('aim'); this.events.push({ type: 'takeaim', f }); } return;
      case 'aim': swim(TURN.creep); B.c += dt; if (!down && B.t >= TURN.tell) { B.to = this.reach; B.dur = TURN.fast + TURN.per * B.to; B.got = 0; this._go('strike'); this.events.push({ type: 'strike', f }); } return;
      case 'strike': { const a = B.ext, k = Math.min(1, B.t / B.dur); B.ext = -0.4 + (B.to + 0.4) * k; this._sweep(a, B.ext); if (k >= 1) { const p = this.biteAt(); if (B.got) this._go('eat'); else { B.hold = TURN.stuck + TURN.more * Math.min(1, B.c / TURN.full); this._go('stuck'); this.env.crack?.(p.x, p.z, f); this.events.push({ type: 'stuck', f, x: p.x, z: p.z }); } } return; }
      case 'eat': B.ext = Math.max(-0.4, B.ext - 9 * dt); swim(0.6); if (B.t > TURN.chew) this._go('prowl'); return;
      case 'stuck': this._part(dt); if (B.t > B.hold) this._go('back'); return;
      case 'hurt': B.ext = Math.max(-0.4, B.ext - 5 * dt); if (B.t > TURN.hurt) this._go('prowl'); return;
      case 'back': B.ext = Math.max(-0.4, B.ext - 26 * dt); if (B.t > TURN.back) this._go('prowl'); return;
      case 'tell': B.ext = this.K.chin ? Math.min(0.5, B.ext + 4 * dt) : -0.4; if (this.kind === 'alien') swim(0.25); if (B.t > this.K.tell) { this._go('trick'); this.events.push({ type: 'trick', f, ...this.biteAt(0) }); } return;
      case 'trick': if (this.kind === 'alien') swim(0.3); this._trick(dt); if (this.K.chin) this._part(dt); if (B.mode === 'trick' && B.t > this.K.t) this._go(B.got ? 'eat' : 'back'); return;
    }
  }
  _foes() { return this.fighters.filter((f) => f !== this.rider && f.alive && !f.heldBy); }
  _eat(f) { this.biting = f; this.B.got = (this.B.got || 0) + 1; this.env.eat?.(f, this.rider); this.biting = null; }
  /** everybody between the last place of his mouth and this one */
  _sweep(a, b) {
    const s = Math.sin(this.B.a), c = Math.cos(this.B.a), R = this.rimAt(this.B.a);
    for (const f of this._foes()) { if (f.invuln > 0) continue; const p = f.center(); if (p.y > TURN.high) continue; const along = R - (p.x * s + p.z * c), off = Math.abs(p.x * c - p.z * s), over = along < a ? a - along : along > b ? along - b : 0; if (off * off + over * over < TURN.r * TURN.r) this._eat(f); }
  }
  /** nobody stands inside his chin */
  _part(dt) { const h = this.headAt(); for (const f of this._foes()) if (!f.parked) this.env.part?.(f, h.x, h.z, 1.25, dt); }

  // ------------------------------------------------------------------ hitting him
  get soft() { const m = this.B.mode; return this.phase === 'play' && (m === 'stuck' || (this.K.chin && (m === 'trick' || (m === 'tell' && this.B.t > 0.2)))); }
  /** a fist at c, r wide (fighter.js). True if it found his chin */
  beastHit(c, r, by) {
    if (!this.soft || by === this.rider || !this.fighters.includes(by)) return false; const h = this.headAt(), dx = c.x - h.x, dz = c.z - h.z, m = TURN.head + r; if (dx * dx + dz * dz > m * m || c.y > 3) return false;
    const n = this._add(by, 1); this.teeth.set(by, this.teeth.get(by) + 1); if (by.stats) by.stats.teeth = (by.stats.teeth || 0) + 1; this.B.got = 0; if (this.hunt) this.t += TURN.bite; this._go('hurt'); this.events.push({ type: 'tooth', f: by, n, x: h.x, z: h.z }); return true;
  }
  onExplode(c, owner) { super.onExplode(c); if (owner) this.beastHit({ x: c.x, y: c.y, z: c.z }, 1.2, owner); }

  // ------------------------------------------------------------------ the six tricks
  /** how far in from the rim somebody is along the beast's line, and how far beside it */
  _line(p) { const s = Math.sin(this.B.a), c = Math.cos(this.B.a); return { d: this.rimAt(this.B.a) - (p.x * s + p.z * c), off: Math.abs(p.x * c - p.z * s), side: p.x * c - p.z * s }; }
  beamAt() { return this.biteAt(this.K.far); }
  _trick(dt) {
    const B = this.B, K = this.K, e = this.env, s = Math.sin(B.a), c = Math.cos(B.a), once = B.t <= dt * 1.5, M = this.biteAt(K.chin ? 0.5 : 0);
    if (once) B.got = 0; if (once && this.kind === 'walrus') { e.crack?.(M.x, M.z, this.rider, true); }
    for (const f of this._foes()) {
      if (f.invuln > 0) continue; const p = f.center(), dx = M.x - p.x, dz = M.z - p.z, d = Math.sqrt(dx * dx + dz * dz) || 1, L = this._line(p);
      if (this.kind === 'worm') { if (d < 1.3 && p.y < 2.2) { this._eat(f); continue; } if (d < K.far && !f.parked) e.suck?.(M, f, 4.3 * (1 - 0.6 * d / K.far), dt); }
      else if (this.kind === 'alien') { const b = this.beamAt(), q = Math.sqrt((b.x - p.x) * (b.x - p.x) + (b.z - p.z) * (b.z - p.z)); if (B.done.has(f) ? d < 1.2 : false) { this._eat(f); continue; } if (!f.parked && (q < K.r || (B.done.has(f) && L.off < K.r + 0.4 && L.d < K.far + 1))) { B.done.add(f); e.lift?.(f, M, 3.4, dt); } else B.done.delete(f); }
      else if (B.done.has(f)) continue;
      else if (this.kind === 'dragon') { if (L.d > -0.5 && L.d < K.far * Math.min(1, B.t / 0.3) && L.off < K.r + 0.06 * L.d && p.y < 2.4) { B.done.add(f); e.zap?.(f, { x: -s * 6.5, y: 3, z: -c * 6.5 }, { dmg: 60, burn: 1.5, by: this.rider, what: 'fire' }); } }
      else if (this.kind === 'toad') { if (!B.done.size && L.d > 0 && L.d < K.far * Math.min(1, B.t / 0.2) && L.off < K.r && p.y < 2.2) { B.done.add(f); const q = this.biteAt(0.9), T = 0.42, g = e.gravity?.() ?? 20; e.zap?.(f, { x: (q.x - p.x) / T, y: g * T / 2, z: (q.z - p.z) / T }, { stun: 1.0, set: true, by: this.rider, what: 'tongue' }); this.events.push({ type: 'caught', f }); } }
      else if (once && this.kind === 'angler') { const away = Math.abs(wrap(Math.atan2(dx, dz) - (f.yaw || 0))); if (d < K.far && away < 1.75) { B.done.add(f); e.zap?.(f, null, { stun: 1.35, by: this.rider, what: 'flash' }); this.events.push({ type: 'dazed', f }); } }
      else if (once && this.kind === 'walrus') { if (d < K.far && f.grounded !== false && !f.parked) { B.done.add(f); const k = 1 - 0.5 * d / K.far; e.zap?.(f, { x: dx / d * 3.4 * k, y: 6.5 * k, z: dz / d * 3.4 * k }, { stun: 0.8, dmg: 45, by: this.rider, what: 'slam' }); } }
    }
  }

  // ------------------------------------------------------------------ bots: how one steers him
  _skill(f) { return this.env.skill?.(f) ?? 0.6; }
  _think(dt) {
    const B = this.B, M = this.brain, sk = this._skill(this.rider), R = this.rng, out = { mx: 0, mz: 0, punch: false, grab: false }; M.t -= dt; const F = this._foes().filter((f) => !(f.invuln > 0.25));
    if (M.t <= 0 || !M.on?.alive) {
      M.t = 0.45 + 0.5 * (1 - sk); let b = null, bc = 1e9; for (const f of F) { const p = f.center(), a = Math.atan2(p.x, p.z), d = this.rimAt(a) - Math.sqrt(p.x * p.x + p.z * p.z), k = Math.abs(wrap(a - B.a)) * 0.9 + Math.max(0, d - 2) * 0.45 - (f.stun > 0.3 || f.state === 'ko' ? 1.2 : 0) + (M.last === f ? 0.8 : 0) + 0.5 * R.next(); if (k < bc) { bc = k; b = f; } } M.on = b; M.err = (R.next() - 0.5) * 2.2 * (1.15 - sk);
    }
    const f = M.on; if (!f?.alive) return out; const p = f.center(), v = M.p && M.pf === f ? { x: (p.x - M.p.x) / dt, z: (p.z - M.p.z) / dt } : { x: 0, z: 0 }; M.p = { x: p.x, z: p.z }; M.pf = f; M.vx = (M.vx || 0) * 0.9 + v.x * 0.1; M.vz = (M.vz || 0) * 0.9 + v.z * 0.1;
    const lead = 0.2 * sk, x = p.x + M.vx * lead, z = p.z + M.vz * lead, a = Math.atan2(x, z), L = this._line({ x, z }), off = L.off + Math.abs(M.err) * 0.4; if (L.off > 0.25) { out.mx = Math.sin(a); out.mz = Math.cos(a); }
    if (B.mode === 'prowl') {
      if (B.cool <= 0 && B.t > 0.2 && this._good(L, p)) out.grab = R.next() < dt * 5; else if (off < 1.3 && L.d < TURN.far + 0.3 && B.t > 0.25 + 0.6 * (1 - sk)) out.punch = !this.was.punch;
    } else if (B.mode === 'aim') { const far = this.reach >= Math.min(TURN.far, L.d + 0.35 + M.err * 0.5); out.punch = !(B.t >= TURN.tell && ((far && off < 1.1) || (far && B.t > 1.1 + 0.8 * sk) || B.t > 2.4)); if (!out.punch) M.last = f; }
    return out;
  }
  _good(L, p) { const K = this.K; return this.kind === 'worm' || this.kind === 'walrus' ? L.d < K.far - 1.2 && L.off < 3 : this.kind === 'angler' ? L.d < 6 && L.off < 4 : this.kind === 'alien' ? Math.abs(L.d - K.far) < 1.1 && L.off < 0.9 : L.off < 0.7 && L.d < K.far - 1; }

  // ------------------------------------------------------------------ bots: how one gets away from him, and at him
  botGoal(f, me) {
    const c = me || f.center(), B = this.B, L = this._line(c), sk = this._skill(f), s = Math.sin(B.a), k = Math.cos(B.a); if (this.phase !== 'play') return super.botGoal(f, me);
    const aside = (n) => { const w = (L.side || (f.slot % 2 ? 1 : -1)) > 0 ? 1 : -1; for (const q of [w, -w]) { const x = c.x + k * q * n - s * 0.6, z = c.z - s * q * n - k * 0.6; if (this.env.inside(x, z, 0.7)) return { to: { x, z }, speed: 1 }; } const h = this.env.home?.(c.x, c.z) || [0, 0]; return { to: { x: h[0], z: h[1] }, speed: 1 }; };
    if (this.soft && L.d < 9) { const h = this.headAt(), d = Math.sqrt((h.x - c.x) * (h.x - c.x) + (h.z - c.z) * (h.z - c.z)), time = B.mode === 'stuck' ? B.hold - B.t : 0.8; if (d - 1.6 < 5 * time) return { to: d < 2.1 ? { x: c.x + (h.x - c.x) * 0.25, z: c.z + (h.z - c.z) * 0.25 } : h, speed: d < 1.7 ? 0.3 : 1, punch: d < 2.6 }; }
    const see = B.t > 0.16 + 0.4 * (1 - sk);
    if (B.mode === 'aim' && see && L.off < 1.7 && L.d < this.reach + 2.2) return aside(2.6);
    if (B.mode === 'tell' && see) {
      if (this.kind === 'walrus') { if (L.d < this.K.far + 1 && B.t > this.K.tell - 0.24 && f.sawSlam !== this.no + B.cool) { return { to: { x: c.x - s, z: c.z - k }, speed: 1, jump: true }; } }
      else if (this.kind === 'angler' || this.kind === 'worm') return { to: { x: c.x - s * 3, z: c.z - k * 3 }, speed: 1 };
      else if (this.kind === 'alien') { const b = this.beamAt(); if (Math.hypot(b.x - c.x, b.z - c.z) < 2.4) return aside(2.6); } else if (L.off < 1.8) return aside(2.6);
    }
    if (B.mode === 'trick' && (this.kind === 'worm' || this.kind === 'alien') && L.d < 6 && L.off < 4) return { to: { x: c.x - s * 3, z: c.z - k * 3 }, speed: 1 };
    // he is on my side and I stand near the water
    if (L.off < 3.2 && L.d < 2.6 && L.d > -1) { const h = this.env.home?.(c.x, c.z) || [0, 0]; return { to: { x: h[0], z: h[1] }, speed: 1 }; }
    return super.botGoal(f, me);
  }
  throwTo() { return null; }
  _prey(f, c) { return Colossus.prototype._prey.call(this, f, c); }
  cardText(f) { return `${this.pts.get(f)}`; }
  /** what the buttons of a phone say while he is the beast */
  words(f) { return f === this.rider ? { grab: this.K.name.split(' ')[0], punch: this.B.mode === 'aim' ? 'LET GO!' : 'BITE', jump: '' } : null; }
  /** what the bar under a name shows: his trick, while he is the beast */
  sigOf(f) { return f === this.rider && this.phase === 'play' ? { name: this.K.name, cd: this.B.cool / TURN.trick, ready: this.B.cool <= 0, phase: this.B.mode === 'trick' || this.B.mode === 'tell' ? 'charge' : null } : null; }
}
