// THE BELT: what it is all for. There is one belt. Win a title fight and it is yours; every fight after that somebody comes
// to take it. Whoever wins the fight wears it, that is the only rule, for bots, for you and for a friend who sent you his
// link. Everybody you beat leaves you his parts for the workshop. Lose it and the plates on it are gone, never your record.
// Render-free, kept on this device. A friend's link carries his fighter, not him: the game plays it.
import { CHARACTERS } from './cast.js';
import { mixOf, charDef, partOf } from './mix.js';
import { MODES } from './modeCatalog.js';
import { cleanName } from '../core/names.js';
import { botLook, START } from './workshop.js';
import { LEVELS } from './options.js';

/** the arenas a champion has won on (a stamp for each) */
export const TOUR = MODES.elimination.maps;
/** three in the ring and one round: with four, or longer, the better one wins less often (measured, docs/specs/2026-12-23-the-belt-design.md) */
export const TITLE = { fighters: 3, rounds: 1, plates: 10 };
/** the straps: how many defences each one takes */
export const STRAPS = [{ n: 0, name: 'LEATHER', color: 0x7a4526 }, { n: 3, name: 'RED', color: 0xc9382c }, { n: 6, name: 'BLUE', color: 0x2f6fd8 }, { n: 10, name: 'BLACK', color: 0x241c22 }];
export const strapOf = (n) => STRAPS.reduce((a, s) => (n >= s.n ? s : a));
export const nextStrap = (n) => STRAPS.find((s) => s.n > n) || null;
/** who comes first: the ones whose parts are not open yet */
const LADDER = ['gallo', 'cacto', 'hongo', 'yeti', 'hueso', 'buzo', 'faraon', 'calabaza'], KEY = 'mayhem.belt', ALL = Object.keys(CHARACTERS);
const store = typeof localStorage !== 'undefined' ? localStorage : null, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), int = (v, m) => (Number.isInteger(v) ? clamp(v, 0, m) : 0);
const known = (k) => typeof k === 'string' && (Object.hasOwn(CHARACTERS, k) || !!mixOf(k));
const who = (o) => (o && known(o.key) ? { name: cleanName(o.name) || charDef(o.key).name, key: o.key, pal: charDef(o.key).palettes[o.pal] ? int(o.pal, 5) : 0, n: int(o.n, 999), friend: !!o.friend } : null);

