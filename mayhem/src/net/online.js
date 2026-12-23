// PLAY ONLINE: a room for two. One opens it and sends the link, the other opens the link; both choose a fighter; the one
// who opened the room chooses the mode and starts. During a match both computers simulate everything (lockstep.js).
// Every half second they compare a fingerprint of the world: if they ever differ, the round starts again from one seed.
import { Lockstep } from './lockstep.js';
import { hostWire, joinWire, localWire, newCode, cleanCode } from './transport.js';
import { dice } from '../core/rng.js';
import { loadOdeSpaz } from '../game/odeSpaz.js';
import { CHARACTERS } from '../game/assets.js';
import { mixOf, charDef } from '../game/mix.js';
import { botLook } from '../game/workshop.js';
import { PLAYER_COLORS } from '../game/game.js';
import { MODES, MODE_KEYS } from '../game/modeCatalog.js';
import { Bot } from '../game/ai.js';
import { BOSSES } from '../game/road.js';

const CHAR_KEYS = Object.keys(CHARACTERS), DT = 1 / 60, CHECK = 30, BUILD = import.meta.env?.VITE_SOURCE || 'dev';      // the same source on both sides (vite.config.js)
const RULES = ['mode', 'boss', 'party', 'lives', 'roundsToWin', 'roundTime', 'botSkill', 'twists', 'replays', 'fistsOnly', 'stopMotion'];
export const cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 10);
const int = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);

export class Online {
  constructor(game, ui) { this.g = game; this.ui = ui; game.net = this; this.state = 'off'; this.on = false; this.me = 0; this.q = new URLSearchParams(location.search); this.slots = [this._slot(), null]; this.opts = { mode: 0, boss: 0, bots: 2, lives: 2, rounds: 2 }; this.rtt = 0.08; }
  _slot() { let s = {}; try { s = JSON.parse(localStorage.getItem('mayhem.online') || '{}'); } catch { /* private mode */ } return this._cleanSlot(s); }
  _cleanSlot(s) { s = s || {}; return { char: int(s.char, CHAR_KEYS.length), mix: mixOf(s.mix) ? s.mix : '', pal: int(s.pal, 6), name: cleanName(s.name), ready: !!s.ready }; }
  _cleanOpts(o) { o = o || {}; return { mode: Number.isInteger(o.mode) && o.mode >= -2 && o.mode < MODE_KEYS.length ? o.mode : 0, boss: int(o.boss, BOSSES.length), bots: int(o.bots, 3), lives: Math.max(1, int(o.lives, 5)), rounds: Math.max(1, int(o.rounds, 4)) }; }
  get mine() { return this.slots[this.me]; }

