// What a bot does with the things of 10.0: the moment that has just arrived (moments.js), the dropkick and the high five
// (stunts.js), a second jump or a propeller when he has gone over the side (cards.js). Same rules as ai.js: only g.rng, and
// `skill` is how often and how soon. He sees what a player sees: which present shivers is noticed by the good ones only.
import { angleDiff } from '../core/rng.js';
import { MOMENT } from './moments.js';
import { STUNT } from './stunts.js';

const len = Math.hypot, mate = (a, b) => a.team !== undefined && a.team === b.team;

/** the way to what everybody wants. true = that is what he does now */
export function momentGoal(bot, me, o, rng) {
  const f = bot.f, g = bot.g, N = g.moments.now, k = bot.skill, d = len(N.x - me.x, N.z - me.z); if (bot.momId !== N.id) { bot.momId = N.id; bot.momT = g.time + (1.2 - k) * 0.9 * rng.next(); const near = g.fighters.filter((e) => e !== f && e.alive && !e.enemy && len(e.body.translation().x - N.x, e.body.translation().z - N.z) < d - 1).length; bot.momWant = rng.next() < 0.5 + 0.45 * k - 0.14 * near; bot.momSaw = rng.next() < 0.25 + 0.7 * k; }
  if (N.kind === 'bomber' && N.live) {
    if (N.fuse < 1.5 && d < 5.4) { const away = Math.atan2(me.x - N.x, me.z - N.z); for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) if (g.arena.inside(me.x + Math.sin(away + da) * 3, me.z + Math.cos(away + da) * 3, 0.9)) { bot.setStick(Math.sin(away + da), Math.cos(away + da), 1); return true; } return false; }
    if (!bot.momWant || d > 7) return false; let e = null, bd = 1e9; for (const q of g.fighters) { if (q === f || !q.alive || mate(f, q)) continue; const p = q.body.translation(), s = len(p.x - N.x, p.z - N.z); if (s < bd) { bd = s; e = p; } } if (!e) return false;
    const x = (e.x - N.x) / (bd || 1), z = (e.z - N.z) / (bd || 1), bx = N.x - x * 1.35, bz = N.z - z * 1.35, behind = ((me.x - N.x) * x + (me.z - N.z) * z) / (d || 1) < -0.75; if (behind && d < 2.6) { bot.setStick(x, z, 1); bot.momHit = d < 1.7; return true; } if (!g.arena.inside(bx, bz, 0.4)) return false; bot.moveTo(me, bx, bz, 1); return true;
  }
  if (!bot.momWant || g.time < bot.momT || (f.gold && N.kind === 'gold')) return false;
  if (N.kind === 'gifts') { if (!N.live) return false; let b = null, bd = 1e9; for (const q of N.box) { if (q.open || (q.bad && bot.momSaw)) continue; const s = len(q.x - me.x, q.z - me.z); if (s < bd) { bd = s; b = q; } } if (!b || bd > 9) return false; bot.moveTo(me, b.x, b.z, 1); return true; }
  if (N.kind === 'heart' && N.live && N.fight && d < MOMENT.heart.r + 0.6) return false;      // somebody else stands on it: him first
  if (N.kind === 'heart' && N.live && d < 0.7) { bot.setStick(0, 0, 0); return true; }
  if (N.kind === 'chicken' && N.live) { const T = Math.min(0.5, d / 8); bot.moveTo(me, N.x + N.vx * T, N.z + N.vz * T, 1); return true; }
  if (N.kind === 'pinata' && N.live) { const x = N.x + N.sx - me.x, z = N.z + N.sz - me.z, l = len(x, z) || 1; bot.setStick(x / l, z / l, l < 1.05 ? 0.12 : 1); bot.momHit = l < 1.5; return true; }
  if (d > 1.2 || N.live) { bot.moveTo(me, N.x, N.z, d < 0.5 && !N.live ? 0 : 1); return true; }
  return false;
}