export class Belt {
  constructor(S = store, rnd = Math.random) { this.S = S; this.rnd = rnd; this.d = this._load(KEY) || this._load(KEY + '.bak') || this._clean({}); }
  _load(k) { try { const v = JSON.parse(this.S.getItem(k)); return v && typeof v === 'object' && v.v === 1 ? this._clean(v) : null; } catch { return null; } }
  _clean(v) {
    const holder = who(v.holder) || { name: 'CROCO', key: 'croco', pal: 0, n: 0, friend: false }, mine = !!v.mine;
    return { v: 1, mine, n: mine ? int(v.n, 999) : 0, best: int(v.best, 999), got: int(v.got, 9999), fights: int(v.fights, 99999), lost: int(v.lost, 99), holder, next: who(v.next), dare: who(v.dare), faces: (Array.isArray(v.faces) ? v.faces : []).map(who).filter(Boolean).slice(-TITLE.plates), beat: (Array.isArray(v.beat) ? v.beat : []).filter((c) => ALL.includes(c)), tour: TOUR.filter((s) => Array.isArray(v.tour) && v.tour.includes(s)) };
  }
  save() { try { const was = this.S.getItem(KEY); if (was) this.S.setItem(KEY + '.bak', was); this.S.setItem(KEY, JSON.stringify(this.d)); } catch { /* private mode: it lasts as long as the page */ } }
  get mine() { return this.d.mine; }
  get n() { return this.d.n; }
  get fresh() { return this.d.fights === 0; }
  /** where the next title fight is */
  get stage() { return TOUR[this.d.fights % TOUR.length]; }
  has(c) { return this.d.beat.includes(c); }
  /** who stands between you and the belt: a friend's fighter from his link, the next challenger, or the one who wears it */
  get rival() { return this.d.dare || this.foe; }
  /** the same without a friend's challenge: that one is between the two of you, not for a fight in pairs */
  get foe() { const d = this.d; if (!d.mine) return d.holder; if (!d.next) { d.next = this._pick(); this.save(); } return d.next; }
  /** whose parts you would win: nobody's when they are yours already */
  get prize() { return this.prizeOf(this.rival); }
  prizeOf(r) { const c = partOf(r.key, 'h'); return START.includes(c) || this.has(c) || this.open?.(c) ? null : c; }
  _pick() {
    const last = this.d.faces.at(-1)?.key, c = LADDER.find((k) => !this.has(k) && !this.open?.(k) && k !== last); if (c) return who({ name: charDef(c).name, key: c, pal: 0 });
    const b = botLook(this.rnd, last ? [last] : []); return who({ name: charDef(b.char).name, key: b.char, pal: b.pal });
  }
  /** how good the rival is (0..1, ai.js) as long as nobody has chosen a level: the first one can fight, every defence is harder, losing several in a row softens it */
  get level() {
    const d = this.d, r = this.rival, up = r.friend ? 0.7 + 0.03 * Math.min(10, r.n) : d.mine ? 0.66 + 0.06 * d.n : 0.62 + 0.05 * Math.min(8, r.n);
    return clamp((d.fights ? up : 0.55) - 0.1 * Math.min(6, d.lost), 0.3, 1);
  }
  /** how much the others play to the crowd instead of fighting (0..1, ai.js): a little until you have won once, then not at all; more after every fight you lose in a row after the first */
  get easy() { const d = this.d; return clamp((d.got ? 0 : 0.2) + 0.12 * Math.min(4, Math.max(0, d.lost - 1)), 0, 1) * (d.best >= 6 ? 0.5 : 1); }
  /** the third one in the ring: in the way, never better than the rival */
  get third() { return clamp(this.level - 0.15, 0.25, 0.85); }
  /**
   * the fight is over. winner: 'me', the one who won ({ name, key, pal, friend }), or null for nobody.
   * Returns { kind: 'won' | 'kept' | 'lost' | 'missed', n, was, rival, by, part, strap, record }
   */
  finish(winner, stage = this.stage, against = null) {
    const d = this.d, rival = against || this.rival, prize = this.prizeOf(rival), dare = against ? d.dare : null, was = d.n, wasMine = d.mine, wasStrap = strapOf(d.n); d.fights++; const N = { rival, by: null, part: null, strap: null, record: false, was, stage, stamp: null, world: false };
    if (winner === 'me') {
      d.lost = 0; if (wasMine) d.n++; else { d.mine = true; d.n = 0; d.got++; d.faces = []; } d.faces = [...d.faces, rival].slice(-TITLE.plates);
      if (!d.tour.includes(stage)) { d.tour.push(stage); N.stamp = stage; N.world = d.tour.length === TOUR.length; }
      if (prize) { d.beat.push(prize); N.part = prize; } N.kind = wasMine ? 'kept' : 'won'; if (strapOf(d.n) !== wasStrap && wasMine) N.strap = strapOf(d.n).name; if (d.n > d.best) { d.best = d.n; N.record = d.n > 1; } d.next = null;
    } else if (!winner) { N.kind = wasMine ? 'kept' : 'missed'; N.by = wasMine ? null : d.holder; N.draw = true; d.next = null; }
    else {
      const w = who({ ...winner, n: 0 }) || rival; d.lost++; N.by = w; N.kind = wasMine ? 'lost' : 'missed'; const same = (a) => a.name === w.name && a.key === w.key;
      d.holder = same(rival) ? { ...rival, n: Math.min(999, rival.n + (rival === d.next ? 0 : 1)) } : w; d.mine = false; d.n = 0; d.faces = []; d.next = null;
    }
    d.dare = dare; N.n = d.n; this.save(); return N;
  }
  /** the link you send: you, your fighter, and how often you have defended it */
  code(name, key, pal) { return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([cleanName(name), key, pal, this.d.n])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  /** somebody opened such a link. False when it is not one */
  accept(code) {
    const r = Belt.read(code); if (!r) return false; this.d.dare = r; this.save(); return true;
  }
  static read(code) {
    try { if (typeof code !== 'string' || code.length > 400) return null; const b = atob(code.replace(/-/g, '+').replace(/_/g, '/')), v = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)))); if (!Array.isArray(v)) return null; return who({ name: cleanName(v[0]) || 'A FRIEND', key: v[1], pal: v[2], n: v[3], friend: true }); } catch { return null; }
  }
  refuse() { this.d.dare = null; this.save(); }
}

