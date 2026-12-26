// The game-side `env` the mode rules (modes.js, modesObjective.js, modesCoop.js) talk to: flags, the puck, the
// football, eggs, targets, painted regions and goals, and the pool of co-op bots. Everything here is clay-lit
// procedural geometry (no image assets); every piece is removed when the round ends (clear()).
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { Balloons, Gems } from './partyFx.js';
import { RAPIER, GROUPS, G, groups } from './world.js';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { applyPowerup } from './powerups.js';
import { Fighter } from './fighter.js';
import { Bot } from './ai.js';
import { CHARACTERS } from './assets.js';
import { partOf } from './mix.js';
import { botLevel } from './options.js';
import { BEAST_OF } from './tricks.js';

const MAX_ENEMIES = 8;       // ODE holds 16 spazzes: 4 players + 8 bots leaves room to spare
const clay = (color, kind) => makeClayMaterial({ color, scale: 6, boil: false, ...(kind ? { kind } : {}) });
const V = (p) => new THREE.Vector3(p.x, p.y ?? 0, p.z);

/** a static ground ring (region marker) */
function ringMesh(r, color, opacity = 0.75) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.05, r - 0.14), r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  const fill = new THREE.Mesh(new THREE.CircleGeometry(Math.max(0.05, r - 0.14), 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacity * 0.18, depthWrite: false }));
  ring.rotation.x = fill.rotation.x = -Math.PI / 2;
  g.add(ring, fill); g.position.y = 0.03;
  g.userData.mats = [ring.material, fill.material];
  return g;
}

/** the clay flag of flag.py: a pole and a pennant on a little base */
function flagMesh(color) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(GEO.cylinder(0.045, 0.055, 1.9, 10), clay(0x8a6a4a));
  pole.position.y = 0.95; pole.castShadow = true;
  const pen = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 0.06), clay(color));
  pen.position.set(0.36, 1.62, 0); pen.castShadow = true;
  const knob = new THREE.Mesh(GEO.sphere(0.08, 12, 8), clay(0xffd27a, 'gloss'));
  knob.position.y = 1.93;
  const foot = new THREE.Mesh(GEO.cylinder(0.2, 0.24, 0.1, 16), clay(0x7a5a3a));
  foot.position.y = 0.05;
  g.add(pole, pen, knob, foot);
  g.userData.pen = pen;
  return g;
}

const TILES = { crack: null, lava: null };        // drawn once, kept for every game
export class ModeWorld {
  constructor(game) { this.g = game; this.meshes = []; this.ents = []; this.marks = new Map(); this.layout = game.arena.layout; this.anims = []; }

  _add(o) { this.g.scene.add(o); this.meshes.push(o); return o; }
  inside(x, z, m = 0) { return this.g.arena.inside(x, z, m); }
  count(kind) { return this.g.items.list.filter((i) => (kind === 'mine' ? i.kind === 'bomb' && i.T?.mine : i.kind === kind)).length; }

