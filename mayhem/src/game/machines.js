// THE MACHINES of the arenas (venues.js): ropes, a train, a wrecking ball, pinball, a bull, cannons and a kraken, stamps.
// Rules only, no drawing (render/venueSets.js, venue.js): positions and velocities, so both physics engines and both sides
// of an online match agree. Everything has a warning, everything can be used by a fighter, and what it does to somebody
// counts for whoever set it off. Every machine has the same few methods:
//   step(dt, g)                      one step of the match (only while people fight: `live`)
//   hit(f, x, z, r, dir, k)          a fist or a weapon lands at x, z: true = it was the machine he hit
//   bad(x, z)                        for the bots: null, or { x, z, t } = a way out (unit vector) and how soon it hurts
//   lure(f, me, foes)                for the bots: null, or { x, z, punch } = a place where he can use it now
const TAU = 6.283185307179586, { sin, cos, min, max, abs, hypot, sqrt } = Math;
const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const where = (f) => (f.center ? f.center() : f.body.translation());
const can = (f) => f.alive && !f.sunk && !f.heldBy && (f.state === 'normal' || f.state === 'ko');

class Machine {
  constructor(S, shape) { this.S = S; this.M = S.M; this.shape = shape; this.events = []; this.reset(); }
  reset() { this.t = 0; this.hitT = new Map(); }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }
  /** the same body is not hit twice by one pass */
  once(f, g, wait = 0.6) { if (g.time - (this.hitT.get(f) ?? -99) < wait) return false; this.hitT.set(f, g.time); return true; }
  /** a body takes it: v = where it sends him; by = who set it off (nobody: whoever touched him last keeps the credit) */
  fling(g, f, v, dmg, ko, by, what) {
    const m = 1 / sqrt(max(0.7, f.def?.mass ?? 1)), c = where(f), was = f.hp; f.lastArm = null; f.lastWhat = what; f.lastWhatT = g.time; f.takeHit(dmg, { x: v.x * m, y: v.y * m, z: v.z * m }, by && by !== f ? by : null, 'machine', { ko, at: { x: c.x, y: c.y, z: c.z } });
    if (f.hp >= was && f.alive) return false; if (by && by !== f && by.stats) by.stats.traps = (by.stats.traps || 0) + 1; else if (f.lastHitBy && g.time - f.lastHitT < 1.6) f.lastHow = 'machine'; g.log?.('machine', { who: f.name, by: by?.name, what }); this.emit('hit', { f, x: c.x, y: c.y, z: c.z, what, dmg, by }); return true;
  }
  /** crates, barrels and bombs fly too */
  shove(g, test, v, k = 1) { for (const it of g.items?.list || []) { if (it.heldBy || !it.body) continue; const p = it.body.translation(); if (!test(p, it.radius || 0.4) || g.time - (it.machT ?? -9) < 0.5) continue; it.machT = g.time; const m = it.body.mass(); it.body.applyImpulse({ x: v.x * k * m, y: v.y * k * m, z: v.z * k * m }, true); } }
  /** sudden death: the machine hardly rests any more */
  hurry() {}
  hit() { return false; } bad() { return null; } lure() { return null; } step() {}
  /** a red plate somebody steps on */
  plate(g, list, i, r = 0.62) { const [x, z] = list[i]; for (const f of g.fighters) { if (!f.alive || f.enemy || f.state !== 'normal' || !f.grounded) continue; const t = f.body.translation(); if (hypot(t.x - x, t.z - z) < r && t.y < 1.7) return f; } return null; }
}

