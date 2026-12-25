// POWER THEFT: every wrestler is born with one clay TRAIT. Throw someone (grab, then throw) and
// their trait pops out of them as a glowing clay blob. Whoever touches it first gets it:
//   - the owner takes it back at once (counterplay: run to your blob);
//   - anyone else STEALS it for 12 s and fights with two traits at once (they combine by channel);
//   - nobody in 6 s: it seeps back to its owner.
// A stolen trait always goes home: when the timer ends, when the thief is eliminated, or when the
// thief grabs a different blob (one stolen trait at a time, never more). You can't take a trait you
// already have, so a blob is never wasted on someone who gains nothing from it.
//
// Traits are just effects (effects.js) with modifiers on channels that the systems read:
//   spring      spring-bed launch speed           (clayBeds.js)
//   rope        rope rebound speed                (ropes.js)
//   slamPush    shove of your slam                (clayBeds.js)
//   slamRadius  reach of your slam                (clayBeds.js)
//   slamBounce  your slam bounces you back up     (clayBeds.js)
//   knock       how hard slams shove YOU          (clayBeds.js)
// So no pair of traits needs special code: RUBBER + HEAVY simply multiplies out.
import { partOf } from './mix.js';
import { KIT_TRAITS, kitOf } from './kits.js';
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { G, groups } from './world.js';

export const TRAITS = {
  rubber: { label: 'RUBBER', color: 0x2fd3e8, mods: { spring: 1.3, rope: 1.25, slamBounce: 1 },
    blurb: 'springs and ropes fling you further; your slam bounces you back up' },
  heavy: { label: 'HEAVY', color: 0xb5562e, mods: { slamPush: 1.5, slamRadius: 1.3, knock: 0.65, spring: 0.85, rope: 0.85 },
    blurb: 'bigger, wider slams; slams barely move you; springs and ropes give less' },
  ...KIT_TRAITS,      // in the fights everybody has one of his own (kits.js)
};
// the rest of the cast borrows the two built traits until their own (SLICK, FOAM, PADDED: docs/CHARACTER_DIRECTION.md) exist
export const NATIVE = { titan: 'heavy', relampago: 'rubber', cacto: 'rubber', yeti: 'heavy', robot: 'heavy', hueso: 'rubber', croco: 'heavy', gallo: 'rubber', hongo: 'rubber', pulpo: 'rubber', buzo: 'heavy', faraon: 'rubber', calabaza: 'rubber' };
/** names for the combinations, shown when someone holds both (the rules come from the channels) */
export const COMBOS = { 'heavy+rubber': 'BOUNCE QUAKE: heavy slams that bounce you up for the next one' };
export const comboName = (a, b) => COMBOS[[a, b].sort().join('+')] || null;

export const THEFT = { blobLife: 6, stealDur: 12, pickR: 0.9, pickDelay: 0.35 };

/** the rules, render-free (unit-tested) */
export class TraitLogic {
  constructor() { this.own = new Map(); this.stolen = new Map(); this.blobs = []; }
  register(f, trait) { if (!this.own.has(f)) this.own.set(f, { trait, lost: false }); }
  native(f) { const o = this.own.get(f); return o && !o.lost ? o.trait : null; }
  traitsOf(f) { const t = []; const n = this.native(f); if (n) t.push(n); const s = this.stolen.get(f); if (s) t.push(s.trait); return t; }
  hasBlob(f) { return this.blobs.some((b) => b.owner === f); }

  /** victim was thrown: their trait pops out. Returns the blob, or null (nothing left to lose). */
  drop(victim, pos) {
    const o = this.own.get(victim);
    if (!o || o.lost) return null;
    o.lost = true;
    const b = { trait: o.trait, owner: victim, x: pos.x, y: pos.y, z: pos.z, vx: 0, vy: 0, vz: 0, t: THEFT.blobLife, age: 0, landed: false };
    this.blobs.push(b);
    return b;
  }
  /** f touches blob b. Returns 'reclaim' | 'steal' | null (ignored) and what was given back, if anything. */
  touch(f, b) {
    if (b.age < THEFT.pickDelay) return { result: null };
    if (f === b.owner) { this.own.get(f).lost = false; this._kill(b); return { result: 'reclaim' }; }
    if (this.traitsOf(f).includes(b.trait)) return { result: null };
    const back = this.returnStolen(f);
    this.stolen.set(f, { trait: b.trait, from: b.owner, t: THEFT.stealDur });
    this._kill(b);
    return { result: 'steal', back };
  }
  /** the thief's stolen trait goes home. Returns its owner, or null. */
  returnStolen(f) {
    const s = this.stolen.get(f);
    if (!s) return null;
    this.stolen.delete(f);
    const o = this.own.get(s.from); if (o) o.lost = false;
    return s.from;
  }
  _kill(b) { const i = this.blobs.indexOf(b); if (i >= 0) this.blobs.splice(i, 1); }
  /** timers. Returns events: { type: 'expire', owner } (blob seeped home) and { type: 'timeout', thief, owner } */
  step(dt) {
    const ev = [];
    for (const b of [...this.blobs]) { b.t -= dt; b.age += dt; if (b.t <= 0) { this._kill(b); this.own.get(b.owner).lost = false; ev.push({ type: 'expire', owner: b.owner, blob: b }); } }
    for (const [f, s] of [...this.stolen]) { s.t -= dt; if (s.t <= 0) ev.push({ type: 'timeout', thief: f, owner: this.returnStolen(f) }); }
    return ev;
  }
  /** blob fell into the void: home at once */
  lose(b) { this._kill(b); const o = this.own.get(b.owner); if (o) o.lost = false; }
  reset() { for (const o of this.own.values()) o.lost = false; this.stolen.clear(); this.blobs.length = 0; }
}

