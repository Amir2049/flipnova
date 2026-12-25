// CLIMB THE COLOSSUS: a giant is not a bigger punchbag, he is a place. GRAB near him and you are on his back.
//   you:  you scramble up by yourself. PUNCH where you are knocks one lump off him; from the top of his head it is two,
//         and it spoils whatever he was winding up. JUMP leaps off. Your arms get tired, faster when you punch
//   him:  GRAB reaches for whoever is on him (or stands in front of him): a moment to see it coming, then he has you over
//         his head, and then you fly. Landing from a jump shakes everybody loose a little
// So: punch now for one, or climb on for two and be the one he reaches for. The rules (CLIMB, Ride, Reach) are render-free
// (tests/climb.test.mjs). Climbs puts them in the world the way ledge.js does: the body is parked and placed by hand, from
// the simulation's own numbers only (never from a drawn bone), so both engines and both players online agree.
import { voiceOf } from './voice.js';
import * as THREE from 'three';
import { angleDiff } from '../core/rng.js';
import { resetTurn } from './spazTurn.js';

export const CLIMB = {
  riders: 3, near: 0.62, high: 2.4, face: 1.7,          // how many fit; m from his skin; how far above him; the way you must look (rad)
  up: 0.95, hold: 4.4, tire: 0.3, again: 1.0,           // s from his legs to the top; s the arms last; what a punch costs; before the next ride
  beat: 0.4, lands: 0.15, dmg: 125,                     // s between punches; when one lands; 125 a lump (colossus.js), twice that at the top
  stomp: 1.5,                                           // grip lost when he lands from a jump
  hop: { up: 6.4, out: 3.4 }, slip: { up: 2.2, out: 2.6 },
};
export const REACH = { wind: 0.36, hold: 0.42, cd: 1.6, miss: 0.9, near: 1.75, arc: 1.1, push: 9.6, up: 4.6, ko: 0.6, dmg: 110 };

/** one ride. step() says what happened: 'top', 'hit', 'hop', 'slip' */
export class Ride {
  constructor(seat = 0) { this.seat = seat; this.u = 0; this.left = CLIMB.hold; this.age = 0; this.hitT = -1; this.hits = 0; this.top = false; }
  get grip() { return Math.max(0, this.left / CLIMB.hold); }
  step(dt, { punch = false, hop = false } = {}) {
    this.age += dt; this.left -= dt; if (this.left <= 0) return 'slip';
    if (this.age < 0.12) return null;                                         // the slap of the hands
    if (hop) return 'hop';
    if (this.hitT >= 0) { const was = this.hitT; this.hitT += dt; if (was < CLIMB.lands && this.hitT >= CLIMB.lands) { this.hits++; return 'hit'; } if (this.hitT >= CLIMB.beat) this.hitT = -1; return null; }
    if (punch) { this.hitT = 0; this.left -= CLIMB.tire; return null; }       // a swinging arm does not climb
    if (this.u < 1) { this.u = Math.min(1, this.u + dt / CLIMB.up); if (this.u >= 1) { this.top = true; return 'top'; } }
    return null;
  }
  /** he landed: true when that was too much */
  shake(s) { this.left -= s; if (!this.top) this.u = Math.max(0, this.u - 0.25); return this.left <= 0; }
}

/** the giant's hand. step() says: 'take' (now it closes), 'throw' */
export class Reach {
  constructor() { this.phase = null; this.t = 0; this.cd = 0; this.who = null; }
  start() { if (this.phase || this.cd > 0) return false; this.phase = 'wind'; this.t = 0; return true; }
  step(dt, again = false) {
    this.cd = Math.max(0, this.cd - dt); if (!this.phase) return null; this.t += dt;
    if (this.phase === 'wind') return this.t >= REACH.wind ? 'take' : null;
    return this.t >= REACH.hold || (again && this.t > 0.14) ? 'throw' : null;
  }
  got(who) { if (who) { this.phase = 'hold'; this.t = 0; this.who = who; } else this.end(REACH.miss); }
  end(cd = REACH.cd) { this.phase = null; this.who = null; this.cd = cd; }
}

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;
const _c = new THREE.Vector3(), _d = new THREE.Vector3();
const SEAT = [Math.PI, Math.PI - 1.15, Math.PI + 1.15];                       // where on his back; at the top: the neck, one shoulder, the other

