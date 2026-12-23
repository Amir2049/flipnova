// Lockstep for two to four: every computer runs the whole match and they send each other nothing but buttons. A tick (1/60 s)
// is played only when everybody's buttons for it are known; what you press now is used `delay` ticks later, everywhere, so
// there is time for it to travel. Seat 0 (who opened the room) is the middle: the others talk only to it, and it passes on
// what each of them pressed. Every packet repeats whatever that side has not confirmed, so a lost one costs nothing, and a
// line that was cut for a while goes on where it stopped. A seat that is given up (end) is played on by the middle with empty
// hands, so all still see the same buttons.
// No imports, no DOM: tests/net.test.mjs plays it over a bad line.
const B = ['jump', 'punch', 'grab', 'bomb', 'taunt', 'start', 'walk'];
const q7 = (v) => Math.round(Math.max(-1, Math.min(1, v || 0)) * 127) + 127;
/** stick and buttons in one number: both sides play the rounded stick, or they would drift */
export const pack = (s = {}) => { let b = 0; B.forEach((k, i) => { if (s[k]) b |= 1 << i; }); return ((q7(s.mx) << 15) | (q7(s.mz) << 7) | b) >>> 0; };
export const unpack = (n) => { n = Number.isInteger(n) ? n : NEUTRAL; const s = { mx: Math.min(1, (((n >> 15) & 255) - 127) / 127), mz: Math.min(1, (((n >> 7) & 255) - 127) / 127) }; B.forEach((k, i) => { s[k] = !!(n & (1 << i)); }); s.any = s.jump || s.punch || s.grab || s.bomb; return s; };
export const NEUTRAL = pack({});

const MOST = 600;                       // ticks one packet may hold
export class Lockstep {
  /** me: my seat, 0..n-1. send(packet, seat) goes to that seat in any order, or not at all */
  constructor(me, delay, send, n = 2) {
    this.me = me; this.n = n; this.delay = delay; this.send = send; this.tick = 0; this.cmds = []; this.ended = new Set(); this.high = delay - 1;
    this.in = Array.from({ length: n }, () => { const M = new Map(); for (let t = 0; t < delay; t++) M.set(t, [NEUTRAL]); return M; }); this.got = Array(n).fill(delay - 1);
    this.links = new Map(); for (let s = 0; s < n; s++) if (s !== me && (me === 0 || s === 0)) this.links.set(s, { acked: Array(n).fill(delay - 1), n: 0, adv: 0, theirAdv: 0 });
  }
  /** something everybody must do on the same tick (rematch, pick a card); goes out with the next buttons */
  cmd(c) { this.cmds.push(c); }
  /** sample my buttons for the tick `delay` from now, once a tick. The delay may change on the way: everybody's own is his own
   *  business (longer: the same buttons a few ticks more, shorter: none are taken until it fits) */
  sample(state) { const to = this.tick + this.delay; if (to <= this.high) return; const b = pack(state); while (this.high < to) { const e = [b]; if (this.cmds.length) e.push(this.cmds.splice(0)); this.in[this.me].set(++this.high, e); } this.got[this.me] = this.high; this._fill(); this.flush(); }
  /** the middle plays an empty seat as far as it has played itself */
  _fill() { for (const s of this.ended) while (this.got[s] < this.high) this.in[s].set(++this.got[s], [NEUTRAL]); }
  /** the middle gives up on a seat: from the first button nobody has on, it does nothing */
  end(seat) { if (this.me || !this.links.delete(seat)) return; this.ended.add(seat); this._fill(); }
  flush() {
    for (const [to, L] of this.links) {
      const s = []; for (let p = 0; p < this.n; p++) { if (p === to || (this.me && p !== this.me)) continue; const f = L.acked[p] + 1, a = []; for (let t = f; t <= this.got[p] && a.length < MOST; t++) a.push(this.in[p].get(t)); s.push([p, f, a]); }
      this.send({ s, k: [...this.got], n: this.tick, v: L.adv }, to);
    }
  }
  receive(from, p) {
    const L = this.links.get(from); if (!L || !p || !Array.isArray(p.s) || !Array.isArray(p.k) || p.s.length > this.n) return;
    for (const e of p.s) {
      const [s, f, a] = Array.isArray(e) ? e : []; if (!this.in[s] || s === this.me || (!this.me && s !== from) || !Number.isInteger(f) || !Array.isArray(a) || a.length > MOST) continue; const T = this.in[s];
      a.forEach((x, i) => { const t = f + i; if (t > this.got[s] && t < this.tick + MOST && Array.isArray(x) && !T.has(t)) T.set(t, x); }); while (T.has(this.got[s] + 1)) this.got[s]++;
    }
    for (let s = 0; s < this.n; s++) if (p.k[s] > L.acked[s] && p.k[s] <= this.got[s]) L.acked[s] = p.k[s];
    if (p.n >= L.n) { L.n = p.n; L.adv = this.tick - p.n; L.theirAdv = p.v || 0; }
  }
  /** the seats whose buttons for this tick are not here yet */
  get missing() { const a = []; for (let s = 0; s < this.n; s++) if (!this.in[s].has(this.tick)) a.push(s); return a; }
  get ready() { return this.in.every((M) => M.has(this.tick)); }
  /** the buttons and commands of this tick, and on to the next */
  take() {
    const e = this.in.map((M) => M.get(this.tick)), out = { tick: this.tick, inputs: e.map((x) => unpack(x[0])), cmds: e.flatMap((x, who) => (Array.isArray(x[1]) ? x[1].map((c) => ({ ...c, who })) : [])) };
    this.in.forEach((M, s) => { let t = this.tick - 1; for (const [to, L] of this.links) if (to !== s && (!this.me || s === this.me)) t = Math.min(t, L.acked[s]); while (M.delete(t)) t--; }); this.tick++; return out;      // kept until everybody it goes to has it
  }
  /** whoever runs ahead of the others goes a little slower, so nobody keeps waiting */
  get pace() { let d = 0; for (const L of this.links.values()) d = Math.max(d, (L.adv - L.theirAdv) / 2); return d > 0.6 ? 1 - Math.min(0.06, 0.015 * d) : 1; }
}
