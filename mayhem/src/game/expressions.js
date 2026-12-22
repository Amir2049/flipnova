// The faces. One table of expressions for every head in the cast: the same thirty-odd channels drive a skull, a
// pumpkin and a beak, because the rig is the same (tools/blender/build_cast_clay.py: brows, lids, eyeballs, pupils,
// mouth, two mouth corners, tongue). `animator.js` blends the current one over the reactive face underneath.
//
// channels (all 0 = the sculpted face at rest):
//   open  mouth open 0..1      ooh  pursed 0..1        wide  mouth width -1..1     skew  mouth slides to a side
//   s     both corners up(+) / down(-)                 sL sR one corner on top of that
//   b     both brows up / down                         bL bR one brow on top of that
//   r     brow roll: + inner ends down (angry), - inner ends up (worried)          rL rR
//   l     lids: 1 shut, negative = wide open           lL lR                       tilt  angry lid slant
//   pup   pupil size change (-0.5 pinpricks, +0.4 puppy)                           ball  eyeball size change (they pop)
//   tg    tongue out 0..1      lx ly  glance (left+, up+)                          jit   tremble
//   hx hy hz  head pitch / yaw / roll that belongs to the face
export const EXPR = {
  neutral: {},
  happy: { s: 0.8, open: 0.15, b: 0.25, l: 0.12 },
  grin: { s: 1, open: 0.4, wide: 0.7, b: 0.3, l: 0.2 },
  laugh: { s: 1, open: 0.95, wide: 0.5, b: 0.45, l: 0.95, hx: -0.22 },
  smirk: { sL: 0.95, sR: -0.1, skew: 0.35, bL: 0.7, rR: 0.35, l: 0.3, lx: 0.2 },
  smug: { s: 0.55, l: 0.62, b: 0.35, skew: -0.25, hx: -0.18 },
  wink: { s: 0.8, sR: 0.3, open: 0.3, lR: 1.25, bR: -0.4, bL: 0.6, hz: 0.18 },
  cocky: { sR: 0.9, s: 0.2, bR: 0.9, bL: -0.3, rL: 0.5, l: 0.25, hx: -0.12, hz: -0.12 },
  proud: { s: 0.6, l: 0.9, b: 0.4, hx: -0.3 },
  angry: { s: -0.65, b: -0.6, r: 1, l: 0.35, tilt: 0.5, pup: -0.15 },
  furious: { s: -0.8, open: 0.55, wide: 0.8, b: -0.9, r: 1.35, l: 0.22, tilt: 0.7, pup: -0.4, jit: 1 },
  roar: { s: -0.35, open: 1, wide: 0.9, b: -0.6, r: 1.2, l: 0.1, tilt: 0.5, pup: -0.35, jit: 0.5, hx: -0.1 },
  grit: { s: -0.4, wide: 1, open: 0.12, b: -0.7, r: 0.9, l: 0.6, tilt: 0.3, jit: 0.8 },
  strain: { s: -0.7, wide: 0.6, open: 0.25, b: -0.7, r: -0.3, l: 1.0, jit: 1.2 },
  focus: { s: -0.15, ooh: 0.3, b: -0.55, r: 0.7, l: 0.5, tilt: 0.35, pup: -0.2 },
  evil: { s: 0.95, wide: 0.5, open: 0.2, b: -0.35, r: 1.15, l: 0.42, tilt: 0.55, pup: -0.3, hx: 0.18 },
  suspicious: { s: -0.25, skew: 0.3, bL: 0.7, bR: -0.6, rR: 0.6, lL: 0.4, lR: 0.75, lx: 0.45 },
  shock: { open: 0.75, ooh: 0.8, b: 1, r: -0.3, l: -0.45, pup: -0.45, ball: 0.3 },
  jawdrop: { open: 1, ooh: 0.35, b: 1.1, r: -0.2, l: -0.5, pup: -0.5, ball: 0.42 },
  scared: { ooh: 0.6, open: 0.35, s: -0.5, b: 0.75, r: -1, l: -0.35, pup: -0.45, ball: 0.14, jit: 1 },
  panic: { open: 0.95, s: -0.6, wide: 0.6, b: 1, r: -1.1, l: -0.45, pup: -0.55, ball: 0.25, jit: 1.4 },
  worried: { s: -0.5, ooh: 0.2, b: 0.45, r: -0.9, l: 0.05 },
  sad: { s: -0.95, b: 0.3, r: -1.15, l: 0.55, ly: -0.3, hx: 0.25 },
  cry: { s: -1, open: 0.65, wide: 0.4, b: 0.35, r: -1.3, l: 1.05, jit: 0.8, hx: -0.12 },
  ouch: { open: 0.6, ooh: 0.6, b: 0.2, r: -0.5, lL: 1.25, l: 0.1, skew: 0.5, hz: 0.12 },
  pain: { s: -0.8, wide: 0.8, open: 0.3, b: -0.5, r: -0.6, l: 1.15 },
  dizzy: { ooh: 0.5, open: 0.4, skew: 0.4, bL: 0.6, bR: -0.2, l: 0.4, lL: -0.4, pup: -0.3, tg: 0.35 },
  knocked: { open: 0.45, s: -0.2, l: 1.25, b: 0.1, r: -0.4, tg: 1, skew: 0.3 },
  tired: { open: 0.55, s: -0.4, b: 0.2, r: -0.7, l: 0.7, tg: 0.5, hx: 0.2 },
  sleepy: { l: 0.88, b: 0.35, s: -0.1, ooh: 0.1, hx: 0.22 },
  sleep: { l: 1.25, b: 0.1, open: 0.3, ooh: 0.5, hx: 0.42, hz: 0.18 },
  yawn: { open: 1, ooh: 0.6, l: 1.15, b: 0.7, r: -0.5, hx: -0.28 },
  bored: { l: 0.68, s: -0.35, skew: -0.4, b: 0.1, ly: 0.35 },
  disgust: { s: -0.7, skew: 0.5, open: 0.25, tg: 0.55, b: -0.3, r: 0.4, lL: 0.7, lR: 0.4, hy: 0.25 },
  confused: { ooh: 0.35, skew: 0.35, bL: 0.95, bR: -0.35, lR: 0.35, hz: 0.24 },
  love: { s: 0.95, open: 0.35, b: 0.55, r: -0.35, l: -0.1, pup: 0.4, ball: 0.1, hz: 0.14 },
  bleh: { s: 0.35, open: 0.55, tg: 1, bL: 0.6, bR: -0.3, lR: 1.1, l: 0.1, hz: -0.16 },
  crazy: { s: 0.9, open: 0.6, wide: 0.8, tg: 0.8, lL: -0.4, lR: 0.5, bL: 1, bR: -0.4, pup: -0.4, jit: 1.2 },
  whistle: { ooh: 1, open: 0.2, b: 0.6, l: 0.35, ly: 0.5, lx: 0.4 },
  blow: { ooh: 1, open: 0.3, wide: -0.6, b: 0.5, l: 0.6, hx: -0.05 },
  frozen: { wide: 1, open: 0.15, s: -0.3, b: 0.7, r: -0.6, l: -0.4, pup: -0.5, lx: 0.5 },
};
export const CHANNELS = ['open', 'ooh', 'wide', 'skew', 'sL', 'sR', 'bL', 'bR', 'rL', 'rR', 'lL', 'lR', 'tilt', 'pup', 'ball', 'tg', 'lx', 'ly', 'jit', 'hx', 'hy', 'hz'];
const PAIRED = { s: ['sL', 'sR'], b: ['bL', 'bR'], r: ['rL', 'rR'], l: ['lL', 'lR'] };

