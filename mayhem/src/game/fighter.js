// Fighter = physics capsule controller + clay puppet + ragdoll + combat state machine.
// Feel constants are tuned from Ballistica's spaz (gravity 20, run gear-up ~0.5 s, punch power from
// speed, knockout ragdolls, pick-up & throw) and then by playtesting in MIZAN.
import { stick } from './sky.js';
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { solid } from '../render/lite.js';
import { RAPIER, GROUPS, G, groups } from './world.js';
import { Animator } from './animator.js';
import { Ragdoll } from './ragdoll.js';
import { charDef, personaOf, partOf } from './mix.js';
const BODY = { k: 0.375 * 1.1 / 0.53, kx: 0.26 / 0.2, sh: [0.26, 0.86] };   // arm reach and shoulder of the first skeleton
import { clamp, angleDiff, rnd } from '../core/rng.js';
import { PUNCH, punchPower, punchHit } from './punch.js';
export { punchPower, punchHit };
import { shieldAbsorb } from './powerups.js';
import { newTurnState, turnStep, resetTurn } from './spazTurn.js';
import { ClayDamage, FLAT } from './clayDamage.js';
import { EffectSet } from './effects.js';
import { SIG, SigState, SIGNATURES, BUBBLE, land } from './signature.js';
import { clipOf } from './moves.js';
import { Reach } from './climb.js';
import { MEGA, MEGAS } from './mega.js';
import { Hands, catches, caught } from './catch.js';
import { KitsFx } from './kitsFx.js';
import { voiceOf } from './voice.js';
import { FEEL, points, bump } from './feel.js';

export const TUNE = {
  hp: 1000,
  // Running, ported from Ballistica's roller-ball motor (spaz_node.cc + kSpazPhysicsTuningBgLimbs):
  // target speed = r * (walk_speed * walkScale + gear * runGas * run_speed_add) with r = 0.3 m ball,
  // gear = smoothedSpeed / gear_up_speed (so speed feeds back into gear: the run builds up), speed
  // smoothing 0.985 up / 0.94 down per 8 ms step, run gas 0.95 up / 0.5 down, lost while holding
  // something or airborne. Motor force 15 / 0.3 m on 1.392 kg = 36 m/s^2. Top speed ~6.45 m/s.
  ballR: 0.3, walkSpeed: 7.68, runSpeedAdd: 15.0, gearUpSpeed: 7.0, smoothUp: 0.985, smoothDown: 0.94,
  uphillSlow: 0.2, downhillBoost: 0.1, motorAccel: 36, brakeIdle: 9.6,
  topSpeed: 6.45,
  punchKnock: 1.2,   // game-feel: punch knockback x Ballistica's (hits read further)
  punchShove: 1.75,  // m/s before takeHit's x0.75: the least a landed (non-KO) punch pushes a mass-1 wrestler
  // game-feel assist on top of the Ballistica roller motor (ODE): pull the body's ground velocity toward the stick
  // so starts, reversals and turns answer faster. rate = 1/s, cap = m/s per step, speed = m/s at full stick
  assist: { rate: 7, cap: 0.3, speed: 4.6, turn: 1.5 },   // turn: x stand-joint stiffness (facing speed)
  // Jump, ported from Ballistica's spaz (spaz_physics_tuning.h + SpazNode::SetJumpPressed): the leg
  // spring pushes for jump_steps = 7 sim steps of 8 ms, so a press counts only within ~56 ms of
  // touching ground (no coyote time beyond that), there is no variable height, and the cooldown is
  // _jump_cooldown = 250 ms. tools/port/sim_jump.py integrates their spring/mass numbers: take-off
  // 4.1-4.7 m/s, centre-of-mass rise 0.60-0.72 m. Our capsule has no leg spring, so jumpV gives the
  // same rise directly: sqrt(2 * 20 * 0.66) = 5.1 m/s.
  jumpV: 5.1, coyote: 0.056, jumpBuffer: 0.056, jumpCD: 0.25, odeJumpBuffer: 0.18, odeJumpSettle: 0.05,
  // The original walks by spinning the leg ball, which does nothing in the air: almost no air control.
  accelAir: 2,
  koThreshold: 240, koBase: 0.9,
  grabReach: 1.25,
  capsuleHalf: 0.33, capsuleR: 0.32, centerY: 0.65,
  respawn: 2.2, invuln: 1.6,
};

/** COMBO: a punch within `chain` s of the last one that landed goes on with the other hand; the third is his own
 *  finisher (moves.js `finisher`): slower to start, 1.6x the damage, and it puts them down. */
