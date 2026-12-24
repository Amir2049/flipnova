// RAISE YOUR BEAST: first a nursery, then a rodeo.
//   everybody has an egg on the rim. Clay you bring it hatches it and makes it bigger; others may knock some out of it again
//   when the bell goes you jump on its back: STICK runs, PUNCH bites a piece off somebody, JUMP comes down on them
//   a big one hits hard and is slow; a small one is quick, and from behind every bite counts double, so nobody has lost early
// Nobody is ever out: who falls or is swallowed is back in two seconds, smaller. The biggest beast at the end wins.
// The clay is colossus.js. Render-free (tests/raise.test.mjs); raiseFx.js draws it.
import { Colossus, COL } from './colossus.js';
import { Feast } from './feast.js';

export const RAISE = {
  time: 42, mount: 2.7, fight: 30,               // seconds of each part
  keep: 8, hatch: 3, near: 2.0, eat: 0.13, egg: 6, worth: 1.7,          // the clay that stays yours; how near the egg; seconds a lump; what a beast weighs that nobody fed, and what a lump it ate adds
  more: 1.35,                                    // the well throws one more lump every so often
  raid: { n: 2, gap: 0.4, after: 3, mad: 4, r: 1.05 },        // knocked out of it by a fist; three times, and it is angry for a while and nobody touches it
  wind: 0.2, cool: 0.55, miss: 0.85, reach: 0.55, cone: 0.35, take: 2, tail: 0.45, lunge: 7.5, push: 5.5,
  slam: { air: 0.28, heavy: 18, r: 2.5, push: 6.5, up: 3.2 }, min: 5, cap: 60, back: 1.7, fall: 5,          // a fall in the rodeo takes five lumps, not half of what it grew
};
export const KIND_LIST = ['worm', 'dragon', 'angler', 'walrus', 'alien', 'toad'];
const TAU = 6.283185307179586;
/** how wide a beast of so many lumps is, metres from the middle */
export const girth = (n) => 0.6 + 0.024 * Math.min(45, n);

