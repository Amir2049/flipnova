// Co-op modes ported from Ballistica's bascenev1lib/game/{onslaught,thelaststand,ninjafight,runaround}.py and the
// bot classes of actor/spazbot.py (MIT; licence in third_party/BALLISTICA_LICENSE.txt).
// Render-free like modesObjective.js: enemies come from env.enemy(cls, pos) (a pooled Fighter, or null when the
// pool is full: the ODE spaz world holds 16 spazzes, so at most 8 bots stand at once - DEPARTURE: Last Stand
// in the original has no cap) and are seen again in onDied(f, killer) when they die.
import { RulesBase } from './modesObjective.js';

const LITE = 0xe0b84a, BASE = 0x9a9a9a, PRO = 0xd0453a;
const base = { punchiness: 0.5, throwiness: 0.7, run: false, static: false, chargeDistMin: 0, chargeDistMax: 2, runDistMin: 0, chargeSpeedMin: 0.4, chargeSpeedMax: 1.0, throwDistMin: 5, throwDistMax: 9, throwRate: 1.0, bomb: 'normal', gloves: false, shield: false, cursed: false, mult: 1, color: BASE };
const bot = (char, o) => ({ char, ...base, ...o });
// spazbot.py class attributes; `char` is which of our wrestlers wears it (Ballistica's characters are not ours)
export const BOTS = {
  BomberBot: bot('hueso', { punchiness: 0.3 }),
  BomberBotLite: bot('hueso', { punchiness: 0.2, throwRate: 0.7, throwiness: 0.1, chargeSpeedMin: 0.6, chargeSpeedMax: 0.6, color: LITE }),
  BomberBotPro: bot('hueso', { punchiness: 0.7, throwRate: 1.3, run: true, runDistMin: 6, gloves: true, mult: 2, color: PRO }),
  BomberBotProShielded: bot('hueso', { punchiness: 0.7, throwRate: 1.3, run: true, runDistMin: 6, gloves: true, shield: true, mult: 3, color: PRO }),
  BrawlerBot: bot('titan', { punchiness: 0.9, chargeDistMax: 9999, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 9999, throwDistMax: 9999 }),
  BrawlerBotLite: bot('titan', { punchiness: 0.3, chargeDistMax: 9999, chargeSpeedMin: 0.6, chargeSpeedMax: 0.6, throwDistMin: 9999, throwDistMax: 9999, color: LITE }),
  BrawlerBotPro: bot('titan', { punchiness: 0.95, chargeDistMax: 9999, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 9999, throwDistMax: 9999, run: true, runDistMin: 4, gloves: true, mult: 2, color: PRO }),
  BrawlerBotProShielded: bot('titan', { punchiness: 0.95, chargeDistMax: 9999, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 9999, throwDistMax: 9999, run: true, runDistMin: 4, gloves: true, shield: true, mult: 3, color: PRO }),
  ChargerBot: bot('gallo', { punchiness: 1.0, run: true, chargeDistMin: 10, chargeDistMax: 9999, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 9999, throwDistMax: 9999, mult: 2 }),
  ChargerBotProShielded: bot('gallo', { punchiness: 1.0, run: true, chargeDistMin: 10, chargeDistMax: 9999, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 9999, throwDistMax: 9999, gloves: true, shield: true, mult: 4, color: PRO }),
  TriggerBot: bot('relampago', { punchiness: 0.75, throwiness: 0.7, chargeDistMax: 1, chargeSpeedMin: 0.3, chargeSpeedMax: 0.5, throwDistMin: 3.5, throwDistMax: 5.5, bomb: 'impact', mult: 2 }),
  TriggerBotPro: bot('relampago', { punchiness: 0.9, throwiness: 0.7, chargeDistMax: 1, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 3.5, throwDistMax: 5.5, throwRate: 1.3, run: true, runDistMin: 6, bomb: 'impact', gloves: true, mult: 3, color: PRO }),
  TriggerBotProShielded: bot('relampago', { punchiness: 0.9, throwiness: 0.7, chargeDistMax: 1, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 3.5, throwDistMax: 5.5, throwRate: 1.3, run: true, runDistMin: 6, bomb: 'impact', gloves: true, shield: true, mult: 4, color: PRO }),
  StickyBot: bot('calabaza', { punchiness: 0.9, throwiness: 1.0, run: true, chargeDistMin: 4, chargeDistMax: 10, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 0, throwDistMax: 4, throwRate: 2, bomb: 'sticky', mult: 3 }),
  ExplodeyBot: bot('calabaza', { punchiness: 0.5, run: true, chargeDistMin: 0, chargeDistMax: 9999, chargeSpeedMin: 1, chargeSpeedMax: 1, throwDistMin: 9999, throwDistMax: 9999, cursed: true, mult: 4, color: 0x5a3a7a }),
};
for (const [k, v] of Object.entries(BOTS)) v.name = k;

