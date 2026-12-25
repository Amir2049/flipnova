// Group camera, ported from Ballistica's GameCamera follow mode (base/graphics/support/game_camera.cc,
// MIT, Eric Froemling and contributors; see third_party/BALLISTICA_LICENSE.txt).
//
// How it works (same as the original): the camera body sits at a nearly fixed spot high above the
// front of the arena and only pans slowly along x. Every fighter is an "area of interest" sphere
// (radius 5 in the original), clamped into the map's interest bounds so a fighter falling into the
// void does not drag the shot away. The camera then TURNS to aim at the middle of those spheres and
// sets its field of view to their angular extent: zoom comes from the lens, not from moving.
// Target and pan are spring-smoothed per millisecond with the original constants; FOV widens
// quickly (2.5/s) and narrows slowly (1/s). Shake is the original damped spring.
import * as THREE from 'three';

const PAN_MAX = 9, PAN_MIN = -9;
const V = () => new THREE.Vector3();

export class GroupCamera {
  constructor(cam, arena) {
    this.cam = cam; this.arena = arena;
    // camera body (original: (pan, 20.5, 22) looking at the origin); scaled to our arena
    this.height = 15.5; this.back = 17.5;
    this.nearR = 1.75; this.aoiRadius = 3.4;                 // original 5.0 for a 1.0-scale spaz; our wrestlers fill ~0.7 of that
    this.bounds = { x: [-20, 20], y: [-3, 8], z: [-10, 10] };   // playable area + AOI radius (like a map's area_of_interest_bounds)
    this.target = new THREE.Vector3(0, 0, 0);       // smoothed aim point (read by game for shadows)
    this._tgt = V(); this._vel = V();
    this.pan = 0; this.panV = 0; this.panTarget = 0;
    this.fovX = 45; this.fovY = 30; this.fovXs = 45; this.fovYs = 30;
    this.shakeAmt = 0; this.shakeP = V(); this.shakeV = V(); this.shakeMul = 1;
    this.head = 0;                       // how much of the picture's height the shot is raised by, so the cards at the top cover nobody
    this.zoomPunch = 0; this.focus = null; this.t = 0; this._ms = 0; this._seed = 12345;
  }
  shake(a) { this.shakeAmt += 0.12 * a * 6 * this.shakeMul; }   // original adds 0.12*amount; our callers pass 0..1; shakeMul = setting (0 = off)
  punch(a = 0.12) { this.zoomPunch = Math.max(this.zoomPunch, a); }
  /** directional kick: the shake spring is pushed the way a blow travels (world dir), then springs back past rest */
  kick(dir, a = 1) {
    const l = Math.hypot(dir.x, dir.z) || 1, k = 0.0022 * a * this.shakeMul;
    this.shakeV.x += (dir.x / l) * k; this.shakeV.z += (dir.z / l) * k * 0.6; this.shakeV.y -= k * 0.35;
  }
  _r() { this._seed = (this._seed * 1103515245 + 12345) & 0x7fffffff; return this._seed / 0x7fffffff; }   // deterministic
  get trauma() { return this.shakeAmt; }

  _aim(points) {
    const B = this.bounds, R = this.near ? this.nearR : this.aoiRadius;
    const pos = new THREE.Vector3(this.pan, this.height, this.back);
    if (!points.length) { this._tgt.set(0, 0.5, 0); this.fovX = 45; this.fovY = 30; this.panTarget = 0; return pos; }
    // clamp each AOI into the bounds (a sphere bigger than the bounds sits at the bounds' centre)
    const cl = (v, [lo, hi]) => (hi - lo < 2 * R ? (lo + hi) / 2 : Math.min(hi - R, Math.max(lo + R, v)));
    const Z = this.low ? [B.z[0], B.z[1] + 2.6] : B.z;     // (ours) a fighter hanging off the front rim needs room under him
    const P = points.map((p) => new THREE.Vector3(cl(p.x, B.x), cl(p.y, B.y), cl(p.z, Z)));
    if (this.focus) { const f = new THREE.Vector3(cl(this.focus.x, B.x), cl(this.focus.y, B.y), cl(this.focus.z, B.z)); P.length = 0; P.push(f); }
    const mn = V().setScalar(1e9), mx = V().setScalar(-1e9);
    P.forEach((p) => { mn.min(p); mx.max(p); });
    const center = mn.clone().add(mx).multiplyScalar(0.5);
    const fwd = center.clone().sub(pos).normalize();
    const side = V().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = V().crossVectors(side, fwd).normalize();
    let ax0 = 1e9, ax1 = -1e9, ay0 = 1e9, ay1 = -1e9;
    const corner = side.clone().multiplyScalar(R).add(up.clone().multiplyScalar(R));
    for (const p of P) {
      for (let s = 0; s < 3; s++) {
        const to = p.clone().sub(pos);
        if (s === 0) to.sub(corner); else if (s === 1) to.add(corner);
        else to.copy(p).sub(pos).addScaledVector(side, -R).addScaledVector(up, R);   // other diagonal
        to.normalize();
        const u = to.dot(up), sd = to.dot(side);
        let angY = Math.abs(u) < 0.001 ? 0 : to.clone().addScaledVector(side, -sd).angleTo(fwd);
        let angX = Math.abs(sd) < 0.001 ? 0 : to.clone().addScaledVector(up, -u).angleTo(fwd);
        if (sd > 0) angX = -angX; if (u > 0) angY = -angY;
        ax0 = Math.min(ax0, angX); ax1 = Math.max(ax1, angX); ay0 = Math.min(ay0, angY); ay1 = Math.max(ay1, angY);
      }
    }
    // turn the aim by the mid angles (left/right about up, then up/down about side)
    let d = center.clone().sub(pos);
    d.applyAxisAngle(up, 0.5 * (ax0 + ax1));
    d.applyAxisAngle(side, 0.5 * (ay0 + ay1));   // three.js rotation sense is opposite to Matrix44fRotate here
    this._tgt.copy(pos).add(d);
    this.fovX = THREE.MathUtils.radToDeg(ax1 - ax0);
    this.fovY = THREE.MathUtils.radToDeg(ay1 - ay0);
    this.panTarget = Math.min(PAN_MAX, Math.max(PAN_MIN, (mn.x + mx.x) / 2));
    return pos;
  }

