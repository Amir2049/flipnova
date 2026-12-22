// The rules of the fight. No drawing, no clock, no randomness that is not seeded: 60 ticks a second in, events out.
import { CAST, THROW, moveOf } from './moves.js';
export const RING = 5.4, BODY = .62, F = 1 / 60, BUF = 10, PARRY = 8;
export const NOIN = { mx: 0, my: 0, L: 0, H: 0, G: 0, S: 0, D: 0 }; // mx: + toward the opponent, my: ±1 step around him, G held, others pressed this tick, D: ±1 dash
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function rng(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
class Fighter {
  constructor(id, side) { this.id = id; this.c = CAST[id]; this.side = side; this.ki = 0; this.wins = 0; this.place(); }
  place() { Object.assign(this, { x: this.side ? 1.5 : -1.5, z: 0, y: 0, vx: 0, vz: 0, vy: 0, face: 0, st: 'free', t: 0, n: 0, hp: this.c.hp, gu: 100, mv: null, idx: 0, hit: 0, buf: null, bt: 0, gh: 0, gcool: 0, combo: 0, cd: 0, jug: 0, wall: 0, my: 0, mxs: 0, inv: 0, armor: 0, re: 0, dash: 0, flip: 0, src: null, spin: 0 }); }
  to(st, n = 0) { this.st = st; this.t = 0; this.n = n; }
  get busy() { return this.st !== 'free' && this.st !== 'guard'; }
}
export class Fight {
  constructor(a, b, { seed = 1, dmgB = 1, dmgA = 1, time = 60 } = {}) { this.f = [new Fighter(a, 0), new Fighter(b, 1)]; this.dmg = [dmgA, dmgB]; this.r = rng(seed); this.ev = []; this.stop = 0; this.tick = 0; this.time0 = time; this.start(); }
  start() { for (const f of this.f) f.place(); this.time = this.time0 * 60; this.over = null; this.stop = 0; this.sup = null; this.first = 0; this.aim(this.f[0], this.f[1]); this.aim(this.f[1], this.f[0]); }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  aim(a, b) { a.face = Math.atan2(b.x - a.x, b.z - a.z); }
  dist() { const [a, b] = this.f; return Math.hypot(a.x - b.x, a.z - b.z); }
  step(ia = NOIN, ib = NOIN) { // one tick
    this.ev.length = 0; this.tick++; const [a, b] = this.f, inp = [ia, ib];
    for (let i = 0; i < 2; i++) { const f = this.f[i], q = inp[i]; const btn = q.S ? 'S' : q.H ? 'H' : q.L ? 'L' : q.D ? (q.D > 0 ? 'D+' : 'D-') : null; if (btn) { f.buf = btn; f.bt = BUF; f.bmx = q.mx; } else if (this.stop <= 0 && f.bt > 0 && --f.bt === 0) f.buf = null; }
    if (this.stop > 0) { this.stop--; return this.ev; }
    if (this.sup) { this.superTick(); return this.ev; }
    if (!this.over && --this.time <= 0) this.finish('time');
    this.act(a, b, inp[0]); this.act(b, a, inp[1]); if (this.sup) return this.ev; this.strike(a, b); this.strike(b, a); this.move(a, b); this.move(b, a); this.push(a, b); return this.ev;
  }
  // ---------------------------------------------------------- what each one is doing
  act(f, o, q) {
    f.t++; f.inv = Math.max(0, f.inv - 1); f.gcool = Math.max(0, f.gcool - 1); if (f.st !== 'guard' && f.st !== 'bstun') f.gu = Math.min(100, f.gu + .22); if (this.over) { if (f.st === 'atk' && f.t > f.mv.s + f.mv.a + f.mv.r) f.to('free'); if (['guard', 'dash', 'step'].includes(f.st)) f.to('free'); f.mxs = 0; if (!['air', 'down', 'hstun', 'atk'].includes(f.st)) return; }
    const s = f.st;
    if (s === 'free' || s === 'guard') {
      if (f.y <= 0) this.aim(f, o); if (o.st !== 'hstun' && o.st !== 'air' && o.st !== 'crush') o.combo = o.cd = 0;
      if (f.buf && this.begin(f, o, q)) return; const g = q.G && !this.over; if (g && s !== 'guard') { f.to('guard'); f.gh = f.gcool > 0 || q.G === 2 ? 99 : 0; // G 2 = the computer's plain guard, never an accidental parry
        f.gcool = 24; } else if (!g && s === 'guard') f.to('free'); if (f.st === 'guard') f.gh++;
      const v = q.mx > 0 ? f.c.walk : f.c.back; f.mxs = f.st === 'guard' ? q.mx * v * .35 : q.mx * v; if (q.my && f.st === 'free') { f.to('step', 17); f.my = q.my; f.mxs = 0; this.emit('step', { f: f.side }); }
    } else if (s === 'atk') {
      const m = f.mv, end = m.s + m.a; if (f.t < m.s * .55) this.aim(f, o); f.mxs = f.t <= m.s && this.dist() > (m.throw ? .7 : .8) ? m.adv / (m.s * F) : 0; if (f.t === m.s - 2) this.emit('swing', { f: f.side, m });
      if (f.hit && f.buf && f.t >= m.s + 1 && this.cancel(f, o, q)) return; if (!f.hit && f.buf === 'L' && f.t >= end + 3 && f.t < end + 11 && this.cancel(f, o, q)) return;
      if (f.id === 'shams' && f.t > end + 2 && q.my) { f.to('step', 15); f.my = q.my; f.mxs = 0; this.emit('step', { f: f.side }); return; } if (f.t >= end + m.r - (f.hit ? 3 : 0)) f.to('free');
    } else if (s === 'dash') { f.mxs = (f.dash > 0 ? f.c.dash : -f.c.dash * .9) * Math.max(.15, 1 - f.t / f.n * .8); if (f.dash > 0 && !f.c.ghost && this.dist() < .75) f.mxs = 0; if (f.buf && f.t > 3 && f.buf[0] !== 'D' && f.dash > 0) { this.aim(f, o); f.buf === 'S' ? this.begin(f, o, q) : this.go(f, f.c.D); return; } if (f.t >= f.n) { f.to('free'); this.aim(f, o); } }
    else if (s === 'step') { if (f.t >= f.n) { f.to('free'); f.my = 0; } else if (f.t > 9 && f.buf) { f.my = 0; this.aim(f, o); this.begin(f, o, q); } }
    else if (s === 'bstun' || s === 'hstun' || s === 'crush' || s === 'parry') { f.mxs = 0; if (s === 'parry' && f.buf && f.t > 4) { this.begin(f, o, q); return; } if (f.t >= f.n) { if (s === 'crush') f.gu = 60; f.wall = 0; f.to('free'); if (q.G) { f.to('guard'); f.gh = 99; } } }
    else if (s === 'down') { f.mxs = 0; if (this.over && f.hp <= 0) return; if (f.t >= f.n || (f.t > 14 && (q.L || q.H || q.my))) { f.to('rise', 22); f.inv = 30; if (q.my) f.my = q.my; } } else if (s === 'rise') { if (f.t >= f.n) { f.to('free'); f.my = 0; this.aim(f, o); } } else if (s === 'charge') { if (f.t >= f.n) this.superGo(f, o); }
  }
  begin(f, o, q) { const b = f.buf, c = f.c, mx = f.bmx ?? q.mx; f.buf = null; f.bt = 0;
    if (b === 'S') { if (f.ki < 100) return false; f.ki = 0; f.to('charge', 10); f.inv = 26; f.mxs = 0; this.stop = 26; this.emit('flash', { f: f.side }); return true; }
    if (b === 'D+' || b === 'D-') { f.dash = b === 'D+' ? 1 : -1; f.to('dash', f.dash > 0 ? 15 : 14); f.inv = f.dash < 0 ? 6 : 0; this.emit('dash', { f: f.side, d: f.dash }); return true; }
    f.idx = 0; if (b === 'L') { if (q.G) return this.go(f, THROW); return this.go(f, c.L[0]); } return this.go(f, mx > .4 ? c.fH : mx < -.4 ? c.bH : c.H); }
  go(f, m) { f.buf = null; f.bt = 0; f.mv = m; f.hit = 0; f.to('atk'); f.armor = m.heavy && f.c.armor ? 1 : 0; return true; }
  cancel(f, o, q) { const b = f.buf, c = f.c, m = f.mv; if (m.throw) return false; const inL = c.L.indexOf(m);
    if (b === 'S' && f.hit) return f.ki >= 100 ? this.begin(f, o, q) : false; if (inL < 0) return false; if (b === 'L' && inL < 3) { if (o.y <= 0 || inL < 3) this.aim(f, o); return this.go(f, c.L[inL + 1]); } if (b === 'H' && f.hit && inL < 3) { this.aim(f, o); return this.go(f, c.LH[inL]); } if (b === 'D+' && f.hit === 1 && f.ki >= 20) { f.ki -= 20; this.emit('rush', { f: f.side }); return this.begin(f, o, q); } return false; }
  // ---------------------------------------------------------- did it land?
  strike(f, o) {
    if (f.st !== 'atk' || f.hit || this.over) return; const m = f.mv; if (f.t < m.s || f.t >= m.s + m.a) return; if (o.inv > 0 || o.st === 'down' || o.st === 'rise' || o.st === 'charge') return; const dx = o.x - f.x, dz = o.z - f.z, sn = Math.sin(f.face), cs = Math.cos(f.face), fw = dx * sn + dz * cs, lat = Math.abs(dx * cs - dz * sn); const rc = m.reach * (f.id === 'gabal' || f.id === 'hares' ? 1.1 : 1) + (o.y > 0 ? .25 : 0) + .1; if (fw < -.1 || fw > rc || lat > m.wide * (o.st === 'step' && o.t < 12 ? .7 : 1.15) || o.y > 2.1) return;
    if (m.throw) { if (o.y > 0 || ['atk', 'hstun', 'bstun', 'crush', 'step'].includes(o.st)) return; f.hit = 1; this.throwIt(f, o); return; }
    f.hit = 1; const at = { f: f.side, o: o.side, m, x: f.x + dx * .72, z: f.z + dz * .72, y: o.y > .2 ? o.y + .9 : m.hy * 1.7 }; const back = o.st === 'guard' || o.st === 'bstun';
    if (o.st === 'guard' && o.gh <= PARRY) { o.to('parry', 20); o.inv = 12; o.ki = Math.min(100, o.ki + 18); o.gu = Math.min(100, o.gu + 20); f.to('crush', m.heavy ? 52 : 40); f.vx = -sn * 1.6; f.vz = -cs * 1.6; f.par = 1; this.stop = 14; this.emit('parry', at); return; }
    if (back) { const k = o.c.gold ? .5 : 1; o.gu -= m.gd * k; const chip = m.heavy ? 6 : 0; o.hp = Math.max(1, o.hp - chip); f.hit = 2; f.ki = Math.min(100, f.ki + 2); o.ki = Math.min(100, o.ki + 1.5); o.vx = sn * m.kb * .8; o.vz = cs * m.kb * .8; f.vx = -sn * .9; f.vz = -cs * .9; if (o.gu <= 0) { o.gu = 0; o.to('crush', 62); o.par = 0; this.stop = 16; this.emit('crush', at); } else { o.to('bstun', m.heavy ? 17 : 11); this.stop = m.heavy ? 6 : 3; this.emit('block', at); } return; }
    if (o.armor && o.st === 'atk' && o.t < o.mv.s + 1 && !m.heavy) { o.armor = 0; this.hurt(f, o, m.d * .6); this.stop = 5; this.emit('armor', at); if (o.hp <= 0) this.ko(f, o, sn, cs, at); return; }
    const ctr = o.st === 'atk' && o.t <= o.mv.s + o.mv.a, pun = o.st === 'crush' || (o.st === 'atk' && !ctr); let d = m.d * (ctr ? 1.25 : 1); o.combo = ['hstun', 'air', 'crush'].includes(o.st) ? o.combo + 1 : 1; if (o.combo === 1) o.cd = 0; const sc = Math.max(.28, 1 - (o.combo - 1) * .1); if (f.id === 'zein' && f.hp < f.c.hp * .25) d *= 1.18; d = this.hurt(f, o, d * sc); o.cd += d;
    f.ki = Math.min(100, f.ki + d * .13); o.ki = Math.min(100, o.ki + d * .1); this.stop = m.stop + (ctr ? 3 : 0); o.src = m; o.flip ^= 1; const ev = { ...at, d, combo: o.combo, total: o.cd, ctr, pun, heavy: m.heavy }; if (!this.first) { this.first = 1; ev.first = 1; } if (o.hp <= 0) return this.ko(f, o, sn, cs, ev); const kb = m.kb;
    if (o.y > 0 || o.st === 'air') { o.jug++; const up = m.up ? Math.max(1.6, m.up * .72 - o.jug * .55) : m.kd ? 1.8 : Math.max(.6, 3 - o.jug * .42); o.to('air'); o.vy = up; const p = m.kd ? kb : 1.0; o.vx = sn * p; o.vz = cs * p; o.hard = m.kd; }
    else if (m.up) { o.to('air'); o.jug = 0; o.vy = m.up; o.vx = sn * kb; o.vz = cs * kb; o.y = .02; o.hard = m.kd; } else { o.to('hstun', m.st + (ctr ? 9 : 0)); o.vx = sn * kb; o.vz = cs * kb; }
    this.emit('hit', ev);
  }
  hurt(f, o, d) { d = Math.round(d * this.dmg[f.side]); o.hp = Math.max(0, o.hp - d); return d; }
  ko(f, o, sn, cs, ev) { o.to('air'); o.vy = 4.6; o.vx = sn * 5.4; o.vz = cs * 5.4; o.y = Math.max(o.y, .02); o.hard = 1; this.stop = 22; this.emit('hit', { ...ev, heavy: 1, ko: 1 }); this.finish('ko', f.side); }
  finish(why, side) { if (this.over) return; const [a, b] = this.f, ra = a.hp / a.c.hp, rb = b.hp / b.c.hp; const w = side ?? (Math.abs(ra - rb) < .0005 ? -1 : ra > rb ? 0 : 1); this.over = { why, w, perfect: w >= 0 && this.f[w].hp >= this.f[w].c.hp }; if (w >= 0) this.f[w].wins++; this.emit('over', this.over); }
  throwIt(f, o) { const sn = Math.sin(f.face), cs = Math.cos(f.face), big = f.c.armor ? 1.35 : 1, d = this.hurt(f, o, 92 * big); o.combo = 1; o.cd = d; f.ki = Math.min(100, f.ki + 12); const ev = { f: f.side, o: o.side, m: f.mv, d, combo: 1, total: d, heavy: 1, thr: 1, x: o.x, z: o.z, y: 1.1 }; o.x = f.x - sn * .5; o.z = f.z - cs * .5; f.face += Math.PI; if (o.hp <= 0) return this.ko(f, o, -sn, -cs, ev); o.to('air'); o.jug = 9; o.y = .5; o.vy = 3.4; o.vx = -sn * 4.6; o.vz = -cs * 4.6; o.hard = 1; o.face = f.face + Math.PI; this.stop = 8; this.emit('hit', ev); }
  // ---------------------------------------------------------- the big one
  superGo(f, o) { this.aim(f, o); const d = this.dist(); f.to('free'); const ok = !['down', 'rise'].includes(o.st) && o.inv <= 0 && o.y < 1.6; if (d < 3.4 && ok) { if (o.st === 'guard') { const c = Math.min(o.hp - 1, this.hurt(f, { ...o, hp: 1e4 }, 70)); o.hp -= c; o.gu = 0; o.to('crush', 58); o.par = 0; f.x = o.x - Math.sin(f.face) * .9; f.z = o.z - Math.cos(f.face) * .9; f.inv = 8; this.stop = 12; this.emit('crush', { f: f.side, o: o.side, m: f.c.super, x: o.x, z: o.z, y: 1.2, sup: 1 }); return; } this.sup = { f, o, i: -1, t: 0, n: 0, tot: 0 }; o.combo = 0; o.cd = 0; f.to('super'); o.to('victim'); o.y = 0; o.vx = o.vz = 0; o.face = f.face + Math.PI; f.x = o.x - Math.sin(f.face) * .95; f.z = o.z - Math.cos(f.face) * .95; this.inside(f, o); this.emit('super', { f: f.side }); } else { this.emit('whiff', { f: f.side }); f.x += Math.sin(f.face) * Math.min(2.4, Math.max(0, d - .8)); f.z += Math.cos(f.face) * Math.min(2.4, Math.max(0, d - .8)); f.to('crush', 34); f.par = 0; } }
  inside(f, o) { for (let k = 0; k < 3; k++) for (const w of [f, o]) { const R = Math.hypot(w.x, w.z), v = R - RING + .02; if (v > 0) { const nx = w.x / R * v, nz = w.z / R * v; f.x -= nx; f.z -= nz; o.x -= nx; o.z -= nz; } } } // both slide in together, so the blows still reach
  superTick() { const s = this.sup, { f, o } = s, q = f.c.super.seq; f.t++; o.t++; if (s.i < 0 || f.t >= s.n) { s.i++; if (s.i >= q.length) { this.sup = null; f.to('free'); return; } const [an, w] = q[s.i]; f.mv = { ...moveOf(an), s: w, a: 3, r: 14, heavy: 1 }; s.n = w + (s.i === q.length - 1 ? 40 : s.i === q.length - 2 ? 16 : 7); f.t = 0; f.idx = s.i; }
    const m = f.mv; if (f.t === m.s - 2) this.emit('swing', { f: f.side, m }); if (f.t === m.s) { const last = s.i === q.length - 1, d = this.hurt(f, o, q[s.i][2]); o.combo++; o.cd += d; o.flip ^= 1; o.t = 0; o.src = m; const sn = Math.sin(f.face), cs = Math.cos(f.face), ev = { f: f.side, o: o.side, m, d, combo: o.combo, total: o.cd, heavy: 1, sup: last ? 2 : 1, x: f.x + sn * .75, z: f.z + cs * .75, y: m.hy * 1.7 }; if (!last) { o.x += sn * .05; o.z += cs * .05; f.x += sn * .05; f.z += cs * .05; this.inside(f, o); this.stop = s.i > q.length - 3 ? 7 : 3; if (o.hp <= 0) o.hp = 1; this.emit('hit', ev); } else { this.sup = null; f.to('atk'); f.hit = 1; f.t = m.s; f.mv = { ...m, a: 4, r: 26 }; if (o.hp <= 1) { o.hp = 0; return this.ko(f, o, sn, cs, ev); } o.to('air'); o.y = .02; o.vy = 4.2; o.vx = sn * 8; o.vz = cs * 8; o.hard = 1; o.jug = 9; this.stop = 18; this.emit('hit', ev); } } }
  // ---------------------------------------------------------- bodies
  move(f, o) {
    const sn = Math.sin(f.face), cs = Math.cos(f.face); if (f.y > 0 || f.st === 'air') { f.vy -= 14.5 * F; f.y += f.vy * F; f.x += f.vx * F; f.z += f.vz * F; if (f.y <= 0) { f.y = 0; const h = f.vy; f.vy = 0; if (f.hard && f.bounce !== 1 && h < -3) { f.bounce = 1; f.vy = 1.9; f.y = .01; f.vx *= .55; f.vz *= .55; this.emit('land', { f: f.side, hard: 1 }); } else { f.bounce = 0; f.vx *= .4; f.vz *= .4; f.to('down', 30); f.jug = 0; f.wall = 0; this.emit('land', { f: f.side, hard: 0 }); } } }
    else { f.x += (sn * f.mxs + f.vx) * F; f.z += (cs * f.mxs + f.vz) * F; if (f.my && (f.st === 'step' || f.st === 'rise')) { const v = 3.7 * f.my * F * Math.max(0, 1 - f.t / f.n * .7), tx = o.x - f.x, tz = o.z - f.z, d = Math.hypot(tx, tz) || 1; f.x += (-tz / d) * v; f.z += (tx / d) * v; if (f.t > 6) this.aim(f, o); } const k = Math.exp(-7.5 * F); f.vx *= k; f.vz *= k; }
    const R = Math.hypot(f.x, f.z); if (R > RING) { const nx = f.x / R, nz = f.z / R, v = f.vx * nx + f.vz * nz; f.x = nx * RING; f.z = nz * RING; if (v > 2.6 && !f.wall && ['hstun', 'air', 'crush'].includes(f.st)) { f.wall = 1; f.vx = -nx * 1.1; f.vz = -nz * 1.1; const d = Math.min(f.hp - (this.over ? 0 : 1), 26); if (!this.over) f.hp -= d; if (f.y > .15 || f.st === 'air') { f.vy = Math.max(f.vy, 2.3); f.hard = 0; } else f.to('hstun', 40); if (!this.over) this.stop = 8; this.emit('wall', { f: f.side, x: f.x, z: f.z, y: f.y + 1, a: Math.atan2(nx, nz) }); } else if (v > 0) { f.vx -= nx * v; f.vz -= nz * v; } }
  }
  push(a, b) { if (a.st === 'down' || b.st === 'down' || a.y > .7 || b.y > .7) return; const gh = (f) => f.c.ghost && f.st === 'dash' && f.dash > 0; if (gh(a) || gh(b)) return; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < BODY) { if (d < .01) { dx = 1; dz = 0; d = 1; } const p = (BODY - d) / 2 / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; } for (const f of [a, b]) { const R = Math.hypot(f.x, f.z); if (R > RING) { f.x *= RING / R; f.z *= RING / R; } } }
}