/** an expression as one flat face: the paired shorthand (s, b, r, l) spread over both sides */
export function flatFace(e) {
  const o = Object.fromEntries(CHANNELS.map((k) => [k, e[k] || 0]));
  for (const [k, sides] of Object.entries(PAIRED)) if (e[k]) for (const s of sides) o[s] += e[k];
  return o;
}
export const FACES = Object.fromEntries(Object.entries(EXPR).map(([k, e]) => [k, flatFace(e)]));

/** which clay symbol an expression throws off (vfx.symbol), and how often a second */
export const SYMBOLS = {
  cry: ['drop', 9], sad: ['drop', 2], scared: ['sweat', 5], panic: ['sweat', 9], worried: ['sweat', 1.6], tired: ['sweat', 2.5], strain: ['sweat', 4],
  furious: ['steam', 9], love: ['heart', 4], sleep: ['zed', 1.3], shock: ['bang', 0], jawdrop: ['bang', 0], confused: ['quest', 0],
};

/**
 * What the face is doing now. States (being carried, low on health) are asked every frame; events (a hit, a win)
 * push a face for a while. The highest priority shows; a newer one wins a tie.
 */
export class FaceDirector {
  constructor() { this.clear(); }
  clear() { this.ev = null; this.name = 'neutral'; this.t = 0; }
  /** an event's face for `dur` seconds */
  push(name, dur, prio = 1) {
    if (!EXPR[name]) throw new Error('no such face: ' + name);
    if (this.ev && this.ev.prio > prio) return false;
    this.ev = { name, t: dur, prio };
    return true;
  }
  /** state: [name, prio] or null. Returns the face to show; `fresh` is true on the step it changes */
  step(dt, state = null) {
    if (this.ev && (this.ev.t -= dt) <= 0) this.ev = null;
    const e = this.ev, n = e && (!state || e.prio >= state[1]) ? e.name : state ? state[0] : 'neutral';
    this.fresh = n !== this.name;
    this.t = this.fresh ? 0 : this.t + dt;
    this.name = n;
    return n;
  }
}

/** the standing state of a fighter -> [face, priority] (render-free, so the order is unit-tested) */
export function stateFace(s, P) {
  if (s.ko) return ['knocked', 9];
  if (s.frozen) return ['frozen', 8];
  if (s.hang) return [s.hang.u < 0.3 ? 'panic' : s.hang.u < 0.7 ? 'scared' : 'grit', 6.5];
  if (s.carried) return ['panic', 7];
  if (s.burning) return ['panic', 7];
  if (s.falling) return [s.falling > 1 ? 'panic' : 'shock', 7];
  if (s.bubble) return ['confused', 6];
  if (s.dazed) return ['dizzy', 6];
  if (s.holdingBomb) return [s.fuse < 1 ? 'panic' : 'evil', 5];
  if (s.cursed) return ['panic', 5];
  if (s.carrying) return ['strain', 4];
  if (s.teeter > 0.5) return ['shock', 3.5];
  if (s.danger > 0.35) return ['scared', 3];
  if (s.sleep > 1) return ['sleep', 2];
  if (s.sleep > 0) return ['sleepy', 2];
  if (s.grudge) return [P?.mad || 'angry', 1];
  if (s.sprint) return [P?.run || 'grit', 1];
  if (s.hurt > 0.75) return ['tired', 0.8];
  if (s.hurt > 0.5) return ['worried', 0.6];
  return P?.rest ? [P.rest, 0] : null;
}
