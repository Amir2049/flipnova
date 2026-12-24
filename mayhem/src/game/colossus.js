// COLOSSUS: the main game. Your clay is everything: health, strength and score, and it is how big you are.
//   hits knock lumps of clay off you; anybody can pick them up; what you pick up sticks to you, in the colour of who lost it
//   a bomb is made of your own clay; falling costs half of what you have, and you are back in two seconds
//   reach the target and you are the COLOSSUS: survive the clock and the round is yours, and everybody else hunts you
// Nothing is drawn at random: clay that is spent, falls off the island or dries up goes to the well in the middle, and the
// well gives it back on a fixed beat. docs/specs/2026-12-23-colossus-design.md; numbers tuned with mizan/colossus.mjs.
// Render-free (tests/colossus.test.mjs): the world is asked through `env` (modeWorld.js), colossusView.js draws it.
import { RulesBase } from './modesObjective.js';
import { Heads } from './heads.js';

export const COL = {
  start: 10, min: 4, target: 20, cap: 25,        // lumps. target = you rise
  back: 6,                                       // the least anybody comes back with after a fall
  per: 125, clean: 30, maxHit: 5,                // damage that knocks one lump off; a blow this hard always does; the most one blow can take
  armor: 1.25,                                   // the colossus: so much more damage per lump
  hold: [15, 13, 11, 10], final: 13,              // seconds to survive: shorter after every colossus that fell; the last stand
  rise: 1.25, rest: 2.5,                         // growing (nothing touches him); how long the clay settles after a fall
  line: 13, left: 8, min0: 18,                   // under the line he topples and keeps `left`; the last stand starts with at least min0
  length: 90,                                    // seconds, then the biggest one makes the last stand
  beat: 7, spit: 1, more: 3,                     // the well: seconds between beats, lumps every beat, and at most so many from the pot
  lie: 15, grace: 0.3, mine: 1.2,                // a lump dries up; nobody may touch it at first, and whoever lost it even later
  mag: 1.35, take: 0.55, zip: 7.5, max: 48,      // clay jumps to whoever is near; how near is taken; m/s; lumps in the world
  grav: 18, respawn: 2, crate: 2,                // clay in a crate
  stomp: { air: 0.16, r: 2.7, push: 6, up: 3, dmg: 150 }, roar: { r: 5, push: 8.5, up: 4 },
};

/** what a body of n lumps is like: straight lines between these rows (no powers: every browser must agree to the last bit) */
const BODY = [          // lumps, size, knock taken, power dealt, move, reach
  [4, 0.72, 1.45, 0.8, 1, 0.9], [7, 0.87, 1.2, 0.92, 1, 0.96], [10, 1, 1, 1, 0.97, 1], [15, 1.22, 0.82, 1.14, 0.93, 1.12], [19, 1.4, 0.68, 1.26, 0.88, 1.22], [25, 1.56, 0.6, 1.36, 0.85, 1.3],
];
export const GIANT = { size: 2.15, knock: 0.36, power: 1.6, move: 0.84, reach: 1.7 };
const PULSE = [1.75, 1.5, 2, 1.72, 2.2, 1.95];         // he grows in three heaves
export function bodyOf(n) {
  let i = 0; while (i < BODY.length - 2 && n > BODY[i + 1][0]) i++;
  const a = BODY[i], b = BODY[i + 1], u = Math.min(1, Math.max(0, (n - a[0]) / (b[0] - a[0]))), m = (k) => a[k] + (b[k] - a[k]) * u;
  return { size: m(1), knock: m(2), power: m(3), move: m(4), reach: m(5) };
}

/** one fighter's clay: his own, and the lumps stuck on top of it (each remembers whose it was) */
export class Clay {
  constructor(slot, n = COL.start) { this.slot = slot; this.own = n; this.skin = []; this.loose = 0; this.hats = 0; }      // hats: the clay in the heads he wears (heads.js)
  get base() { return this.own + this.skin.length; }
  get n() { return this.base + this.hats; }
  /** a lump sticks. His own colour melts back in */
  add(from) { if (from === this.slot) this.own++; else this.skin.push(from); }
  /** the last thing that stuck comes off first; his own clay last. Returns whose clay it was */
  pop() { if (this.skin.length) return this.skin.pop(); this.own--; return this.slot; }
}

