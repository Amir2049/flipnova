// Arena runtime: visuals from arena.glb, colliders from arenaLayout.json, interactive set pieces.
import * as THREE from 'three';
import { LITE } from '../render/lite.js';
import { onePlace } from '../render/liteBody.js';
import { Ropes } from './ropes.js';
import { ClayBeds } from './clayBeds.js';
import { RAPIER, GROUPS } from './world.js';
import LAYOUT from './arenaLayout.json';

// per-mode maps (tools/maps/make_maps.mjs writes them, tools/blender/build_maps.py builds their sets)
const MAP_FILES = import.meta.glob('./maps/*.json', { eager: true, import: 'default' });
export const MAPS = { gran: LAYOUT };
for (const [p, L] of Object.entries(MAP_FILES)) MAPS[p.split('/').pop().replace('.json', '')] = L;

import { superellipse, ArenaShape } from './arenaShape.js';
import { worldOf, worldKey } from './worlds.js';
import { MapBits } from '../render/stageBits.js';
import { STAGES, layoutOf } from './stages.js';
import { SlabWorld } from './slabWorld.js';
import { VENUE_KEYS, venueLayout } from './venues.js';
import { Venue } from './venue.js';
import { makeClayMaterial } from '../render/clayMaterial.js';
export { superellipse };

for (const id of Object.keys(STAGES)) MAPS[id] = layoutOf(id);
for (const id of VENUE_KEYS) MAPS[id] = venueLayout(id);

