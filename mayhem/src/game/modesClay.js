// Our own mini games (not from Ballistica): Paint the Clay and Clay Sumo. Render-free like modesObjective.js.
import { RulesBase } from './modesObjective.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Bot tuning per mini game. mizan/train_bots.mjs searches these in real headless matches (fitness = how long
// the bots survive) and the best set is written here. globalThis.__botTune overrides them while training.
export const BOT_TUNE = {
  rollingpin: { margin: 0.908, lead: 0.462, padRange: 6.387 },   // trained + validated on unseen seeds (out/train)
  matrush: { brawl: 2.5, roamR: 3, shove: 1.3, hold: 0.45 },
  meltdown: { edge: 1.037, near: 0.702, far: 0.714, punch: 2.212, reach: 9.167, wSafe: 1.405, wOwn: 1.17, wDist: 0.184, replan: 0.931 },   // trained + validated
};
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const tune = (k) => ({ ...BOT_TUNE[k], ...(globalThis.__botTune?.[k] || {}) });

// Paint the Clay: every 1 m square of ground you stand on takes your colour; most squares after 60 s wins.
// Knocking people around is how you steal ground: their trail stops, yours keeps going.
export class PaintClay extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 60; this.cells = new Map(); }
  get powerups() { return true; }
  get respawnTime() { return 2.0; }
  setup(env) { super.setup(env); this.grid = env.paintGrid?.(1.0) || null; }
  /** a splash of somebody's colour: bombs paint for whoever threw them, a knock-out paints for whoever did it */
  splash(f, x, z, r) {
    if (!f || !this.score.has(f)) return 0;
    let n = 0;
    for (let i = Math.ceil(x - r); i <= x + r; i++) for (let j = Math.ceil(z - r); j <= z + r; j++) {
      const k = i + ',' + j, old = this.cells.get(k); if (Math.hypot(i - x, j - z) > r || old === f || !this.env.inside(i, j, 0)) continue;
      if (old) this.score.set(old, this.score.get(old) - 1);
      this.cells.set(k, f); this.score.set(f, this.score.get(f) + 1); this.grid?.paint(i, j, f.color.getHex ? f.color.getHex() : 0xffffff); n++;
    }
    if (n) this.events.push({ type: 'splash', f, n });
    return n;
  }
  onExplode(pos, owner) { this.splash(owner, pos.x, pos.z, 2.3); }
  onDied(f, killer) { const p = f.lastPos; if (killer && killer !== f && p) this.splash(killer, p.x, p.z, 1.8); }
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
    if ((this.clock + (f.slot || 0) * 2.3) % 9 > 5.5) return null;      // time for a fight: bombs and knock-outs paint too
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
  /** everybody starts inside, facing the middle */
  spawnFor(f) { if (!this.inside) return null; const i = this.fighters.indexOf(f), a = Math.PI / 4 + i * Math.PI / 2; return { x: Math.cos(a) * 3.6, z: Math.sin(a) * 3.2 }; }
  get radius() { return this.r1 + (this.r0 - this.r1) * Math.max(0, 1 - this.clock / this.shrink); }
  setup(env) { super.setup(env); this.c = { x: 0, y: 0, z: 0 }; this.ring = env.region(this.c, this.r0, 0xffc22e); }
  step(dt, ctx) {
    this.clock += dt;
    const R = this.radius; this.ring.setRadius?.(R);
    for (const f of this.fighters) {
      if (!f.alive) continue;
      const t = flat(f.center(), this.c) > R ? (this.out.get(f) || 0) + dt : 0;
      if (t > 0 && !this.out.get(f) && this.clock > 0.5) this.events.push({ type: 'outside', f }); this.out.set(f, t);
      if (t > 1.5) { this.events.push({ type: 'swallowed', f }); this.env.kill(f); }
    }
    const alive = this.fighters.filter((f) => f.alive || f.lives > 0);
    if (alive.length <= 1 && this.clock > 1) return { winner: alive[0] || null };
    if (ctx.timeUp) return { winner: this._best((f) => (f.alive ? 1 : 0)) };
  }
  cardText(f) { return f.alive ? (this.out.get(f) > 0 ? 'OUT!' : 'IN') : '✕'; }
  botGoal(f) { const c = f.center(); return flat(c, this.c) > this.radius * 0.7 ? { to: this.c, speed: 1 } : null; }
}

