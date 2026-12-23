import { test } from 'node:test'; import assert from 'node:assert/strict'; import { STAGES } from '../src/game/stages.js';
import fs from 'node:fs';
import { GiantRoad, ROAD, BOSSES, medalOf } from '../src/game/road.js';
import { RoadBook } from '../src/game/roadBook.js';
import { COL } from '../src/game/colossus.js';
import { EffectSet } from '../src/game/effects.js';
import { RNG } from '../src/core/rng.js';
const dt = 1 / 120, R = 10, N = (c) => BOSSES.findIndex((b) => b.char === c);
/** a round table, hunters at the rim, the giant in the middle looking at +z */
function world(boss = 0, hunters = 1, seed = 3) {
  const body = (i, o) => ({ slot: i, name: 'P' + i, alive: true, state: 'normal', grounded: true, airT: 0, hp: 1000, invuln: 0, stun: 0, yaw: 0, stats: { damage: 0 }, sig: { cd: 5, phase: null }, effects: new EffectSet(), team: 0, center() { return { ...this.p }; }, ...o });
  const F = Array.from({ length: hunters }, (_, i) => body(i, { p: { x: Math.sin(i * 1.57) * 8, y: 0.65, z: Math.cos(i * 1.57) * 8 } })); F.push(body(hunters, { boss: true, team: 1, p: { x: 0, y: 1, z: 0 } }));
  const calls = [], mobs = [], env = { layout: {}, inside: (x, z, m = 0) => Math.hypot(x, z) <= R - m, edge: (x, z) => R - Math.hypot(x, z), home: () => [0, 0], well: () => ({ x: 9, y: 0, z: 0 }), floor: (x, y, z, len) => (Math.hypot(x, z) <= R && y >= 0 && y - len <= 0 ? 0 : null),
    rim: (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l * R, z: z / l * R, nx: x / l, nz: z / l }; }, shock: (f, S) => calls.push(['shock', f.slot, S.what]), fall: (f) => calls.push(['fall', f.slot]), prick: (by) => calls.push(['prick', by.slot]),
    mobs: () => mobs, mob: (M, p) => { const m = body(9 + mobs.length, { enemy: true, botCls: M, p: { x: p.x, y: 0.4, z: p.z } }); mobs.push(m); return m; }, tide: (f, s) => calls.push(['tide', s]), spores: () => calls.push(['spores']), spines: () => calls.push(['spines']), bomb: () => calls.push(['bomb']), pull: () => calls.push(['pull']) };
  const g = new GiantRoad('giantroad', F, new RNG(seed), { boss }); g.setup(env); const B = g.boss, log = [];
  const run = (s, each) => { for (let t = 0; t < s; t += dt) { each?.(); const r = g.step(dt); log.push(...g.drain()); if (r) return r; } return null; };
  const hit = (n = 1, by = F[0], cause = 'blast') => { for (let i = 0; i < n; i++) g.onHit(B, by, COL.per * COL.armor / ROAD.soft * 1.001, cause); };
  return { g, F, B, H: F.slice(0, -1), env, calls, mobs, log, run, hit, ev: (t) => log.filter((e) => e.type === t) };
}