/** THE BIG RING: ropes all round. Too fast or too slow, nobody walks through; only who flies over them is out */
class RopeBox extends Machine {
  reset() { super.reset(); this.cool = new Map(); this.off = false; }
  hurry() { this.off = true; }      // the ropes come down
  test(p, v, key, time) {
    const M = this.M; if (this.off) return null; if (p.y > M.over || p.y < 0.1) return null; let out = null;
    for (let i = 0; i < 4; i++) {
      const nx = i === 0 ? 1 : i === 1 ? -1 : 0, nz = i === 2 ? 1 : i === 3 ? -1 : 0, lim = nx ? M.x : M.z, d = p.x * nx + p.z * nz; if (d < lim - 0.42 || d > lim + 0.45) continue;
      const vn = v.x * nx + v.z * nz; if (vn < 0.05 && d < lim - 0.1) continue; const last = this.cool.get(key), again = last && last.i === i && time - last.t < 0.55;
      if (vn > 3.2 && !again) { const o = min(M.out[1], max(M.out[0], vn * 1.2)); this.cool.set(key, { i, t: time }); out = { x: v.x - (vn + o) * nx, y: max(v.y, M.lift), z: v.z - (vn + o) * nz, vn, i, u: nx ? p.z : p.x, fast: true }; v = out; }
      else if (vn > -1.2) { const back = d > lim - 0.12 ? 2.2 : 0; out = { x: v.x - (vn + back) * nx, y: v.y, z: v.z - (vn + back) * nz, vn, i, u: nx ? p.z : p.x, fast: out?.fast }; v = out; }
    }
    return out;
  }
  step(dt, g) {
    const M = this.M;
    for (const f of g.fighters) {
      if (!f.alive || f.heldBy || f.sunk || f.state === 'ledge') continue; const rag = f.ragdoll?.active && !f.ragdoll.pinned, p = where(f), v = rag ? f.ragdoll.velocity() : f.body.linvel(), n = this.test(p, v, f, g.time); if (!n) continue; if (g.time - (f.overT ?? -9) < 1) continue;
      if (rag && n.fast && n.vn > M.top) { f.overT = g.time; f.ragdoll.applyImpulseAll({ x: 0, y: max(0, 7.6 - v.y), z: 0 }); this.emit('over', { f, i: n.i, u: n.u, v: n.vn, x: p.x, y: p.y, z: p.z }); g.log?.('over_rope', { who: f.name, by: f.lastHitBy?.name }); continue; }      // hit that hard he goes over the top
      if (rag) f.ragdoll.applyImpulseAll({ x: n.x - v.x, y: n.y - v.y, z: n.z - v.z }); else f.body.setLinvel({ x: n.x, y: n.y, z: n.z }, true); if (!n.fast) continue;
      if (f.state === 'normal') { f.ropeT = g.time + M.lariat; f.ropeN = (f.ropeN || 0) + 1; } this.emit('rope', { f, i: n.i, u: n.u, v: n.vn, x: p.x, y: p.y, z: p.z }); g.log?.('rope', { who: f.name, speed: +n.vn.toFixed(1), state: f.state });
    }
    for (const it of g.items?.list || []) { if (it.dead || it.heldBy || !it.body) continue; const p = it.body.translation(), v = it.body.linvel(), n = this.test({ x: p.x, y: p.y + 0.3, z: p.z }, v, it, g.time); if (n) { it.body.setLinvel({ x: n.x, y: n.y, z: n.z }, true); if (n.fast) this.emit('rope', { i: n.i, u: n.u, v: n.vn, x: p.x, y: p.y, z: p.z }); } }
  }
  /** far from him and the ropes behind: run into them first */
  lure(f, me, foes) { const M = this.M, e = foes[0]; if (!e || f.ropeT > 0 && f.ropeT > f.game.time || e.d < 3 || e.d > 9) return null; const dx = (me.x - e.x) / e.d, dz = (me.z - e.z) / e.d, wx = abs(dx) > abs(dz) ? (dx > 0 ? M.x : -M.x) : me.x, wz = abs(dx) > abs(dz) ? me.z : dz > 0 ? M.z : -M.z; return hypot(wx - me.x, wz - me.z) < 3 ? { x: wx + (wx - me.x) * 0.5, z: wz + (wz - me.z) * 0.5, run: true } : null; }
}

/** CLAY STATION */
class Train extends Machine {
  get ready() { return this.phase === 'idle' && this.pt >= this.M.cool; }
  reset() { super.reset(); this.phase = 'idle'; this.pt = this.M.cool; this.next = this.M.first + this.M.cool; this.dir = 1; this.x = -99; this.by = null; this.down = [0, 0]; }
  hurry(dt) { if (this.phase === 'idle') this.pt += dt * 1.6; }
  call(by) { if (this.phase !== 'idle' || (by && this.pt < this.M.cool)) return false; this.phase = 'bell'; this.pt = 0; this.by = by; this.dir = -this.dir; this.emit('bell', { by }); return true; }
  step(dt, g) {
    const M = this.M; this.t += dt; this.pt += dt; M.buttons.forEach((b, i) => { const f = this.plate(g, M.buttons, i); if (f && !this.down[i] && this.call(f)) { this.emit('press', { i, f }); g.log?.('train_call', { who: f.name }); } this.down[i] = f ? 1 : 0; });
    if (this.phase === 'idle') { if (this.pt > this.next) { this.call(null); this.next = M.every; } return; }
    if (this.phase === 'bell') { if (this.pt >= M.warn) { this.phase = 'run'; this.pt = 0; this.x = -this.dir * M.far; this.emit('run', { dir: this.dir }); } return; }
    const x0 = this.x; this.x += this.dir * M.speed * dt; const a = min(x0, this.x) - (this.dir > 0 ? M.len : 0), b = max(x0, this.x) + (this.dir > 0 ? 0 : M.len);
    for (const f of g.fighters) { if (!can(f)) continue; const p = where(f); if (p.x < a - 0.3 || p.x > b + 0.3 || abs(p.z - M.z) > M.hw + 0.28 || p.y > 3 || !this.once(f, g, 1.2)) continue; const s = p.z >= M.z ? 1 : -1; this.fling(g, f, { x: this.dir * M.push, y: M.up, z: s * 3.4 }, M.dmg, M.ko, this.by, 'train'); }
    this.shove(g, (p, r) => p.x > a - r && p.x < b + r && abs(p.z - M.z) < M.hw + r && p.y < 3, { x: this.dir * 12, y: 6, z: 2 });
    if (abs(this.x) > M.far + M.len && this.x * this.dir > 0) { this.phase = 'idle'; this.pt = 0; this.x = -99; this.by = null; }
  }
  bad(x, z) { const M = this.M, d = z - M.z; if (this.phase === 'idle' || abs(d) > M.hw + 0.55) return null; return { x: 0, z: d >= 0 ? 1 : -1, t: this.phase === 'run' ? 0 : M.warn - this.pt }; }
  lure(f, me, foes) { const M = this.M; if (this.phase !== 'idle' || this.pt < M.cool || abs(me.z - M.z) < M.hw + 0.4 || !foes.some((e) => abs(e.z - M.z) < M.hw + 0.3)) return null; const b = M.buttons.map(([x, z]) => ({ x, z, d: hypot(x - me.x, z - me.z) })).sort((p, q) => p.d - q.d)[0]; return b.d < 6 && (b.z - M.z) * (me.z - M.z) > 0 ? { ...b, run: true } : null; }
}

