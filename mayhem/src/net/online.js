// PLAY ONLINE: a room for two to four. One opens it and sends the link, the others open the link; everybody chooses a fighter;
// the one who opened the room chooses the game and starts. During a match every computer simulates everything (lockstep.js).
// Every half second they compare a fingerprint of the world: if they ever differ, the round starts again from one seed.
// Who opened the room keeps the seats (links): a friend whose line is cut dials again by himself and sits down where he was,
// the match waits for him that long; if he does not come a bot takes his place, and he is back in for the next match.
import { MINIS, STARS, isMini } from '../game/minis.js';
import { Lockstep } from './lockstep.js';
import { hostHub, joinWire, localHub, localJoin, newCode, cleanCode } from './transport.js';
import { dice } from '../core/rng.js';
import { cleanName } from '../core/names.js';
import { loadOdeSpaz } from '../game/odeSpaz.js';
import { CHARACTERS } from '../game/assets.js';
import { mixOf, charDef } from '../game/mix.js';
import { botLook } from '../game/workshop.js';
import { PLAYER_COLORS } from '../game/game.js';
import { MODES, MODE_KEYS, FIGHTS, SLOW_ROUNDS } from '../game/modeCatalog.js';
import { Bot } from '../game/ai.js';
import { pairFight, cleanPair, pairUp } from '../game/belt.js';
import { loadSet, cleanSet, settingsOf, botLevel, PLAIN } from '../game/options.js';
import { BOSSES } from '../game/road.js';

const CHAR_KEYS = Object.keys(CHARACTERS), DT = 1 / 60, CHECK = 30, BUILD = import.meta.env?.VITE_SOURCE || 'dev';      // the same source on both sides (vite.config.js)
const RULES = ['mode', 'tour', 'mini', 'boss', 'party', 'lives', 'roundsToWin', 'roundTime', 'botSkill', 'twists', 'cards', 'moments', 'kits', 'replays', 'fistsOnly', 'weapons', 'step', 'apart', 'slow', 'stopMotion', 'opt', 'bots'];
export { cleanName };
const int = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);

export const SEATS = 4, QUIET = 8, PATIENCE = 28, ROOM_PATIENCE = 120, STUCK = 45;        // seconds: silence that means a cut line, how long a match and a room wait, how long for somebody who is there but not playing
const ERRORS = { 'peer-unavailable': 'No open room with this code. Is your friend still on the room screen?', network: 'Cannot reach the meeting server. Check the internet.', timeout: 'Could not connect. Try again, or try another network (wifi instead of mobile data).' };
const token = () => newCode() + newCode() + newCode();

export class Online {
  constructor(game, ui) { this.g = game; this.ui = ui; game.net = this; this.state = 'off'; this.on = false; this.me = 0; this.links = []; this.out = new Set(); this.q = new URLSearchParams(location.search); this.own = this._slot(); this.slots = [this.own]; this.score = [0]; this.belt = null; this.opts = { mode: MODE_KEYS.indexOf('elimination'), stars: STARS, boss: 0, bots: 2, apart: false, set: ui?.set || loadSet() }; this.rtt = 0.08; }
  _slot() { let s = {}; try { s = JSON.parse(localStorage.getItem('mayhem.online') || '{}'); } catch { /* private mode */ } return this._cleanSlot(s); }
  _cleanSlot(s) { s = s || {}; return { char: int(s.char, CHAR_KEYS.length), mix: mixOf(s.mix) ? s.mix : '', pal: int(s.pal, 6), name: cleanName(s.name), ready: !!s.ready, away: !!s.away }; }
  _cleanOpts(o) { o = o || {}; return { mode: Number.isInteger(o.mode) && o.mode >= -2 && o.mode < MODE_KEYS.length ? o.mode : MODE_KEYS.indexOf('elimination'), stars: Math.max(1, Math.min(5, int(o.stars, 6) || STARS)), boss: int(o.boss, BOSSES.length), bots: int(o.bots, 3), apart: !!o.apart, set: cleanSet(o.set) }; }
  get mine() { return this.own; }
  /** the wire to the host, or to the first friend */
  get w() { return this.links[0]?.w || null; }
  get theirs() { return this.links[0]?.sums || new Map(); }
  get overRelay() { return this.links.some((l) => l.w?.kind === 'relay'); }
  /** who came while the others were fighting */
  get queue() { return this.guest ? [] : this.links.filter((l) => l.token && l.seat < 0).map((l) => l.slot.name || 'A friend'); }
  /** 2 VS 2 is always two and two: bots take every free place */
  get duo() { return this.opts.mode === MODE_KEYS.indexOf('teambrawl'); }
  get bots() { return Math.min(this.duo ? SEATS : this.opts.bots, SEATS - this.slots.length); }
  at(seat) { return this.links.find((l) => l.seat === seat); }
  nameOf(seat) { return this.slots[seat]?.name || (seat ? 'P' + (seat + 1) : 'YOUR FRIEND'); }