  update(dt, points, { snap = false } = {}) {
    this.t += dt;
    this._aim(points);
    if (snap) {
      this.target.copy(this._tgt); this._vel.set(0, 0, 0);
      this.fovXs = this.fovX; this.fovYs = this.fovY; this.pan = this.panTarget; this.panV = 0;
    } else {
      const ms = Math.min(100, dt * 1000);
      // FOV: widen fast, narrow slowly (per-ms rates 0.0025 / 0.001)
      for (const k of ['X', 'Y']) {
        const diff = this['fov' + k] - this['fov' + k + 's'];
        this['fov' + k + 's'] += diff * (1 - Math.exp(-ms * (diff > 0 ? 0.0025 : 0.001)));
      }
      this._ms += ms;
      const steps = Math.floor(this._ms); this._ms -= steps;
      const kT = this.near ? 0.00004 : 0.000012, dT = this.near ? 0.0115 : 0.006;      // near: he runs, the picture has to keep up
      for (let i = 0; i < steps; i++) {
        // target spring: speed 0.000012, damping 0.006 per ms
        this._vel.addScaledVector(V().subVectors(this._tgt, this.target), kT).multiplyScalar(1 - dT);
        this.target.add(this._vel);
        this.panV += 0.00004 * (this.panTarget - this.pan); this.panV *= 0.97;
        if (this.pan > PAN_MAX) this.panV -= (this.pan - PAN_MAX) * 0.00003;
        if (this.pan < PAN_MIN) this.panV -= (this.pan - PAN_MIN) * 0.00003;
        this.pan += this.panV;
        // shake: kicked spring
        if (this.shakeAmt > 0.0001) {
          this.shakeAmt *= 0.97;
          this.shakeV.x += 0.05 * this.shakeAmt * (0.5 - this._r());
          this.shakeV.y += 0.05 * this.shakeAmt * (0.5 - this._r());
          this.shakeV.z += 0.05 * this.shakeAmt * (0.5 - this._r());
        }
        this.shakeP.add(this.shakeV); this.shakeV.addScaledVector(this.shakeP, -0.001).multiplyScalar(0.99);
      }
    }
    this.zoomPunch = Math.max(0, this.zoomPunch - dt * 0.8);
    // fit: Y is the constrained axis unless the X extent needs more at this aspect
    const aspect = this.cam.aspect || 16 / 9;
    const D = THREE.MathUtils.DEG2RAD;
    const fy = Math.max(this.fovYs, 2 * Math.atan(Math.tan(Math.min(170, this.fovXs) * D / 2) / aspect) / D);   // exact x->y (original used a linear ratio)
    const fov = Math.min(120, Math.max(5, fy)) * (1 - this.zoomPunch);
    // the original also adds a tiny lr jitter to the body; keep it (gives the hand-held drift)
    const jit = (Math.sin(this.t * 1000 / 108) * 0.4 + Math.sin(this.t * 1000 / 268)) * 0.05;
    this.cam.position.set(this.pan + jit, this.height, this.back).add(this.shakeP);
    this.cam.fov = fov; this.cam.updateProjectionMatrix();
    this.cam.up.set(0, 1, 0);
    const T = this.target.clone().add(this.shakeP); const tall = 2 * T.distanceTo(this.cam.position) * Math.tan(fov * D / 2); this._lift = snap ? tall * this.head : (this._lift || 0) + (tall * this.head - (this._lift || 0)) * Math.min(1, dt * 3); T.y += this._lift; this.cam.lookAt(T);      // near: room at the top for the cards
  }
}
