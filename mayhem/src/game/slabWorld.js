// A stage in the running game: the rules of the floor (floor.js) and of the stage (stageLife.js), the ground of both engines,
// and everybody who has to hear that the ground has gone: fighters, hands on the rim, clay, heads, crates and bombs.
import * as THREE from 'three';
import { LITE } from '../render/lite.js';
import { RAPIER, GROUPS } from './world.js';
import { FLAG } from './odeSpaz.js';
import { ringsToMesh } from './odeArena.js';
import { Floor, BLOWS } from './floor.js';
import { STAGES, slabsOf } from './stages.js';
import { Life } from './stageLife.js';
import { SlabMesh, CLAY_LOOK } from '../render/slabMesh.js';
import { StageSet } from '../render/stageSets.js';
import { StageBits, FEEL } from '../render/stageBits.js';

const _p = new THREE.Vector3();
export class SlabWorld {
  constructor(arena, id) {
    this.arena = arena; this.id = id; this.S = STAGES[id]; this.F = new Floor(slabsOf(id), this.S.floor); this.shape = this.F.shape; this.life = new Life(id, this.S, this.F); this.mesh = new SlabMesh(this.F, id); this.set = new StageSet(id, this); this.bits = new StageBits(id, this, this.set.root); this.feel = FEEL[id];
    arena.root.add(this.mesh.mesh, this.set.root); this.ode = null; this.idx = []; this.air = new Map(); this.said = {}; this.g = null;
    const W = arena.phys.world; W.gravity = { x: 0, y: this.S.gravity ?? -20, z: 0 };
    this.cols = this.F.cells.map((c) => { const pts = []; for (const [y, s] of [[0, 1], [-1.4, 0.96]]) for (const [x, z] of c.poly) pts.push(c.cx + (x - c.cx) * s, y, c.cz + (z - c.cz) * s); return arena.phys.own(W.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setFriction(0.9 * this.grip).setCollisionGroups(GROUPS.world), arena.groundBody), { kind: 'ground' }); });
  }
  /** how much of his grip somebody keeps (the iceberg) */
  get grip() { return this.S.slip ?? 1; }
  buildOde(ode) {
    this.ode = ode; ode.gravity(this.S.gravity ?? -20);
    this.idx = this.F.cells.map((c) => { const { verts, idx } = ringsToMesh([[0, 1], [-1.4, 0.96]].map(([y, s]) => c.poly.map(([x, z]) => [c.cx + (x - c.cx) * s, y, c.cz + (z - c.cz) * s]))); return ode.addTriMesh(verts, idx, FLAG.TERRAIN | FLAG.FOOTING, this.grip * this.grip); });
  }
  /** a new round on the same lump: everything is back */
  reset() { let any = false; for (const c of this.F.cells) if (c.state !== 'ok') { any = true; c.state = 'ok'; c.t = 0; c.load = 0; c.by = null; this._ground(c, true); } if (any) this.shape.refresh(); this.F.drain(); this.life = new Life(this.id, this.S, this.F); this.air.clear(); }
  _ground(c, on) { this.cols[c.id].setEnabled(on); if (this.ode) this.ode.enableStatic(this.idx[c.id], on); }

  /** somebody's blow on the ground at c (feet or blast, world) */
  blow(c, what, by = null) { const f = this.g?.match; if (!f || f.state !== 'fight' || Math.abs(c.y) > 1.9) return 0; return this.F.hit(c.x, c.z, BLOWS[what], by); }
  /** a body comes down like a bomb: thrown or blown that hard, it cracks what it lands on */
  thump(f, vy) { if (vy > -9) return; const t = f.center(_p); this.blow({ x: t.x, y: 0, z: t.z }, 'body', f.lastHitBy || f); }
  /** a colossal move leaves its drawing in the floor: at most four slabs, never the one he stands on */
  mega(f, marks) {
    const m = this.g?.match; if (m?.state !== 'fight') return; const under = this.shape.cellAt(f.body.translation().x, f.body.translation().z), done = new Set(under ? [under.id] : []); let n = 0;
    for (const M of marks) { if (n >= 4) break; const R = M.r0 ? (M.r0 + M.r) / 2 : 0, full = !M.arc || M.arc > 6, A = R ? (full ? [0.8, 2.9, 5] : [0]) : [0]; for (const a of A) { const w = (M.yaw || f.yaw) + a, x = M.x + Math.sin(w) * R, z = M.z + Math.cos(w) * R, c = this.shape.cellAt(x, z); if (!c || done.has(c.id) || n >= 4) continue; done.add(c.id); n++; this.F.hit(c.cx, c.cz, { r: 0.05 }, f); } }
  }

  step(dt, g) {
    this.g = g; const m = g.match, on = m?.state === 'fight';
    for (const f of g.fighters) {
      const t = f.body.translation();
      if (on && f.colossus && !f.boss && f.state === 'normal' && f.grounded) this.F.weigh(t.x, t.z, dt, f);
      if (this.S.bounce) this._bounce(f, g);
    }
    if (on) this.life.step(dt, g.fighters.map((f) => { const p = f.center(_p); return { x: p.x, z: p.z, n: this._ahead(f, m), up: f.alive && (f.state === 'normal' || f.state === 'ko') && !(f.invuln > 0) && this.shape.edgeDistance(p.x, p.z) > 0 }; }));
    this.F.step(dt, (c, there) => { this._ground(c, there); if (!there) this._gone(c, g); else this._back(c, g); });
    for (const e of this.F.drain()) this._event(e, g); for (const e of this.life.drain()) this._life(e, g);
  }
  /** how much somebody has that the volcano wants: clay in COLOSSUS, elsewhere points, lives and health */
  _ahead(f, m) { const R = m.rules; return R.clayRules ? f.clayN || 0 : (R.score?.get?.(f) || 0) * 1e6 + Math.min(99, f.lives || 0) * 1e4 + Math.max(0, f.hp || 0); }
  /** jelly throws back: twice as hard if you hold JUMP */
  _bounce(f, g) {
    const B = this.S.bounce, was = this.air.get(f) || 0; if (f.state !== 'normal' && f.state !== 'ko') { this.air.delete(f); return; }
    const v = f.body.linvel(), t = f.body.translation(), low = f.state === 'normal' ? f.grounded : t.y < 0.75 && v.y > -1; if (!low) { this.air.set(f, Math.min(was, v.y)); return; }
    this.air.set(f, 0); if (was > -B.min || this.shape.edgeDistance(t.x, t.z) < 0 || t.y > 1.6) return; const c = this.shape.cellAt(t.x, t.z), hold = f.input.jump, up = Math.min(B.max, -was * (hold ? B.k : 0.42) + (hold ? B.add : 0)) * (f.colossus ? 0.7 : 1); this.mesh.poke(c, -was * 0.32);
    if (f.state === 'normal') { f.body.setLinvel({ x: v.x, y: up, z: v.z }, true); if (hold) { f.anim.jumped(); f.airT = 1; } } else f.ragdoll?.applyImpulseAll?.({ x: 0, y: up * 0.8, z: 0 });
    g.audio.play('bounce_pad', { pos: t, vol: Math.min(0.9, 0.2 + up * 0.08), pitch: 1.25 - up * 0.03 });
  }

  // ------------------------------------------------------------------ the ground goes, the ground comes back
  _on(c, x, z) { return this.shape.cellAt(x, z) === c; }
  _gone(c, g) {
    const by = c.by, R = g.match?.rules;
    for (const f of g.fighters) {
      if (f.state === 'ledge') { const E = f.edge; if (this._on(c, E.x - E.nx * 0.12, E.z - E.nz * 0.12)) g.ledges.drop(f, g, 'slab'); continue; }
      const t = f.body.translation(); if (!f.alive || !this._on(c, t.x, t.z) || t.y > 2.2) continue;
      if (by && by !== f && (g.time - f.lastHitT > 2.5 || !f.lastHitBy)) { f.lastHitBy = by; f.lastHitT = g.time; f.lastHow = 'floor'; }
      if (f.state === 'ko') f.ragdoll?.applyImpulseAll?.({ x: 0, y: -0.6, z: 0 }); else if (f.state === 'normal') f.anim?.faces?.push?.('shock', 0.7, 7);
      g.log('floor_gone', { who: f.name, by: by?.name });
    }
    for (const it of g.items.list) { if (it.heldBy || !it.body) continue; const t = it.body.translation(); if (this._on(c, t.x, t.z) && t.y < 1.5) { const v = it.body.linvel(); it.body.setLinvel({ x: v.x, y: Math.min(v.y, -0.6), z: v.z }, true); } }
    for (const L of R?.lumps || []) if (L.landed && this._on(c, L.x, L.z)) { L.landed = false; L.bounced = true; L.vy = -0.5; }
    for (const h of R?.heads?.list || []) if (h.landed && this._on(c, h.x, h.z)) { h.landed = false; h.vy = -0.5; }
  }
  /** whoever hangs where the new clay comes up is lifted with it */
  _back(c, g) { for (const f of g.fighters) if (f.state === 'ledge' && this.shape.edgeDistance(f.edge.x, f.edge.z) > 0.12 && f.grip?.phase !== 'climb') { f.grip.phase = 'climb'; f.grip.t = 0; } }

  // ------------------------------------------------------------------ how it looks, sounds and is called
  _say(key, p, text, sub, g, f = null, every = 6) { if (g.attract || g.time - (this.said[key] ?? -99) < every) return; this.said[key] = g.time; g.ui?.hype?.({ p, key, text, sub }, f); }
  _dust(c, n, g, size = 0.26) { const r = g.vfx.rng, K = CLAY_LOOK[this.id]; for (let i = 0; i < n; i++) { const k = Math.floor(r.next() * c.poly.length), p = c.poly[k], q = c.poly[(k + 1) % c.poly.length], u = r.next(); g.vfx.emit('chunk', { x: p[0] + (q[0] - p[0]) * u, y: 0.05, z: p[1] + (q[1] - p[1]) * u, vx: r.range(-1.4, 1.4), vy: r.range(1, 3.6), vz: r.range(-1.4, 1.4), size: r.range(0.05, 0.13), life: r.range(0.6, 1.1), drag: 0.5, grav: 16, grow: 0, bounce: true, color: K.layers && r.next() < 0.6 ? K.layers[0][1] : K.top[0] }); } g.vfx.puff(c.cx, 0.05, c.cz, { count: 5, color: K.top[0], size, speed: 2.6, flat: true }); }
  _event(e, g) {
    const c = e.c, at = c && { x: c.cx, y: 0, z: c.cz }, A = g.audio;
    switch (e.type) {
      case 'mend': this._dust(c, 3, g, 0.14); break;
      case 'crack': this._dust(c, 5, g, 0.18); if (this.crackT === g.time) break; this.crackT = g.time; A.play('crate_break', { pos: at, vol: 0.55, pitch: 0.7 }); g.camera.shake(0.12); break;
      case 'shake': A.play('crate_hit', { pos: at, vol: 0.7, pitch: 0.55 }); A.play('ledge_slip', { pos: at, vol: 0.6, pitch: 0.6 }); this._dust(c, 7, g); if (e.by?.colossus && c.load > this.F.o.heavy) this._say('heavy', 11, 'TOO HEAVY!', 'the floor cannot carry a colossus', g, e.by); break;
      case 'cut': if (e.cells.length > 2) this._say('cut', 11, 'CUT OFF!', 'nothing holds that piece any more', g, null, 9); break;
      case 'drop': A.play('land_heavy', { pos: at, vol: 0.85, pitch: 0.55 }); A.play('crate_break', { pos: at, vol: 0.6, pitch: 0.5 }); this._dust(c, 10, g, 0.34); g.camera.shake(0.3); g.log('slab', { id: c.id, left: +this.F.left.toFixed(2), by: e.by?.name }); if (e.by) { const S = e.by.stats; if (S) S.slabs = (S.slabs || 0) + 1; } this.set.cheer(0.5); break;
      case 'rise': A.play('gulp', { pos: at, vol: 0.5, pitch: 0.6 }); break;
      case 'back': A.play('stamp', { pos: at, vol: 0.6, pitch: 0.9 }); this._dust(c, 4, g, 0.22); break;
    }
  }
  _life(e, g) {
    const A = g.audio, L = this.S.life, at = { x: e.x, y: 0, z: e.z };
    if (e.type === 'hunt') { A.play('windmill_creak', { pos: at, vol: 1, pitch: 0.5 }); this._say('life', 7, 'THE WORM!', 'he goes for whoever is nearest the edge', g, null, 28); }
    if (e.type === 'aim') { g.sigs.trapMark(e.x, e.z, L.r, L.warn, 0.65); if (this.id === 'volcano') { A.play('explosion', { vol: 0.5, pitch: 0.45 }); g.camera.shake(0.25); this._say('life', 7, 'LAVA!', 'it always shoots at the biggest', g, null, 28); } else A.play('windmill_creak', { pos: at, vol: 1, pitch: 0.8 }); }
    if (e.type === 'hit') {
      const worm = this.id === 'desert'; A.play('explosion', { pos: at, vol: 0.9, pitch: worm ? 0.6 : 1 }); if (worm) A.play('splat', { pos: at, vol: 1, pitch: 0.5 }); g.camera.shake(0.6); if (worm) g.vfx.puff(e.x, 0.2, e.z, { count: 20, color: 0xe2c078, size: 0.45, speed: 5 }); else g.vfx.explosion(e.x, 0.1, e.z);
      for (const f of g.fighters) { const p = f.center(_p), dx = p.x - e.x, dz = p.z - e.z, d = Math.sqrt(dx * dx + dz * dz), w = 0.3 * (f.effects?.mod('size') ?? 1); if (!f.alive || d > L.r + w || p.y > 2.4 || f.state === 'ledge' || f.heldBy) continue; f.takeHit(L.dmg, { x: d > 0.05 ? dx / d * 3 : 0, y: worm ? 9.5 : 6.5, z: d > 0.05 ? dz / d * 3 : 0 }, null, 'stage', { ko: 0.7, at: f.center(new THREE.Vector3()) }); if (!worm && f.alive) f.effects?.add?.('burn', { dur: 1.1 }); g.log('stage_hit', { who: f.name, what: this.id }); }
      this.set.cheer(1);
    }
    this.set.life?.(e);
  }
  /** the colour of a slab's clay */
  color(c) { const K = CLAY_LOOK[this.id]; return c.solid ? K.heart : K.layers ? K.layers[c.id % K.layers.length][1] : K.top[c.id % K.top.length]; }
  /** a foot comes down here (fighter.js): the print, the dust; returns how it sounds */
  foot(f, t, sp, g) { return this.bits.foot(f, t, sp, g); }
  /** he lands: the slab gives a little */
  dip(x, z, v, k = 1) { const c = this.shape.cellAt(x, z); if (c && v > 3.5) this.mesh.poke(c, Math.min(1.1, (v - 2.5) * 0.09) * k * (this.S.bounce ? 0 : 1)); }
  update(dt, g) { if (g?.vfx && g.vfx.ground !== this.feel.dust) { g.vfx.ground = this.feel.dust; g.vfx.gk = this.feel.slow || 1; } this.mesh.update(dt, -8.6, (c) => this._splash(c, g)); if (LITE.on) { this.wait = (this.wait || 0) + dt; if (dt > 0 && this.wait < 0.04) return; dt = this.wait; this.wait = 0; } this.set.update(dt, g); this.bits.update(dt, g); }      // (light picture: the scenery moves 24 times a second, like stop motion does)
  _splash(c, g) { if (!g?.vfx) return; this.bits.fell(c, this.color(c), g); const K = this.set.K; g.audio.play('splat', { pos: { x: c.cx, y: -8, z: c.cz }, vol: 0.5, pitch: 0.5 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = g.vfx.rng; g.vfx.emit('blob', { x: c.cx + Math.cos(a) * 1, y: -8.6, z: c.cz + Math.sin(a) * 1, vx: Math.cos(a) * r.range(1, 3), vy: r.range(6, 11), vz: Math.sin(a) * r.range(1, 3), size: r.range(0.25, 0.5), life: 1.1, grav: 14, drag: 0.4, grow: 0, color: K.splash }); } }
  dispose() { this.mesh.dispose(); this.bits.dispose(); this.set.dispose(); if (this.g?.vfx) { this.g.vfx.ground = null; this.g.vfx.gk = 1; } }
}