export class Arena {
  constructor(assets, phys, scene, rng, mapId = 'gran') {
    if (!MAPS[mapId] || (mapId !== 'gran' && !MAPS[mapId].slabs && !MAPS[mapId].venue && !assets.maps?.[mapId])) mapId = 'gran';
    this.mapId = mapId;
    const LAYOUT = this.layout = MAPS[mapId];
    this.phys = phys;
    this.scene = scene;
    this.rng = rng;
    this.root = new THREE.Group();
    this.root.name = 'arena';
    scene.add(this.root);
    const S = LAYOUT.slabs || LAYOUT.venue, vis = S ? new THREE.Group() : mapId === 'gran' ? assets.arena.scene.clone() : this._mapVisual(assets, LAYOUT, mapId);
    this.root.add(vis);
    vis.traverse((o) => {
      if (!o.isMesh) return;
      const bg = o.userData?.background || o.parent?.userData?.background;
      o.castShadow = !bg; o.receiveShadow = true;
    });
    this.blades = vis.getObjectByName('windmill_blades'); if (LITE.on && !S) onePlace(vis, [this.blades]);      // (light picture: a whole landscape in three pieces)
    this.ropes = this.layout.ring?.ropes ? new Ropes(LAYOUT, this.root) : null;
    this.clay = new ClayBeds(LAYOUT, this.root);
    this.island = this.layout.island || { a: 12, b: 7 };
    this.world = worldOf(mapId);
    if (LAYOUT.slabs) { this.groundBody = phys.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); this.slabs = new SlabWorld(this, mapId); }
    this.shape = this.slabs ? this.slabs.shape : new ArenaShape(LAYOUT);
    this.lands = this.shape.lands;
    this.bridges = this.shape.bridges;
    this.killY = this.layout.killY;
    this.spawns = this.layout.spawns.map((p) => new THREE.Vector3(...p));
    if (LAYOUT.venue) this.venue = new Venue(this, mapId);
    this._ambience();
    if (!S) this.bits = new MapBits(worldKey(mapId), Math.max(...(this.lands || []).map((l) => l.b - l.cz), 6), this.root);
    this._colliders();
    this._interactive(assets);
    this._scatter(assets);
  }

  /** a per-mode map: its own lands and bridges (maps/<id>.glb), the sky and the set pieces cloned from arena.glb */
  _mapVisual(assets, L, id) {
    const g = new THREE.Group(), src = assets.arena.scene;
    const bgs = [];
    for (const o of src.children) if (o.userData?.background || /^bgpine|^windmill/.test(o.name)) { const c = o.clone(); bgs.push(c); g.add(c); }
    g.add(assets.maps[id].scene.clone());
    const proto = (key) => src.children.find((o) => o.name.startsWith(key + '@'));
    for (const e of L.static) {
      const p = proto(e.type === 'post' ? 'post' + (e.pad || 0) : e.type);
      if (!p) continue;
      const c = p.clone();
      c.position.set(e.pos[0], e.pos[1], e.pos[2]);
      c.rotation.set(0, e.rot || 0, 0);
      if (e.type === 'pine' || e.type === 'rock') bgs.push(c);   // set-piece trees take the world's clay too
      if (e.type !== 'post') c.scale.setScalar(e.scale || 1);
      g.add(c);
    }
    if (L.ring) for (const o of src.children) if (o.name.startsWith('ring_')) g.add(o.clone());   // same ring spot as the main arena
    const bg = worldOf(id).bg;
    if (bg) {   // the world's own clay for the background diorama: snowy peaks, burnt pines and volcano tops, candy hills
      const made = new Map();
      const remap = (mm) => {
        const key = (mm?.name || '').replace(/^clay_/, '');
        if (bg[key] === undefined) return mm;
        if (!made.has(key)) { const m = makeClayMaterial({ color: bg[key], vertexColors: mm.vertexColors, scale: key === 'mountain' ? 0.25 : 0.4 }); m.name = mm.name; made.set(key, m); }
        return made.get(key);
      };
      for (const root of bgs) root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(remap) : remap(o.material); });
    }
    return g;
  }

  inside(x, z, margin = 0) { return this.eyes ? this.shape.safeDistance(x, z) >= margin : this.shape.inside(x, z, margin); }
  edgeDistance(x, z) { return this.eyes ? this.shape.safeDistance(x, z) : this.shape.edgeDistance(x, z); }      // eyes: a bot is looking (ai.js): what is about to fall counts as gone
  homeFor(x, z) { return this.shape.homeFor(x, z); }

  _colliders() {
    const W = this.phys.world;
    const ground = (this.groundBody ??= W.createRigidBody(RAPIER.RigidBodyDesc.fixed()));
    const hull = (pts, kind = 'ground') => this.phys.own(W.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setFriction(0.9).setCollisionGroups(GROUPS.world), ground), { kind });
    for (const L of this.slabs ? [] : this.lands) {        // each land piece is convex on its own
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
      const m = this.venue ? this.venue.set.pad() : assets.prop('mushroom');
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
        if ((!opts.outside && !this.inside(x, z, opts.margin ?? 0.4)) || (opts.avoid !== false && blocked(x, z))) continue;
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
    if (this.slabs || this.venue) return;      // a stage brings its own scenery (render/stageSets.js)
    const L0 = this.lands[0], { a, b } = L0;
    const anywhere = () => { const Lp = rng.pick(this.lands); return [Lp.cx + rng.range(-Lp.a, Lp.a), Lp.cz + rng.range(-Lp.b, Lp.b)]; };
    const rim = () => { const L = rng.chance(0.75) ? L0 : rng.pick(this.lands); const t = rng.range(0, Math.PI * 2); const s = rng.range(0.82, 0.97); const [x, z] = superellipse(L.a * s, L.b * s, L.n, t); return [L.cx + x, L.cz + z]; };
    const clump = (() => { const cs = Array.from({ length: 9 }, anywhere); return () => { const c = rng.pick(cs); return [c[0] + rng.range(-0.9, 0.9), c[1] + rng.range(-0.9, 0.9)]; }; })();
    const W = this.world;
    if (W.rim && assets.props[W.rim[0][0]]) {
      for (const [name, n, sc] of W.rim) place(name, n, { point: () => rim(), margin: 0.25, scale: sc, shadow: true });
      // big pieces rising from the floor below, in a ring around the islands (never on the play area)
      const seaY = (this.killY ?? -6) - 2, ext = this.lands.reduce((e, L) => [Math.min(e[0], L.cx - L.a), Math.max(e[1], L.cx + L.a), Math.min(e[2], L.cz - L.b), Math.max(e[3], L.cz + L.b)], [1e9, -1e9, 1e9, -1e9]);
      const off = (x, z) => this.lands.every((L) => Math.hypot((x - L.cx) / (L.a + 3.5), (z - L.cz) / (L.b + 3.5)) > 1) && this.bridges.every((br) => { const px = x - br.x0, pz = z - br.z0, t = px * br.dx + pz * br.dz; return t < -3 || t > br.len + 3 || Math.abs(-px * br.dz + pz * br.dx) > br.hw + 3.5; });
      for (const [name, n, sc] of W.sea) place(name, n, {
        point: () => { const x = rng.range(ext[0] - 16, ext[1] + 16), z = rng.range(ext[2] - 14, ext[3] + 10); return off(x, z) ? [x, z] : null; },
        outside: true, avoid: false, y: seaY - 0.4, scale: sc, shadow: false,
      });
    }
    if (this.world.plants === false) return;   // no grass on snow or cooled lava
    place('tuft', 70, { point: () => (rng.chance(0.8) ? rim() : clump()), margin: 0.15, scale: [0.8, 1.6], sy: [0.8, 1.4] });
    for (let i = 0; i < 3; i++) place(`flower${i}`, 8, { point: () => (rng.chance(0.8) ? rim() : clump()), margin: 0.2, scale: [0.9, 1.5] });
    // (the pebble path was removed: from the game camera it read as white mould on the grass)
  }

  /** the world's mood: a glowing floor far below the islands (lava, ice water, sand sea) and falling bits in the air */
  _ambience() {
    const W = this.world, L = this.shape.lands;
    let x0 = -12, x1 = 12, z0 = -8, z1 = 8;
    if (L?.length) { x0 = Math.min(...L.map((l) => l.cx - l.a)) - 4; x1 = Math.max(...L.map((l) => l.cx + l.a)) + 4; z0 = Math.min(...L.map((l) => l.cz - l.b)) - 4; z1 = Math.max(...L.map((l) => l.cz + l.b)) + 4; }
    if (W.under) {   // an animated floor: flowing two-tone noise with bright veins (lava crust, ice sheets, sand ripples, syrup)
      const look = W.sea_look || { a: W.under.color, b: W.under.emissive, glow: 0xffffff, flow: 0.2, scale: 0.08, glowAmt: 0.5 };
      const mat = LITE.on ? shallowSea(look) : new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uA: { value: new THREE.Color(look.a) }, uB: { value: new THREE.Color(look.b) }, uG: { value: new THREE.Color(look.glow) },
          uFlow: { value: look.flow }, uScale: { value: look.scale }, uGlow: { value: look.glowAmt } }]),
        vertexShader: `varying vec2 vP;
          #include <fog_pars_vertex>
          void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
          }`,
        fragmentShader: `uniform float uT, uFlow, uScale, uGlow; uniform vec3 uA, uB, uG; varying vec2 vP;
          #include <fog_pars_fragment>
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
          void main(){
            vec2 p = vP * uScale; float t = uT * uFlow;
            vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - vec2(t * 0.7, 0.0)));
            float f = fbm(p + 2.2 * q + vec2(t * 0.3, -t * 0.2));
            vec3 c = mix(uA, uB, smoothstep(0.25, 0.85, f));
            float vein = smoothstep(0.035, 0.0, abs(f - 0.55)) + 0.5 * smoothstep(0.02, 0.0, abs(q.x - 0.5));
            c += uG * vein * uGlow;
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
      });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 1, 1), mat);
      sea.rotation.x = -Math.PI / 2; sea.position.y = (this.killY ?? -6) - 2; sea.receiveShadow = false;
      this.root.add(sea); this.sea = sea;
    }
    const F = W.fall;
    if (!F) return;
    let seed = 1234567;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);   // cosmetic only, never the game rng
    const pos = new Float32Array(F.n * 3), col = new Float32Array(F.n * 3), c = new THREE.Color();
    for (let i = 0; i < F.n; i++) {
      pos[i * 3] = x0 + rnd() * (x1 - x0); pos[i * 3 + 1] = -3 + rnd() * 15; pos[i * 3 + 2] = z0 + rnd() * (z1 - z0);
      if (F.rainbow) c.setHSL(rnd(), 0.8, 0.65); else c.set(F.color);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    let map = null;
    if (typeof document !== 'undefined') {   // a soft round dot, not a square
      const cv = document.createElement('canvas'); cv.width = cv.height = 32;
      const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 32, 32); map = new THREE.CanvasTexture(cv);
    }
    const mat = new THREE.PointsMaterial({ size: F.size * 2.2, map, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.02,
      blending: F.glow ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.fall = new THREE.Points(geo, mat); this.fall.frustumCulled = false;
    this.fall.userData = { F, box: [x0, x1, z0, z1], phase: new Float32Array(F.n).map(() => rnd() * 6.28) };
    this.root.add(this.fall);
  }

  _ambienceStep(dt, t) {
    if (this.sea) this.sea.material.uniforms.uT.value = t;
    const P = this.fall; if (!P) return;
    const { F, box: [x0, x1, z0, z1], phase } = P.userData, a = P.geometry.attributes.position.array;
    for (let i = 0; i < phase.length; i++) {
      const k = i * 3;
      a[k] += Math.sin(t * 0.7 + phase[i]) * F.drift * dt * 0.5 + (F.drift > 1 ? F.drift * dt * 0.6 : 0);
      a[k + 1] -= F.speed * dt * (0.7 + 0.6 * ((phase[i] * 7) % 1));
      a[k + 2] += Math.cos(t * 0.5 + phase[i]) * F.drift * dt * 0.3;
      if (a[k + 1] < -3) a[k + 1] += 15; else if (a[k + 1] > 12) a[k + 1] -= 15;
      if (a[k] > x1) a[k] = x0; else if (a[k] < x0) a[k] = x1;
    }
    P.geometry.attributes.position.needsUpdate = true;
  }

  update(dt, t) {
    if (!LITE.on || (this._air = (this._air || 0) + dt) > 0.03) { this._ambienceStep(LITE.on ? this._air : dt, t); this._air = 0; } this.ropes?.draw();
    this.clay?.update(dt); this.slabs?.update(dt, this.game); this.venue?.update(dt, this.game); this.bits?.update(dt, this.game);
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

/** the sea of the light picture: the same flowing noise read out of a small texture that is made once */
let _noise = null;
function noiseTex() {
  if (_noise) return _noise; const N = 128, H = [8, 16, 32].map((p, k) => Float32Array.from({ length: p * p }, (_, i) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); })), d = new Uint8Array(N * N * 4), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, a = 0.55; [8, 16, 32].forEach((p, k) => { const u = x * p / N, w = y * p / N, i = Math.floor(u), j = Math.floor(w), fx = s(u - i), fy = s(w - j), at = (X, Y) => H[k][(Y % p) * p + (X % p)]; v += a * ((at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy); a *= 0.5; }); d.fill(Math.min(255, v * 255), (y * N + x) * 4, (y * N + x) * 4 + 4); }
  _noise = new THREE.DataTexture(d, N, N); _noise.wrapS = _noise.wrapT = THREE.RepeatWrapping; _noise.magFilter = THREE.LinearFilter; _noise.minFilter = THREE.LinearMipmapLinearFilter; _noise.generateMipmaps = true; _noise.needsUpdate = true; return _noise;
}
export function shallowSea(look) {
  return new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uA: { value: new THREE.Color(look.a) }, uB: { value: new THREE.Color(look.b) }, uG: { value: new THREE.Color(look.glow) }, uFlow: { value: look.flow }, uScale: { value: look.scale / 8 }, uGlow: { value: look.glowAmt }, uN: { value: noiseTex() } }]),
    vertexShader: `varying vec2 vP;
      #include <fog_pars_vertex>
      void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uN; uniform float uT, uFlow, uScale, uGlow; uniform vec3 uA, uB, uG; varying vec2 vP;
      #include <fog_pars_fragment>
      void main(){ vec2 p = vP * uScale; float t = uT * uFlow / 8.0; vec2 q = vec2(texture2D(uN, p + vec2(0.0, t)).r, texture2D(uN, p + vec2(0.65, 0.16) - vec2(t * 0.7, 0.0)).r);
        float f = texture2D(uN, p + 0.275 * q + vec2(t * 0.3, -t * 0.2)).r; vec3 c = mix(uA, uB, smoothstep(0.25, 0.85, f)); c += uG * (smoothstep(0.035, 0.0, abs(f - 0.55)) + 0.5 * smoothstep(0.02, 0.0, abs(q.x - 0.5))) * uGlow;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
}
