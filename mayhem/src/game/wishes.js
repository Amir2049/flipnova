// BEAST WISHES: every beast is hungry for something else, and he thinks of it out loud. Bring him that. A person in his
// mouth is worth something to all of them, but it is never the only way, and seldom the quickest.
//   GOBBLER  the one whose face he sees          CINDER   people, as many as he can get
//   GLIMMER  her lost lamp, kept warm in arms    TUSKER   fish
//   ZORBLE   somebody who dances alone in light  SAND BUMP flies
// The beast himself, being eaten and coming back are feast.js. Render-free (tests/wishes.test.mjs); wishesFx.js draws it.
import { Feast, FEAST } from './feast.js';

/** win: points; say/how: on the screen; person: what somebody in his mouth is worth */
export const WISH = {
  worm: { id: 'face', win: 13, person: 1, say: 'HE WANTS THAT ONE!', how: 'throw in whoever he thinks of: 3 points', wanted: 3, time: 15, safe: 1 },
  dragon: { id: 'people', win: 6, person: 1, say: 'HE WANTS PEOPLE!', how: 'throw them in his mouth' },
  angler: { id: 'lamp', win: 24, person: 2, say: 'SHE WANTS HER LAMP!', how: 'hold it: a point every second', r: 1.0, grace: 0.55 },
  walrus: { id: 'fish', win: 12, person: 1, say: 'HE WANTS FISH!', how: 'carry them to his open mouth', n: 7, carry: 3, r: 0.95, every: 1.1, give: 2.5, each: 0.16 },
  alien: { id: 'dance', win: 25, person: 2, say: 'HE WANTS A DANCE!', how: 'be alone in the light', r: 1.75, beat: 0.5, speed: 1.15 },
  toad: { id: 'flies', win: 24, person: 1, say: 'HE WANTS FLIES!', how: 'catch them, the golden one counts 3', n: 6, r: 0.85, every: 1.0, gold: 13, golden: 3 },
};
const TAU = 6.283185307179586, clampTo = (v, m) => (v > m ? m : v < -m ? -m : v);

