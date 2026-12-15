import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { solveTwoBone } from '../src/game/limbIK.js';

function chain() {
  const root = new THREE.Bone(); const a = new THREE.Bone(), b = new THREE.Bone(), c = new THREE.Bone();
  root.add(a); a.add(b); b.add(c);
  a.position.set(0.2, 1.4, 0); b.position.set(0, -0.3, 0); c.position.set(0, -0.28, 0);   // arm hanging down
  root.rotation.y = 0.7; root.updateMatrixWorld(true);
  return { root, a, b, c };
}
const wp = (o) => o.getWorldPosition(new THREE.Vector3());

test('two-bone IK puts the hand on a reachable target and keeps bone lengths', () => {
  const { a, b, c } = chain();
  const target = wp(a).add(new THREE.Vector3(0.25, -0.1, 0.35));
  const err = solveTwoBone(a, b, c, target, new THREE.Vector3(0, 0, -1), 1);
  assert.ok(err < 1e-3, 'reach error ' + err);
  assert.ok(Math.abs(wp(a).distanceTo(wp(b)) - 0.3) < 1e-6);
  assert.ok(Math.abs(wp(b).distanceTo(wp(c)) - 0.28) < 1e-6);
});

test('the elbow bends toward the pole', () => {
  const { a, b, c } = chain();
  const target = wp(a).add(new THREE.Vector3(0, 0, 0.4));
  solveTwoBone(a, b, c, target, new THREE.Vector3(0, -1, 0), 1);
  assert.ok(wp(b).y < wp(a).y - 0.05, 'elbow below the shoulder');
});

test('unreachable target: arm points straight at it', () => {
  const { a, b, c } = chain();
  const target = wp(a).add(new THREE.Vector3(0, 0, 3));
  const err = solveTwoBone(a, b, c, target, new THREE.Vector3(0, -1, 0), 1);
  assert.ok(Math.abs(err - (3 - 0.58 * 0.999)) < 1e-3, 'err ' + err);
});
