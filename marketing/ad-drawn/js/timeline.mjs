// ONE timeline for picture and sound. Scenes (js/scenes/*.js) and the score (audio/score.mjs) both import this file,
// so every slam, whoosh and cut lands on the same sample. Plan the story in beats; b(n) turns beats into seconds.
// @template-demo — rewrite S, ENERGY, CUE, WHIPS and COVERS for every video (keep the exports' names).
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 60; // @param fps
export const BPM = 100; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats → seconds. */
export const b = (n) => n * BEAT;

/** 42 beats of story, then 1 s of hold. */
export const DURATION = b(42) + 1;

/** Scene windows [start, end] in seconds (one canvas film draws them all; neighbours overlap at the seams). */
export const S = {
  hook: [0, b(6)], tap: [b(6), b(12)], worlds: [b(12), b(18)], boss: [b(18), b(24)], skins: [b(24), b(30)],
  free: [b(30), b(34)], lockup: [b(34), DURATION],
};
/** Sound effects only (no music): ENERGY drives nothing in this film but the plan check. */
export const ENERGY = { hook: 'high', tap: 'high', worlds: 'high', boss: 'high', skins: 'high', free: 'high', lockup: 'high' };

/** Named moments shared by the picture and the sound (seconds). */
export const CUE = {
  w1: 0, w2: b(1), w3: b(2), tap0: b(3), land0: b(4), out0: b(5.5),
  flips: [b(7), b(8), b(9), b(10)], out1: b(11.5),
  tiles: b(12), n12: b(14), wave: b(16), out2: b(17.5),
  hole: b(18), bossIn: b(19), bosses: b(20), roar: b(22), out3: b(23.5),
  skin0: b(24), skinsN: b(27), out4: b(29.5),
  free: b(30), noads: b(32),
  logo: b(35), bars: b(36), cta: b(37), hop: b(39), final: b(40),
};

/** Fast moves: more motion-blur samples. */
export const WHIPS = [[b(2.9), b(3.6)], [b(5.3), b(6.3)], [b(11.3), b(12.3)], [b(17.3), b(18.2)], [b(18.9), b(19.5)], [b(23.3), b(24.3)], [b(29.3), b(30.3)], [b(34.6), b(35.4)]];

export const COVERS = [b(2.5), b(38)];
export const LOOP = false;
