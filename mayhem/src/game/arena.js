// Arena runtime: visuals from arena.glb, colliders from arenaLayout.json, interactive set pieces.
import * as THREE from 'three';
import { Ropes } from './ropes.js';
import { ClayBeds } from './clayBeds.js';
import { RAPIER, GROUPS } from './world.js';
import LAYOUT from './arenaLayout.json';

// per-mode maps (tools/maps/make_maps.mjs writes them, tools/blender/build_maps.py builds their sets)
const MAP_FILES = import.meta.glob('./maps/*.json', { eager: true, import: 'default' });
export const MAPS = { gran: LAYOUT };
for (const [p, L] of Object.entries(MAP_FILES)) MAPS[p.split('/').pop().replace('.json', '')] = L;

import { superellipse, ArenaShape } from './arenaShape.js';
export { superellipse };

export class Arena {
  constructor(assets, phys, scene, rng, mapId = 'gran') {
    if (!MAPS[mapId] || (mapId !== 'gran' && !assets.maps?.[mapId])) mapId = 'gran';
    this.mapId = mapId;
    const LAYOUT = this.layout = MAPS[mapId];
    this.phys = phys;
    this.scene = scene;
    this.rng = rng;
    this.root = new THREE.Group();
    this.root.name = 'arena';
    scene.add(this.root);
    const vis = mapId === 'gran' ? assets.arena.scene.clone() : this._mapVisual(assets, LAYOUT, mapId);
    this.root.add(vis);
    vis.traverse((o) => {
      if (!o.isMesh) return;
      const bg = o.userData?.background || o.parent?.userData?.background;
      o.castShadow = !bg; o.receiveShadow = true;
    });
    this.blades = vis.getObjectByName('windmill_blades');
    this.ropes = this.layout.ring?.ropes ? new Ropes(LAYOUT, this.root) : null;
    this.clay = new ClayBeds(LAYOUT, this.root);
    this.island = this.layout.island || { a: 12, b: 7 };
    this.shape = new ArenaShape(LAYOUT);
    this.lands = this.shape.lands;
    this.bridges = this.shape.bridges;
    this.killY = this.layout.killY;
    this.spawns = this.layout.spawns.map((p) => new THREE.Vector3(...p));
    this._colliders();
    this._interactive(assets);
    this._scatter(assets);
  }

  /** a per-mode map: its own lands and bridges (maps/<id>.glb), the sky and the set pieces cloned from arena.glb */
  _mapVisual(assets, L, id) {
    const g = new THREE.Group(), src = assets.arena.scene;
    for (const o of src.children) if (o.userData?.background || /^bgpine|^windmill/.test(o.name)) g.add(o.clone());
    g.add(assets.maps[id].scene.clone());
    const proto = (key) => src.children.find((o) => o.name.startsWith(key + '@'));
    for (const e of L.static) {
      const p = proto(e.type === 'post' ? 'post' + (e.pad || 0) : e.type);
      if (!p) continue;
      const c = p.clone();
      c.position.set(e.pos[0], e.pos[1], e.pos[2]);
      c.rotation.set(0, e.rot || 0, 0);
      if (e.type !== 'post') c.scale.setScalar(e.scale || 1);
      g.add(c);
    }
    if (L.ring) for (const o of src.children) if (o.name.startsWith('ring_')) g.add(o.clone());   // same ring spot as the main arena
    return g;
  }

  inside(x, z, margin = 0) { return this.shape.inside(x, z, margin); }
  edgeDistance(x, z) { return this.shape.edgeDistance(x, z); }
  homeFor(x, z) { return this.shape.homeFor(x, z); }

