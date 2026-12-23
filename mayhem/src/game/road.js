// GIANT ROAD: thirteen giants, one after the other, alone or with friends. Same clay, other way round: he starts as the
// giant and he is all of the clay there is. Knock it off him and pick it up before it crawls back to him.
//   you:  20 clay and you are a giant too, for ten seconds: giant against giant
//   him:  he has a rule of his own (cactus: do not touch the front; ice: break the shell first …) and it gets worse at two
//         thirds and at one third of his clay. Falling costs him some, never the fight
//   the clock runs against you; how much of it is left is your medal
// Render-free (tests/road.test.mjs), deterministic (online), and everything it does to the world goes through `env`
// (modeWorld.js). docs/specs/2026-12-23-giant-road-design.md; numbers from mizan/road.mjs.
import { Colossus, COL } from './colossus.js';
import { angleDiff } from '../core/rng.js';

export const ROAD = {
  time: 100, crowd: [1, 1.6, 2.1, 2.5],              // seconds; his clay for one, two, three, four hunters
  soft: 1.35, crawl: 7, slide: 1.3, eat: 1.0,                    // so much more every blow does to him than to a colossus; his clay lies this long, then crawls home (m/s), and is his again this near to him
  power: 10, after: 9, grow: 0.9,                    // a hunter as a giant: seconds; what he keeps; how long he grows
  fall: 0.1, back: 2.4,                              // the edge costs him this share; seconds until he is back
  rage: 1.3, medals: [0.4, 0.2, 0],                  // he roars and nothing touches him; gold, silver, bronze: this share of the time left
  apart: 9, bones: 0.36, enough: 0.6,                               // Hueso in pieces: seconds, the bones that lie about (of all he had), and the share of them it takes to stand up again
  front: 1, heat: 4.6,                               // thorns reach this far round (rad); the robot steams for so long
  mercy: 0.07,                                       // lost to him twice: he comes back with this much less, and again (roadBook.js)
  head: 1, ownT: 5,                                  // lumps in a hunter's head; s the giant looks around before he goes for his own
  own: 3,                                            // his own colossal move against him, with his own head on
  start: 1.4,                                        // before he may do anything of his own rule
};

