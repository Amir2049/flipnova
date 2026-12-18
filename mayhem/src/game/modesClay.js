// Our own mini games (not from Ballistica): Paint the Clay and Clay Sumo. Render-free like modesObjective.js.
import { RulesBase } from './modesObjective.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Paint the Clay: every 1 m square of ground you stand on takes your colour; most squares after 60 s wins.
// Knocking people around is how you steal ground: their trail stops, yours keeps going.
export class PaintClay extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 60; this.cells = new Map(); }
  get powerups() { return true; }
  get respawnTime() { return 2.0; }
  setup(env) { super.setup(env); this.grid = env.paintGrid?.(1.0) || null; }
  step(dt, ctx) {
    this.clock += dt;
    for (const f of this.fighters) {
      if (!f.alive || f.state !== 'normal') continue;
      const c = f.center(); if (c.y > 2.2) continue;            // in the air paints nothing
      const k = Math.round(c.x) + ',' + Math.round(c.z), old = this.cells.get(k);
      if (old === f || !this.env.inside(Math.round(c.x), Math.round(c.z), 0)) continue;
      if (old) this.score.set(old, this.score.get(old) - 1);
      this.cells.set(k, f); this.score.set(f, this.score.get(f) + 1);
      this.grid?.paint(Math.round(c.x), Math.round(c.z), f.color.getHex ? f.color.getHex() : 0xffffff);
    }
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => this.score.get(f)) };
  }
  cardText(f) { return String(this.score.get(f)); }
  botGoal(f) {
    // walk to the nearest square that isn't yours
    const c = f.center(); let best = null, bd = 1e9;
    for (let i = 0; i < 24; i++) {
      const x = Math.round(c.x + (this.rng.next() - 0.5) * 10), z = Math.round(c.z + (this.rng.next() - 0.5) * 8);
      if (!this.env.inside(x, z, 1) || this.cells.get(x + ',' + z) === f) continue;
      const d = Math.hypot(x - c.x, z - c.z); if (d < bd && d > 0.6) { bd = d; best = { x, y: 0, z }; }
    }
    if (!f._paintT || this.clock > f._paintT || !f._paintTo) { f._paintTo = best; f._paintT = this.clock + 1.2; }
    return f._paintTo ? { to: f._paintTo, speed: 1 } : null;
  }
}

// Clay Sumo: a ring painted on the clay shrinks from 7 m to 1.6 m over 60 s; stay outside it for 1.5 s and the
// clay swallows you. Last one standing inside wins. Pushing, grabbing and throwing are the whole game.
export class ClaySumo extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.out = new Map(); this.r0 = 7; this.r1 = 1.6; this.shrink = 60; }
  get respawns() { return false; }
  get lives() { return 1; }
  get powerups() { return false; }
  mask(inp) { inp.bomb = false; return inp; }
  canRespawn() { return false; }
  get radius() { return this.r1 + (this.r0 - this.r1) * Math.max(0, 1 - this.clock / this.shrink); }
  setup(env) { super.setup(env); this.c = { x: 0, y: 0, z: 0 }; this.ring = env.region(this.c, this.r0, 0xffc22e); }
  step(dt, ctx) {
    this.clock += dt;
    const R = this.radius; this.ring.setRadius?.(R);
    for (const f of this.fighters) {
      if (!f.alive) continue;
      const t = flat(f.center(), this.c) > R ? (this.out.get(f) || 0) + dt : 0;
      this.out.set(f, t);
      if (t > 1.5) { this.events.push({ type: 'swallowed', f }); this.env.kill(f); }
    }
    const alive = this.fighters.filter((f) => f.alive || f.lives > 0);
    if (alive.length <= 1 && this.clock > 1) return { winner: alive[0] || null };
    if (ctx.timeUp) return { winner: this._best((f) => (f.alive ? 1 : 0)) };
  }
  cardText(f) { return f.alive ? (this.out.get(f) > 0 ? 'OUT!' : 'IN') : '✕'; }
  botGoal(f) { const c = f.center(); return flat(c, this.c) > this.radius * 0.7 ? { to: this.c, speed: 1 } : null; }
}
