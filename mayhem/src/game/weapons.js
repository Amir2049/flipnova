// WEAPONS: big clay things that fall from the sky into a fight. Walk over one with empty hands and you have it.
//   PUNCH swings it, GRAB throws it at somebody, and after a few good hits it crumbles.
//   Each one is another verb, never the same blow with another number:
//     hammer  slow, flattens whoever stands under it and cracks the floor     bat    a home run: people and bombs fly
//     fish    quick wet slaps, the third one in a row turns left into right     pan    held up it stops blows from the front, BONG
//     plunger shoots out on a string and drags him to you                       lolly  freezes him where he stands
//     tube    fires a bomb straight ahead and kicks you back: mind the edge
//   Every one has an answer: step aside while it is lifted, hit him first, take it when he drops it (a knock-out does).
// Rules only, no drawing (weaponsFx.js draws): the same on both physics engines and on both sides of an online match, so
// everything here comes from g.rng, positions and velocities. All numbers are in ARMS and ARM.
import { open } from './steps.js';
import { angleDiff, clamp } from '../core/rng.js';

export const ARMS = {
  //        wind = s from the press to the blow, dur = whole swing, uses = good hits, reach (m) and arc (rad each way)
  hammer: { name: 'BIG HAMMER', verb: 'FLATTEN THEM', style: 'over', color: 0xe8433a, wind: 0.3, dur: 0.72, uses: 4, at: 1.15, r: 1.0, dmg: 260, push: 2.2, up: 1.4, ko: 1.15, flat: true, w: 3 },
  bat: { name: 'HOME RUN BAT', verb: 'KNOCK THEM OUT OF HERE', style: 'side', color: 0xd9a05a, wind: 0.16, dur: 0.5, uses: 5, reach: 1.75, arc: 1.15, dmg: 120, push: 10.5, up: 4.4, ko: 0.55, w: 3 },
  fish: { name: 'STINKY FISH', verb: 'SLAP SLAP SLAP', style: 'slap', color: 0x5aa6d8, wind: 0.07, dur: 0.25, uses: 14, reach: 1.55, arc: 1.0, dmg: 48, push: 2.6, up: 0.6, ko: 0, dizzy: 3, w: 2 },
  pan: { name: 'FRYING PAN', verb: 'BLOCKS FROM THE FRONT', style: 'side', color: 0x4a4650, wind: 0.13, dur: 0.42, uses: 7, reach: 1.5, arc: 0.95, dmg: 130, push: 4.6, up: 1.6, ko: 0, daze: 0.75, guard: 1.05, w: 2 },
  plunger: { name: 'PLUNGER GUN', verb: 'DRAG THEM TO YOU', style: 'aim', color: 0xc8453a, wind: 0.12, dur: 0.6, uses: 4, shot: 'rope', speed: 17, range: 6.6, dmg: 40, ko: 0, w: 2 },
  lolly: { name: 'ICE LOLLY', verb: 'FREEZE THEM', style: 'over', color: 0x7fd4ff, wind: 0.18, dur: 0.5, uses: 3, reach: 1.6, arc: 0.8, dmg: 45, push: 1, up: 0.2, ko: 0, freeze: 1.7, w: 2 },
  tube: { name: 'BOOM TUBE', verb: 'IT KICKS BACK', style: 'aim', color: 0x6fae4a, wind: 0.24, dur: 0.75, uses: 2, shot: 'bomb', speed: 13, range: 8.5, kick: 6.2, w: 2 },
};
export const ARM = {
  first: 3.0, every: 9.5, kits: [8, 15], atOnce: 3,      // kits: where everybody has his own attack a weapon is a treat, not the fight
  lie: 16, fall: 11, pick: 0.95, again: 0.45,      // s to the first, between two, how many at a time, s it lies there, m it falls from, m to pick it up, s before he may pick up again
  throwV: 13.5, throwUp: 1.6, throwDmg: 115, throwPush: 6.5, throwUpV: 2.4, throwKo: 0.4, throwR: 0.85, gravity: 20,
  lunge: 3.4, lungeR: 2.4, guardPush: 6.2, guardStun: 0.42, slapWin: 1.1,
};
/** the modes where they fall. (COLOSSUS and its sisters have their own economy; the odd ones take your fists away) */
export const ARMED = new Set(['elimination', 'deathmatch', 'teambrawl', 'koth', 'keepaway', 'chosenone', 'onslaught', 'laststand']);