  // ------------------------------------------------------------------ the room
  host() { this.leave(true); this.me = 0; this.code = newCode(); if (this.q.get('net') === 'local') this.code = cleanCode(this.q.get('code')) || this.code; this.slots = [{ ...this._slot(), ready: false }, null]; this.state = 'opening'; this._wire(this.q.get('net') === 'local' ? localWire(this.code, true, this._bad()) : hostWire(this.code)); }
  join(code) { this.leave(true); this.me = 1; this.code = cleanCode(code); if (this.code.length < 5) { this._fail('The code has 5 letters'); return; } this.slots = [null, { ...this._slot(), ready: false }]; this.state = 'joining'; this._wire(this.q.get('net') === 'local' ? localWire(this.code, false, this._bad()) : joinWire(this.code)); }
  _bad() { return { lag: +(this.q.get('lag') || 0), loss: +(this.q.get('loss') || 0) }; }
  _wire(w) {
    this.w = w; this.pings = []; const mine = (fn) => (...a) => { if (this.w === w) fn(...a); };
    this.score = [0, 0]; w.onReady = mine(() => { if (this.state === 'opening') { this.state = 'waiting'; this._ui(); } });
    w.onOpen = mine(() => { this.state = 'room'; this.lastHeard = performance.now(); this._ctl({ k: 'hi', v: BUILD, slot: this.mine, opts: this.me ? undefined : this.opts }); this._ping(); this._ui(); this.g.audio.play('round_start', { vol: 0.6 }); });
    w.onMsg = mine((lane, d) => { this.lastHeard = performance.now(); if (lane === 'in') { if (d?.m === this.matchId) this.ls?.receive(d); } else this._hear(d); });
    w.onClose = mine(() => this._lost());
    w.onError = mine((type) => { if (type === 'unavailable-id' && !this.me) { this.host(); return; } this._fail({ 'peer-unavailable': 'No open room with this code. Is your friend still on the room screen?', network: 'Cannot reach the meeting server. Check the internet.', timeout: 'Could not connect. Try again, or try another network (wifi instead of mobile data).' }[type] || 'Connection problem (' + type + ')'); });
    this._ui();
  }
  _ctl(m) { this.w?.send('ctl', m); }
  _ping() { clearInterval(this.pinger); let was = performance.now(); this.pinger = setInterval(() => { const now = performance.now(); if (now - was > 4000) this.lastHeard = Math.max(this.lastHeard, now - 5000); was = now; this._ctl({ k: 'ping', t: now }); if (now - this.lastHeard > (this.on ? 20000 : 120000)) this._lost(); }, 1000); /* in the room somebody may be away in the chat app, sending the link; a page that slept itself has not lost anybody */ }
  _hear(m) {
    if (!m || typeof m !== 'object') return; const host = !this.me;
    switch (m.k) {
      case 'hi': if (m.v !== BUILD) { this._fail('You two have different versions of the game. Both: refresh the page.', true); return; } this.slots[1 - this.me] = this._cleanSlot(m.slot); if (!host && m.opts) this.opts = this._cleanOpts(m.opts); break;
      case 'slot': this.slots[1 - this.me] = this._cleanSlot(m.slot); this.g.audio.play('ui_hover'); break;
      case 'opts': if (!host) this.opts = this._cleanOpts(m.opts); break;
      case 'ping': this._ctl({ k: 'pong', t: m.t }); return;
      case 'pong': { const r = (performance.now() - m.t) / 1000; if (r >= 0 && r < 5) { const P = (this.pings ||= []); P.push(r); if (P.length > 9) P.shift(); this.rtt = [...P].sort((a, b) => a - b)[P.length >> 2]; }   /* a quarter up from the best: a page busy loading makes the slow ones */ if (this.state === 'room') this.ui.onlinePing?.(); return; }
      case 'load': if (!host) this._load(m.cfg); return;
      case 'ready': this.theirReady = m.m; this._begin(); return;
      case 'sum': (this.theirs ||= new Map()).set(m.t, m.h); this._compare(m.t); return;
      case 'bye': this._lost(true); return;
      default: return;
    }
    this._ui();
  }
  /** a match of this room is over: one more for whoever won it (a bot's win is nobody's) */
  scored(w, team) { const i = team !== undefined ? this.g.fighters.find((f) => f.team === team && f.slot < 2)?.slot : w?.slot; if (i < 2 && !(team !== undefined && this.g.fighters[0].team === this.g.fighters[1].team)) this.score[i]++; }
  setSlot(p) { Object.assign(this.mine, p); this.mine.pal = this.g.album.turn(CHAR_KEYS[this.mine.char], this.mine.pal); try { localStorage.setItem('mayhem.online', JSON.stringify({ ...this.mine, ready: false })); } catch { /* private mode */ } this._ctl({ k: 'slot', slot: this.mine }); this._ui(); }
  setOpts(p) { if (this.me) return; Object.assign(this.opts, p); this._ctl({ k: 'opts', opts: this.opts }); this._ui(); }
  _ui() { if (!this.on && this.state !== 'loading') this.ui.onlineRoom(); }
  _fail(text, drop) { this.w?.close(); this.w = null; clearInterval(this.pinger); this.state = 'off'; this.error = text; if (drop) this.slots[1 - this.me] = null; this.ui.onlineRoom(); }
  leave(quiet) { this._ctl({ k: 'bye' }); const w = this.w; this.w = null; if (w) setTimeout(() => w.close(), 150); clearInterval(this.pinger); this._stop(); this.state = 'off'; this.error = ''; if (!quiet) { this.g.match = null; this.ui.title(); } }
  /** the friend is gone: in a match a bot takes his place and it goes on; in the room, back to waiting */
  _lost(said) {
    if (this.state === 'off') return; const name = this.slots[1 - this.me]?.name || 'Your friend', w = this.w; this.w = null; w?.close(); clearInterval(this.pinger);
    if (this.on) {
      const g = this.g, f = g.fighters.find((x) => x.slot === 1 - this.me && !x.enemy), mine = g.fighters.find((x) => x.slot === this.me && !x.enemy); this._stop(true);
      if (f) { g.devices.delete(f); f.isBot = true; g.bots.set(f, new Bot(f, g, 0.6, g.bots.size)); if (g.match?.pick?.who === f) g.match.pick.bot = true; }
      if (mine) g.devices.set(mine, 'all'); if (g.match) g.match.players = g.match.players.map((p, i) => (i === 1 - this.me ? { ...p, isBot: true } : i === this.me ? { ...p, device: 'all' } : p));
      this.state = 'off'; this.ui.netNote(`${name} left: a bot plays on`, 4); if (this.ui.mode === 'netmenu') this.ui.closeNetMenu(); if (this.ui.mode === 'results') this.ui.results(g.results?.() ?? this.ui.lastResults); return;
    }
    this._fail(`${name} ${said ? 'left the room' : 'lost the connection'}`, true);
  }

