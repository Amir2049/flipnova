// Objective modes ported from Ballistica's bascenev1lib/game/*.py (MIT; licence in third_party/BALLISTICA_LICENSE.txt):
// keepaway.py, chosenone.py, capturetheflag.py, assault.py, conquest.py, hockey.py, football.py,
// easteregghunt.py, race.py, targetpractice.py. Numbers are the originals' defaults unless a comment says otherwise.
//
// Render-free: the rules read fighters (.alive .state .team .center()) and talk to the world through `env`
// (modeWorld.js in the game, a fake in tests/modesObjective.test.mjs). Entities from env have
// pos() -> {x,y,z}, heldBy, idleT (seconds lying free), home, reset(), remove(), setColor().
import { rnd } from '../core/rng.js';
import { MODES } from './modeCatalog.js';

export const TEAM_COLORS = [0x3d8bff, 0xff4a3d];   // blue, red
export const TEAM_NAMES = ['BLUE', 'RED'];

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const P = (arr) => ({ x: arr[0], y: arr[1] ?? 0, z: arr[2] ?? arr[1] });
const ok = (f) => f.alive && f.state === 'normal';
/** standing within r of a point (a ground disc; up to h above it) */
export function touching(f, p, r, h = 2.2) { if (!ok(f)) return false; const c = f.center(); return flat(c, p) < r && c.y > p.y - 0.6 && c.y < p.y + h; }
const inRect = (p, R) => p.x >= R.x[0] && p.x <= R.x[1] && p.z >= R.z[0] && p.z <= R.z[1];

export class RulesBase {
  constructor(key, fighters, rng) {
    this.key = key; this.fighters = fighters; this.rng = rng || { next: rnd };
    this.kind = MODES[key]?.kind || 'ffa';
    this.teams = this.kind === 'team'; this.coop = this.kind === 'coop';
    this.score = new Map(fighters.map((f) => [f, 0]));
    this.teamScore = [0, 0];
    this.events = []; this.clock = 0;
  }
  get respawns() { return true; }
  get respawnTime() { return 3.0; }       // _gameactivity.respawn_player: 3 s for a team of one (+ more for bigger teams)
  get lives() { return 99; }
  get powerups() { return true; }
  mask(inp) { return inp; }
  onDied() {}
  setup(env) { this.env = env; this.L = env.layout.points || {}; }
  canRespawn() { return true; }
  spawnFor(f) {
    const ts = this.L.teamSpawns;
    if (this.teams && ts) { const s = ts[f.team % 2]; return P(s[Math.floor(this.rng.next() * s.length)]); }
    return null;
  }
  botGoal() { return null; }
  cardText(f) { return this.teams ? `${this.teamScore[f.team]}/${this.toWin}` : ''; }
  drain() { const e = this.events; this.events = []; return e; }
  _best(val) {
    const s = [...this.fighters].sort((a, b) => val(b) - val(a));
    if (!s.length) return null;
    if (s.length > 1 && val(s[0]) === val(s[1])) { const v = val(s[0]), L = s.filter((f) => val(f) === v); this.tied = L.length < s.length ? L : null; return null; }      // (mini games: a star for each of them)
    return s[0];
  }
  _teamWin(t) { return { team: t, winner: this.fighters.find((f) => f.team === t) || null }; }
  _teamBest() { return this.teamScore[0] === this.teamScore[1] ? { winner: null } : this._teamWin(this.teamScore[0] > this.teamScore[1] ? 0 : 1); }
  _addTeam(t, n, ev) {
    this.teamScore[t] += n;
    for (const f of this.fighters) if (f.team === t) this.score.set(f, this.teamScore[t]);
    this.events.push({ type: 'teamscore', team: t, score: this.teamScore[t], of: this.toWin, ...ev });
  }
  _nearestEnemy(f) {
    let best = null, bd = 1e9; const c = f.center();
    for (const o of this.fighters) { if (o === f || !o.alive || (this.teams && o.team === f.team)) continue; const d = flat(o.center(), c); if (d < bd) { bd = d; best = o; } }
    return best;
  }
}

