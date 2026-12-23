// SIGNATURE MOVES: hold PUNCH and every fighter winds up something only he can do; let go and it goes.
//   - the wind-up is the tell (0.35 s at least, stronger up to 0.9 s): he slows down, a hit cancels it;
//   - each move is a different verb, not a different number (push, leap, burst, roll, line, return, trip, flurry,
//     area, pull, trap, dive, stream), and each has an answer: step aside, jump, hit him first, stay off the edge;
//   - they talk to the rest of the game: waves, snowballs and tails throw bombs about, fire lights fuses.
//   - a taunt finished undisturbed takes 3 s off the wait.
// Everything moves through velocities, takeHit and effects, so both physics engines play it the same.
import * as THREE from 'three';
import { G, groups } from './world.js';
import { angleDiff, clamp, rnd } from '../core/rng.js';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { ease } from './moves.js';
import { MEGA, MEGAS, prey, Ripple, Crack, Tide } from './mega.js';

export const SIG = { hold: 0.3, min: 0.35, full: 0.9, max: 1.6, cd: 7, first: 2.5, cancelCd: 1.5, slow: 0.4, taunt: 3 };

/** the button, the wind-up and the wait, render-free (tests/signature.test.mjs) */
export class SigState {
  constructor() { this.k = SIG; this.reset(); }           // k: the clock he runs on; a giant's is another one (mega.js)
  reset(cd = this.k.first) { this.cd = cd; this.phase = null; this.t = 0; this.u = 0; this.heldT = 0; }
  get ready() { return this.cd <= 0 && !this.phase; }
  /** ok: he may use it now (on his feet, hands free); can: the wind-up may go on (not hit). Returns what happened */
  step(dt, { held, ok, can, dur }) {
    this.cd = Math.max(0, this.cd - dt);
    this.heldT = held ? this.heldT + dt : 0;
    if (this.phase === 'charge') {
      if (!can) { this.phase = null; this.cd = SIG.cancelCd; return 'cancel'; }
      this.t += dt; this.u = clamp((this.t - this.k.min) / (this.k.full - this.k.min), 0, 1);
      if ((!held && this.t >= this.k.min) || this.t >= this.k.max) { this.phase = 'go'; this.t = 0; return 'fire'; }
    } else if (this.phase === 'go') {
      this.t += dt;
      if (this.t >= dur) return this.end();
    } else if (this.cd <= 0 && ok && this.heldT >= SIG.hold) { this.phase = 'charge'; this.t = 0; this.u = 0; return 'charge'; }
    return null;
  }
  end() { if (this.phase !== 'go') return null; this.phase = null; this.cd = this.k.cd; return 'end'; }
  hype(s = SIG.taunt) { this.cd = Math.max(0, this.cd - s); }
}

// ---------------------------------------------------------------- shared pieces
const _v = new THREE.Vector3();
const dirOf = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const foes = (g, f) => g.fighters.filter((o) => o !== f && o.alive && !o.sunk && o.heldBy !== f && (f.team === undefined || o.team !== f.team));
const to = (a, o) => { const c = o.center(_v), dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz); return { d, x: d > 1e-3 ? dx / d : 0, z: d > 1e-3 ? dz / d : 1, dy: c.y - a.y }; };
/** a move that does not hit costs clay all the same: the bubble squeezes it out, the spores are sneezed out (COLOSSUS only) */
function squeeze(g, f, o, dmg) { const R = g.match?.rules; if (!R?.clayRules || o.invuln > 0) return; R.onHit(o, f, dmg, 'sig'); g.log('sig_hit', { who: f.name, on: o.name, move: f.sigKey, dmg }); }
/** one blow of a signature. dir: which way, push / up in m/s, ko in seconds */
export function land(g, f, o, { dmg, dir, push = 0, up = 0, ko = 0, at = null, quiet = false }) {
  const m = 1 / Math.sqrt(Math.max(0.7, o.def.mass)), k = ko > 0 ? 1 : 1 / 0.75, ky = ko > 0 ? 1 : 1 / 0.6, was = o.hp, c = at || o.center(new THREE.Vector3());
  o.takeHit(dmg * f.def.power, { x: dir.x * push * m * k, y: up * m * ky, z: dir.z * push * m * k }, f, 'sig', { ko, at: c });
  if (o.hp >= was && o.alive) return false;                   // blinking, or a shield ate it
  g.vfx.impact(c.x, c.y, c.z, quiet ? 40 : dmg * 1.6, dir, o.clayColor('body'));
  o.hitFlash = 0.8;
  if (!quiet) { g.hitStop(0.05 + Math.min(0.08, dmg / 2500)); g.camera.shake(0.2 + dmg / 900); g.camera.kick(new THREE.Vector3(dir.x, 0, dir.z), 0.9); g.rumble(o, 0.6, 140); }
  g.audio.play(dmg >= 100 ? 'punch_hit_heavy' : 'punch_hit', { pos: c, vol: quiet ? 0.5 : 0.9, pitch: quiet ? 1.4 : 1 });
  g.log('sig_hit', { who: f.name, on: o.name, move: f.sigKey, dmg: Math.round(was - o.hp) });
  return true;
}
/** throw loose things about: fn(item, {d, x, z}) -> velocity or null */
function blow(g, c, range, fn) {
  for (const it of g.items.list) {
    if (it.heldBy || !it.body) continue;
    const p = it.body.translation(), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d > range + it.radius || Math.abs(p.y - c.y) > 1.6) continue;
    const v = fn(it, { d, x: d > 1e-3 ? dx / d : 0, z: d > 1e-3 ? dz / d : 1 });
    if (v) { const m = it.body.mass(); it.body.applyImpulse({ x: v.x * m, y: v.y * m, z: v.z * m }, true); }
  }
}
const inArc = (f, r, half) => Math.abs(angleDiff(f.yaw, Math.atan2(r.x, r.z))) < half;
const mid = (f) => { const t = f.body.translation(); return { x: t.x, y: t.y, z: t.z }; };

