// STUNTS: what everybody can do with the buttons he already has (no new button, so a phone can do them too).
//   DROPKICK          PUNCH in the air while moving: both feet first. It hits hard and far; a miss lands you flat on your back.
//   HUMAN CANNONBALL  whoever is thrown knocks over the people he hits. In 2 VS 2 the best thing to throw is your own mate.
//   HIGH FIVE         2 VS 2: both mates TAUNT side by side: health, the big move ready, and strength for a while.
// Rules only: velocities, takeHit and effects, so both engines and both sides online do the same.
import { angleDiff } from '../core/rng.js';
import { CARD, shove } from './cards.js';

export const STUNT = {
  kick: { from: 2.4, air: 0.06, soon: 0.17, speed: 7.2, rocket: 11.5, up: 1.7, time: 0.85, reach: 0.45, r: 0.42, dmg: 150, push: 7.6, lift: 3, ko: 0.55, flat: 0.55, back: 2.4, hop: 3.4, cd: 0.5, aim: 0.5 },
  ball: { speed: 3.2, time: 1.5, r: 0.98, dmg: 120, push: 6.2, up: 2.8, ko: 0.6, self: 45, mate: 8.6, mateUp: 4.4, range: 8 },
  five: { r: 1.9, heal: 260, dur: 7, cd: 14, mods: { power: 1.3, move: 1.1, knock: 0.8 } },
};
const len = Math.hypot, mate = (a, b) => a.team !== undefined && a.team === b.team, whereIs = (o) => (o.center ? o.center() : o.body.translation());
const foe = (f, o) => o !== f && o.alive && !o.sunk && !mate(f, o);

