// Kiln Jars: our own side surprise. A wobbling clay jar with a gold band and a glowing "?" lands on the
// island now and then. Walk into it and it cracks open with one of five Kiln Gifts (each its own verb):
//   CLAY GIANT   you swell up: half the knockback, a bit slower (10 s)
//   ROCKET LEGS  much faster on your feet (8 s)
//   SHRINK RAY   the nearest rival shrinks: knocked twice as far (8 s)
//   MUD STORM    every rival is slowed by mud (4 s)
//   BOOBY KILN   it was a trap: the jar pops in your face
// Render-side meshes are built procedurally (no textures, no images). Rules draw from the game rng.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';

export const KILN_GIFTS = [
  ['giant', 3, 'CLAY GIANT!', 0xffb43a],
  ['rocket', 3, 'ROCKET LEGS!', 0x4ad0ff],
  ['shrink', 3, 'SHRINK RAY!', 0xc46aff],
  ['mud', 2, 'MUD STORM!', 0x8a5a32],
  ['trap', 1, 'BOOBY KILN!', 0xff4a2a],
];
export const KILN = { every: [14, 22], first: 9, touch: 1.0, max: 1 };

/** weighted gift pick (render-free, unit-tested) */
export function pickGift(rng) {
  const total = KILN_GIFTS.reduce((s, g) => s + g[1], 0);
  let r = rng.next() * total;
  for (const g of KILN_GIFTS) if ((r -= g[1]) < 0) return g[0];
  return KILN_GIFTS[0][0];
}

/** apply a gift to the opener (and its targets) through the effect channels the fighters already read */
export function applyGift(kind, f, fighters, now = 0) {
  const others = fighters.filter((o) => o !== f && o.alive && (f.team === undefined || o.team !== f.team));
  switch (kind) {
    case 'giant': f.effects.add('kiln_giant', { dur: 10, tags: ['kiln'], mods: { size: 1.4, knock: 0.5, move: 0.9 }, now }); return [f];
    case 'rocket': f.effects.add('kiln_rocket', { dur: 8, tags: ['kiln'], mods: { move: 1.45, trail: 1 }, now }); return [f];
    case 'shrink': {
      const c = f.center();
      let best = null, bd = 1e9;
      for (const o of others) { const p = o.center(); const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd) { bd = d; best = o; } }
      if (best) best.effects.add('kiln_shrink', { dur: 8, tags: ['kiln'], mods: { size: 0.65, knock: 2.0 }, now });
      return best ? [best] : [];
    }
    case 'mud': for (const o of others) o.effects.add('kiln_mud', { dur: 4, tags: ['kiln'], mods: { move: 0.55, noRun: 1 }, now }); return others;
    default: return [];
  }
}

