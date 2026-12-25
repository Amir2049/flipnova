// How the stunts look and sound (rules: stunts.js). The pose of the dropkick is in animator.js (`kick`, `flat`). Looks only.
import * as THREE from 'three';
export class StuntsFx {
  constructor(g) { this.g = g; this.said = {}; g.onStunt = (...a) => this.hear(...a); }
  _say(key, p, text, sub, f, every = 12) { const g = this.g, t = this.said[key] ?? -99; if (g.attract || (g.time >= t && g.time - t < every)) return; this.said[key] = g.time; g.ui?.hype?.({ p, key, text, sub }, f); }
  update(dt) { const g = this.g; if (dt > 0) for (const f of g.fighters) if (f.kick && g.vfx.rng.next() < dt * 45) { const p = f.body.translation(), r = f.kick.rocket; g.vfx.emit(r ? 'fire' : 'blob', { x: p.x, y: p.y, z: p.z, size: r ? 0.26 : 0.2, life: 0.3, drag: 3, color: r ? 0xffa02e : 0xffffff }); } }
  hear(ev, f, x = {}) {
    const g = this.g, A = g.audio, V = g.vfx, c = f.center(new THREE.Vector3()), me = !f.isBot;
    if (ev === 'kick') { A.play('punch_swing', { pos: c, vol: 1, pitch: 0.7 }); A.play('effort_grunt', { pos: c, vol: 0.6, pitch: 1.1 }); if (f.kick.rocket) { A.play('explosion', { pos: c, vol: 0.35, pitch: 2 }); V.puff(c.x, c.y, c.z, { count: 8, color: 0xffb03a, size: 0.24, speed: 2.6 }); } f.anim.faces.push('roar', 0.7, 5); }
    else if (ev === 'hit') { const o = x.on, q = o.center(new THREE.Vector3()); V.impact(q.x, q.y + 0.1, q.z, 320, x.dir, o.clayColor('body')); o.hitFlash = 1; o.jolt = { x: x.dir.z, z: -x.dir.x, a: 1 }; g.splat?.(o, x.dir, 2); g.hitStop(0.1); g.camera.shake(0.4); g.camera.kick(new THREE.Vector3(x.dir.x, 0, x.dir.z), 1.4); g.camera.punch(0.05); A.play('punch_hit_heavy', { pos: q, vol: 1 }); A.play('body_impact', { pos: q, vol: 0.8, pitch: 0.8 }); g.rumble(o, 1, 160); g.rumble(f, 0.6, 90); if (me) g.ui?.toast?.(f, 'DROPKICK!', 'combo'); }
    else if (ev === 'flat') { A.play('land_heavy', { pos: c, vol: 0.8, pitch: 1.1 }); V.puff(c.x, c.y - 0.7, c.z, { count: 10, color: 0xd9c49a, size: 0.28, speed: 2.6, flat: true }); f.anim.faces.push('ouch', 0.8, 5); if (me) g.ui?.toast?.(f, 'MISSED!', 'combo'); }
    else if (ev === 'land') V.puff(c.x, c.y - 0.7, c.z, { count: 8, color: 0xffb03a, size: 0.24, speed: 2.4, flat: true });
    else if (ev === 'mate') { A.play('throw', { pos: c, vol: 1, pitch: 0.8 }); x.on.anim.faces.push('roar', 1, 6); this._say('mate', 5, 'FASTBALL!', 'your friend is the ball', f); }
    else if (ev === 'ball') { const q = x.on.center(new THREE.Vector3()); V.impact(q.x, q.y, q.z, 300, null, x.on.clayColor('body')); V.stars(q, 5); x.on.hitFlash = 1; A.play('body_impact', { pos: q, vol: 1, pitch: 0.7 }); A.play('punch_hit_heavy', { pos: q, vol: 0.9 }); g.hitStop(0.09); g.camera.shake(0.42); this._say('ball', 6, x.friend ? 'STRIKE!' : 'HUMAN CANNONBALL!', '', f, 7); }
    else if (ev === 'five') { const q = x.with.center(new THREE.Vector3()), m = { x: (c.x + q.x) / 2, y: c.y + 0.8, z: (c.z + q.z) / 2 }; A.play('punch_hit', { pos: m, vol: 1, pitch: 1.7 }); A.play('heal', { pos: m, vol: 0.9 }); A.play('crowd_cheer', { vol: 0.5 }); V.burst(m.x, m.y, m.z, 0xffe25a); V.confetti(new THREE.Vector3(m.x, m.y - 1.4, m.z), 26); V.stars(c, 5); V.stars(q, 5); for (const o of [f, x.with]) { o.anim.squashV += 4; o.anim.faces.push('laugh', 1.4, 7); } g.camera.shake(0.2); this._say('five', 8, 'HIGH FIVE!', 'healed, strong, big move ready', f, 0); }
  }
}
