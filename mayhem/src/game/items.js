// Dynamic items: crates, barrels, clay bombs, powerup boxes + explosions.
// Bomb numbers follow Ballistica (fuse 3 s, linear falloff, upward-biased blast, chain reactions),
// scaled up a touch for a smaller, busier arena.
import * as THREE from 'three';
import { RAPIER, GROUPS } from './world.js';
import { clamp } from '../core/rng.js';

export const BOMB = { fuse: 3.0, radius: 2.7, dv: 15.5, up: 6.5, dmg: 720, chain: 0.12 };
const _v = new THREE.Vector3();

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

  spawnCrate(pos, rot = 0, home = null) {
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
    const body = this._body(pos, rot);
    this.game.phys.own(this.game.phys.world.createCollider(RAPIER.ColliderDesc.cylinder(0.45, 0.4).setDensity(34).setFriction(0.6).setRestitution(0.1).setCollisionGroups(GROUPS.prop), body), null);
    const it = new Item(this, 'barrel', this._wrap('barrel', -0.5), body, { radius: 0.48 });
    it.home = home || { pos: [...pos], rot };
    it.hp = 1;
    this.game.phys.handles.set(body.collider(0).handle, { kind: 'item', item: it });
    this.list.push(it);
    return it;
  }

  spawnBomb(owner) {
    const t = owner.body.translation();
    const body = this._body([t.x, t.y + 1.2, t.z]);
    body.setAngularDamping(1.2);
    this.game.phys.world.createCollider(RAPIER.ColliderDesc.ball(0.27).setDensity(180).setFriction(0.35).setRestitution(0.38).setCollisionGroups(GROUPS.bomb), body);
    const it = new Item(this, 'bomb', this._wrap('bomb', 0), body, { radius: 0.3 });
    it.owner = owner;
    it.fuse = BOMB.fuse;
    owner.bombsOut++;
    // fuse spark: a tiny emissive clay bead at the fuse tip
    const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
    spark.position.set(0.1, 0.44, 0);
    it.mesh.children[0].add(spark);
    it.spark = spark;
    this.list.push(it);
    this.game.audio.play('bomb_fuse', { pos: t, vol: 0.4, loopFor: it });
    return it;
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
    if (it.heldBy) { const h = it.heldBy; if (h.holding?.ent === it) { this.game.phys.world.removeImpulseJoint(h.holding.joint, true); h.holding = null; } }
    this.game.phys.removeBody(it.body);
    this.game.scene.remove(it.mesh);
    this.list.splice(this.list.indexOf(it), 1);
    if (it.kind === 'bomb' && it.owner) it.owner.bombsOut = Math.max(0, it.owner.bombsOut - 1);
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
      if (it.kind === 'bomb') {
        it.fuse -= dt;
        const k = it.fuse < 1 ? 1 : 0;
        const throb = 1 + k * 0.12 * Math.max(0, Math.sin(g.time * 30));
        it.mesh.children[0].scale.setScalar(throb);
        it.spark.scale.setScalar(0.7 + Math.random() * 0.8);
        if (Math.random() < dt * 40) { const s = it.spark.getWorldPosition(new THREE.Vector3()); g.vfx.spark(s.x, s.y, s.z); }
        if (it.fuse <= 0) this.explode(it);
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

  _impactDamage(it, jolt) {
    const g = this.game, p = it.body.translation();
    for (const f of g.fighters) {
      if (!f.alive || f === it.thrownBy && g.time - (it.thrownT || 0) < 0.3) continue;
      const c = f.center(_v);
      if (c.distanceTo(new THREE.Vector3(p.x, p.y, p.z)) < it.radius + 0.55) {
        const v = it.body.linvel();
        f.takeHit(Math.min(jolt * 28, 320), { x: v.x * 0.5, y: 3, z: v.z * 0.5 }, it.thrownBy, 'impact');
        g.vfx.impact(p.x, p.y, p.z, jolt * 25);
      }
    }
  }

  _pickup(f, it) {
    const g = this.game, p = it.body.translation();
    if (it.pu === 'gloves') { f.buffs.gloves = 18; }
    else if (it.pu === 'bombs') { f.buffs.bombs = 20; }
    else if (it.pu === 'health') { f.hp = Math.min(1000, f.hp + 600); g.audio.play('heal', { pos: p }); }
    g.vfx.burst(p.x, p.y, p.z, it.pu === 'health' ? 0x6fdc6a : it.pu === 'gloves' ? 0xff5a4a : 0x5a6aff);
    g.audio.play('powerup_pickup', { pos: p });
    g.ui?.toast(f, { gloves: 'BOXING GLOVES!', bombs: 'TRIPLE BOMBS!', health: 'PATCHED UP!' }[it.pu]);
    this.remove(it);
  }

  explode(bomb) {
    const g = this.game;
    const p0 = bomb.body.translation();
    const c = new THREE.Vector3(p0.x, p0.y, p0.z);
    const owner = bomb.owner;
    this.remove(bomb);
    g.vfx.explosion(c.x, c.y, c.z);
    g.audio.play('explosion', { pos: c, vol: 1 });
    g.camera.shake(0.85);
    g.hitStop(0.06);
    g.stage.flash = 1;
    const R = BOMB.radius;
    for (const f of g.fighters) {
      if (!f.alive) continue;
      const fc = f.center(_v);
      const d = fc.distanceTo(c);
      if (d > R + 0.3) continue;
      const k = clamp(1 - d / (R + 0.3), 0, 1);
      const dir = fc.clone().sub(c); dir.y = Math.max(dir.y, 0) + 0.25; dir.normalize();
      const dv = { x: dir.x * BOMB.dv * k, y: BOMB.up * (0.4 + k) , z: dir.z * BOMB.dv * k };
      f.takeHit(BOMB.dmg * k + 60, dv, owner, k > 0.35 ? 'blast' : 'hit');
    }
    for (const it of [...this.list]) {
      if (it.dead) continue;
      const t = it.body.translation();
      const d = _v.set(t.x, t.y, t.z).distanceTo(c);
      if (d > R + 0.5) continue;
      const k = clamp(1 - d / (R + 0.5), 0, 1);
      if (it.kind === 'bomb') { it.fuse = Math.min(it.fuse, BOMB.chain + Math.random() * 0.1); continue; }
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