/** THE WRECKING YARD: a ball on a chain. Punched it goes the way of the punch and comes back */
class Ball extends Machine {
  reset() { super.reset(); this.x = 0; this.z = 0; this.vx = 0; this.vz = 0; this.by = null; this.byT = -9; this.next = this.M.first; this.warn = 0; this.aim = null; }
  get v() { return hypot(this.vx, this.vz); }
  hurry(dt) { this.t += dt * 2; }
  kick(g, dx, dz, s, by) { const M = this.M; this.vx = this.vx * 0.35 + dx * s; this.vz = this.vz * 0.35 + dz * s; const v = this.v; if (v > M.top) { this.vx *= M.top / v; this.vz *= M.top / v; } this.by = by; this.byT = g.time; this.t = 0; this.warn = 0; if (by) this.hitT.set(by, g.time); }
  hit(f, x, z, r, dir, k = 1) { const M = this.M; if (hypot(x - this.x, z - this.z) > M.r + r) return false; const g = f.game; this.kick(g, dir.x, dir.z, M.kick * min(1.35, k), f); this.emit('kick', { f, x: this.x, z: this.z, k }); g.log?.('ball_kick', { who: f.name }); return true; }
  step(dt, g) {
    const M = this.M; this.t += dt; const e = 1 - M.damp * dt; this.vx = (this.vx - M.w * M.w * this.x * dt) * e; this.vz = (this.vz - M.w * M.w * this.z * dt) * e; this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.warn > 0) { if ((this.warn -= dt) <= 0) { const T = this.aim, p = T && T.alive ? where(T) : { x: 1, z: 0 }, dx = p.x - this.x, dz = p.z - this.z, d = hypot(dx, dz) || 1; this.kick(g, dx / d, dz / d, M.own, null); this.emit('swing', {}); this.next = M.every; } }
    else if (this.t > this.next && this.v < 4) { const L = g.fighters.filter((f) => f.alive && f.state === 'normal' && !f.enemy); this.aim = L.sort((a, b) => (b.lives || 0) * 1e4 + b.hp - (a.lives || 0) * 1e4 - a.hp || a.slot - b.slot)[0] || null; this.warn = M.warn; this.emit('creak', { x: this.x, z: this.z }); }
    const v = this.v;
    for (const f of g.fighters) {
      if (!can(f)) continue; const p = where(f), dx = p.x - this.x, dz = p.z - this.z, d = hypot(dx, dz) || 1, R = M.r + 0.36; if (d > R || p.y > 2.6) continue; const nx = dx / d, nz = dz / d, bv = f.state === 'normal' ? f.body.linvel() : { x: 0, y: 0, z: 0 }, on = this.vx * nx + this.vz * nz;
      if (on > M.hurt) { if (this.once(f, g, 0.5)) { const s = on * M.push[0] + M.push[1]; if (this.fling(g, f, { x: (nx * 0.55 + this.vx / v * 0.45) * s, y: M.up * min(1.3, on / 7 + 0.3), z: (nz * 0.55 + this.vz / v * 0.45) * s }, M.dmg[0] + M.dmg[1] * on, on > M.ko ? 0.8 : 0, g.time - this.byT < 4 ? this.by : null, 'ball')) { this.vx *= 0.75; this.vz *= 0.75; } } continue; }
      if (f.state !== 'normal') continue; const into = -(bv.x * nx + bv.z * nz); if (into > 0) { f.body.setLinvel({ x: bv.x + nx * (into + 0.6), y: bv.y, z: bv.z + nz * (into + 0.6) }, true); if (v < 5) { this.vx -= nx * into * 5 * dt; this.vz -= nz * into * 5 * dt; } }
    }
    if (v > 2) this.shove(g, (p, r) => hypot(p.x - this.x, p.z - this.z) < M.r + r && p.y < 2.2, { x: this.vx * 1.2, y: 3, z: this.vz * 1.2 });
  }
  bad(x, z) { const M = this.M, v = this.v; if (v < M.hurt) return null; const dx = x - this.x, dz = z - this.z, ux = this.vx / v, uz = this.vz / v, al = dx * ux + dz * uz, si = dx * -uz + dz * ux; if (al < -0.4 || al > v * 0.75 || abs(si) > M.r + 0.6) return null; const s = si >= 0 ? 1 : -1; return { x: -uz * s, z: ux * s, t: max(0, (al - M.r) / v) }; }
  /** behind the ball with somebody on the other side of it */
  lure(f, me, foes) {
    if (this.v > 3) return null; const M = this.M, dm = hypot(me.x - this.x, me.z - this.z); if (dm > 5.5) return null;
    for (const e of foes) { const dx = e.x - this.x, dz = e.z - this.z, d = hypot(dx, dz); if (d < M.r + 0.5 || d > 8.5) continue; const bx = this.x - dx / d * (M.r + 0.75), bz = this.z - dz / d * (M.r + 0.75), o = hypot(bx - me.x, bz - me.z); if (o < 0.6) return { x: this.x, z: this.z, punch: true }; if (o < 2.6) return { x: bx, z: bz, run: o > 1.5 }; } return null;
  }
}

