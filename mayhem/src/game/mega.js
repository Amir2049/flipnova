// COLOSSAL SIGNATURES: a giant winds up his own move and it becomes something else: thirteen questions with different answers.
//   the wind-up is long (0.8 s) and draws on the ground exactly what it will hit; when the drawing is full, it goes.
//   the answers are things the small ones can DO: jump over it, get behind him, keep moving, step into a gap, pop it…
//   and always: be on his back. There nothing of it reaches you, it only shakes you, and from the top one blow spoils it.
// The pieces they are made of live here too: a Ripple (a ring running out over the ground), a Crack (a line of it), a Trap
// (a spot that goes up). They are the simulation; how they look is at the bottom.
import * as THREE from 'three';
import { angleDiff } from '../core/rng.js';
import { ease } from './moves.js';

export const MEGA = { min: 0.8, full: 1.15, max: 1.8, cd: 4, first: 1.1, low: 0.32, shake: 1.1 };

const _c = new THREE.Vector3();
const mid = (f) => { const t = f.body.translation(); return { x: t.x, y: t.y, z: t.z }; };
const dirOf = (a) => ({ x: Math.sin(a), z: Math.cos(a) });
/** whom a giant's move can reach: everybody who is not on his back, in somebody's hands or down already */
export const prey = (g, f) => g.fighters.filter((o) => o !== f && o.alive && o.state !== 'ride' && o.state !== 'ledge' && !o.sunk && !o.heldBy && (f.team === undefined || o.team !== f.team));
const byNear = (g, f, c, far = 99) => prey(g, f).map((o) => { const p = o.center(_c); return { o, x: p.x, z: p.z, d: Math.hypot(p.x - c.x, p.z - c.z) }; }).filter((q) => q.d < far).sort((a, b) => a.d - b.d || a.o.slot - b.o.slot);
const face = (f, q, c) => { f.yaw = Math.atan2(q.x - c.x, q.z - c.z); };
const boom = (g, c, v = 1, pitch = 1) => { g.audio.play('explosion', { pos: c, vol: 0.6 * v, pitch: 1.1 * pitch }); g.audio.play('body_impact', { pos: c, vol: v, pitch: 0.55 * pitch }); g.camera.shake(0.45 * v); };

