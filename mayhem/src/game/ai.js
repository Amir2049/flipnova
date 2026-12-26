// Bot brains — a JavaScript port of Ballistica's SpazBot.update_ai()
//   (ballistica: src/assets/ba_data/python/bascenev1lib/actor/spazbot.py, MIT License,
//    Ballistica by Eric Froemling and contributors; licence in third_party/BALLISTICA_LICENSE.txt)
//    adapted to this game's engine and rules.
//
// Faithful to the original:
//   * decisions are made a few times per second (Ballistica: 5 staggered lists x 0.05 s = every 0.25 s),
//     and the stick is HELD between decisions — no per-physics-step dice rolls;
//   * modes wait / charge / flee / throw with the same switching rules, lead-the-target aiming,
//     "charge is over when distance starts growing", jump-throw for long bomb lobs, running jumps at
//     1.2–2.2 m, punch chance = punchiness when within 1.2 m (1.6 m running);
//   * targets far below us are ignored ("keeps bots from following players off cliffs").
// Additions for this game: Ballistica maps never implement is_point_near_edge() (always False);
// ours uses the real arena shape, so near an edge bots walk instead of run and never step off.
// Grabbing dazed wrestlers and tossing them off the island, power-up pickup and lit-bomb dodging
// are our own rules on top.
import { stuntTick, momentGoal } from './aiExtras.js';
import { kitTick, kitGoal, stays } from './kitsAi.js';
import { sharpTick, pack, aimBomb, worth, nearest } from './sharp.js';
import { partOf } from './mix.js';
import { skyBot } from './sky.js';
import * as THREE from 'three';
import { angleDiff } from '../core/rng.js';
import { SIGNATURES } from './signature.js';
import { CLIMB } from './climb.js';
import { armReach } from './weapons.js';
import { pick, plan, fight, bombOk, carry, cook } from './duel.js';