export class Raise extends Colossus {
  constructor(key, fighters, rng) {
    super(key, fighters, rng); this.raises = true; this.phase = 'raise'; this.t = 0; this.fed = new Map(fighters.map((f) => [f, 0])); this.top = null; this.tops = 0; this.nests = new Map(); this.moreT = 0.5; this.keys = new Map(); this.riders = new Map();
    const K = KIND_LIST.slice(); for (let i = K.length - 1; i > 0; i--) { const j = Math.floor(this.rng.next() * (i + 1)); [K[i], K[j]] = [K[j], K[i]]; } this.kindOf = new Map(fighters.map((f, i) => [f, K[i % K.length]]));      // everybody has another one
  }
  get length() { return 1e9; }
  get cap() { return this.phase === 'fight' ? RAISE.cap : COL.cap; }
  get dropMax() { return this.phase === 'fight' ? RAISE.fall : 99; }
  get respawnTime() { return RAISE.back; }
  get clockLeft() { return Math.max(0, this.phase === 'raise' ? RAISE.time - this.t : this.phase === 'fight' ? RAISE.fight - this.t : RAISE.fight); }
  rimAt(a) { return Feast.prototype.rimAt.call(this, a); }
  spot(a, out) { return Feast.prototype.spot.call(this, a, out); }
  setup(env) {
    super.setup(env); this.ring = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, s = Math.sin(a), c = Math.cos(a); let r = 14; while (r > 2 && !env.inside(s * r, c * r, 0)) r -= 0.2; return r; });
    const n = this.fighters.length; this.fighters.forEach((f, i) => { const a = (i + 0.5) / n * TAU + (n === 2 ? Math.PI / 2 : n === 3 ? 0.2 : 0), p = this.spot(a, -1.35), o = this.spot(a, 0.35); this.nests.set(f, { a, x: p.x, z: p.z, ox: o.x, oz: o.z, eatT: 0, gap: 0, raids: 0, mad: 0, sinceRaid: 9 }); env.sweep?.(p.x, p.z, 2.4); });      // no crate stands in front of a mouth
  }
  /** how many lumps his beast is */
  mass(f) { return this.phase === 'fight' ? this.n(f) : RAISE.egg + Math.round(RAISE.worth * this.fed.get(f)); }
  _fit(f, size = 0) {
    if (this.phase === 'raise') super._fit(f, size); else { const C = this.clay.get(f), k = Math.min(1, C.n / 40); f.clayN = COL.start; f.effects?.add('clay', { dur: 1e9, tags: ['clay'], mods: { size: 1, knock: 0.95 - 0.6 * k, power: 1, move: 1.1 - 0.3 * k, reach: 1 } }); }
    if (this.fed) this.score.set(f, this.mass(f));
  }
  _order(a, b) { return this.fed ? this.mass(b) - this.mass(a) || (b.stats?.chomps || 0) - (a.stats?.chomps || 0) || (a.slot ?? 0) - (b.slot ?? 0) : 0; }
  _lead2() { const L = this._big(); if (L !== this.top && L && (!this.top || this.mass(L) > this.mass(this.top))) { if (this.top) this.tops++; this.top = L; } }
  spawnFor(f) { const N = this.nests.get(f); if (!N) return null; return this.phase === 'raise' ? { x: N.x * 0.8, z: N.z * 0.8, yaw: Math.atan2(-N.x, -N.z) } : { x: N.x * 0.45, z: N.z * 0.45, yaw: Math.atan2(-N.x, -N.z) }; }

  // ------------------------------------------------------------------ what the buttons do
  mask(inp, f) {
    if (this.phase === 'raise') return super.mask(inp, f); const K = this.keys.get(f) || { was: true }, on = !!inp.punch; if (on && !K.was) K.want = 0.2; K.was = on; this.keys.set(f, K);
    inp.punch = inp.grab = inp.bomb = inp.taunt = false; if (this.phase !== 'fight') { inp.mx = inp.mz = 0; inp.jump = false; } return inp;
  }
  words(f) { return this.phase === 'raise' ? null : { punch: 'BITE', jump: 'SLAM', grab: '' }; }

  // ------------------------------------------------------------------ one step
  step(dt, ctx) {
    this.rest = 9; super.step(dt, ctx); this.t += dt; this._lead2();
    if (this.phase === 'raise') { this._nursery(dt); if (this.t >= RAISE.time) this._bell(); return; }
    if (this.phase === 'mount') { this._mount(); return; }
    this._ride(dt); if (this.t >= RAISE.fight) return { winner: this._big(), how: 'raised' };
  }
  _nursery(dt) {
    if ((this.moreT -= dt) <= 0) { this.moreT = RAISE.more; const W = this.well, r = this.rng, a = r.next() * TAU, s = 1.8 + 3.2 * r.next(); this._throw(-1, W.x, W.y + 0.4, W.z, Math.sin(a) * s, 6.5 + r.next(), Math.cos(a) * s); }
    for (const [f, N] of this.nests) {
      N.gap -= dt; N.mad = Math.max(0, N.mad - dt); if ((N.sinceRaid += dt) > 4) N.raids = 0; if (!f.alive || f.state !== 'normal' || f.heldBy) continue;
      const c = f.center(), C = this.clay.get(f), near = (c.x - N.x) * (c.x - N.x) + (c.z - N.z) * (c.z - N.z) < RAISE.near * RAISE.near; N.near = near; if (!near || C.base <= RAISE.keep || (N.eatT -= dt) > 0) continue;
      N.eatT = RAISE.eat; const from = C.pop(), n = this.fed.get(f) + 1; this.fed.set(f, n); if (f.stats) f.stats.fed = (f.stats.fed || 0) + 1; this._fit(f); this.events.push({ type: 'fed', f, from, n, x: c.x, y: c.y + 0.4, z: c.z });
    }
  }
  /** a fist found somebody's little one (fighter.js) */
  beastHit(c, r, by) {
    if (this.phase !== 'raise' || !this.fed.has(by)) return false;
    for (const [f, N] of this.nests) {
      if (f === by) continue; const dx = c.x - N.ox, dz = c.z - N.oz, m = RAISE.raid.r + r; if (dx * dx + dz * dz > m * m) continue; if (N.gap > 0) return true; N.gap = RAISE.raid.gap;
      if (N.mad > 0 || !this.fed.get(f)) { this.events.push({ type: 'growl', f, by, mad: N.mad > 0 }); return true; }
      const n = Math.min(RAISE.raid.n, this.fed.get(f)); this.fed.set(f, this.fed.get(f) - n); this._fit(f); for (let i = 0; i < n; i++) { const a = Math.atan2(-N.ox, -N.oz) + (this.rng.next() - 0.5) * 1.6, s = 2.6 + 1.6 * this.rng.next(); this._throw(f.slot, N.ox, 1, N.oz, Math.sin(a) * s, 4.6 + this.rng.next(), Math.cos(a) * s, f); }
      N.sinceRaid = 0; if (++N.raids >= RAISE.raid.after) { N.mad = RAISE.raid.mad; N.raids = 0; } this.events.push({ type: 'raid', f, by, n, mad: N.mad > 0, x: N.ox, z: N.oz }); return true;
    }
    return false;
  }
  onKnock(f, by, dv) { if (this.phase === 'raise') super.onKnock(f, by, dv); }
  onHit(f, by, dmg, cause) { if (this.phase === 'raise') super.onHit(f, by, dmg, cause); }
  onSlam(o, by, k) { if (this.phase === 'raise') super.onSlam(o, by, k); }
  onBomb(f) { if (this.phase === 'raise') super.onBomb(f); }

  /** time: everybody is on his way to his own */
  _bell() {
    this.phase = 'mount'; this.t = 0; this.env.mend?.(); this.lumps.length = 0; this.events.push({ type: 'mountup' }); this.log = this.fighters.map((f) => this.mass(f));
    for (const f of this.fighters) { const C = this.clay.get(f), m = RAISE.egg + Math.round(RAISE.worth * this.fed.get(f)); this.heads.mend?.(f); C.own = m; C.skin = []; C.hats = 0; C.loose = 0; this._fit(f); this.riders.set(f, { wind: 0, cool: 0.15, air: 0, think: 0, on: false }); if (!f.alive) f.respawnT = Math.min(f.respawnT ?? 0.3, 0.3); }
  }
  _mount() {
    for (const [f, Q] of this.riders) {
      const N = this.nests.get(f); if (!Q.jump && this.t > 0.35 && f.alive) { Q.jump = true; if (f.state === 'normal' && !f.heldBy) { const c = f.center(), T = 0.75, g = this.env.gravity?.() ?? 20; if (f.holding) f.dropHeld?.(); this.env.fling?.(f, { x: (N.x * 0.9 - c.x) / T, y: (0.7 - c.y) / T + g * T / 2, z: (N.z * 0.9 - c.z) / T }); } }
      if (!Q.on && this.t > 1.25) { Q.on = true; if (f.alive) this.env.put?.(f, N.x * 0.8, N.z * 0.8, Math.atan2(-N.x, -N.z)); this.events.push({ type: 'mounted', f }); }
    }
    if (this.t >= RAISE.mount) { this.phase = 'fight'; this.t = 0; for (const f of this.fighters) this._fit(f); this.events.push({ type: 'charge' }); }
  }

  // ------------------------------------------------------------------ the rodeo
  _ride(dt) {
    for (const [f, Q] of this.riders) {
      Q.cool -= dt; const K = this.keys.get(f) || {}; if (K.want > 0) K.want -= dt; if (!f.alive) { Q.wind = 0; Q.air = 0; continue; }
      const c = f.center(), g = girth(this.n(f)), up = f.state === 'normal' && !f.heldBy;
      if (f.isBot && up && Q.cool <= 0 && !Q.wind) { const o = this._inReach(f, 0.15)[0]; if (o) { if ((Q.think -= dt) <= 0) { K.want = 0.1; this.keys.set(f, K); Q.think = 0.1 + 0.5 * (1 - (this.env.skill?.(f) ?? 0.6)) * (0.5 + this.rng.next()); } } }
      if (up && !Q.wind && Q.cool <= 0 && K.want > 0) { K.want = 0; Q.wind = RAISE.wind; this.env.lunge?.(f, Math.sin(f.yaw) * RAISE.lunge, Math.cos(f.yaw) * RAISE.lunge); this.events.push({ type: 'snap', f }); }
      else if (Q.wind > 0 && (Q.wind -= dt) <= 0) { Q.wind = 0; this._chomp(f, Q, c); }
      if (f.grounded) { if (Q.air > RAISE.slam.air) { const k = Math.min(1, this.n(f) / 30); this.env.shock?.(f, { ...RAISE.slam, r: RAISE.slam.r * (0.8 + 0.4 * k) + g - 0.8, push: RAISE.slam.push * (0.75 + 0.5 * k), dmg: 0, what: this.n(f) >= RAISE.slam.heavy ? 'stomp' : 'hop' });      /* only a heavy one breaks the floor */ this.events.push({ type: 'slam', f }); } Q.air = 0; } else Q.air = Math.max(Q.air, f.airT || 0);
      for (const o of this.fighters) if (o !== f && o.alive) this.env.part?.(o, c.x, c.z, (g + girth(this.n(o))) * 0.9, dt);      // big bodies take up room
    }
  }
  /** who is in front of his mouth, the nearest first */
  _inReach(f, more = 0) {
    const c = f.center(), s = Math.sin(f.yaw), k = Math.cos(f.yaw), L = [], g = girth(this.n(f)); for (const o of this.fighters) { if (o === f || !o.alive || o.invuln > 0) continue; const p = o.center(), dx = p.x - c.x, dz = p.z - c.z, d = Math.sqrt(dx * dx + dz * dz) || 0.01; if (d > g + girth(this.n(o)) + RAISE.reach + more || Math.abs(p.y - c.y) > 1.5 || (dx * s + dz * k) / d < RAISE.cone) continue; L.push([d, o, dx / d, dz / d]); }
    L.sort((a, b) => a[0] - b[0] || a[1].slot - b[1].slot); return L;
  }
  _chomp(f, Q, c) {
    const L = this._inReach(f); if (!L.length) { Q.cool = RAISE.miss; this.events.push({ type: 'snapmiss', f }); return; } Q.cool = RAISE.cool; const [, o, x, z] = L[0], C = this.clay.get(o), tail = Math.sin(o.yaw) * x + Math.cos(o.yaw) * z > RAISE.tail, big = this.n(f) >= 24 ? 1 : 0, n = Math.min((RAISE.take + big) * (tail ? 2 : 1), C.base - RAISE.min + 1);
    o.lastHitBy = f; o.lastHitT = this.clock; if (f.stats) f.stats.chomps = (f.stats.chomps || 0) + Math.max(0, n); this.env.zap?.(o, { x: x * RAISE.push, y: 3, z: z * RAISE.push }, { by: f });
    if (C.base <= RAISE.min) { this.clay.get(f).own += 2; this._fit(f); this.events.push({ type: 'swallow', f, who: o }); this.env.eat?.(o, f); return; }
    this._spill(o, n, o.center(), Math.atan2(x, z) + (this.rng.next() < 0.5 ? 1.2 : -1.2), 1); this.events.push({ type: 'chomp', f, who: o, n, tail });
  }
  onSpawned(f) { this._fit(f); if (this.phase !== 'raise') this.events.push({ type: 'remount', f }); }

  // ------------------------------------------------------------------ on the cards, and the bots
  cardText(f) { return `${this.mass(f)}`; }
  botGoal(f, me) {
    const c = me || f.center(); if (f.holding) return super.botGoal(f, me); const to = (p, speed = 1, x = {}) => ({ to: { x: p.x, z: p.z }, speed, ...x }), dist = (p) => Math.hypot(p.x - c.x, p.z - c.z);
    if (this.phase === 'raise') {
      const N = this.nests.get(f), n = this.clay.get(f).base - RAISE.keep, d = dist(N), late = RAISE.time - this.t < 7; if (n >= 5 || (n > 0 && (late || d < 2.6)) || (n >= 3 && d < 4.5)) return to(d < 1 ? c : N); const raid = (f.slot + Math.floor(this.t / 6)) % 2, L = this._bestLump(f, c); if (L && L.cost < (raid ? 2 : 5)) return to(L);
      let best = null, bd = 6; for (const [o, Q] of this.nests) if (o !== f && this.fed.get(o) >= RAISE.hatch && Q.mad <= 0) { const q = dist({ x: Q.ox, z: Q.oz }) - 0.08 * this.fed.get(o); if (q < bd) { bd = q; best = Q; } } if (best && raid) return { to: { x: best.ox, z: best.oz }, speed: 1, punch: true }; if (L) return to(L); return super.botGoal(f, me);
    }
    if (this.phase !== 'fight') return to(c, 0); const e = this.env.edge?.(c.x, c.z) ?? 9; if (e < 1.1) { const h = this.env.home?.(c.x, c.z) || [0, 0]; return to({ x: h[0], z: h[1] }); } const L = this._bestLump(f, c); if (L && L.cost < 2.6) return to(L);
    let best = null, bc = 1e9; for (const o of this.fighters) { if (o === f || !o.alive) continue; const p = o.center(), k = dist(p) - 0.06 * this.n(o) + 0.03 * Math.max(0, this.n(o) - this.n(f)); if (k < bc) { bc = k; best = o; } } if (!best) return L ? to(L) : null;
    const p = best.center(), d = dist(p), g = girth(this.n(best)); return d > 3.2 && this.n(f) < this.n(best) ? to({ x: p.x - Math.sin(best.yaw) * (g + 0.9), z: p.z - Math.cos(best.yaw) * (g + 0.9) }) : to(p, d < g + girth(this.n(f)) + 0.2 ? 0.45 : 1);      // the smaller one tries to get behind
  }
}
