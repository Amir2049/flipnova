// What the clay cards look and sound like (rules: cards.js). Whoever has a card WEARS it: moons, thorns, horns, a propeller,
// big hands, boots with a flame. So a glance at somebody says what he can do. Procedural clay, no files, looks only.
import { voiceOf } from './voice.js';
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { Pile, ball, cyl, cone } from '../render/shapes.js';
import { LITE } from '../render/lite.js';
import { headTop } from './hype.js';
import { CARDS } from './cards.js';

const _v = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), PI = Math.PI;
/** each is one mesh, made once. at = which bone it follows */
const WEAR = {
  spikes: { at: 'chest', make(P) { let n = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const a = (i + 0.5 * (j % 2)) * 2 * PI / 7, y = -0.16 + 0.17 * j, r = [0.29, 0.33, 0.27][j]; if (Math.cos(a) > 0.86 && j === 1) continue; P.add(cone(0.05, 0.2, 7), n++ % 2 ? 0xeaf4d0 : 0x5fbf4a, { at: [Math.sin(a) * r, y, Math.cos(a) * r * 0.82], rot: euler(a) }); } } },
  ram: { at: 'head', top: 0.55, make(P) { for (const s of [-1, 1]) P.add(GEO.torus(0.16, 0.055, 8, 14, 2.6), 0xf3e6c8, { at: [0.2 * s, 0.04, 0], rot: [0, s > 0 ? 0 : PI, -0.5] }).add(cone(0.055, 0.16, 8), 0x8a5a34, { at: [0.2 * s + s * -0.165, 0.09, 0], rot: [0, 0, 0.35 * s] }).add(cyl(0.075, 0.08, 0.07, 10), 0xb5562e, { at: [0.2 * s + 0.15 * s, -0.02, 0], rot: [0, 0, 0.2 * s] }); } },
  glide: { at: 'head', top: 1, make(P) { P.add(ball(0.2, 14, 8), 0xe8433a, { at: [0, 0.02, 0], scale: [1, 0.6, 1] }).add(cyl(0.215, 0.215, 0.045, 18), 0xffd23a, { at: [0, -0.02, 0] }).add(cyl(0.024, 0.024, 0.16, 8), 0xf4f0ea, { at: [0, 0.19, 0] }); } },
  proof: { at: 'chest', make(P) { P.add(GEO.torus(0.27, 0.075, 8, 20), 0xf08a2a, { at: [0, 0.17, 0], rot: [PI / 2, 0, 0] }).add(GEO.torus(0.3, 0.06, 8, 20), 0xe8e2d0, { at: [0, 0.02, 0], rot: [PI / 2, 0, 0] }).add(GEO.torus(0.29, 0.06, 8, 20), 0xe8e2d0, { at: [0, -0.12, 0], rot: [PI / 2, 0, 0] }); } },
  bombs: { at: 'hips', make(P) { for (const [x, z] of [[-0.24, 0.12], [0.24, 0.12], [0, -0.25]]) P.add(ball(0.095, 12, 8), 0x3c4058, { at: [x, 0.03, z] }).add(cyl(0.03, 0.03, 0.05, 8), 0xffd23a, { at: [x, 0.13, z] }); P.add(GEO.torus(0.26, 0.032, 6, 20), 0x8a4a2a, { at: [0, 0.05, 0], rot: [PI / 2, 0, 0], scale: [1, 0.9, 1] }); } },
  rocket: { at: 'foot', make(P) { P.add(cyl(0.085, 0.1, 0.15, 12), 0xe8433a, { at: [0, 0.05, -0.02] }).add(cyl(0.05, 0.065, 0.16, 10), 0x9aa0aa, { at: [0, 0.08, -0.14], rot: [0.35, 0, 0] }).add(cone(0.05, 0.09, 10), 0xffd23a, { at: [0, 0.2, -0.17], rot: [0.35, 0, 0] }); } },
  bounce: { at: 'hips', make(P) { P.add(ball(0.27, 16, 10), 0xff9a3a, { at: [0, -0.03, 0], scale: [1, 0.55, 0.9] }).add(GEO.torus(0.27, 0.035, 6, 20), 0xffe0a8, { at: [0, 0.06, 0], rot: [PI / 2, 0, 0], scale: [1, 0.9, 1] }); } },
};
function euler(a) { const e = new THREE.Euler().setFromQuaternion(_q.setFromUnitVectors(_up, _v.set(Math.sin(a), 0.12, Math.cos(a)).normalize())); return [e.x, e.y, e.z]; }
const MOON = { cold: 0x9fe0ff, hot: 0xff7a22, boom: 0xe8433a, base: 0xb58aff };

