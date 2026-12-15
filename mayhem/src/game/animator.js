// Procedural, physics-reactive animation for the shared clay-wrestler skeleton.
//
// Pose maths: every joint gets a delta rotation `d` expressed in the character's REST frame
// (X = pitch, Y = yaw, Z = roll; +Z forward, +X = character's left). The bone's local rotation is
//     local = inverse(parentRestWorld) * d * restWorld
// so deltas compose naturally down the hierarchy and authors never see bone-roll conventions.
// Conventions (empirically: limbs hang along -Y):  limb forward swing = -X, knee bend = +X,
// elbow bend = -X, arm outward = +Z for .L / -Z for .R, spine lean forward = +X, yaw +Y.
import * as THREE from 'three';
import { clamp, damp } from '../core/rng.js';

const NAMES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'jaw',
  'upperarmL', 'forearmL', 'handL', 'thighL', 'shinL', 'footL', 'eyeL', 'lidL', 'browL',
  'upperarmR', 'forearmR', 'handR', 'thighR', 'shinR', 'footR', 'eyeR', 'lidR', 'browR'];
const SIDES = [['L', 1], ['R', -1]];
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
    model.position.copy(saved.p); model.quaternion.copy(saved.q); model.scale.copy(saved.s);
    this.mouth = null;
    model.traverse((o) => { if (o.isMesh && o.morphTargetDictionary && 'open' in o.morphTargetDictionary) this.mouth = o; });
    this.pose = {};
    this.style = opts.style || 'brawler';
    this.phase = 0;
    this.t = 0;
    this.blinkT = 2; this.blink = 0;
    this.squash = 0; this.squashV = 0;
    this.flinch = 0;
    this.lean = 0;
    this.runAmt = 0; this.gearAmt = 0; this.skidAmt = 0; this.strain = 0; this.idleAmt = 0;
    this.airBlend = 0;
    this.guard = 1;
    this.stepFps = opts.stepFps ?? 24;   // stop-motion pose stepping (0 = continuous)
    this._acc = 0;
    this.mood = { open: 0, smile: 0, frown: 0, ooh: 0 };
    this.moodTarget = { ...this.mood };
    this.enabled = true;
    this.frozenBones = null;   // set by ragdoll: bones it drives
    this.baseScale = opts.scale ?? 1;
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

  apply() {
    for (const [n, r] of Object.entries(this.rest)) {
      if (this.frozenBones && this.frozenBones.has(n)) continue;
      const b = this.bones[n];
      const p = this.pose[n];
      if (!p) { b.quaternion.copy(r.lq); continue; }
      _e.set(p[0], p[1], p[2], 'YXZ');
      _q.setFromEuler(_e);
      b.quaternion.copy(r.A).multiply(_q).multiply(r.B);
    }
  }

  landed(speed) {
    this.squashV -= clamp(speed / 14, 0.05, 0.9) * 5.5;
  }
  hit(strength = 1) { this.flinch = Math.min(1.4, this.flinch + strength); }
  jumped() { this.squashV += 3.2; }

  /**
   * s: { speed, maxSpeed, grounded, vy, action, actionT, side, hurt, dizzy, celebrate, holding, lookYaw, alive }
   */
  update(dt, s) {
    this.t += dt;
    // squash & stretch spring on the whole puppet (continuous for smooth contact feel)
    this.squashV += (-this.squash * 170 - this.squashV * 11) * dt;
    this.squash += this.squashV * dt;
    const sq = clamp(this.squash, -0.35, 0.3);
    const sy = 1 + sq, sxz = 1 - sq * 0.45;
    this.model.scale.set(this.baseScale * sxz, this.baseScale * sy, this.baseScale * sxz);

    // continuous state integration
    const runTarget = clamp(s.speed / (s.maxSpeed || 6.5), 0, 1);
    this.runAmt = damp(this.runAmt, s.grounded ? runTarget : this.runAmt * 0.5, 12, dt);
    this.phase += (s.grounded ? s.speed : 0) * dt / 0.78 * Math.PI;
    this.airBlend = damp(this.airBlend, s.grounded ? 0 : 1, 14, dt);
    this.lean = damp(this.lean, s.accel || 0, 6, dt);
    this.flinch = Math.max(0, this.flinch - dt * 3.2);
    this.gearAmt = damp(this.gearAmt, s.grounded ? clamp(((s.gear || 0) - 0.4) / 0.3, 0, 1) : this.gearAmt, 6, dt);
    this.skidAmt = damp(this.skidAmt, s.skid > 0 ? 1 : 0, 18, dt);
    this.strain = damp(this.strain, s.holdingFighter ? 1 : 0, 6, dt);
    this.idleAmt = damp(this.idleAmt, (s.idleT || 0) > 2.5 ? 1 : 0, 4, dt);
    this.guard = damp(this.guard, s.holding || s.celebrate ? 0 : 1, 8, dt);
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = 0.14; this.blinkT = 1.8 + Math.random() * 3.2; }
    this.blink = Math.max(0, this.blink - dt);
    for (const k in this.mood) this.mood[k] = damp(this.mood[k], this.moodTarget[k] || 0, 14, dt);

    // stop-motion: hold poses for 1/stepFps, but never delay an action's first frame
    this._acc += dt;
    const step = this.stepFps > 0 ? 1 / this.stepFps : 0;
    if (step && this._acc < step && !s.forcePose) return;
    this._acc = step ? this._acc % step : 0;
    this.compose(s);
    this.apply();
    if (this.mouth) {
      const d = this.mouth.morphTargetDictionary, inf = this.mouth.morphTargetInfluences;
      for (const k in this.mood) if (k in d) inf[d[k]] = clamp(this.mood[k], 0, 1);
    }
  }

  compose(s) {
    this.pose = {};
    const t = this.t, ra = this.runAmt, ph = this.phase, air = this.airBlend;
    const ground = 1 - air;
    const lux = this.style === 'flyer';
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
    const bob = Math.abs(Math.cos(ph)) * 0.035 * ra * ground;
    // the ragdoll owns the hips while it is active (it places them in the world): never reset them here
    if (!(this.frozenBones && this.frozenBones.has('hips'))) {
      this.bones.hips.position.copy(this.rest.hips.lp);
      this.bones.hips.position.y += (bob - crouch * 0.22) / this.baseScale * 1;
    }
    this.set('hips', 0, Math.sin(ph) * 0.2 * ra * ground);
    this.set('spine', 0.08 * ra + this.lean * 0.12 + crouch * 0.5 + breathe * 0.3, -Math.sin(ph) * 0.12 * ra);
    this.set('chest', 0.06 * ra + breathe, -Math.sin(ph) * 0.14 * ra);
    this.set('head', -0.05 * ra - crouch * 0.6 - breathe * 0.4, s.lookYaw ? clamp(s.lookYaw, -0.6, 0.6) * 0.5 : 0);

    // ---------------------------------------------------------------- arms
    for (const [S, sg] of SIDES) {
      const p = ph + (S === 'L' ? Math.PI : 0);
      // locomotion arm swing
      this.set('upperarm' + S, Math.sin(p) * 0.7 * ra * ground * (1 - this.guard * 0.5), 0, sg * (0.12 + 0.1 * ra));
      this.set('forearm' + S, -1.0 * ra * ground);
      // wrestler guard: fists up in front of the chest
      const g = this.guard * ground * (1 - ra * 0.6);
      const bounce = lux ? Math.sin(t * 7) * 0.08 : Math.sin(t * 3) * 0.04;
      this.set('upperarm' + S, g * (-0.75 + bounce), g * sg * -0.25, g * sg * 0.15);
      this.set('forearm' + S, g * -1.75);
      // airborne: arms up and out, flailing when falling
      if (air > 0.01) {
        const fl = s.vy < 0 ? Math.sin(t * 19 + (S === 'L' ? 0 : 2)) * 0.6 : 0;
        this.set('upperarm' + S, air * (-1.9 + fl - (this.guard * ground * -0.75)), 0, air * sg * 0.5);
        this.set('forearm' + S, air * -0.4);
      }
    }
    if (!s.grounded && s.vy < -3) mt.ooh = 0.8;
    if (!s.grounded && s.vy > 2) mt.open = 0.6;

    // ---------------------------------------------------------------- comedy layer (our own)
    {
      const L = [['L', 1], ['R', -1]];
      // full-gear "panic sprint": arms pinwheel in huge circles, body pitched way forward, mouth open
      const w = this.gearAmt * ground * (s.holding ? 0 : 1);
      if (w > 0.01) {
        for (const [S, sg] of L) {
          const a = -(ph * 1.6 + (S === 'L' ? 0 : Math.PI));
          this.blendTo('upperarm' + S, a, 0, sg * 0.55, w);
          this.blendTo('forearm' + S, -0.5 + Math.sin(ph * 3.2) * 0.3, 0, 0, w);
        }
        this.set('spine', 0.35 * w); this.set('head', -0.3 * w);
        mt.open = Math.max(mt.open, 0.7 * w); mt.ooh = Math.max(mt.ooh, 0.4 * w);
      }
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
      // jump style: the high-flyer does a star jump at the top, the big man tucks into a cannonball
      if (air > 0.3 && !s.holding && Math.abs(s.vy) < 3.5) {
        const j = (air - 0.3) / 0.7 * (1 - Math.abs(s.vy) / 3.5);
        if (lux) {
          for (const [S, sg] of L) { this.blendTo('thigh' + S, -0.1, 0, sg * 0.7, j); this.blendTo('shin' + S, 0.1, 0, 0, j); this.blendTo('upperarm' + S, -0.6, 0, sg * 1.9, j); this.blendTo('forearm' + S, 0, 0, 0, j); }
          mt.smile = Math.max(mt.smile, j);
        } else {
          for (const [S, sg] of L) { this.blendTo('thigh' + S, -1.6, 0, sg * 0.15, j); this.blendTo('shin' + S, 2.0, 0, 0, j); this.blendTo('upperarm' + S, -0.9, 0, -sg * 0.3, j); this.blendTo('forearm' + S, -2.0, 0, 0, j); }
          this.set('spine', 0.4 * j); mt.ooh = Math.max(mt.ooh, j);
        }
      }
      // reaching for a grab: lunge with both arms out
      if (s.action === 'grabReach') {
        const g2 = Math.sin(clamp((s.actionT || 0) / 0.2, 0, 1) * Math.PI);
        for (const [S, sg] of L) { this.blendTo('upperarm' + S, -1.45, sg * -0.2, sg * 0.25, g2); this.blendTo('forearm' + S, -0.15, 0, 0, g2); }
        this.set('spine', 0.3 * g2); mt.open = Math.max(mt.open, 0.5 * g2);
      }
      // grabbed thin air: stumble forward and windmill
      if (s.action === 'grabMiss') {
        const m2 = Math.sin(clamp((s.actionT || 0) / 0.3, 0, 1) * Math.PI);
        for (const [S, sg] of L) this.blendTo('upperarm' + S, -1.2 + Math.sin(t * 25 + (S === 'L' ? 0 : 2)) * 0.8, 0, sg * 0.6, m2);
        this.set('spine', 0.4 * m2); this.set('head', 0.2 * m2); mt.ooh = Math.max(mt.ooh, m2);
      }
      // bored: the big man bounces his pecs, the luchador waves the camera over ("come on!")
      const id = this.idleAmt * ground * this.guard;
      if (id > 0.01) {
        if (lux) {
          this.blendTo('upperarmR', -1.5, 0, -0.5, id); this.blendTo('forearmR', -1.2 + Math.sin(t * 9) * 0.7, 0, 0, id);
          this.set('hips', 0, Math.sin(t * 4) * 0.15 * id); mt.smile = Math.max(mt.smile, id);
        } else {
          const pec = Math.max(0, Math.sin(t * 8)) * id;
          this.blendTo('upperarmL', -0.3, 0, 0.9, id); this.blendTo('upperarmR', -0.3, 0, -0.9, id);
          this.blendTo('forearmL', 0, 0, 1.6, id); this.blendTo('forearmR', 0, 0, -1.6, id);
          this.set('chest', -0.12 * pec, Math.sin(t * 4) * 0.1 * id); this.set('head', -0.15 * id);
          mt.smile = Math.max(mt.smile, 0.8 * id);
        }
      }
    }

    // ---------------------------------------------------------------- actions
    const a = s.action, at = s.actionT || 0;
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
    }
    if (s.holding) {
      for (const [S, sg] of SIDES) { this.set('upperarm' + S, -2.75, 0, sg * 0.18); this.set('forearm' + S, -0.55); }
      this.set('spine', -0.12); mt.frown = 0.4;
    }
    if (a === 'throw') {
      const k = at < 0.08 ? at / 0.08 : Math.max(0, 1 - (at - 0.08) / 0.25);
      for (const [S, sg] of SIDES) { this.set('upperarm' + S, -2.6 + 1.8 * k, 0, sg * 0.15); this.set('forearm' + S, -0.4); }
      this.set('spine', 0.35 * k); this.set('chest', 0.2 * k);
      mt.open = 1;
    }
    if (s.celebrate) {
      // double-biceps flex, alternating with a fist pump
      const flip = Math.floor(t * 1.2) % 2 === 0;
      for (const [S, sg] of SIDES) {
        if (flip || S === 'L') {
          this.set('upperarm' + S, -0.2, 0, sg * 1.45); this.set('forearm' + S, 0, 0, sg * 1.7 + Math.sin(t * 9) * 0.12 * sg);
        } else { this.set('upperarm' + S, -2.9, 0, sg * 0.2); this.set('forearm' + S, -0.3 + Math.sin(t * 10) * 0.3); }
      }
      this.set('chest', -0.12); this.set('head', -0.2);
      mt.smile = 1; mt.open = 0.35;
    }
    // ---------------------------------------------------------------- reactions
    if (this.flinch > 0) {
      const f = this.flinch;
      this.set('chest', -0.45 * f); this.set('head', -0.5 * f);
      mt.frown = Math.max(mt.frown, f); mt.open = Math.max(mt.open, f * 0.7);
    }
    if (s.dizzy) { this.set('head', Math.sin(t * 5) * 0.25, 0, Math.cos(t * 5) * 0.25); mt.ooh = 0.6; }
    if (s.hurt > 0.6) mt.frown = Math.max(mt.frown, 0.5);

    // ---------------------------------------------------------------- face
    const angry = a === 'punch' || s.holding ? 1 : 0;
    for (const [S, sg] of SIDES) {
      const close = this.blink > 0 ? 1.25 : s.dizzy ? 0.7 : angry ? 0.45 : 0;
      this.set('lid' + S, close, 0, -sg * 0.35 * angry);
      this.set('brow' + S, 0, 0, -sg * 0.35 * angry + sg * 0.2 * this.flinch);
      this.set('eye' + S, 0, s.lookYaw ? clamp(s.lookYaw, -0.5, 0.5) : 0, 0);
    }
    this.set('jaw', mt.open * 0.12);
  }
}