// ------------------------------------------------------------------ Keep Away (keepaway.py)
// 'Hold Time' 30; ticks once a second for whoever carries the flag; a flag lying loose for 20 s goes home
// (flag.py dropped_timeout=20 in keepaway's FlagFactory call).
export class KeepAway extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.hold = 30; this.remaining = new Map(fighters.map((f) => [f, this.hold])); this.tickT = 1; this.dropTimeout = 20; }
  setup(env) { super.setup(env); this.flag = env.flag({ pos: P(this.L.flag), color: 0xffffff, carry: true }); }
  holder() { const h = this.flag.heldBy; return h && h.alive && this.remaining.has(h) ? h : null; }
  step(dt, ctx) {
    this.clock += dt;
    const h = this.holder();
    if (h !== this._last) { this.flag.setColor(h ? h.color.getHex?.() ?? 0xffffff : 0xffffff); this.events.push({ type: 'swip', state: h ? 'held' : 'uncontested', f: h }); this._last = h; }
    if (!this.flag.heldBy && this.flag.idleT > this.dropTimeout) { this.flag.reset(); this.events.push({ type: 'flagreset' }); }
    this.tickT -= dt;
    if (this.tickT <= 0) {
      this.tickT += 1;
      if (h) {
        const r = Math.max(0, this.remaining.get(h) - 1);
        this.remaining.set(h, r); this.score.set(h, this.hold - r);
        this.events.push({ type: 'tick', f: h, remaining: r });
        if (r <= 0) return { winner: h };
      }
    }
    if (ctx.timeUp) return { winner: this._best((f) => this.hold - this.remaining.get(f)) };
  }
  cardText(f) { return `${this.remaining.get(f)}s`; }
  botGoal(f) {
    const fl = this.flag;
    if (fl.heldBy === f) return { flee: true };
    if (!fl.heldBy) return { to: fl.pos(), grab: true, speed: 1 };
    return { chase: fl.heldBy };
  }
}

// ------------------------------------------------------------------ Chosen One (chosenone.py)
// touch the flag to become the chosen one: gloves ('Chosen One Gets Gloves' on, shield off), your 30 s tick down;
// whoever kills the chosen one takes over (if alive and not themself), otherwise the flag comes back.
export class ChosenOne extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.hold = 30; this.remaining = new Map(fighters.map((f) => [f, this.hold])); this.tickT = 1; this.chosen = null; }
  setup(env) { super.setup(env); this.home = P(this.L.flag); this.flag = env.flag({ pos: this.home, color: 0xffffff, carry: false }); }
  setChosen(f) {
    const old = this.chosen;
    if (old) this.env.mark(old, false);
    this.chosen = f;
    if (f) { this.flag.hide(true); this.env.mark(f, true); this.env.give(f, 'gloves'); }
    else this.flag.hide(false);
    this.events.push({ type: 'chosen', f });
  }
  onDied(f, killer) {
    if (f !== this.chosen) return;
    this.setChosen(!killer || killer === f || !killer.alive ? null : killer);
  }
  step(dt, ctx) {
    this.clock += dt;
    if (this.chosen && !this.chosen.alive) this.setChosen(null);
    if (!this.chosen) { const t = this.fighters.find((f) => touching(f, this.home, 1.0)); if (t) this.setChosen(t); }
    this.tickT -= dt;
    if (this.tickT <= 0) {
      this.tickT += 1;
      const h = this.chosen;
      if (h) {
        const r = Math.max(0, this.remaining.get(h) - 1);
        this.remaining.set(h, r); this.score.set(h, this.hold - r);
        this.events.push({ type: 'tick', f: h, remaining: r });
        if (r <= 0) return { winner: h };
      }
    }
    if (ctx.timeUp) return { winner: this._best((f) => this.hold - this.remaining.get(f)) };
  }
  cardText(f) { return `${this.remaining.get(f)}s`; }
  botGoal(f) {
    if (this.chosen === f) return { flee: true };
    if (!this.chosen) return { to: this.home, speed: 1 };
    return { chase: this.chosen };
  }
}