// mark(f, g): what the ground shows while he winds up: [{ x, z, r0, r, yaw, arc }]. reach / arc: when a bot goes for it.
// answer: what the ones below can do about it (help text, bots). clip(t): which moment of his own release clip to show.
export const MEGAS = {
  titan: { name: 'WORLD CLAP', tip: 'half the world flies. Get behind him!', answer: 'behind', dur: 0.9, reach: [0, 6.5], arc: 0.8, root: true,
    mark: (f) => { const c = mid(f); return [{ ...c, r0: 0.6, r: 7.4, yaw: f.yaw, arc: 2 }]; },
    beats: [0.09], beat(f, g, i, u, land) { const c = mid(f); boom(g, c, 1, 1.3); g.sigs.ripple(g, f, { ...c, v: 17, r: 7.4, arc: 2, yaw: f.yaw, high: true, dmg: 95, push: 12.5, up: 3.6, color: 0xfff2c8 }); } },
  relampago: { name: 'METEOR SPLASH', tip: 'the spot follows you. Run off it!', answer: 'move', dur: 1.5, reach: [1.5, 7], arc: 9, root: true,
    aim(f, g, dt) {                                                       // the spot walks after somebody, slower than he runs
      const c = mid(f), q = byNear(g, f, c, 8)[0], s = (f.sigSpot ??= { x: c.x + Math.sin(f.yaw) * 2, z: c.z + Math.cos(f.yaw) * 2 }); if (!q) return; const dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz), k = Math.min(1, 5.2 * dt / (d || 1)), n = { x: s.x + dx * k, z: s.z + dz * k };
      if (g.arena.inside(n.x, n.z, 0.7)) f.sigSpot = n; face(f, f.sigSpot, c);
    },
    mark: (f) => f.sigSpot ? [{ ...f.sigSpot, y: mid(f).y, r0: 0, r: 2 }] : [],
    start(f, g) { const c = mid(f), s = f.sigSpot || c, T = 0.86; f.sigTo = { x: s.x, z: s.z, T }; f.sigSpot = null; f.sigHit = false; f.body.setLinvel({ x: (s.x - c.x) / T, y: 10 * T, z: (s.z - c.z) / T }, true); f.airT = 1; g.audio.play('jump', { pos: c, vol: 1, pitch: 0.55 }); g.vfx.puff(c.x, c.y - 0.6, c.z, { count: 16, color: 0xe8d3a8, size: 0.4, speed: 3.6, flat: true }); g.sigs.trapMark(f.sigTo.x, f.sigTo.z, 2, T); },
    step(f, g, dt, t, u, land) {
      const c = mid(f), S = f.sigTo;
      const left = Math.max(0.08, S.T - t), v = f.body.linvel(); f.body.setLinvel({ x: (S.x - c.x) / left * 0.98, y: v.y, z: (S.z - c.z) / left * 0.98 }, true);
      if ((t > 0.35 && f.grounded) || t > 1.35) {
        f.body.setLinvel({ x: 0, y: 0, z: 0 }, true); boom(g, c, 1.2, 0.8); f.anim.landed(12); g.hitStop(0.08);
        for (const q of byNear(g, f, c, 2)) { const o = q.o, k = q.d || 1; if (Math.abs(o.center(_c).y - c.y) < 1.5) f.sigHit = land(g, f, o, { dmg: 110, dir: { x: (q.x - c.x) / k, z: (q.z - c.z) / k }, push: 5, up: 6, ko: 1 }) || f.sigHit; }
        g.sigs.ripple(g, f, { ...c, r1: 2, v: 9, r: 5, dmg: 50, push: 5, up: 3, color: 0xe8d3a8 }); g.vfx.puff(c.x, c.y - 0.6, c.z, { count: 24, color: 0xd9c49a, size: 0.45, speed: 4.4, flat: true });
        f.stun = Math.max(f.stun, f.sigHit ? 0.15 : 0.8); if (!f.sigHit) f.anim.faces.push('dizzy', 0.9, 8); return true;            // missed: he lies open, up you go
      }
      return false;
    } },
  cacto: { name: 'SPINE STORM', tip: 'jump, jump, jump!', answer: 'jump', dur: 1.75, reach: [0, 5.5], arc: 9, root: true,
    mark: (f) => { const c = mid(f); return [{ ...c, r0: 1, r: 2.6 }, { ...c, r0: 3.1, r: 4.7 }, { ...c, r0: 5.2, r: 6.8 }]; },
    beats: [0.08, 0.68, 1.28], beat(f, g, i) { const c = mid(f); f.anim.squashV += 6; g.sigs.ripple(g, f, { ...c, v: 7.6, r: 6.8, dmg: 58, push: 5, up: 3.2, spines: true, color: 0x7fc04a }); g.audio.play('punch_swing', { pos: c, vol: 1, pitch: 1.2 }); g.audio.play('crate_break', { pos: c, vol: 0.7, pitch: 1.3 }); g.camera.shake(0.25); } , clip: (t) => t % 0.6 },
  yeti: { name: 'AVALANCHE', tip: 'nine snowballs. Find the gap!', answer: 'side', dur: 1.35, reach: [1.5, 8], arc: 0.7, root: true,
    mark: (f) => { const c = mid(f); return [-0.42, 0, 0.42].map((a) => ({ ...c, r0: 0.8, r: 8, yaw: f.yaw + a, arc: 0.2 })); },
    beats: [0.13, 0.5, 0.87], beat(f, g, i, u) { const c = mid(f), q = byNear(g, f, c, 9)[i % 2]; if (q && i) { const d = angleDiff(f.yaw, Math.atan2(q.x - c.x, q.z - c.z)); f.yaw += Math.max(-0.5, Math.min(0.5, d)); } for (const a of [-0.42, 0, 0.42]) { const d = dirOf(f.yaw + a); g.sigs.shoot(g, f, 'snow', { x: c.x + d.x * 1.3, z: c.z + d.z * 1.3, y: c.y, vx: d.x * 7.4, vz: d.z * 7.4, u, big: 1.5 }); } g.audio.play('throw', { pos: c, vol: 1, pitch: 0.5 }); }, clip: (t) => (t < 0.45 ? t : t < 0.82 ? t - 0.37 : t - 0.74) },
  robot: { name: 'FISTS FOR ALL', tip: 'four rockets, one each. Step aside!', answer: 'side', dur: 2, reach: [1, 8], arc: 9, root: true,
    aim(f, g) { const c = mid(f), q = byNear(g, f, c, 9)[0]; if (q) face(f, q, c); },
    mark: (f, g) => { const c = mid(f); return byNear(g, f, c, 9).slice(0, 4).map((q) => ({ ...c, r0: 0.8, r: 8.5, yaw: Math.atan2(q.x - c.x, q.z - c.z), arc: 0.17 })); },
    beats: [0.05, 0.5, 0.95, 1.4], beat(f, g, i, u) { const c = mid(f), L = byNear(g, f, c, 9); if (L.length) face(f, L[i % L.length], c); const d = dirOf(f.yaw); f.faceNow(); g.sigs.shoot(g, f, 'fist', { x: c.x + d.x * 1.1, z: c.z + d.z * 1.1, y: c.y + 0.12, vx: d.x * 21, vz: d.z * 21, u: 0.7, max: 8.5, big: 2 }); g.audio.play('bounce_pad', { pos: c, vol: 1, pitch: 0.55 }); g.audio.play('explosion', { pos: c, vol: 0.4, pitch: 1.6 }); g.camera.shake(0.2); }, clip: (t) => t % 0.45 },
  hueso: { name: 'BONE CAROUSEL', tip: 'out and back again. Stand in a gap!', answer: 'side', dur: 0.9, reach: [0.5, 6], arc: 9, root: true,
    mark: (f) => { const c = mid(f); return Array.from({ length: 8 }, (_, i) => ({ ...c, r0: 0.8, r: 6.4, yaw: f.yaw + i * Math.PI / 4, arc: 0.16 })); },
    beats: [0.12], beat(f, g, i, u) { const c = mid(f); for (let k = 0; k < 8; k++) { const d = dirOf(f.yaw + k * Math.PI / 4); g.sigs.shoot(g, f, 'bone', { x: c.x + d.x * 0.8, z: c.z + d.z * 0.8, y: c.y + 0.1, vx: d.x * 9.5, vz: d.z * 9.5, u: 0.6, max: 5.6, big: 2 }); } g.audio.play('throw', { pos: c, vol: 1, pitch: 0.8 }); g.audio.play('crate_hit', { pos: c, vol: 0.8, pitch: 1.6 }); } },
  croco: { name: 'TAIL TORNADO', tip: 'jump the tail. Then he is dizzy!', answer: 'jump', dur: 2.4, reach: [0, 5], arc: 9, root: false, steer: 1,
    mark: (f) => { const c = mid(f); return [{ ...c, r0: 0, r: 2.9 }]; },
    start(f) { f.sigHits = new Map(); },
    step(f, g, dt, t, u, land) {
      if (t > 2.15) { f.stun = Math.max(f.stun, 0.9); f.anim.faces.push('dizzy', 1, 8); g.audio.play('bounce_pad', { pos: mid(f), vol: 0.5, pitch: 0.6 }); return true; }
      const c = mid(f), i = f.input, l = Math.hypot(i.mx, i.mz), q = l > 0.3 ? { x: i.mx / l, z: i.mz / l } : dirOf(f.yaw), a = f.yaw + Math.PI + t * 15, v = f.body.linvel(); let n = { x: c.x + q.x * 1.2, z: c.z + q.z * 1.2 };
      const go = g.arena.inside(n.x, n.z, 0.5) ? 4.3 : 0, k = Math.min(1, dt * 7); f.body.setLinvel({ x: v.x + (q.x * go - v.x) * k, y: v.y, z: v.z + (q.z * go - v.z) * k }, true);
      if (t % 0.21 < dt) { g.audio.play('punch_swing', { pos: c, vol: 0.9, pitch: 0.5 }); g.camera.shake(0.12); } if (t % 0.05 < dt) g.vfx.puff(c.x + Math.sin(a) * 2.2, c.y - 0.55, c.z + Math.cos(a) * 2.2, { count: 2, color: 0xd9c49a, size: 0.34, speed: 2, flat: true });
      for (const p of byNear(g, f, c, 2.9)) if (g.sigs.low(p.o, g) && p.o.state === 'normal' && g.time - (f.sigHits.get(p.o) ?? -9) > 0.8) { f.sigHits.set(p.o, g.time); const m = p.d || 1; land(g, f, p.o, { dmg: 80, dir: { x: (p.x - c.x) / m, z: (p.z - c.z) / m }, push: 7.5, up: 4.4, ko: 0.8 }); }
      return false;
    }, clip: (t) => (t < 2.15 ? 0.06 + (t % 0.419) * 0.86 : 0.7) },
  gallo: { name: 'EARTH PECKER', tip: 'the ground cracks toward you. Jump!', answer: 'jump', dur: 1.55, reach: [0.5, 8], arc: 0.9, root: true,
    mark: (f) => { const c = mid(f); return [-0.5, 0, 0.5].map((a) => ({ ...c, r0: 0.8, r: 8, yaw: f.yaw + a, arc: 0.2 })); },
    beats: [0.1, 0.55, 1.0], beat(f, g, i) { const c = mid(f), q = byNear(g, f, c, 9)[0]; if (q && i) f.yaw += Math.max(-0.7, Math.min(0.7, angleDiff(f.yaw, Math.atan2(q.x - c.x, q.z - c.z)))); for (const a of [-0.5, 0, 0.5]) { const d = dirOf(f.yaw + a); g.sigs.crack(g, f, { x: c.x + d.x, z: c.z + d.z, y: c.y, dx: d.x, dz: d.z, v: 9.5, max: 7.5, dmg: 62, push: 4, up: 5.2, ko: 0.3 }); } boom(g, c, 0.7, 1.4); }, clip: (t) => 0.06 + (t % 0.45) * 0.27 },
  hongo: { name: 'SPORE FOREST', tip: 'everywhere is upside down. Get out!', answer: 'move', dur: 0.95, reach: [0, 4.5], arc: 9, root: true,
    mark: (f) => { const c = mid(f); return Array.from({ length: 6 }, (_, i) => { const d = dirOf(f.yaw + i * Math.PI / 3); return { x: c.x + d.x * 3.3, y: c.y, z: c.z + d.z * 3.3, r0: 0, r: 1.65 }; }); },
    beats: [0.08], beat(f, g, i, u, land) { const c = mid(f); for (let k = 0; k < 6; k++) { const d = dirOf(f.yaw + k * Math.PI / 3), x = c.x + d.x * 3.3, z = c.z + d.z * 3.3; if (g.arena.inside(x, z, 0)) g.sigs.cloud(g, f, x, c.y - 0.6, z, 1.65, 5); } g.audio.play('pop', { pos: c, vol: 1, pitch: 0.4 }); g.audio.play('gulp', { pos: c, vol: 1, pitch: 0.5 }); g.vfx.puff(c.x, c.y + 0.9, c.z, { count: 26, color: 0xc9a2f0, size: 0.5, speed: 5 }); for (const q of byNear(g, f, c, 3)) { const m = q.d || 1; land(g, f, q.o, { dmg: 60, dir: { x: (q.x - c.x) / m, z: (q.z - c.z) / m }, push: 7, up: 3 }); } } },
  pulpo: { name: 'EIGHT ARMS', tip: 'he pulls you all in, then he stamps. Jump!', answer: 'jump', dur: 1.7, reach: [1.6, 7.5], arc: 9, root: true,
    mark: (f, g) => { const c = mid(f); return [...byNear(g, f, c, 8).slice(0, 7).map((q) => ({ ...c, r0: 0.8, r: Math.min(8, q.d + 0.8), yaw: Math.atan2(q.x - c.x, q.z - c.z), arc: 0.14 })), { ...c, r0: 0, r: 3.4 }]; },
    beats: [0.08, 1.2], beat(f, g, i, u) { const c = mid(f); if (!i) { for (const q of byNear(g, f, c, 8).slice(0, 7)) { const a = Math.atan2(q.x - c.x, q.z - c.z), d = dirOf(a); g.sigs.shoot(g, f, 'arm', { x: c.x + d.x * 0.9, z: c.z + d.z * 0.9, y: c.y + 0.1, vx: d.x * 21, vz: d.z * 21, u, max: 7.6, big: 1.7 }); } g.audio.play('punch_swing', { pos: c, vol: 1, pitch: 0.4 }); g.audio.play('splat', { pos: c, vol: 0.7 }); } else { boom(g, c, 1, 0.9); f.anim.squashV -= 6; g.sigs.ripple(g, f, { ...c, v: 9, r: 3.9, dmg: 70, push: 7.5, up: 4.2, ko: 0.5, color: 0xd9c49a }); } }, clip: (t) => Math.min(0.94, t * 0.62) },
  buzo: { name: 'DEEP SEA', tip: 'bubbles everywhere. Mash to pop out!', answer: 'side', dur: 1.05, reach: [0.5, 5.5], arc: 9, root: true,
    mark: (f) => { const c = mid(f); return Array.from({ length: 9 }, (_, i) => ({ ...c, r0: 0.8, r: 5.4, yaw: f.yaw + i * 0.6981, arc: 0.22 })); },
    beats: [0.14], beat(f, g, i, u) { const c = mid(f); for (let k = 0; k < 9; k++) { const d = dirOf(f.yaw + k * 0.6981); g.sigs.shoot(g, f, 'bubble', { x: c.x + d.x * 1.1, z: c.z + d.z * 1.1, y: c.y + 0.2, vx: d.x * 5.2, vz: d.z * 5.2, u: 0, big: 1.35 }); } g.audio.play('gulp', { pos: c, vol: 1, pitch: 0.55 }); g.audio.play('splat', { pos: c, vol: 0.6, pitch: 0.7 }); } },
  faraon: { name: 'TOMB TRAPS', tip: 'the sand opens under you. Never stand still!', answer: 'move', dur: 2, reach: [1, 9], arc: 9, root: true,
    mark: (f, g) => { const c = mid(f); return byNear(g, f, c, 10).slice(0, 4).map((q) => ({ x: q.x, z: q.z, y: c.y, r0: 0, r: 1.25 })); },
    beats: [0.1, 0.65, 1.2], beat(f, g, i) { const c = mid(f); for (const q of byNear(g, f, c, 10).slice(0, 4)) g.sigs.trap(g, f, { x: q.x, z: q.z, y: c.y, wait: 0.62, r: 1.25, dmg: 85, up: 8.5, push: 2.5, ko: 0.8 }); g.audio.play('body_impact', { pos: c, vol: 0.9, pitch: 0.6 }); g.vfx.puff(c.x, c.y - 0.5, c.z, { count: 14, color: 0xe2c078, size: 0.36, speed: 3, flat: true }); }, clip: (t) => 0.62 + (t % 0.55) * 0.75 },
  calabaza: { name: 'RING OF FIRE', tip: 'a rope of fire. Jump over it!', answer: 'jump', dur: 2.6, reach: [0, 5], arc: 9, root: true,
    mark: (f) => { const c = mid(f); return [{ ...c, r0: 0.8, r: 5.4 }]; },
    start(f, g) { f.sigHits = new Map(); f.sigYaw0 = f.yaw; f.sigTick = 0; },
    step(f, g, dt, t, u, land) {
      if (t < 0.12 || t > 2.42) return false; const c = mid(f), R = 5.4, a = f.sigYaw0 + (t - 0.12) * 4.1, d = dirOf(a), r0 = g.vfx.rng; f.yaw = a;
      for (let k = 0; k < 5; k++) if (r0.next() < dt * 90) { const s = r0.range(0.8, R), b = a + r0.range(-0.09, 0.09); g.vfx.emit(r0.next() < 0.85 ? 'fire' : 'blob', { x: c.x + Math.sin(b) * s, y: c.y - 0.5 + r0.range(0, 0.25), z: c.z + Math.cos(b) * s, vx: d.x * 2, vy: r0.range(0.4, 1.2), vz: d.z * 2, size: r0.range(0.3, 0.6), life: 0.34, drag: 2, grow: 0.4, color: r0.pick([0xfff3a0, 0xffd24a, 0xff9a2e, 0xff6a2a]) }); }
      if (t > f.sigTick) { f.sigTick = t + 0.16; g.audio.play('bomb_fuse', { pos: c, vol: 0.9, pitch: 0.5 }); }
      for (const p of byNear(g, f, c, R + 0.2)) { const o = p.o, off = angleDiff(a, Math.atan2(p.x - c.x, p.z - c.z)); if (o.state !== 'normal' || !g.sigs.low(o, g) || off > 0.03 || off < -0.2 - 0.25 / Math.max(0.6, p.d) || g.time - (f.sigHits.get(o) ?? -9) < 0.7) continue; f.sigHits.set(o, g.time); if (land(g, f, o, { dmg: 72, dir: { x: d.z, z: -d.x }, push: 5.5, up: 3.6 }) && !o.effects.has('burn')) o.effects.add('burn', { dur: 1.7, tags: ['fire'], mods: { burn: 1 }, adapt: true, src: f, now: g.time }); }
      for (const it of g.items.list) if (it.kind === 'bomb' && Number.isFinite(it.fuse)) { const p = it.body.translation(), x = p.x - c.x, z = p.z - c.z; if (Math.hypot(x, z) < R && Math.abs(angleDiff(a, Math.atan2(x, z))) < 0.25) it.fuse = Math.min(it.fuse, 0.4); }
      return false;
    }, clip: (t) => 0.3 + (t % 0.5) },
};

