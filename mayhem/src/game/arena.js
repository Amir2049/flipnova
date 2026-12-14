// Arena runtime: visuals from arena.glb, colliders from arenaLayout.json, interactive set pieces.
import * as THREE from 'three';
import { RAPIER, GROUPS } from './world.js';
import LAYOUT from './arenaLayout.json';

export function superellipse(a, b, n, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)];
}

export class Arena {
  constructor(assets, phys, scene, rng) {
    this.layout = LAYOUT;
    this.phys = phys;
    this.scene = scene;
    this.rng = rng;
    this.root = new THREE.Group();
    this.root.name = 'arena';
    scene.add(this.root);
    const vis = assets.arena.scene.clone();
    this.root.add(vis);
    vis.traverse((o) => {
      if (!o.isMesh) return;
      const bg = o.userData?.background || o.parent?.userData?.background;
      o.castShadow = !bg; o.receiveShadow = true;
    });
    this.blades = vis.getObjectByName('windmill_blades');
    this.island = LAYOUT.island;
    this.killY = LAYOUT.killY;
    this.spawns = LAYOUT.spawns.map((p) => new THREE.Vector3(...p));
    this._colliders();
    this._interactive(assets);
    this._scatter(assets);
  }

  /** true if (x,z) is on the island top with `margin` metres to spare */
  inside(x, z, margin = 0) {
    const { a, b, n } = this.island;
    const A = a - margin, B = b - margin;
    if (A <= 0 || B <= 0) return false;
    return Math.abs(x / A) ** n + Math.abs(z / B) ** n <= 1;
  }
  /** distance-ish to the edge (positive inside) */
  edgeDistance(x, z) {
    const { a, b, n } = this.island;
    const v = (Math.abs(x / a) ** n + Math.abs(z / b) ** n) ** (1 / n);
    return (1 - v) * Math.min(a, b);
  }