export class Colossus extends RulesBase {
  constructor(key, fighters, rng) {
    super(key, fighters, rng);
    this.clay = new Map(fighters.map((f, i) => [f, new Clay(f.slot ?? i)]));
    this.lumps = []; this.id = 0; this.pot = 0; this.wellT = 4;
    this.giant = null; this.rising = null; this.hold = 0; this.holdMax = 0; this.falls = 0; this.rest = 0; this.final = false; this.lead = null; this.leads = 0;
    this.heads = new Heads(this);
    for (const f of fighters) { if (f.colossus) { f.colossus = false; f.mega?.(false); } f.colossus = false; f.clayN = COL.start; }
  }
  get respawns() { return true; }
  get respawnTime() { return COL.respawn; }
  get length() { return COL.length; }
  get cap() { return COL.cap; }
  /** a fall takes half of it, and never more than this */
  get dropMax() { return 99; }
  get powerups() { return false; }
  get kiln() { return false; }
  get traits() { return false; }
  get clayRules() { return true; }                 // fighter.js: damage never kills here, it only costs clay
  n(f) { return this.clay.get(f)?.n ?? 0; }
  setup(env) { super.setup(env); this.well = env.well?.() || { x: 0, y: 0, z: 0 }; for (const f of this.fighters) this._fit(f); }
  spawnFor() { return null; }
  onSpawned(f) { this._fit(f); }
  mask(inp, f) { if (this.rising?.f === f) { inp.mx = inp.mz = 0; inp.jump = inp.punch = inp.grab = inp.bomb = inp.taunt = false; } return inp; }

  /** the body follows the clay: one effect that fighter.js, clayBeds.js and signature.js already know how to read */
  _fit(f, size = 0) {
    const C = this.clay.get(f); if (!C) return;
    const b = f.colossus ? GIANT : bodyOf(C.n); f.clayN = C.n; this.score.set(f, C.n);
    f.effects?.add('clay', { dur: 1e9, tags: ['clay'], mods: { size: size || b.size, knock: b.knock, power: b.power, move: b.move, reach: b.reach, ...(f.colossus ? { slamRadius: 1.5, slamPush: 1.35 } : {}) } });
  }

  // ------------------------------------------------------------------ losing clay
  onHit(f, by, dmg, cause) {
    const C = this.clay.get(f); if (!C || dmg <= 0 || this.rising?.f === f) return;
    const pw = by && by !== f && cause !== 'blast' ? by.effects?.mod('power') ?? 1 : 1;
    if (cause === 'ride') C.loose += dmg / COL.per; else                          // from his back every blow counts whole: one lump, two from the top (climb.js)
    C.loose += dmg * pw / (COL.per * (f.colossus ? COL.armor : 1));
    if (C.loose < 1 && !f.colossus && dmg >= COL.clean) C.loose = 1;              // every clean blow shows: at least one lump
    let n = Math.min(COL.maxHit, Math.floor(C.loose)); C.loose = n === COL.maxHit ? 0 : C.loose - n;
    n = Math.min(n, C.base - this._least(f)); if (n <= 0) return;
    const c = f.center(), a = by && by !== f ? by.center() : null, dx = a ? c.x - a.x : 0, dz = a ? c.z - a.z : 0;
    this._spill(f, n, c, a && Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : null, 1);
    if (by && by !== f && by.stats) by.stats.chips = (by.stats.chips || 0) + n;
    this.events.push({ type: 'chip', f, by: by && by !== f ? by : null, n, giant: f.colossus });
  }
  /** hits never take the last few */
  _least() { return COL.min; }
  least(f) { return Math.max(0, this._least(f) - 1); }                    // a head may cost him one more
  /** a blow that puts him on the ground may take his head with it (heads.js) */
  onKnock(f, by, dv) { if (this.rising?.f !== f && !f.colossus) this.heads.knock(f, by, dv); }
  onExplode(c) { this.heads.kick(c.x, c.z, 2.6, 5); }
  /** jumping on people (clayBeds.js) knocks clay off them too */
  onSlam(o, by, k) { this.onHit(o, by, 90 + 110 * k, 'slam'); }
  /** a bomb is a lump of yourself. Down to the last of it, it is on the house */
  onBomb(f) { const C = this.clay.get(f); if (!C || C.base <= COL.min) return; const from = C.pop(); this.pot++; this._fit(f); this.events.push({ type: 'spent', f, from }); }