// ------------------------------------------------------------------ Capture the Flag (capturetheflag.py)
// 'Score to Win' 3, 'Flag Touch Return Time' 0 (touching your own loose flag sends it home at once),
// 'Flag Idle Return Time' 30. You cannot pick up your own flag; you score by bringing theirs to your base
// while yours is at home.
export class CTF extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.toWin = 3; this.idleReturn = 30; }
  setup(env) {
    super.setup(env);
    this.bases = this.L.bases.map(P);
    this.flags = [0, 1].map((t) => env.flag({ pos: this.bases[t], color: TEAM_COLORS[t], carry: true, canGrab: (f) => f.team !== t }));
    this.bases.forEach((b, t) => env.region(b, 1.6, TEAM_COLORS[t]));
  }
  atHome(t) { const fl = this.flags[t]; return !fl.heldBy && flat(fl.pos(), this.bases[t]) < 1.0; }
  step(dt, ctx) {
    this.clock += dt;
    for (const t of [0, 1]) {
      const fl = this.flags[t];
      if (!fl.heldBy && !this.atHome(t)) {
        const toucher = this.fighters.find((f) => f.team === t && touching(f, fl.pos(), 1.0));
        if (toucher || fl.idleT > this.idleReturn) { fl.reset(); this.events.push({ type: 'flagreturn', team: t, f: toucher || null }); }
      }
      const c = fl.heldBy;
      if (c && c.team !== t && c.alive && this.atHome(c.team) && touching(c, this.bases[c.team], 1.6)) {
        fl.reset();
        this._addTeam(c.team, 1, { f: c });
        if (this.teamScore[c.team] >= this.toWin) return this._teamWin(c.team);
      }
    }
    if (ctx.timeUp) return this._teamBest();
  }
  botGoal(f) {
    const mine = f.team, theirs = 1 - mine, fl = this.flags[theirs], own = this.flags[mine];
    if (fl.heldBy === f) return { to: this.bases[mine], speed: 1, keep: true };
    if (own.heldBy) return { chase: own.heldBy };
    if (!this.atHome(mine)) return { to: own.pos(), speed: 1 };
    if (!fl.heldBy && (f.slot + Math.floor(this.clock / 8)) % 3 !== 0) return { to: fl.pos(), grab: true, speed: 1 };
    return null;
  }
}

// ------------------------------------------------------------------ Assault (assault.py)
// touch the enemy base: your team scores and every one of you is sent back to your start; 'Score to Win' 3
export class Assault extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.toWin = 3; }
  setup(env) { super.setup(env); this.bases = this.L.bases.map(P); this.baseR = this.L.baseR || 1; this.bases.forEach((b, t) => env.flag({ pos: b, color: TEAM_COLORS[t], carry: false })); this.bases.forEach((b, t) => env.region(b, this.baseR + 0.6, TEAM_COLORS[t])); }
  step(dt, ctx) {
    this.clock += dt;
    for (const f of this.fighters) {
      if (!touching(f, this.bases[1 - f.team], this.baseR + 0.6)) continue;
      this._addTeam(f.team, 1, { f });
      for (const o of this.fighters) if (o.team === f.team && o.alive) this.env.teleport(o, this.spawnFor(o));
      if (this.teamScore[f.team] >= this.toWin) return this._teamWin(f.team);
      break;
    }
    if (ctx.timeUp) return this._teamBest();
  }
  botGoal(f) { return (f.slot + Math.floor(this.clock / 6)) % 2 === 0 ? { to: this.bases[1 - f.team], speed: 1 } : null; }
}