const BLOB_R = 0.34;
/** the game side: hooks, the blob's little ballistic flight, visuals, toasts, logging */
export class Traits {
  constructor(scene) {
    this.L = new TraitLogic();
    this.group = new THREE.Group(); this.group.name = 'traits'; scene.add(this.group);
    this.mats = Object.fromEntries(Object.entries(TRAITS).map(([k, d]) => [k, makeClayMaterial({ color: d.color, kind: 'gloss' })]));
    for (const [k, m] of Object.entries(this.mats)) { m.emissive = new THREE.Color(TRAITS[k].color); m.emissiveIntensity = 0.35; }
    this.geo = GEO.sphere(BLOB_R, 20, 14);
    this.ringGeo = new THREE.RingGeometry(0.42, 0.52, 32).rotateX(-Math.PI / 2);
    this.orbGeo = GEO.sphere(0.14, 12, 8);
    this.meshes = new Map();   // blob -> { mesh, ring }
    this.orbs = new Map();     // fighter -> orb mesh (stolen trait circling the thief's head)
    this.time = 0;
    this.counts = { drops: 0, steals: 0, reclaims: 0, expires: 0 };
  }

  /** fighter.throwHeld calls this when a wrestler (not an item) is thrown */
  onThrow(thrower, victim, game) { if (game?.plain || arguments[2]?.match?.rules?.clayRules || (thrower.team !== undefined && thrower.team === victim.team)) return;
    const c = victim.center();
    const b = this.L.drop(victim, { x: c.x, y: c.y + 0.4, z: c.z });
    if (!b) return;
    // the clay springs back toward the middle of the land it was on: a throw off the edge mustn't carry it
    // into the void, and it lands about 2 m in, where the thrower and the victim can both race for it
    const [hx, hz] = game.arena.shape.homeFor(c.x, c.z), dx = hx - c.x, dz = hz - c.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(3.3, d / 0.6);
    b.vx = (dx / d) * sp; b.vz = (dz / d) * sp; b.vy = 5.2;
    this.counts.drops++;
    game.audio.play('powerup_spawn', { pos: c, vol: 0.9, pitch: 1.3 });
    game.vfx.burst(c.x, c.y + 0.4, c.z, TRAITS[b.trait].color);
    game.ui?.toast(victim, TRAITS[b.trait].label + ' DROPPED!');
    game.log('trait_drop', { who: victim.name, by: thrower.name, trait: b.trait });
  }