export class Climbs {
  constructor(game) { this.g = game; }
  clear() { for (const f of this.g.fighters) { f.ride = null; f.reach = null; } }
  static foe(f, G) { return G !== f && G.colossus && G.alive && G.state === 'normal' && (f.team === undefined || G.team !== f.team); }
  riders(G) { return this.g.fighters.filter((f) => f.state === 'ride' && f.ride?.on === G); }

  /** GRAB: is there a giant to get on? */
  tryMount(f) {
    const g = this.g; if (f.colossus || f.enemy || f.stun > 0 || f.holding || (f.climbT ?? -9) > g.time) return false;
    const a = f.center(_c), ax = a.x, ay = a.y, az = a.z;
    for (const G of g.fighters) {
      if (!Climbs.foe(f, G)) continue; const b = G.center(_d), dx = b.x - ax, dz = b.z - az, d = Math.hypot(dx, dz), S = G.effects.mod('size');
      if (d > 0.31 * (S + f.effects.mod('size')) + CLIMB.near || ay - b.y > CLIMB.high || ay - b.y < -1.2) continue;
      if (d > 0.5 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > CLIMB.face) continue;
      const on = this.riders(G); if (on.length >= CLIMB.riders) continue;
      this.mount(f, G, [0, 1, 2].find((k) => !on.some((o) => o.ride.seat === k)), Math.max(0, Math.min(0.75, (ay - b.y) / 1.6))); return true;
    }
    return false;
  }
  mount(f, G, seat = 0, u = 0) {
    const g = this.g; if (f.sig.phase) { const q = f.sig.u; if (f.sig.phase === 'go') { f.sig.end(); f.S.end?.(f, g, q); } else f.sig.phase = null; }
    f.ride = new Ride(seat); f.ride.on = G; f.ride.u = u; f.rideFrom = { ...f.body.translation() }; f.state = 'ride'; f.taunt = null; f.action = null; f.punchSteps = 0; f.grabT = -1; f.fistValid = false; f.gripN = 0; f.ring.visible = false;
    f.body.setEnabled(false); f.ridePrev = { ...f.input }; this._place(f);
    f.stats.rides = (f.stats.rides || 0) + 1; f.anim.faces.push('grit', 0.6, 7); f.anim.squashV += 3; G.anim.faces.push('shock', 0.5, 6);
    g.audio.play('ledge_grab', { pos: f.center(_c), vol: 1, pitch: 1.1 }); g.rumble(f, 0.5, 90); g.log('ride_on', { who: f.name, on: G.name }); g.ui?.hang?.(f, true);
  }

  /** where a body of his size sits on the giant: scrambling up the back, then astride the neck or a shoulder */
  _seat(f) {
    const q = f.ride, G = q.on, S = G.effects.mod('size'), s = f.effects.mod('size'), t = G.body.translation(), R = G.visRig, u = ease(q.u), sh = R.sh.y * S;
    const a = G.yaw + lerp(SEAT[q.seat], q.seat ? (q.seat === 1 ? Math.PI / 2 : -Math.PI / 2) : Math.PI, u), r = lerp(0.3 * S + 0.16 * s, q.seat ? R.sh.x * S * 0.95 : 0.1 * S, u);
    const foot = t.y - f.footY, bob = q.hitT < 0 && q.u < 1 ? 0.05 * Math.sin(q.age * 17) : 0;
    return { x: t.x + Math.sin(a) * r, y: foot + lerp(0.3, sh * (q.seat ? 0.86 : 0.98), u) + bob, z: t.z + Math.cos(a) * r, yaw: G.yaw };
  }
  _place(f) {
    const q = f.ride, w = this._seat(f), k = 1 - ease(q.age / 0.14), F = f.rideFrom; w.y += f.footY;
    if (k > 0 && F) { w.x += (F.x - w.x) * k; w.y += (F.y - w.y) * k; w.z += (F.z - w.z) * k; }
    f.yaw = w.yaw; resetTurn(f.turn, f.yaw); f.body.setTranslation({ x: w.x, y: w.y, z: w.z }, true);
  }

