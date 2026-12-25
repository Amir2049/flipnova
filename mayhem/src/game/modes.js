// Game modes ported from Ballistica (MIT): bascenev1lib/game/elimination.py, deathmatch.py,
// kingofthehill.py, meteorshower.py. Render-free rules only: the Game asks the mode what to do and
// draws the result. Free-for-all session rules (each player is their own team).

import { rnd } from '../core/rng.js';
import { MODES, MODE_KEYS } from './modeCatalog.js';
import { MINIS } from './minis.js';
import { KeepAway, ChosenOne, CTF, Assault, Conquest, Hockey, Football, EggHunt, Race, Targets } from './modesObjective.js';
import { PaintClay, ClaySumo, HotClay, FreezeTag, BalloonBrawl, GemRush, Meltdown, RollingPin, MatRush } from './modesClay.js';
import { Colossus } from './colossus.js';
import { Feast } from './feast.js';
import { BeBeast } from './bebeast.js';
import { Raise } from './raise.js';
import { Wishes } from './wishes.js';
import { GiantRoad } from './road.js';
import { Onslaught, LastStand, NinjaFight, Runaround } from './modesCoop.js';
export { MODES, MODE_KEYS };
export { TEAM_COLORS, TEAM_NAMES } from './modesObjective.js';

const PORTED = { feast: Feast, bebeast: BeBeast, wishes: Wishes, raise: Raise, colossus: Colossus, giantroad: GiantRoad, keepaway: KeepAway, chosenone: ChosenOne, ctf: CTF, assault: Assault, conquest: Conquest, hockey: Hockey, football: Football,
  egghunt: EggHunt, race: Race, targets: Targets, onslaught: Onslaught, laststand: LastStand, ninjafight: NinjaFight, runaround: Runaround, paint: PaintClay, sumo: ClaySumo, hotclay: HotClay, freezetag: FreezeTag, balloons: BalloonBrawl, gemrush: GemRush, meltdown: Meltdown, rollingpin: RollingPin, matrush: MatRush };
/** the rules object for a mode key (unknown keys fall back to Elimination) */
export function makeRules(key, fighters, rng, opts) {
  const C = key === 'teambrawl' ? TeamBrawl : PORTED[key], r = C ? new C(key, fighters, rng, opts) : new ModeRules(key, fighters, rng), M = MINIS[opts?.mini];
  if (M?.mode === key) { r.mini = M; M.set?.(r); }      // a mini game: the same rules with short numbers (minis.js)
  return r;
}

// deathmatch.py: 'Kills to Win Per Player' default 5, times the largest team (1 in free-for-all)
export const DM = { killsPerPlayer: 5, respawn: 3.0 };            // _gameactivity.respawn_player: team of 1 -> 3.0 s
// kingofthehill.py: 'Hold Time' default 30, ticks once a second; flag region sphere scale 1.8
export const KOTH = { hold: 30, tick: 1.0, radius: 1.8, respawn: 3.0 };
// meteorshower.py: meteor_time starts 2.0, *0.9 every 5 s (>2 players) or 2.5 s; first cluster after 3 s;
// each cluster 1-2 bombs 0.1 s apart, next one in (1 + 0.2 r) * meteor_time
export const METEOR = { start: 2.0, decay: 0.9, decayEvery: [5.0, 2.5], firstDelay: 3.0, minTime: 0.01 };

export class ModeRules {
  /** @param key mode key, @param fighters fighter list (only identity, .alive, .state, .lives are read) */
  constructor(key, fighters, rng) {
    this.key = ['elimination', 'deathmatch', 'koth', 'meteor'].includes(key) ? key : 'elimination';
    this.fighters = fighters;
    this.rng = rng || { next: rnd };
    this.score = new Map(fighters.map((f) => [f, 0]));
    this.events = [];
    if (this.key === 'deathmatch') this.toWin = DM.killsPerPlayer * 1;
    if (this.key === 'koth') { this.hold = KOTH.hold; this.remaining = new Map(fighters.map((f) => [f, KOTH.hold])); this.tickT = KOTH.tick; this.holder = null; this.flagState = 'new'; }
    if (this.key === 'meteor') { this.meteorTime = METEOR.start; this.decayT = METEOR.decayEvery[fighters.length > 2 ? 0 : 1]; this.dropT = METEOR.firstDelay; this.deathT = new Map(); this.clock = 0; }
  }