  _colliders() {
    const W = this.phys.world;
    const { a, b, n } = this.island;
    const pts = [];
    const rings = [[0, 1.0], [-0.8, 0.95], [-1.6, 0.84]];
    for (const [y, s] of rings) for (let i = 0; i < 64; i++) {
      const [x, z] = superellipse(a * s, b * s, n, (i / 64) * Math.PI * 2);
      pts.push(x, y, z);
    }
    const ground = W.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.groundBody = ground;
    this.phys.own(W.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setFriction(0.9).setCollisionGroups(GROUPS.world), ground), { kind: 'ground' });
    for (const e of LAYOUT.static) {
      const [x, y, z] = e.pos, c = e.col, s = e.scale || 1;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.rot || 0);
      let d;
      if (c.box) d = RAPIER.ColliderDesc.cuboid(c.box[0] * s, c.box[1] * s, c.box[2] * s).setTranslation(x, y + c.box[1] * s, z);
      else if (c.cyl) d = RAPIER.ColliderDesc.cylinder(c.cyl[1] * s, c.cyl[0] * s).setTranslation(x, y + c.cyl[1] * s, z);
      else d = RAPIER.ColliderDesc.ball(c.sphere * s).setTranslation(x, y + c.sphere * s * 0.55, z);
      d.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setFriction(0.5).setCollisionGroups(GROUPS.world);
      this.phys.own(W.createCollider(d, ground), { kind: 'static', type: e.type });
    }
  }

  _interactive(assets) {
    const W = this.phys.world;
    // bounce mushrooms (trampolines)
    this.bouncers = LAYOUT.bouncers.map((bz) => {
      const m = assets.prop('mushroom');
      m.position.set(...bz.pos);
      this.root.add(m);
      W.createCollider(RAPIER.ColliderDesc.cylinder(0.3, 0.3).setTranslation(bz.pos[0], 0.3, bz.pos[2]).setCollisionGroups(GROUPS.world), this.groundBody);
      W.createCollider(RAPIER.ColliderDesc.cylinder(0.12, bz.radius * 0.92).setTranslation(bz.pos[0], 0.66, bz.pos[2]).setRestitution(0.6).setCollisionGroups(GROUPS.world), this.groundBody);
      return { ...bz, mesh: m, squash: 0, vel: 0, top: 0.8 };
    });
    // seesaw: dynamic plank on a revolute joint
    this.seesaws = LAYOUT.seesaws.map((sw) => {
      const base = assets.prop('seesaw_base');
      base.position.set(...sw.pos); base.rotation.y = sw.rot;
      this.root.add(base);
      const plank = assets.prop('seesaw_plank');
      this.root.add(plank);
      const pivot = new THREE.Vector3(sw.pos[0], 0.42, sw.pos[2]);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sw.rot);
      const body = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pivot.x, pivot.y + 0.05, pivot.z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setAngularDamping(0.6));
      this.phys.own(W.createCollider(RAPIER.ColliderDesc.cuboid(sw.len / 2, 0.06, 0.26).setTranslation(0, 0.0, 0).setDensity(60).setFriction(0.9).setCollisionGroups(GROUPS.prop), body), { kind: 'seesaw' });
      const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      const jd = RAPIER.JointData.revolute({ x: pivot.x, y: pivot.y, z: pivot.z }, { x: 0, y: -0.05, z: 0 }, { x: axis.x, y: axis.y, z: axis.z });
      jd.limitsEnabled = true; jd.limits = [-0.34, 0.34];
      W.createImpulseJoint(jd, this.groundBody, body, true);
      return { body, mesh: plank };
    });
  }

  _scatter(assets) {
    const rng = this.rng;
    const blocked = (x, z) => {
      for (const e of LAYOUT.static) { const dx = x - e.pos[0], dz = z - e.pos[2]; if (dx * dx + dz * dz < 2.2 * 2.2) return true; }
      for (const b of LAYOUT.bouncers) if (Math.hypot(x - b.pos[0], z - b.pos[2]) < 1.3) return true;
      for (const s of LAYOUT.seesaws) if (Math.hypot(x - s.pos[0], z - s.pos[2]) < 1.8) return true;
      return false;
    };
    const place = (name, count, opts) => {
      const proto = assets.props[name];
      const parts = proto.isMesh ? [proto] : proto.children.filter((c) => c.isMesh);
      const insts = parts.map((pm) => { const im = new THREE.InstancedMesh(pm.geometry, pm.material, count); im.castShadow = opts.shadow ?? false; im.receiveShadow = true; return im; });
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
      let k = 0, guard = 0;
      while (k < count && guard++ < count * 40) {
        const pt = opts.point();
        if (!pt) continue;
        const [x, z] = pt;
        if (!this.inside(x, z, opts.margin ?? 0.4) || (opts.avoid !== false && blocked(x, z))) continue;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, Math.PI * 2));
        const sc = rng.range(...(opts.scale || [0.8, 1.2]));
        s.set(sc, sc * (opts.sy ? rng.range(...opts.sy) : 1), sc);
        p.set(x, opts.y ?? 0, z);
        m.compose(p, q, s);
        for (const im of insts) im.setMatrixAt(k, m);
        k++;
      }
      for (const im of insts) { im.count = k; im.instanceMatrix.needsUpdate = true; this.root.add(im); }
      return insts;
    };
    const { a, b } = this.island;
    const anywhere = () => [rng.range(-a, a), rng.range(-b, b)];
    const rim = () => { const t = rng.range(0, Math.PI * 2); const s = rng.range(0.86, 0.97); const [x, z] = superellipse(a * s, b * s, this.island.n, t); return [x, z]; };
    const clump = (() => { const cs = Array.from({ length: 9 }, anywhere); return () => { const c = rng.pick(cs); return [c[0] + rng.range(-0.9, 0.9), c[1] + rng.range(-0.9, 0.9)]; }; })();
    place('tuft', 160, { point: () => (rng.chance(0.55) ? rim() : clump()), margin: 0.15, scale: [0.8, 1.6], sy: [0.8, 1.4] });
    for (let i = 0; i < 3; i++) place(`flower${i}`, 22, { point: () => (rng.chance(0.6) ? rim() : clump()), margin: 0.2, scale: [0.9, 1.5] });
    // pebble path along a spline
    const path = new THREE.CatmullRomCurve3(LAYOUT.path.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    let pi = 0;
    for (let i = 0; i < 3; i++) place(`pebble${i}`, 18, { avoid: false, margin: 0.3, y: 0.004, scale: [0.9, 1.3], sy: [0.6, 1.0],
      point: () => { const t = ((pi++ * 0.618 + i * 0.21) % 1); const pt = path.getPoint(t); return [pt.x + rng.range(-0.45, 0.45), pt.z + rng.range(-0.2, 0.2)]; } });
  }

  update(dt, t) {
    if (this.blades) this.blades.rotation.z -= dt * 0.7;
    for (const b of this.bouncers) {
      // spring-damped squash after a bounce (claymation wobble)
      b.vel += (-b.squash * 220 - b.vel * 9) * dt;
      b.squash += b.vel * dt;
      b.mesh.scale.set(1 + b.squash * 0.6, 1 - b.squash, 1 + b.squash * 0.6);
    }
    for (const s of this.seesaws) {
      const p = s.body.translation(), r = s.body.rotation();
      s.mesh.position.set(p.x, p.y, p.z); s.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }
  kickBouncer(b, amount = 0.25) { b.vel -= amount * 8; }
}