export function pickArm(rng, last = null) { const bag = []; for (const k in ARMS) if (k !== last) for (let i = 0; i < ARMS[k].w; i++) bag.push(k); return bag[Math.floor(rng.next() * bag.length)]; }

const foes = (g, f) => g.fighters.filter((o) => o !== f && o.alive && !o.sunk && o.heldBy !== f && (f.team === undefined || o.team !== f.team));
const at = (f) => { const t = f.body.translation(); return { x: t.x, y: t.y, z: t.z }; };
/** where the target's body is: limp men lie somewhere else than they stood */
const whereIs = (o) => (o.center ? o.center() : at(o));

export class Weapons {
  constructor(g) { this.g = g; this.list = []; this.reset(); }
  reset() { for (const f of this.g.fighters) { f.arm = null; f.swing = null; } this.list = []; this.t = 0; this.n = 0; this.last = null; this.nextT = this.g.kits?.on ? ARM.kits[0] : ARM.first; this.id = 0; }
  get on() { const g = this.g, m = g.match, S = g.settings; return !!m && !g.training && S.weapons !== false && !S.fistsOnly && !m.rules?.clayRules && (g.mini ? !!g.mini.arms : ARMED.has(S.mode) && open(S, 'arms')); }

  /** one more from the sky. Where: in the middle first, then anywhere with floor under it, away from the last one */
  drop(kind = null, x = null, z = null) {
    const g = this.g; kind ||= pickArm(g.rng, this.last); this.last = kind;
    if (x === null) {
      const L = g.arena.layout.powerupZones; let best = null;
      for (let i = 0; i < 24 && !best; i++) { const Z = L?.length ? L[Math.floor(g.rng.next() * L.length)].rect : [[-5, 5], [-3.5, 3.5]], k = this.n === 0 ? 0.35 : 1, a = Z[0][0] + (Z[0][1] - Z[0][0]) * (0.5 + (g.rng.next() - 0.5) * k), b = Z[1][0] + (Z[1][1] - Z[1][0]) * (0.5 + (g.rng.next() - 0.5) * k); if (g.arena.inside(a, b, 0.9)) best = [a, b]; }
      if (!best) return null; [x, z] = best;
    }
    const W = { id: ++this.id, kind, A: ARMS[kind], state: 'fall', x, y: ARM.fall, z, vx: 0, vy: 0, vz: 0, uses: ARMS[kind].uses, t: 0, f: null, sky: true, hit: new Set() }; this.n++;
    this.list.push(W); g.log?.('arm_drop', { kind }); g.onArm?.('drop', W); return W;
  }
  give(f, kind) { const W = this.drop(kind, 0, 0); this.n--; if (W) this._take(f, W); return W; }
  _take(f, W) { const g = this.g; W.state = 'held'; W.f = f; W.t = 0; W.sky = false; f.arm = W; f.swing = null; f.stats.arms = (f.stats.arms || 0) + 1; g.log?.('arm_take', { who: f.name, kind: W.kind }); g.onArm?.('take', W, f); }
  /** it leaves his hand: knocked out, dead, or on purpose */
  loose(f, v = null) {
    const W = f.arm; f.arm = null; f.swing = null; if (!W) return null; const p = at(f);
    Object.assign(W, { state: 'fall', f: null, x: p.x, y: p.y + 0.3, z: p.z, vx: v?.x ?? 0, vy: v?.y ?? 4, vz: v?.z ?? 0, t: 0 }); f.armT = this.g.time + ARM.again; return W;
  }
  _gone(W, how = 'crumble') { const i = this.list.indexOf(W); if (i >= 0) this.list.splice(i, 1); if (W.f) { W.f.arm = null; W.f.swing = null; W.f = null; } this.g.onArm?.(how, W); }
  /** one good hit less in it */
  _spend(W) { W.uses--; if (W.uses <= 0) { const f = W.f; if (f && f.swing) f.swing.last = true; else this._gone(W); } }