/** spazbot.get_death_points: a one-hit kill is worth 10, otherwise 5, times the class's points_mult */
export function deathPoints(cls, oneHit) { return (oneHit ? 10 : 5) * (cls?.mult || 1); }

class CoopBase extends RulesBase {
  constructor(key, fighters, rng) {
    super(key, fighters, rng);
    this.players = fighters.filter((f) => !f.enemy);
    this.total = 0;
    this.queue = [];               // pending spawns { t, cls, pos }
    this.over = false;
  }
  get powerups() { return true; }
  setup(env) { super.setup(env); }
  cardText() { return String(this.total); }
  _queue(t, cls, pos) { this.queue.push({ t, cls, pos }); }
  _spawnQueued(dt) {
    for (const q of [...this.queue]) {
      if ((q.t -= dt) > 0) continue;
      const e = this.env.enemy(q.cls, q.pos);
      if (e) { e.botCls = q.cls; e.path = q.path; this.queue.splice(this.queue.indexOf(q), 1); this.events.push({ type: 'botspawn', cls: q.cls.name }); }
      else q.t = 0.5;               // pool full: try again shortly
    }
  }
  onDied(f, killer) {
    if (!f.enemy) return;
    if (killer && !killer.enemy) {
      const pts = deathPoints(f.botCls, f.oneHit);
      this.total += pts;
      for (const p of this.players) this.score.set(p, this.total);
      this.events.push({ type: 'botkill', f: killer, pts, pos: f.lastPos });
    }
  }
  _playersOut() { return this.players.every((p) => !p.alive && !(p.lives > 0 && this.canRespawn(p))); }
  _end(won) { this.over = true; const best = won ? [...this.players].sort((a, b) => (b.stats?.kos || 0) - (a.stats?.kos || 0))[0] : null; return { winner: best, coop: true, won, score: this.total }; }
}