export class CardsFx {
  constructor(g) { this.g = g; this.group = new THREE.Group(); g.scene.add(this.group); this.proto = {}; this.on3d = new Map(); this.t = 0; this.said = {}; g.onCard = (...a) => this.hear(...a); }
  _proto(k) {
    if (!this.proto[k]) { const P = new Pile(); if (k === 'moon') P.add(ball(0.17, 14, 10), 0xffffff).add(ball(0.055, 8, 6), 0xb8b8c8, { at: [0.1, 0.08, 0.1] }).add(ball(0.045, 8, 6), 0xb8b8c8, { at: [-0.12, -0.04, 0.09] }); else if (k === 'blade') for (const s of [0, 1]) P.add(GEO.capsule(0.055, 0.34, 4, 10), s ? 0x4ad0ff : 0xffd23a, { at: [s ? 0.2 : -0.2, 0, 0], rot: [0.35 * (s ? 1 : -1), 0, PI / 2], scale: [1, 1, 0.3] }); else if (k === 'fist') P.add(GEO.torus(0.1, 0.035, 6, 14), 0xffffff); else if (k === 'stone') P.add(cyl(0.44, 0.52, 0.16, 18), 0x9aa0aa).add(cyl(0.38, 0.42, 0.1, 18), 0xb4bac4, { at: [0, 0.1, 0] }); else WEAR[k].make(P);
      const m = P.mesh({ scale: 3 }); m.castShadow = !LITE.on; this.proto[k] = m; }
    return this.proto[k];
  }
  /** everything once, for warm-up and pictures */
  _mesh(k, color) { const m = this._proto(k).clone(); if (color !== undefined) { const key = k + color; m.material = (this.mats ||= {})[key] ||= (() => { const c = this._proto(k).material.clone(); c.color.set(color); c.onBeforeCompile = this._proto(k).material.onBeforeCompile; c.customProgramCacheKey = this._proto(k).material.customProgramCacheKey; return c; })(); } this.group.add(m); return m; }
  clear() { for (const L of this.on3d.values()) for (const o of L.all) this.group.remove(o); this.on3d.clear(); for (const f of this.g.fighters) if (f.anim) f.anim.handK = 1; }
  _dress(f) {
    const C = f.C || {}, key = Object.keys(C).map((k) => k + C[k]).join() + f.id; let L = this.on3d.get(f); if (L?.key === key) return L; if (L) for (const o of L.all) this.group.remove(o);
    L = { key, all: [], wear: [], moons: [], t: this.t }; const put = (k, c) => { const m = this._mesh(k, c); L.all.push(m); return m; };
    for (const k in WEAR) if (C[k]) { if (k === 'rocket') { L.wear.push({ m: put(k), at: 'footL' }, { m: put(k), at: 'footR' }); continue; } L.wear.push({ m: put(k), at: WEAR[k].at, top: WEAR[k].top }); }
    if (C.glide) L.blade = put('blade'); if (C.statue) L.stone = put('stone');
    const tint = C.cold ? MOON.cold : C.hot ? MOON.hot : C.boom ? MOON.boom : null; if (C.moons) for (let i = 0; i <= C.moons; i++) L.moons.push(put('moon', tint ?? MOON.base));
    if (tint !== null) for (const S of ['L', 'R']) L.wear.push({ m: put('fist', tint), at: 'hand' + S, spin: 1 }); L.tint = tint; this.on3d.set(f, L); return L;
  }
  update(dt) {
    const g = this.g; this.t += dt; const on = g.cards.on || g.replay?.playing; for (const [f, L] of this.on3d) if (!g.fighters.includes(f)) { for (const o of L.all) this.group.remove(o); this.on3d.delete(f); }
    for (const f of g.fighters) {
      if (!f.model || f.enemy) continue; const L = on ? this._dress(f) : this.on3d.get(f); if (!L) continue; const vis = on && f.model.visible && f.state !== 'dead' && f.state !== 'out', k = f._sz || 1, B = f.anim.bones, C = f.C || {};
      f.anim.handK = on && C.bigfists ? 1 + 0.34 * C.bigfists : 1; const pop = Math.min(1, (this.t - L.t) * 4), sc = k * (pop < 1 ? pop * (1.6 - 0.6 * pop) : 1);
      for (const w of L.wear) { w.m.visible = vis && !(w.at === 'head' && f.headless); if (!w.m.visible) continue; const b = B[w.at]; if (!b) { w.m.visible = false; continue; } b.getWorldPosition(w.m.position); b.getWorldQuaternion(_q); this._rest(f, w, b); w.m.quaternion.copy(_q).multiply(w.q); if (w.top) { _o.set(0, headTop(f) * k * w.top, 0).applyQuaternion(w.m.quaternion); w.m.position.add(_o); } if (w.spin) w.m.rotateZ(this.t * 6); w.m.scale.setScalar(sc * (w.at === 'chest' || w.at === 'hips' ? 1.02 + 0.05 * ((f.def.mass || 1) - 1) : 1)); }
      if (L.blade) { const h = L.wear.find((w) => w.at === 'head' && w.top === 1); L.blade.visible = !!h?.m.visible; if (L.blade.visible) { L.blade.position.copy(h.m.position); L.blade.quaternion.copy(h.m.quaternion); L.blade.translateY(0.27 * k); L.blade.rotateY(this.t * (f.K?.glide ? 34 : 5)); L.blade.scale.setScalar(sc * (f.K?.glide ? 1.35 : 1)); if (f.K?.glide && dt > 0 && g.vfx.rng.next() < dt * 16) g.vfx.emit('blob', { x: f.model.position.x, y: f.model.position.y, z: f.model.position.z, vy: -1.6, size: 0.12, life: 0.35, drag: 2, color: 0xffffff }); } }
      L.moons.forEach((m, i) => { m.visible = vis; if (!vis) return; const p = g.cards.moonAt(f, i, L.moons.length); m.position.set(p.x, p.y + 0.07 * Math.sin(this.t * 3 + i * 2), p.z); m.rotation.set(this.t * 2 + i, this.t * 3, 0); m.scale.setScalar(sc); });
      if (L.stone) { L.stone.visible = vis && !!f.K?.stone; if (L.stone.visible) { L.stone.position.set(f.model.position.x, f.model.position.y + 0.02, f.model.position.z); L.stone.scale.setScalar(k); } }
      if (vis && dt > 0 && L.tint && (C.hot || C.cold) && f.state === 'normal' && g.vfx.rng.next() < dt * (LITE.on ? 4 : 9)) { f.handPos(g.vfx.rng.next() < 0.5 ? 'L' : 'R', _v); if (C.hot) g.vfx.emit('fire', { x: _v.x, y: _v.y, z: _v.z, vy: 1.3, size: 0.1, life: 0.3, drag: 1, color: 0xff9a2e }); else g.vfx.emit('blob', { x: _v.x, y: _v.y, z: _v.z, vy: -0.5, size: 0.08, life: 0.5, drag: 2, color: 0xd8f4ff }); }
    }
  }
  /** how a bone lies in the resting body: what follows it is written for a body standing upright and looking along +Z */
  _rest(f, w, b) { if (w.q) return; const r = f.anim.rest[w.at]; w.q = r?.B ? r.B.clone() : new THREE.Quaternion(); }

