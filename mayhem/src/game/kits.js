// KITS: every fighter has his own things. Until 10.0 thirteen creatures threw the same punch; now each has
//   an ATTACK      PUNCH. His own verb, range and rhythm (spines from afar, a bite that heals, a spring fist, seeds in a cone ...)
//   a QUICK MOVE   TAUNT, when it is ready (6 to 11 s). It moves him, protects him, or leaves something behind
//   a TRAIT        always there. Throw him and it falls out: whoever picks it up has it for a while (traits.js)
//   a BIG MOVE     hold PUNCH, as before (signature.js)
//   a ROLE         what he is for, in one word
// A mixed fighter (mix.js) attacks with his ARMS, moves with his LEGS, has the trait of his BODY and the big move of his HEAD.
// No free lunch: who hits from afar takes more damage, is slower while he shoots and has few shots; who takes little has to come close.
// Every third blow that lands within two seconds is the STRONG one: it knocks down, and the touch cards go through it (cards.js).
// Rules only (kitsFx.js draws, kitsAi.js plays): no picture, no Math.random, the same on both engines and on both sides online.
import { angleDiff, clamp } from '../core/rng.js';
import { partOf } from './mix.js';

export const ROLES = {
  tank: { name: 'TANK', icon: '🛡️', line: 'takes a lot, hits from close' },
  rusher: { name: 'RUSHER', icon: '⚡', line: 'in, hit, and gone again' },
  shooter: { name: 'SHOOTER', icon: '🎯', line: 'hits from afar, breaks easily' },
  control: { name: 'CONTROL', icon: '🚧', line: 'decides where you may stand' },
  helper: { name: 'HELPER', icon: '💚', line: 'keeps himself and his friend alive' },
};
/** tough: how much of a blow he feels.  atk: wind = s until it lands, dur = s until the next, clip/load = shots and s for one more */
export const KITS = {
  titan: { role: 'tank', tough: 0.88, trait: 'anvil',
    atk: { name: 'IRON FISTS', line: 'three punches, the last one flattens', icon: '👊', kind: 'fists', word: 'PUNCH' },
    quick: { name: 'BELLY BUMP', line: 'charge belly first: nothing stops you', icon: '🫃', word: 'BUMP', cd: 8.5, dur: 0.5, speed: 8.6, r: 0.95, dmg: 75, push: 9.6, up: 3, ko: 0.5, mods: { hurt: 0.4, knock: 0.15 } } },
  relampago: { role: 'rusher', tough: 1, trait: 'sneak',
    atk: { name: 'FLYING KNEE', line: 'every blow is a leap at them', icon: '🦵', kind: 'lunge', style: 'knee', word: 'KNEE', clip: 3, load: 1.15, wind: 0.02, dur: 0.34, speed: 9.6, time: 0.2, r: 0.78, range: 2.7, dmg: 92, push: 3.8, up: 1.6, stun: 0.24 },
    quick: { name: 'SWITCHEROO', line: 'dash right through them and stand behind', icon: '💨', word: 'DASH', cd: 6, dur: 0.22, speed: 14, r: 0.95, dmg: 45, daze: 0.6 } },
  cacto: { role: 'shooter', tough: 1.1, trait: 'prickly',
    atk: { name: 'THREE SPINES', line: 'a fan of three, all of them close up', icon: '🌵', kind: 'shot', style: 'fling', word: 'SPINES', shot: 'spine', clip: 3, load: 1.3, wind: 0.09, dur: 0.42, n: 3, fan: 0.17, speed: 13.5, range: 4.9, r: 0.34, dmg: 34, push: 1.5, up: 0.3, stun: 0.12 },
    quick: { name: 'LITTLE BROTHER', line: 'plant a small cactus that shoots too', icon: '🪴', word: 'PLANT', cd: 10, put: 'pup', life: 7, every: 0.95, range: 5, dmg: 28, prick: 40 } },
  yeti: { role: 'control', tough: 0.95, trait: 'furry',
    atk: { name: 'SNOWBALLS', line: 'they slow, three of them freeze', icon: '⚪', kind: 'shot', style: 'over', word: 'THROW', shot: 'snow', clip: 3, load: 1.3, wind: 0.16, dur: 0.56, n: 1, fan: 0, speed: 11, range: 5.4, r: 0.44, dmg: 74, push: 3.4, up: 0.9, stun: 0.2, chill: 1.3, freeze: 0.8 },
    quick: { name: 'SKATING RINK', line: 'ice on the floor: they slide, you run', icon: '⛸️', word: 'ICE', cd: 9, zone: 'ice', r: 2.6, life: 4.5, ahead: 1.4 } },
  robot: { role: 'control', tough: 1, trait: 'steel',
    atk: { name: 'SPRING FIST', line: 'one long, heavy punch on a spring', icon: '🥊', kind: 'line', style: 'spring', word: 'SPRING', wind: 0.22, dur: 0.92, reach: 3.3, w: 0.5, dmg: 132, push: 6.4, up: 2, stun: 0.34, back: 1.6, one: true },
    quick: { name: 'TURBO', line: 'run and punch almost twice as fast', icon: '⚙️', word: 'TURBO', cd: 9.5, turbo: 3.4, rate: 1.75, mods: { move: 1.28, trail: 1 } } },
  hueso: { role: 'shooter', tough: 1.16, trait: 'loose',
    atk: { name: 'FETCH!', line: 'throw your bone: a hit brings it straight back', icon: '🦴', kind: 'shot', style: 'over', word: 'BONE', shot: 'bone', clip: 1, load: 1.35, quickload: 0.3, wind: 0.1, dur: 0.4, n: 1, fan: 0, speed: 12.5, range: 5.4, r: 0.44, dmg: 92, push: 3.3, up: 1, stun: 0.24 },
    quick: { name: 'FALL APART', line: 'a heap of bones: nothing can hit you', icon: '💀', word: 'APART', cd: 7.5, dur: 0.95, r: 1.5, dmg: 45, push: 5.5, up: 2.6, mods: { move: 1.25 } } },
  croco: { role: 'tank', tough: 0.92, trait: 'blood',
    atk: { name: 'CHOMP', line: 'a bite that heals you', icon: '🐊', kind: 'swipe', style: 'bite', word: 'CHOMP', wind: 0.13, dur: 0.5, reach: 1.4, arc: 0.8, step: 3.6, dmg: 112, push: 2.4, up: 0.8, stun: 0.3, heal: 0.4 },
    quick: { name: 'DEATH ROLL', line: 'leap, bite, and throw them over your back', icon: '🌀', word: 'ROLL', cd: 7, dur: 0.36, speed: 9.5, r: 0.9, dmg: 105, push: 8, up: 4.8, ko: 0.8 } },
  gallo: { role: 'rusher', tough: 0.88, trait: 'wings',
    atk: { name: 'PECK PECK', line: 'five a second, the fifth one hurts', icon: '🐓', kind: 'swipe', style: 'peck', word: 'PECK', wind: 0.05, dur: 0.2, reach: 1.4, arc: 0.65, step: 2.6, dmg: 45, push: 1.2, up: 0, stun: 0.07, strong: 5 },
    quick: { name: 'WAKE UP!', line: 'a crow that blows them away and stops their moves', icon: '📣', word: 'CROW', cd: 8, r: 3.5, dmg: 18, push: 8.4, up: 1.6, daze: 0.4, team: 3, mods: { move: 1.22 } } },
  hongo: { role: 'helper', tough: 0.98, trait: 'mycel',
    atk: { name: 'SPORE POTS', line: 'lobbed over everything, bursts where it lands', icon: '🧪', kind: 'lob', style: 'lob', word: 'LOB', clip: 2, load: 1.45, wind: 0.14, dur: 0.58, fly: 0.62, range: 5.2, near: 3.4, splash: 1.45, dmg: 102, push: 4.4, up: 2.4, stun: 0.3 },
    quick: { name: 'GOOD MUSHROOM', line: 'stand by it and it heals you and your friend', icon: '🍄', word: 'PLANT', cd: 11, put: 'shroom', life: 6, r: 1.8, heal: 52 } },
  pulpo: { role: 'control', tough: 0.94, trait: 'eight',
    atk: { name: 'LONG SLAP', line: 'a tentacle that sweeps everybody in front', icon: '🐙', kind: 'swipe', style: 'whip', word: 'SLAP', wind: 0.14, dur: 0.52, reach: 2.65, arc: 0.95, step: 0, dmg: 108, push: 6, up: 1.1, stun: 0.24 },
    quick: { name: 'INK JET', line: 'shoot away and leave a puddle of ink', icon: '🖤', word: 'INK', cd: 8, dur: 0.26, speed: 11, zone: 'ink', r: 2, life: 4.5 } },
  buzo: { role: 'helper', tough: 0.94, trait: 'helmet',
    atk: { name: 'BUBBLES', line: 'slow bubbles that hang in the way', icon: '🫧', kind: 'shot', style: 'spray', word: 'BUBBLE', shot: 'bubble', clip: 5, load: 0.72, wind: 0.06, dur: 0.24, n: 1, fan: 0.1, speed: 6.4, drag: 1.5, range: 9, life: 1.9, r: 0.5, dmg: 46, push: 3.4, up: 1.2, stun: 0.16 },
    quick: { name: 'BUBBLE COAT', line: 'a bubble round you and your friend: it eats a blow', icon: '🔵', word: 'COAT', cd: 10, coat: 230, last: 4.5, near: 5 } },
  faraon: { role: 'control', tough: 0.95, trait: 'tomb',
    atk: { name: 'BANDAGE WHIP', line: 'the tip hurts twice as much, and pulls', icon: '🧻', kind: 'line', style: 'lash', word: 'WHIP', wind: 0.13, dur: 0.54, reach: 3.1, w: 0.46, dmg: 66, tip: 2.05, tipDmg: 128, push: -3, up: 1.2, stun: 0.24 },
    quick: { name: 'WRAP', line: 'a bandage that ties their feet', icon: '🎁', word: 'WRAP', cd: 7.5, shot: 'wrap', speed: 11.5, range: 5.6, r: 0.5, dmg: 30, root: 1.25 } },
  calabaza: { role: 'shooter', tough: 1.1, trait: 'hothead',
    atk: { name: 'HOT SEEDS', line: 'a mouthful of five: murder from close', icon: '🎃', kind: 'shot', style: 'spit', word: 'SPIT', shot: 'seed', clip: 2, load: 1.35, wind: 0.12, dur: 0.54, n: 5, fan: 0.17, speed: 12.5, range: 3.1, r: 0.3, dmg: 34, push: 1.9, up: 0.5, stun: 0.14 },
    quick: { name: 'SCARECROW', line: 'hop back and leave a straw man that bursts', icon: '🧟', word: 'SCARE', cd: 8.5, dur: 0.24, speed: 8.5, put: 'scare', life: 5.5, r: 2.1, dmg: 105, push: 8, up: 3.2, ko: 0.45 } },
};
/** the traits. mods = what effects.js multiplies; the rest is asked for by name (kits.has) */
export const KIT_TRAITS = {
  anvil: { label: 'ANVIL', color: 0xb5562e, mods: { knock: 0.76, slamPush: 1.5, slamRadius: 1.3, spring: 0.9, rope: 0.9 }, blurb: 'pushes hardly move him' },
  sneak: { label: 'BACKSTAB', color: 0x4a6ad8, mods: { rope: 1.25 }, blurb: 'hits from behind hurt much more' },
  prickly: { label: 'PRICKLY', color: 0x5fbf4a, mods: {}, blurb: 'whoever touches him gets hurt' },
  furry: { label: 'THICK FUR', color: 0xbfe8ff, mods: { knock: 0.86 }, blurb: 'cold, ink and bandages do nothing' },
  steel: { label: 'STEEL', color: 0x9aa4b4, mods: {}, blurb: 'the first blow after a while does half' },
  loose: { label: 'LOOSE BONES', color: 0xf0e8d4, mods: {}, blurb: 'back on his feet in half the time' },
  blood: { label: 'SMELLS BLOOD', color: 0xd8323c, mods: {}, blurb: 'faster when somebody near is weak' },
  wings: { label: 'WINGS', color: 0xffb43a, mods: {}, blurb: 'JUMP in the air: one flap' },
  mycel: { label: 'GROWS BACK', color: 0xc9a2f0, mods: {}, blurb: 'heals when nobody hits him' },
  eight: { label: 'EIGHT ARMS', color: 0xe05a8a, mods: {}, blurb: 'weapons last twice as long' },
  helmet: { label: 'BRASS HELMET', color: 0xd8a23a, mods: {}, blurb: 'shots and thrown things do half' },
  tomb: { label: 'TOMB CURSE', color: 0x3fc0b0, mods: {}, blurb: 'whoever knocks him out is cursed' },
  hothead: { label: 'HOT HEAD', color: 0xff7a22, mods: {}, blurb: 'fireproof, and his strong hits burn' },
};
export const KIT = {
  on: new Set(['elimination', 'teambrawl']), first: 1.5, aim: 0.42, chain: 2, strong: 3, dmg: 1.5, push: 1.7, least: 5.6, up: 2.4, ko: 0.5, gloves: 1.35, run: 0.45,       // aim: how far a blow turns towards somebody by itself (rad); chain: s between two blows of one series
  shotMove: 0.74, shotSlow: 0.34, behind: 1.55, prick: 26, steel: [4, 0.5], loose: 0.5, blood: [7, 0.42, 1.2], flap: 5.6, mycel: [3, 15], eight: 1.8, helmet: 0.5, tomb: { dur: 6, mods: { move: 0.78, hurt: 1.2 } }, burn: 1.1,
  slip: { steer: 6.5, drag: 0.22, max: 6.2 }, ink: { move: 0.48, noRun: 1 }, taunt: 2,
};
/** what somebody plays with, whoever he is put together from */
export const kitOf = (key) => { const a = KITS[partOf(key, 'a')], l = KITS[partOf(key, 'l')], b = KITS[partOf(key, 'b')]; return { atk: a.atk, quick: l.quick, qk: partOf(key, 'l'), ak: partOf(key, 'a'), trait: b.trait, tough: b.tough, role: a.role }; };
/** how far his attack goes, in m */
export const kitReach = (A) => (A.kind === 'fists' ? 1.2 : A.kind === 'shot' || A.kind === 'lob' || A.kind === 'lunge' ? Math.min(A.range, 5.4) : A.reach);
export const isFar = (A) => A.kind === 'shot' || A.kind === 'lob';

