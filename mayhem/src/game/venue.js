// An arena of the fight in the running game: its machine (machines.js), how it looks (render/venueSets.js), and what is heard
// and called when the machine does something. The floor itself is an ordinary map (arena.js): one solid piece.
import { VENUES } from './venues.js';
import { makeMachine } from './machines.js';
import { VenueSet } from '../render/venueSets.js';

const DUST = { ring: 0xdfe8f8, station: 0xd8c8b0, yard: 0xc8ccd2, pinball: 0xd8b8ff, bull: 0xe8c07a, ship: 0xe8cfa0, factory: 0xc8d2da, sky: 0xffffff };
const STEP = { ring: [0.75, 0.9], station: [1.05, 0.9], yard: [1.35, 0.75], pinball: [1.2, 0.7], bull: [0.7, 0.65], ship: [0.9, 1], factory: [1.4, 0.75], sky: [0.8, 0.7] };
export class Venue {
  constructor(arena, id) { this.arena = arena; this.id = id; this.S = VENUES[id]; this.machine = makeMachine(this.S, arena.shape); this.set = new VenueSet(id, this); arena.root.add(this.set.root); this.said = {}; this.wait = 0; this.step2 = STEP[id]; }
  reset() { this.rush = false; this.machine.reset(); this.machine.drain(); this.set.sudden?.(false); }
  sudden(g) { this.rush = true; this.set.sudden?.(true); }
  step(dt, g) { this.g = g; if (g.match?.state === 'fight' && !g.training) { if (this.rush) this.machine.hurry(dt); this.machine.step(dt, g); } for (const e of this.machine.drain()) this._event(e, g); }
  hit(f, x, z, r, dir, k = 1) { const g = f.game; if (g.match?.state !== 'fight') return false; this.g = g; const l = Math.hypot(dir.x, dir.z) || 1; return this.machine.hit(f, x, z, r, { x: dir.x / l, z: dir.z / l }, k); }
  update(dt, g) { if (g?.vfx && g.vfx.ground !== DUST[this.id]) { g.vfx.ground = DUST[this.id]; g.vfx.gk = 1; } this.set.update(dt, g); }
  dispose() { this.set.dispose(); if (this.g?.vfx) { this.g.vfx.ground = null; this.g.vfx.gk = 1; } }
  _say(key, p, text, sub, g, f = null, every = 25) { if (g.attract || g.time - (this.said[key] ?? -99) < every) return; this.said[key] = g.time; g.ui?.hype?.({ p, key, text, sub }, f); }