  _colliders() {
    const W = this.phys.world;
    const ground = W.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.groundBody = ground;
    const hull = (pts, kind = 'ground') => this.phys.own(W.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setFriction(0.9).setCollisionGroups(GROUPS.world), ground), { kind });
    for (const L of this.lands) {        // each land piece is convex on its own
      const pts = [];
      for (const [y, s] of [[0, 1.0], [-0.8, 0.95], [-1.6, 0.84]]) for (let i = 0; i < 64; i++) {
        const [x, z] = superellipse(L.a * s, L.b * s, L.n, (i / 64) * Math.PI * 2);
        pts.push(L.cx + x, y, L.cz + z);
      }
      hull(pts);
    }
    for (const br of this.bridges) {     // plank deck, top at y=0
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(br.dz, br.dx));
      this.phys.own(W.createCollider(RAPIER.ColliderDesc.cuboid(br.len / 2 + 0.3, 0.1, br.hw).setTranslation(br.x0 + br.dx * br.len / 2, -0.1, br.z0 + br.dz * br.len / 2)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setFriction(0.9).setCollisionGroups(GROUPS.world), ground), { kind: 'ground' });
    }
    const R = this.layout.ring;
    if (R) {                              // ring: frustum hull so you can walk up the apron
      const pts = [];
      for (const [y, s] of [[0, R.skirt], [R.h, 1.0]]) for (let i = 0; i < 48; i++) {
        const [x, z] = superellipse(R.half * s, R.half * s, R.n, (i / 48) * Math.PI * 2);
        pts.push(R.pos[0] + x, y, R.pos[2] + z);
      }
      hull(pts);
    }
    for (const e of this.layout.static) {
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
    this.bouncers = this.layout.bouncers.map((bz) => {
      const m = assets.prop('mushroom');
      m.position.set(...bz.pos);
      this.root.add(m);
      W.createCollider(RAPIER.ColliderDesc.cylinder(0.3, 0.3).setTranslation(bz.pos[0], 0.3, bz.pos[2]).setCollisionGroups(GROUPS.world), this.groundBody);
      W.createCollider(RAPIER.ColliderDesc.cylinder(0.12, bz.radius * 0.92).setTranslation(bz.pos[0], 0.66, bz.pos[2]).setRestitution(0.6).setCollisionGroups(GROUPS.world), this.groundBody);
      return { ...bz, mesh: m, squash: 0, vel: 0, top: 0.8 };
    });
    // seesaw: dynamic plank on a revolute joint
    this.seesaws = this.layout.seesaws.map((sw) => {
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
      for (const e of this.layout.static) { const dx = x - e.pos[0], dz = z - e.pos[2]; if (dx * dx + dz * dz < 2.2 * 2.2) return true; }
      for (const b of this.layout.bouncers) if (Math.hypot(x - b.pos[0], z - b.pos[2]) < 1.3) return true;
      for (const s of this.layout.seesaws) if (Math.hypot(x - s.pos[0], z - s.pos[2]) < 1.8) return true;
      const R = this.layout.ring;
      if (R && Math.abs(x - R.pos[0]) < R.half * R.skirt + 0.3 && Math.abs(z - R.pos[2]) < R.half * R.skirt + 0.3) return true;
      for (const br of this.bridges) { const px = x - br.x0, pz = z - br.z0, t = px * br.dx + pz * br.dz; if (t > -0.6 && t < br.len + 0.6 && Math.abs(-px * br.dz + pz * br.dx) < br.hw + 0.4) return true; }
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
    const L0 = this.lands[0], { a, b } = L0;
    const anywhere = () => { const Lp = rng.pick(this.lands); return [Lp.cx + rng.range(-Lp.a, Lp.a), Lp.cz + rng.range(-Lp.b, Lp.b)]; };
    const rim = () => { const L = rng.chance(0.75) ? L0 : rng.pick(this.lands); const t = rng.range(0, Math.PI * 2); const s = rng.range(0.82, 0.97); const [x, z] = superellipse(L.a * s, L.b * s, L.n, t); return [L.cx + x, L.cz + z]; };
    const clump = (() => { const cs = Array.from({ length: 9 }, anywhere); return () => { const c = rng.pick(cs); return [c[0] + rng.range(-0.9, 0.9), c[1] + rng.range(-0.9, 0.9)]; }; })();
    place('tuft', 70, { point: () => (rng.chance(0.8) ? rim() : clump()), margin: 0.15, scale: [0.8, 1.6], sy: [0.8, 1.4] });
    for (let i = 0; i < 3; i++) place(`flower${i}`, 8, { point: () => (rng.chance(0.8) ? rim() : clump()), margin: 0.2, scale: [0.9, 1.5] });
    // (the pebble path was removed: from the game camera it read as white mould on the grass)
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