/** what a rule is called on the way in, and what it means for you */
const R = (own, line, more) => ({ line, ...own, ...more });
// clay: lumps for one hunter; skill: how good he is; p: his rule, and what is new at 2/3 and at 1/3
export const BOSSES = [
  { char: 'gallo', name: 'THE EARLY BIRD', map: 'meadow', clay: 16, skill: 0.3, how: 'His clay crawls back to him. Pick it up first!', p: [R({ crawl: 9 }, ''), R({ mobs: 'chick', n: 1 }, 'A CHICK FETCHES HIS CLAY'), R({ n: 2, fast: 1.2 }, 'TWO OF THEM NOW')] },
  { char: 'hongo', name: 'THE DEEP WOOD', map: 'pines', clay: 20, skill: 0.35, how: 'Spores burst where you stand. Keep moving!', p: [R({ spores: 6.5 }, ''), R({ spores: 4.6 }, 'MORE SPORES'), R({ spores: 3.4, fast: 1.3 }, 'THE WHOLE WOOD WAKES UP')] },
  { char: 'cacto', name: 'DO NOT TOUCH', map: 'range', clay: 18, skill: 0.4, how: 'A fist from the front only hurts you. Get behind him, or climb!', p: [R({ thorns: 1 }, ''), R({ spines: 6 }, 'NOW HE SHOOTS THEM: JUMP'), R({ spines: 4, fast: 1.3 }, 'SPINES EVERYWHERE')] },
  { char: 'yeti', name: 'THE COLD SHELL', map: 'ice', clay: 16, skill: 0.45, how: 'Ice first: bombs, crates and jumps crack it, fists hardly do', p: [R({ shell: 2 }, ''), R({ shell: 2 }, 'A NEW SHELL'), R({ shell: 2.5, fast: 1.3 }, 'THE LAST SHELL')] },
  { char: 'croco', name: 'ALWAYS HUNGRY', map: 'gridiron', clay: 20, skill: 0.5, how: 'He eats what you leave lying. Be quicker!', p: [R({ hungry: 1 }, ''), R({ crawl: 4.5, slide: 1.8 }, 'HE SMELLS IT NOW'), R({ fast: 1.5, move: 1.15 }, 'AND NOW HE IS HUNGRY FOR YOU')] },
  { char: 'faraon', name: 'THE OPEN TOMB', map: 'desert', clay: 18, skill: 0.55, how: 'His mummies are made of clay too. Take it!', p: [R({ mobs: 'mummy', n: 2 }, ''), R({ n: 3 }, 'ANOTHER ONE GETS UP'), R({ n: 4, fast: 1.15 }, 'THE WHOLE TOMB IS AWAKE')] },
  { char: 'buzo', name: 'HIGH TIDE', map: 'rink', clay: 23, skill: 0.62, how: 'The wave runs over the whole island. Jump it!', p: [R({ tide: 8 }, ''), R({ tide: 6 }, 'THE TIDE IS COMING FASTER'), R({ tide: 5.4, twice: 1, fast: 1.3 }, 'TWO WAVES, ONE AFTER THE OTHER')] },
  { char: 'hueso', name: 'HE GETS UP AGAIN', map: 'hill', clay: 21, skill: 0.66, how: 'When he falls apart, take his bones, or he stands up again', p: [R({ again: 1 }, ''), R({ fast: 1.4 }, 'HIS BONES RATTLE'), R({ fast: 1.8 }, 'HE IS COMING LOOSE')] },
  { char: 'robot', name: 'OVERHEATED', map: 'bastion', clay: 20, skill: 0.7, how: 'Steel. But after his big move he steams: hit him then!', p: [R({ heat: 1, fast: 1.3 }, ''), R({ fast: 1.6 }, 'THE BOILER IS HOT'), R({ fast: 2 }, 'RED HOT')] },
  { char: 'pulpo', name: 'THE WHIRLPOOL', map: 'crown', clay: 21, skill: 0.75, how: 'He pulls everything in, you and the clay. Run out of it!', p: [R({ whirl: 9 }, ''), R({ whirl: 7.5 }, 'HE PULLS HARDER'), R({ whirl: 6.5, spines: 9, fast: 1.3 }, 'AND THEN HE STRIKES: JUMP')] },
  { char: 'calabaza', name: 'FIRE FROM THE SKY', map: 'volcano', clay: 28, skill: 0.84, how: 'Bombs fall. Pick them up and give them back to him!', p: [R({ rain: 4.2 }, ''), R({ rain: 3 }, 'IT IS RAINING HARDER'), R({ rain: 2.2, fast: 1.4 }, 'THE SKY IS BURNING')] },
  { char: 'relampago', name: 'THE LIGHTNING', map: 'corners', clay: 20, skill: 0.86, how: 'He jumps again and again. When he misses, he lies open', p: [R({ chain: 1, move: 1.15 }, ''), R({ chain: 2, move: 1.22 }, 'THREE JUMPS IN A ROW'), R({ chain: 3, move: 1.3 }, 'HE DOES NOT STOP ANY MORE')] },
  { char: 'titan', name: 'THE CHAMPION', map: 'gran', clay: 24, skill: 0.92, how: 'The strongest of them all. Everything you have learned!', p: [R({ chain: 1, move: 1.08 }, ''), R({ shell: 3, rain: 5 }, 'HE HAS A SHELL, AND THE SKY HELPS HIM'), R({ chain: 2, tide: 7, rain: 0, fast: 1.5 }, 'THE WHOLE ISLAND SHAKES')] },
];
/** the small ones. chick: carries clay home; mummy: hugs you */
const small = { punchiness: 0.3, throwiness: 0, run: true, static: false, chargeDistMin: 0, chargeDistMax: 9999, runDistMin: 0, chargeSpeedMin: 0.7, chargeSpeedMax: 0.9, throwDistMin: 9999, throwDistMax: 9999, throwRate: 0, bomb: 'normal', gloves: false, shield: false, cursed: false, mult: 1 };
export const MOBS = { chick: { ...small, name: 'CHICK', char: 'gallo', color: 0xffd84a, hp: 60, every: 7, size: 0.5, thief: true, gives: 1 }, mummy: { ...small, name: 'MUMMY', char: 'faraon', color: 0xd8c9a0, hp: 150, every: 7, size: 0.68, punchiness: 0.7, chargeSpeedMin: 0.5, chargeSpeedMax: 0.6, gives: 3 } };
export const medalOf = (left) => (left >= ROAD.medals[0] ? 3 : left >= ROAD.medals[1] ? 2 : 1);

