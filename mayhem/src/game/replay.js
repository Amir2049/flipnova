// REPLAY: the blow that won the round, once more, slowly and close up. Not a video: the last six seconds of every
// bone, loose thing and clay particle are kept (30 times a second), then played back on the real models with a camera
// at eye level. Any button skips it. The simulation stands still meanwhile, so it cannot change a round.
import * as THREE from 'three';

export const REPLAY = { fps: 30, keep: 6, before: 0.9, after: 0.8, wait: 1.15 };
/** playback speed around the hit (d = seconds from it): normal, very slow through the blow, half speed after */
export const speedAt = (d) => (d < -0.4 ? 0.8 : d < 0.22 ? 0.34 : 0.6);

/** where to stand: square to the blow if it can be, on the side the game is seen from, with no tree or rock in the way (render-free) */
const FAT = { pine: 1.55, rock: 0.95, post: 0.3 };
export function clearSide(g, look, sq, others = [], dist = 4.7) {
  const B = (g.arena.layout.static || []).map((e) => [e.pos[0], e.pos[2], (FAT[e.type] ?? 0.8) * (e.scale || 1)]).concat(others);
  const seen = (a) => { let m = 1; const x = Math.sin(a), z = Math.cos(a); for (const [bx, bz, r] of B) { const px = bx - look.x, pz = bz - look.z, t = Math.min(dist + 0.6, Math.max(0.5, px * x + pz * z)), q = Math.hypot(px - x * t, pz - z * t) / r; m = Math.min(m, q); } return m; };
  let best = 0, bs = -1e9;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, s = 3.2 * Math.min(seen(a - 0.28), seen(a), seen(a + 0.22)) + 1.7 * Math.abs(Math.cos(a - sq)) + 0.55 * Math.cos(a); if (s > bs) { bs = s; best = a; } }
  return new THREE.Vector3(Math.sin(best), 0, Math.cos(best));
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
export class Replay {
  constructor(game) { this.g = game; this.max = REPLAY.fps * REPLAY.keep; this.playing = null; this.clear(); }
  clear() { if (this.playing) this.stop(); this.frames = []; this.acc = 0; this.fx = []; this.sfx = []; this.nodes = new Map(); }

  _nodes(f) { let n = this.nodes.get(f); if (!n) { n = []; f.model.traverse((o) => { if (o === f.model || o.isBone || o.isMesh || o.children.length) n.push(o); }); n.push(f.ring, f.blob); this.nodes.set(f, n); } return n; }
  _snap(f, out) { const N = this._nodes(f), a = out && out.length === N.length * 11 ? out : new Float32Array(N.length * 11); let k = 0; for (const o of N) { const p = o.position, q = o.quaternion, s = o.scale; a[k] = p.x; a[k + 1] = p.y; a[k + 2] = p.z; a[k + 3] = q.x; a[k + 4] = q.y; a[k + 5] = q.z; a[k + 6] = q.w; a[k + 7] = s.x; a[k + 8] = s.y; a[k + 9] = s.z; a[k + 10] = o.visible ? 1 : 0; k += 11; } return a; }
  _pose(f, a, b, u) {
    const N = this._nodes(f); let k = 0;
    for (const o of N) {
      const far = Math.abs(a[k] - b[k]) + Math.abs(a[k + 2] - b[k + 2]) > 2, w = far ? 0 : u;      // a respawn is a cut, not a slide
      o.position.set(a[k] + (b[k] - a[k]) * w, a[k + 1] + (b[k + 1] - a[k + 1]) * w, a[k + 2] + (b[k + 2] - a[k + 2]) * w);
      o.quaternion.copy(_q.set(a[k + 3], a[k + 4], a[k + 5], a[k + 6])).slerp(_q2.set(b[k + 3], b[k + 4], b[k + 5], b[k + 6]), w);
      o.scale.set(a[k + 7] + (b[k + 7] - a[k + 7]) * w, a[k + 8] + (b[k + 8] - a[k + 8]) * w, a[k + 9] + (b[k + 9] - a[k + 9]) * w); o.visible = a[k + 10] > 0; k += 11;
    }
  }
  /** loose things: items and whatever a signature has in the air */
  _things() { const g = this.g, L = g.items.list.map((i) => i.mesh); for (const s of g.sigs.shots) L.push(s.mesh, ...(s.links || [])); for (const w of g.sigs.waves) L.push(w.mesh); for (const h of g.sigs.haz) if (h.mesh) L.push(h.mesh); L.push(...g.sigs.bubbles.values(), ...g.sigs.mounds.values()); return L; }

