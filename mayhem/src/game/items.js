// Dynamic items: crates, barrels, clay bombs, powerup boxes + explosions.
// Bomb numbers follow Ballistica (fuse 3 s, linear falloff, upward-biased blast, chain reactions),
// scaled up a touch for a smaller, busier arena.
import * as THREE from 'three';
import { RAPIER, GROUPS } from './world.js';
import { clamp } from '../core/rng.js';
import { BOMB_TYPES, POWERUP_LABEL, POWERUP_COLOR, applyPowerup } from './powerups.js';
import { PROP } from './odeSpaz.js';
import { addCrater, makeClayMaterial } from '../render/clayMaterial.js';
import { MASS } from './clayDamage.js';

export const BOMB = { fuse: 3.0, radius: 2.7, dv: 15.5, up: 6.5, dmg: 720, chain: 0.12 };
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
// ?ode=1: crates and barrels are Ballistica prop bodies in ODE. Their mass is the TNT crate's
// (prop_node.cc: crate box 0.7 m, density 0.7 x 5 -> 1.2 kg) at our mesh's 0.84 m size.
const ODE_PROP_MASS = 1.2;

/**
 * A crate/barrel body in ODE, with the Rapier body calls the game makes on items. A kinematic
 * Rapier copy follows it so Rapier-side things (bombs, powerup boxes) still bump into it; that
 * contact is one-way (DEPARTURE: the ODE prop does not feel Rapier bombs).
 */
class OdePropBody {
  constructor(game, k, kin) {
    this.ode = game.ode; this.k = k; this.kin = kin; this.st = {}; this.m = this.ode.propMass(k);
    this.handle = kin.handle;
    this.refresh();
  }
  refresh() {
    this.ode.readProp(this.k, this.st);
    const p = this.st.p, q = this.st.q;
    this.kin.setNextKinematicTranslation({ x: p[0], y: p[1], z: p[2] });
    this.kin.setNextKinematicRotation({ w: q[0], x: q[1], y: q[2], z: q[3] });
  }
  translation() { const p = this.st.p; return { x: p[0], y: p[1], z: p[2] }; }
  rotation() { const q = this.st.q; return { w: q[0], x: q[1], y: q[2], z: q[3] }; }
  linvel() { const v = this.st.v; return { x: v[0], y: v[1], z: v[2] }; }
  angvel() { const v = this.st.av; return { x: v[0], y: v[1], z: v[2] }; }
  mass() { return this.m; }
  setLinvel(v) { this.ode.propSetVel(this.k, v.x, v.y, v.z); this.st.v = [v.x, v.y, v.z]; }
  setAngvel(v) { this.ode.propSetAVel(this.k, v.x, v.y, v.z); this.st.av = [v.x, v.y, v.z]; }
  applyImpulse(j) { const v = this.st.v, m = this.m; this.setLinvel({ x: v[0] + j.x / m, y: v[1] + j.y / m, z: v[2] + j.z / m }); }
  setTranslation(p) { this.ode.propSetPos(this.k, p.x, p.y, p.z); this.st.p = [p.x, p.y, p.z]; }
  numColliders() { return this.kin.numColliders(); }
  collider(i) { return this.kin.collider(i); }
}

class Item {
  constructor(items, kind, mesh, body, { radius = 0.4, offsetY = 0, grabbable = true } = {}) {
    this.items = items; this.kind = kind; this.mesh = mesh; this.body = body; this.radius = radius;
    this.offsetY = offsetY; this.grabbable = grabbable; this.heldBy = null; this.thrownBy = null; this.dead = false;
    this.prevV = new THREE.Vector3();
  }
  setHeld(h) {
    for (let i = 0; i < this.body.numColliders(); i++) this.body.collider(i).setCollisionGroups(h ? GROUPS.held : (this.kind === 'bomb' ? GROUPS.bomb : GROUPS.prop));
  }
  sync() {
    const t = this.body.translation(), r = this.body.rotation();
    this.mesh.position.set(t.x, t.y, t.z);
    this.mesh.quaternion.set(r.x, r.y, r.z, r.w);
  }
}

