// Ported mode rules (modesObjective.js, modesCoop.js) against a fake world: no three.js, no physics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/core/rng.js';
import { makeRules, MODES, MODE_KEYS } from '../src/game/modes.js';
import { TARGET } from '../src/game/modesObjective.js';
import { BOTS, deathPoints } from '../src/game/modesCoop.js';

const fighter = (name, team, x = 0, z = 0) => ({ name, team, alive: true, state: 'normal', lives: 99, pos: { x, y: 1, z }, center() { return { ...this.pos }; }, color: { getHex: () => 0xffffff } });
const ent = (p) => ({ p: { x: p.x, y: p.y ?? 0, z: p.z }, heldBy: null, idleT: 0, hidden: false, dead: false, lost: false, pos() { return this.p; }, reset() { this.p = { ...this.home }; this.heldBy = null; this.resets = (this.resets || 0) + 1; }, remove() { this.dead = true; }, setColor(c) { this.color = c; }, hide(h) { this.hidden = h; } });
function env(points, extra = {}) {
  const e = { layout: { points }, made: [], killed: [], teleported: [], bombs: [], enemiesList: [], gave: [] };
  const mk = (p) => { const x = ent(p); x.home = { ...x.p }; e.made.push(x); return x; };
  Object.assign(e, { flag: (o) => mk(o.pos), ball: (k, p) => mk(p), egg: mk, target: mk, region: () => ({ setColor() {} }), goal: () => {}, inside: () => true,
    give: (f, w) => e.gave.push([f.name, w]), mark: () => {}, teleport: (f, p) => { e.teleported.push(f.name); f.pos = { x: p.x, y: 1, z: p.z }; }, kill: (f) => { e.killed.push(f.name); f.alive = false; },
    dropBomb: (p, t) => e.bombs.push(t), count: () => 0, enemies: () => e.enemiesList, enemiesAlive: () => e.enemiesList.filter((x) => x.alive).length,
    enemy: (cls, p) => { const f = fighter(cls.name, 1, p.x, p.z); f.enemy = true; e.enemiesList.push(f); return f; }, despawn: (f) => { f.alive = false; }, respawn: () => {} }, extra);
  return e;
}
const run = (R, secs, ctx = {}) => { let r; for (let i = 0; i < Math.round(secs * 120) && !r; i++) r = R.step(1 / 120, ctx); return r; };

test('every mode has a label, a kind and its own map', () => {
  assert.equal(MODE_KEYS.length, 36); assert.equal(MODE_KEYS[0], 'feast');      // rooms online send places in this list: new modes go to its end
  assert.deepEqual(MODE_KEYS.slice(32), ['teambrawl', 'classic', 'epic', 'sky']);
  for (const k of MODE_KEYS) assert.ok(MODES[k].map, k);
  for (const k of MODE_KEYS) assert.ok(['ffa', 'team', 'coop'].includes(MODES[k].kind), k);
});

test('Keep Away: the carrier ticks down from 30 once a second and wins at 0; a flag loose 20 s goes home', () => {
  const a = fighter('a'), b = fighter('b');
  const R = makeRules('keepaway', [a, b]); const E = env({ flag: [0, 0, 0] }); R.setup(E);
  R.flag.heldBy = a;
  run(R, 10.05);
  assert.equal(R.remaining.get(a), 20);
  R.flag.heldBy = null; R.flag.idleT = 21; R.step(1 / 120, {});
  assert.equal(R.flag.resets, 1);
  R.flag.heldBy = a;
  assert.equal(run(R, 21).winner, a);
});

test('Chosen One: touching the flag makes you chosen with gloves; killing them passes it on', () => {
  const a = fighter('a', undefined, 0, 0), b = fighter('b', undefined, 5, 0);
  const R = makeRules('chosenone', [a, b]); const E = env({ flag: [0, 0, 0] }); R.setup(E);
  R.step(1 / 120, {});
  assert.equal(R.chosen, a); assert.deepEqual(E.gave[0], ['a', 'gloves']);
  R.onDied(a, b); assert.equal(R.chosen, b);
  R.onDied(b, b); assert.equal(R.chosen, null);       // killed themself: the flag comes back
});

test('CTF: score only with your own flag at home; touching your loose flag returns it', () => {
  const a = fighter('a', 0, -14.4, 0), b = fighter('b', 1, 14.4, 0);
  const R = makeRules('ctf', [a, b]); const E = env({ bases: [[-14.4, 0, 0], [14.4, 0, 0]] }); R.setup(E);
  // a carries red's flag home while blue's flag is away: no score
  R.flags[1].heldBy = a; R.flags[0].p = { x: 0, y: 0, z: 0 };
  b.pos = { x: 30, y: 1, z: 0 };
  R.step(1 / 120, {});
  assert.equal(R.teamScore[0], 0);
  // blue touches its own loose flag: back home at once (touch return time 0)
  a.pos = { x: 0, y: 1, z: 0 }; R.step(1 / 120, {});
  assert.equal(R.flags[0].resets, 1);
  a.pos = { x: -14.4, y: 1, z: 0 }; R.flags[1].heldBy = a; R.step(1 / 120, {});
  assert.equal(R.teamScore[0], 1);
});

