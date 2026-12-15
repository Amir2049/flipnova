// Fighter = physics capsule controller + clay puppet + ragdoll + combat state machine.
// Feel constants are tuned from Ballistica's spaz (gravity 20, run gear-up ~0.5 s, punch power from
// speed, knockout ragdolls, pick-up & throw) and then by playtesting in MIZAN.
import * as THREE from 'three';
import { RAPIER, GROUPS, G, groups } from './world.js';
import { Animator } from './animator.js';
import { Ragdoll } from './ragdoll.js';
import { CHARACTERS } from './assets.js';
import { clamp, angleDiff } from '../core/rng.js';
import { shieldAbsorb } from './powerups.js';

export const TUNE = {
  hp: 1000,
  walk: 3.9, run: 3.0,            // max speed = (walk + run*gear) * charSpeed
  gearUp: 0.55,                    // seconds to reach full run
  accelGround: 42, brake: 34,
  // Jump, ported from Ballistica's spaz (spaz_physics_tuning.h + SpazNode::SetJumpPressed): the leg
  // spring pushes for jump_steps = 7 sim steps of 8 ms, so a press counts only within ~56 ms of
  // touching ground (no coyote time beyond that), there is no variable height, and the cooldown is
  // _jump_cooldown = 250 ms. tools/port/sim_jump.py integrates their spring/mass numbers: take-off
  // 4.1-4.7 m/s, centre-of-mass rise 0.60-0.72 m. Our capsule has no leg spring, so jumpV gives the
  // same rise directly: sqrt(2 * 20 * 0.66) = 5.1 m/s.
  jumpV: 5.1, coyote: 0.056, jumpBuffer: 0.056, jumpCD: 0.25,
  // The original walks by spinning the leg ball, which does nothing in the air: almost no air control.
  accelAir: 2,
  turnRate: 13,
  punchCD: 0.36, punchWindow: [0.07, 0.17], punchReach: 0.78, punchRadius: 0.62,
  punchDmg: 110, punchDmgSpeed: 270, punchKB: 4.2, punchKBSpeed: 5.5, punchUp: 2.6,
  koThreshold: 240, koBase: 0.9,
  grabReach: 1.25,
  capsuleHalf: 0.33, capsuleR: 0.32, centerY: 0.65,
  respawn: 2.2, invuln: 1.6,
};

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
// Ballistica body masses (rigid_body.cc: density 5 x mult; prop_node.cc shapes; spaz tuning "1.392 in all")
const BS_MASS = { bomb: 0.5655, land_mine: 0.882, crate: 1.2005, barrel: 1.2005, fighter: 1.392 };
const THROW_T = 7 * 0.008;   // force applied while scene time - throw_start < 50 ms, at 8 ms steps

export class Fighter {
  constructor(game, o) {
    this.game = game;
    this.id = o.id;
    this.slot = o.slot ?? o.id;
    this.name = o.name;
    this.charKey = o.charKey;
    this.def = CHARACTERS[o.charKey];
    this.color = new THREE.Color(o.color ?? 0xffffff);
    this.isBot = !!o.isBot;
    this.palette = o.palette || {};
    this.input = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false };
    this.prev = { ...this.input };
    this.scale = this.def.scale;

