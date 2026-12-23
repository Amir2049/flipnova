// CATCH: GRAB just before a fist lands and the fist is yours. He flies past you, dazed, and some of his clay stays in your
// hands. GRAB beats PUNCH, PUNCH beats waiting, and a GRAB at nothing leaves you open: you get one look at it, no mashing.
// Nobody catches a colossus. The slow last blow of a combo is the easiest to read. Rules render-free (tests/catch.test.mjs).
import * as THREE from 'three';
import { angleDiff } from '../core/rng.js';

export const CATCH = { window: 0.26, rest: 0.8, arc: 1.25, stun: 0.8, ko: 0.9, clay: 2, more: 3, dmg: 60, past: 5.2, up: 2.6, blink: 0.35 };

/** the button: a press counts only if the last one is a while ago */
export class Hands {
  constructor() { this.t = -9; this.last = -9; }
  press(now) { const ok = now - this.last >= CATCH.rest; this.last = now; if (ok) this.t = now; return ok; }
  open(now) { return now - this.t >= 0 && now - this.t <= CATCH.window; }
  used() { this.t = -9; }
}
/** may o catch what a throws at him now? */
export function catches(o, a, now) {
  if (!o.hands?.open(now) || o.state !== 'normal' || o.stun > 0 || o.holding || o.heldBy || o.colossus || a.colossus || o.enemy || o.bubble || o.sig?.phase === 'go' || (a.team !== undefined && a.team === o.team)) return false;
  const p = o.center(new THREE.Vector3()), q = a.center(new THREE.Vector3()); return Math.abs(angleDiff(o.yaw, Math.atan2(q.x - p.x, q.z - p.z))) < CATCH.arc;
}

/** o has a's fist. fin: it was the last blow of a combo */
export function caught(g, o, a, fin, dir) {
  o.hands.used(); const l = Math.hypot(dir.x, dir.z) || 1, d = { x: dir.x / l, z: dir.z / l }, c = o.center(new THREE.Vector3()), n = fin ? CATCH.more : CATCH.clay, at = { x: c.x - d.x * 0.35, y: c.y + 0.25, z: c.z - d.z * 0.35 };
  a.punchSteps = 0; a.punchCD = Math.max(a.punchCD, 0.5); a.combo.n = 0; a.combo.t = 0; if (a.holding) a.dropHeld();
  const got = g.match?.rules?.onCatch?.(o, a, n) || 0, m = 1 / Math.sqrt(Math.max(0.8, a.def.mass)), s = Math.sin(o.yaw + Math.PI / 2) * d.x + Math.cos(o.yaw + Math.PI / 2) * d.z > 0 ? 0.35 : -0.35;      // past him, a little to the side
  a.takeHit(CATCH.dmg, { x: (d.x + d.z * s) * CATCH.past * m, y: CATCH.up, z: (d.z - d.x * s) * CATCH.past * m }, o, 'catch', { ko: fin ? CATCH.ko : 0, at });
  if (a.state === 'normal') a.stun = Math.max(a.stun, CATCH.stun);
  o.invuln = Math.max(o.invuln, CATCH.blink); o.grabT = -1; o.grabCD = 0; o.action = 'throw'; o.actionT = 0; o.sig?.hype(2); o.stats.catches = (o.stats.catches || 0) + 1;
  a.anim.faces.push('jawdrop', 0.7, 8); o.anim.faces.push('cocky', 1.1, 7); a.emo.surprise = 1; o.anim.squashV += 3;
  g.hitStop(0.13); g.camera.punch(0.07); g.camera.kick(new THREE.Vector3(d.x, 0, d.z), 1); g.camera.shake(0.2); g.rumble(o, 0.7, 120); g.rumble(a, 0.9, 200); g.vfx.stars(new THREE.Vector3(at.x, at.y, at.z), fin ? 12 : 8); g.vfx.impact(at.x, at.y, at.z, 200, new THREE.Vector3(-d.x, 0, -d.z), o.clayColor('fist'));
  g.audio.play('grab', { pos: c, vol: 1, pitch: 1.5 }); g.audio.play('bell', { pos: c, vol: 0.45, pitch: 1.9 }); g.audio.play('punch_swing', { pos: c, vol: 0.8, pitch: 0.7 });
  g.ui?.toast?.(o, got ? `CAUGHT! +${got}` : 'CAUGHT!', 'catch'); g.log('catch', { who: o.name, on: a.name, fin: !!fin, clay: got });
}
