// The flying rule and the steps that open the game: render-free
import test from 'node:test'; import assert from 'node:assert/strict';
import { Slapstick, WOBBLE } from '../src/game/slapstick.js';
import { Steps, STEPS, ALL_OPEN, open } from '../src/game/steps.js';
const man = (x, z, o = {}) => ({ name: 'M' + x, alive: true, state: 'normal', hp: 1000, yaw: 0, def: { mass: 1 }, stats: {}, p: { x, y: 0, z }, body: { translation() { return { ...this._p }; }, _p: { x, y: 0, z } }, ...o });
const world = (F, S = {}) => { const g = { time: 10, settings: { mode: 'elimination', ...S }, match: { rules: {} }, fighters: F, stunts: { fly: [] } }; g.slap = new Slapstick(g); g.slap.reset(); return g; };
const hit = (g, f, a, d, dv = { x: 2, y: 0, z: 0 }, how = 'punch') => { f.hp = Math.max(0, f.hp - d); return g.slap.blow(f, a, d, dv, how); };
test('blows add up: stars first, then he flies, and it starts again', () => {
  const a = man(0, 0), b = man(1, 0), g = world([a, b]); assert.equal(hit(g, b, a, 90), null); assert.ok(!g.slap.dizzy(b)); assert.equal(hit(g, b, a, 90), null); assert.ok(g.slap.dizzy(b));
  const L = hit(g, b, a, 90); assert.ok(L && L.dv.x > 8 && L.dv.y > 4 && L.ko > 0); assert.ok(!g.slap.dizzy(b)); assert.equal(g.stunts.fly.length, 1); assert.equal(hit(g, b, a, 400), null, 'nothing counts right after'); });
test('one huge blow is not enough, two are; a breather clears the stars', () => {
  const a = man(0, 0), b = man(1, 0), g = world([a, b]); assert.equal(hit(g, b, a, 300), null); for (let i = 0; i < 300; i++) { g.time += 1 / 60; g.slap.step(1 / 60); } assert.equal(b.wob, 0); assert.equal(hit(g, b, a, 300), null); assert.ok(hit(g, b, a, 60)); });
test('the weaker, the farther; the heavier, the shorter; the last blow always throws him', () => {
  const far = (hp, mass) => { const a = man(0, 0), b = man(1, 0, { hp, def: { mass } }), g = world([a, b]); hit(g, b, a, 130); return hit(g, b, a, 130).dv.x; }; assert.ok(far(400, 1) > far(1000, 1) + 2); assert.ok(far(1000, 1.6) < far(1000, 1));
  const a = man(0, 0), b = man(1, 0, { hp: 30 }), g = world([a, b]); assert.ok(hit(g, b, a, 40)); });
test('a pull throws him the way he is pulled, a blow without a direction away from whoever gave it', () => {
  const a = man(0, 0), b = man(1, 0), g = world([a, b]); hit(g, b, a, 200); assert.ok(hit(g, b, a, 200, { x: -3, y: 0, z: 0 }).dv.x < 0); g.time += 5; b.hp = 1000; hit(g, b, a, 200); assert.ok(hit(g, b, a, 200, { x: 0, y: 0, z: 0 }).dv.x > 0); });
test('a blast makes a ball of him, spikes and pies do not count, and other modes have none of it', () => {
  const a = man(0, 0), b = man(1, 0), g = world([a, b]); assert.equal(hit(g, b, a, 500, { x: 9, y: 5, z: 0 }, 'blast'), null); assert.equal(g.stunts.fly.length, 1); hit(g, b, a, 200, undefined, 'spikes'); assert.equal(b.wob, 0);
  for (const S of [{ mode: 'koth' }, { slapstick: false }]) { const h = world([a, b], S); b.hp = 1000; hit(h, b, a, 300); assert.equal(hit(h, b, a, 300), null); } });
test('whoever is bowled over bowls on, but not for ever', () => { const a = man(0, 0), b = man(1, 0), c = man(2, 0), d = man(3, 0), g = world([a, b, c, d]); g.slap._ball(b, a, 0); const J = g.stunts.fly[0]; g.slap.bowled(J, c); assert.equal(g.stunts.fly.length, 2); g.slap.bowled(g.stunts.fly[1], d); assert.equal(g.stunts.fly.length, WOBBLE.chain); });
test('the first fight is only the fight; a win opens one thing, two losses too; all or nothing can be chosen', () => {
  let box = null; const S = { getItem: () => box, setItem: (k, v) => { box = v; } }, s = new Steps(S); assert.equal(s.level, 0); for (const k of STEPS) assert.ok(!open({ step: 0 }, k.k)); assert.ok(open({}, 'cards'), 'checks and mini games have everything');
  assert.equal(s.played(false), null); assert.equal(s.played(false).k, STEPS[0].k); assert.equal(s.played(true).k, STEPS[1].k); assert.equal(new Steps(S).level, 2); assert.ok(open({ step: 2 }, STEPS[1].k) && !open({ step: 2 }, STEPS[2].k));
  s.set('all'); assert.equal(s.level, ALL_OPEN); assert.equal(s.played(true), null); s.set('none'); assert.equal(s.level, 0); s.set('steps'); for (let i = 0; i < 9; i++) s.played(true); assert.equal(s.level, ALL_OPEN); assert.equal(s.played(true), null); });
test('a broken memory starts from the beginning', () => { for (const v of ['{', '{"n":-4}', '{"n":"x"}', 'null']) assert.equal(new Steps({ getItem: () => v, setItem() {} }).level, 0); });