  // ------------------------------------------------------------------ the room
  _fresh(guest) { this.leave(true); this.guest = guest; this.me = guest ? 1 : 0; this.own = { ...this._slot(), ready: false }; this.notice = ''; this.lostT = 0; this.pendRoom = this.pendLoad = null; this.score = [0]; this.belt = null; clearInterval(this.beat); let was = performance.now(); this.beat = setInterval(() => { const now = performance.now(), slept = now - was > 4000; was = now; if (!slept) this._second(); }, 1000); /* a page that slept itself has not lost anybody */ }
  _bad() { return { lag: +(this.q.get('lag') || 0), loss: +(this.q.get('loss') || 0) }; }
  get _local() { return this.q.get('net') === 'local'; }
  host() {
    if (this.ui?.set) this.opts = { ...this._cleanOpts(this.opts), set: this.ui.set };      // (a room he was a guest in had its own)
    this._fresh(false); this.code = newCode(); if (this._local) this.code = cleanCode(this.q.get('code')) || this.code; this.slots = [this.own]; this.state = 'opening';
    const H = (this.hub = this._local ? localHub(this.code, this._bad()) : hostHub(this.code)), mine = (fn) => (...a) => { if (this.hub === H) fn(...a); };
    H.onReady = mine(() => { if (this.state === 'opening') { this.state = 'waiting'; this._ui(); } }); H.onError = mine((t) => { if (this.state !== 'opening') return; if (t === 'unavailable-id') this.host(); else this._fail(ERRORS[t] || 'Connection problem (' + t + ')'); });
    H.onGuest = mine((w) => { const l = this._newLink(-1); this.links.push(l); this._wire(l, w); }); this._ui();
  }
  join(code) {
    this._fresh(true); this.code = cleanCode(code); if (this.code.length < 5) { this._fail('The code has 5 letters'); return; } this.token = token(); this.slots = []; this.state = 'joining'; try { localStorage.setItem('mayhem.room', this.code); } catch { /* private mode */ }
    const l = this._newLink(0); this.links = [l]; this._dial(l); this._ui();
  }
  _newLink(seat) { return { seat, token: null, slot: this._cleanSlot(null), quiet: 0, pings: [], rtt: 0.08, sums: new Map(), score: 0, ready: null }; }
  _dial(l) { this._wire(l, this._local ? localJoin(this.code, this._bad()) : joinWire(this.code)); }
  _wire(l, w) {
    l.w = w; l.quiet = 0; const mine = (fn) => (...a) => { if (l.w === w && this.links.includes(l)) fn(...a); };
    w.onOpen = mine(() => { l.quiet = 0; this._ctl({ k: 'hi', v: BUILD, slot: this.guest ? this.own : undefined, token: this.guest ? this.token : undefined, m: this.on ? this.matchId : 0 }, l); });
    w.onMsg = mine((lane, d) => { l.quiet = 0; if (lane === 'in') { if (d?.m === this.matchId) this.ls?.receive(l.seat, d); } else this._hear(l, d); });
    w.onClose = mine(() => this._cut(l));
    w.onError = mine((t) => { w.close(); l.w = null; if (this.state === 'joining' && !this.lostT) this._fail(ERRORS[t] || 'Connection problem (' + t + ')'); });      // (while he is coming back _second dials again)
  }
  _ctl(m, l = this.links[0]) { l?.w?.send('ctl', m); }
  _all(m) { for (const l of this.links) if (l.seat >= 0) this._ctl(m, l); }
  /** the line is gone, the friend perhaps not */
  _cut(l) {
    if (this.guest) { if (this.state === 'joining' && !this.lostT) { this._fail('Could not connect. Try again.'); return; } this.lostT ||= 1; l.w?.close(); l.w = null; this._ui(); return; }
    if (!l.token) { this._unlink(l); return; } l.w = null; if (this.state === 'loading' && l.seat > 0) { this._drop(l); return; } this._sync();
  }
  _unlink(l) { const w = l.w; l.w = null; this.links = this.links.filter((x) => x !== l); if (w) setTimeout(() => w.close(), 200); }
  /** once a second, while this page is awake */
  _second() {
    if (this.state === 'off') return; const now = performance.now(), wait = this.on ? PATIENCE : ROOM_PATIENCE;
    for (const l of [...this.links]) { l.quiet++; if (l.w?.open) this._ctl({ k: 'ping', t: now }, l); }
    if (this.guest) {
      const l = this.links[0]; if (!l || this.state === 'joining' && !this.lostT) return; if (!this.lostT && l.quiet >= (this.on ? QUIET : 60)) this._cut(l);
      if (this.lostT && ++this.lostT > wait + 6) { this._hostGone(); return; } if (this.lostT && !l.w && navigator.onLine !== false) this._dial(l);
    } else {
      let change = false; for (const l of [...this.links]) { if (!l.token) { if (l.quiet > 40) this._unlink(l); continue; } const away = !l.w || l.quiet >= QUIET; if (away !== !!l.away) { l.away = away; change = true; } if (l.quiet > wait) { this._drop(l); change = true; } }
      if (this.state === 'loading' && ++this.loadT > 45) { this._abort(); return; } if (change) this._sync(); if (this.on && ++this.beats % 4 === 0) this._setDelay();
    }
  }
  _hear(l, m) {
    if (!m || typeof m !== 'object') return;
    if (m.k === 'ping') { this._ctl({ k: 'pong', t: m.t }, l); return; }
    if (m.k === 'pong') { const r = (performance.now() - m.t) / 1000, P = l.pings; if (r >= 0 && r < 5) { P.push(r); if (P.length > 9) P.shift(); l.rtt = [...P].sort((a, b) => a - b)[P.length >> 2]; this.rtt = Math.max(...this.links.map((x) => x.rtt)); } /* a quarter up from the best: a page busy loading makes the slow ones */ if (this.state === 'room') this.ui.onlinePing?.(); return; }
    if (m.k === 'sum') { l.sums.set(m.t, m.h); this._compare(l, m.t); return; }
    if (this.guest) this._fromHost(l, m); else this._fromGuest(l, m);
  }
  _fromHost(l, m) {
    switch (m.k) {
      case 'hi': if (m.v !== BUILD) this._fail('You two have different versions of the game. Both: refresh the page.'); return;
      case 'full': this._fail('This room is full: four are in it'); return;
      case 'bye': this._hostGone(true); return;
      case 'back': this.lostT = 0; this.ls?.flush(); return;
      case 'delay': if (this.ls) this.ls.delay = Math.max(2, Math.min(24, m.d | 0)); return;
      case 'queue': this.lostT = 0; this.pendRoom = this.pendLoad = null; if (this.on || this.state === 'loading') { this._stop(); this.g.match = null; this.ui.title(true); } this.state = 'queue'; this.own.ready = false; this.ui.netNote('', 0); this._ui(); return;
      case 'room': if (this.on) this.pendRoom = m; else this._room(m); return;
      case 'load': if (this.on) this.pendLoad = m.cfg; else this._load(m.cfg); return;
      case 'go': if (m.m === this.matchId && this.ready) this._begin(); return;
      default:
    }
  }
  /** what the host says the room looks like */
  _room(m) {
    if (!Array.isArray(m.slots) || !(m.you > 0 && m.you < m.slots.length && m.slots.length <= SEATS)) return; const first = this.state === 'joining' || this.state === 'queue', n = this.slots.length; if (this.state === 'loading') { this._stop(); this.ui.netNote('', 0); } this.lostT = 0; this.me = m.you; this.own.away = false;
    this.slots = m.slots.map((s, i) => (i === this.me ? this.own : this._cleanSlot(s))); this.opts = this._cleanOpts(m.opts); this.score = this.slots.map((_, i) => int(m.score?.[i], 1000)); this.belt = m.belt && m.belt.seat >= 0 && m.belt.seat < this.slots.length ? { seat: int(m.belt.seat, SEATS), n: int(m.belt.n, 1000) } : null; this.state = 'room'; if (first || n < this.slots.length) this.g.audio.play('round_start', { vol: 0.6 }); this._ui();
  }
  _fromGuest(l, m) {
    switch (m.k) {
      case 'hi': {
        if (m.v !== BUILD || typeof m.token !== 'string') { this.notice = 'Somebody with a different version knocked. Both: refresh the page.'; this._ui(); setTimeout(() => this._unlink(l), 1500); return; }
        const old = this.links.find((x) => x !== l && x.token === m.token); if (old && old.seat > 0 && this.state === 'loading') this._abort(); l.token = m.token; l.slot = this._cleanSlot(m.slot); l.slot.ready = false;
        if (old) { const live = this.on && old.seat > 0, same = m.m === this.matchId; l.seat = old.seat; l.score = old.score; l.wore = old.wore; l.sums = old.sums; this.links = this.links.filter((x) => x !== l); this.links[this.links.indexOf(old)] = l; const dead = old.w; old.w = null; if (dead) setTimeout(() => dead.close(), 200); /* his old chair, not a new one at the end */ if (live && same) { this._ctl({ k: 'back', m: m.m }, l); this.ls.flush(); this._setDelay(true); this.ui.netNote(`${this.nameOf(l.seat)} IS BACK`, 2); return; } if (live) { this._drop(l, true); return; } }
        else if (this.links.filter((x) => x.token).length > SEATS - 1) { l.token = null; this._ctl({ k: 'full' }, l); setTimeout(() => this._unlink(l), 1500); return; }
        if (this.on || this.state === 'loading') { l.seat = -1; this._ctl({ k: 'queue' }, l); this.ui.netNote(`${l.slot.name || 'A FRIEND'} WAITS FOR THE NEXT MATCH`, 3); return; }
        this.notice = ''; if (!old) this.g.audio.play('round_start', { vol: 0.6 }); this._seat(); this._sync(); return;
      }
      case 'slot': if (!l.token) return; l.slot = this._cleanSlot(m.slot); if (l.seat < 0) return; if (this.state === 'room') { this.slots[l.seat] = l.slot; this.g.audio.play('ui_hover'); this._sync(); } return;
      case 'ready': l.ready = m.m; this._go(); return;
      case 'bye': if (l.token) this._drop(l); else this._unlink(l); return;
      default:
    }
  }
  /** everybody who is here sits down, in the order they came */
  _seat() { const b = this.belt, L = this.links.filter((l) => l.token), h = b?.seat > 0 ? L.find((l) => l.wore) : null; if (b?.seat > 0) this.belt = h ? { seat: L.indexOf(h) + 1, n: b.n } : null;      /* who wears the belt keeps it on another chair; who leaves the room leaves it */ L.forEach((l, i) => { l.seat = i + 1; }); this.slots = [this.own, ...L.map((l) => l.slot)]; this.score = [this.score[0] || 0, ...L.map((l) => l.score)]; this.state = L.length ? 'room' : 'waiting'; }
  _sync() { if (this.guest || this.on || !['room', 'waiting'].includes(this.state)) return; for (const l of this.links) l.slot.away = !!l.away || !l.w; for (const l of this.links) if (l.seat > 0) this._ctl({ k: 'room', you: l.seat, slots: this.slots, opts: this.opts, score: this.score, belt: this.belt }, l); this._ui(); }
  /** one more match for whoever won it (a bot's win is nobody's, nor is one they won together) */
  scored(w, team) {
    for (const l of this.links) l.wore = this.belt?.seat === l.seat; const F = this.g.fighters, P = this.slots.map((_, i) => i).filter((i) => !this.out.has(i)), up = (i) => { this.score[i] = (this.score[i] || 0) + 1; const l = !this.guest && this.at(i); if (l) l.score = this.score[i]; };
    if (team === undefined) { if (P.includes(w?.slot)) up(w.slot); } else { const T = P.filter((i) => F[i]?.team === team); if (T.length < P.length) T.forEach(up); }
  }
  setSlot(p) { Object.assign(this.own, p); this.own.pal = this.g.album.turn(CHAR_KEYS[this.own.char], this.own.pal); try { localStorage.setItem('mayhem.online', JSON.stringify({ ...this.own, ready: false })); } catch { /* private mode */ } if (this.guest) this._ctl({ k: 'slot', slot: this.own }); else this._sync(); this._ui(); }
  /** the fighter this device plays from now on, everywhere */
  keep(s) { try { localStorage.setItem('mayhem.online', JSON.stringify({ ...this._slot(), char: s.char, mix: s.mix || '', pal: s.pal, ready: false })); } catch { /* private mode */ } }
  setOpts(p) { if (this.guest) return; if (p.set) p = { ...p, set: cleanSet({ ...this.opts.set, ...p.set }) }; Object.assign(this.opts, p); this._sync(); this._ui(); }
  _ui() { if (!this.on && this.state !== 'loading') this.ui.onlineRoom(); }
  _close() { const L = this.links, H = this.hub; this.links = []; this.hub = null; clearInterval(this.beat); setTimeout(() => { for (const l of L) l.w?.close(); H?.close(); }, 150); }
  _fail(text) { this._close(); this._stop(); this.state = 'off'; this.lostT = 0; this.error = text; this.slots = [this.own]; this.ui.netNote('', 0); this.ui.onlineRoom(); }
  leave(quiet) { for (const l of this.links) this._ctl({ k: 'bye' }, l); this._close(); this._stop(); this.state = 'off'; this.lostT = 0; this.error = ''; if (!quiet) { this.g.match = null; this.ui.title(); } }
  /** host: a friend is out, for good or (later) until the next match */
  _drop(l, later) {
    const seat = l.seat, live = this.on && seat > 0; if (later) { l.seat = -1; l.slot.ready = false; this._ctl({ k: 'queue' }, l); } else this._unlink(l);
    if (live) { this.ls.end(seat); this.ls.cmd({ k: 'gone', seat }); } else if (this.state === 'loading' && seat > 0) this._abort(); else if (!this.on && seat > 0) { this.notice = `${l.slot.name || 'Your friend'} left the room`; this._seat(); this._sync(); this._ui(); }
  }
  /** a guest without a host: in a match bots take the other places and it goes on for him alone */
  _hostGone(said) {
    const name = this.nameOf(0); if (!this.on) { this._fail(`${name} ${said ? 'closed the room' : 'lost the connection'}`); return; } this._close();
    for (let i = 0; i < this.slots.length; i++) if (i !== this.me && !this.out.has(i)) this._toBot(i);
    const g = this.g, mine = g.fighters.find((x) => x.slot === this.me && !x.enemy); this._stop(true); if (mine) g.devices.set(mine, 'all'); if (g.match) g.match.players = g.match.players.map((p, i) => (i === this.me ? { ...p, device: 'all' } : p));
    this.state = 'off'; this.lostT = 0; this.ui.netNote(`${name} left: bots play on`, 4); if (this.ui.mode === 'netmenu') this.ui.closeNetMenu(); if (this.ui.mode === 'results') this.ui.results(g.results?.() ?? this.ui.lastResults);
  }
  /** on the same tick everywhere: this seat is a bot from now on */
  _toBot(seat) {
    const g = this.g, f = g.fighters.find((x) => x.slot === seat && !x.enemy); this.out.add(seat); if (!f || f.isBot) return; g.devices.delete(f); f.isBot = true; { const V = botLevel(g.settings), b = new Bot(f, g, V?.skill ?? 0.6, g.bots.size); b.sharp = V?.sharp ?? 0; g.bots.set(f, b); } if (g.match?.pick?.who === f) g.match.pick.bot = true;
    if (g.match) g.match.players = g.match.players.map((p, i) => (i === seat ? { ...p, isBot: true } : p));
  }

