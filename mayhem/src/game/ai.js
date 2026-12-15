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
import * as THREE from 'three';
import { angleDiff } from '../core/rng.js';

// per-character personalities, values from Ballistica's bot classes
const PROFILES = {
  // Titan ~ BrawlerBotPro: always charges, punches hard, rarely bothers with bombs
  titan: { punchiness: 0.9, throwiness: 0.25, run: true, runDistMin: 4.0, chargeDistMin: 0, chargeDistMax: 9999,
    chargeSpeedMin: 1.0, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.0 },
  // El Relámpago ~ BomberBotPro: keeps distance, lobs bombs, charges in when close
  relampago: { punchiness: 0.7, throwiness: 0.7, run: true, runDistMin: 6.0, chargeDistMin: 0, chargeDistMax: 2.0,
    chargeSpeedMin: 0.4, chargeSpeedMax: 1.0, throwDistMin: 5.0, throwDistMax: 9.0, throwRate: 1.3 },
};
const THINK = 0.25;          // seconds between decisions (Ballistica cadence)

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export class Bot {
  constructor(fighter, game, skill = 0.6, index = 0) {
    this.f = fighter; this.g = game; this.skill = skill;
    this.P = { ...(PROFILES[fighter.charKey] || PROFILES.titan) };
    this.P.punchiness *= 0.6 + 0.4 * skill;                       // lower skill = fewer punches
    this.thinkT = (index % 5) * 0.05;                              // staggered like BotSet's 5 lists
    this.mode = 'wait';
    this.chargeSpeed = 0.5 * (this.P.chargeSpeedMin + this.P.chargeSpeedMax);
    this.lead = 0.5; this.closingIn = false; this.lastChargeDist = 0;
    this.running = false; this.lastJump = -9; this.throwAt = 0; this.droppedBomb = false;
    this.stick = { x: 0, z: 0 };
    this.carryT = 0;
    this.out = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false, walk: false };
  }

  nearEdge(x, z, running) { return this.g.arena.edgeDistance(x, z) < (running ? 2.6 : 1.6); }

  /** nearest enemy that is not falling off the world (Ballistica: ignore points 5 m below us) */
  target(me) {
    let best = null, bd = 1e9;
    for (const e of this.g.fighters) {
      if (e === this.f || !e.alive) continue;
      const c = e.center(_a);
      if (c.y < me.y - 5 || !this.g.arena.inside(c.x, c.z, -0.3)) continue;   // off the edge = not a target
      const d = Math.hypot(c.x - me.x, c.z - me.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  step(dt) {
    const f = this.f, g = this.g, o = this.out, rng = g.rng;
    o.jump = false; o.punch = false; o.grab = false;
    if (f.state !== 'normal') {                                   // held / KO: mash to escape
      o.mx = o.mz = 0; o.bomb = false;
      this.thinkT -= dt;
      if (this.thinkT <= 0) { this.thinkT = THINK * 0.5; o.punch = true; }
      return o;
    }
    // things that cannot wait for the next decision
    this.thinkT -= dt;
    if (this.mode === 'throw') this._throwTick(o);
    if (this.thinkT <= 0) { this.thinkT += THINK; this._decide(o, rng); }
    this._steer(o);
    return o;
  }

  _decide(o, rng) {
    const f = this.f, g = this.g, P = this.P;
    const me = f.center(new THREE.Vector3()); me.y = 0;
    o.walk = false;

    // --- our rule: carrying a wrestler (or crate) -> walk to the nearest edge and throw them off
    if (f.holding && f.holding.ent?.kind !== 'bomb') {
      this.carryT += THINK;
      const [hx, hz] = g.arena.homeFor(me.x, me.z);
      const out = _b.set(me.x - hx, 0, me.z - hz); if (out.lengthSq() < 0.01) out.set(0, 0, 1);
      out.normalize();
      this.setStick(out.x, out.z, 1);
      if (g.arena.edgeDistance(me.x, me.z) < 2.0 || this.carryT > 2.0) { o.grab = true; this.carryT = 0; }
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

    // --- our rule: cursed? hug the nearest enemy so the blast takes them too
    if (f.buffs.curseT > 0) { const e = this.target(me); if (e) { const c = e.center(); this.moveTo(me, c.x, c.z, 1); return; } }

    // --- our rule: grab a nearby power-up
    const pu = g.items.list.find((i) => i.kind === 'powerup' && i.landed && i.pu !== 'curse' && (i.pu !== 'health' || f.hp < 700 || f.buffs.curseT > 0) &&
      Math.hypot(i.body.translation().x - me.x, i.body.translation().z - me.z) < 4);
    if (pu && this.mode !== 'throw') { const p = pu.body.translation(); this.moveTo(me, p.x, p.z, 0.8); return; }

    const tgt = this.target(f.center(new THREE.Vector3()));
    if (!tgt) { this.setStick(0, 0, 0); if (f.holding) o.bomb = false; return; }   // nothing to do: stand still

    // --- Ballistica update_ai from here on
    const tp = tgt.center(new THREE.Vector3()); tp.y = 0;
    const tv = tgt.state === 'ko' ? new THREE.Vector3() : (() => { const v = tgt.body.linvel(); return new THREE.Vector3(v.x, 0, v.z); })();
    const distRaw = tp.distanceTo(me);
    const aim = tp.clone().addScaledVector(tv, distRaw * 0.3 * this.lead);   // lead the target
    const diff = aim.sub(me); const dist = diff.length(); const to = diff.normalize();

    // our rule: a dazed target right in front of us gets grabbed instead of punched
    if (tgt.state === 'ko' && distRaw < 1.4 && !f.holding) { o.grab = true; this.setStick(to.x, to.z, 0.2); return; }

    if (this.mode === 'throw') { this._throwSteer(to, dist); }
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

  setStick(x, z, speed) { this.stick.x = x * speed; this.stick.z = z * speed; }
  moveTo(me, x, z, speed) { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1; this.setStick(dx / d, dz / d, speed); }

  // every physics step: hold the decided stick, but never walk off solid ground
  _steer(o) {
    const f = this.f, g = this.g;
    let { x, z } = this.stick;
    const mag = Math.hypot(x, z);
    if (mag > 0.01) {
      const me = f.center(_a), lv = f.body.linvel();
      const carrying = f.holding && f.holding.ent?.kind !== 'bomb';
      const ahead = 0.9 + Math.hypot(lv.x, lv.z) * 0.3;
      const nx = me.x + (x / mag) * ahead, nz = me.z + (z / mag) * ahead;
      if (!g.arena.inside(nx, nz, carrying ? -0.2 : 0.35)) {
        // slide along the edge if possible, else stop and turn for home
        let ok = false;
        for (const da of [0.7, -0.7, 1.4, -1.4]) {
          const ca = Math.cos(da), sa = Math.sin(da);
          const rx = (x * ca - z * sa) / mag, rz = (x * sa + z * ca) / mag;
          if (g.arena.inside(me.x + rx * ahead, me.z + rz * ahead, 0.35)) { x = rx * mag; z = rz * mag; ok = true; break; }
        }
        if (!ok) { const [hx, hz] = g.arena.homeFor(me.x, me.z); const dx = hx - me.x, dz = hz - me.z, d = Math.hypot(dx, dz) || 1; x = dx / d * 0.6; z = dz / d * 0.6; }
        if (carrying) o.grab = true;                               // at the edge with a victim: throw now
        o.walk = true;
      }
    }
    o.mx = x; o.mz = z;
  }
}