  /** n lumps leave him and fly: ahead of the blow (yaw), or all round (null) */
  _spill(f, n, at, yaw, k) {
    const C = this.clay.get(f), r = this.rng;
    for (let i = 0; i < n; i++) {
      const a = yaw === null ? (i + 0.8 * r.next()) / n * 6.2832 : yaw + (r.next() - 0.5) * 2.4, s = (1.7 + 2 * r.next()) * k;
      this._throw(C.pop(), at.x, Math.max(at.y, 0.3) + 0.35, at.z, Math.sin(a) * s, 4.2 + 1.8 * r.next(), Math.cos(a) * s, f);
    }
    this._fit(f);
  }
  _throw(from, x, y, z, vx, vy, vz, lost = null) {
    const e = this.env;
    // clay springs back toward the land: a lump knocked over the rim would only be lost for a while
    { const t = 0.55, h = e.home?.(x, z); if (h && !e.inside(x + vx * t, z + vz * t, 0.5)) { const dx = h[0] - x, dz = h[1] - z, d = Math.hypot(dx, dz) || 1, s = Math.max(2.4, Math.hypot(vx, vz)); vx = dx / d * s; vz = dz / d * s; } }
    if (this.lumps.length >= COL.max) { const i = this.lumps.findIndex((l) => l.landed); this.lumps.splice(Math.max(0, i), 1); this.pot++; }
    this.lumps.push({ id: this.id++, from, lost, x, y, z, vx, vy, vz, landed: false, bounced: false, age: 0, lie: 0, to: null });
  }

  /** he had the fist: some of the other one's clay stays in his hands (catch.js) */
  onCatch(f, from, n) {
    const A = this.clay.get(f), B = this.clay.get(from); if (!A || !B) return 0; let k = 0; while (k < n && B.base > COL.min && A.n < COL.cap) { const c = B.pop(); A.add(c < 0 ? from.slot : c); k++; }
    this._fit(from); this._fit(f); return k;
  }
  /** a crate or a barrel broke: there was clay in it */
  onShatter(p) { const r = this.rng; for (let i = 0; i < COL.crate; i++) { const a = r.next() * 6.2832; this._throw(-1, p.x, Math.max(p.y, 0.3) + 0.2, p.z, Math.sin(a) * 1.9, 5 + r.next(), Math.cos(a) * 1.9); } this.events.push({ type: 'crate', x: p.x, z: p.z, n: COL.crate }); }
  onDied(f, killer) {
    const C = this.clay.get(f); if (!C) return;
    if (f.colossus) return this._topple(f, killer, true);
    if (this.rising?.f === f) this.rising = null;
    this.heads.died(f); const n = Math.min(Math.ceil(C.base / 2), C.base - 1, this.dropMax);
    this._splash(f, n); if (C.base < COL.back) C.own += COL.back - C.base;
    this._fit(f); this.events.push({ type: 'splash', f, by: killer && killer !== f ? killer : null, n });
  }
  /** what the drop took from him splashes back over the rim, where he went over */
  _splash(f, n) {
    const C = this.clay.get(f), p = f.lastPos || f.center(), E = this.env.rim?.(p.x, p.z) || { x: p.x, z: p.z, nx: 0, nz: 1 }, r = this.rng, a0 = Math.atan2(-E.nx, -E.nz);
    for (let i = 0; i < n; i++) { const a = a0 + (r.next() - 0.5) * 1.5, s = 2.2 + 3 * r.next(); this._throw(C.pop(), E.x - E.nx * 0.35, 0.25, E.z - E.nz * 0.35, Math.sin(a) * s, 6 + 1.8 * r.next(), Math.cos(a) * s, f); }
  }

