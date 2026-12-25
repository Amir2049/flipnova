// GHOSTS: nobody sits out. Knocked out for the round, you come back as a little clay ghost over the arena and throw
// clay pies at the living: a pie does no damage, it shoves (the way you were flying) and slows for a second, and a
// shove at the edge is a knock-out with your name on it. Four hits and you are back on your feet, once a round.
//   stick: fly · any button: drop a pie (the ring on the ground is where it lands)
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { solid } from '../render/lite.js';
import { makeClayMaterial } from '../render/clayMaterial.js';

export const GHOST = { wait: 0.9, height: 3.1, speed: 6.8, cd: 1.15, need: 4, reach: 0.72, push: 5.2, up: 2.1, carry: 0.3, fall: -4.5, grav: 20, slow: 0.62, slowT: 1.1 };
/** modes where a fighter who is out may win his way back in */
export const RETURNS = new Set(['elimination', 'teambrawl', 'sumo', 'hotclay']);

/** out for the round? then he haunts it (render-free) */
export const isOut = (f, rules) => f.state === 'dead' && !f.enemy && !rules.coop && (f.lives <= 0 || !rules.canRespawn(f));

function bodyGeo() {   // a sheet over a head: a dome, a skirt that flares, a wavy hem
  const g = GEO.sphere(0.34, 28, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), r = Math.hypot(x, z);
    if (y < 0) { const u = -y / 0.34, w = 0.34 * (1 + 0.16 * u), k = r > 1e-4 && u < 0.97 ? w / r : 0.1; x *= k; z *= k; y = -0.5 * u + (u > 0.55 ? 0.07 * Math.sin(a * 6) * (u - 0.55) * 2.2 : 0); }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}