// ------------------------------------------------------------------ Onslaught, the Training preset (onslaught.py)
// six waves; bots stand at angles round the spawn ring (add_bot_at_angle); entries 0.2 s apart and each bot appears
// spawn_time later (3.973 s in wave 1, 2.648 s after). A wave ends when its last bot is down; dead players come
// back at a later wave (respawn_wave = max(2, wave + 1)); a time bonus of points_mult x 20 per bot shrinks 7 % a second.
export class Onslaught extends CoopBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.wave = 0; this.nextWaveT = 1.0; this.canEnd = false; this.respawnWave = new Map(); this.timeBonus = 0; this.bonusT = 0; }
  get respawns() { return true; }
  get respawnTime() { return 1e9; }       // nobody respawns on a timer: _respawn_players_for_wave brings them back
  canRespawn(f) { return (this.respawnWave.get(f) || 0) > this.wave; }
  waves(n) {
    const B = BOTS, rep = (e, k) => Array.from({ length: k }, () => e);
    return [
      { angle: 195, entries: rep({ cls: B.BomberBotLite, spacing: 5 }, n) },
      { angle: 130, entries: rep({ cls: B.BrawlerBotLite, spacing: 5 }, n) },
      { angle: 195, entries: rep({ cls: B.BomberBotLite, spacing: 10 }, n + 1) },
      { angle: 130, entries: rep({ cls: B.BrawlerBotLite, spacing: 10 }, n + 1) },
      { angle: 130, entries: [n > 1 && { cls: B.BrawlerBotLite, spacing: 5 }, { cls: B.BrawlerBotLite, spacing: 5 }, { gap: 30 }, n > 3 && { cls: B.BomberBotLite, spacing: 5 },
        { cls: B.BomberBotLite, spacing: 5 }, { gap: 30 }, { cls: B.BrawlerBotLite, spacing: 5 }, n > 2 && { cls: B.BrawlerBotLite, spacing: 5 }] },
      { angle: 195, entries: [{ cls: B.TriggerBot, spacing: 90 }, n > 1 && { cls: B.TriggerBot, spacing: 90 }] },
    ];
  }
  setup(env) { super.setup(env); this.W = this.waves(this.players.length); this.ring = this.L.ring; }
  onDied(f, killer) {
    super.onDied(f, killer);
    if (!f.enemy) this.respawnWave.set(f, Math.max(2, this.wave + 1));
  }
  _startWave() {
    this.wave++;
    for (const p of this.players) if (!p.alive && this.respawnWave.get(p) === this.wave) { p.lives = Math.max(1, p.lives); this.env.respawn(p); }
    const w = this.W[this.wave - 1];
    let t = this.wave === 1 ? 0.5 : 0, angle = w.angle; const spawnTime = this.wave === 1 ? 3.973 : 2.648;
    this.timeBonus = 0;
    for (const e of w.entries) {
      if (!e) continue;
      if (e.gap) { angle += e.gap; continue; }
      angle += e.spacing * 0.5;
      const a = angle / 57.2957795, R = this.ring;
      this._queue(t + spawnTime, e.cls, { x: R.center[0] + Math.sin(a) * R.a, y: 0, z: R.center[2] + Math.cos(a) * R.b });
      this.timeBonus += e.cls.mult * 20;
      t += 0.2; angle += e.spacing * 0.5;
    }
    this.canEndT = t + spawnTime + 0.01; this.bonusT = 5;
    this.events.push({ type: 'wave', n: this.wave, of: this.W.length });
  }
  step(dt) {
    this.clock += dt;
    this._spawnQueued(dt);
    if (this.nextWaveT >= 0 && (this.nextWaveT -= dt) < 0) this._startWave();
    if (this.canEndT >= 0) this.canEndT -= dt;
    if (this.bonusT > 0 && (this.bonusT -= dt) <= 0) this.bonusT = -1;
    if (this.bonusT < 0) { this._decay = (this._decay || 0) + dt; while (this._decay >= 1) { this._decay -= 1; this.timeBonus = Math.floor(this.timeBonus * 0.93); } }
    if (this.wave > 0 && this.nextWaveT < 0 && this.canEndT < 0 && !this.queue.length && this.env.enemiesAlive() === 0) {
      if (this.timeBonus > 0) { this.total += this.timeBonus; this.events.push({ type: 'bonus', pts: this.timeBonus }); }
      this.timeBonus = 0;
      if (this.wave >= this.W.length) return this._end(true);
      this.nextWaveT = 3.0;
    }
    if (this.players.every((p) => !p.alive)) return this._end(false);
  }
  cardText() { return `W${this.wave}/${this.W?.length ?? 6} · ${this.total}`; }
}

