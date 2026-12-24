// What loose heads look and sound like (heads.js has the rules; nothing here changes a round). A head that is off is the
// same clay with the same face: it goes on blinking, shouting and gritting its teeth together with its body, because the
// face bones are copied over from the body every frame. The body keeps a stump and feels its way.
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { makeClayMaterial } from '../render/clayMaterial.js';
import { headTop } from './hype.js';
import { Dangle } from './dangle.js';
import { SIGNATURES } from './signature.js';
import { MEGAS } from './mega.js';

const FACE = ['ballL', 'eyeL', 'lidL', 'ballR', 'eyeR', 'lidR', 'browL', 'browR', 'mouth', 'mouthL', 'mouthR', 'tongue'], UP = new THREE.Vector3(0, 1, 0);
const _p = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
const big = (h) => Math.min(1.7, h.size);

export class HeadsFx {
  constructor(fx) {
    this.fx = fx; this.g = fx.g; this.R = fx.R; this.root = new THREE.Group(); fx.root.add(this.root); this.t = 0; this.made = new Map(); this.said = false; this.necks = new Map();
    for (const f of this.R.fighters) this._made(f);                       // all of them before the round: none is built in the middle of a fight
  }
  _made(f) {
    let L = this.made.get(f); if (L) return L; const g = this.g, o = g.assets.head(f.charKey, f.palette), B = new Map(); o.traverse((b) => { if (b.isBone) B.set(b.name, b); }); o.visible = false; this.root.add(o);
    const stump = new THREE.Mesh(GEO.sphere(0.1, 18, 12), makeClayMaterial({ color: f.clayColor('body'), scale: 6, boil: false })), ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.47, 40), new THREE.MeshBasicMaterial({ color: f.color, transparent: true, opacity: 0.85, depthWrite: false }));
    stump.castShadow = true; ring.rotation.x = -Math.PI / 2; stump.visible = ring.visible = false; this.root.add(stump, ring);
    L = { f, o, B, d: o.userData, dangle: new Dangle(o), stump, ring, q: new THREE.Quaternion(), p: new THREE.Vector3(), v: new THREE.Vector3(), n: 1, nv: 0, was: null, land: 0 }; this.made.set(f, L); return L;
  }
  event(e) {
    const g = this.g, A = g.audio, V = g.vfx, ui = g.attract ? null : g.ui, f = e.f, c = f?.center(_p); if (!f) return false; const at = { x: c.x, y: c.y, z: c.z }, me = !f.isBot;
    switch (e.type) {
      case 'headoff': {
        const L = this._made(f); L.q.copy(f.model.quaternion); L.dangle.reset(); this.fx.skin(f); A.play('pop', { pos: at, vol: 1, pitch: 0.5 }); A.play('splat', { pos: at, vol: 0.9, pitch: 0.9 }); g.hitStop?.(0.07); g.camera.shake(0.3); V.stars({ x: at.x, y: at.y + 0.6, z: at.z }, 6); V.chunks(at.x, at.y + 0.6, at.z, f.clayColor('body'), 7);
        f.anim.faces.push('jawdrop', 1.4, 9); for (const o of g.fighters) if (o !== f && o.isBot && o.emo) o.emo.laugh = Math.max(o.emo.laugh, 0.9);
        const b = e.by; if (e.big) ui?.hype?.({ p: 15, key: 'bighead', text: 'HIS HEAD CAME OFF!', sub: 'put it on: his colossal move is yours, once' }, f);
        else if (me || !g.mini && (!this.said || (b && !b.isBot))) ui?.hype?.({ p: 9, key: 'headoff', text: me ? 'YOU LOST YOUR HEAD!' : 'HEAD OFF!', sub: me ? 'run over it' : `take it, it is ${f.name}'s` }, f); this.said = true;
        if (me) { ui?.toast?.(f, 'GET YOUR HEAD!', 'dmg'); g.rumble?.(f, 1, 240); } return true; }
      case 'hatsoff': A.play('crate_hit', { pos: at, vol: 0.9, pitch: 0.8 }); A.play('pop', { pos: at, vol: 0.9, pitch: 0.7 }); V.stars({ x: at.x, y: at.y + 0.9, z: at.z }, 5); this.fx.skin(f); return true;
      case 'headbump': A.play('bomb_bounce', { pos: e, vol: 0.75 / e.k, pitch: 0.9 + 0.15 * e.k }); { const L = this._made(f); L.land = 1; } V.puff(e.x, e.y - 0.15, e.z, { count: 3, color: 0xd9c49a, size: 0.18, speed: 1.3, flat: true }); return true;
      case 'wear': {
        const k = e.owner.ownSig, S = (e.big ? MEGAS : SIGNATURES)[k], L = this._made(e.owner); L.land = 1; this.fx.skin(f); A.play('pop', { pos: at, vol: 0.95, pitch: 0.8 + 0.12 * e.n }); A.play('grab', { pos: at, vol: 0.8 }); f._szV = (f._szV || 0) + 2.2; V.puff(at.x, at.y + 1, at.z, { count: 6, color: e.owner.color.getHex(), size: 0.22, speed: 2 });
        if (me) { ui?.toast?.(f, S.name + '!', e.big ? 'mega' : 'sig'); } if (e.n > 1 || e.big) { A.play('crowd_cheer', { vol: 0.7 }); ui?.hype?.({ p: 10, key: 'totem', text: e.big ? `${f.name} WEARS THE GIANT!` : e.n > 2 ? 'FOUR HEADS HIGH!' : 'THREE HEADS HIGH!', sub: e.big ? S.name + ' is loaded' : 'somebody knock that over' }, f); } return true; }
      case 'headgoes': A.play('throw', { pos: e, vol: 0.7, pitch: 1.4 }); V.puff(e.x, e.y, e.z, { count: 4, color: 0xffffff, size: 0.2, speed: 1.6 }); return true;
      case 'headon': { const L = this._made(f); L.n = 0.35; L.nv = 9; this.fx.skin(f); A.play('pop', { pos: at, vol: me ? 1 : 0.6, pitch: 1.45 }); f.anim.faces.push('happy', 0.9, 7); if (e.how === 'friend' && e.by) ui?.toast?.(e.by, 'RESCUED!', 'score'); return true; }
    }
    return false;
  }

  update(dt) {
    const g = this.g, H = this.R.heads; this.t += dt; if (!H) return; const T = this.t, on = new Set();
    for (const h of H.list) {
      const L = this._made(h.owner), o = L.o, k = big(h), D = L.d, mid = (D.top + D.low) * 0.5; on.add(L); o.visible = true; L.land = Math.max(0, L.land - dt * 4);
      const sq = 0.25 * L.land * Math.cos((1 - L.land) * 10); o.scale.set(k * (1 + sq * 0.6), k * (1 - sq), k * (1 + sq * 0.6)); this._face(h.owner, L);
      if (h.on) { L.was = 'on'; L.ring.visible = false; continue; }                       // _tower() places it
      const vx = (h.x - L.p.x) / Math.max(dt, 1e-3), vz = (h.z - L.p.z) / Math.max(dt, 1e-3), sp = Math.min(14, Math.hypot(vx, vz)); L.p.set(h.x, h.y, h.z);
      if (h.landed) { const s = Math.sin(T * 1.3 + h.id), hop = Math.pow(Math.max(0, Math.sin(T * 5.2 + h.id)), 2) * 0.16; _q.setFromEuler(_e.set(0, 0.35 * s, 0.12 * Math.sin(T * 5.2 + h.id))); L.q.slerp(_q, 1 - Math.exp(-dt * 9)); o.quaternion.copy(L.q); o.position.set(h.x, h.y - 0.27 * h.size - D.low * k + hop, h.z); }      // it hops on the spot: over here!
      else {
        if (h.going) { _q.setFromEuler(_e.set(0.5, Math.atan2(vx, vz), Math.sin(T * 14) * 0.3)); L.q.slerp(_q, 1 - Math.exp(-dt * 12)); if (T % 0.06 < dt) g.vfx.puff(h.x, h.y, h.z, { count: 1, color: h.owner.color.getHex(), size: 0.2, speed: 0.4 }); }
        else if (sp > 0.05) { _u.set(vz, 0, -vx).normalize(); _r.setFromAxisAngle(_u, sp / (0.3 * k) * dt * 0.8); L.q.premultiply(_r); }
        o.quaternion.copy(L.q); o.position.copy(_p.set(0, mid * k, 0).applyQuaternion(L.q).negate().add(L.p));
      }
      L.was = 'free'; L.dangle.step(dt);
      const y = h.going ? null : this.R.env.floor(h.x, h.y + 0.2, h.z, 7); L.ring.visible = y !== null; if (y !== null) { L.ring.position.set(h.x, y + 0.04, h.z); L.ring.scale.setScalar(k * (1 + 0.14 * Math.sin(T * 7))); }
    }
    for (const L of this.made.values()) if (!on.has(L)) { L.o.visible = false; L.ring.visible = false; L.was = null; }
    for (const f of this.R.fighters) this._body(f, dt);
  }
  /** the face goes on acting: whatever the body's own (tiny, hidden) face does, this one does */
  _face(f, L) { const B = f.anim.bones; for (const n of FACE) { const a = B[n], b = L.B.get(n); if (a && b) { b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); b.visible = a.visible; } } }
  /** the neck with nothing on it, and the tower of heads on top of whoever wears some */
  _body(f, dt) {
    const L = this._made(f), neck = f.anim.bones.neck, vis = f.model.visible && f.alive; if (f.headless) L.n = 1e-3; else if (L.n !== 1) { const h = Math.min(dt, 0.04); L.nv += ((1 - L.n) * 260 - L.nv * 13) * h; L.n = Math.max(0.05, L.n + L.nv * h); if (Math.abs(L.n - 1) + Math.abs(L.nv) < 0.02) { L.n = 1; L.nv = 0; } }
    neck.scale.setScalar(L.n); L.stump.visible = f.headless && vis; f.towerH = 0; if (!f.headless && !f.hats?.length) return;
    f.model.updateMatrixWorld(true); const sz = f.model.scale.y; neck.getWorldPosition(_p); _u.copy(UP).applyQuaternion(f.model.quaternion);
    if (f.headless) { L.stump.position.copy(_p); L.stump.scale.set(sz, sz * 0.62, sz); }
    if (!f.hats?.length) return; const base = _p.clone(), y0 = _p.y; let up = f.headless ? 0 : headTop(f) * sz * 0.9 + 0.03 * sz;
    f.hats.forEach((h, i) => {
      const Q = this._made(h.owner), k = big(h), to = base.clone().addScaledVector(_u, up), a = 1 - Math.exp(-dt * (26 - 5 * i)); if (Q.at !== f) { Q.at = f; Q.p.copy(to); Q.dangle.reset(); }
      Q.p.x += (to.x - Q.p.x) * a; Q.p.z += (to.z - Q.p.z) * a; Q.p.y = to.y; const dx = to.x - Q.p.x, dz = to.z - Q.p.z, m = Math.hypot(dx, dz); if (m > 0.3 * (i + 1)) { Q.p.x = to.x - dx / m * 0.3 * (i + 1); Q.p.z = to.z - dz / m * 0.3 * (i + 1); }
      Q.o.position.copy(Q.p); Q.o.quaternion.copy(f.model.quaternion).multiply(_q.setFromEuler(_e.set(0.1 * Math.sin(this.t * 2.6 + i), (f.headless && !i ? 0 : 0.22 * Math.sin(this.t * 1.7 + i * 2)), 0.09 * Math.sin(this.t * 3.1 + i)))); if (m > 1e-3) Q.o.quaternion.premultiply(_r.setFromAxisAngle(_v.set(dz, 0, -dx).normalize(), -Math.min(0.6, m * 1.6)));
      Q.o.visible = vis; Q.dangle.step(dt); up += (Q.d.top * 0.93) * k; f.towerH = up;
    });
    f.towerH = f.headless ? Math.max(0, base.y + f.towerH - y0) : f.towerH - headTop(f) * sz * 0.9;
  }
  dispose() { for (const L of this.made.values()) { L.f.anim?.bones.neck?.scale.setScalar(1); L.f.towerH = 0; L.stump.geometry.dispose(); L.ring.geometry.dispose(); L.ring.material.dispose(); } this.made.clear(); }
}