// per-character personalities, values from Ballistica's bot classes
const PROFILES = {
  // Titan ~ BrawlerBotPro: always charges, punches hard, rarely bothers with bombs
  titan: { punchiness: 0.9, throwiness: 0.25, run: true, runDistMin: 4.0, chargeDistMin: 0, chargeDistMax: 9999,
    chargeSpeedMin: 1.0, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.0 },
  // El Relámpago ~ BomberBotPro: keeps distance, lobs bombs, charges in when close
  relampago: { punchiness: 0.7, throwiness: 0.7, run: true, runDistMin: 6.0, chargeDistMin: 0, chargeDistMax: 2.0,
    chargeSpeedMin: 0.4, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.3 },
  // everyone else reuses those shapes with our own tuning (not Ballistica numbers).
  // Cacto wanders in and hugs, the Yeti charges like Titan but throws more, Tornillo is the artillery
  cacto: { punchiness: 0.85, throwiness: 0.45, run: true, runDistMin: 4.0, chargeDistMin: 0, chargeDistMax: 6.0,
    chargeSpeedMin: 0.6, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.0 },
  yeti: { punchiness: 0.9, throwiness: 0.35, run: true, runDistMin: 4.0, chargeDistMin: 0, chargeDistMax: 9999,
    chargeSpeedMin: 0.8, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.0 },
  robot: { punchiness: 0.65, throwiness: 0.8, run: true, runDistMin: 6.0, chargeDistMin: 0, chargeDistMax: 3.0,
    chargeSpeedMin: 0.5, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.3 },
};
// the rest fight like one of the above, with a habit of their own
Object.assign(PROFILES, {
  hueso: { ...PROFILES.relampago, throwiness: 0.55, chargeDistMax: 3.5 },                                  // darts in and out
  croco: { ...PROFILES.titan, punchiness: 0.95, runDistMin: 3.0 },                                         // sees you, bites you
  gallo: { ...PROFILES.titan, punchiness: 0.8, throwiness: 0.15, runDistMin: 2.5 },                        // always running at someone
  hongo: { ...PROFILES.robot, throwiness: 0.9, chargeDistMax: 2.0, throwRate: 1.4 },                       // keeps away, lobs bombs
  pulpo: { ...PROFILES.cacto, throwiness: 0.65, throwRate: 1.2 },                                          // a bit of everything
  buzo: { ...PROFILES.yeti, runDistMin: 6.0, chargeSpeedMin: 0.6 },                                        // comes slowly, hits hard
  faraon: { ...PROFILES.cacto, punchiness: 0.75, chargeDistMax: 4.0, chargeSpeedMin: 0.5 },                // lets you come to him
  calabaza: { ...PROFILES.relampago, punchiness: 0.8, throwiness: 0.6, throwRate: 1.5 },                   // fire and nerves
});
const THINK = 0.25;
const MODE_OBJ = new Set(['flag', 'football', 'puck']);   // mode objects (modeWorld.js): carried to a goal, never thrown off the edge          // seconds between decisions (Ballistica cadence)

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export class Bot {
  constructor(fighter, game, skill = 0.6, index = 0) {
    this.f = fighter; this.g = game; this.skill = skill; this.sharp = 0;      // sharp.js: what the good ones do on top
    this.P = { ...(PROFILES[partOf(fighter.charKey, 'a')] || PROFILES.titan) };
    this.P.punchiness *= 0.6 + 0.4 * skill;                       // lower skill = fewer punches
    this.thinkT = (index % 5) * 0.05;                              // staggered like BotSet's 5 lists
    this.mode = 'wait';
    this.chargeSpeed = 0.5 * (this.P.chargeSpeedMin + this.P.chargeSpeedMax);
    this.lead = 0.5; this.closingIn = false; this.lastChargeDist = 0;
    this.running = false; this.heldSince = null; this.lastJump = -9; this.throwAt = 0; this.droppedBomb = false;
    this.stick = { x: 0, z: 0 };
    this.carryT = 0;
    this.out = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false, walk: false, taunt: false };
  }

  /** the new way to fight (duel.js) is for fighters against fighters; giants and the waves of the co-op modes keep the old one */
  get duels() { const f = this.f, r = this.g.match?.rules; return !f.enemy && !f.colossus && !r?.clayRules && !r?.boss && !r?.coop; }
  nearEdge(x, z, running) { return this.g.arena.edgeDistance(x, z) < (running ? 2.6 : 1.6); }

  /** nearest enemy that is not falling off the world (Ballistica: ignore points 5 m below us) */
  target(me) {
    if (this.forced?.alive) return this.forced;                    // the mode says who to go for (chase the flag carrier)
    if (this.duels) return pick(this, me);
    let best = null, bd = 1e9;
    for (const e of this.g.fighters) {
      if (e === this.f || !e.alive || (this.f.team !== undefined && e.team === this.f.team)) continue;   // teammates are not targets
      const c = e.center(_a);
      if (c.y < me.y - 5 || !this.g.arena.inside(c.x, c.z, -0.3)) continue;   // off the edge = not a target
      const d = Math.hypot(c.x - me.x, c.z - me.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  /** easy (0..1, the first title fights): every few seconds he plays to the crowd instead of fighting, and stands there to be hit */
  _showOff(o, rng) {
    const t = this.g.time; this.showAt ??= t + 1.5 + 2 * rng.next();
    if (t < this.showAt) return false;
    if (t >= this.showAt + 0.4 + 2.2 * this.easy) { this.showAt = t + 1.8 + 2.2 * (1 - this.easy) + 1.2 * rng.next(); this.shown = false; return false; }
    if (!this.f.grounded && !this.shown) return false;
    o.mx = o.mz = 0; o.bomb = false; if (!this.shown) { this.shown = true; o.taunt = !this.f.prev.taunt; } return true;
  }

  step(dt) {
    const A = this.g.arena; if (!A.slabs) return this._step(dt);
    this.f.clumsy = this.easy > 0.35; A.shape.heavy = this.f.colossus && !this.f.clumsy; A.eyes = true;      // an easy giant forgets how heavy he is: he walks wherever you are, and the floor gives way
    const o = this._step(dt); if (this.f.state === 'normal') this._footing(o); A.eyes = false; A.shape.heavy = false; return o;
  }
  /** the floor of a stage (floor.js): off a slab that shakes; a giant off a cracked one. It takes him a moment to notice */
  _footing(o) {
    const f = this.f, g = this.g, t = f.body.translation(), S = g.arena.shape; if (!f.grounded || f.stun > 0 || S.safeDistance(t.x, t.z) > 0) { this.shookAt = null; return; }
    this.shookAt ??= g.time + (f.colossus ? (f.clumsy ? 1.2 : 0.3) + 0.7 * (1 - this.skill) : 0.2 + 0.5 * (1 - this.skill)) * (0.5 + g.rng.next()); if (g.time < this.shookAt) return;
    const R = S.refuge(t.x, t.z), dx = R.x - t.x, dz = R.z - t.z, d = Math.sqrt(dx * dx + dz * dz) || 1; o.mx = dx / d; o.mz = dz / d; o.walk = false; o.punch = o.grab = o.bomb = false; if (S.edgeDistance(t.x + dx / d * 0.7, t.z + dz / d * 0.7) < 0) o.jump = !f.prev.jump;
  }
  _step(dt) {
    const f = this.f, g = this.g, o = this.out, rng = g.rng; if (f.wings) return skyBot(this, dt, o, rng);
    o.jump = false; o.punch = false; o.grab = false; o.taunt = false;
    if (f.state === 'ledge') return this._hang(dt, o, rng);
    if (f.state === 'ride') return this._ride(o, rng);
    this.hangAt = 0;
    if (f.state !== 'normal') {                                   // held / KO: mash to escape
      o.mx = o.mz = 0; o.bomb = false;
      this.thinkT -= dt;
      // held: a human-like moment to react before punching free (0.5-1.4 s)
      if (f.heldBy) { if (this.heldSince === null) this.heldSince = g.time + (0.5 + 0.9 * rng.next()) * (this.skill > 0.6 ? 1.6 - this.skill : 1); if (g.time < this.heldSince) return o; }
      else this.heldSince = null;
      if (this.thinkT <= 0) { this.thinkT = THINK * 0.5; o.punch = true; }
      return o;
    }
    if (this.easy > 0 && this._showOff(o, rng)) return o;
    // things that cannot wait for the next decision
    this.thinkT -= dt;
    if (this.mode === 'throw') this._throwTick(o);
    this._slamTick(dt, o, rng);
    // difficulty: Easy bots react slower, Expert bots faster (Normal and Hard keep the base rate)
    if (this.thinkT <= 0) { this.thinkT += THINK * (this.skill < 0.6 ? 1 + (0.6 - this.skill) * 1.5 : this.skill > 0.8 ? 1 - (this.skill - 0.8) * 1.25 : 1); this._decide(o, rng); }
    if (this.mode === 'duel' && this.foe) fight(this, dt, o, rng);
    this._steer(o);
    this._sigTick(dt, o, rng);
    this._fingerTick(o, rng); this._reach(o, rng);
    this._catchTick(o, rng); this._dodge(o, rng);
    this._armTick(dt, o, rng);
    if (g.arena.venue && !f.enemy) this._machTick(dt, o, rng);
    if (f.colossus) this._giantHand(dt, o, rng); else if (!f.bigMove) this._mountTick(dt, o, rng);
    if (!f.enemy && !f.colossus && !g.mini && !g.training) { stuntTick(this, dt, o, rng); kitTick(this, dt, o, rng); sharpTick(this, dt, o, rng); }
    return o;
  }

  /** something in his hand (weapons.js): close enough and it comes down; the shooting ones want a line. Under a lifted hammer he jumps aside, if he sees it */
  _armTick(dt, o, rng) {
    const f = this.f, g = this.g, W = f.arm; if (f.enemy && !W) return;
    if (!f.colossus && !f.holding) for (const e of g.fighters) {
      const S = e.swing; if (!S || e === f || S.done || S.A.wind < 0.2 || (f.team !== undefined && e.team === f.team)) continue; const c = e.center(_a), me = f.center(_b), dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz) || 1; if (d > (S.A.shot ? 7 : 2.4) || Math.abs(angleDiff(e.yaw, Math.atan2(dx, dz))) > (S.A.shot ? 0.3 : 0.8)) continue;
      const id = e.slot * 1000 + S.n; if (this.sawArm !== id) { this.sawArm = id; this.duckArm = rng.next() < 0.1 + 0.5 * this.skill; } if (!this.duckArm) continue; const s = Math.sin(e.yaw) * dz - Math.cos(e.yaw) * dx > 0 ? 1 : -1, x = -Math.cos(e.yaw) * s, z = Math.sin(e.yaw) * s;
      if (g.arena.inside(me.x + x * 1.3, me.z + z * 1.3, 0.35)) { o.mx = x; o.mz = z; o.walk = false; o.punch = false; return; }
    }
    if (!W) return; o.grab = false; if (f.swing || f.holding || f.sig.phase || f.stun > 0) { if (f.swing) o.punch = false; return; } o.punch = o.bomb = false; if (this.mode === 'throw') this.mode = 'charge';
    const e = this.target(f.center(_b)); if (!e) return; const c = e.center(_a), me = f.center(_b), dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz) || 1, off = Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))), R = armReach(W.A); if (Math.abs(c.y - me.y) > 1.2 || f.punchCD > 0) return;
    if (d < R && W.A.shot) { o.mx = dx / d * 0.15; o.mz = dz / d * 0.15; }
    if (d < R && off < (W.A.shot ? 0.22 : 0.9) && rng.next() < dt * (0.6 + 11 * this.skill * this.skill)) { if (W.A.kick && g.arena.edgeDistance(me.x - dx / d * 1.6, me.z - dz / d * 1.6) < 0.3 && this.skill > 0.4) return; o.punch = !f.prev.punch; }
    else if (W.uses <= 1 && d > 2.2 && d < 5 && off < 0.25 && !W.A.shot && rng.next() < dt * (0.4 + 1.6 * this.skill)) o.grab = !f.prev.grab;
  }
  /** the arena's machine (machines.js): out of its way if he sees it, and use it when somebody stands well */
  _machTick(dt, o, rng) {
    const f = this.f, g = this.g, K = g.arena.venue.machine, me = f.center(_b); if (f.holding || f.sig.phase || f.stun > 0) return; if (g.time > (this.machT ?? 0)) { this.machT = g.time + 1.6; this.machSee = rng.next() < 0.25 + 0.6 * this.skill; this.machUse = rng.next() < 0.2 + 0.55 * this.skill; }
    const B = K.bad(me.x, me.z); if (B && this.machSee && B.t < 0.35 + 0.5 * this.skill) { let x = B.x, z = B.z; if (!g.arena.inside(me.x + x * 1.4, me.z + z * 1.4, 0.35)) { x = -x; z = -z; } o.mx = x; o.mz = z; o.walk = false; o.punch = o.grab = false; if (B.t < 0.18 && f.grounded && rng.next() < 0.15) o.jump = true; return; }
    if (!this.machUse || f.swing || f.arm && f.arm.A?.shot) return; const L = []; for (const e of g.fighters) if (e !== f && e.alive && !(f.team !== undefined && e.team === f.team)) { const c = e.center(_a); L.push({ f: e, x: c.x, z: c.z, d: Math.hypot(c.x - me.x, c.z - me.z) }); } L.sort((a, b) => a.d - b.d || a.f.slot - b.f.slot); if (!L.length || L[0].d < 1.3) return;
    const U = K.lure({ ropeT: f.ropeT, game: g }, { x: me.x, z: me.z }, L); if (!U) return; const dx = U.x - me.x, dz = U.z - me.z, d = Math.hypot(dx, dz) || 1; if (!g.arena.inside(me.x + dx / d * 0.6, me.z + dz / d * 0.6, 0.25)) return; o.mx = dx / d; o.mz = dz / d; o.walk = !U.run; o.grab = o.bomb = o.jump = false; o.punch = !!U.punch && !f.prev.punch && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) < 0.6 && rng.next() < dt * 14;
  }
  /** a fist on its way: GRAB it (catch.js). One look at every punch; the slow last one of a combo is the easy one */
  _catchTick(o, rng) {
    const f = this.f, g = this.g; if (f.colossus || f.holding || f.sig.phase || f.stun > 0 || f.enemy || f.grabCD > 0) return; const me = f.center(_b);
    for (const e of g.fighters) {
      if (e === f || !(e.punchSteps > 0) || e.colossus || (f.team !== undefined && e.team === f.team)) continue; const c = e.center(_a), dx = c.x - me.x, dz = c.z - me.z; if (Math.hypot(dx, dz) > 1.7 || Math.abs(angleDiff(e.yaw, Math.atan2(-dx, -dz))) > 0.6 || Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > 1.1) continue;
      if (this.sawFist !== e.punchStartT) { this.sawFist = e.punchStartT; this.takeFist = rng.next() < (e.fin ? 0.08 + 0.3 * this.skill : 0.02 + 0.09 * this.skill) + 0.16 * this.sharp; }
      if (this.takeFist && g.time - e.punchStartT > 0.03) { this.takeFist = false; o.grab = !f.prev.grab; o.punch = o.bomb = false; return; }
    }
  }
  /** something colossal is coming along the ground (mega.js): over it, or out of it. One look at each, the quick ones see more of them */
  _dodge(o, rng) {
    const f = this.f, g = this.g; if (f.colossus || f.enemy || f.stun > 0) return; let T = g.sigs.threat(f, g);
    if (!T && !f.colossus) for (const G of g.fighters) {                 // still winding up: step out of the drawing
      if (!G.isMega || G === f || G.sig.phase !== 'charge' || (f.team !== undefined && f.team === G.team) || !['behind', 'move'].includes(G.S.answer)) continue;
      const c = G.center(_a), me = f.center(_b), dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz) || 1;
      if (G.S.answer === 'behind' && d < 8 && Math.abs(angleDiff(G.yaw, Math.atan2(dx, dz))) < 1.15) { const s = angleDiff(G.yaw, Math.atan2(dx, dz)) > 0 ? 1 : -1, b = Math.atan2(dx, dz) + s * 1.2; T = { h: G, x: Math.sin(b), z: Math.cos(b), n: Math.floor(g.time / 3) }; }
      else if (G.sigSpot) { const x = me.x - G.sigSpot.x, z = me.z - G.sigSpot.z, r = Math.hypot(x, z) || 1; if (r < 2.4) T = { h: G, x: x / r, z: z / r, n: Math.floor(g.time / 3) }; }
    }
    if (!T) return; const k = T.n !== undefined ? T.n : T.h; if (this.sawIt !== k) { this.sawIt = k; this.saw = rng.next() < 0.15 + 0.6 * this.skill; } if (!this.saw) return;
    if (T.jump) { if (f.grounded) o.jump = !f.prev.jump; o.punch = o.grab = o.bomb = false; return; }
    const p = f.center(_b); if (g.arena.inside(p.x + T.x * 1.2, p.z + T.z * 1.2, 0.35)) { o.mx = T.x; o.mz = T.z; }
  }
  /** a giant within arm's reach: up we go (climb.js) */
  _mountTick(dt, o, rng) {
    const f = this.f, g = this.g; if (f.holding || f.sig.phase || f.stun > 0 || f.enemy || (f.climbT ?? -9) > g.time) return;
    const G = g.fighters.find((e) => e !== f && e.colossus && e.state === 'normal' && !(f.team !== undefined && e.team === f.team)); if (!G) return;
    const c = G.center(_a), me = f.center(_b), dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz), full = g.climbs.riders(G).length >= 3;
    if (!full && d < 1.55 && f.grabCD <= 0 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) < 1.5 && rng.next() < dt * (1.1 + 3.4 * this.skill)) { o.grab = !f.prev.grab; o.punch = o.bomb = false; }
  }
  /** on his back: some go for the head, some hit at once; the quick ones see the hand coming */
  _ride(o, rng) {
    const f = this.f, g = this.g, q = f.ride; o.mx = o.mz = 0; o.jump = o.punch = o.grab = o.bomb = o.taunt = false; if (!q?.on || q.fist) return o;
    if (this.rideOf !== q) { this.rideOf = q; this.goTop = rng.next() < 0.4 + 0.55 * this.skill; this.quick = rng.next() < 0.1 + 0.55 * this.skill; this.seenAt = 0; this.hitAt = 0; }
    if (q.on.reach?.phase === 'wind') { if (this.quick) { if (!this.seenAt) this.seenAt = g.time + 0.14 + 0.22 * (1 - this.skill) + 0.1 * rng.next(); if (g.time >= this.seenAt) o.jump = !f.prev.jump; } } else this.seenAt = 0;
    if (q.left < 0.3) o.jump = !f.prev.jump;
    if (!o.jump && q.hitT < 0 && (q.top || !this.goTop) && g.time >= this.hitAt) { o.punch = !f.prev.punch; if (o.punch) this.hitAt = g.time + CLIMB.beat + 0.05 + 0.5 * (1 - this.skill) * rng.next(); }
    return o;
  }
  /** the giant: feels them on his back after a moment, reaches, and throws them where it hurts */
  _giantHand(dt, o, rng) {
    const f = this.f, g = this.g, H = f.reach;
    if (H?.phase === 'hold') { if (this.fist !== H.who) { this.fist = H.who; const c = f.center(new THREE.Vector3()); this.aimAt = this.voidDir(c); } o.mx = this.aimAt.x; o.mz = this.aimAt.z; o.jump = o.punch = o.bomb = false; return; }
    this.fist = null; const on = g.climbs.riders(f).length;
    if (!on) this.itch = 0; else { this.itch ||= g.time + 0.45 + 0.9 * (1 - this.skill) + 0.7 * rng.next(); if (g.time >= this.itch && !(H?.cd > 0) && !H?.phase && !f.sig.phase) { o.grab = !f.prev.grab; o.punch = false; if (o.grab) this.itch = 0; } else if (H?.cd > 0 && f.grounded && rng.next() < dt * 1.1 * this.skill) o.jump = true; return; }
    if (H?.phase || H?.cd > 0 || f.sig.phase || f.stun > 0) return; const e = this.target(f.center(_b)); if (!e) return; const c = e.center(_a), me = f.center(_b), dx = c.x - me.x, dz = c.z - me.z;
    if (Math.hypot(dx, dz) < 1.45 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) < 0.9 && rng.next() < dt * (0.25 + 0.9 * this.skill)) { o.grab = !f.prev.grab; o.punch = false; }
  }

  /** hanging (ledge.js): a moment to understand it, then up; or, if somebody has come to stand on his hands, pull them down */
  _hang(dt, o, rng) {
    const f = this.f, g = this.g, E = f.edge; o.mx = o.mz = 0; o.bomb = o.jump = o.punch = o.grab = false;
    if (!this.hangAt) { this.hangAt = g.time + 0.35 + 0.9 * (1 - this.skill) + rng.range(0, 0.5); this.greedy = rng.next() < 0.25 + 0.5 * this.skill; }
    if (g.time < this.hangAt || f.grip.phase !== 'hang') return o;
    const near = g.fighters.find((e) => e !== f && e.state === 'normal' && e.grounded && !(e.invuln > 0) && !(f.team !== undefined && e.team === f.team) && Math.hypot(e.center(_a).x - E.x, _a.z - E.z) < 1.15);
    if (!near && this.greedy && f.grip.u > 0.4 && g.fighters.some((e) => e !== f && e.state === 'normal' && !e.enemy && !(f.team !== undefined && e.team === f.team) && Math.hypot(e.center(_a).x - E.x, _a.z - E.z) < 3.2 && e.body.linvel().x * (E.x - _a.x) + e.body.linvel().z * (E.z - _a.z) > 0.5)) return o;      // here comes one: hang still and let him come
    if (near && this.greedy) o.punch = !f.prev.punch; else o.jump = !f.prev.jump;
    if (o.punch) this.hangAt = g.time + 0.3 + 0.3 * rng.next();
    return o;
  }
  /** over the side and awake: push back toward the land, the arms stretch for the rim (a clumsy bot forgets) */
  _reach(o, rng) {
    const f = this.f, t = f.body.translation(), sh = this.g.arena.shape; if (f.grounded || f.enemy || sh.edgeDistance(t.x, t.z) >= 0) { this.reachOn = null; return; }
    this.reachOn ??= rng.next() < 0.35 + 0.6 * this.skill; if (!this.reachOn) return;
    const E = sh.edgePoint(t.x, t.z); o.mx = -E.nx; o.mz = -E.nz;
  }
  /** somebody hangs by his fingers close by: most cannot resist. Walk to the rim, face him, punch the fingers */
  _fingerTick(o, rng) {
    const f = this.f, g = this.g, me = f.center(_b), mx = me.x, mz = me.z; if (f.holding || f.sig.phase || f.stun > 0 || !f.grounded || f.enemy) return;
    let h = null, bd = 5.5;
    for (const e of g.fighters) { if (e.state !== 'ledge' || e === f || !e.grip || (f.team !== undefined && e.team === f.team)) continue; const d = Math.hypot(e.edge.x - mx, e.edge.z - mz); if (d < bd) { bd = d; h = e; } }
    if (!h) { this.prey = null; return; }
    if (this.prey !== h.grip) { this.prey = h.grip; this.cruel = rng.next() < 0.3 + 0.5 * this.skill; this.fingerAt = g.time + 0.15 + 0.4 * (1 - this.skill); }
    if (!this.cruel || g.time < this.fingerAt) return;
    const E = h.edge, gx = E.x - E.nx * 0.75, gz = E.z - E.nz * 0.75, dx = gx - mx, dz = gz - mz, d = Math.hypot(dx, dz) || 1;
    if (g.arena.shape.route(mx, mz, gx, gz)) return;               // another island: not worth the walk
    o.jump = o.grab = o.bomb = o.punch = false;
    if (d > 0.45) { const s = Math.min(1, d * 0.9); if (g.arena.inside(mx + dx / d * 0.35, mz + dz / d * 0.35, 0.3)) { o.mx = dx / d * s; o.mz = dz / d * s; } else { o.mx = -E.nx * 0.5; o.mz = -E.nz * 0.5; } return; }
    const off = Math.abs(angleDiff(f.yaw, Math.atan2(E.x - mx, E.z - mz))); o.walk = true; o.mx = E.nx * 0.12; o.mz = E.nz * 0.12;
    if (off < 0.6 && g.time > (this.nextPoke || 0)) { o.punch = !f.prev.punch; if (o.punch) this.nextPoke = g.time + 0.45 + 0.4 * (1 - this.skill) * rng.next(); }
  }

  /** our rules (signature.js): wind up the signature when someone is where it reaches, face them, let go; fight a
   *  bubble; and show off after a knock-out when nobody is near enough to spoil it */
  _sigTick(dt, o, rng) {
    const f = this.f, g = this.g, q = f.sig;
    if (f.bubble || (f.buffs.frozen > 0 && f.buffs.frozen < 60)) { o.punch = Math.floor(g.time * (2.5 + 3 * this.skill)) % 2 === 0; return; }
    if (f.enemy || g.plain) return;
    const me = f.center(_b), mx = me.x, mz = me.z;
    if (f.emo.gloat > 1.2 && !this.showedOff) {
      this.showedOff = true;
      if (rng.next() < 0.3 && !f.holding && !q.phase && !g.kits.ready(f)) this.tauntT = g.time + 0.25;
    } else if (f.emo.gloat <= 0) this.showedOff = false;
    if (this.tauntT && g.time > this.tauntT) {
      const close = g.fighters.some((e) => e !== f && e.alive && e.state === 'normal' && Math.hypot(e.center(_a).x - mx, _a.z - mz) < 4.5);
      if (close || g.time > this.tauntT + 0.2 && !f.taunt) { this.tauntT = 0; return; }
      o.mx = o.mz = 0; o.jump = o.punch = o.grab = o.bomb = false; o.taunt = !f.taunt; return;
    }
    // a punch that landed asks for the next one: step after him and swing again (skill decides how often)
    const K = f.combo;
    if (K.t > 0 && K.on?.alive && K.on.state === 'normal' && !f.holding && !q.phase) {
      if (K.seen !== K.on || K.t > (K.was ?? 0)) { K.seen = K.on; this.chain = rng.next() < Math.min(0.9, 1.2 * this.skill - 0.2); }
      K.was = K.t;
      const c = K.on.center(_a), dx = c.x - mx, dz = c.z - mz, d = Math.hypot(dx, dz) || 1;
      if (this.chain && stays(g, f) && !(f.colossus && (q.ready || q.phase)) && d < 1.9 && g.arena.inside(mx + dx / d * 0.8, mz + dz / d * 0.8, 0.3)) { o.mx = dx / d; o.mz = dz / d; o.jump = o.grab = o.bomb = false; o.punch = f.punchCD < 0.1 && !f.prev.punch; return; }
    } else K.was = 0;
    const S = f.S; if (!S || (f.headless && !f.hats?.length) || f.holding || (this.busy && !f.colossus)) return;
    const e = this.target(me); if (!e) return;
    const c = e.center(_a), dx = c.x - mx, dz = c.z - mz, d = Math.hypot(dx, dz) || 1, off = Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz)));
    const [r0, r1] = S.reach, ok = e.state === 'normal' && !(e.invuln > 0) && !e.bubble && d > r0 && d < r1 && Math.abs(c.y - me.y) < 1.1;
    // a leap must land on something
    if (f.colossus && !q.phase && !this.sigGo && g.climbs.riders(f).some((r) => r.ride.top)) return;      // with somebody on his head he would only be spoiled: the hand first
    const safe = f.colossus || f.sigKey !== 'relampago' || g.arena.inside(mx + dx / d * 4.6, mz + dz / d * 4.6, 0.4);
    if (q.phase === 'charge') {
      o.mx = dx / d; o.mz = dz / d; o.jump = o.grab = o.bomb = false;
      if (!g.arena.inside(mx + dx / d * 0.7, mz + dz / d * 0.7, 0.4)) { o.mx *= 0.05; o.mz *= 0.05; }
      const go = ok && safe && off < S.arc && q.t > q.k.min + (f.colossus ? 0.05 : this.sigWait);
      o.punch = !go; return;
    }
    if (this.sigGo) { o.punch = true; o.mx = dx / d * 0.3; o.mz = dz / d * 0.3; o.bomb = o.grab = o.jump = false; if (g.time > this.sigGo) this.sigGo = 0; return; }
    if (q.ready && ok && safe && f.grounded && this.mode !== 'throw' && f.stun <= 0 && !(f.colossus && f.reach?.phase) && rng.next() < dt * (0.7 + 2.2 * this.skill) * (f.colossus ? 2 : f.hats?.length ? 4 : 1)) { this.sigGo = g.time + 0.75; this.sigWait = f.hats?.length ? 0 : rng.range(0, 0.5); }
  }

  /** our rule (clayBeds.js): hop and slam onto an enemy who is right next to us, or onto a soft
   *  clay bed under our feet (makes a spring) - sometimes, scaled by skill */
  _slamTick(dt, o, rng) {
    const f = this.f;
    this.airT = f.grounded ? 0 : (this.airT || 0) + dt;
    if (f.holding) return;
    const me = f.center(_b), e = this.target(me);
    const d = e ? Math.hypot(e.center(_a).x - me.x, _a.z - me.z) : 99;
    if (this.airT > 0.2 && !this.slammed && (d < 1.9 || this.bedSlam)) { o.jump = true; this.slammed = true; this.bedSlam = false; return; }
    if (f.grounded && this.airT === 0 && this.g.time - this.lastJump > 0.3) { this.slammed = false; this.bedSlam = false; }
    if (!f.grounded || this.g.time - this.lastJump < 1.2) return;
    const bed = this.g.arena.clay?.at(me.x, me.z, me.y - 0.65, -0.3);
    const under = e && this.g.arena.slabs && this.g.arena.shape.cellAt(_a.x, _a.z), loose = under?.state === 'crack' ? 4 : 1;      // he stands on a cracked slab: jump on it!
    const want = (d < 1.4 && rng.next() < 0.6 * loose * this.skill * dt) || (bed?.L.state === 'soft' && rng.next() < 1.2 * this.skill * dt);
    if (want) { o.jump = true; this.lastJump = this.g.time; this.slammed = false; this.bedSlam = !!bed && bed.L.state === 'soft'; }
  }

  _decide(o, rng) {
    const f = this.f, g = this.g, P = this.P; const foe = this.foe; this.foe = null; if (this.mode === 'duel') this.mode = 'charge';
    const me = f.center(new THREE.Vector3()); me.y = 0;
    o.walk = false;

    // --- our rule: carrying a wrestler (or crate) -> walk to the nearest edge and throw them off
    if (f.holding && f.holding.ent?.kind !== 'bomb' && !MODE_OBJ.has(f.holding.ent?.kind)) {
      this.carryT += THINK;
      const maw = g.match?.rules?.throwTo?.(me), out = maw || this.voidDir(me);      // the open mouth first (feast.js)
      this.carryOut = { x: out.x, z: out.z };
      // Ballistica weakens a throw made within 0.5 s of the pick-up, and a whole wrestler only flies ~2 m:
      // a standing throw carries a wrestler only ~0.7 m: get right up to the drop (~0.5 m), keep walking
      // out while throwing, and only throw at full power
      const full = g.time - (f.pickupT ?? 0) >= 0.5;
      const atEdge = g.arena.edgeDistance(me.x, me.z) < 0.55;
      this.setStick(out.x, out.z, atEdge && !full ? 0 : 1);
      if ((atEdge && full) || this.carryT > 3.5) { this.setStick(out.x, out.z, 1); o.grab = true; this.carryT = 0; }
      return;
    }
    this.carryT = 0;

    // --- our rule: get out of the way of a lit bomb that is about to go off
    for (const b of g.items.list) {
      if (b.kind !== 'bomb' || b.heldBy === f) continue;
      const mine = b.T?.mine && b.armed;          // armed land mines: just don't step on them
      if (!mine && b.fuse > 1.8 && !(b.stuckTo === f)) continue;
      const p = b.body.translation(), d = Math.hypot(p.x - me.x, p.z - me.z);
      if (d < (mine ? 1.3 : 3.2)) {
        const away = Math.atan2(me.x - p.x, me.z - p.z);
        for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
          const gx = me.x + Math.sin(away + da) * 3, gz = me.z + Math.cos(away + da) * 3;
          if (g.arena.inside(gx, gz, 1.0)) { this.setStick(Math.sin(away + da), Math.cos(away + da), 1); return; }
        }
      }
    }

    // --- hurt: the health first (sharp.js)
    { const H = !this.static && this.duels && this.mode !== 'throw' ? pack(this, me) : null; if (H) { this.running = true; this.moveTo(me, H.x, H.z, 1); return; } }

    // --- something has arrived in the round and he wants it, or wants it away from him (moments.js)
    if (!this.static && !f.enemy && g.moments?.now && momentGoal(this, me, o, rng)) return;
    if (!this.static && !f.enemy && kitGoal(this, me)) return;

    // --- ported modes (modesObjective.js / modesCoop.js): the rules name a goal
    this.forced = null;
    const goal = g.match?.rules?.botGoal?.(f, me);
    this.busy = !!goal && !goal.chase;                              // on an errand for the mode: no showing off
    if (this.static) { this.setStick(0, 0, 0); }
    else if (goal) {
      if (goal.chase) this.forced = goal.chase;
      else if (goal.flee) {
        // carry it away from whoever is closest; keep to solid ground
        const e = goal.from?.alive ? goal.from : this.target(me);
        if (e) { const c = e.center(); const away = Math.atan2(me.x - c.x, me.z - c.z);
          // the way out that leaves the most room: far from him, ground under it, and not into a corner. Standing still is never it
          let best = null, bs = -1e9;
          for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5]) {
            const sx = Math.sin(away + da), sz = Math.cos(away + da); if (!g.arena.inside(me.x + sx * 1.2, me.z + sz * 1.2, 0.7) && !g.arena.shape?.onPlanks(me.x, me.z, sx, sz)) continue;
            const gx = me.x + sx * 3, gz = me.z + sz * 3, room = g.arena.inside(gx, gz, 0.4) ? Math.min(2, g.arena.edgeDistance(gx, gz)) : -2;
            const q = Math.hypot(gx - c.x, gz - c.z) + 1.6 * room + 0.8 * (sx * this.stick.x + sz * this.stick.z); if (q > bs) { bs = q; best = [gx, gz]; }
          }
          if (best) this.moveTo(me, best[0], best[1], 1); else { const [hx, hz] = g.arena.homeFor(me.x, me.z); this.moveTo(me, hx, hz, 1); }
          return; }
        this.setStick(0, 0, 0); return;
      } else if (goal.lob) {
        // Target Practice: stand 5 m off the target, face it, pick a bomb up and throw it
        const t = goal.lob, dx = me.x - t.x, dz = me.z - t.z, d = Math.hypot(dx, dz) || 1;
        let sx = t.x + (dx / d) * 5, sz = t.z + (dz / d) * 5;
        if (!g.arena.inside(sx, sz, 1)) { sx = t.x + (dx / d) * 3.5; sz = t.z + (dz / d) * 3.5; }
        if (Math.hypot(me.x - sx, me.z - sz) > 1.0 && !f.holding) { this.moveTo(me, sx, sz, 1); o.bomb = false; return; }
        this.moveTo(me, t.x, t.z, f.holding ? 1 : 0.15);          // a full stick at the throw press = a long lob
        o.bomb = !o.bomb && rng.next() < 0.7;
        return;
      } else if (goal.to) {
        const d = Math.hypot(goal.to.x - me.x, goal.to.z - me.z);
        this.moveTo(me, goal.to.x, goal.to.z, d < 0.4 ? 0 : goal.speed ?? 1);
        if (goal.walk) o.walk = true;
        if (goal.jump) o.jump = true;
        if (goal.grab && !f.holding && d < 1.2) o.grab = true;
        if (goal.punch && d < 1.3 && f.punchCD <= 0) o.punch = true;
        return;
      }
    }

    // --- modes (modes.js): King of the Ring bots head for the hill and hold it; Meteor Shower bots can only dodge
    const mk = g.match?.rules?.key;
    if (mk === 'koth' && g.hillPos && !f.holding) {
      const inHill = g._inHill(f), h = g.hillPos;
      const rival = g.fighters.some((x) => x !== f && x.alive && Math.hypot(x.center().x - me.x, x.center().z - me.z) < 2.2);
      if (!inHill && rng.next() < 0.5 + 0.5 * this.skill) { this.moveTo(me, h.x, h.z, 1); return; }
      if (inHill && !rival) { this.moveTo(me, h.x + Math.sin(g.time) * 0.5, h.z, 0.3); return; }
    }
    if (mk === 'meteor') {
      if (!this.wander || g.time > this.wanderT) {
        for (let i = 0; i < 10; i++) { const x = rng.range(-7, 7), z = rng.range(-5, 4); if (g.arena.inside(x, z, 2)) { this.wander = { x, z }; break; } }
        this.wanderT = g.time + 2 + rng.next() * 2;
      }
      if (this.wander) this.moveTo(me, this.wander.x, this.wander.z, 0.7);
      return;
    }

    // --- our rule: cursed? hug the nearest enemy so the blast takes them too
    if (f.buffs.curseT > 0) { const e = this.target(me); if (e) { const c = e.center(); this.moveTo(me, c.x, c.z, 1); return; } }

    // --- our rule: power theft. Run for a trait blob: your own (take it back) or one you don't have (steal it)
    const TL = g.traits?.L;
    const blob = TL && !f.holding && TL.blobs.find((b) => b.landed && g.arena.edgeDistance(b.x, b.z) > 1.0 && (b.owner === f || !TL.traitsOf(f).includes(b.trait)) && Math.hypot(b.x - me.x, b.z - me.z) < (b.owner === f ? 9 : 8));
    if (blob && worth(this, me, Math.hypot(blob.x - me.x, blob.z - me.z), true)) { this.moveTo(me, blob.x, blob.z, 1); return; }

    // --- our rule: crack open a nearby Kiln Jar (kiln.js)
    const jar = g.kiln?.nearest(me.x, me.z, 8);
    if (jar && this.mode !== 'throw' && worth(this, me, Math.hypot(jar.x - me.x, jar.z - me.z), true) && g.arena.inside(jar.x, jar.z, 1.0)) { this.moveTo(me, jar.x, jar.z, 0.9); return; }

    // --- our rule: a weapon lies there (weapons.js): the whole ring runs for it
    const arm = !f.arm && !f.holding && !f.enemy && !f.colossus && this.mode !== 'throw' && g.arms?.list.reduce((b, W) => { if (W.state !== 'ground' && !(W.sky && W.y < 7)) return b; const d = Math.hypot(W.x - me.x, W.z - me.z); return d < (b ? b.d : 3 + 6 * this.skill) && g.arena.inside(W.x, W.z, 0.3) ? { W, d } : b; }, null);
    if (arm && worth(this, me, arm.d)) { this.running = arm.d > 2.5; this.moveTo(me, arm.W.x, arm.W.z, 1); o.walk = !this.running; return; }

    // --- our rule: grab a nearby power-up
    const pu = g.items.list.find((i) => i.kind === 'powerup' && i.landed && i.pu !== 'curse' && (i.pu !== 'health' || f.hp < 700 || f.buffs.curseT > 0) &&
      Math.hypot(i.body.translation().x - me.x, i.body.translation().z - me.z) < 4 + 3 * this.sharp);
    if (pu && this.mode !== 'throw' && worth(this, me, Math.hypot(pu.body.translation().x - me.x, pu.body.translation().z - me.z), true)) { const p = pu.body.translation(); this.moveTo(me, p.x, p.z, 0.8); return; }

    this.foe = foe; const tgt = this.target(f.center(new THREE.Vector3())); this.foe = null;
    if (!tgt) { this.setStick(0, 0, 0); if (f.holding) o.bomb = false; return; }   // nothing to do: stand still

    // --- Ballistica update_ai from here on
    const tp = tgt.center(new THREE.Vector3()); tp.y = 0;
    const tv = tgt.state === 'ko' ? new THREE.Vector3() : (() => { const v = tgt.body.linvel(); return new THREE.Vector3(v.x, 0, v.z); })();
    const distRaw = tp.distanceTo(me);
    const aim = tp.clone().addScaledVector(tv, distRaw * 0.3 * this.lead);   // lead the target
    const diff = aim.sub(me); const dist = diff.length(); const to = diff.normalize();

    // our rule: a dazed target right in front of us gets grabbed instead of punched
    if (tgt.state === 'ko' && distRaw < 1.4 && !f.holding && !f.arm && (!this.duels || carry(this, me, tgt))) { o.grab = true; this.setStick(to.x, to.z, 0.2); return; }
    // our rule: sometimes grab an opponent who is still standing, right up close (they can punch free)
    if (tgt.state === 'normal' && distRaw < 1.05 && !f.holding && f.grabCD <= 0 && (!this.duels || !f.arm && carry(this, me, tgt)) && rng.chance(this.duels ? 0.3 : 0.22)) { o.grab = true; this.setStick(to.x, to.z, 0.3); return; }

    if (this.duels && this.mode !== 'throw') {
      if (!f.arm && f.bombsOut < f.bombCap && !f.holding && rng.chance(P.throwiness * (this.sharp > 0.5 ? 0.8 : 0.5)) && bombOk(this, tgt, distRaw) && (this.sharp < 0.5 || nearest(this, me) > 4.2)) { this.mode = 'throw'; this.foe = null; this.lead = 0.2 + 0.6 * rng.next() * this.skill; this.droppedBomb = this.bombReleased = false; this.throwAt = g.time + cook(this, rng); this.aimed = this.sharp > 0 && rng.next() < this.sharp; this.foe = tgt; return; }
      plan(this, tgt, rng); return;
    }
    if (this.mode === 'throw') { this.foe = this.duels ? tgt : null; if (!(this.aimed && this.duels)) this._throwSteer(to, dist); }
    else if (this.mode === 'charge') {
      if (rng.chance(0.3)) {
        this.chargeSpeed = rng.range(P.chargeSpeedMin, P.chargeSpeedMax);
        // runners run during charges, except near an edge (otherwise they fly off)
        if (P.run && distRaw > P.runDistMin && !this.nearEdge(me.x, me.z, true)) { this.lead = 0.3; this.running = true; }
        else { this.lead = 0.01; this.running = false; }
      }
      this.setStick(to.x, to.z, this.chargeSpeed);
    } else if (this.mode === 'wait') {
      // every now and then nudge towards the target, otherwise stand there
      if (rng.chance(0.08)) this.setStick(to.x, to.z, 0.05); else this.setStick(0, 0, 0);
    } else if (this.mode === 'flee') {
      // only run until we are away from the target (keeps runners from going off edges)
      this.running = P.run && dist < 3.0;
      this.setStick(-to.x, -to.z, 1);
    }

    // state switching (unless busy throwing)
    if (this.mode !== 'throw') {
      if (this.mode === 'charge') {
        if (this.closingIn && this.lastChargeDist < dist && dist < 3.0) this.closingIn = false;
        this.lastChargeDist = dist;
      }
      const edge = this.nearEdge(me.x, me.z, this.running);
      if (P.throwDistMin <= dist && dist < P.throwDistMax && rng.chance(P.throwiness) && f.bombsOut < f.bombCap && !f.holding) {
        this.mode = 'throw';
        this.lead = distRaw > 4 ? 0.4 + rng.next() * 0.6 : 0.1 + rng.next() * 0.4;
        this.droppedBomb = false; this.bombReleased = false;
        this.throwAt = g.time + (1 / P.throwRate) * (0.8 + 1.3 * rng.next());
      } else if (dist < P.chargeDistMin && !this.closingIn) {
        if (edge) { if (this.mode !== 'charge') { this.mode = 'charge'; this.lead = 0.2; this.closingIn = true; this.lastChargeDist = dist; } }
        else this.mode = 'flee';
      } else if (dist < P.chargeDistMax || dist > P.throwDistMax || edge) {
        if (this.mode !== 'charge') { this.mode = 'charge'; this.lead = 0.01; this.closingIn = true; this.lastChargeDist = dist; }
      } else if (dist < P.throwDistMin) {
        this.mode = edge ? 'charge' : 'flee';
      }
      // running jumps
      if (this.running && dist > 1.2 && dist < 2.2 && g.time - this.lastJump > 1.0) { this.lastJump = g.time; o.jump = true; }
      // punch when really close (and roughly facing them)
      const facing = Math.abs(angleDiff(f.yaw, Math.atan2(tp.x - me.x, tp.z - me.z)));
      if (dist < (this.running ? 1.6 : 1.2) && facing < 1.0 && rng.chance(this.P.punchiness)) o.punch = true;
    }
    o.walk = !this.running;
  }

  // throw mode: whip out a bomb, wind up, then release (jump-throw for long lobs)
  _throwTick(o) {
    const f = this.f, g = this.g;
    const holdingBomb = f.holding?.ent?.kind === 'bomb';
    if (!holdingBomb) {
      if (!this.droppedBomb && f.bombsOut < f.bombCap) { o.bomb = true; this.droppedBomb = true; }
      else { o.bomb = false; this.mode = 'flee'; }                   // thrown (or no bomb available): retreat
      return;
    }
    if (this.aimed && this.duels) { const go = aimBomb(this, f.center(_a)); if (!this.bombReleased) { o.bomb = false; this.bombReleased = true; return; } o.bomb = go && !f.prev.bomb; return; }
    // Ballistica controls: the first press pulled the bomb out; let go, then press again to throw
    if (g.time < this.throwAt || !this.bombReleased) { o.bomb = false; this.bombReleased = true; return; }
    const t = this.target(f.center(_a));
    if (t && t.center(_b).distanceTo(f.center(_a)) > 5) o.jump = true;
    o.bomb = true;
  }
  _throwSteer(to, dist) {
    const left = this.throwAt - this.g.time;
    this.running = false;
    this.setStick(to.x, to.z, left < 0.7 ? 1.0 : 0.0125);          // charge forward right before the throw
  }

  /** our rule: the direction from here whose drop is closest, skipping bridges and islets (the throw must land in the void) */
  voidDir(me) {
    const g = this.g; let best = null, bestD = Infinity;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
      let d = 0; while (d < 9 && g.arena.inside(me.x + dx * d, me.z + dz * d, 0)) d += 0.25;
      // beyond the edge there must be nothing to land on for another 3 m
      let clear = true; for (let e = d + 0.25; e < d + 3; e += 0.25) if (g.arena.inside(me.x + dx * e, me.z + dz * e, 0)) { clear = false; break; }
      // and no tree or rock in the way of the carry and the throw (a trunk bounces the victim back)
      if (clear) for (const o of g.arena.layout.static) {
        const r = (o.col?.cyl?.[0] ?? o.col?.sphere ?? 0.2) + 0.75, ox = o.pos[0] - me.x, oz = o.pos[2] - me.z;
        const along = ox * dx + oz * dz;
        if (along > -0.3 && along < d + 2.5 && Math.abs(ox * dz - oz * dx) < r) { clear = false; break; }
      }
      if (clear && d < bestD) { bestD = d; best = _b.set(dx, 0, dz).clone(); }
    }
    return best || _b.set(0, 0, 1).clone();
  }

  setStick(x, z, speed) { this.stick.x = x * speed; this.stick.z = z * speed; }
  moveTo(me, x, z, speed) { const w = this.g.arena.shape?.route(me.x, me.z, x, z); if (w) { x = w.x; z = w.z; } const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1; this.setStick(dx / d, dz / d, speed); }

  // every physics step: hold the decided stick, but never walk off solid ground (a correction is kept
  // until the next decision)
  _steer(o) {
    const f = this.f, g = this.g;
    let { x, z } = this.stick;
    const mag = Math.hypot(x, z);
    // pushing and not getting anywhere (a mushroom or a rock in the way, often with someone in his arms): go round it
    const T = (this.stuck ??= { t: g.time, x: 0, z: 0, till: 0, side: 1 }), at = f.body.translation();
    if (mag < 0.5 || f.state !== 'normal' || Math.hypot(at.x - T.x, at.z - T.z) > 0.3) { T.t = g.time; T.x = at.x; T.z = at.z; }
    else if (g.time - T.t > 0.9) { T.t = g.time; T.till = g.time + 0.7; T.side = -T.side; }
    if (g.time < T.till && mag > 0.01) { const c = Math.cos(1.35), q = Math.sin(1.35) * T.side, nx = x * c - z * q; z = x * q + z * c; x = nx; }
    if (mag > 0.01) {
      const me = f.center(_a), lv = f.body.linvel();
      const carrying = f.holding && f.holding.ent?.kind !== 'bomb' && !MODE_OBJ.has(f.holding.ent?.kind);
      const ahead = carrying ? 0.3 + Math.hypot(lv.x, lv.z) * 0.12 : 0.9 + Math.hypot(lv.x, lv.z) * 0.3;
      const nx = me.x + (x / mag) * ahead, nz = me.z + (z / mag) * ahead;
      if (carrying && !g.arena.inside(nx, nz, -0.2)) {
        // at the edge with a victim: throw them out over the drop (keep the stick pointing outward),
        // once the throw has full power; until then stand still at the edge
        const c = this.carryOut || { x, z };
        if (g.time - (f.pickupT ?? 0) >= 0.5) { o.mx = c.x; o.mz = c.z; o.grab = true; } else { o.mx = c.x * 0.05; o.mz = c.z * 0.05; }
        o.walk = true;
        return;
      }
      const pl = carrying ? null : g.arena.shape?.onPlanks(me.x, me.z, x, z);
      if (!pl && this.mode === 'duel' && this.foe && !g.arena.inside(nx, nz, 0.35) && g.arena.inside(me.x + (x / mag) * (0.55 + Math.hypot(lv.x, lv.z) * 0.13), me.z + (z / mag) * (0.55 + Math.hypot(lv.x, lv.z) * 0.13), 0.3)) { o.mx = x; o.mz = z; o.walk = true; return; }      // a foe at the rim: on, but walking
      if (pl) { x = pl.x; z = pl.z; }                             // on a bridge: along it. (Looking ahead saw only the drop, and bots danced in the middle for ever)
      else if (!g.arena.inside(nx, nz, carrying ? -0.2 : 0.35)) {
        // slide along the edge if possible, else stop and turn for home
        let ok = false;
        for (const da of [0.7, -0.7, 1.4, -1.4]) {
          const ca = Math.cos(da), sa = Math.sin(da);
          const rx = (x * ca - z * sa) / mag, rz = (x * sa + z * ca) / mag;
          if (g.arena.inside(me.x + rx * ahead, me.z + rz * ahead, 0.35)) { x = rx * mag; z = rz * mag; ok = true; break; }
        }
        if (!ok) { const [hx, hz] = g.arena.homeFor(me.x, me.z); const dx = hx - me.x, dz = hz - me.z, d = Math.hypot(dx, dz) || 1; x = dx / d * 0.6; z = dz / d * 0.6; }
        // keep the corrected direction until the next decision: re-testing every physics step made the
        // stick swap between the slide directions frame by frame and the wrestler spun on the spot
        this.stick.x = x; this.stick.z = z;
        if (carrying) o.grab = true;                               // at the edge with a victim: throw now
        o.walk = true;
      }
    }
    o.mx = x; o.mz = z;
  }
}
