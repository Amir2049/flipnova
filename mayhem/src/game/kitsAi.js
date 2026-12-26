// How a bot plays the fighter he is (kits.js): a shooter keeps his distance and saves his shots, a whip stays at the end of the
// whip, a rusher goes in and out again, a tank walks through it. And when each uses his quick move. Same rules as ai.js:
// only g.rng, `skill` is how often and how soon, he sees what a player sees.
import { angleDiff } from '../core/rng.js';
import { kitReach, isFar } from './kits.js';
import { openNow } from './sharp.js';

const len = Math.hypot, mate = (a, b) => a.team !== undefined && a.team === b.team;
const near = (bot, t, R = 99) => { const f = bot.f; let e = null, bd = R; for (const q of bot.g.fighters) { if (q === f || !q.alive || mate(f, q) || q.invuln > 0.3) continue; const p = q.body.translation(), d = len(p.x - t.x, p.z - t.z); if (d < bd && Math.abs(p.y - t.y) < 1.5) { bd = d; e = q; } } return { e, d: bd }; };
/** does he stay on his man after a hit (ai.js), or keep his place? */
export const stays = (g, f) => !g.kits?.on || !f.kit || f.arm || ((f.kit.atk.kind === 'fists' || f.kit.atk.kind === 'swipe' || f.kit.atk.kind === 'lunge') && kitReach(f.kit.atk) < 2.75 && (!f.kit.atk.clip || f.ammo >= 1) && f.kit.atk.style !== 'whip');

/** the fight with his own attack, instead of the run and the fist. S: what duel.js has worked out already. true = done */
export function kitFight(bot, dt, o, rng, { c, m, v, d, nx, nz, go, down, close }) {
  const f = bot.f, g = bot.g, k = bot.skill, D = bot.D, A = f.kit.atk, R = kitReach(A) * f.effects.mod('reach'), far = isFar(A), off = Math.abs(angleDiff(f.yaw, Math.atan2(nx, nz))), e = bot.foe; if (A.kind === 'fists') return false;
  if (f.kitQ) { go(nx, nz); return true; } if (f.kitA && !f.kitA.done && A.kind !== 'lunge') { go(nx, nz, 0.12); return true; }
  const side = (w) => { let ax = -nx * w + nz * D.side, az = -nz * w - nx * D.side; if (!g.arena.inside(m.x + ax * 1.7, m.z + az * 1.7, 0.7)) { D.side = -D.side; ax = -nx * w * 0.3 + nz * D.side; az = -nz * w * 0.3 - nx * D.side; if (!g.arena.inside(m.x + ax * 1.7, m.z + az * 1.7, 0.7)) { const [hx, hz] = g.arena.homeFor(m.x, m.z), l = len(hx - m.x, hz - m.z) || 1; ax = (hx - m.x) / l; az = (hz - m.z) / l; } } go(ax, az); };
  D.kt ??= 0; const loaded = !A.clip || f.ammo >= 1, free = f.punchCD <= 0 && g.time > D.kt && !(e.invuln > 0) && Math.abs(c.y - m.y) < 1.2, wait = () => { D.kt = g.time + (1 - k) * (0.25 + 1.5 * rng.next()) + 1.2 * (bot.easy || 0); };
  if (far) {      // a gun: the middle of its range, sideways, and a look at him before every shot
    const hi = R * (A.style === 'spit' ? 0.82 : 0.9), lo = A.style === 'spit' ? 1.2 : A.style === 'spray' ? 1.8 : R * 0.42;
    if (loaded && free && d < hi) { go(nx, nz, off < 0.3 ? 0.16 : 0.4); if (off < 0.32 + 0.25 * (1 - k)) { o.punch = !f.prev.punch; if (o.punch) wait(); } return true; }
    if (d > hi) { go(nx + v.x * 0.1 + nz * D.side * 0.25, nz + v.z * 0.1 - nx * D.side * 0.25); return true; }
    if (d < lo || (!loaded && d < R * 0.75)) { side(k > 0.4 ? 1.1 : 0.4); return true; } side(0.05); return true;
  }
  if (R > 2.2 && A.kind !== 'lunge') {      // a long arm: hit from the end of it, and stay there
    const at = d - Math.max(0, close) * A.wind; if (free && at < R * 0.95) { go(nx, nz, off < 0.3 ? 0.12 : 0.4); if (off < (A.arc || 0.3)) { o.punch = !f.prev.punch; if (o.punch) wait(); } return true; }
    if (d < R * 0.62 && !down) { side(1); return true; } if (d > R * 0.92) { go(nx * d + v.x * 0.25, nz * d + v.z * 0.25); return true; } side(0.1); return true;
  }
  if (A.kind === 'lunge') {      // in with a leap, two or three, and away until there are new ones
    if (D.st !== 'out' && f.ammo < 1) { D.st = 'out'; D.t = 0; } if (D.st === 'out' && (f.ammo >= 1.9 || down && f.ammo >= 1)) D.st = 'in';
    if (D.st === 'out') { if (d < 3.6) side(1); else side(0); return true; } if (free && loaded && d < A.range * 0.92 && g.arena.inside(m.x + nx * Math.min(2, d + 0.5), m.z + nz * Math.min(2, d + 0.5), 0.2)) { go(nx, nz, off < 0.35 ? 0.6 : 0.5); if (off < 0.4) { o.punch = !f.prev.punch; if (o.punch) wait(); } return true; } go(nx * d + v.x * 0.3, nz * d + v.z * 0.3); return true;
  }
  // a beak, a jaw: right up to him; the step of the blow does the rest. When he is hurt himself he goes out for a moment
  if (D.st === 'out') { if (D.t < (D.stay ?? 0.5) && d < 3 && !(bot.sharp > 0.5 && D.t > 0.12 && openNow(e, g.time))) { side(0.9); return true; } D.st = 'in'; D.t = 0; } const at = d - Math.max(0, close) * A.wind; if (free && at < R + 0.35 * (A.step > 3 ? 1 : 0.5) && off < 0.5) { go(nx, nz); o.punch = !f.prev.punch; if (o.punch) { D.nk = (D.nk || 0) + 1; if (D.nk >= (A.strong ?? 3)) { D.nk = 0; wait(); if (!down && rng.next() < 0.55) { D.st = 'out'; D.t = 0; D.stay = 0.35 + 0.5 * rng.next() + (1 - k) * 0.8; } } } return true; }
  go(nx * d + v.x * 0.3, nz * d + v.z * 0.3); return true;
}