    const model = (this.model = game.assets.character(this.charKey, this.palette));
    model.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; } });
    game.scene.add(model);
    this.anim = new Animator(model, { scale: this.scale, style: this.charKey === 'relampago' ? 'flyer' : 'brawler', stepFps: game.settings.stopMotion });
    this.ragdoll = new Ragdoll(game.phys, this.anim, this, { girth: this.charKey === 'titan' ? 1.25 : 0.95 });

    // player-colour ring under the feet (readability, BombSquad-style)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 40), new THREE.MeshStandardMaterial({ color: this.color, roughness: 0.6, emissive: this.color, emissiveIntensity: 0.25 }));
    ring.rotation.x = -Math.PI / 2;
    this.ring = ring;
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), game.blobShadowMat.clone());
    blob.rotation.x = -Math.PI / 2;
    this.blob = blob;
    game.scene.add(ring, blob);
    // power-up state visuals (procedural, clay-lit): shield bubble, ice shell, curse orb
    const fx = (this.fx = new THREE.Group());
    this.shieldMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95 * this.scale, 3), new THREE.MeshStandardMaterial({ color: 0x8fd2ff, roughness: 0.25, transparent: true, opacity: 0.28, emissive: 0x2f7fc0, emissiveIntensity: 0.35, depthWrite: false }));
    this.shieldMesh.position.y = 0.95;
    this.iceMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 * this.scale, 1), new THREE.MeshStandardMaterial({ color: 0xcdeeff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false }));
    this.iceMesh.scale.set(0.85, 1.25, 0.85); this.iceMesh.position.y = 0.9;
    this.curseMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 2), new THREE.MeshStandardMaterial({ color: 0x8b52c4, roughness: 0.6, emissive: 0x5a1f9a, emissiveIntensity: 0.6 }));
    this.curseMesh.position.y = 2.25;
    fx.add(this.shieldMesh, this.iceMesh, this.curseMesh);
    fx.children.forEach((m) => { m.visible = false; });
    game.scene.add(fx);

    this.hp = TUNE.hp;
    this.lives = 0;
    this.state = 'out';
    this.yaw = 0;
    this.gear = 0;
    this.grounded = false;
    this.airT = 0;
    this.jumpBuf = 0;
    this.jumpCD = 0;
    this.punchCD = 0;
    this.action = null; this.actionT = 0; this.side = 1;
    this.stun = 0;
    this.koT = 0;
    this.invuln = 0;
    this.holding = null;      // { kind:'item'|'fighter', ent, joint }
    this.heldBy = null;
    this.mash = 0;
    this.bombsOut = 0;
    this.bombCap = 1;
    this.buffs = Fighter.freshBuffs();
    this.lastHitBy = null; this.lastHitT = -99;
    this.stats = { kos: 0, falls: 0, damage: 0, punches: 0, bombs: 0, throws: 0 };
    this.prevVy = 0;
    this.body = null;
    this._makeBody(new THREE.Vector3(0, -50, 0));
    this.setVisible(false);
  }

  static freshBuffs() { return { gloves: 0, bombs: 0, type: 'normal', typeT: 0, mines: 0, shield: 0, curseT: 0, frozen: 0 }; }

  /** FreezeMessage: frozen solid for t seconds unless shielded (spaz.py). */
  freeze(t = 5) {
    if (!this.alive || this.buffs.shield > 0 || this.invuln > 0) return;
    if (this.buffs.frozen <= 0) this.game.audio.play('crate_hit', { pos: this.body.translation(), vol: 0.8, pitch: 1.6 });
    this.buffs.frozen = Math.max(this.buffs.frozen, t);
    this.action = null; if (this.holding) this.dropHeld();
  }

  /** curse_explode: blow up where we stand. */
  curseExplode() {
    const g = this.game;
    this.buffs.curseT = 0;
    if (!this.alive) return;
    const b = g.items.spawnBomb(this, 'normal');
    const c = this.center(_v2);
    b.body.setTranslation({ x: c.x, y: c.y, z: c.z }, true);
    b.owner = this;
    g.items.explode(b);
  }

  _makeBody(pos) {
    const W = this.game.phys.world;
    const d = RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).lockRotations().setCcdEnabled(true).setLinearDamping(0.05);
    this.body = W.createRigidBody(d);
    const cd = RAPIER.ColliderDesc.capsule(TUNE.capsuleHalf, TUNE.capsuleR).setFriction(0).setRestitution(0)
      .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setDensity(260 * this.def.mass).setCollisionGroups(GROUPS.fighter);
    this.collider = this.game.phys.own(W.createCollider(cd, this.body), { kind: 'fighter', fighter: this });
  }

  get pos() { const t = this.body.translation(); return _v.set(t.x, t.y - TUNE.centerY, t.z); }
  get alive() { return this.state === 'normal' || this.state === 'ko'; }
  center(out = new THREE.Vector3()) {
    if (this.ragdoll.active) return this.ragdoll.center(out);
    const t = this.body.translation(); return out.set(t.x, t.y, t.z);
  }
  forward(out = new THREE.Vector3()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  setVisible(v) { this.model.visible = v; this.ring.visible = v; this.blob.visible = v; this.fx.visible = v; }

  spawn(p, yaw = 0) {
    this.state = 'normal';
    this.hp = TUNE.hp;
    this.ragdoll.deactivate();
    this.body.setEnabled(true);
    this.body.setTranslation({ x: p.x, y: p.y + TUNE.centerY, z: p.z }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.yaw = yaw; this.gear = 0; this.stun = 0; this.koT = 0; this.action = null;
    this.invuln = TUNE.invuln;
    this.holding = null; this.heldBy = null;
    this.buffs = Fighter.freshBuffs();   // a new spaz starts with nothing
    this.setVisible(true);
    this.anim.squashV = 4;
    this.game.vfx.puff(p.x, p.y + 0.3, p.z, { count: 12, color: 0xf4ecd8, size: 0.35, speed: 2.2 });
    this.game.audio.play('powerup_spawn', { pos: p, vol: 0.6 });
  }

  // ------------------------------------------------------------------ fixed-step update
  step(dt) {
    const g = this.game;
    this.punchCD -= dt; this.jumpCD -= dt; this.invuln -= dt; this.stun -= dt;
    const B = this.buffs;
    B.gloves -= dt; B.bombs -= dt;
    if (B.typeT > 0 && (B.typeT -= dt) <= 0) B.type = 'normal';
    this.bombCap = B.bombs > 0 ? 3 : 1;
    if (B.frozen > 0) { B.frozen -= dt; Object.assign(this.input, { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false }); }
    if (B.curseT > 0 && this.alive) {
      B.curseT -= dt;
      // cursed: touching another fighter sets it off early (curse_material)
      const me = this.center(_v2);
      const touch = g.fighters.some((o) => o !== this && o.alive && o.center(_v).distanceTo(me) < 0.95);
      if (B.curseT <= 0 || touch) this.curseExplode();
    }
    const inp = this.input, prev = this.prev;
    const pressed = (k) => inp[k] && !prev[k];
    const released = (k) => !inp[k] && prev[k];

    if (this.state === 'normal') this._stepNormal(dt, pressed, released);
    else if (this.state === 'ko') this._stepKO(dt, pressed);
    // falling off the world
    if (this.alive) {
      const c = this.center(_v2);
      if (c.y < g.arena.killY) this.eliminate('fall');
    }
    this.prev = { ...inp };
  }

  _stepNormal(dt, pressed, released) {
    const g = this.game, b = this.body;
    const t = b.translation(), v = b.linvel();
    // ground probe (exclude own capsule)
    const hit = g.phys.world.castRay(new RAPIER.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 }), TUNE.centerY + 0.12, true,
      undefined, groups(G.SENSOR, G.WORLD | G.PROP | G.FIGHTER | G.RAGDOLL | G.BOMB), undefined, b);
    const wasGrounded = this.grounded;
    this.grounded = !!hit && v.y < 4.5;
    this.airT = this.grounded ? 0 : this.airT + dt;
    if (this.grounded && !wasGrounded && this.prevVy < -3.5) {
      this.anim.landed(-this.prevVy);
      g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: Math.min(14, 4 + (-this.prevVy | 0)), color: 0xd9c49a, size: 0.22, speed: 1.6, flat: true });
      g.audio.play(this.prevVy < -9 ? 'land_heavy' : 'land', { pos: t, vol: clamp(-this.prevVy / 12, 0.3, 1) });
    }
    this.prevVy = v.y;

    // --- locomotion
    let mx = this.stun > 0 ? 0 : this.input.mx, mz = this.stun > 0 ? 0 : this.input.mz;
    const mag = Math.min(1, Math.hypot(mx, mz));
    if (mag > 0.3 && !this.input.walk) this.gear = Math.min(1, this.gear + dt / TUNE.gearUp); else this.gear = Math.max(0, this.gear - dt * 3);
    let maxSpd = (TUNE.walk + TUNE.run * this.gear) * this.def.speed * mag;
    if (this.holding) maxSpd *= 0.78;
    if (this.action === 'punch') maxSpd *= 0.6;
    const dx = mag > 0.05 ? (mx / Math.max(mag, 1e-3)) * maxSpd : 0, dz = mag > 0.05 ? (mz / Math.max(mag, 1e-3)) * maxSpd : 0;
    const acc = (this.grounded ? (mag > 0.05 ? TUNE.accelGround : TUNE.brake) : TUNE.accelAir) * dt;
    let ex = dx - v.x, ez = dz - v.z;
    const el = Math.hypot(ex, ez);
    if (this.stun <= 0 && el > acc) { ex *= acc / el; ez *= acc / el; }
    if (this.stun > 0) { ex = 0; ez = 0; }
    let vy = v.y;
    // --- jump (buffered + coyote time)
    if (pressed('jump')) this.jumpBuf = TUNE.jumpBuffer;
    this.jumpBuf -= dt;
    if (this.jumpBuf > 0 && this.jumpCD <= 0 && this.airT < TUNE.coyote && this.stun <= 0) {
      vy = TUNE.jumpV * (this.charKey === 'relampago' ? 1.1 : 1.0);
      this.jumpBuf = 0; this.jumpCD = TUNE.jumpCD; this.airT = 1;
      this.anim.jumped();
      g.audio.play('jump', { pos: t, vol: 0.7 });
      g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 5, color: 0xd9c49a, size: 0.16, speed: 1.2, flat: true });
    }
    b.setLinvel({ x: v.x + ex, y: vy, z: v.z + ez }, true);

    // --- facing
    if (mag > 0.2 && this.stun <= 0 && this.action !== 'punch') {
      const target = Math.atan2(mx, mz);
      this.yaw += clamp(angleDiff(this.yaw, target), -TUNE.turnRate * dt, TUNE.turnRate * dt);
    }

    // --- actions
    if (this.action) {
      this.actionT += dt;
      if (this.action === 'punch') this._punchStep();
      const dur = { punch: 0.34, throw: 0.36 }[this.action] ?? 0.3;
      if (this.actionT > dur) this.action = null;
    }
    if (this.stun > 0) return;
    // Ballistica: with something in hand, punch, pick-up and bomb ALL throw it (SetPunchPressed /
    // SetPickupPressed / SetBombPressed -> Throw)
    if (pressed('punch')) { if (this.holding) this.throwHeld(false); else if (this.punchCD <= 0) this._startPunch(); }
    if (pressed('grab')) { if (this.holding) this.throwHeld(false); else this._tryGrab(); }
    if (pressed('bomb')) {
      if (this.holding) this.throwHeld(true);
      else if (!this.holding && (this.buffs.mines > 0 || this.bombsOut < this.bombCap)) {
        // drop_bomb: land mines are used first and don't take a bomb slot
        const type = this.buffs.mines > 0 ? 'land_mine' : this.buffs.type;
        if (type === 'land_mine') this.buffs.mines--;
        const bomb = g.items.spawnBomb(this, type);
        this.hold({ kind: 'item', ent: bomb });   // in hand; press again (or punch/grab) to throw
        this.stats.bombs++;
      }
    }
  }

  _startPunch() {
    this.action = 'punch'; this.actionT = 0; this.side = -this.side; this.punchHit = new Set();
    this.punchCD = TUNE.punchCD * (this.buffs.gloves > 0 ? 0.8 : 1);
    const v = this.body.linvel();
    this.punchSpeed = Math.hypot(v.x, v.z);
    // lunge into the punch
    const f = this.forward(_v2);
    this.body.setLinvel({ x: v.x + f.x * 2.2, y: v.y, z: v.z + f.z * 2.2 }, true);
    this.stats.punches++;
    this.game.audio.play('punch_swing', { pos: this.body.translation(), vol: 0.55 });
    this.game.audio.play('effort_grunt', { pos: this.body.translation(), vol: 0.45, chance: 0.35 });
  }

  _punchStep() {
    const [a, b] = TUNE.punchWindow;
    if (this.actionT < a || this.actionT > b) return;
    const g = this.game, f = this.forward(_v2).clone();
    const t = this.body.translation();
    const fist = new THREE.Vector3(t.x, t.y + 0.28, t.z).addScaledVector(f, TUNE.punchReach * this.scale);
    const sp = clamp(this.punchSpeed / 6.5, 0, 1.3);
    const power = this.def.power * (this.buffs.gloves > 0 ? 1.55 : 1);
    for (const o of g.fighters) {
      if (o === this || !o.alive || this.punchHit.has(o) || o.heldBy === this) continue;
      const c = o.center(_v);
      if (c.distanceTo(fist) > TUNE.punchRadius + 0.12) continue;
      this.punchHit.add(o);
      const dmg = (TUNE.punchDmg + TUNE.punchDmgSpeed * sp) * power;
      const kb = (TUNE.punchKB + TUNE.punchKBSpeed * sp) * power;
      const dv = new THREE.Vector3(f.x * kb, TUNE.punchUp + 2.2 * sp, f.z * kb);
      o.takeHit(dmg, dv, this, 'punch');
      g.hitStop(0.045 + Math.min(0.08, dmg / 5000));
      g.camera.shake(0.15 + dmg / 1600);
      g.vfx.impact(fist.x, fist.y, fist.z, dmg);
      g.audio.play(dmg > 330 ? 'punch_hit_heavy' : 'punch_hit', { pos: fist, vol: clamp(0.5 + dmg / 600, 0.5, 1) });
    }
    for (const it of g.items.list) {
      if (this.punchHit.has(it) || it.heldBy || !it.body) continue;
      const p = it.body.translation();
      if (fist.distanceTo(_v.set(p.x, p.y, p.z)) > TUNE.punchRadius + it.radius) continue;
      this.punchHit.add(it);
      const m = it.body.mass();
      it.body.applyImpulse({ x: f.x * 7 * m * power, y: 3 * m, z: f.z * 7 * m * power }, true);
      it.body.applyTorqueImpulse({ x: (Math.random() - 0.5) * m, y: (Math.random() - 0.5) * m, z: (Math.random() - 0.5) * m }, true);
      g.vfx.impact(fist.x, fist.y, fist.z, 120);
      g.audio.play(it.kind === 'barrel' || it.kind === 'crate' ? 'crate_hit' : 'bomb_bounce', { pos: fist });
      g.hitStop(0.03);
    }
  }

  takeHit(dmg, dv, attacker, cause = 'hit') {
    const g = this.game;
    if (!this.alive || this.invuln > 0) return;
    // shield takes the hit first (spaz.py HitMessage); a fully absorbed hit has no knock-back either
    if (this.buffs.shield > 0) {
      const had = this.buffs.shield;
      const pass = shieldAbsorb(this, dmg);
      const p = this.body.translation();
      g.vfx.burst(p.x, p.y + 0.4, p.z, 0x8fd2ff);
      if (this.buffs.shield <= 0 && had > 0) g.audio.play('crate_break', { pos: p, vol: 0.7, pitch: 1.5 });
      else g.audio.play('bomb_bounce', { pos: p, vol: 0.6, pitch: 1.4 });
      if (pass <= 0) return;
      dmg *= pass; dv = { x: dv.x * pass, y: dv.y * pass, z: dv.z * pass };
    }
    this.hp = Math.max(0, this.hp - dmg);
    // frozen and finished off: shatter (the original's shatter(); here: ice chunks, no gore)
    if (this.hp <= 0 && this.buffs.frozen > 0) { const c = this.center(_v2); g.vfx.chunks(c.x, c.y, c.z, 0xcdeeff, 18); g.audio.play('crate_break', { pos: c, pitch: 1.3 }); this.buffs.frozen = 0; }
    if (attacker && attacker !== this) { this.lastHitBy = attacker; this.lastHitT = g.time; attacker.stats.damage += dmg; }
    this.anim.hit(Math.min(1.4, dmg / 260));
    if (this.holding) this.dropHeld();
    g.audio.play('hurt_vocal', { pos: this.body.translation(), vol: 0.6, chance: 0.5 });
    if (this.hp <= 0) { this.knockout(dv, 1.6, true); return; }
    if (this.state === 'ko') { this.ragdoll.applyImpulseAll(dv); this.koT = Math.max(this.koT, 0.6); return; }
    if (dmg >= TUNE.koThreshold || cause === 'blast') this.knockout(dv, TUNE.koBase + dmg / 700);
    else {
      const v = this.body.linvel();
      this.body.setLinvel({ x: v.x + dv.x * 0.75, y: Math.max(v.y, dv.y * 0.6), z: v.z + dv.z * 0.75 }, true);
      this.stun = 0.22 + dmg / 1500;
      this.action = null;
    }
  }

  knockout(dv = { x: 0, y: 0, z: 0 }, time = 1.2, dying = false) {
    if (this.state === 'ko') { this.koT = Math.max(this.koT, time); return; }
    const v = this.body.linvel();
    if (this.holding) this.dropHeld();
    this.anim.update(0, this._animState(true));
    this.ragdoll.activate({ x: v.x + dv.x, y: v.y + dv.y, z: v.z + dv.z }, { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 6 });
    this.body.setEnabled(false);
    this.state = 'ko';
    this.koT = time;
    this.dying = dying;
    this.action = null;
    this.ring.visible = false;
    this.game.audio.play('knockout', { pos: this.ragdoll.center(), vol: 0.8 });
    if (dying) this.game.vfx.stars(this.ragdoll.center(), 8);
  }

  _stepKO(dt, pressed) {
    const g = this.game;
    // ragdoll thumps: a sharp upward change in velocity means the body just hit something
    const rv = this.ragdoll.velocity(_v2);
    if (this._ragVy !== undefined && this._ragVy < -3.5 && rv.y - this._ragVy > 3 && g.time - (this._thumpT || 0) > 0.18) {
      this._thumpT = g.time;
      g.audio.play('body_impact', { pos: this.ragdoll.center(), vol: clamp(-this._ragVy / 10, 0.35, 1) });
    }
    this._ragVy = rv.y;
    if (this.heldBy) {
      if (['punch', 'jump', 'grab', 'bomb'].some(pressed)) this.mash++;
      this.heldT += dt;
      if ((this.mash >= 7 || this.heldT > 3.2) && !this.dying) { this.heldBy.dropHeld(); this.koT = 0.15; }
      return;
    }
    this.koT -= dt;
    if (this.dying && this.koT < 0) { this.eliminate('ko'); return; }
    if (this.koT <= 0 && this.ragdoll.speed() < 3.5) this.getUp();
  }

  getUp() {
    const c = this.ragdoll.center();
    const yaw = this.ragdoll.facing();
    this.ragdoll.deactivate();
    this.body.setEnabled(true);
    // find ground beneath the pelvis
    const hit = this.game.phys.world.castRay(new RAPIER.Ray({ x: c.x, y: c.y + 0.5, z: c.z }, { x: 0, y: -1, z: 0 }), 3, true, undefined, groups(G.SENSOR, G.WORLD | G.PROP));
    const gy = hit ? c.y + 0.5 - (hit.timeOfImpact ?? hit.toi) : c.y - 0.3;
    this.body.setTranslation({ x: c.x, y: gy + TUNE.centerY + 0.02, z: c.z }, true);
    this.body.setLinvel({ x: 0, y: 1.5, z: 0 }, true);
    this.yaw = yaw;
    this.state = 'normal';
    this.invuln = 0.5;
    this.stun = 0.12;
    this.ring.visible = true;
    this.anim.squashV = 5;
    this.game.vfx.puff(c.x, gy + 0.1, c.z, { count: 6, color: 0xd9c49a, size: 0.2, speed: 1.2, flat: true });
  }

  eliminate(cause) {
    const g = this.game;
    const c = this.center(new THREE.Vector3());
    if (this.heldBy) this.heldBy.dropHeld();
    if (this.holding) this.dropHeld();
    this.ragdoll.deactivate();
    this.body.setEnabled(false);
    this.body.setTranslation({ x: 0, y: -50, z: 0 }, false);
    this.state = 'dead';
    this.setVisible(false);
    this.lives = Math.max(0, this.lives - 1);
    if (cause === 'fall') this.stats.falls++;
    const credit = this.lastHitBy && g.time - this.lastHitT < 6 ? this.lastHitBy : null;
    if (credit && credit !== this) credit.stats.kos++;
    if (cause === 'ko') { g.vfx.poof(c.x, c.y, c.z); g.audio.play('eliminated', { pos: c }); }
    else { g.audio.play('fall_off', { pos: c, vol: 0.9 }); }
    g.onEliminated(this, credit, cause);
    this.respawnT = TUNE.respawn;
  }

  // ------------------------------------------------------------------ hold / throw
  _tryGrab() {
    const g = this.game, f = this.forward(_v2).clone();
    const t = this.body.translation();
    const reach = new THREE.Vector3(t.x, t.y, t.z).addScaledVector(f, 0.6);
    let best = null, bd = TUNE.grabReach;
    for (const o of g.fighters) {
      if (o === this || !o.alive || o.heldBy || o.holding?.ent === this) continue;
      const d = o.center(_v).distanceTo(reach);
      if (d < bd) { bd = d; best = { kind: 'fighter', ent: o }; }
    }
    for (const it of g.items.list) {
      if (it.heldBy || !it.grabbable) continue;
      const p = it.body.translation();
      const d = _v.set(p.x, p.y, p.z).distanceTo(reach) - it.radius * 0.5;
      if (d < bd) { bd = d; best = { kind: 'item', ent: it }; }
    }
    if (!best) { this.action = 'grabMiss'; this.actionT = 0; return; }
    if (best.kind === 'fighter') {
      const o = best.ent;
      if (o.state === 'normal') o.knockout({ x: 0, y: 1, z: 0 }, 1.5);
      o.heldBy = this; o.mash = 0; o.heldT = 0;
      o.ragdoll.setGroups(GROUPS.held);
    }
    this.hold(best);
    g.audio.play('grab', { pos: t });
  }

  hold(h) {
    const W = this.game.phys.world;
    const anchor = { x: 0, y: 0.95 * this.scale, z: 0.12 };
    let body;
    if (h.kind === 'fighter') body = h.ent.ragdoll.bodies.spine;
    else { body = h.ent.body; h.ent.heldBy = this; h.ent.setHeld(true); }
    const t = this.body.translation();
    body.setTranslation({ x: t.x + anchor.x, y: t.y + anchor.y + 0.15, z: t.z + anchor.z }, true);
    const jd = RAPIER.JointData.spherical(anchor, { x: 0, y: 0, z: 0 });
    h.joint = W.createImpulseJoint(jd, this.body, body, true);
    this.holding = h;
    this.pickupT = this.game.time;
  }

  _release() {
    const h = this.holding;
    if (!h) return null;
    this.game.phys.world.removeImpulseJoint(h.joint, true);
    this.holding = null;
    return h;
  }

  dropHeld() {
    const h = this._release();
    if (!h) return;
    if (h.kind === 'fighter') { h.ent.heldBy = null; const e = h.ent; this.game.later(0.15, () => e.ragdoll.active && e.ragdoll.setGroups(GROUPS.ragdoll)); }
    else { h.ent.heldBy = null; h.ent.setHeld(false); }
  }

  /**
   * Throw, ported from Ballistica's SpazNode::Throw and its 50 ms force window (spaz_node.cc, MIT):
   *  - aim is the stick direction locked at the press; with the stick released it is a forward lob
   *  - throw_power = 0.8 * (0.6 + 0.4 * |stick|), cut to 40..100 % if picked up < 0.5 s ago
   *  - force = power' * (stick.x*50, 80, stick.z*50), or torso-local (0, 60 up, 60 forward) idle,
   *    blended over the first 10 % of stick travel; power' = (throw_power - 0.1) * 1.15
   *  - applied for 7 steps x 8 ms to the item's Ballistica mass, on top of the carrier's velocity
   *  - the thrower gets 25 % back; "pro trick": throwing with punch/grab while the bomb button is
   *    held tosses it lightly backwards
   */
  throwHeld(withBomb = false) {
    const h = this._release();
    if (!h) return;
    const g = this.game, v = this.body.linvel();
    let lr = this.input.mx, ud = this.input.mz;
    const dLen = Math.min(1, Math.hypot(lr, ud));
    let tp = 0.8 * (0.6 + 0.4 * dLen);
    const since = g.time - (this.pickupT ?? -9);
    if (since < 0.5) tp *= 0.4 + 0.6 * (since / 0.5);
    const power = (tp < 0.1 ? -0.2 - (0.1 - tp) : tp - 0.1) * 1.15;
    const fw = this.forward(_v2);
    const f = { x: fw.x * 60, y: 60, z: fw.z * 60 };
    if (dLen > 0) {
      const n = Math.hypot(lr, ud); const f2 = { x: (lr / n) * 50, y: 80, z: (ud / n) * 50 };
      const b = dLen > 0.1 ? 1 : dLen / 0.1;
      f.x = b * f2.x + (1 - b) * f.x; f.y = b * f2.y + (1 - b) * f.y; f.z = b * f2.z + (1 - b) * f.z;
    }
    const sign = this.input.bomb && !withBomb ? -0.2 : 1;    // pro trick
    const mass = BS_MASS[h.kind === 'fighter' ? 'fighter' : (h.ent.T?.mine ? 'land_mine' : h.ent.kind)] ?? 1.2;
    const J = power * THROW_T;                               // N*s per unit force
    const dv = { x: sign * J * f.x / mass, y: Math.abs(sign * J * f.y) / mass, z: sign * J * f.z / mass };
    const vel = { x: v.x + dv.x, y: v.y + dv.y, z: v.z + dv.z };
    // reaction on the thrower (kick_back = -0.25, or the opposite push for the pro trick)
    const kb = sign < 0 ? 0.2 : -0.25;
    this.body.setLinvel({ x: v.x + kb * J * f.x / BS_MASS.fighter, y: v.y - 0.25 * Math.abs(J * f.y) / BS_MASS.fighter * (sign < 0 ? 0 : 1), z: v.z + kb * J * f.z / BS_MASS.fighter }, true);
    if (h.kind === 'fighter') {
      const e = h.ent;
      e.heldBy = null;
      const rv = e.ragdoll.velocity();
      e.ragdoll.applyImpulseAll({ x: vel.x - rv.x, y: vel.y - rv.y, z: vel.z - rv.z });
      e.koT = Math.max(e.koT, 1.0);
      e.lastHitBy = this; e.lastHitT = g.time;
      g.later(0.18, () => e.ragdoll.active && e.ragdoll.setGroups(GROUPS.ragdoll));
    } else {
      const it = h.ent;
      it.heldBy = null; it.thrownBy = this; it.thrownT = g.time;
      it.body.setLinvel(vel, true);
      it.body.setAngvel({ x: (Math.random() - 0.5) * 8, y: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 8 }, true);
      g.later(0.16, () => !it.dead && !it.heldBy && it.setHeld(false));
    }
    this.lastThrow = { t: g.time, power: +power.toFixed(3), dv: [dv.x, dv.y, dv.z].map((x) => +x.toFixed(2)), vel: [vel.x, vel.y, vel.z].map((x) => +x.toFixed(2)), mass, withBomb, pro: sign < 0 };
    this.action = 'throw'; this.actionT = 0;
    this.stats.throws++;
    g.audio.play('throw', { pos: this.body.translation(), vol: 0.8 });
  }

  // ------------------------------------------------------------------ render-rate update
  _animState(force = false) {
    const v = this.body.linvel();
    const sp = Math.hypot(v.x, v.z);
    let lookYaw = 0;
    const tgt = this.game.nearestEnemy?.(this);
    if (tgt) { const c = tgt.center(_v); const t = this.body.translation(); lookYaw = angleDiff(this.yaw, Math.atan2(c.x - t.x, c.z - t.z)); }
    return {
      speed: sp, maxSpeed: (TUNE.walk + TUNE.run) * this.def.speed, grounded: this.grounded, vy: v.y,
      action: this.action, actionT: this.actionT, side: this.side, holding: !!this.holding,
      celebrate: this.celebrate, hurt: 1 - this.hp / TUNE.hp, dizzy: this.stun > 0.3, lookYaw,
      accel: clamp(sp / 6, 0, 1), forcePose: force || (this.action && this.actionT < 0.02),
    };
  }

  update(dt) {
    if (this.state === 'dead' || this.state === 'out') return;
    if (this.state === 'ko') {
      this.ragdoll.drive();
      this.anim.compose(this._animState());   // face keeps acting while ragdolled
      this.anim.apply();
      const c = this.ragdoll.center(_v);
      this._placeDecals(c.x, c.z, c.y);
      this._fx(c.x, c.y - 0.9, c.z);
      return;
    }
    const t = this.body.translation();
    this.model.position.set(t.x, t.y - TUNE.centerY, t.z);
    this.model.quaternion.setFromAxisAngle(UP, this.yaw);
    this.anim.update(dt, this._animState());
    // footsteps: one per half gait cycle while running on the ground
    const stepIx = Math.floor(this.anim.phase / Math.PI);
    if (stepIx !== this._stepIx) {
      this._stepIx = stepIx;
      const lv = this.body.linvel(), sp = Math.hypot(lv.x, lv.z);
      if (this.grounded && sp > 1.2) this.game.audio.play('footstep', { pos: t, vol: clamp(sp / 7, 0.35, 1) * (this.def.mass > 1 ? 1.15 : 0.9), pitch: this.def.mass > 1 ? 0.85 : 1.1 });
    }
    this.model.visible = this.invuln > 0 && this.invuln < TUNE.invuln - 0.3 ? Math.floor(this.invuln * 12) % 2 === 0 : true;
    this._fx(t.x, t.y - TUNE.centerY, t.z);
    this._placeDecals(t.x, t.z, t.y - TUNE.centerY);
  }

  _fx(x, y, z) {
    const B = this.buffs, T = this.game.time;
    this.fx.position.set(x, y, z);
    this.shieldMesh.visible = B.shield > 0;
    if (B.shield > 0) { this.shieldMesh.material.opacity = 0.16 + 0.16 * (B.shield / 650); this.shieldMesh.rotation.y = T * 0.6; }
    this.iceMesh.visible = B.frozen > 0;
    this.curseMesh.visible = B.curseT > 0;
    if (B.curseT > 0) { const s = 1 + 0.25 * Math.sin(T * (6 + (5 - B.curseT) * 4)); this.curseMesh.scale.setScalar(s); }
  }

  _placeDecals(x, z, y) {
    // ground height under the fighter (decals sit on the island top or props)
    const hit = this.game.phys.world.castRay(new RAPIER.Ray({ x, y: y + 0.6, z }, { x: 0, y: -1, z: 0 }), 12, true, undefined, groups(G.SENSOR, G.WORLD | G.PROP));
    if (!hit) { this.blob.visible = false; this.ring.visible = false; return; }
    const gy = y + 0.6 - (hit.timeOfImpact ?? hit.toi) + 0.012;
    const h = clamp(y - gy, 0, 6);
    this.blob.visible = true;
    this.blob.position.set(x, gy, z);
    const s = clamp(1 - h * 0.12, 0.4, 1);
    this.blob.scale.setScalar(s);
    this.blob.material.opacity = 0.5 * s;
    this.ring.position.set(x, gy + 0.005, z);
    this.ring.visible = this.state === 'normal';
  }

  dispose() {
    this.ragdoll.deactivate();
    this.game.phys.removeBody(this.body);
    this.game.scene.remove(this.model, this.ring, this.blob, this.fx);
  }
}
