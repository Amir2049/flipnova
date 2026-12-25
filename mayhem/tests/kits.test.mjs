// KITS (kits.js): every fighter's own attack, quick move and trait. Rules only: no picture, no physics engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, KIT_TRAITS, ROLES, KIT, Kits, kitOf, kitReach, isFar } from '../src/game/kits.js';
import { kitPose, QUICK_ACT } from '../src/game/kitPose.js';
import { CHARACTERS } from '../src/game/cast.js';
import { EffectSet as Effects } from '../src/game/effects.js';
import { TRAITS } from '../src/game/traits.js';
const DT = 1 / 60, rng = (s = 7) => ({ next: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } });
function man(charKey, x, z, o = {}) {
  const p = { x, y: 0.7, z }, v = { x: 0, y: 0, z: 0 };
  const f = { charKey, slot: o.slot ?? 0, name: charKey, alive: true, state: 'normal', grounded: true, yaw: Math.PI / 2, lives: 2, hp: 1000, stun: 0, invuln: 0, punchCD: 0, grabCD: 0, effects: new Effects(), input: { mx: 0, mz: 0 }, sig: { cd: 5, phase: null, reset() { this.phase = null; } }, stats: { punches: 0 }, buffs: { frozen: 0, gloves: 0 }, def: { mass: 1, power: 1 }, combo: { n: 0, t: 0 }, p, v, hits: [],
    body: { translation: () => p, linvel: () => ({ ...v }), setLinvel: (w) => Object.assign(v, w), setTranslation: (w) => Object.assign(p, w) }, center: () => ({ ...p }), freeze(t) { if (!this.g.kits.has(this, 'furry')) this.buffs.frozen = t; },
    takeHit(d, dv, by, how, q) { const k = this.g.kits.hurt(this, by, d, how); if (k <= 0) return; d *= k; this.hits.push({ d, dv, by, how, q }); this.hp -= d; Object.assign(this.v, { x: 0, y: 0, z: 0 }); this.g.kits.onHit(this, by, d, how); }, ...o };
  return f;
}
function world(F, mode = 'elimination', S = {}) {
  const ev = [], log = [], g = { time: 0, settings: { mode, ...S }, match: { state: 'fight', rules: { mates: mode === 'teambrawl' } }, fighters: F, rng: rng(), items: { list: [] }, log: (type, o) => log.push({ type, ...o }), onKit: (e, f, x) => ev.push([e, f, x]), arena: { inside: (x, z, m = 0) => Math.hypot(x, z) < 12 - m, edgeDistance: (x, z) => 12 - Math.hypot(x, z) } };
  for (const f of F) f.g = f.game = g; g.kits = new Kits(g); const wear = () => { for (const f of F) { const t = kitOf(f.charKey).trait; f.effects.add('trait', { dur: 0.25, tags: ['trait', t], mods: TRAITS[t].mods }); } }; wear();
  const step = (s = DT) => { for (let i = 0; i < Math.round(s / DT); i++) { g.time += DT; for (const f of F) { f.stun = Math.max(0, f.stun - DT); f.punchCD -= DT; f.invuln = Math.max(0, f.invuln - DT); f.p.x += f.v.x * DT; f.p.z += f.v.z * DT; if (!f.kitQ) { f.v.x *= 0.82; f.v.z *= 0.82; } f.effects.tick(DT); } wear(); g.kits.step(DT); } };
  return { g, ev, log, step, saw: (e) => ev.filter((x) => x[0] === e).length };
}
const keys = Object.keys(KITS);

