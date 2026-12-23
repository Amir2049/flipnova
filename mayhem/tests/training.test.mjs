import test from 'node:test';
import assert from 'node:assert/strict';
import { Course, LESSONS, STUCK, SKIP, TrainingRules } from '../src/game/training.js';
test('a lesson ends by doing it, never by waiting', () => { const C = new Course(); for (let i = 0; i < 60 * 60; i++) assert.equal(C.step(1 / 60), null); assert.equal(C.i, 0); assert.ok(C.stuck && C.canSkip); assert.ok(STUCK < SKIP); });
test('the whole course: every move the right number of times', () => {
  const C = new Course(); let news = 0;
  for (const l of LESSONS) { assert.equal(C.lesson.id, l.id); for (let k = 1; k < l.need; k++) assert.equal(C.did(l.id), 'more'); assert.equal(C.did(l.id), 'learned'); assert.equal(C.did(l.id), null, 'praised once'); let r = null; while (!(r = C.step(1 / 60))); news++; assert.equal(r, news === LESSONS.length ? 'done' : 'next'); }
  assert.ok(C.done); assert.equal(C.lesson, null);
});
test('the move of another lesson does not count', () => { const C = new Course(); assert.equal(C.did('slam'), null); assert.equal(C.i, 0); });
test('skipping goes on, to the end too', () => { const C = new Course(); for (let i = 0; i < LESSONS.length; i++) C.skip(); assert.ok(C.done); assert.equal(C.skipped, LESSONS.length); assert.equal(C.skip(), undefined); });
test('nobody wins a training round', () => { const R = new TrainingRules([{ lives: 0, alive: false }, { lives: 1, alive: true }]); assert.equal(R.step(1, { timeUp: true }), undefined); });
