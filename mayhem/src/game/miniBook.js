// Which mini games were won on this device, and how often each was seen. Every game has one stamp; with all of them the
// fighters come in midnight clay too (album.js). Render-free; it reads the match and never changes it.
import { ALL_MINIS, MINI_KEYS, isMini } from './minis.js';
const KEY = 'mayhem.minis', store = typeof localStorage !== 'undefined' ? localStorage : null, num = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 99999) : 0);
export class MiniBook {
  constructor(S = store) { this.S = S; let v = null; try { v = JSON.parse(S.getItem(KEY)); } catch { /* a broken or missing one: start new */ } this.d = this._clean(v && typeof v === 'object' ? v : {}); }
  _clean(v) { const f = (o) => Object.fromEntries(ALL_MINIS.map((k) => [k, num(o?.[k])]).filter(([, n]) => n)); return { v: 1, won: f(v.won), seen: f(v.seen) }; }
  save() { try { this.S.setItem(KEY, JSON.stringify(this.d)); } catch { /* private mode: it lasts as long as the page */ } }
  has(k) { return !!this.d.won[k]; }
  get count() { return Math.min(MINI_KEYS.length, ALL_MINIS.filter((k) => this.has(k)).length); }
  get total() { return MINI_KEYS.length; }
  get all() { return this.count === this.total; }
  /** nobody on this device has ever played one */
  get fresh() { return !Object.keys(this.d.seen).length; }
  seen(k) { return this.d.seen[k] || 0; }
  saw(k) { if (!isMini(k)) return; this.d.seen[k] = this.seen(k) + 1; this.save(); }
  /** true: that was the first time */
  win(k) { if (!isMini(k)) return false; const first = !this.has(k); this.d.won[k] = (this.d.won[k] || 0) + 1; this.save(); return first; }
}