  // ------------------------------------------------------------------ the colossus
  _rise(f, final = false) {
    this.final ||= final; this.rising = { f, t: 0 }; const C = this.clay.get(f); this.heads.mend(f);
    if (final) while (C.n < COL.min0) C.own++;                // whatever he has, the last stand is a stand
    f.invuln = Math.max(f.invuln || 0, COL.rise + 0.1); f.heldBy?.dropHeld?.(); if (f.holding) f.dropHeld?.();
    this._fit(f); this.events.push({ type: 'rise', f, final: this.final });
  }
  _crown(f) {
    this.rising = null; this.giant = f; f.colossus = true; f.mega?.(true); f.gripN = 99;      // a colossus holds no ledge
    this.hold = this.holdMax = this.final ? COL.final : COL.hold[Math.min(this.falls, COL.hold.length - 1)]; this.tick = Math.ceil(this.hold);
    f.stats && (f.stats.giants = (f.stats.giants || 0) + 1); f.stun = 0; this._fit(f);
    this.env.shock?.(f, { ...COL.roar, dmg: 0, what: 'roar' });
    this.events.push({ type: 'colossus', f, hold: this.hold, final: this.final });
  }
  _topple(f, by, fell) {
    const C = this.clay.get(f); by = by && by !== f ? by : null; if (fell) this.heads.died(f);
    this.giant = null; f.colossus = false; f.mega?.(false); f.gripN = 0; this.falls++; this.rest = COL.rest; C.loose = 0;
    if (by?.stats) by.stats.toppled = (by.stats.toppled || 0) + 1;
    if (by?.sig) by.sig.cd = 0;                                // and his signature is ready
    if (!fell) { const c = f.center(), x = c.x, z = c.z, b = by?.center(), a = b ? Math.atan2(x - b.x, z - b.z) : 6.2832 * this.rng.next(); if (f.hats.length) this.heads.shower(f, by, a + 2.2); this.heads.pop(f, by, a + 1.1, true); }
    const n = Math.max(0, C.base - COL.left); if (fell) this._splash(f, n); else { this._spill(f, n, f.center(), null, 1.7); this.env.fall?.(f, by); }
    this._fit(f); this.toppled = { f, by, final: this.final };
    this.events.push({ type: 'toppled', f, by, n, fell, final: this.final });
  }

  step(dt, ctx = {}) {
    this.clock += dt; this.rest -= dt;
    for (const f of this.fighters) if (f.alive && f.hp < 1000) f.hp = Math.min(1000, f.hp + 500 * dt);      // a face stays battered for a moment, no more
    this._well(dt); this._lumps(dt); this.heads.step(dt);
    if (this.rising) { const R = this.rising; R.t += dt; if (!R.f.alive) this.rising = null; else if (R.t >= COL.rise) this._crown(R.f); else this._fit(R.f, PULSE[Math.min(5, Math.floor(R.t / COL.rise * 6))]); return; }
    const G = this.giant;
    if (G) {
      this._stomp(G); this.env.smash?.(G);
      if (this.giant && this.n(G) < COL.line) this._topple(G, G.lastHitBy, false);
      else if (this.giant && G.alive) {
        this.hold -= dt; const s = Math.ceil(this.hold); if (s < this.tick) { this.tick = s; if (s > 0) this.events.push({ type: 'clock', f: G, left: s }); }
        if (this.hold <= 0) { this.events.push({ type: 'reign', f: G }); return { winner: G, how: 'stand' }; }
      }
    }
    if (this.toppled) {                                        // the last stand is lost: the round goes to whoever did it
      const T = this.toppled; this.toppled = null; if (T.final) return { winner: T.by || this._big(T.f), how: 'slayer' };
    }
    if (this.giant) return;
    const up = this.fighters.filter((f) => f.alive && f.state === 'normal' && !f.heldBy && f.grounded !== false);
    if (this.rest <= 0) { const f = up.filter((x) => this.n(x) >= COL.target).sort((a, b) => this._order(a, b))[0]; if (f) { this._rise(f, this.clock >= this.length); return; } }
    if (this.clock >= this.length && this.rest <= 0) { const f = this._big(); if (up.includes(f)) this._rise(f, true); }
    const L = this._big(); if (L && L !== this.lead && this.n(L) > this.n(this.lead)) { this.lead = L; this.leads++; }
  }
  _order(a, b) { return this.n(b) - this.n(a) || (b.stats?.damage || 0) - (a.stats?.damage || 0) || (a.slot ?? 0) - (b.slot ?? 0); }
  _big(not = null) { return this.fighters.filter((f) => f !== not).sort((a, b) => this._order(a, b))[0] || null; }