export class GiantRoad extends Colossus {
  constructor(key, fighters, rng, opts = {}) {
    super(key, [...fighters], rng); this.coop = true; this.n0 = Math.max(0, Math.min(BOSSES.length - 1, opts.boss | 0)); this.B = BOSSES[this.n0];
    this.boss = fighters.find((f) => f.boss) || fighters[fighters.length - 1]; this.hunters = fighters.filter((f) => f !== this.boss);
    this.sore = opts.mercy | 0; this.max = Math.round(this.B.clay * ROAD.crowd[Math.min(3, this.hunters.length - 1)] * (1 - ROAD.mercy * this.sore)); const C = this.clay.get(this.boss); C.own = this.max;
    this.giant = this.boss; this.hold = this.holdMax = ROAD.time; this.tick = 10; this.phase = 0; this.P = { ...this.B.p[0] }; this.rage = 0; this.T = {}; this.powers = new Map(); this.shell = this.P.shell || 0; this.hot = 0; this.links = 0; this.was = null; this.waves = []; this.pull = null; this.apart = null; this.upAgain = false; this.steps = 0;
  }
  get respawnTime() { return COL.respawn; }
  get headClay() { return ROAD.head; }
  noHats(f) { return f === this.boss; }                    // he has only the one head
  onKnock(f, by, dv) { if (f !== this.boss) super.onKnock(f, by, dv); }
  backIn(f) { return f === this.boss ? ROAD.back : COL.respawn; }
  setup(env) { super.setup(env); this.boss.colossus = true; this.boss.mega?.(true); this.boss.gripN = 99; this._fit(this.boss); }
  spawnFor(f) { const S = this.env.layout?.spawns, i = this.hunters.indexOf(f); if (!S) return null; const p = (s, k = 1) => ({ x: s[0] * k, z: s[2] * k }); if (f === this.boss) { for (let k = 0.75; k > 0; k -= 0.15) if (this.env.inside(S[3][0] * k, S[3][2] * k, 1.7)) return p(S[3], k); return { x: 0, z: 0 }; } return this.clock > 0 ? null : i < 3 ? p(S[i]) : p(S[0], 0.6); }
  onSpawned(f) {
    if (f !== this.boss) return super.onSpawned(f); const up = !this.apart; f.colossus = up; f.mega?.(up); f.gripN = 99; this._fit(f);
    if (this.clock > 0) { this.env.shock?.(f, { ...COL.roar, dmg: 0, what: 'roar' }); this.events.push({ type: 'back', f }); }
  }
  mask(inp, f) { if (f === this.boss && this.rage > 0) { inp.mx = inp.mz = 0; inp.jump = inp.punch = inp.grab = inp.bomb = inp.taunt = false; return inp; } return super.mask(inp, f); }
  _fit(f, size = 0) {
    super._fit(f, size); if (f !== this.boss || !this.P) return;
    f.effects?.add('boss', { dur: 1e9, tags: ['clay'], mods: { move: this.P.move || 1 } });
  }
  /** his clay, 0..1 (the bar) */
  get roof() { return this.apart ? this.apart.n : this.phase ? Math.floor(this.max * (this.phase > 1 ? 1 / 3 : 2 / 3)) : this.max; }      // a third that is lost stays lost
  get share() { return Math.max(0, this.n(this.boss) / this.max); }