/** an errand of the kits: the good mushroom when he is weak, the little brother of somebody else under his feet */
export function kitGoal(bot, me) {
  const g = bot.g, f = bot.f; if (!g.kits?.on || !g.kits.puts.length || f.holding) return false; const o = near(bot, f.body.translation(), 2.4);
  for (const P of g.kits.puts) { const d = len(P.x - me.x, P.z - me.z), own = P.f === f || mate(f, P.f); if (own && P.kind === 'shroom' && f.hp < 760 && d < 7 && !o.e) { bot.moveTo(me, P.x + 0.7, P.z, d < 1.1 ? 0 : 1); return true; } if (!own && P.kind !== 'scare' && P.t > 0.6 && d < 2.6 && !o.e && bot.skill > 0.45) { bot.moveTo(me, P.x, P.z, 1); return true; } } return false;
}

/** every step: out of the way of what flies, round the straw man, and the quick move when it does something */
export function kitTick(bot, dt, o, rng) {
  const f = bot.f, g = bot.g, K = g.kits, k = bot.skill; if (!K?.on || !f.kit || f.state !== 'normal' || f.heldBy || f.stun > 0 || f.sig.phase) return; const t = f.body.translation(), { e, d } = near(bot, t);
  // a second jump when he has gone over the side (Gallo, or whoever has his wings)
  if (!f.grounded && !f.flapped && K.has(f, 'wings') && !g.arena.inside(t.x, t.z, 0.1)) { const [hx, hz] = g.arena.homeFor(t.x, t.z), l = len(hx - t.x, hz - t.z) || 1; o.mx = (hx - t.x) / l; o.mz = (hz - t.z) / l; if (f.body.linvel().y < -0.6 && rng.next() < dt * (5 + 14 * k)) o.jump = !f.prev.jump; return; }
  if (f.grounded && !f.holding && k > 0.4) for (const s of K.shots) {      // each shot is looked at once
    if (s.f === f || mate(f, s.f)) continue; if (s.lob ? len(s.x1 - t.x, s.z1 - t.z) > s.A.splash + 0.2 || s.t < 0.12 : len(s.x - t.x, s.z - t.z) > 2.6) continue; if (!s.lob) { const sx = Math.sin(s.yaw), sz = Math.cos(s.yaw), a = (t.x - s.x) * sx + (t.z - s.z) * sz, b = Math.abs((t.x - s.x) * sz - (t.z - s.z) * sx); if (a < 0 || b > 0.8) continue; }
    s.seen ??= {}; const q = (s.seen[f.slot] ??= rng.next() < 0.62 * k * k + 0.28 * bot.sharp ? 1 : 0); if (!q) continue; let ax, az; if (s.lob) { ax = t.x - s.x1; az = t.z - s.z1; } else { const w = (t.x - s.x) * Math.cos(s.yaw) - (t.z - s.z) * Math.sin(s.yaw) >= 0 ? 1 : -1; ax = Math.cos(s.yaw) * w; az = -Math.sin(s.yaw) * w; } const l = len(ax, az) || 1; if (g.arena.inside(t.x + ax / l * 1.2, t.z + az / l * 1.2, 0.4)) { o.mx = ax / l; o.mz = az / l; } break;
  }
  if (k > 0.5) for (const P of K.puts) { if (P.kind !== 'scare' || P.f === f || mate(f, P.f)) continue; const dx = t.x - P.x, dz = t.z - P.z, l = len(dx, dz) || 1; if (l < 1.7 && (bot.scared ??= {})[P.id] === undefined) bot.scared[P.id] = rng.next() < k * 0.8; if (l < 1.7 && bot.scared[P.id]) { o.mx += dx / l * 1.2; o.mz += dz / l * 1.2; const q = len(o.mx, o.mz) || 1; o.mx /= q; o.mz /= q; } }
  if (!K.ready(f) || f.holding || !f.grounded || f.kitA || !e && f.kit.qk !== 'hongo') return;
  const p = e ? e.body.translation() : t, nx = (p.x - t.x) / (d || 1), nz = (p.z - t.z) / (d || 1), off = e ? Math.abs(angleDiff(f.yaw, Math.atan2(nx, nz))) : 9, free = (l) => g.arena.inside(t.x + nx * l, t.z + nz * l, 0.4), back = g.arena.inside(t.x - nx * 2.6, t.z - nz * 2.6, 0.5), hot = e && (e.kitA || e.punchSteps > 0 || e.sig?.phase || e.swing || e.kick), up = e?.state === 'normal'; let go = 0, away = false;
  switch (f.kit.qk) {
    case 'titan': go = up && d > 1 && d < 3.7 && off < 0.4 && free(d) ? 3 : 0; break;
    case 'relampago': go = d > 0.9 && d < 2.4 && off < 0.5 && free(3) ? (f.ammo >= 1 || hot ? 3 : 1) : 0; break;
    case 'cacto': go = d > 1.6 && d < 6 ? 1.6 : 0; break;
    case 'yeti': go = up && d > 0.8 && d < 3.4 && off < 0.6 ? 2 : 0; break;
    case 'robot': go = d < 4.5 ? 1.8 : 0; break;
    case 'hueso': go = hot && d < 2 ? 5 : d < 1.2 ? 0.8 : 0; break;
    case 'croco': go = d > 0.8 && d < 3 && off < 0.45 && free(d) ? 3 : 0; break;
    case 'gallo': go = d < 2.6 ? (e.sig?.phase === 'charge' || g.arena.edgeDistance(p.x, p.z) < 2.6 ? 6 : 1.5) : 0; break;
    case 'hongo': { const weak = f.hp < 740 || g.fighters.some((q) => q !== f && mate(f, q) && q.alive && q.hp < 640 && len(q.body.translation().x - t.x, q.body.translation().z - t.z) < 5); go = weak && d > 1.8 ? 4 : 0; break; }
    case 'pulpo': go = d < 1.9 && back ? 2.6 : 0; away = true; break;
    case 'buzo': go = (hot && d < 3.4) || K.shots.some((s) => !mate(f, s.f) && s.f !== f && len(s.x - t.x, s.z - t.z) < 3) ? 3 : 0; break;
    case 'faraon': go = up && d > 1.2 && d < 4.8 && off < 0.6 ? 2.2 : 0; break;
    case 'calabaza': go = d < 1.8 && back ? 3 : 0; away = true; break;
  }
  if (go && rng.next() < dt * go * (0.35 + 1.1 * k)) { o.taunt = !f.prev.taunt; o.punch = o.jump = o.grab = o.bomb = false; if (away) { o.mx = -nx; o.mz = -nz; } else if (e) { o.mx = nx; o.mz = nz; } }
}