  // ------------------------------------------------------------------ a match
  _config() {
    const o = this.opts, S = this.g.settings, party = o.mode === -1, road = o.mode === -2; let list; if (party) { this.g.newParty(); list = this.g.party.slice(); }
    return { m: Date.now() % 1e9, seed: crypto.getRandomValues(new Uint32Array(1))[0], delay: Math.max(3, Math.min(20, Math.ceil(this.rtt / 2 / DT) + (this.w?.kind === 'relay' ? 5 : 2))), slots: this.slots.map((s) => this._cleanSlot(s)), bots: o.bots, list,
      rules: { mode: party ? list[0] : road ? 'giantroad' : MODE_KEYS[o.mode], boss: int(o.boss, BOSSES.length), party, lives: o.lives, roundsToWin: party ? 5 : road ? 1 : o.rounds, roundTime: 120, botSkill: S.botSkill, twists: S.twists, replays: S.replays, fistsOnly: false, stopMotion: 24 } };
  }
  /** the host's START */
  start() { if (this.me || this.state !== 'room' || !this.slots[1]) return; const cfg = this._config(); this._ctl({ k: 'load', cfg }); this._load(cfg); }
  async _load(cfg) {
    if (!cfg?.rules || !MODES[cfg.rules.mode] || this.state !== 'room') return; this.cfg = cfg; this.matchId = cfg.m; this.state = 'loading'; this.ready = false; this.ui.netNote('GET READY…', 30);
    this.wasm ||= await fetch(`${import.meta.env?.BASE_URL ?? '/'}ode/ode.wasm`).then((r) => r.arrayBuffer()); const ode = await loadOdeSpaz(this.wasm.slice(0)); if (this.matchId !== cfg.m || !this.w) return;
    this.freshOde = ode; this.ls = new Lockstep(this.me, Math.max(2, Math.min(20, cfg.delay | 0)), (p) => this.w?.send('in', { ...p, m: this.matchId })); this.ready = true; this._ctl({ k: 'ready', m: cfg.m }); this._begin();
  }
  _begin() {
    if (!this.ready || this.theirReady !== this.matchId || this.on) return; const g = this.g;
    this.keep = { rules: Object.fromEntries(RULES.map((k) => [k, g.settings[k]])), ode: g._odeWorld }; g._odeWorld = this.freshOde; this.on = true; this.state = 'match'; this.stallT = 0; this.acc = 0; this.sums = new Map(); this.theirs = new Map(); this.resyncs = 0; this.pend = null;
    this._deal(this.cfg); this.ui.netNote('', 0); this.last = performance.now();
  }
  /** a clean table, the same on both sides, and the cards from one seed */
  _deal(cfg, carry = null) {
    const g = this.g, C = (s, i, bot) => { const ck = s.mix || CHAR_KEYS[s.char]; return { name: s.name || (bot ? 'BOT ' + (i + 1) : 'P' + (i + 1)), charKey: ck, palette: charDef(ck).palettes[s.pal], pal: s.pal, color: PLAYER_COLORS[i], isBot: bot, device: bot ? null : 'net' + i }; };
    const players = cfg.slots.map((s, i) => C(this._cleanSlot(s), i, false)); for (let b = 0; b < int(cfg.bots, 3); b++) { const i = 2 + b; let s = ((cfg.seed >>> 0) % 2147483646 + 1 + b * 7919) % 2147483646 + 1; const look = botLook(() => ((s = (s * 48271) % 2147483647) / 2147483647), players.map((p) => p.charKey)); players.push(C({ char: Math.max(0, CHAR_KEYS.indexOf(look.char)), mix: mixOf(look.char) ? look.char : '', pal: look.pal }, i, true)); }      // from the seed: both see the same ones
    if (players[0].name === players[1].name) players[1].name += ' 2';
    for (const k of RULES) if (k in cfg.rules) g.settings[k] = cfg.rules[k]; g.setStopMotion(24); if (cfg.list) g.party = cfg.list.slice();
    g.rng.s = cfg.seed >>> 0 || 1; dice.s = (cfg.seed ^ 0x9e3779b9) >>> 0 || 1; g.time = 0; g.clock = 0; g._acc = 0; g._odeAcc = 0; g.hitStopT = 0; g.paused = false; g.events.length = 0; g.match = null; g.attract = false; g.bench = null;
    g.input.net = [{ mx: 0, mz: 0 }, { mx: 0, mz: 0 }]; g.startMatch(players, { carry }); this.ui.mode = 'match'; this.ui.nav = null; this.ui.show('hud');
  }
  _stop(goOn) {
    this.ls = null; this.ready = false; this.theirReady = null; if (!this.on) return; this.on = false; const g = this.g; g._last = performance.now(); this.ui.netNote('', 0); this.ui.closeNetMenu?.(true);
    if (!goOn) { Object.assign(g.settings, this.keep.rules); g._odeWorld = this.keep.ode; }
  }
  cmd(c) { this.ls?.cmd(c); }
  /** rematch (host): the same room, a new seed */
  rematch() { if (!this.me) this.cmd({ k: 'deal', cfg: this._config() }); }
  toRoom() { this.cmd({ k: 'room' }); }
  _run(c) {
    if (c.k === 'deal' && c.who === 0 && MODES[c.cfg?.rules?.mode]) { this.cfg = { ...c.cfg, m: this.matchId }; this._deal(this.cfg); } else if (c.k === 'pick') { const P = this.g.match?.pick; if (P && P.who.slot === c.who) P.choose(c.i); }
    else if (c.k === 'again' && c.who === 0) this._again(c); else if (c.k === 'room') { this._stop(); this.g.match = null; this.state = 'room'; for (const s of this.slots) if (s) s.ready = false; this.ui.title(true); this.ui.onlineRoom(); return true; }
  }
  local() { return this.ui.mode === 'netmenu' ? { mx: 0, mz: 0 } : this.g.input.read('all'); }