  // ------------------------------------------------------------------ blows
  /** is he looking at them? */
  _front(by) { const c = this.boss.center(), x = c.x, z = c.z, b = by.center(); return Math.abs(angleDiff(this.boss.yaw || 0, Math.atan2(b.x - x, b.z - z))) < ROAD.front; }
  onHit(f, by, dmg, cause) {
    if (by && by !== f && by.team === f.team) return;                     // friends do not cost each other clay
    if (f !== this.boss) return super.onHit(f, by, dmg, cause);
    if (this.rage > 0 || dmg <= 0) return; const P = this.P;
    if (P.thorns && cause === 'punch' && by && !by.colossus && this._front(by)) { this.events.push({ type: 'thorns', f: by }); this.env.prick?.(by, f); return; }
    if (this.shell > 0) {
      this.shell -= cause === 'punch' ? (by?.colossus ? 1 : 0.25) : cause === 'ride' ? 0.5 : 1;
      if (this.shell > 0.01) { this.events.push({ type: 'shell', f, left: this.shell, of: P.shell }); return; } this.shell = 0; f.stun = Math.max(f.stun || 0, 1.6); this.events.push({ type: 'cracked', f, by: by && by !== f ? by : null }); return;
    }
    if (cause === 'sig' && by && this.heads.t < by.bigT) dmg *= ROAD.own;      // his own big move, with his own head
    if (P.heat) dmg *= this.hot > 0 ? 1.8 : 0.55;
    super.onHit(f, by, cause === 'ride' ? dmg : dmg * ROAD.soft, cause); if (by && by !== f) this.last = by;
  }
  /** a giant loses it down to the last lump, everybody else keeps a few */
  _least(f) { return f === this.boss ? 0 : COL.min; }

  onDied(f, killer) {
    if (f.enemy) return this._mobDied(f, killer);
    if (f === this.boss) {                                                // over the edge: that costs him, and he comes back angry
      this.heads.died(f); const n = Math.min(this.n(f), Math.max(2, Math.round(this.max * ROAD.fall))); this._splash(f, n); f.colossus = false; if (killer && killer !== f) this.last = killer;
      this._fit(f); this.events.push({ type: 'over', f, by: killer && killer !== f ? killer : null, n }); return;
    }
    if (this.powers.has(f)) this._unpower(f, false);
    super.onDied(f, killer);
  }

  // ------------------------------------------------------------------ a hunter becomes a giant
  _crown(f) {
    if (f === this.boss) return; this.rising = null; f.colossus = true; f.mega?.(true); f.gripN = 99; f.stun = 0; this.powers.set(f, ROAD.power); f.stats && (f.stats.giants = (f.stats.giants || 0) + 1); this._fit(f);
    this.env.shock?.(f, { ...COL.roar, r: 3.2, dmg: 0, what: 'roar' }); this.events.push({ type: 'power', f, t: ROAD.power });
  }
  _unpower(f, say = true) {
    this.powers.delete(f); f.colossus = false; f.mega?.(false); f.gripN = 0; const C = this.clay.get(f); while (C.base > ROAD.after) { C.pop(); this.pot++; } C.loose = 0; this._fit(f); if (say) this.events.push({ type: 'unpower', f });
  }