export class KilnJars {
  constructor(game) {
    this.g = game; this.jars = []; this.t = KILN.first; this.opened = 0;
    this.root = new THREE.Group(); this.root.name = 'kiln'; game.scene.add(this.root);
    this._proto = null;
  }
  _make() {
    if (!this._proto) {
      const pts = [[0, 0], [0.32, 0], [0.42, 0.12], [0.46, 0.32], [0.4, 0.55], [0.26, 0.68], [0.22, 0.76], [0.28, 0.82], [0, 0.82]].map(([x, y]) => new THREE.Vector2(x, y));
      const pot = new THREE.LatheGeometry(pts, 28);
      const band = new THREE.TorusGeometry(0.455, 0.045, 10, 36); band.rotateX(Math.PI / 2); band.translate(0, 0.32, 0);
      const knob = new THREE.SphereGeometry(0.09, 14, 10); knob.translate(0, 0.88, 0);
      // a sculpted clay "?" (a hooked torus, a stem and a dot) instead of a flat sprite: it reads from any angle and takes the clay light
      const hook = new THREE.TorusGeometry(0.17, 0.06, 10, 24, Math.PI * 1.35); hook.rotateZ(-Math.PI * 0.42); hook.translate(0, 0.22, 0);
      const stem = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10); stem.translate(0.0, -0.02, 0);
      const dot = new THREE.SphereGeometry(0.075, 12, 8); dot.translate(0, -0.22, 0);
      this._proto = {
        pot, band, knob, hook, stem, dot,
        potM: makeClayMaterial({ color: 0xc8643a }), bandM: makeClayMaterial({ color: 0xf2c04a, kind: 'gloss' }), knobM: makeClayMaterial({ color: 0x3a8fd8, kind: 'gloss' }),
      };
    }
    const P = this._proto, g = new THREE.Group();
    const pot = new THREE.Mesh(P.pot, P.potM), band = new THREE.Mesh(P.band, P.bandM), knob = new THREE.Mesh(P.knob, P.knobM);
    for (const m of [pot, band, knob]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
    const q = new THREE.Group();
    for (const geo of [P.hook, P.stem, P.dot]) { const m = new THREE.Mesh(geo, P.bandM); m.castShadow = true; q.add(m); }
    q.position.y = 1.4; g.add(q); g.userData.q = q;
    g.scale.setScalar(1.3);
    return g;
  }
  _spot() {   // near the action: 3-6 m from a random fighter, on solid ground, nobody standing on it
    const A = this.g.arena, rng = this.g.rng, alive = this.g.fighters.filter((f) => f.alive && !f.enemy);
    for (let i = 0; i < 40; i++) {
      const f = alive.length ? rng.pick(alive) : null, c = f ? f.center() : { x: A.lands[0].cx, z: A.lands[0].cz };
      const a = rng.range(0, Math.PI * 2), d = rng.range(3, 6), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d;
      if (A.inside(x, z, 1.5) && !alive.some((o) => Math.hypot(o.center().x - x, o.center().z - z) < 2.5)) return [x, z];
    }
    return null;
  }
  step(dt) {
    const g = this.g, m = g.match;
    if (!m || m.state !== 'fight' || g.settings.fistsOnly || m.rules?.kiln === false || !m.rules?.powerups) return;
    this.t -= dt;
    if (this.t <= 0 && this.jars.length < KILN.max) {
      this.t = g.rng.range(...KILN.every);
      const p = this._spot();
      if (p) {
        const mesh = this._make(); mesh.position.set(p[0], 6, p[1]); this.root.add(mesh);
        this.jars.push({ mesh, x: p[0], z: p[1], y: 6, vy: 0, landed: false, age: 0, squash: 0, sv: 0 });
        g.log?.('kiln', { at: p.map((v) => +v.toFixed(1)) });
      }
    }
    for (const j of [...this.jars]) {
      j.age += dt;
      if (!j.landed) {
        j.vy -= 22 * dt; j.y += j.vy * dt;
        if (j.y <= 0) { j.y = 0; j.landed = true; j.sv = -j.vy * 0.25; g.audio.play('land', { pos: j.mesh.position, vol: 0.8, pitch: 0.8 }); g.vfx.puff(j.x, 0.05, j.z, { count: 10, color: 0xd9c49a, size: 0.25, speed: 1.6, flat: true }); g.camera.shake(0.15); }
        continue;
      }
      if (j.age > 30) { this._remove(j); g.vfx.puff(j.x, 0.4, j.z, { count: 8, color: 0xc8643a, size: 0.2, speed: 1 }); continue; }
      const opener = g.fighters.find((f) => f.alive && f.state !== 'dead' && !f.enemy && Math.hypot(f.center().x - j.x, f.center().z - j.z) < KILN.touch);
      if (opener) this._open(j, opener);
    }
  }
  _open(j, f) {
    const g = this.g, kind = pickGift(g.rng), G = KILN_GIFTS.find((x) => x[0] === kind);
    this._remove(j); this.opened++;
    const p = new THREE.Vector3(j.x, 0.5, j.z);
    g.vfx.chunks(p.x, p.y, p.z, 0xc8643a, 16); g.vfx.burst(p.x, p.y + 0.3, p.z, G[3]);
    g.audio.play('crate_break', { pos: p, pitch: 0.9 }); g.camera.shake(0.3);
    g.log?.('kiln_open', { who: f.name, gift: kind });
    if (kind === 'trap') {
      const b = g.items.spawnBomb?.(null, 'normal', { pos: [p.x, 0.6, p.z], vel: [0, 0, 0] });
      if (b) g.items.explode(b);
      g.ui?.toast?.(f, G[2], 'dmg');
      return;
    }
    g.audio.play('powerup_pickup', { pos: p });
    const hit = applyGift(kind, f, g.fighters.filter((o) => !o.enemy), g.time || 0);
    g.ui?.toast?.(f, G[2], 'score');
    for (const o of hit) if (o !== f) { const c = o.center(); g.vfx.burst(c.x, c.y, c.z, G[3]); }
  }
  /** the jar the bots should walk to (near and on solid ground), or null */
  nearest(x, z, r = 6) { let b = null, bd = r; for (const j of this.jars) if (j.landed) { const d = Math.hypot(j.x - x, j.z - z); if (d < bd) { bd = d; b = j; } } return b; }
  update(t) {   // render: wobble, bob the "?" and glow
    for (const j of this.jars) {
      j.sv += (-j.squash * 160 - j.sv * 8) * (1 / 60); j.squash += j.sv * (1 / 60);
      j.mesh.position.set(j.x, j.y, j.z);
      j.mesh.scale.set(1 + j.squash * 0.5, 1 - j.squash, 1 + j.squash * 0.5);
      j.mesh.rotation.z = Math.sin(t * 5 + j.x) * 0.05; j.mesh.rotation.y = t * 0.6;
      const q = j.mesh.userData.q; if (q) { q.position.y = 1.4 + Math.sin(t * 3) * 0.08; q.rotation.y = -j.mesh.rotation.y + Math.sin(t * 2) * 0.4; q.scale.setScalar(1 + 0.08 * Math.sin(t * 6)); }
    }
  }
  _remove(j) { this.root.remove(j.mesh); this.jars = this.jars.filter((x) => x !== j); }
  clear() { for (const j of [...this.jars]) this._remove(j); this.t = KILN.first; }
  dispose() { this.clear(); this.g.scene.remove(this.root); }
}
