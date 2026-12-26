// HOW A BOT FIGHTS, on top of ai.js (which decides what he is after: a weapon, a bomb to run from, an errand of the mode, or this).
// Measured in the real game: a punch thrown standing takes 80 and reaches 1.2 m; the same punch out of a run takes about 330 and reaches 1.55 m.
// The old bots walked up, stood there and swung. A good player runs in, hits, steps out and runs in again, comes from the middle
// so that the blow goes towards the edge, holds a bomb until it is nearly over, steps out of the line of somebody who comes running.
// `skill` (0.35 easy, 0.6 normal, 0.8 hard, 1 expert) is how often and how soon he does each of these. Same rules as everything here: only g.rng.
import { angleDiff } from '../core/rng.js';
import { armReach } from './weapons.js';
import { kitFight } from './kitsAi.js';
import { SHARP, openNow } from './sharp.js';

export const DUEL = {
  hit: 0.14, reach: 1.0,         // the fist is out after this long; how far the two may stand apart then
  arc: 0.42,                     // he must look at him this well (rad)
  out: [2.5, 3.4],               // how far he steps out between two runs (m)
  rest: [0.1, 2.4],              // a pause between two attacks: the best, the worst (s)
  edge: 4.2, behind: 2.5,        // a foe this near the rim is worth a walk round him; to a spot this far on the inner side
  cook: [1.85, 0.7],             // how long he holds a lit bomb: the best, the worst (s)
};
const len = Math.hypot, lerp = (a, b, k) => a + (b - a) * k;
const mates = (f, e) => f.team !== undefined && e.team === f.team;