export class Stunts {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.fly = []; this.fiveT = [-99, -99]; for (const f of this.g.fighters) { f.kick = null; f.flat = 0; f.kickShow = 0; } }

  /** would PUNCH be a dropkick now? (the word on a phone's button) */
  could(f, up = !f.grounded && f.airT >= STUNT.kick.air) { const K = STUNT.kick, g = this.g; if (!up || f.wings || f.state !== 'normal' || f.arm || f.holding || f.heldBy || f.kick || f.enemy || f.colossus || f.headless || f.sig?.phase || g.arena.clay?.diving?.has(f) || g.match?.rules?.noKick || g.mini || g.training || g.match?.rules?.clayRules) return false; const v = f.body.linvel(); return len(v.x, v.z) >= K.from && len(f.input.mx, f.input.mz) >= 0.3; }
  /** JUMP and PUNCH almost together: the punch waits until his feet are off the floor */
  soon(f) { return this.g.time - (f.jumpAt ?? -9) < STUNT.kick.soon && !this.could(f) && this.could(f, true); }
  /** PUNCH in the air: true = it became a dropkick */
  tryKick(f) {
    const K = STUNT.kick, g = this.g; if (!this.could(f)) return false; const v = f.body.linvel(); let yaw = Math.atan2(f.input.mx, f.input.mz), bw = K.aim;
    const p = whereIs(f); for (const o of g.fighters) { if (!foe(f, o)) continue; const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, a = angleDiff(yaw, Math.atan2(dx, dz)); if (len(dx, dz) < 5 && Math.abs(a) < bw) { bw = Math.abs(a); this._a = Math.atan2(dx, dz); } } if (bw < K.aim) yaw = this._a;      // a thumb is not a mouse
    const S = f.C?.rocket ? K.rocket : K.speed; f.kick = { t: 0, yaw, s: S, hit: new Set(), n: (this.n = (this.n || 0) + 1), rocket: !!f.C?.rocket }; f.punchCD = K.cd; f.stats.punches++; f.stats.kicks = (f.stats.kicks || 0) + 1; f.action = null; f.punchSteps = 0; f.yaw = yaw; if (f.turn) { f.turn.punchX = Math.sin(yaw); f.turn.punchZ = Math.cos(yaw); }
    f.body.setLinvel({ x: Math.sin(yaw) * S, y: Math.max(v.y, K.up), z: Math.cos(yaw) * S }, true); g.log?.('kick', { who: f.name }); g.onStunt?.('kick', f); return true;
  }
  step(dt) {
    const g = this.g; if (!g.match) return;
    for (const f of g.fighters) { if (f.kick) this._kick(f, dt); if (f.flat > 0) f.flat -= dt; }
    for (let i = this.fly.length - 1; i >= 0; i--) if (!this._ball(this.fly[i], dt)) this.fly.splice(i, 1);
    if (g.match.state === 'fight' && g.match.rules?.mates) this._five();
  }
  _kick(f, dt) {
    const g = this.g, K = STUNT.kick, k = f.kick; k.t += dt; if (f.state !== 'normal' || f.stun > 0 || f.heldBy || f.buffs?.frozen > 0) { f.kick = null; return; }
    const s = Math.sin(k.yaw), c = Math.cos(k.yaw), v = f.body.linvel(), p = whereIs(f), x = p.x + s * K.reach, z = p.z + c * K.reach, r = K.r * (f.effects?.mod('reach') ?? 1); f.yaw = k.yaw;
    if (k.t < 0.42) f.body.setLinvel({ x: s * k.s, y: v.y + (k.rocket ? 11 * dt : 4 * dt), z: c * k.s }, true);
    let n = 0; for (const o of g.fighters) {
      if (!foe(f, o) || k.hit.has(o) || o.heldBy === f || o.invuln > 0) continue; const q = whereIs(o); if (len(q.x - x, q.z - z) > r + 0.34 + (o.bodyPad || 0) || Math.abs(q.y - p.y) > 1.05) continue; k.hit.add(o);
      const m = 1 / Math.sqrt(Math.max(0.7, o.def?.mass ?? 1)), was = o.hp; o.takeHit(K.dmg * (f.def?.power ?? 1), { x: s * K.push * m, y: K.lift * m, z: c * K.push * m }, f, 'kick', { ko: K.ko, at: { x: q.x, y: q.y + 0.1, z: q.z } }); if (o.hp >= was && o.alive) { n++; continue; }
      n++; g.cards?.touch(f, o, 1); g.log?.('kick_hit', { who: f.name, on: o.name }); g.onStunt?.('hit', f, { on: o, dir: { x: s, z: c } });
    }
    if (!n && !k.hit.size && (g.arena.venue?.hit(f, x, z, r, { x: s, z: c }, 1.3) || g.moments?.hit(f, x, z, r, { x: s, z: c }, 2))) n = 1;
    if (n) { f.kick = null; f.kickShow = g.time + 0.2; if (f.state === 'normal') f.body.setLinvel({ x: -s * K.back, y: K.hop, z: -c * K.back }, true); return; }
    if (f.grounded && k.t > 0.16) {      // nobody there: flat on his back
      f.kick = null; const u = f.body.linvel(); if (k.rocket) { f.body.setLinvel({ x: u.x * 0.6, y: u.y, z: u.z * 0.6 }, true); g.onStunt?.('land', f); return; }
      f.body.setLinvel({ x: u.x * 0.45, y: u.y, z: u.z * 0.45 }, true); f.stun = Math.max(f.stun, K.flat); f.flat = K.flat; f.kickYaw = k.yaw; g.log?.('kick_miss', { who: f.name }); g.onStunt?.('flat', f); return;
    }
    if (k.t > K.time) f.kick = null;
  }

  /** fighter.throwHeld: he is in the air now */
  thrown(by, e) {
    const g = this.g, B = STUNT.ball; if (g.match?.rules?.clayRules || g.mini) return; const J = { e, by, t: 0, hit: new Set([e, by]), friend: mate(by, e) }; this.fly.push(J);
    if (!J.friend) return; let yaw = len(by.input.mx, by.input.mz) > 0.2 ? Math.atan2(by.input.mx, by.input.mz) : by.yaw, bw = 0.6; const p = whereIs(by); let d = 5.5;
    for (const o of g.fighters) { if (!foe(by, o) || o.state === 'ledge') continue; const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, a = Math.abs(angleDiff(yaw, Math.atan2(dx, dz))); if (len(dx, dz) < B.range && a < bw) { bw = a; J.aim = Math.atan2(dx, dz); d = len(dx, dz); } } J.yaw = J.aim ?? yaw; J.s = Math.min(B.mate, Math.max(5, d * 1.5)); g.onStunt?.('mate', by, { on: e });
    g.later(0.07, () => { if (!e.alive || e.heldBy) return; const v = e.ragdoll?.active && !e.ragdoll.pinned ? e.ragdoll.velocity() : e.body.linvel(); shove(e, Math.sin(J.yaw) * J.s - v.x, Math.max(0, B.mateUp - Math.max(0, v.y)), Math.cos(J.yaw) * J.s - v.z); });
  }
  _ball(J, dt) {
    const g = this.g, B = STUNT.ball, e = J.e; J.t += dt; if (!e.alive || e.heldBy || J.t > B.time) return false; if (J.t < 0.1) return true; const limp = e.ragdoll?.active && !e.ragdoll.pinned, v = limp ? e.ragdoll.velocity() : e.body.linvel(), vx = v.x, vz = v.z, s = len(vx, vz); if (s < B.speed) return J.t < 0.25;
    const p = whereIs(e), px = p.x, py = p.y, pz = p.z; for (const o of g.fighters) {
      if (J.hit.has(o) || !foe(J.by, o) || o.invuln > 0 || o.state === 'ledge' || o.heldBy) continue; const q = whereIs(o); if (len(q.x - px, q.z - pz) > B.r + (o.bodyPad || 0) || Math.abs(q.y - py) > (J.bowl ? 1.75 : 1.15)) continue; J.hit.add(o);
      const k = (J.friend ? 1.25 : 1) * (J.by.C?.catapult ? CARD.ball : 1), m = 1 / Math.sqrt(Math.max(0.7, o.def?.mass ?? 1)); o.takeHit(B.dmg * k, { x: vx / s * B.push * m * k, y: B.up * m, z: vz / s * B.push * m * k }, J.by, 'cannon', { ko: B.ko, at: { x: (q.x + px) / 2, y: q.y, z: (q.z + pz) / 2 } }); if (!J.friend) e.hp = Math.max(1, e.hp - B.self);
      g.cards?.touch(J.by, o, 1); J.by.stats.balls = (J.by.stats.balls || 0) + 1; g.log?.('cannonball', { who: J.by.name, with: e.name, on: o.name }); g.onStunt?.('ball', J.by, { on: o, with: e, friend: J.friend }); g.slap?.bowled(J, o);
    }
    return true;
  }
  _five() {
    const g = this.g, F = STUNT.five; for (const a of g.fighters) for (const b of g.fighters) {
      if (a.slot >= b.slot || !mate(a, b) || !a.taunt || !b.taunt || g.time - (this.fiveT[a.team] ?? -99) < F.cd) continue; const p = whereIs(a), px = p.x, pz = p.z, q = whereIs(b); if (len(q.x - px, q.z - pz) > F.r) continue; this.fiveT[a.team] = g.time;
      for (const f of [a, b]) { f.taunt = null; f.hp = Math.min(1000, f.hp + F.heal); if (f.sig) f.sig.cd = 0; f.effects.add('five', { dur: F.dur, tags: ['five'], mods: { ...F.mods, trail: 1 }, now: g.time }); f.stats.taunts++; }
      g.log?.('high_five', { who: a.name, with: b.name }); g.onStunt?.('five', a, { with: b });
    }
  }
  /** can these two do it now? */
  fiveReady(team) { return this.g.time - (this.fiveT[team] ?? -99) >= STUNT.five.cd; }
}
