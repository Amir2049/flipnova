// RAISE YOUR BEAST on the screen: eggs that hatch, little ones that beg with their mouths open, and then the same animals on
// the island with their owners on their heads. One BeastMesh each, in a frame of its own that is made smaller. Only reads raise.js.
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { BeastMesh, POSE, pose0 } from '../render/beast.js';
import { Pile, ball } from '../render/shapes.js';
import { RAISE, girth } from './raise.js';
import { NAMES } from './tricks.js';

const _v = new THREE.Vector3(), wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }, up = (s) => String(s).toUpperCase(), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
/** the drawn head is so wide at scale 1 */
const WIDE = 1.78;

export class RaiseFx {
  constructor(fx) {
    this.fx = fx; this.g = fx.g; this.R = fx.R; this.t = 0; this.said = {}; this.pets = new Map(); this.flown = []; const R = this.R;
    for (const f of R.fighters) {
      const N = R.nests.get(f), kind = R.kindOf.get(f), beast = new BeastMesh('plum', null, kind), G = new THREE.Group(); G.add(beast.root); fx.root.add(G); const c = f.color.getHex();
      const E = new Pile(); E.add(ball(0.52, 24, 18), 0xfff6e2, { scale: [1, 1.28, 1] }); for (let i = 0; i < 11; i++) { const a = i * 2.4, y = -0.75 + 1.5 * (i + 0.5) / 11, r = Math.sqrt(1 - y * y * 0.95); E.add(ball(0.085 + 0.045 * (i % 3), 12, 8), c, { at: [Math.sin(a) * r * 0.5, y * 0.64, Math.cos(a) * r * 0.5], scale: [1, 1, 1] }); } const egg = E.mesh({ shadow: true }); egg.castShadow = true; fx.root.add(egg);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56), flat(c, 0.85)), pad = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), flat(c, 0.16)); for (const m of [ring, pad]) { m.rotation.x = -Math.PI / 2; m.position.set(N.x, 0.07, N.z); m.scale.setScalar(RAISE.near); m.renderOrder = 2; fx.root.add(m); }
      const you = new THREE.Mesh(GEO.cone(0.34, 0.6, 4), new THREE.MeshBasicMaterial({ color: c })); you.rotation.x = Math.PI; you.visible = false; fx.root.add(you);
      this.pets.set(f, { f, N, beast, G, egg, ring, pad, you, P: beast.P, T: pose0(), s: 0.01, pop: 0, bite: 0, eat: 0, ouch: 0, tail: [], out: false, blink: 1 + Math.random() * 3, x: N.ox, z: N.oz, yaw: Math.atan2(-N.ox, -N.oz), y: 0 });
    }
  }
  say(p, key, text, sub, f = null, every = 0) { const g = this.g; if (g.attract || (every && g.time - (this.said[key] ?? -99) < every)) return; this.said[key] = g.time; g.ui?.hype?.({ p, key, text, sub }, f); }
  mine(f) { const N = this.g.net; return !!f && !f.isBot && !f.enemy && (!N?.on || f.slot === N.me); }
  giantSub() { return ''; }
  points() { const L = [], R = this.R; for (const p of this.pets.values()) { if (R.phase === 'raise') { if (this.mine(p.f) || !R.fighters.some((f) => this.mine(f)) || R.t < 4) L.push(new THREE.Vector3(p.N.ox * 1.1, p.N.oz < 0 ? 1.6 : 0.2, p.N.oz * 1.1)); } else if (p.f.alive) { const c = p.f.center(_v), r = girth(R.n(p.f)); L.push(new THREE.Vector3(c.x, c.y + 1.6 + r, c.z), new THREE.Vector3(c.x + r, 0, c.z + r), new THREE.Vector3(c.x - r, 0, c.z + r)); } } return L; }

  event(e) {
    const g = this.g, A = g.audio, V = g.vfx, ui = g.attract ? null : g.ui, R = this.R, f = e.f, p = this.pets.get(f), me = (x) => this.mine(x), at = p && { x: p.x, y: 0.8, z: p.z };
    switch (e.type) {
      case 'fed': {
        this.flown.push({ t: 0, x: e.x, y: e.y, z: e.z, p, c: (e.from >= 0 && R.fighters.find((x) => x.slot === e.from)?.color.getHex()) || 0xe8b98a }); if (e.n < RAISE.hatch) p.crack = e.n; if (e.n === RAISE.hatch) { p.hatch = 0.25; if (me(f)) this.say(8, 'hatch', `IT IS A ${NAMES[R.kindOf.get(f)]}!`, 'bring it more clay', f, 20); } if (me(f)) g.rumble?.(f, 0.2, 40); return true; }
      case 'raid': { p.ouch = 0.6; const c = f.color.getHex(); A.play('punch_hit_heavy', { pos: at, vol: 0.9 }); A.play('gulp', { pos: at, vol: 0.9, pitch: 1.5 }); V.chunks(p.x, 0.9, p.z, c, 6); g.camera.shake(0.15); if (me(f)) { this.say(9, 'raid', 'THEY ARE HITTING YOUR BEAST!', `${e.by.name} knocks clay out of it`, e.by, 8); g.rumble?.(f, 0.7, 180); } else if (me(e.by)) ui?.toastAt?.({ x: p.x, y: 1.9, z: p.z }, `-${e.n}`, 'yum'); if (e.mad) { A.play('windmill_creak', { pos: at, vol: 1, pitch: 0.5 }); ui?.toastAt?.({ x: p.x, y: 2.2, z: p.z }, 'GRRR!', 'dmg'); } return true; }
      case 'growl': p.ouch = 0.2; A.play('stamp', { pos: at, vol: 0.6, pitch: 0.8 }); return true;
      case 'mountup': A.play('bell', { vol: 1, pitch: 0.8 }); ui?.banner('JUMP ON!', '#ffd34a', 'PUNCH bites · JUMP slams · the biggest wins', 1.9); return true;
      case 'mounted': case 'remount': p.pop = 1; p.out = true; p.tail.length = 0; A.play('pop', { pos: f.center(_v), vol: 0.9, pitch: 0.6 }); f.anim?.faces?.push?.('laugh', 1.2, 8); { const c = f.center(_v); V.puff(c.x, 0.2, c.z, { count: 10, color: f.color.getHex(), size: 0.3, speed: 3, flat: true }); } return true;
      case 'charge': ui?.banner('BITE!', '#ff5a3a', '', 0.8); A.play('crowd_cheer', { vol: 0.6 }); return true;
      case 'snap': p.bite = 0.42; A.play('throw', { pos: f.center(_v), vol: 0.7, pitch: 0.75 }); f.anim?.faces?.push?.('roar', 0.5, 8); return true;
      case 'snapmiss': A.play('stamp', { pos: f.center(_v), vol: 0.6, pitch: 1.4 }); return true;
      case 'chomp': { const w = e.who, q = this.pets.get(w), c = w.center(_v), T = { x: c.x, y: c.y + 0.6, z: c.z }; q.ouch = 0.7; p.eat = 0.5; A.play('crate_break', { pos: T, vol: 0.9, pitch: 0.75 }); A.play('splat', { pos: T, vol: 0.7 }); V.chunks(T.x, T.y, T.z, w.color.getHex(), 6 + e.n * 2); g.camera.shake(0.25 + 0.05 * e.n); g.hitStop?.(e.tail ? 0.09 : 0.05); w.anim?.faces?.push?.('ouch', 0.8, 9); if (me(f) || me(w)) { ui?.toastAt?.({ x: T.x, y: 2.6, z: T.z }, e.tail ? `ON THE TAIL! -${e.n}` : `-${e.n}`, e.tail ? 'yum big' : 'yum'); g.rumble?.(me(f) ? f : w, me(f) ? 0.6 : 1, 180); } return true; }
      case 'swallow': { const w = e.who, c = w.center(_v); p.eat = 0.9; A.play('gulp', { pos: c, vol: 1, pitch: 0.5 }); g.camera.shake(0.5); g.hitStop?.(0.1); this.say(10, 'swallow', 'SWALLOWED WHOLE!', `${f.name} ate ${w.name}'s beast`, f); V.puff(c.x, c.y, c.z, { count: 14, color: w.color.getHex(), size: 0.3, speed: 3.4 }); return true; }
      case 'slam': { const c = f.center(_v); A.play('land_heavy', { pos: c, vol: 1, pitch: 0.7 }); g.camera.shake(0.4); p.pop = 0.6; V.puff(c.x, 0.15, c.z, { count: 12, size: 0.32, speed: 4, flat: true }); return true; }
      case 'well': return true;
    }
    return false;
  }

  update(dt) {
    if (dt <= 0) return; const g = this.g, R = this.R, st = g.match?.state, on = st === 'fight', over = st === 'roundEnd' || st === 'results'; this.t += dt; const t = this.t, riding = R.phase !== 'raise';
    if (on && R.top !== this.top) { if (this.top && R.phase === 'fight') this.say(6, 'lead', `${up(R.top.name)} HAS THE BIGGEST ONE`, `${R.mass(R.top)} lumps`, R.top, 5); this.top = R.top; }
    for (const p of this.pets.values()) {
      const { f, N, P, T, beast } = p, fed = R.fed.get(f), m = R.mass(f); beast.t = t + f.slot * 1.7; for (const k of ['pop', 'bite', 'eat', 'ouch']) p[k] = Math.max(0, p[k] - dt * (k === 'pop' ? 3 : 1)); if (p.hatch > 0 && (p.hatch -= dt) <= 0) this._hatch(p);
      const c = f.center(_v), cx = c.x, cy = c.y, cz = c.z, ride = riding && p.out && f.alive, egg = !p.born && !riding; let size = girth(m) / WIDE * (ride ? 1 : 0.82) * (egg ? 0 : 1); if (riding && !p.out) size *= Math.max(0, 1 - R.t * 0.8); if (riding && p.out && !f.alive) size = 0; p.s = damp(p.s, size, 8, dt);
      const s = p.s * (1 + 0.3 * p.pop * Math.sin(p.pop * 9)); p.G.scale.setScalar(Math.max(0.001, s)); p.G.visible = s > 0.02;
      p.egg.visible = egg; if (egg) { const near = N.near ? 1 : 0.25; p.egg.position.set(N.ox * 0.93, 0.6 + 0.05 * Math.abs(Math.sin(t * 5)) * near, N.oz * 0.93); const w = near * (1 + 0.8 * (p.crack || 0)); p.egg.rotation.set(0.16 * w * Math.sin(t * 9 + f.slot), t * 0.2, 0.2 * w * Math.sin(t * 7 + f.slot * 2)); p.egg.scale.setScalar(1 + 0.12 * (p.crack || 0) + 0.25 * p.pop * Math.sin(p.pop * 9)); }
      Object.assign(T, { x: 0, y: 1.05, z: 0, yaw: 0, pitch: 0.03 * Math.sin(t * 2), roll: 0, open: 0.05, ex: 0, ey: 0, lid: 0.12, cross: 0, puff: 0, tongue: 0, legs: 0, bx: 0, by: -6, bz: -2.4, arch: 0 });
      if (ride) {      // he runs under his owner
        const v = f.body.linvel(), sp = Math.min(1, Math.hypot(v.x, v.z) / 5); p.x = cx; p.z = cz; p.y = Math.max(0, cy - 0.66); p.yaw += wrap(f.yaw - p.yaw) * (1 - Math.exp(-dt * 16)); T.y = 0.95 + 0.22 * Math.abs(Math.sin(t * 9 + f.slot)) * sp; T.pitch = -0.08 + 0.1 * Math.sin(t * 18) * sp; T.roll = 0.07 * Math.sin(t * 9 + f.slot) * sp;
        const H = p.tail, L = H.at(-1); if (!L || Math.hypot(L[0] - cx, L[1] - cz) > 0.12) H.push([cx, cz]); if (H.length > 22) H.shift(); const q = H[0] || [cx, cz], len = 2.6; let bx = q[0] - cx, bz = q[1] - cz, d = Math.hypot(bx, bz); if (d < 0.25) { bx = -Math.sin(p.yaw); bz = -Math.cos(p.yaw); d = 1; } bx = bx / d * len; bz = bz / d * len; const S = Math.sin(-p.yaw), C = Math.cos(-p.yaw); T.bx = bx * C + bz * S; T.bz = Math.min(-1.2, -bx * S + bz * C); T.by = 0.62 + 0.15 * Math.sin(t * 8); T.arch = 0.52;      // the tail goes where he has been
        if (p.bite > 0) { const u = 1 - p.bite / 0.42, open = u < 0.5 ? u * 2 : Math.max(0, 1 - (u - 0.5) * 8); T.open = open; T.pitch = -0.3 * open; T.z = 0.7 * u; T.tongue = open; T.lid = 0; } else if (p.eat > 0) { T.open = 0.1 + 0.2 * Math.abs(Math.sin(t * 15)); T.puff = 0.6; T.lid = 0.5; }
      } else {      // at his nest: he looks for his owner, and begs when he comes with clay
        p.x = N.ox; p.z = N.oz; p.y = 0; p.yaw = Math.atan2(-N.ox, -N.oz); const rel = f.alive ? Math.max(-1, Math.min(1, wrap(Math.atan2(cx - N.ox, cz - N.oz) - p.yaw))) : 0, full = R.clay.get(f).base > RAISE.keep; T.yaw = rel * 0.5; T.ex = rel * 0.9; T.y = 0.75 + 0.1 * Math.sin(t * 2.4 + f.slot);
        if (N.near && full) { T.open = 0.85; T.tongue = 1; T.pitch = -0.25; T.y += 0.25; } else if (N.near) { T.open = 0.2; T.y += 0.15 * Math.abs(Math.sin(t * 6)); } else if (full && f.alive) { T.y += 0.2 * Math.abs(Math.sin(t * 5)); T.open = 0.3; } else if (fed > 14) T.lid = 0.45; if (p.eat > 0) { T.open = 0.1 + 0.25 * Math.abs(Math.sin(t * 16)); T.puff = 0.5; } if (N.mad > 0) { T.open = 0.4 + 0.2 * Math.sin(t * 20); T.lid = 0.5; T.roll = 0.1 * Math.sin(t * 25); T.puff = 0.5; }
      }
      if (p.ouch > 0) { T.cross = 1; T.open = 0.7; T.roll = 0.35 * Math.sin(t * 26) * p.ouch; T.lid = 0; } if (over) { T.open = R.top === f ? 0.8 : 0.1; T.lid = R.top === f ? 0 : 0.6; } if ((p.blink -= dt) < 0) { T.lid = 1; if (p.blink < -0.1) p.blink = 1.4 + Math.random() * 3; }
      const snap = p.fresh === undefined || p.wasRide !== ride; p.fresh = 1; p.wasRide = ride; for (const k of POSE) if (k !== 'kick' && k !== 'lump') P[k] = snap ? T[k] : damp(P[k], T[k], k === 'open' ? 30 : k[0] === 'b' ? 12 : 18, dt); if (P.lump >= 0 && (P.lump += dt * 2.2) > 1.1) P.lump = -1; p.G.position.set(p.x, p.y, p.z); p.G.rotation.y = p.yaw; beast.set(P);
      if (ride) { f.model.position.y = p.y + (P.y + 1.18) * s - 0.16; f.model.position.x += Math.sin(p.yaw) * (P.z - 0.35) * s; f.model.position.z += Math.cos(p.yaw) * (P.z - 0.35) * s; }
      const hush = riding ? 0 : 1, hot = N.near && R.clay.get(f).base > RAISE.keep; p.ring.visible = p.pad.visible = !riding && !over; p.ring.material.opacity = (hot ? 1 : 0.7) * hush; p.pad.material.opacity = hot ? 0.34 + 0.12 * Math.sin(t * 18) : 0.14; p.ring.scale.setScalar(RAISE.near * (hot ? 1 + 0.04 * Math.sin(t * 18) : 1));
      const show = this.mine(f) && !g.attract && !riding && on && (R.t < 9 || R.clay.get(f).base >= 12); p.you.visible = show; if (show) { p.you.position.set(N.ox * 0.95, 2 + 3 * p.s + 0.15 * Math.sin(t * 6), N.oz * 0.95); p.you.rotation.y = t * 3; }
    }
    for (let i = this.flown.length - 1; i >= 0; i--) { const F = this.flown[i], p = F.p; if (!F.m) { F.m = new Pile().add(ball(0.17, 12, 9), F.c).mesh(); this.fx.root.add(F.m); } F.t += dt * 3; const u = Math.min(1, F.t), tx = p.N.ox * 0.95, tz = p.N.oz * 0.95; F.m.position.set(F.x + (tx - F.x) * u, F.y + 1.3 * Math.sin(u * Math.PI) + (0.7 - F.y) * u, F.z + (tz - F.z) * u); if (F.t < 1) continue; F.m.removeFromParent(); F.m.geometry.dispose(); F.m.material.dispose(); this.flown.splice(i, 1); p.eat = 0.35; p.pop = 1; p.P.lump = 0; g.audio.play('gulp', { pos: { x: tx, y: 0.7, z: tz }, vol: 0.7, pitch: Math.max(0.6, 1.35 - 0.03 * R.fed.get(p.f)) }); }
  }
  _hatch(p) { p.born = true; p.pop = 1; const x = p.N.ox * 0.93, z = p.N.oz * 0.93, V = this.g.vfx; V.chunks(x, 0.7, z, 0xfff6e2, 14); V.puff(x, 0.6, z, { count: 10, color: p.f.color.getHex(), size: 0.25, speed: 3 }); this.g.audio.play('crate_break', { pos: { x, y: 0.7, z }, vol: 0.9, pitch: 1.6 }); }

  // ------------------------------------------------------------------ for the replay (replay.js)
  snap() { return [...this.pets.values()].map((p) => [p.G.position.x, p.G.position.y, p.G.position.z, p.G.rotation.y, p.G.visible ? p.G.scale.x : 0, ...POSE.map((k) => p.P[k])]); }
  show(a, b, u) { let i = 0; for (const p of this.pets.values()) { const A = a[i], B = b[i++] || A, far = Math.abs(A[0] - B[0]) + Math.abs(A[2] - B[2]) > 3, m = (j) => A[j] + (B[j] - A[j]) * (far ? 0 : u), Q = (p.Q ||= pose0()); p.G.position.set(m(0), m(1), m(2)); p.G.rotation.y = A[3] + wrap(B[3] - A[3]) * u; const s = m(4); p.G.visible = s > 0.02; p.G.scale.setScalar(Math.max(0.001, s)); POSE.forEach((k, j) => { Q[k] = m(5 + j); }); p.beast.set(Q); } return null; }
  back() { for (const p of this.pets.values()) { p.G.position.set(p.x, p.y, p.z); p.G.rotation.y = p.yaw; p.G.scale.setScalar(Math.max(0.001, p.s)); p.G.visible = p.s > 0.02; p.beast.set(p.P); } }
  dispose() { for (const p of this.pets.values()) { p.beast.dispose(); p.G.removeFromParent(); for (const m of [p.egg, p.ring, p.pad, p.you]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } } for (const F of this.flown) if (F.m) { F.m.removeFromParent(); F.m.geometry.dispose(); F.m.material.dispose(); } }
}