export class Ghosts {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.name = 'ghosts'; scene.add(this.group);
    this.map = new Map(); this.pies = []; this.back = new Set(); this.hits = 0; this.geo = null;
  }
  clear() { for (const G of this.map.values()) { this.group.remove(G.mesh, G.ring); G.f.ghost = null; } for (const p of this.pies) this.group.remove(p.mesh); this.map.clear(); this.pies = []; this.back.clear(); }

  _make(f) {
    this.geo ??= { body: bodyGeo(), eye: GEO.sphere(0.062, 12, 10), arm: GEO.sphere(0.085, 12, 10), pie: GEO.ico(0.17, 2), ring: GEO.torus(0.46, 0.035, 8, 36) };
    this.dark ??= makeClayMaterial({ color: 0x2a2230, kind: 'gloss', boil: false });
    const G = this.geo, m = new THREE.Group(), clay = makeClayMaterial({ color: f.color.clone().lerp(new THREE.Color(0xfffaf0), 0.42).getHex(), scale: 5, boil: false });
    const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; m.add(o); return o; };
    add(G.body, clay, 0, 0, 0); add(G.eye, this.dark, -0.115, 0.06, 0.31, 1, 1.45, 0.6); add(G.eye, this.dark, 0.115, 0.06, 0.31, 1, 1.45, 0.6);
    m.userData.mouth = add(G.eye, this.dark, 0, -0.1, 0.335, 1.1, 0.8, 0.5); m.userData.arms = [add(G.arm, clay, -0.37, -0.1, 0.1, 1, 1.3, 1), add(G.arm, clay, 0.37, -0.1, 0.1, 1, 1.3, 1)];
    const ring = new THREE.Mesh(G.ring, solid({ color: f.color, emissive: f.color, emissiveIntensity: 0.5, roughness: 0.6, transparent: true, opacity: 0.75 })); ring.rotation.x = -Math.PI / 2;
    this.group.add(m, ring); return { mesh: m, ring, clay };
  }

  /** one simulation step; raw(f) = that player's unmasked input */
  step(dt, g, raw) {
    const m = g.match, rules = m.rules; if (g.attract || m.state !== 'fight') { if (m.state === 'intro' && this.map.size) this.clear(); return; }
    const living = g.fighters.filter((f) => f.alive && !f.enemy);
    for (const f of g.fighters) {
      let G = this.map.get(f);
      if (!isOut(f, rules)) { f.outT = 0; if (G) this._drop(f); continue; }
      if (!G) {
        f.outT = (f.outT || 0) + dt; if (f.outT < GHOST.wait || living.length < 2) continue;
        const c = this._clamp(g, f.lastPos?.x || 0, f.lastPos?.z || 0);
        G = { f, ...this._make(f), x: c.x, z: c.z, y: 1, vx: 0, vz: 0, cd: 0.5, hits: 0, t: 0, held: true, sq: 0 }; this.map.set(f, G); f.ghost = G;
        g.vfx.puff(G.x, 1.2, G.z, { count: 10, color: 0xf6f0ff, size: 0.28, speed: 1.6 }); g.audio.play('pop', { pos: G, pitch: 0.6, vol: 0.8 }); g.log('ghost', { who: f.name });
        if (!f.isBot) g.ui?.toastAt?.(G, RETURNS.has(rules.key) ? `FLY · DROP PIES · ${GHOST.need} HITS = BACK IN!` : 'FLY · DROP PIES ON THEM!', 'score');
      }
      const inp = f.isBot ? this._bot(G, g, dt) : raw(f), k = 1 - Math.exp(-dt * 7), l = Math.max(1, Math.hypot(inp.mx || 0, inp.mz || 0));
      G.t += dt; G.cd -= dt;
      G.vx += ((inp.mx || 0) / l * GHOST.speed - G.vx) * k; G.vz += ((inp.mz || 0) / l * GHOST.speed - G.vz) * k;
      const c = this._clamp(g, G.x + G.vx * dt, G.z + G.vz * dt); G.x = c.x; G.z = c.z; G.y += (GHOST.height + 0.12 * Math.sin(G.t * 3) - G.y) * (1 - Math.exp(-dt * 5));
      const press = !!(inp.punch || inp.jump || inp.bomb || inp.grab);
      if (press && !G.held && G.cd <= 0) this._pie(G, g);
      G.held = press && !f.isBot;                              // a person presses once per pie
    }
    for (const p of [...this.pies]) this._fly(p, dt, g, rules);
  }
  _clamp(g, x, z) { const B = g.camera.bounds, c = (v, [a, b]) => Math.min(b - 2, Math.max(a + 2, v)); return { x: c(x, B.x), z: c(z, B.z) }; }
  _drop(f) { const G = this.map.get(f); this.group.remove(G.mesh, G.ring); this.map.delete(f); f.ghost = null; }

  _pie(G, g) {
    G.cd = GHOST.cd * (G.f.isBot ? 2.4 : 1); G.sq = 1;
    const mesh = new THREE.Mesh(this.geo.pie, G.clay); mesh.castShadow = true; this.group.add(mesh);
    this.pies.push({ G, mesh, x: G.x, y: G.y - 0.45, z: G.z, vx: G.vx * GHOST.carry, vy: GHOST.fall, vz: G.vz * GHOST.carry, dx: G.vx, dz: G.vz, t: 0 });
    g.audio.play('throw', { pos: G, vol: 0.6, pitch: 1.3 });
  }
  _fly(p, dt, g, rules) {
    p.t += dt; p.vy -= GHOST.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const f = p.G.f; let hit = null;
    for (const o of g.fighters) {
      if (o === f || !o.alive || o.sunk || o.invuln > 0 || (f.team !== undefined && o.team === f.team)) continue;
      const c = o.center(new THREE.Vector3()), d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < GHOST.reach && p.y < c.y + 0.7 && p.y > c.y - 0.8 && (!hit || d < hit.d)) hit = { o, c, d };
    }
    if (!hit && p.y > 0.12 && p.t < 3) return;                 // still falling
    if (!hit && !g.arena.inside(p.x, p.z, 0) && p.y > g.arena.killY && p.t < 3) return;   // past the edge: all the way down
    this.group.remove(p.mesh); this.pies.splice(this.pies.indexOf(p), 1);
    if (p.y < -0.6) return;
    g.vfx.chunks(p.x, Math.max(0.15, p.y), p.z, p.G.clay.color.getHex(), 5); g.audio.play('splat', { pos: p, vol: hit ? 0.9 : 0.5, pitch: 1.2 });
    for (const it of g.items.list) {                             // it nudges loose things as well: a live bomb, say
      if (it.heldBy || !it.body || (it.T?.mine)) continue; const q = it.body.translation(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d < 1 && Math.abs(q.y - p.y) < 1.2) { const s = it.body.mass() * 4 / Math.max(d, 0.25); it.body.applyImpulse({ x: dx * s, y: it.body.mass() * 2, z: dz * s }, true); }
    }
    if (hit) this._land(p, hit, g, rules);
  }
  _land(p, { o, c }, g, rules) {
    const G = p.G, f = G.f, sp = Math.hypot(p.dx, p.dz); let x = p.dx, z = p.dz, l = sp;
    if (sp < 1.5) { x = c.x - p.x; z = c.z - p.z; l = Math.hypot(x, z) || 1; }     // hovering: it pushes off its own centre
    const m = 1 / Math.sqrt(Math.max(0.7, o.def.mass));
    if (o.state === 'ledge') { o.hitFlash = 0.5; f.stats.ghost = (f.stats.ghost || 0) + 1; G.hits++; this.hits++; g.log('ghost_hit', { who: f.name, on: o.name, n: G.hits }); g.ledges.pie(o, f, g); return this._count(G, g, rules); }     // a pie on the fingers
    o.effects.remove('burn');                                                       // a pie in the face puts you out
    o.takeHit(0, { x: x / l * GHOST.push * m, y: GHOST.up, z: z / l * GHOST.push * m }, f, 'pie', { at: c });
    if (!o.alive) return;
    o.effects.add('pie', { dur: GHOST.slowT, tags: ['slow'], mods: { move: GHOST.slow }, adapt: true, now: g.time }); o.anim.faces.push('disgust', 1, 6); o.hitFlash = 0.5;
    f.stats.ghost = (f.stats.ghost || 0) + 1; G.hits++; this.hits++; g.log('ghost_hit', { who: f.name, on: o.name, n: G.hits });
    this._count(G, g, rules);
  }
  _count(G, g, rules) {
    const f = G.f, can = RETURNS.has(rules.key) && !this.back.has(f) && !g.match.sudden;
    g.ui?.toastAt?.(G, can ? `${G.hits}/${GHOST.need}` : 'SPLAT!', 'score'); g.audio.play('powerup_pickup', { pos: G, vol: 0.5, pitch: 1 + 0.15 * G.hits });
    if (can && G.hits >= GHOST.need) this._return(f, g, rules);
  }
  /** back among the living with one life */
  _return(f, g, rules) {
    this.back.add(f); f.lives = 1; f.lastHitBy = null;
    let p = g._respawnPoint(f);
    if (rules.radius && rules.c) { const a = g.rng.range(0, 6.283), r = rules.radius * 0.45; p = new THREE.Vector3(rules.c.x + Math.sin(a) * r, 3.5, rules.c.z + Math.cos(a) * r); }   // sumo: inside the ring
    this._drop(f); f.outT = 0; f.spawn(p, Math.atan2(-p.x, -p.z)); f.anim.faces.push('evil', 1.6, 6);
    g.vfx.stars({ x: p.x, y: p.y, z: p.z }, 10); g.audio.play('crowd_cheer', { vol: 1 }); g.log('ghost_back', { who: f.name });
    g.say?.({ p: 8, key: 'back', text: 'BACK FROM THE DEAD!', sub: 'four pies and one life' }, f);
  }

  /** a bot ghost leads its target and prefers someone near an edge, and flies toward the edge as it drops */
  _bot(G, g, dt) {
    G.think = (G.think || 0) - dt; const skill = g.bots.get(G.f)?.skill ?? 0.6;
    if (G.think <= 0 || !G.on?.alive) {
      G.think = 1.6 + g.rng.next(); G.on = null; let bs = -1e9;
      for (const o of g.fighters) { if (o === G.f || !o.alive || o.enemy || (G.f.team !== undefined && o.team === G.f.team)) continue; const c = o.center(new THREE.Vector3()), s = -Math.hypot(c.x - G.x, c.z - G.z) - 1.5 * Math.min(3, g.arena.edgeDistance(c.x, c.z)) + g.rng.range(0, 3); if (s > bs) { bs = s; G.on = o; } }
      G.err = { x: g.rng.range(-1, 1) * (1.5 - skill), z: g.rng.range(-1, 1) * (1.5 - skill) };
    }
    if (!G.on) return { mx: 0, mz: 0 };
    const c = G.on.center(new THREE.Vector3()), v = G.on.body.linvel(), dx = c.x + v.x * 0.35 + G.err.x * 0.5 - G.x, dz = c.z + v.z * 0.35 + G.err.z * 0.5 - G.z, d = Math.hypot(dx, dz);
    const near = d < 0.55 && G.cd <= 0 && G.on.state === 'normal'; if (near) G.think = Math.min(G.think, 0.3);
    return { mx: d > 0.15 ? dx / Math.max(1.2, d) : 0, mz: d > 0.15 ? dz / Math.max(1.2, d) : 0, punch: near };
  }

  update(dt, g) {
    for (const G of this.map.values()) {
      const m = G.mesh, sp = Math.hypot(G.vx, G.vz), grow = Math.min(1, G.t * 4); G.sq = Math.max(0, G.sq - dt * 5);
      m.position.set(G.x, G.y, G.z); if (sp > 0.6) { const want = Math.atan2(G.vx, G.vz + 3); G.yaw = (G.yaw || 0) + (want - (G.yaw || 0)) * Math.min(1, dt * 8); }
      m.rotation.set(sp * 0.05, G.yaw || 0, -G.vx * 0.045); const s = 1.45 * grow; m.scale.set(s * (1 + 0.25 * G.sq), s * (1 - 0.3 * G.sq + 0.04 * Math.sin(G.t * 6)), s * (1 + 0.25 * G.sq));
      m.userData.arms.forEach((a, i) => { a.position.y = -0.1 + 0.07 * Math.sin(G.t * 7 + i * 2.4) - 0.16 * G.sq; }); m.userData.mouth.scale.y = 0.8 + 1.2 * G.sq;
      const y = g.arena.inside(G.x, G.z, 0) ? 0.05 : -50; G.ring.position.set(G.x + G.vx * GHOST.carry * 0.36, y, G.z + G.vz * GHOST.carry * 0.36); G.ring.scale.setScalar(G.cd > 0 ? 0.55 : 1 + 0.06 * Math.sin(G.t * 9));
    }
    for (const p of this.pies) { p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.set(p.t * 7, p.t * 5, 0); p.mesh.scale.set(1.1, 0.85, 1.1); }
  }
}