test('road: thirteen different giants, each on his own island, each with one line that says it and three stages', () => {
  assert.equal(BOSSES.length, 13); assert.equal(new Set(BOSSES.map((b) => b.char)).size, 13); assert.equal(new Set(BOSSES.map((b) => b.map)).size, 13);
  for (const b of BOSSES) { assert.ok(b.map === 'gran' || STAGES[b.map] || fs.existsSync(new URL(`../src/game/maps/${b.map}.json`, import.meta.url)), b.map); assert.equal(b.p.length, 3); assert.ok(b.how.length < 68, b.char + ': ' + b.how.length); assert.ok(b.p[1].line && b.p[2].line); }
  for (let i = 1; i < 13; i++) assert.ok(BOSSES[i].skill > BOSSES[i - 1].skill, 'they get better'); assert.equal(BOSSES[12].char, 'titan');
});
test('road: he starts as the giant, with more clay the more of you there are', () => {
  const n = [1, 2, 3].map((h) => { const { g, B } = world(0, h); assert.ok(B.colossus); assert.equal(g.giant, B); assert.equal(g.n(B), g.max); return g.max; }); assert.ok(n[0] < n[1] && n[1] < n[2]); assert.ok(n[1] < 2 * n[0], 'two are better off than one');
});
test('road: friends do not cost each other clay, he does', () => {
  const { g, H } = world(0, 2); g.onHit(H[0], H[1], 900, 'punch'); assert.equal(g.n(H[0]), COL.start); g.onHit(H[0], g.boss, COL.per * 2.2, 'punch'); assert.ok(g.n(H[0]) <= COL.start - 2);
});
test('road: his clay lies there, then crawls home, unless you were quicker', () => {
  const { g, B, H, hit, run, ev } = world(N('cacto')), was = g.n(B); hit(3); assert.equal(g.n(B), was - 3); run(3); for (const l of g.lumps) { l.x = 0; l.z = 3; } run(ROAD.crawl - 3.3); assert.equal(g.n(B), was - 3, 'it waits first');
  run(4); assert.equal(g.n(B), was); assert.equal(ev('home').length, 3); hit(3); run(1.2); const n = g.n(H[0]); g.lumps = g.lumps.filter((l) => l.from === B.slot); for (const l of g.lumps) { l.x = H[0].p.x; l.z = H[0].p.z - 0.3; } run(1); assert.equal(g.n(H[0]), n + 3); assert.equal(g.n(B), was - 3);
});
test('road: at two thirds he roars, nothing touches him for a moment, and that third is gone for good', () => {
  const { g, B, hit, run, ev, calls } = world(N('cacto')); hit(Math.ceil(g.max / 3)); run(0.05); assert.equal(g.phase, 1); assert.equal(ev('phase')[0].line, BOSSES[N('cacto')].p[1].line); assert.ok(calls.some((c) => c[2] === 'roar')); const n = g.n(B); hit(4); assert.equal(g.n(B), n);
  run(ROAD.rage + 0.1); for (const l of g.lumps) { l.x = 0; l.z = 2; l.landed = true; l.vx = l.vz = l.vy = 0; } run(ROAD.crawl + 4); assert.equal(g.n(B), Math.floor(g.max * 2 / 3), 'no more than that comes back');
});
test('road: the cactus hurts the fist from the front, not from behind and not a bomb', () => {
  const { g, B, H, hit, calls, ev, run } = world(N('cacto')), was = g.n(B); H[0].p = { x: 0, y: 0.6, z: 1.4 }; hit(1, H[0], 'punch'); assert.equal(g.n(B), was); assert.deepEqual(calls.at(-1), ['prick', 0]); hit(1); assert.equal(g.n(B), was - 1); H[0].p.z = -1.4; hit(1, H[0], 'punch'); assert.equal(g.n(B), was - 2); run(dt); assert.equal(ev('thorns').length, 1);
});
test('road: ice first, and fists are a poor way to break it', () => {
  const { g, B, H, hit, run, ev } = world(N('yeti')), was = g.n(B); hit(2, H[0], 'punch'); assert.equal(g.shell, 1.5); hit(1); assert.equal(g.n(B), was); hit(1); run(dt); assert.equal(ev('cracked').length, 1); assert.ok(B.stun > 1); assert.equal(g.n(B), was); hit(2); assert.equal(g.n(B), was - 2);
});
test('road: the robot is steel until his big move is over', () => {
  const { g, B, hit, run, ev } = world(N('robot')), was = g.n(B); hit(4); const cold = was - g.n(B); assert.ok(cold <= 2, 'steel: ' + cold); run(1.5); B.sig.phase = 'go'; run(0.5); B.sig.phase = null; run(0.05); assert.equal(ev('steam').length, 1); const n = g.n(B); hit(4); assert.ok(n - g.n(B) >= 6, 'steam: ' + (n - g.n(B)));
});
test('road: twenty lumps make you a giant for ten seconds, and it can happen again', () => {
  const { g, H, run, ev } = world(0, 2); const C = g.clay.get(H[0]); while (C.n < COL.target) C.add(-1); run(ROAD.grow + 0.1); assert.ok(H[0].colossus); assert.equal(ev('power').length, 1); assert.ok(g.boss.colossus, 'two giants at once'); run(ROAD.power + 0.1); assert.ok(!H[0].colossus); assert.equal(g.n(H[0]), ROAD.after); assert.equal(ev('unpower').length, 1);
  while (C.n < COL.target) C.add(-1); run(ROAD.grow + 0.1); assert.ok(H[0].colossus);
});
test('road: the edge costs him, never the fight; down to nothing is the end, and the clock is the medal', () => {
  const { g, B, H, hit, run } = world(N('cacto')), was = g.n(B); B.lastPos = { x: 0, y: -3, z: 11 }; g.onDied(B, H[0]); assert.equal(g.n(B), was - Math.max(2, Math.round(was * ROAD.fall))); assert.equal(g.backIn(B), ROAD.back); g.onSpawned(B); assert.ok(B.colossus);
  let r = null; for (let i = 0; i < 40 && !r; i++) { hit(3); r = run(0.5); } assert.ok(r.won); assert.equal(r.boss, N('cacto')); assert.equal(r.winner, H[0]); assert.equal(r.medal, 3); assert.equal(r.rest, 0); assert.equal(H[0].stats.toppled, 1);
  assert.deepEqual([0.5, 0.4, 0.39, 0.2, 0.19, 0].map(medalOf), [3, 3, 2, 2, 1, 1]);
});
test('road: when the time is up he is gone, and you are told how close it was', () => {
  const { g, B, hit, run, ev } = world(N('cacto')); hit(4); g.lumps.length = 0; const r = run(ROAD.time + 0.1); assert.equal(r.won, false); assert.equal(r.medal, 0); assert.equal(r.rest, g.max - 4); assert.equal(r.of, g.max); assert.equal(ev('halfminute').length, 1); assert.equal(ev('clock').length, 9); assert.equal(g.n(B), r.rest);
});
test('road: the skeleton falls apart once; leave him his bones and he stands up, take them and he does not', () => {
  for (const take of [true, false]) {
    const { g, B, hit, run, ev, H } = world(N('hueso')); let r = null; for (let i = 0; i < 40 && !g.apart; i++) { hit(3); r = run(0.5); if (!g.apart) g.lumps.length = 0; } assert.equal(r, null, 'not beaten yet'); assert.equal(ev('apart').length, 1); assert.ok(!B.colossus);
    if (take) g.lumps.length = 0; else { run(1.5); for (const l of g.lumps) { l.x = 0; l.z = 0.3; } g.P.crawl = 0; } r = run(ROAD.apart + 0.2); if (take) assert.ok(r?.won); else { assert.equal(r, null); assert.ok(B.colossus); assert.ok(g.n(B) >= 4); r = null; for (let i = 0; i < 40 && !r; i++) { hit(3); r = run(0.5); } assert.ok(r.won, 'the second time is the last'); assert.equal(ev('apart').length, 1); } assert.equal(H[0].alive, true);
  }
});
test('road: a chick carries his clay home; stop it and it is yours', () => {
  const { g, B, hit, run, mobs, ev } = world(0); hit(Math.ceil(g.max / 3)); run(1.8); assert.equal(mobs.length, 1); const m = mobs[0], n = g.n(B); g.lumps.splice(2); for (const l of g.lumps) { l.x = 4; l.z = 4; l.y = 0.16; l.landed = true; l.vx = l.vy = l.vz = 0; } m.p = { x: 4, y: 0.4, z: 4 }; run(1); assert.equal(m.load, 2); assert.equal(ev('stolen').length, 2);
  m.lastPos = { ...m.p }; g.onDied(m, g.hunters[0]); assert.equal(g.lumps.length, 3, 'both, and one of its own'); assert.equal(g.n(B), n); g.lumps.splice(0); m.load = 2; m.p = { x: 0.5, y: 0.4, z: 0 }; run(0.05); assert.ok(g.n(B) >= n && !m.load);
});
test('road: every rule does its thing, for every giant, to the end of the clock, the same way twice', () => {
  for (let b = 0; b < 13; b++) {
    const play = () => { const w = world(b, 2, 11); let k = 0; const r = w.run(ROAD.time + 1, () => { if (++k % 40 === 0 && k < 7000) w.hit(1, w.H[k % 2]); if (k === 7000 && w.g.phase < 2) { w.g.phase = 1; w.g.clay.get(w.B).skin.length = 0; w.g.clay.get(w.B).own = Math.floor(w.g.max / 3); } if (k % 700 === 0) w.B.sig.phase = 'go'; if (k % 700 === 60) w.B.sig.phase = null; }); return { s: JSON.stringify([r.won, r.left, r.rest, w.log.map((e) => e.type), w.calls]), w, r }; };
    const A = play(); assert.equal(A.s, play().s, BOSSES[b].char); const seen = new Set([...A.w.calls.map((c) => c[0]), ...A.w.log.map((e) => e.type)]), P = Object.assign({}, ...BOSSES[b].p); for (const [key, ev] of [['mobs', 'mob'], ['spores', 'spores'], ['spines', 'spines'], ['tide', 'tide'], ['rain', 'bomb'], ['whirl', 'pull'], ['heat', 'steam'], ['shell', 'cracked']]) if (P[key]) assert.ok(seen.has(ev), BOSSES[b].char + ' ' + ev);
  }
});
test('road book: one after the other, the best medal stays, midnight for gold, and a broken save loses nothing', () => {
  const m = new Map(), S = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, A = new RoadBook(S); assert.deepEqual([A.open(0), A.open(1), A.next, A.beaten], [true, false, 0, 0]);
  assert.deepEqual(A.won(0, 1, 5), { first: true, better: true, night: false }); assert.ok(A.open(1) && !A.open(2)); assert.equal(A.next, 1); assert.deepEqual(A.won(0, 3, 44), { first: false, better: true, night: true }); assert.ok(A.night('gallo') && !A.night('hongo')); assert.deepEqual(A.won(0, 1, 2), { first: false, better: false, night: false }); assert.equal(A.medal(0), 3); assert.equal(A.d.left[0], 44);
  A.tried(1); A.tried(1); assert.equal(A.mercy(1), 1); A.tried(1, true); assert.equal(A.mercy(1), 0); for (let i = 0; i < 30; i++) A.tried(2); assert.equal(A.mercy(2), 4); const B = new RoadBook(S); assert.equal(B.medal(0), 3); assert.equal(B.d.tries[1], 3); m.set('mayhem.road', '{"v":1,"medal":[3'); assert.equal(new RoadBook(S).medal(0), 3, 'from the copy'); m.set('mayhem.road', JSON.stringify({ v: 1, medal: [9, -4, 'x', null, 2.7] })); const C = new RoadBook(S); assert.deepEqual(C.d.medal.slice(0, 5), [3, 0, 0, 0, 2]); assert.equal(new RoadBook(null).next, 0);
});
test('road: in the last third his head comes off without costing him clay, and his own move is three times as bad for him', () => {
  const { g, B, F, hit, run, ev } = world(0), a = F[0]; let n = 0; while (g.phase < 2 && n++ < 400) { hit(1); run(0.1); } assert.equal(g.phase, 2); const lies = () => g.heads.of(B); const c0 = g.n(B); n = 0; while (!lies() && n++ < 60) run(0.1);
  assert.ok(lies()?.big); assert.equal(lies().k, 0); assert.ok(g.n(B) >= c0, 'it is not made of his clay'); assert.equal(ev('headoff').length >= 1, true); run(1); B.invuln = 0;
  a.bigT = -9; let m = g.n(B); hit(1, a, 'sig'); const plain = m - g.n(B); g.clay.get(B).loose = 0; a.bigT = g.heads.t + 3; m = g.n(B); hit(1, a, 'sig'); const own = m - g.n(B); assert.ok(plain >= 1 && own >= 2 * plain && own <= 3 * plain + 1, `${plain} and ${own}`);
});