  // ------------------------------------------------------------------ heard and thrown about
  _say(f, key, p, text, sub = '', every = 14) { const g = this.g; if (g.attract || g.time - (this.said[key] ?? -99) < every && g.time >= (this.said[key] ?? 0)) return; this.said[key] = g.time; g.ui?.hype?.({ p, key, text, sub }, f); }
  hear(ev, f, x = {}) {
    const g = this.g, A = g.audio, V = g.vfx, c = f.center(new THREE.Vector3()), p = x.at || c, me = !f.isBot;
    if (ev === 'take') { if (x.how === 'pick') { if (x.recipes?.length) g.later(0.7, () => this._recipe(f, x.recipes[0])); return; } A.play('powerup_pickup', { pos: c, vol: 1, pitch: 0.8 }); V.burst(c.x, c.y + 0.4, c.z, new THREE.Color(CARDS[x.k].color).getHex()); f.anim.squashV += 3; f.anim.faces.push('laugh', 1, 5); this._say(f, 'gift', 6, CARDS[x.k].icon + ' ' + CARDS[x.k].name + '!', CARDS[x.k].line, 0); if (x.recipes?.length) g.later(2.2, () => this._recipe(f, x.recipes[0])); }
    else if (ev === 'double') { A.play('jump', { pos: c, vol: 0.8, pitch: 1.35 }); V.puff(c.x, c.y - 0.7, c.z, { count: 7, color: 0xffffff, size: 0.24, speed: 2.2, flat: true }); f.anim.squashV += 2; }
    else if (ev === 'stone') { A.play('land_heavy', { pos: c, vol: 0.6, pitch: 1.3 }); V.puff(c.x, c.y - 0.7, c.z, { count: 8, color: 0x9aa0aa, size: 0.22, speed: 1.8, flat: true }); f.anim.faces.push('focus', 1.2, 3); }
    else if (ev === 'unstone') { A.play('crate_hit', { pos: c, vol: 0.4, pitch: 0.8 }); V.chunks(c.x, c.y - 0.6, c.z, 0x9aa0aa, 4); }
    else if (ev === 'bounce') { A.play('bounce_pad', { pos: c, vol: 1, pitch: 0.75 }); g.sigs.wave(c.x, c.y - 0.3, c.z, 0, 6.283, 1.6, 0xff9a3a); V.puff(c.x, c.y - 0.4, c.z, { count: 14, color: 0xffffff, size: 0.34, speed: 3.2 }); f.anim.squashV += 6; f.anim.faces.push('laugh', 1.2, 6); g.camera.shake(0.2); this._say(f, 'rubber', 6, 'BOING! NOT YET!', 'rubber pants', 6); }
    else if (ev === 'ram') { const q = x.on.center(new THREE.Vector3()); A.play('body_impact', { pos: c, vol: 1, pitch: 0.75 }); A.play('punch_hit_heavy', { pos: c, vol: 0.8 }); V.impact((c.x + q.x) / 2, q.y, (c.z + q.z) / 2, 220, { x: q.x - c.x, z: q.z - c.z }, x.on.clayColor('body')); x.on.hitFlash = 1; g.hitStop(0.08); g.camera.shake(0.32); g.rumble(f, 0.6, 90); g.rumble(x.on, 0.9, 140); if (me) g.ui?.toast?.(f, 'RAM!', 'combo'); }
    else if (ev === 'moon') { A.play('punch_hit', { pos: p, vol: 0.6, pitch: 1.5 }); V.impact(p.x, p.y, p.z, 40, null, null); x.on.hitFlash = 0.8; }
    else if (ev === 'wind') { A.play('heal', { pos: c, vol: 0.9 }); A.play('effort_grunt', { who: voiceOf(f), pos: c, vol: 0.9 }); g.sigs.wave(c.x, c.y - 0.7, c.z, 0, 6.283, 2.7, 0x7dff8a); V.burst(c.x, c.y, c.z, 0x4ad15a); f.anim.squashV += 4; f.anim.faces.push('roar', 1, 6); g.camera.shake(0.25); this._say(f, 'wind', 6, 'SECOND WIND!', '', 5); }
    else if (ev === 'cold') { const q = x.on.center(new THREE.Vector3()); V.puff(q.x, q.y, q.z, { count: 8, color: 0xcdeeff, size: 0.2, speed: 2.2 }); A.play('gem', { pos: q, vol: 0.6, pitch: 0.7 }); }
    else if (ev === 'hot') { const q = x.on.center(new THREE.Vector3()); for (let i = 0; i < 8; i++) V.emit('fire', { x: q.x, y: q.y, z: q.z, vx: V.rng.range(-2, 2), vy: V.rng.range(1, 3.5), vz: V.rng.range(-2, 2), size: 0.2, life: 0.35, drag: 3, color: i % 2 ? 0xff9a2e : 0xffd24a }); A.play('pop', { pos: q, vol: 0.6, pitch: 0.7 }); }
    else if (ev === 'pop') { const k = Math.min(1, x.r / 3); A.play('explosion', { pos: p, vol: 0.45 + 0.4 * k, pitch: 1.6 - 0.5 * k }); for (let i = 0; i < 9 + 9 * k; i++) { const a = V.rng.range(0, 6.283), s = V.rng.range(2, 6); V.emit('fire', { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: V.rng.range(0, 3.5), vz: Math.sin(a) * s, size: 0.24 + 0.2 * k, life: 0.3, drag: 6, color: V.rng.pick([0xfff3a0, 0xffd24a, 0xff7a2a]) }); } V.puff(p.x, p.y, p.z, { count: 9, color: 0x77727c, size: 0.36, speed: 3.6 }); g.sigs.wave(p.x, Math.max(0.1, p.y - 0.6), p.z, 0, 6.283, x.r, 0xffb03a); g.camera.shake(0.2 + 0.3 * k); }
    else if (ev === 'prick') { const q = x.on.center(new THREE.Vector3()); A.play('balloon_pop', { pos: q, vol: 0.55, pitch: 1.4 }); V.impact((c.x + q.x) / 2, c.y, (c.z + q.z) / 2, 40, null, x.on.clayColor('body')); x.on.anim.faces.push('shock', 0.7, 6); if (!x.on.isBot) g.ui?.toast?.(x.on, 'OUCH!', 'combo'); }
    else if (ev === 'thief') { if (x.dmg > 40) V.emit('heart', { x: c.x, y: c.y + 0.9, z: c.z, vy: 1.4, size: 0.2, life: 0.6, color: 0xff6a9a, grow: 0.1 }); }
    else if (ev === 'laugh') { A.play('eliminated', { pos: p, vol: 0.7, pitch: 1.5 }); g.camera.shake(0.4); this._say(f, 'laugh', 7, 'LAST LAUGH!', 'he takes somebody with him', 4); }
  }
  _recipe(f, name) { const g = this.g; if (g.attract) return; const c = f.center(new THREE.Vector3()); g.audio.play('powerup_spawn', { pos: c, vol: 0.9, pitch: 1.3 }); g.vfx.burst(c.x, c.y + 0.5, c.z, 0xffe25a); g.ui?.recipe?.(f, name); this._say(f, 'recipe' + name + f.slot, 5, name + '!', 'two cards make a new one', 0); }
}
