// Bot brains: utility-style decisions re-evaluated a few times per second (with reaction delay),
// steering with edge avoidance against the island's analytic shape.
import * as THREE from 'three';
import { clamp, angleDiff } from '../core/rng.js';

const _v = new THREE.Vector3();
export class Bot {
  constructor(fighter, game, skill = 0.6) {
    this.f = fighter; this.g = game; this.skill = skill;
    this.think = 0; this.goal = null; this.mode = 'hunt'; this.holdT = 0;
    this.out = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false };
    this.wander = new THREE.Vector3();
  }
  step(dt) {
    const f = this.f, g = this.g, o = this.out, rng = g.rng;
    o.jump = false; o.punch = false; o.grab = false;
    if (f.state !== 'normal') { o.mx = o.mz = 0; o.punch = rng.chance(0.15); o.bomb = false; return o; }   // mash when held
    const me = f.center(new THREE.Vector3());
    this.think -= dt;
    const enemies = g.fighters.filter((e) => e !== f && e.alive);
    let tgt = null, td = 1e9;
    for (const e of enemies) { const d = e.center(_v).distanceTo(me) - (e.state === 'ko' ? 1.5 : 0); if (d < td) { td = d; tgt = e; } }
    if (this.think <= 0) {
      this.wantBomb = false;
      this.think = 0.18 + (1 - this.skill) * 0.35 + rng.range(0, 0.15);
      // powerups first when close & useful
      const pu = g.items.list.filter((i) => i.kind === 'powerup' && i.landed).sort((a, b) => dist(a) - dist(b))[0];
      function dist(i) { const p = i.body.translation(); return Math.hypot(p.x - me.x, p.z - me.z); }
      if (pu && dist(pu) < 5 && (pu.pu !== 'health' || f.hp < 700)) { this.mode = 'pickup'; const p = pu.body.translation(); this.goal = new THREE.Vector3(p.x, 0, p.z); }
      else if (tgt) { this.mode = 'hunt'; this.goal = tgt.center(new THREE.Vector3()); }
      else { this.mode = 'idle'; this.goal = new THREE.Vector3(rng.range(-3, 3), 0, rng.range(-2, 2)); }
      // dodge lit bombs nearby
      for (const b of g.items.list) {
        if (b.kind !== 'bomb' || b.heldBy === f) continue;
        const p = b.body.translation();
        const d = Math.hypot(p.x - me.x, p.z - me.z);
        if (d < 3.3 && b.fuse < 2.2) {
          this.mode = 'flee';
          // run away from the bomb, but never towards the void: try rotated escape directions, else head home
          const away = Math.atan2(me.x - p.x, me.z - p.z);
          this.goal = null;
          for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
            const gx = me.x + Math.sin(away + da) * 3.5, gz = me.z + Math.cos(away + da) * 3.5;
            if (g.arena.inside(gx, gz, 1.0)) { this.goal = new THREE.Vector3(gx, 0, gz); break; }
          }
          if (!this.goal) { const [hx, hz] = g.arena.homeFor(me.x, me.z); this.goal = new THREE.Vector3(hx, 0, hz); }
          break;
        }
      }
      // lob a bomb from mid range
      if (tgt && this.mode === 'hunt' && td > 3.5 && td < 8 && f.bombsOut < f.bombCap && !f.holding && rng.chance(0.25 + this.skill * 0.25)) { this.wantBomb = true; this.bombHold = 0.25 + rng.range(0, 0.4); }
    }
    // holding a bomb: aim at target then release
    if (f.holding?.ent?.kind === 'bomb') {
      this.bombHold -= dt;
      if (tgt) this.goal = tgt.center(new THREE.Vector3());
      o.bomb = this.bombHold > 0;
      this.wantBomb = false;
    } else o.bomb = !!this.wantBomb && !f.holding;
    // holding a fighter or crate: carry towards nearest edge and throw outward
    if (f.holding && f.holding.ent?.kind !== 'bomb') {
      this.holdT += dt;
      const [hx, hz] = g.arena.homeFor(me.x, me.z);
      const out = new THREE.Vector3(me.x - hx, 0, (me.z - hz) * 1.4).normalize();
      this.goal = me.clone().addScaledVector(out, 3);
      if (g.arena.edgeDistance(me.x, me.z) < 2.2 || this.holdT > 1.6) { o.grab = true; this.holdT = 0; }
    }
    // steering
    let dx = 0, dz = 0;
    if (this.goal) { dx = this.goal.x - me.x; dz = this.goal.z - me.z; }
    const d = Math.hypot(dx, dz);
    if (d > 0.01) { dx /= d; dz /= d; }
    let speed = this.mode === 'hunt' && d < 1.0 ? 0 : 1;
    if (f.holding?.ent?.kind === 'bomb') speed = 0.25;
    // edge avoidance: probe ahead; if off-island, steer back to the centre
    const lv = f.body.linvel(); const ahead = 1.6 + Math.hypot(lv.x, lv.z) * 0.25;
    if (!g.arena.inside(me.x + dx * ahead, me.z + dz * ahead, 0.4) && !(f.holding && f.holding.ent?.kind !== 'bomb')) {
      const [hx, hz] = g.arena.homeFor(me.x, me.z);
      const cx = hx - me.x, cz = hz - me.z, cl = Math.hypot(cx, cz) || 1;
      dx = dx * 0.2 + (cx / cl) * 0.8; dz = dz * 0.2 + (cz / cl) * 0.8;
    }
    o.mx = dx * speed; o.mz = dz * speed;
    if (tgt && this.mode === 'hunt') {
      const tc = tgt.center(_v);
      const dd = tc.distanceTo(me);
      const facing = Math.abs(angleDiff(f.yaw, Math.atan2(tc.x - me.x, tc.z - me.z)));
      if (dd < 1.45 && facing < 0.7 && rng.chance(0.3 + this.skill * 0.5)) {
        if (tgt.state === 'ko' && !f.holding && rng.chance(0.5)) o.grab = true; else o.punch = true;
        if (dd < 1.2) { o.mx *= 0.3; o.mz *= 0.3; }
      }
      if (dd < 3 && tc.y > me.y + 0.6 && rng.chance(0.05)) o.jump = true;
    }
    if (rng.chance(0.004 + this.skill * 0.004)) o.jump = true;
    return o;
  }
}