/** PINBALL: bumpers, two flippers and now and then a steel ball */
class Pinball extends Machine {
  reset() { super.reset(); this.flips = [{ t: 0, cool: 0, u: 0 }, { t: 0, cool: 0, u: 0 }]; this.ball = null; this.next = this.M.ball.first; this.lit = this.M.bumpers.map(() => 0); this.combo = new Map(); }
  hurry(dt) { if (!this.ball) this.t += dt * 2; }
  step(dt, g) {
    const M = this.M; this.t += dt; this.lit = this.lit.map((v) => max(0, v - dt));
    for (const f of g.fighters) {
      if (!can(f)) continue; const p = where(f), rag = f.ragdoll?.active && !f.ragdoll.pinned; if (p.y > 1.9 || p.y < 0) continue;
      M.bumpers.forEach(([x, z], i) => {
        const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || 1; if (d > M.r + 0.42 || !this.once(f, g, 0.28)) return; const nx = dx / d, nz = dz / d, v = rag ? f.ragdoll.velocity() : f.body.linvel(), hard = f.state === 'ko' || f.stun > 0 || g.time - f.lastHitT < 0.9 || hypot(v.x, v.z) > 6.5, s = hard ? M.kick : M.soft; this.lit[i] = 0.4;
        const C = this.combo.get(f) || { n: 0, t: -9 }; C.n = g.time - C.t < 1.6 ? C.n + 1 : 1; C.t = g.time; this.combo.set(f, C);
        if (hard) this.fling(g, f, { x: nx * s, y: M.up, z: nz * s }, M.dmg * min(4, C.n), 0, g.time - f.lastHitT < 2.5 ? f.lastHitBy : null, 'bumper'); else f.body.setLinvel({ x: nx * s, y: max(v.y, 1.2), z: nz * s }, true);
        this.emit('bump', { i, f, n: C.n, hard, x: p.x, z: p.z });
      });
    }
    this._flippers(dt, g); this._ball(dt, g);
  }
  /** which flipper he stands on: 0 left, 1 right, -1 none */
  over(x, z) { const F = this.M.flip; if (abs(z - F.z) > F.hw + 0.12) return -1; const u = F.x - abs(x); return u > -0.15 && u < F.len ? (x < 0 ? 0 : 1) : -1; }
  _flippers(dt, g) {
    const F = this.M.flip; this.flips.forEach((P, i) => {
      P.cool = max(0, P.cool - dt); const on = g.fighters.filter((f) => { if (!can(f)) return false; const p = where(f); return p.y < 1.5 && this.over(p.x, p.z) === i; });
      if (P.t <= 0 && P.cool <= 0 && on.length) { P.t = F.wait; this.emit('cock', { i }); }
      if (P.t > 0 && (P.t -= dt) <= 0) { P.cool = F.cool; this.emit('flip', { i }); for (const f of on) { const h = g.time - f.lastHitT < 2 ? f.lastHitBy : null; this.fling(g, f, { x: (i ? -1 : 1) * 2.2, y: F.up, z: -F.back }, F.dmg, 0.35, h, 'flipper'); }
        const B = this.ball; if (B && this.over(B.x, B.z) === i) { B.vz = -abs(B.vz) - 5; B.vx += (i ? -1 : 1) * 2; } this.shove(g, (p) => p.y < 1.4 && this.over(p.x, p.z) === i, { x: 0, y: 7, z: -7 }); }
    });
  }
  _ball(dt, g) {
    const M = this.M, K = M.ball; if (!this.ball) { if (this.t > this.next) { const s = g.rng.next() < 0.5 ? -1 : 1; this.ball = { x: s * K.from[0], z: K.from[1], vx: -s * K.v * 0.75, vz: K.v * 0.5, y: 0, vy: 0, t: 0, by: null }; this.emit('launch', { x: s * K.from[0], z: K.from[1] }); } return; }
    const B = this.ball; B.t += dt; if (B.y < 0 || this.shape.edgeDistance(B.x, B.z) < 0) { B.vy -= 20 * dt; B.y += B.vy * dt; } B.x += B.vx * dt; B.z += B.vz * dt; if (B.y < -7) { this.ball = null; this.t = 0; this.next = K.every; this.emit('lost', {}); return; }
    if (B.y < -0.2) return; B.vz += 1.6 * dt;
    if (B.t < K.life) { const e = this.shape.edgeDistance(B.x, B.z); if (e < K.r) { const h = 0.05, gx = this.shape.edgeDistance(B.x + h, B.z) - this.shape.edgeDistance(B.x - h, B.z), gz = this.shape.edgeDistance(B.x, B.z + h) - this.shape.edgeDistance(B.x, B.z - h), l = hypot(gx, gz) || 1, nx = gx / l, nz = gz / l, vn = B.vx * nx + B.vz * nz; if (vn < 0) { B.vx -= 1.9 * vn * nx; B.vz -= 1.9 * vn * nz; this.emit('wall', { x: B.x, z: B.z }); } } }      // the rim keeps it in for a while, then it rolls out
    M.bumpers.forEach(([x, z], i) => { const dx = B.x - x, dz = B.z - z, d = hypot(dx, dz) || 1; if (d > M.r + K.r) return; const nx = dx / d, nz = dz / d; B.x = x + nx * (M.r + K.r); B.z = z + nz * (M.r + K.r); const vn = B.vx * nx + B.vz * nz; B.vx += (K.v * 0.95 - vn) * nx; B.vz += (K.v * 0.95 - vn) * nz; this.lit[i] = 0.4; this.emit('bump', { i, x: B.x, z: B.z, ball: true }); });
    const v = hypot(B.vx, B.vz) || 1; if (v > 13) { B.vx *= 13 / v; B.vz *= 13 / v; }
    for (const f of g.fighters) { if (!can(f)) continue; const p = where(f), dx = p.x - B.x, dz = p.z - B.z, d = hypot(dx, dz) || 1; if (d > K.r + 0.4 || p.y > 1.7 || !this.once(f, g, 0.7)) continue; this.fling(g, f, { x: (dx / d + B.vx / v) * 0.5 * K.push, y: K.up, z: (dz / d + B.vz / v) * 0.5 * K.push }, K.dmg, K.ko, g.time - (B.byT ?? -9) < 4 ? B.by : null, 'steel'); }
  }
  /** a punched steel ball goes where the punch goes */
  hit(f, x, z, r, dir, k = 1) { const B = this.ball; if (!B || B.y < -0.2 || hypot(x - B.x, z - B.z) > this.M.ball.r + r) return false; B.vx = dir.x * 11.5; B.vz = dir.z * 11.5; B.by = f; B.byT = f.game.time; B.t = 0; this.hitT.set(f, f.game.time); this.emit('kick', { f, x: B.x, z: B.z, k }); return true; }
  bad(x, z) { const i = this.over(x, z); if (i >= 0 && this.flips[i].cool < 0.1) return { x: 0, z: -1, t: this.flips[i].t || 0.24 }; const B = this.ball; if (!B || B.y < -0.2) return null; const v = hypot(B.vx, B.vz) || 1, dx = x - B.x, dz = z - B.z, ux = B.vx / v, uz = B.vz / v, al = dx * ux + dz * uz, si = dx * -uz + dz * ux; if (al < 0 || al > v * 0.6 || abs(si) > 1) return null; const s = si >= 0 ? 1 : -1; return { x: -uz * s, z: ux * s, t: al / v }; }
}