  // ------------------------------------------------------------------ a match
  /** ticks from a press to its use: the way from the slowest friend through this computer to the next slowest */
  _delay() { const r = this.links.filter((l) => l.seat > 0).map((l) => l.rtt / 2).sort((a, b) => b - a); return Math.max(3, Math.min(24, Math.ceil(((r[0] || 0) + (r[1] || 0)) / DT) + (this.overRelay ? 5 : 2))); }
  /** the line got worse (a friend came back another way) or much better: everybody follows */
  _setDelay(now) { const d = this._delay(), L = this.ls; if (!L || !(now || d > L.delay + 1 || d < L.delay - 4)) return; L.delay = d; this._all({ k: 'delay', d }); }
  _config() {
    const o = this.opts, S = this.g.settings, party = o.mode === -1, road = o.mode === -2; let list; if (party) { this.g.newParty(); list = this.g.party.slice(); }
    return { m: Date.now() % 1e9, seed: crypto.getRandomValues(new Uint32Array(1))[0], delay: this._delay(), slots: this.slots.map((s) => this._cleanSlot(s)), bots: this.duo ? 2 : o.bots, list, two: this.duo && !o.apart && this.slots.length === 2 ? pairFight(this.g.belt, o.set.bots) : null,
      rules: { ...(party || road ? { ...PLAIN, lives: 1, bots: o.set.bots } : settingsOf(o.set)), step: this.g.steps.level, tour: Math.floor(Math.random() * 24), mode: party ? MINIS[list[0]].mode : road ? 'giantroad' : MODE_KEYS[o.mode], boss: int(o.boss, BOSSES.length), party, mini: party ? list[0] : null, ...(road ? { lives: o.set.lives } : {}), roundsToWin: party ? o.stars : road ? 1 : Math.min(o.set.rounds, FIGHTS.find((f) => f.k === MODE_KEYS[o.mode])?.rounds || 9, o.set.slow ? SLOW_ROUNDS : 9), botSkill: S.botSkill, twists: S.twists, replays: S.replays, fistsOnly: false, apart: this.duo && !!o.apart, stopMotion: 24 } };
  }
  get canStart() { return !this.guest && this.state === 'room' && this.slots.length > 1 && this.slots.every((s) => s.ready && !s.away); }
  /** the host's START */
  start() { if (this.guest || this.state !== 'room' || this.slots.length < 2) return; for (const l of this.links) l.ready = null; const cfg = this._config(); this._all({ k: 'load', cfg }); this._load(cfg); }
  async _load(cfg) {
    if (!cfg?.rules || !MODES[cfg.rules.mode] || !Array.isArray(cfg.slots) || cfg.slots.length > SEATS || this.me >= cfg.slots.length || this.state !== 'room') return; this.cfg = cfg; this.matchId = cfg.m; this.state = 'loading'; this.loadT = 0; this.ready = false; this.ui.netNote('GET READY…', 60);
    let ode; try { await this.g.assets.all(); this.wasm ||= await fetch(`${import.meta.env?.BASE_URL ?? '/'}ode/ode.wasm`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); ode = await loadOdeSpaz(this.wasm.slice(0)); } catch { if (this.matchId === cfg.m && this.state === 'loading') { if (this.guest) this._fail('The game could not finish loading. Try again.'); else this._abort(); } return; }
    if (this.matchId !== cfg.m || this.state !== 'loading') return; for (const l of this.links) l.sums = new Map();
    this.freshOde = ode; this.ls = new Lockstep(this.me, Math.max(2, Math.min(24, cfg.delay | 0)), (p, to) => this.at(to)?.w?.send('in', { ...p, m: this.matchId }), cfg.slots.length); this.ready = true; if (this.guest) this._ctl({ k: 'ready', m: cfg.m }); else this._go();
  }
  /** host: everybody has loaded */
  _go() { if (this.guest || !this.ready || this.on || !this.links.every((l) => l.seat < 1 || l.ready === this.matchId)) return; this._all({ k: 'go', m: this.matchId }); this._begin(); }
  _abort() { if (this.guest) return; this._stop(); this.matchId = 0; this.ui.netNote('', 0); this.notice = 'Somebody could not start. Try again.'; for (const l of this.links) l.slot.ready = false; this.own.ready = false; this._seat(); this._sync(); this._ui(); }
  _begin() {
    if (!this.ready || this.on) return; const g = this.g;
    this.keep = { rules: Object.fromEntries(RULES.map((k) => [k, g.settings[k]])), ode: g._odeWorld }; g._odeWorld = this.freshOde; this.on = true; this.state = 'match'; this.stallT = 0; this.beats = 0; this.acc = 0; this.sums = new Map(); this.out = new Set(); this.resyncs = 0; this.mute = 0; this.notice = '';
    this._deal(this.cfg); this.ui.netNote('', 0); this.last = performance.now();
  }
  /** a clean table, the same everywhere, and the cards from one seed */
  _deal(cfg, carry = null) {
    const two = cfg.rules?.mode === 'teambrawl' && cfg.slots.length === 2 && !cfg.rules.apart ? cleanPair(cfg.two) : null, g = this.g, C = (s, i, bot) => { const ck = s.mix || CHAR_KEYS[s.char]; return { name: s.name || (bot ? 'BOT ' + (i + 1) : 'P' + (i + 1)), charKey: ck, palette: charDef(ck).palettes[s.pal], pal: s.pal, color: PLAYER_COLORS[i], isBot: bot, device: bot ? null : 'net' + i }; };
    const players = cfg.slots.map((s, i) => C(this._cleanSlot(s), i, this.out.has(i))), n = players.length; for (let b = 0; b < Math.min(int(cfg.bots, 3), SEATS - n); b++) { const i = n + b; let s = ((cfg.seed >>> 0) % 2147483646 + 1 + b * 7919) % 2147483646 + 1; const look = botLook(() => ((s = (s * 48271) % 2147483647) / 2147483647), players.map((p) => p.charKey)); players.push(C({ char: Math.max(0, CHAR_KEYS.indexOf(look.char)), mix: mixOf(look.char) ? look.char : '', pal: look.pal }, i, true)); }      // from the seed: all see the same ones
    if (this.belt && players[this.belt.seat]?.isBot === false) players[this.belt.seat].belt = this.belt.n; players.forEach((p, i) => { if (players.some((x, j) => j < i && x.name === p.name)) p.name += ' ' + (i + 1); });
    for (const k of RULES) if (k in cfg.rules) g.settings[k] = cfg.rules[k]; if (g.settings.opt) g.settings.opt = cleanSet(g.settings.opt); g.practice = false; g.setStopMotion(24); if (cfg.list) g.party = cfg.list.filter(isMini);
    g.rng.s = cfg.seed >>> 0 || 1; dice.s = (cfg.seed ^ 0x9e3779b9) >>> 0 || 1; g.time = 0; g.clock = 0; g._acc = 0; g._odeAcc = 0; g.hitStopT = 0; g.paused = false; g.events.length = 0; g.match = null; g.attract = false; g.bench = null;
    g.input.net = cfg.slots.map(() => ({ mx: 0, mz: 0 })); g.startMatch(two ? pairUp(players, two) : players, { carry, two }); this.ui.mode = 'match'; this.ui.nav = null; this.ui.show('hud');
  }
  _stop(goOn) {
    this.ls = null; this.ready = false; if (!this.on) return; this.on = false; const g = this.g; g._last = performance.now(); this.ui.netNote('', 0); this.ui.closeNetMenu?.(true);
    if (!goOn) { Object.assign(g.settings, this.keep.rules); g._odeWorld = this.keep.ode; }
  }
  cmd(c) { this.ls?.cmd(c); }
  /** rematch (host): the same room, a new seed */
  rematch() { if (!this.guest) this.cmd({ k: 'deal', cfg: this._config() }); }
  toRoom() { this.cmd({ k: 'room' }); }
  _run(c) {
    if (c.k === 'deal' && c.who === 0 && MODES[c.cfg?.rules?.mode]) { this.cfg = { ...c.cfg, m: this.matchId }; this._deal(this.cfg); } else if (c.k === 'pick') { const P = this.g.match?.pick; if (P?.draft) P.choose(c.who, c.i); else if (P && P.who.slot === c.who) P.choose(c.i); }
    else if (c.k === 'again' && c.who === 0) this._again(c); else if (c.k === 'gone' && c.who === 0 && c.seat > 0) { this._toBot(c.seat); this.ui.netNote(`${this.nameOf(c.seat)} left: a bot plays on`, 4); } else if (c.k === 'room') { this._toTable(); return true; }
  }
  _toTable() {
    this._stop(); this.g.match = null; this.own.ready = false; this.ui.title(true); if (!this.guest) { for (const l of this.links) l.slot.ready = false; this._seat(); this._sync(); this._ui(); return; }
    this.state = 'room'; const R = this.pendRoom, C = this.pendLoad; this.pendRoom = this.pendLoad = null; if (R) this._room(R); else this._ui(); if (C) this._load(C);
  }
  local() { return this.ui.mode === 'netmenu' ? { mx: 0, mz: 0 } : this.g.input.read('all'); }

