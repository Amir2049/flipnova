// THE CLAY WORKSHOP: up to three fighters of your own, and whose parts you may use. Kept on this device like the album
// (a copy of the last good one is kept too). Five of the thirteen are open from the start; the others open one
// by one as you win mini games you had never won before (miniBook.js), or by taking the belt from them.
// (An old medal of the GIANT ROAD still counts: roadBook.js.)
import { mixOf, mixKey, randomMix, PARTS } from './mix.js';
import { CHARACTERS } from './cast.js';
import { BOSSES } from './road.js';
export const START = ['titan', 'relampago', 'croco', 'robot', 'pulpo'], SLOTS = 3;
const KEY = 'mayhem.workshop', ALL = Object.keys(CHARACTERS), LOCKED = ALL.filter((c) => !START.includes(c)), STEPS = [1, 2, 4, 6, 8, 10, 13, 16], store = typeof localStorage !== 'undefined' ? localStorage : null;

export class Workshop {
  constructor(album, road, S = store) { this.album = album; this.road = road; this.S = S; this.d = this._load(KEY) || this._load(KEY + '.bak') || this._clean({}); }
  _load(k) { try { const v = JSON.parse(this.S.getItem(k)); return v && typeof v === 'object' && v.v === 1 ? this._clean(v) : null; } catch { return null; } }
  _clean(v) { return { v: 1, at: Number.isInteger(v.at) && v.at >= 0 && v.at < SLOTS ? v.at : 0, keys: Array.from({ length: SLOTS }, (_, i) => (mixOf(v.keys?.[i]) ? v.keys[i] : null)) }; }
  save() { try { const was = this.S.getItem(KEY); if (was) this.S.setItem(KEY + '.bak', was); this.S.setItem(KEY, JSON.stringify(this.d)); } catch { /* private mode: it lasts as long as the page */ } }
  /** the fighters that were built, in order */
  get mine() { return this.d.keys.filter(Boolean); }
  /** so many different mini games won open his parts */
  need(c) { const i = LOCKED.indexOf(c); return i < 0 ? 0 : STEPS[i]; }
  /** whose parts did the last first win open? */
  opened(n) { return LOCKED[STEPS.indexOf(n)] || null; }
  open(c) { return START.includes(c) || !!this.belt?.has(c) || (this.book?.count || 0) >= this.need(c) || this.road.medal(BOSSES.findIndex((b) => b.char === c)) > 0; }
  get parts() { return ALL.filter((c) => this.open(c)); }
  random(rnd = Math.random) { return randomMix(rnd, this.parts, (c) => this.album.palsOf(c)); }
  /** the one on the table; an empty place gets somebody to start with */
  take(i) { this.d.at = i; if (!this.d.keys[i]) this.d.keys[i] = mixKey(this.random()); this.save(); return mixOf(this.d.keys[i]); }
  put(M) { const k = mixKey(M); if (!mixOf(k)) return; this.d.keys[this.d.at] = k; this.save(); }
  /** only what is open goes on: { part, char } or { part, pal } */
  change(M, part, { char, pal }) {
    const i = PARTS.indexOf(part), N = { h: M.h, b: M.b, a: M.a, l: M.l, p: [...M.p] }; if (char) { if (!this.open(char)) return null; N[part] = char; if (!this.album.palsOf(char).includes(N.p[i])) N.p[i] = 0; } if (pal !== undefined) { if (!this.album.palsOf(N[part]).includes(pal)) return null; N.p[i] = pal; } return N;
  }
  drop(i) { this.d.keys[i] = null; if (this.d.at === i) this.d.at = Math.max(0, this.d.keys.findIndex(Boolean)); this.save(); }
}

/** who the bots come as: somebody else every time, and one in three is somebody nobody has ever seen. from: who has been loaded */
export function botLook(rnd, taken = [], from = ALL) {
  if (rnd() < 0.36) return { char: mixKey(randomMix(rnd, from)), pal: 0 }; let L = from.filter((c) => !taken.includes(c)); if (!L.length) L = from; return { char: L[Math.min(L.length - 1, Math.floor(rnd() * L.length))], pal: Math.floor(rnd() * 4) % 4 };
}