/** THE BULL: looks for somebody, digs, runs. A slap on his side and he runs where you point */
class Bull extends Machine {
  reset() { super.reset(); this.x = 0; this.z = this.M.home; this.yaw = 0; this.phase = 'graze'; this.pt = 0; this.wait = this.M.first; this.by = null; this.byT = -9; this.on = null; this.runs = 0; this.v = 0; }
  hurry(dt) { if (this.phase === 'graze' || this.phase === 'dizzy') this.pt += dt * 1.5; }
  _to(phase, t = 0) { this.phase = phase; this.pt = 0; this.wait = t; }
  /** whom he does not like: whoever taunted him just now, else the one who is ahead */
  _pick(g) { const L = g.fighters.filter((f) => f.alive && !f.enemy && (f.state === 'normal') && !(f.invuln > 0)); if (!L.length) return null; const rude = L.find((f) => f.action === 'taunt'); return rude || L.sort((a, b) => (b.lives || 0) * 1e4 + b.hp - (a.lives || 0) * 1e4 - a.hp || a.slot - b.slot)[0]; }
  hit(f, x, z, r, dir) {
    if (hypot(x - this.x, z - this.z) > this.M.r + r + 0.1 || this.phase === 'charge') return false; const g = f.game; this.yaw = Math.atan2(dir.x, dir.z); this.by = f; this.byT = g.time; this.hitT.set(f, g.time + 0.6);
    this.on = null; let bd = 14; for (const e of g.fighters) { if (e === f || !can(e) || (f.team !== undefined && e.team === f.team)) continue; const p = where(e), dx = p.x - this.x, dz = p.z - this.z, d = hypot(dx, dz) || 1; if (d < bd && (dx * dir.x + dz * dir.z) / d > 0.8) { bd = d; this.on = e; } } if (this.on) { const p = where(this.on); this.yaw = Math.atan2(p.x - this.x, p.z - this.z); }
    this._to('paw', this.M.slapPaw); this.emit('slap', { f, x: this.x, z: this.z }); g.log?.('bull_slap', { who: f.name }); return true;
  }
  step(dt, g) {
    const M = this.M; this.t += dt; this.pt += dt; this.v = 0;
    if (this.phase === 'graze') { if (this.pt > this.wait) { this.on = this._pick(g); if (this.on) { this.by = null; this._to('look', M.look[this.runs > 2 ? 1 : 0] * 0.5); this.emit('look', { f: this.on }); } else this._to('graze', 1); } }
    else if (this.phase === 'look' || this.phase === 'paw') {
      const T = this.on; if (T) { if (!T.alive) { this._to('graze', 0.6); return; } const p = where(T), want = Math.atan2(p.x - this.x, p.z - this.z), d = wrap(want - this.yaw), k = this.phase === 'look' ? 5 : this.pt < M.paw * 0.75 ? 3.2 : 0; this.yaw = wrap(this.yaw + max(-k * dt, min(k * dt, d))); }
      if (this.pt > this.wait) { if (this.phase === 'look') { this._to('paw', M.paw); this.emit('paw', { x: this.x, z: this.z }); } else { this.runs++; this._to('charge', M.run); this.emit('charge', { x: this.x, z: this.z }); } }
    } else if (this.phase === 'charge') {
      if (this.on?.alive && this.pt < 0.6) { const p = where(this.on), d = wrap(Math.atan2(p.x - this.x, p.z - this.z) - this.yaw); if (abs(d) < 1.2) this.yaw = wrap(this.yaw + max(-M.turn * dt, min(M.turn * dt, d))); }
      const v = (this.v = M.speed * min(1, this.pt * 5)), s = sin(this.yaw), c = cos(this.yaw), nx = this.x + s * v * dt, nz = this.z + c * v * dt; if (this.shape.edgeDistance(nx, nz) < M.r * 0.75) { this._to('dizzy', M.dizzy); this.emit('skid', { x: this.x, z: this.z }); return; } this.x = nx; this.z = nz; if (this.pt > this.wait) { this._to('graze', 1.4); return; }
      for (const f of g.fighters) { if (!can(f)) continue; const p = where(f), dx = p.x - this.x, dz = p.z - this.z, d = hypot(dx, dz) || 1; if (d > M.r + 0.5 || p.y > 2 || !this.once(f, g, 0.8)) continue; if (this.fling(g, f, { x: (s * 1.6 + dx / d * 0.7) / 2 * M.push, y: M.up, z: (c * 1.6 + dz / d * 0.7) / 2 * M.push }, M.dmg, M.ko, g.time - this.byT < 3 ? this.by : null, 'bull') && f === this.on) this.on = null; }
      this.shove(g, (p, r) => hypot(p.x - this.x, p.z - this.z) < M.r + r, { x: s * 11, y: 4.5, z: c * 11 }); return;
    } else if (this.pt > this.wait) this._to('graze', this.runs > 3 ? 0.9 : 1.8);
    if (this.phase === 'graze' && this.pt > 0.4) { const hz = this.M.home * 0.42, d = hypot(this.x, this.z - hz); if (d > 2) { this.yaw = wrap(this.yaw + max(-2.5 * dt, min(2.5 * dt, wrap(Math.atan2(-this.x, hz - this.z) - this.yaw)))); this.v = 1.5; this.x += sin(this.yaw) * 1.5 * dt; this.z += cos(this.yaw) * 1.5 * dt; } }
    for (const f of g.fighters) { if (f.state !== 'normal' || !f.alive || f.heldBy) continue; const p = f.body.translation(), dx = p.x - this.x, dz = p.z - this.z, d = hypot(dx, dz) || 1; if (d > M.r + 0.3 || p.y > 2) continue; const v = f.body.linvel(), i = -(v.x * dx + v.z * dz) / d; if (i > -0.8) f.body.setLinvel({ x: v.x + dx / d * (i + 0.8), y: v.y, z: v.z + dz / d * (i + 0.8) }, true); }
  }
  bad(x, z) { if (this.phase !== 'paw' && this.phase !== 'charge') return null; const M = this.M, s = sin(this.yaw), c = cos(this.yaw), dx = x - this.x, dz = z - this.z, al = dx * s + dz * c, si = dx * c - dz * s; if (al < -0.5 || al > 14 || abs(si) > M.r + 0.75) return null; const k = si >= 0 ? 1 : -1; return { x: c * k, z: -s * k, t: (this.phase === 'paw' ? max(0, this.wait - this.pt) : 0) + max(0, al) / M.speed }; }
  lure(f, me, foes) { if (this.phase === 'charge' || this.phase === 'paw') return null; const dx = this.x - me.x, dz = this.z - me.z, d = hypot(dx, dz) || 1; if (d > 6.5) return null; for (const e of foes) { const ex = e.x - me.x, ez = e.z - me.z, l = hypot(ex, ez) || 1; if (l < d + 0.6 || l > 12) continue; if ((ex * dx + ez * dz) / (l * d) > 0.8) return { x: this.x, z: this.z, punch: d < this.M.r + 1, run: d > 2 }; } return null; }
}

