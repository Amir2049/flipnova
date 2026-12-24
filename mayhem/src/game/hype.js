// HYPE: the game notices what you did. Every knock-out is read for a story (double, revenge, first of the round, by a
// ghost, at death's door…), the best story gets ONE headline, and a run of three puts a crown on your head that
// everyone wants: knock the crown out and your signature is ready at once, with 300 hp back.
// Rules and awards are render-free (tests/fun.test.mjs); CrownMesh at the bottom draws the crown.
import * as THREE from 'three';
import { makeClayMaterial } from '../render/clayMaterial.js';

export const HYPE = { multi: 4, streak: 3, clutch: 150, heal: 300 };

export class Hype {
  constructor() { this.newMatch(); }
  newMatch() { this.streak = new Map(); this.nemesis = new Map(); this.recent = new Map(); this.first = true; this.crown = null; this.finalTwo = false; }
  newRound() { this.first = true; this.finalTwo = false; this.recent.clear(); }
  /** the head that wears it: the longest run of KOs without dying, three at least (kept by its first owner on a tie) */
  _crown() {
    let best = this.crown !== null && (this.streak.get(this.crown) || 0) >= HYPE.streak ? this.crown : null, n = best !== null ? this.streak.get(best) : HYPE.streak - 1;
    for (const [s, k] of this.streak) if (k > n) { best = s; n = k; }
    return (this.crown = best);
  }
  /** a fighter went out. a / v: { slot, hp, ghost }, t: seconds. Returns { head, crownFell, crowned }; head = the one line worth shouting */
  ko(v, a, t, { self = false, how = '' } = {}) {
    const wore = this.crown === v.slot; this.streak.set(v.slot, 0);
    const H = []; const say = (p, key, text, sub = '') => H.push({ p, key, text, sub });
    if (!a) { this._crown(); if (self) say(3, 'oops', 'OWN GOAL!', 'blown up by himself'); return { head: H[0] || null, crownFell: false, crowned: false }; }
    const n = (this.streak.get(a.slot) || 0) + 1; this.streak.set(a.slot, n);
    let r = this.recent.get(a.slot) || []; if (!r.length || t - r[r.length - 1] >= HYPE.multi) r = []; r.push(t);   // each one inside 4 s of the one before
    this.recent.set(a.slot, r);
    if (r.length >= 3) say(10, 'triple', 'TRIPLE K.O.!'); else if (r.length === 2) say(7, 'double', 'DOUBLE K.O.!');
    if (wore) say(9, 'crownfall', 'THE CROWN FALLS!', 'signature ready · health back');
    if (how === 'yank') say(8, 'yank', 'DRAGGED DOWN!', 'never stand over the edge');
    if (how === 'stomp' || how === 'fingers') say(4, 'fingers', 'MIND YOUR FINGERS!');
    if (a.ghost) say(8, 'beyond', 'FROM BEYOND!', 'a ghost did that');
    if (this.nemesis.get(a.slot) === v.slot) { say(5, 'revenge', 'REVENGE!'); this.nemesis.delete(a.slot); }
    if (!a.ghost && a.hp > 0 && a.hp <= HYPE.clutch) say(4, 'clutch', 'BY A THREAD!', 'almost out himself');
    if (this.first) say(2, 'first', 'FIRST K.O.!');
    this.first = false; this.nemesis.set(v.slot, a.slot);
    const was = this.crown, crowned = this._crown() === a.slot && was !== a.slot;
    if (crowned) say(6, 'crown', 'TAKES THE CROWN!', `${n} in a row · knock him out for a prize`);
    else if (this.crown === a.slot && n > HYPE.streak) say(6, 'streak', `${n} IN A ROW!`, 'somebody stop him');
    H.sort((x, y) => y.p - x.p);
    return { head: H[0] || null, crownFell: wore, crowned };
  }
}