  // ------------------------------------------------------------------ his clay goes home
  _crawl(dt) {
    const B = this.boss; if (!B.alive || B.state === 'ko') return; const wait = this.P.crawl ?? ROAD.crawl, v = (this.pull ? 2.7 : this.P.slide ?? ROAD.slide) * dt, c = B.center(), bx = c.x, by = c.y, bz = c.z, eat = ROAD.eat + (this.P.hungry ? 0.5 : 0);
    for (let i = this.lumps.length - 1; i >= 0; i--) {
      const L = this.lumps[i]; if (!L.landed || L.from !== B.slot || L.to) continue; const dx = bx - L.x, dz = bz - L.z, d = Math.hypot(dx, dz) || 1, on = L.age > wait || (this.pull && d < 7); L.home = on;
      if (d < eat && (on || (this.P.hungry && L.age > 1.8)) && Math.abs(by - L.y) < 2.4 && this.n(B) < this.roof) { this.lumps.splice(i, 1); this.clay.get(B).add(B.slot); this._fit(B); this.events.push({ type: 'home', f: B, x: L.x, y: L.y, z: L.z }); continue; }
      if (!on) continue; const nx = L.x + dx / d * v, nz = L.z + dz / d * v; if (!this.env.inside(nx, nz, 0.15)) continue; L.x = nx; L.z = nz;
      if ((this.steps + L.id) % 6 === 0) { const y = this.env.floor(L.x, L.y + 0.7, L.z, 1.6); if (y !== null) L.y = y + 0.16; }
    }
  }