// ------------------------------------------------------------------ The Last Stand (thelaststand.py)
// bots keep coming: a type picked by weight (spawnrate, which grows by `increase`, which grows by `dincrease`),
// at the bot spawn farthest from the players; the gap starts at 3.3 - 0.3 x players and shrinks 2 % a spawn
// (not below 0.5 s here). Players do not respawn; the score is what you rack up before the last one falls.
export class LastStand extends CoopBase {
  constructor(key, fighters, rng) {
    super(key, fighters, rng);
    const S = (r, i, d) => ({ r, i, d });
    this.types = [[BOTS.BomberBot, S(1, 0, 0)], [BOTS.BomberBotPro, S(0, 0.05, 0.001)], [BOTS.BomberBotProShielded, S(0, 0.02, 0.002)], [BOTS.BrawlerBot, S(1, 0, 0)],
      [BOTS.BrawlerBotPro, S(0, 0.05, 0.001)], [BOTS.BrawlerBotProShielded, S(0, 0.02, 0.002)], [BOTS.TriggerBot, S(0.3, 0, 0)], [BOTS.TriggerBotPro, S(0, 0.05, 0.001)],
      [BOTS.TriggerBotProShielded, S(0, 0.02, 0.002)], [BOTS.ChargerBot, S(0.3, 0.05, 0)], [BOTS.StickyBot, S(0.1, 0.03, 0.001)], [BOTS.ExplodeyBot, S(0.05, 0.02, 0.002)]];
    this.interval = Math.max(0.5, 3.3 - 0.3 * this.players.length);
    this.spawnT = 2.0;
  }
  // DEPARTURE: three lives each (theirs: one). With one, a round of two people was over in twenty seconds
  get respawns() { return true; }
  get lives() { return 3; }
  cardText() { return ''; }          // his lives on the card; the score is the big number
  get safe() { return true; }          // the friends at the front do not hurt each other
  get kegs() { return [[0, 0.45, -4.4]]; }
  get tntBack() { return 10; }        // the keg at the back of the hill (TNTSpawner, respawn_time 10): light it under them
  spawnFor(f) { const c = this.L.spawnCenter; return f.enemy || !c || !this.clock ? null : { x: c[0] + 3 * (this.rng.next() - 0.5), y: 3.5, z: c[2] + 1.5 * (this.rng.next() - 0.5) }; }
  _pick() {
    const tot = this.types.reduce((s, [, i]) => s + i.r, 0);
    let r = this.rng.next() * tot, cls = this.types[0][0];
    for (const [c, i] of this.types) { if ((r -= i.r) <= 0) { cls = c; break; } }
    for (const [, i] of this.types) { i.r += i.i; i.i += i.d; }
    return cls;
  }
  _spawnPoint() {
    const pts = this.L.botSpawns.map((p) => ({ x: p[0], y: 0, z: p[2] }));
    const alive = this.players.filter((p) => p.alive).map((p) => p.center());
    let best = pts[0], bd = -1;
    for (const p of pts) { const d = alive.reduce((s, c) => s + Math.abs(c.x - p.x), 0) + this.rng.next() * 5; if (d > bd) { bd = d; best = p; } }
    return { x: best.x + 3 * (this.rng.next() - 0.5), y: 0, z: best.z + 2 * (this.rng.next() - 0.5) };
  }
  step(dt) {
    this.clock += dt;
    this._spawnQueued(dt);
    if ((this.spawnT -= dt) <= 0) {
      this._queue(1.0, this._pick(), this._spawnPoint());     // spawn_time 1.0
      this.interval = Math.max(0.5, this.interval * 0.98);
      this.spawnT = this.interval;
    }
    if (this.queue.length > 6) this.queue.length = 6;          // pool full for a while: don't pile up a backlog
    if (this.clock > 1 && this._playersOut()) return this._end(false);   // the last stand always ends in defeat: the score is the result
  }
}

// ------------------------------------------------------------------ Ninja Fight (ninjafight.py)
// charger bots at 1, 2, 3, 4 s (5 s with 3+ players, 6 s with 4); players respawn; win when none are left,
// scored by time (faster is better).
export class NinjaFight extends CoopBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.spawned = false; }
  setup(env) {
    super.setup(env);
    const n = this.players.length, sp = this.L.botSpawns.map((p) => ({ x: p[0], y: 0, z: p[2] }));
    const times = [1, 2, 3, 4, ...(n > 2 ? [5] : []), ...(n > 3 ? [6] : [])];
    times.forEach((t, i) => this._queue(t, BOTS.ChargerBot, sp[i % sp.length]));
  }
  get respawnTime() { return 3.0; }
  step(dt) {
    this.clock += dt;
    this._spawnQueued(dt);
    if (this.clock > 2 && !this.queue.length && this.env.enemiesAlive() === 0) { this.total = Math.max(1, Math.round(1000 - this.clock * 10)); return this._end(true); }
  }
  cardText() { return `${this.clock.toFixed(1)}s`; }
}

