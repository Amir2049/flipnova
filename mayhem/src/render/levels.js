// How much the picture may cost. A strong computer draws level 0, a slow phone ends near the bottom: AutoLevel watches
// how long frames really take and moves one step at a time. Looks only: no rule of the game ever reads any of this,
// so two friends online may well play on different levels.
export const LEVELS = [
  { name: 'high', ratio: 2, ao: 16, msaa: 4, shadow: 2048, clean: true, bloom: true },
  { name: 'medium', ratio: 1.5, ao: 8, msaa: 4, shadow: 2048, clean: true, bloom: true },
  { name: 'light', ratio: 1.5, ao: 0, msaa: 4, shadow: 2048, clean: true, bloom: true },
  { name: 'low', ratio: 1, ao: 0, msaa: 4, shadow: 1024, clean: false, bloom: false },
  { name: 'lowest', ratio: 0.75, ao: 0, msaa: 0, shadow: 1024, clean: false, bloom: false },
];
export const levelOf = (name) => Math.max(0, LEVELS.findIndex((l) => l.name === name));

const WINDOW = 1.5, SLOW = 1 / 42, CRAWL = 1 / 22, SMOOTH = 1 / 56, CALM = 12, HICCUP = 0.3, AWAY = 2.5;
export class AutoLevel {
  constructor(level = 1) { this.level = level; this.best = 0; this.done = false; this.heavy = 0; this._reset(); this.calm = 0; this.useless = 0; this.before = 0; this.trial = 0; this.from = level; }
  _reset() { this.t = 0; this.n = 0; }
  /** one drawn frame that took dt seconds; returns the new level when it changes, else null */
  feed(dt) {
    if (this.done) return null; if (!(dt > 0) || dt > AWAY) { this._reset(); return null; }       // the tab was away
    if (dt > HICCUP) { if (++this.heavy < 3) { this._reset(); return null; } }                    // once: something loaded. Again and again: this device really is that slow
    else this.heavy = Math.max(0, Math.min(this.heavy, 6) - 0.1);
    this.t += dt; this.n++; if (this.t < WINDOW) return null; const avg = this.t / this.n; this._reset(); if (this.trial > 0) this.trial--;
    if (this.before) {                                                                     // did the last step down help at all?
      this.useless = avg > this.before * 0.92 ? this.useless + 1 : 0; this.before = 0;
      if (this.useless >= 2 && avg > SLOW) { this.done = true; return this._to(this.from); }          // no: a phone saving battery at 30 frames, or a busy processor. Keep the nicer picture
    }
    if (avg > SLOW) {
      this.calm = 0; if (this.trial > 0) { this.best = Math.min(LEVELS.length - 1, this.level + 1); this.trial = 0; }                 // the step up was too much: never again
      if (this.level >= LEVELS.length - 1) return null; if (!this.useless) this.from = this.level; this.before = avg; return this._to(Math.min(LEVELS.length - 1, this.level + (avg > CRAWL ? 2 : 1)));
    }
    this.useless = 0; this.calm = avg < SMOOTH ? this.calm + 1 : 0;
    if (this.calm >= CALM && this.level > this.best) { this.calm = 0; this.trial = 4; return this._to(this.level - 1); }
    return null;
  }
  _to(l) { if (l === this.level) return null; this.level = l; return l; }
}