test('thirteen fighters, thirteen kits, nothing twice, and every role is taken', () => {
  assert.deepEqual([...keys].sort(), Object.keys(CHARACTERS).sort()); const N = { atk: new Set(), quick: new Set(), trait: new Set(), icon: new Set() };
  for (const k of keys) { const K = KITS[k]; assert.ok(ROLES[K.role] && KIT_TRAITS[K.trait], k); N.atk.add(K.atk.name); N.quick.add(K.quick.name); N.trait.add(K.trait); N.icon.add(K.quick.icon); for (const t of [K.atk.line, K.quick.line, KIT_TRAITS[K.trait].blurb]) assert.ok(t.length <= 52, t); assert.ok(K.quick.word.length <= 7 && (!K.atk.word || K.atk.word.length <= 7), k); }
  for (const s of Object.values(N)) assert.equal(s.size, 13); assert.deepEqual(new Set(keys.map((k) => KITS[k].role)), new Set(Object.keys(ROLES)));
});
test('no free lunch: whoever hits from afar feels more, and hits softer a second than whoever has to come close', () => {
  const dps = (A) => { const d = A.dmg * (A.n || 1), t = A.clip ? Math.max(A.dur, A.load) : A.dur; return d / t; };
  for (const k of keys) { const K = KITS[k]; if (K.atk.kind === 'fists') continue; if (isFar(K.atk) && K.role === 'shooter') { assert.ok(K.tough >= 1.1, k); assert.ok(K.atk.clip, k); } if (K.role === 'tank') assert.ok(K.tough < 0.95 && kitReach(K.atk) < 1.6, k); assert.ok(dps(K.atk) > 45 && dps(K.atk) < 240, k + ' ' + dps(K.atk).toFixed(0)); }
});
test('a mixed fighter: attack from the arms, quick move from the legs, trait from the body', () => {
  const K = kitOf('mix:titan.yeti.cacto.gallo:0000'); assert.equal(K.atk, KITS.cacto.atk); assert.equal(K.quick, KITS.gallo.quick); assert.equal(K.trait, 'furry'); assert.equal(K.tough, KITS.yeti.tough); assert.equal(K.role, 'shooter');
});
test('every attack reaches somebody in front of him, and nobody behind him', () => {
  for (const k of keys) { if (KITS[k].atk.kind === 'fists') continue; const d = Math.min(1.1, kitReach(KITS[k].atk) * 0.8), a = man(k, 0, 0), b = man('titan', isFar(KITS[k].atk) ? 2.4 : d, 0), c = man('titan', -1.5, 0, { slot: 2 }), W = world([a, b, c]); assert.ok(W.g.kits.attack(a), k); W.step(1.6); assert.ok(b.hits.length > 0, k + ' missed'); assert.equal(c.hits.length, 0, k + ' hit backwards'); }
});
test('Titan keeps his three punches, and there are no kits outside the two fights', () => {
  const t = man('titan', 0, 0), W = world([t, man('yeti', 1, 0)]); assert.equal(W.g.kits.attack(t), false); for (const [mode, S] of [['koth', {}], ['elimination', { kits: false }]]) { const a = man('cacto', 0, 0), X = world([a, man('yeti', 1, 0)], mode, S); assert.equal(X.g.kits.attack(a), false); assert.equal(X.g.kits.quick(a), false); }
});
test('the third blow in a row is the strong one, and three spines are one blow', () => {
  const a = man('croco', 0, 0), b = man('titan', 1, 0), W = world([a, b]); for (let i = 0; i < 3; i++) { a.p.x = 0; b.p.x = 1; W.g.kits.attack(a); W.step(0.55); } assert.equal(b.hits.length, 3); assert.ok(b.hits[2].q.ko > 0 && b.hits[0].q.ko === 0 && b.hits[2].d > b.hits[1].d * 1.3);
  const c = man('cacto', 0, 0), d = man('titan', 1, 0), V = world([c, d]); V.g.kits.attack(c); V.step(0.5); assert.equal(d.hits.length, 3); assert.ok(d.hits.every((h) => h.q.ko === 0));
});
test('a clip runs out and fills up again; a hit brings the bone straight back', () => {
  const a = man('cacto', 0, 0), W = world([a, man('titan', 9, 0)]); for (let i = 0; i < 3; i++) { W.g.kits.attack(a); W.step(0.3); } assert.ok(a.ammo < 1); const n = a.stats.punches; W.g.kits.attack(a); assert.equal(a.stats.punches, n); W.step(1.3); assert.ok(a.ammo >= 1);
  const load = (hit) => { const h = man('hueso', 0, 0), b = man('titan', hit ? 1.6 : 9, 0), V = world([h, b]); V.g.kits.attack(h); let t = 0; while (h.ammo < 1 && t < 3) { V.step(DT); t += DT; } return t; }; assert.ok(load(true) < load(false) - 0.6, `${load(true)} ${load(false)}`);
});
test('three snowballs freeze; not somebody in thick fur', () => {
  const go = (k) => { const a = man('yeti', 0, 0), b = man(k, 2, 0), W = world([a, b]); for (let i = 0; i < 3; i++) { b.p.x = 2; a.ammo = 3; W.g.kits.attack(a); W.step(0.7); } return b; }; assert.ok(go('titan').buffs.frozen > 0); const y = go('yeti'); assert.equal(y.buffs.frozen, 0); assert.ok(!y.effects.has('chill'));
});
test('traits: thorns, steel, helmet, backstab, half a nap, grows back', () => {
  { const a = man('gallo', 0, 0), b = man('cacto', 1, 0), W = world([a, b]); W.g.kits.attack(a); W.step(0.3); assert.ok(a.hp < 1000); }
  { const b = man('robot', 0, 0), W = world([b, man('croco', 1, 0)]), k = W.g.kits; assert.ok(Math.abs(k.hurt(b, W.g.fighters[1], 100, 'punch') - 0.5) < 1e-9); assert.equal(k.hurt(b, W.g.fighters[1], 100, 'punch'), 1); W.step(4.2); assert.ok(k.hurt(b, W.g.fighters[1], 100, 'punch') < 0.6); }
  { const b = man('buzo', 0, 0), W = world([b, man('cacto', 1, 0)]), k = W.g.kits; assert.ok(k.hurt(b, W.g.fighters[1], 50, 'shot') < k.hurt(b, W.g.fighters[1], 50, 'punch') * 0.55); }
  { const hit = (yaw) => { const a = man('relampago', 0, 0), b = man('titan', 1.4, 0, { yaw }), W = world([a, b]); W.g.kits.attack(a); W.step(0.4); return b.hits[0].d; }; assert.ok(hit(Math.PI / 2) > hit(-Math.PI / 2) * 1.4); }
  { const h = man('hueso', 0, 0), W = world([h]); assert.equal(W.g.kits.koTime(h, 1), 0.5); const m = man('hongo', 0, 0, { hp: 500 }), V = world([m]); m.calm = 0; V.step(2.5); assert.equal(m.hp, 500); V.step(2); assert.ok(m.hp > 510); }
});
test('quick moves have a wait, and it is a taunt while it runs', () => {
  for (const k of keys) { const a = man(k, 0, 0), W = world([a, man('titan', 3, 0)]); assert.equal(W.g.kits.quick(a), false, k + ' at once'); a.kitCd = 0; assert.ok(W.g.kits.quick(a), k); assert.ok(a.kitCd >= 5 && a.kitCd <= 12); assert.equal(W.g.kits.quick(a), false); W.step(1.2); assert.ok(!a.kitQ, k + ' never ends'); }
});
test('belly bump throws the first one he meets; the luchador ends up behind him', () => {
  const a = man('titan', 0, 0), b = man('yeti', 2.5, 0), W = world([a, b]); a.kitCd = 0; W.g.kits.quick(a); W.step(0.6); assert.equal(b.hits.length, 1); assert.ok(b.hits[0].dv.x > 7);
  const r = man('relampago', 0, 0), c = man('titan', 1.5, 0), V = world([r, c]); r.kitCd = 0; V.g.kits.quick(r); V.step(0.4); assert.ok(r.p.x > c.p.x + 0.4 && c.stun > 0 && Math.sin(r.yaw) < -0.9, `${r.p.x} ${c.p.x}`);
});
test('nobody dashes off the edge by himself', () => { for (const k of ['titan', 'relampago', 'croco']) { const a = man(k, 11.2, 0), W = world([a]); a.kitCd = 0; W.g.kits.quick(a); W.step(0.7); assert.ok(a.p.x < 12.2, `${k} ${a.p.x}`); } });
test('a heap of bones cannot be hit; a bubble eats one blow for two friends; mates are left alone', () => {
  const h = man('hueso', 0, 0), b = man('croco', 1, 0, { yaw: -Math.PI / 2 }), W = world([h, b]); h.kitCd = 0; W.g.kits.quick(h); W.g.kits.attack(b); W.step(0.4); assert.equal(h.hits.length, 0); W.step(0.8); assert.ok(b.hits.length === 1);
  const d = man('buzo', 0, 0, { team: 0 }), m = man('cacto', 1.5, 0, { team: 0 }), e = man('croco', 2.4, 0, { team: 1, yaw: -Math.PI / 2 }), V = world([d, m, e], 'teambrawl'); d.kitCd = 0; V.g.kits.quick(d); assert.ok(d.coat && m.coat && !e.coat); V.g.kits.attack(e); V.step(0.3); assert.equal(m.hp, 1000); assert.ok(m.coat.hp < m.coat.max);
  V.g.kits.attack(m); V.step(0.6); assert.equal(d.hits.length, 0);
});
test('what is put down: the little brother shoots, the mushroom heals, a straw man bursts, and all of it goes away', () => {
  { const a = man('cacto', -3, 0), b = man('titan', 1.5, 0), W = world([a, b]); a.kitCd = 0; W.g.kits.quick(a); a.p.x = -9; W.step(3.2); assert.ok(b.hits.length >= 2, b.hits.length); b.p.x = W.g.kits.puts[0].x; b.p.z = W.g.kits.puts[0].z; W.step(0.1); assert.equal(W.g.kits.puts.length, 0); }
  { const a = man('hongo', 0, 0, { hp: 400 }), W = world([a, man('titan', 9, 0)]); a.calm = 0; a.kitCd = 0; W.g.kits.quick(a); W.step(6.5); assert.ok(a.hp > 600 && a.hp < 800, a.hp); assert.equal(W.g.kits.puts.length, 0); }
  { const a = man('calabaza', 0, 0), b = man('titan', 3, 0), W = world([a, b]); a.kitCd = 0; W.g.kits.quick(a); W.step(0.7); assert.ok(a.p.x < -1.2); b.p.x = 0.8; W.step(0.1); assert.equal(b.hits.length, 1); assert.ok(b.effects.has('burn')); assert.equal(W.g.kits.puts.length, 0); }
});
test('ink slows, ice slides, a bandage ties; the yeti laughs at all of it', () => {
  for (const k of ['titan', 'yeti']) { const a = man('pulpo', 0, 0), b = man(k, 0.5, 0), W = world([a, b]); a.kitCd = 0; W.g.kits.quick(a); W.step(0.1); assert.equal(b.effects.has('ink'), k === 'titan'); const f = man('faraon', 0, 0), c = man(k, 3, 0), V = world([f, c]); f.kitCd = 0; V.g.kits.quick(f); V.step(0.5); assert.equal(c.effects.has('wrap'), k === 'titan'); }
  const y = man('yeti', 0, 0), c = man('titan', 1.6, 0), W = world([y, c]); y.kitCd = 0; W.g.kits.quick(y); c.v.x = 3; W.step(0.2); c.v.x = 0; W.step(0.1); assert.ok(c.slip && c.v.x > 2, 'he cannot stop');
});
test('the poses: every style moves the hands, starts and ends near the same place, never a NaN', () => {
  const S = [...new Set(keys.map((k) => KITS[k].atk.style).filter(Boolean)), ...new Set(Object.values(QUICK_ACT))]; for (const style of S) for (const n of [1, 2]) { let far = 0, first = null; for (let t = 0; t <= 0.6; t += 1 / 60) { const P = kitPose({ t, wind: 0.12, dur: 0.6, style, n }); for (const v of [...P.R, ...P.L, P.turn, P.lean]) assert.ok(Number.isFinite(v) && Math.abs(v) < 2.6, style); first ??= P; far = Math.max(far, Math.hypot(...P.R.map((v, i) => v - first.R[i])), Math.abs(P.lean)); } assert.ok(far > 0.12, style); }
});
test('the same twice: two worlds with one seed stay the same', () => { const run = () => { const F = keys.slice(0, 6).map((k, i) => man(k, Math.cos(i) * 2, Math.sin(i) * 2, { slot: i, yaw: i })), W = world(F); for (let i = 0; i < 400; i++) { const f = F[i % 6]; if (f.punchCD <= 0) W.g.kits.attack(f); if (i % 50 === 0) W.g.kits.quick(f); W.step(DT); } return JSON.stringify(F.map((f) => [f.p, f.hp, f.kitCd])); }; assert.equal(run(), run()); });
test('every fighter can be shown on his card: names, lines, pictures and the word on the phone buttons', () => { for (const [k, K] of Object.entries(KITS)) for (const m of ['atk', 'quick']) for (const w of ['name', 'line', 'icon', 'word']) assert.ok(typeof K[m][w] === 'string' && K[m][w], `${k}.${m}.${w}`); });