/** awards for the last screen: everyone gets one, the one he deserves most. rows: [{ kos, falls, … }] -> [{ title, line }] */
const n1 = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
export const AWARDS = [
  ['bites', 3, 'HEAD CHEF', (n) => `served ${n} bites`, 1.35], ['eaten', 4, "TODAY'S SPECIAL", (n) => `was eaten ${n} times`, 1.3],
  ['teeth', 3, 'THE DENTIST', (n) => `knocked out ${n} teeth`, 1.45], ['wishes', 5, 'ROOM SERVICE', (n) => `brought it ${n} times`, 1.35], ['chomps', 8, 'BIG APPETITE', (n) => `bit off ${n} lumps`, 1.4], ['fed', 8, 'BEST PARENT', (n) => `fed it ${n} lumps`, 1.35],
  ['toppled', 1, 'GIANT SLAYER', (n) => `brought down ${n === 1 ? 'a colossus' : n + ' giants'}`, 1.6], ['giants', 2, 'GROWING BOY', (n) => `was the colossus ${n} times`, 1.35], ['lumps', 25, 'CLAY HOARDER', (n) => `picked up ${n} lumps`, 1.0],
  ['slabs', 5, 'DEMOLITION CREW', (n) => `broke ${n} pieces off the world`, 1.1],
  ['kos', 2, 'WRECKING BALL', (n) => n1(n, 'knock-out'), 1.3], ['falls', 2, "GRAVITY'S BEST FRIEND", (n) => `fell off ${n} times`, 1.2], ['ghost', 3, 'HAUNTED HOUSE', (n) => n1(n, 'pie') + ' from the other side', 1.25],
  ['taken', 700, 'PUNCHBAG', (n) => `took ${Math.round(n)} damage`, 1], ['bombs', 4, 'BOMB COLLECTOR', (n) => n1(n, 'bomb') + ' thrown', 1], ['throws', 2, 'BAGGAGE HANDLER', (n) => n1(n, 'throw'), 1.05],
  ['heads', 3, 'THE BARBER', (n) => `took ${n} heads clean off`, 1.4], ['worn', 2, 'TOTEM POLE', (n) => `wore ${n} heads that were not his`, 1.35], ['headless', 3, 'WHERE IS MY HEAD?', (n) => `lost it ${n} times`, 1.25],
  ['topHits', 2, 'MOUNTAINEER', (n) => `${n} blows from the top of a giant`, 1.45], ['catches', 2, 'BUTTERFINGERS? NEVER', (n) => `caught ${n} fists`, 1.4],
  ['saves', 2, 'CLIFFHANGER', (n) => `climbed back ${n} times`, 1.2], ['yanks', 1, 'BAD COMPANY', (n) => `dragged ${n} down with him`, 1.3],
  ['taunts', 2, 'SHOW-OFF', (n) => n1(n, 'taunt') + ', zero shame', 1.15], ['sigs', 3, 'ONE-TRICK PONY', (n) => n1(n, 'signature move'), 0.95], ['punches', 25, 'WINDMILL', (n) => `${n} punches, some of them hit`, 0.85], ['selfs', 1, 'OWN WORST ENEMY', (n) => `blew himself up ${n === 1 ? 'once' : n + ' times'}`, 1.4],
];
export function awards(rows) {
  const out = rows.map(() => null), C = [];
  for (const [k, min, title, line, w] of AWARDS) rows.forEach((r, i) => {
    const v = r[k] || 0; if (v < min) return;
    const others = rows.filter((_, j) => j !== i).map((x) => x[k] || 0), avg = others.reduce((a, b) => a + b, 0) / (others.length || 1);
    if (v < Math.max(0, ...others)) return;                   // the most of anyone, or it means nothing
    C.push({ i, k, s: w * v / (avg + min * 0.5), title, line: line(v) });
  });
  for (const c of C.sort((a, b) => b.s - a.s)) if (!out[c.i]) out[c.i] = { key: c.k, title: c.title, line: c.line };
  const spare = [['THE PACIFIST', (r) => `only ${Math.round(r.damage || 0)} damage dealt`], ['THE TOURIST', () => 'came for the view'], ['INNOCENT BYSTANDER', () => 'saw everything'], ['QUIET PROFESSIONAL', () => 'nobody noticed a thing']];
  if (rows.length && !rows.some((r) => (r.damage || 0) >= 100)) spare[0] = ['GOOD COMPANY', () => 'glad to be here'];      // where nobody hits, nobody is a pacifist
  const left = rows.map((r, i) => [r.damage || 0, i]).filter(([, i]) => !out[i]).sort((a, b) => a[0] - b[0]);
  left.forEach(([, i], j) => { const [title, line] = spare[j % spare.length]; out[i] = { key: 'spare', title, line: line(rows[i]) }; });
  return out;
}

const _h = new THREE.Vector3(), _m = new THREE.Matrix4(), _tops = new WeakMap();
/** how far the top of the head (hat, comb, mushroom cap) is above the head bone, in the bind pose, metres on the drawn fighter */
export function headTop(f) {
  if (_tops.has(f)) return _tops.get(f);
  let top = 0.45;
  f.model.traverse((o) => {
    if (!o.isSkinnedMesh) return; const i = o.skeleton.bones.findIndex((b) => b.name === 'head'); if (i < 0) return;
    const at = new THREE.Vector3().setFromMatrixPosition(_m.copy(o.skeleton.boneInverses[i]).invert()), p = o.geometry.attributes.position, v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(o.bindMatrix); if (Math.hypot(v.x - at.x, v.z - at.z) < 0.22) top = Math.max(top, v.y - at.y); }
  });
  top *= f.scale || 1; _tops.set(f, top); return top;
}
export class CrownMesh {
  constructor(scene) {
    const G = (this.group = new THREE.Group()), gold = makeClayMaterial({ color: 0xffc42e, kind: 'gloss', scale: 7, boil: false }), red = makeClayMaterial({ color: 0xe8433a, kind: 'gloss', scale: 7, boil: false });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.215, 0.12, 24, 1, false), gold); G.add(band);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 10), gold), b = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), i % 2 ? gold : red);
      c.position.set(Math.cos(a) * 0.185, 0.13, Math.sin(a) * 0.185); b.position.set(Math.cos(a) * 0.19, 0.245, Math.sin(a) * 0.19); G.add(c, b);
      const j = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), red); j.position.set(Math.cos(a + 0.63) * 0.225, 0, Math.sin(a + 0.63) * 0.225); G.add(j);
    }
    G.traverse((o) => { o.castShadow = true; }); G.visible = false; scene.add(G); this.y = 0; this.pop = 0; this.on = null;
  }
  update(dt, f, t) {
    const seen = f && f.model.visible && f.alive && !f.sunk; this.group.visible = !!seen; if (!seen) { this.on = null; return; }
    if (this.on !== f) { this.on = f; this.pop = 0; }
    this.pop = Math.min(1, this.pop + dt * 3); const k = 1 + 0.6 * Math.sin(this.pop * Math.PI);
    f.headPos(_h); this.group.position.set(_h.x, _h.y + (f.towerH || 0) + headTop(f) * f.effects.mod('size') + 0.1 + 0.03 * Math.sin(t * 3), _h.z); this.group.rotation.set(0.08 * Math.sin(t * 2.1), t * 1.3, 0.08 * Math.cos(t * 1.7)); this.group.scale.setScalar(k * 1.05 * f.effects.mod('size'));
  }
}
