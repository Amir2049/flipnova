// MOMENTS: something arrives in the middle of a round and everybody wants it, or wants it far away. One at a time, always
// called out, always as far from everybody as it can be, and what comes of it is decided by who fights for it, not by luck:
//   PIÑATA   hangs from the sky: six blows open it; whoever strikes the last one is healed, the presents are for everybody
//   GOLD     a lump of gold: whoever eats it is a giant for a while. Every blow he takes knocks gold off him
//   HEART    stand by it alone for two seconds: one more life; in 2 VS 2 it brings your mate back
//   CHICKEN  a golden chicken runs from everybody and gets tired: catch it, and a clay card is yours at once
//   BOMBER   a bomb as big as a man: shove it at the others before it goes off
//   GIFTS    three presents: two are good, the one that shivers is not
// Rules only, a small physics of its own, g.rng for every choice: the same on both engines and on both sides online.
const len = Math.hypot, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), whereIs = (o) => (o.center ? o.center() : o.body.translation());
import { open } from './steps.js';
export const MOMENTS = {
  pinata: { name: 'PIÑATA!', line: 'smash it open', icon: '🪅', color: '#ff5ab0', w: 3, stay: 17 },
  gold: { name: 'GOLDEN CLAY!', line: 'eat it and grow', icon: '🥇', color: '#ffc22e', w: 3, stay: 13 },
  heart: { name: 'EXTRA LIFE!', line: 'stand by it alone', icon: '❤️', color: '#ff4a5a', w: 3, stay: 16 },
  chicken: { name: 'GOLDEN CHICKEN!', line: 'catch it: a card for you', icon: '🐔', color: '#ffd83a', w: 3, stay: 15 },
  bomber: { name: 'BIG BOMB!', line: 'shove it at them', icon: '💣', color: '#ff7a22', w: 3, stay: 9.5 },
  gifts: { name: 'PRESENTS!', line: 'one of them bites', icon: '🎁', color: '#8f6aff', w: 2, stay: 13 },
};
export const MOMENT = {
  first: [7.5, 10], every: [9, 13], fall: 1.5, high: 9,
  pinata: { hp: 6, r: 0.62, y: 1.45, kick: 2.3, heal: 350, shove: 3.6, gifts: 4 },
  gold: { r: 0.95, dur: 10, off: 0.55, mods: { size: 1.62, power: 1.5, reach: 1.32, knock: 0.32, hurt: 0.55, move: 0.96 } },
  heart: { r: 1.55, time: 2.1 },
  chicken: { r: 0.82, speed: 6.3, tired: 3.1, over: 13, see: 5.2, stun: 0.9 },
  bomber: { r: 0.78, fuse: 7.5, drag: 1.5, kick: 8.5, push: 1.0, blast: 1.75, mag: 1.25 },
  gifts: { r: 0.8, apart: 2.3, fuse: 0.55 },
};
export const EVENTFUL = new Set(['elimination', 'teambrawl', 'deathmatch']);