  /** call once a drawn frame while a round is being fought */
  record(dt) {
    const g = this.g; this.acc += dt; if (this.acc < 1 / REPLAY.fps) return; this.acc %= 1 / REPLAY.fps;
    const old = this.frames.length >= this.max ? this.frames.shift() : null;
    this.frames.push({ t: g.time, beast: g.colo?.feast?.snap(old?.beast), who: g.fighters.map((f, i) => { const o = old?.who[i]; const c = f.alive ? f.center(new THREE.Vector3()) : null; return { f, a: this._snap(f, o?.f === f ? o.a : null), c }; }),
      things: this._things().map((m) => [m, m.position.clone(), m.quaternion.clone(), m.scale.clone(), m.visible]) });
    const t0 = this.frames[0].t; while (this.fx.length && this.fx[0][0] < t0) this.fx.shift(); while (this.sfx.length && this.sfx[0][0] < t0) this.sfx.shift();
  }
  /** is there a clip of that hit? */
  has(t) { return this.frames.length > 10 && this.frames[0].t <= t - 0.4 && this.frames[this.frames.length - 1].t >= t + 0.1; }

  start(victim, by, hitT, koT = hitT) {
    if (this.playing || !this.has(hitT)) return false;
    const g = this.g, F = this.frames, t0 = Math.max(F[0].t, hitT - REPLAY.before), t1 = Math.min(F[F.length - 1].t, Math.max(hitT + REPLAY.after, F[F.length - 1].beast ? Math.min(koT + 0.75, hitT + 2.6) : 0)), last = F[F.length - 1];
    const at = F.find((x) => x.t >= hitT) || last, cv = at.who.find((w) => w.f === victim)?.c || victim.lastPos, ca = at.who.find((w) => w.f === by)?.c || cv;
    // stand to the side of the blow, on the near side of the arena, and look straight at it
    const d = _a.set(cv.x - ca.x, 0, cv.z - ca.z); if (d.lengthSq() < 0.02) d.set(1, 0, 0); d.normalize(); const look = cv.clone().lerp(ca, 0.45), side = clearSide(g, look, Math.atan2(-d.z, d.x), at.who.filter((w) => w.c && w.f !== victim && w.f !== by).map((w) => [w.c.x, w.c.z, 0.7]));
    this.playing = { big: Math.max(1, victim?.anim?.sizeK || 1, by?.anim?.sizeK || 1) - 1, t: t0, t0, t1, hitT, victim, by, side, real: 0, i: 0, base: g.fighters.map((f) => [f, this._snap(f)]), look, hid: [], added: [], held: true, fxI: this.fx.findIndex((e) => e[0] >= t0), sI: this.sfx.findIndex((e) => e[0] >= t0), fov: g.stage.camera.fov, near: g.stage.camera.near };
    const things = new Set(this._things()); this.playing.live = [...things].map((m) => [m, m.position.clone(), m.quaternion.clone(), m.scale.clone(), m.visible]);
    for (const o of [g.ghosts.group, g.emotes.group, g.crown.group, g.ledges.group]) { this.playing.hid.push([o, o.visible]); o.visible = false; }
    g.vfx.clear(); g.ui?.replay?.(true, by, victim); g.log('replay', { who: by.name, on: victim.name });
    this._show(0); return true;
  }
  _show(dt) {
    const g = this.g, P = this.playing, F = this.frames; while (P.i < F.length - 2 && F[P.i + 1].t <= P.t) P.i++;
    const A = F[P.i], B = F[Math.min(P.i + 1, F.length - 1)], u = Math.min(1, Math.max(0, (P.t - A.t) / Math.max(1e-3, B.t - A.t)));
    A.who.forEach((w, i) => { if (g.fighters.includes(w.f)) this._pose(w.f, w.a, B.who[i]?.f === w.f ? B.who[i].a : w.a, u); });
    const beast = A.beast && g.colo?.feast?.show(A.beast, B.beast || A.beast, u);
    const now = new Set(); for (const [m, p, q, s, v] of A.things) { now.add(m); if (!m.parent) { g.scene.add(m); P.added.push(m); } m.position.copy(p); m.quaternion.copy(q); m.scale.copy(s); m.visible = v; }
    const next = new Map(B.things.map((x) => [x[0], x])); for (const [m, p] of A.things) { const n = next.get(m); if (n && p.distanceToSquared(n[1]) < 4) m.position.lerpVectors(p, n[1], u); }
    for (const m of [...P.added, ...P.live.map((x) => x[0])]) if (!now.has(m)) m.visible = false;
    while (P.fxI >= 0 && P.fxI < this.fx.length && this.fx[P.fxI][0] <= P.t) { const [, type, o] = this.fx[P.fxI++]; g.vfx.emit(type, o); }
    while (P.sI >= 0 && P.sI < this.sfx.length && this.sfx[P.sI][0] <= P.t) { const [, ev, o] = this.sfx[P.sI++]; g.audio.play(ev, { ...o, pitch: (o.pitch ?? 1) * 0.62, vol: (o.vol ?? 1) * 0.9 }); }
    g.vfx.update(dt);
    // the camera: eye level, slowly closing in; after the blow it turns with whoever is flying
    const v = A.who.find((w) => w.f === P.victim)?.c || (beast && _c.set(beast.x, beast.y + 0.4, beast.z)), T = P.look, a = A.who.find((w) => w.f === P.by)?.c || v;
    let far = P.far ?? 0; if (v) { const after = P.t > P.hitT; _b.copy(v).lerp(a, after ? 0.35 : 0.45); _b.y = Math.max(_b.y, -1); T.lerp(_b, 1 - Math.exp(-dt * 8)); far += (Math.min(3.5, Math.max(0, v.distanceTo(a) - 1.6) * 0.8) - far) * (1 - Math.exp(-dt * 6)); }   // both stay in the picture
    P.far = far;
    const cam = g.stage.camera, k = Math.min(1, P.real / 2.6), dist = (4.7 - 1.3 * k) * (1 + 0.75 * P.big) + far /* a giant needs room: crown to feet */, orbit = -0.28 + 0.5 * k, c = Math.cos(orbit), s = Math.sin(orbit), sx = P.side.x * c - P.side.z * s, sz = P.side.x * s + P.side.z * c;
    cam.position.set(T.x + sx * dist, Math.max(0.9, T.y + 0.75 - 0.25 * k + 0.5 * P.big), T.z + sz * dist); cam.up.set(0, 1, 0); cam.fov = 42; cam.updateProjectionMatrix(); cam.lookAt(T.x, T.y + 0.15 + 0.55 * P.big, T.z);
  }
  /** one real frame of playback; returns false when it is over */
  update(real) {
    const P = this.playing, g = this.g; if (!P) return false;
    P.real += real; const dt = real * speedAt(P.t - P.hitT); P.t += dt;
    let press = false; for (const [f, dev] of g.devices) { const i = g.input.read(dev || ''); if (i.punch || i.jump || i.start) press = true; }
    if (!press) P.held = false;
    if (P.t >= P.t1 || (press && !P.held && P.real > 0.3)) { this.stop(); return false; }
    this._show(dt); return true;
  }
  stop() {
    const P = this.playing, g = this.g; if (!P) return; this.playing = null;
    for (const m of P.added) m.removeFromParent();
    for (const [f, a] of P.base) if (g.fighters.includes(f)) this._pose(f, a, a, 0);
    for (const [m, p, q, s, v] of P.live) { m.position.copy(p); m.quaternion.copy(q); m.scale.copy(s); m.visible = v; }
    for (const [o, v] of P.hid) o.visible = v; g.colo?.feast?.back();
    g.vfx.clear(); g.stage.camera.fov = P.fov; g.stage.camera.updateProjectionMatrix(); g.ui?.replay?.(false);
  }
}