  // ------------------------------------------------------------------ what the buttons do (fighter.js)
  /** PUNCH with something in his hand */
  swing(f) {
    const W = f.arm, A = W.A, g = this.g; f.swing = { t: 0, done: false, n: (f.swingN = (f.swingN || 0) + 1), A, kind: W.kind }; f.punchCD = A.dur; f.stats.punches++;
    if (A.style !== 'aim') {                                     // a step into it, toward whoever stands in front of him
      const p = at(f); let best = null, bd = ARM.lungeR;
      for (const o of foes(g, f)) { const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(q.y - p.y) < 1.3 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) < 0.9) { bd = d; best = { dx: dx / (d || 1), dz: dz / (d || 1), d }; } }
      if (best) { this._face(f, Math.atan2(best.dx, best.dz)); if (best.d > 1.05 && f.grounded) { const v = f.body.linvel(), s = Math.min(ARM.lunge, (best.d - 0.9) / Math.max(0.1, A.wind)), c = p.x + best.dx * 0.8, e = p.z + best.dz * 0.8; if (g.arena.inside(c, e, 0.1)) f.body.setLinvel({ x: best.dx * s, y: v.y, z: best.dz * s }, true); } }
    } else {                                                      // aiming helps a little: a phone's thumb is not a mouse
      const p = at(f); let best = null, bw = 0.42; for (const o of foes(g, f)) { const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), a = angleDiff(f.yaw, Math.atan2(dx, dz)); if (d < A.range && Math.abs(a) < bw) { bw = Math.abs(a); best = Math.atan2(dx, dz); } }
      if (best !== null) this._face(f, best);
    }
    g.onArm?.('swing', W, f);
  }
  _face(f, yaw) { f.yaw = yaw; if (f.turn) { f.turn.punchX = Math.sin(yaw); f.turn.punchZ = Math.cos(yaw); } f.faceNow?.(); }
  /** GRAB with something in his hand: it flies */
  toss(f) {
    const W = f.arm, g = this.g; if (!W || f.swing) return false; const p = at(f), v = f.body.linvel(); let yaw = f.yaw, bw = 0.5;
    for (const o of foes(g, f)) { const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))); if (d < 7 && a < bw) { bw = a; yaw = Math.atan2(dx, dz); } }
    const s = Math.sin(yaw), c = Math.cos(yaw); f.arm = null; f.swing = null; f.armT = g.time + ARM.again;
    Object.assign(W, { state: 'thrown', f: null, by: f, x: p.x + s * 0.6, y: p.y + 0.35, z: p.z + c * 0.6, vx: s * ARM.throwV + v.x * 0.3, vy: ARM.throwUp, vz: c * ARM.throwV + v.z * 0.3, t: 0, hit: new Set([f]) });
    f.stats.throws++; f.action = 'throw'; f.actionT = 0; g.log?.('arm_throw', { who: f.name, kind: W.kind }); g.onArm?.('throw', W, f); return true;
  }
  /** the pan: a blow from the front goes BONG. true = nothing happened to him */
  guard(f, by, dmg, cause) {
    const W = f.arm; if (!W || !W.A.guard || !by || by === f || f.swing || f.state !== 'normal' || f.stun > 0 || cause === 'blast' || cause === 'curse' || by.colossus) return false;
    const p = at(f), q = at(by), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; if (Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > W.A.guard) return false;
    const v = by.body.linvel(); if (d < 2.6 && by.state === 'normal') { by.body.setLinvel({ x: dx / d * ARM.guardPush, y: Math.max(v.y, 1.6), z: dz / d * ARM.guardPush }, true); by.stun = Math.max(by.stun, ARM.guardStun); by.action = null; by.punchSteps = 0; if (by.swing) by.swing = null; }
    this.g.log?.('arm_guard', { who: f.name, on: by.name }); this.g.onArm?.('guard', W, f, by); this._spend(W); return true;
  }

  // ------------------------------------------------------------------ one step
  step(dt) {
    const g = this.g, m = g.match; if (!m) return;
    if (this.on && m.state === 'fight') {
      this.t += dt; const free = this.list.length, rain = g.opt?.arms === 3 ? 3 : 1, cap = Math.min(ARM.atOnce * rain, rain > 1 ? 9 : Math.max(1, g.fighters.filter((f) => f.alive && !f.enemy).length - 1));
      if (this.t >= this.nextT) { if (free < cap || m.twist === 'armed') this.drop(m.twist === 'hammers' ? 'hammer' : null); this.nextT = this.t + (g.kits?.on ? ARM.kits[1] : ARM.every) * (m.sudden || m.twist === 'armed' ? 0.4 : 1) / rain; }
      if (m.twist === 'hammers') for (const f of g.fighters) if (f.alive && !f.enemy && !f.arm && f.state === 'normal' && g.time > (f.armT || 0) + 1.2) this.give(f, 'hammer');
    }
    for (const f of g.fighters) this._fighter(f, dt);
    for (const W of [...this.list]) this._loose(W, dt);
  }
  _fighter(f, dt) {
    const W = f.arm, g = this.g, S = f.swing; if (!W) { f.swing = null; if (S) return; this._pick(f); return; }
    if (!f.alive || f.sunk || f.state === 'ko' || f.state === 'dead' || f.heldBy) { const v = f.body.linvel?.() || { x: 0, z: 0 }; if (W.uses > 0) this.loose(f, { x: clamp(v.x * 0.4, -3, 3), y: 4.6, z: clamp(v.z * 0.4, -3, 3) }); else this._gone(W); return; }
    W.t += dt; const p = at(f); W.x = p.x; W.y = p.y; W.z = p.z;
    if (!S) { if (W.uses <= 0) this._gone(W); return; }
    if (f.stun > 0 || f.buffs?.frozen > 0) { f.swing = null; return; }       // hit out of it
    const t0 = S.t; S.t += dt; if (S.t < S.A.wind && f.grounded && S.A.wind > 0.2) { const v = f.body.linvel(), k = Math.max(0, 1 - 5 * dt); f.body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); }
    if (!S.done && t0 < S.A.wind && S.t >= S.A.wind) { S.done = true; this._blow(f, W, S); }
    if (S.t >= S.A.dur) { f.swing = null; if (W.uses <= 0) this._gone(W); }
  }
  _pick(f) {
    const g = this.g; if (!f.alive || f.enemy || f.state !== 'normal' || f.holding || f.heldBy || f.sunk || f.colossus || g.time < (f.armT || 0)) return; const p = at(f);
    for (const W of this.list) if ((W.state === 'ground' || (W.state === 'fall' && W.y < p.y + 0.4)) && Math.hypot(W.x - p.x, W.z - p.z) < ARM.pick && Math.abs(W.y - p.y) < 1.2) { this._take(f, W); return; }
  }
  /** the moment it lands */
  _blow(f, W, S) {
    const g = this.g, A = W.A, p = at(f), d = { x: Math.sin(f.yaw), z: Math.cos(f.yaw) }; let n = 0;
    if (A.shot) { this._shoot(f, W, A, p, d); return; }
    const c = A.r ? { x: p.x + d.x * A.at, y: p.y, z: p.z + d.z * A.at } : p;
    for (const o of foes(g, f)) {
      const q = whereIs(o), dx = q.x - c.x, dz = q.z - c.z, r = Math.hypot(dx, dz); if (Math.abs(q.y - p.y) > 1.25 || r > (A.r ?? A.reach) + (o.bodyPad || 0)) continue;
      if (!A.r && r > 0.55 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > A.arc) continue;
      if (this._hit(f, o, W, A.r ? d : r > 0.3 ? { x: (dx / r + d.x) / 2, z: (dz / r + d.z) / 2 } : d)) n++;
    }
    if (g.arena.venue?.hit(f, c.x + (A.r ? 0 : d.x * 0.9), c.z + (A.r ? 0 : d.z * 0.9), A.r ?? 0.6, d, W.kind === 'bat' ? 1.35 : 1.1) || g.moments?.hit(f, c.x + (A.r ? 0 : d.x * 0.9), c.z + (A.r ? 0 : d.z * 0.9), A.r ?? 0.6, d, A.dmg > 100 ? 1.6 : 1)) n++;      // the arena's machine (machines.js)
    for (const it of g.items?.list || []) {                       // bombs, crates, barrels: the bat sends a bomb back where it came from
      if (it.heldBy || !it.body) continue; const q = it.body.translation(), dx = q.x - c.x, dz = q.z - c.z, r = Math.hypot(dx, dz); if (r > (A.r ?? A.reach) + it.radius || Math.abs(q.y - p.y) > 1.4 || (!A.r && r > 0.55 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > A.arc)) continue;
      const M = it.body.mass(), k = W.kind === 'bat' ? 1 : 0.45; it.body.applyImpulse({ x: d.x * 13 * k * M, y: 4.2 * k * M, z: d.z * 13 * k * M }, true); it.thrownBy = f; it.thrownT = g.time; if (it.kind === 'bomb' && W.kind === 'bat') { n++; g.log?.('arm_bomb', { who: f.name }); }
    }
    g.onArm?.('blow', W, f, { x: c.x, y: p.y, z: c.z, n }); if (n) this._spend(W); else if (W.kind === 'hammer') g.log?.('arm_miss', { who: f.name });
  }
  /** one body under it */
  _hit(f, o, W, dir) {
    const g = this.g, A = W.A, m = 1 / Math.sqrt(Math.max(0.7, o.def?.mass ?? 1)), was = o.hp, k = A.ko > 0 ? 1 : 1 / 0.75, q = whereIs(o), inv = o.invuln > 0; if (inv) return false;
    const l = Math.hypot(dir.x, dir.z) || 1;
    o.takeHit(A.dmg * (f.def?.power ?? 1), { x: dir.x / l * A.push * m * k, y: A.up * m, z: dir.z / l * A.push * m * k }, f, 'arm', { ko: A.ko, at: { x: q.x, y: q.y + (A.r ? 0.45 : 0.1), z: q.z } });
    if (o.hp >= was && o.alive) return false;                    // a shield, or a pan
    if (o.alive && o.hp > 0) {
      if (A.daze) o.stun = Math.max(o.stun, A.daze);
      if (A.freeze) o.freeze(A.freeze);
      if (A.dizzy) { const T = (o.slaps ||= { n: 0, t: -9 }); T.n = g.time - T.t < ARM.slapWin ? T.n + 1 : 1; T.t = g.time; if (T.n >= A.dizzy) { T.n = 0; o.effects.add('spores', { dur: 1.9, tags: ['spores', 'dizzy'], mods: { spores: 1 }, now: g.time }); g.onArm?.('dizzy', W, f, o); } }
    }
    if (A.dmg > 100) g.cards?.touch(f, o, 1);
    f.stats.armHits = (f.stats.armHits || 0) + 1; o.lastArm = W.kind; g.log?.('arm_hit', { who: f.name, on: o.name, kind: W.kind, dmg: Math.round(was - o.hp) }); g.onArm?.('hit', W, f, o, { dir, dmg: A.dmg }); return true;
  }
  _shoot(f, W, A, p, d) {
    const g = this.g;
    if (A.shot === 'bomb') {
      const b = g.items.spawnBomb(f, 'impact', { pos: [p.x + d.x * 1.0, p.y + 0.3, p.z + d.z * 1.0], vel: [d.x * A.speed, 1.0, d.z * A.speed] }); if (b) { b.thrownBy = f; b.thrownT = g.time; b.live = true; }
      const v = f.body.linvel(); f.body.setLinvel({ x: v.x - d.x * A.kick, y: Math.max(v.y, 1.2), z: v.z - d.z * A.kick }, true); g.onArm?.('shot', W, f, { d }); this._spend(W); return;
    }
    W.rope = { x: p.x + d.x * 0.6, y: p.y + 0.1, z: p.z + d.z * 0.6, dx: d.x, dz: d.z, out: 0, who: null, t: 0 }; g.onArm?.('shot', W, f, { d });
  }
  /** the string of the plunger: out, and back with whoever it stuck to */
  _rope(W, dt) {
    const g = this.g, R = W.rope, f = W.f, A = W.A; R.t += dt; if (!f || !f.alive || f.state !== 'normal' || f.stun > 0 || R.t > 1.6) { W.rope = null; return; } const p = at(f);
    if (R.who) {
      const o = R.who; if (!o.alive || o.heldBy) { W.rope = null; return; } const q = whereIs(o), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1; R.x = q.x; R.y = q.y + 0.1; R.z = q.z;
      if (d < 1.25 || R.t > 1.1) { W.rope = null; o.stun = Math.max(o.stun, 0.55); return; }
      const v = o.body.linvel(), s = 9.5; if (o.state === 'normal') { o.body.setLinvel({ x: dx / d * s, y: Math.max(v.y, d > 2 ? 1.1 : 0), z: dz / d * s }, true); o.stun = Math.max(o.stun, 0.12); } return;
    }
    const s = A.speed * dt; R.x += R.dx * s; R.z += R.dz * s; R.out += s; if (R.out > A.range) { W.rope = null; g.onArm?.('ropeMiss', W, f); return; }
    for (const o of foes(g, f)) {
      const q = whereIs(o); if (Math.hypot(q.x - R.x, q.z - R.z) > 0.72 || Math.abs(q.y - R.y) > 1.1 || o.colossus) continue; const was = o.hp;
      o.takeHit(A.dmg, { x: 0, y: 0.5, z: 0 }, f, 'arm', { ko: 0, at: { x: q.x, y: q.y, z: q.z } }); if (o.hp >= was && o.alive) { W.rope = null; this._spend(W); return; }
      R.who = o; R.t = 0; o.lastArm = W.kind; f.stats.armHits = (f.stats.armHits || 0) + 1; g.log?.('arm_hit', { who: f.name, on: o.name, kind: W.kind, dmg: Math.round(was - o.hp) }); g.onArm?.('stick', W, f, o); this._spend(W); return;
    }
  }
  _loose(W, dt) {
    const g = this.g; if (W.state === 'held') { if (W.rope) this._rope(W, dt); return; } W.rope = null; W.t += dt;
    if (W.state === 'ground') {
      if (W.t > ARM.lie) { this._gone(W, 'melt'); return; }
      if ((W.chk = (W.chk || 0) + 1) % 8 === 0) { const y = this._floor(W.x, W.y + 0.3, W.z); if (y === null || y < W.y - 0.5) { W.state = 'fall'; W.vx = W.vz = 0; W.vy = 0; } } return;
    }
    W.vy -= (W.sky ? 13 : ARM.gravity) * dt; const oy = W.y; W.x += W.vx * dt; W.y += W.vy * dt; W.z += W.vz * dt;
    if (W.y < (g.arena.killY ?? -8)) { this._gone(W, 'lost'); return; }
    if (W.state === 'thrown') for (const o of foes(g, W.by)) {
      if (W.hit.has(o)) continue; const q = whereIs(o); if (Math.hypot(q.x - W.x, q.z - W.z) > ARM.throwR || Math.abs(q.y - W.y) > 1.1) continue; W.hit.add(o); const l = Math.hypot(W.vx, W.vz) || 1, m = 1 / Math.sqrt(Math.max(0.7, o.def?.mass ?? 1)), was = o.hp;
      o.takeHit(ARM.throwDmg, { x: W.vx / l * ARM.throwPush * m, y: ARM.throwUpV * m, z: W.vz / l * ARM.throwPush * m }, W.by, 'arm', { ko: ARM.throwKo, at: { x: q.x, y: q.y, z: q.z } });
      if (o.hp < was || !o.alive) { if (W.A.freeze && o.alive) o.freeze(W.A.freeze); o.lastArm = W.kind; W.by.stats.armHits = (W.by.stats.armHits || 0) + 1; g.log?.('arm_hit', { who: W.by.name, on: o.name, kind: W.kind, thrown: true }); g.onArm?.('hit', W, W.by, o, { dir: { x: W.vx / l, z: W.vz / l }, dmg: ARM.throwDmg }); W.uses--; }
      W.state = 'fall'; W.vx *= -0.12; W.vz *= -0.12; W.vy = 4.5; if (W.uses <= 0) { this._gone(W); return; } break;
    }
    if (W.vy < 0) { const y = this._floor(W.x, oy + 0.35, W.z); if (y !== null && W.y - 0.32 <= y && oy - 0.32 >= y - 0.6) { const hard = -W.vy; W.y = y + 0.32; if (hard > 5 && !W.bounced) { W.bounced = true; W.vy = 3.2; W.vx *= 0.4; W.vz *= 0.4; W.state = 'fall'; } else { W.state = 'ground'; W.vx = W.vy = W.vz = 0; W.bounced = false; } W.t = 0; if (W.sky) { g.log?.('arm_land', { kind: W.kind }); } g.onArm?.('land', W, null, { hard, sky: W.sky }); W.sky = false; } }
  }
  _floor(x, y, z) { return this.g.sigs._ground(this.g, x, y, z); }
}
/** for the bots: how near he wants to be, and is it one that shoots */
export const armReach = (A) => (A.shot ? A.range * 0.8 : A.r ? A.at + A.r * 0.55 : A.reach * 0.9);