  step(dt, game) {
    this.time += dt;
    const L = this.L;
    // a new match makes new fighters: forget the old ones (and anything they held)
    if (L.own.size !== game.fighters.length || game.fighters.some((f) => !L.own.has(f))) {
      for (const f of [...L.own.keys()]) if (!game.fighters.includes(f)) { L.own.delete(f); L.stolen.delete(f); }
      for (const b of [...L.blobs]) if (!game.fighters.includes(b.owner)) L._kill(b);
    }
    for (const f of game.fighters) L.register(f, game.kits?.on && !f.enemy ? kitOf(f.charKey).trait : NATIVE[partOf(f.charKey, 'b')] || 'heavy');
    // the thief eliminated: the trait goes home
    for (const f of game.fighters) if (!f.alive && L.stolen.has(f)) this._home(f, L.returnStolen(f), 'thief out', game);
    // blobs fly, land, get picked up
    for (const b of [...L.blobs]) {
      if (!b.landed) {
        b.vy -= 18 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.vy < 0) {
          const hit = game.phys.rayDown(b.x, b.y + 0.3, b.z, 0.3 + BLOB_R + Math.max(0, -b.vy * dt), groups(G.SENSOR, G.WORLD));
          if (hit) { b.y = b.y + 0.3 - hit.toi + BLOB_R; b.landed = true; b.vx = b.vz = b.vy = 0; game.audio.play('bomb_bounce', { pos: b, vol: 0.5, pitch: 0.8 }); }
        }
        if (b.y < game.arena.killY + 2) { L.lose(b); this.counts.voids = (this.counts.voids || 0) + 1; game.log('trait_back', { who: b.owner.name, trait: b.trait, cause: 'void' }); continue; }
      }
      for (const f of game.fighters) {
        if (!f.alive || f.heldBy || f.state !== 'normal') continue;   // knocked out: can't pick anything up
        const c = f.center();
        if (Math.hypot(c.x - b.x, c.z - b.z) > THEFT.pickR || Math.abs(c.y - b.y) > 1.2) continue;
        const r = L.touch(f, b);
        if (!r.result) continue;
        const D = TRAITS[b.trait];
        game.vfx.burst(b.x, b.y, b.z, D.color);
        if (r.result === 'reclaim') {
          this.counts.reclaims++;
          game.audio.play('heal', { pos: c, vol: 0.7 });
          game.ui?.toast(f, D.label + ' BACK!');
          game.log('trait_back', { who: f.name, trait: b.trait, cause: 'reclaim' });
        } else {
          this.counts.steals++;
          if (r.back) this._home(f, r.back, 'swapped', game);
          game.audio.play('powerup_pickup', { pos: c, pitch: 0.85 });
          const mine = L.native(f), combo = mine && comboName(mine, b.trait);
          game.ui?.toast(f, 'STOLE ' + D.label + '!' + (combo ? ' ' + combo.split(':')[0] : ''));
          game.log('trait_steal', { who: f.name, from: b.owner.name, trait: b.trait, combo: combo ? combo.split(':')[0] : null });
        }
        break;
      }
    }
    for (const e of L.step(dt)) {
      if (e.type === 'expire') { this.counts.expires++; game.log('trait_back', { who: e.owner.name, trait: e.blob.trait, cause: 'expired' }); }
      else this._home(e.thief, e.owner, 'timeout', game);
    }
    // mirror the logic into each fighter's effects (refreshed every frame, so a respawn's clear() is harmless)
    for (const f of game.fighters) {
      const n = L.native(f), s = L.stolen.get(f);
      if (n) f.effects.add('trait', { dur: 0.25, tags: ['trait', n], mods: TRAITS[n].mods, now: game.time }); else f.effects.remove('trait');
      if (s) f.effects.add('stolen', { dur: 0.25, tags: ['trait', 'stolen', s.trait], mods: TRAITS[s.trait].mods, now: game.time }); else f.effects.remove('stolen');
    }
  }
  _home(thief, owner, cause, game) {
    if (!owner) return;
    game.log('trait_back', { who: owner.name, from: thief.name, cause });
    if (owner.alive) game.ui?.toast(owner, 'TRAIT BACK!');
  }

  /** render: blobs bob and pulse, orbs circle the thieves' heads */
  update() {
    const L = this.L, seen = new Set();
    for (const b of L.blobs) {
      seen.add(b);
      let m = this.meshes.get(b);
      if (!m) {
        m = { mesh: new THREE.Mesh(this.geo, this.mats[b.trait]), ring: new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: TRAITS[b.trait].color, transparent: true, opacity: 0.7 })) };
        m.mesh.castShadow = true; this.group.add(m.mesh, m.ring); this.meshes.set(b, m);
      }
      const fade = b.t < 1.5 && Math.sin(this.time * 20) > 0;   // blinks before it seeps home
      const bob = b.landed ? 0.12 + 0.06 * Math.sin(this.time * 5) : 0, s = 1 + 0.12 * Math.sin(this.time * 9);
      m.mesh.position.set(b.x, b.y + bob, b.z); m.mesh.scale.set(s, 1 / s, s); m.mesh.visible = !fade;
      m.ring.position.set(b.x, b.y - BLOB_R + 0.02, b.z); m.ring.visible = b.landed;
      m.ring.scale.setScalar(1 + 0.15 * Math.sin(this.time * 6));
    }
    for (const [b, m] of this.meshes) if (!seen.has(b)) { this.group.remove(m.mesh, m.ring); m.ring.material.dispose(); this.meshes.delete(b); }
    for (const [f, s] of L.stolen) {
      let o = this.orbs.get(f);
      if (!o) { o = new THREE.Mesh(this.orbGeo, this.mats[s.trait]); this.group.add(o); this.orbs.set(f, o); }
      o.material = this.mats[s.trait];
      const c = f.center(), a = this.time * 5;
      o.position.set(c.x + Math.cos(a) * 0.45, c.y + 1.05 + 0.08 * Math.sin(a * 2), c.z + Math.sin(a) * 0.45);
      o.visible = f.alive && (s.t > 2 || Math.sin(this.time * 18) > 0);
    }
    for (const [f, o] of this.orbs) if (!L.stolen.has(f)) { this.group.remove(o); this.orbs.delete(f); }
  }

  reset() { this.L.reset(); this.update(); }
  snapshot() {
    const L = this.L;
    return { blobs: L.blobs.map((b) => ({ trait: b.trait, owner: b.owner.name, pos: [b.x, b.y, b.z].map((v) => +v.toFixed(2)), t: +b.t.toFixed(2), landed: b.landed })),
      fighters: [...L.own].map(([f, o]) => ({ who: f.name, native: o.trait, lost: o.lost, stolen: L.stolen.get(f)?.trait || null, stolenT: L.stolen.has(f) ? +L.stolen.get(f).t.toFixed(1) : 0 })), counts: { ...this.counts } };
  }
}
