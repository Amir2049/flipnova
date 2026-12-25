// CLAY SHAPING, the signature system: soft clay beds set into the arena that players reshape.
//   SLAM (press jump again near the top of a jump): you dive down; landing knocks people near you away, and
//     landing ON a bed packs it into a SPRING that launches anyone who steps on it (you too).
//   BLAST (any bomb going off on a bed): the clay splatters into a wider MUD pool: no running in
//     it, half speed, and bombs that land in it stop dead.
//   Both last a fixed time, blink before they end, then the clay slumps back to SOFT. Slamming
//   mud packs it into a spring; a blast on a spring splatters it. All rules are local to a bed,
//   visible, and caused by a player: no random arena events.
// The bed mesh is a polar grid whose heights morph between per-state profiles (cheap, exact:
// what you see is what the rule uses, a disc of radius r).
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { makeClayMaterial } from '../render/clayMaterial.js';

export const CLAY = {
  spring: { dur: 9, power: 12.5, cooldown: 0.45 },
  mud: { dur: 7, grow: 1.5, move: 0.5 },
  slam: { minAir: 0.15, maxFall: 2.5, dive: 11, cooldown: 0.9, radius: 1.9, push: 5.5, lift: 3.2, stun: 0.35, bounce: 7.5 },
  reshapeAfter: 0.8,      // a bed that just changed ignores the next change for this long
  warn: 1.5,              // blink this long before reverting
};
const COLORS = { soft: 0x8c4f30, spring: 0xff5e14, mud: 0x3b2417 };
const RIM = { soft: 0x5c321d, spring: 0xffd23f, mud: 0x22140c };

/** One bed's rules, no rendering (unit-tested in tests/clay.test.mjs). */
export class BedLogic {
  constructor(def) { this.x = def.pos[0]; this.y = def.pos[1] || 0; this.z = def.pos[2]; this.r0 = def.r; this.state = 'soft'; this.t = 0; this.since = 99; }
  get r() { return this.state === 'mud' ? this.r0 * CLAY.mud.grow : this.r0; }
  inside(x, z, pad = 0) { return Math.hypot(x - this.x, z - this.z) < this.r + pad; }
  set(state, now) {
    if (this.since < CLAY.reshapeAfter && state !== 'soft') return false;
    this.state = state; this.t = state === 'soft' ? 0 : CLAY[state].dur; this.since = 0;
    return true;
  }
  slam() { return this.set('spring'); }
  blast() { return this.set('mud'); }
  step(dt) {
    this.since += dt;
    if (this.state !== 'soft') { this.t -= dt; if (this.t <= 0) { this.state = 'soft'; this.t = 0; this.since = 0; return 'revert'; } }
    return null;
  }
  get warning() { return this.state !== 'soft' && this.t < CLAY.warn; }
}

const RINGS = 9, SEGS = 36;
const COS = Array.from({ length: SEGS }, (_, j) => Math.cos((j / SEGS) * Math.PI * 2)), SIN = Array.from({ length: SEGS }, (_, j) => Math.sin((j / SEGS) * Math.PI * 2));
/** normals from the grid's own neighbours, in place (three's general routine was a quarter of the whole simulation) */
function normals(geo) {
  let N = geo.attributes.normal; if (!N) { N = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.array.length), 3); geo.setAttribute('normal', N); }
  const p = geo.attributes.position.array, n = N.array; n[0] = 0; n[1] = 1; n[2] = 0;
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEGS; j++) {
    const o = (1 + i * SEGS + j) * 3, a = (1 + i * SEGS + (j + 1) % SEGS) * 3, b = (1 + i * SEGS + (j + SEGS - 1) % SEGS) * 3, q = i ? o - SEGS * 3 : 0, r = i < RINGS - 1 ? o + SEGS * 3 : o;
    const ux = p[a] - p[b], uy = p[a + 1] - p[b + 1], uz = p[a + 2] - p[b + 2], vx = p[r] - p[q], vy = p[r + 1] - p[q + 1], vz = p[r + 2] - p[q + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z) || 1; n[o] = x / l; n[o + 1] = y / l; n[o + 2] = z / l;
  }
  N.needsUpdate = true;
}
function profile(state, rn, a, time) {
  switch (state) {
    case 'spring': return 0.2 * (1 - rn * rn) + 0.035 * Math.cos(rn * 15 - time * 6) * (1 - rn) + 0.03;
    case 'mud': return 0.025 + 0.018 * Math.sin(a * 5 + rn * 7) * rn;
    default: return 0.07 * (1 - rn * rn) + 0.012 * Math.sin(a * 3 + rn * 4);
  }
}