  /** every landing of a colossus is a blow */
  _stomp(f) {
    const S = COL.stomp, air = f.airT || 0; if (f.state === 'normal' && f.grounded && (f.stompAir || 0) > S.air) { this.env.shock?.(f, { ...S, what: 'stomp' }); this.env.shake?.(f); }
    f.stompAir = f.grounded ? 0 : air;
  }

  // ------------------------------------------------------------------ the well and the lumps
  _well(dt) {
    this.wellT -= dt; if (this.wellT > 0) return;
    this.wellT += COL.beat; const n = COL.spit + Math.min(COL.more, this.pot); this.pot -= n - COL.spit; const W = this.well, r = this.rng;
    for (let i = 0; i < n; i++) { const a = (i + r.next()) / n * 6.2832, s = 1.6 + 1.6 * r.next(); this._throw(-1, W.x, W.y + 0.4, W.z, Math.sin(a) * s, 6.5 + r.next(), Math.cos(a) * s); }
    this.events.push({ type: 'well', n });
  }
  _lumps(dt) {
    const F = this.fighters.filter((f) => f.alive && f.state === 'normal' && !f.heldBy && !f.colossus && this.rising?.f !== f && this.n(f) < this.cap);      // a colossus is full: what comes off him stays off
    for (let i = this.lumps.length - 1; i >= 0; i--) {
      const L = this.lumps[i]; L.age += dt;
      if (L.age > COL.grace && (L.landed || L.vy < 0)) {
        let best = null, bd = 1e9;
        for (const f of F) {
          if (L.lost === f && L.age < COL.mine) continue;
          const c = f.center(), y = c.y - 0.45, d = Math.hypot(c.x - L.x, c.z - L.z), m = COL.mag + 0.4 * (bodyOf(this.n(f)).size - 1);
          if (d < m && Math.abs(y - L.y) < 1.4 && d < bd) { bd = d; best = f; }
        }
        L.to = best;
        if (best) {
          const c = best.center(), dx = c.x - L.x, dy = c.y - 0.2 - L.y, dz = c.z - L.z, d = Math.hypot(dx, dy, dz) || 1, s = Math.min(d, COL.zip * dt);
          L.x += dx / d * s; L.y += dy / d * s; L.z += dz / d * s; L.landed = false; L.vx = L.vz = 0; L.vy = -0.01;
          if (d < COL.take) { this.lumps.splice(i, 1); this._take(best, L); if (this.n(best) >= this.cap) F.splice(F.indexOf(best), 1); }
          continue;
        }
      }
      if (L.landed) { L.lie += dt; if (L.lie > COL.lie) { this.lumps.splice(i, 1); this.pot++; this.events.push({ type: 'dry', x: L.x, y: L.y, z: L.z }); } continue; }
      L.vy -= COL.grav * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.z += L.vz * dt;
      if (L.vy < 0) {
        const y = this.env.floor(L.x, L.y + 0.3, L.z, 0.5 - L.vy * dt);
        if (y !== null) { L.y = y + 0.16; if (!L.bounced && L.vy < -2.5) { L.bounced = true; L.vy *= -0.34; L.vx *= 0.5; L.vz *= 0.5; } else { L.landed = true; L.vx = L.vy = L.vz = 0; } }
        else if (L.y < -7) { this.lumps.splice(i, 1); this.pot++; }
      }
    }
  }
  _take(f, L) {
    this.clay.get(f).add(L.from); this._fit(f); f.stats && (f.stats.lumps = (f.stats.lumps || 0) + 1);
    this.events.push({ type: 'scoop', f, from: L.from, lost: L.lost, n: this.n(f), x: L.x, y: L.y, z: L.z });
  }

