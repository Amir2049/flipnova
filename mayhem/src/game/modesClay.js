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

// Balloon Brawl: three clay balloons on your back. Any hit from a rival (punch, throw, blast) pops one, and so does
// falling off. Out of balloons, out of the round. Last one flying wins; at 75 s the most balloons wins (ties: most pops).
// Comeback: whoever has the fewest balloons is a little faster (UNDERDOG).
export class BalloonBrawl extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 75; this.n = new Map(fighters.map((f) => [f, 3])); this.cd = new Map(); }
  get respawnTime() { return 1.2; }
  get lives() { return 9; }
  setup(env) { super.setup(env); for (const f of this.fighters) env.balloons?.(f, 3); }
  _pop(f, by) {
    const n = this.n.get(f); if (!n) return;
    this.n.set(f, n - 1); this.cd.set(f, this.clock + 0.8); this.env.popBalloon?.(f);
    if (by && by !== f) this.score.set(by, this.score.get(by) + 1);
    this.events.push({ type: n - 1 ? 'pop' : 'popout', f, by });
    if (n - 1 === 0 && f.alive) f.eliminate('ko');
  }
  onHit(f, attacker, dmg, cause) {
    if (dmg <= 0 || (this.cd.get(f) ?? -1) > this.clock) return;
    if ((attacker && attacker !== f) || cause === 'blast') this._pop(f, attacker !== f ? attacker : null);
  }
  onDied(f) { if (this.n.get(f) > 0 && (this.cd.get(f) ?? -1) <= this.clock) this._pop(f, f.lastHitBy && this.clock - (f.lastHitT ?? -9) < 3 ? f.lastHitBy : null); }
  canRespawn(f) { return this.n.get(f) > 0; }
  step(dt, ctx) {
    this.clock += dt;
    const live = this.fighters.filter((f) => this.n.get(f) > 0);
    const lo = Math.min(...live.map((f) => this.n.get(f)));
    if (live.length > 1 && live.some((f) => this.n.get(f) > lo)) for (const f of live) if (this.n.get(f) === lo && f.alive) f.effects?.add('underdog', { dur: 0.3, mods: { move: 1.15 } });
    if (live.length <= 1 && this.clock > 1) return { winner: live[0] || null };
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => this.n.get(f) * 100 + this.score.get(f)) };
  }
  cardText(f) { return '🎈'.repeat(this.n.get(f)) || '✕'; }
}

// Gem Rush: a clay geyser in the middle spits glowing gems that arc, bounce and settle. Walk over one to take it.
// Get hit and half your gems burst out of you for anyone to grab (so the leader is everyone's target);
// fall off and they are lost. Last 15 s: GOLD RUSH, gold gems worth 2 and twice as many. Most gems at 60 s wins.
export const GEM = { every: 0.5, gold: 15, g: 22, max: 60, take: 0.95 };
export class GemRush extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 60; this.gems = []; this.t = 0; this.id = 0; this.cd = new Map(); this.gold = false; }
  get respawnTime() { return 1.5; }
  get lives() { return 9; }
  setup(env) { super.setup(env); this.c = env.center ? env.center() : { x: 0, y: 0, z: 0 }; }
  _gem(x, y, z, vx, vy, vz, val) { this.gems.push({ id: this.id++, x, y, z, vx, vy, vz, val, age: 0, rest: false, color: val > 1 ? 0xffc43a : [0x4ad0ff, 0xff5a8a, 0x7ee07a, 0xc46aff][this.id % 4] }); }
  _spill(f, n) {
    const c = f.center(), k = Math.min(n, 10), each = Math.max(1, Math.round(n / k));
    for (let i = 0; i < k; i++) { const a = this.rng.next() * Math.PI * 2, s = 2 + this.rng.next() * 3; this._gem(c.x, c.y + 0.6, c.z, Math.sin(a) * s, 7 + this.rng.next() * 3, Math.cos(a) * s, each); }
  }
  onHit(f, attacker, dmg) {
    if (dmg <= 0 || !attacker || attacker === f || (this.cd.get(f) ?? -1) > this.clock) return;
    const have = this.score.get(f), lose = Math.floor(have / 2); if (!lose) return;
    this.score.set(f, have - lose); this.cd.set(f, this.clock + 1.0); this._spill(f, lose);
    this.events.push({ type: 'spill', f, n: lose });
  }
  onDied(f) { const have = this.score.get(f); if (have > 1) { this.score.set(f, Math.ceil(have / 2)); this.events.push({ type: 'lost', f, n: Math.floor(have / 2) }); } }
  step(dt, ctx) {
    this.clock += dt; this.t -= dt;
    if (!this.gold && this.length - this.clock <= GEM.gold) { this.gold = true; this.events.push({ type: 'goldrush' }); }
    if (this.t <= 0 && this.gems.length < GEM.max) {
      this.t = GEM.every * (this.gold ? 0.5 : 1);
      const a = this.rng.next() * Math.PI * 2, s = 1.5 + this.rng.next() * 4.5;
      this._gem(this.c.x, 0.6, this.c.z, Math.sin(a) * s, 9 + this.rng.next() * 4, Math.cos(a) * s, this.gold ? 2 : 1);
      this.events.push({ type: 'spurt' });
    }
    for (const g of [...this.gems]) {
      g.age += dt;
      if (!g.rest) {
        g.vy -= GEM.g * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
        const ground = this.env.inside(g.x, g.z, 0);
        if (ground && g.y <= 0 && g.vy < 0) {
          g.y = 0; g.vy = -g.vy * 0.45; g.vx *= 0.6; g.vz *= 0.6;
          if (g.vy < 1.2) { g.rest = true; g.vy = 0; }
        }
        if (g.y < -12) { this.gems.splice(this.gems.indexOf(g), 1); continue; }
      }
      if (g.age < 0.35 || g.y > 1.6) continue;
      for (const f of this.fighters) {
        if (!f.alive || f.state === 'dead') continue;
        const c = f.center();
        if (Math.hypot(c.x - g.x, c.z - g.z) < GEM.take) { this.score.set(f, this.score.get(f) + g.val); this.env.gemCollect?.(g, f); this.gems.splice(this.gems.indexOf(g), 1); break; }
      }
    }
    this.env.gems?.(this.gems);
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => this.score.get(f)) };
  }
  cardText(f) { return '◆ ' + this.score.get(f); }
  botGoal(f) {
    const c = f.center(); let best = null, bd = 9;
    for (const g of this.gems) { if (g.y > 2.5 || !this.env.inside(g.x, g.z, 0.6)) continue; const d = Math.hypot(g.x - c.x, g.z - c.z); if (d < bd) { bd = d; best = g; } }
    const lead = this._best((o) => this.score.get(o));
    if (lead && lead !== f && this.score.get(lead) >= 6 && (!best || bd > 4)) return null;   // nothing close: go knock gems out of the leader
    return best ? { to: { x: best.x, y: 0, z: best.z }, speed: 1 } : null;
  }
}
