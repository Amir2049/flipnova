// FEED THE BEAST: the goal of the main game, in one sentence: throw them in his mouth, seven bites win.
//   he lives under the island. Whoever goes over the rim, or down through a hole in the floor, is eaten, and whoever sent
//   him there has a bite. Nobody is out: he chews, and spits him back onto the island where the eaten one points
//   every now and then he lays his chin on the rim and opens wide: he sucks, and everything that goes in counts double
//   whoever hangs on by the fingers is what he likes best: he comes, he looks, he snaps
// The clay (colossus.js) is how you get there: the less somebody has, the further he flies; twenty lumps make a giant for a
// while, who throws people like crumbs, and is a double meal himself.
// Render-free (tests/feast.test.mjs); the beast is drawn by render/beast.js and acted by feastFx.js, which only read this.
import { Colossus, COL } from './colossus.js';

export const FEAST = {
  win: 7, big: 2, credit: 6,                      // bites; what a double meal counts; seconds a blow is remembered
  deep: -1.35, over: 0.05,                       // under the rim: how far down he has you; from where he is on his way
  out: 1.5, speed: 7, turn: 0.55, sniff: 0.5,     // how far from the rim he swims, m/s; seconds between looks round
  chew: 1.0, aim: 1.25, fly: 0.8, at: 1.7,        // chewing; pointing; the way back; how high his mouth is
  land: { r: 1.5, push: 5.2, up: 3.2, dmg: 60 }, cursor: 8.5,      // spat out you are a cannonball; m/s of the mark you steer
  first: 11, every: 15, warn: 1.3, open: 7, r: 1.15, suck: 4.4, pull: 2.7,        // OPEN WIDE
  stare: 1.0, snap: 0.5, near: 1.6,              // hanging: how long he looks, how long the jaws stay open, how near he must be
  hold: 12, starve: 75, end: 120, rest: 7,        // a giant's seconds; when he starves (every meal is double, the floor goes); the very end
};
const TAU = 6.283185307179586, wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
/** the places where he opens his mouth: never in front, there you would see the back of his head */
const SPOTS = [1.35, 1.95, 2.6, -2.6, -1.95, -1.35];