// ---------------------------------------------------------------- the thirteen
// reach / arc: when a bot reaches for it (m, rad). root: he stands still while it goes. steer: how much stick is left
export const SIGNATURES = {
  titan: { name: 'THUNDERCLAP', tip: 'a clap that blows everyone back', dur: 0.62, reach: [0.8, 3.2], arc: 0.7, root: true,
    beats: [0.09], beat(f, g, i, u) {
      const c = mid(f), d = dirOf(f.yaw), R = 3 + 0.9 * u;
      g.sigs.wave(c.x + d.x * 0.4, c.y + 0.1, c.z + d.z * 0.4, f.yaw, 1.7, R, 0xfff2c8);
      g.audio.play('explosion', { pos: c, vol: 0.55, pitch: 1.7 }); g.audio.play('body_impact', { pos: c, vol: 1, pitch: 0.7 }); g.camera.shake(0.45);
      for (const o of foes(g, f)) { const r = to(c, o); if (r.d < R && Math.abs(r.dy) < 1.5 && (inArc(f, r, 0.85) || r.d < 0.7)) land(g, f, o, { dmg: 90 + 60 * u, dir: r, push: (8.5 + 3 * u) * (1 - 0.45 * r.d / R), up: 2.6, ko: r.d < 1.7 && u > 0.6 ? 0.6 : 0 }); }
      blow(g, c, R, (it, r) => inArc(f, r, 0.95) && { x: r.x * 9, y: 3, z: r.z * 9 });
    } },
  relampago: { name: 'FLYING CROSSBODY', tip: 'hit and they are flat, miss and he is', dur: 1.1, reach: [1.4, 4.0], arc: 0.35, root: true,
    start(f, g, u) { const d = dirOf(f.yaw); f.body.setLinvel({ x: d.x * (7.6 + 2.4 * u), y: 4.3, z: d.z * (7.6 + 2.4 * u) }, true); f.sigD = d; f.sigHit = false; f.airT = 1; g.audio.play('jump', { pos: mid(f), pitch: 0.8 }); g.audio.play('punch_swing', { pos: mid(f), pitch: 0.7 }); g.vfx.puff(mid(f).x, mid(f).y - 0.6, mid(f).z, { count: 9, color: 0xe8d3a8, size: 0.24, speed: 2.4, flat: true }); },
    step(f, g, dt, t, u) {
      const c = mid(f), d = f.sigD;
      if (f.sigHit) return t > 0.55 || (t > 0.25 && f.grounded);        // he stays flat out while he bounces off them
      for (const o of foes(g, f)) {
        const r = to({ x: c.x + d.x * 0.35, y: c.y, z: c.z + d.z * 0.35 }, o);
        if (r.d < 0.95 && Math.abs(r.dy) < 1.1 && land(g, f, o, { dmg: 170 + 60 * u, dir: d, push: 6, up: 3.2, ko: 1.1 })) { f.body.setLinvel({ x: -d.x * 1.5, y: 3.4, z: -d.z * 1.5 }, true); f.anim.faces.push('cocky', 1.2, 7); f.sigHit = true; return false; }
      }
      if (t > 0.3 && f.grounded) { f.stun = Math.max(f.stun, 0.55); f.anim.landed(9); f.anim.faces.push('ouch', 1, 6); g.audio.play('body_impact', { pos: c, vol: 0.9 }); g.vfx.puff(c.x, c.y - 0.55, c.z, { count: 10, color: 0xd9c49a, size: 0.26, speed: 2.4, flat: true }); g.log('sig_miss', { who: f.name }); return true; }
      return false;
    } },
  cacto: { name: 'SPINE BURST', tip: 'every spine at once, all round', dur: 0.6, reach: [0, 2.1], arc: 9, root: true,
    beats: [0.07], beat(f, g, i, u) {
      const c = mid(f), R = 2.1 + 0.7 * u, r0 = g.vfx.rng;
      for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283 + r0.range(-0.1, 0.1), e = r0.range(-0.05, 0.5), s = R * 5.5; g.vfx.emit('chunk', { x: c.x + Math.sin(a) * 0.35, y: c.y + r0.range(-0.2, 0.4), z: c.z + Math.cos(a) * 0.35, vx: Math.sin(a) * s, vy: e * 4, vz: Math.cos(a) * s, size: 0.24, sy: 0.2, sx: 0.16, life: 0.32, drag: 3.5, grow: 0.05, color: 0xf6efd2, rot: { x: -e * 0.5, y: a, z: 0 }, spin: [0, 0, 0] }); }
      g.sigs.wave(c.x, c.y - 0.2, c.z, 0, 6.283, R, 0x7fc04a);
      g.audio.play('punch_swing', { pos: c, vol: 1, pitch: 1.6 }); g.audio.play('crate_break', { pos: c, vol: 0.5, pitch: 1.9 });
      for (const o of foes(g, f)) { const r = to(c, o); if (r.d < R && Math.abs(r.dy) < 1.4 && land(g, f, o, { dmg: 108 + 48 * u, dir: r, push: 6.4, up: 3, ko: u > 0.6 ? 0.5 : 0 })) o.anim.faces.push('ouch', 1.2, 5); }
      blow(g, c, R, (it, r) => ({ x: r.x * 6, y: 2.5, z: r.z * 6 }));
    } },
  yeti: { name: 'SNOWBALL', tip: 'grows as it rolls, slows who it hits', dur: 0.6, reach: [1.5, 6.5], arc: 0.3, root: true,
    beats: [0.13], beat(f, g, i, u) { const c = mid(f), d = dirOf(f.yaw); g.sigs.shoot(g, f, 'snow', { x: c.x + d.x * 0.75, z: c.z + d.z * 0.75, y: c.y, vx: d.x * (6 + 2 * u), vz: d.z * (6 + 2 * u), u }); g.audio.play('throw', { pos: c, pitch: 0.7 }); } },
  robot: { name: 'ROCKET FIST', tip: 'his fist goes out on a spring', dur: 0.85, reach: [1.2, 5.0], arc: 0.22, root: true,
    beats: [0.05], beat(f, g, i, u) { const c = mid(f), d = dirOf(f.yaw); g.sigs.shoot(g, f, 'fist', { x: c.x + d.x * 0.5, z: c.z + d.z * 0.5, y: c.y + 0.12, vx: d.x * 24, vz: d.z * 24, u, max: 4.4 + 1.2 * u }); g.audio.play('bounce_pad', { pos: c, vol: 0.9, pitch: 0.8 }); g.audio.play('explosion', { pos: c, vol: 0.3, pitch: 2 }); const v = f.body.linvel(); f.body.setLinvel({ x: v.x - d.x * 1.8, y: v.y, z: v.z - d.z * 1.8 }, true); } },
  hueso: { name: 'BONERANG', tip: 'hits out and back. Catch it!', dur: 0.5, reach: [1.2, 5.0], arc: 0.3, root: false, steer: 0.5,
    beats: [0.12], beat(f, g, i, u) { const c = mid(f), d = dirOf(f.yaw); g.sigs.shoot(g, f, 'bone', { x: c.x + d.x * 0.5, z: c.z + d.z * 0.5, y: c.y + 0.15, vx: d.x * 9.5, vz: d.z * 9.5, u, max: 4.2 + 1.4 * u, side: 1 }); g.audio.play('throw', { pos: c, pitch: 1.3 }); } },
  croco: { name: 'TAIL SWEEP', tip: 'one full turn, everybody falls', dur: 0.7, reach: [0, 1.35], arc: 9, root: true,
    start(f, g) { f.sigHits = new Set(); g.audio.play('punch_swing', { pos: mid(f), vol: 1, pitch: 0.6 }); },
    step(f, g, dt, t, u) {
      if (t < 0.03 || t > 0.45) return false;
      const c = mid(f), a = f.yaw + Math.PI - 1 + (2 * Math.PI + 1) * ease(t / 0.42), R = 1.7 + 0.35 * u;
      const swept = (r) => Math.abs(angleDiff(a, Math.atan2(r.x, r.z))) < 0.75;
      if (t % 0.05 < dt) g.vfx.puff(c.x + Math.sin(a) * 1.1, c.y - 0.55, c.z + Math.cos(a) * 1.1, { count: 2, color: 0xd9c49a, size: 0.22, speed: 1.4, flat: true });
      for (const o of foes(g, f)) { const r = to(c, o); if (!f.sigHits.has(o) && r.d < R && Math.abs(r.dy) < 0.3 && swept(r)) { f.sigHits.add(o); land(g, f, o, { dmg: 98 + 46 * u, dir: { x: (r.x + Math.cos(a)) * 0.7, z: (r.z - Math.sin(a)) * 0.7 }, push: 5, up: 3.6, ko: 0.8 }); } }
      blow(g, c, R, (it, r) => { if (f.sigHits.has(it) || !swept(r)) return null; f.sigHits.add(it); return { x: r.x * 7.5, y: 3.5, z: r.z * 7.5 }; });
      return false;
    } },
  gallo: { name: 'PECK FLURRY', tip: 'seven pecks in one second', dur: 1.0, reach: [0, 1.35], arc: 0.5, root: false, steer: 0.35,
    beats: [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8], beat(f, g, i, u) {
      const c = mid(f), d = dirOf(f.yaw), last = i === 6; let any = false;
      for (const o of foes(g, f)) { const r = to(c, o); if (r.d < 1.45 + 0.25 * u && Math.abs(r.dy) < 1.2 && inArc(f, r, 0.8)) { any = land(g, f, o, { dmg: last ? 70 + 30 * u : 30, dir: d, push: last ? 7 : 1.6, up: last ? 3 : 0, ko: last ? 0.7 : 0, quiet: !last }) || any; } }
      if (!any) g.audio.play('punch_swing', { pos: c, vol: 0.35, pitch: 1.7 });
      const s = i * 1.7; g.vfx.emit('blob', { x: c.x + Math.sin(s) * 0.4, y: c.y + 0.2, z: c.z + Math.cos(s) * 0.4, vx: Math.sin(s) * 1.4, vy: 1.8, vz: Math.cos(s) * 1.4, size: 0.12, sy: 0.35, life: 1, grav: 2.5, drag: 3, color: 0xf4ecd8 });
    },
    step(f, g, dt) { const d = dirOf(f.yaw), v = f.body.linvel(), a = v.x * d.x + v.z * d.z; if (f.grounded && a < 2.4) f.body.setLinvel({ x: v.x + d.x * 14 * dt, y: v.y, z: v.z + d.z * 14 * dt }, true); return false; } },
  hongo: { name: 'SPORE CLOUD', tip: 'left is right, and they sneeze out clay', dur: 0.7, reach: [0, 2.0], arc: 9, root: true,
    beats: [0.08], beat(f, g, i, u) {
      const c = mid(f); g.sigs.cloud(g, f, c.x, c.y - 0.6, c.z, 1.8 + 0.5 * u, 3.2 + 1.2 * u);
      g.vfx.puff(c.x, c.y + 0.5, c.z, { count: 16, color: 0xc9a2f0, size: 0.3, speed: 3.2 }); g.audio.play('pop', { pos: c, vol: 1, pitch: 0.6 }); g.audio.play('gulp', { pos: c, vol: 0.8, pitch: 0.7 });
      for (const o of foes(g, f)) { const r = to(c, o); if (r.d < 1.5) land(g, f, o, { dmg: 45, dir: r, push: 4.2, up: 1.5, quiet: true }); }
    } },
  pulpo: { name: 'TENTACLE YANK', tip: 'grabs from afar and reels in', dur: 0.95, reach: [1.6, 4.6], arc: 0.22, root: true,
    beats: [0.08], beat(f, g, i, u) { const c = mid(f), d = dirOf(f.yaw); g.sigs.shoot(g, f, 'arm', { x: c.x + d.x * 0.5, z: c.z + d.z * 0.5, y: c.y + 0.1, vx: d.x * 21, vz: d.z * 21, u, max: 4.2 + 1.0 * u }); g.audio.play('punch_swing', { pos: c, pitch: 0.55, vol: 1 }); g.audio.play('splat', { pos: c, vol: 0.4, pitch: 1.4 }); } },
  buzo: { name: 'BIG BUBBLE', tip: 'squeezes clay out. Mash to pop it', dur: 0.75, reach: [1.0, 4.5], arc: 0.35, root: true,
    beats: [0.14], beat(f, g, i, u) { const c = mid(f), d = dirOf(f.yaw); g.sigs.shoot(g, f, 'bubble', { x: c.x + d.x * 0.7, z: c.z + d.z * 0.7, y: c.y + 0.2, vx: d.x * (4 + 1.8 * u), vz: d.z * (4 + 1.8 * u), u }); g.audio.play('gulp', { pos: c, vol: 1, pitch: 0.8 }); } },
  faraon: { name: 'SAND DIVE', tip: 'digs, and comes up under someone', dur: 1.05, reach: [1.6, 5.5], arc: 9, root: true,
    start(f, g, u) {
      const c = mid(f); f.sunk = true; f.sigFrom = c;
      f.sigFoe = foes(g, f).map((o) => [to(c, o).d, o]).filter(([d, o]) => d < 4.6 + 1.6 * u && o.state === 'normal').sort((a, b) => a[0] - b[0])[0]?.[1] || null;
      f.sigTo = null; g.audio.play('body_impact', { pos: c, vol: 0.7, pitch: 0.6 }); g.vfx.puff(c.x, c.y - 0.5, c.z, { count: 14, color: 0xe2c078, size: 0.3, speed: 2.2, flat: true });
    },
    step(f, g, dt, t, u) {
      const A = g.arena, a = f.sigFrom, solid = (p) => A.inside(p.x, p.z, 0.45) && g.phys.rayDown(p.x, a.y + 0.6, p.z, 3, groups(G.SENSOR, G.WORLD));
      if (!f.sunk) return false;
      f.sink = Math.min(1, t / 0.14);
      if (t < 0.42 || !f.sigTo) {                 // he follows them for a while, then the spot is fixed: 0.2 s to step off
        const d = dirOf(f.yaw); let p = { x: a.x + d.x * 3, z: a.z + d.z * 3 };
        if (f.sigFoe?.alive) { const c = f.sigFoe.center(new THREE.Vector3()), r = Math.hypot(c.x - a.x, c.z - a.z) || 1; p = { x: c.x - (c.x - a.x) / r * 0.6, z: c.z - (c.z - a.z) / r * 0.6 }; }
        f.sigTo = solid(p) ? p : f.sigTo || { x: a.x, z: a.z };
      }
      const k = ease((t - 0.12) / 0.46), x = a.x + (f.sigTo.x - a.x) * k, z = a.z + (f.sigTo.z - a.z) * k;
      f.sigMound = { x, z };
      if (rnd() < dt * 40) g.vfx.puff(x, a.y - 0.6, z, { count: 1, color: 0xe2c078, size: 0.26, speed: 0.9, flat: true });
      if (t >= 0.62) this.up(f, g, u);
      return false;
    },
    up(f, g, u) {
      const p = f.sigTo, h = g.phys.rayDown(p.x, f.sigFrom.y + 0.6, p.z, 3, groups(G.SENSOR, G.WORLD)), y = h ? f.sigFrom.y + 0.6 - h.toi : f.sigFrom.y - 0.65;
      f.sunk = false; f.sink = 0; f.sigMound = null;
      if (f.sigFoe?.alive) { const r = to({ x: p.x, y, z: p.z }, f.sigFoe); f.yaw = Math.atan2(r.x, r.z); f.faceNow?.(); }
      f.body.setTranslation({ x: p.x, y: y + 0.67, z: p.z }, true); f.body.setLinvel({ x: 0, y: 3, z: 0 }, true); f.anim.dangle.reset(); f.anim.squashV = 6;
      g.vfx.puff(p.x, y + 0.2, p.z, { count: 22, color: 0xe2c078, size: 0.4, speed: 3.6 }); g.vfx.chunks(p.x, y + 0.2, p.z, 0xd0a860, 8); g.audio.play('explosion', { pos: p, vol: 0.45, pitch: 1.4 }); g.camera.shake(0.35);
      const c = { x: p.x, y: y + 0.65, z: p.z };
      for (const o of foes(g, f)) { const r = to(c, o); if (r.d < 1.25 && Math.abs(r.dy) < 1.3) land(g, f, o, { dmg: 130 + 50 * u, dir: r, push: 3, up: 7, ko: 0.9 }); }
      blow(g, c, 1.3, (it, r) => ({ x: r.x * 3, y: 7, z: r.z * 3 }));
    },
    end(f, g, u) { if (f.sunk) this.up(f, g, u); } },
  calabaza: { name: 'FIRE BREATH', tip: 'lights people. Lights bombs too', dur: 1.15, reach: [0, 2.6], arc: 0.45, root: false, steer: 0.3,
    start(f) { f.sigTick = 0.1; },
    step(f, g, dt, t, u) {
      const a = f.yaw + 0.18 * Math.sin(t * 8), d = dirOf(a), h = f.headPos(new THREE.Vector3()), R = 2.5 + 0.7 * u, r0 = g.vfx.rng;
      if (t > 0.08 && t < 1.0) for (let k = 0; k < 2; k++) if (r0.next() < dt * 75) { const s = r0.range(5, 8.5), b = a + r0.range(-0.2, 0.2); g.vfx.emit(r0.next() < 0.8 ? 'fire' : 'blob', { x: h.x + d.x * 0.3, y: h.y - 0.05, z: h.z + d.z * 0.3, vx: Math.sin(b) * s, vy: r0.range(-2.2, -0.4), vz: Math.cos(b) * s, size: r0.range(0.22, 0.46), life: R / 7.5, drag: 2, grav: -2, grow: 0.7, color: r0.pick([0xfff3a0, 0xffd24a, 0xff9a2e, 0xff6a2a]) }); }
      if (t < f.sigTick || t > 1.02) return false;
      f.sigTick += 0.13; const c = mid(f);
      g.audio.play('bomb_fuse', { pos: c, vol: 0.5, pitch: 0.6 });
      for (const o of foes(g, f)) { const r = to(c, o); if (r.d < R && Math.abs(r.dy) < 1.2 && (inArc(f, r, 0.45) || r.d < 0.6) && land(g, f, o, { dmg: 24, dir: d, push: 1.1, quiet: true })) { o.effects.remove('snow'); if (!o.effects.has('burn')) o.effects.add('burn', { dur: 1.7, tags: ['fire'], mods: { burn: 1 }, adapt: true, src: f, now: g.time }); } }
      for (const it of g.items.list) if (it.kind === 'bomb' && it.heldBy !== f && Number.isFinite(it.fuse)) { const p = it.body.translation(), r = { x: p.x - c.x, z: p.z - c.z }; if (Math.hypot(r.x, r.z) < R && inArc(f, r, 0.45)) it.fuse = Math.min(it.fuse, 0.4); }
      return false;
    } },
};