// Hot Clay: one wrestler carries a glowing lump of hot clay with a hidden 7-13 s fuse. Touch someone to pass it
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
    this.fuse = (7 + this.rng.next() * 6) * (this.short ?? 1);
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
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 60; this.frozen = new Set(); this.safe = new Map(); this.it = null; }
  get powerups() { return false; }
  mask(inp) { inp.bomb = false; inp.punch = false; inp.grab = false; return inp; }
  setup(env) { super.setup(env); this.it = this.fighters[Math.floor(this.rng.next() * this.fighters.length)]; env.mark(this.it, true); this.events.push({ type: 'it', f: this.it }); }
  step(dt, ctx) {
    this.clock += dt;
    const it = this.it, ci = it.center();
    // he counts to three, then hunts: no faster than anyone at first, a quarter faster at the end
    it.effects?.add('it', { dur: 0.3, mods: { move: this.clock < 3 ? 0.25 : 0.98 + 0.27 * Math.min(1, this.clock / this.length) } });
    for (const f of this.fighters) {
      if (f === it || !f.alive) continue;
      const c = f.center();
      if (this.frozen.has(f) && f.buffs && f.buffs.frozen <= 0) this.frozen.delete(f);      // he fell and came back: thawed
      if (!this.frozen.has(f) && this.clock > (this.safe.get(f) || 0) && Math.hypot(c.x - ci.x, c.z - ci.z) < 1.05) { this.frozen.add(f); f.freeze(999); this.events.push({ type: 'frozen', f }); }
      else if (this.frozen.has(f)) {
        const friend = this.fighters.find((o) => o !== it && o !== f && o.alive && !this.frozen.has(o) && Math.hypot(o.center().x - c.x, o.center().z - c.z) < 1.0);
        if (friend) { this.frozen.delete(f); f.buffs.frozen = 0; this.safe.set(f, this.clock + 1.5); this.score.set(friend, this.score.get(friend) + 1); this.events.push({ type: 'thaw', f, by: friend }); }
      }
      if (!f.alive) this.frozen.delete(f);
    }
    const runners = this.fighters.filter((f) => f !== it);
    if (runners.length && runners.every((f) => this.frozen.has(f) && f.alive)) return { winner: it };
    if (this.clock >= this.length || ctx.timeUp) { for (const f of this.frozen) f.buffs.frozen = 0; return { winner: this._best((f) => (f === it ? -1 : this.score.get(f) + (this.frozen.has(f) ? 0 : 0.5))) }; }
  }
  cardText(f) { return f === this.it ? 'IT' : this.frozen.has(f) ? '❄️' : String(this.score.get(f)); }
  botGoal(f) {
    if (f === this.it) { let best = null, bd = 1e9; const c = f.center(); for (const o of this.fighters) { if (o === f || this.frozen.has(o) || !o.alive) continue; const d = Math.hypot(o.center().x - c.x, o.center().z - c.z); if (d < bd) { bd = d; best = o; } } return best ? { to: best.center(), speed: 1 } : null; }
    const c0 = f.center(), ice = [...this.frozen].sort((a, b) => Math.hypot(a.center().x - c0.x, a.center().z - c0.z) - Math.hypot(b.center().x - c0.x, b.center().z - c0.z))[0];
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
    if (!this.gold && this.length - this.clock <= (this.goldAt ?? GEM.gold)) { this.gold = true; this.events.push({ type: 'goldrush' }); }
    if (this.t <= 0 && this.gems.length < GEM.max) {
      this.t = GEM.every * (this.gold ? 0.5 : this.mini && this.clock < 1.5 ? 0.25 : 1);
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

// Meltdown: the clay floor is hot. Every tile you stand on cracks (0.55 s) and then melts into lava (1.4 s), and it
// stays lava. Bombs crack every tile they hit. Touch lava and you're out; last one standing wins.
// Running leaves a trail of lava behind you, so the island shrinks wherever the fight goes.
export const MELT = { crack: 1.0, melt: 2.6, cell: 1.0, late: 35, grace: 3, linger: 0.22, burn: 0.35 };
export class Meltdown extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 120; this.cells = new Map(); this.lateT = 0; }
  get respawns() { return false; }
  get lives() { return 1; }
  canRespawn() { return false; }
  setup(env) { super.setup(env); this.grid = env.tileGrid?.(MELT.cell) || null; }
  _key(x, z) { return Math.round(x / MELT.cell) + ',' + Math.round(z / MELT.cell); }
  _cell(x, z) { const k = this._key(x, z); let c = this.cells.get(k); if (!c) { c = { x: Math.round(x / MELT.cell) * MELT.cell, z: Math.round(z / MELT.cell) * MELT.cell, t: -1, state: 0 }; this.cells.set(k, c); } return c; }
  _heat(c, t0 = 0) { if (c.t < 0) c.t = t0; }
  onExplode(pos) {
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const x = pos.x + dx * MELT.cell, z = pos.z + dz * MELT.cell;
      if (Math.hypot(dx, dz) * MELT.cell <= 1.7 && this.env.inside(x, z, 0)) this._heat(this._cell(x, z), MELT.crack);
    }
  }
  step(dt, ctx) {
    this.clock += dt;
    if (this.clock < MELT.grace) return;   // a moment to read the floor before it heats up
    if (!this.hot) { this.hot = true; this.events.push({ type: 'heat' }); }
    for (const f of this.fighters) {
      if (!f.alive || f.state === 'dead') continue;
      const c = f.center(); if (c.y > 1.5 || !this.env.inside(c.x, c.z, 0)) { f._burn = 0; continue; }   // in the air (or off the edge): no heat
      const cell = this._cell(c.x, c.z);
      if (cell.state === 2 && f.state === 'normal' && c.y < 1.0) {   // lava: a moment of sizzle to hop off, then you're out
        f._burn = (f._burn || 0) + dt; this.events.push({ type: 'sizzle', f, x: c.x, z: c.z });
        if (f._burn >= MELT.burn) { f._burn = 0; this.events.push({ type: 'melt', f, x: c.x, z: c.z }); this.env.kill(f); }
        continue;
      }
      f._burn = 0;
      if (f._cellK !== cell) { f._cellK = cell; f._linger = 0; }
      f._linger += dt;
      if (f._linger >= MELT.linger) this._heat(cell);   // the clay cracks under whoever lingers on it
    }
    if (this.clock > MELT.late) {   // the heat rises: the rim starts to crack too, so rounds end
      this.lateT -= dt;
      if (this.lateT <= 0) {
        this.lateT = Math.max(0.15, 0.6 - (this.clock - MELT.late) * 0.01);
        for (let i = 0; i < 20; i++) { const e = this.env.extent?.(); if (!e) break; const x = e.x0 + this.rng.next() * (e.x1 - e.x0), z = e.z0 + this.rng.next() * (e.z1 - e.z0); if (this.env.inside(x, z, 0) && !this.env.inside(x, z, 1.2 + (this.clock - MELT.late) * 0.05)) { this._heat(this._cell(x, z)); break; } }
      }
    }
    for (const c of this.cells.values()) {
      if (c.t < 0 || c.state === 2) continue;
      c.t += dt;
      if (c.state === 0 && c.t >= MELT.crack) { c.state = 1; this.grid?.set(c.x, c.z, 1); }
      else if (c.state === 1 && c.t >= MELT.melt) { c.state = 2; this.grid?.set(c.x, c.z, 2); }
    }
    this.grid?.glow(this.clock);
    const alive = this.fighters.filter((f) => f.alive);
    if (alive.length <= 1 && this.clock > 1) return { winner: alive[0] || null };
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => (f.alive ? 1 : 0)) };
  }
  cardText(f) { return f.alive ? '' : '✕'; }
  // Planner (Tron-style): BFS over the tile grid. safe = steps to the nearest hot/rim tile (distance transform),
  // mine/theirs = my BFS steps vs the closest rival's (Voronoi territory). Pick the reachable tile with the best
  // trained score and walk the BFS path toward it, so the route never crosses lava.
  _plan(f, T) {
    const e = this.env.extent?.(); if (!e) return null;
    const C = MELT.cell, i0 = Math.ceil(e.x0 / C), j0 = Math.ceil(e.z0 / C), W = Math.floor(e.x1 / C) - i0 + 1, H = Math.floor(e.z1 / C) - j0 + 1, N = W * H;
    if (W <= 0 || H <= 0) return null;
    const cool = new Uint8Array(N);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + i0) * C, z = (j + j0) * C, cell = this.cells.get(this._key(x, z));
      cool[j * W + i] = this.env.inside(x, z, T.edge) && (!cell || cell.t < 0) ? 1 : 0;
    }
    const idx = (p) => { const i = Math.round(p.x / C) - i0, j = Math.round(p.z / C) - j0; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
    const bfs = (starts, through) => {   // through(k): may we step onto tile k
      const d = new Int16Array(N).fill(-1), par = new Int32Array(N).fill(-1), q = [];
      for (const k of starts) if (k >= 0 && d[k] < 0) { d[k] = 0; q.push(k); }
      for (let h = 0; h < q.length; h++) {
        const k = q[h], i = k % W, j = (k / W) | 0;
        for (const [di, dj] of DIRS) {
          const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
          const n = jj * W + ii; if (d[n] >= 0 || !through(n)) continue;
          d[n] = d[k] + 1; par[n] = k; q.push(n);
        }
      }
      return { d, par };
    };
    const hot = []; for (let k = 0; k < N; k++) if (!cool[k]) hot.push(k);
    const safe = bfs(hot, () => true).d;
    const me = idx(f.center()); if (me < 0) return null;
    const mine = bfs([me], (n) => cool[n]);
    const theirs = bfs(this.fighters.filter((o) => o !== f && o.alive).map((o) => idx(o.center())), (n) => cool[n]).d;
    let best = -1, bs = -1e9;
    for (let k = 0; k < N; k++) {
      const dm = mine.d[k]; if (dm < 1 || dm > T.reach || !cool[k]) continue;
      const i = k % W, j = (k / W) | 0, rim = Math.min(i, j, W - 1 - i, H - 1 - j) + 1;   // the grid's edge counts as hot too
      const sf = Math.min(safe[k] < 0 ? 9 : safe[k], rim, 5);
      const own = theirs[k] < 0 || dm < theirs[k] ? 1 : 0;
      const sc = T.wSafe * sf + T.wOwn * own - T.wDist * dm;
      if (sc > bs) { bs = sc; best = k; }
    }
    if (best < 0) return null;
    const path = []; for (let k = best; k >= 0 && k !== me; k = mine.par[k]) path.push(k);
    const step = path[Math.max(0, path.length - 2)];   // two tiles along the path: smooth, and never cuts a corner over lava
    const at = (k) => ({ x: (k % W + i0) * C, y: 0, z: (((k / W) | 0) + j0) * C });
    return { to: at(step), far: mine.d[best] };
  }
  botGoal(f) {
    // always on the move to cool ground (planner above); shove a rival only when they stand right next to me on safe clay
    const T = tune('meltdown'), c = f.center(), cool = (x, z) => { const cell = this.cells.get(this._key(x, z)); return this.env.inside(x, z, T.edge) && (!cell || cell.t < 0); };
    const foe = this._nearestEnemy(f);
    if (foe) { const p = foe.center(); if (Math.hypot(p.x - c.x, p.z - c.z) < T.punch && cool(p.x, p.z)) return { to: { x: p.x, y: 0, z: p.z }, speed: 1, punch: true }; }
    if (!f._melt || this.clock > f._meltT || !cool(f._melt.to.x, f._melt.to.z) || Math.hypot(f._melt.to.x - c.x, f._melt.to.z - c.z) < 0.45) {
      f._melt = this._plan(f, T); f._meltT = this.clock + T.replan;
    }
    if (!f._melt) return null;
    return { to: f._melt.to, speed: f._melt.far <= 2 ? T.near : T.far };   // ease in: full sprints overshoot the rim
  }
}

