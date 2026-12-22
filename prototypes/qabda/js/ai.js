// The opponent plays with the same buttons as you, sees you late (reaction time) and pays for his guesses.
import { NOIN, rng } from './sim.js';
export const LEVELS = [ // react: ticks before he sees a blow, blk/par: chance to answer it, agg: how often he starts, comb: how far his strings go
  { react: 21, blk: .22, par: 0, agg: .34, comb: .42, heavy: .2, step: .04, sup: .25, thr: .04 }, { react: 17, blk: .4, par: .03, agg: .5, comb: .62, heavy: .26, step: .09, sup: .5, thr: .1 }, { react: 14, blk: .54, par: .08, agg: .62, comb: .78, heavy: .3, step: .13, sup: .75, thr: .16 }, { react: 11, blk: .66, par: .15, agg: .74, comb: .9, heavy: .34, step: .16, sup: .95, thr: .2 }];
export class AI {
  constructor(fight, side, level = 1, seed = 7) { this.g = fight; this.i = side; this.L = LEVELS[level]; this.r = rng(seed); this.wait = 40; this.plan = null; this.guard = 0; this.seen = 0; this.walk = 0; this.wt = 0; this.end = 'L'; this.mem = { L: 0, H: 0, G: 0 }; }
  think() {
    const g = this.g, me = g.f[this.i], op = g.f[1 - this.i], L = this.L, r = this.r, o = { ...NOIN }, d = g.dist(); if (g.over) return o; this.wait--; this.wt--;
    this.mem.G += ((op.st === 'guard' || op.st === 'bstun' ? 1 : 0) - this.mem.G) * .01;
    // see a blow coming (late), then answer once
    if (op.st === 'atk') { if (this.seen !== op.mv || op.t < this.lt) { this.seen = op.mv; this.ans = 0; } this.lt = op.t; if (!this.ans && op.t >= Math.min(L.react, op.mv.s + 1) && op.t <= op.mv.s + 2 && d < op.mv.reach + op.mv.adv + .5) { this.ans = 1; const late = op.t < L.react ? .45 : 1, x = r(); if (x < L.par * late) this.par = op.mv.s; else if (x < (L.par + L.step) * late && op.mv.wide < .6) o.my = r() < .5 ? 1 : -1; else if (r() < L.blk * late) this.guard = 16 + op.mv.a + r() * 16; } } else this.seen = 0;
    if (this.par) { if (op.st !== 'atk' || op.t > this.par) this.par = 0; else if (op.t >= this.par - 4) { o.G = 1; return o; } }
    if (op.st === 'charge' && r() < L.blk * .2) this.guard = 40; if (this.guard > 0) { this.guard--; o.G = 2; if (this.guard <= 0 || op.st === 'crush') { this.guard = 0; this.wait = 2 + r() * 8; } return o; }
    if (me.st === 'atk') { const n = me.c.L.indexOf(me.mv); if (me.hit === 1 && me.t === me.mv.s + 2) { if (me.ki >= 100 && r() < L.sup * .7 && op.combo > 1) o.S = 1; else if (n >= 0 && n < 3 && r() < L.comb) { if (r() < .28 + n * .12) o.H = 1; else o.L = 1; } } else if (me.hit === 2 && n >= 0 && n < 3 && me.t === me.mv.s + 2 && r() < L.comb * .55) o[r() < .35 ? 'H' : 'L'] = 1; return o; }
    if (me.st === 'parry') { if (me.t === 6) o[r() < .6 ? 'H' : 'L'] = 1; o.mx = -1; return o; } if (me.st === 'down' && me.t > 18 + r() * 14) { o.my = r() < .5 ? 1 : -1; return o; } if (me.busy) return o;
    const open = op.st === 'crush' || (op.st === 'atk' && op.t > op.mv.s + op.mv.a && !op.hit) || op.st === 'air'; if (open && d < 1.45 && r() < .1 + L.comb * .3) { if (me.ki >= 100 && r() < L.sup) o.S = 1; else if (op.st === 'crush' && r() < .5) { o.H = 1; o.mx = -1; } else o.L = 1; return o; }
    if (this.wait <= 0) { this.wait = 9 + r() * 30 * (1.35 - L.agg); if (r() < L.agg) { if (d < 1.3) { const x = r(); if (this.mem.G > .3 && x < L.thr * 3) { o.G = 1; o.L = 1; return o; } if (x < L.thr) { o.G = 1; o.L = 1; } else if (x < L.thr + L.heavy) { o.H = 1; o.mx = [0, 1, -1][(r() * 3) | 0]; } else o.L = 1; if (me.ki >= 100 && r() < L.sup * .25) o.S = 1; return o; } if (d < 2.6 && r() < .34) { o.H = 1; o.mx = 1; return o; } if (d < 3.4 && r() < .4) { o.D = 1; return o; } this.walk = 1; this.wt = 20; } else { const x = r(); this.walk = x < .45 ? 0 : x < .7 ? -1 : 1; this.wt = 12 + r() * 26; if (x > .94) o.my = r() < .5 ? 1 : -1; else if (x > .88 && d < 1.6) o.D = -1; } }
    if (me.st === 'dash' && me.t > 5 && d < 1.6) o[r() < .5 ? 'L' : 'H'] = 1; o.mx = this.wt > 0 ? this.walk : d > 1.5 ? 1 : 0; return o;
  }
}
