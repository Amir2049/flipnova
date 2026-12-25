// THE LEDGE: falling is not the end any more. Go over the rim awake and your hands catch it. Then it is a race:
//   you:   JUMP (or push toward the land) to climb, PUNCH or GRAB to pull down whoever is standing over you, stick to shuffle along
//   them:  punch your fingers, or jump on them
// Every catch in one life holds for less time than the one before, and a fighter who is knocked out, frozen or stunned
// catches nothing, so big hits and throws of a sleeping body still finish people. The rules (LEDGE, Grip) are render-free
// (tests/ledge.test.mjs); Ledges puts them in the world: the body is parked and placed by hand, so both engines agree.
import * as THREE from 'three';
import { RAPIER, G, groups } from './world.js';
import { resetTurn } from './spazTurn.js';

export const LEDGE = {
  grips: [3.4, 2.2, 1.3],               // seconds each catch of one life holds
  reachOut: 0.95, stretch: 0.85, reachIn: 0.1, low: -1.45, high: -0.12, minFall: -0.8,   // where the feet must be (m from the rim, m under it) and falling; pushing the stick back toward the land stretches the arms
  maxOut: 7.5,                          // flying outward faster than this: the hands miss
  climb: 0.5, stickClimb: 0.4,          // the pull-up; how long the stick must ask for it
  shuffle: 1.15,                        // m/s along the rim
  punch: 1.5, stompR: 0.75, punchR: 1.2, pie: 1.0,          // grip lost to a punch on the fingers, a ghost's pie; how near they must be
  wind: 0.16, yankR: 1.3, miss: 0.7, pull: 4.6, up: 2.6, ko: 0.8,   // pulling somebody down
  close: 0.9,                           // climbed with less grip than this left (or after a blow on the fingers): a headline
};

/** can these hands catch the rim? out = metres outside it, y = feet height against it */
export const catches = ({ out, y, vy, vOut, n, inward = 0 }) => n < LEDGE.grips.length && out <= LEDGE.reachOut + LEDGE.stretch * Math.min(1, Math.max(0, inward) * 1.4) && out >= -LEDGE.reachIn && y <= LEDGE.high && y >= LEDGE.low && vy <= LEDGE.minFall && vOut <= LEDGE.maxOut;

/** one catch, from the slap of the hands to up or down. step() says what happened: up, slip, pull, climb */
export class Grip {
  constructor(n = 0) { this.max = this.left = LEDGE.grips[Math.min(n, LEDGE.grips.length - 1)]; this.phase = 'hang'; this.t = 0; this.age = 0; this.inT = 0; this.hurt = 0; }
  get u() { return Math.max(0, this.left / this.max); }
  /** a blow on the fingers; true when they let go */
  hit(s) { this.left -= s; this.hurt++; if (this.phase === 'climb') { this.phase = 'hang'; this.t = 0; } return this.left <= 0; }
  /** inp: climb / pull (fresh presses), inward (the stick toward the land, 0..1) */
  step(dt, inp = {}) {
    this.t += dt; this.age += dt;
    if (this.phase === 'climb') return this.t >= LEDGE.climb ? 'up' : null;      // once he is on his way the clock stops: only a hit sends him back
    if ((this.left -= dt) <= 0) return 'slip';
    if (this.phase === 'pull') { if (this.t < LEDGE.wind) return null; this.phase = 'hang'; this.t = 0; return 'pull'; }
    this.inT = inp.inward > 0.6 ? this.inT + dt : 0;
    if (this.age < 0.12) return null;                                            // the slap itself
    if (inp.pull) { this.phase = 'pull'; this.t = 0; return 'wind'; }
    if (inp.climb || this.inT >= LEDGE.stickClimb) { this.phase = 'climb'; this.t = 0; return 'climb'; }
    return null;
  }
}

