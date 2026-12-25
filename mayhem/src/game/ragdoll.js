// Knockout ragdoll: 10 Rapier bodies built from the CURRENT posed skeleton (seamless hand-off),
// each body's origin = its bone's joint, orientation = the bone's world rotation, so driving the
// skeleton back is just "bone world transform = body transform".
import { rnd } from '../core/rng.js';
import * as THREE from 'three';
import { RAPIER, GROUPS } from './world.js';

const PARTS = [
  // bone, parentBone (for joint), end (bone name or [offset in char space]), radius, density
  ['hips', null, 'spine', 0.15, 2.0],
  ['spine', 'hips', 'neck', 0.19, 1.6],
  ['head', 'spine', [0, 0.2, 0], 0.13, 1.0],
  ['upperarmL', 'spine', 'forearmL', 0.07, 1.0], ['forearmL', 'upperarmL', 'handL', 0.065, 1.0],
  ['upperarmR', 'spine', 'forearmR', 0.07, 1.0], ['forearmR', 'upperarmR', 'handR', 0.065, 1.0],
  ['thighL', 'hips', 'shinL', 0.08, 1.2], ['shinL', 'thighL', 'footL', 0.065, 1.2],
  ['thighR', 'hips', 'shinR', 0.08, 1.2], ['shinR', 'thighR', 'footR', 0.065, 1.2],
];
const CORE = [['hips', 'pelvis'], ['spine', 'torso'], ['head', 'head']];
const LIMB_GROUPS = ((32 << 16) | 1);   // member SENSOR, touches WORLD only (world.js G): rays and fighters never see them
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();

export class Ragdoll {
  constructor(phys, animator, owner, { girth = 1, extend = 1 } = {}) {
    this.phys = phys; this.anim = animator; this.owner = owner;
    this.girth = girth; this.extend = extend;
    this.active = false;
    this.bodies = {};
    this.joints = [];
  }