export class ClayBeds {
  constructor(layout, scene) {
    this.beds = (layout.clayBeds || []).map((d) => {
      const L = new BedLogic(d);
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((RINGS * SEGS + 1) * 3), idx = [];
      for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEGS; j++) {
        const a = 1 + i * SEGS + j, b = 1 + i * SEGS + (j + 1) % SEGS;
        if (i === 0) idx.push(0, b, a);
        else { const c = a - SEGS, e = b - SEGS; idx.push(c, e, a, e, b, a); }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
      const mat = makeClayMaterial({ color: COLORS.soft });
      const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'clay_bed';
      mesh.position.set(L.x, L.y + (L.y > 0.1 ? 0.035 : 0.005), L.z);
      scene.add(mesh);
      // a rolled clay rim marks a bed (and its current reach) from any camera angle
      const rimMat = makeClayMaterial({ color: RIM.soft });
      const rim = new THREE.Mesh(GEO.torus(1, 0.06, 6, 40), rimMat);
      rim.rotation.x = Math.PI / 2; rim.position.copy(mesh.position); rim.position.y += 0.03; rim.castShadow = false; rim.receiveShadow = true;
      scene.add(rim);
      const h = new Float32Array(RINGS * SEGS + 1);
      return { L, mesh, geo, mat, h, rad: L.r0, col: new THREE.Color(COLORS.soft), rim, rimMat, rimCol: new THREE.Color(RIM.soft) };
    });
    this.scene = scene; this.time = 0;
    this.diving = new Map();   // fighter -> { t } while a slam is in progress
    this.air = new Map(); this.prevJump = new Map(); this.slamCD = new Map(); this.springCD = new Map();
    for (const b of this.beds) this._shape(b, 1);
  }

  at(x, z, y, pad = 0) { return this.beds.find((b) => b.L.inside(x, z, pad) && Math.abs(y - b.L.y) < 0.6) || null; }

  /** a bomb went off at c: every bed under the blast splatters */
  onExplosion(c, game) {
    for (const b of this.beds) if (b.L.inside(c.x, c.z, 0.6) && c.y - b.L.y < 1.2 && b.L.blast()) {
      game.vfx.chunks(b.L.x, b.L.y + 0.2, b.L.z, COLORS.mud, 14);
      game.log('clay', { bed: this.beds.indexOf(b), state: 'mud' });
    }
  }