// ---------------------------------------------------------------- things in flight, and how they look
export const BUBBLE = { dur: 2.1, rise: 1.15, drift: 1.1, mash: 6, gap: 1.2 };
const clay = (o) => makeClayMaterial({ boil: false, ...o });

export class Signatures {
  constructor(scene) {
    this.scene = scene; this.shots = []; this.clouds = []; this.waves = []; this.counts = {};
    this.group = new THREE.Group(); this.group.name = 'signatures'; scene.add(this.group);
    const cap = new THREE.CapsuleGeometry(0.05, 0.34, 4, 10), knob = new THREE.SphereGeometry(0.075, 12, 10);
    this.geo = { ball: new THREE.IcosahedronGeometry(1, 3), cap, knob, coil: new THREE.TorusGeometry(0.1, 0.028, 6, 14), fist: new THREE.SphereGeometry(0.2, 18, 14), bead: new THREE.SphereGeometry(1, 12, 10) };
    this.mat = { snow: clay({ color: 0xeef4fa, scale: 5 }), bone: clay({ color: 0xf2e8d0, scale: 8 }), steel: clay({ color: 0xb4b9c2, scale: 6, kind: 'gloss' }), sand: clay({ color: 0xdcb468, scale: 5 }), spore: clay({ color: 0xb58ae0, scale: 5 }), spore2: clay({ color: 0xe0c4ff, scale: 5 }),
      bubble: new THREE.MeshStandardMaterial({ color: 0xbfeaff, roughness: 0.08, transparent: true, opacity: 0.42, emissive: 0x3f9fe0, emissiveIntensity: 0.45, depthWrite: false }) };
    this.bubbles = new Map(); this.mounds = new Map(); this.haz = []; this.marks = []; this.spots = [];
  }
  clear() {
    for (const s of this.shots) this._free(s); for (const w of this.waves) this.group.remove(w.mesh); for (const c of this.clouds) this.group.remove(c.mesh);
    for (const m of [...this.bubbles.values(), ...this.mounds.values()]) this.group.remove(m);
    for (const h of this.haz) if (h.mesh) this.group.remove(h.mesh); for (const m of this.marks) m.group.visible = false;
    this.shots = []; this.waves = []; this.clouds = []; this.haz = []; this.spots = []; this.bubbles.clear(); this.mounds.clear();
  }
  _mesh(geo, mat, shadow = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; this.group.add(m); return m; }
  _free(s) { this.group.remove(s.mesh); if (s.links) for (const l of s.links) this.group.remove(l); if (s.kind === 'fist' && !s.big) s.f.anim.hideHand = null; }