/** THE CLAY PIRATES: two cannons that turn slowly, and an arm out of the sea */
class Ship extends Machine {
  reset() { super.reset(); this.guns = this.M.guns.map((G) => ({ ...G, base: G.yaw, fuse: 0, cool: 0, by: null, kick: 0 })); this.balls = []; this.arm = null; this.next = this.M.arm.first; }
  hurry(dt) { this.next -= dt * 1.6; for (const G of this.guns) G.cool -= dt; }
  hit(f, x, z, r) { const M = this.M; for (let i = 0; i < 2; i++) { const G = this.guns[i]; if (hypot(x - G.x, z - G.z) > 0.62 + r || G.fuse > 0) continue; if (G.cool > 0) { this.emit('empty', { i, x: G.x, z: G.z }); return true; } G.fuse = M.fuse; G.by = f; this.emit('fuse', { i, f }); f.game.log?.('cannon', { who: f.name }); return true; } return false; }
  step(dt, g) {
    const M = this.M, A = M.arm; this.t += dt;
    this.guns.forEach((G, i) => { if (G.fuse <= 0) G.yaw = G.base + M.sweep * sin(this.t * M.sw + i * 2.1); G.cool = max(0, G.cool - dt); if (G.fuse > 0 && (G.fuse -= dt) <= 0) { G.fuse = 0; G.cool = M.cool; const s = sin(G.yaw), c = cos(G.yaw); this.balls.push({ x: G.x + s * 1.1, z: G.z + c * 1.1, y: 0.85, vx: s * M.speed, vz: c * M.speed, vy: 0.4, by: G.by, t: 0 }); this.emit('fire', { i, x: G.x + s * 1.1, z: G.z + c * 1.1, yaw: G.yaw }); } });
    for (const B of [...this.balls]) {
      B.t += dt; const on = this.shape.edgeDistance(B.x, B.z) > 0; B.vy -= 9 * dt; B.x += B.vx * dt; B.z += B.vz * dt; B.y += B.vy * dt; if (on && B.y < 0.5 && B.vy < 0) { B.y = 0.5; B.vy = 0; } if (B.y < -8 || B.t > 4) { this.balls.splice(this.balls.indexOf(B), 1); this.emit('splash', { x: B.x, z: B.z }); continue; }
      const l = hypot(B.vx, B.vz); for (const f of g.fighters) { if (!can(f) || f === B.by && B.t < 0.5) continue; const p = where(f); if (hypot(p.x - B.x, p.z - B.z) > M.r + 0.34 || abs(p.y - B.y) > 1.15 || !this.once(f, g, 0.8)) continue; this.fling(g, f, { x: B.vx / l * M.push, y: M.up, z: B.vz / l * M.push }, M.dmg, M.ko, B.by, 'cannon'); }
      this.shove(g, (p, r) => hypot(p.x - B.x, p.z - B.z) < M.r + r && p.y < 2, { x: B.vx * 0.6, y: 4, z: B.vz * 0.6 });
    }
    if (!this.arm) { if (this.t > this.next) { const L = g.fighters.filter((f) => f.alive && f.state === 'normal' && !f.enemy); if (!L.length) return; const T = L[Math.floor(g.rng.next() * L.length)], p = where(T); this.arm = { x: max(-A.reach, min(A.reach, p.x)), t: 0, hit: false }; this.emit('arm', { x: this.arm.x }); } return; }
    const R = this.arm; R.t += dt; if (!R.hit && R.t >= A.warn) { R.hit = true; this.emit('slam', { x: R.x }); for (const f of g.fighters) { if (!can(f)) continue; const p = where(f), dx = p.x - R.x; if (abs(dx) > A.hw + 0.2 || p.y > 1.9 || p.z < -this.S.b) continue; if (this.fling(g, f, { x: (dx >= 0 ? 1 : -1) * 3.5, y: 2.2, z: 1 }, A.dmg, 0.7, null, 'kraken')) f.squashT = 0.9; } this.shove(g, (p) => abs(p.x - R.x) < A.hw + 0.4, { x: 1, y: 6, z: 0 }); }
    if (R.t > A.warn + 1.5) { this.arm = null; this.next = this.t + A.every; }
  }
  bad(x, z) {
    const M = this.M, R = this.arm; if (R && !R.hit && abs(x - R.x) < M.arm.hw + 0.55) return { x: x >= R.x ? 1 : -1, z: 0, t: M.arm.warn - R.t };
    for (const G of this.guns) if (G.fuse > 0) { const s = sin(G.yaw), c = cos(G.yaw), dx = x - G.x, dz = z - G.z, al = dx * s + dz * c, si = dx * c - dz * s; if (al > 0 && abs(si) < 1.1) { const k = si >= 0 ? 1 : -1; return { x: c * k, z: -s * k, t: G.fuse + al / M.speed }; } } return null;
  }
  lure(f, me, foes) { const M = this.M; for (const G of this.guns) { if (G.cool > 0 || G.fuse > 0) continue; const d = hypot(me.x - G.x, me.z - G.z); if (d > 5.5) continue; const s = sin(G.yaw), c = cos(G.yaw), lead = (e) => { const dx = e.x - G.x, dz = e.z - G.z, al = dx * s + dz * c; return al > 1.5 && abs(dx * c - dz * s) < 1.3; }; if (foes.some(lead) || (d < 1.9 && foes.some((e) => abs((e.x - G.x) * c - (e.z - G.z) * s) < 2.4))) return { x: G.x, z: G.z, punch: d < M.use && foes.some(lead), run: d > 2.4 }; } return null; }
}

