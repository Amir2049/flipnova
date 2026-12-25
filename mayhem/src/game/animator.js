// Procedural, physics-reactive animation for the shared clay-wrestler skeleton.
//
// Pose maths: every joint gets a delta rotation `d` expressed in the character's REST frame
// (X = pitch, Y = yaw, Z = roll; +Z forward, +X = character's left). The bone's local rotation is
//     local = inverse(parentRestWorld) * d * restWorld
// so deltas compose naturally down the hierarchy and authors never see bone-roll conventions.
// Conventions (empirically: limbs hang along -Y):  limb forward swing = -X, knee bend = +X,
// elbow bend = -X, arm outward = +Z for .L / -Z for .R, spine lean forward = +X, yaw +Y.
import * as THREE from 'three';
import { clamp, damp, rnd } from '../core/rng.js';
import { solveTwoBone } from './limbIK.js';
import { PUNCH } from './punch.js';
import { JUMP, clipOf, ease } from './moves.js';
import { armPose } from './armPose.js';
import { kitPose } from './kitPose.js';
import { personaOf } from './mix.js';
import { FACES, CHANNELS, FaceDirector, stateFace } from './expressions.js';
import { Dangle } from './dangle.js';

const NAMES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'jaw',
  'upperarmL', 'forearmL', 'handL', 'thighL', 'shinL', 'footL', 'eyeL', 'lidL', 'browL',
  'upperarmR', 'forearmR', 'handR', 'thighR', 'shinR', 'footR', 'eyeR', 'lidR', 'browR', 'cape',
  'mouth', 'mouthL', 'mouthR', 'ballL', 'ballR', 'tongue'];   // face rig of the cast (tools/blender/build_cast_clay.py)
const SIDES = [['L', 1], ['R', -1]];
// the joints a pose in moves.js names
const SPINE = { hp: 'hips', sp: 'spine', ch: 'chest', nk: 'neck', hd: 'head' };
const LIMB = { ua: 'upperarm', fa: 'forearm', ha: 'hand', th: 'thigh', sh: 'shin' };
// wrestler guard (rotations added to the rest pose, per side sg: x pitch, y twist, z side)
export const GUARD = { ua: [-1.2, -0.2, -0.45], fa: [-1.45, 0, 0] };   // boxer guard: fists in front of the chin, elbows down
const MAX_STRETCH = 2.1;   // how far a clay arm may stretch (x its rest length) so the drawn fist is where the hit lands, even for the shortest arms (mizan/castpunch.mjs)
const _v = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _right = new THREE.Vector3(1, 0, 0);
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _qp = new THREE.Quaternion();