/** every step, after everything else */
export function stuntTick(bot, dt, o, rng) {
  const f = bot.f, g = bot.g, k = bot.skill, t = f.body.translation(), v = f.body.linvel(), S = STUNT.kick;
  // over the side: whatever still carries him home
  if (!f.grounded && (f.C?.double || f.C?.glide) && !g.arena.inside(t.x, t.z, 0.1)) {
    const [hx, hz] = g.arena.homeFor(t.x, t.z), l = len(hx - t.x, hz - t.z) || 1; o.mx = (hx - t.x) / l; o.mz = (hz - t.z) / l; if (f.C.double && f.K.air < f.C.double && v.y < -0.8 && rng.next() < dt * (4 + 16 * k)) o.jump = !f.prev.jump; else if (f.C.glide && v.y < 0) o.jump = true; return;
  }
  const N = g.moments?.now; if (bot.momHit && N?.live) { bot.momHit = false; const x = N.x + (N.sx || 0) - t.x, z = N.z + (N.sz || 0) - t.z; if (len(x, z) < 1.7 && Math.abs(angleDiff(f.yaw, Math.atan2(x, z))) < 0.6 && f.punchCD <= 0 && !f.swing) o.punch = !f.prev.punch; }
  if (f.holding || f.arm || f.heldBy || f.sig.phase || f.stun > 0) return;
  // the dropkick: out of a run at somebody who stands a few steps away, never towards the drop
  let e = null, bd = 9; for (const q of g.fighters) { if (q === f || !q.alive || mate(f, q) || q.state !== 'normal' || q.invuln > 0.3) continue; const p = q.body.translation(), s = len(p.x - t.x, p.z - t.z); if (s < bd) { bd = s; e = p; } }
  if (e) {
    const a = Math.atan2(e.x - t.x, e.z - t.z), sp = len(v.x, v.z), far = f.C?.rocket ? 5.4 : 3.6, on = Math.abs(angleDiff(Math.atan2(v.x, v.z), a)) < 0.35 && sp > S.from + 0.6;
    if (f.grounded) { const past = (f.C?.rocket ? 4 : 2.2); if (on && bd > 2.1 && bd < far && f.punchCD <= 0 && f.punchSteps <= 0 && g.arena.inside(t.x + Math.sin(a) * (bd + past * (1 - k)), t.z + Math.cos(a) * (bd + past * (1 - k)), 0.4) && rng.next() < dt * (0.35 + 0.75 * k + (f.C?.rocket ? 1.4 : 0))) { o.jump = true; o.punch = false; bot.leap = g.time; } }
    else if (g.time - (bot.leap ?? -9) < 0.6 && f.airT > S.air + 0.03 && on && bd < far) { o.punch = !f.prev.punch; o.mx = Math.sin(a); o.mz = Math.cos(a); }
  }
  // the high five: answers his mate, and asks for one when nobody is near
  if (f.team !== undefined && g.match?.rules?.mates && g.stunts.fiveReady(f.team) && f.grounded) {
    const m = g.fighters.find((q) => q !== f && mate(f, q) && q.alive && q.state === 'normal'); if (!m) return; const p = m.body.translation(), d = len(p.x - t.x, p.z - t.z);
    if (m.taunt && !f.taunt && d < 4.5 && bd > 1.7) { if (d > STUNT.five.r * 0.8) { o.mx = (p.x - t.x) / d; o.mz = (p.z - t.z) / d; o.punch = o.jump = false; } else { o.mx = o.mz = 0; o.punch = o.jump = o.bomb = false; o.taunt = !f.prev.taunt; } }
    else if (f.taunt && d < STUNT.five.r + 1) { o.mx = o.mz = 0; o.punch = o.jump = o.bomb = false; }
    else if (!f.taunt && d < STUNT.five.r * 0.85 && bd > 4.2 && rng.next() < dt * 0.9 * k) { o.mx = o.mz = 0; o.taunt = true; }
  }
}
