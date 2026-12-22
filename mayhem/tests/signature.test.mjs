import { test } from 'node:test'; import assert from 'node:assert/strict';
import { SigState, SIG, SIGNATURES } from '../src/game/signature.js';
import { PERSONA, LOSE, JUMP, clipOf } from '../src/game/moves.js';
import { EXPR, FACES, SYMBOLS, FaceDirector } from '../src/game/expressions.js';

const CAST = ['titan', 'relampago', 'cacto', 'yeti', 'robot', 'hueso', 'croco', 'gallo', 'hongo', 'pulpo', 'buzo', 'faraon', 'calabaza'];
const run = (q, sec, inp) => { const ev = []; for (let t = 0; t < sec; t += 1 / 120) { const e = q.step(1 / 120, { held: false, ok: true, can: true, dur: 0.6, ...inp }); if (e) ev.push(e); } return ev; };

test('signature: a tap never starts it, holding does, letting go fires, then he waits', () => {
  const q = new SigState(); q.cd = 0;
  assert.deepEqual(run(q, 0.2, { held: true }), []); run(q, 0.05, {});
  assert.deepEqual(run(q, 0.75, { held: true }), ['charge']);
  assert.ok(q.u > 0 && q.u < 1);
  assert.deepEqual(run(q, 0.1, {}), ['fire']); assert.equal(q.ready, false);
  assert.deepEqual(run(q, 0.7, {}), ['end']); assert.ok(q.cd > SIG.cd - 0.3);
});
test('signature: an early release still shows the whole tell; holding for ever fires by itself', () => {
  const q = new SigState(); q.cd = 0; run(q, SIG.hold + 0.05, { held: true }); assert.equal(q.phase, 'charge');
  assert.deepEqual(run(q, SIG.min - 0.1, {}), []); assert.deepEqual(run(q, 0.1, {}), ['fire']);
  const p = new SigState(); p.cd = 0; assert.deepEqual(run(p, SIG.hold + SIG.max + 0.1, { held: true }), ['charge', 'fire']);
});
test('signature: a hit cancels the wind-up and costs a short wait; it is not there at the start; a taunt shortens it', () => {
  const q = new SigState(); assert.equal(q.ready, false); assert.deepEqual(run(q, 1, { held: true }), []);
  q.cd = 0; run(q, 0.5, { held: true }); assert.equal(q.phase, 'charge');
  assert.deepEqual(run(q, 0.01, { held: true, can: false }), ['cancel']); assert.ok(Math.abs(q.cd - SIG.cancelCd) < 0.02);
  q.cd = 5; q.hype(); assert.equal(q.cd, 5 - SIG.taunt); q.hype(9); assert.equal(q.cd, 0);
});
test('all thirteen have a move, a personality and a finisher of their own', () => {
  assert.deepEqual(Object.keys(SIGNATURES).sort(), [...CAST].sort()); assert.deepEqual(Object.keys(PERSONA).sort(), [...CAST].sort());
  assert.equal(new Set(Object.values(SIGNATURES).map((s) => s.name)).size, 13);
  for (const c of CAST) {
    const S = SIGNATURES[c], P = PERSONA[c];
    assert.ok(S.tip && S.dur > 0 && S.reach[1] > S.reach[0], c); assert.ok(S.beat || S.step, c);
    if (S.beats) assert.ok(S.beats.every((b) => b < S.dur), c);
    assert.ok(['uppercut', 'hook', 'hammer', 'backfist', 'headbutt'].includes(P.finisher), c);
    assert.ok(JUMP[P.jump], c); assert.ok(LOSE, c);
    for (const n of ['idle0', 'idle1', 'taunt', 'win', 'lose', 'charge', 'go']) assert.ok(clipOf(P, n), `${c} ${n}`);
    for (const v of Object.values(P.face).flat().filter(Boolean)) assert.ok(EXPR[v], `${c}: no face called ${v}`);
  }
});
test('faces: a big library, all in range, no two the same; a stronger feeling wins and then passes', () => {
  assert.ok(Object.keys(FACES).length >= 40);
  const seen = new Set(Object.values(FACES).map((f) => JSON.stringify(f))); assert.equal(seen.size, Object.keys(FACES).length);
  for (const k of Object.keys(SYMBOLS)) assert.ok(FACES[k], k);
  const d = new FaceDirector(); d.push('laugh', 1, 1); d.push('ouch', 0.3, 5); d.step(0.05); assert.equal(d.name, 'ouch');
  d.push('happy', 1, 1); d.step(0.05); assert.equal(d.name, 'ouch');
  for (let i = 0; i < 40; i++) d.step(0.05); assert.equal(d.name, 'neutral');
});
