// FLIPNOVA × Video Shotcraft — one timeline (SHOTS is the single source of truth; SFX pins derive from it).
// Effects only, no music (the brief forbids music). Game SFX + CC0 retro kit, the retro layer ≈ −5 dB.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { COLD_DUR, ColdOpen } from './scenes/ColdOpen';
import { FRACTURE_DUR, Fracture } from './scenes/Fracture';
import { FLIP_DUR, FlipCards, flipLand } from './scenes/FlipCards';
import { CRASH_DUR, CRASH_HIT, CrashBoss } from './scenes/CrashBoss';
import { RING_DUR, SkinRing, ringSteps } from './scenes/SkinRing';
import { OUTRO_CUES, OUTRO_DUR, OUTRO_WORD, Outro } from './scenes/Outro';

const ORDER = [
  ['cold', COLD_DUR, ColdOpen], ['fracture', FRACTURE_DUR, Fracture], ['flip', FLIP_DUR, FlipCards],
  ['crash', CRASH_DUR, CrashBoss], ['ring', RING_DUR, SkinRing], ['outro', OUTRO_DUR, Outro],
] as const;
export const SHOTS: Record<string, { from: number; dur: number }> = {};
let acc = 0;
for (const [k, d] of ORDER) { SHOTS[k] = { from: acc, dur: d }; acc += d; }
export const TOTAL = acc;

const S = (k: string) => SHOTS[k].from;
const R = 0.56; // retro layer ≈ −5 dB
export const SFX: { from: number; src: string; volume: number }[] = [
  // cold open: one hit per hard cut, silence on the black beat, the flip on the title
  { from: S('cold') + 0, src: 'sfx-crash.wav', volume: 0.7 },
  { from: S('cold') + 9, src: 'letter_thud.wav', volume: 0.8 * R + 0.2 },
  { from: S('cold') + 18, src: 'sfx-combo.wav', volume: 0.7 },
  { from: S('cold') + 33, src: 'synth_misc_12.wav', volume: 0.5 * R },
  { from: S('cold') + 51, src: 'sfx-flip.wav', volume: 0.95 }, // line 2 flips upright
  // fracture: shards whoosh in, click on landing, thrown out
  { from: S('fracture') + 0, src: 'air_whoosh.wav', volume: 0.8 * R },
  { from: S('fracture') + 40, src: 'sfx-lock.wav', volume: 0.8 },
  { from: S('fracture') + 55, src: 'sfx-world.wav', volume: 0.6 },
  { from: S('fracture') + 96, src: 'swish_7.wav', volume: 0.9 * R },
  // flip cards: one flip per card, a coin as each number lands
  ...[0, 1, 2].flatMap((i) => [
    { from: S('flip') + flipLand(i) - 16, src: 'sfx-flip.wav', volume: 0.75 },
    { from: S('flip') + flipLand(i), src: i === 2 ? 'retro_coin_02.wav' : 'retro_coin_01.wav', volume: 0.85 * R },
  ]),
  // crash: scan ticks, lock, the push, the one big impact
  { from: S('crash') + 4, src: 'count_tick.wav', volume: 0.6 * R },
  { from: S('crash') + 10, src: 'count_tick.wav', volume: 0.6 * R },
  { from: S('crash') + 20, src: 'count_tick.wav', volume: 0.6 * R },
  { from: S('crash') + 28, src: 'synth_beep_01.wav', volume: 0.6 * R },
  { from: S('crash') + 38, src: 'air_whoosh.wav', volume: 0.9 * R },
  { from: S('crash') + CRASH_HIT, src: 'retro_explosion_05.wav', volume: 1.0 * R + 0.2 },
  { from: S('crash') + CRASH_HIT, src: 'sfx-crash.wav', volume: 0.9 },
  { from: S('crash') + 54, src: 'letter_thud.wav', volume: 0.7 * R },
  { from: S('crash') + 58, src: 'letter_thud.wav', volume: 0.8 * R },
  // skins ring: a soft gem on each step
  ...ringSteps.map((s, k) => ({ from: S('ring') + s, src: k % 2 ? 'sfx-gem.wav' : 'sfx-ui.wav', volume: 0.45 })),
  // outro: alternating samples, decreasing volume (no machine-gun), wordmark thud, CTA
  ...OUTRO_CUES.map((c, k) => ({ from: S('outro') + c - 6, src: k % 2 ? 'swish_7.wav' : 'air_whoosh.wav', volume: (0.7 - k * 0.04) * R })),
  { from: S('outro') + OUTRO_WORD, src: 'sfx-perfect.wav', volume: 0.75 },
  { from: S('outro') + 58, src: 'retro_explosion_03.wav', volume: 0.7 * R },
  { from: S('outro') + 84, src: 'sfx-uiGo.wav', volume: 0.8 },
  { from: S('outro') + 96, src: 'retro_coin_02.wav', volume: 0.7 * R },
];

export const Main: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    {ORDER.map(([k, d, Comp]) => (
      <Sequence key={k} from={SHOTS[k].from} durationInFrames={d} name={k}><Comp /></Sequence>
    ))}
    {SFX.map((s, i) => (
      <Sequence key={'a' + i} from={s.from} name={'sfx ' + s.src}><Audio src={staticFile('sfx/' + s.src)} volume={s.volume} /></Sequence>
    ))}
  </AbsoluteFill>
);