// Rolling Pin: two launch pads sit at the ends of the island. Stand on one and a giant clay rolling pin rolls out
// across the island; anyone it catches on the ground is flattened into a pancake (the launcher is safe from their
// own pin). Jump it, or knock the baker off the pad. 3 lives; last one with lives wins. Nobody launching for
// 7 s rolls a pin on its own, with a warning.
export const PIN = { r: 0.42, feet: 0.65, clear: 0.24, cd: 2.6, idle: 7 };
export class RollingPin extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 90; this.pins = []; this.idle = 0; this.cd = [0, 0]; this.warn = false; }
  get respawnTime() { return 1.5; }
  get lives() { return 3; }
  setup(env) {
    super.setup(env);
    const e = env.extent ? env.extent() : { x0: -10, x1: 10, z0: -6, z1: 6 }; this.e = e;
    const cz = (e.z0 + e.z1) / 2;
    this.pads = [{ x: e.x0 + 1.6, z: cz, dir: 1 }, { x: e.x1 - 1.6, z: cz, dir: -1 }];
    for (const p of this.pads) p.ring = env.region?.({ x: p.x, y: 0, z: p.z }, 0.9, 0xffc43a);
    this.len = e.z1 - e.z0 + 1.5;
  }
  _launch(k, owner) {
    const p = this.pads[k]; this.cd[k] = PIN.cd; this.idle = 0; this.warn = false;
    const vis = this.env.rollingPin?.(this.len, PIN.r) || null;
    this.pins.push({ x: p.x - p.dir * 1.2, dir: p.dir, owner, vis, hit: new Set(), speed: Math.min(8, 4 + this.clock * 0.05) });
    this.events.push({ type: 'pin', f: owner });
  }
  step(dt, ctx) {
    this.clock += dt; this.idle += dt; this.cd = this.cd.map((c) => c - dt);
    this.pads.forEach((p, k) => {
      p.ring?.setColor(this.cd[k] > 0 ? 0x8a6a3a : 0xffc43a);
      if (this.cd[k] > 0 || this.pins.length >= 2) return;
      const on = this.fighters.find((f) => f.alive && f.state === 'normal' && Math.hypot(f.center().x - p.x, f.center().z - p.z) < 0.9);
      if (on) this._launch(k, on);
    });
    if (this.idle > PIN.idle - 1.2 && !this.warn) { this.warn = true; this.events.push({ type: 'pinwarn' }); }
    if (this.idle > PIN.idle && this.pins.length < 2) this._launch(this.rng.next() < 0.5 ? 0 : 1, null);
    for (const pin of [...this.pins]) {
      pin.x += pin.dir * pin.speed * dt;
      const cz = (this.e.z0 + this.e.z1) / 2;
      pin.vis?.place(pin.x, PIN.r, cz, Math.PI / 2, -pin.x / PIN.r);
      if (this.rng.next() < dt * 20) pin.vis?.dust(pin.x - pin.dir * 0.3, cz + (this.rng.next() - 0.5) * this.len);
      for (const f of this.fighters) {
        if (f === pin.owner || !f.alive || f.state === 'dead' || pin.hit.has(f)) continue;
        const c = f.center();
        if (Math.abs(c.x - pin.x) < PIN.r + 0.3 && c.y - PIN.feet < PIN.clear && Math.abs(c.z - cz) < this.len / 2) {
          pin.hit.add(f); this.env.flatten?.(f); if (pin.owner) this.score.set(pin.owner, this.score.get(pin.owner) + 1);
          this.events.push({ type: 'flat', f, by: pin.owner });
        }
      }
      if ((pin.dir > 0 && pin.x > this.e.x1 + 2) || (pin.dir < 0 && pin.x < this.e.x0 - 2)) { pin.vis?.show(false); this.pins.splice(this.pins.indexOf(pin), 1); }
    }
    const left = this.fighters.filter((f) => f.alive || f.lives > 0);
    if (left.length <= 1 && this.clock > 1) return { winner: left[0] || null };
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => (f.lives + (f.alive ? 1 : 0)) * 100 + this.score.get(f)) };
  }
  cardText(f) { return '🥞 ' + this.score.get(f); }
  botGoal(f) {
    const c = f.center();
    for (const pin of this.pins) {   // a pin coming my way: hop it at the last moment
      if (pin.owner === f) continue;
      const d = (c.x - pin.x) * pin.dir;
      const T = tune('rollingpin');
      if (d > 0 && d < T.margin + pin.speed * T.lead) return { to: { x: c.x, y: 0, z: c.z }, speed: 0, jump: true };
    }
    const k = this.pads.findIndex((p, i) => this.cd[i] <= 0 && Math.hypot(p.x - c.x, p.z - c.z) < tune('rollingpin').padRange);
    if (k >= 0 && !this.pins.length) return { to: { x: this.pads[k].x, y: 0, z: this.pads[k].z }, speed: 1 };
    return null;
  }
}