  /** once a drawn frame, instead of the game's own loop */
  raf(now) {
    const real = Math.min(0.25, Math.max(0, (now - this.last) / 1000)), g = this.g, L = this.ls; this.last = now; this.acc = Math.min(0.2, this.acc + real * L.pace); let n = 0;
    while (this.acc >= DT && n < 8 && this.on && this.ls === L) {
      if (!L.ready) break; this.acc -= DT; n++; L.sample(this.local()); this._tick(L);
    }
    if (!this.on || this.ls !== L) return;
    if (n) { this.stallT = 0; if (this.waiting) { this.waiting = false; this.ui.netNote('', 0); } } else { this.stallT += real; if (this.acc > 0.1) this.acc = 0.1; if ((this.resendT = (this.resendT || 0) + real) > 0.03) { this.resendT = 0; L.sample(this.local()); L.flush(); } this.ui.update(real); if (!this.on) return; if (this.stallT > 0.7 && !this.waiting) { this.waiting = true; this.ui.netNote('WAITING FOR YOUR FRIEND…', 60); } }
    if (n) g.render(Math.min(0.1, real));
  }
  _tick(L) {
    const g = this.g, { tick, inputs, cmds } = L.take(); for (const c of cmds) if (this._run(c)) return;
    g.input.net = inputs; g.frame(DT, false); g.scene.updateMatrixWorld();              // (whoever draws less often still has the same bones)
    if (tick % CHECK === 0) { const h = this.fingerprint(); this.sums.set(tick, h); for (const M of [this.sums, this.theirs]) for (const t of M.keys()) if (t < tick - 1200) M.delete(t); this._ctl({ k: 'sum', t: tick, h }); this._compare(tick); }
  }
  fingerprint() {
    const g = this.g; let h = 2166136261; const F = new Float64Array(1), U = new Uint32Array(F.buffer), mix = (v) => { F[0] = v; h = Math.imul(h ^ U[0], 16777619); h = Math.imul(h ^ U[1], 16777619); };
    mix(g.rng.s); mix(dice.s); mix(g.time); mix(g.match?.round || 0); for (const f of g.fighters) { const t = f.body.translation(), v = f.body.linvel(); mix(t.x); mix(t.y); mix(t.z); mix(v.x); mix(v.z); mix(f.hp); mix(f.clayN || 0); mix(f.lives); mix(f.yaw); } return h >>> 0;
  }
  _compare(t) {
    const a = this.sums?.get(t), b = this.theirs?.get(t); if (a === undefined || b === undefined || a === b || (this.mute || 0) > t) return; const m = this.g.match; this.resyncs++; this.mute = t + 240; console.warn('online: worlds differ at tick', t);
    if (!this.me) this.cmd({ k: 'again', seed: crypto.getRandomValues(new Uint32Array(1))[0], mode: this.g.settings.mode, round: m?.round || 1, wins: this.g.fighters.filter((f) => !f.enemy).map((f) => m?.wins.get(f) || 0) });
  }
  _again(c) { if (!MODES[c.mode]) return; this.mute = this.ls.tick + 240; this.sums.clear(); this.theirs.clear(); const cfg = { ...this.cfg, seed: c.seed, rules: { ...this.cfg.rules, mode: c.mode } }; this._deal(cfg, { round: Math.max(0, c.round - 1), wins: new Map(c.wins.map((w, i) => [i, w])), tot: new Map(), lastKos: new Map(), lastPicker: -1, lastTwist: null }); this.ui.netNote('BACK IN STEP: this round starts again', 2.5); }
}
export { cleanCode };
