// Knockout ragdoll: 10 Rapier bodies built from the CURRENT posed skeleton (seamless hand-off),
// each body's origin = its bone's joint, orientation = the bone's world rotation, so driving the
// skeleton back is just "bone world transform = body transform".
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
    this.anim.frozenBones = new Set(PARTS.map((p) => p[0]).concat(['root']));
    this.active = true;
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
      b.applyImpulse({ x: (Math.random() - 0.5) * 3 * m, y: (Math.random() - 0.2) * 2.5 * m, z: (Math.random() - 0.5) * 3 * m }, true);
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
    this.active = false;
  }
}