  /** Build bodies from the current pose. vel: initial linear velocity {x,y,z} */
  activate(vel, angVel = { x: 0, y: 0, z: 0 }) {
    if (this.active) return;
    const W = this.phys.world, B = this.anim.bones;
    this.anim.model.updateMatrixWorld(true);
    for (const [bn, , end, r, dens] of PARTS) {
      const bone = B[bn];
      const p = bone.getWorldPosition(new THREE.Vector3());
      const q = bone.getWorldQuaternion(new THREE.Quaternion());
      let e;
      if (Array.isArray(end)) e = _v.set(...end).multiplyScalar(this.anim.baseScale).applyQuaternion(this.anim.model.quaternion).add(p).clone();
      else e = B[end].getWorldPosition(new THREE.Vector3());
      if (bn.startsWith('forearm')) e.sub(p).multiplyScalar(1.45).add(p);   // include the fist
      if (bn.startsWith('shin')) e.sub(p).multiplyScalar(1.12).add(p);
      const seg = e.clone().sub(p);
      const len = Math.max(0.02, seg.length());
      const rad = r * this.girth * this.anim.baseScale;
      const desc = RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinvel(vel.x, vel.y, vel.z).setAngvel(angVel).setLinearDamping(0.25).setAngularDamping(2.6).setCcdEnabled(true);
      const body = W.createRigidBody(desc);
      // collider along the segment, expressed in the body (bone) frame
      const qi = q.clone().invert();
      const axisL = seg.clone().normalize().applyQuaternion(qi);
      const midL = seg.clone().multiplyScalar(0.5).applyQuaternion(qi);
      const cq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisL);
      const half = Math.max(0.01, len / 2 - rad * 0.6);
      const cd = (bn === 'head' ? RAPIER.ColliderDesc.ball(rad * 1.0) : RAPIER.ColliderDesc.capsule(half, rad))
        .setTranslation(midL.x, midL.y, midL.z).setRotation({ x: cq.x, y: cq.y, z: cq.z, w: cq.w })
        .setDensity(dens * 300).setFriction(0.45).setRestitution(0.15).setCollisionGroups(GROUPS.ragdoll)
        .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(60);
      this.phys.own(W.createCollider(cd, body), { kind: 'ragdoll', fighter: this.owner, part: bn });
      this.bodies[bn] = body;
    }
    for (const [bn, parent] of PARTS) {
      if (!parent) continue;
      const a = this.bodies[parent], b = this.bodies[bn];
      const pa = a.translation(), qa = a.rotation(), pb = b.translation();
      const anchorA = _v.set(pb.x - pa.x, pb.y - pa.y, pb.z - pa.z).applyQuaternion(_q.set(qa.x, qa.y, qa.z, qa.w).invert());
      const jd = RAPIER.JointData.spherical({ x: anchorA.x, y: anchorA.y, z: anchorA.z }, { x: 0, y: 0, z: 0 });
      this.joints.push(W.createImpulseJoint(jd, a, b, true));
    }
    if (Math.hypot(angVel.x, angVel.y, angVel.z) > 4) {      // thrown: he turns as one body, about his own middle, not every bone about itself
      const L = Object.values(this.bodies), c = { x: 0, y: 0, z: 0 }; let m = 0; for (const b of L) { const p = b.translation(), k = b.mass(); m += k; c.x += p.x * k; c.y += p.y * k; c.z += p.z * k; } c.x /= m; c.y /= m; c.z /= m;
      for (const b of L) { const p = b.translation(), x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; b.setLinvel({ x: vel.x + angVel.y * z - angVel.z * y, y: vel.y + angVel.z * x - angVel.x * z, z: vel.z + angVel.x * y - angVel.y * x }, true); }
    }
    this.anim.frozenBones = new Set(PARTS.map((p) => p[0]).concat(['root']));
    this.active = true;
  }

  /**
   * ODE fighters: the core (hips, spine, head) follows the ODE pelvis, torso and head, and only the
   * arms and legs swing free, display-only, touching nothing but the arena. This is Ballistica's
   * "bg limbs" split (spaz_node.cc: the limbs live on a background rig; the main sim has the core).
   * core(name) -> { p: [x,y,z], q: [w,x,y,z] } for 'pelvis' | 'torso' | 'head'.
   */
  pinCore(core) {
    this.core = core; this.rel = {};
    for (const [bn, on] of CORE) {
      const b = this.bodies[bn], c = core(on);
      b.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
      const t = b.translation(), r = b.rotation();
      const qo = new THREE.Quaternion(c.q[1], c.q[2], c.q[3], c.q[0]), qoi = qo.clone().invert();
      this.rel[bn] = {   // ragdoll body pose in the ODE body's frame, kept from the hand-off
        p: new THREE.Vector3(t.x - c.p[0], t.y - c.p[1], t.z - c.p[2]).applyQuaternion(qoi),
        q: qoi.multiply(new THREE.Quaternion(r.x, r.y, r.z, r.w)),
      };
    }
    for (const [bn, b] of Object.entries(this.bodies)) {
      const g = this.rel[bn] ? 0 : LIMB_GROUPS;
      for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); c.setCollisionGroups(g); c.setActiveEvents(RAPIER.ActiveEvents.NONE); }
    }
    for (const j of this.joints) j.setContactsEnabled?.(false);
    this.pinned = true;
  }
  /** move the pinned core to where the ODE bodies are now (call after each ODE step) */
  follow() {
    if (!this.pinned) return;
    for (const [bn, on] of CORE) {
      const c = this.core(on), R = this.rel[bn], b = this.bodies[bn];
      const qo = _q.set(c.q[1], c.q[2], c.q[3], c.q[0]);
      const p = _v.copy(R.p).applyQuaternion(qo).add(_v2.set(c.p[0], c.p[1], c.p[2]));
      b.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
      const q = _q2.copy(qo).multiply(R.q);
      b.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    }
  }

  applyImpulseAll(dv) {
    for (const b of Object.values(this.bodies)) {
      const v = b.linvel();
      b.setLinvel({ x: v.x + dv.x, y: v.y + dv.y, z: v.z + dv.z }, true);
    }
  }
  mass() { let m = 0; for (const b of Object.values(this.bodies)) m += b.mass(); return m || 1; }
  /** comedy struggle: small random kicks to the limbs (held or flailing) */
  wiggle(amt = 1) {
    for (const [name, b] of Object.entries(this.bodies)) {
      if (!/shin|forearm|thigh|upperarm/.test(name)) continue;
      const m = b.mass() * amt;
      b.applyImpulse({ x: (rnd() - 0.5) * 3 * m, y: (rnd() - 0.2) * 2.5 * m, z: (rnd() - 0.5) * 3 * m }, true);
    }
  }
  setGroups(g) { for (const b of Object.values(this.bodies)) for (let i = 0; i < b.numColliders(); i++) b.collider(i).setCollisionGroups(g); }

  /** write body transforms into the skeleton (call every render frame while active) */
  drive() {
    if (!this.active) return;
    const B = this.anim.bones;
    for (const [bn] of PARTS) {
      const body = this.bodies[bn], bone = B[bn];
      const t = body.translation(), r = body.rotation();
      bone.parent.updateWorldMatrix(true, false);
      _q.set(r.x, r.y, r.z, r.w);
      bone.parent.getWorldQuaternion(_q2);
      bone.quaternion.copy(_q2.invert().multiply(_q));
      if (bn === 'hips') bone.position.copy(bone.parent.worldToLocal(_v.set(t.x, t.y, t.z)));
      bone.updateMatrixWorld(true);
    }
  }

  center(out = new THREE.Vector3()) { const t = this.bodies.hips.translation(); return out.set(t.x, t.y, t.z); }
  velocity(out = new THREE.Vector3()) { const v = this.bodies.spine.linvel(); return out.set(v.x, v.y, v.z); }
  /** facing yaw of the torso (projected), for getting up */
  facing() {
    const r = this.bodies.hips.rotation();
    const f = _v2.set(0, 0, 1).applyQuaternion(_q.set(r.x, r.y, r.z, r.w));
    return Math.atan2(f.x, f.z);
  }
  speed() { const v = this.bodies.spine.linvel(); return Math.hypot(v.x, v.y, v.z); }

  deactivate() {
    if (!this.active) return;
    const W = this.phys.world;
    for (const j of this.joints) W.removeImpulseJoint(j, true);
    for (const b of Object.values(this.bodies)) this.phys.removeBody(b);
    this.bodies = {}; this.joints = [];
    this.anim.frozenBones = null;
    this.active = false; this.pinned = false;
  }
}