  get respawns() { return this.key === 'deathmatch' || this.key === 'koth'; }
  get respawnTime() { return this.key === 'deathmatch' ? DM.respawn : this.key === 'koth' ? KOTH.respawn : null; }
  get lives() { return this.respawns ? 99 : this.key === 'meteor' ? 1 : this.mini?.lives ?? null; }   // null: the lobby's lives setting
  get powerups() { return this.key !== 'meteor'; }
  get teams() { return false; }
  get coop() { return false; }
  setup(env) { this.env = env; }
  canRespawn() { return true; }
  spawnFor() { return null; }
  botGoal() { return null; }
  /** meteorshower.spawn_player: connect_controls_to_player(enable_punch=False, enable_bomb=False, enable_pickup=False) */
  mask(inp) { if (this.key === 'meteor') { inp.punch = false; inp.bomb = false; inp.grab = false; } return inp; }

  /** deathmatch.py PlayerDiedMessage: a kill on another team scores 1; killing yourself loses one (never below 0) */
  onDied(f, killer) {
    if (this.key === 'meteor') this.deathT.set(f, this.clock);
    if (this.key !== 'deathmatch' || !killer) return;
    if (killer === f) { this.score.set(f, Math.max(0, this.score.get(f) - 1)); this.events.push({ type: 'selfkill', f }); return; }
    this.score.set(killer, this.score.get(killer) + 1);
    this.events.push({ type: 'kill', f: killer, score: this.score.get(killer), of: this.toWin });
  }

  /** fighters standing inside the hill (alive, not knocked out: 'flying heads shouldn't win the game') */
  _updateFlag(inHill) {
    const holders = this.fighters.filter((f) => f.alive && f.state === 'normal' && inHill(f));
    const prev = this.flagState;
    if (holders.length > 1) { this.flagState = 'contested'; this.holder = null; }
    else if (holders.length === 1) { this.flagState = 'held'; this.holder = holders[0]; }
    else { this.flagState = 'uncontested'; this.holder = null; }
    if (prev !== this.flagState || (this.flagState === 'held' && this._lastHolder !== this.holder)) this.events.push({ type: 'swip', state: this.flagState, f: this.holder });
    this._lastHolder = this.holder;
  }