  // ------------------------------------------------------------------ his rules
  /** true every `every` seconds */
  _beat(k, every, dt) { if (!every) return false; const t = (this.T[k] ?? every * 0.55) - dt; this.T[k] = t <= 0 ? every : t; return t <= 0; }
  _rules(dt) {
    const B = this.boss, P = this.P, e = this.env; this.hot = Math.max(0, this.hot - dt);
    const ph = B.sig?.phase || null, up = B.alive && B.state === 'normal' && !this.apart;
    if (B.sig && P.fast > 1 && !ph) B.sig.cd = Math.max(0, B.sig.cd - dt * (P.fast - 1));
    if (this.was === 'go' && ph !== 'go') {                                // his big move is over
      if (P.heat) { this.hot = ROAD.heat; this.events.push({ type: 'steam', f: B }); }
      if (P.chain && B.sig) { if (this.links < P.chain) { this.links++; B.sig.cd = Math.min(B.sig.cd, 0.25); } else this.links = 0; }
    }
    this.was = ph; if (!up) return; const H = this.hunters.filter((h) => h.alive && h.state === 'normal');
    if (this._beat('spores', P.spores, dt)) for (const h of H) if (h.grounded) { const c = h.center(); e.spores?.(B, c.x, c.z); }
    if (this._beat('spines', P.spines, dt)) e.spines?.(B);
    if (this._beat('rain', P.rain, dt) && H.length) { const h = H[Math.floor(this.rng.next() * H.length)], c = h.center(), a = this.rng.next() * 6.2832, d = 0.6 + 1.6 * this.rng.next(); e.bomb?.(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d); }
    if (this._beat('tide', P.tide, dt)) { this.side = -(this.side || 1); this.waves.push(0.9); if (P.twice) this.waves.push(1.9); this.events.push({ type: 'tide', f: B, side: this.side }); }
    for (let i = this.waves.length - 1; i >= 0; i--) if ((this.waves[i] -= dt) <= 0) { this.waves.splice(i, 1); e.tide?.(B, this.side); }
    if (this._beat('whirl', P.whirl, dt)) { this.pull = { t: 2.6 }; this.events.push({ type: 'whirl', f: B }); }
    if (this.pull) { this.pull.t -= dt; if (this.pull.t < 2) for (const h of H) if (!h.colossus) e.pull?.(B, h, this.phase ? 13 : 11, dt); if (this.pull.t <= 0) this.pull = null; }
    if (P.mobs) { const M = MOBS[P.mobs]; if (this._beat('mobs', M.every, dt) || (this.phaseNew && !(this.phaseNew = false))) this._mobs(M, P.n); }
  }
  _mobs(M, n) {
    const up = (this.env.mobs?.() || []).length, c = this.boss.center(), x = c.x, z = c.z;
    for (let i = up; i < n; i++) { const a = this.rng.next() * 6.2832, d = 1.8 + this.rng.next(); let p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; if (!this.env.inside(p.x, p.z, 0.8)) { const h = this.env.home?.(p.x, p.z) || [0, 0]; p = { x: h[0], z: h[1] }; } const m = this.env.mob?.(M, p); if (!m) break; m.load = 0; this.events.push({ type: 'mob', f: m }); }
  }
  _mobDied(m, killer) {
    const M = m.botCls, c = m.lastPos || m.center(); let n = m.load || 0; m.load = 0; const p = this.env.inside(c.x, c.z, 0.2) ? c : (() => { const h = this.env.home?.(c.x, c.z) || [0, 0]; return { x: h[0], y: 0.4, z: h[1] }; })();
    for (; n > 0; n--) this._drop(this.boss.slot, p); if (killer && !killer.enemy && killer !== this.boss) { for (let i = 0; i < (M?.gives || 1); i++) this._drop(-1, p); this.events.push({ type: 'mobdown', f: killer, x: p.x, y: p.y, z: p.z }); }
  }
  _drop(from, p) { const a = this.rng.next() * 6.2832; this._throw(from, p.x, Math.max(p.y || 0, 0.3) + 0.2, p.z, Math.sin(a) * 1.8, 4.6, Math.cos(a) * 1.8); }
  /** chicks take what lies there and run home with it */
  _thieves() {
    const B = this.boss, c = B.center(), bx = c.x, bz = c.z;
    for (const m of this.env.mobs?.() || []) {
      if (!m.botCls?.thief || m.state !== 'normal') continue; const p = m.center(), x = p.x, z = p.z;
      if (m.load && B.alive && Math.hypot(bx - x, bz - z) < 1.3) { while (m.load > 0) { m.load--; if (this.n(B) < this.roof) this.clay.get(B).add(B.slot); this.events.push({ type: 'home', f: B, x, y: p.y, z }); } this._fit(B); }
      if (!(m.load >= 2)) { const i = this.lumps.findIndex((L) => L.landed && L.age > 0.8 && L.from === B.slot && !L.to && Math.hypot(L.x - x, L.z - z) < 0.6); if (i >= 0) { this.lumps.splice(i, 1); m.load = (m.load || 0) + 1; this.events.push({ type: 'stolen', f: m }); } }
    }
  }