// ------------------------------------------------------------------ Conquest (conquest.py)
// flags start with team i holding flag i; touching a flag makes it your team's; a team with no flags cannot
// respawn (players come back only at a flag their team holds); holding every flag wins.
export class Conquest extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.toWin = 0; }
  get respawnTime() { return 3.0; }
  setup(env) {
    super.setup(env);
    this.points = this.L.flags.map(P);
    this.toWin = this.points.length;
    this.owner = this.points.map((_, i) => (i < 2 ? i : null));
    this.flags = this.points.map((p, i) => env.flag({ pos: p, color: this.owner[i] === null ? 0xffffff : TEAM_COLORS[this.owner[i]], carry: false }));
    this._count();
  }
  _count() { for (const t of [0, 1]) { this.teamScore[t] = this.owner.filter((o) => o === t).length; for (const f of this.fighters) if (f.team === t) this.score.set(f, this.teamScore[t]); } }
  canRespawn(f) { return this.owner.includes(f.team); }
  spawnFor(f) {
    if (!this.points) return super.spawnFor(f);
    const mine = this.points.filter((_, i) => this.owner[i] === f.team);
    if (!mine.length) return super.spawnFor(f);
    const p = mine[Math.floor(this.rng.next() * mine.length)];
    return { x: p.x + (this.rng.next() - 0.5) * 1.6, y: 0, z: p.z + (this.rng.next() - 0.5) * 1.6 };
  }
  step(dt, ctx) {
    this.clock += dt;
    this.points.forEach((p, i) => {
      const f = this.fighters.find((x) => x.team !== this.owner[i] && x.team !== undefined && touching(x, p, 1.2));
      if (!f) return;
      this.owner[i] = f.team; this.flags[i].setColor(TEAM_COLORS[f.team]);
      this._count();
      this.events.push({ type: 'teamscore', team: f.team, score: this.teamScore[f.team], of: this.toWin, f, conquest: true });
    });
    for (const t of [0, 1]) {
      if (this.teamScore[t] === this.points.length) return this._teamWin(t);
      // a team with no flags and nobody left standing is out
      if (this.teamScore[t] === 0 && !this.fighters.some((f) => f.team === t && f.alive)) return this._teamWin(1 - t);
    }
    if (ctx.timeUp) return this._teamBest();
  }
  botGoal(f) {
    if ((f.slot + Math.floor(this.clock / 7)) % 3 === 0) return null;
    const c = f.center(); let best = null, bd = 1e9;
    this.points.forEach((p, i) => { if (this.owner[i] === f.team) return; const d = flat(p, c); if (d < bd) { bd = d; best = p; } });
    return best ? { to: best, speed: 1 } : null;
  }
}

// ------------------------------------------------------------------ Hockey (hockey.py)
// punch the puck into their goal; 'Score to Win' 1; no bombs, no pick-ups; after a goal the puck dies 1 s
// later and a new one drops in the middle 3 s after that (also 3 s after it falls off).
export class Hockey extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.toWin = 1; this.puckT = -1; this.respawnPuckT = -1; this.wait = 3; }
  get powerups() { return false; }
  mask(inp) { inp.bomb = false; inp.grab = false; return inp; }
  setup(env) {
    super.setup(env);
    this.home = P(this.L.flag); const w = this.wide || 0; this.goals = this.L.goals.map((g) => ({ ...g, z: [g.z[0] - w, g.z[1] + w] }));
    this.goals.forEach((g, t) => env.goal(g, TEAM_COLORS[1 - t]));     // goal t is where team t scores: painted in the defenders' colour
    this.puck = env.ball('puck', this.home);
  }
  step(dt, ctx) {
    this.clock += dt;
    const pk = this.puck;
    if (pk && !pk.dead && this.puckT < 0) {
      const p = pk.pos();
      for (const t of [0, 1]) if (p.y < 2 && inRect(p, this.goals[t])) { this._addTeam(t, 1, { f: null }); this.puckT = 1.0; break; }
      if (this.teamScore[0] >= this.toWin || this.teamScore[1] >= this.toWin) return this._teamWin(this.teamScore[0] >= this.toWin ? 0 : 1);
    }
    if (this.puckT >= 0 && (this.puckT -= dt) < 0) { pk.remove(); this.respawnPuckT = this.wait; }
    if (pk?.lost && this.respawnPuckT < 0) { pk.remove(); this.respawnPuckT = this.wait; }
    if (this.respawnPuckT >= 0 && (this.respawnPuckT -= dt) < 0) { this.puck = this.env.ball('puck', this.home); this.events.push({ type: 'puck' }); }
    if (ctx.timeUp) { const p = this.half && this.teamScore[0] === this.teamScore[1] && !pk.dead ? pk.pos() : null, G = (t) => (this.goals[t].x[0] + this.goals[t].x[1]) / 2; return p ? this._teamWin(Math.abs(G(0) - p.x) < Math.abs(G(1) - p.x) ? 0 : 1) : this._teamBest(); }      // half: no goal? whoever has the puck on his side loses
  }
  botGoal(f) {
    const pk = this.puck; if (!pk || pk.dead) return null;
    const p = pk.pos(), G = this.goals[f.team], gx = (G.x[0] + G.x[1]) / 2, gz = (G.z[0] + G.z[1]) / 2;
    const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz) || 1;
    // get behind the puck (on the far side from their goal), then punch it toward the goal
    const behind = { x: p.x - (dx / d) * 0.9, y: 0, z: p.z - (dz / d) * 0.9 };
    const c = f.center();
    if (flat(c, behind) < 0.7 || flat(c, p) < 1.1) return { to: p, speed: 1, punch: true };
    return { to: behind, speed: 1 };
  }
}