// ------------------------------------------------------------------ Runaround (runaround.py)
// bots walk one of three paths to the far end at a walk speed by type (Bomber 0.48, Brawler 0.57, Trigger 0.73,
// Charger 1.0, Sticky 0.5); one reaching the end costs a life (10 to start); players respawn. The first five waves
// of the 'pro' preset (no 'hard' extras); entries leave base_delay 0.5 / speed apart.
export const RUN_SPEED = { BomberBot: 0.48, BrawlerBot: 0.57, TriggerBot: 0.73, ChargerBot: 1.0, StickyBot: 0.5, ExplodeyBot: 1.0 };
export class Runaround extends CoopBase {
  constructor(key, fighters, rng) { super(key, fighters, rng); this.livesLeft = 10; this.wave = 0; this.nextWaveT = 2.0; this.canEndT = -1; }
  get respawnTime() { return 3.0; }
  waves(n) {
    const B = BOTS, S = (cls, path) => ({ cls, path }), G = (d) => ({ gap: d });
    return [
      [S(B.BomberBot, 2), S(B.BomberBot, 2), n > 1 && S(B.BomberBot, 2), n > 2 && S(B.BomberBot, 1), n > 3 && S(B.BomberBot, 1)],
      [S(B.BomberBot, 2), S(B.BomberBot, 2), n > 3 && S(B.BomberBot, 2), S(B.BrawlerBot, 3), S(B.BrawlerBot, 3), n > 1 && S(B.BrawlerBot, 3), n > 2 && S(B.BrawlerBot, 3)],
      [n > 2 && S(B.ChargerBot, 2), S(B.TriggerBot, 2), n > 1 && S(B.TriggerBot, 2), G(3), S(B.BomberBot, 2), S(B.BomberBot, 3), S(B.BomberBot, 3), n > 3 && S(B.BomberBot, 3)],
      [S(B.TriggerBot, 2), G(1), S(B.TriggerBot, 3), G(1), S(B.TriggerBot, 2), G(1), S(B.TriggerBot, 3), G(1), G(1), n > 2 && S(B.TriggerBot, 2), G(1), n > 3 && S(B.TriggerBot, 3), G(1)],
      [S(B.ChargerBot, 1), S(B.BrawlerBot, 2), S(B.BrawlerBot, 2), S(B.BrawlerBot, 3), S(B.BrawlerBot, 3)],
    ];
  }
  setup(env) { super.setup(env); this.W = this.waves(this.players.length); this.gate = { x: this.L.botStart[0], y: 0, z: this.L.botStart[2] }; this.goal = this.L.goal; env.region({ x: this.goal.c[0], y: 0, z: this.goal.c[2] }, this.goal.r, 0xff4a3d); }
  _startWave() {
    this.wave++;
    let t = 0, last = 0.5;
    for (const e of this.W[this.wave - 1]) {
      if (!e) continue;
      if (e.gap) { t += e.gap; continue; }
      const d = 0.5 / (RUN_SPEED[e.cls.name] || 0.5);
      t += d * 0.5;
      this.queue.push({ t, cls: e.cls, pos: { ...this.gate, z: this.gate.z + (e.path - 2) * 0.6 }, path: e.path });
      t += d * 0.5; last = d;
    }
    this.canEndT = t - last * 0.5 + 0.11;
    this.events.push({ type: 'wave', n: this.wave, of: this.W.length });
  }
  /** each living bot: where along its path it is heading (the game's AI walks it there at its class speed) */
  botGoal(f) {
    if (!f.enemy || !f.path) return null;
    const path = this.L.paths[f.path - 1]; f.pathI = f.pathI ?? 1;
    const c = f.center(), w = path[Math.min(f.pathI, path.length - 1)];
    if (Math.hypot(c.x - w[0], c.z - w[1]) < 1.0 && f.pathI < path.length - 1) f.pathI++;
    const near = this.players.some((p) => p.alive && Math.hypot(p.center().x - c.x, p.center().z - c.z) < 2.2);
    if (near) return null;                       // _update_bot returns False off the path boxes: plain bot AI (fight)
    const pw = path[Math.min(f.pathI, path.length - 1)];
    return { to: { x: pw[0], y: 0, z: pw[1] }, speed: RUN_SPEED[f.botCls?.name] ?? 0.6, walk: true };
  }
  step(dt) {
    this.clock += dt;
    this._spawnQueued(dt);
    if (this.nextWaveT >= 0 && (this.nextWaveT -= dt) < 0) this._startWave();
    if (this.canEndT >= 0) this.canEndT -= dt;
    for (const e of this.env.enemies()) {
      const c = e.center();
      if (Math.hypot(c.x - this.goal.c[0], c.z - this.goal.c[2]) < this.goal.r) {
        this.env.despawn(e);
        this.livesLeft = Math.max(0, this.livesLeft - 1);
        this.events.push({ type: 'lifelost', left: this.livesLeft, pos: c });
        if (this.livesLeft <= 0) return this._end(false);
      }
    }
    if (this.wave > 0 && this.nextWaveT < 0 && this.canEndT < 0 && !this.queue.length && this.env.enemiesAlive() === 0) {
      if (this.wave >= this.W.length) { this.total += this.livesLeft * 30; this.events.push({ type: 'bonus', pts: this.livesLeft * 30 }); return this._end(true); }   // _award_lives_bonus
      this.nextWaveT = 3.0;
    }
  }
  cardText() { return `♥${this.livesLeft} · W${this.wave}/5`; }
}