  // ------------------------------------------------------------------ COLOSSUS (colossus.js)
  /** the ground under a point, or null over the drop */
  floor(x, y, z, len) { const h = this.g.phys.rayDown(x, y, z, len, groups(G.SENSOR, G.WORLD)); return h ? y - h.toi : null; }
  home(x, z) { return this.g.arena.homeFor(x, z); }
  edge(x, z) { return this.g.arena.edgeDistance(x, z); }
  rim(x, z) { return this.g.arena.shape.edgePoint(x, z); }
  /** the well stands in the middle of the main island, on whatever is there (the ring's canvas, the ground) */
  well() { const L = this.g.arena.lands[0], R = this.layout.ring; return R ? { x: R.pos[0], y: R.pos[1] + R.h, z: R.pos[2] } : { x: L.cx, y: 0, z: L.cz }; }
  /** a blow all round somebody: the roar of a new colossus, his footfall when he lands */
  shock(f, S) {
    const g = this.g, c = f.center(); let hits = 0;
    for (const o of g.fighters) {
      if (o === f || !o.alive || o.heldBy || o.invuln > 0 || (f.team !== undefined && o.team === f.team) || (o.state === 'ride' && o.ride?.on === f)) continue;      /* whoever is on him is shaken instead (climb.js) */
      const p = o.center(), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > S.r || Math.abs(p.y - c.y) > 1.7) continue;
      const k = 1 - d / S.r, nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, q = S.push * (0.45 + 0.55 * k), v = { x: nx * q, y: S.up, z: nz * q }; hits++;
      if (S.dmg) { o.takeHit(S.dmg * (0.55 + 0.45 * k), v, f, S.what); continue; }
      const kn = o.effects.mod('knock'); if (o.parked) continue;
      if (o.ragdoll?.active && !o.ragdoll.pinned) o.ragdoll.applyImpulseAll({ x: v.x * kn, y: v.y * kn, z: v.z * kn }); else { const w = o.body.linvel(); o.body.setLinvel({ x: w.x + v.x * kn, y: Math.max(w.y, 0) + v.y * kn, z: w.z + v.z * kn }, true); }
      if (o.state === 'normal') o.stun = Math.max(o.stun || 0, 0.3); o.lastHitBy = f; o.lastHitT = g.time;
    }
    for (const it of g.items.list) { if (it.dead || it.heldBy) continue; const p = it.body.translation(), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < S.r) { const v = it.body.linvel(); it.body.setLinvel({ x: v.x + dx / d * S.push * 0.6, y: v.y + 3.5, z: v.z + dz / d * S.push * 0.6 }, true); } }
    this.g.match?.rules?.heads?.kick(c.x, c.z, S.r, S.push * 0.7); if (S.what === 'stomp') this.g.arena.slabs?.blow({ x: c.x, y: 0, z: c.z }, 'stomp', f); this.g.log('shock', { who: f.name, what: S.what, hits }); this.g.colo?.shock(f, S);
  }
  shake(f) { this.g.climbs.shake(f); }
  // the beast (feast.js)
  gravity() { return -this.g.phys.world.gravity.y; }
  eat(f, by = null) { if (!f.alive) return; if (by) { f.lastHitBy = by; f.lastHitT = this.g.time; f.lastHow = 'ate'; } f.eliminate('eaten'); }
  // ---- somebody is the beast (bebeast.js)
  beast() { return BEAST_OF[this.g.arena.mapId]; }
  skill(f) { return this.g.bots.get(f)?.skill ?? 0.6; }
  stars(f) { return this.g.match?.wins.get(f) || 0; }
  /** he is inside the beast: his own body waits outside the world (no knock-out, no noise) */
  hide(f) {
    if (!f.alive) return; f.lastPos = f.center(new THREE.Vector3()); f.ride = null; f.reach = null; f.heldBy?.dropHeld(); if (f.holding) f.dropHeld(); f.ragdoll.deactivate(); f.body.setEnabled(false); f.body.setTranslation({ x: 0, y: -50, z: 0 }, false); f.state = 'dead'; f.grip = null; f.setVisible(false);
  }
  /** nothing stands about here */
  sweep(x, z, r) { for (const it of [...this.g.items.list]) { const p = it.body?.translation(); if (p && Math.hypot(p.x - x, p.z - z) < r) this.g.items.remove(it); } }
  /** he is put down here, whatever he was doing */
  put(f, x, z, yaw) { if (f.heldBy) f.heldBy.dropHeld(); if (f.holding) f.dropHeld(); f.grip = null; f.ride = null; f.spawn(new THREE.Vector3(x, 0.9, z), yaw); f.invuln = 0.6; }
  /** a new turn: the floor is whole again */
  mend() { const F = this.g.arena.slabs?.F; if (F) { F.mend(); F.heal(99); } }
  crack(x, z, by, hard) { this.g.arena.slabs?.blow({ x, y: 0, z }, hard ? 'stomp' : 'slam', by); }
  /** a blow of his: a push (set: exactly that), stars, fire */
  zap(o, v, { stun = 0, dmg = 0, burn = 0, by = null, set = false } = {}) {
    if (o.heldBy) o.heldBy.dropHeld(); if (o.holding) o.dropHeld(); if (o.state === 'ledge' && o.grip) this.g.ledges.drop(o, this.g, 'zap');
    if (v && o.ragdoll?.active && !o.ragdoll.pinned) o.ragdoll.applyImpulseAll(v); else if (v) { const w = o.body.linvel(); o.body.setLinvel(set ? v : { x: w.x * 0.3 + v.x, y: Math.max(0, w.y) + v.y, z: w.z * 0.3 + v.z }, true); }
    if (dmg) o.takeHit(dmg, { x: 0, y: 0, z: 0 }, by, 'beast'); if (stun && o.state === 'normal') o.stun = Math.max(o.stun || 0, stun); if (burn) o.effects.add('burn', { dur: burn, tags: ['fire'], mods: { burn: 1 } }); o.anim?.faces?.push?.('panic', 0.9, 8); if (by) { o.lastHitBy = by; o.lastHitT = this.g.time; }
  }
  /** the light takes him: up, and along to p */
  lift(o, p, s, dt) {
    const c = o.center(), dx = p.x - c.x, dz = p.z - c.z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (o.ragdoll?.active && !o.ragdoll.pinned) { o.ragdoll.applyImpulseAll({ x: dx / d * 9 * dt, y: (this.gravity() + (1.4 - c.y) * 6) * dt, z: dz / d * 9 * dt }); return; }
    const v = o.body.linvel(), u = Math.min(1, 9 * dt), ix = o.input.mx * 1.5, iz = o.input.mz * 1.5; o.body.setLinvel({ x: v.x + (dx / d * s + ix - v.x) * u, y: v.y + this.gravity() * dt + ((1.5 - c.y) * 4 - v.y) * u, z: v.z + (dz / d * s + iz - v.z) * u }, true); o.anim?.faces?.push?.('panic', 0.3, 8);
  }
  /** there is a head lying here: walk round it */
  part(o, x, z, r, dt) { const c = o.center(), dx = c.x - x, dz = c.z - z, d = Math.sqrt(dx * dx + dz * dz); if (d >= r || d < 1e-3 || c.y > 2 || o.state !== 'normal') return; const k = Math.min(60 * dt, 1) * 5 * (1 - d / r) + 0.4, v = o.body.linvel(); o.body.setLinvel({ x: v.x + dx / d * k, y: v.y, z: v.z + dz / d * k }, true); }
  /** his jaws take somebody off the rim */
  nip(f) { if (f.state === 'ledge' && f.grip) this.g.ledges.drop(f, this.g, 'nip'); }
  /** the breath he draws: as if the ground slid toward him at s m/s, so running away is slow and standing still is fatal */
  suck(p, o, s, dt) {
    const c = o.center(), dx = p.x - c.x, dz = p.z - c.z, d = Math.sqrt(dx * dx + dz * dz); if (d < 0.1) return; const x = dx / d, z = dz / d;
    if (o.ragdoll?.active && !o.ragdoll.pinned) { const k = s * 5 * dt; o.ragdoll.applyImpulseAll({ x: x * k, y: 0, z: z * k }); return; }
    if (o.odeI === undefined && o.grounded && o.input.mx * o.input.mx + o.input.mz * o.input.mz < 0.04) { const q = o.body.translation(); o.body.setTranslation({ x: q.x + x * s * dt, y: q.y, z: q.z + z * s * dt }, true); return; }      // the reserve engine's walker stops dead when nobody pushes the stick: carry him
    const v = o.body.linvel(), along = v.x * x + v.z * z, I = o.stun > 0 ? 0 : (o.input.mx * x + o.input.mz * z) * 4.6, k = Math.min(s + I - along, 45 * dt); if (k > 0) o.body.setLinvel({ x: v.x + x * k, y: v.y, z: v.z + z * k }, true);
  }
  /** a spring forward, on top of what he is doing */
  lunge(f, x, z) { const v = f.body.linvel(); f.body.setLinvel({ x: v.x * 0.4 + x, y: Math.max(v.y, 1.2), z: v.z * 0.4 + z }, true); }
  fling(f, v) { f.body.setLinvel(v, true); f.anim?.faces?.push?.('panic', 0.8, 8); }
  /** crates do not stop a giant */
  smash(f) { const g = this.g, c = f.center(), R = 0.31 * f.effects.mod('size') + 0.12; for (const it of [...g.items.list]) if ((it.kind === 'crate' || it.kind === 'barrel') && !it.dead && !it.heldBy) { const p = it.body.translation(); if (Math.hypot(p.x - c.x, p.z - c.z) < R + it.radius && Math.abs(p.y - c.y) < 1.2) { g.items.shatter(it); g.camera.shake(0.2); } } }
  /** big bodies take up room: everyone's physics body is the same size, so the rest of him is pushed apart here */
  crowd(dt) {
    const F = this.g.fighters;
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j]; if (!a.alive || !b.alive || a.heldBy || b.heldBy || a.state !== 'normal' || b.state !== 'normal') continue;
      const sa = a.effects.mod('size'), sb = b.effects.mod('size'), r = 0.31 * (sa + sb); if (sa + sb < 2.2) continue;
      const p = a.center(), px = p.x, pz = p.z, py = p.y, q = b.center(), dx = q.x - px, dz = q.z - pz, d = Math.hypot(dx, dz); if (d >= r || Math.abs(q.y - py) > 1.1) continue;
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, s = (r - d) * 90 * dt, wa = sb / (sa + sb), wb = sa / (sa + sb), v = a.body.linvel(), w = b.body.linvel();
      a.body.setLinvel({ x: v.x - nx * s * wa, y: v.y, z: v.z - nz * s * wa }, true); b.body.setLinvel({ x: w.x + nx * s * wb, y: w.y, z: w.z + nz * s * wb }, true);
    }
  }
  /** a colossus comes down: away from whoever did it */
  fall(f, by) { const c = f.center(), b = by?.alive ? by.center() : null, dx = b ? c.x - b.x : 0, dz = b ? c.z - b.z : 1, d = Math.hypot(dx, dz) || 1; if (f.state !== 'dead') f.knockout({ x: dx / d * 2.2, y: 3.2, z: dz / d * 2.2 }, 1.4); }

  // ------------------------------------------------------------------ the Giant Road (road.js): what a boss does to the island
  mobs() { return this.g.fighters.filter((f) => f.enemy && f.alive); }
  mob(cls, p) { const f = this.enemy(cls, p); if (!f) return null; f.hp = cls.hp; f.stompAir = 0; f.effects.add('clay', { dur: 1e9, tags: ['clay'], mods: { size: cls.size, knock: 1.7, power: 0.55, move: 1.05, reach: 0.8 } }); f._szV = 4; this.g.vfx.puff(p.x, 0.4, p.z, { count: 10, color: 0xd9c49a, size: 0.3, speed: 2.4 }); return f; }
  prick(by, f) { const a = f.center(), x = a.x, z = a.z, b = by.center(), dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || 1; by.takeHit(70, { x: dx / d * 5.5, y: 2.6, z: dz / d * 5.5 }, f, 'prick'); by.anim.faces.push('ouch', 1, 6); this.g.vfx.chunks(b.x - dx / d * 0.4, b.y, b.z - dz / d * 0.4, 0xf6efd2, 6); }
  _under(x, z) { return this.floor(x, 2.5, z, 5) ?? 0; }
  spores(f, x, z) { const g = this.g, y = this._under(x, z), m = g.match; g.sigs.trapMark(x, z, 1.5, 0.95, y + 0.65); g.later(0.95, () => { if (g.match === m && m.state === 'fight' && f.alive) { g.sigs.cloud(g, f, x, y, z, 1.5, 3.2); g.audio.play('pop', { pos: { x, y, z }, vol: 0.8, pitch: 0.55 }); } }); }
  spines(f) { const g = this.g, c = f.center(); g.sigs.ripple(g, f, { x: c.x, y: c.y, z: c.z, v: 6.4, r: 7.2, dmg: 58, push: 5, up: 3.2, spines: partOf(f.charKey, 'b') === 'cacto', color: partOf(f.charKey, 'b') === 'cacto' ? 0x7fc04a : 0x8d5ad0 }); f.anim.squashV += 5; g.audio.play('punch_swing', { pos: c, vol: 1, pitch: 0.7 }); g.camera.shake(0.2); }
  /** a wave across the whole island: from the left (side 1) or from the right */
  tide(f, side) { const g = this.g, B = g.arena.lands.reduce((e, L) => [Math.min(e[0], L.cx - L.a), Math.max(e[1], L.cx + L.a), Math.min(e[2], L.cz - L.b), Math.max(e[3], L.cz + L.b)], [1e9, -1e9, 1e9, -1e9]); g.sigs.tide(g, f, { x: side > 0 ? B[0] - 1 : B[1] + 1, z: (B[2] + B[3]) / 2, y: 0.65, dx: side, dz: 0, v: 7, max: B[1] - B[0] + 2, len: B[3] - B[2] + 1, dmg: 64, push: 6.5, up: 3.6 }); g.audio.play('splat', { vol: 1, pitch: 0.5 }); g.camera.shake(0.25); }
  bomb(x, z) { const g = this.g; if (!this.inside(x, z, 0.7)) { const h = this.home(x, z); x = h[0]; z = h[1]; } g.sigs.trapMark(x, z, 1.1, 1.15, this._under(x, z) + 0.65); g.items.spawnBomb(null, 'normal', { pos: [x, 11, z], vel: [0, -4, 0] }); }
  /** the whirlpool: a pull toward him, stronger than a walk and weaker than a run */
  pull(f, o, s, dt) { const c = f.center(), x = c.x, z = c.z, p = o.center(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 1.2 || d > 8.5 || o.parked) return; const v = o.body.linvel(), k = s * dt; o.body.setLinvel({ x: v.x + dx / d * k, y: v.y, z: v.z + dz / d * k }, true); }

  // ------------------------------------------------------------------ static pieces
  region(p, r, color, style) { const m = ringMesh(r, color, style === 'faint' ? 0.45 : 0.8); m.position.x = p.x; m.position.z = p.z; return { mesh: this._add(m), setColor: (c) => m.userData.mats.forEach((x) => x.color.setHex(c)), setRadius: (R) => m.scale.set(R / r, 1, R / r) }; }
  goal(R, color) {
    // a clay goal frame: two posts and a crossbar on the near edge of the rectangle, the rest painted on the ground
    const g = new THREE.Group(), w = R.x[1] - R.x[0], d = R.z[1] - R.z[0];
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.03;
    const edge = new THREE.Mesh(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d)), new THREE.LineBasicMaterial({ color }));
    edge.rotation.x = -Math.PI / 2; edge.position.y = 0.04;
    g.add(fill, edge);
    const front = Math.abs(R.x[0]) < Math.abs(R.x[1]) ? R.x[0] : R.x[1], cx = (R.x[0] + R.x[1]) / 2;
    for (const z of [R.z[0], R.z[1]]) { const post = new THREE.Mesh(GEO.cylinder(0.09, 0.1, 1.4, 10), clay(color)); post.position.set(front - cx, 0.7, z - (R.z[0] + R.z[1]) / 2); post.castShadow = true; g.add(post); }
    const bar = new THREE.Mesh(GEO.cylinder(0.08, 0.08, d, 10), clay(color)); bar.rotation.x = Math.PI / 2; bar.position.set(front - cx, 1.4, 0); bar.castShadow = true; g.add(bar);
    g.position.set(cx, 0, (R.z[0] + R.z[1]) / 2);
    return this._add(g);
  }
  target(p, T) {
    const g = new THREE.Group();
    [[T.r3, 0xe84a3a], [T.r2, 0xf4ecd8], [T.r1, 0xe84a3a]].forEach(([r, c], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), clay(c)); m.rotation.x = -Math.PI / 2; m.position.y = 0.03 + i * 0.012; m.receiveShadow = true; g.add(m); });
    g.position.set(p.x, 0, p.z); g.scale.setScalar(0.01);
    this._add(g);
    const ent = { mesh: g, remove: () => { this.g.vfx.burst(p.x, 0.3, p.z, 0xe84a3a); this.g.scene.remove(g); } };
    this.ents.push(ent);
    return ent;
  }
  egg(p) {
    const cols = [0xff8fb8, 0x8fd0ff, 0xffe27a, 0x9be38f, 0xc9a0ff];
    const g = new THREE.Group();
    const m = new THREE.Mesh(GEO.sphere(0.2, 16, 12), clay(cols[Math.floor(this.g.rng.next() * cols.length)], 'gloss'));
    m.scale.set(1, 1.3, 1); m.position.y = 0.26; m.castShadow = true; g.add(m);
    const band = new THREE.Mesh(GEO.torus(0.2, 0.03, 6, 20), clay(0xffffff)); band.rotation.x = Math.PI / 2; band.position.y = 0.26; g.add(band);
    g.position.set(p.x, 0, p.z); g.scale.setScalar(0.01);
    this._add(g);
    const ent = { mesh: g, dead: false, lost: false, pos: () => ({ x: p.x, y: 0, z: p.z }), remove: () => { ent.dead = true; this.g.scene.remove(g); this.g.vfx.burst(p.x, 0.3, p.z, m.material.color.getHex()); } };
    this.ents.push(ent);
    return ent;
  }

  /** Paint the Clay: 1 m squares pressed into the ground, one instance per square, coloured as they are claimed */
  paintGrid(cell = 1) {
    const g = this.g, N = 2400, geo = new THREE.BoxGeometry(cell * 0.92, 0.04, cell * 0.92);
    const im = new THREE.InstancedMesh(geo, clay(0xffffff), N); im.count = 0; im.receiveShadow = true;
    this._add(im);
    const idx = new Map(), m4 = new THREE.Matrix4(), col = new THREE.Color();
    return {
      paint: (x, z, hex) => {
        let i = idx.get(x + ',' + z);
        if (i === undefined) { if (im.count >= N) return; i = im.count++; idx.set(x + ',' + z, i); im.setMatrixAt(i, m4.makeTranslation(x, 0.03, z)); im.instanceMatrix.needsUpdate = true; }
        im.setColorAt(i, col.setHex(hex)); im.instanceColor.needsUpdate = true;
        if (g.rng.next() < 0.15) g.audio.play('land', { pos: { x, y: 0, z }, vol: 0.25, pitch: 1.6 });
      },
    };
  }

  // ------------------------------------------------------------------ flags and balls
  flag({ pos, color, carry = true, canGrab = null }) {
    const g = this.g, home = { x: pos.x, y: pos.y ?? 0, z: pos.z };
    if (!carry) {
      const m = this._add(flagMesh(color)); m.position.set(home.x, home.y, home.z);
      return { pos: () => home, home, heldBy: null, idleT: 0, setColor: (c) => m.userData.pen.material.color.setHex(c), hide: (h) => { m.visible = !h; }, reset() {}, remove: () => g.scene.remove(m) };
    }
    const mesh = flagMesh(color); mesh.children.forEach((c) => { c.position.y -= 0.95; });
    const mk = (p) => {
      const body = g.phys.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, (p.y ?? 0) + 0.96, p.z).lockRotations().setLinearDamping(0.3).setCcdEnabled(true));
      g.phys.world.createCollider(RAPIER.ColliderDesc.cuboid(0.16, 0.95, 0.16).setDensity(4).setFriction(0.8).setCollisionGroups(GROUPS.prop), body);
      return body;
    };
    const it = g.items.spawnCustom('flag', mesh, mk(home), { radius: 0.45, extra: { track: true, idleT: 0, canGrab } });
    const ent = {
      home, item: it,
      get heldBy() { return it.heldBy; },
      get idleT() { return it.idleT; },
      get dead() { return it.dead; },
      pos: () => { const t = it.body.translation(); return { x: t.x, y: t.y - 0.96, z: t.z }; },
      setColor: (c) => mesh.userData.pen.material.color.setHex(c),
      hide() {},
      reset: () => {
        if (it.heldBy) it.heldBy.dropHeld();
        it.body.setTranslation({ x: home.x, y: home.y + 1.4, z: home.z }, true); it.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        it.idleT = 0; g.vfx.puff(home.x, 0.3, home.z, { count: 10, color: 0xf4ecd8, size: 0.3, speed: 2 });
        g.audio.play('powerup_spawn', { pos: home, vol: 0.5 });
      },
      remove: () => g.items.remove(it),
    };
    it.onLost = () => ent.reset();     // flag.py: a flag that falls off the world comes home
    this.ents.push(ent);
    return ent;
  }
  ball(kind, pos) {
    const g = this.g, home = { x: pos.x, y: 0, z: pos.z }, puck = kind === 'puck';
    let mesh;
    if (puck) { mesh = new THREE.Mesh(GEO.cylinder(0.42, 0.42, 0.26, 28), clay(0x2a2622)); }
    else { mesh = new THREE.Mesh(GEO.sphere(0.34, 20, 14), clay(0x9a5a30)); mesh.scale.set(1, 0.72, 0.72); const lace = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.05), clay(0xf4ecd8)); lace.position.y = 0.24; mesh.add(lace); }
    mesh.castShadow = true;
    const wrap = new THREE.Group(); wrap.add(mesh);
    const y0 = puck ? 0.2 : 0.4;
    const desc = RAPIER.RigidBodyDesc.dynamic().setTranslation(home.x, 2.5, home.z).setCcdEnabled(true).setLinearDamping(puck ? 0.25 : 0.4).setAngularDamping(0.8);
    if (puck) desc.enabledRotations(false, true, false);       // a puck slides flat
    const body = g.phys.world.createRigidBody(desc);
    g.phys.world.createCollider((puck ? RAPIER.ColliderDesc.cylinder(0.13, 0.42).setFriction(0.05).setDensity(6) : RAPIER.ColliderDesc.ball(0.32).setFriction(0.6).setDensity(3).setRestitution(0.35)).setCollisionGroups(GROUPS.prop), body);
    const it = g.items.spawnCustom(kind, wrap, body, { radius: puck ? 0.45 : 0.38, grabbable: !puck, extra: { track: true, idleT: 0 } });
    const ent = {
      home, item: it, lost: false,
      get heldBy() { return it.heldBy; },
      get idleT() { return it.idleT; },
      get dead() { return it.dead; },
      pos: () => { const t = it.body.translation(); return { x: t.x, y: t.y - y0, z: t.z }; },
      reset: () => {
        if (it.heldBy) it.heldBy.dropHeld();
        it.body.setTranslation({ x: home.x, y: 2.5, z: home.z }, true); it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); it.idleT = 0; ent.lost = false;
        g.audio.play('powerup_spawn', { pos: home, vol: 0.5 });
      },
      remove: () => g.items.remove(it),
    };
    it.onLost = () => { if (puck) { ent.lost = true; it.body.setTranslation({ x: home.x, y: -40, z: home.z }, false); it.body.setLinvel({ x: 0, y: 0, z: 0 }, false); it.body.setGravityScale?.(0, false); } else ent.reset(); };
    g.audio.play('powerup_spawn', { pos: home, vol: 0.6 });
    this.ents.push(ent);
    return ent;
  }

  // ------------------------------------------------------------------ fighters
  give(f, what) {
    if (what === 'gloves') { applyPowerup(f, 'gloves'); f.buffs.gloves = 1e9; }
    else if (what === 'impact') { f.buffs.type = 'impact'; f.buffs.typeT = 1e9; f.buffs.bombs = 1e9; }
    else applyPowerup(f, what);
  }
  /** the chosen one's light: a warm glow ring that rises over them */
  mark(f, on) {
    const old = this.marks.get(f);
    if (old) { this.g.scene.remove(old); this.marks.delete(f); }
    if (!on) return;
    const m = new THREE.Mesh(GEO.torus(0.55, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    this.g.scene.add(m); this.marks.set(f, m);
    this.g.audio.play('powerup_pickup', { pos: f.center(), vol: 0.9, pitch: 0.8 });
  }
  teleport(f, p) {
    if (!p) return;
    const c = f.center();
    this.g.vfx.puff(c.x, c.y, c.z, { count: 10, color: 0xf4ecd8, size: 0.35, speed: 2 });
    f.spawn(V(p), Math.atan2(-p.x, -p.z));
  }
  /** Hot Clay pops: a real clay bomb at their feet, set off at once */
  blast(f) {   // the clay pops in their hands: full boom and shake, but only the holder is blown out (no crater, no splash on bystanders)
    const g = this.g, c = f.center();
    g.vfx.explosion(c.x, c.y, c.z); g.vfx.burst(c.x, c.y, c.z, 0xff7a2e);
    g.audio.play('explosion', { pos: c, vol: 1 }); g.camera.shake(0.7);
    if (f.alive) f.eliminate('ko');
  }
  /** Meltdown floor: cracked tiles (dark, split) and molten tiles (glowing, sunk) on a cell grid */
  tileGrid(cell = 1) {
    const g = this.g, N = 1600, geo = new THREE.BoxGeometry(cell * 0.96, 0.05, cell * 0.96);
    // cracked clay: a drawn texture (dark scorched clay split by glowing seams), procedural, no images
    let crackMat = null, lavaTex = TILES.lava;
    if (!TILES.crack && typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
      x.fillStyle = '#3a241a'; x.fillRect(0, 0, 128, 128);
      let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < 5; k++) {
        let px = 64, py = 64; const a0 = k / 5 * Math.PI * 2 + r();
        x.beginPath(); x.moveTo(px, py);
        for (let j = 0; j < 6; j++) { const a = a0 + (r() - 0.5) * 0.9; px += Math.cos(a) * 13; py += Math.sin(a) * 13; x.lineTo(px, py); }
        x.strokeStyle = '#ff9a3a'; x.lineWidth = 5; x.shadowColor = '#ff6a1a'; x.shadowBlur = 8; x.stroke();
        x.strokeStyle = '#ffe0a0'; x.lineWidth = 1.6; x.shadowBlur = 0; x.stroke();
      }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      TILES.crack = tex;
      // molten clay: orange pools with a dark cooling crust
      const lv = document.createElement('canvas'); lv.width = lv.height = 128; const y = lv.getContext('2d');
      y.fillStyle = '#c8360a'; y.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 14; k++) { const gx = r() * 128, gy = r() * 128, rr = 10 + r() * 26, gr = y.createRadialGradient(gx, gy, 0, gx, gy, rr);
        gr.addColorStop(0, '#ffd070'); gr.addColorStop(0.5, '#ff8a2a'); gr.addColorStop(1, 'rgba(200,54,10,0)'); y.fillStyle = gr; y.fillRect(0, 0, 128, 128); }
      y.strokeStyle = 'rgba(40,12,6,0.75)'; y.lineWidth = 3;
      for (let k = 0; k < 6; k++) { y.beginPath(); let px = r() * 128, py = r() * 128; y.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (r() - 0.5) * 50; py += (r() - 0.5) * 50; y.lineTo(px, py); } y.stroke(); }
      lavaTex = TILES.lava = new THREE.CanvasTexture(lv); lavaTex.colorSpace = THREE.SRGBColorSpace;
    }
    crackMat = TILES.crack ? new THREE.MeshBasicMaterial({ map: TILES.crack, toneMapped: false }) : clay(0x2a1712);
    const crack = new THREE.InstancedMesh(geo, crackMat, N), lava = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: lavaTex, color: 0xffffff, toneMapped: false }), N);
    crack.count = lava.count = 0; crack.receiveShadow = true; crack.frustumCulled = lava.frustumCulled = false; this._add(crack); this._add(lava);   // instanced bounds start empty: never cull
    const cells = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const rebuild = () => {
      let a = 0, b = 0;
      for (const [k, c] of cells) {
        if (c.state === 1) { q.setFromAxisAngle(p.set(0, 1, 0), c.rot); crack.setMatrixAt(a++, m4.compose(p.set(c.x, 0.03, c.z), q, s.set(1, 1, 1))); }
        else if (c.state === 2) lava.setMatrixAt(b++, m4.makeTranslation(c.x, -0.02, c.z));
      }
      crack.count = a; lava.count = b; crack.instanceMatrix.needsUpdate = true; lava.instanceMatrix.needsUpdate = true;
    };
    return {
      set: (x, z, state) => {
        const k = x + ',' + z, c = cells.get(k) || { x, z, rot: g.rng.next() * 0.3 - 0.15 }; c.state = state; cells.set(k, c); rebuild();
        if (state === 1) { g.vfx.puff(x, 0.1, z, { count: 3, color: 0x6a4a3a, size: 0.16, speed: 0.8, flat: true }); if (g.rng.next() < 0.4) g.audio.play('splat', { pos: p.set(x, 0, z), vol: 0.35, pitch: 0.75 }); }
        if (state === 2) { g.vfx.burst(x, 0.2, z, 0xff8a2a); g.vfx.puff(x, 0.2, z, { count: 4, color: 0x3a2a2a, size: 0.3, speed: 1.6 }); }
      },
      glow: (t) => lava.material.color.setScalar(0.78 + Math.sin(t * 4.1) * 0.08),   // the pools breathe; kept under the glow threshold so they stay orange
    };
  }
  /** Rolling Pin: a giant clay rolling pin with handles; returns a handle to move/roll it */
  rollingPin(len, r) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(GEO.cylinder(r, r, len, 28, 1), clay(0xe0b07a)); body.rotation.z = Math.PI / 2; body.castShadow = true;
    const hg = GEO.cylinder(r * 0.32, r * 0.38, 0.9, 14), hm = clay(0x9a5a32);
    const h1 = new THREE.Mesh(hg, hm), h2 = new THREE.Mesh(hg, hm); h1.rotation.z = h2.rotation.z = Math.PI / 2; h1.position.x = len / 2 + 0.45; h2.position.x = -len / 2 - 0.45;
    const band = new THREE.Mesh(GEO.torus(r * 1.01, 0.04, 8, 28), clay(0xc8843a)); band.rotation.y = Math.PI / 2;
    const roll = new THREE.Group(); roll.add(body, h1, h2, band);
    for (const x of [-len * 0.3, len * 0.3]) { const b2 = band.clone(); b2.position.x = x; roll.add(b2); }
    grp.add(roll); this._add(grp);
    return {
      place: (x, y, z, yaw, spin) => { grp.position.set(x, y, z); grp.rotation.y = yaw; roll.rotation.x = spin; },
      show: (v) => { grp.visible = v; },
      dust: (x, z) => this.g.vfx.puff(x, 0.05, z, { count: 2, color: 0xe8d8c0, size: 0.25, speed: 1.0, flat: true }),
    };
  }
  /** flatten a fighter into a clay pancake, then knock them out */
  flatten(f) {
    f.squashT = 0.9; f.effects?.add('pancake', { dur: 0.9, mods: { move: 0 } });
    const c = f.center(); this.g.vfx.puff(c.x, 0.1, c.z, { count: 12, color: 0xe8d8c0, size: 0.35, speed: 2.2, flat: true });
    this.g.audio.play('land_heavy', { pos: c, vol: 1, pitch: 0.7 }); this.g.camera.shake(0.45);
    this.g.later(0.85, () => { if (f.alive) f.eliminate('ko'); });
  }

  /** Mat Rush: a clay mat that springs out of the floor, with a fuse ring that closes as the stamp nears */
  mat(x, z, r) {
    const g = this.g, grp = new THREE.Group(), base = new THREE.Color(0xf0e2c8);
    const disc = new THREE.Mesh(GEO.cylinder(r, r * 1.06, 0.16, 36), clay(0xf0e2c8)); disc.position.y = 0.08; disc.receiveShadow = disc.castShadow = true;
    const rim = new THREE.Mesh(GEO.torus(r, 0.075, 10, 40), clay(0xc8843a)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.16;
    const fuseMat = new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.9, depthWrite: false });
    const fuse = new THREE.Mesh(new THREE.RingGeometry(r + 0.14, r + 0.28, 48), fuseMat); fuse.rotation.x = -Math.PI / 2; fuse.position.y = 0.03;
    grp.add(disc, rim, fuse); grp.position.set(x, 0, z); grp.scale.setScalar(0.01); this._add(grp);
    g.vfx.puff(x, 0.1, z, { count: 10, color: 0xe8d8c0, size: 0.3, speed: 2, flat: true }); g.audio.play('pop', { pos: grp.position, vol: 0.8, pitch: 0.8 });
    let t = 0, frac = 1, shown = 1, sinkT = -1, owner = null;
    this.anims.push((dt) => {
      t += dt;
      if (sinkT >= 0) { sinkT += dt; const k = Math.max(0, 1 - sinkT / 0.45); grp.scale.set(k, k, k); grp.position.y = -0.25 * (1 - k); if (k <= 0) { this.g.scene.remove(grp); return false; } return true; }
      const s = 1 - Math.exp(-7 * t) * Math.cos(15 * t); grp.scale.set(s, 1 + (1 - s) * 0.6, s);   // spring up with a wobble
      if (Math.abs(frac - shown) > 0.02) { shown = frac; fuse.geometry.dispose(); fuse.geometry = new THREE.RingGeometry(r + 0.14, r + 0.28, 48, 1, Math.PI / 2, Math.max(0.01, frac * Math.PI * 2)); }
      fuseMat.color.setHex(frac < 0.35 ? (Math.sin(t * 30) > 0 ? 0xff4a2a : 0xffd34a) : 0xffd34a);
      disc.material.color.lerp(owner || base, 1 - Math.exp(-10 * dt));
      return true;
    });
    return {
      set: (color, f) => { if (color && owner !== color && !owner?.equals?.(color)) { g.vfx.puff(x, 0.2, z, { count: 8, color: color.getHex(), size: 0.22, speed: 1.6 }); g.audio.play('pop', { pos: grp.position, vol: 0.7, pitch: 1.3 }); } owner = color || null; frac = f; },
      sink: () => { sinkT = 0; },
    };
  }
  /** Mat Rush: a giant clay stamp drops on a fighter caught without a mat */
  stamp(f) {
    const g = this.g, c = f.center(), grp = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.5), clay(0x8a5a3a)); block.castShadow = true;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.42), clay(0xd8443a)); pad.position.y = -0.32;
    const knob = new THREE.Mesh(GEO.cylinder(0.18, 0.24, 0.7, 14), clay(0x6a3a22)); knob.position.y = 0.6;
    const ball = new THREE.Mesh(GEO.sphere(0.3, 16, 12), clay(0x6a3a22)); ball.position.y = 1.05;
    grp.add(block, pad, knob, ball); const x = c.x, z = c.z; grp.position.set(x, 7, z); this._add(grp);
    let t = 0, hit = -1;
    this.anims.push((dt) => {
      t += dt;
      if (hit < 0) {
        const y = Math.max(0.4, 7 - 22 * t * t); grp.position.y = y;
        if (y <= 0.4) { hit = 0; g.audio.play('stamp', { pos: grp.position, vol: 1 }); if (f.alive) this.flatten(f); else g.camera.shake(0.45);
          g.vfx.puff(x, 0.1, z, { count: 16, color: 0xe8d8c0, size: 0.4, speed: 3, flat: true }); grp.scale.set(1.15, 0.8, 1.15); }
        return true;
      }
      hit += dt; grp.scale.lerp(new THREE.Vector3(1, 1, 1), 1 - Math.exp(-12 * dt));
      if (hit > 0.5) grp.position.y = 0.4 + (hit - 0.5) * (hit - 0.5) * 30;
      if (hit > 1.1) { this.g.scene.remove(grp); return false; }
      return true;
    });
  }

  // ------------------------------------------------------------------ Balloon Brawl / Gem Rush visuals (partyFx.js)
  balloons(f, n) { this.bal = this.bal || new Balloons(this.g.scene, this.g.vfx, this.g.audio); this.bal.give(f, n); }
  popBalloon(f) { this.bal?.pop(f); this.g.camera.shake(0.2); }
  gems(list) { this.gm = this.gm || new Gems(this.g.scene, this.g.vfx, this.g.audio); this.gm.draw(list, this.g.time); }
  gemCollect(g, f) { this.gm?.collect(g, f); }
  center() { const L = this.g.arena.lands[0]; return { x: L.cx, y: 0, z: L.cz }; }
  extent() { const L = this.g.arena.lands[0]; return { x0: L.cx - L.a, x1: L.cx + L.a, z0: L.cz - L.b, z1: L.cz + L.b }; }
  kill(f) { if (f.alive) f.eliminate('fall'); }
  respawn(f) { f.respawnT = 0; f.lives = Math.max(1, f.lives); }
  dropBomb(p, type) {
    const g = this.g;
    if (type === 'mine') { const b = g.items.spawnBomb(null, 'land_mine', { pos: [p.x, p.y, p.z], vel: [0, -2, 0] }); return b; }
    return g.items.spawnBomb(null, type, { pos: [p.x, p.y, p.z], vel: [0, -3, 0] });
  }

  // ------------------------------------------------------------------ co-op bots (pooled fighters)
  enemies() { return this.g.fighters.filter((f) => f.enemy && f.alive); }
  enemiesAlive() { return this.enemies().length; }
  enemy(cls, p) {
    const g = this.g;
    let f = g.fighters.find((x) => x.enemy && x.charKey === cls.char && (x.state === 'dead' || x.state === 'out') && !x._pending);
    if (!f) {
      if (g.fighters.filter((x) => x.enemy).length >= MAX_ENEMIES) {
        // reuse a dead bot of another build (its model stays; the class rules still apply)
        f = g.fighters.find((x) => x.enemy && (x.state === 'dead' || x.state === 'out'));
        if (!f) return null;
      } else {
        const id = g.fighters.length;
        f = new Fighter(g, { id, slot: id, name: cls.name, charKey: cls.char in CHARACTERS ? cls.char : 'titan', color: cls.color, isBot: true });
        f.enemy = true; f.team = 1;
        if (g.setStopMotion) f.anim.stepFps = g.settings.stopMotion;
        g.fighters.push(f);
      }
    }
    f.lives = 1; f.stats = { kos: 0, falls: 0, damage: 0, punches: 0, bombs: 0, throws: 0 };
    f.ring.material.color.setHex(cls.color); f.ring.material.emissive?.setHex(cls.color);
    f.spawn(V(p), Math.atan2(-p.x, -p.z));
    f.oneHit = true; f.botCls = cls; f.pathI = 1;
    if (cls.gloves) this.give(f, 'gloves');
    if (cls.shield) applyPowerup(f, 'shield');
    if (cls.bomb !== 'normal') { f.buffs.type = cls.bomb; f.buffs.typeT = 1e9; }
    if (cls.cursed) applyPowerup(f, 'curse');
    const b = new Bot(f, g, 0.75 * Math.min(1.2, (botLevel(g.settings)?.skill ?? 0.88) / 0.88), g.bots.size);
    Object.assign(b.P, { punchiness: cls.punchiness, throwiness: cls.throwiness, run: cls.run, runDistMin: cls.runDistMin, chargeDistMin: cls.chargeDistMin, chargeDistMax: cls.chargeDistMax,
      chargeSpeedMin: cls.chargeSpeedMin, chargeSpeedMax: cls.chargeSpeedMax, throwDistMin: cls.throwDistMin, throwDistMax: cls.throwDistMax, throwRate: cls.throwRate });
    b.static = cls.static;
    g.bots.set(f, b);
    g.log('bot_spawn', { cls: cls.name, x: +p.x.toFixed(1), z: +p.z.toFixed(1) });
    return f;
  }
  /** a runaround bot that reached the end: gone, no credit to anyone */
  despawn(f) {
    const c = f.center();
    this.g.vfx.poof(c.x, c.y, c.z);
    this.g.audio.play('fall_off', { pos: c, vol: 0.7 });
    f.lastHitBy = null; f.lives = 0;
    if (f.heldBy) f.heldBy.dropHeld();
    if (f.holding) f.dropHeld();
    f.ragdoll.deactivate(); f.body.setEnabled(false); f.body.setTranslation({ x: 0, y: -50, z: 0 }, false);
    f.state = 'dead'; f.setVisible(false);
  }

  // ------------------------------------------------------------------ per frame
  update(dt) {
    const t = this.g.time;
    for (const e of this.ents) if (e.mesh && e.mesh.scale.x < 1) e.mesh.scale.setScalar(Math.min(1, e.mesh.scale.x + dt * 5));   // eggs and targets pop in
    this.bal?.update(dt, t); this.gm?.update(dt);
    this.anims = this.anims.filter((a) => a(dt));
    for (const [f, m] of this.marks) { const c = f.center(); m.position.set(c.x, c.y + 1.45 + Math.sin(t * 4) * 0.06, c.z); m.visible = f.alive; }
  }
  clear() {
    for (const m of this.meshes) this.g.scene.remove(m);
    for (const e of this.ents) if (e.mesh) this.g.scene.remove(e.mesh);
    for (const m of this.marks.values()) this.g.scene.remove(m);
    this.meshes = []; this.ents = []; this.marks.clear(); this.anims = [];
    this.bal?.clear(); this.bal = null; this.gm?.clear(); this.gm = null;
  }
}