/** whom to go for: near, weak, dazed, close to the rim, whoever holds my friend, whoever my friend is fighting. Never a coin toss: he stays with his man */
export function pick(bot, me) {
  const f = bot.f, g = bot.g, k = bot.skill; let best = null, bs = 1e9;
  for (const e of g.fighters) {
    if (e === f || !e.alive || mates(f, e)) continue; const t = e.body.translation(); if (t.y < -1.4 || !g.arena.inside(t.x, t.z, -0.3)) continue;
    let s = len(t.x - me.x, t.z - me.z); if (e === bot.foe) s -= 1.6;
    s += k * (2.2 * e.hp / 1000 - (e.state === 'ko' || e.stun > 0.2 ? 1.6 : 0) - (g.slap?.on && g.slap.dizzy(e) ? 1.2 : 0) - (g.arena.edgeDistance(t.x, t.z) < 2.6 ? 0.9 : 0)) + (e.invuln > 0.4 ? 5 : 0);
    if (f.team !== undefined) for (const m of g.fighters) if (m !== f && mates(f, m) && m.alive) { if (m.heldBy === e) s -= 7 * k; else if (g.bots.get(m)?.foe === e) s -= 1.1 * k + SHARP.team * bot.sharp; }
    else if (g.bots.get(e)?.foe === f) s -= 0.6;
    if (s < bs) { bs = s; best = e; }
  }
  return best;
}
/** a new decision (every quarter of a second): what the next run looks like */
export function plan(bot, foe, rng) {
  const f = bot.f, g = bot.g, k = bot.skill, D = (bot.D ||= { st: 'in', t: 0, side: 1, err: 0 });
  if (bot.foe !== foe) { D.st = 'in'; D.t = 0; } bot.foe = foe; bot.mode = 'duel'; bot.running = true;
  if (rng.next() < 0.3) { D.side = f.team !== undefined ? (f.slot % 2 ? 1 : -1) : rng.next() < 0.5 ? 1 : -1; D.err = (rng.next() - 0.45) * Math.max(0, 1 - k) * 1.5; }      // when the fist goes: too soon, too late
  // the inner side of somebody at the rim
  D.via = null; if (k < 0.45 || foe.state !== 'normal') return; const c = foe.body.translation(), m = f.body.translation(), sh = g.arena.shape; if (!sh.edgePoint || sh.edgeDistance(c.x, c.z) > DUEL.edge) return;
  const E = sh.edgePoint(c.x, c.z), dx = c.x - m.x, dz = c.z - m.z, d = len(dx, dz) || 1; if (d > 6 || (dx * E.nx + dz * E.nz) / d > 0.35) return;
  const x = c.x - E.nx * DUEL.behind, z = c.z - E.nz * DUEL.behind; if (g.arena.inside(x, z, 1)) D.via = { x, z };
}
/** every tick while he is on his man: where the stick goes and when the fist does. Writes bot.stick (ai.js keeps him on the ground) and o */
export function fight(bot, dt, o, rng) {
  const f = bot.f, g = bot.g, k = bot.skill, D = bot.D, e = bot.foe; if (!e?.alive || !D) return;
  const c = e.body.translation(), m = f.body.translation(), v = e.body.linvel(), u = f.body.linvel(), dx = c.x - m.x, dz = c.z - m.z, d = len(dx, dz) || 1, nx = dx / d, nz = dz / d;
  D.t += dt; o.walk = false; const down = e.state !== 'normal', busy = f.punchSteps > 0, close = (u.x - v.x) * nx + (u.z - v.z) * nz;
  const go = (x, z, s = 1) => { const l = len(x, z) || 1; bot.setStick(x / l, z / l, s); };
  // somebody comes running at me with his fist free: out of his line (seen once a run)
  let T = null, td = 3.4; for (const a of g.fighters) { if (a === f || !a.alive || mates(f, a) || a.state !== 'normal' || a.holding) continue; const p = a.body.translation(), w = a.body.linvel(), ax = m.x - p.x, az = m.z - p.z, l = len(ax, az) || 1; if (l < td && l > 1.3 && (w.x * ax + w.z * az) / l > 2.6 && Math.abs(angleDiff(a.yaw, Math.atan2(ax, az))) < 0.45) { T = { a, x: ax / l, z: az / l }; td = l; } }
  if (!T) D.saw = null; else if (D.saw !== T.a) { D.saw = T.a; D.slip = rng.next() < 0.75 * k * k + 0.15 * bot.sharp ? g.time + 0.34 : 0; D.way = (T.x * nz - T.z * nx) > 0 ? 1 : -1; if (!g.arena.inside(m.x + T.z * D.way * 1.6, m.z - T.x * D.way * 1.6, 0.4)) D.way = -D.way; }
  if (T && D.slip > g.time && !busy && f.punchCD > 0.1) { go(T.z * D.way - T.x * 0.2, -T.x * D.way - T.z * 0.2); return; }
  // something in his hand: the step into the blow comes by itself (weapons.js), so he stops where it lands and looks at his man; a gun wants room
  if (f.arm) {
    const A = f.arm.A, R = armReach(A); if (f.swing) { go(nx, nz, 0.4); return; }
    if (A.shot) { if (d < 2.6) { go(-nx + nz * D.side * 0.5, -nz - nx * D.side * 0.5); return; } if (d < R * 0.8) { const w = Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > 0.18 ? 0.25 : 0.05; go(nx, nz, w); return; } }
    else if (d < R * 0.95) { go(nx, nz, d < 0.9 ? 0.05 : 0.3); return; }
    go(dx + v.x * 0.25, dz + v.z * 0.25); return;
  }
  if (g.kits?.on && f.kit && kitFight(bot, dt, o, rng, { c, m, v, d, nx, nz, go, down, close })) return;      // everybody but Titan: his own attack, his own distance
  // out: a few steps away, a little to the side and never with my back to the drop, then in again
  if (D.st === 'out' && D.eager && D.t > 0.12 && d < 3.2 && f.punchCD <= 0.05 && openNow(e, g.time)) { D.st = 'in'; D.t = 0; D.slow = false; D.eager = false; }      // he is open: no rest (sharp.js)
  if (D.st === 'out') {
    const x = m.x - nx * 1.6, z = m.z - nz * 1.6; let ax = -nx + nz * D.side * 0.7, az = -nz - nx * D.side * 0.7; if (!g.arena.inside(x + (ax + nx) * 1.6, z + (az + nz) * 1.6, 1.4)) { const [hx, hz] = g.arena.homeFor(m.x, m.z), hl = len(hx - m.x, hz - m.z) || 1; ax = nz * D.side + (hx - m.x) / hl; az = -nx * D.side + (hz - m.z) / hl; }
    if (D.t < D.stay && d < D.far && !down) { go(ax, az); return; } if (D.t < D.stay + D.rest && !down) { go(nz * D.side, -nx * D.side, k < 0.5 ? 0.01 : 0.55); return; }
    D.st = 'in'; D.t = 0; D.slow = rng.next() > 1.44 * k * k;      // the good ones run in every time, a beginner often just walks up
  }
  if (busy) { D.swung = true; go(nx, nz); return; }
  if (D.swung) {      // the swing is over: the combo goes on by itself (ai.js), a miss or its end: step out
    D.swung = false; if (!down && !(f.combo.t > 0 && bot.chain)) { D.st = 'out'; D.t = 0; D.eager = bot.sharp > 0 && rng.next() < bot.sharp; D.far = lerp(...DUEL.out, rng.next()); D.stay = 0.42 + 0.3 * rng.next(); D.rest = lerp(DUEL.rest[1], DUEL.rest[0], Math.min(1, k)) * (0.4 + 0.9 * rng.next()) + 1.6 * (bot.easy || 0); return; }
  }
  // a lit bomb lies at his feet: let it do the work
  if (k > 0.4 && d > 1.8) for (const b of g.items.list) { if (b.kind !== 'bomb' || b.heldBy || b.T?.mine || b.fuse > 1.3) continue; const p = b.body.translation(); if (len(p.x - c.x, p.z - c.z) < 3 && len(p.x - m.x, p.z - m.z) < 5) { go(nz * D.side - nx * (d < 4 ? 0.9 : 0), -nx * D.side - nz * (d < 4 ? 0.9 : 0), 0.8); return; } }
  if (D.via && d > 1.5) { const x = D.via.x - m.x, z = D.via.z - m.z, l = len(x, z); if (l > 0.8 && D.t < 2.6) { let s = 1; const near = d < 2; if (near) s = 1; go(x / (l || 1) - (near ? nx * 0.5 : 0), z / (l || 1) - (near ? nz * 0.5 : 0), s); return; } D.via = null; }
  // in: at where he will be, in a slight curve when a friend is at him too
  const lead = Math.min(0.45, d / 7) * (0.3 + 0.7 * Math.min(k, 0.8)); let ax = dx + (down ? 0 : v.x * lead), az = dz + (down ? 0 : v.z * lead); if (d > 2.6 && f.team !== undefined) { ax += nz * D.side * 0.28 * d; az -= nx * D.side * 0.28 * d; } if (D.slow && d < 4.5) { o.walk = true; go(ax, az, 0.6); } else go(ax, az);
  const at = d - Math.max(0, close) * DUEL.hit, face = Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz)));
  if (f.punchCD <= 0 && !f.holding && !f.arm && Math.abs(c.y - m.y) < 1.1 && !(e.invuln > 0) && face < DUEL.arc + 0.3 * (1 - k) && at < DUEL.reach + D.err && (close > 1.2 || d < 1.15)) o.punch = !f.prev.punch;
  // he only backs away: jump after him
  if (d > 1.9 && d < 2.8 && close > 2.5 && f.grounded && g.time - bot.lastJump > 2.2 && rng.next() < dt * 0.9 && g.arena.inside(c.x + nx, c.z + nz, 0.5)) { bot.lastJump = g.time; o.jump = true; }
}
/** a bomb is worth it: he is far enough, and my friend does not stand beside him */
export function bombOk(bot, foe, d) { const f = bot.f, g = bot.g; if (d < 3.6 || d > 8.5 || foe.state === 'ko' && d < 4) return false; const c = foe.body.translation(); return !(bot.skill > 0.4 && g.fighters.some((m) => m !== f && m.alive && mates(f, m) && len(m.body.translation().x - c.x, m.body.translation().z - c.z) < 3)); }
/** worth picking him up: the drop is close enough to get there before he has shaken his head. Else he is hit where he lies */
export const carry = (bot, me, foe) => bot.skill < 0.45 || bot.g.arena.edgeDistance(me.x, me.z) < (foe.state === 'ko' ? 4.6 : 2.6);
export const cook = (bot, rng) => lerp(DUEL.cook[1], DUEL.cook[0], Math.min(1, bot.skill)) * (0.8 + 0.35 * rng.next());