  step(dt, game) {
    this.time += dt;
    const S = CLAY.slam;
    for (const f of game.fighters) {
      const jump = !!f.input.jump, pj = this.prevJump.get(f) || false; this.prevJump.set(f, jump);
      if (!f.alive || f.heldBy) { this.diving.delete(f); continue; }
      const c = f.center(), feet = c.y - 0.65;
      const air = f.grounded ? 0 : (this.air.get(f) || 0) + dt; this.air.set(f, air);
      this.slamCD.set(f, (this.slamCD.get(f) || 0) - dt);
      // start a slam: jump pressed again while airborne
      // only near the top of a jump (not falling fast): a press meant to re-jump on landing stays a jump
      if (f.wings) { /* JUMP beats his wings (sky.js) */ }
      else if (jump && !pj && f.state === 'normal' && air > 0.1 && !this.diving.has(f) && !f.kick && (f.stun || 0) <= 0 && f.buffs.frozen <= 0 && (game.cards?.airJump(f) || game.kits?.airJump(f))) { /* DOUBLE JUMP (cards.js): the slam comes with the next press */ }
      else if (jump && !pj && f.state === 'normal' && air > S.minAir && !f.kick && f.body.linvel().y > -S.maxFall && !this.diving.has(f) && this.slamCD.get(f) <= 0 && (f.stun || 0) <= 0 && f.buffs.frozen <= 0) {
        const v = f.body.linvel();
        f.body.setLinvel({ x: v.x * 0.6, y: -S.dive, z: v.z * 0.6 }, true);
        this.diving.set(f, { t: 0 }); this.slamCD.set(f, S.cooldown);
        game.audio.play('punch_swing', { pos: c, vol: 0.8, pitch: 0.6 });
        game.log('slam_start', { who: f.name });
      }
      const d = this.diving.get(f);
      if (d) {
        d.t += dt;
        const v = f.body.linvel();
        if (f.state !== 'normal' || d.t > 1.5) this.diving.delete(f);
        else if (d.t > 0.03 && (f.grounded || v.y > -1)) { this.diving.delete(f); this._impact(f, c, feet, game); }
        else if (v.y > -S.dive * 0.8) f.body.setLinvel({ x: v.x, y: -S.dive, z: v.z }, true);   // keep diving through the arc
      }
      // standing on a bed
      const b = this.at(c.x, c.z, feet, -0.1);
      if (!b) continue;
      if (b.L.state === 'spring' && feet < b.L.y + 0.45 && (this.springCD.get(f) || 0) < game.time && !this.diving.has(f)) {
        const v = f.body.linvel();
        if (v.y < 1.5) {
          if (f.state === 'ko' && f.ragdoll?.active && !f.ragdoll.pinned) f.ragdoll.applyImpulseAll({ x: 0, y: CLAY.spring.power * 0.7, z: 0 });
          else f.body.setLinvel({ x: v.x, y: CLAY.spring.power * (f.effects?.mod('spring') ?? 1), z: v.z }, true);
          if (f.state === 'normal') { f.anim?.jumped?.(); f.airT = 1; }
          this.springCD.set(f, game.time + CLAY.spring.cooldown);
          b.kick = 1;
          game.audio.play('bounce_pad', { pos: c, pitch: 1.15 });
          game.log('spring', { who: f.name, bed: this.beds.indexOf(b) });
        }
      } else if (b.L.state === 'mud' && feet < b.L.y + 0.35) {
        f.effects?.add('mud', { dur: 0.15, tags: ['slow', 'mud'], mods: { move: CLAY.mud.move, noRun: 1 }, now: game.time });
      }
    }
    // items: springs pop them up, mud swallows bombs
    for (const it of game.items.list) {
      if (it.dead || it.heldBy) continue;
      const p = it.body.translation(), b = this.at(p.x, p.z, p.y - 0.3);
      if (!b) continue;
      const v = it.body.linvel();
      if (b.L.state === 'spring' && p.y < b.L.y + 0.7 && v.y < 1) it.body.setLinvel({ x: v.x, y: CLAY.spring.power * 0.75, z: v.z }, true);
      else if (b.L.state === 'mud' && it.kind === 'bomb' && p.y < b.L.y + 0.5) {
        const k = Math.max(0, 1 - 8 * dt); it.body.setLinvel({ x: v.x * k, y: Math.min(v.y, 0), z: v.z * k }, true);
      }
    }
    for (const b of this.beds) {
      if (b.L.step(dt) === 'revert') { game.audio.play('crate_hit', { pos: { x: b.L.x, y: b.L.y, z: b.L.z }, vol: 0.4, pitch: 0.6 }); game.log('clay', { bed: this.beds.indexOf(b), state: 'soft' }); }
    }
  }