  cardText(f) { return `${this.n(f)}`; }
  /** 0..1 of the way to the top (the clay bar in the HUD) */
  fill(f) { return Math.min(1, this.n(f) / COL.target); }

  // ------------------------------------------------------------------ how a bot plays it
  botGoal(f, me) {
    const c = me || f.center(), G = this.giant || this.rising?.f, mine = this.n(f);
    const L = this._bestLump(f, c), foe = this._prey(f, c), fd = foe ? Math.hypot(foe.center().x - c.x, foe.center().z - c.z) : 99;
    if (f.colossus) {
      const e = this.env.edge?.(c.x, c.z) ?? 9; if (e < (f.clumsy ? 0.5 : 2.1)) { const h = this.env.home?.(c.x, c.z) || [0, 0]; return { to: { x: h[0], z: h[1] }, speed: 1, jump: fd < 2.4 }; }   // away from the rim
      return foe ? { chase: foe, stomp: fd < 2.5 } : null;
    }
    const H = this.heads.goal(f, c);
    if (G) {
      if (this.rising) { const g = G.center(); if (Math.hypot(g.x - c.x, g.z - c.z) < COL.roar.r + 0.5) return { flee: true, from: G }; }
      if (H && H.cost < 3.5) return H;
      if (L && L.cost < (mine >= 14 ? 3 : 1.7)) return { to: L, speed: 1 };
      return { chase: G };
    }
    if (f.holding) return null;
    if (H && (!L || H.cost < L.cost + 2) && (H.chase || H.cost < (fd < 1.5 ? 1.8 : 9))) return H;
    // clay on the floor, unless somebody is in his face
    if (L && L.cost < (fd < 1.5 ? 1.2 : fd < 3 ? 2.6 : 6.5)) return { to: L, speed: 1 };
    const W = this.well, wd = Math.hypot(W.x - c.x, W.z - c.z);
    if (this.wellT < 1.6 && this.pot > 0 && wd < 5 && wd > 1.2 && fd > 2) return { to: W, speed: 1 };
    return foe ? { chase: foe } : null;
  }
  /** the cheapest lump: near, with others beside it, and not on the brink */
  _bestLump(f, c) {
    let best = null, bc = 1e9;
    for (const L of this.lumps) {
      if (!L.landed || (L.lost === f && L.age < COL.mine)) continue;
      let k = Math.hypot(L.x - c.x, L.z - c.z); if (k > 9) continue;
      for (const o of this.lumps) if (o !== L && o.landed && Math.abs(o.x - L.x) + Math.abs(o.z - L.z) < 1.6) k -= 0.35;
      if (!this.env.inside(L.x, L.z, 0.6)) k += 2.5;
      if (k < bc) { bc = k; best = L; }
    }
    return best ? { x: best.x, z: best.z, cost: bc } : null;
  }
  /** whom to hit: near, big, and close to the drop */
  _prey(f, c) {
    let best = null, bc = 1e9;
    for (const o of this.fighters) {
      if (o === f || !o.alive || (o.invuln > 0.3 && !o.colossus)) continue; const p = o.center(); if (!this.env.inside(p.x, p.z, -0.3)) continue;
      const k = Math.hypot(p.x - c.x, p.z - c.z) - 0.3 * (this.n(o) - 10) - 0.5 * (o.hats?.length || 0) - ((this.env.edge?.(p.x, p.z) ?? 9) < 1.8 ? 1 : 0);
      if (k < bc) { bc = k; best = o; }
    }
    return best;
  }
}