const _v = new THREE.Vector3(), _u = new THREE.Vector3();
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export class Ledges {
  constructor(game) {
    this.g = game; this.group = new THREE.Group(); this.group.name = 'ledges'; game.scene.add(this.group);
    this.geo = new THREE.RingGeometry(0.17, 0.27, 40, 1, Math.PI / 2, -Math.PI * 2); this.back = new THREE.RingGeometry(0.14, 0.3, 40);
    this.gauges = new Map();
  }
  clear() { for (const f of this.g.fighters) f.grip = null; for (const m of this.gauges.values()) this.group.remove(m); this.gauges.clear(); }

  /** solid ground just inside the rim? (a melted tile, a sheep of a hole or a rock there is nothing to hold) */
  _solid(E) {
    const hit = this.g.phys.world.castRay(new RAPIER.Ray({ x: E.x - E.nx * 0.4, y: 0.9, z: E.z - E.nz * 0.4 }, { x: 0, y: -1, z: 0 }), 2, true, undefined, groups(G.SENSOR, G.WORLD));
    return !!hit && Math.abs(0.9 - (hit.timeOfImpact ?? hit.toi)) < 0.14;
  }

  step(dt, g) {
    if (!g.match) return;
    for (const f of g.fighters) {
      if (f.state === 'ledge') { this._hang(f, dt, g); continue; }
      if (f.state === 'normal') this._try(f, g);
    }
    // whoever stands over them: a punch or a jump on the fingers
    for (const h of g.fighters) {
      if (h.state !== 'ledge') continue; const E = h.edge;
      for (const o of g.fighters) {
        if (o === h || o.state !== 'normal' || (h.team !== undefined && h.team === o.team)) continue;
        const p = o.body.translation(), dx = E.x - p.x, dz = E.z - p.z, d = Math.hypot(dx, dz);
        if (o.punchSteps > 0 && o.punchMs > 0.088 && d < LEDGE.punchR && !o.punchHit.has(h) && (d < 0.35 || (dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) / d > 0.35)) { o.punchHit.add(h); this._fingers(h, o, LEDGE.punch, 'fingers', g); }
        else if (o.grounded && o._ledgeAir < -2.2 && d < LEDGE.stompR) this._fingers(h, o, 99, 'stomp', g);
        if (h.state !== 'ledge') break;
      }
    }
    for (const f of g.fighters) f._ledgeAir = f.grounded ? 0 : Math.min(f._ledgeAir ?? 0, f.state === 'normal' ? f.body.linvel().y : 0);
  }

  _try(f, g) {
    if (f.grounded || f.enemy || f.stun > 0 || f.heldBy || f.bubble || f.sunk || f.buffs.frozen > 0 || f.gripN >= LEDGE.grips.length || f.wings || g.match.rules?.noLedge) return;
    const t = f.body.translation(), y = t.y - f.footY; if (y > LEDGE.high || y < LEDGE.low) return;
    const v = f.body.linvel(); if (v.y > LEDGE.minFall) return;
    const E = g.arena.shape.edgePoint(t.x, t.z), out = E.d < 0 ? Math.hypot(t.x - E.x, t.z - E.z) : -E.d;
    if (!catches({ out, y, vy: v.y, vOut: v.x * E.nx + v.z * E.nz, n: f.gripN, inward: -(f.input.mx * E.nx + f.input.mz * E.nz) }) || !this._solid(E)) return;
    this.grab(f, E, g);
  }

  grab(f, E, g) {
    if (f.holding) f.dropHeld();
    if (f.sig.phase) { const u = f.sig.u; if (f.sig.phase === 'go') { f.sig.end(); f.S.end?.(f, g, u); } else f.sig.phase = null; }
    f.grip = new Grip(f.gripN++); f.edge = E; f.state = 'ledge'; f.taunt = null; f.action = null; f.punchSteps = 0; f.sway = 0; f.hangX = f.body.translation(); f.hangD = Math.hypot(f.hangX.x - E.x, f.hangX.z - E.z); f.ring.visible = false;
    f.yaw = Math.atan2(-E.nx, -E.nz); f.body.setEnabled(false); f.gripPrev = { ...f.input };
    this._place(f, 0);
    f.anim.faces.push('shock', 0.35, 8); f.anim.squashV += 4;       // stretched by his own weight
    g.audio.play('ledge_grab', { pos: E, vol: 1 }); g.camera.punch(0.03); g.rumble(f, 0.7, 120);
    this._crumbs(E, 6, g);
    g.log('ledge_grab', { who: f.name, n: f.gripN, by: g.time - f.lastHitT < 6 ? f.lastHitBy?.name : undefined }); g.ui?.hang?.(f, true);
  }
  /** clay breaks off the rim under his fingers and falls past him */
  _crumbs(E, n, g) { const r = g.vfx.rng, color = g.arena.world?.earth ?? 0x9a6a42; for (let i = 0; i < n; i++) { const a = r.range(-0.35, 0.35); g.vfx.emit('chunk', { x: E.x + E.nx * 0.12 + E.nz * a, y: 0, z: E.z + E.nz * 0.12 - E.nx * a, vx: E.nx * r.range(0.3, 1.5), vy: r.range(-0.5, 1.6), vz: E.nz * r.range(0.3, 1.5), size: r.range(0.05, 0.12), life: r.range(0.9, 1.4), drag: 0.2, grav: 14, color, grow: 0 }); } }

  /** the feet hang under the rim; the climb lifts him first and carries him over second */
  _place(f, dt) {
    const E = f.edge, q = f.grip, c = q?.phase === 'climb' ? q.t / LEDGE.climb : 0, up = ease(c / 0.62), over = ease((c - 0.42) / 0.58), tired = q ? 1 - q.u : 0;
    const y = -(f.visRig.sh.y + 0.1 + 0.16 * tired) * (1 - up) + 0.14 * Math.sin(Math.PI * Math.min(1, c)), o = 0.33 * (1 - over) - 0.42 * over;
    const swing = 0.05 * Math.sin((q?.age ?? 0) * 4.2) * (1 - up), want = { x: E.x + E.nx * o + E.nz * swing, y: y + f.footY, z: E.z + E.nz * o - E.nx * swing };
    // from where he fell to the hang in a tenth of a second (a long stretch snaps back like rubber a little later), not a jump cut
    const k = f.hangX && q ? 1 - ease(q.age / (0.1 + 0.08 * f.hangD)) : 0; if (k > 0) { want.x += (f.hangX.x - want.x) * k; want.y += (f.hangX.y - want.y) * k; want.z += (f.hangX.z - want.z) * k; }
    resetTurn(f.turn, f.yaw); f.body.setTranslation(want, true);
  }
  /** where his hands are on the rim (world) */
  hands(f) {
    const E = f.edge, q = f.grip, c = Math.cos(f.yaw), s = Math.sin(f.yaw), w = Math.max(0.17, f.visRig.sh.x * 0.95), at = (k) => new THREE.Vector3(E.x - E.nx * 0.07 + c * w * k, 0.05, E.z - E.nz * 0.07 - s * w * k);
    const slip = q.phase === 'hang' && q.u < 0.42 ? Math.sin(q.age * 5.5) : 0, sh = Math.sin(f.sway * 9) * 0.05;          // tired: one hand comes off and has to find the rim again
    if (q.phase === 'climb' && q.t > LEDGE.climb * 0.5) return { free: true };              // the arms have done their pushing
    const L = at(1 + sh), R = at(-1 + sh); L.y += Math.max(0, Math.sin(f.sway * 9)) * 0.06; R.y += Math.max(0, -Math.sin(f.sway * 9)) * 0.06;
    if (q.phase === 'pull') { const k = Math.sin(Math.PI * Math.min(1, q.t / LEDGE.wind)); R.x -= E.nx * 0.55 * k; R.z -= E.nz * 0.55 * k; R.y += 0.3 * k; }
    return { L: slip < -0.75 ? null : L, R: slip > 0.75 ? null : R };
  }

  _hang(f, dt, g) {
    const q = f.grip, E = f.edge, inp = f.input, prev = f.gripPrev, was = q.u, on = g.match.state === 'fight', side = inp.mx * E.nz - inp.mz * E.nx, inward = -(inp.mx * E.nx + inp.mz * E.nz);
    if (f.buffs.frozen > 0) { this.drop(f, g); return; }
    const press = (k) => inp[k] && !prev[k]; f.gripPrev = { ...inp };
    if (q.phase === 'hang' && Math.abs(side) > 0.35 && on) {       // hand over hand along the rim, as long as there is a rim
      const s = Math.sign(side) * LEDGE.shuffle * dt * Math.min(1, Math.abs(side)), N = g.arena.shape.edgePoint(E.x + E.nz * s + E.nx * 0.02, E.z - E.nx * s + E.nz * 0.02);
      if (Math.hypot(N.x - E.x, N.z - E.z) < 0.1 && this._solid(N)) { f.edge = N; f.yaw = Math.atan2(-N.nx, -N.nz); f.sway += Math.abs(s); if (Math.floor(f.sway / 0.35) !== Math.floor((f.sway - Math.abs(s)) / 0.35)) g.audio.play('ledge_slip', { pos: N, vol: 0.5, pitch: 1.3 }); }
    }
    const ev = q.step(dt, { climb: press('jump') || !on, pull: on && (press('punch') || press('grab')), inward });
    for (const m of [0.66, 0.42, 0.2]) if (was > m && q.u <= m && q.phase === 'hang') { g.audio.play('ledge_slip', { pos: E, vol: 0.9 - m * 0.5, pitch: 1.25 - m * 0.4 }); this._crumbs(E, 3, g); f.anim.squashV += 1.6; f.anim.faces.push(m < 0.3 ? 'panic' : 'scared', 1.4, 7); g.rumble(f, 0.35, 60); }
    if (ev === 'wind') { f.anim.faces.push('evil', 0.5, 8); g.audio.play('punch_swing', { pos: E, vol: 0.6, pitch: 1.2 }); }
    else if (ev === 'climb') { f.anim.faces.push('strain', 0.5, 8); g.audio.play('ledge_up', { pos: E, vol: 0.8 }); }
    else if (ev === 'pull') this._pull(f, g);
    else if (ev === 'up') { this._up(f, g); return; }
    else if (ev === 'slip') { this.drop(f, g, 'slip'); return; }
    this._place(f, dt);
  }

  _pull(f, g) {
    const E = f.edge; let best = null, bd = LEDGE.yankR;
    for (const o of g.fighters) {
      if (o === f || o.state !== 'normal' || !o.grounded || o.invuln > 0 || o.sunk || (f.team !== undefined && o.team === f.team)) continue;
      const p = o.body.translation(), d = Math.hypot(p.x - E.x, p.z - E.z); if (d < bd && Math.abs(p.y - o.footY) < 0.5) { bd = d; best = o; }
    }
    if (!best) { f.grip.left -= LEDGE.miss; f.anim.faces.push('confused', 0.5, 8); g.log('ledge_miss', { who: f.name }); return; }
    const p = best.body.translation(), dx = E.x + E.nx * 1.4 - p.x, dz = E.z + E.nz * 1.4 - p.z, l = Math.hypot(dx, dz) || 1, s = LEDGE.pull / Math.sqrt(Math.max(0.8, Math.min(1.3, best.def.mass)));
    best.takeHit(30, { x: dx / l * s, y: LEDGE.up, z: dz / l * s }, f, 'yank', { ko: LEDGE.ko });
    f.stats.yanks = (f.stats.yanks || 0) + 1; f.grip.phase = 'climb'; f.grip.t = -0.12; f.anim.faces.push('laugh', 0.9, 8);
    g.hitStop(0.09); g.camera.shake(0.25); g.camera.kick({ x: E.nx, y: 0, z: E.nz }, 1.2); g.rumble(f, 0.6, 120); g.rumble(best, 0.9, 160);
    g.audio.play('ledge_pull', { pos: E, vol: 1 }); g.vfx.puff(p.x, 0.1, p.z, { count: 8, color: 0xd9c49a, size: 0.22, speed: 2, flat: true });
    g.ui?.toast?.(f, 'COME HERE!', 'combo'); g.log('ledge_yank', { who: f.name, on: best.name });
  }

  _fingers(h, o, s, how, g) {
    const E = h.edge, p = { x: E.x, y: 0.12, z: E.z }, off = h.grip.hit(s);
    h.lastHitBy = o; h.lastHitT = g.time; h.lastHow = how; h.hitFlash = 0.8; h.jolt = { x: E.nz, z: -E.nx, a: 1 }; h.anim.squashV -= 3; h.anim.faces.push('ouch', 0.5, 9);
    h.emo.grudge = 4; h.emo.grudgeOn = o; o.anim.faces.push('evil', 0.7, 3);
    if (how === 'stomp') g.audio.play('stamp', { pos: p, vol: 1, pitch: 1.1 }); else g.audio.play('punch_hit', { pos: p, vol: 1, pitch: 1.15 }); g.vfx.impact(p.x, p.y, p.z, how === 'stomp' ? 320 : 140, { x: 0, y: -1, z: 0 }, h.clayColor('fist')); this._crumbs(E, 5, g);
    g.hitStop(how === 'stomp' ? 0.1 : 0.06); g.camera.shake(how === 'stomp' ? 0.3 : 0.18); g.rumble(h, 0.7, 110); g.rumble(o, 0.3, 60);
    g.log('ledge_' + how, { who: o.name, on: h.name, off }); if (off) this.drop(h, g, how); else g.ui?.toast?.(h, 'OW!', 'dmg');
  }
  /** a ghost's pie in the face costs grip too */
  pie(f, by, g) { f.lastHitBy = by; f.lastHitT = g.time; f.lastHow = 'pie'; f.anim.faces.push('disgust', 0.8, 9); if (f.grip.hit(LEDGE.pie)) this.drop(f, g, 'pie'); }

  _up(f, g) {
    const E = f.edge, close = f.grip.left < LEDGE.close || f.grip.hurt > 0, by = f.stats; f.grip.t = LEDGE.climb; this._place(f, 0);
    this._free(f); f.body.setLinvel({ x: -E.nx * 1.2, y: 0.6, z: -E.nz * 1.2 }, true); f.invuln = 0.35; f.ring.visible = true; f.anim.squashV = -4;
    by.saves = (by.saves || 0) + 1; f.anim.faces.push(close ? 'tired' : 'grin', 1.1, 5);
    g.vfx.puff(E.x - E.nx * 0.4, 0.06, E.z - E.nz * 0.4, { count: 8, color: 0xd9c49a, size: 0.2, speed: 1.6, flat: true });
    g.log('ledge_up', { who: f.name, left: +f.gripLeft.toFixed(2), close });
    if (close && g.match.state === 'fight') { g.audio.play('crowd_cheer', { vol: 0.55 }); g.say?.({ p: 3, key: 'close', text: 'BY THE FINGERNAILS!', sub: '' }, f); }
  }
  /** let go: he falls from where he is, and does not catch the same rim again on the way down */
  drop(f, g, why = '') {
    const E = f.edge; if (!E || !f.grip) return; f.gripN = 99; this._free(f);
    f.body.setLinvel({ x: E.nx * 1.1, y: -0.6, z: E.nz * 1.1 }, true); f.anim.faces.push('panic', 2, 9); f.stun = 0.4;
    g.audio.play('ledge_slip', { pos: E, vol: 1, pitch: 0.8 }); this._crumbs(E, 6, g); g.log('ledge_off', { who: f.name, why });
  }
  _free(f) { f.gripLeft = f.grip?.left ?? 0; f.grip = null; f.hangX = null; f.state = 'normal'; f.body.setEnabled(true); if (f.odeI !== undefined) f._odeStand?.(); f.airT = 1; f.prevVy = 0; f.stun = 0; f.action = null; this.g.ui?.hang?.(f, false); }

  /** the gauge grows out of him: a ring over his head that runs out, green to red, shaking at the end */
  update(dt, g) {
    for (const [f, m] of this.gauges) if (f.state !== 'ledge' || !g.fighters.includes(f)) { this.group.remove(m); this.gauges.delete(f); }
    for (const f of g.fighters) {
      if (f.state !== 'ledge' || !f.grip) continue;
      let m = this.gauges.get(f);
      if (!m) {
        m = new THREE.Group(); const mk = (geo, color, o) => { const x = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, side: THREE.DoubleSide, toneMapped: false })); x.renderOrder = o; m.add(x); return x; };
        mk(this.back, 0x3a2418, 20); m.userData.bar = mk(this.geo.clone(), 0x7ee07a, 21); this.group.add(m); this.gauges.set(f, m);
      }
      const q = f.grip, u = q.phase === 'climb' ? 1 : q.u, bar = m.userData.bar, pop = Math.min(1, q.age * 7), s = pop * (1 + 0.35 * Math.sin(Math.PI * pop)) * (q.phase === 'climb' ? Math.max(0.01, 1 - q.t * 4) : 1), low = u < 0.35 && q.phase !== 'climb';
      bar.geometry.setDrawRange(0, 6 * Math.max(1, Math.ceil(40 * u))); bar.material.color.setHSL(0.31 * Math.min(1, u * 1.15), 1, 0.36 + 0.06 * (1 - u));
      // over his head as the camera sees it, and never smaller than a twentieth of the picture
      const cam = g.stage.camera; f.headPos(_v); const big = Math.max(1, Math.min(2.2, _v.distanceTo(cam.position) * Math.tan(cam.fov * Math.PI / 360) * 0.055 / 0.3));
      _v.addScaledVector(_u.set(0, 1, 0).applyQuaternion(cam.quaternion), 0.6 + 0.35 * big); m.position.set(_v.x + (low ? 0.03 * Math.sin(q.age * 60) : 0), _v.y, _v.z);
      m.quaternion.copy(g.stage.camera.quaternion); m.scale.setScalar(Math.max(0.01, big * s * (low ? 1.15 + 0.1 * Math.sin(q.age * 18) : 1)));
    }
  }
}