// ------------------------------------------------------------------------------------------------ Mat Rush
// Clay mats rise out of the floor: one fewer than the players still in. Stand on one when the stamp falls, or get
// flattened. A mat belongs to whoever stands on it first; punch or throw them off and it's free again. Between
// rushes everyone roams and brawls. Falls just respawn: only the stamp knocks you out.
export const MATS = { roam: [3.5, 6], rush: 4.0, r: 0.85, keep: 0.35, gap: 2.6, margin: 1.6, spread: 6.5 };
export class MatRush extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 150; this.mats = []; this.cycle = 0; this.phase = 'roam'; this.t = 0; }
  get respawnTime() { return 1.0; }
  get lives() { return 9; }
  canRespawn(f) { return !this.out.has(f); }
  setup(env) { super.setup(env); this.out = new Set(); this._roam(); }
  _in() { return this.fighters.filter((f) => !this.out.has(f)); }
  _roam() { this.phase = 'roam'; this.t = MATS.roam[0] + this.rng.next() * (MATS.roam[1] - MATS.roam[0]); }
  _ring() {
    const n = this._in().length - 1, e = this.env.extent?.() || { x0: -8, x1: 8, z0: -6, z1: 6 }; this.mats = [];
    for (let i = 0; i < 400 && this.mats.length < n; i++) {
      const x = e.x0 + this.rng.next() * (e.x1 - e.x0), z = e.z0 + this.rng.next() * (e.z1 - e.z0);
      const mid = this.env.center?.() || { x: 0, z: 0 }, beds = this.env.layout?.clayBeds || [];
      if (beds.some((b) => Math.hypot(b.pos[0] - x, b.pos[2] - z) < (b.r || 1) + MATS.r + 0.4)) continue;   // never on a clay bed: they look alike
      if (!this.env.inside(x, z, MATS.margin) || Math.hypot(x - mid.x, z - mid.z) > MATS.spread || this.mats.some((m) => Math.hypot(m.x - x, m.z - z) < MATS.gap)) continue;
      this.mats.push({ x, z, owner: null, vis: this.env.mat?.(x, z, MATS.r) || null });
    }
    this.phase = 'rush'; this.t = MATS.rush; this.events.push({ type: 'bell', n: this.mats.length });
  }
  _on(f, m, slack = 0) { const c = f.center(); return f.alive && f.state !== 'dead' && c.y < 1.6 && Math.hypot(c.x - m.x, c.z - m.z) < MATS.r + slack; }
  step(dt, ctx) {
    this.clock += dt; this.t -= dt;
    if (this.phase === 'roam' && this.t <= 0) this._ring();
    else if (this.phase === 'rush') {
      for (const m of this.mats) {
        if (m.owner && !this._on(m.owner, m, MATS.keep)) {   // a little slack: your own punch lunge doesn't bump you
          this.events.push({ type: 'bumped', f: m.owner }); m.owner = null; }
        if (!m.owner) {
          const f = this._in().find((o) => this._on(o, m) && !this.mats.some((k) => k.owner === o));
          if (f) { m.owner = f; this.events.push({ type: 'claim', f }); }
        }
        m.vis?.set(m.owner ? m.owner.color : null, Math.max(0, this.t / MATS.rush));
      }
      if (this.t <= 0) {
        const safe = new Set(this.mats.map((m) => m.owner).filter(Boolean));
        if (!safe.size) this.events.push({ type: 'miss' });   // nobody on a mat: the stamp misses, go again
        else for (const f of this._in()) {
          if (safe.has(f)) { this.score.set(f, this.score.get(f) + 1); continue; }
          this.out.add(f); this.env.stamp?.(f); this.events.push({ type: 'stamped', f });
        }
        for (const m of this.mats) m.vis?.sink();
        this.mats = []; this.cycle++; this._roam();
      }
    }
    const left = this._in();
    if (left.length <= 1 && this.clock > 1) return { winner: left[0] || null };
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => (this.out.has(f) ? 0 : 100) + this.score.get(f)) };
  }
  botGoal(f) {
    const T = tune('matrush'), c = f.center(), foe = this._nearestEnemy(f);
    const near = (p) => Math.hypot(p.x - c.x, p.z - c.z);
    if (this.phase === 'roam') {   // brawl near the middle: the middle is closest to wherever the mats rise
      const mid = this.env.center?.() || { x: 0, y: 0, z: 0 };
      if (foe && near(foe.center()) < T.brawl && Math.hypot(foe.center().x - mid.x, foe.center().z - mid.z) < T.roamR + 1) return { to: foe.center(), speed: 0.8, punch: true };
      if (near(mid) > T.roamR) return { to: { x: mid.x, y: 0, z: mid.z }, speed: 0.7 };
      return null;
    }
    const mine = this.mats.find((m) => m.owner === f);
    if (mine) {   // hold the mat: stay centred, shove anyone who comes close
      if (foe && near(foe.center()) < T.shove) return { to: { x: mine.x, y: 0, z: mine.z }, speed: T.hold, punch: true };
      return near(mine) > 0.3 ? { to: { x: mine.x, y: 0, z: mine.z }, speed: T.hold } : null;
    }
    // free mats are shared out greedily (closest fighter-mat pair first), so bots don't all pile onto one mat;
    // whoever gets none goes to knock an owner off the nearest taken mat
    if (this._asT !== this.clock) {
      this._asT = this.clock; this.assign = new Map();
      const free = this.mats.filter((m) => !m.owner), pairs = [];
      for (const o of this._in()) if (o.alive && !this.mats.some((m) => m.owner === o)) for (const m of free) pairs.push([Math.hypot(o.center().x - m.x, o.center().z - m.z), o, m]);
      pairs.sort((x, y) => x[0] - y[0]); const used = new Set();
      for (const [, o, m] of pairs) if (!this.assign.has(o) && !used.has(m)) { this.assign.set(o, m); used.add(m); }
    }
    let best = this.assign.get(f);
    if (!best) { let bd = 1e9; for (const m of this.mats) if (m.owner && near(m) < bd) { bd = near(m); best = m; } }
    if (!best) return null;
    return { to: { x: best.x, y: 0, z: best.z }, speed: 1, punch: !!best.owner && near(best) < T.shove + 0.4 };
  }
  cardText(f) { return this.out.has(f) ? '✕' : this.score.get(f) ? '★'.repeat(this.score.get(f)) : ''; }
}