// ------------------------------------------------------------------ Football (football.py)
// carry the ball into their end zone: 7 points ('Score to Win' 21); the ball goes back to the middle.
export class Football extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.toWin = 21; }
  setup(env) {
    super.setup(env);
    this.home = P(this.L.flag); this.goals = this.L.goals;
    this.goals.forEach((g, t) => env.goal(g, TEAM_COLORS[1 - t]));
    this.ball = env.ball('football', this.home);
  }
  step(dt, ctx) {
    this.clock += dt;
    const c = this.ball.heldBy;
    if (c && c.alive && inRect(c.center(), this.goals[c.team])) {
      this.ball.reset();
      this._addTeam(c.team, 7, { f: c });
      if (this.teamScore[c.team] >= this.toWin) return this._teamWin(c.team);
    }
    if (!this.ball.heldBy && this.ball.idleT > 20) this.ball.reset();
    if (ctx.timeUp) return this._teamBest();
  }
  botGoal(f) {
    const b = this.ball;
    if (b.heldBy === f) { const G = this.goals[f.team]; return { to: { x: (G.x[0] + G.x[1]) / 2, y: 0, z: f.center().z * 0.5 }, speed: 1, keep: true }; }
    if (!b.heldBy) return { to: b.pos(), grab: true, speed: 1 };
    if (b.heldBy.team !== f.team) return { chase: b.heldBy };
    return null;
  }
}

// ------------------------------------------------------------------ Egg Hunt (easteregghunt.py)
// 60 s; an egg every 0.25 s while fewer than max_eggs lie about; max_eggs starts at 1 and grows by 1 while
// under 5, 0.5 under 10, 0.3 under 30; touching an egg scores 1.
export class EggHunt extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.eggs = []; this.maxEggs = 1; this.spawnT = 0.25; this.length = 60; }
  get respawnTime() { return 2.0; }
  get powerups() { return false; }
  setup(env) { super.setup(env); this.box = this.L.eggBox; }
  step(dt, ctx) {
    this.clock += dt;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT += 0.25;
      if (this.eggs.length < Math.floor(this.maxEggs)) {
        for (let i = 0; i < 12; i++) {
          const x = this.box[0][0] + this.rng.next() * (this.box[0][1] - this.box[0][0]), z = this.box[1][0] + this.rng.next() * (this.box[1][1] - this.box[1][0]);
          if (this.env.inside(x, z, 0.8)) { this.eggs.push(this.env.egg({ x, y: 0, z })); break; }
        }
      }
      this.maxEggs += this.maxEggs < 5 ? 1 : this.maxEggs < 10 ? 0.5 : this.maxEggs < 30 ? 0.3 : 0;
    }
    for (const e of [...this.eggs]) {
      if (e.lost) { e.remove(); this.eggs.splice(this.eggs.indexOf(e), 1); continue; }
      const f = this.fighters.find((x) => touching(x, e.pos(), 0.8));
      if (!f) continue;
      e.remove(); this.eggs.splice(this.eggs.indexOf(e), 1);
      this.score.set(f, this.score.get(f) + 1);
      this.events.push({ type: 'egg', f, score: this.score.get(f), pos: e.pos() });
    }
    if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => this.score.get(f)) };
  }
  cardText(f) { return String(this.score.get(f)); }
  botGoal(f) {
    const c = f.center(); let best = null, bd = 1e9;
    for (const e of this.eggs) { const d = flat(e.pos(), c); if (d < bd) { bd = d; best = e; } }
    return best ? { to: best.pos(), speed: 1 } : null;
  }
}