  // ------------------------------------------------------------------ worse and worse, and the end
  _next() {
    this.phase++; Object.assign(this.P, this.B.p[this.phase]); this.rage = ROAD.rage; this.shell = this.B.p[this.phase].shell || 0; this.phaseNew = true; this.hot = 0; this.pull = null; const B = this.boss; B.invuln = Math.max(B.invuln || 0, ROAD.rage); B.stun = 0;
    this._fit(B); this.env.shock?.(B, { ...COL.roar, dmg: 0, what: 'roar' }); this.events.push({ type: 'phase', f: B, i: this.phase, line: this.P.line });
  }
  /** the last third: his own head comes off, and whoever puts it on has his colossal move, once */
  _lose() {
    this.lost = true; const B = this.boss, c = B.center(), x = c.x, z = c.z, h = this.env.home?.(x, z) || [0, 0], far = Math.hypot(h[0] - x, h[1] - z) > 1.5; const H = this.heads.pop(B, null, far ? Math.atan2(h[0] - x, h[1] - z) : 6.2832 * this.rng.next(), true, 0);
    if (H) { H.vx *= 1.5; H.vz *= 1.5; }
  }
  /** Hueso: in pieces, small and quick, and looking for his bones */
  _apart() {
    const B = this.boss; this.heads.mend(B); const c = B.center(), n = Math.round(this.max * ROAD.bones); this.apart = { t: ROAD.apart, n }; this.upAgain = true; B.colossus = false; B.mega?.(false);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, s = 3 + 2.4 * this.rng.next(); this._throw(B.slot, c.x, c.y + 0.4, c.z, Math.sin(a) * s, 6 + this.rng.next() * 2, Math.cos(a) * s); }
    this._fit(B); this.env.fall?.(B, this.last); this.events.push({ type: 'apart', f: B, t: ROAD.apart });
  }
  _together() {
    const B = this.boss, up = this.n(B) >= Math.ceil(this.apart.n * ROAD.enough); this.apart = null; if (!up) return false;
    B.colossus = true; B.mega?.(true); B.gripN = 99; this.rage = 0.8; this._fit(B); this.env.shock?.(B, { ...COL.roar, dmg: 0, what: 'roar' }); this.events.push({ type: 'phase', f: B, i: 3, line: 'HE IS WHOLE AGAIN' }); return true;
  }
  _over(won) {
    const left = Math.max(0, this.hold / this.holdMax), by = this.last?.alive || this.last?.slot !== undefined ? this.last : this.hunters[0]; for (const f of [...this.powers.keys()]) this._unpower(f, false);
    if (won) { this.boss.colossus = false; this.boss.mega?.(false); this.env.fall?.(this.boss, by); if (by?.stats) by.stats.toppled = (by.stats.toppled || 0) + 1; this.toppled = { f: this.boss, by }; this.events.push({ type: 'beaten', f: this.boss, by }); } else this.events.push({ type: 'escaped', f: this.boss });
    return { coop: true, won, winner: won ? by : null, boss: this.n0, medal: won ? medalOf(left) : 0, left: Math.max(0, Math.ceil(this.hold)), rest: this.n(this.boss), of: this.max, score: this.max - this.n(this.boss) };
  }

  step(dt) {
    this.clock += dt; this.steps++; this.rest -= dt; const B = this.boss;
    for (const f of this.fighters) if (f.alive && f.hp < 1000) f.hp = Math.min(1000, f.hp + 500 * dt);
    this._well(dt); this._lumps(dt); this.heads.step(dt); this._crawl(dt); this._thieves();
    // hunters growing up
    if (this.rising) { const Q = this.rising; Q.t += dt; if (!Q.f.alive) this.rising = null; else if (Q.t >= ROAD.grow) this._crown(Q.f); }
    else { const f = this.hunters.find((h) => h.alive && h.state === 'normal' && !h.heldBy && h.grounded !== false && !this.powers.has(h) && this.n(h) >= COL.target); if (f) this._rise(f); }
    for (const [f, t] of [...this.powers]) { if (t - dt <= 0 || this.n(f) < COL.line) this._unpower(f); else { this.powers.set(f, t - dt); if (f.alive) { this._stomp(f); this.env.smash?.(f); } } }
    if (B.alive && B.colossus) { this._stomp(B); this.env.smash?.(B); }
    if (this.phase === 2 && !this.lost && this.rage <= 0 && B.alive && B.colossus && B.state === 'normal' && B.grounded !== false && !B.sig?.phase) this._lose();
    if (this.rage > 0) this.rage -= dt; else if (this.clock > ROAD.start) this._rules(dt);
    if (this.apart) { this.apart.t -= dt; if (this.apart.t <= 0 && !this._together()) return this._over(true); }
    else {
      const n = this.n(B); if (n <= 0) { if (this.P.again && !this.upAgain) this._apart(); else return this._over(true); }
      else if (this.phase < 2 && B.alive && B.colossus && this.rage <= 0 && n <= this.max * (this.phase ? 1 / 3 : 2 / 3)) this._next();
    }
    this.hold -= dt; const s = Math.ceil(this.hold); if (s < this.tick || (s === 30 && this.said !== 30)) { if (s <= 10) this.tick = s; this.said = s; if (s > 0) this.events.push({ type: s === 30 ? 'halfminute' : 'clock', f: B, left: s }); }
    if (this.hold <= 0) return this._over(false); return null;
  }

  // ------------------------------------------------------------------ bots
  botGoal(f, me) {
    const c = me || f.center(), B = this.boss, near = (L, max = 99) => { let b = null, bd = max; for (const o of L) { if (!o.alive || o.state === 'dead') continue; const p = o.center(), d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd && this.env.inside(p.x, p.z, -0.3)) { bd = d; b = o; } } return b ? { o: b, d: bd } : null; };
    const lump = (mine, max) => { let b = null, bd = max; for (const L of this.lumps) { if (!L.landed || (mine && L.from !== B.slot)) continue; let d = Math.hypot(L.x - c.x, L.z - c.z); if (!this.env.inside(L.x, L.z, 0.6)) d += 2.5; if (d < bd) { bd = d; b = L; } } return b ? { x: b.x, z: b.z, cost: bd } : null; };
    if (f.enemy) { if (f.botCls?.thief) { const p = B.center(); if (f.load && B.alive) return { to: { x: p.x, z: p.z }, speed: 0.9 }; const L = lump(true, 12); if (L) return { to: L, speed: 0.95 }; } const h = near(this.hunters); return h ? { chase: h.o } : null; }
    if (f === B) {
      const e = this.env.edge?.(c.x, c.z) ?? 9; if (e < 2.1 && f.colossus) { const h = this.env.home?.(c.x, c.z) || [0, 0]; return { to: { x: h[0], z: h[1] }, speed: 1 }; }
      if (this.apart) { const L = lump(true, 12); if (L) return { to: L, speed: 1 }; return { flee: true, from: near(this.hunters)?.o }; }
      const own = this.heads.of(B); if (own && !own.on && !own.going && own.age > ROAD.ownT) return { to: { x: own.x, z: own.z }, speed: 0.8 };
      const h = near(this.hunters); if (this.P.hungry && !(h?.d < 1.9)) { const L = lump(true, 6); if (L) return { to: L, speed: 1 }; } return h ? { chase: h.o, stomp: h.d < 2.5 } : null;
    }
    if (f.colossus) return B.alive ? { chase: B } : null; if (f.holding) return null; const H = this.heads.goal(f, c), big = this.heads.of(B); if (f.bigMove) return { chase: B, speed: 1 }; if (big && !big.on && !big.going && this.env.inside(big.x, big.z, 0.5)) return { to: { x: big.x, z: big.z }, speed: 1 }; if (H && !H.chase && H.cost < 6) return H;
    const mine = this.n(f), bd = B.alive ? Math.hypot(B.center().x - c.x, B.center().z - c.z) : 99, L = mine < COL.cap ? lump(false, mine >= 15 ? 7 : 5) : null, m = near(this.env.mobs?.() || [], 2.6);
    const off = (r) => { const p = B.center(), px = p.x, pz = p.z, k = r / Math.max(0.3, bd); let x = px + (c.x - px) * k, z = pz + (c.z - pz) * k; if (!this.env.inside(x, z, 2)) { const h = this.env.home?.(x, z) || [0, 0]; const s = this.env.inside(px, pz, 4) ? 1 : 0; x = s ? px - (z - pz) * 0.9 : h[0]; z = s ? pz + (x - px) * 0.9 : h[1]; } return { to: { x, z }, speed: 1 }; };      // away from him, never over the edge
    if (this.pull && bd < 7) return off(8);
    if (L && (bd > 2 || L.cost < 1.6)) return { to: L, speed: 1 };
    if (m) return { chase: m.o };
    if (this.P.heat && this.hot <= 0 && bd < 4 && mine < 14) return off(4.6);
    return B.alive ? { chase: B } : null;
  }
}