  step(dt, g) {
    if (!g.match) return; const on = g.match.state === 'fight';
    for (const f of g.fighters) {
      if (f.state !== 'ride') continue; const q = f.ride, G = q?.on;
      if (q?.fist) { if (!G.alive || !G.colossus || !G.reach?.who) this.off(f, 'slip'); continue; }      // in his hand: _reach places him
      if (!G || !G.alive || !G.colossus || G.state !== 'normal' || !on) { this.off(f, G?.alive ? 'fell' : 'jump'); continue; }
      if (f.buffs.frozen > 0) { this.off(f, 'slip'); continue; }
      if (G.body.translation().y - G.footY < -0.8) { this.off(f, 'jump'); continue; }        // he is going over the rim: nobody rides that down
      const inp = f.input, was = f.ridePrev, press = (k) => inp[k] && !was[k]; f.ridePrev = { ...inp };
      f.punchBuf = press('punch') ? 0.2 : (f.punchBuf ?? 0) - dt; const ev = q.step(dt, { punch: f.punchBuf > 0, hop: press('jump') }); if (q.hitT === 0) { f.punchBuf = 0; g.audio.play('punch_swing', { pos: f.center(_c), vol: 0.5, pitch: 1.15 }); }
      if (ev === 'hop' || ev === 'slip') { this.off(f, ev); continue; }
      if (ev === 'top') { f.anim.faces.push('evil', 1, 6); g.audio.play('pop', { pos: f.center(_c), vol: 0.7, pitch: 1.4 }); g.log('ride_top', { who: f.name }); g.ui?.toast?.(f, 'ON TOP!', 'combo'); }
      else if (ev === 'hit') this._hit(f, G, g);
      if (f.state === 'ride') this._place(f);
    }
    for (const G of g.fighters) this._reach(G, dt, g, on);
  }

  _hit(f, G, g) {
    const top = f.ride.top, c = f.center(_c), at = { x: c.x, y: c.y + 0.1, z: c.z }, d = { x: Math.sin(f.yaw), y: 0.1, z: Math.cos(f.yaw) }; f.stats.rideHits = (f.stats.rideHits || 0) + 1; if (top) f.stats.topHits = (f.stats.topHits || 0) + 1;
    G.takeHit(CLIMB.dmg * (top ? 2 : 1), { x: 0, y: 0, z: 0 }, f, 'ride', { ko: 0, at });
    if (top && G.sig.phase === 'charge') { G.sig.phase = null; G.sig.cd = 2; G.anim.faces.clear(); G.stun = Math.max(G.stun, 0.45); g.ui?.toast?.(f, 'NOT TODAY!', 'combo'); g.audio.play('bell', { pos: at, vol: 0.5, pitch: 1.6 }); g.log('ride_spoil', { who: f.name, on: G.name }); }
    G.hitFlash = 0.7; G.jolt = { x: d.z, z: -d.x, a: top ? 1 : 0.6 }; G.anim.squashV -= top ? 3.5 : 1.5; G.anim.faces.push('ouch', 0.4, 6); f.anim.faces.push(top ? 'laugh' : 'grit', 0.4, 5);
    g.vfx.impact(at.x, at.y - 0.2, at.z, top ? 330 : 150, d, G.clayColor('head')); g.audio.play(top ? 'punch_hit_heavy' : 'punch_hit', { pos: at, vol: 0.95, pitch: top ? 1.1 : 1.2 });
    g.hitStop(top ? 0.075 : 0.045); g.camera.shake(top ? 0.3 : 0.15); g.rumble(G, 0.6, 90); g.rumble(f, 0.3, 50); g.log('ride_hit', { who: f.name, on: G.name, top });
  }