  /** a clay ripple running out over the ground, `arc` wide around `yaw` */
  wave(x, y, z, yaw, arc, R, color) {
    const g = new THREE.TorusGeometry(1, 0.07, 7, Math.max(8, Math.round(arc * 8)), arc), mat = clay({ color, scale: 5 });
    const m = this._mesh(g, mat, false);
    m.position.set(x, y, z); m.rotation.set(Math.PI / 2, 0, -yaw + Math.PI / 2 - arc / 2);
    this.waves.push({ mesh: m, t: 0, R });
  }
  cloud(g, f, x, y, z, r, life) {
    const m = new THREE.Group(); this.group.add(m); m.position.set(x, y, z);
    for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(this.geo.ball, i % 4 ? this.mat.spore : this.mat.spore2), a = i * 2.4, q = Math.sqrt((i + 0.4) / 26) * r * 0.9; b.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); b.userData.s = 0.17 + 0.07 * Math.sin(i * 7); b.userData.y = 0.1 + 0.26 * (i % 3) * (1 - q / r); m.add(b); }
    this.clouds.push({ mesh: m, f, x, y, z, r, t: life, life });
  }
  shoot(g, f, kind, o) {
    const s = { kind, f, t: 0, dist: 0, back: false, hit: new Set(), x0: o.x, z0: o.z, ...o }, M = this.mat;
    if (kind === 'snow') s.mesh = this._mesh(this.geo.ball, M.snow);
    if (kind === 'bone') { s.mesh = new THREE.Group(); this.group.add(s.mesh); const a = new THREE.Mesh(this.geo.cap, M.bone); a.rotation.z = Math.PI / 2; a.castShadow = true; s.mesh.add(a); for (const x of [-1, 1]) for (const q of [-1, 1]) { const k = new THREE.Mesh(this.geo.knob, M.bone); k.position.set(x * 0.21, 0, q * 0.055); s.mesh.add(k); } }
    if (kind === 'fist') { s.mesh = this._mesh(this.geo.fist, M.steel); s.links = Array.from({ length: 16 }, () => this._mesh(this.geo.coil, M.steel)); if (!s.big) f.anim.hideHand = 'R'; }
    if (kind === 'arm') { const c = f.clayColor('body'); this.armMat = this.armMat || {}; const m = (this.armMat[c] = this.armMat[c] || clay({ color: c, scale: 6 })); s.mesh = this._mesh(this.geo.bead, m); s.links = Array.from({ length: 22 }, () => this._mesh(this.geo.bead, m)); }
    if (kind === 'bubble') s.mesh = this._mesh(this.geo.ball, M.bubble, false);
    s.gy = this._ground(g, o.x, o.y, o.z) ?? o.y - 0.65;
    this.shots.push(s); this._draw(s);
  }
  // ---- the pieces of the colossal moves (mega.js)
  /** is he low enough for something that runs along the ground? */
  low(o, g) { if (o.grounded && o.state === 'normal') return true; const p = o.center(_v), x = p.x, y = p.y, z = p.z, gy = this._ground(g, x, y - 0.3, z); return gy !== null && y - 0.65 - gy < MEGA.low; }
  ripple(g, f, o) { const h = new Ripple({ f, y: o.y, ...o }); h.kind = 'ripple'; h.mesh = this._mesh(new THREE.TorusGeometry(1, h.high ? 0.05 : 0.045, 7, Math.max(10, Math.round(h.arc * 11)), h.arc), clay({ color: h.color ?? 0xe8d3a8, scale: 5 }), false); h.mesh.position.set(h.x, h.y - 0.45, h.z); h.mesh.rotation.set(Math.PI / 2, 0, -h.yaw + Math.PI / 2 - h.arc / 2); h.mesh.visible = false; this.haz.push(h); return h; }
  /** dx, dz: which way it runs; x, z: where it starts (its middle) */
  tide(g, f, o) {
    const h = new Tide({ f, ...o }); h.kind = 'tide'; const L = o.len, geo = new THREE.CylinderGeometry(0.3, 0.42, L, 10, 40), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 + 0.16 * Math.sin(y * 2.1) + 0.1 * Math.sin(y * 4.7 + 1); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } geo.computeVertexNormals();
    h.mesh = this._mesh(geo, clay({ color: h.color ?? 0x4fb6d8, scale: 4 }), false); h.line = true; h.mesh.rotation.set(Math.PI / 2, 0, -Math.atan2(h.dx, h.dz) + Math.PI / 2); h.mesh.visible = false; this.haz.push(h); return h;
  }
  crack(g, f, o) { const h = new Crack({ f, ...o }); h.kind = 'crack'; this.haz.push(h); return h; }
  trap(g, f, o) { this.haz.push({ kind: 'trap', f, t: 0, ...o }); this.trapMark(o.x, o.z, o.r, o.wait, o.y); }
  /** a spot on the ground that fills up until it goes */
  trapMark(x, z, r, dur, y = null) { this.spots.push({ x, z, y, r0: 0, r, t: 0, dur }); }
  _hazards(dt, g) {
    for (const h of [...this.haz]) {
      const f = h.f; let on = true;
      if (h.kind === 'trap') {
        h.t += dt; on = h.t < h.wait;
        if (!on) {
          g.vfx.puff(h.x, h.y - 0.5, h.z, { count: 20, color: 0xe2c078, size: 0.42, speed: 4.4 }); g.vfx.chunks(h.x, h.y - 0.4, h.z, 0xd0a860, 8); g.audio.play('explosion', { pos: h, vol: 0.5, pitch: 1.3 }); g.camera.shake(0.25);
          for (const o of prey(g, f)) { const r = to(h, o); if (r.d < h.r && Math.abs(r.dy) < 1.2) land(g, f, o, { dmg: h.dmg, dir: r, push: h.push, up: h.up, ko: h.ko }); }
          blow(g, h, h.r, (it, r) => ({ x: r.x * 3, y: 7, z: r.z * 3 }));
        }
      } else {
        on = h.step(dt);
        if (h.kind === 'crack' && h.at > h.pop) { h.pop += 0.62; const x = h.px, z = h.pz; if (g.arena.inside(x, z, 0)) { g.vfx.chunks(x, h.y - 0.45, z, 0xb98a52, 4); g.vfx.puff(x, h.y - 0.5, z, { count: 4, color: 0xd9c49a, size: 0.34, speed: 2.2 }); g.audio.play('crate_hit', { pos: { x, y: h.y, z }, vol: 0.5, pitch: 0.6 }); } else on = false; }
        for (const o of prey(g, f)) {
          if (h.hit.has(o) || o.state !== 'normal') continue; const p = o.center(_v), x = p.x, y = p.y, z = p.z; if (!h.under(x, z) || Math.abs(y - h.y) > 1.7 || !(h.high || this.low(o, g))) continue; h.hit.add(o);
          const dx = h.dx ?? x - h.x, dz = h.dz ?? z - h.z, d = Math.hypot(dx, dz) || 1; if (land(g, f, o, { dmg: h.dmg, dir: { x: dx / d, z: dz / d }, push: h.push, up: h.up, ko: h.ko || 0 }) && h.spines) o.anim.faces.push('ouch', 1.2, 5);
        }
        blow(g, { x: h.px ?? h.x, y: h.y, z: h.pz ?? h.z }, h.kind === 'crack' ? h.w : h.at + 0.3, (it, r) => { if (h.hit.has(it)) return null; const p = it.body.translation(); if (!h.under(p.x, p.z)) return null; h.hit.add(it); return { x: (h.dx ?? r.x) * 5, y: 4.5, z: (h.dz ?? r.z) * 5 }; });
        if (h.spines && this.acc !== g.time) { const r0 = g.vfx.rng; if (r0.next() < dt * 60) for (let k = 0; k < 6; k++) { const a = r0.range(0, 6.283); g.vfx.emit('chunk', { x: h.x + Math.sin(a) * h.at, y: h.y - 0.4, z: h.z + Math.cos(a) * h.at, vx: Math.sin(a) * h.v, vy: 0.5, vz: Math.cos(a) * h.v, size: 0.3, sy: 0.2, sx: 0.18, life: 0.22, drag: 0.6, color: 0xf6efd2, rot: { x: 0, y: a, z: 0 }, spin: [0, 0, 0] }); } }
      }
      if (!on) { if (h.mesh) { this.group.remove(h.mesh); h.mesh.geometry.dispose(); } this.haz.splice(this.haz.indexOf(h), 1); }
    }
  }
  /** for the bots: what is coming at him: { h, jump } or { h, x, z } = the way out */
  threat(o, g) {
    const p = o.center(_v), x = p.x, z = p.z;
    for (const h of this.haz) {
      if (h.f === o || (o.team !== undefined && h.f.team === o.team) || h.hit?.has(o)) continue;
      if (h.kind === 'trap') { const d = Math.hypot(x - h.x, z - h.z); if (d < h.r + 0.35) return { h, x: d > 0.05 ? (x - h.x) / d : 1, z: d > 0.05 ? (z - h.z) / d : 0 }; continue; }
      const e = h.eta(x, z); if (!h.high && e > 0.02 && e < 0.24) return { h, jump: true };
    }
    for (const f of g.fighters) {
      if (f === o || !f.isMega || f.sig.phase !== 'go' || (o.team !== undefined && f.team === o.team)) continue; const c = mid(f), dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
      if (f.sigKey === 'calabaza' && d < 5.6) { const a = angleDiff(f.yaw, Math.atan2(dx, dz)); if (a > 0.1 && a < 0.95) return { h: Math.floor((f.sig.t + a / 4.1) * 1.4) + f.slot * 100, jump: true }; }
      if (f.sigKey === 'croco' && f.sig.t < 2.1 && d < 4.3) return d < 3.1 ? { h: Math.floor(f.sig.t * 1.6) + f.slot * 100, jump: true } : { h: f, x: dx / d, z: dz / d };
    }
    return null;
  }
  _ground(g, x, y, z) { const h = g.phys.rayDown(x, y + 0.5, z, 2.5, groups(G.SENSOR, G.WORLD)); return h ? y + 0.5 - h.toi : null; }

  step(dt, g) {
    this._hazards(dt, g);
    for (const s of [...this.shots]) if (this._fly(s, dt, g)) { this._free(s); this.shots.splice(this.shots.indexOf(s), 1); }
    for (const c of [...this.clouds]) {
      c.t -= dt;
      for (const o of foes(g, c.f)) { const p = o.center(_v); if (Math.hypot(p.x - c.x, p.z - c.z) < c.r && Math.abs(p.y - c.y - 0.6) < 1.2 && !(o.buffs.shield > 0)) { if (!o.effects.has('spores')) { g.log('spores', { who: o.name, by: c.f.name }); o.lastHitBy = c.f; o.lastHitT = g.time; } if (g.match?.rules?.clayRules) { const w = (c.sneeze ||= new Map()), t = (w.get(o) ?? 0.35) - dt; w.set(o, t > 0 ? t : 0.85); if (t <= 0) { squeeze(g, c.f, o, 85); g.audio.play('pop', { pos: p, vol: 0.7, pitch: 1.5 }); o.anim.squashV += 4; o.anim.faces.push('shock', 0.3, 7); g.vfx.puff(p.x, p.y + 0.4, p.z, { count: 4, color: 0xc9a2f0, size: 0.16, speed: 2.4 }); } } o.effects.add('spores', { dur: 0.7, tags: ['dizzy'], mods: { spores: 1, move: 0.8 } }); } }
      if (c.t <= 0) { this.group.remove(c.mesh); this.clouds.splice(this.clouds.indexOf(c), 1); }
    }
    for (const f of g.fighters) if (f.bubble) this._bubble(f, dt, g);
  }

  _fly(s, dt, g) {
    const f = s.f; s.t += dt;
    if (!f.alive && s.kind !== 'snow' && s.kind !== 'bubble') return true;
    const c = f.center(new THREE.Vector3());
    if (s.kind === 'snow' || s.kind === 'bubble') {
      const snow = s.kind === 'snow'; s.r = (snow ? Math.min(0.72, 0.24 + 0.34 * s.t + 0.1 * s.u) : Math.min(0.62, 0.25 + 1.6 * s.t)) * (s.big || 1);
      s.x += s.vx * dt; s.z += s.vz * dt;
      if (!snow) { s.vx *= Math.exp(-0.5 * dt); s.vz *= Math.exp(-0.5 * dt); s.y += 0.12 * dt; }
      else { const gy = this._ground(g, s.x, s.gy + 0.5, s.z); if (gy === null) { s.fall = (s.fall || 0) + 20 * dt; s.gy -= s.fall * dt; } else { s.gy = gy; s.fall = 0; } s.y = s.gy + s.r * 0.95; }
      for (const o of s.big ? prey(g, f) : foes(g, f)) {
        const r = to(s, o); if (r.d > s.r + 0.36 || Math.abs(r.dy) > 1 || s.hit.has(o)) continue;
        const d = { x: s.vx, z: s.vz }, l = Math.hypot(d.x, d.z) || 1; d.x /= l; d.z /= l; s.hit.add(o);
        if (snow) { land(g, f, o, { dmg: 70 + 150 * Math.min(0.5, s.r), dir: d, push: 5 + 5 * Math.min(0.8, s.r), up: 2.6, ko: s.r > 0.6 ? 0.8 : 0 }); o.effects.remove('burn'); o.effects.add('snow', { dur: 2.4, tags: ['slow', 'cold'], mods: { move: 0.5, noRun: 1 }, adapt: true, src: f, now: g.time }); return this._burst(s, g); }
        if (o.state === 'normal' && !(o.invuln > 0) && !o.bubble && g.time - (o.bubbleT ?? -9) > BUBBLE.gap) {
          if (o.holding) o.dropHeld();
          o.bubble = { t: BUBBLE.dur + 0.5 * s.u, by: f, x: d.x, z: d.z, y: o.center(_v).y + BUBBLE.rise, mash: 0, held: true }; o.action = null; o.lastHitBy = f; o.lastHitT = g.time; o.sig.reset(Math.max(1, o.sig.cd)); g.audio.play('gulp', { pos: s, vol: 1 }); g.log('bubble', { who: o.name, by: f.name }); squeeze(g, f, o, 250); return true;
        }
        return this._burst(s, g);
      }
      if (snow) blow(g, s, s.r + 0.1, (it, r) => { if (s.hit.has(it)) return null; s.hit.add(it); return { x: s.vx * 0.9 + r.x * 2, y: 2.5, z: s.vz * 0.9 + r.z * 2 }; });
      this._draw(s);
      if (s.t > (snow ? 1.7 : 2.4) || s.gy < g.arena.killY) return this._burst(s, g);
      return false;
    }
    // fist, tentacle and bone: out along a line, then home to the hand
    const out = s.kind === 'bone' ? 9.5 : s.kind === 'fist' ? 24 : 21, home = s.kind === 'bone' ? 10.5 : s.kind === 'fist' ? 15 : 11;
    if (!s.back) {
      const k = s.kind === 'bone' ? clamp(1.25 - s.dist / s.max, 0.25, 1) : 1; s.x += s.vx * dt * k; s.z += s.vz * dt * k; s.dist += out * dt * k;
      if (s.dist >= s.max) { s.back = true; if (s.kind === 'bone') s.hit.clear(); }
    } else {
      const dx = c.x - s.x, dz = c.z - s.z, d = Math.hypot(dx, dz); s.backT = (s.backT || 0) + dt;
      if (d < 0.65 || s.backT > 1.5) {
        if (s.kind === 'bone' && !s.big && f.state === 'normal' && d < 0.65) { f.sig.hype(2); f.anim.faces.push('wink', 0.8, 3); g.audio.play('grab', { pos: c, pitch: 1.4 }); g.log('bone_caught', { who: f.name }); }
        if (s.pull) this._letGo(s, g);
        return true;
      }
      if (s.kind === 'bone') { const a = Math.min(1, dt * 7); s.vx += (dx / d * home - s.vx) * a; s.vz += (dz / d * home - s.vz) * a; s.x += s.vx * dt; s.z += s.vz * dt; }
      else { s.x += dx / d * home * dt; s.z += dz / d * home * dt; }
    }
    if (s.pull) {       // reeling someone (or something) in
      const o = s.pull, p = o.body && !o.dead ? (o.center ? o.center(_v) : o.body.translation()) : null, dx = p ? c.x - p.x : 0, dz = p ? c.z - p.z : 0, d = Math.hypot(dx, dz);
      if (!p || (o.alive === false) || o.dead || d < (s.big ? 1.5 : 1.05) || s.backT > 0.8) { this._letGo(s, g); s.pull = null; }
      else { const v = { x: dx / d * home, y: 0.9, z: dz / d * home }; if (o.ragdoll?.active && !o.ragdoll.pinned) { const rv = o.ragdoll.velocity(); o.ragdoll.applyImpulseAll({ x: v.x - rv.x, y: 0, z: v.z - rv.z }); } else { const y = o.body.linvel().y; o.body.setLinvel({ x: v.x, y: Math.max(y, v.y), z: v.z }, true); } if (o.stun !== undefined) o.stun = Math.max(o.stun, 0.12); s.x = p.x; s.z = p.z; s.y = p.y; }
    } else for (const o of s.big ? prey(g, f) : foes(g, f)) {
      const r = to(s, o); if (s.hit.has(o) || r.d > 0.62 || Math.abs(r.dy) > 1.1 || (s.back && s.kind !== 'bone')) continue;
      const l = Math.hypot(s.vx, s.vz) || 1, d = { x: s.vx / l, z: s.vz / l }; s.hit.add(o);
      if (s.kind === 'fist') { land(g, f, o, { dmg: 130 + 60 * s.u, dir: d, push: 9 + 2 * s.u, up: 2.6, ko: s.u > 0.6 ? 0.7 : 0 }); s.back = true; }
      else if (s.kind === 'bone') land(g, f, o, { dmg: 75 + 25 * s.u, dir: d, push: 4.5, up: 2, ko: s.back ? 0.5 : 0 });
      else if (land(g, f, o, { dmg: 45, dir: { x: -d.x, z: -d.z }, push: 1, quiet: true })) { s.back = true; s.pull = o; s.backT = 0; }
      break;
    }
    if (!s.back || s.kind === 'bone') for (const it of g.items.list) {
      if (it.heldBy || !it.body || s.hit.has(it) || s.pull) continue; const p = it.body.translation();
      if (Math.hypot(p.x - s.x, p.z - s.z) > 0.45 + it.radius || Math.abs(p.y - s.y) > 0.9) continue; s.hit.add(it);
      if (s.kind === 'arm') { s.back = true; s.backT = 0; s.pull = it; } else { const m = it.body.mass(), l = Math.hypot(s.vx, s.vz) || 1; it.body.applyImpulse({ x: s.vx / l * 9 * m, y: 3 * m, z: s.vz / l * 9 * m }, true); g.audio.play('crate_hit', { pos: p }); if (s.kind === 'fist') s.back = true; }
      break;
    }
    this._draw(s);
    return false;
  }
  _letGo(s, g) { const o = s.pull; if (o?.takeHit && o.alive) { o.stun = Math.max(o.stun, 0.5); o.anim.faces.push('dizzy', 0.8, 5); if (!(o.ragdoll.active && !o.ragdoll.pinned)) o.body.setLinvel({ x: 0, y: 0.5, z: 0 }, true); g.log('yanked', { who: o.name, by: s.f.name }); } }
  _burst(s, g) { if (s.kind === 'snow') { g.vfx.chunks(s.x, s.y, s.z, 0xeef4fa, 10); g.audio.play('splat', { pos: s, vol: 0.9, pitch: 1.2 }); } else { g.vfx.burst(s.x, s.y, s.z, 0xbfeaff); g.audio.play('balloon_pop', { pos: s, vol: 0.5, pitch: 1.4 }); } return true; }

  /** someone in a bubble: up, and slowly away from whoever blew it. Any hit pops it, so does mashing */
  _bubble(f, dt, g) {
    const b = f.bubble; b.t -= dt;
    if (f.state !== 'normal' || b.t <= 0 || b.mash >= BUBBLE.mash) { this.popBubble(f, g, b.mash >= BUBBLE.mash ? 'mash' : 'time'); return; }
    const c = f.center(_v), v = f.body.linvel(), k = 1 - Math.exp(-8 * dt);
    f.body.setLinvel({ x: v.x + (b.x * BUBBLE.drift - v.x) * k, y: clamp((b.y - c.y) * 5, -2, 3), z: v.z + (b.z * BUBBLE.drift - v.z) * k }, true); f.airT = 1; f.lastHitT = g.time;
  }
  popBubble(f, g, why = 'hit') {
    if (!f.bubble) return; f.bubble = null; f.bubbleT = g.time; const c = f.center(_v);
    g.vfx.burst(c.x, c.y, c.z, 0xbfeaff); g.audio.play('balloon_pop', { pos: c, vol: 0.9 }); g.log('bubble_pop', { who: f.name, why });
  }

  _draw(s) {
    const m = s.mesh, t = s.t; m.position.set(s.x, s.y, s.z);
    if (s.kind === 'snow') { m.scale.setScalar(s.r || 0.24); m.rotation.set(s.vz * t / (s.r || 0.3) * 0.6, 0, -s.vx * t / (s.r || 0.3) * 0.6); }
    else if (s.kind === 'bubble') { const r = s.r || 0.25, w = 0.05 * Math.sin(t * 11); m.scale.set(r * (1 + w), r * (1 - w), r * (1 + w)); }
    else if (s.kind === 'bone') { m.rotation.set(0.35, t * 22, 0); if (s.big) m.scale.setScalar(s.big); }
    if (s.links) {
      const f = s.f, h = f.handPos('R', new THREE.Vector3()), n = s.links.length, a = Math.atan2(s.x - h.x, s.z - h.z);
      if (s.kind === 'fist') { m.rotation.y = a; if (s.big) m.scale.setScalar(s.big); }
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, l = s.links[i], wob = s.kind === 'arm' ? 0.13 * Math.sin(k * 9 - t * 30) * k * (s.back ? 0.4 : 1) : 0;
        l.position.set(h.x + (s.x - h.x) * k + Math.cos(a) * wob, h.y + (s.y - h.y) * k + Math.abs(wob) * 0.5, h.z + (s.z - h.z) * k - Math.sin(a) * wob);
        if (s.kind === 'fist') { l.rotation.set(0, a, 0); if (s.big) l.scale.setScalar(s.big); } else l.scale.setScalar((0.115 - 0.05 * k) * (s.big || 1));
      }
      if (s.kind === 'arm') m.scale.set(0.12, 0.09, 0.12).multiplyScalar(s.big || 1);
    }
  }
  /** what a giant is about to hit, drawn on the ground: the outline is there at once, the inside fills up until it goes */
  _marks(dt, g) {
    const want = []; for (const s of [...this.spots]) { s.t += dt; if (s.t >= s.dur) this.spots.splice(this.spots.indexOf(s), 1); else want.push([s, s.t / s.dur]); }
    for (const f of g.fighters) if (f.isMega && f.sig.phase === 'charge' && f.S.mark) for (const s of f.S.mark(f, g)) want.push([s, Math.min(1, f.sig.t / f.sig.k.min)]);
    for (let i = 0; i < Math.max(want.length, this.marks.length); i++) {
      let m = this.marks[i]; const W = want[i]; if (!W) { m.group.visible = false; continue; }
      if (!m) { const G = new THREE.Group(), mk = (o) => { const q = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xff4d2e, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })); q.renderOrder = 3; G.add(q); return q; }; m = { group: G, back: mk(0.2), fill: mk(0.42), rim: mk(0.95), key: '' }; this.group.add(G); this.marks.push(m); }
      const [s, u] = W, arc = s.arc ?? 6.2832, k = `${s.r0.toFixed(1)}|${s.r.toFixed(1)}|${arc.toFixed(2)}`;
      if (m.key !== k) { m.key = k; for (const q of [m.back, m.fill, m.rim]) q.geometry.dispose(); const n = Math.max(6, Math.round(arc * 12)), ring = (a, b, w = arc, t0 = 0) => new THREE.RingGeometry(a, b, Math.max(1, Math.round(n * w / arc)), 1, t0, w); m.back.geometry = ring(s.r0, s.r); m.fill.geometry = ring(s.r0 / s.r, 1); const e = 0.075; m.rim.geometry = ring(s.r - e, s.r); if (arc < 6.2) { const P = []; for (const t of [0, arc]) { const c = Math.cos(t), v = Math.sin(t), ex = -v * e / 2, ey = c * e / 2; P.push(s.r0 * c + ex, s.r0 * v + ey, 0, s.r * c + ex, s.r * v + ey, 0, s.r * c - ex, s.r * v - ey, 0, s.r0 * c + ex, s.r0 * v + ey, 0, s.r * c - ex, s.r * v - ey, 0, s.r0 * c - ex, s.r0 * v - ey, 0); } const side = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)), arcG = m.rim.geometry.toNonIndexed(), a0 = arcG.attributes.position.array, all = new Float32Array(a0.length + P.length); all.set(a0); all.set(side.attributes.position.array, a0.length); m.rim.geometry.dispose(); m.rim.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(all, 3)); } }
      const gy = this._ground(g, s.x, (s.y ?? 0.65) + 0.2, s.z) ?? (s.y ?? 0.65) - 0.65, full = u >= 1, bl = full ? 0.5 + 0.5 * Math.sin(g.time * 30) : 1;
      m.group.visible = true; m.group.position.set(s.x, gy + 0.05, s.z); m.group.rotation.set(-Math.PI / 2, 0, (s.yaw ?? 0) - Math.PI / 2 - arc / 2); const fr = Math.max(0.02, (s.r0 + (s.r - s.r0) * u) / 1); m.fill.scale.set(fr, fr, 1); m.fill.material.opacity = 0.3 + 0.25 * bl; m.rim.material.opacity = 0.7 + 0.3 * bl;
    }
  }
  /** render rate: waves, clouds, bubbles, mounds */
  update(dt, g) {
    this._marks(dt, g); for (const h of this.haz) if (h.line) { h.mesh.visible = true; h.mesh.position.set(h.x + h.dx * h.at, h.y - 0.5, h.z + h.dz * h.at); } else if (h.mesh) { const k = h.at, e = Math.min(1, (h.r - h.at) / (h.r * 0.3)); h.mesh.visible = true; h.mesh.scale.set(k, k, (h.high ? 5 : 3.2) * (0.35 + 0.65 * e)); }
    for (const w of [...this.waves]) { w.t += dt; const k = Math.min(1, w.t / 0.3), e = 1 - (1 - k) * (1 - k); w.mesh.scale.set(w.R * e, w.R * e, w.R * (1 - k * k) + 0.02); if (k >= 1) { this.group.remove(w.mesh); w.mesh.geometry.dispose(); this.waves.splice(this.waves.indexOf(w), 1); } }
    for (const c of this.clouds) {
      const a = Math.min(1, (c.life - c.t) * 5, c.t * 2.2), T = g.time;
      c.mesh.children.forEach((b, i) => { const s = b.userData.s * a * (1 + 0.12 * Math.sin(T * 3 + i * 2)); b.scale.setScalar(Math.max(1e-3, s)); b.position.y = b.userData.y + 0.05 * Math.sin(T * 1.7 + i); });
      if (rnd() < dt * 14) { const q = rnd() * 6.28, r = Math.sqrt(rnd()) * c.r; g.vfx.emit('blob', { x: c.x + Math.cos(q) * r, y: c.y + 0.2, z: c.z + Math.sin(q) * r, vy: 0.9, size: 0.1, life: 1.1, drag: 0.6, color: rnd() < 0.5 ? 0xf3e27a : 0xd9b8f5 }); }
    }
    const keep = (map, on, make, place) => { for (const f of g.fighters) { let m = map.get(f); if (on(f)) { if (!m) map.set(f, (m = make())); place(m, f); } } for (const [f, m] of [...map]) if (!on(f) || !g.fighters.includes(f)) { this.group.remove(m); map.delete(f); } };
    keep(this.bubbles, (f) => f.bubble && f.alive, () => this._mesh(this.geo.ball, this.mat.bubble, false), (m, f) => { const c = f.center(_v), w = 0.05 * Math.sin(g.time * 9) + 0.02 * f.bubble.mash; m.position.set(c.x, c.y + 0.1, c.z); m.scale.set(0.86 * (1 + w), 0.92 * (1 - w), 0.86 * (1 + w)); });
    keep(this.mounds, (f) => f.sunk && f.sigMound, () => this._mesh(this.geo.ball, this.mat.sand), (m, f) => { m.position.set(f.sigMound.x, f.sigFrom.y - 0.66, f.sigMound.z); m.scale.set(0.5, 0.2 + 0.04 * Math.sin(g.time * 40), 0.5); });
  }
}