// ---------------------------------------------------------------- the pieces, render-free: each step() says who is hit and when it is over
/** a ring (or part of one) running out over the ground */
export class Ripple {
  constructor(o) { Object.assign(this, { r1: 0.7, w: 0.3, arc: 6.2832, yaw: 0, high: false, hit: new Set() }, o); this.at = this.r1; }
  step(dt) { this.was = this.at; this.at += this.v * dt; return this.at < this.r; }
  /** x, z of somebody: does it pass under him in this step? */
  under(x, z) { const d = Math.hypot(x - this.x, z - this.z); return d < this.at + this.w && d > this.was - this.w - 0.25 && d < this.r + this.w && (this.arc > 6.2 || Math.abs(angleDiff(this.yaw, Math.atan2(x - this.x, z - this.z))) < this.arc / 2); }
  /** seconds until it is there (negative: gone by) */
  eta(x, z) { const d = Math.hypot(x - this.x, z - this.z); return d > this.r + this.w || (this.arc < 6.2 && Math.abs(angleDiff(this.yaw, Math.atan2(x - this.x, z - this.z))) > this.arc / 2 + 0.1) ? 9 : (d - this.at) / this.v; }
}
/** a crack running along a line */
export class Crack {
  constructor(o) { Object.assign(this, { at: 0, w: 0.72, hit: new Set(), pop: 0 }, o); }
  get px() { return this.x + this.dx * this.at; } get pz() { return this.z + this.dz * this.at; }
  step(dt) { this.at += this.v * dt; return this.at < this.max; }
  under(x, z) { return Math.hypot(x - this.px, z - this.pz) < this.w; }
  eta(x, z) { const a = (x - this.x) * this.dx + (z - this.z) * this.dz, s = Math.abs((x - this.x) * this.dz - (z - this.z) * this.dx); return s > this.w + 0.15 || a > this.max + this.w ? 9 : (a - this.at) / this.v; }
}

/** a straight wave from one side of the island to the other (the Giant Road: Buzo, Titan) */
export class Tide {
  constructor(o) { Object.assign(this, { at: 0, w: 0.34, hit: new Set() }, o); }
  along(x, z) { return (x - this.x) * this.dx + (z - this.z) * this.dz; }
  step(dt) { this.was = this.at; this.at += this.v * dt; return this.at < this.max; }
  under(x, z) { const a = this.along(x, z); return a < this.at + this.w && a > this.was - this.w - 0.25; }
  eta(x, z) { return (this.along(x, z) - this.at) / this.v; }
}

export { ease };