  /** once a drawn frame, instead of the game's own loop */
  raf(now) {
    const real = Math.min(0.25, Math.max(0, (now - this.last) / 1000)), g = this.g, L = this.ls; this.last = now; this.acc = Math.min(0.2, this.acc + real * L.pace); let n = 0;
    while (this.acc >= DT && n < 8 && this.on && this.ls === L) {
      if (!L.ready) break; this.acc -= DT; n++; L.sample(this.local()); this._tick(L);
    }
    if (!this.on || this.ls !== L) return;
    if (n) { this.stallT = 0; if (this.waiting) { this.waiting = null; this.ui.netNote('', 0); } g.render(Math.min(0.1, real)); return; }
    if (this.guest && this.pendRoom && this.stallT > 0.7) { this._toTable(); return; }      // the host is back in the room already: his last buttons are never coming
    this.stallT += real; if (this.acc > 0.1) this.acc = 0.1; if ((this.resendT = (this.resendT || 0) + real) > 0.03) { this.resendT = 0; L.sample(this.local()); L.flush(); } this.ui.update(real); if (!this.on || this.stallT <= 0.7) return;
    // somebody's buttons are missing: say whose, and how long this goes on
    const who = L.missing.filter((s) => s !== this.me), away = !this.guest && who.map((s) => this.at(s)).find((l) => l?.away), left = Math.ceil(away ? PATIENCE - away.quiet : STUCK - this.stallT), text = this.lostT ? `YOUR LINE WAS CUT: COMING BACK… ${Math.max(0, PATIENCE + 6 - this.lostT)}` : this.guest && this.links[0]?.quiet >= 3 ? 'YOUR LINE IS SILENT…' : `WAITING FOR ${who.includes(0) ? this.nameOf(0) : who.map((s) => this.nameOf(s)).join(' AND ') || '…'}${this.stallT > 4 && !this.guest ? '… ' + Math.max(0, left) : '…'}`;
    if (text !== this.waiting) { this.waiting = text; this.ui.netNote(text, 60); }
    if (this.stallT > STUCK) { if (!this.guest) for (const s of who) { const l = this.at(s); if (l) this._drop(l, true); else if (!L.ended.has(s)) { L.end(s); L.cmd({ k: 'gone', seat: s }); } } else if (who.includes(0) && !this.lostT && this.stallT > STUCK + 10) this._hostGone(); }      // there, but not playing: another tab, a phone call
  }
  _tick(L) {
    const g = this.g, { tick, inputs, cmds } = L.take(); for (const c of cmds) if (this._run(c)) return;
    g.input.net = inputs; g.frame(DT, false); g.scene.updateMatrixWorld();              // (whoever draws less often still has the same bones)
    if (tick % CHECK === 0) { const h = this.fingerprint(); this.sums.set(tick, h); for (const M of [this.sums, ...this.links.map((l) => l.sums)]) for (const t of M.keys()) if (t < tick - 1200) M.delete(t); this._all({ k: 'sum', t: tick, h }); for (const l of this.links) this._compare(l, tick); }
  }
  fingerprint() {
    const g = this.g; let h = 2166136261; const F = new Float64Array(1), U = new Uint32Array(F.buffer), mix = (v) => { F[0] = v; h = Math.imul(h ^ U[0], 16777619); h = Math.imul(h ^ U[1], 16777619); };
    mix(g.rng.s); mix(dice.s); mix(g.time); mix(g.match?.round || 0); for (const f of g.fighters) { const t = f.body.translation(), v = f.body.linvel(); mix(t.x); mix(t.y); mix(t.z); mix(v.x); mix(v.z); mix(f.hp); mix(f.clayN || 0); mix(f.lives); mix(f.yaw); } if (g.arena.slabs) mix(g.arena.slabs.F.print); return h >>> 0;
  }
  _compare(l, t) {
    const a = this.sums?.get(t), b = l.sums.get(t); if (a === undefined || b === undefined || a === b || (this.mute || 0) > t) return; const m = this.g.match; this.resyncs++; this.mute = t + 240; console.warn('online: worlds differ at tick', t);
    if (!this.guest) this.cmd({ k: 'again', seed: crypto.getRandomValues(new Uint32Array(1))[0], mode: this.g.settings.mode, mini: this.g.settings.mini, played: m?.played || [], round: m?.round || 1, wins: this.g.fighters.filter((f) => !f.enemy).map((f) => m?.wins.get(f) || 0) });
  }
  _again(c) { if (!MODES[c.mode]) return; this.mute = this.ls.tick + 240; this.sums.clear(); for (const l of this.links) l.sums.clear(); const cfg = { ...this.cfg, seed: c.seed, rules: { ...this.cfg.rules, mode: c.mode, mini: isMini(c.mini) ? c.mini : null } }; this._deal(cfg, { round: Math.max(0, c.round - 1), wins: new Map(c.wins.map((w, i) => [i, w])), tot: new Map(), lastKos: new Map(), lastPicker: -1, lastTwist: null, played: Array.isArray(c.played) ? c.played.filter(isMini) : [] }); this.ui.netNote('BACK IN STEP: this round starts again', 2.5); }
}
export { cleanCode };
