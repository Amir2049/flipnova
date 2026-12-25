// The arenas of the fight and their machines: rules only, no picture, no physics engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES, VENUE_KEYS, venueLayout } from '../src/game/venues.js';
import { makeMachine, WHAT_KO, WHAT_SELF } from '../src/game/machines.js';
import { ArenaShape } from '../src/game/arenaShape.js';
import { ARENAS, MODES, sides } from '../src/game/modeCatalog.js';
import { TeamBrawl } from '../src/game/modes.js';
const DT = 1 / 60, RX = VENUES.ring.M.x - 0.35;
function man(slot, x, z, o = {}) { const p = { x, y: 0.7, z }, v = { x: 0, y: 0, z: 0 }; return { slot, name: 'P' + slot, alive: true, state: 'normal', grounded: true, lives: 2, hp: 1000, stun: 0, stats: {}, lastHitT: -9, p, v, body: { translation: () => p, linvel: () => v, setLinvel: (w) => Object.assign(v, w) }, hits: [], takeHit(d, dv, by, how, q) { this.hits.push({ d, dv, by, how, q }); this.hp -= d; if (by) { this.lastHitBy = by; this.lastHitT = 0; } }, ...o }; }
function world(id, fighters) { const S = VENUES[id], K = makeMachine(S, new ArenaShape(venueLayout(id))), g = { time: 0, fighters, items: { list: [] }, rng: { next: () => 0.4 } }; for (const f of fighters) f.game = g; const ev = []; return { K, g, ev, run(s, each) { for (let i = 0; i < s * 60; i++) { g.time += DT; K.step(DT, g); each?.(g.time); ev.push(...K.drain()); } } }; }