export const COMBO = { chain: 0.65, wind: 0.06, dmg: 1.6, knock: 1.35, ko: 0.6, cd: 0.6, reach: 2.0, step: 6.5 };

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _fistT = new THREE.Vector3(), _fistW = new THREE.Vector3();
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
    this.def = charDef(o.charKey); this.ownSig = partOf(o.charKey, 'h');      // whose big move he was born with: the head knows it
    this.color = new THREE.Color(o.color ?? 0xffffff);
    this.isBot = !!o.isBot;
    this.palette = o.palette || {};
    this.input = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false, taunt: false };
    this.prev = { ...this.input };
    this.scale = this.def.scale;

    const model = (this.model = game.assets.character(this.charKey, this.palette));
    model.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; } });
    game.scene.add(model);
    this.clay = new ClayDamage(model, model.userData.clayFx);
    this.anim = new Animator(model, { scale: this.scale, style: partOf(this.charKey, 'l') === 'relampago' ? 'flyer' : 'brawler', stepFps: game.settings.stopMotion, raised: this.def.raised, persona: this.charKey });
    this.P = personaOf(this.charKey); this.borrowMove(null);
    this.sig = new SigState(); this.taunt = null; this.combo = { n: 0, t: 0 }; this.fin = null; this.sunk = false; this.sink = 0; this.bubble = null;
    this.ragdoll = new Ragdoll(game.phys, this.anim, this, { girth: this.def.girth ?? 0.95 });
    this._measureRig();
    this._resetPunch();

    // player-colour ring under the feet (readability, BombSquad-style)
    const ring = new THREE.Mesh(GEO.torus(0.52, 0.045, 8, 40), solid({ color: this.color, roughness: 0.6, emissive: this.color, emissiveIntensity: 0.25 }));
    ring.rotation.x = -Math.PI / 2;
    this.ring = ring;
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), game.blobShadowMat.clone());
    blob.rotation.x = -Math.PI / 2;
    this.blob = blob;
    game.scene.add(ring, blob);
    // power-up state visuals (procedural, clay-lit): shield bubble, ice shell, curse orb
    const fx = (this.fx = new THREE.Group());
    this.shieldMesh = new THREE.Mesh(GEO.ico(0.95 * this.scale, 3), solid({ color: 0x8fd2ff, roughness: 0.25, transparent: true, opacity: 0.28, emissive: 0x2f7fc0, emissiveIntensity: 0.35, depthWrite: false }));
    this.shieldMesh.position.y = 0.95;
    this.iceMesh = new THREE.Mesh(GEO.ico(0.85 * this.scale, 1), solid({ color: 0xcdeeff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false }));
    this.iceMesh.scale.set(0.85, 1.25, 0.85); this.iceMesh.position.y = 0.9;
    this.curseMesh = new THREE.Mesh(GEO.ico(0.16, 2), solid({ color: 0x8b52c4, roughness: 0.6, emissive: 0x5a1f9a, emissiveIntensity: 0.6 }));
    this.curseMesh.position.y = 2.25;
    fx.add(this.shieldMesh, this.iceMesh, this.curseMesh);
    fx.children.forEach((m) => { m.visible = false; });
    game.scene.add(fx);

    this.hp = TUNE.hp;
    this.lives = 0;
    this.state = 'out';
    this.yaw = 0; this.turn = newTurnState(0);
    this.gear = 0; this.runGas = 0; this.speedSm = 0; this.skid = 0; this.idleT = 0; this.grabT = -1; this.grabCD = 0;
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
    this.effects = new EffectSet();
    this.lastHitBy = null; this.lastHitT = -99;
    this.emo = { grudge: 0, gloat: 0, laugh: 0, surprise: 0, grudgeOn: null };   // face reactions (seconds left)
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
    const b = g.items.spawnBomb(this, 'normal'), whole = g.slap?.on && !this.colossus && this.invuln <= 0;
    const c = this.center(_v2); if (whole) { b.T = { ...b.T, ...FEEL.curse }; this._breaks('ice', c); this.hp = 0; if (this.state !== 'ko' || !this.dying) this.knockout({ x: 0, y: 6, z: 0 }, 1.6, true, 'blast'); }      // and there is nothing left of him
    b.body.setTranslation({ x: c.x, y: c.y, z: c.z }, true);
    b.owner = this;
    g.items.explode(b);
  }

  _makeBody(pos) {
    if (this.game.ode) return this._makeOdeBody(pos);
    const W = this.game.phys.world;
    const d = RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).lockRotations().setCcdEnabled(true).setLinearDamping(0.05);
    this.body = W.createRigidBody(d);
    const cd = RAPIER.ColliderDesc.capsule(TUNE.capsuleHalf, TUNE.capsuleR).setFriction(0).setRestitution(0)
      .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setDensity(260 * this.def.mass).setCollisionGroups(GROUPS.fighter);
    this.collider = this.game.phys.own(W.createCollider(cd, this.body), { kind: 'fighter', fighter: this });
  }

  // ---- ODE mode (?ode=1): the body is Ballistica's spaz (head, torso, pelvis, roller ball, stand
  // body) in ODE (third_party/ode/glue/spaz_core.cpp). this.body is a proxy with the Rapier calls
  // the rest of the game uses; a kinematic Rapier capsule follows the spaz so props, bombs, rays and
  // the ragdoll still meet it. Knock-outs still hand over to the Rapier ragdoll for now.
  _makeOdeBody(pos) {
    const g = this.game, W = g.phys.world;
    this.kin = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z));
    const cd = RAPIER.ColliderDesc.capsule(TUNE.capsuleHalf, TUNE.capsuleR).setFriction(0).setRestitution(0).setCollisionGroups(GROUPS.fighter);
    this.collider = g.phys.own(W.createCollider(cd, this.kin), { kind: 'fighter', fighter: this });
    this.odeI = g.ode.addSpaz(pos.x, pos.y - TUNE.centerY - 0.6, pos.z, 0);
    g.ode.turnMult(this.odeI, TUNE.assist.turn);
    this.odeOn = true;
    this.os = g.ode.read(this.odeI);
    this.body = new OdeBody(this);
    this.body.setEnabled(false);
  }

  /** put the spaz upright at its current spot, facing this.yaw (Stand(); angle turns local +z) */
  _odeStand() {
    if (!this.odeI && this.odeI !== 0) return;
    const t = this.body.translation();
    this.game.ode.stand(this.odeI, t.x, t.y - TUNE.centerY - 0.58, t.z, this.yaw * 180 / Math.PI);
    if (!this.odeOn) this.game.ode.setEnabled(this.odeI, false);
    this.os = this.game.ode.read(this.odeI, this.os);
  }

  /** before an ODE step: hand the stick and state to the spaz */
  _odeIn() {
    const o = this.game.ode, i = this.odeI, inp = this.input, stun = this.stun > 0 || this.state !== 'normal';
    if (this.wings && !this.grounded) { const [lr, ud] = stick(inp.mx, inp.mz); o.input(i, stun ? 0 : lr, stun ? 0 : ud, 1, this.buffs.frozen > 0); } else o.input(i, stun ? 0 : inp.mx, stun || this.wings ? 0 : -inp.mz, inp.walk ? 0 : 1, this.buffs.frozen > 0);
    if (this.holding?.kind !== 'fighter') o.holding(i, !!this.holding);
    o.frozen(i, this.buffs.frozen > 0);
  }

  /** after an ODE step: read the spaz back, then this fighter's own 8 ms Ballistica step */
  _odeOut() {
    const s = (this.os = this.game.ode.read(this.odeI, this.os));
    const yawOf = (q) => { const [w, x, y, z] = q; return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); };
    const T = this.turn;
    T.torso = yawOf(s.torso.q); T.head = yawOf(s.head.q); T.pelvis = yawOf(s.pelvis.q);
    T.runGas = s.runGas; T.balance = s.balance; T.nx = s.lrNorm; T.nz = -s.udNorm;
    T.punchX = s.punchDir[0]; T.punchZ = s.punchDir[1]; T.wT = s.avel[1];
    this.yaw = T.torso; this.yawRate = s.avel[1];
    if (this.state === 'normal') this._bsStep();
  }

  /** the kinematic capsule follows the spaz (called before the Rapier step) */
  _odeSync() {
    if (this.odeI !== undefined) this._odeLimbs();
    if (!this.odeOn || this.state !== 'normal') return;     // capsule is disabled with the spaz
    const t = this.body.translation(), k = this.kin.translation();
    // a teleport (spawn, get-up, MIZAN place) jumps; only real motion sweeps (and pushes props)
    if (Math.hypot(t.x - k.x, t.y - k.y, t.z - k.z) > 1) this.kin.setTranslation({ x: t.x, y: t.y, z: t.z }, true);
    else this.kin.setNextKinematicTranslation({ x: t.x, y: t.y, z: t.z });
  }

  /** ODE: limp (knocked out, or held by someone) -> the arms and legs hang on a ragdoll that
   * follows the ODE core; standing again -> the animator has them back */
  _odeLimbs() {
    const limp = this.alive && (this.state === 'ko' || !!this.heldBy);
    const R = this.ragdoll;
    if (limp && !R.active) {
      this.model.updateMatrixWorld(true);
      const v = this.os.vel;
      R.activate({ x: v[0], y: v[1], z: v[2] });
      R.pinCore((name) => this.os[name]);
    } else if (!limp && R.active && R.pinned) R.deactivate();
    if (R.pinned) R.follow();
  }

  get pos() { const t = this.body.translation(); return _v.set(t.x, t.y - TUNE.centerY, t.z); }
  get alive() { return this.state === 'normal' || this.state === 'ko' || this.state === 'ledge' || this.state === 'ride'; }
  /** hanging on the rim or on a giant: the body is parked and placed by hand (ledge.js, climb.js) */
  get parked() { return this.state === 'ledge' || this.state === 'ride'; }
  get footY() { return TUNE.centerY; }
  center(out = new THREE.Vector3()) {
    if (this.ragdoll.active && !this.ragdoll.pinned) return this.ragdoll.center(out);
    const t = this.body.translation(); return out.set(t.x, t.y, t.z);
  }
  forward(out = new THREE.Vector3()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  setVisible(v) { this.model.visible = v; this.ring.visible = v; this.blob.visible = v; this.fx.visible = v; }

  spawn(p, yaw = 0) {
    this.grip = null; this.gripN = 0; this.edge = null; this.ride = null; this.reach = null; this.climbT = -9; this.hands = new Hands(); this.lastHow = null; this.jolt = null; this.trailT = 0;
    this.state = 'normal';
    this.hp = TUNE.hp;
    this.ragdoll.deactivate();
    this.body.setEnabled(true);
    this.body.setTranslation({ x: p.x, y: p.y + TUNE.centerY, z: p.z }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    if (this.odeI !== undefined) this.game.ode.dead(this.odeI, false);
    this.yaw = yaw; resetTurn(this.turn, yaw); this.turn.balance = 0; this.turn.runGas = 0; this._odeStand(); this._resetPunch(); this.velSm = null; this.gear = 0; this.runGas = 0; this.speedSm = 0; this.grabT = -1; this.stun = 0; this.koT = 0; this.action = null;
    this.invuln = TUNE.invuln;
    this.clay.clear();
    this.holding = null; this.heldBy = null; this.swing = null;
    if (!this.colossus && this.sig.k !== SIG) this.mega(false); this.sig.reset(); this.taunt = null; this.combo = { n: 0, t: 0 }; this.fin = null; this.sunk = false; this.sink = 0; this.bubble = null; this.sulkT = null; this.anim.hideHand = null; this.anim.faces.clear(); this.anim.dangle.reset();
    this.buffs = Fighter.freshBuffs();   // a new spaz starts with nothing
    this.effects.clear();
    this.setVisible(true);
    this.anim.squashV = 4;
    this.game.vfx.puff(p.x, p.y + 0.3, p.z, { count: 12, color: 0xf4ecd8, size: 0.35, speed: 2.2 });
    this.game.audio.play('powerup_spawn', { pos: p, vol: 0.6 });
  }

  /** STOLEN MOVES (twists.js): fight with another fighter's signature, wind-up and all; null = your own again */
  borrowMove(key) {
    const own = this.P, k = key && SIGNATURES[key] ? key : this.ownSig, Q = personaOf(k);
    this.sigKey = k; this.S = (this.colossus || this.bigMove ? MEGAS : SIGNATURES)[k] || SIGNATURES.titan; this.anim.P = k === this.ownSig ? own : { ...own, charge: Q.charge, go: Q.go };
  }

  /** somebody's head is on him (heads.js): that one's big move is his; big: the colossal one. null: his own again */
  wearMove(key, big = false) { const was = !!this.bigMove; this.bigMove = !!key && big; if (was !== this.bigMove && !this.colossus) this.mega(this.bigMove); this.borrowMove(key); }
  /** his move is a colossal one: he is a giant, or wears a giant's head */
  get isMega() { return !!(this.colossus || this.bigMove); }
  /** he became a giant, or stopped being one: his signature becomes the colossal one and back (mega.js) */
  mega(on) {
    on = on || !!this.bigMove;
    const q = this.sig, u = q.u; if (q.phase === 'go') { q.end(); this.S.end?.(this, this.game, u); } q.k = on ? MEGA : SIG; q.reset(on ? MEGA.first : 3); this.sigSpot = null; this.sigTo = null;
    this.S = (on ? MEGAS : SIGNATURES)[this.sigKey] || this.S; this.anim.hideHand = null;
  }

  // ------------------------------------------------------------------ fixed-step update
  step(dt) {
    const g = this.game;
    const gr = this.effects.mod('grav');                      // MOON CLAY: part of the pull is given back while he is in the air
    if (gr < 1 && this.alive && !this.grounded && !this.heldBy && !this.bubble && !(this.ragdoll.active && !this.ragdoll.pinned)) { const v = this.body.linvel(), up = 20 * (1 - gr) * dt; if (Math.abs(v.y) > 0.3) { if (this.odeI !== undefined) g.ode.addVel(this.odeI, 0, up, 0); else this.body.setLinvel({ x: v.x, y: v.y + up, z: v.z }, true); } }
    this.punchCD -= dt; this.jumpCD -= dt; this.invuln -= dt; this.stun -= dt;
    this.reachK = this.effects.mod('reach'); this.bodyPad = Math.max(0, this.effects.mod('size') - 1) * 0.3;      // how far his arms go, how much more of him there is to hit
    { const e = this.emo; e.grudge = Math.max(0, e.grudge - dt); e.gloat = Math.max(0, e.gloat - dt); e.laugh = Math.max(0, e.laugh - dt); e.surprise = Math.max(0, e.surprise - dt); }
    const B = this.buffs;
    B.gloves -= dt; B.bombs -= dt;
    if (B.typeT > 0 && (B.typeT -= dt) <= 0) B.type = 'normal';
    this.bombCap = this.game.settings.fistsOnly || this.game.opt?.bombs === 0 ? 0 : Math.max(B.bombs > 0 ? 3 : 1, this.game.opt?.bombs || 1) + 2 * (this.C?.bombs || 0);   // fists-only rule: no bombs
    if (g.slap?.on) this._wears(dt);
    if (B.frozen > 0) { this._crackIce(); B.frozen -= dt; Object.assign(this.input, { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false }); }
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

    if (this.odeI !== undefined && !this.parked && g.ode.impact) this._bump(g.ode.impact(this.odeI));
    this.combo.t -= dt;
    if (this.state === 'normal') this._sigStep(dt, pressed);
    if (this.state === 'normal') this._stepNormal(dt, pressed, released);
    else if (this.state === 'ko') { if (this.odeI !== undefined) this._stepKOOde(dt); else this._stepKO(dt, pressed); }
    // falling off the world
    if (this.alive) {
      const c = this.center(_v2);
      if (c.y < g.arena.killY) this.eliminate('fall');
    }
    this.prev = { ...inp };
  }

  /** in the ice of a bomb every new press cracks it (freeze tag's ice, 999 s, is only for friends to break) */
  _crackIce() {
    const inp = this.input, g = this.game, B = this.buffs, on = inp.jump || inp.punch || inp.grab || inp.bomb, was = this.iceHeld; this.iceHeld = on;
    if (!on || was || B.frozen > 60 || this.state !== 'normal') return;
    B.frozen -= 0.42; this.anim.squashV += 1.2; const c = this.center(new THREE.Vector3()), out = B.frozen <= 0;
    g.vfx.chunks(c.x, c.y + 0.2, c.z, 0xcdeeff, out ? 14 : 2); g.audio.play(out ? 'crate_break' : 'crate_hit', { pos: c, vol: out ? 0.8 : 0.35, pitch: out ? 1.4 : 2 });
    if (out) g.log('ice_broken', { who: this.name });
  }
  /** what he has from a box: a shield leaks, and everything says so before it is over (feel.js) */
  _wears(dt) {
    const g = this.game, B = this.buffs; if (B.shield > 0 && B.shield < 1e5 && (B.shield -= FEEL.shield * dt) <= 0) { B.shield = 0; g.onFeel?.('shieldDown', this); }
    const W = (this.worn ||= {}); for (const k of ['gloves', 'bombs', 'typeT']) { const on = B[k] > 0; if (W[k] && !on) g.onFeel?.('over', this, k === 'typeT' ? W.type : k); W[k] = on; } if (B.typeT > 0) W.type = B.type;
    if (B.frozen > 0 && B.frozen < 60 && this.alive && !this.dying) { let hard = false; if (this.odeI !== undefined) hard = g.ode.shattered(this.odeI); else { const vy = this.body.linvel().y; hard = this.grounded && this._iceVy < -FEEL.ice.slam; this._iceVy = vy; } if (hard) this._iceBreaks({ x: 0, y: 2, z: 0 }, this.lastHitBy && g.time - this.lastHitT < 8 ? this.lastHitBy : null); }
  }
  /** in pieces: how = which ones (feel.js parts) */
  _breaks(how, at) { const g = this.game; this.burstAt = at; g.log('burst', { who: this.name, how }); g.onFeel?.('burst', this, at, how); }
  /** the ice has broken, and he was in it */
  _iceBreaks(dv, by) {
    const g = this.game, c = this.center(new THREE.Vector3()); this.buffs.frozen = 0; if (this.odeI !== undefined) g.ode.frozen(this.odeI, false);
    this.hp = 0; if (by && by !== this) { this.lastHitBy = by; this.lastHitT = g.time; this.lastHow = 'ice'; } g.log('ice_shatter', { who: this.name, by: by?.name }); this._breaks('ice', c); this.knockout(dv, 1.6, true, 'ice');
  }
  /** signature move, taunt, bubble: what the hands are busy with (signature.js) */
  _sigStep(dt, pressed) {
    const g = this.game, inp = this.input, q = this.sig, S = this.S;
    if (this.bubble) { const m = inp.jump || inp.punch; if (m && !this.bubble.held) { this.bubble.mash++; this.anim.squashV += 1.5; } this.bubble.held = m; Object.assign(inp, { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false, taunt: false }); }
    const can = this.stun <= 0 && !this.holding && !this.heldBy && !this.bubble && this.buffs.frozen <= 0;
    const was = q.phase, t0 = q.t; q.cd -= dt * (this.effects.mod('sigRate') - 1);   // SHOWTIME: the wait runs faster
    const ev = q.step(dt, { held: inp.punch && !this.enemy && !g.plain, ok: can && this.grounded && !this.taunt && !(this.punchSteps > 0) && !this.kitQ && !(this.kitA && !this.kitA.done) && !(this.headless && !this.hats?.length), can, dur: S.dur });
    if (ev === 'charge') { this.sigYaw = null; g.audio.play('windmill_creak', { pos: this.body.translation(), vol: 0.9, pitch: 1.5 }); this.anim.faces.push(this.P.face.charge, SIG.max, 6); if (this.isMega) { this.sigSpot = null; g.ui?.toast?.(this, S.name + '!', 'mega'); g.audio.play('windmill_creak', { pos: this.body.translation(), vol: 1, pitch: 0.7 }); g.log('mega_wind', { who: this.name, move: this.sigKey }); } }
    else if (ev === 'cancel') { this.anim.faces.clear(); g.log('sig_cancel', { who: this.name }); }
    else if (ev === 'fire') {
      this.anim.faces.clear(); this.anim.faces.push(this.P.face.go, S.dur + 0.2, 6);
      this.stats.sigs = (this.stats.sigs || 0) + 1; g.sigs.counts[this.sigKey] = (g.sigs.counts[this.sigKey] || 0) + 1;
      if (this.colossus) g.climbs.shake(this, MEGA.shake); else if (!g.mini || !this.isBot) g.ui?.toast?.(this, S.name + '!', 'sig');
      g.log('sig', { who: this.name, move: this.sigKey, u: +q.u.toFixed(2), mega: this.isMega });
      this.action = null; if (this.isMega && g.arena.slabs) g.arena.slabs.mega(this, S.mark?.(this, g) || []); S.start?.(this, g, q.u);
    } else if (ev === 'end') S.end?.(this, g, q.u);
    if (q.phase === 'charge') S.aim?.(this, g, dt);
    if (was === 'go' && ev !== 'end') {
      if (!can && !this.sunk) { q.end(); S.end?.(this, g, q.u); }       // hit out of it
      else {
        if (S.beats) S.beats.forEach((b, i) => { if (t0 < b && q.t >= b) S.beat(this, g, i, q.u, land); });
        if (S.step?.(this, g, dt, q.t, q.u, land)) { q.end(); S.end?.(this, g, q.u); }
      }
    }
    if (q.phase) {
      const k = q.phase === 'charge' ? SIG.slow : S.root ? 0 : S.steer ?? 0.4;
      inp.mx *= k; inp.mz *= k; inp.jump = inp.punch = inp.grab = inp.bomb = false;
      this.prev.punch = true;                                              // letting go is not a new punch
    }
    // taunt: a promise you cannot keep if someone hits you
    if (pressed('taunt') && !this.taunt && can && g.kits.quick(this)) { /* TAUNT is his quick move when it is ready (kits.js) */ }
    else if (pressed('taunt') && !this.taunt && can && this.grounded && !q.phase && !this.action) { this.taunt = { t: 0, dur: this.P.taunt.dur }; g.log('taunt', { who: this.name }); }
    if (this.taunt) {
      const T = this.taunt, a = T.t; T.t += dt;
      this._clipSfx(this.P.taunt, a, T.t);
      if (!can || Math.hypot(inp.mx, inp.mz) > 0.3 || inp.jump || inp.punch || inp.grab || inp.bomb || !this.grounded) this.taunt = null;
      else if (T.t >= T.dur) {
        this.taunt = null; this.stats.taunts++; q.hype(); this.kitCd = Math.max(0, (this.kitCd || 0) - 2); g.audio.play('crowd_cheer', { pos: this.body.translation(), vol: 0.35 }); g.log('taunt_done', { who: this.name });
        const c = this.center(new THREE.Vector3());
        g.vfx.stars({ x: c.x, y: c.y, z: c.z }, 7);
        for (const o of g.fighters) if (o !== this && o.state === 'normal' && o.center(_v).distanceTo(c) < 6) { o.emo.grudge = 3; o.emo.grudgeOn = this; }
      }
    }
  }
  _clipSfx(C, a, b) { if (C?.sfx) for (const [t, ev, pitch, vol] of C.sfx) if (a <= t && b > t) this.game.audio.play(ev, { pos: this.body.translation(), pitch, vol }); }
  headPos(out) { return this.anim.bones.head.getWorldPosition(out); }
  handPos(S, out) { return this.anim.bones['hand' + S].getWorldPosition(out); }
  /** turn on the spot, now (after a teleport) */
  faceNow() { resetTurn(this.turn, this.yaw); }

  _stepNormal(dt, pressed, released) {
    const g = this.game, b = this.body;
    const t = b.translation(), v = b.linvel();
    // ground probe (exclude own capsule)
    const hit = g.phys.world.castRay(new RAPIER.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 }), TUNE.centerY + 0.12, true,
      undefined, groups(G.SENSOR, G.WORLD | G.PROP | G.FIGHTER | G.RAGDOLL | G.BOMB), undefined, b);
    const wasGrounded = this.grounded;
    this.grounded = this.odeI !== undefined ? this.os.footing > 0 : !!hit && v.y < 4.5;
    this.airT = this.grounded ? 0 : this.airT + dt;
    if (this.grounded && !wasGrounded && this.prevVy < -3.5) {
      this.anim.landed(-this.prevVy); g.arena.slabs?.dip(t.x, t.z, -this.prevVy, this._sz || 1);
      g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: Math.min(14, 4 + (-this.prevVy | 0)), color: 0xd9c49a, size: 0.22, speed: 1.6, flat: true });
      g.audio.play(this.prevVy < -9 ? 'land_heavy' : 'land', { pos: t, vol: clamp(-this.prevVy / 12, 0.3, 1) });
      g.log('land', { who: this.name, speed: +(-this.prevVy).toFixed(1), ko: false, spawn: this.invuln > 0 });
      if (-this.prevVy >= FLAT.minSpeed) this._flatten(-this.prevVy);
    }
    this.prevVy = v.y;

    if (this.odeI !== undefined) this._odeLocomotion(dt, pressed, t, v);
    else this._rapierLocomotion(dt, pressed, t, v);

    // --- actions
    if (this.action) {
      this.actionT += dt;
      const dur = { punch: PUNCH.steps * PUNCH.step, throw: 0.36 }[this.action] ?? 0.3;
      if (this.actionT > dur) this.action = null;
    }
    if (this.stun > 0 || this.sig.phase === 'go') return;
    // our rule (as in the ragdoll hold): picked up awake, a punch hurts the holder, who drops you
    // (spaz.py: any damage makes a spaz drop what it holds)
    if (this.heldBy && pressed('punch')) {
      const h = this.heldBy, hc = h.body.translation();
      g.audio.play('punch_hit', { pos: hc, vol: 0.7 });
      g.vfx.impact(hc.x, hc.y + 0.9, hc.z, 60);
      h.takeHit(40, { x: 0, y: 0.5, z: 0 }, this, 'punch');
      if (h.holding?.ent === this) h.dropHeld();
      return;
    }
    // Ballistica: with something in hand, punch, pick-up and bomb ALL throw it (SetPunchPressed /
    // SetPickupPressed / SetBombPressed -> Throw)
    this.punchBuf = (this.punchBuf ?? 0) - dt;
    if (pressed('punch')) { if (this.holding) this.throwHeld(false); else this.punchBuf = 0.18; }      // a press a little early still counts, once
    if (pressed('jump')) this.jumpAt = g.time;
    if (this.punchBuf > 0 && this.punchCD <= 0 && !this.holding && !g.stunts.soon(this)) { this.punchBuf = 0; if (this.arm) g.arms.swing(this); else if (!g.stunts.tryKick(this) && !g.kits.attack(this)) this._startPunch(); }
    // pick-up (SetPickupPressed): the grab sphere exists for one step, 8 steps (64 ms) after the press;
    // the next press is possible after kPickupCooldown + delay = 44 steps (352 ms)
    this.grabCD -= dt;
    if (this.colossus) { if (pressed('grab') && !this.sig.phase) (this.reach ??= new Reach()).start(); }        /* a giant's hand is another thing: it plucks people off him (climb.js) */
    else if (pressed('grab')) { if (this.holding) this.throwHeld(false); else if (this.arm) g.arms.toss(this); else if (this.grabCD <= 0) { this.hands.press(g.time); this.grabPressT = g.time; this.grabT = 0.064; this.grabCD = 0.352; this.action = 'grabReach'; this.actionT = 0; } }
    if (this.grabT >= 0) { this.grabT -= dt; if (this.grabT < 0 && !this.holding) this._tryGrab(); }
    if (pressed('bomb')) {
      if (this.holding) this.throwHeld(true);
      else if (!this.holding && (this.buffs.mines > 0 || this.bombsOut < this.bombCap)) {
        // drop_bomb: land mines are used first and don't take a bomb slot
        const type = this.buffs.mines > 0 ? 'land_mine' : this.buffs.type;
        if (type === 'land_mine') this.buffs.mines--;
        const bomb = g.items.spawnBomb(this, type);
        this.hold({ kind: 'item', ent: bomb });   // in hand; press again (or punch/grab) to throw
        this.stats.bombs++; g.match?.rules?.onBomb?.(this, bomb);
      }
    }
  }

  _rapierLocomotion(dt, pressed, t, v) {
    const g = this.game, b = this.body;
    // --- locomotion (Ballistica roller-ball run, see TUNE)
    let mx = this.stun > 0 ? 0 : this.input.mx, mz = this.stun > 0 ? 0 : this.input.mz;
    const mag = Math.min(1, Math.hypot(mx, mz));
    const k8 = dt / 0.008;                                     // per-8ms-step rates -> this step
    let walkScale = 1, speedScale = 1, vyB = v.y;
    if (this.grounded) {
      if (vyB < 0) { vyB *= 2; walkScale = 1 - vyB * TUNE.downhillBoost; }
      else { speedScale = walkScale = Math.max(0, 1 - vyB * TUNE.uphillSlow); vyB = 0; }
    }
    const spd = Math.hypot(v.x, vyB, v.z) * speedScale;
    const sm = Math.pow(spd > this.speedSm ? TUNE.smoothUp : TUNE.smoothDown, k8);
    this.speedSm = sm * this.speedSm + (1 - sm) * spd;
    // --- Ballistica 8 ms steps: filtered stick + run gas + balance + body turning (spazTurn.js),
    // then punch momentum, synthetic fist and punch region (_bsStep)
    this._bsAcc += dt;
    while (this._bsAcc >= PUNCH.step) {
      this._bsAcc -= PUNCH.step;
      const tv = b.linvel();
      turnStep(this.turn, { mx, mz, run: this.input.walk ? 0 : 1, holding: !!this.holding, footing: this.grounded,
        knockout: false, recentThrow: !!(this.lastThrow && g.time - this.lastThrow.t < 0.2), speed: Math.hypot(tv.x, tv.y, tv.z) });
      this.yaw = this.turn.torso; this.yawRate = this.turn.wT;
      this._bsStep();
    }
    this.runGas = this.turn.runGas;
    this.gear = Math.min(1, this.speedSm / TUNE.gearUpSpeed);
    // the motor drives along the filtered direction (ud_norm_ / lr_norm_), not the raw stick
    let maxSpd = TUNE.ballR * (walkScale * TUNE.walkSpeed + this.gear * this.runGas * TUNE.runSpeedAdd) * this.def.speed;
    const dx = this.turn.nx * maxSpd, dz = this.turn.nz * maxSpd;
    // motor (ground only); idle brakes add (1 - min(1, 5|stick|)^3) * (1 - runGas) of brake force
    const idle = 1 - Math.pow(Math.min(1, mag * 5), 3);
    const acc = (this.grounded ? (g.arena.slabs?.grip ?? 1) * (TUNE.motorAccel + TUNE.brakeIdle * idle * (1 - this.runGas)) : TUNE.accelAir) * dt;
    let ex = dx - v.x, ez = dz - v.z;
    const el = Math.hypot(ex, ez);
    if (this.stun <= 0 && el > acc) { ex *= acc / el; ez *= acc / el; }
    if (this.stun > 0) { ex = 0; ez = 0; }
    this.idleT = mag < 0.05 && !this.action && !this.holding && this.grounded && this.stun <= 0 ? this.idleT + dt : 0;
    // skid: stick pushed hard against a fast run -> a comedy skid (animation + dust)
    const along = (v.x * mx + v.z * mz) / (Math.hypot(v.x, v.z) * mag || 1);
    this.skid = this.grounded && mag > 0.5 && Math.hypot(v.x, v.z) > 4 && along < -0.3 ? 0.25 : Math.max(0, (this.skid || 0) - dt);
    if (this.skid > 0.2 && rnd() < dt * 30) g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 2, color: 0xd9c49a, size: 0.18, speed: 1.0, flat: true });
    if (!this.velSm) this.velSm = { x: v.x, y: v.y, z: v.z };
    { const a = 1 - Math.exp(-dt / 0.12); this.velSm.x += (v.x - this.velSm.x) * a; this.velSm.y += (v.y - this.velSm.y) * a; this.velSm.z += (v.z - this.velSm.z) * a; }
    let vy = v.y;
    // --- jump (buffered + coyote time)
    if (pressed('jump')) this.jumpBuf = TUNE.jumpBuffer;
    this.jumpBuf -= dt;
    if (this.wings) { this.jumpBuf = 0; ez = -v.z; if (pressed('jump') && !this.grounded && g.sky.beat(this, t, v)) return; if (pressed('jump')) this.jumpBuf = TUNE.jumpBuffer; }
    if (this.jumpBuf > 0 && this.jumpCD <= 0 && this.airT < TUNE.coyote && this.stun <= 0) {
      vy = TUNE.jumpV * (partOf(this.charKey, 'l') === 'relampago' ? 1.1 : 1.0);
      this.jumpBuf = 0; this.jumpCD = TUNE.jumpCD; this.airT = 1;
      this.anim.jumped();
      g.audio.play('jump', { pos: t, vol: 0.7 }); g.audio.play('effort_grunt', { who: voiceOf(this), pos: t, vol: 0.28, pitch: 1.2, chance: 0.35 });
      g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 5, color: 0xd9c49a, size: 0.16, speed: 1.2, flat: true });
    }
    b.setLinvel({ x: v.x + ex, y: vy, z: v.z + ez }, true);
  }

  /** ODE mode: the spaz moves itself (roller motor, brakes, stand body); here only the game side */
  _odeLocomotion(dt, pressed, t, v) {
    const g = this.game;
    const mx = this.stun > 0 ? 0 : this.input.mx, mz = this.stun > 0 ? 0 : this.input.mz, mag = Math.min(1, Math.hypot(mx, mz));
    this.runGas = this.os.runGas;
    this.speedSm = this.os.speedSmoothed;
    if (TUNE.assist.rate > 0 && mag > 0.15 && this.grounded && this.stun <= 0 && this.state === 'normal' && !this.heldBy) {
      const A = TUNE.assist, dx = mx / mag, dz = mz / mag, along = v.x * dx + v.z * dz;
      const sp = Math.max(A.speed * mag * (this.effects?.mod?.('move') ?? 1), along);
      let ax = (dx * sp - v.x) * (1 - Math.exp(-A.rate * dt)), az = (dz * sp - v.z) * (1 - Math.exp(-A.rate * dt));
      const l = Math.hypot(ax, az); if (l > A.cap) { ax *= A.cap / l; az *= A.cap / l; }
      g.ode.addVel(this.odeI, ax, 0, az);
    }
    this.gear = Math.min(1, this.speedSm / TUNE.gearUpSpeed);
    this.idleT = mag < 0.05 && !this.action && !this.holding && this.grounded && this.stun <= 0 ? this.idleT + dt : 0;
    const along = (v.x * mx + v.z * mz) / (Math.hypot(v.x, v.z) * mag || 1);
    this.skid = this.grounded && mag > 0.5 && Math.hypot(v.x, v.z) > 4 && along < -0.3 ? 0.25 : Math.max(0, (this.skid || 0) - dt);
    if (this.skid > 0.2 && rnd() < dt * 30) g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 2, color: 0xd9c49a, size: 0.18, speed: 1.0, flat: true });
    if (!this.velSm) this.velSm = { x: v.x, y: v.y, z: v.z };
    { const a = 1 - Math.exp(-dt / 0.12); this.velSm.x += (v.x - this.velSm.x) * a; this.velSm.y += (v.y - this.velSm.y) * a; this.velSm.z += (v.z - this.velSm.z) * a; }
    // jump: SetJumpPressed pushes the roller ball down for jump_steps; spaz.py cools down 250 ms
    // jump buffer (game feel): a press up to TUNE.odeJumpBuffer before landing still jumps on touchdown;
    // an airborne press no longer burns the 250 ms cooldown
    // a press waits for 3 frames of footing: fired on the landing frame itself the landing impact eats
    // most of the push (measured: 0.18 m rise instead of 0.47 m; 2 frames still weak after a 1.4 m drop)
    this.groundT = this.grounded ? (this.groundT || 0) + dt : 0;
    if (this.wings && pressed('jump')) g.sky.beat(this, t, v);
    if (pressed('jump')) { this.jumpBuf = TUNE.odeJumpBuffer; this.jumpBufAir = !this.grounded; }
    if (this.jumpBuf > 0 && this.grounded && this.groundT >= TUNE.odeJumpSettle && this.jumpCD <= 0 && this.stun <= 0) {
      this.jumpBuf = 0;
      g.ode.jump(this.odeI);
      this.jumpCD = TUNE.jumpCD;
      // a buffered press springs off the landing squash: the clay rebound hop (measured ~0.6-0.85 m vs 0.47 m;
      // chained hops level off, they do not grow). Show it: extra stretch, a ring of dust, a higher 'jump'
      const rebound = this.jumpBufAir && this.groundT < 0.2; this.jumpBufAir = false;
      if (rebound) { this.anim.jumped(); g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 9, color: 0xe8d3a8, size: 0.2, speed: 2.2, flat: true }); g.log('rebound_hop', { who: this.name }); }
      if (this.grounded) {
        this.anim.jumped();
        g.audio.play('jump', { pos: t, vol: 0.7, pitch: rebound ? 1.25 : 1 }); g.audio.play('effort_grunt', { who: voiceOf(this), pos: t, vol: 0.28, pitch: 1.2, chance: 0.35 });
        g.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 5, color: 0xd9c49a, size: 0.16, speed: 1.2, flat: true });
      }
    }
    this.jumpBuf = (this.jumpBuf || 0) - dt;
  }

  _resetPunch() {
    this.aVelSm = 0; this.yawRate = 0; this.prevYaw = this.yaw ?? 0; this._bsAcc = 0;
    this.pmAng = 0; this.pmAngD = 0; this.pmLin = 0; this.pmLinD = 0;
    this.punchDir = { x: Math.sin(this.yaw ?? 0), z: Math.cos(this.yaw ?? 0) };
    this.punchSteps = 0; this.punchMs = 0; this.punchRight = false;
    this.fist = this.fist || new THREE.Vector3(); this.fistL = this.fistL || new THREE.Vector3();
    this.fistV = this.fistV || new THREE.Vector3(); this.fistVel = this.fistVel || new THREE.Vector3(); this.fistValid = false;
  }

  _startPunch() {
    // SpazNode::SetPunchPressed: left or right is picked by the spin, random when barely turning
    this.action = 'punch'; this.actionT = 0; this.punchHit = new Set();
    this.punchSteps = PUNCH.steps; this.punchMs = 0; this.punchStartT = this.game.time;
    const K = this.combo, last = this.punchRight;
    K.n = K.t > 0 && !this.enemy ? K.n % 3 + 1 : 1; K.t = 0;
    this.punchRight = K.n > 1 ? !last : Math.abs(this.aVelSm) < 0.3 ? rnd() > 0.5 : this.aVelSm > 0;   // a combo swaps hands
    this.fin = K.n === 3 ? this.P.finisher : null;
    this.side = this.punchRight ? -1 : 1;
    this.punchCD = this.buffs.gloves > 0 ? PUNCH.cooldownGloves : PUNCH.cooldown; this.punchCD /= this.effects.mod('rate');
    if (this.fin) {      // the finisher shows itself first: a longer wind-up, then a step into it
      const w = COMBO.wind; this.punchMs = -w; this.actionT = -w; this.punchStartT += w; this.punchSteps += Math.round(w / PUNCH.step); this.punchCD = COMBO.cd;
      }
    if (K.n > 1 && K.on?.alive && this.grounded) {      // a combo steps in after the man it just hit: the last punch pushed him out of reach
      const c = this.body.translation(), o = K.on.center(_v2), dx = o.x - c.x, dz = o.z - c.z, gap = Math.hypot(dx, dz) || 1;
      if (gap < COMBO.reach && Math.abs(angleDiff(this.yaw, Math.atan2(dx, dz))) < 1.1) {
        const v = this.body.linvel(), s = clamp((gap - 0.62) / (this.fin ? 0.2 : 0.14), 0, COMBO.step);
        if (s > v.x * dx / gap + v.z * dz / gap) this.body.setLinvel({ x: dx / gap * s, y: v.y, z: dz / gap * s }, true);
        this.yaw = Math.atan2(dx, dz); this.turn.punchX = dx / gap; this.turn.punchZ = dz / gap;
      }
    }
    this.anim.faces.push(this.fin ? 'roar' : 'grit', this.fin ? 0.45 : 0.26, 3);
    this.stats.punches++;
    this.game.audio.play('punch_swing', { pos: this.body.translation(), vol: this.fin ? 0.9 : 0.55, pitch: this.fin ? 0.75 : 0.95 + 0.1 * K.n });
    this.game.audio.play('effort_grunt', { who: voiceOf(this), pos: this.body.translation(), vol: 0.45, chance: this.fin ? 0.9 : 0.25 });
  }

  /** map Ballistica torso-space units onto this rig (yaw frame, origin between the feet) */
  _measureRig() {
    const R = this.anim.rest, s = this.anim.baseScale;
    const sh = R.upperarmL.wp, el = R.forearmL.wp, wr = R.handL.wp;
    // drawn arm: the fitted full reach (0.53 from the shoulder) = our arm, wrist to fist included (+10 %)
    const k = (sh.distanceTo(el) + el.distanceTo(wr)) * 1.1 * s / PUNCH.reach;
    const kx = Math.abs(sh.x) * s / PUNCH.shoulder[0];
    this.visRig = { k, kx, sh: new THREE.Vector3(Math.abs(sh.x) * s, sh.y * s, sh.z * s), torsoY: sh.y * s - PUNCH.shoulder[1] * k, shZ: sh.z * s };
    // gameplay: Ballistica gives every character the same spaz body, so the fist path, reach and hit
    // region are the same for all of them. BODY = the first skeleton, on which every punch number was
    // tuned. The toy cast's short clay arms follow it and stretch to the fist (animator.js).
    const kb = BODY.k * s;
    this.rig = { k: kb, kx: BODY.kx * s, sh: new THREE.Vector3(BODY.sh[0] * s, BODY.sh[1] * s, 0), torsoY: BODY.sh[1] * s - PUNCH.shoulder[1] * kb, shZ: 0 };
  }
  /** Ballistica torso-space point -> our yaw-frame local point (metres) */
  _bsLocal(x, y, z, out) { const r = this.rig, q = this.reachK ?? 1; return out.set(x * r.kx * q, r.torsoY * Math.min(q, 1.25) + y * r.k, r.shZ + z * r.k * q); }   // reachK: a big body has long arms (COLOSSUS)
  /** yaw-frame local -> world */
  _toWorld(l, out) {
    const t = this.body.translation(), c = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    return out.set(t.x + l.x * c + l.z * sn, t.y - TUNE.centerY + l.y, t.z - l.x * sn + l.z * c);
  }
  _toLocal(w, out) {
    const t = this.body.translation(), c = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const dx = w.x - t.x, dz = w.z - t.z;
    return out.set(dx * c - dz * sn, w.y - (t.y - TUNE.centerY), dx * sn + dz * c);
  }

  /** one 8 ms Ballistica step: punch momentum, punch direction, synthetic fist, punch region */
  _bsStep() {
    const P = PUNCH, v = this.body.linvel();
    const avel = this.yawRate;
    this.aVelSm = 0.7 * this.aVelSm + 0.3 * avel;
    const aa = Math.min(25, Math.abs(avel));
    this.pmAngD += aa * 0.0004; this.pmAngD *= 0.965; this.pmAng += this.pmAngD; this.pmAng *= 0.92;
    if (aa < 5) this.pmAng *= 0.8 + 0.2 * (aa / 5);
    const vl = Math.hypot(v.x, v.y, v.z);
    this.pmLinD += vl * 0.004; this.pmLinD *= 0.95; this.pmLin += this.pmLinD; this.pmLin *= 0.96;
    if (vl < 5) this.pmLin *= 0.9 + 0.1 * (vl / 5);
    // punch direction: updated by turnStep (half-way toward the filtered stick, or the torso's facing)
    this.punchDir.x = this.turn.punchX; this.punchDir.z = this.turn.punchZ;
    // synthetic fist (spaz_pose.cc UpdateSyntheticFist_): torso-space target, per-step spring-damper
    const punching = this.punchSteps > 0, ms = this.punchMs * 1000;
    const m = this.punchRight ? -1 : 1, tgt = _fistT;
    if (punching && ms < 88) this._bsLocal(P.anticipate[0] * m, P.anticipate[1], P.anticipate[2], tgt);
    else if (punching) {
      // from the punching shoulder, pulled inward, lifted, then out along the punch direction
      this._bsLocal((P.shoulder[0] - P.inward) * m, P.shoulder[1] + P.lift, 0.05, tgt);
      if (this.fin) {      // each finisher travels its own way to the same place
        const p = clamp((ms - 88) / 80, 0, 1), k = this.rig.k, F = this.fin;
        if (F === 'uppercut') tgt.y += k * (-0.3 + 0.42 * p); else if (F === 'hammer') tgt.y += k * (0.4 - 0.5 * p);
        else if (F === 'hook') tgt.x += m * k * 0.34 * (1 - p); else if (F === 'backfist') tgt.x -= m * k * 0.34 * (1 - p);
      }
      this._toWorld(tgt, _fistW);
      { const q = P.reach * this.rig.k * (this.reachK ?? 1); _fistW.x += this.punchDir.x * q; _fistW.z += this.punchDir.z * q; }
      this._toLocal(_fistW, tgt);
    } else this._bsLocal(P.rest[0] * m, P.rest[1], P.rest[2], tgt);
    if (!this.fistValid) { this.fistL.copy(tgt); this.fistV.set(0, 0, 0); this.fistValid = true; }
    else { this.fistV.addScaledVector(_fistW.copy(tgt).sub(this.fistL), P.fistSpring).multiplyScalar(1 - P.fistDamp); this.fistL.add(this.fistV); }
    this._toWorld(this.fistL, this.fist);
    // fist velocity: the body's motion (incl. spin) plus the swing, in world space
    const c = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const t = this.body.translation();
    this.fistVel.set(v.x + this.fistV.x * c / P.step + this.fistV.z * sn / P.step - avel * (this.fist.z - t.z),
      v.y + this.fistV.y / P.step,
      v.z - this.fistV.x * sn / P.step + this.fistV.z * c / P.step + avel * (this.fist.x - t.x));
    if (!punching) return;
    this.punchSteps--; this.punchMs += P.step;
    if (ms > P.regionDelay * 1000) this._punchRegion(ms);
  }

  _punchRegion(ms) {
    const P = PUNCH, g = this.game, k = this.rig.k;
    const power = punchPower(ms);
    if (power <= 0) return;   // after 200 ms the region still exists but carries no force
    const c = _v3.copy(this.fist); c.y -= P.regionDrop * k;
    const r = P.regionR * k * (this.reachK > 1 ? 1 + (this.reachK - 1) * 0.9 : 1); if (this.reachK > 1.25) c.y -= 0.3 * (this.reachK - 1);
    const fdir = _v4.copy(this.fistVel); if (fdir.lengthSq() < 1e-6) fdir.set(this.punchDir.x, 0, this.punchDir.z); fdir.normalize();
    const torsoSpeed = this.body.linvel();
    const linear = Math.hypot(torsoSpeed.x, torsoSpeed.y, torsoSpeed.z) < 0.01 ? 0 : this.pmLin;
    const hit = (extra) => punchHit({ power, angular: this.pmAng, linear, gloves: this.buffs.gloves > 0, mult: this.def.power, ...extra });
    let first = this.punchHit.size === 0;
    const F = this.fin;
    if (g.match?.rules?.beastHit?.(c, r, this)) { this.punchHit.add('beast'); return; }      // his chin lies there (bebeast.js)
    if (!this.punchHit.has('machine') && (g.arena.venue?.hit(this, c.x, c.z, r, this.punchDir, F ? 1.3 : 1) || g.moments.hit(this, c.x, c.z, r, this.punchDir, F ? 1.6 : 1))) { this.punchHit.add('machine'); this.fin = null; }      // the arena's machine (machines.js)
    const lar = this.ropeT > g.time ? g.arena.venue?.S.M : null;      // fresh off the ropes: a lariat
    for (const o of g.fighters) {
      if (o === this || !o.alive || this.punchHit.has(o) || o.heldBy === this) continue;
      if (o.bodyDistance(c) - (o.bodyPad ?? 0) > r) continue;
      this.punchHit.add(o);
      if (catches(o, this, g.time)) { caught(g, o, this, F, this.punchDir); return; }        // he has my fist (catch.js)
      const h = hit();
      if (lar) { h.hp *= lar.power; h.koTime = Math.max(h.koTime, 0.7); this.ropeT = 0; g.log('lariat', { who: this.name, on: o.name }); g.ui?.toast?.(this, 'LARIAT!', 'combo'); g.camera.shake(0.4); }
      if (F) { h.hp *= COMBO.dmg; h.koTime = Math.max(h.koTime, COMBO.ko); }
      // RigidBody::ApplyImpulse: force along the fist's motion, y doubled, x1.8, for one step, on the
      // Ballistica body mass (1.392 kg for a whole spaz)
      const dv = new THREE.Vector3(fdir.x * h.force, fdir.y * h.force * 2, fdir.z * h.force).multiplyScalar(P.step / BS_MASS.fighter * TUNE.punchKnock * (F ? COMBO.knock : 1));
      if (F) { const l = Math.hypot(dv.x, dv.z) || 1, s = Math.max(l, 3.6 / Math.sqrt(Math.max(0.7, o.def.mass))); dv.x *= s / l; dv.z *= s / l; dv.y = Math.max(dv.y, F === 'uppercut' ? 4.6 : F === 'hammer' ? 1 : 2.4); }
      if (lar) { dv.x += this.punchDir.x * lar.push; dv.z += this.punchDir.z * lar.push; dv.y = Math.max(dv.y, 3.6); }
      // game feel (docs/GAME_FEEL.md, "Hits"): every landed punch visibly shoves. A standing jab used to move its
      // target 0.3 m/s, which read as the fist passing through. Floor on the horizontal push (heavier wrestlers move
      // less); shields and Kiln gifts still scale it in takeHit. Knock-outs keep the Ballistica impulse.
      if (h.koTime <= 0) {
        const hz = Math.hypot(dv.x, dv.z), floor = TUNE.punchShove * (1 + h.hp / 350) / Math.sqrt(Math.max(0.7, o.def.mass));
        if (hz < floor) { const ux = hz > 1e-4 ? dv.x / hz : this.punchDir.x, uz = hz > 1e-4 ? dv.z / hz : this.punchDir.z; dv.x = ux * floor; dv.z = uz * floor; }
      }
      o.takeHit(h.hp, dv, this, 'punch', { ko: h.koTime, at: c });
      this.combo.t = COMBO.chain; this.combo.on = o; if (F) g.cards.touch(this, o, 1);
      this.anim.faces.push(F ? this.P.face.land : 'evil', F ? 1 : 0.35, 2);
      if (F) { g.log('combo', { who: this.name, on: o.name, fin: F }); g.vfx.stars(new THREE.Vector3(c.x, c.y - 0.4, c.z), 6); g.ui?.toast?.(this, 'COMBO!', 'combo'); }
      this.lastPunch = { ms: Math.round(ms), power: +power.toFixed(3), angular: +this.pmAng.toFixed(3), linear: +linear.toFixed(2), hp: Math.round(h.hp), ko: +h.koTime.toFixed(2), dv: [dv.x, dv.y, dv.z].map((x) => +x.toFixed(2)) };
      g.hitStop(0.06 + Math.min(0.1, h.hp / 3500));   // 60 ms for a jab .. 160 ms for a heavy hit (combat-design / game-feel tiers)
      g.camera.shake(0.15 + h.hp / 1600);
      g.camera.kick(fdir, 0.6 + Math.min(1.4, h.hp / 250));   // the frame jolts the way the blow travels
      g.camera.punch(0.02 + Math.min(0.07, h.hp / 7000));   // zoom punch, bigger for heavy hits
      o.hitFlash = Math.min(1, 0.5 + h.hp / 700); o.jolt = { x: fdir.z, z: -fdir.x, a: Math.min(1, 0.45 + h.hp / 700) };
      g.rumble(this, 0.25 + h.hp / 1500, 60); g.rumble(o, 0.4 + h.hp / 900, 110);
      g.vfx.impact(c.x, c.y, c.z, h.hp, fdir, o.clayColor('body'));
      // spaz.py punch sounds by damage: >= 500 strong, >= 100 normal, else weak (here: the normal set, higher and softer)
      if (h.hp >= 500) g.audio.play('punch_hit_heavy', { pos: c, vol: 1 });
      else if (h.hp >= 100) g.audio.play('punch_hit', { pos: c, vol: clamp(0.5 + h.hp / 600, 0.5, 1) });
      else g.audio.play('punch_hit', { pos: c, vol: 0.4, pitch: 1.35 });
      if (this.buffs.gloves > 0) g.audio.play('punch_hit_heavy', { pos: c, vol: 0.55, pitch: 1.25 });   // super_punch: always the extra stronger sound
      if (h.hp >= 350 && !g.match?.rules?.clayRules) g.ui?.damageCount?.('-' + Math.floor(h.hp / 10) + '%', c, fdir, !o.alive || o.hp <= 0);   // show_damage_count
      if (first) {   // kick back on ourself for the first hit only: -400 along the punch, one step
        const kb = P.kickback * P.step / BS_MASS.fighter, bv = this.body.linvel();
        this.body.setLinvel({ x: bv.x + fdir.x * kb, y: bv.y, z: bv.z + fdir.z * kb }, true);
        first = false;
      }
    }
    for (const it of g.items.list) {
      if (this.punchHit.has(it) || it.heldBy || !it.body) continue;
      const p = it.body.translation();
      if (c.distanceTo(_v.set(p.x, p.y, p.z)) > r + it.radius) continue;
      this.punchHit.add(it);
      const h = hit(), m = it.body.mass(), bm = BS_MASS[it.T?.mine ? 'land_mine' : it.kind] ?? 1.2;
      const s = h.force * P.step / bm * m;
      it.body.applyImpulse({ x: fdir.x * s, y: fdir.y * s * 2, z: fdir.z * s }, true); if (g.slap?.on) g.items.poke(it, this);
      if (g.match?.rules?.clayRules && (it.kind === 'crate' || it.kind === 'barrel') && (it.crack = (it.crack || 0) + Math.max(80, h.hp)) >= 160) { g.items.shatter(it); g.hitStop(0.05); continue; }      // clay inside (colossus.js)
      g.vfx.impact(c.x, c.y, c.z, 120);
      g.audio.play(it.kind === 'barrel' || it.kind === 'crate' ? 'crate_hit' : 'bomb_bounce', { pos: c });
      g.hitStop(0.03);
    }
  }

  /** distance from a point to this fighter's body (capsule spine, or nearest ragdoll part) minus its radius */
  bodyDistance(p) {
    if (this.odeI !== undefined) {   // nearest core body (head 0.23, torso 0.15, pelvis box ~0.13)
      const s = this.os, d = (b, r) => Math.hypot(p.x - b.p[0], p.y - b.p[1], p.z - b.p[2]) - r;
      return Math.min(d(s.head, 0.23), d(s.torso, 0.15), d(s.pelvis, 0.13), d(s.roller, 0.3 * (0.1 + 0.9 * s.ballSize)));
    }
    if (this.ragdoll.active) {
      let d = Infinity;
      for (const b of Object.values(this.ragdoll.bodies)) { const q = b.translation(); d = Math.min(d, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)); }
      return d - 0.14 * this.scale;
    }
    const t = this.body.translation(), dy = Math.max(0, Math.abs(p.y - t.y) - TUNE.capsuleHalf);
    return Math.hypot(p.x - t.x, dy, p.z - t.z) - TUNE.capsuleR;
  }

  takeHit(dmg, dv, attacker, cause = 'hit', opts = {}) {
    const g = this.game;
    if (!this.alive || this.invuln > 0 || this.sunk) return;
    if (attacker && attacker !== this && attacker.team !== undefined && attacker.team === this.team && (g.match?.rules?.boss || (g.match?.rules?.safe && !this.enemy) || (g.match?.rules?.mates && cause !== 'machine' && !g.opt?.friendly))) return;       // the Giant Road and 2 VS 2: friends stand together
    if (this.bubble) this.game.sigs.popBubble(this, this.game, 'hit');
    if (this.arm && g.arms.guard(this, attacker, dmg, cause)) return;                 // a frying pan held up (weapons.js)
    if (this.state === 'ride') this.game.climbs.knocked(this);                        // and off a giant's back (climb.js)
    if (this.state === 'ledge') this.game.ledges.drop(this, this.game, cause);        // a real blow (a bomb, a signature) takes him off the rim (ledge.js)
    if (opts.bomb && this.C?.proof) { dmg = 0; opts = { ...opts, ko: 0 }; dv = { x: dv.x * 1.15, y: dv.y * 1.35, z: dv.z * 1.15 }; }      // BLAST SUIT: a bomb is a lift (cards.js)
    { const k = g.kits?.hurt(this, attacker, dmg, cause) ?? 1; if (k <= 0) return; dmg *= k; }      // what he is made of (kits.js)
    if (attacker && attacker !== this && attacker.grit) dmg *= attacker.grit.hit; if (this.grit && attacker !== this) dmg *= this.grit.hurt;      // the strongest bots (options.js)
    dmg *= this.effects?.mod('hurt') ?? 1;        // GLASS JAWS
    let km = this.effects?.mod('knock') ?? 1;     // Kiln Gifts: a giant shrugs hits off, a shrunk one flies. COLOSSUS: so does a big body
    if (attacker && attacker !== this && cause !== 'blast' && cause !== 'hurl') km *= attacker.effects?.mod('power') ?? 1;      // and a big one hits harder
    if (cause === 'blast' && g.opt) km *= g.opt.fly;      // options.js: how far things fly
    if (km !== 1) dv = { x: dv.x * km, y: dv.y * km, z: dv.z * km };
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
    g.match?.rules?.onHit?.(this, attacker, dmg, cause);   // Balloon Brawl pops, Gem Rush spills (modesClay.js)
    // spaz.py: dying from an impact is crappy, so an impact that would kill drops to leave 10 hp, or 200 less,
    // whichever is more (so a big enough one still kills)
    if ((cause === 'impact' || cause === 'bump') && dmg >= this.hp && this.hp > 0) dmg = Math.max(dmg - 200, this.hp - 10);
    // spaz.py: if we're cursed, *any* damage blows us up (0.05 s later)
    if (dmg > 0 && this.buffs.curseT > 0 && !this._curseFuse) { this._curseFuse = true; g.later(0.05, () => { this._curseFuse = false; if (this.buffs.curseT > 0) this.curseExplode(); }); }
    this.stats.taken = (this.stats.taken || 0) + Math.min(this.hp, dmg);
    this.hp = Math.max(g.match?.rules?.clayRules && !this.enemy ? 1 : 0, this.hp - dmg / (g.opt?.health || 1));      // COLOSSUS: a hit costs clay (onHit above), never the round
    if (this.hp > 0) this.oneHit = false;   // spazbot.get_death_points: a kill in one hit is worth double
    if (opts.at) this.clay.dent(new THREE.Vector3(opts.at.x, opts.at.y, opts.at.z), dmg, cause);   // the clay keeps the mark
    // frozen and hit hard, or finished off: he breaks (spaz.py: "if self.frozen and (damage > 200 or self.hitpoints <= 0): self.shatter()")
    if (g.slap?.on && this.buffs.frozen > 0 && this.buffs.frozen < 60 && !this.colossus && !this.dying && (dmg > FEEL.ice.dmg || this.hp <= 0)) { if (attacker && attacker !== this) attacker.stats.damage += dmg; this._iceBreaks({ x: dv.x * 0.8, y: Math.max(3, dv.y), z: dv.z * 0.8 }, attacker); return; }
    if (this.hp <= 0 && this.buffs.frozen > 0) { const c = this.center(_v2); g.vfx.chunks(c.x, c.y, c.z, 0xcdeeff, 18); g.audio.play('crate_break', { pos: c, pitch: 1.3 }); this.buffs.frozen = 0; }
    if (attacker === this) this.lastSelfHitT = g.time;
    if (attacker && attacker !== this) { this.lastHitBy = attacker; this.lastHitT = g.time; this.lastHow = cause; attacker.stats.damage += dmg; this.emo.grudge = 4; this.emo.grudgeOn = attacker; this.emo.laugh = 0; if (dmg > 300) this.emo.surprise = 0.5; }
    {   // the reaction pose leans the way the blow pushes (our own frame: x = our left, z = forward)
      const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), hx = dv.x || 0, hz = dv.z || 0;
      const k = cause === 'punch' ? Math.min(1.4, 0.55 + dmg / 300) : Math.min(1.4, dmg > 20 ? 0.3 + dmg / 260 : dmg / 260);
      this.anim.hit(k, hx * c - hz * sn, hx * sn + hz * c);
      this.anim.faces.push(dmg > 180 || opts.ko > 0 ? this.P.face.heavy : this.P.face.hit, 0.45 + Math.min(0.6, dmg / 400), 5);
    }
    { const L = g.slap?.blow(this, attacker, dmg, dv, cause); if (L) { dv = L.dv; opts = { ...opts, ko: Math.max(opts.ko || 0, L.ko) }; } }      // enough of them, and he flies (slapstick.js)
    if (this.holding) this.dropHeld(); g.cards?.onHit(this, attacker, dmg, cause); g.kits?.onHit(this, attacker, dmg, cause);
    if (g.time - (this.owT ?? -9) > 0.7 && dmg > 25) { this.owT = g.time; g.audio.play('hurt_vocal', { who: voiceOf(this), pos: this.body.translation(), vol: 0.45 + 0.45 * Math.min(1, dmg / 300), chance: dmg > 150 || cause === 'bump' ? 1 : 0.5 }); }
    if (this.hp <= 0) { if (!this.dying && !this.colossus && g.slap?.on) { if (opts.bomb && dmg >= FEEL.burst.dmg) this._breaks('blast', opts.at); else if (cause === 'punch' && dmg >= FEEL.burst.punch) this._breaks('punch', opts.at); } this.knockout(dv, 1.6, true, cause); return; }
    if (this.state === 'ko') {
      if (this.odeI !== undefined) { this._push(dv, cause); this.game.ode.knockoutMsg(this.odeI, 0.6 / 0.04 / 0.07); }
      else this.ragdoll.applyImpulseAll(dv);
      this.koT = Math.max(this.koT, 0.6); return;
    }
    const koTime = g.kits.koTime(this, opts.ko !== undefined ? opts.ko : (dmg >= TUNE.koThreshold || cause === 'blast' ? TUNE.koBase + dmg / 700 : 0));
    if (this.colossus) {                          // a giant keeps his feet: a blow rocks him, only a big one stops his arm
      const v = this.body.linvel(); this.body.setLinvel({ x: v.x + dv.x * 0.75, y: Math.max(v.y, dv.y * 0.4), z: v.z + dv.z * 0.75 }, true);
      if (dmg > 320) { this.stun = Math.max(this.stun, 0.16); this.action = null; }
    } else if (koTime > 0) { g.match?.rules?.onKnock?.(this, attacker, dv, cause); this.knockout(dv, koTime, false, cause); }
    else {
      const v = this.body.linvel();
      this.body.setLinvel({ x: v.x + dv.x * 0.75, y: Math.max(v.y, dv.y * 0.6), z: v.z + dv.z * 0.75 }, true);
      this.stun = 0.22 + dmg / 1500;
      this.action = null;
    }
  }

  /** ODE: a big push is given at a point of each body, so that he turns over (feel.js) */
  _push(dv, cause) {
    const o = this.game.ode; if (!(dv.x || dv.y || dv.z)) return;
    if (Math.hypot(dv.x, dv.y, dv.z) < FEEL.tumble.least || !o.tumble || this.colossus) o.addVel(this.odeI, dv.x, dv.y, dv.z); else o.tumble(this.odeI, dv.x, dv.y, dv.z, points(cause));
  }
  /** his head (or, without ODE, the whole limp man) has hit something hard: spaz.py _hit_self */
  _bump(n) {
    const g = this.game; if (!(n > 0) || !g.slap?.on || !this.alive || this.colossus || this.heldBy || g.time - (this.bumpT ?? -9) < FEEL.bump.gap) return;
    if (this.wings && g.time - (this.lastHitT ?? -9) > 2.5) return;      // he only flew against an island
    this.bumpT = g.time; const [dmg, ko] = bump(n); g.log('bump', { who: this.name, n: +n.toFixed(1), dmg: Math.round(dmg) }); g.onFeel?.('bump', this, n);
    if (!this.dying) this.takeHit(dmg, { x: 0, y: 0, z: 0 }, null, 'bump', { ko });
  }

  knockout(dv = { x: 0, y: 0, z: 0 }, time = 1.2, dying = false, cause = 'hit') {
    if (this.odeI !== undefined) return this._knockoutOde(dv, time, dying, cause);
    if (this.state === 'ko') { this.koT = Math.max(this.koT, time); return; }
    const v = this.body.linvel();
    if (this.holding) this.dropHeld();
    this.anim.update(0, this._animState(true));
    this.ragdoll.activate({ x: v.x + dv.x, y: v.y + dv.y, z: v.z + dv.z }, { x: (rnd() - 0.5) * 6 + dv.z * 0.8, y: (rnd() - 0.5) * 4, z: (rnd() - 0.5) * 6 - dv.x * 0.8 });      // over the way he is pushed
    this.body.setEnabled(false);
    this.state = 'ko';
    this.koT = time;
    this.dying = dying;
    this.action = null;
    this.ring.visible = false;
    this.game.audio.play('knockout', { pos: this.ragdoll.center(), vol: 0.8 });
    if (dying) this.game.vfx.stars(this.ragdoll.center(), 8);
  }

  /** ODE: Ballistica's knock-out is the same body going limp (balance 0, ball shrinks, brakes);
   * the spaz counts knockout_ down itself and stands back up on its own. */
  _knockoutOde(dv, time, dying, cause) {
    const g = this.game, o = g.ode;
    if (this.holding) this.dropHeld();
    o.knockoutMsg(this.odeI, Math.max(0, time) / 0.04 / 0.07);   // seconds -> knockout_ units of 40 ms (amt * 0.07)
    this._push(dv, cause);
    if (dying) o.dead(this.odeI, true);
    this.os = o.read(this.odeI, this.os);
    if (this.state === 'ko') { this.koT = Math.max(this.koT, time); return; }
    this.state = 'ko';
    this.koT = time;
    this.dying = dying;
    this.action = null;
    this.ring.visible = false;
    this.kin.setEnabled(false);
    const c = this.center(_v2);
    g.audio.play('knockout', { pos: c, vol: 0.8 });
    if (dying) g.vfx.stars(c, 8);
  }

  _stepKOOde(dt) {
    this.koT -= dt;
    {   // thrown or blown up and coming down hard: splat
      const foot = this.os.footing > 0, vy = this.os.vel[1];
      if (foot && !this._koFoot && -this._koVy > 3.5) this.game.log('land', { who: this.name, speed: +(-this._koVy).toFixed(1), ko: true, thrown: !!this.lastHitT && this.game.time - this.lastHitT < 3 });
      if (foot && !this._koFoot) this.game.arena.slabs?.thump(this, this._koVy);
      if (foot && !this._koFoot && -this._koVy >= FLAT.minSpeed) this._flatten(-this._koVy);
      this._koFoot = foot; this._koVy = vy;
    }
    if (this.dying) { if (this.koT < 0 && !this.heldBy) this.eliminate('ko'); return; }
    if (this.os.knockout <= 0 && this.koT < 0) {
      this.state = 'normal';
      this.ring.visible = true;
      this.invuln = 0.3;
      const t = this.body.translation();
      this.kin.setTranslation({ x: t.x, y: t.y, z: t.z }, true);
      this.kin.setEnabled(true);
    }
  }

  _stepKO(dt, pressed) {
    const g = this.game;
    // ragdoll thumps: a sharp upward change in velocity means the body just hit something
    const rv = this.ragdoll.velocity(_v2);
    if (this._ragVy !== undefined && this._ragVy < -3.5 && rv.y - this._ragVy > 3 && g.time - (this._thumpT || 0) > 0.18) {
      this._bump(0.6 * (rv.y - this._ragVy - FEEL.bump.from)); this._thumpT = g.time; g.arena.slabs?.thump(this, this._ragVy);
      g.audio.play('body_impact', { pos: this.ragdoll.center(), vol: clamp(-this._ragVy / 10, 0.35, 1) });
    }
    this._ragVy = rv.y;
    if (this.heldBy) {
      this.heldT += dt;
      this.koT -= dt * 0.5;            // knockout wears off at half speed off the ground (spaz_node.cc)
      // struggle: kick and wriggle on the holder's spring (pure comedy, small impulses)
      if (rnd() < dt * 9) this.ragdoll.wiggle?.(1.2);
      // punch the holder to escape: in Ballistica ANY damage makes a spaz drop what it holds
      const awake = !this.dying && (this.grabAwake || this.koT <= 0);
      if (awake && pressed('punch') && this.escapeT < 0) { this.escapeT = 0.1; this.anim.hit(0.2); }
      if (this.escapeT >= 0 && (this.escapeT -= dt) < 0) {
        const h = this.heldBy, hc = h.body.translation();
        g.audio.play('punch_hit', { pos: hc, vol: 0.7 });
        g.vfx.impact(hc.x, hc.y + 0.9, hc.z, 60);
        h.takeHit(40, { x: 0, y: 0.5, z: 0 }, this, 'punch');
        if (h.holding?.ent === this) h.dropHeld();
        this.koT = Math.min(this.koT, 0.3);
      }
      return;
    }
    this.koT -= dt * (this.ragdoll.speed() > 2.5 ? 0.5 : 1);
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
    this.yaw = yaw; resetTurn(this.turn, yaw); this.turn.balance = 0;
    if (this.odeI !== undefined) { this._odeStand(); this.body.setLinvel({ x: 0, y: 1.5, z: 0 }); }
    this.state = 'normal';
    this.invuln = 0.5;
    this.stun = 0.12;
    this.ring.visible = true;
    this.anim.squashV = 5;
    this.game.vfx.puff(c.x, gy + 0.1, c.z, { count: 6, color: 0xd9c49a, size: 0.2, speed: 1.2, flat: true });
  }

  /** squashed flat by a hard landing: lies there quivering, then springs back into shape */
  _flatten(speed) {
    const g = this.game, a = clamp((speed - FLAT.minSpeed) / (FLAT.fullSpeed - FLAT.minSpeed), 0, 1);
    const spawning = this.invuln > 0 && this.state === 'normal';   // the respawn drop: splat, no stun
    const stun = !spawning && speed >= FLAT.stunSpeed;
    const hold = spawning ? 0.12 : FLAT.holdMin + (FLAT.holdMax - FLAT.holdMin) * a;
    this.clay.flatten(0.55 + 0.45 * a, hold);
    if (stun && this.state === 'normal') { this.stun = Math.max(this.stun, hold + 0.15); this.action = null; if (this.holding) this.dropHeld(); }
    const c = this.center(_v2);
    g.vfx.puff(c.x, c.y - 0.5, c.z, { count: 10 + Math.round(8 * a), color: 0xd9c49a, size: 0.3, speed: 2.6, flat: true });
    g.audio.play('body_impact', { pos: c, vol: 0.6 + 0.3 * a, pitch: 0.8 });
    if (stun) { g.camera.shake(0.25 + 0.3 * a); g.rumble(this, 0.5 + 0.4 * a, 140); }
    g.log('flatten', { who: this.name, speed: +speed.toFixed(1), hold: +hold.toFixed(2), stun });
  }

  eliminate(cause) {
    const g = this.game;
    const c = this.center(new THREE.Vector3());
    this.lastPos = c.clone(); this.ride = null; this.reach = null;
    if (this.heldBy) this.heldBy.dropHeld();
    if (this.holding) this.dropHeld();
    this.ragdoll.deactivate();
    this.body.setEnabled(false);
    this.body.setTranslation({ x: 0, y: -50, z: 0 }, false);
    this.state = 'dead';
    this.setVisible(false);
    this.lives = Math.max(0, this.lives - 1);
    if (cause === 'fall' || cause === 'eaten') this.stats.falls++;
    const credit = this.lastHitBy && g.time - this.lastHitT < 6 ? this.lastHitBy : null;
    if (credit && credit !== this) credit.stats.kos++;
    if (cause === 'ko') { g.vfx.poof(c.x, c.y, c.z); g.audio.play('eliminated', { pos: c }); g.audio.play('hurt_vocal', { who: voiceOf(this), pos: c, vol: 0.9, pitch: 0.82 }); }
    else if (cause !== 'eaten') { g.audio.play('fall_off', { pos: c, vol: 0.9 }); }
    // the others react: whoever earned it gloats, everyone else nearby has a laugh
    if (credit && credit !== this && credit.alive) { credit.emo.gloat = 1.8; credit.anim.faces.push(credit.P.face.ko, 1.8, 2); }
    for (const o of g.fighters) if (o !== this && o !== credit && o.state === 'normal' && o.center(_v).distanceTo(c) < 10) { o.emo.laugh = 1.3; o.anim.faces.push('laugh', 1.3, 1.5); }
    this.respawnT = TUNE.respawn;
    // killed by your own blast (deathmatch.py: killing yourself costs a point)
    const selfKill = !credit && this.lastSelfHitT !== undefined && g.time - this.lastSelfHitT < 6;
    g.onEliminated(this, credit, cause, selfKill); g.cards?.onOut(this, credit, cause, c); g.kits?.onOut(this, credit);
    this.grip = null;
  }

  // ------------------------------------------------------------------ hold / throw
  _tryGrab() {
    if (this.game.climbs.tryMount(this)) return;
    const g = this.game, f = this.forward(_v2).clone();
    const t = this.body.translation();
    const reach = new THREE.Vector3(t.x, t.y, t.z).addScaledVector(f, 0.6);
    let best = null, bd = TUNE.grabReach;
    for (const o of g.fighters) {
      if (o === this || !o.alive || o.heldBy || o.holding?.ent === this || o.colossus) continue;
      const d = o.center(_v).distanceTo(reach);
      if (d < bd) { bd = d; best = { kind: 'fighter', ent: o }; }
    }
    for (const it of g.items.list) {
      if (it.heldBy || !it.grabbable || (it.canGrab && !it.canGrab(this))) continue;
      const p = it.body.translation();
      const d = _v.set(p.x, p.y, p.z).distanceTo(reach) - it.radius * 0.5;
      if (d < bd) { bd = d; best = { kind: 'item', ent: it }; }
    }
    if (!best) { this.action = 'grabMiss'; this.actionT = 0; this.anim.faces.push(this.P.face.miss, 0.7, 3); return; }
    if (best.kind === 'fighter' && best.ent.punchSteps > 0 && catches(this, best.ent, g.time)) { const o = best.ent; caught(g, this, o, o.fin, o.punchDir); return; }      // his arm is out: that is what the hands close on
    this.anim.faces.push(this.P.face.grab, 0.6, 4);
    if (best.kind === 'fighter' && this.odeI !== undefined) {
      // spaz.py PickupMessage -> hold_body = the touched body, hold_node = them; the node makes the
      // spring joint and the picked-up spaz loses all balance (it stays awake)
      // The pickup sphere (r 0.7) overlaps head, torso and pelvis of anyone in front; which of
      // its contacts lands last is ODE hash-space order. spaz.py turns a roller grab into a torso
      // grab, so we take the torso.
      const o = best.ent;
      g.ode.hold(this.odeI, o.odeI, 1);
      o.heldBy = this; o.heldT = 0; o.escapeT = -1; o.grabAwake = o.state === 'normal';
      this.holding = { kind: 'fighter', ent: o, ode: true };
      this.pickupT = g.time;
      g.audio.play('hurt_vocal', { who: voiceOf(o), pos: t, chance: 0.7 });
      g.audio.play('grab', { pos: t });
      return;
    }
    if (best.kind === 'item' && best.ent.odeK !== undefined && this.odeI !== undefined) {
      // PickupMessage on a prop node: SetHoldNode makes the same spring joint, with the prop's
      // pickup locations (prop_node.cc GetRigidBodyPickupLocations)
      const it = best.ent;
      g.ode.holdProp(this.odeI, it.odeK);
      it.heldBy = this; it.setHeld(true);
      this.holding = { kind: 'item', ent: it, ode: true };
      this.pickupT = g.time;
      g.audio.play('grab', { pos: t });
      return;
    }
    if (best.kind === 'fighter') {
      const o = best.ent;
      // picked up while awake: in Ballistica they just lose all balance (go floppy) and can still
      // punch; here that is a ragdoll flagged 'grabAwake' so the punch-to-escape works at once
      o.grabAwake = o.state === 'normal';
      if (o.state === 'normal') o.knockout({ x: 0, y: 1, z: 0 }, 0.6);
      o.heldBy = this; o.heldT = 0; o.escapeT = -1;
      o.ragdoll.setGroups(GROUPS.held);
      g.audio.play('hurt_vocal', { who: voiceOf(o), pos: t, chance: 0.7 });
    }
    this.hold(best);
    g.audio.play('grab', { pos: t });
  }

  hold(h) {
    const W = this.game.phys.world;
    // Held overhead on a SPRING, like Ballistica's pickup joint (fixed joint in spring mode, hold
    // height 1.08 over the torso, linear stiffness 180 / damping 10 for a 1.392 kg spaz): same
    // frequency and damping ratio on our masses, so what you carry bobs and wobbles.
    const anchor = { x: 0, y: (h.kind === 'fighter' ? 1.3 : 1.05) * this.scale, z: -0.05 };
    let body;
    if (h.kind === 'fighter') body = h.ent.ragdoll.bodies.spine;
    else { body = h.ent.body; h.ent.heldBy = this; h.ent.setHeld(true); }
    const t = this.body.translation();
    body.setTranslation({ x: t.x + anchor.x, y: t.y + anchor.y, z: t.z + anchor.z }, true);
    const m = h.kind === 'fighter' ? h.ent.ragdoll.mass() : body.mass();
    const jd = RAPIER.JointData.spring(0, 180 / 1.392 * m, 10 / 1.392 * m, anchor, { x: 0, y: 0, z: 0 });
    h.joint = W.createImpulseJoint(jd, this.body, body, true);
    this.holding = h;
    this.pickupT = this.game.time;
  }

  _release() {
    const h = this.holding;
    if (!h) return null;
    if (h.ode) { this.holding = null; return h; }
    this.game.phys.world.removeImpulseJoint(h.joint, true);
    this.holding = null;
    return h;
  }

  dropHeld() {
    const h = this._release();
    if (!h) return;
    if (h.ode) { this.game.ode.hold(this.odeI, -1); h.ent.heldBy = null; if (h.kind === 'item') h.ent.setHeld(false); return; }
    if (h.kind === 'fighter') { h.ent.heldBy = null; const e = h.ent; if (e.grabAwake) e.koT = Math.min(e.koT, 0.3); this.game.later(0.15, () => e.ragdoll.active && e.ragdoll.setGroups(GROUPS.ragdoll)); }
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
    if (h.kind === 'fighter') { this.game.traits?.onThrow(this, h.ent, this.game); this.game.stunts.thrown(this, h.ent); }   // power theft: their trait pops out
    this.game.cards?.thrown(this, h.ent, h.kind);
    if (h.ode) {   // SpazNode::Throw: power from the smoothed stick, force on them for 50 ms after the drop
      const g = this.game, e = h.ent;
      g.ode.throwHeld(this.odeI, withBomb, !!this.input.bomb);
      e.heldBy = null;
      if (h.kind === 'item') { e.thrownBy = this; e.thrownT = g.time; g.later(0.16, () => !e.dead && !e.heldBy && e.setHeld(false)); }
      else if (this.team === undefined || e.team !== this.team) { e.lastHitBy = this; e.lastHitT = g.time; e.lastHow = 'throw'; }
      this.lastThrow = { t: g.time, ode: true };
      this.action = 'throw'; this.actionT = 0;
      this.stats.throws++;
      g.audio.play('throw', { pos: this.body.translation(), vol: 0.8 });
      return;
    }
    // inherit the thrower's smoothed velocity: the spring holding a wriggling victim jerks the
    // thrower's body frame to frame, and one bad frame would otherwise cancel the whole throw
    const g = this.game, bv = this.body.linvel(), v = this.velSm || bv;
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
      if (!e.ragdoll.bodies?.spine) return;     // they were removed while held (eliminated, or a co-op bot cleared away)
      const rv = e.ragdoll.velocity();
      e.ragdoll.applyImpulseAll({ x: vel.x - rv.x, y: vel.y - rv.y, z: vel.z - rv.z });
      e.koT = e.grabAwake ? Math.min(e.koT, 0.35) : e.koT;   // thrown: floppy until they land and stop
      if (this.team === undefined || e.team !== this.team) { e.lastHitBy = this; e.lastHitT = g.time; e.lastHow = 'throw'; }
      g.later(0.18, () => e.ragdoll.active && e.ragdoll.setGroups(GROUPS.ragdoll));
    } else {
      const it = h.ent;
      it.heldBy = null; it.thrownBy = this; it.thrownT = g.time;
      it.body.setLinvel(vel, true);
      it.body.setAngvel({ x: (rnd() - 0.5) * 8, y: (rnd() - 0.5) * 8, z: (rnd() - 0.5) * 8 }, true);
      g.later(0.16, () => !it.dead && !it.heldBy && it.setHeld(false));
    }
    this.lastThrow = { t: g.time, power: +power.toFixed(3), dv: [dv.x, dv.y, dv.z].map((x) => +x.toFixed(2)), vel: [vel.x, vel.y, vel.z].map((x) => +x.toFixed(2)), mass, withBomb, pro: sign < 0 };
    this.action = 'throw'; this.actionT = 0;
    this.stats.throws++;
    g.audio.play('throw', { pos: this.body.translation(), vol: 0.8 });
  }

  // ------------------------------------------------------------------ render-rate update
  _holdPos() {
    const h = this.holding, r = this.reach?.who; if (r?.state === 'ride') { const t = r.body.translation(); return new THREE.Vector3(t.x, t.y - 0.25, t.z); }
    if (!h) return null;
    if (h.ode && h.kind === 'fighter') { const p = h.ent.os.torso.p; return new THREE.Vector3(p[0], p[1], p[2]); }
    const b = h.kind === 'fighter' ? h.ent.ragdoll.bodies.spine : h.ent.body;
    if (!b) return null; const p = b.translation(); return new THREE.Vector3(p.x, p.y, p.z);
  }

  /** the clip that owns his body now (moves.js), or null */
  _act() {
    const g = this.game, m = g.match, q = this.sig;
    if (this.state !== 'normal') return null;
    if (q.phase) return { name: q.phase, t: q.phase === 'go' && this.S.clip ? this.S.clip(q.t) : q.t, u: q.u };
    if (this.taunt) return { name: 'taunt', t: this.taunt.t };
    if (this.celebrate) { this.winT ??= g.time; return { name: 'win', t: g.time - this.winT }; }
    this.winT = null;
    if (this.sulkT != null && m && (m.state === 'roundEnd' || m.state === 'results') && this.grounded) return { name: 'lose', t: g.time - this.sulkT };
    if (m?.state === 'intro' && !g.attract && this.grounded && !this.enemy) { const t = m.t - 0.55 - 0.22 * (this.slot % 4); if (t > 0 && t < this.P.taunt.dur) return { name: 'taunt', t }; }
    return null;
  }

  _animState(force = false) {
    const v = this.body.linvel();
    const sp = Math.hypot(v.x, v.z);
    let lookYaw = 0;
    const e = this.emo, gr = e.grudgeOn && e.grudge > 0 && e.grudgeOn.alive ? e.grudgeOn : null;
    const tgt = gr || this.game.nearestEnemy?.(this);       // glare at whoever hit us last
    if (tgt) { const c = tgt.center(_v); const t = this.body.translation(); lookYaw = angleDiff(this.yaw, Math.atan2(c.x - t.x, c.z - t.z)); }
    const ned = this.game.nearestEnemy?.(this), nd = ned ? ned.center(_v).distanceTo(this.center(_v2)) : 9, hb = this.holding?.ent?.kind === 'bomb' ? this.holding.ent : null;
    const c0 = this.body.translation(), over = !this.grounded && v.y < -3 && this.state === 'normal' && this.game.arena && !this.game.arena.inside(c0.x, c0.z, 0);
    return {
      act: this._act(), fin: this.fin, arm: this.arm && !this.holding ? this.arm.A.style : null, kit: this.state === 'normal' && !this.holding ? KitsFx.pose(this) : null, swing: this.swing ? { t: this.swing.t, wind: this.swing.A.wind, dur: this.swing.A.dur, style: this.swing.A.style, n: this.swing.n } : null, headless: !!this.headless && !this.hats?.length, fight: this.state === 'normal' ? clamp((3.6 - nd) / 1.4, 0, 1) : 0,
      frozen: this.buffs.frozen > 0, burning: this.effects.has('burn'), bubble: !!this.bubble, dazed: this.effects.has('spores') || this.stun > 0.3, falling: over ? 2 : 0,
      holdingBomb: !!hb, fuse: hb ? hb.fuse : 9,
      speed: sp, maxSpeed: TUNE.topSpeed * this.def.speed, grounded: this.grounded, vy: v.y, gear: this.gear * this.runGas, skid: this.skid, idleT: this.idleT, holdingFighter: this.holding?.kind === 'fighter', heavy: this.def.mass > 1,
      action: this.action, actionT: this.actionT, side: this.side, holding: !!this.holding || this.reach?.who?.state === 'ride',
      kick: this.kick ? Math.min(1, 0.4 + this.kick.t * 12) : this.kickShow > this.game.time ? 1 : 0, flat: this.flat > 0 ? Math.min(1, this.flat * 5) : 0, hurt: 1 - this.hp / TUNE.hp, dizzy: this.stun > 0.3, lookYaw,
      accel: clamp(sp / 6, 0, 1), forcePose: force || (this.action && this.actionT < 0.02),
      // for the Ballistica limb targets (spaz_pose.cc)
      yaw: this.yaw, headTwist: this.state === 'normal' ? angleDiff(this.turn.torso, this.turn.head) : 0, hipTwist: this.state === 'normal' ? angleDiff(this.turn.torso, this.turn.pelvis) : 0, rig: this.visRig, runGas: this.runGas, stick: Math.min(1, Math.hypot(this.input.mx, this.input.mz)),
      fist: this.fist, punchRight: this.punchRight, punchMs: (this.game.time - (this.punchStartT ?? -9)) * 1000,
      holdPos: this._holdPos(), grabMs: (this.game.time - (this.grabPressT ?? -9)) * 1000,
      throwMs: (this.game.time - (this.lastThrow?.t ?? -9)) * 1000, cursed: this.buffs.curseT > 0,
      grudge: Math.min(1, e.grudge), gloat: Math.min(1, e.gloat), laugh: Math.min(1, e.laugh * 1.5), surprise: Math.min(1, e.surprise * 2),
      hang: this.state === 'ledge' && this.grip ? { ...this.game.ledges.hands(this), u: this.grip.u, phase: this.grip.phase, t: this.grip.t } : this.state === 'ride' && this.ride?.on ? { ...this.game.climbs.hands(this), u: this.ride.u, phase: this.ride.fist ? 'fist' : 'ride', t: this.ride.age } : null, teeter: this._teeter(sp),
      carried: !!this.heldBy, danger: this._danger(), ko: this.state === 'ko' || this.state === 'dead',
    };
  }

  /** our clay colour for effects: 'fist' = gloves or taped fists if we wear any, else the skin; 'body' = the skin */
  clayColor(part = 'body') {
    this._clayCols ??= {};
    if (this._clayCols[part] !== undefined) return this._clayCols[part];
    const mats = this.model.userData.mats?.slice() || []; if (!mats.length) this.model.traverse((o) => { if (o.isMesh) for (const x of [].concat(o.material)) if (x.color) mats.push(x); });
    const by = (re) => mats.find((m) => re.test(m.name || ''));
    const m = (part === 'fist' ? by(/_(glove|fist)$/) : null) || by(/_(skin|head)$/) || mats[0];
    return (this._clayCols[part] = m ? m.color.getHex() : 0xc98a5c);
  }

  /** white hit flash on our own clay materials (cloned per fighter in assets.js), fading in ~0.12 s */
  _flash(dt) {
    if (!this._flashMats) { const m = new Set(); this.model.traverse((o) => { if (o.isMesh) for (const x of [].concat(o.material)) if (x.emissive) m.add(x); }); this._flashMats = [...m]; }
    this.hitFlash = Math.max(0, (this.hitFlash || 0) - dt * 8);
    const k = this.hitFlash * this.hitFlash * 0.55;
    for (const x of this._flashMats) x.emissive.setRGB(k, k * 0.95, k * 0.9);
    this._flashOn = this.hitFlash > 0;
  }

  /** 0..1: an armed bomb close by that we are not holding (worried brows, 'ooh') */
  _danger() {
    const items = this.game.items?.list; if (!items) return 0;
    const c = this.center(_v2); let d = 0;
    for (const it of items) {
      if (it.kind !== 'bomb' || it.heldBy === this || !it.body) continue;
      const p = it.body.translation(), dist = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
      if (dist < 3) d = Math.max(d, (1 - dist / 3) * (it.fuse != null && it.fuse < 2 ? 1 : 0.6));
    }
    return d;
  }

  /** 0..1: standing with his toes over the drop: arms wheeling, crumbs falling. He sees it, and so does whoever wants to push him */
  _teeter(speed) {
    if (this.state !== 'normal' || !this.grounded || this.action || this.holding || this.sig.phase || speed > 2.2 || !this.game.arena) return 0;
    const t = this.body.translation(); if (Math.abs(t.y - TUNE.centerY) > 0.2) return 0;
    return clamp((0.4 - this.game.arena.edgeDistance(t.x, t.z)) / 0.2, 0, 1) * clamp((2.2 - speed) / 0.8, 0, 1);
  }
  /** while the world stands still on a hit the one who took it shivers, across the blow (only him: that is how you see who was hit) */
  _shiver() {
    const g = this.game, J = this.jolt; if (!J) return;
    if (g.hitStopT <= 0) { this.jolt = null; return; }
    const k = 0.075 * J.a * Math.min(1, g.settings.shake) * Math.min(1, g.hitStopT / 0.05) * Math.sign(Math.sin(g.clock * 115)); this.model.position.x += J.x * k; this.model.position.z += J.z * k;
  }
  /** sent flying: a ribbon of clay smoke in his own colour, so everybody can follow who went where */
  _trail(dt) {
    const v = this.body.linvel(), sp = Math.hypot(v.x, v.y * 0.7, v.z), g = this.game;
    if (this.grounded && this.state === 'normal' || g.time - this.lastHitT > 1.4 || sp < 4.6 || this.heldBy) { this.trailT = 0; return; }
    this.trailT = (this.trailT || 0) + dt; if (this.trailT < 1 / 32) return; this.trailT = 0;
    const t = this.body.translation(), r = g.vfx.rng, k = clamp((sp - 4.6) / 5, 0, 1);
    g.vfx.emit('blob', { x: t.x + r.range(-0.08, 0.08), y: t.y - 0.2 + r.range(-0.08, 0.08), z: t.z + r.range(-0.08, 0.08), vx: v.x * 0.06, vy: 0.2, vz: v.z * 0.06, size: 0.17 + 0.13 * k, life: 0.42 + 0.2 * k, drag: 3, grav: 0, color: this.color.getHex ? this.color.getHex() : this.color, grow: 0.15 });
  }

  update(dt) {
    if (this.state === 'dead' || this.state === 'out') return;
    if (this.hitFlash > 0 || this._flashOn) this._flash(dt);
    if ((this.state === 'ko' && this.odeI === undefined) || this.ragdoll.pinned) {
      this.ragdoll.drive();
      const as = this._animState(); this.anim.limp(dt, as);   // face, eyes and loose clay keep acting while ragdolled
      const c = this.ragdoll.center(_v);
      this._placeDecals(c.x, c.z, c.y);
      this._fx(c.x, c.y - 0.9, c.z);
      this.clay.update(dt, _v2.set(c.x, c.y - 0.35, c.z));
      return;
    }
    const t = this.body.translation();
    this.model.position.set(t.x, t.y - TUNE.centerY, t.z);
    this.model.quaternion.setFromAxisAngle(UP, this.yaw);
    // Kiln Gifts: size eases in and out with a little overshoot (claymation pop), mud and rocket leave marks
    const want = this.effects?.mod('size') ?? 1;
    this._sz = this._sz ?? 1; this._szV = (this._szV ?? 0) + ((want - this._sz) * 90 - (this._szV ?? 0) * 9) * Math.min(dt, 0.05); this._sz += this._szV * Math.min(dt, 0.05);
    this.anim.sizeK = Math.max(0.3, this._sz); this.anim.flatK = 0;      // the animator owns model.scale
    if (this.squashT > 0) { this.squashT -= dt; this.anim.flatK = Math.min(1, (0.9 - this.squashT) * 12) * (1 + Math.sin(this.squashT * 30) * 0.05); }      // Rolling Pin: flattened into a clay pancake
    if (this.effects?.flag('trail') && this.game.vfx.rng.next() < dt * 30) this.game.vfx.puff(t.x, t.y - 0.8, t.z, { count: 2, color: 0x4ad0ff, size: 0.18, speed: 0.4 });
    if (this.effects?.has('kiln_mud') && this.game.vfx.rng.next() < dt * 14) this.game.vfx.puff(t.x, t.y - 0.85, t.z, { count: 2, color: 0x6a4424, size: 0.2, speed: 0.6, flat: true });
    if (this.odeI !== undefined && !this.parked) {     // (on the ledge the ODE body is parked and his yaw says where he faces)
      // the whole puppet leans with the ODE torso (stand-body tilt, sway), pivoting at torso height
      const q = this.os.torso.q;
      this.model.quaternion.set(q[1], q[2], q[3], q[0]);
      const h = this.visRig.torsoY;
      _v.set(0, h, 0).applyQuaternion(this.model.quaternion);
      this.model.position.set(t.x, t.y - TUNE.centerY + h, t.z).sub(_v);
      if (this._sz > 1.02) this.model.position.y += 0.26 * (this._sz - 1) * (1 - _v.y / h);      // a big body lying down is thicker than the floor allows for
    }
    if (this.sink > 0) this.model.position.y -= 1.75 * this.sink;       // under the sand
    if (this.jolt) this._shiver();
    this._trail(dt);
    this.anim.update(dt, this._animState());
    { const id = this.anim.idle, C = id && clipOf(this.P, 'idle' + id.i); if (C?.sfx && !this.game.attract) { const it = this.anim.t - id.t0; this._clipSfx(C, it - dt, it); } }
    // footsteps land on a foot plant (half turn of the gait circle), but that circle spins fast (BombSquad-style run,
    // 10+ plants/s), so only voice a plant once a running cadence has passed: at most ~3.5 steps/s per wrestler
    // (mizan/footsteps.mjs measured 30-115 steps/s in a round before, a constant clatter under the fight)
    const stepIx = Math.floor(this.anim.phase / Math.PI);
    if (stepIx !== this._stepIx) {
      this._stepIx = stepIx;
      const lv = this.body.linvel(), sp = Math.hypot(lv.x, lv.z), gap = 0.42 - 0.14 * clamp(sp / 6.5, 0, 1);
      if (this.grounded && sp > 1.2 && this.game.time - (this._stepT ?? -9) >= gap) {
        this._stepT = this.game.time; const [fp, fv] = this.game.arena.slabs?.foot(this, t, sp, this.game) || this.game.arena.venue?.step2 || this.game.arena.bits?.K.step || [1, 1];
        if (this.colossus) { this.game.audio.play('land_heavy', { pos: t, vol: 0.55, pitch: 0.62 }); this.game.camera.shake(0.09); this.game.vfx.puff(t.x, t.y - TUNE.centerY + 0.05, t.z, { count: 5, color: 0xd9c49a, size: 0.34, speed: 2, flat: true }); }      // you feel him walk
        else this.game.audio.play('footstep', { pos: t, vol: clamp(sp / 7, 0.35, 1) * (this.def.mass > 1 ? 1.15 : 0.9) * fv, pitch: fp * (this.def.mass > 1 ? 0.85 : 1.1) * (big => big > 1 ? 1 - 0.3 * (big - 1) : 1 + 0.6 * (1 - big))(this._sz || 1) });
      }
    }
    this.model.visible = this.sink >= 1 || this.effects?.has('apart') ? false : this.invuln > 0 && this.invuln < TUNE.invuln - 0.3 && this.game.match?.rules?.rising?.f !== this ? Math.floor(this.invuln * 12) % 2 === 0 : true;
    this._fx(t.x, t.y - TUNE.centerY, t.z);
    this._placeDecals(t.x, t.z, t.y - TUNE.centerY);
    if (this.odeI !== undefined) {   // squash about the lowest point of the spaz (feet standing, back lying)
      const s = this.os, low = Math.min(s.roller.p[1] - 0.3 * (0.1 + 0.9 * s.ballSize), s.torso.p[1] - 0.15, s.pelvis.p[1] - 0.13, s.head.p[1] - 0.23);
      this.clay.update(dt, _v2.set(s.torso.p[0], low, s.torso.p[2]));
    } else this.clay.update(dt, _v2.set(t.x, t.y - TUNE.centerY, t.z));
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
    if (this.parked) { this.blob.visible = false; this.ring.visible = false; return; }
    const hit = this.game.phys.world.castRay(new RAPIER.Ray({ x, y: y + 0.6, z }, { x: 0, y: -1, z: 0 }), 12, true, undefined, groups(G.SENSOR, G.WORLD | G.PROP));
    if (!hit) { this.blob.visible = false; this.ring.visible = false; return; }
    const gy = y + 0.6 - (hit.timeOfImpact ?? hit.toi) + 0.012;
    const h = clamp(y - gy, 0, 6);
    this.blob.visible = true;
    this.blob.position.set(x, gy, z);
    const s = clamp(1 - h * 0.12, 0.4, 1), big = this._sz > 0 ? this._sz : 1;
    this.blob.scale.setScalar(s * big);
    this.blob.material.opacity = 0.5 * s;
    this.ring.position.set(x, gy + 0.005, z);
    this.ring.visible = this.state === 'normal' && !this.sunk;
    {   // the ring says it: it beats when the signature is ready, and swells while it winds up
      const q = this.sig, T = this.game.time, w = q.phase === 'charge' ? 1.05 + 0.45 * q.u + 0.05 * Math.sin(T * 40) : 1;
      this.ring.scale.set(w * big, w * big, q.phase === 'charge' ? 1.6 : 1); if (this.colossus) this.ring.scale.setScalar(0.001);      // (his ring is the clock: colossusFx.js)
      this.ring.material.emissiveIntensity = q.phase === 'charge' ? 1.2 + q.u : q.ready && !this.enemy && !(this.headless && !this.hats?.length) ? 0.6 + 0.45 * Math.sin(T * 6) : 0.2;
    }
  }

  dispose() {
    this.ragdoll.deactivate();
    if (this.kin) { this.game.phys.removeBody(this.kin); } else this.game.phys.removeBody(this.body);
    this.game.scene.remove(this.model, this.ring, this.blob, this.fx);
  }
}