export class Animator {
  constructor(model, opts = {}) {
    this.model = model;
    this.bones = {};
    model.traverse((o) => { if (o.isBone && NAMES.includes(o.name)) this.bones[o.name] = o; });
    this.missing = NAMES.filter((n) => !this.bones[n]);
    const saved = { p: model.position.clone(), q: model.quaternion.clone(), s: model.scale.clone() };
    model.position.set(0, 0, 0); model.quaternion.identity(); model.scale.set(1, 1, 1);
    model.updateMatrixWorld(true);
    this.rest = {};
    for (const [n, b] of Object.entries(this.bones)) {
      const w = b.getWorldQuaternion(new THREE.Quaternion());
      const pw = b.parent ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
      this.rest[n] = { lq: b.quaternion.clone(), lp: b.position.clone(), A: pw.clone().invert(), B: w, wp: b.getWorldPosition(new THREE.Vector3()) };
    }
    // face rig: offsets are authored in the character frame (+Y up, +X the character's left); store the
    // parent-local directions once, and the face size (mouth half width) so every head gets the same look
    this.face = null;
    if (this.rest.mouth && this.rest.mouthL) {
      const R = this.rest, loc = (n, v) => v.clone().applyQuaternion(R[n].A);
      const latX = Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(R.mouth.B).x) >= Math.abs(new THREE.Vector3(0, 0, 1).applyQuaternion(R.mouth.B).x);
      this.face = { hw: Math.abs(R.mouthL.wp.x - R.mouth.wp.x) / 0.8, latX, dir: {} };
      for (const n of ['mouth', 'mouthL', 'mouthR', 'browL', 'browR', 'tongue']) if (R[n]) this.face.dir[n] = { up: loc(n, new THREE.Vector3(0, 1, 0)), x: loc(n, new THREE.Vector3(1, 0, 0)) };
    }
    model.position.copy(saved.p); model.quaternion.copy(saved.q); model.scale.copy(saved.s);
    this.mouth = null;
    model.traverse((o) => { if (o.isMesh && o.morphTargetDictionary && 'open' in o.morphTargetDictionary) this.mouth = o; });
    this.pose = {};
    this.style = opts.style || 'brawler';
    this.phase = 0; this.armPh = 0;
    this.t = 0;
    this.blinkB = 0; this.blink = 0; this.lidTilt = 0;
    this.squash = 0; this.squashV = 0;
    this.flinch = 0; this.flinchX = 0; this.flinchZ = -1;   // hit reaction: strength, push direction in our own frame (x = our left, z = forward)
    this.lean = 0;
    this.runAmt = 0; this.gearAmt = 0; this.skidAmt = 0; this.strain = 0; this.idleAmt = 0;
    this.airBlend = 0;
    this.guard = 1;
    this.stepFps = opts.stepFps ?? 24;   // stop-motion pose stepping (0 = continuous)
    this._acc = 0;
    this.mood = { open: 0, smile: 0, frown: 0, ooh: 0 };
    this.emo = { angry: 0, joy: 0, fear: 0, pain: 0, surprise: 0 };     // brows and lids (damped like the mood)
    this.emoTarget = { ...this.emo };
    this.moodTarget = { ...this.mood };
    this.enabled = true;
    this.frozenBones = null;   // set by ragdoll: bones it drives
    this.baseScale = opts.scale ?? 1; this.sizeK = 1; this.flatK = 0;      // sizeK: how big he is right now (COLOSSUS, Kiln Gifts); flatK: rolled into a pancake
    this.raised = opts.raised || null;   // a hand held up at rest (Sonrisa's foam finger)
    // Ballistica limb targets (spaz_pose.cc): hand springs in the torso frame, the feet's run circle
    this.hands = { L: { p: new THREE.Vector3(), v: new THREE.Vector3(), w: 0 }, R: { p: new THREE.Vector3(), v: new THREE.Vector3(), w: 0 } };
    this.roll = 0; this.legW = 0; this._ikAcc = 0; this._ikDt = 0;
    const R = this.rest;
    this.legRig = R.thighL && R.footL ? { hipX: Math.abs(R.thighL.wp.x), hipY: R.thighL.wp.y, hipZ: R.thighL.wp.z, ankleY: R.footL.wp.y } : null;
    this.armSwing = opts.style === 'flyer' ? 0.45 : 0.6;   // arm_swing_: 0.6 male, 0.3 female
    this.stepSep = 0.8;                                      // step_separation 0.08 vs hip anchor 0.1
    // who he is when he moves (moves.js), his faces (expressions.js) and his loose clay (dangle.js)
    this.P = personaOf(opts.persona);
    this.faces = new FaceDirector(); this.faceW = 0;
    this.ch = Object.fromEntries(CHANNELS.map((k) => [k, 0]));
    this.dangle = new Dangle(model);
    this.actW = 0; this.lastAct = null; this.idle = null; this.fight = 0;
    this.spin = 0; this.off = { hip: [0, 0, 0], L: [0, 0, 0], R: [0, 0, 0], hop: 0, tip: 0 };
  }

  set(name, x = 0, y = 0, z = 0) {
    const p = this.pose[name] || (this.pose[name] = [0, 0, 0]);
    p[0] += x; p[1] += y; p[2] += z;
  }

  /** override a joint toward a target pose by weight w (0 keeps what's there, 1 replaces it) */
  blendTo(name, x = 0, y = 0, z = 0, w = 1) {
    const p = this.pose[name] || (this.pose[name] = [0, 0, 0]);
    p[0] += (x - p[0]) * w; p[1] += (y - p[1]) * w; p[2] += (z - p[2]) * w;
  }

  /** lay a pose from moves.js over what is there, by weight. Returns the face it asks for */
  layer(p, w) {
    const O = this.off;
    for (const k in p) {
      const v = p[k], j = SPINE[k];
      if (j) { this.blendTo(j, v[0], v[1], v[2], w); continue; }
      const l = LIMB[k.slice(0, 2)];
      if (l) { for (const [S, sg] of SIDES) if (k.length === 2 ? !((k + S) in p) : k[2] === S) this.blendTo(l + S, v[0], sg * v[1], sg * v[2], w); }
      else if (k === 'hip') for (let i = 0; i < 3; i++) O.hip[i] += v[i] * w;
      else if (k === 'ft') { for (const [S] of SIDES) for (let i = 0; i < 3; i++) O[S][i] += v[i] * w; }
      else if (k === 'ftL' || k === 'ftR') for (let i = 0; i < 3; i++) O[k[2]][i] += v[i] * w;
      else if (k === 'hop') O.hop += v * w;
      else if (k === 'tip') O.tip += v * w;
      else if (k === 'spin') this.spinTo = v;
      else if (k === 'dg') for (const n in v) { const a = this.push[n] || (this.push[n] = [0, 0, 0]); for (let i = 0; i < 3; i++) a[i] += v[n][i] * w; }
    }
    return p.face;
  }

  /** whole-body moves: spin, tip about the hips, hop. The fighter places the model every frame; this goes on top */
  root() {
    const m = this.model, O = this.off;
    if (this.spin) m.quaternion.multiply(_q.setFromAxisAngle(_up, this.spin));
    if (O.tip) {
      const h = (this.legRig?.hipY ?? 0.4) * this.baseScale;
      m.position.add(_v.set(0, h, 0).applyQuaternion(m.quaternion));
      m.quaternion.multiply(_q.setFromAxisAngle(_right, O.tip));
      m.position.sub(_v.set(0, h, 0).applyQuaternion(m.quaternion));
    }
    m.position.y += O.hop;
  }

  apply() {
    for (const [n, r] of (this._rest ||= Object.entries(this.rest))) {
      if (this.frozenBones && this.frozenBones.has(n)) continue;
      const b = this.bones[n];
      const p = this.pose[n];
      if (!p) { b.quaternion.copy(r.lq); continue; }
      _e.set(p[0], p[1], p[2], 'YXZ');
      _q.setFromEuler(_e);
      b.quaternion.copy(r.A).multiply(_q).multiply(r.B);
    }
  }

  _raisedFree(s) {
    const S = this.raised;
    return !s.holding && !(s.punchMs < 300 && (S === 'R') === !!s.punchRight) && !(s.grabMs < 160) && !(s.throwMs < 100) && !s.cursed;
  }

  /** per-character extras on top of the composed pose: the raised arm, cape follow-through */
  extras(s, dt) {
    if (this.raised && this._raisedFree(s)) {
      const S = this.raised, pump = Math.max(0, Math.sin(this.t * 7)) * (0.15 + 0.25 * this.runAmt) + this.flinch * 0.5;
      this.pose['upperarm' + S] = [-pump, 0, 0]; this.pose['forearm' + S] = [pump * 0.6, 0, 0]; this.pose['hand' + S] = [0, 0, 0];
    }
    if (this.bones.cape && dt > 0) {
      // the cape lags the body: swings back with forward speed, flares up in the air, overshoots when he stops
      const p = this.model.position, c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
      if (!this._capePrev) this._capePrev = p.clone();
      const vx = (p.x - this._capePrev.x) / dt, vy = (p.y - this._capePrev.y) / dt, vz = (p.z - this._capePrev.z) / dt;
      this._capePrev.copy(p);
      const fwd = vx * sn + vz * c, side = vx * c - vz * sn;
      const tp = clamp(fwd * 0.12, -0.2, 1.0) + clamp(-vy * 0.08, -0.3, 0.6), tr = clamp(-side * 0.08, -0.4, 0.4);
      const cp = this.capeS || (this.capeS = { p: 0, vp: 0, r: 0, vr: 0 }), h = Math.min(dt, 0.05);
      cp.vp += ((tp - cp.p) * 90 - cp.vp * 7) * h; cp.p += cp.vp * h;
      cp.vr += ((tr - cp.r) * 90 - cp.vr * 7) * h; cp.r += cp.vr * h;
      this.pose.cape = [clamp(cp.p, -0.3, 1.2), 0, clamp(cp.r, -0.5, 0.5)];
    }
  }

  landed(speed) {
    this.squashV -= clamp(speed / 14, 0.05, 0.9) * 5.5;
  }
  /** a hit landed on us: strength 0..1.4, (dx, dz) = which way it pushes us, in our own frame (x = our left, z = forward) */
  hit(strength = 1, dx = 0, dz = -1) {
    const l = Math.hypot(dx, dz);
    if (l > 1e-4) { this.flinchX = dx / l; this.flinchZ = dz / l; }
    this.flinch = Math.min(1.4, Math.max(this.flinch, strength) + strength * 0.25);
    this.squashV -= 3.0 * Math.min(1, strength);   // the clay body gives under the blow, then springs back
  }
  jumped() { this.squashV += 3.2; }

  /**
   * s: { speed, maxSpeed, grounded, vy, action, actionT, side, hurt, dizzy, celebrate, holding, lookYaw, alive }
   */
  /** eyes, ported from Ballistica's SpazNode::Step (spaz_node.cc, MIT). Also runs while ragdolled. */
  eyes(dt, s) {
    // On its own 8 ms steps: an 8 % chance to blink every 20 steps, blink_ = 2 decaying 0.14 a step,
    // smoothed 0.25 a step; eyes shut while knocked out; the lids tilt 25 degrees (angry) while running
    // fast or punching.
    this._eyeAcc = Math.min(0.1, (this._eyeAcc || 0) + dt);
    while (this._eyeAcc >= 0.008) {
      this._eyeAcc -= 0.008; this._eyeStep = (this._eyeStep || 0) + 1;
      if (this._eyeStep % 20 === 0 && rnd() > 0.92) this.blinkB = 2;
      if (s.ko) this.blinkB = 2;
      this.blinkB = Math.max(0, (this.blinkB || 0) - 0.14);
      this.blink = this.blink + 0.25 * (Math.min(1, this.blinkB) - this.blink);
      const lidTarget = (this.gearAmt > 0.5 || s.punchMs < 300) ? 25 * Math.PI / 180 : 0;
      this.lidTilt = 0.8 * (this.lidTilt || 0) + 0.2 * lidTarget;
    }
  }

  /** the face over time: blinks, the reactive mood, the expression on top (expressions.js) */
  feelings(dt, s) {
    this.eyes(dt, s);
    for (const k in this.mood) this.mood[k] = damp(this.mood[k], this.moodTarget[k] || 0, 14, dt);
    for (const k in this.emo) this.emo[k] = damp(this.emo[k], this.emoTarget[k] || 0, 12, dt);
    const st = stateFace({ ...s, carrying: s.holdingFighter, sleep: (s.idleT || 0) > 15 ? 2 : (s.idleT || 0) > 12.5 ? 1 : 0, sprint: this.gearAmt > 0.6, grudge: s.grudge > 0.5 }, this.P.face);
    const cf = this.clipFace;
    const n = this.faces.step(dt, cf && (!st || st[1] < cf[1]) ? cf : st);
    const F = FACES[n];
    this.faceW = damp(this.faceW, n === 'neutral' ? 0 : 1, 16, dt);
    const soft = this.P.soften || 0;      // a face sculpted with a scowl (Titan) has to work harder to look pleased or sad
    for (const k of CHANNELS) {
      let v = F[k];
      if (soft) { const c = k === 'rL' ? 'sL' : 'sR'; if (k === 'rL' || k === 'rR') { if (v <= 0) v = v * 1.6 - soft * Math.max(0, F[c]); } else if (k === 'sL' || k === 'sR') v *= 1.7; }
      this.ch[k] = damp(this.ch[k], v, 20, dt);
    }
  }

  /** knocked out: the ragdoll has the body, the face, eyes and loose clay keep acting */
  limp(dt, s) {
    this.t += dt; this._limpDt = (this._limpDt || 0) + dt;
    this.off = { hip: [0, 0, 0], L: [0, 0, 0], R: [0, 0, 0], hop: 0, tip: 0 }; this.spin = 0; this.actW = 0; this.lastAct = null;
    this.feelings(dt, s);
    if (this.stepFps > 0 && this._limpDt < 1 / this.stepFps && !s.forcePose) return;
    this.compose(s); this.apply(); this.faceRig();
    this.dangle.step(this._limpDt, null); this._limpDt = 0;
  }

  update(dt, s) {
    this.t += dt;
    // squash & stretch spring on the whole puppet (continuous for smooth contact feel)
    this.squashV += (-this.squash * 170 - this.squashV * 11) * dt;
    this.squash += this.squashV * dt;
    const sq = clamp(this.squash, -0.35, 0.3);
    const sy = 1 + sq, sxz = 1 - sq * 0.45;
    { const b = this.baseScale * this.sizeK, w = 1 + 0.7 * this.flatK; this.model.scale.set(b * sxz * w, b * sy * Math.max(0.12, 1 - 0.88 * this.flatK), b * sxz * w); }

    // continuous state integration
    const runTarget = clamp(s.speed / (s.maxSpeed || 6.5), 0, 1);
    this.runAmt = damp(this.runAmt, s.grounded ? runTarget : this.runAmt * 0.5, 12, dt);
    // the feet's run circle (spaz_pose.cc): roll_amt -= rollScale * 0.021 * max(ballAngVel - 0.1, 0) per
    // 8 ms step, ball angular speed = speed / 0.3 m. Divided by our leg scale so the stride matches the ground.
    {
      const rg = s.runGas || 0, rollScale = rg * 0.8 + (1 - rg);
      const kLeg = this.legRig ? (this.legRig.hipY - this.legRig.ankleY) * this.baseScale / 0.4 : 1;
      this.roll -= rollScale * 0.021 * Math.max((s.grounded ? s.speed : 0) / 0.3 - 0.1, 0) * (dt / PUNCH.step) / kLeg;
      // the legs may blur, the arms may not: above about two swings a second they shook from frame to frame
      { let d = -this.roll - this.phase; const m = 13 * dt; this.armPh += clamp(d, -m, m); }
      this.phase = -this.roll;
    }
    this.airBlend = damp(this.airBlend, s.grounded ? 0 : 1, 14, dt);
    this.lean = damp(this.lean, s.accel || 0, 6, dt);
    this.flinch = Math.max(0, this.flinch - dt * 2.8);
    this.gearAmt = damp(this.gearAmt, s.grounded ? clamp(((s.gear || 0) - 0.75) / 0.2, 0, 1) : this.gearAmt, 6, dt);
    this.skidAmt = damp(this.skidAmt, s.skid > 0 ? 1 : 0, 18, dt);
    this.strain = damp(this.strain, s.holdingFighter ? 1 : 0, 6, dt);
    this.idleAmt = damp(this.idleAmt, (s.idleT || 0) > 2.5 ? 1 : 0, 4, dt);
    this.guard = damp(this.guard, s.holding || s.act ? 0 : 1, 8, dt);
    this.fight = damp(this.fight, s.fight || 0, 5, dt);
    this.feelings(dt, s);

    // stop-motion: hold poses for 1/stepFps, but never delay an action's first frame
    this._acc += dt; this._ikDt += dt;
    const step = this.stepFps > 0 ? 1 / this.stepFps : 0;
    if (step && this._acc < step && !s.forcePose) { this.root(); return; }
    this._acc = step ? this._acc % step : 0;
    this.compose(s);
    this.root();
    this.extras(s, this._ikDt);
    this.apply();
    this.faceRig();
    this.limbs(s, this._ikDt);
    if (this.hideHand) this.bones['hand' + this.hideHand]?.scale.setScalar(0.01);   // the robot's fist is out on its spring
    if (this.handK > 1) for (const [S] of SIDES) if (S !== this.hideHand) this.bones['hand' + S]?.scale.multiplyScalar(this.handK);      // BIG HANDS (cards.js)
    this.model.updateMatrixWorld(true);
    this.dangle.step(this._ikDt, this.push); this._ikDt = 0;
    if (this.mouth) {
      const d = this.mouth.morphTargetDictionary, inf = this.mouth.morphTargetInfluences;
      for (const k in this.mood) if (k in d) inf[d[k]] = clamp(this.mood[k], 0, 1);
    }
  }

  /** mouth open/ooh = scale of the mouth bone, smile/frown = the corner bones moving up/down, brows raise/lower */
  faceRig() {
    const F = this.face, B = this.bones, R = this.rest;
    if (!F) return;
    const m = this.mood, E = this.emo, hw = F.hw, d = F.dir, W = this.faceW, C = this.ch, mix = (a, b) => a + (b - a) * W;
    const jit = C.jit * W * Math.sin(this.t * 61) * 0.035;
    const open = clamp(mix(Math.max(m.open, m.ooh * 0.8), Math.max(C.open, C.ooh * 0.5)), 0, 1.1), ooh = clamp(mix(m.ooh, C.ooh), 0, 1);
    const sm = clamp(m.smile, 0, 1) - clamp(m.frown, 0, 1), cL = mix(sm, C.sL), cR = mix(sm, C.sR), sa = (cL + cR) / 2;
    // centre: taller when open, narrower for an 'ooh', wider when he bares his teeth; skew slides it to a side
    const sy = 1 + 1.3 * open + Math.abs(jit), sx = 1 - 0.35 * ooh + 0.12 * Math.max(0, sa) + 0.22 * C.wide * W;
    if (F.latX) B.mouth.scale.set(sx, sy, 1); else B.mouth.scale.set(1, sy, sx);
    B.mouth.position.copy(R.mouth.lp).addScaledVector(d.mouth.up, -0.12 * hw * open).addScaledVector(d.mouth.x, 0.2 * hw * C.skew * W);   // the jaw drops: the mouth hangs lower
    for (const [S, sg] of SIDES) {
      const n = 'mouth' + S, c = S === 'L' ? cL : cR, up = ((c > 0 ? 0.42 : 0.34) * c + jit) * hw - 0.1 * hw * open, inX = -sg * hw * (0.28 * ooh - 0.1 * Math.max(0, c) - 0.16 * C.wide * W) + 0.2 * hw * C.skew * W;
      B[n].position.copy(R[n].lp).addScaledVector(d[n].up, up).addScaledVector(d[n].x, inX);
    }
    // brows: up for surprise/fear/joy, down for anger and pain-squint (head-size relative)
    for (const S of ['L', 'R']) {
      const n = 'brow' + S; if (!B[n] || !d[n]) continue;
      const lift = mix(0.5 * E.surprise + 0.35 * E.fear + 0.18 * E.joy - 0.28 * E.angry - 0.12 * E.pain, 0.42 * C['b' + S] + 0.3 * Math.max(0, C.ball)) + jit;
      B[n].position.copy(R[n].lp).addScaledVector(d[n].up, hw * lift);
    }
    // the eyes: the whole ball swells when they pop, the pupil bone (it points forward) narrows and widens
    for (const S of ['L', 'R']) {
      B['ball' + S]?.scale.setScalar(1 + C.ball * W);
      const k = 1 + C.pup * W; B['eye' + S]?.scale.set(k, 1, k);
    }
    if (B.tongue) {
      const k = clamp(C.tg * W, 0, 1.1);
      B.tongue.visible = k > 0.03; B.tongue.scale.setScalar(Math.max(1e-3, k));
      B.tongue.position.copy(R.tongue.lp).addScaledVector(d.tongue.up, -0.35 * hw * open).addScaledVector(d.tongue.x, 0.2 * hw * C.skew * W);
    }
  }

  // ------------------------------------------------------------------ Ballistica limb targets
  /** yaw frame at the feet -> world */
  _w(l, s, out) {
    const c = Math.cos(s.yaw + this.spin), sn = Math.sin(s.yaw + this.spin), o = this.model.position;
    const k = this.sizeK; return out.set(o.x + (l.x * c + l.z * sn) * k, o.y + l.y * k, o.z + (l.z * c - l.x * sn) * k);      // the targets are written for his normal size
  }
  _l(w, s, out) {
    const c = Math.cos(s.yaw + this.spin), sn = Math.sin(s.yaw + this.spin), o = this.model.position, dx = w.x - o.x, dz = w.z - o.z;
    const k = 1 / this.sizeK; return out.set((dx * c - dz * sn) * k, (w.y - o.y) * k, (dx * sn + dz * c) * k);
  }

  /** hand and foot targets from spaz_pose.cc, solved with two-bone IK on top of the FK pose */
  limbs(s, dt) {
    const r = s.rig, B = this.bones;
    for (const [S] of SIDES) { B['upperarm' + S]?.scale.set(1, 1, 1); B['hand' + S]?.scale.set(1, 1, 1); }
    if (!r || this.frozenBones || !B.handL || !B.handR) return;
    const bs = (x, y, z) => new THREE.Vector3(x * r.kx, r.torsoY + y * r.k, r.shZ + z * r.k);
    const ms = this.t * 1000, ground = 1 - this.airBlend;
    const want = { L: null, R: null };   // { tgt (local), gain (per 8 ms step), w, exact }
    const gainOf = (stiff) => Math.max(0.03, PUNCH.fistSpring * stiff / 100);
    if (s.hang) {                     // both hands on the rim; a tired one comes off and flails
      for (const [S] of SIDES) if (s.hang[S]) want[S] = { tgt: this._l(s.hang[S], s, new THREE.Vector3()), w: 1, gain: gainOf(60) };
    } else if (s.holding && s.holdPos) {
      const h = this._l(s.holdPos, s, new THREE.Vector3());
      want.L = { tgt: h.clone().add(new THREE.Vector3(0.14 * r.k, 0, 0)), gain: gainOf(40), w: 1 };
      want.R = { tgt: h.clone().add(new THREE.Vector3(-0.14 * r.k, 0, 0)), gain: gainOf(40), w: 1 };
    } else if (s.arm && s.grabMs >= 160) {      // something big in his right hand (weapons.js): the hands go where the thing goes
      const P = armPose(s.arm, s.swing), fast = !!s.swing;
      want.R = { tgt: bs(...P.R), gain: gainOf(50), w: 1, exact: fast, armed: true }; if (P.L) want.L = { tgt: bs(...P.L), gain: gainOf(50), w: 1, exact: fast, armed: true };
    } else if (s.kit) {      // his own attack or quick move (kitPose.js)
      const P = kitPose(s.kit), g2 = s.kit.dur < 0.3 ? 80 : 50; want.R = { tgt: bs(...P.R), gain: gainOf(g2), w: 1, exact: true, armed: true }; want.L = { tgt: bs(...P.L), gain: gainOf(g2), w: 1, exact: true, armed: true };
    } else if (s.punchMs < 300 && s.fin !== 'headbutt') {
      const m = s.punchRight ? -1 : 1, P = s.punchRight ? 'R' : 'L', O = s.punchRight ? 'L' : 'R';
      want[P] = { tgt: this._l(s.fist, s, new THREE.Vector3()), w: 1, exact: true };   // the hand IS the fist
      want[O] = { tgt: bs(-0.2 * m, 0.1, 0), gain: gainOf(30), w: 1 };                   // pull the other hand back
    } else if (s.throwMs < 100) {
      want.L = { tgt: bs(0, 0.2, 0.8), gain: gainOf(10), w: 1 }; want.R = { tgt: bs(0, 0.2, 0.8), gain: gainOf(10), w: 1 };
    } else if (s.grabMs < 160 && ground > 0.5) {
      // pickup: wave the arms in front, swiping across in the second half
      const sw = s.grabMs >= 80;
      want.L = { tgt: bs(sw ? -0.1 : 0.4, 0.5, 0.7), gain: gainOf(6), w: 1 };
      want.R = { tgt: bs(sw ? 0.1 : -0.4, 0.2, 0.7), gain: gainOf(6), w: 1 };
    } else if (s.cursed) {
      const v1 = Math.sin(ms * 0.05) * 0.12, v2 = Math.cos(ms * 0.04) * 0.12;
      want.L = { tgt: bs(0.4 + v2, 0.4, 0.3 + v1), gain: gainOf(30), w: 1 };
      want.R = { tgt: bs(-0.4 - v2, 0.4, 0.3 + v1), gain: gainOf(30), w: 1 };
    }
    if (this.raised && this._raisedFree(s)) want[this.raised] = null;
    // our comedy poses win over the Ballistica arm targets while they play
    const comedy = s.hang ? 0 : Math.max(this.gearAmt * (s.punchMs < 300 ? 0 : 1), this.skidAmt, this.idleAmt, this.actW, s.action === 'grabMiss' ? 1 : 0, Math.min(1, this.flinch * 1.5), s.holding ? 0 : this.airBlend * (1 - (s.punchMs < 300 ? 1 : 0)));
    const steps = Math.max(1, Math.round(dt / PUNCH.step));
    for (const [S, sg] of SIDES) {
      const H = this.hands[S], W = want[S];
      const wt = W ? W.w * (1 - (W.armed ? this.actW : comedy)) : 0;
      if (H.w < 0.02 && wt > 0) { B['hand' + S].updateMatrixWorld(true); this._l(B['hand' + S].getWorldPosition(new THREE.Vector3()), s, H.p); H.v.set(0, 0, 0); }
      H.w = W?.exact ? wt : damp(H.w, wt, 16, dt);
      if (W) {
        if (W.exact) { H.p.copy(W.tgt); H.v.set(0, 0, 0); }
        else for (let i = 0; i < steps; i++) { H.v.addScaledVector(W.tgt.clone().sub(H.p), W.gain).multiplyScalar(1 - PUNCH.fistDamp); H.p.add(H.v); }
      }
      // short clay arms stretch to reach the target (rubber-clay punch). The upper arm is scaled along its
      // length (bones point along +Y) and every child inherits it, so the whole arm lengthens evenly and
      // thins a little (volume); the hand cancels it so the fist keeps its shape.
      const ua = B['upperarm' + S], hd = B['hand' + S], rf = this.rest['forearm' + S], rh = this.rest['hand' + S];
      ua.scale.set(1, 1, 1); hd.scale.set(1, 1, 1);
      if (H.w > 0.01) {
        const want = this._w(H.p, s, new THREE.Vector3());
        ua.updateMatrixWorld(true);
        const shw = ua.getWorldPosition(new THREE.Vector3());
        const len = (rf.lp.length() + rh.lp.length()) * this.model.scale.y, d = shw.distanceTo(want);
        const st = Math.min(MAX_STRETCH, Math.max(1, (d / (len * 0.97) - 1) * H.w + 1));
        if (st > 1.001) { const th = Math.pow(st, -0.3); ua.scale.set(th, st, th); hd.scale.set(1 / th, 1 / st, 1 / th); ua.updateMatrixWorld(true); }
        const pole = this._w(new THREE.Vector3(sg * 0.6, -0.5, -1), s, new THREE.Vector3()).sub(this.model.position);
        solveTwoBone(B['upperarm' + S], B['forearm' + S], B['hand' + S], this._w(H.p, s, new THREE.Vector3()), pole, H.w);
      }
    }
    // feet: a circle relative to the stand body (spaz_pose.cc "Update legs"), here measured from the ground
    const L = this.legRig;
    if (!L || !B.thighL || !B.footL) return;
    const O = this.off, lw = ground * (1 - (this.kneeW || 0)) * (1 - this.skidAmt) * (s.stick > 0 ? 1 : 1 - this.strain) * (1 - Math.min(1, Math.abs(O.tip) * 1.5));
    this.legW = this.kneeW > 0.3 ? 0 : damp(this.legW, lw, 14, dt);
    if (this.legW < 0.01) return;
    const kLeg = (L.hipY - L.ankleY) * this.baseScale / 0.4, rg = s.runGas || 0;
    const ss = Math.min(1, (s.stick || 0) * 2);
    const sy = this.model.scale.y / (this.baseScale * this.sizeK);
    for (const [S, sg] of SIDES) {
      const sn = S === 'L' ? Math.sin(this.roll) : -Math.sin(this.roll), cs = S === 'L' ? Math.cos(this.roll) : -Math.cos(this.roll);
      const lift = ss * 0.14 * sn + (S === 'L' ? 0.06 : 0.05) * rg;
      const z = 0.22 * cs * ((S === 'L' ? 1.4 : 1.3) * rg + (1 - rg));
      const o = O[S], foot = new THREE.Vector3(sg * (this.stepSep * L.hipX + o[0]) * this.baseScale, (L.ankleY * this.baseScale) * sy + Math.max(0, lift) * kLeg + o[1], L.hipZ * this.baseScale + z * kLeg + o[2]);
      const pole = this._w(new THREE.Vector3(sg * 0.15, 0, 1), s, new THREE.Vector3()).sub(this.model.position);
      solveTwoBone(B['thigh' + S], B['shin' + S], B['foot' + S], this._w(foot, s, new THREE.Vector3()), pole, this.legW);
      // keep the foot flat (its rest orientation, turned with the body)
      const f = B['foot' + S], pq = new THREE.Quaternion();
      f.parent.getWorldQuaternion(pq);
      const goal = this.model.quaternion.clone().multiply(this.rest['foot' + S].B);
      const q0 = f.quaternion.clone();
      f.quaternion.copy(pq.invert().multiply(goal));
      f.quaternion.copy(q0.slerp(f.quaternion, this.legW));
      f.updateMatrixWorld(true);
    }
  }

  compose(s) {
    this.pose = {};
    const t = this.t, ra = this.runAmt, ph = this.phase, air = this.airBlend;
    const ground = 1 - air;
    const lux = this.style === 'flyer', P = this.P;
    this.off = { hip: [0, 0, 0], L: [0, 0, 0], R: [0, 0, 0], hop: 0, tip: 0 }; this.push = {}; this.spinTo = null; this.clipFace = null;
    const mt = this.moodTarget;
    mt.open = 0; mt.smile = 0; mt.frown = 0; mt.ooh = 0;

    // ---------------------------------------------------------------- locomotion (legs, hips, spine)
    const breathe = Math.sin(t * 2.2) * 0.03;
    const crouch = (0.12 + (lux ? 0.06 : 0)) * this.guard * (1 - ra) * ground;
    for (const [S, sg] of SIDES) {
      const p = ph + (S === 'L' ? 0 : Math.PI);
      const swing = Math.sin(p);
      const lift = Math.max(0, Math.sin(p + 1.3));
      // run cycle
      this.set('thigh' + S, (-swing * 0.75 - 0.1) * ra * ground - crouch * 1.4, 0, sg * 0.08 * this.guard * (1 - ra));
      this.set('shin' + S, (0.25 + lift * 1.05) * ra * ground + crouch * 2.4);
      this.set('foot' + S, (-0.25 * swing) * ra * ground - crouch);
      // airborne: tuck going up, bicycle kick coming down
      const up = s.vy > 0 ? 1 : 0;
      this.set('thigh' + S, air * (up ? -0.75 : -0.35 + Math.sin(t * 16 + (S === 'L' ? 0 : 3)) * 0.4));
      this.set('shin' + S, air * (up ? 1.2 : 0.7));
    }
    const bob = Math.abs(Math.cos(ph)) * 0.035 * P.bob * ra * ground;
    // the ragdoll owns the hips while it is active (it places them in the world): never reset them here
    if (!(this.frozenBones && this.frozenBones.has('hips'))) {
      this.bones.hips.position.copy(this.rest.hips.lp);
      this.bones.hips.position.y += (bob - crouch * 0.22) / this.baseScale * 1;
    }
    // head and pelvis lag the torso on their own joints (spazTurn.js: neck 13/0.8, pelvis 1.5/0.06)
    this.set('hips', 0, Math.sin(ph) * 0.2 * ra * ground + clamp(s.hipTwist || 0, -0.8, 0.8), Math.sin(ph) * 0.07 * P.sway * ra * ground);
    this.set('spine', 0.08 * ra + this.lean * 0.12 + crouch * 0.5 + breathe * 0.3, -Math.sin(ph) * 0.12 * ra);
    this.set('chest', 0.06 * ra + breathe, -Math.sin(ph) * 0.14 * ra);
    this.set('head', -0.05 * ra - crouch * 0.6 - breathe * 0.4, (s.lookYaw ? clamp(s.lookYaw, -0.6, 0.6) * 0.5 : 0) + clamp(s.headTwist || 0, -0.9, 0.9));

    // ---------------------------------------------------------------- arms
    for (const [S, sg] of SIDES) {
      const p = ph + (S === 'L' ? Math.PI : 0);
      // locomotion arm swing
      this.set('upperarm' + S, Math.sin(p) * 0.7 * ra * ground * (1 - this.guard * 0.5), 0, sg * (0.12 + 0.1 * ra));
      this.set('forearm' + S, -1.0 * ra * ground);
      // wrestler guard: fists up in front of the chest
      const g = this.guard * ground * (1 - ra * 0.6);
      const bounce = lux ? Math.sin(t * 7) * 0.08 : Math.sin(t * 3) * 0.04;
      this.set('upperarm' + S, g * (GUARD.ua[0] + bounce), g * sg * GUARD.ua[1], g * sg * GUARD.ua[2]);
      this.set('forearm' + S, g * GUARD.fa[0], g * sg * GUARD.fa[1], g * sg * GUARD.fa[2]);
      // airborne: arms up and out, flailing when falling
      if (air > 0.01) {
        const fl = s.vy < 0 ? Math.sin(t * 19 + (S === 'L' ? 0 : 2)) * 0.6 : 0;
        this.set('upperarm' + S, air * (-1.9 + fl - (this.guard * ground * -0.75)), 0, air * sg * 0.5);
        this.set('forearm' + S, air * -0.4);
      }
    }
    // his own way to stand and to run (moves.js). Near an enemy the fists come up, but he keeps his manner
    {
      const rw = clamp(ra * 1.6 - 0.15, 0, 1) * ground, busy = Math.max(s.holding ? 1 : 0, this.strain);
      this.layer(P.stand(t), (1 - rw) * ground * (1 - 0.8 * this.fight) * (1 - busy) * (1 - ra));
      if (this.fight > 0.01 && P.guard) for (const [S] of SIDES) this.set('upperarm' + S, P.guard * this.fight * (1 - ra) * ground * (1 - busy) * 0.5);
      if (rw > 0.01) this.layer(P.run(this.armPh), rw * (1 - busy) * (s.punchMs < 300 ? 0.4 : 1));
    }
    if (!s.grounded && s.vy < -3) mt.ooh = 0.8;
    if (!s.grounded && s.vy > 2) mt.open = 0.6;

    // ---------------------------------------------------------------- comedy layer (our own)
    {
      const L = [['L', 1], ['R', -1]];
      // full gear: the body pitches forward, the mouth opens
      const w = this.gearAmt * ground * (s.holding ? 0 : 1);
      if (w > 0.01) { this.set('spine', 0.22 * w); this.set('head', -0.2 * w); mt.open = Math.max(mt.open, 0.7 * w); }
      // skid: heels dug in, leaning way back, arms windmilling for balance
      const k = this.skidAmt * ground;
      if (k > 0.01) {
        for (const [S, sg] of L) {
          this.blendTo('thigh' + S, -0.9, 0, sg * 0.1, k); this.blendTo('shin' + S, 0.2, 0, 0, k); this.blendTo('foot' + S, 0.6, 0, 0, k);
          this.blendTo('upperarm' + S, -1.6 + Math.sin(t * 22 + (S === 'L' ? 0 : 2)) * 0.9, 0, sg * 0.9, k);
          this.blendTo('forearm' + S, -0.3, 0, 0, k);
        }
        this.blendTo('spine', -0.45, 0, 0, k); this.blendTo('head', 0.25, 0, 0, k);
        mt.ooh = Math.max(mt.ooh, k); mt.open = Math.max(mt.open, 0.5 * k);
      }
      // carrying a whole wrestler overhead: knees knocking, body trembling, face straining
      const st = this.strain;
      if (st > 0.01) {
        const shake = Math.sin(t * 41) * 0.06 * st;
        for (const [S, sg] of L) {
          this.set('thigh' + S, -0.25 * st, 0, -sg * 0.12 * st + shake);
          this.set('shin' + S, 0.45 * st + Math.abs(Math.sin(t * 9 + (S === 'L' ? 0 : 1.5))) * 0.25 * st);
        }
        this.set('spine', -0.1 * st + shake); this.set('chest', shake * 1.5); this.set('head', 0.1 * st, 0, shake * 2);
        mt.frown = Math.max(mt.frown, 0.9 * st); mt.open = Math.max(mt.open, 0.3 * st);
      }
      // his own shape at the top of a jump
      if (air > 0.3 && !s.hang && !s.holding && !s.act && Math.abs(s.vy) < 3.5) {
        const j = (air - 0.3) / 0.7 * (1 - Math.abs(s.vy) / 3.5) * (s.punchMs < 300 ? 0.3 : 1), J = JUMP[P.jump](t);
        this.layer(J, Math.min(1, j * 1.3));
        if (J.twirl) this.spinTo = 2 * Math.PI * ease((3.5 - s.vy) / 7);
        for (const k of ['ooh', 'smile', 'open']) if (J[k]) mt[k] = Math.max(mt[k], J[k] * j);
      }
      // grabbed thin air: stumble forward and windmill
      if (s.action === 'grabMiss') {
        const m2 = Math.sin(clamp((s.actionT || 0) / 0.3, 0, 1) * Math.PI);
        for (const [S, sg] of L) this.blendTo('upperarm' + S, -1.2 + Math.sin(t * 25 + (S === 'L' ? 0 : 2)) * 0.8, 0, sg * 0.6, m2);
        this.set('spine', 0.4 * m2); this.set('head', 0.2 * m2); mt.ooh = Math.max(mt.ooh, m2);
      }
      // bored: his own fidgets in turn, then he nods off
      const id = this.idleAmt * ground * (1 - this.fight) * (s.act ? 0 : 1);
      if (id > 0.01 && s.idleT < 12.5) {
        if (!this.idle) this.idle = { i: Math.floor(rnd() * 2), t0: t };
        let C = clipOf(P, 'idle' + this.idle.i), it = t - this.idle.t0;
        if (it > C.dur + 0.9) { this.idle = { i: 1 - this.idle.i, t0: t }; C = clipOf(P, 'idle' + this.idle.i); it = 0; }
        const k = id * Math.min(1, it * 5) * clamp((C.dur - it) * 5, 0, 1);
        if (k > 0) { const f = this.layer(C.f(Math.min(it, C.dur), it / C.dur), k); if (f && k > 0.5) this.clipFace = [f, 2.5]; }
      } else this.idle = null;
    }

    // ---------------------------------------------------------------- actions
    const a = s.action, at = Math.max(0, s.actionT || 0);
    if (a === 'punch') {
      // wind 0.05 -> strike 0.11 -> hold -> recover 0.3
      const S = s.side > 0 ? 'L' : 'R', sg = s.side;
      const k = at < 0.05 ? -0.4 * (at / 0.05) : at < 0.11 ? -0.4 + 1.4 * ((at - 0.05) / 0.06) : at < 0.18 ? 1 : Math.max(0, 1 - (at - 0.18) / 0.14);
      const e = Math.max(0, k);
      this.set('chest', 0.1 * e, -sg * 0.55 * k);
      this.set('spine', 0.08 * e, -sg * 0.25 * k);
      this.set('upperarm' + S, -1.45 * e + this.guard * 0.75 * e, sg * 0.25 * e * this.guard, -sg * 0.35 * e);
      this.set('forearm' + S, 1.75 * this.guard * e * 0.95);
      this.set('hand' + S, 0, 0, 0);
      const O = S === 'L' ? 'R' : 'L';
      this.set('upperarm' + O, 0.3 * e);
      mt.open = 0.9 * e; mt.frown = 0.3;
      if (s.fin) this._finisher(s.fin, sg, S, clamp((s.actionT || 0) / 0.06 + 1, 0, 1) * (1 - e), e);
    }
    if (s.holding) {
      for (const [S, sg] of SIDES) { this.set('upperarm' + S, -2.75, 0, sg * 0.18); this.set('forearm' + S, -0.55); }
      this.set('spine', -0.12); mt.frown = 0.4;
    }
    if (s.swing) { const P = armPose(s.arm, s.swing); this.set('chest', P.lean ? P.lean * 0.6 : 0, P.turn || 0); this.set('spine', P.lean ? P.lean * 0.5 : 0, (P.turn || 0) * 0.5); this.set('hips', 0, (P.turn || 0) * 0.3); mt.open = 0.7; }
    if (s.kit) { const P = kitPose(s.kit); this.set('chest', P.lean * 0.5, P.turn); this.set('spine', P.lean * 0.45, P.turn * 0.5); this.set('hips', 0, P.turn * 0.3); mt.open = P.open; if (P.j) for (const j in P.j) this.blendTo(j, P.j[j][0], P.j[j][1], P.j[j][2], 1); this.kneeW = P.legs || 0; } else this.kneeW = 0;
    if (a === 'throw') {
      const k = at < 0.08 ? at / 0.08 : Math.max(0, 1 - (at - 0.08) / 0.25);
      for (const [S, sg] of SIDES) { this.set('upperarm' + S, -2.6 + 1.8 * k, 0, sg * 0.15); this.set('forearm' + S, -0.4); }
      this.set('spine', 0.35 * k); this.set('chest', 0.2 * k);
      mt.open = 1;
    }
    // a dropkick: lying in the air, both feet first; a miss: flat on his back for a moment (stunts.js)
    this.kickW = damp(this.kickW || 0, s.kick || 0, s.kick ? 40 : 16, Math.max(this._ikDt, 1 / 60)); this.flatW = damp(this.flatW || 0, s.flat || 0, 14, Math.max(this._ikDt, 1 / 60));
    if (this.kickW > 0.02 || this.flatW > 0.02) {
      const w = this.kickW, d = this.flatW, u = Math.max(w, d); this.off.tip -= 1.38 * w + 1.4 * d * (1 - w); this.off.hop += 0.12 * w; this.blendTo('spine', 0.25 * w, 0, 0, u); this.blendTo('chest', 0.2 * w, 0, 0, u); this.blendTo('head', 0.55 * w + 0.2 * d, 0, 0, u);
      for (const [S, sg] of SIDES) { this.blendTo('thigh' + S, -0.35 * w - 0.5 * d, 0, sg * (0.05 + 0.3 * d), u); this.blendTo('shin' + S, 0.05 * w + 0.7 * d, 0, 0, u); this.blendTo('upperarm' + S, -0.5 * w - 1.3 * d, 0, sg * (1.1 + 0.2 * d), u); this.blendTo('forearm' + S, -0.4, 0, 0, u); }
    }
    // taunts, victory dances, sulking, the signature's wind-up and release: a clip from moves.js owns the body
    if (s.act) this.lastAct = { ...s.act };
    this.actW = damp(this.actW, s.act ? 1 : 0, s.act?.name === 'go' ? 60 : 16, Math.max(this._ikDt, 1 / 60));
    if (!s.act && this.actW < 0.02) { this.actW = 0; this.lastAct = null; }
    if (this.lastAct) {
      const A = this.lastAct, C = A.name === 'charge' ? null : clipOf(P, A.name), loop = A.name === 'win' || A.name === 'lose';
      const pose = A.name === 'charge' ? P.charge(A.t, A.u) : C.f(loop ? A.t % C.dur : Math.min(A.t, C.dur), Math.min(1, A.t / C.dur));
      const sp = this.spinTo, f = this.layer(pose, this.actW);
      if (!s.act) this.spinTo = sp;
      if (s.act && f) this.clipFace = [f, 6.5];
    }
    if (this.spinTo !== null) this.spin = this.spinTo;
    else if (this.spin) {                       // a full turn is no turn; what is left unwinds
      this.spin = Math.atan2(Math.sin(this.spin), Math.cos(this.spin)) * Math.exp(-14 * Math.max(this._ikDt, 1 / 60));
      if (Math.abs(this.spin) < 0.01) this.spin = 0;
    }
    if (!(this.frozenBones && this.frozenBones.has('hips'))) {
      const h = this.off.hip;
      if (h[0] || h[1] || h[2]) this.bones.hips.position.add(_v.set(h[0], h[1], h[2]).applyQuaternion(this.rest.hips.A));
    }
    // no head (heads.js): he cannot see. Slowly: arms out in front, feeling for it; running: both hands in the air
    this.blindW = damp(this.blindW || 0, s.headless && !s.hang && !s.holding && !a && !s.act ? 1 : 0, 9, Math.max(this._ikDt, 1 / 60));
    if (this.blindW > 0.02) {
      const w = this.blindW; for (const [S, sg] of SIDES) {
        const p = t * (4 + 9 * ra) + (S === 'L' ? 0 : 2.1); this.blendTo('upperarm' + S, -1.42 + 0.24 * Math.sin(p) - 1.1 * ra, 0, sg * (0.12 + 0.2 * Math.sin(p * 0.7) + 0.35 * ra), w); this.blendTo('forearm' + S, -0.2 - 0.25 * Math.sin(p + 1), 0, 0, w); this.blendTo('hand' + S, -0.35 + 0.3 * Math.sin(p * 1.7), 0, 0, w);
      }
      this.set('spine', 0.1 * w, 0.16 * Math.sin(t * 2.3) * w * (1 - ra), 0.1 * Math.sin(t * 3.1) * w);
    }
    // hanging off the rim: arms up, legs pedalling for a hold that is not there, faster as the fingers go; the climb hauls the chest over
    this.hangW = damp(this.hangW || 0, s.hang ? 1 : 0, 22, Math.max(this._ikDt, 1 / 60));
    if (this.hangW > 0.02) {
      const H = s.hang || { u: 1, phase: 'climb', t: 1 }, w = this.hangW, tired = 1 - H.u, c = H.phase === 'climb' ? clamp(H.t / 0.5, 0, 1) : 0, hz = 7 + 9 * tired;
      if (H.phase === 'ride' || H.phase === 'fist') {       // on a giant (climb.js): knees round him, hand over hand; at the top he sits astride. In his fist: everything kicks
        const top = H.phase === 'ride' ? clamp((H.u - 0.7) / 0.3, 0, 1) : 0, kick = H.phase === 'fist' ? 1 : 0;
        for (const [S, sg] of SIDES) {
          const p = S === 'L' ? 0 : Math.PI, k = Math.sin(t * (kick ? 21 : 17) + p) * (1 - top);
          this.blendTo('upperarm' + S, kick ? -2.6 + 0.5 * k : -1.7, 0, sg * (kick ? 0.7 : 0.25), w); this.blendTo('forearm' + S, -0.5, 0, 0, w);
          this.blendTo('thigh' + S, kick ? -0.5 - 0.8 * k : -1.05 - 0.4 * k - 0.35 * top, 0, sg * (0.45 + 0.3 * top), w); this.blendTo('shin' + S, kick ? 0.7 + 0.6 * k : 1.5 - 0.2 * top, 0, 0, w); this.blendTo('foot' + S, 0.35, 0, 0, w);
        }
        this.blendTo('spine', kick ? 0.2 * Math.sin(t * 17) : 0.2, 0, 0.1 * Math.sin(t * 8.5) * (1 - top), w); this.blendTo('chest', kick ? 0 : 0.12, 0, 0, w); this.blendTo('head', kick ? -0.2 : -0.28 + 0.4 * top, 0, 0, w);
      } else {
      for (const [S, sg] of SIDES) {
        const k = Math.sin(t * hz + (S === 'L' ? 0 : Math.PI)), flail = H[S] === null ? Math.sin(t * 23) * 0.7 : 0;
        this.blendTo('upperarm' + S, -2.9 + 1.5 * c + flail, 0, sg * (0.12 + (H[S] === null ? 0.6 : 0)), w); this.blendTo('forearm' + S, -0.2 - 0.6 * c, 0, 0, w);
        this.blendTo('thigh' + S, (-0.35 - 0.5 * k) * (1 - c) - (S === 'L' ? 1.7 : 0.1) * Math.sin(Math.PI * c), 0, sg * 0.12, w); this.blendTo('shin' + S, (0.55 + 0.45 * Math.cos(t * hz + (S === 'L' ? 0 : Math.PI))) * (1 - c) + 1.3 * Math.sin(Math.PI * c), 0, 0, w); this.blendTo('foot' + S, 0.3, 0, 0, w);
      }
      this.blendTo('spine', -0.08 + 0.55 * Math.sin(Math.PI * c), 0, 0.09 * Math.sin(t * 4.2) * (1 - c), w); this.blendTo('chest', H.phase === 'pull' ? 0.35 : 0, H.phase === 'pull' ? 0.5 : 0, 0, w);
      this.blendTo('head', -0.42 + 0.3 * c, 0.3 * Math.sin(t * 2.7) * (1 - tired) * (1 - c), tired > 0.6 ? 0.07 * Math.sin(t * 37) : 0, w);
      }
    }
    // toes over the drop: leaning back from it, arms going round like a windmill
    this.teeW = damp(this.teeW || 0, s.act || s.hang ? 0 : s.teeter || 0, 9, Math.max(this._ikDt, 1 / 60));
    if (this.teeW > 0.02) {
      const w = this.teeW, a = t * 13; for (const [S, sg] of SIDES) { const p = a + (S === 'L' ? 0 : 1.9); this.blendTo('upperarm' + S, -1.35 + 0.95 * Math.sin(p), 0, sg * (0.95 + 0.4 * Math.cos(p)), 0.9 * w); this.blendTo('forearm' + S, -0.25, 0, 0, w); }
      this.set('spine', (-0.16 + 0.2 * Math.sin(t * 5.3)) * w, 0, 0.12 * Math.sin(t * 4.1) * w); this.set('head', 0.22 * w); this.off.hip[2] -= 0.03 * w;
    }
    // ---------------------------------------------------------------- reactions
    if (this.flinch > 0) {
      // whip-back: the upper body is thrown the way the blow pushes, the head snaps further and turns away,
      // the arms fling open, the knees give a little. Pitch is x (+ = forward), side lean is z (+ = toward our right)
      const f = Math.min(1, this.flinch), px = this.flinchX, pz = this.flinchZ, e = f * f * (3 - 2 * f);
      this.set('spine', 0.35 * pz * e, 0, -0.3 * px * e);
      this.set('chest', 0.5 * pz * e, 0.25 * px * e, -0.35 * px * e);
      this.set('head', 0.7 * pz * e, 0.45 * px * e, -0.45 * px * e);
      for (const [S, sg] of SIDES) {
        this.blendTo('upperarm' + S, -0.6 - 0.5 * pz, 0, sg * 0.95, 0.85 * e);
        this.blendTo('forearm' + S, -0.35, 0, 0, 0.85 * e);
      }
      for (const [S] of SIDES) this.set('shin' + S, 0.25 * e * ground);
      mt.frown = Math.max(mt.frown, f); mt.open = Math.max(mt.open, f * 0.8); mt.ooh = Math.max(mt.ooh, 0.5 * f);
    }
    if (s.dizzy) { this.set('head', Math.sin(t * 5) * 0.25, 0, Math.cos(t * 5) * 0.25); mt.ooh = 0.6; }
    if (s.hurt > 0.6) mt.frown = Math.max(mt.frown, 0.5);

    // ---------------------------------------------------------------- face
    // emotions from what is happening to us (fighter.js passes the event timers): brows, lids, mouth
    const et = this.emoTarget, pain = clamp(this.flinch, 0, 1);
    et.angry = Math.max(a === 'punch' || s.holding ? 1 : 0, s.grudge || 0, s.holdingFighter ? 0.6 : 0);
    et.joy = Math.max(s.gloat || 0, s.laugh || 0, this.idleAmt * 0.4);
    et.fear = Math.max(s.carried ? 1 : 0, s.danger || 0, !s.grounded && s.vy < -6 ? 0.8 : 0);
    et.pain = Math.max(pain, s.hurt > 0.6 ? 0.35 : 0, s.dizzy ? 0.6 : 0);
    et.surprise = s.surprise || 0;
    if (s.laugh > 0) {          // laughing at someone else's knockout: head thrown back, shoulders bouncing
      const L = s.laugh, bob = Math.abs(Math.sin(t * 16)) * L;
      this.set('chest', -0.15 * L + 0.08 * bob); this.set('head', -0.12 * L + 0.1 * bob);
      mt.smile = Math.max(mt.smile, L); mt.open = Math.max(mt.open, 0.4 + 0.5 * bob);
    }
    if (s.gloat > 0 && !s.act) {   // just knocked someone out: chest puffed, chin up
      const G = s.gloat; this.set('chest', -0.15 * G); this.set('head', -0.1 * G, Math.sin(t * 3) * 0.2 * G);
      mt.smile = Math.max(mt.smile, G); mt.open = Math.max(mt.open, 0.25 * G);
    }
    if (s.carried) {            // lifted overhead: panic, legs kicking
      const k = Math.sin(t * 14);
      this.set('thighL', 0.5 * k); this.set('thighR', -0.5 * k); this.set('shinL', 0.6); this.set('shinR', 0.6);
      mt.ooh = Math.max(mt.ooh, 0.8); mt.open = Math.max(mt.open, 0.7);
    }
    if (s.danger > 0.3 && !s.carried) { mt.ooh = Math.max(mt.ooh, 0.6 * s.danger); }
    if (et.surprise > 0.3) mt.open = Math.max(mt.open, et.surprise);
    if (et.angry > 0.5 && !mt.smile) mt.frown = Math.max(mt.frown, 0.5 * et.angry);
    const E = this.emo, W = this.faceW, C = this.ch, mix = (x, y) => x + (y - x) * W, jt = C.jit * W * Math.sin(t * 53) * 0.03;
    this.set('head', C.hx * W, C.hy * W, C.hz * W + jt);
    for (const [S, sg] of SIDES) {
      // lids: blink > squint (anger, pain, dizzy) ; fear and surprise open the eyes wide (lid pulled up)
      const squint = Math.max(0.45 * E.angry, 0.6 * E.pain, s.dizzy ? 0.7 : 0, 0.35 * E.joy * mt.smile);
      const open = mix(squint - 0.35 * Math.max(E.fear, E.surprise), C['l' + S]);
      const close = open + (1.25 - open) * this.blink;           // Ballistica blink_smooth_: 0 open .. 1 shut
      this.set('lid' + S, close, 0, -sg * (mix(0.35 * E.angry, 0.5 * C.tilt) + this.lidTilt * (1 - W)) + sg * 0.25 * E.pain * (1 - W));
      // brow roll (checked in mizan/faces.mjs): inner end down for anger, inner end up for worry / pain
      this.set('brow' + S, 0, 0, sg * mix(0.4 * E.angry - 0.35 * Math.max(E.fear, E.pain), 0.4 * C['r' + S]) + jt);
      const roll = s.ko || s.dazed ? 0.35 : 0;                   // dizzy eyes swim, each its own way
      this.set('eye' + S, -0.4 * C.ly * W + roll * Math.sin(t * 9 * sg), (s.lookYaw ? clamp(s.lookYaw, -0.5, 0.5) * (1 - 0.7 * W) : 0) + 0.5 * C.lx * W + roll * Math.cos(t * 9 * sg), 0);
    }
    this.set('jaw', mt.open * 0.12);
    if (this.rest.tongue && C.tg > 0.03) this.set('tongue', 0.12 * Math.sin(t * 13) * C.tg, 0.18 * Math.sin(t * 8.5) * C.tg, 0);
  }

  /** the third punch of a combo is his own. a: how wound up he still is, e: how far the blow is out */
  _finisher(kind, sg, S, a, e) {
    const B = (n, x, y, z, w) => this.blendTo(n, x, y, z, w), O = this.off;
    if (kind === 'uppercut') { B('spine', 0.45 * a - 0.35 * e, 0, 0, 1); this.set('chest', -0.25 * e, -sg * 0.3 * e); this.set('head', -0.45 * e); O.hip[1] += -0.09 * a + 0.05 * e; O.hop += 0.08 * e; }
    else if (kind === 'hook') { this.set('chest', 0, sg * 0.7 * a - sg * 0.6 * e); this.set('hips', 0, -sg * 0.35 * e); this.set('head', 0, -sg * 0.5 * a + sg * 0.5 * e); O.hip[1] -= 0.04; }
    else if (kind === 'hammer') { B('spine', -0.4 * a + 0.55 * e, 0, 0, 1); this.set('head', 0.2 * a - 0.3 * e); O.hop += 0.06 * a; O.hip[1] -= 0.1 * e; B('upperarm' + (S === 'L' ? 'R' : 'L'), -2.4 * a - 0.5 * e, 0, -sg * 0.3, 1); }
    else if (kind === 'backfist') { this.set('chest', 0, -sg * 0.8 * a + sg * 1.3 * e); this.set('hips', 0, sg * 0.4 * e); this.set('head', 0, sg * 0.6 * a - sg * 0.7 * e); O[S][2] += 0.07 * e; }
    else if (kind === 'headbutt') {
      B('spine', -0.5 * a + 0.75 * e, 0, 0, 1); B('neck', -0.3 * a + 0.35 * e, 0, 0, 1); B('head', -0.4 * a + 0.35 * e, 0, 0, 1);
      for (const [Q, q] of SIDES) { B('upperarm' + Q, 0.75, 0, q * 0.45, 1); B('forearm' + Q, -0.5, 0, 0, 1); }
      O.hip[2] += -0.05 * a + 0.12 * e; O.hip[1] -= 0.03 * e;
    }
  }
}
