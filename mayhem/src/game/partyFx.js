// Visuals for Balloon Brawl and Gem Rush (modesClay.js). Render-side only: the rules hold the numbers.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';

const _v = new THREE.Vector3();
let BAL = null;
function balloonParts() {
  if (BAL) return BAL;
  const body = new THREE.SphereGeometry(0.27, 20, 14); body.scale(1, 1.18, 1);
  const knot = new THREE.ConeGeometry(0.06, 0.09, 8); knot.translate(0, -0.34, 0);
  return (BAL = { body, knot });
}

/** three clay balloons on strings that trail each fighter on springs */
export class Balloons {
  constructor(scene, vfx, audio) { this.scene = scene; this.vfx = vfx; this.audio = audio; this.sets = new Map(); this.loose = []; }
  give(f, n) {
    const P = balloonParts(), col = f.color?.getHex ? f.color.getHex() : 0xff6a8a;
    const mat = makeClayMaterial({ color: col, kind: 'gloss' }), knotM = makeClayMaterial({ color: new THREE.Color(col).multiplyScalar(0.7).getHex() });
    const list = [];
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(P.body, mat), k = new THREE.Mesh(P.knot, knotM); b.castShadow = true; g.add(b, k);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xf7efe3 }));
      this.scene.add(g, line);
      const c = f.center();
      list.push({ g, line, p: new THREE.Vector3(c.x, c.y + 1.5, c.z), v: new THREE.Vector3(), i, ph: Math.random() * 6, pop: 0 });
    }
    this.sets.set(f, { list, col });
  }
  pop(f) {
    const S = this.sets.get(f); if (!S || !S.list.length) return;
    const b = S.list.pop();
    // pop: a quick swell, then rubber shreds and a ring of confetti in the balloon colour
    this.vfx.burst(b.p.x, b.p.y, b.p.z, S.col); this.vfx.chunks(b.p.x, b.p.y, b.p.z, S.col, 10);
    this.audio.play('crate_break', { pos: b.p, vol: 0.7, pitch: 1.9 });
    b.pop = 0.12; this.loose.push(b);
  }
  count(f) { return this.sets.get(f)?.list.length ?? 0; }
  update(dt, t) {
    for (const [f, S] of this.sets) {
      const c = f.center(), yaw = f.yaw ?? 0, n = S.list.length;
      S.list.forEach((b, k) => {
        const a = yaw + Math.PI + (k - (n - 1) / 2) * 0.55;
        _v.set(c.x + Math.sin(a) * 0.45, c.y + 1.45 + k % 2 * 0.22 + Math.sin(t * 2 + b.ph) * 0.06, c.z + Math.cos(a) * 0.45);
        b.v.addScaledVector(_v.sub(b.p), 60 * dt).multiplyScalar(Math.exp(-6 * dt));
        b.p.addScaledVector(b.v, dt);
        b.g.position.copy(b.p);
        b.g.rotation.z = THREE.MathUtils.clamp(-b.v.x * 0.12, -0.5, 0.5); b.g.rotation.x = THREE.MathUtils.clamp(b.v.z * 0.12, -0.5, 0.5);
        const s = Math.hypot(b.v.x, b.v.z); b.g.scale.set(1 - Math.min(s * 0.02, 0.12), 1 + Math.min(s * 0.03, 0.18), 1 - Math.min(s * 0.02, 0.12));   // stretch along the tug
        const arr = b.line.geometry.attributes.position.array; arr[0] = b.p.x; arr[1] = b.p.y - 0.37; arr[2] = b.p.z; arr[3] = c.x; arr[4] = c.y + 0.35; arr[5] = c.z;
        b.line.geometry.attributes.position.needsUpdate = true;
        b.g.visible = b.line.visible = f.alive && f.state !== 'dead';
      });
    }
    for (const b of [...this.loose]) {
      b.pop -= dt; b.g.scale.multiplyScalar(1 + dt * 4);
      if (b.pop <= 0) { this.scene.remove(b.g, b.line); this.loose.splice(this.loose.indexOf(b), 1); }
    }
  }
  clear() { for (const S of this.sets.values()) for (const b of S.list) this.scene.remove(b.g, b.line); for (const b of this.loose) this.scene.remove(b.g, b.line); this.sets.clear(); this.loose = []; }
}

/** clay gems: one instanced mesh, coloured per gem, spinning; collected gems fly into the collector */
export class Gems {
  constructor(scene, vfx, audio) {
    this.scene = scene; this.vfx = vfx; this.audio = audio; this.max = 80;
    const geo = new THREE.OctahedronGeometry(0.2, 0); geo.scale(1, 1.35, 1);
    this.mesh = new THREE.InstancedMesh(geo, makeClayMaterial({ color: 0xffffff, kind: 'gloss' }), this.max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3);
    this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    this.fly = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.c = new THREE.Color();
    this.flyMesh = new THREE.InstancedMesh(geo, this.mesh.material, 24); this.flyMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72), 3); this.flyMesh.count = 0; this.flyMesh.frustumCulled = false; scene.add(this.flyMesh);
  }
  draw(gems, t) {
    let k = 0;
    for (const g of gems) {
      if (k >= this.max) break;
      const pop = Math.min(1, g.age * 6), sc = pop * (g.val > 1 ? 1.35 : 1);
      this.q.setFromAxisAngle(_v.set(0, 1, 0), t * 2.5 + g.id);
      this.m.compose(_v.set(g.x, g.y + (g.rest ? 0.25 + Math.sin(t * 3 + g.id) * 0.06 : 0), g.z), this.q, this.s.set(sc, sc, sc));
      this.mesh.setMatrixAt(k, this.m); this.mesh.setColorAt(k, this.c.set(g.color)); k++;
      if (g.rest && Math.random() < 0.01) this.vfx.spark?.(g.x, g.y + 0.4, g.z);
    }
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  collect(g, f) { this.fly.push({ x: g.x, y: g.y + 0.25, z: g.z, f, t: 0, color: g.color }); this.audio.play('powerup_pickup', { pos: _v.set(g.x, g.y, g.z), vol: 0.35, pitch: 1.6 + Math.random() * 0.4 }); }
  update(dt) {
    let k = 0;
    for (const p of [...this.fly]) {
      p.t += dt * 4;
      if (p.t >= 1 || !p.f.alive) { this.fly.splice(this.fly.indexOf(p), 1); if (p.f.alive) { const c = p.f.center(); this.vfx.burst(c.x, c.y + 0.3, c.z, p.color); } continue; }
      const c = p.f.center(), e = p.t * p.t;
      _v.set(p.x + (c.x - p.x) * e, p.y + (c.y + 0.4 - p.y) * e + Math.sin(p.t * Math.PI) * 0.8, p.z + (c.z - p.z) * e);
      const s = 1 - p.t * 0.7;
      this.m.compose(_v, this.q, this.s.set(s, s, s)); if (k < 24) { this.flyMesh.setMatrixAt(k, this.m); this.flyMesh.setColorAt(k, this.c.set(p.color)); k++; }
    }
    this.flyMesh.count = k; this.flyMesh.instanceMatrix.needsUpdate = true; if (this.flyMesh.instanceColor) this.flyMesh.instanceColor.needsUpdate = true;
  }
  clear() { this.scene.remove(this.mesh, this.flyMesh); }
}