  _impact(f, c, feet, game) {
    const S = CLAY.slam, E = f.effects;
    const R = S.radius * (E?.mod('slamRadius') ?? 1), push = S.push * (E?.mod('slamPush') ?? 1);   // traits (traits.js)
    const b = this.at(c.x, c.z, feet, 0.15), lift = S.lift * (game.arena.slabs?.S.lift ?? 1);      // (jelly throws higher)
    let hits = 0; const under = []; if (feet < 0.5) game.arena.slabs?.blow({ x: c.x, y: 0, z: c.z }, f.colossus ? 'stomp' : (E?.mod('size') ?? 1) > 1.2 ? 'heavySlam' : 'slam', f);
    for (const o of game.fighters) {
      if (o === f || !o.alive || o.heldBy) continue;
      const p = o.center(), dx = p.x - c.x, dz = p.z - c.z, dist = Math.hypot(dx, dz);
      if (dist > R || Math.abs(p.y - c.y) > 1.2) continue;
      const k = 1 - dist / R, nx = dist > 1e-3 ? dx / dist : 1, nz = dist > 1e-3 ? dz / dist : 0, kn = o.effects?.mod('knock') ?? 1;
      const dv = { x: nx * push * (0.4 + k) * kn, y: lift * kn, z: nz * push * (0.4 + k) * kn };
      if (o.ragdoll?.active && !o.ragdoll.pinned) o.ragdoll.applyImpulseAll(dv);
      else { const v = o.body.linvel(); o.body.setLinvel({ x: v.x + dv.x, y: Math.max(v.y, 0) + dv.y, z: v.z + dv.z }, true); }
      if (o.state === 'normal') o.stun = Math.max(o.stun || 0, S.stun);
      o.lastHitBy = f; o.lastHitT = game.time; game.match?.rules?.onSlam?.(o, f, k);
      hits++; under.push(o);
    }
    for (const it of game.items.list) {
      if (it.dead || it.heldBy) continue;
      const p = it.body.translation();
      if (Math.hypot(p.x - c.x, p.z - c.z) < R) { const v = it.body.linvel(); it.body.setLinvel({ x: v.x, y: v.y + 4, z: v.z }, true); }
    }
    if (E?.flag('slamBounce') && f.state === 'normal') {   // RUBBER: the slam bounces you back up, ready for the next
      // a beat after the landing (the landing itself kills vertical speed on the impact frame)
      game.later(1 / 30, () => { if (f.alive && f.state === 'normal' && !f.heldBy) { const v = f.body.linvel(); f.body.setLinvel({ x: v.x, y: CLAY.slam.bounce, z: v.z }, true); f.anim?.jumped?.(); f.airT = 1; } });
    }
    game.cards?.onSlam?.(f, under);
    const shaped = b ? b.L.slam() : false;
    game.vfx.puff(c.x, feet + 0.1, c.z, { count: 12, color: shaped ? COLORS.spring : 0xe8dcc0, size: 0.32, speed: 4, flat: true });
    game.audio.play('land_heavy', { pos: c, vol: 1, pitch: 0.8 });
    game.camera?.punch?.(0.06);
    if (shaped) { b.kick = 1; game.audio.play('bounce_pad', { pos: c, pitch: 0.6 }); }
    game.log('slam', { who: f.name, hits, bed: b ? this.beds.indexOf(b) : -1, shaped, r: +R.toFixed(2), push: +push.toFixed(2), bounce: !!E?.flag('slamBounce') });
  }

  /** once a drawn frame: only looks, no rule reads any of this. A bed at rest costs nothing */
  update(dt) { for (const b of this.beds) this._shape(b, dt); }

  _shape(b, dt) {
    const L = b.L, moving = L.state === 'spring' || L.warning || b.kick > 0.01 || b.state !== L.state; b.state = L.state;
    b.rest = moving ? 0 : (b.rest ?? 0) + dt; if (b.rest > 1.5) return;       // soft and mud are still once they have settled
    const k = 1 - Math.exp(-dt * 10);
    b.rad += (L.r - b.rad) * k;
    b.kick = (b.kick || 0) * Math.exp(-dt * 6);
    const blink = L.warning && Math.sin(this.time * 18) > 0;
    const target = blink ? COLORS.soft : COLORS[L.state];
    b.col.lerp(_c.set(target), k); b.mat.color.copy(b.col);
    b.rimCol.lerp(_c.set(blink ? RIM.soft : RIM[L.state]), k); b.rimMat.color.copy(b.rimCol);
    const pulse = L.state === 'spring' ? 1 + 0.04 * Math.sin(this.time * 8) : 1;
    b.rim.scale.set(b.rad * pulse, b.rad * pulse, 1);
    const pos = b.geo.attributes.position.array, h = b.h, mud = L.state === 'mud', round = L.state === 'spring';
    const squash = 1 + 0.25 * b.kick * Math.sin(this.time * 30);
    h[0] += (profile(L.state, 0, 0, this.time) * squash - h[0]) * k;
    pos[0] = 0; pos[1] = h[0]; pos[2] = 0;
    for (let i = 0; i < RINGS; i++) {
      const rn = (i + 1) / RINGS, ring = round ? profile('spring', rn, 0, this.time) : 0;      // a spring is the same all the way round
      for (let j = 0; j < SEGS; j++) {
        const a = (j / SEGS) * Math.PI * 2, n = 1 + i * SEGS + j;
        const wob = mud ? 1 + 0.06 * Math.sin(a * 4 + L.x) : 1;
        h[n] += ((round ? ring : profile(L.state, rn, a, this.time)) * squash - h[n]) * k;
        pos[n * 3] = COS[j] * rn * b.rad * wob; pos[n * 3 + 1] = rn === 1 ? 0 : h[n]; pos[n * 3 + 2] = SIN[j] * rn * b.rad * wob;
      }
    }
    b.geo.attributes.position.needsUpdate = true;
    normals(b.geo);
  }

  snapshot() { return this.beds.map((b) => ({ state: b.L.state, t: +b.L.t.toFixed(2), pos: [b.L.x, b.L.y, b.L.z], r: +b.L.r.toFixed(2) })); }
}
const _c = new THREE.Color();