// ------------------------------------------------------------------ Race (race.py)
// 'Laps' 3; race regions must be touched in order; jumping more than 2 regions ahead is a shortcut and kills you;
// bombs drop 3 regions ahead of the leader ('Bomb Spawning' 2 s here) and land mines appear every 4 s.
export class Race extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.laps = 3; this.prog = new Map(fighters.map((f) => [f, 0])); this.finished = []; this.bombT = 4; this.mineT = 4; this.endT = -1; }
  get respawnTime() { return 1.5; }
  get powerups() { return false; }
  mask(inp) { inp.bomb = false; inp.grab = false; return inp; }
  setup(env) { super.setup(env); this.pts = this.L.race.map(P); this.R = this.L.raceR || 2.4; this.N = this.pts.length; this.pts.forEach((p, i) => env.region(p, this.R, i === 0 ? 0xffffff : 0xffc22e, i === 0 ? 'start' : 'faint')); }
  spawnFor(f) { const p = this.pts[(this.prog.get(f) || 0) % this.N]; return { x: p.x + (this.rng.next() - 0.5) * 2, y: 0, z: p.z + (this.rng.next() - 0.5) * 1.4 }; }
  step(dt, ctx) {
    this.clock += dt;
    for (const f of this.fighters) {
      if (!ok(f) || this.finished.includes(f)) continue;
      const pr = this.prog.get(f), at = pr % this.N, c = f.center();
      for (let k = 0; k < this.N; k++) {
        if (flat(c, this.pts[k]) > this.R || c.y < -1) continue;
        const d = (k - at + this.N) % this.N;
        if (d === 0 || d > this.N / 2) break;            // same region, or behind us
        if (d > 2) { this.events.push({ type: 'shortcut', f }); this.env.kill(f); break; }
        this.prog.set(f, pr + d);
        this.score.set(f, pr + d);
        const lap = Math.floor((pr + d) / this.N);
        if (lap > Math.floor(pr / this.N)) this.events.push({ type: 'lap', f, lap, of: this.laps });
        if (pr + d >= this.laps * this.N) { this.finished.push(f); this.events.push({ type: 'finish', f, place: this.finished.length }); if (this.endT < 0) this.endT = this.after ?? 5; }
        break;
      }
    }
    // bombs ahead of the leader, mines on the track
    this.bombT -= dt;
    if (this.bombT <= 0) {
      this.bombT += 2.0;
      const lead = Math.max(...[...this.prog.values()]);
      const p = this.pts[(lead + 3) % this.N];
      this.env.dropBomb({ x: p.x + (this.rng.next() - 0.5) * 3, y: 9, z: p.z + (this.rng.next() - 0.5) * 3 }, 'normal');
    }
    this.mineT -= dt;
    if (this.mineT <= 0 && this.L.raceMines) {
      this.mineT += 4.0;
      if (this.env.count('mine') < 6) { const m = this.L.raceMines[Math.floor(this.rng.next() * this.L.raceMines.length)]; this.env.dropBomb({ x: m[0], y: 3, z: m[1] }, 'mine'); }
    }
    if (this.endT >= 0 && ((this.endT -= dt) <= 0 || this.finished.length >= this.fighters.length)) return { winner: this.finished[0] };
    if (ctx.timeUp) return { winner: this.finished[0] || this._best((f) => this.prog.get(f)) };
  }
  /** bigger is further on: the regions touched, and how near the next one is */
  placeOf(f) { const i = this.finished.indexOf(f); if (i >= 0) return 1e6 - i; const n = this.prog.get(f), c = f.center(); return n + 0.9 * Math.max(0, 1 - flat(c, this.pts[(n + 1) % this.N]) / 40); }
  cardText(f) { return this.finished.includes(f) ? `#${this.finished.indexOf(f) + 1}` : `L${Math.min(this.laps, Math.floor(this.prog.get(f) / this.N) + 1)}/${this.laps}`; }
  botGoal(f) { const p = this.pts[(this.prog.get(f) + 1) % this.N]; return { to: p, speed: 1, run: true }; }
}

