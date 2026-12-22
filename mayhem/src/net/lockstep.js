// Lockstep: both computers run the whole match and send each other nothing but buttons. A tick (1/60 s) is played only
// when both players' buttons for it are known; what you press now is used `delay` ticks later, on both sides, so there is
// time for it to travel. Every packet repeats whatever the other side has not confirmed, so a lost one costs nothing.
// No imports, no DOM: tests/net.test.mjs plays it over a bad line.
const B = ['jump', 'punch', 'grab', 'bomb', 'taunt', 'start', 'walk'];
const q7 = (v) => Math.round(Math.max(-1, Math.min(1, v || 0)) * 127) + 127;
/** stick and buttons in one number: both sides play the rounded stick, or they would drift */
export const pack = (s = {}) => { let b = 0; B.forEach((k, i) => { if (s[k]) b |= 1 << i; }); return ((q7(s.mx) << 15) | (q7(s.mz) << 7) | b) >>> 0; };
export const unpack = (n) => { n = Number.isInteger(n) ? n : NEUTRAL; const s = { mx: Math.min(1, (((n >> 15) & 255) - 127) / 127), mz: Math.min(1, (((n >> 7) & 255) - 127) / 127) }; B.forEach((k, i) => { s[k] = !!(n & (1 << i)); }); s.any = s.jump || s.punch || s.grab || s.bomb; return s; };
export const NEUTRAL = pack({});

export class Lockstep {
  /** me: 0 or 1. send(packet) goes to the other side in any order, or not at all */
  constructor(me, delay, send) {
    this.me = me; this.delay = delay; this.send = send; this.tick = 0; this.acked = delay - 1; this.adv = 0; this.theirAdv = 0; this.stall = 0; this.cmds = [];
    this.in = [new Map(), new Map()]; for (let t = 0; t < delay; t++) { this.in[0].set(t, [NEUTRAL]); this.in[1].set(t, [NEUTRAL]); } this.high = delay - 1; this.got = delay - 1;
  }
  /** something both sides must do on the same tick (rematch, pick a card); goes out with the next buttons */
  cmd(c) { this.cmds.push(c); }
  /** sample my buttons for the tick `delay` from now, once a tick */
  sample(state) { const t = this.tick + this.delay; if (t <= this.high) return; const e = [pack(state)]; if (this.cmds.length) e.push(this.cmds.splice(0)); this.in[this.me].set(t, e); this.high = t; this.flush(); }
  flush() { const a = []; for (let t = this.acked + 1; t <= this.high; t++) a.push(this.in[this.me].get(t)); this.send({ f: this.acked + 1, a, k: this.got, n: this.tick, v: this.adv }); }
  receive(p) {
    if (!p || !Array.isArray(p.a) || !Number.isInteger(p.f) || p.a.length > 600) return; const T = this.in[1 - this.me];
    p.a.forEach((e, i) => { const t = p.f + i; if (t > this.got && t < this.tick + 600 && Array.isArray(e) && !T.has(t)) T.set(t, e); });
    while (T.has(this.got + 1)) this.got++;
    if (p.k > this.acked && p.k <= this.high) this.acked = p.k;
    if (p.n >= (this.theirTick ?? 0)) { this.theirTick = p.n; this.adv = this.tick - p.n; this.theirAdv = p.v || 0; }
  }
  get ready() { return this.in[0].has(this.tick) && this.in[1].has(this.tick); }
  /** the buttons and commands of this tick, and on to the next */
  take() {
    const e = this.in.map((M) => M.get(this.tick)), out = { tick: this.tick, inputs: e.map((x) => unpack(x[0])), cmds: e.flatMap((x, who) => (Array.isArray(x[1]) ? x[1].map((c) => ({ ...c, who })) : [])) };
    const old = this.tick - 1; this.in[1 - this.me].delete(old); if (old <= this.acked) for (let t = old; this.in[this.me].delete(t); t--); this.tick++; return out;
  }
  /** whoever runs ahead of the other goes a little slower, so nobody keeps waiting */
  get pace() { const d = (this.adv - this.theirAdv) / 2; return d > 0.6 ? 1 - Math.min(0.06, 0.015 * d) : 1; }
}
