// Analytic two-bone IK (shoulder-elbow-hand, hip-knee-foot) on a three.js skeleton.
// Ballistica drives its limbs by pulling the hand / foot toward a target point (spring "IK joints" in
// spaz_pose.cc). We have no physical limbs, so this places the chain exactly on the target instead.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3();
const _d = new THREE.Vector3(), _bend = new THREE.Vector3(), _e = new THREE.Vector3(), _v = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _q0 = new THREE.Quaternion();

/** rotate `bone` (world space) so that the direction from its origin to `from` points at `to`; blend by w */
function aim(bone, from, to, w) {
  bone.getWorldPosition(_v);
  const f = _d.copy(from).sub(_v), g = _e.copy(to).sub(_v);
  if (f.lengthSq() < 1e-10 || g.lengthSq() < 1e-10) return;
  _q.setFromUnitVectors(f.normalize(), g.normalize());
  bone.getWorldQuaternion(_qw);
  _qw.premultiply(_q);
  bone.parent.getWorldQuaternion(_qp);
  _q0.copy(bone.quaternion);
  bone.quaternion.copy(_qp.invert().multiply(_qw));
  if (w < 1) bone.quaternion.copy(_q0.slerp(bone.quaternion, w));
  bone.updateMatrixWorld(true);
}

/**
 * upper -> lower -> end bones; target: world point for `end`; pole: world direction the middle joint
 * should bend toward; w: 0..1 blend over the current (FK) pose. Returns the reach error (m).
 */
export function solveTwoBone(upper, lower, end, target, pole, w = 1) {
  if (w <= 0.001) return 0;
  upper.parent.updateWorldMatrix(true, false);
  upper.updateMatrixWorld(true);
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _t.copy(target).sub(_a);
  const dist = Math.min(Math.max(_t.length(), Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.999);
  const dir = _t.normalize();
  // elbow / knee position: law of cosines in the plane spanned by dir and the pole
  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _bend.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (_bend.lengthSq() < 1e-8) _bend.set(0, 1, 0).addScaledVector(dir, -dir.y);
  _bend.normalize();
  const mid = new THREE.Vector3().copy(_a).addScaledVector(dir, cosA * l1).addScaledVector(_bend, sinA * l1);
  const endGoal = new THREE.Vector3().copy(_a).addScaledVector(dir, dist);
  aim(upper, _b, mid, w);
  end.getWorldPosition(_c);
  aim(lower, _c, endGoal, w);
  end.getWorldPosition(_c);
  return _c.distanceTo(target);
}