const ODE_TORSO_UP = 0.476;   // spaz_core: torso height over flat ground, standing idle (tests/odeSpaz)

/** Rapier-shaped handle on an ODE spaz: what the game reads and writes (positions, velocities). */
class OdeBody {
  constructor(f) { this.f = f; }
  get handle() { return this.f.kin.handle; }
  /** capsule-centre equivalent from the torso (it stands 0.476 over the ground at rest) */
  translation() { const s = this.f.os; return { x: s.torso.p[0], y: s.torso.p[1] - ODE_TORSO_UP + TUNE.centerY, z: s.torso.p[2] }; }
  linvel() { const v = this.f.os.vel; return { x: v[0], y: v[1], z: v[2] }; }
  setLinvel(v) {
    const f = this.f, c = f.os.vel;
    f.game.ode.addVel(f.odeI, v.x - c[0], v.y - c[1], v.z - c[2]);
    f.os = f.game.ode.read(f.odeI, f.os);
  }
  setTranslation(p) {
    const f = this.f;
    f.game.ode.stand(f.odeI, p.x, p.y - TUNE.centerY - 0.58, p.z, (f.yaw || 0) * 180 / Math.PI);
    if (!f.odeOn) f.game.ode.setEnabled(f.odeI, false);
    f.os = f.game.ode.read(f.odeI, f.os);
  }
  setEnabled(on) {
    const f = this.f;
    f.odeOn = !!on; f.game.ode.setEnabled(f.odeI, on);
    if (on) { const t = this.translation(); f.kin.setTranslation({ x: t.x, y: t.y, z: t.z }, true); }
    f.kin.setEnabled(!!on);
  }
  mass() { return 1.392; }
}