export class Wishes extends Feast {
  constructor(key, fighters, rng) {
    super(key, fighters, rng); this.wishes = true; this.pts = new Map(fighters.map((f) => [f, 0])); this.got = new Map(fighters.map((f) => [f, 0]));      // got: how many of what he wants he has brought
    this.things = []; this.nid = 0; this.wanted = null; this.wantT = 0; this.last = null; this.spotL = null; this.lamp = null; this.nextT = 0.5; this.goldT = 0; this.clash = 0;
  }
  get win() { return 1e9; }                        // (bites do not end it: points do)
  setup(env) {
    super.setup(env); this.kind = env.beast?.() || 'worm'; this.W = this.winAt ? { ...WISH[this.kind], win: this.winAt, person: 0 } : WISH[this.kind]; const id = this.W.id; this.goldT = this.W.gold || 0;
    if (this.winAt && id !== 'fish') this.nextOpen = 1e9; if (id === 'fish') { this.nextOpen = 5; } else if (id === 'dance') this.spotL = { x: 0, z: 2, r: this.W.r, to: null, t: 0, on: null }; else if (id === 'lamp') this.lamp = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, on: null, was: null, wait: 0, t: 0, lies: true };
  }
  get peaceful() { return this.W && this.W.id !== 'people' && this.W.id !== 'face'; }      // nobody turns into a giant while there is something to carry
  _fit(f, size = 0) { super._fit(f, size); this.score.set(f, this.pts?.get(f) || 0); }
  _first() { if (!this.pts) return null; let b = null; for (const f of this.fighters) { const n = this.pts.get(f), m = b ? this.pts.get(b) : 0; if (n > m || (b && f === this.top && n === m)) b = f; } return b; }
  add(f, n, why, at = null) {
    if (this.done || !f) return; const k = n * (this.starving ? 2 : 1), v = this.pts.get(f) + k; this.pts.set(f, v); this.score.set(f, v); const L = this._first(); if (L !== this.top) { if (this.top) this.tops++; this.top = L; }
    if (f.stats) f.stats.wishes = (f.stats.wishes || 0) + k; const last = v >= this.W.win; this.events.push({ type: 'point', f, n: v, k, why, last, left: this.W.win - v, at }); if (last) this.done = f;
  }

  // ------------------------------------------------------------------ somebody went in
  onDied(f, killer) {
    const before = this.bites.size ? new Map(this.bites) : null, was = this.wanted === f, p = f.lastPos || f.center(); this._drop(f, true); super.onDied(f, killer); let by = null, k = 1; if (before) for (const [o, n] of this.bites) if (n > before.get(o)) { by = o; k = n - before.get(o); }
    if (this.starving && k > 1) k = 1; if (by && (was || this.W.person)) this.add(by, (was ? this.W.wanted : this.W.person) * k, was ? 'wanted' : 'person', { x: p.x, z: p.z }); this.score.set(f, this.pts.get(f)); if (was) { this.last = f; this.wanted = null; this.wantT = 1.6; }
  }
  /** a blow makes him let go */
  onHit(f, by, dmg, cause) { super.onHit(f, by, dmg, cause); if (by !== f && dmg >= 20) this._drop(f); }
  onKnock(f, by, dv) { super.onKnock(f, by, dv); this._drop(f); }
  _drop(f, dead = false) {
    const c = f.center(), r = this.rng;
    if (this.lamp?.on === f) { const L = this.lamp, a = r.next() * TAU; Object.assign(L, { on: null, was: f, wait: this.W.grace, lies: false, x: c.x, y: Math.max(1, c.y + 0.6), z: c.z, vx: Math.sin(a) * 3, vy: 5, vz: Math.cos(a) * 3 }); this._home(L, dead); this.events.push({ type: 'dropped', f }); }
    let n = 0; for (const o of this.things) if (o.on === f) { const a = (n++ + r.next()) * 2.1; Object.assign(o, { on: null, was: f, wait: 0.7, lies: false, x: c.x, y: Math.max(0.8, c.y + 0.5), z: c.z, vx: Math.sin(a) * 2.8, vy: 4.6 + r.next(), vz: Math.cos(a) * 2.8 }); this._home(o, dead); } if (n) this.events.push({ type: 'spilled', f, n });
  }
  /** it springs back toward the land, so that no knock ends in nothing */
  _home(o, far) { const t = 0.55; if (!far && this.env.inside(o.x + o.vx * t, o.z + o.vz * t, 0.6)) return; const h = this.env.home?.(o.x, o.z) || [0, 0], dx = h[0] - o.x, dz = h[1] - o.z, d = Math.sqrt(dx * dx + dz * dz) || 1, s = far ? Math.min(7, d / 0.9) : 3; o.vx = dx / d * s; o.vz = dz / d * s; if (far) { o.y = Math.max(o.y, 0.4); o.vy = 8.5; } }
  _fall(o, dt, h = 0.3) {
    if (o.lies) { if (!this.env.inside(o.x, o.z, 0)) { o.lies = false; o.vx = o.vz = o.vy = 0; } return; } o.vy -= 18 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
    if (o.y <= h && o.vy < 0 && o.y > -0.6 && this.env.inside(o.x, o.z, 0)) { o.y = h; if (o.vy < -3) { o.vy *= -0.35; o.vx *= 0.5; o.vz *= 0.5; } else { o.lies = true; o.vx = o.vz = o.vy = 0; } }
  }
  /** whoever is there to take it, the nearest */
  _taker(o, r, ok = () => true) { let b = null, bd = r; for (const f of this.fighters) { if (!f.alive || f.state === 'ko' || f.parked || f.heldBy || (o.was === f && o.wait > 0) || !ok(f)) continue; const c = f.center(), dy = c.y - o.y; if (dy > 1.5 || dy < -1.7) continue; const d = Math.sqrt((c.x - o.x) * (c.x - o.x) + (c.z - o.z) * (c.z - o.z)); if (d < bd) { bd = d; b = f; } } return b; }
  /** a place on the island, not under anybody's feet */
  _place(m = 1.2) { const r = this.rng; for (let i = 0; i < 24; i++) { const a = r.next() * TAU, q = this.rimAt(a) * Math.sqrt(r.next()) * 0.92, x = Math.sin(a) * q, z = Math.cos(a) * q; if (!this.env.inside(x, z, m)) continue; let ok = true; for (const f of this.fighters) if (f.alive) { const c = f.center(); if ((c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) < 4) ok = false; } if (ok || i > 14) return { x, z }; } const h = this.env.home?.(0, 0) || [0, 0]; return { x: h[0], z: h[1] }; }

  // ------------------------------------------------------------------ one step
  step(dt, ctx) {
    if (this.done) return { winner: this.done, how: 'wish' }; if (this.peaceful) this.rest = 9;
    const r = super.step(dt, ctx); if (!this.done && !r) this['_' + this.W.id]?.(dt); if (this.done) return { winner: this.done, how: 'wish' }; return r;
  }
  /** GOBBLER: the face over his head. The leader first, but never the same one twice; whoever outlives it has a point */
  _face(dt) {
    this.wantT -= dt; if (this.wantT > 0 || this.starving && this.wanted) return;
    if (this.wanted) { const f = this.wanted; this.last = f; this.wanted = null; this.wantT = 1.2; this.events.push({ type: 'escaped', f }); this.add(f, this.W.safe, 'safe'); return; }
    const L = this.fighters.filter((f) => f.alive && (f !== this.last || this.fighters.length < 3)); if (!L.length) return; let b = L[Math.floor(this.rng.next() * L.length)]; for (const f of L) if (this.pts.get(f) > this.pts.get(b)) b = f;
    this.wanted = b; this.wantT = this.W.time; this.events.push({ type: 'wanted', f: b });
  }
  /** TUSKER: they leap out of the water onto the ice */
  _fish(dt) {
    const W = this.W, T = this.things, B = this.B; if (B.mode === 'prowl') this.nextOpen = Math.min(this.nextOpen, 4); if ((this.nextT -= dt) <= 0 && T.length < W.n) { this.nextT = W.every; const p = this._place(1), a = Math.atan2(p.x, p.z), q = this.spot(a, 0.8), t = 1.0; T.push({ id: this.nid++, kind: 'fish', x: q.x, y: -0.6, z: q.z, vx: (p.x - q.x) / t, vy: 0.9 / t + 9 * t, vz: (p.z - q.z) / t, on: null, was: null, wait: 0, lies: false, age: 0 }); this.events.push({ type: 'hop', x: q.x, z: q.z }); }
    const load = (f) => { let n = 0; for (const o of T) if (o.on === f) n++; return n; };
    for (let i = T.length - 1; i >= 0; i--) { const o = T[i]; o.wait -= dt; o.age += dt; if (o.on) { if (!o.on.alive) o.on = null; continue; } this._fall(o, dt); if (o.y < -3) { T.splice(i, 1); continue; } if (o.vy > 2) continue; const f = this._taker(o, W.r, (x) => load(x) < W.carry); if (f) { o.on = f; o.lies = true; this.events.push({ type: 'took', f, n: load(f) }); } }
    const M = B.mode === 'wide' && B.t > 0.3 ? B.mouth : null; if (!M) return; this.giveT = (this.giveT || 0) - dt; if (this.giveT > 0) return;
    for (const f of this.fighters) { if (!f.alive || f.state === 'ko') continue; const c = f.center(); if ((c.x - M.x) * (c.x - M.x) + (c.z - M.z) * (c.z - M.z) > W.give * W.give) continue; const i = T.findIndex((o) => o.on === f); if (i < 0) continue; T.splice(i, 1); this.giveT = W.each; this.got.set(f, this.got.get(f) + 1); this.events.push({ type: 'given', f, x: c.x, y: c.y + 1.2, z: c.z, mx: M.x, mz: M.z }); this.add(f, 1, 'fish', { x: M.x, z: M.z }); if (this.done) return; }
  }
  load(f) { let n = 0; for (const o of this.things) if (o.on === f) n++; return n; }
  /** ZORBLE: the light walks about; every beat counts for whoever has it to himself */
  _dance(dt) {
    const S = this.spotL, W = this.W; if (!S.to || (S.to.x - S.x) * (S.to.x - S.x) + (S.to.z - S.z) * (S.to.z - S.z) < 0.1 || !this.env.inside(S.x, S.z, 0.2)) S.to = this._place(1.5);
    const dx = S.to.x - S.x, dz = S.to.z - S.z, d = Math.sqrt(dx * dx + dz * dz) || 1, v = W.speed * (this.env.inside(S.x, S.z, 0.2) ? 1 : 4) * dt; S.x += dx / d * Math.min(d, v); S.z += dz / d * Math.min(d, v); let one = null, n = 0;
    for (const f of this.fighters) { if (!f.alive || f.state === 'ko' || f.parked || f.heldBy) continue; const c = f.center(); if ((c.x - S.x) * (c.x - S.x) + (c.z - S.z) * (c.z - S.z) < S.r * S.r) { n++; one = f; } }
    const on = n === 1 ? one : null; this.crowd = n; if (on !== S.on) { S.on = on; S.t = 0; if (on) this.events.push({ type: 'alone', f: on }); } if (!on) return; if ((S.t += dt) >= W.beat) { S.t -= W.beat; this.got.set(on, this.got.get(on) + 1); this.events.push({ type: 'beat', f: on, n: this.got.get(on) }); this.add(on, 1, 'dance'); }
  }
  /** GLIMMER: hold it as long as you can */
  _lamp(dt) {
    const L = this.lamp, W = this.W; L.wait -= dt;
    if (L.on) { const f = L.on; if (!f.alive || f.state === 'ko') { this._drop(f, !f.alive); return; } const c = f.center(); L.x = c.x; L.y = c.y + 1.1; L.z = c.z; if ((L.t += dt) >= 1) { L.t -= 1; this.got.set(f, this.got.get(f) + 1); this.add(f, 1, 'lamp'); } return; }
    this._fall(L, dt, 0.55); if (L.y < -2) { const h = this.env.home?.(0, 0) || [0, 0], p = this.spot(this.B.a, 0.6), t = 1.1; Object.assign(L, { x: p.x, y: 1.2, z: p.z, vx: (h[0] - p.x) / t, vy: 9 * t - 0.6, vz: (h[1] - p.z) / t, lies: false, was: null }); this.events.push({ type: 'lampback' }); }
    if (L.vy > 1.5) return; const f = this._taker(L, W.r); if (f) { L.on = f; L.t = 0; L.lies = false; this.events.push({ type: 'took', f, n: 1 }); }
  }
  /** SAND BUMP: they know when you come */
  _flies(dt) {
    const W = this.W, T = this.things, r = this.rng; this.goldT -= dt; if ((this.nextT -= dt) <= 0 && T.length < W.n) { this.nextT = W.every; const p = this._place(0.8), gold = this.goldT <= 0; if (gold) { this.goldT = W.gold; this.events.push({ type: 'golden' }); } T.push({ id: this.nid++, kind: 'fly', gold, x: p.x, y: 4, z: p.z, vx: 0, vz: 0, a: r.next() * TAU, t: 0, on: null, wait: 0, h: 1.05 }); }
    for (let i = T.length - 1; i >= 0; i--) {
      const o = T[i]; if ((o.t -= dt) <= 0) { o.t = 0.35 + 0.6 * r.next(); o.a += (r.next() - 0.5) * 3; if (!this.env.inside(o.x + Math.sin(o.a) * 2, o.z + Math.cos(o.a) * 2, 0.9)) { const h = this.env.home?.(o.x, o.z) || [0, 0]; o.a = Math.atan2(h[0] - o.x, h[1] - o.z); } o.h = 0.8 + 0.7 * r.next(); }
      let s = o.gold ? 2.6 : 1.5, ax = Math.sin(o.a), az = Math.cos(o.a), nd = 2.1; for (const f of this.fighters) if (f.alive) { const c = f.center(), dx = o.x - c.x, dz = o.z - c.z, d = Math.sqrt(dx * dx + dz * dz); if (d < nd && d > 0.01 && this.env.inside(o.x + dx / d, o.z + dz / d, 0.5)) { nd = d; ax = dx / d; az = dz / d; s = o.gold ? 4.1 : 3.1; } }
      const u = Math.min(1, dt * 6); o.vx += (ax * s - o.vx) * u; o.vz += (az * s - o.vz) * u; o.x += o.vx * dt; o.z += o.vz * dt; o.y += clampTo(o.h - o.y, 3) * dt * 2; if (!this.env.inside(o.x, o.z, 0.3)) { const h = this.env.home?.(o.x, o.z) || [0, 0], dx = h[0] - o.x, dz = h[1] - o.z, d = Math.sqrt(dx * dx + dz * dz) || 1; o.a = Math.atan2(dx, dz); o.x += dx / d * 2 * dt; o.z += dz / d * 2 * dt; }
      if (o.y > 2) continue; const f = this._taker(o, W.r); if (!f) continue; T.splice(i, 1); this.got.set(f, this.got.get(f) + 1); this.events.push({ type: 'caughtfly', f, gold: !!o.gold, x: o.x, y: o.y, z: o.z }); this.add(f, o.gold ? W.golden : 1, 'fly', { x: o.x, z: o.z }); if (this.done) return;
    }
  }
  /** whoever has what he wants is whom he looks at */
  _smell() { const c = this.wanted || this.lamp?.on || this.spotL?.on; if (c?.alive && c.state !== 'ledge' && !this.fighters.some((f) => f.alive && f.state === 'ledge')) { this.B.look = c; return; } super._smell(); }

  // ------------------------------------------------------------------ on the cards, and the bots
  cardText(f) { return `${this.pts.get(f)}`; }
  _near(list, c) { let b = null, bd = 1e9; for (const o of list) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < bd) { bd = d; b = o; } } return b && { o: b, d: bd }; }
  _foe(f, c, ok = () => true) { let b = null, bd = 1e9; for (const o of this.fighters) if (o !== f && o.alive && o.state !== 'ledge' && !(o.invuln > 0.3) && ok(o)) { const p = o.center(), d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd) { bd = d; b = o; } } return b && { o: b, d: bd }; }
  botGoal(f, me) {
    const c = me || f.center(), id = this.W.id, slow = 0.7 + 0.3 * (this.env.skill?.(f) ?? 0.6); if (f.holding || id === 'people') return super.botGoal(f, me);
    if (id === 'face') { const w = this.wanted; if (w && w !== f && w.alive && w.state !== 'ledge') { const p = w.center(); if (Math.hypot(p.x - c.x, p.z - c.z) < 7) return { chase: w }; } return super.botGoal(f, me); }
    if (id === 'fish') {
      const n = this.load(f), B = this.B, M = B.mode === 'wide' && B.t < FEAST.open - 0.6 ? B.mouth : null, foe = this._foe(f, c, (o) => this.load(o) > 0); if (M && n > 0) { const d = Math.hypot(M.x - c.x, M.z - c.z) || 1; if (d > 2.2) return { to: { x: M.x + (c.x - M.x) / d * 2.1, z: M.z + (c.z - M.z) / d * 2.1 }, speed: slow }; const h = this.env.home?.(c.x, c.z) || [0, 0]; return { to: { x: h[0], z: h[1] }, speed: 0.9 }; }
      if (foe && foe.d < 1.6 && this.load(foe.o) >= n) return { chase: foe.o }; const q = n < this.W.carry && this._near(this.things.filter((o) => !o.on && o.lies && this.env.inside(o.x, o.z, 0.2)), c); if (q) return { to: { x: q.o.x, z: q.o.z }, speed: slow }; if (foe) return { chase: foe.o }; return super.botGoal(f, me);
    }
    if (id === 'dance') { const S = this.spotL, d = Math.hypot(S.x - c.x, S.z - c.z), foe = this._foe(f, S); if (d > S.r * 0.75) return { to: { x: S.x, z: S.z }, speed: slow, jump: false }; if (foe && foe.d < S.r + 0.3) return { chase: foe.o }; return { to: { x: S.x, z: S.z }, speed: d > 0.5 ? 0.7 : 0.05 }; }
    if (id === 'lamp') { const L = this.lamp; if (L.on === f) { const foe = this._foe(f, c), h = this.env.home?.(c.x, c.z) || [0, 0]; if (foe && foe.d < 1.1 && f.slot % 2) return { chase: foe.o }; if (foe && foe.d < 4) return { flee: true, from: foe.o }; return { to: { x: h[0], z: h[1] }, speed: 0.6 }; } if (L.on) return { chase: L.on }; return { to: { x: L.x, z: L.z }, speed: slow }; }
    if (id === 'flies') { const foe = this._foe(f, c); if (foe && foe.d < 1.1) return { chase: foe.o }; const q = this._near(this.things.filter((o) => o.y < 2.2 && !(o.wait > 0)).map((o) => ({ x: o.x + o.vx * 0.25, z: o.z + o.vz * 0.25, gold: o.gold })), c); if (q) return { to: { x: q.o.x, z: q.o.z }, speed: slow }; }
    return super.botGoal(f, me);
  }
}
