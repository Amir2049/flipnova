// How much the picture may cost. A strong computer draws level 0, a slow phone ends near the bottom: AutoLevel watches
// how long frames really take and moves one step at a time. Looks only: no rule of the game ever reads any of this,
// so two friends online may well play on different levels.
import { LITE, markSlow } from './lite.js';
export const LEVELS = [
  { name: 'high', ratio: 2, ao: 16, msaa: 4, shadow: 2048, clean: true, bloom: true },
  { name: 'medium', ratio: 1.5, ao: 8, msaa: 4, shadow: 2048, clean: true, bloom: true },
  { name: 'light', ratio: 1.5, ao: 0, msaa: 4, shadow: 2048, clean: true, bloom: true },
  { name: 'low', ratio: 1, ao: 0, msaa: 4, shadow: 1024, clean: false, bloom: false },
  { name: 'lowest', ratio: 0.75, ao: 0, msaa: 0, shadow: 1024, clean: false, bloom: false },
];
/** the same five steps for the light picture (lite.js): it has no filters to leave out, so they are fewer dots and a shadow drawn less often */
const LIGHT = [
  { name: 'high', ratio: 2.1, shadow: 1536, every: 2, soft: 1 }, { name: 'medium', ratio: 1.75, shadow: 1536, every: 2, soft: 1 }, { name: 'light', ratio: 1.4, shadow: 1024, every: 2, soft: 1 },
  { name: 'low', ratio: 1.15, shadow: 1024, every: 3, soft: 0 }, { name: 'lowest', ratio: 0.9, shadow: 512, every: 4, soft: 0 },
  { name: 'smallest', ratio: 0.7, shadow: 512, every: 4, soft: 0 },      // only for a phone that cannot hold a steady 30 any other way
];
export const levelAt = (i) => (LITE.on ? LIGHT : LEVELS)[i], lastLevel = () => (LITE.on ? LIGHT : LEVELS).length - 1;
export const levelOf = (name) => Math.max(0, LEVELS.findIndex((l) => l.name === name));

const WINDOW = 0.9, SLOW = 1 / 42, CRAWL = 1 / 22, SMOOTH = 1 / 56, CALM = 20, HICCUP = 0.3, AWAY = 2.5, STEADY = 1 / 27;
export class AutoLevel {
  /** keep: from this level on a picture that holds 27 a second is not made coarser: it is shown at a steady 30 instead (a phone's screen showed every dot) */
  constructor(level = 1, keep = LITE.on ? 2 : 9) { this.keep = keep; this.level = level; this.best = 0; this.done = false; this.heavy = 0; this._reset(); this.calm = 0; this.useless = 0; this.before = 0; this.trial = 0; this.from = level; this.half = false; this.low = 0; }      // half: it cannot hold the full rate whatever is left out. A steady half looks better than a stumbling whole
  _reset() { this.t = 0; this.n = 0; }
  /** one drawn frame that took dt seconds; returns the new level when it changes, else null */
  feed(dt) {
    if (!(dt > 0) || dt > AWAY) { this._reset(); return null; }       // the tab was away
    if (this.done) {      // settled; but a phone that has grown hot may fall under a steady half: then the smallest picture at once
      if (dt > HICCUP) return null; this.t += dt; this.n++; if (this.t < WINDOW) return null; const slow = this.t / this.n > CRAWL; this._reset(); this.low = slow ? this.low + 1 : 0; if (this.low < 3 || this.level >= lastLevel()) return null; this.low = 0; return this._to(lastLevel());
    }
    if (dt > HICCUP) { if (++this.heavy < 3) { this._reset(); return null; } }                    // once: something loaded. Again and again: this device really is that slow
    else this.heavy = Math.max(0, Math.min(this.heavy, 6) - 0.1);
    this.t += dt; this.n++; if (this.t < WINDOW) return null; const avg = this.t / this.n; this._reset(); if (this.trial > 0) this.trial--;
    if (this.before) {                                                                     // did the last step down help at all?
      this.useless = avg > this.before * 0.92 ? this.useless + 1 : 0; this.before = 0;
      if (this.useless >= 2 && avg > SLOW) { this.done = this.half = true; return this._to(this.from); }          // no: a phone saving battery at 30 frames, or a busy processor. Keep the nicer picture
    }
    if (avg > SLOW) {
      if (this.level >= this.keep && avg < STEADY) { this.done = this.half = true; return null; }
      this.calm = 0; if (this.trial > 0) { this.best = Math.min(lastLevel(), this.level + 1); this.trial = 0; }                 // the step up was too much: never again
      if (this.level >= lastLevel()) { this.done = this.half = true; if (!LITE.on) markSlow(); return null; } if (!this.useless) this.from = this.level; this.before = avg; return this._to(Math.min(lastLevel(), this.level + (avg > CRAWL ? 2 : 1)));
    }
    this.useless = 0; this.calm = avg < SMOOTH ? this.calm + 1 : 0;
    if (this.calm >= CALM && this.level > this.best) { this.calm = 0; this.trial = 7; return this._to(this.level - 1); }
    return null;
  }
  _to(l) { if (l === this.level) return null; this.level = l; return l; }
}