  _event(e, g) {
    const A = g.audio, V = g.vfx, at = { x: e.x ?? 0, y: 0.6, z: e.z ?? 0 }; this.set.machine(e);
    switch (e.type) {
      case 'hit': this._hit(e, g); break;
      case 'rope': A.play('bounce_pad', { pos: at, vol: Math.min(1, 0.35 + e.v / 14), pitch: 0.75 }); g.camera?.punch?.(Math.min(0.1, e.v / 110)); if (e.f?.state === 'normal') { e.f.anim.squashV -= 4; if (!e.f.isBot) this._say('rope', 3, 'PUNCH NOW!', 'the ropes make it a lariat', g, e.f, 40); } break;
      case 'over': A.play('throw', { pos: at, vol: 1, pitch: 0.8 }); this._say('over', 7, 'OVER THE TOP!', '', g, e.f, 5); g.camera.shake(0.35); this.set.cheer(1); A.play('crowd_cheer', { vol: 0.5 }); break;
      case 'press': A.play('stamp', { pos: at, vol: 0.8, pitch: 1.4 }); e.f.anim.faces.push('evil', 0.8, 4); break;
      // the station
      case 'bell': A.play('bell', { vol: 0.95, pitch: 1.1 }); g.later(0.45, () => g.audio.play('bell', { vol: 0.8, pitch: 1.1 })); g.later(0.9, () => g.audio.play('bell', { vol: 0.8, pitch: 1.1 })); this._say('train', 6, 'TRAIN COMING!', e.by ? `${e.by.name} called it` : 'off the track!', g, e.by, 6); break;
      case 'run': A.play('windmill_creak', { vol: 1, pitch: 1.7 }); A.play('land_heavy', { vol: 0.8, pitch: 0.6 }); g.camera.shake(0.45); this.set.cheer(0.6); break;
      // the yard
      case 'creak': A.play('windmill_creak', { pos: at, vol: 1, pitch: 0.8 }); break; case 'swing': A.play('throw', { pos: at, vol: 0.9, pitch: 0.5 }); break;
      case 'kick': A.play('punch_hit_heavy', { pos: at, vol: 0.9, pitch: 0.7 }); A.play('bell', { pos: at, vol: 0.4, pitch: 0.5 }); V.impact(e.x, 1.1, e.z, 260, null, 0x9aa2ac); g.hitStop(0.05); g.camera.shake(0.28); break;
      // pinball
      case 'bump': A.play('bell', { pos: at, vol: e.hard || e.ball ? 0.55 : 0.3, pitch: 1.5 + 0.18 * Math.min(6, e.n || 1) }); A.play('pop', { pos: at, vol: 0.8, pitch: 1.1 }); for (let i = 0; i < (e.hard ? 8 : 3); i++) { const a = V.rng.range(0, 6.28); V.emit('star', { x: at.x, y: 1, z: at.z, vx: Math.cos(a) * 4, vy: 3, vz: Math.sin(a) * 4, size: 0.13, life: 0.45, drag: 3, color: [0xff4fb0, 0x5af0ff, 0xffe45a][i % 3] }); } if (e.f && e.n > 2) { g.ui?.toast?.(e.f, `${e.n}× TILT!`, 'combo'); this.set.cheer(0.5); } break;
      case 'flip': A.play('bounce_pad', { pos: { x: e.i ? 3.4 : -3.4, y: 0, z: 6.8 }, vol: 1, pitch: 1.3 }); A.play('crate_hit', { pos: { x: e.i ? 3.4 : -3.4, y: 0, z: 6.8 }, vol: 0.7, pitch: 1.4 }); break;
      case 'launch': A.play('powerup_spawn', { pos: at, vol: 0.9, pitch: 0.7 }); this._say('steel', 5, 'MULTIBALL!', 'punch it at them', g); break; case 'wall': A.play('bomb_bounce', { pos: at, vol: 0.6, pitch: 1.4 }); break; case 'lost': A.play('fall_off', { vol: 0.4, pitch: 1.4 }); break;
      // the bull
      case 'look': break; case 'paw': A.play('effort_grunt', { pos: at, vol: 1, pitch: 0.45 }); break; case 'charge': A.play('effort_grunt', { pos: at, vol: 1, pitch: 0.55 }); A.play('land_heavy', { pos: at, vol: 0.7, pitch: 0.8 }); g.camera.shake(0.2); break; case 'skid': A.play('ledge_slip', { pos: at, vol: 1, pitch: 0.6 }); V.puff(e.x, 0.1, e.z, { count: 12, color: 0xe8c07a, size: 0.4, speed: 3.4, flat: true }); break;
      case 'slap': A.play('punch_hit', { pos: at, vol: 1, pitch: 1.2 }); V.impact(e.x, 1.2, e.z, 160, null, 0x5a3226); g.hitStop(0.05); g.ui?.toast?.(e.f, 'GO GET THEM!', 'sig'); break;
      // the ship
      case 'fuse': A.play('bomb_fuse', { pos: at, vol: 1, pitch: 1.3 }); break; case 'empty': A.play('crate_hit', { pos: at, vol: 0.5, pitch: 1.6 }); break;
      case 'fire': A.play('explosion', { pos: at, vol: 0.9, pitch: 0.85 }); V.puff(e.x, 0.8, e.z, { count: 14, color: 0xf4f0ea, size: 0.42, speed: 4 }); g.camera.shake(0.45); break; case 'splash': A.play('splat', { pos: at, vol: 0.5, pitch: 0.5 }); break;
      case 'arm': A.play('gulp', { vol: 1, pitch: 0.4 }); A.play('windmill_creak', { vol: 0.8, pitch: 0.5 }); this._say('kraken', 6, 'THE KRAKEN!', 'get out of its shadow', g); this.set.duck(1.6); break;
      case 'slam': A.play('land_heavy', { pos: at, vol: 1, pitch: 0.55 }); A.play('body_impact', { pos: at, vol: 1, pitch: 0.6 }); g.camera.shake(0.7); if (this.id === 'ship') for (let z = -6; z <= 6; z += 2) V.puff(e.x, 0.1, z, { count: 5, color: 0xe8f8ff, size: 0.4, speed: 3.6, flat: true }); else { V.puff(e.x, 0.1, e.z, { count: 16, color: 0xf4f0ea, size: 0.4, speed: 5, flat: true }); g.sigs.wave(e.x, 0.15, e.z, 0, 6.283, 2.4, 0xfff2c8); } this.set.cheer(0.4); break;
      // the factory
      case 'warn': A.play('bell', { pos: at, vol: 0.6, pitch: 1.6 }); A.play('windmill_creak', { pos: at, vol: 0.8, pitch: 1.3 }); g.sigs.trapMark(e.x, e.z, this.S.M.r, this.S.M.warn); break; case 'rise': A.play('windmill_creak', { pos: at, vol: 0.4, pitch: 0.9 }); break;
    }
  }
  _hit(e, g) {
    const f = e.f, big = e.dmg > 90, A = g.audio; g.vfx.impact(e.x, e.y, e.z, e.dmg * 2, null, f.clayColor('body')); f.hitFlash = 1; g.hitStop(big ? 0.1 : 0.04); g.camera.shake(big ? 0.55 : 0.2); g.camera.punch(big ? 0.06 : 0.02); g.rumble(f, big ? 1 : 0.4, 160); A.play(big ? 'punch_hit_heavy' : 'punch_hit', { pos: e, vol: 1, pitch: 0.85 }); if (big) A.play('crowd_cheer', { vol: 0.4 }); if (big) this.set.cheer(1); else this.set.cheer(0.3); if (e.what === 'stamp' || e.what === 'kraken') f.anim.squashV -= 5;
    if (e.by && e.by !== f) { e.by.anim.faces.push('laugh', 0.8, 5); if (big) g.ui?.toast?.(e.by, { train: 'ALL ABOARD!', ball: 'STRIKE!', bull: 'OLÉ!', cannon: 'DIRECT HIT!', stamp: 'APPROVED!', steel: 'STRIKE!' }[e.what] || 'GOT THEM!', 'combo'); }
  }
}
