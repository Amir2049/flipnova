// Ported Ballistica camera: every fighter must be on screen and the group roughly centred.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GroupCamera } from '../src/game/camera.js';

const CASES = [
  [[-4, 0.6, 3.6], [-6, 0.7, 4.6]],
  [[6, 0.6, -2.5], [6.5, 1.7, -2.6]],
  [[-5, 0.6, 1], [5, 0.6, 1], [0, 0.6, -4], [3, 0.6, 5]],
  [[-13, 0.6, 0], [13, 0.6, 0]],
];

test('camera frames every fighter, group roughly centred (spheres, not points, are centred: near ones look bigger)', () => {
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 300);
  const g = new GroupCamera(cam, null);
  for (const pts of CASES) {
    const P = pts.map((p) => new THREE.Vector3(...p));
    g.update(0, P, { snap: true }); cam.updateMatrixWorld();
    const S = P.map((p) => p.clone().project(cam));
    if (process.env.CAMDBG) console.log(cam.fov.toFixed(1), S.map((v) => `(${v.x.toFixed(2)},${v.y.toFixed(2)})`).join(' '));
    for (const v of S) { assert.ok(Math.abs(v.x) < 0.85 && Math.abs(v.y) < 0.8, `off screen ${v.x},${v.y}`); }
    const cy = (Math.min(...S.map((v) => v.y)) + Math.max(...S.map((v) => v.y))) / 2;
    const cx = (Math.min(...S.map((v) => v.x)) + Math.max(...S.map((v) => v.x))) / 2;
    assert.ok(Math.abs(cx) < 0.3 && Math.abs(cy) < 0.3, `not centred ${cx},${cy}`);
  }
});