export class Moments {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.now = null; this.n = 0; this.last = null; this.id = 0; this.t = 0; this.next = null; this.ends = []; }
  get on() { const g = this.g, m = g.match, S = g.settings; return !!m && !g.training && !g.mini && S.moments !== false && open(S, 'moments') && !S.fistsOnly && EVENTFUL.has(S.mode) && !m.rules?.clayRules; }
  /** where: floor round it, nothing in the way, and nobody much nearer to it than anybody else */
  spot(margin = 1.6) {
    const g = this.g, A = g.arena, L = A.layout?.powerupZones, P = g.fighters.filter((f) => f.alive && !f.enemy && f.state !== 'ledge').map((f) => { const p = whereIs(f); return [p.x, p.z]; }); let best = null, bs = 1e9;
    for (let i = 0; i < 16; i++) { const Z = L?.length ? L[Math.floor(g.rng.next() * L.length)].rect : [[-5, 5], [-3.5, 3.5]], x = Z[0][0] + (Z[0][1] - Z[0][0]) * g.rng.next(), z = Z[1][0] + (Z[1][1] - Z[1][0]) * g.rng.next(); if (!A.inside(x, z, margin)) continue; const D = P.map(([a, b]) => len(a - x, b - z)), s = D.length ? Math.max(...D) - Math.min(...D) + Math.max(0, 2.4 - Math.min(...D)) * 2 : 0; if (s < bs) { bs = s; best = { x, z }; } } return best;
  }
  start(kind = null, at = null) {
    const g = this.g; if (!kind) { const K = Object.keys(MOMENTS).filter((k) => k !== this.last && !(k === 'chicken' && g.arena.lands?.length > 1)), W = K.map((k) => MOMENTS[k].w); let r = g.rng.next() * W.reduce((a, b) => a + b, 0), i = 0; while (i < W.length - 1 && (r -= W[i]) >= 0) i++; kind = K[i]; }
    const p = at || this.spot(kind === 'gifts' ? 3 : 1.8) || { x: 0, z: 0 }, N = (this.now = { id: ++this.id, kind, D: MOMENTS[kind], x: p.x, z: p.z, x0: p.x, z0: p.z, y: 0, t: 0, live: false, left: MOMENTS[kind].stay, vx: 0, vz: 0, by: null, yaw: g.rng.next() * 6.283185 }); this.last = kind; this.n++;
    if (kind === 'pinata') { N.hp = MOMENT.pinata.hp; N.sx = N.sz = N.wx = N.wz = 0; } if (kind === 'heart') { N.u = 0; N.who = null; } if (kind === 'bomber') { N.fuse = MOMENT.bomber.fuse; N.roll = 0; } if (kind === 'chicken') { N.run = 0; N.stun = 0; }
    if (kind === 'gifts') { const bad = Math.floor(g.rng.next() * 3); N.box = [0, 1, 2].map((i) => { const a = N.yaw + i * 2.0944; return { x: p.x + Math.sin(a) * MOMENT.gifts.apart, z: p.z + Math.cos(a) * MOMENT.gifts.apart, bad: i === bad, open: false }; }).filter((b) => g.arena.inside(b.x, b.z, 0.6)); if (N.box.length && !N.box.some((b) => b.bad)) N.box[0].bad = true; }
    g.log?.('moment', { kind }); g.onMoment?.('start', N); return N;
  }
  end(how = 'gone') { const N = this.now; if (!N) return; this.now = null; const E = MOMENT.every; this.next = this.t + E[0] + (E[1] - E[0]) * this.g.rng.next(); this.g.log?.('moment_end', { kind: N.kind, how, who: N.by?.name }); this.g.onMoment?.('end', N, { how }); }

  step(dt) {
    const g = this.g, m = g.match; if (!this.on || m.state !== 'fight') { if (this.now && m && m.state !== 'fight') { const N = this.now; this.now = null; g.onMoment?.('end', N, { how: 'over' }); } return; }
    this.t += dt; if (this.next === null) this.next = MOMENT.first[0] + (MOMENT.first[1] - MOMENT.first[0]) * g.rng.next(); for (const f of g.fighters) this._shrink(f);
    if (!this.now) { if (this.t >= this.next && !m.sudden && !g.attract) this.start(); return; }
    const N = this.now; N.t += dt; if (!N.live) { N.y = MOMENT.high * (1 - Math.min(1, N.t / MOMENT.fall)); if (N.t >= MOMENT.fall) { N.y = 0; N.live = true; g.onMoment?.('land', N); } return; }
    N.left -= dt; this['_' + N.kind](N, dt); if (this.now === N && (N.left <= 0 || (m.sudden && N.kind !== 'bomber'))) this.end();
  }
  _near(N, r, any = false) { const g = this.g, L = []; for (const f of g.fighters) { if (!f.alive || f.enemy || f.heldBy || (!any && f.state !== 'normal') || f.state === 'ledge') continue; const p = whereIs(f), d = len(p.x - N.x, p.z - N.z); if (d < r + (f.bodyPad || 0) && p.y < 2.6) L.push([d, f, p.x, p.z]); } return L.sort((a, b) => a[0] - b[0] || a[1].slot - b[1].slot); }

  // ------------------------------------------------------------------ a blow lands at x, z (fists, weapons, dropkicks; a bomb counts three)
  hit(f, x, z, r, dir, k = 1) {
    const N = this.now, g = this.g; if (!N?.live) return false; const l = len(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l;
    if (N.kind === 'pinata') {
      const P = MOMENT.pinata; if (len(N.x + N.sx - x, N.z + N.sz - z) > P.r + r) return false; N.hp -= k > 1.5 ? 2 : 1; N.by = f; N.wx += dx * P.kick * (0.8 + 0.4 * k); N.wz += dz * P.kick * (0.8 + 0.4 * k); N.hitT = N.t; f.stats && (f.stats.moments = (f.stats.moments || 0) + 1); g.onMoment?.('hit', N, { f, x, z, dir: { x: dx, z: dz } });
      if (N.hp <= 0) this._burst(N, f); return true;
    }
    if (N.kind === 'bomber') { if (len(N.x - x, N.z - z) > MOMENT.bomber.r + r) return false; const s = MOMENT.bomber.kick * Math.min(1.35, 0.8 + 0.25 * k); N.vx = dx * s; N.vz = dz * s; N.by = f; g.onMoment?.('hit', N, { f, x, z, dir: { x: dx, z: dz } }); return true; }
    if (N.kind === 'chicken') { if (len(N.x - x, N.z - z) > 0.45 + r) return false; N.stun = MOMENT.chicken.stun; N.vx = dx * 5; N.vz = dz * 5; g.onMoment?.('hit', N, { f, x, z, dir: { x: dx, z: dz } }); return true; }
    if (N.kind === 'gifts') for (const b of N.box) if (!b.open && len(b.x - x, b.z - z) < 0.5 + r) { this._open(N, b, f); return true; }
    return false;
  }
  blast(c, owner, R) {
    const N = this.now; if (!N?.live) return; const dx = N.x - c.x, dz = N.z - c.z, d = len(dx, dz) || 1; if (d > R + 0.8) return; const f = owner || null;
    if (N.kind === 'pinata') { N.hp -= 2; N.wx += dx / d * 3; N.wz += dz / d * 3; if (f) N.by = f; this.g.onMoment?.('hit', N, { f, x: N.x, z: N.z, dir: { x: dx / d, z: dz / d } }); if (N.hp <= 0) { N.hp = 1; this.g.later(0.02, () => { if (this.now === N) this._burst(N, N.by); }); } return; } if (N.kind === 'bomber') { N.vx = dx / d * 9; N.vz = dz / d * 9; if (f) N.by = f; } if (N.kind === 'chicken') N.stun = 1.4;
  }

  // ------------------------------------------------------------------ PIÑATA
  _pinata(N, dt) {      // it swings, and what swings hits back
    const g = this.g, P = MOMENT.pinata, w = 9.5; N.wx -= N.sx * w * dt + N.wx * 0.9 * dt; N.wz -= N.sz * w * dt + N.wz * 0.9 * dt; N.sx = clamp(N.sx + N.wx * dt, -1.5, 1.5); N.sz = clamp(N.sz + N.wz * dt, -1.5, 1.5); const s = len(N.wx, N.wz); if (s < 1.5 || N.t - (N.hitT ?? 0) < 0.35) return;
    for (const f of g.fighters) { if (!f.alive || f.state !== 'normal' || f.invuln > 0 || (N.bump?.get(f) ?? -9) > N.t - 0.8) continue; const p = whereIs(f), dx = p.x - N.x - N.sx, dz = p.z - N.z - N.sz, d = len(dx, dz) || 1; if (d > 0.72 || p.y > 2.4 || (dx * N.wx + dz * N.wz) / (d * s) < 0.2) continue; (N.bump ||= new Map()).set(f, N.t); f.takeHit(15, { x: dx / d * P.shove, y: 1.6, z: dz / d * P.shove }, N.by && N.by !== f ? N.by : null, 'pinata', { ko: 0 }); g.onMoment?.('bump', N, { f }); }
  }
  _burst(N, f) {
    const g = this.g, P = MOMENT.pinata, x = N.x + N.sx, z = N.z + N.sz, a0 = g.rng.next() * 6.283185, K = ['shield', 'health', 'gloves', 'bombs', 'ice', 'sticky', 'impact'];
    for (let i = 0; i < P.gifts; i++) { const a = a0 + i * 6.283185 / P.gifts, kind = K[Math.floor(g.rng.next() * K.length)], it = g.items.spawnPowerup(kind, [x + Math.sin(a) * 0.4, 1.9, z + Math.cos(a) * 0.4]); it?.body?.setLinvel?.({ x: Math.sin(a) * 3.4, y: 4.6, z: Math.cos(a) * 3.4 }, true); }
    if (g.arms?.on) g.arms.drop(null, x, z); if (f?.alive) { f.hp = Math.min(1000, f.hp + P.heal); if (f.sig) f.sig.cd = 0; } N.by = f; g.onMoment?.('burst', N, { f, x, z }); this.end('open');
  }
  // ------------------------------------------------------------------ GOLD
  /** a golden giant: every blow knocks gold off him */
  _shrink(f) {
    const g = this.g, G = MOMENT.gold, e = f.effects?.list?.get?.('gold'); if (!e) { if (f.gold) { f.gold = null; if (f.alive) g.onMoment?.('small', null, { f }); } return; } if (!f.alive || !f.gold) return;
    const T = f.stats?.taken || 0; if (T > f.gold.taken + 8) { e.t -= G.off * Math.min(2, Math.ceil((T - f.gold.taken) / 110)); g.onMoment?.('chip', null, { f }); } f.gold.taken = T; f.gold.t = e.t;
  }
  _gold(N) {
    const g = this.g, G = MOMENT.gold;
    const L = this._near(N, G.r).filter(([, f]) => !f.colossus); if (!L.length) return; const f = L[0][1]; N.by = f; f.effects.add('gold', { dur: G.dur, tags: ['gold', 'giant'], mods: G.mods, now: g.time }); f.gold = { taken: f.stats?.taken || 0, t: G.dur, all: G.dur }; f.hp = Math.min(1000, f.hp + 200); if (f.holding) f.dropHeld?.(); g.onMoment?.('grow', N, { f }); this.end('eaten');
  }
  // ------------------------------------------------------------------ HEART
  _heart(N, dt) {
    const g = this.g, H = MOMENT.heart, L = this._near(N, H.r).map(([, f]) => f), side = (f) => (f.team !== undefined ? 't' + f.team : 'f' + f.slot), S = new Set(L.map(side)); N.fight = S.size > 1; if (S.size !== 1) { if (!S.size) N.u = Math.max(0, N.u - dt * 0.5); return; }
    const f = L[0]; if (N.who !== side(f)) { N.who = side(f); N.u = 0; } N.f = f; const was = N.u; N.u += dt / H.time * (L.length > 1 ? 1.4 : 1); if (Math.floor(was * 4) !== Math.floor(N.u * 4)) g.onMoment?.('tick', N, { f }); if (N.u < 1) return; N.by = f;
    const m = f.team !== undefined ? g.fighters.find((o) => o !== f && o.team === f.team && !o.alive && o.lives <= 0) : null; if (m) { m.lives = 1; m.respawnT = 0.6; g.onMoment?.('back', N, { f, mate: m }); } else { f.lives++; f.hp = Math.min(1000, f.hp + 300); g.onMoment?.('life', N, { f }); } this.end('taken');
  }
  // ------------------------------------------------------------------ CHICKEN
  _chicken(N, dt) {
    const g = this.g, C = MOMENT.chicken, A = g.arena; N.run += dt; if (N.stun > 0) { N.stun -= dt; N.vx *= 1 - 2.5 * dt; N.vz *= 1 - 2.5 * dt; } else {
      const s = C.speed + (C.tired - C.speed) * Math.min(1, N.run / C.over); let ax = 0, az = 0, near = 99; for (const f of g.fighters) { if (!f.alive || f.state !== 'normal') continue; const p = whereIs(f), dx = N.x - p.x, dz = N.z - p.z, d = len(dx, dz) || 1; near = Math.min(near, d); if (d < C.see) { const w = (C.see - d) / d / d; ax += dx * w; az += dz * w; } }
      const e = A.edgeDistance(N.x, N.z); if (e < 2.6) { const [hx, hz] = A.homeFor(N.x, N.z), h = len(hx - N.x, hz - N.z) || 1, w = (2.6 - e) * 0.62; ax += (hx - N.x) / h * w; az += (hz - N.z) / h * w; } const zig = Math.sin(N.run * 5.2) * 0.5, l = len(ax, az); let tx = 0, tz = 0; if (l > 0.02) { tx = (ax / l + az / l * zig) * s; tz = (az / l - ax / l * zig) * s; } if (near > C.see) { tx = Math.sin(N.run * 1.7) * 1.4; tz = Math.cos(N.run * 1.3) * 1.4; }
      const k = Math.min(1, dt * 7); N.vx += (tx - N.vx) * k; N.vz += (tz - N.vz) * k;
    }
    let x = N.x + N.vx * dt, z = N.z + N.vz * dt; if (!A.inside(x, z, 0.5)) { const [hx, hz] = A.homeFor(N.x, N.z), h = len(hx - N.x, hz - N.z) || 1; N.vx = (hx - N.x) / h * 4; N.vz = (hz - N.z) / h * 4; x = N.x + N.vx * dt; z = N.z + N.vz * dt; } N.x = x; N.z = z; if (len(N.vx, N.vz) > 0.4) N.yaw = Math.atan2(N.vx, N.vz);
    const L = this._near(N, C.r); if (!L.length || N.t < MOMENT.fall + 0.5) return; const f = L[0][1]; N.by = f; g.onMoment?.('caught', N, { f }); if (g.cards?.on) { const L = g.cards.gift(f); if (L) g.cards.give(f, L, 'chicken'); } else { f.hp = Math.min(1000, f.hp + 400); if (f.sig) f.sig.cd = 0; } this.end('caught');
  }
  // ------------------------------------------------------------------ BOMBER
  _bomber(N, dt) {
    const g = this.g, B = MOMENT.bomber, A = g.arena; N.fuse -= dt; const k = Math.max(0, 1 - B.drag * dt); N.vx *= k; N.vz *= k; for (const [d, f, x, z] of this._near(N, B.r + 0.36, true)) { const nx = (N.x - x) / (d || 1), nz = (N.z - z) / (d || 1), v = f.body.linvel(), s = v.x * nx + v.z * nz, u = N.vx * nx + N.vz * nz; if (s > u) { N.vx += nx * (s - u + 0.6) * B.push; N.vz += nz * (s - u + 0.6) * B.push; if (s > 2) N.by = f; } else if (u < -4 && f.state === 'normal' && !(f.invuln > 0) && f !== N.by) { f.takeHit(60, { x: -nx * 5, y: 2.4, z: -nz * 5 }, N.by, 'bomber', { ko: 0.5 }); N.vx *= 0.5; N.vz *= 0.5; } }
    N.x += N.vx * dt; N.z += N.vz * dt; N.roll += len(N.vx, N.vz) * dt; if (!A.inside(N.x, N.z, -0.2)) { g.onMoment?.('splash', N); this.end('lost'); return; }
    if (N.fuse > 0) return; const b = g.items.spawnBomb(null, 'normal', { pos: [N.x, 0.7, N.z] }); b.owner = N.by; if (N.by) N.by.bombsOut++; b.T = { ...b.T, rMul: B.blast, magMul: B.mag }; b.big = true; this.end('boom'); g.items.explode(b); g.onMoment?.('boom', N);
  }
  // ------------------------------------------------------------------ GIFTS
  _gifts(N) { for (const b of N.box) { if (b.open) continue; const L = this._near(b, MOMENT.gifts.r); if (L.length) { this._open(N, b, L[0][1]); return; } } }
  _open(N, b, f) {
    const g = this.g; b.open = true; N.by = f; g.onMoment?.('open', N, { b, f }); if (b.bad) { const q = g.items.spawnBomb(null, 'normal', { pos: [b.x, 0.9, b.z], vel: [0, 3, 0] }); q.fuse = MOMENT.gifts.fuse + 0.35; }
    else if (g.arms?.on && !f.arm && !f.holding && f.state === 'normal' && g.rng.next() < 0.5) g.arms.give(f, null); else { const it = g.items.spawnPowerup(['shield', 'health', 'gloves'][Math.floor(g.rng.next() * 3)], [b.x, 0.8, b.z]); it?.body?.setLinvel?.({ x: 0, y: 4, z: 0 }, true); }
    if (N.box.every((x) => x.open)) this.end('open');
  }
}