  /** the giant's hand: a reach that shows itself, a fist, a throw */
  _reach(G, dt, g, on) {
    const H = G.reach; if (!H) return;
    if (!G.colossus || !G.alive || G.state !== 'normal' || !on) { if (H.who?.state === 'ride') this.off(H.who, 'slip'); H.who = null; G.reach = null; return; }
    const again = G.input.grab && !H.held; H.held = G.input.grab; const ev = H.step(dt, again);
    if (H.phase === 'wind') { G.action = 'grabReach'; G.actionT = 0.02 + 0.12 * (H.t / REACH.wind); }
    if (ev === 'take') {
      const o = this._pick(G); H.got(o); if (!o) { G.action = 'grabMiss'; G.actionT = 0; g.audio.play('punch_swing', { pos: G.center(_c), vol: 0.7, pitch: 0.6 }); g.log('pluck_miss', { who: G.name }); return; }
      if (o.state !== 'ride') { o.ride = new Ride(0); o.rideFrom = { ...o.body.translation() }; o.state = 'ride'; o.body.setEnabled(false); if (o.holding) o.dropHeld(); }
      o.ride.on = G; o.ride.fist = true; o.ride.age = 0; o.rideFrom = { ...o.body.translation() }; o.sig.phase = null; o.punchSteps = 0; o.taunt = null; o.ring.visible = false; o.anim.faces.push('panic', 1.4, 9); G.anim.faces.push('evil', 0.9, 7);
      g.audio.play('grab', { pos: o.center(_c), vol: 1, pitch: 0.7 }); g.audio.play('hurt_vocal', { who: voiceOf(o), pos: _c, vol: 0.8 }); g.hitStop(0.06); g.camera.punch(0.05); g.rumble(o, 0.9, 200); g.ui?.toast?.(G, 'GOTCHA!', 'combo'); g.log('pluck', { who: G.name, on: o.name }); g.ui?.hang?.(o, false);
    } else if (ev === 'throw') { const o = H.who; H.end(); if (o?.state === 'ride') this._hurl(G, o, g); return; }
    if (H.phase === 'hold' && H.who?.state === 'ride') {
      const o = H.who, t = G.body.translation(), S = G.effects.mod('size'), k = ease(o.ride.age += dt) , y = t.y - o.footY + G.visRig.sh.y * S + 0.62, m = 1 - ease(o.ride.age / 0.16), F = o.rideFrom, w = { x: t.x, y: y + o.footY, z: t.z };
      if (m > 0) { w.x += (F.x - w.x) * m; w.y += (F.y - w.y) * m; w.z += (F.z - w.z) * m; } o.yaw = G.yaw + 0.5 * Math.sin(k * 20); resetTurn(o.turn, o.yaw); o.body.setTranslation(w, true);
    }
  }
  /** riders first (the one on top), then whoever stands in front of him */
  _pick(G) {
    const on = this.riders(G).filter((o) => !o.ride.fist).sort((a, b) => b.ride.u - a.ride.u || a.slot - b.slot)[0]; if (on) return on;
    const c = G.center(_c), cx = c.x, cy = c.y, cz = c.z; let best = null, bd = REACH.near;
    for (const o of this.g.fighters) {
      if (o === G || o.colossus || !o.alive || (o.state !== 'normal' && o.state !== 'ko') || o.heldBy || o.sunk || o.bubble || o.invuln > 0 || (G.team !== undefined && o.team === G.team)) continue;
      if (o.state === 'ko' && o.odeI === undefined) continue;                 // (Rapier: a limp body is a ragdoll, not something to park)
      const p = o.center(_d), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < bd && Math.abs(p.y - cy) < 1.5 && (d < 0.7 || Math.abs(angleDiff(G.yaw, Math.atan2(dx, dz))) < REACH.arc)) { bd = d; best = o; }
    }
    return best;
  }
  _hurl(G, o, g) {
    const i = G.input, l = Math.hypot(i.mx, i.mz), a = l > 0.3 ? Math.atan2(i.mx, i.mz) : G.yaw, d = { x: Math.sin(a), z: Math.cos(a) }, m = 1 / Math.sqrt(Math.max(0.8, Math.min(1.25, o.def.mass)));
    this._free(o); o.invuln = 0; o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.takeHit(REACH.dmg, { x: d.x * REACH.push * m, y: REACH.up, z: d.z * REACH.push * m }, G, 'hurl', { ko: REACH.ko });
    G.action = 'throw'; G.actionT = 0; G.stats.hurls = (G.stats.hurls || 0) + 1; G.anim.faces.push('laugh', 0.8, 6); const c = o.center(_c);
    g.audio.play('throw', { pos: c, vol: 1, pitch: 0.7 }); g.camera.kick({ x: d.x, y: 0, z: d.z }, 1.4); g.camera.shake(0.3); g.vfx.puff(c.x, c.y, c.z, { count: 8, color: 0xe8d3a8, size: 0.25, speed: 2.4 }); g.log('hurl', { who: G.name, on: o.name });
  }

  /** he has landed from a jump (colossus.js) */
  shake(G, s = CLIMB.stomp) { for (const f of this.riders(G)) { if (f.ride.fist) continue; f.anim.squashV += 3; f.anim.faces.push('scared', 0.5, 7); this.g.rumble(f, 0.6, 90); if (f.ride.shake(s)) this.off(f, 'slip'); } }

  /** off him. hop: his own leap, up and away; anything else throws him clear. Over the drop: always toward the land */
  off(f, why = 'slip') {
    if (f.state !== 'ride') return; const g = this.g, q = f.ride, G = q?.on; this._free(f); const p = f.center(_c), i = f.input, l = Math.hypot(i.mx, i.mz), P = why === 'hop' || why === 'jump' ? CLIMB.hop : CLIMB.slip;
    let a = l > 0.3 ? Math.atan2(i.mx, i.mz) : f.yaw + Math.PI; const px = p.x, pz = p.z; if (!g.arena.inside(px + Math.sin(a) * 2, pz + Math.cos(a) * 2, 0.2)) { const h = g.arena.homeFor(px, pz); a = Math.atan2(h[0] - px, h[1] - pz); }
    f.yaw = a; f.faceNow(); f.body.setLinvel({ x: Math.sin(a) * P.out, y: P.up, z: Math.cos(a) * P.out }, true); f.climbT = g.time + (why === 'hop' ? 0.7 : CLIMB.again); f.airT = 1; f.invuln = Math.max(f.invuln, 0.12);
    if (why === 'slip') { f.stun = 0.25; f.anim.faces.push('panic', 0.7, 7); g.audio.play('ledge_slip', { pos: p, vol: 0.8 }); } else { f.anim.squashV = 4; f.anim.faces.push('grin', 0.7, 5); g.audio.play('jump', { pos: p, vol: 0.9 }); }
    g.log('ride_off', { who: f.name, on: G?.name, why, hits: q?.hits ?? 0 });
  }
  _free(f) { f.ride = null; f.rideFrom = null; f.state = 'normal'; f.body.setEnabled(true); if (f.odeI !== undefined) f._odeStand?.(); f.prevVy = 0; f.stun = 0; f.action = null; f.ring.visible = true; f.grabT = -1; this.g.ui?.hang?.(f, false); }
  /** a blow took him off (fighter.takeHit): the blow itself decides where he goes */
  knocked(f) { if (f.state !== 'ride') return; const G = f.ride?.on; if (G?.reach?.who === f) G.reach.end(); this._free(f); f.climbT = this.g.time + CLIMB.again; this.g.log('ride_off', { who: f.name, on: G?.name, why: 'hit', hits: 0 }); }

  /** where his hands go (world): on the giant's back hand over hand; at the top one holds on and the other one works */
  hands(f) {
    const q = f.ride, s = f.effects.mod('size'), t = f.body.translation(), c = Math.cos(f.yaw), n = Math.sin(f.yaw), y0 = t.y - f.footY, sh = f.visRig.sh, at = (x, y, z) => new THREE.Vector3(t.x + (x * c + z * n) * s, y0 + y * s, t.z + (z * c - x * n) * s);
    if (q.fist) { const w = Math.sin(q.age * 26) * 0.2; return { L: at(sh.x * 1.9, sh.y + 0.25 + w, 0.1), R: at(-sh.x * 1.9, sh.y + 0.25 - w, 0.1) }; }
    const climb = q.u < 1 ? Math.sin(q.age * 17) * 0.13 : 0, L = at(sh.x * 0.8, sh.y + 0.16 + climb, 0.34); let R = at(-sh.x * 0.8, sh.y + 0.16 - climb, 0.34);
    if (q.hitT >= 0) { const k = q.hitT / CLIMB.lands, up = k < 0.6 ? ease(k / 0.6) : 1 - ease((k - 0.6) / 0.4), back = q.hitT > CLIMB.lands ? ease((q.hitT - CLIMB.lands) / (CLIMB.beat - CLIMB.lands)) : 0; R = at(-sh.x * 0.5, sh.y - 0.1 + 0.75 * Math.max(0, up) + 0.25 * back, 0.42 - 0.1 * up); }
    return { L, R };
  }
}