test('Conquest: touching converts a flag; a team with no flags cannot respawn; all flags wins', () => {
  const a = fighter('a', 0, 100, 100), b = fighter('b', 1, 100, 100);
  const R = makeRules('conquest', [a, b]); const E = env({ flags: [[-15, 0, 0], [15, 0, 0], [0, 0, -5], [0, 0, 5]] }); R.setup(E);
  assert.deepEqual(R.owner, [0, 1, null, null]);
  a.pos = { x: 15, y: 1, z: 0 }; R.step(1 / 120, {});
  assert.deepEqual(R.owner, [0, 0, null, null]);
  assert.equal(R.canRespawn(b), false);
  a.pos = { x: 0, y: 1, z: -5 }; R.step(1 / 120, {});
  a.pos = { x: 0, y: 1, z: 5 };
  assert.equal(R.step(1 / 120, {}).team, 0);
});

test('Hockey: the puck in goal t scores for team t; score to win 1', () => {
  const a = fighter('a', 0), b = fighter('b', 1);
  const R = makeRules('hockey', [a, b]); const E = env({ flag: [0, 0, 0], goals: [{ x: [10, 12], z: [-2, 2] }, { x: [-12, -10], z: [-2, 2] }] }); R.setup(E);
  assert.equal(R.mask({ bomb: true, grab: true, punch: true }).bomb, false);
  R.puck.p = { x: 11, y: 0.2, z: 0 };
  assert.equal(R.step(1 / 120, {}).team, 0);
});

test('Egg Hunt: max eggs grows 1 / 0.5 / 0.3; a touch scores 1; 60 s ends it', () => {
  const a = fighter('a', undefined, 100, 100);
  const R = makeRules('egghunt', [a], new RNG(7)); const E = env({ eggBox: [[-9, 9], [-6, 6]] }); R.setup(E);
  run(R, 1.1);
  assert.ok(R.maxEggs > 4 && R.maxEggs < 6.5, String(R.maxEggs));
  const e = R.eggs[0]; a.pos = { ...e.pos(), y: 1 }; R.step(1 / 120, {});
  assert.equal(R.score.get(a), 1);
  a.pos = { x: 100, y: 1, z: 100 };
  assert.ok(run(R, 60), 'ends at 60 s');
});

test('Race: regions in order, a jump of more than 2 regions is a shortcut and kills', () => {
  const a = fighter('a', undefined, 0, 0), b = fighter('b', undefined, 0, 0);
  const pts = [[0, 0], [10, 0], [20, 0], [30, 0], [40, 0], [50, 0], [60, 0], [70, 0]];
  const R = makeRules('race', [a, b]); const E = env({ race: pts, raceR: 2 }); R.setup(E);
  a.pos = { x: 10, y: 1, z: 0 }; R.step(1 / 120, {}); assert.equal(R.prog.get(a), 1);
  a.pos = { x: 30, y: 1, z: 0 }; R.step(1 / 120, {}); assert.equal(R.prog.get(a), 3);   // skipped one: allowed
  b.pos = { x: 40, y: 1, z: 0 }; R.step(1 / 120, {}); assert.deepEqual(E.killed, ['b']);
});

test('Target Practice: bullseye 10 + 2 x streak (max +20), rings 4 and 2; a blast with no bullseye ends the streak', () => {
  const a = fighter('a');
  const R = makeRules('targets', [a]); const E = env({ targetBox: { center: [0, 0, 0], rx: 5, rz: 5 } }); R.setup(E);
  assert.equal(R.targets.length, 3);
  const hit = (d) => { const t = R.targets[0].p; R.onExplode({ x: t.x + d, y: 0, z: t.z }, a); };
  hit(0); hit(0); hit(0);
  assert.equal(R.score.get(a), 10 + 12 + 14);
  hit(TARGET.r2); assert.equal(R.streak.get(a), 0);
  assert.equal(R.score.get(a), 36 + 4);
});

test('bot classes and death points come from spazbot.py', () => {
  assert.equal(BOTS.ChargerBot.mult, 2); assert.equal(BOTS.TriggerBot.bomb, 'impact'); assert.equal(BOTS.StickyBot.throwRate, 2);
  assert.equal(deathPoints(BOTS.BrawlerBotPro, true), 20); assert.equal(deathPoints(BOTS.BomberBot, false), 5);
});

test('Onslaught: wave 1 is one BomberBotLite per player at the 195 degree side, appearing after 3.973 s', () => {
  const ps = [fighter('a', 0), fighter('b', 0)];
  const R = makeRules('onslaught', ps); const E = env({ ring: { center: [0, 0, 0], a: 8, b: 6.4 } }); R.setup(E);
  run(R, 1.01);
  assert.equal(R.wave, 1); assert.equal(R.queue.length, 2);
  run(R, 5.0);                                  // 0.5 + 3.973 s and 0.2 s later
  assert.equal(E.enemiesList.length, 2); assert.ok(E.enemiesList.every((f) => f.name === 'BomberBotLite' && f.pos.z < 0 && f.pos.x < 0));
});

test('Last Stand: type weights grow by increase, which grows by dincrease', () => {
  const R = makeRules('laststand', [fighter('a', 0)], { next: () => 0.01 });
  const pro = R.types.find(([c]) => c === BOTS.BomberBotPro)[1];
  R._pick(); R._pick();
  assert.ok(Math.abs(pro.r - (0.05 + 0.051)) < 1e-9);
});

test('Runaround: a bot at the end costs a life', () => {
  const R = makeRules('runaround', [fighter('a', 0)]);
  const E = env({ botStart: [-15, 0, 0], goal: { c: [15, 0, 0], r: 2 }, paths: [[[-15, 0], [15, 0]], [[-15, 0], [15, 0]], [[-15, 0], [15, 0]]] }); R.setup(E);
  const bot = E.enemy(BOTS.BomberBot, { x: 15, z: 0 });
  R.step(1 / 120, {});
  assert.equal(R.livesLeft, 9); assert.equal(bot.alive, false);
});