export class Feast extends Colossus {
  constructor(key, fighters, rng) {
    super(key, fighters, rng); this.feast = true; this.F = FEAST;      // F: his clock; a mini game has a shorter one (minis.js)
    this.bites = new Map(fighters.map((f) => [f, 0])); this.eaten = new Map(fighters.map((f) => [f, []])); this.score = new Map(fighters.map((f) => [f, 0]));
    this.B = { a: 1.95, x: 0, z: -8, mode: 'prowl', t: 0, who: null, mouth: null, look: null }; this.nextOpen = FEAST.first; this.sniffT = 0; this.was = null; this.aims = new Map(); this.flying = new Map(); this.starving = false; this.top = null; this.tops = 0; this.done = null;
  }
  get length() { return 1e9; }                     // no last stand: the round is over when somebody has fed him five
  get win() { return this.F.win; }
  get respawnTime() { return FEAST.chew + FEAST.aim; }
  setup(env) {
    super.setup(env); this.ring = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, s = Math.sin(a), c = Math.cos(a); let r = 14; while (r > 2 && !env.inside(s * r, c * r, 0)) r -= 0.2; return r; });
    const p = this.spot(this.B.a, FEAST.out); this.B.x = p.x; this.B.z = p.z;
  }
  /** the whole island's rim, as it was before anything broke off: metres from the middle at angle a (0: toward the camera) */
  rimAt(a) { const u = ((a % TAU) + TAU) % TAU / TAU * 48, i = Math.floor(u) % 48, k = u - Math.floor(u); return this.ring[i] * (1 - k) + this.ring[(i + 1) % 48] * k; }
  spot(a, out = 0) { const r = this.rimAt(a) + out; return { x: Math.sin(a) * r, z: Math.cos(a) * r }; }
  _fit(f, size = 0) { super._fit(f, size); this.score.set(f, this.bites?.get(f) || 0); }

  // ------------------------------------------------------------------ eaten
  onDied(f, killer) {
    if (killer === f || !killer) { const by = f.lastHitBy; killer = by && by !== f && this.fighters.includes(by) ? killer : null; }
    const B = this.B, giant = !!f.colossus, wide = this.gulped === f, k = giant || wide || this.starving ? FEAST.big : 1; this.gulped = null;
    super.onDied(f, killer); this.flying.delete(f);
    const p = f.lastPos || f.center(), by = killer && this.bites.has(killer) ? killer : null; B.mode = wide ? B.mode : 'eat'; B.t = wide ? B.t : 0; B.who = f; if (!wide) { B.x = p.x; B.z = p.z; }
    if (by) {
      const n = this.bites.get(by) + k; this.bites.set(by, n); this.score.set(by, n); for (let i = 0; i < k; i++) this.eaten.get(by).push(f.slot); if (by.stats) by.stats.bites = (by.stats.bites || 0) + k;
      const L = this._first(); if (L !== this.top) { if (this.top) this.tops++; this.top = L; }
      this.events.push({ type: 'bite', f: by, who: f, n, k, how: giant ? 'giant' : wide ? 'wide' : this.starving ? 'starving' : null, last: n >= this.win }); if (n >= this.win) this.done ??= by;
    } else this.events.push({ type: 'snack', f, wide });
    if (f.stats) f.stats.eaten = (f.stats.eaten || 0) + 1;
    const L = this._first(), c = L && L !== f && L.alive ? L.center() : { x: 0, z: 0 }; this.aims.set(f, { x: c.x, z: c.z });      // his mark starts on whoever is ahead: that is whom he wants
  }
  /** who has fed him most (the first to get there, if two are level) */
  _first() { let b = null; for (const f of this.fighters) if (this.bites.get(f) > (b ? this.bites.get(b) : 0) || (b && f === this.top && this.bites.get(f) === this.bites.get(b))) b = f; return b; }
  /** where the eaten one comes out, and where he is going */
  mouthAt() { const B = this.B; if (B.mode === 'wide' && B.mouth) return { x: B.mouth.x, z: B.mouth.z }; return this.spot(B.a, 0.6); }
  spawnFor(f) {
    const A = this.aims.get(f); if (!A) return null; const m = this.mouthAt(); return { x: m.x, z: m.z, y: FEAST.at, yaw: Math.atan2(A.x - m.x, A.z - m.z) };
  }
  onSpawned(f) {
    super.onSpawned(f); const A = this.aims.get(f); if (!A) return; this.aims.delete(f); const m = this.mouthAt(), T = FEAST.fly, g = this.env.gravity?.() ?? 20;
    this.env.fling?.(f, { x: (A.x - m.x) / T, y: (0.3 - FEAST.at) / T + g * T / 2, z: (A.z - m.z) / T }); this.flying.set(f, { t: 0 }); this.events.push({ type: 'spit', f, x: A.x, z: A.z });
  }

  // ------------------------------------------------------------------ one step
  step(dt, ctx) {
    if (this.done) return { winner: this.done, how: 'feast' };
    const r = super.step(dt, ctx); if (r && r.how === 'stand') this._shrink(r.winner);
    if (!this.starving && this.clock >= this.F.starve) { this.starving = true; this.events.push({ type: 'starve' }); }
    this._aim(dt); this._cannon(dt); this._beast(dt);
    if (this.done) return { winner: this.done, how: 'feast' };
    if (this.clock >= this.F.end) return { winner: this._first() || this._big(), how: 'full' };
  }
  /** a giant is a giant for a while; then the clay runs off him and he is one of them again */
  _crown(f) { super._crown(f); this.hold = this.holdMax = FEAST.hold; this.tick = Math.ceil(this.hold); }
  _shrink(f) {
    const C = this.clay.get(f); this.giant = null; f.colossus = false; f.mega?.(false); f.gripN = 0; this.falls++; this.rest = FEAST.rest; C.loose = 0; const n = Math.max(0, C.base - COL.left);
    this._spill(f, n, f.center(), null, 1.5); this.events.push({ type: 'shrunk', f, n });
  }
  _topple(f, by, fell) { super._topple(f, by, fell); this.rest = Math.max(this.rest, FEAST.rest * 0.6); this.toppled = null; }

  /** the eaten one steers the mark of where he comes down; a bot follows the leader about */
  _aim(dt) {
    for (const [f, A] of this.aims) {
      if (f.alive) continue; let mx = f.input?.mx || 0, mz = f.input?.mz || 0;
      if (f.isBot) { const L = this._first(), T = L && L !== f && L.alive ? L : this.fighters.find((o) => o !== f && o.alive); if (T) { const c = T.center(), dx = c.x - A.x, dz = c.z - A.z, d = Math.sqrt(dx * dx + dz * dz); mx = d > 0.2 ? dx / d * 0.55 : 0; mz = d > 0.2 ? dz / d * 0.55 : 0; } }
      const x = A.x + mx * FEAST.cursor * dt, z = A.z + mz * FEAST.cursor * dt; if (this.env.inside(x, z, 0.6)) { A.x = x; A.z = z; } else if (this.env.inside(x, A.z, 0.6)) A.x = x; else if (this.env.inside(A.x, z, 0.6)) A.z = z;
      else if (!this.env.inside(A.x, A.z, 0.3)) { const d = Math.sqrt(A.x * A.x + A.z * A.z) || 1; A.x -= A.x / d * 4 * dt; A.z -= A.z / d * 4 * dt; }      // the floor went away under his mark
    }
  }
  _cannon(dt) {
    for (const [f, F] of [...this.flying]) {
      F.t += dt; if (!f.alive || F.t > 2.5) { this.flying.delete(f); continue; } if (F.t < 0.25 || !f.grounded) continue;
      this.flying.delete(f); this.env.shock?.(f, { ...FEAST.land, what: 'spat' }); this.events.push({ type: 'splat', f });
    }
  }

  // ------------------------------------------------------------------ the beast
  _swim(dt, to, k = 1) {
    const B = this.B, r = this.rimAt(B.a) + FEAST.out, d = wrap(to - B.a), s = Math.min(Math.abs(d), FEAST.speed * k * dt / r); B.a = wrap(B.a + (d < 0 ? -s : s)); const p = this.spot(B.a, FEAST.out), u = Math.min(1, dt * 5); B.x += (p.x - B.x) * u; B.z += (p.z - B.z) * u; return Math.abs(d) - s;
  }
  /** whom he smells: whoever hangs on by his fingers; else whoever stands nearest the rim */
  _smell() {
    let b = null, bd = 1e9; for (const f of this.fighters) { if (!f.alive || f.heldBy) continue; const c = f.center(), d = f.state === 'ledge' ? -9 : (this.env.edge?.(c.x, c.z) ?? 9) - (f === this.B.look ? 0.6 : 0); if (d < bd) { bd = d; b = f; } } this.B.look = b;
  }
  _beast(dt) {
    const B = this.B, e = this.env; B.t += dt; this.nextOpen -= dt;
    // whoever is on his way down is his, wherever that is
    for (const f of this.fighters) {
      if (!f.alive || f.parked || f.heldBy) continue; const c = f.center(); if (c.y > FEAST.over || e.inside(c.x, c.z, -0.05)) continue;
      if (c.y < FEAST.deep) { e.eat?.(f); if (this.done) return; continue; }
      if (B.mode === 'prowl' || (B.mode === 'eat' && B.t > 0.35) || (B.mode === 'stare')) { B.mode = 'lunge'; B.t = 0; B.who = f; this.events.push({ type: 'lunge', f }); }
    }
    if (B.mode === 'lunge') {
      const f = B.who, c = f.center(); if (!f.alive) { B.mode = 'prowl'; return; }
      B.x = c.x; B.z = c.z; if (f.state === 'ledge' || (e.inside(c.x, c.z, 0) && c.y > 0)) { B.mode = 'prowl'; B.t = 0; B.a = Math.atan2(c.x, c.z); this.events.push({ type: 'missed', f }); } return;
    }
    if (B.mode === 'eat') { if (B.t > FEAST.chew) { B.mode = 'prowl'; B.t = 0; B.a = Math.atan2(B.x, B.z); } return; }
    if (B.mode === 'warn' || B.mode === 'wide') return this._wide(dt);
    if ((this.sniffT -= dt) <= 0) { this.sniffT = FEAST.sniff; this._smell(); }
    const L = B.look, hang = L?.alive && L.state === 'ledge';
    if (this.nextOpen <= 0 && !hang && !this.rising) return this._openAt();
    if (B.mode === 'stare') {
      if (!hang || L !== B.who) { B.mode = 'prowl'; B.t = 0; return; } const E = L.edge || L.center(); this._swim(dt, Math.atan2(E.x, E.z), 3);
      if (!B.jaws && B.t > FEAST.stare) { B.jaws = true; this.events.push({ type: 'jaws', f: L }); } if (B.jaws && B.t > FEAST.stare + FEAST.snap) { B.jaws = false; B.t = 0; if (L.grip?.phase !== 'climb') { e.nip?.(L); this.events.push({ type: 'nip', f: L }); } } return;
    }
    if (!L) return; const c = hang ? L.edge || L.center() : L.center(), left = this._swim(dt, Math.atan2(c.x, c.z), hang ? 3 : FEAST.turn);
    if (hang && left * this.rimAt(B.a) < FEAST.near) { B.mode = 'stare'; B.t = 0; B.who = L; B.jaws = false; this.events.push({ type: 'stare', f: L }); }
  }
  /** OPEN WIDE: where most of them are, but never twice in the same place and never in front */
  _openAt() {
    const B = this.B; let x = 0, z = 0; for (const f of this.fighters) if (f.alive) { const c = f.center(); x += c.x; z += c.z; } let best = null, bd = 1e9; for (const a of SPOTS) { if (a === this.was) continue; const p = this.spot(a), d = Math.hypot(p.x - x / 2, p.z - z / 2); if (d < bd) { bd = d; best = a; } }
    this.was = best; B.mode = 'warn'; B.t = 0; B.who = null; B.to = best; this.events.push({ type: 'warn', a: best });
  }
  _wide(dt) {
    const B = this.B, e = this.env;
    if (B.mode === 'warn') { const left = this._swim(dt, B.to, 3); if (B.t < FEAST.warn || left > 0.03) return; B.mode = 'wide'; B.t = 0; const p = this.spot(B.to, -0.1); B.mouth = { x: p.x, z: p.z }; this.events.push({ type: 'wide', x: p.x, z: p.z }); return; }
    const M = B.mouth, end = B.t > FEAST.open; if (end) { B.mode = 'prowl'; B.t = 0; B.mouth = null; this.nextOpen = this.starving ? 4 : this.F.every; this.events.push({ type: 'shut' }); return; }
    if (B.t < 0.3) return;
    for (const f of this.fighters) {
      if (!f.alive || f.heldBy || f.invuln > 0 || this.rising?.f === f || f.state === 'ride') continue; const c = f.center(), dx = M.x - c.x, dz = M.z - c.z, d = Math.sqrt(dx * dx + dz * dz); if (d > FEAST.suck || c.y > 2.6) continue;
      if (d < (f.colossus ? FEAST.r + 0.25 : FEAST.r) && c.y < 2.1) { this.gulped = f; e.eat?.(f); this.gulped = null; if (this.done) return; continue; }
      if (!f.parked) e.suck?.(M, f, FEAST.pull * (1 - 0.72 * d / FEAST.suck) * (f.colossus ? 0.5 : 1), dt);
    }
    for (const l of this.lumps) if (!l.to) { const dx = M.x - l.x, dz = M.z - l.z, d = Math.sqrt(dx * dx + dz * dz); if (d < 2.6 && d > 0.05) { l.landed = false; l.vx = dx / d * 3; l.vz = dz / d * 3; l.vy = Math.max(l.vy, 0.6); } }
  }
  /** where to throw somebody you carry: into the open mouth, if it is near */
  throwTo(c) { const M = this.B.mode === 'wide' && this.B.t < FEAST.open - 1.2 ? this.B.mouth : null; if (!M) return null; const dx = M.x - c.x, dz = M.z - c.z, d = Math.sqrt(dx * dx + dz * dz); return d < 6 && d > 0.1 ? { x: dx / d, z: dz / d, d } : null; }

  // ------------------------------------------------------------------ on the cards, and the bots
  cardText(f) { return `${this.bites.get(f)}`; }
  /** the clock on the screen: until he starves, then until the end */
  get clockLeft() { return Math.max(0, (this.starving ? this.F.end : this.F.starve) - this.clock); }
  botGoal(f, me) {
    const c = me || f.center(), M = this.B.mouth || (this.B.mode === 'warn' ? this.spot(this.B.to) : null);
    if (M && !f.holding) { const d = Math.hypot(M.x - c.x, M.z - c.z), foe = this._prey(f, c), p = foe?.center(), near = p ? Math.hypot(p.x - c.x, p.z - c.z) : 9; if (d < 2.9 && (near > 1.6 || d < 1.9)) { const h = this.env.home?.(c.x, c.z) || [0, 0]; return { to: { x: h[0], z: h[1] }, speed: 1 }; } }
    return super.botGoal(f, me);
  }
  /** the leader is worth more, and so is whoever stands near the open mouth */
  _prey(f, c) {
    let best = null, bc = 1e9; const M = this.B.mouth, top = this._first();
    for (const o of this.fighters) {
      if (o === f || !o.alive || (o.invuln > 0.3 && !o.colossus)) continue; const p = o.center(); if (!this.env.inside(p.x, p.z, -0.3)) continue;
      const k = Math.hypot(p.x - c.x, p.z - c.z) + 0.15 * (this.n(o) - 10) - 0.5 * (o.hats?.length || 0) - (o === top ? 1.4 : 0) - ((this.env.edge?.(p.x, p.z) ?? 9) < 1.8 ? 1.4 : 0) - (M && Math.hypot(p.x - M.x, p.z - M.z) < 3.4 ? 2 : 0);
      if (k < bc) { bc = k; best = o; }
    }
    return best;
  }
}
