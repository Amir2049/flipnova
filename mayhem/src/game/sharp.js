// WHAT MAKES A GOOD BOT GOOD, on top of ai.js, duel.js and kitsAi.js. Measured before (mizan/botiq.mjs, 2 VS 2): between "normal" and "expert" there was
// hardly a difference (8 : 8 and 6 : 10 rounds), and the best ones took a third of their damage from their own bombs.
// `bot.sharp` (0 = as before, 1 = the best) is how much of this he does:
//   - he looks at every bomb all the time, and walks neither beside one nor into one that is about to go off
//   - he sees who is open (swinging, just missed, dazed) and goes in at once instead of resting
//   - two of them go for one, and for whoever is weakest
//   - hurt, he goes for the health first
// No cheating: he sees what a player sees, presses the same buttons and moves as fast. The strongest level also has tougher clay (`f.grit`, options.js), and says so.
// Same rules as everything here: only g.rng.
import { BOMB } from './items.js';
import { angleDiff } from '../core/rng.js';
export const SHARP = {
  look: 1.45, room: 0.55,        // he minds a bomb from this long before it goes (s); so much farther than its blast (m)
  ahead: 0.32,                   // where he will be in so many seconds: not there
  weak: 620, far: 11,            // with less health than this he walks this far for a health pack
  team: 2.4,                     // how much nearer the friend's man seems
};
const len = Math.hypot;
/** he stands (or is about to stand) in a blast: the way out, or null */
export function blastWay(bot, me, stick) {
  const f = bot.f, g = bot.g; let x = 0, z = 0, worst = 0;
  for (const b of g.items.list) {
    if (b.dead || b.kind !== 'bomb' || b.heldBy || b.T?.mine || b.T?.impact || !(b.fuse < SHARP.look)) continue; const p = b.body.translation(), R = BOMB.radius * (b.T?.rMul ?? 1) * (g.slap?.on ? 1.2 : 1) + SHARP.room; if (Math.abs(p.y - me.y) > 2.5) continue;
    const v = b.body.linvel(), px = p.x + v.x * 0.25, pz = p.z + v.z * 0.25, dx = me.x - px, dz = me.z - pz, d = len(dx, dz) || 0.01, nx = me.x + stick.x * 6 * SHARP.ahead - px, nz = me.z + stick.z * 6 * SHARP.ahead - pz; if (d > R && len(nx, nz) > R) continue;
    const w = 1.2 - Math.min(1, d / R) + (SHARP.look - b.fuse) * 0.4; x += dx / d * w; z += dz / d * w; worst = Math.max(worst, w);
  }
  if (!worst) return null; const a = Math.atan2(x, z); for (const q of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const s = Math.sin(a + q), c = Math.cos(a + q); if (g.arena.inside(me.x + s * 1.6, me.z + c * 1.6, 0.6)) return { x: s, z: c }; } return null;
}
/** every step, after everything else has had its say about where the stick goes */
export function sharpTick(bot, dt, o, rng) {
  const f = bot.f, g = bot.g, k = bot.sharp; if (!k || f.enemy || f.colossus || f.state !== 'normal' || f.heldBy || f.sig.phase) return; const me = f.body.translation();
  if (bot.mindT === undefined || g.time > bot.mindT) { bot.mindT = g.time + 1; bot.minds = rng.next() < 0.45 + 0.55 * k; }
  const lit = f.holding?.ent?.kind === 'bomb'; if (!bot.minds || lit && (o.punch || o.grab || o.bomb)) return;      // (letting go of his own bomb comes first: that is one less in his hand)
  const W = blastWay(bot, me, { x: o.mx, z: o.mz }); if (!W) return; o.mx = W.x; o.mz = W.z; o.walk = false; if (!lit) o.punch = o.grab = o.bomb = false;
}
/** how long a bomb thrown on the run needs to be that far away (measured: 6 m/s in the air, 3.6 rolling) */
export const flight = (d) => (d < 4.9 ? d / 6 : 0.82 + (d - 4.9) / 3.6);
/** a lit bomb in his hand: he moves about with it, and lets go when what is left of the fuse is just the way to his man. true = let go now */
export function aimBomb(bot, me) {
  const f = bot.f, g = bot.g, b = f.holding.ent, e = bot.target(me); if (!e) return false; const c = e.body.translation(), v = e.body.linvel(), k = e.state === 'normal' ? 0.55 : 0; let dx = c.x - me.x, dz = c.z - me.z, d = len(dx, dz) || 1; const n0 = flight(d); dx += v.x * n0 * k; dz += v.z * n0 * k; d = len(dx, dz) || 1;
  const left = b.T?.impact ? 0 : b.fuse, need = flight(d) + 0.04, x = dx / d, z = dz / d, off = Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz)));
  if (left > need + 0.4 && d > 2.8) { let s = f.slot % 2 ? 1 : -1; const back = d < 4.5 ? 0.6 : d > 6.5 ? -0.6 : 0; for (const q of [s, -s]) { const a = z * q - x * back, w = -x * q - z * back, l = len(a, w); if (g.arena.inside(me.x + a / l * 1.6, me.z + w / l * 1.6, 0.8)) { bot.setStick(a / l, w / l, 0.8); return false; } } bot.setStick(x, z, 0.02); return false; }
  bot.setStick(x, z, 1); if (b.T?.impact) return off < 0.25 && d > 3.6 || nearest(bot, me) < 2;      // it goes off where it hits: never from close by
  return nearest(bot, me) < 2.6 || left < 0.4 || (left <= need && off < 0.3);      // a blow while he holds it lights it in his hand: away with it
}
/** the nearest one who can hit him */
export function nearest(bot, me) { const f = bot.f; let n = 99; for (const e of bot.g.fighters) if (e !== f && e.alive && e.state === 'normal' && !(f.team !== undefined && e.team === f.team)) { const c = e.body.translation(); n = Math.min(n, len(c.x - me.x, c.z - me.z)); } return n; }
/** worth the walk now? Not with somebody at his throat, and not for a box when he already holds something that hits */
export function worth(bot, me, d, box = false) {
  const f = bot.f, k = bot.sharp; if (k < 0.5 || !bot.duels) return true; const n = nearest(bot, me);
  return box && f.arm ? d < 2.2 && d < n : d < Math.max(1.2, n * 0.9);
}
/** he is open: his fist is out or just missed, he is dazed, he pulls out a bomb */
export const openNow = (e, t) => e.state === 'ko' || e.stun > 0.15 || e.punchSteps > 0 || !!e.swing || !!e.kitA || e.holding?.ent?.kind === 'bomb' || (e.sig?.phase === 'recover') || t - (e.punchStartT ?? -9) < 0.5;
/** a health pack worth the walk, or null */
export function pack(bot, me) {
  const f = bot.f, g = bot.g, k = bot.sharp; if (!k || f.enemy || f.hp > SHARP.weak * (0.6 + 0.4 * k)) return null; let best = null, bd = SHARP.far * k;
  for (const i of g.items.list) { if (i.dead || i.kind !== 'powerup' || i.pu !== 'health' || !i.landed) continue; const p = i.body.translation(), d = len(p.x - me.x, p.z - me.z); if (d < bd && g.arena.inside(p.x, p.z, 0.4)) { bd = d; best = p; } } return best;
}
