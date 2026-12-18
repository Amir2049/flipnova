// Audio voice rules with a stand-in WebAudio context: 'quietest' stealing and voices timed on the game's audio clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Audio } from '../src/audio/audio.js';

const node = () => ({ connect: (n) => n, gain: { value: 1 }, pan: { value: 0 }, playbackRate: { value: 1 } });
function rig(entry) {
  const a = new Audio();
  a.ctx = { createBufferSource: () => ({ ...node(), start() {}, stop() {} }), createGain: node, createStereoPanner: node };
  a.master = node();
  a.manifest = { step: { files: ['s.ogg'], pitchVar: 0, ...entry } };
  a.buffers.set('s.ogg', { duration: 0.2 });
  let now = 0; a.clock = () => now; a.rand = () => 0.5;
  return { a, at: (t) => { now = t; } };
}

test("'quietest': a full event only lets a louder sound replace its quietest voice", () => {
  const { a } = rig({ maxVoices: 2, steal: 'quietest' });
  assert.ok(a.play('step', { vol: 0.5 }));
  assert.ok(a.play('step', { vol: 0.8 }));
  assert.equal(a.play('step', { vol: 0.4 }), null, 'quieter than both live voices: dropped');
  assert.ok(a.play('step', { vol: 0.9 }), 'louder: replaces the 0.5 voice');
  const live = a.voices.get('step').filter((v) => v.alive).map((v) => v.gain.gain.value).sort();
  assert.deepEqual(live, [0.8 * 0.8, 0.9 * 0.8].sort());
  assert.equal(a.log.filter((e) => e.file).length, 3, 'the dropped one is logged but never voiced');
});

test('default stealing still cuts the oldest voice', () => {
  const { a } = rig({ maxVoices: 1 });
  const first = a.play('step', { vol: 0.9 });
  a.play('step', { vol: 0.1 });
  assert.equal(first.alive, false);
});

test('a voice frees its slot once its sound has played out on the audio clock (no onended needed)', () => {
  const { a, at } = rig({ maxVoices: 1, steal: 'quietest' });
  assert.ok(a.play('step', { vol: 0.9 }));
  at(0.1); assert.equal(a.play('step', { vol: 0.5 }), null, 'still sounding');
  at(0.21); assert.ok(a.play('step', { vol: 0.5 }), 'played out after 0.2 s');
});

test('per-event distance falloff: range and minGain', () => {
  const { a } = rig({ range: 16, minGain: 0.08 });
  a.listener = { target: { x: 0, y: 0, z: 0 } };
  assert.equal(a._spatial({ x: 8, y: 0, z: 0 }, a.manifest.step).gain, 0.5);
  assert.equal(a._spatial({ x: 40, y: 0, z: 0 }, a.manifest.step).gain, 0.08);
  assert.equal(a._spatial({ x: 14, y: 0, z: 0 }).gain, 0.5, 'other events keep the 28 m default');
});