// ------------------------------------------------------------------ Target Practice (targetpractice.py)
// 60 s ('Target Count' 3, impact bombs, no punching or picking up); rings r1 0.45 / r2 1.1 / r3 2.0, fudge 0.15;
// a bullseye scores 10 + min(20, 2 x streak), the middle ring 4, the outer 2; a blast with no bullseye ends the streak.
export const TARGET = { r1: 0.45, r2: 1.1, r3: 2.0, fudge: 0.15 };
export class Targets extends RulesBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.length = 60; this.streak = new Map(fighters.map((f) => [f, 0])); this.targets = []; }
  get powerups() { return false; }
  get respawnTime() { return 2.0; }
  mask(inp) { inp.punch = false; inp.grab = false; return inp; }
  setup(env) { super.setup(env); this.box = this.L.targetBox; for (let i = 0; i < 3; i++) this._spawnTarget(); }
  onSpawned(f) { this.env.give(f, 'impact'); }
  _spawnTarget() {
    // the original picks, from a few random spots, the one farthest from the targets already standing
    const B = this.box; let best = null, bd = -1;
    for (let i = 0; i < 8; i++) {
      const p = { x: B.center[0] + (this.rng.next() * 2 - 1) * B.rx, y: 0, z: B.center[2] + (this.rng.next() * 2 - 1) * B.rz };
      if (!this.env.inside(p.x, p.z, 1.0)) continue;
      const d = Math.min(99, ...this.targets.map((t) => flat(t.p, p)));
      if (d > bd) { bd = d; best = p; }
    }
    if (best) this.targets.push({ p: best, ent: this.env.target(best, TARGET) });
  }
  onExplode(pos, owner) {
    if (!owner || !this.score.has(owner)) return;
    let bull = false;
    for (const t of [...this.targets]) {
      const d = flat(pos, t.p);
      if (d > TARGET.r3 + TARGET.fudge) continue;
      let pts;
      if (d <= TARGET.r1 + TARGET.fudge) { bull = true; pts = 10 + Math.min(20, this.streak.get(owner) * 2); }
      else pts = d <= TARGET.r2 + TARGET.fudge ? 4 : 2;
      this.score.set(owner, this.score.get(owner) + pts);
      this.events.push({ type: 'target', f: owner, pts, bull, streak: this.streak.get(owner), pos: t.p });
      t.ent.remove(); this.targets.splice(this.targets.indexOf(t), 1);
      this._spawnTarget();
    }
    this.streak.set(owner, bull ? this.streak.get(owner) + 1 : 0);
  }
  step(dt, ctx) { this.clock += dt; if (this.clock >= this.length || ctx.timeUp) return { winner: this._best((f) => this.score.get(f)) }; }
  cardText(f) { return String(this.score.get(f)); }
  botGoal(f) {
    const c = f.center(); let best = null, bd = 1e9;
    for (const t of this.targets) { const d = flat(t.p, c); if (d < bd) { bd = d; best = t.p; } }
    return best ? { lob: best } : null;
  }
}
