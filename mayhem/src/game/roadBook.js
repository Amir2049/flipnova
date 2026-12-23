// What this device has done on the Giant Road: the best medal and the most time left for each of the thirteen, and which
// ones are open. Kept like the album: a copy of the last good one, and nothing that was earned is ever taken back.
import { BOSSES } from './road.js';
const KEY = 'mayhem.road', store = typeof localStorage !== 'undefined' ? localStorage : null;
export class RoadBook {
  constructor(S = store) { this.S = S; this.d = this._load(KEY) || this._load(KEY + '.bak') || this._clean({}); }
  _load(k) { try { const v = JSON.parse(this.S.getItem(k)); return v && typeof v === 'object' && v.v === 1 ? this._clean(v) : null; } catch { return null; } }
  _clean(v) { const L = (a, max) => BOSSES.map((_, i) => { const x = a?.[i]; return Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0; }); return { v: 1, medal: L(v.medal, 3), left: L(v.left, 1000), tries: L(v.tries, 1e6), lost: L(v.lost, 1e6) }; }
  save() { try { const was = this.S.getItem(KEY); if (was) this.S.setItem(KEY + '.bak', was); this.S.setItem(KEY, JSON.stringify(this.d)); } catch { /* private mode: it lasts as long as the page */ } }
  medal(i) { return this.d.medal[i] || 0; }
  open(i) { return i === 0 || this.medal(i) > 0 || this.medal(i - 1) > 0; }
  get beaten() { return this.d.medal.filter(Boolean).length; }
  /** the one to go for: the first that still stands */
  get next() { const i = this.d.medal.findIndex((m) => !m); return i < 0 ? BOSSES.length - 1 : i; }
  /** gold against a fighter: he comes in midnight clay */
  night(c) { const i = BOSSES.findIndex((b) => b.char === c); return i >= 0 && this.medal(i) === 3; }
  tried(i, won) { this.d.tries[i]++; this.d.lost[i] = won ? 0 : this.d.lost[i] + 1; this.save(); }
  /** he got away again and again: every second time he is a little smaller, four steps at most */
  mercy(i) { return Math.min(4, Math.floor((this.d.lost[i] || 0) / 2)); }
  /** returns what is new: { first, better, night } */
  won(i, medal, left) { const was = this.medal(i), out = { first: !was, better: medal > was, night: medal === 3 && was < 3 }; this.d.medal[i] = Math.max(was, medal); this.d.left[i] = Math.max(this.d.left[i], left); this.save(); return out; }
}