test('every arena: a name, a rule short enough to read, spawns, props and buttons on solid ground', () => {
  assert.equal(VENUE_KEYS.length, 7); for (const id of ARENAS) assert.ok(VENUES[id] || id === 'gran', id);
  for (const id of VENUE_KEYS) { const V = VENUES[id], L = venueLayout(id), S = new ArenaShape(L); assert.ok(V.rule.length <= 100, `${id}: ${V.rule.length} letters`); assert.equal(L.spawns.length, 4); assert.ok(!L.slabs, id + ' has a solid floor'); for (const p of [...L.spawns, ...L.dynamic.map((d) => d.pos), ...(V.M.buttons || []).map(([x, z]) => [x, 0, z])]) assert.ok(S.edgeDistance(p[0], p[2]) > 0.5, `${id} ${p}`); }
});
test('nobody is hurt by a machine that nobody touched in the first four seconds', () => { for (const id of VENUE_KEYS) { const L = venueLayout(id), F = L.spawns.map((s, i) => man(i, s[0], s[2])), W = world(id, F); W.run(4); for (const f of F) assert.equal(f.hits.length, 0, id); } });
test('the ropes throw a runner back and make his next punch a lariat; a body hit hard goes over the top', () => {
  const f = man(0, RX, 0), W = world('ring', [f]); f.v.x = 5; W.run(DT); assert.ok(f.v.x < -8, `${f.v.x}`); assert.ok(f.ropeT > W.g.time); assert.equal(W.ev[0].type, 'rope');
  let up = 0; const b = man(1, RX, 1, { state: 'ko', center: () => ({ x: RX, y: 0.8, z: 1 }), ragdoll: { active: true, pinned: false, velocity: () => ({ x: 9, y: 1, z: 0 }), applyImpulseAll: (v) => { up += v.y; } } }), X = world('ring', [b]); X.run(DT); assert.ok(up > 5); assert.equal(X.ev[0].type, 'over');
  const s = man(2, RX, 0), Y = world('ring', [s]); Y.K.hurry(DT); s.v.x = 5; Y.run(DT); assert.equal(s.v.x, 5, 'sudden death: the ropes are down');
});
test('the train: a button calls it, it warns, it hits who stands on the track and the caller gets the credit', () => {
  const a = man(0, ...VENUES.station.M.buttons[0]), b = man(1, 1, -0.3), c = man(2, 1, 3), W = world('station', [a, b, c]); W.run(1.2); assert.equal(W.ev[0].type, 'bell'); assert.equal(b.hits.length, 0, 'still warning'); assert.ok(W.K.bad(1, -0.3)); assert.equal(W.K.bad(1, 3), null); W.run(3); assert.equal(b.hits.length, 1); assert.equal(b.hits[0].by, a); assert.equal(b.hits[0].how, 'machine'); assert.equal(c.hits.length, 0); assert.equal(b.lastWhat, 'train');
});
test('the wrecking ball goes where it is punched, hits harder the faster it is, never the one who sent it', () => {
  const a = man(0, -1.6, 0), b = man(1, 2.6, 0), W = world('yard', [a, b]); assert.ok(W.K.hit(a, 0, 0, 0.7, { x: 1, z: 0 })); W.run(0.6); assert.equal(b.hits.length, 1); assert.equal(b.hits[0].by, a); assert.ok(b.hits[0].dv.x > 5); assert.equal(a.hits.length, 0); assert.equal(W.K.hit(a, -5, 0, 0.7, { x: 1, z: 0 }), false, 'too far to reach');
});
test('pinball: a soft bounce for who walks, a kick for who is knocked; the flipper throws to the back', () => {
  const [bx, bz] = VENUES.pinball.M.bumpers[2], a = man(0, bx - 1.1, bz), W = world('pinball', [a]); W.run(DT); assert.equal(a.hits.length, 0); assert.ok(a.v.x < -4); const b = man(1, bx - 1.1, bz, { stun: 1 }), X = world('pinball', [b]); X.run(DT); assert.equal(b.hits.length, 1);
  const c = man(0, VENUES.pinball.M.flip.x - 1.5, VENUES.pinball.M.flip.z), Y = world('pinball', [c]); Y.run(0.1); assert.equal(c.hits.length, 0, 'it cocks first'); Y.run(0.3); assert.ok(c.hits[0].dv.z < -5 && c.hits[0].dv.y > 7);
});
test('the bull runs where he is slapped, roughly at somebody is enough, and then he is dizzy', () => {
  const a = man(0, 0, VENUES.bull.M.home - 1.4), b = man(1, 0.8, VENUES.bull.M.home + 5.1), W = world('bull', [a, b]); assert.ok(W.K.hit(a, 0, VENUES.bull.M.home, 0.6, { x: 0, z: 1 })); W.run(1); assert.equal(b.hits.length, 1); assert.equal(b.hits[0].by, a); assert.equal(a.hits.length, 0); W.run(1); assert.ok(['dizzy', 'graze'].includes(W.K.phase)); assert.ok(W.K.shape.edgeDistance(W.K.x, W.K.z) > 0.4, 'he never falls off');
});
test('a cannon fires a moment after the punch and then rests; the kraken shows where it will hit', () => {
  const G = VENUES.ship.M.guns[0], a = man(0, G.x, G.z + 0.8), W = world('ship', [a]); assert.ok(W.K.hit(a, G.x, G.z, 0.6, { x: 1, z: 0 })); const y = W.K.guns[0].yaw, b = man(1, G.x + Math.sin(y) * 7, G.z + Math.cos(y) * 7); b.game = W.g; W.g.fighters.push(b); W.run(0.2); assert.equal(b.hits.length, 0); W.run(1); assert.equal(b.hits.length, 1); assert.equal(b.hits[0].by, a); W.K.hit(a, G.x, G.z, 0.6, { x: 1, z: 0 }); assert.equal(W.K.guns[0].fuse, 0, 'it rests');
  const s = man(0, 2, 2), X = world('ship', [s]); X.run(VENUES.ship.M.arm.first + 1); assert.ok(X.K.bad(2, 2)); assert.equal(s.hits.length, 0); X.run(1); assert.equal(s.hits.length, 1);
});
test('a stamp comes down after its button and flattens who stands under it', () => { const M = VENUES.factory.M, a = man(0, ...M.buttons[0]), b = man(1, M.stamps[0].x + 0.2, M.stamps[0].z), W = world('factory', [a, b]); W.run(0.3); assert.equal(b.hits.length, 0); W.run(0.4); assert.equal(b.hits.length, 1); assert.equal(b.hits[0].by, a); assert.ok(b.squashT > 0.5); });
test('sudden death: every machine rests less', () => { for (const [id, ev] of [['station', 'bell'], ['yard', 'creak'], ['pinball', 'launch'], ['bull', 'look'], ['ship', 'arm'], ['factory', 'warn']]) { const n = (rush) => { const W = world(id, [man(0, 0.2, 2.2)]); W.run(60, () => { if (rush) W.K.hurry(DT); }); return W.ev.filter((e) => e.type === ev).length; }; assert.ok(n(true) > n(false), `${id}: ${n(true)} against ${n(false)}`); } });
test('the same punches give the same match: no machine asks for real chance', () => { for (const id of VENUE_KEYS) { const go = () => { const F = venueLayout(id).spawns.map((s, i) => man(i, s[0] * 0.4, s[2] * 0.4)), W = world(id, F); W.run(30); return JSON.stringify([W.ev.map((e) => e.type), F.map((f) => f.hp)]); }; assert.equal(go(), go(), id); } });
test('whatever a machine does has a line for the winner feed', () => { for (const w of ['train', 'ball', 'bumper', 'flipper', 'steel', 'bull', 'cannon', 'kraken', 'stamp']) { assert.ok(WHAT_KO[w][1].includes('{a}') && WHAT_KO[w][1].includes('{b}')); assert.ok(WHAT_SELF[w][1].includes('{b}')); } });
test('2 VS 2: the round ends with a team; time up: the healthier one', () => {
  const F = [0, 1, 2, 3].map((i) => man(i, 0, 0, { team: i % 2 })), R = new TeamBrawl('teambrawl', F); assert.equal(MODES.teambrawl.kind, 'team'); assert.equal(R.step(DT, {}), undefined); F[1].hp = 300; assert.equal(R.step(DT, { timeUp: true }).team, 0); for (const i of [0, 2]) { F[i].alive = false; F[i].lives = 0; } const r = R.step(DT, {}); assert.equal(r.team, 1); assert.equal(r.winner, F[3]);
});
test('2 VS 2: two people stand together, wherever they sit; apart, alone, three and four people: always two and two', () => {
  const P = (s) => [...s].map((c) => ({ isBot: c === 'b' })), T = (s, apart) => sides(P(s), apart).join('');
  assert.equal(T('mmbb'), '0011'); assert.equal(T('bmbm'), '1010'); assert.equal(T('mbbm'), '0110'); assert.equal(T('mmbb', true), '0101'); assert.equal(T('mbbb'), '0011'); assert.equal(T('mmmb'), '0101'); assert.equal(T('mmmm'), '0101'); assert.equal(T('bbbb'), '0101');
});
test('2 VS 2: the mates start side by side, each team on its own half', () => {
  const F = [0, 1, 2, 3].map((i) => man(i, 0, 0, { team: i < 2 ? 0 : 1 })), R = new TeamBrawl('teambrawl', F); for (const id of VENUE_KEYS) { const S = venueLayout(id).spawns.map(([x, y, z]) => ({ x, y, z })), at = F.map((f) => R.start(f, S)); assert.equal(new Set(at).size, 4); assert.ok(at[0].x < 0 && at[1].x < 0 && at[2].x > 0 && at[3].x > 0, id); }
});
test('the springs stand on solid ground, away from the machine and the places where fighters start', () => { for (const id of VENUE_KEYS) { const V = VENUES[id], L = venueLayout(id), S = new ArenaShape(L); assert.equal(V.pads.length, 2); for (const [x, z] of V.pads) { assert.ok(S.edgeDistance(x, z) > 1.1, `${id} ${x},${z}: ${S.edgeDistance(x, z)}`); for (const p of [...L.spawns, ...L.dynamic.map((d) => d.pos), ...(V.M.buttons || []).map(([a, b]) => [a, 0, b]), ...(V.M.bumpers || []).map(([a, b]) => [a, 0, b]), ...(V.M.stamps || []).map((s) => [s.x, 0, s.z]), ...(V.M.guns || []).map((s) => [s.x, 0, s.z])]) assert.ok(Math.hypot(p[0] - x, p[2] - z) > 1.7, `${id}: a spring at ${x},${z} next to ${p}`); } } });