/** THE STAMP FACTORY: three stamps, three buttons in their colours */
class Press extends Machine {
  reset() { super.reset(); this.stamps = this.M.stamps.map((s) => ({ ...s, phase: 'up', pt: 9, by: null })); this.down = [0, 0, 0]; this.next = this.M.first; }
  hurry(dt) { this.next -= dt * 2; }
  drop(i, by) { const s = this.stamps[i]; if (s.phase !== 'up' || s.pt < this.M.cool) return false; s.phase = 'warn'; s.pt = 0; s.by = by; this.emit('warn', { i, x: s.x, z: s.z, by }); return true; }
  step(dt, g) {
    const M = this.M; this.t += dt; M.buttons.forEach((b, i) => { const f = this.plate(g, M.buttons, i); if (f && !this.down[i] && this.drop(i, f)) { this.emit('press', { i, f }); g.log?.('stamp_call', { who: f.name, i }); } this.down[i] = f ? 1 : 0; });
    if (this.t > this.next) { let bi = -1, bd = 1.9; g.fighters.forEach((f) => { if (!f.alive) return; const p = where(f); this.stamps.forEach((s, i) => { const d = hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; bi = i; } }); }); if (bi < 0) bi = Math.floor(g.rng.next() * 3); if (this.drop(bi, null)) this.next = this.t + M.every; }
    this.stamps.forEach((s, i) => {
      s.pt += dt; if (s.phase === 'warn' && s.pt >= M.warn) {
        s.phase = 'lie'; s.pt = 0; this.emit('slam', { i, x: s.x, z: s.z });
        for (const f of g.fighters) { if (!can(f)) continue; const p = where(f), dx = p.x - s.x, dz = p.z - s.z, d = hypot(dx, dz) || 0.01; if (d > M.r + 0.75 || p.y > 2.6) continue; if (d < M.r + 0.1) { if (this.fling(g, f, { x: dx / d * 2, y: 1.2, z: dz / d * 2 }, M.dmg, M.ko, s.by, 'stamp')) f.squashT = 0.9; } else if (f.state === 'normal') { const v = f.body.linvel(); f.body.setLinvel({ x: v.x + dx / d * 6, y: 3, z: v.z + dz / d * 6 }, true); f.stun = max(f.stun, 0.3); } }
        this.shove(g, (p) => hypot(p.x - s.x, p.z - s.z) < M.r + 0.4, { x: 3, y: 7, z: 2 });
      } else if (s.phase === 'lie' && s.pt >= M.lie) { s.phase = 'rise'; s.pt = 0; this.emit('rise', { i, x: s.x, z: s.z }); } else if (s.phase === 'rise' && s.pt >= M.rise) { s.phase = 'up'; s.pt = 0; s.by = null; }
      if (s.phase === 'lie' || s.phase === 'rise' && s.pt < 0.35) for (const f of g.fighters) { if (f.state !== 'normal' || !f.alive || f.squashT > 0) continue; const p = f.body.translation(), dx = p.x - s.x, dz = p.z - s.z, d = hypot(dx, dz) || 1; if (d > M.r + 0.3 || p.y > 2.4) continue; const v = f.body.linvel(), o = -(v.x * dx + v.z * dz) / d; if (o > -1.5) f.body.setLinvel({ x: v.x + dx / d * (o + 1.5), y: v.y, z: v.z + dz / d * (o + 1.5) }, true); }
    });
  }
  bad(x, z) { const M = this.M; for (const s of this.stamps) { const dx = x - s.x, dz = z - s.z, d = hypot(dx, dz) || 0.01; if (s.phase === 'warn' && d < M.r + 0.6) return { x: dx / d, z: dz / d, t: M.warn - s.pt }; } return null; }
  lure(f, me, foes) { const M = this.M; for (let i = 0; i < 3; i++) { const s = this.stamps[i], [x, z] = M.buttons[i], d = hypot(me.x - x, me.z - z); if (d < 5 && s.phase === 'up' && s.pt >= M.cool && foes.some((e) => hypot(e.x - s.x, e.z - s.z) < M.r + 0.3)) return { x, z, run: d > 1.2 }; } return null; }
}
export const KINDS = { ropes: RopeBox, train: Train, ball: Ball, pinball: Pinball, bull: Bull, ship: Ship, press: Press, none: Machine };
export const makeMachine = (S, shape) => new KINDS[S.machine](S, shape);
/** how somebody went because of it, for the line that names the winner (ui.js howLine) */
export const WHAT_KO = { train: ['🚂', '{a} put {b} on the train!'], ball: ['🏗️', '{a} sent the wrecking ball to {b}!'], bumper: ['🎯', '{a} played pinball with {b}!'], flipper: ['🎯', '{a} got {b} flipped off the table!'], steel: ['🎱', '{a} bowled {b} over!'], bull: ['🐂', '{a} sent the bull after {b}!'], cannon: ['💥', '{a} shot {b} out of here!'], kraken: ['🐙', '{a} fed {b} to the kraken!'], stamp: ['🟥', '{a} had {b} stamped!'] };
export const WHAT_SELF = { train: ['🚂', '{b} took the train!'], ball: ['🏗️', '{b} met the wrecking ball!'], bumper: ['🎯', 'TILT! {b} is out!'], flipper: ['🎯', '{b} was flipped off the table!'], steel: ['🎱', '{b} was bowled over!'], bull: ['🐂', 'The bull did not like {b}!'], cannon: ['💥', '{b} stood in front of a cannon!'], kraken: ['🐙', 'The kraken wanted {b}!'], stamp: ['🟥', '{b} was stamped flat!'] };