/** THE BELT FOR TWO: what two friends fight for in 2 VS 2. Made on the device that starts the match and sent to the other one, so both see the same two bots */
export const pairFight = (B, bots = 'auto') => { const r = B.foe; return { rival: { name: r.name, key: r.key, pal: r.pal, n: r.n }, mine: B.mine, n: B.n, bots, level: clamp(B.level + 0.2, 0.3, 1), easy: Math.max(0, B.easy - 0.2) }; };
/** what sharp.js does at a level that grows: nothing at first, all of it for a champion */
export const sharpAt = (level) => clamp((level - 0.55) * 2.2, 0, 1);
/** a bot of a title fight: the level somebody chose, else the one that grows (B: the belt, or what pairFight made of it). second: not the one with the belt */
export const botAs = (B, bots, second = false) => { const V = LEVELS[bots]; if (V) return { skill: V.skill, easy: V.easy, sharp: V.sharp, grit: V.grit }; const level = second ? B.third ?? clamp(B.level - 0.1, 0.25, 1) : B.level; return { skill: level, easy: B.easy, sharp: sharpAt(level), grit: undefined }; };
/** from another device: only what we know, in bounds */
export const cleanPair = (v) => { const r = who(v?.rival); return r ? { rival: r, mine: !!v.mine, n: int(v.n, 999), bots: typeof v.bots === 'string' && Object.hasOwn(LEVELS, v.bots) ? v.bots : 'auto', level: clamp(Number(v.level) || 0.6, 0.3, 1), easy: clamp(Number(v.easy) || 0, 0, 1) } : null; };
/** puts the two of them into the bots' seats and the belt on whoever has it */
export const pairUp = (players, T) => {
  const first = players.findIndex((p) => p.isBot), me = players.findIndex((p) => !p.isBot), R = T.rival, out = players.map((p, i) => (p.isBot ? { ...p, belt: undefined, ...botAs(T, T.bots, i !== first) } : { ...p, belt: undefined }));
  if (first >= 0) out[first] = { ...out[first], name: R.name, charKey: R.key, palette: charDef(R.key).palettes[R.pal], pal: R.pal, belt: T.mine ? undefined : R.n }; if (T.mine && me >= 0) out[me].belt = T.n; return out;
};
/** the one with more knock-outs wears it (a tie: who joined first). tot: seat -> { kos } */
export const wearerOf = (seats, tot) => seats.reduce((a, s) => ((tot.get(s)?.kos || 0) > (tot.get(a)?.kos || 0) ? s : a));

/** several people in one room, or on one couch: the belt stays among them. b: { seat, n } or null; seat: the person who won, or null (a bot, a draw, a team: nobody took it from anybody) */
export function passBelt(b, seat) { if (seat === null || seat === undefined) return b; return b?.seat === seat ? { seat, n: b.n + 1 } : { seat, n: 0 }; }
