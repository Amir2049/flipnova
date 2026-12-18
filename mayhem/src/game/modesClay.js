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

// Hot Clay: one wrestler carries a glowing lump of hot clay with a hidden 10-18 s fuse. Touch someone to pass it
// (they can't pass it straight back for 1 s). When the fuse runs out, whoever holds it is blown off. Last one left wins.
export class HotClay extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.hot = null; this.fuse = 0; this.lock = 0; this.prev = null; }
  get respawns() { return false; }
  get lives() { return 1; }
  get powerups() { return false; }
  mask(inp) { inp.bomb = false; return inp; }
  canRespawn() { return false; }
  _pick() {
    const alive = this.fighters.filter((f) => f.alive);
    this.hot = alive[Math.floor(this.rng.next() * alive.length)] || null; this.prev = null;
    this.fuse = 10 + this.rng.next() * 8;
    if (this.hot) { this.env.mark(this.hot, true); this.events.push({ type: 'hot', f: this.hot }); }
  }
  step(dt) {
    this.clock += dt;
    if (!this.hot && this.clock > 1.5) this._pick();
    const h = this.hot;
    if (h) {
      if (!h.alive) { this.env.mark(h, false); this.hot = null; this.clock = 0.5; }
      else {
        this.fuse -= dt; this.lock -= dt;
        if (this.fuse <= 0) { this.env.mark(h, false); this.events.push({ type: 'boom', f: h }); this.env.blast(h); this.hot = null; this.clock = 0; }
        else if (this.lock <= 0) {
          const c = h.center();
          const t = this.fighters.find((o) => o !== h && o !== this.prev && o.alive && o.state !== 'dead' && Math.hypot(o.center().x - c.x, o.center().z - c.z) < 1.0);
          if (t) { this.env.mark(h, false); this.prev = h; this.hot = t; this.lock = 1.0; this.env.mark(t, true); this.events.push({ type: 'pass', f: t }); }
        }
      }
    }
    const alive = this.fighters.filter((f) => f.alive);
    if (alive.length <= 1 && this.clock > 1) return { winner: alive[0] || null };
  }
  cardText(f) { return f === this.hot ? '🔥' : f.alive ? '' : '✕'; }
  botGoal(f) {
    if (!this.hot) return null;
    if (f === this.hot) { const t = this._nearestEnemy(f); return t ? { to: t.center(), speed: 1 } : null; }   // pass it on: walk into them, no punches
    return { flee: true, from: this.hot };
  }
}

// Freeze Tag: one wrestler is IT. IT's touch freezes you solid; a friend's touch thaws you. IT wins by freezing
// everyone; everyone else wins by lasting 60 s (the runner with the most thaws takes the star).
export class FreezeTag extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 60; this.frozen = new Set(); this.it = null; }
  get powerups() { return false; }
  mask(inp) { inp.bomb = false; inp.punch = false; inp.grab = false; return inp; }
  setup(env) { super.setup(env); this.it = this.fighters[Math.floor(this.rng.next() * this.fighters.length)]; env.mark(this.it, true); this.events.push({ type: 'it', f: this.it }); }
  step(dt, ctx) {
    this.clock += dt;
    const it = this.it, ci = it.center();
    for (const f of this.fighters) {
      if (f === it || !f.alive) continue;
      const c = f.center();
      if (!this.frozen.has(f) && Math.hypot(c.x - ci.x, c.z - ci.z) < 1.0) { this.frozen.add(f); f.freeze(999); this.events.push({ type: 'frozen', f }); }
      else if (this.frozen.has(f)) {
        const friend = this.fighters.find((o) => o !== it && o !== f && o.alive && !this.frozen.has(o) && Math.hypot(o.center().x - c.x, o.center().z - c.z) < 1.0);
        if (friend) { this.frozen.delete(f); f.buffs.frozen = 0; this.score.set(friend, this.score.get(friend) + 1); this.events.push({ type: 'thaw', f, by: friend }); }
      }
      if (!f.alive) this.frozen.delete(f);
    }
    const runners = this.fighters.filter((f) => f !== it);
    if (runners.length && runners.every((f) => this.frozen.has(f) || !f.alive)) return { winner: it };
    if (this.clock >= this.length || ctx.timeUp) { for (const f of this.frozen) f.buffs.frozen = 0; return { winner: this._best((f) => (f === it ? -1 : this.score.get(f) + (this.frozen.has(f) ? 0 : 0.5))) }; }
  }
  cardText(f) { return f === this.it ? 'IT' : this.frozen.has(f) ? '❄' : String(this.score.get(f)); }
  botGoal(f) {
    if (f === this.it) { let best = null, bd = 1e9; const c = f.center(); for (const o of this.fighters) { if (o === f || this.frozen.has(o) || !o.alive) continue; const d = Math.hypot(o.center().x - c.x, o.center().z - c.z); if (d < bd) { bd = d; best = o; } } return best ? { to: best.center(), speed: 1 } : null; }
    const ice = [...this.frozen][0];
    const d = Math.hypot(f.center().x - this.it.center().x, f.center().z - this.it.center().z);
    if (ice && d > 4) return { to: ice.center(), speed: 1 };
    return { flee: true, from: this.it };
  }
}