const len = Math.hypot, mate = (a, b) => a.team !== undefined && a.team === b.team, whereIs = (o) => (o.center ? o.center() : o.body.translation());
const pos = (o) => { const p = whereIs(o); return { x: p.x, y: p.y, z: p.z }; };
const foe = (f, o) => o !== f && o.alive && !o.sunk && !mate(f, o);
const cold = ['snow', 'chill', 'ink', 'wrap'];

export const KIT_ICON = {}; for (const k in KITS) { KIT_ICON[KITS[k].atk.name] = KITS[k].atk.icon; KIT_ICON[KITS[k].quick.name] = KITS[k].quick.icon; }

export class Kits {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.shots = []; this.zones = []; this.puts = []; this.id = 0; for (const f of this.g.fighters) this.dress(f); }
  get on() { const g = this.g, m = g.match, S = g.settings; return !!m && !g.training && !g.mini && S.kits !== false && !S.fistsOnly && KIT.on.has(S.mode) && !m.rules?.clayRules; }
  dress(f) { f.kit = f.enemy ? null : kitOf(f.charKey); f.kitA = f.kitQ = f.coat = null; f.ammo = f.kit?.atk.clip || 0; f.kitCd = KIT.first; f.chainN = 0; f.chainT = 0; f.calm = 9; f.flapped = false; f.kitLives = f.lives; }
  /** has he this trait now, his own or a stolen one? */
  has(f, t) { return this.on && f.effects.has(t); }
  /** his mate stands beside him and nobody else is near */
  fiveNear(f) { const p = pos(f); return this.g.fighters.some((o) => o !== f && o.alive && mate(f, o) && len(whereIs(o).x - p.x, whereIs(o).z - p.z) < 1.9) && !this._aim(f, 3.4, 4); }
  ready(f) { return this.on && !!f.kit && f.kitCd <= 0; }
  far(f) { return this.on && !!f.kit && !f.arm && isFar(f.kit.atk); }

  // ------------------------------------------------------------------ PUNCH
  /** true = his own attack did it; false = he punches like everybody (Titan) */
  attack(f) {
    if (!this.on || !f.kit || f.kit.atk.kind === 'fists') return false; const g = this.g, A = f.kit.atk; if (f.kitQ) return true;
    if (A.clip && f.ammo < 1) { f.punchCD = 0.12; g.onKit?.('empty', f); return true; }
    const T = this._aim(f, A.kind === 'lob' || A.kind === 'shot' || A.kind === 'lunge' ? A.range : A.reach + 0.7, KIT.aim), rate = f.effects.mod('rate'); if (T) this._face(f, T.yaw);
    f.kitA = { t: 0, A, n: (f.kitNo = (f.kitNo || 0) + 1), done: false, hits: new Set(), yaw: f.yaw, T: T?.o || null, rate }; f.punchCD = A.dur / rate; f.stats.punches++; f.action = null; f.punchSteps = 0;
    if (A.clip) { f.ammo -= 1; if (isFar(A)) f.effects.add('shooting', { dur: KIT.shotSlow, tags: ['slow'], mods: { move: KIT.shotMove }, now: g.time }); }
    if (A.step && T && f.grounded && T.d > 0.85) this._step(f, T, Math.min(A.step, (T.d - 0.75) / Math.max(0.09, A.wind)));
    g.onKit?.('attack', f, { A }); return true;
  }
  _face(f, yaw) { f.yaw = yaw; if (f.turn) { f.turn.punchX = Math.sin(yaw); f.turn.punchZ = Math.cos(yaw); } f.faceNow?.(); }
  _step(f, T, s) { const g = this.g, p = pos(f), x = Math.sin(T.yaw), z = Math.cos(T.yaw), v = f.body.linvel(); if (s > v.x * x + v.z * z && g.arena.inside(p.x + x * 0.8, p.z + z * 0.8, 0.1)) f.body.setLinvel({ x: x * s, y: v.y, z: z * s }, true); }
  /** whom he means: the one nearest to where he looks */
  _aim(f, range, cone, yaw = f.yaw) {
    const p = pos(f); let best = null, bs = 1e9; for (const o of this.g.fighters) { if (!foe(f, o) || o.state === 'dead') continue; const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, d = len(dx, dz), w = Math.atan2(dx, dz), a = Math.abs(angleDiff(yaw, w)); if (d > range || Math.abs(q.y - p.y) > 1.4 || a > (d < 1.1 ? cone * 2 : cone)) continue; const s = a * 2 + d * 0.25; if (s < bs) { bs = s; best = { o, d, yaw: w }; } } return best;
  }
  _atk(f, dt) {
    const K = f.kitA, A = K.A, g = this.g; if (f.state !== 'normal' || f.stun > 0 || f.heldBy || f.buffs?.frozen > 0 || f.sig?.phase) { f.kitA = null; return; }
    const t0 = K.t; K.t += dt * K.rate; if (A.kind === 'lunge') { if (K.t >= A.wind) this._lunge(f, K, A, t0 < A.wind); } else if (!K.done && K.t >= A.wind) { K.done = true; this[`_${A.kind}`](f, K, A); }
    if (K.t >= A.dur) f.kitA = null;
  }
  _reach(f) { return f.effects.mod('reach'); }
  /** one blow of his attack. k = part of the damage */
  hit(f, o, A, dir, { n = 0, dmg = A.dmg, cause = 'punch', at = null, solo = false } = {}) {
    const g = this.g, m = 1 / Math.sqrt(Math.max(0.7, o.def?.mass ?? 1)); if (o.invuln > 0 || !o.alive) return false;
    let strong = false; if (!solo && f.chainLast !== n) { f.chainN = g.time - f.chainT < KIT.chain ? f.chainN + 1 : 1; f.chainT = g.time; f.chainLast = n; f.chainHit = f.chainN >= (A.strong ?? KIT.strong); if (f.chainHit) f.chainN = 0; } strong = !solo && f.chainHit;
    let k = (f.def?.power ?? 1) * (f.buffs?.gloves > 0 ? KIT.gloves : 1) * (strong ? KIT.dmg : 1), push = A.push * (strong ? KIT.push : 1), up = Math.max(A.up || 0, strong ? KIT.up : 0); if (strong && Math.abs(push) < KIT.least) push = KIT.least * Math.sign(push || 1);
    if (!isFar(A) && !solo) { const v = f.body.linvel(); k *= 1 + KIT.run * clamp((len(v.x, v.z) - 1.5) / 4.5, 0, 1); }
    const q = pos(o), p = pos(f), ko = strong ? KIT.ko : A.ko || 0, z = ko > 0 ? 1 : 1 / 0.75, was = o.hp, dazed = o.stun; if (this.has(f, 'sneak') && o.state === 'normal' && (q.x - p.x) * Math.sin(o.yaw) + (q.z - p.z) * Math.cos(o.yaw) > 0.35 * len(q.x - p.x, q.z - p.z)) { k *= KIT.behind; g.onKit?.('behind', f, { on: o }); }
    o.takeHit(dmg * k, { x: dir.x * push * m * z, y: up * m, z: dir.z * push * m * z }, f, cause, { ko, at: at || { x: q.x, y: q.y + 0.1, z: q.z } });
    if (o.hp >= was && o.alive) { g.onKit?.('ate', o, { by: f }); return false; }
    if (o.state === 'normal' && A.stun !== undefined && !strong) o.stun = Math.max(dazed, A.stun);
    if (A.heal && f.alive) f.hp = Math.min(1000, f.hp + (was - Math.max(0, o.hp)) * A.heal);
    if (A.chill && o.alive && o.state === 'normal' && !this.has(o, 'furry')) { const c = (o.cold ||= { n: 0, t: -9 }); c.n = g.time - c.t < 4 ? c.n + 1 : 1; c.t = g.time; if (c.n >= 3) { c.n = 0; o.freeze?.(A.freeze); } else o.effects.add('chill', { dur: A.chill, tags: ['slow', 'cold'], mods: { move: 0.68 }, src: f, now: g.time }); }
    if (strong) { g.cards?.touch(f, o, 1); if (this.has(f, 'hothead') && o.alive && !this.has(o, 'hothead')) o.effects.add('burn', { dur: KIT.burn, tags: ['fire'], mods: { burn: 1 }, adapt: true, src: f, now: g.time }); }
    f.combo.t = 0.65; f.combo.on = o; f.stats.kitHits = (f.stats.kitHits || 0) + 1; o.lastKit = A.name; g.log?.('kit_hit', { who: f.name, on: o.name, move: A.name, dmg: Math.round(was - Math.max(0, o.hp)), strong }); g.onKit?.('hit', f, { on: o, A, dir, strong, dmg: was - Math.max(0, o.hp) }); return true;
  }
  /** machines, moments and things that lie about */
  _things(f, x, z, r, d, k = 1, far = false) {
    const g = this.g, p = pos(f); if (!far && g.arena.venue?.hit(f, x, z, r, d, k)) return true; if (g.moments?.hit(f, x, z, r, d, k * (far ? 0.5 : 1))) return true;
    for (const it of g.items?.list || []) { if (it.dead || it.heldBy || !it.body) continue; const q = it.body.translation(); if (len(q.x - x, q.z - z) > r + it.radius || Math.abs(q.y - p.y) > 1.2) continue; const M = it.body.mass(), s = (far ? 4.5 : 8) * k; it.body.applyImpulse({ x: d.x * s * M, y: 2.4 * k * M, z: d.z * s * M }, true); it.thrownBy = f; it.thrownT = g.time; g.onKit?.('thing', f, { at: { x: q.x, y: q.y, z: q.z } }); return true; }
    return false;
  }
  _swipe(f, K, A) {
    const p = pos(f), R = A.reach * this._reach(f), d = { x: Math.sin(f.yaw), z: Math.cos(f.yaw) }; let n = 0;
    for (const o of this.g.fighters) { if (!foe(f, o) || o.heldBy === f) continue; const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, r = len(dx, dz); if (r > R + (o.bodyPad || 0) || Math.abs(q.y - p.y) > 1.15 || (r > 0.5 && Math.abs(angleDiff(f.yaw, Math.atan2(dx, dz))) > A.arc)) continue; const x = r > 0.3 ? dx / r : d.x, z = r > 0.3 ? dz / r : d.z, l = len(x + d.x, z + d.z) || 1; if (this.hit(f, o, A, { x: (x + d.x) / l, z: (z + d.z) / l }, { n: K.n })) n++; }
    if (!n) this._things(f, p.x + d.x * R * 0.65, p.z + d.z * R * 0.65, 0.55, d, A.dmg > 60 ? 1 : 0.4); this.g.onKit?.('blow', f, { A, n });
  }
  _line(f, K, A) {
    const g = this.g, p = pos(f), R = A.reach * this._reach(f), d = { x: Math.sin(f.yaw), z: Math.cos(f.yaw) }, L = [];
    for (const o of g.fighters) { if (!foe(f, o) || o.heldBy === f) continue; const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, a = dx * d.x + dz * d.z, s = Math.abs(dx * d.z - dz * d.x); if (a > -0.1 && a < R + (o.bodyPad || 0) && s < A.w + (o.bodyPad || 0) && Math.abs(q.y - p.y) < 1.15) L.push([a, o]); }
    L.sort((a, b) => a[0] - b[0]); let n = 0, end = R; for (const [a, o] of L) { const tip = A.tip && a > A.tip; if (this.hit(f, o, A, d, { n: K.n, dmg: tip ? A.tipDmg : A.dmg })) { n++; if (tip) g.onKit?.('tip', f, { on: o }); } if (A.one) { end = Math.max(0.5, a - 0.25); break; } }
    if (!n) for (let a = 0.7; a < R; a += 0.7) if (this._things(f, p.x + d.x * a, p.z + d.z * a, 0.4, d, 1)) { end = a; break; }
    K.end = end; if (A.back && f.grounded) { const v = f.body.linvel(); f.body.setLinvel({ x: v.x - d.x * A.back, y: v.y, z: v.z - d.z * A.back }, true); } g.onKit?.('blow', f, { A, n, end, d });
  }
  _lunge(f, K, A, first) {
    const g = this.g, p = pos(f), d = { x: Math.sin(K.yaw), z: Math.cos(K.yaw) }, v = f.body.linvel(), t = K.t - A.wind; if (t > A.time + 0.05 || K.stop) return;
    if (t <= A.time && this._go(f, p, d, A.speed, first && f.grounded ? 1.6 : v.y)) f.yaw = K.yaw; else if (t <= A.time) { K.stop = true; return; }
    const x = p.x + d.x * 0.35, z = p.z + d.z * 0.35, R = A.r * this._reach(f); for (const o of g.fighters) { if (!foe(f, o) || K.hits.has(o) || o.heldBy === f) continue; const q = whereIs(o); if (len(q.x - x, q.z - z) > R + (o.bodyPad || 0) || Math.abs(q.y - p.y) > 1.1) continue; K.hits.add(o); this.hit(f, o, A, d, { n: K.n }); K.stop = true; const u = f.body.linvel(); f.body.setLinvel({ x: u.x * 0.25, y: Math.max(u.y, 1), z: u.z * 0.25 }, true); return; }
    if (!K.thing && this._things(f, x, z, 0.5, d, 1)) K.thing = K.stop = true;
  }
  /** goes that way at that speed, but never over the edge by itself */
  _go(f, p, d, s, y) { const A = this.g.arena; if (f.grounded && A.inside(p.x, p.z, 0) && !A.inside(p.x + d.x * 0.7, p.z + d.z * 0.7, 0.05)) { f.body.setLinvel({ x: 0, y: Math.min(0, y), z: 0 }, true); return false; } f.body.setLinvel({ x: d.x * s, y, z: d.z * s }, true); return true; }
  _shot(f, K, A) { const p = pos(f), n = A.n || 1; for (let i = 0; i < n; i++) { const a = f.yaw + (n > 1 ? (i - (n - 1) / 2) * A.fan : A.fan ? (this.g.rng.next() - 0.5) * 2 * A.fan : 0); this.shoot(f, A.shot, p, a, A, { n: K.n, i }); } }
  shoot(f, kind, p, a, A, { n = 0, i = 0, solo = false } = {}) { const s = { id: ++this.id, kind, f, A, n, i, solo, x: p.x + Math.sin(a) * 0.5, y: p.y + 0.12, z: p.z + Math.cos(a) * 0.5, yaw: a, s: A.speed, out: 0, t: 0, r: A.r * (solo ? 1 : this._reach(f)) }; this.shots.push(s); this.g.onKit?.('shot', f, { s }); return s; }
  _lob(f, K, A) {
    const g = this.g, p = pos(f); let d = A.near; const T = K.T && K.T.alive ? K.T : null; let yaw = f.yaw; if (T) { const q = pos(T), v = T.body.linvel(), w = T.state === 'normal' ? 0.35 : 0, dx = q.x + v.x * A.fly * w - p.x, dz = q.z + v.z * A.fly * w - p.z; d = clamp(len(dx, dz), 0.9, A.range); yaw = Math.atan2(dx, dz); }
    const x = p.x + Math.sin(yaw) * d, z = p.z + Math.cos(yaw) * d, s = { id: ++this.id, kind: 'pot', f, A, n: K.n, t: 0, lob: true, x0: p.x, y0: p.y + 0.35, z0: p.z, x1: x, z1: z, y1: p.y - 0.55, x: p.x, y: p.y, z: p.z, yaw }; this.shots.push(s); g.onKit?.('shot', f, { s });
  }
  /** one step of a thing in the air. true = it is over */
  _fly(s, dt) {
    const g = this.g, f = s.f, A = s.A; s.t += dt;
    if (s.lob) {
      const u = s.t / A.fly; s.x = s.x0 + (s.x1 - s.x0) * u; s.z = s.z0 + (s.z1 - s.z0) * u; s.y = s.y0 + (s.y1 - s.y0) * u + 7.2 * u * (1 - u); if (u < 1) return false; const R = A.splash * this._reach(f); let n = 0;
      for (const o of g.fighters) { if (!foe(f, o)) continue; const q = whereIs(o), dx = q.x - s.x1, dz = q.z - s.z1, d = len(dx, dz); if (d > R + (o.bodyPad || 0) || Math.abs(q.y - s.y1 - 0.55) > 1.2) continue; if (this.hit(f, o, A, d > 0.2 ? { x: dx / d, z: dz / d } : { x: Math.sin(s.yaw), z: Math.cos(s.yaw) }, { n: s.n, dmg: A.dmg * (d < 0.6 ? 1.15 : 1), cause: 'shot' })) n++; }
      this._things(f, s.x1, s.z1, R * 0.7, { x: Math.sin(s.yaw), z: Math.cos(s.yaw) }, 1, true); g.onKit?.('burst', f, { s, n, r: R }); return true;
    }
    if (A.drag) s.s *= Math.exp(-A.drag * dt); const d = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) }, m = s.s * dt; s.x += d.x * m; s.z += d.z * m; s.out += m;
    for (const o of g.fighters) {
      if (!foe(f, o) || o.heldBy === f || o.invuln > 0) continue; const q = whereIs(o); if (len(q.x - s.x, q.z - s.z) > s.r + 0.12 + (o.bodyPad || 0) || Math.abs(q.y - s.y) > 1) continue; const c = { x: s.x, y: s.y, z: s.z };
      if (o.effects.has('apart')) continue;
      if (s.kind === 'wrap') { if (this.hit(f, o, { ...A, push: 0.5, stun: 0.1 }, d, { solo: true, cause: 'shot', at: c }) && o.alive) { if (this.has(o, 'furry')) g.onKit?.('ate', o, { by: f }); else { o.effects.add('wrap', { dur: A.root, tags: ['wrapped'], mods: { move: 0, noRun: 1 }, adapt: true, src: f, now: g.time }); g.log?.('wrapped', { who: o.name, by: f.name }); } } }
      else if (this.hit(f, o, A, d, { n: s.n, solo: s.solo, cause: 'shot', at: c }) && A.quickload && f.alive) { f.ammo = Math.max(f.ammo, Math.min(A.clip, f.ammo + 1 - A.quickload / A.load)); }
      g.onKit?.('stop', f, { s, on: o }); return true;
    }
    if (this._things(f, s.x, s.z, s.r * 0.6, d, clamp(A.dmg / 80, 0.3, 1), true)) { g.onKit?.('stop', f, { s }); return true; }
    if (s.out > A.range || s.t > (A.life ?? 1.4) || s.s < 0.4) { g.onKit?.('miss', f, { s }); return true; } return false;
  }

  // ------------------------------------------------------------------ TAUNT: the quick move
  /** true = it was the quick move and not a taunt */
  quick(f) {
    if (!this.on || !f.kit || f.kitCd > 0 || f.kitQ || f.sig?.phase) return false; const g = this.g, Q = f.kit.quick, k = f.kit.qk;
    if (g.match.rules?.mates && g.stunts?.fiveReady(f.team) && this.fiveNear(f)) return false;      // side by side and nobody near: that is a high five (stunts.js)
    if (Q.zone === 'ice' && !f.grounded) return false; if (Q.put && !f.grounded && Q.put !== 'scare') return false;
    f.kitCd = Q.cd; f.kitA = null; f.taunt = null; f.stats.quicks = (f.stats.quicks || 0) + 1; const p = pos(f), m = len(f.input.mx, f.input.mz), T = this._aim(f, 5.6, 0.6, m > 0.3 ? Math.atan2(f.input.mx, f.input.mz) : f.yaw), away = k === 'pulpo' || k === 'calabaza';
    let yaw = m > 0.3 ? Math.atan2(f.input.mx, f.input.mz) : away ? f.yaw + Math.PI : f.yaw; if (T && !away) yaw = T.yaw; const d = { x: Math.sin(yaw), z: Math.cos(yaw) };
    if (Q.dur) { f.kitQ = { k, Q, t: 0, yaw, hit: new Set(), from: p }; f.punchCD = Math.max(f.punchCD, Q.dur); f.grabCD = Math.max(f.grabCD, Q.dur); if (!away && k !== 'hueso') this._face(f, yaw); }
    if (k === 'relampago') f.invuln = Math.max(f.invuln, Q.dur + 0.04);
    if (Q.zone) { const x = Q.ahead ? p.x + d.x * Q.ahead : p.x, z = Q.ahead ? p.z + d.z * Q.ahead : p.z; this.zones.push({ id: ++this.id, kind: Q.zone, f, x, y: p.y - 0.62, z, r: Math.min(Q.r, Math.max(0.9, (this.g.arena?.edgeDistance?.(x, z) ?? 9) + 0.15)), t: Q.life, life: Q.life }); }
    if (Q.put) { let x = p.x + (k === 'calabaza' ? 0 : d.x * 0.95), z = p.z + (k === 'calabaza' ? 0 : d.z * 0.95); if (!g.arena.inside(x, z, 0.3)) { x = p.x; z = p.z; } this.puts = this.puts.filter((q) => !(q.f === f && q.kind === Q.put) || (g.onKit?.('unput', f, { q }), false)); this.puts.push({ id: ++this.id, kind: Q.put, f, Q, x, y: p.y - 0.62, z, yaw: f.yaw, t: 0, next: 0.5, arm: 0.45 }); }
    if (Q.shot) { if (T) this._face(f, T.yaw); this.shoot(f, Q.shot, p, f.yaw, Q, { n: -1, solo: true }); }
    if (Q.turbo) f.effects.add('turbo', { dur: Q.turbo, tags: ['turbo'], mods: { ...Q.mods, rate: Q.rate }, now: g.time });
    if (Q.coat) for (const o of g.fighters) if (o.alive && (o === f || (mate(f, o) && len(whereIs(o).x - p.x, whereIs(o).z - p.z) < Q.near))) { o.coat = { hp: Q.coat, max: Q.coat, t: Q.last }; g.onKit?.('coat', o); }
    if (k === 'gallo') this._crow(f, Q, p); if (Q.mods && Q.dur) f.effects.add(k === 'hueso' ? 'apart' : 'bump', { dur: Q.dur, tags: [k === 'hueso' ? 'apart' : 'bump'], mods: Q.mods, now: g.time });
    g.log?.('quick', { who: f.name, move: Q.name }); g.onKit?.('quick', f, { k, Q, yaw, p }); return true;
  }
  _crow(f, Q, p) {
    const g = this.g; for (const o of g.fighters) {
      if (!o.alive) continue; const q = pos(o), dx = q.x - p.x, dz = q.z - p.z, d = len(dx, dz) || 1; if (d > Q.r * this._reach(f)) continue; if (o === f || mate(f, o)) { o.effects.add('crow', { dur: Q.team, tags: ['crow'], mods: { ...Q.mods, trail: 1 }, now: g.time }); continue; } if (!foe(f, o)) continue;
      if (o.sig?.phase === 'charge') o.sig.reset(1.5); o.kitA = null; if (this.hit(f, o, Q, { x: dx / d, z: dz / d }, { solo: true, cause: 'crow' }) && o.state === 'normal') o.stun = Math.max(o.stun, Q.daze);
    }
    this.shots = this.shots.filter((s) => s.f === f || mate(f, s.f) || len(s.x - p.x, s.z - p.z) > Q.r || (g.onKit?.('miss', s.f, { s }), false));
  }
  _quick(f, dt) {
    const g = this.g, S = f.kitQ, Q = S.Q, k = S.k; S.t += dt; if (f.state !== 'normal' || f.heldBy || f.buffs?.frozen > 0 || (f.stun > 0 && k !== 'titan')) { f.kitQ = null; f.effects.remove('apart'); return; }
    const p = pos(f), d = { x: Math.sin(S.yaw), z: Math.cos(S.yaw) }, v = f.body.linvel(), over = S.t >= Q.dur;
    if (k === 'hueso') { if (!over) return; f.kitQ = null; for (const o of g.fighters) { if (!foe(f, o)) continue; const q = whereIs(o), dx = q.x - p.x, dz = q.z - p.z, r = len(dx, dz) || 1; if (r < Q.r && Math.abs(q.y - p.y) < 1.2) this.hit(f, o, Q, { x: dx / r, z: dz / r }, { solo: true }); } g.onKit?.('together', f); return; }
    if (over || !this._go(f, p, d, Q.speed, Math.min(v.y, 1))) { f.kitQ = null; const u = f.body.linvel(); f.body.setLinvel({ x: u.x * 0.45, y: u.y, z: u.z * 0.45 }, true); if (k === 'relampago') { let b = null, bd = 9; for (const o of S.hit) { const q = whereIs(o), r = len(q.x - p.x, q.z - p.z); if (r < bd) { bd = r; b = Math.atan2(q.x - p.x, q.z - p.z); } } if (b !== null) this._face(f, b); } return; }
    if (k === 'pulpo' || k === 'calabaza') return; f.yaw = S.yaw;
    for (const o of g.fighters) {
      if (!foe(f, o) || S.hit.has(o) || o.heldBy === f || (k !== 'relampago' && o.invuln > 0)) continue; const q = pos(o); if (len(q.x - p.x - d.x * 0.3, q.z - p.z - d.z * 0.3) > Q.r + (o.bodyPad || 0) || Math.abs(q.y - p.y) > 1.1) continue; S.hit.add(o);
      if (k === 'relampago') { this._past(f, o, d); if (this.hit(f, o, { ...Q, push: 0, up: 0.4 }, d, { solo: true }) && o.state === 'normal') o.stun = Math.max(o.stun, Q.daze); continue; }
      const back = k === 'croco' ? -1 : 1; if (this.hit(f, o, Q, { x: d.x * back, z: d.z * back }, { solo: true })) { g.cards?.touch(f, o, 1); g.onKit?.(k === 'croco' ? 'roll' : 'bump', f, { on: o }); } f.kitQ = null; f.body.setLinvel({ x: d.x * 1.5, y: 2, z: d.z * 1.5 }, true); return;
    }
    if (k === 'titan' && this._things(f, p.x + d.x * 0.7, p.z + d.z * 0.7, 0.6, d, 1.4)) f.kitQ = null;
  }

  /** through him, not into him: two bodies at this speed would only shove each other. He is behind him now, if there is floor */
  _past(f, o, d) { const q = whereIs(o), p = f.body.translation(), r = 1.05 + (o.bodyPad || 0), x = q.x + d.x * r, z = q.z + d.z * r; if (!this.g.arena.inside(x, z, 0.3)) return; f.body.setTranslation({ x, y: p.y, z }, true); }

  // ------------------------------------------------------------------ one step
  step(dt) {
    const g = this.g, m = g.match; if (!m || !this.on) return; const fight = m.state === 'fight';
    for (const f of g.fighters) {
      if (f.enemy) continue; if (!f.kit) this.dress(f); if (!f.alive || f.state === 'dead') { f.kitA = f.kitQ = f.coat = null; continue; }
      if (f.kitLives !== f.lives) { f.kitLives = f.lives; f.ammo = f.kit.atk.clip || 0; f.kitCd = Math.min(f.kitCd, KIT.first); f.coat = null; }
      if (fight) f.kitCd = Math.max(0, f.kitCd - dt); f.calm += dt; const A = f.kit.atk; if (A.clip && f.ammo < A.clip) f.ammo = Math.min(A.clip, f.ammo + dt / A.load * f.effects.mod('rate'));
      if (f.coat && ((f.coat.t -= dt) <= 0 || f.coat.hp <= 0)) { f.coat = null; g.onKit?.('uncoat', f); }
      this._traits(f, dt); if (f.kitA) this._atk(f, dt); if (f.kitQ) this._quick(f, dt);
    }
    for (let i = this.shots.length - 1; i >= 0; i--) if (this._fly(this.shots[i], dt)) this.shots.splice(i, 1);
    for (let i = this.zones.length - 1; i >= 0; i--) if (this._zone(this.zones[i], dt)) this.zones.splice(i, 1);
    for (let i = this.puts.length - 1; i >= 0; i--) if (this._put(this.puts[i], dt)) this.puts.splice(i, 1);
  }
  _traits(f, dt) {
    const g = this.g, E = f.effects; if (f.grounded || f.parked) f.flapped = false; if (f.hp <= 0) return;
    if (E.has('furry')) { for (const c of cold) E.remove(c); if (f.buffs.frozen > 0) f.buffs.frozen = Math.min(f.buffs.frozen, 0.2); } if (E.has('hothead')) E.remove('burn');
    if (E.has('mycel') && f.calm > KIT.mycel[0] && f.state === 'normal' && f.hp < 1000) f.hp = Math.min(1000, f.hp + KIT.mycel[1] * dt);
    if (E.has('blood')) { const p = pos(f), [R, h, k] = KIT.blood; if (g.fighters.some((o) => foe(f, o) && o.hp < 1000 * h && len(whereIs(o).x - p.x, whereIs(o).z - p.z) < R)) E.add('bloodrun', { dur: 0.2, tags: ['bloodrun'], mods: { move: k, trail: 1 }, now: g.time }); }
    if (f.arm && E.has('eight') && !f.arm.eight) { f.arm.eight = true; f.arm.uses = Math.ceil(f.arm.uses * KIT.eight); }
  }
  /** JUMP in the air (after the card has had its say): one flap. true = it was that */
  airJump(f) { if (f.flapped || f.state !== 'normal' || !this.has(f, 'wings')) return false; f.flapped = true; const v = f.body.linvel(); f.body.setLinvel({ x: v.x * 0.8 + f.input.mx * 1.8, y: KIT.flap, z: v.z * 0.8 + f.input.mz * 1.8 }, true); f.anim?.jumped?.(); this.g.log?.('flap', { who: f.name }); this.g.onKit?.('flap', f); return true; }
  _zone(Z, dt) {
    const g = this.g; Z.t -= dt; if (Z.t <= 0) return true;
    for (const o of g.fighters) {
      if (!o.alive || o.state !== 'normal' || !o.grounded || o.parked) { if (o.slip?.z === Z) o.slip = null; continue; } const q = whereIs(o), inside = len(q.x - Z.x, q.z - Z.z) < Z.r && Math.abs(q.y - 0.62 - Z.y) < 0.8, own = !foe(Z.f, o); if (!inside) { if (o.slip?.z === Z) o.slip = null; continue; }
      if (own) { if (Z.kind === 'ice') o.effects.add('skate', { dur: 0.25, tags: ['skate'], mods: { move: 1.2 }, now: g.time }); continue; } if (this.has(o, 'furry')) continue;
      if (Z.kind === 'ink') { if (!o.effects.has('ink')) { o.lastHitBy = Z.f; o.lastHitT = g.time; g.log?.('inked', { who: o.name, by: Z.f.name }); g.onKit?.('inked', o); } o.effects.add('ink', { dur: 0.6, tags: ['slow', 'ink'], mods: KIT.ink, src: Z.f, now: g.time }); continue; }
      const v = o.body.linvel(), S = KIT.slip; if (!o.slip || o.slip.z !== Z) { o.slip = { z: Z, x: v.x * 1.1, y: v.z * 1.1 }; o.lastHitBy = Z.f; o.lastHitT = g.time; g.log?.('slipped', { who: o.name, by: Z.f.name }); g.onKit?.('slip', o); } if (o.stun > 0) { o.slip.x = v.x; o.slip.y = v.z; continue; }
      const L = o.slip, e = Math.exp(-S.drag * dt); L.x = L.x * e + o.input.mx * S.steer * dt; L.y = L.y * e + o.input.mz * S.steer * dt; const l = len(L.x, L.y); if (l > S.max) { L.x *= S.max / l; L.y *= S.max / l; } o.body.setLinvel({ x: L.x, y: v.y, z: L.y }, true);
    }
    return false;
  }
  _put(P, dt) {
    const g = this.g, f = P.f, Q = P.Q; P.t += dt; if (P.t > Q.life) { g.onKit?.('unput', f, { q: P }); return true; } if (P.t < P.arm) return false; let near = null, nd = 9;
    for (const o of g.fighters) { if (!foe(f, o) || o.state === 'dead') continue; const q = whereIs(o), d = len(q.x - P.x, q.z - P.z); if (d < nd && Math.abs(q.y - 0.62 - P.y) < 1.3) { nd = d; near = o; } }
    if (P.kind === 'scare') {
      if (!near || nd > 0.95) return false; for (const o of g.fighters) { if (!foe(f, o)) continue; const q = whereIs(o), dx = q.x - P.x, dz = q.z - P.z, d = len(dx, dz) || 1; if (d < Q.r && Math.abs(q.y - 0.62 - P.y) < 1.5 && this.hit(f, o, Q, { x: dx / d, z: dz / d }, { solo: true, cause: 'shot' })) { g.cards?.touch(f, o, 1); if (o.alive && !this.has(o, 'hothead')) o.effects.add('burn', { dur: KIT.burn, tags: ['fire'], mods: { burn: 1 }, adapt: true, src: f, now: g.time }); } } g.log?.('scared', { who: near.name, by: f.name }); g.onKit?.('boo', f, { q: P }); return true;
    }
    if (near && nd < 0.72 && !near.effects.has('apart')) { if (P.kind === 'pup') { const q = whereIs(near); this.hit(f, near, { name: Q.name, dmg: Q.prick, push: 3, up: 1, stun: 0.2 }, { x: (q.x - P.x) / (nd || 1), z: (q.z - P.z) / (nd || 1) }, { solo: true, cause: 'shot' }); } g.log?.('stomped', { who: near.name, what: P.kind }); g.onKit?.('unput', f, { q: P, by: near }); return true; }      // walk over it and it is gone
    if (P.kind === 'pup') { if ((P.next -= dt) > 0) return false; if (!near || nd > Q.range) { P.next = 0.15; return false; } P.next = Q.every; const q = whereIs(near); P.yaw = Math.atan2(q.x - P.x, q.z - P.z); this.shoot(f, 'spine', { x: P.x, y: P.y + 0.5, z: P.z }, P.yaw, { name: Q.name, speed: 12, range: Q.range + 0.6, r: 0.32, dmg: Q.dmg, push: 1.2, up: 0.2, stun: 0.08 }, { solo: true }); g.onKit?.('pup', f, { q: P }); return false; }
    for (const o of g.fighters) { if (!o.alive || foe(f, o) || o.hp <= 0 || o.hp >= 1000) continue; const q = whereIs(o); if (len(q.x - P.x, q.z - P.z) < Q.r) { o.hp = Math.min(1000, o.hp + Q.heal * dt); if ((P.next -= dt) <= 0) { P.next = 0.5; g.onKit?.('healing', o); } } } return false;
  }

  // ------------------------------------------------------------------ what somebody feels of a blow (fighter.takeHit)
  /** how much of it is left, 0..: 0 = nothing happened to him */
  hurt(f, a, dmg, cause) {
    if (!this.on || !f.kit) return 1; if (f.effects.has('apart')) return 0; let k = a && a !== f ? f.kit.tough : 1; const g = this.g, away = cause === 'shot' || cause === 'hurl' || cause === 'impact' || cause === 'cannon';
    if (away && this.has(f, 'helmet')) k *= KIT.helmet; if (dmg > 20 && f.calm > KIT.steel[0] && this.has(f, 'steel')) { k *= KIT.steel[1]; g.onKit?.('clang', f); }
    if (f.coat && a !== f) { const had = f.coat.hp; f.coat.hp -= dmg * k; if (f.coat.hp > 0) { g.onKit?.('coated', f); return 0; } f.coat = null; g.onKit?.('uncoat', f, { pop: true }); k *= clamp((dmg * k - had) / (dmg * k || 1), 0, 1); if (k <= 0.02) return 0; }
    f.calm = 0; return k;
  }
  /** and what happens to whoever did it */
  onHit(o, a, dmg, cause) { if (!a || a === o || !this.has(o, 'prickly') || !(cause === 'punch' || cause === 'kick' || cause === 'ram') || farOff(o, a) || this.g.time - (a.prickT ?? -9) < 0.4) return; a.prickT = this.g.time; a.hp = Math.max(1, a.hp - KIT.prick); a.anim?.faces?.push('shock', 0.3, 5); this.g.onKit?.('prick', o, { on: a }); }
  koTime(f, t) { return t > 0 && this.has(f, 'loose') ? t * KIT.loose : t; }
  onOut(f, by) { if (!by || by === f || !by.alive || !this.has(f, 'tomb')) return; by.effects.add('cursed', { dur: KIT.tomb.dur, tags: ['tombcurse'], mods: KIT.tomb.mods, src: f, now: this.g.time }); this.g.log?.('tomb', { who: by.name, by: f.name }); this.g.onKit?.('tomb', f, { on: by }); }
}
const farOff = (o, a) => { const p = whereIs(o), x = p.x, z = p.z, q = whereIs(a); return len(q.x - x, q.z - z) > 1.9; };