  /**
   * One sim step while the round is being fought. ctx: { inHill(f), dropBomb(), timeUp }.
   * Returns undefined while the round goes on, else { winner } (winner may be null: a draw).
   */
  step(dt, ctx) {
    const alive = this.fighters.filter((f) => f.lives > 0 || f.alive);
    if (this.key === 'elimination') {
      if (alive.length <= 1) return { winner: alive[0] || null };
      if (ctx.timeUp) return { winner: [...alive].sort((a, b) => b.lives - a.lives || b.hp - a.hp)[0] };
      return;
    }
    if (this.key === 'deathmatch') {
      for (const [f, s] of this.score) if (s >= this.toWin) return { winner: f };
      if (ctx.timeUp) return { winner: this._best((f) => this.score.get(f)) };
      return;
    }
    if (this.key === 'koth') {
      this._updateFlag(ctx.inHill);
      this.tickT -= dt;
      if (this.tickT <= 0) {
        this.tickT += KOTH.tick;
        this._updateFlag(ctx.inHill);
        const h = this.holder;
        if (h) {
          const r = Math.max(0, this.remaining.get(h) - 1);
          this.remaining.set(h, r);
          this.score.set(h, this.hold - r);
          this.events.push({ type: 'tick', f: h, remaining: r });
          if (r <= 0) return { winner: h };
        }
      }
      if (ctx.timeUp) return { winner: this._best((f) => this.hold - this.remaining.get(f)) };
      return;
    }
    // meteor shower
    this.clock += dt;
    this.decayT -= dt;
    if (this.decayT <= 0) { this.decayT += METEOR.decayEvery[this.fighters.length > 2 ? 0 : 1]; this.meteorTime = Math.max(METEOR.minTime, this.meteorTime * METEOR.decay); }
    this.dropT -= dt;
    if (this.dropT <= 0) {
      const n = 1 + Math.floor(this.rng.next() * 2);   // random.randrange(1, 3)
      for (let i = 0; i < n; i++) ctx.dropBomb(i * 0.1);
      this.dropT = (1.0 + 0.2 * this.rng.next()) * this.meteorTime;
    }
    // _check_end_game: free-for-all ends when one (or no) player is left
    const living = this.fighters.filter((f) => f.alive || f.lives > 0);
    if (living.length <= 1 && this.clock > 1) {
      for (const f of this.fighters) this.score.set(f, Math.round((this.deathT.has(f) ? this.deathT.get(f) : this.clock + 1) + (this.deathT.has(f) ? 0 : 50)));
      return { winner: living[0] || this._best((f) => this.score.get(f)) };
    }
    if (ctx.timeUp) return { winner: this._best((f) => (this.deathT.has(f) ? this.deathT.get(f) : 1e9)) };
  }

  /** highest value wins; a tie at the top is a draw (null) */
  _best(val) {
    const s = [...this.fighters].sort((a, b) => val(b) - val(a));
    if (!s.length) return null;
    if (s.length > 1 && val(s[0]) === val(s[1])) { const v = val(s[0]), L = s.filter((f) => val(f) === v); this.tied = L.length < s.length ? L : null; return null; }      // (mini games: a star for each of them)
    return s[0];
  }

  /** a short line for the HUD card under a fighter */
  cardText(f) {
    if (this.key === 'deathmatch') return `${this.score.get(f)}/${this.toWin}`;
    if (this.key === 'koth') return `${this.remaining.get(f)}s`;
    return '';
  }
  drain() { const e = this.events; this.events = []; return e; }
}

/** 2 VS 2: the knock-out round for teams (who is with whom: sides() in modeCatalog.js). Each side has its half of the floor */
export class TeamBrawl extends ModeRules {
  constructor(key, fighters, rng) { super('elimination', fighters, rng); this.key = 'teambrawl'; this.kind = 'team'; }
  get teams() { return true; }
  /** a mate's fists, bombs and weapons go through you: only the arena's machine does not know who is with whom */
  get mates() { return true; }
  /** team 0 starts on the left, team 1 on the right, the two mates side by side */
  start(f, spawns) { const L = [...spawns].sort((a, b) => (f.team ? b.x - a.x : a.x - b.x) || a.z - b.z).slice(0, 2); return L[this.fighters.filter((o) => o.team === f.team).indexOf(f) % L.length]; }
  /** how many lives each side still has */
  get teamScore() { const n = [0, 0]; for (const f of this.fighters) n[f.team] += Math.max(0, f.lives); return n; }
  step(dt, ctx) {
    const sum = [0, 0]; for (const f of this.fighters) if (f.alive || f.lives > 0) sum[f.team] += 1e4 + f.lives * 1e4 + (f.alive ? f.hp : 0); if (sum[0] && sum[1] && !ctx.timeUp) return; if (sum[0] === sum[1]) return { winner: null };
    const team = sum[0] > sum[1] ? 0 : 1; return { winner: this.fighters.filter((f) => f.team === team).sort((a, b) => b.alive - a.alive || b.hp - a.hp || a.slot - b.slot)[0], team };
  }
}