export class Items {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.respawns = [];
  }

  _body(pos, rot = 0, desc) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    return this.game.phys.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1], pos[2])
      .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setCcdEnabled(true).setAngularDamping(0.4).setLinearDamping(0.08));
  }
  _wrap(protoName, offsetY) {
    const g = new THREE.Group();
    const m = this.game.assets.prop(protoName);
    m.position.y = offsetY;
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.add(m);
    this.game.scene.add(g);
    return g;
  }

  _odeProp(kind, pos, rot, home) {
    const g = this.game, crate = kind === 'crate';
    const vol = crate ? 0.84 ** 3 : Math.PI * 0.4 * 0.4 * 0.9;
    const k = crate ? g.ode.addProp(PROP.BOX, 0.84, 0.84, 0.84, ODE_PROP_MASS / (5 * vol), pos[0], pos[1], pos[2], rot)
      : g.ode.addProp(PROP.BARREL, 0.4, 0.9, 0, ODE_PROP_MASS / (5 * vol), pos[0], pos[1], pos[2], rot);
    const kin = g.phys.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos[0], pos[1], pos[2]));
    g.phys.world.createCollider((crate ? RAPIER.ColliderDesc.cuboid(0.42, 0.42, 0.42) : RAPIER.ColliderDesc.cylinder(0.45, 0.4)).setCollisionGroups(GROUPS.prop), kin);
    const it = new Item(this, kind, this._wrap(kind, crate ? -0.42 : -0.5), new OdePropBody(g, k, kin), { radius: crate ? 0.5 : 0.48 });
    it.odeK = k;
    it.home = home || { pos: [...pos], rot };
    it.hp = 1;
    g.phys.handles.set(kin.collider(0).handle, { kind: 'item', item: it });
    this.list.push(it);
    return it;
  }
  /** after each ODE step batch: read the prop bodies, move their kinematic Rapier copies */
  odeSync() { for (const it of this.list) if (it.odeK !== undefined && !it.dead) it.body.refresh(); }

  spawnCrate(pos, rot = 0, home = null) {
    if (this.game.ode) return this._odeProp('crate', pos, rot, home);
    const body = this._body(pos, rot);
    this.game.phys.own(this.game.phys.world.createCollider(RAPIER.ColliderDesc.cuboid(0.42, 0.42, 0.42).setDensity(30).setFriction(0.7).setCollisionGroups(GROUPS.prop), body), null);
    const it = new Item(this, 'crate', this._wrap('crate', -0.42), body, { radius: 0.5 });
    it.home = home || { pos: [...pos], rot };
    it.hp = 1;
    this.game.phys.handles.set(body.collider(0).handle, { kind: 'item', item: it });
    this.list.push(it);
    return it;
  }
  spawnBarrel(pos, rot = 0, home = null) {
    if (this.game.ode) return this._odeProp('barrel', pos, rot, home);
    const body = this._body(pos, rot);
    this.game.phys.own(this.game.phys.world.createCollider(RAPIER.ColliderDesc.cylinder(0.45, 0.4).setDensity(34).setFriction(0.6).setRestitution(0.1).setCollisionGroups(GROUPS.prop), body), null);
    const it = new Item(this, 'barrel', this._wrap('barrel', -0.5), body, { radius: 0.48 });
    it.home = home || { pos: [...pos], rot };
    it.hp = 1;
    this.game.phys.handles.set(body.collider(0).handle, { kind: 'item', item: it });
    this.list.push(it);
    return it;
  }

  spawnBomb(owner, type = 'normal') {
    const T = BOMB_TYPES[type] || BOMB_TYPES.normal;
    const t = owner.body.translation();
    const body = this._body([t.x, t.y + 1.2, t.z]);
    body.setAngularDamping(T.mine ? 3 : 1.2);
    const cd = T.mine ? RAPIER.ColliderDesc.cylinder(0.08, 0.32).setFriction(0.9).setRestitution(0.05)
      : RAPIER.ColliderDesc.ball(0.27).setFriction(type === 'sticky' ? 0.9 : 0.35).setRestitution(type === 'sticky' ? 0.05 : 0.38);
    this.game.phys.world.createCollider(cd.setDensity(T.mine ? 120 : 180).setCollisionGroups(GROUPS.bomb), body);
    const it = new Item(this, 'bomb', this._wrap(T.proto, T.mine ? -0.08 : 0), body, { radius: T.mine ? 0.34 : 0.3 });
    it.owner = owner; it.type = type; it.T = T;
    it.fuse = T.fuse ?? Infinity; it.age = 0; it.freeT = 0; it.armed = false;
    if (!T.mine) owner.bombsOut++;   // mines don't use up a bomb slot (drop_bomb)
    if (T.fuse && !T.impact) {
      // fuse spark: a tiny emissive clay bead at the fuse tip
      const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
      spark.position.set(0.1, 0.44, 0);
      it.mesh.children[0].add(spark);
      it.spark = spark;
      this.game.audio.play('bomb_fuse', { pos: t, vol: 0.4, loopFor: it });
    }
    if (T.impact || T.mine) {
      // armed light: a bead that blinks once armed (the original swaps to a "lit" texture)
      const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(T.mine ? 0.06 : 0.07, 1), new THREE.MeshBasicMaterial({ color: 0xff3b2a }));
      lamp.position.set(0, T.mine ? 0.2 : 0.27, 0); lamp.visible = false;
      it.mesh.children[0].add(lamp); it.lamp = lamp;
    }
    this.list.push(it);
    return it;
  }

  /** a lump of clay knocked off a wrestler (m = clay amount); anyone who touches it absorbs it */
  spawnLump(pos, vel, m, from) {
    const g = this.game, r = clamp(0.15 * Math.cbrt(m / 0.05), 0.11, 0.3);
    const body = g.phys.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1], pos[2]).setLinvel(vel.x, vel.y, vel.z)
      .setCcdEnabled(true).setAngularDamping(2).setLinearDamping(0.3));
    g.phys.world.createCollider(RAPIER.ColliderDesc.ball(r).setDensity(60).setFriction(1).setRestitution(0.05).setCollisionGroups(GROUPS.prop), body);
    if (!this._lumpGeo) this._lumpGeo = new THREE.IcosahedronGeometry(1, 2);
    const mat = from?._lumpMat || (from && (from._lumpMat = makeClayMaterial({ color: from.color, scale: 6 })));
    const mesh = new THREE.Mesh(this._lumpGeo, mat || makeClayMaterial({ color: 0xcc8866, scale: 6 }));
    mesh.scale.set(r * (1 + Math.random() * 0.3), r * (0.75 + Math.random() * 0.2), r * (1 + Math.random() * 0.3));   // a squashed blob
    mesh.castShadow = true;
    const grp = new THREE.Group(); grp.add(mesh); g.scene.add(grp);
    const it = new Item(this, 'lump', grp, body, { radius: r, grabbable: false });
    it.m = m; it.from = from; it.age = 0; it.life = 16;
    this.list.push(it);
    g.log('lump', { from: from?.name, m: +m.toFixed(3) });
    return it;
  }
  /** absorb: the lump flies into whoever touched it */
  _absorb(f, it) {
    const g = this.game, p = it.body.translation();
    f.addClay(it.m);
    g.vfx.puff(p.x, p.y, p.z, { count: 5, color: 0xd9c49a, size: 0.16, speed: 1.2 });
    g.audio.play('grab', { pos: p, vol: 0.45, pitch: 1.5 });
    g.log('absorb', { who: f.name, from: it.from?.name, m: +it.m.toFixed(3), mass: +f.mass.toFixed(2) });
    this.remove(it);
  }

  spawnPowerup(kind, pos) {
    const body = this._body(pos, Math.random() * 6);
    this.game.phys.world.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 0.3, 0.3).setDensity(20).setFriction(0.8).setCollisionGroups(GROUPS.prop), body);
    const it = new Item(this, 'powerup', this._wrap('pu_' + kind, 0), body, { radius: 0.4, grabbable: false });
    it.pu = kind; it.life = 14; it.landed = false;
    this.list.push(it);
    this.game.audio.play('powerup_spawn', { pos: { x: pos[0], y: 2, z: pos[2] }, vol: 0.6 });
    return it;
  }

  remove(it) {
    if (it.dead) return;
    it.dead = true;
    if (it.heldBy) { const h = it.heldBy; if (h.holding?.ent === it) { if (!h.holding.ode) this.game.phys.world.removeImpulseJoint(h.holding.joint, true); h.holding = null; } }
    if (it.odeK !== undefined) { this.game.ode.removeProp(it.odeK); this.game.phys.removeBody(it.body.kin); }   // removeProp drops it from any hand
    else this.game.phys.removeBody(it.body);
    this.game.scene.remove(it.mesh);
    this.list.splice(this.list.indexOf(it), 1);
    if (it.kind === 'bomb' && it.owner && !it.T?.mine) it.owner.bombsOut = Math.max(0, it.owner.bombsOut - 1);
    this.game.audio.stopLoop(it);
  }

  step(dt) {
    const g = this.game;
    for (const it of [...this.list]) {
      if (it.dead) continue;
      const v = it.body.linvel();
      const nv = _v.set(v.x, v.y, v.z);
      const jolt = nv.distanceTo(it.prevV);
      if (jolt > 4 && !it.heldBy && g.time - (it.soundT || -1) > 0.15) {
        it.soundT = g.time;
        const p = it.body.translation();
        if (it.kind === 'bomb') g.audio.play('bomb_bounce', { pos: p, vol: clamp(jolt / 12, 0.2, 0.9) });
        else if (it.kind !== 'powerup') g.audio.play('crate_hit', { pos: p, vol: clamp(jolt / 14, 0.2, 0.9) });
        else if (!it.landed) { it.landed = true; g.audio.play('land', { pos: p, vol: 0.6 }); g.vfx.puff(p.x, p.y - 0.25, p.z, { count: 6, color: 0xd9c49a, size: 0.2, speed: 1.2, flat: true }); }
        // thrown crates/barrels hurt whoever they hit
        if ((it.kind === 'crate' || it.kind === 'barrel') && jolt > 7) this._impactDamage(it, jolt);
      }
      it.prevV.copy(nv);
      if (it.kind === 'bomb') { this._stepBomb(it, dt, jolt); if (it.dead) continue; }
      if (it.kind === 'lump') {
        it.age += dt; it.life -= dt;
        if (it.life < 3) it.mesh.visible = Math.floor(it.life * 8) % 2 === 0;
        if (it.life <= 0) { this.remove(it); continue; }
        const lv = it.body.linvel();
        if (it.age > 0.6 && Math.abs(lv.y) < 1.5) {   // landed first: no catching it in the air off the punch
          const p = it.body.translation();
          for (const f of g.fighters) {
            if (f.state !== 'normal' || f.mass >= MASS.max) continue;
            if (f === it.from && it.age < 2.5) continue;   // knocked-off clay is up for grabs first: the hitter can steal it
            const c = f.center(_v), reach = 0.55 + 0.3 * Math.pow(f.mass, MASS.sizeExp);
            if (Math.hypot(c.x - p.x, c.z - p.z) < reach && Math.abs(c.y - p.y) < 1.1) { this._absorb(f, it); break; }
          }
          if (it.dead) continue;
        }
      }
      if (it.kind === 'powerup') {
        it.life -= dt;
        if (it.life < 3) it.mesh.visible = Math.floor(it.life * 8) % 2 === 0;
        if (it.life <= 0) { this.remove(it); continue; }
        const p = it.body.translation();
        for (const f of g.fighters) {
          if (f.state !== 'normal') continue;
          const c = f.center(_v);
          if (Math.hypot(c.x - p.x, c.z - p.z) < 0.85 && Math.abs(c.y - p.y) < 1.1) { this._pickup(f, it); break; }
        }
      }
      if (it.dead) continue;
      const p = it.body.translation();
      if (p.y < g.arena.killY - 4) {
        this.remove(it);
        if (it.home) this.respawns.push({ t: 6, home: it.home, kind: it.kind });
      }
    }
    for (const r of [...this.respawns]) {
      r.t -= dt;
      if (r.t <= 0) {
        this.respawns.splice(this.respawns.indexOf(r), 1);
        const p = [r.home.pos[0], 9, r.home.pos[2]];
        if (r.kind === 'crate') this.spawnCrate(p, r.home.rot, r.home); else this.spawnBarrel(p, r.home.rot, r.home);
      }
    }
  }

  // per-type bomb behaviour (bomb.py): fuse, impact arming, land-mine arming, sticky
  _stepBomb(it, dt, jolt) {
    const g = this.game, T = it.T;
    it.age += dt;
    it.freeT = it.heldBy ? 0 : it.freeT + dt;
    const p = it.body.translation();
    // stuck to a fighter: ride along
    if (it.stuckTo) {
      const f = it.stuckTo, c = f.center(_v);
      it.body.setNextKinematicTranslation({ x: c.x + it.stuckOff.x, y: c.y + it.stuckOff.y, z: c.z + it.stuckOff.z });
    }
    if (T.fuse != null) {
      it.fuse -= dt;
      if (it.spark) {
        const k = it.fuse < 1 ? 1 : 0;
        it.mesh.children[0].scale.setScalar(1 + k * 0.12 * Math.max(0, Math.sin(g.time * 30)));
        it.spark.scale.setScalar(0.7 + Math.random() * 0.8);
        if (Math.random() < dt * 40) { const s = it.spark.getWorldPosition(new THREE.Vector3()); g.vfx.spark(s.x, s.y, s.z); }
      }
      if (T.impact && it.fuse < T.warn && it.lamp) it.lamp.visible = Math.floor(g.time * 16) % 2 === 0;
      if (it.fuse <= 0) { this.explode(it); return; }
    }
    if (it.heldBy) return;
    // distance to the fighter's body as a vertical segment (the capsule's spine), not its centre point:
    // a bomb hitting the chest or shins is touching even though it is far from the centre
    const near = (r, skipOwner) => g.fighters.find((f) => {
      if (!f.alive || (skipOwner && f === it.owner)) return false;
      const c = f.center(_v2), dy = Math.max(0, Math.abs(p.y - c.y) - 0.33);
      return Math.hypot(p.x - c.x, dy, p.z - c.z) < r;
    });
    if (T.impact) {
      // arms 0.2 s after it is made; then any solid contact sets it off (not its own thrower)
      if (!it.armed && it.age > 0.2 && it.freeT > 0.05) { it.armed = true; if (it.lamp) it.lamp.visible = true; }
      if (it.armed && it.freeT > 0.08 && (jolt > 3 || near(0.62, true))) { this.explode(it); return; }
    }
    if (T.mine) {
      if (!it.armed && it.freeT > T.armAfter) { it.armed = true; it.armT = 0; g.audio.play('ui_click', { pos: p, vol: 0.5 }); }
      if (it.armed) {
        it.armT += dt;
        if (it.lamp) it.lamp.visible = it.armT < 0.5 ? Math.floor(it.armT * 30) % 2 === 0 : Math.floor(g.time * 2) % 2 === 0;
        const touchItem = this.list.some((o) => o !== it && !o.dead && (o.kind === 'crate' || o.kind === 'barrel' || o.kind === 'bomb') && (() => { const q = o.body.translation(); return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.75; })());
        const stepOn = g.fighters.some((f) => f.alive && (() => { const c = f.center(_v2); return Math.hypot(c.x - p.x, c.z - p.z) < 0.62 && c.y - p.y < 1.4; })());
        if (it.armT > 0.25 && (stepOn || touchItem)) { this.explode(it); return; }
      }
    }
    if (T.sticky && !it.stuckTo && !it.stuckGround && it.freeT > 0.03) {
      // sticks to the first fighter it touches (its owner only after 0.25 s), or to the ground on landing
      const f = near(0.66, it.freeT < 0.25);
      if (f) {
        const c = f.center(_v2);
        it.stuckTo = f; it.stuckOff = new THREE.Vector3(p.x - c.x, p.y - c.y, p.z - c.z).clampLength(0, 0.42);
        it.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
        it.body.collider(0).setSensor(true);
        g.audio.play('bomb_bounce', { pos: p, vol: 0.7 });
        g.vfx.puff(p.x, p.y, p.z, { count: 6, color: 0x6fbf3a, size: 0.16, speed: 1.4 });
      } else if (jolt > 3 && p.y < 0.6) {
        it.stuckGround = true;
        it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); it.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        it.body.setBodyType(RAPIER.RigidBodyType.Fixed, true);
        g.vfx.puff(p.x, p.y - 0.2, p.z, { count: 6, color: 0x6fbf3a, size: 0.16, speed: 1.2, flat: true });
      }
    }
    if (it.stuckTo && !it.stuckTo.alive) {   // carrier gone (fell off): drop it where it is
      it.stuckTo = null; it.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); it.body.collider(0).setSensor(false);
    }
  }

  _impactDamage(it, jolt) {
    const g = this.game, p = it.body.translation();
    for (const f of g.fighters) {
      if (!f.alive || f === it.thrownBy && g.time - (it.thrownT || 0) < 0.3) continue;
      const c = f.center(_v);
      if (c.distanceTo(new THREE.Vector3(p.x, p.y, p.z)) < it.radius + 0.55) {
        const v = it.body.linvel();
        f.takeHit(Math.min(jolt * 28, 320), { x: v.x * 0.5, y: 3, z: v.z * 0.5 }, it.thrownBy, 'impact', { at: p });
        g.vfx.impact(p.x, p.y, p.z, jolt * 25);
      }
    }
  }

  _pickup(f, it) {
    const g = this.game, p = it.body.translation();
    applyPowerup(f, it.pu);
    if (it.pu === 'health') g.audio.play('heal', { pos: p });
    g.vfx.burst(p.x, p.y, p.z, POWERUP_COLOR[it.pu] ?? 0xffffff);
    g.audio.play('powerup_pickup', { pos: p });
    g.ui?.toast(f, POWERUP_LABEL[it.pu]);
    g.events?.push({ t: g.time, type: 'powerup', who: f.name, kind: it.pu });
    this.remove(it);
  }

  explode(bomb) {
    const g = this.game;
    if (bomb.dead) return;
    const T = bomb.T || { rMul: 1, magMul: 1 };
    const p0 = bomb.body.translation();
    const c = new THREE.Vector3(p0.x, p0.y, p0.z);
    const owner = bomb.owner;
    this.remove(bomb);
    g.vfx.explosion(c.x, c.y, c.z);
    // a blast at ground level presses a crater into the clay (shading only, render/clayMaterial.js; the island top is y 0)
    if (c.y < 1.0 && g.arena.edgeDistance(c.x, c.z) > 0.3) addCrater(c.x, c.z, 0.75 * T.rMul, 0.16 * Math.min(T.magMul, 1.5));
    if (T.freeze) g.vfx.burst(c.x, c.y, c.z, 0xbfe8ff);
    if (T.sticky) g.vfx.burst(c.x, c.y, c.z, 0x6fbf3a);
    g.audio.play('explosion', { pos: c, vol: 1 });
    g.camera.shake(0.85);
    g.hitStop(0.06);
    g.stage.flash = 1;
    const R = BOMB.radius * T.rMul, mag = T.magMul, dvMul = Math.min(mag, 1.6);
    for (const f of g.fighters) {
      if (!f.alive) continue;
      const fc = f.center(_v);
      const d = fc.distanceTo(c);
      if (d > R + 0.3) continue;
      const k = clamp(1 - d / (R + 0.3), 0, 1);
      const dir = fc.clone().sub(c); dir.y = Math.max(dir.y, 0) + 0.25; dir.normalize();
      const dv = { x: dir.x * BOMB.dv * k * dvMul, y: BOMB.up * (0.4 + k) * dvMul, z: dir.z * BOMB.dv * k * dvMul };
      f.takeHit((BOMB.dmg * k + 60) * mag, dv, owner, k > 0.35 ? 'blast' : 'hit', { at: c });
      if (T.freeze && f.alive) f.freeze(T.freeze);
    }
    for (const it of [...this.list]) {
      if (it.dead) continue;
      const t = it.body.translation();
      const d = _v.set(t.x, t.y, t.z).distanceTo(c);
      if (d > R + 0.5) continue;
      const k = clamp(1 - d / (R + 0.5), 0, 1);
      if (it.kind === 'bomb') { if (it.T?.mine || it.T?.impact) { it.fuse = Math.min(it.fuse, BOMB.chain); if (it.T.mine) it.T = { ...it.T, fuse: 0 }; } else it.fuse = Math.min(it.fuse, BOMB.chain + Math.random() * 0.1); continue; }
      if ((it.kind === 'crate' || it.kind === 'barrel') && k > 0.45) { this.shatter(it); continue; }
      const m = it.body.mass();
      const dir = _v.clone().sub(c).normalize();
      it.body.applyImpulse({ x: dir.x * BOMB.dv * k * m, y: BOMB.up * k * m * 1.2, z: dir.z * BOMB.dv * k * m }, true);
    }
    for (const s of g.arena.seesaws) {
      const t = s.body.translation();
      if (_v.set(t.x, t.y, t.z).distanceTo(c) < R + 1.5) s.body.applyImpulseAtPoint({ x: 0, y: -900, z: 0 }, { x: c.x, y: t.y, z: c.z }, true);
    }
  }

  shatter(it) {
    const g = this.game, t = it.body.translation();
    g.vfx.chunks(t.x, t.y, t.z, it.kind === 'crate' ? 0xc98c4a : 0x9c5b32, 14);
    g.audio.play('crate_break', { pos: t });
    this.remove(it);
    this.respawns.push({ t: 9, home: it.home, kind: it.kind });
  }

  update() { for (const it of this.list) it.sync(); }
  clear() { for (const it of [...this.list]) this.remove(it); this.respawns = []; }
}
