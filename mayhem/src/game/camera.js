// Group camera: BombSquad-like fixed high angle that frames every live fighter.
// Fit = bounding sphere of interest points (+margin) -> distance from FOV, clamped; position and
// distance are spring-smoothed; trauma-based shake (offset + roll) for punches and blasts.
import * as THREE from 'three';
import { clamp, damp } from '../core/rng.js';

export class GroupCamera {
  constructor(cam, arena) {
    this.cam = cam; this.arena = arena;
    this.pitch = THREE.MathUtils.degToRad(50);
    this.yaw = 0;
    this.target = new THREE.Vector3(0, 0, 0.5);
    this.dist = 19;
    this.trauma = 0;
    this.zoomPunch = 0;
    this.focus = null;   // optional fighter to favour (final KO)
    this.minDist = 12.5; this.maxDist = 24;
    this.t = 0;
  }
  shake(a) { this.trauma = Math.min(1, this.trauma + a); }
  punch(a = 0.12) { this.zoomPunch = Math.max(this.zoomPunch, a); }

  update(dt, points, { snap = false } = {}) {
    this.t += dt;
    const c = new THREE.Vector3();
    if (points.length) { points.forEach((p) => c.add(p)); c.divideScalar(points.length); } else c.set(0, 0, 0.5);
    if (this.focus) c.lerp(this.focus, 0.6);
    c.y = Math.max(0, c.y * 0.35);
    c.x = clamp(c.x, -5.5, 5.5); c.z = clamp(c.z, -3.2, 3.6);
    let r = 3.2;
    for (const p of points) r = Math.max(r, Math.hypot(p.x - c.x, (p.z - c.z) * 1.35) + 2.2);
    const fov = THREE.MathUtils.degToRad(this.cam.fov) * 0.5;
    const aspect = Math.max(1, this.cam.aspect);
    let want = clamp(r / Math.tan(fov * Math.min(aspect, 1.6)) * 1.1, this.minDist, this.maxDist);
    if (this.focus) want = Math.max(this.minDist * 0.75, want * 0.7);
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    this.target.lerp(c, k);
    this.dist += (want - this.dist) * (snap ? 1 : 1 - Math.exp(-dt * 2.2));
    this.zoomPunch = Math.max(0, this.zoomPunch - dt * 0.8);
    const d = this.dist * (1 - this.zoomPunch);
    const off = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(d);
    this.cam.position.copy(this.target).add(off);
    this.cam.lookAt(this.target.x, this.target.y + 0.4, this.target.z);
    // trauma shake (squared falloff), continuous noise so it reads as a camera on a wobbly tripod
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const s = this.trauma * this.trauma;
    if (s > 0) {
      const t = this.t * 31;
      this.cam.position.x += (Math.sin(t * 1.3) + Math.sin(t * 2.9)) * 0.18 * s;
      this.cam.position.y += (Math.sin(t * 1.7 + 2) + Math.sin(t * 3.3)) * 0.14 * s;
      this.cam.rotateZ(Math.sin(t * 2.1) * 0.03 * s);
    }
  }
}
