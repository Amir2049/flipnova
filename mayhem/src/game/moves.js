// Who they are when they move. Every fighter has his own way to stand, run, jump, get bored, taunt, win, wind up his
// signature and let it go. All of it is written here as small functions of time: no clips, no files, nothing generated.
//
// A pose is an object of joint rotations (animator.js conventions: x = pitch, y = twist, z = side) in the fighter's own
// frame. Arms and legs are MIRRORED: for both sides, -x swings forward, +z opens outward.
//   hp sp ch nk hd      hips, spine, chest, neck, head  [x, y, z]
//   ua fa ha            both upper arms, forearms, hands (uaL, uaR, ... one side)
//   hip [x, y, z]       moves the body (m: left, up, forward), the feet stay planted
//   ft                  both feet moved (m: out, up, forward), ftL ftR one foot
//   hop                 lifts body and feet together (m)
//   spin                turns the whole body (rad)        tip   pitches it about the hips (rad)
//   dg { tail: [..] }   pushes a dangling piece (dangle.js)
//   face / fw           an expression from expressions.js and how much of it
import '../net/detmath.js';
const { sin, cos, abs, max, min, PI, floor } = Math;
const pos = (x) => max(0, x);
const ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
/** 0 -> 1 -> 0 between a and d, flat between b and c */
const env = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
const saw = (t, p) => (t % p) / p;
const beat = (t, hz) => floor(t * hz) % 2;

// ---- pieces several of them share
const FLEX = { ua: [-0.2, 0, 1.45], fa: [0, 0, 1.75] };
const CROSS = { ua: [-0.75, 0, -0.2], fa: [-0.55, 0, -1.35] };
const HIPS = { ua: [0.35, 0, 0.8], fa: [-0.3, 0, -1.7] };

export const PERSONA = {
  // the strongman: everything from the chest
  titan: {
    face: { rest: null, mad: 'furious', run: 'grit', hit: 'grit', heavy: 'jawdrop', land: 'grin', ko: 'laugh', miss: 'confused', idle: ['proud', 'smug'], charge: 'strain', go: 'roar', win: 'grin', lose: 'cry', grab: 'evil' },
    sway: 1.5, bob: 1.1, jump: 'tuck', guard: 0.0, soften: 1.5,
    stand: (t) => ({ ua: [0.05, 0, 0.42], fa: [-0.55, 0, -0.3], ch: [-0.1 + 0.05 * sin(t * 1.8), 0, 0], hd: [-0.05, 0.1 * sin(t * 0.7), 0] }),
    run: (p) => ({ ua: [0.1 + 0.55 * sin(p), 0, 0.55], fa: [-1.2, 0, -0.25], ch: [-0.16, 0, 0] }),
    idle: [
      { dur: 3.4, f: (t) => { const k = env(t, 0, 0.4, 2.9, 3.4), q = pos(sin(t * 11)) * 0.12; return { ...FLEX, fa: [0, 0, 1.75 + q], ch: [-0.12 - q, 0.35 * sin(t * 1.9) * k, 0], hd: [-0.12, 0.6 * sin(t * 1.9) * k, 0], face: 'proud' }; } },
      { dur: 3.0, f: (t) => ({ uaR: [-1.55, 0, 0.35], faR: [-1.75, 0, -0.55], haR: [0, 0, 0.5 * sin(t * 9)], uaL: HIPS.ua, faL: HIPS.fa, hd: [-0.08, 0.15, 0.1], face: t > 1.8 ? 'wink' : 'smug' }) },
    ],
    // a gorilla's drum on his own chest, one fist and then the other, and a double biceps to finish
    taunt: { dur: 2.0, f: (t) => { if (t > 1.36) { const k = ease((t - 1.36) / 0.16), q = 0.1 * sin(t * 30); return { ...FLEX, fa: [0, 0, 1.75 + q], ch: [-0.2 * k, 0, 0], hd: [-0.3 * k, 0.25 * sin(t * 9), 0], hip: [0, 0.02 * k, 0], face: 'grin' }; }
      const w = sin(t * 13.8), l = 0.5 + 0.5 * w, r = 1 - l; return { uaL: [-0.55 + 0.25 * l, 0, 0.05 + 1.15 * l], uaR: [-0.55 + 0.25 * r, 0, 0.05 + 1.15 * r], faL: [-1.15, 0, -1.1 + 0.75 * l], faR: [-1.15, 0, -1.1 + 0.75 * r], sp: [-0.2, 0, -0.1 * w], ch: [-0.12, 0.22 * w, 0], hd: [-0.3, -0.12 * w, 0.1 * w], hip: [0.02 * w, -0.03 * abs(w), 0.02], face: 'roar' }; },
      sfx: [0.12, 0.34, 0.57, 0.8, 1.02, 1.25].map((s, i) => [s, 'body_impact', i % 2 ? 1.15 : 1.35, 0.65]) },
    win: { dur: 3.2, f: (t) => { const u = floor(t / 0.8) % 4, k = ease(saw(t, 0.8) * 5), q = 0.06 * sin(t * 16); return [
      { ...FLEX, ch: [-0.15 * k, 0, 0], hd: [-0.2, 0, 0], face: 'grin' },
      { ua: [-1.2, 0, -0.25], fa: [-1.2 - q, 0, -0.9], sp: [0.4 * k, 0, 0], hd: [-0.3, 0, 0], face: 'roar' },
      { uaL: [-2.9, 0, 0.2], faL: [-0.2 + q, 0, 0], uaR: HIPS.ua, faR: HIPS.fa, sp: [0, 0, 0.15 * k], face: 'laugh' },
      { ua: [0.2, 0, 1.0], fa: [0, 0, -1.3 + q], sp: [-0.1, 0.5 * k, 0], hd: [0, -0.4, 0], face: 'proud' }][u]; } },
    charge: (t, u) => ({ ua: [0.25 + 0.35 * u, 0, 1.25 + 0.25 * u], fa: [-0.35, 0, 0], sp: [-0.2 * u, 0, 0], ch: [-0.25 * u, 0, 0], hd: [0.2, 0, 0], hip: [0, -0.05 * u, -0.03 * u] }),
    go: { dur: 0.62, f: (t) => { const k = ease(t / 0.09), r = env(t, 0, 0.09, 0.4, 0.62); return { ua: [0.6 - 2.05 * k, 0, 1.5 - 1.95 * k], fa: [-0.15, 0, 0], sp: [0.35 * r, 0, 0], ch: [0.2 * r, 0, 0], hd: [-0.35 * r, 0, 0], hip: [0, -0.05 * r, 0.05 * r] }; } },
    finisher: 'uppercut',
  },
  // the luchador: never still, everything is for the crowd
  relampago: {
    face: { mad: 'evil', run: 'cocky', hit: 'ouch', heavy: 'shock', land: 'cocky', ko: 'bleh', miss: 'whistle', idle: ['cocky', 'wink'], charge: 'focus', go: 'roar', win: 'grin', lose: 'furious', grab: 'grin' },
    sway: 0.7, bob: 1.7, jump: 'star', guard: 0.35,
    stand: (t) => { const b = abs(sin(t * 5)); return { uaL: [-1.1, 0, 0.15], faL: [-1.0, 0, 0], uaR: [-0.3, 0, 0.35], faR: [-1.9, 0, 0], hip: [0, -0.03 * b, 0], ch: [0, 0.3, 0], hd: [0, -0.2, 0], ftL: [0.01, 0, 0.05], ftR: [0.01, 0, -0.05] }; },
    run: (p) => ({ ua: [0.25, 0, 1.15], fa: [0, 0, 0.05], sp: [0.3, 0, 0.16 * sin(p)], hd: [-0.3, 0, 0] }),
    idle: [
      { dur: 2.6, f: (t) => { const s = sin(t * 9); return { uaL: [-1.0 - 0.5 * pos(s), 0, 0], faL: [-1.9 + 1.4 * pos(s), 0, 0], uaR: [-1.0 - 0.5 * pos(-s), 0, 0], faR: [-1.9 + 1.4 * pos(-s), 0, 0], ch: [0.1, -0.25 * s, 0], hop: 0.035 * abs(sin(t * 9)), face: 'focus' }; } },
      { dur: 2.4, f: (t) => { const k = env(t, 0.9, 1.2, 1.9, 2.4); return { uaR: [-1.7 - 1.2 * k, 0, 0.1], faR: [-2.0 + 1.8 * k, 0, -0.3 * (1 - k)], uaL: HIPS.ua, faL: HIPS.fa, hd: [-0.35 * k, 0, 0], sp: [-0.12 * k, 0, 0.1], face: k > 0.3 ? 'proud' : 'love' }; } },
    ],
    taunt: { dur: 1.3, f: (t) => { const s = pos(sin(t * 12)); return { ua: [-1.35, 0, 0.15], fa: [-0.5 - 1.4 * s, 0, 0], sp: [-0.12, 0, 0.12 * sin(t * 6)], hd: [-0.15, 0, 0.2 * sin(t * 6)], hop: 0.03 * s, face: beat(t, 1.6) ? 'bleh' : 'cocky' }; }, sfx: [[0.1, 'punch_swing', 1.5, 0.3], [0.65, 'punch_swing', 1.6, 0.3]] },
    win: { dur: 2.4, f: (t) => { const k = ease((t - 0.2) / 0.7), a = env(t, 0.2, 0.45, 0.65, 0.95); return { spin: 2 * PI * k, hop: 0.16 * a, ua: [-2.6 + 1.6 * a, 0, 0.45], fa: [-0.1 - 1.6 * a, 0, 0], sp: [-0.15, 0, 0.12 * sin(t * 7)], face: t > 1.4 ? 'bleh' : 'grin' }; } },
    charge: (t, u) => ({ ua: [0.9 * u, 0, 0.35], fa: [-0.3, 0, 0], sp: [0.55 * u, 0, 0], hd: [-0.55 * u, 0, 0], hip: [0, -0.085 * u, -0.04 * u], ftL: [0.02, 0, 0.05 * u], ftR: [0.02, 0, -0.06 * u] }),
    go: { dur: 0.95, f: (t) => { const k = env(t, 0, 0.1, 0.5, 0.75); return { tip: 1.35 * k, ua: [-2.85 * k, 0, 0.25], fa: [-0.05, 0, 0], sp: [-0.25 * k, 0, 0], hd: [-0.75 * k, 0, 0] }; } },
    finisher: 'hook',
  },
  // the cactus: arms stay up, like the plant
  cacto: {
    face: { rest: 'happy', mad: 'sad', run: 'happy', hit: 'ouch', heavy: 'jawdrop', land: 'laugh', ko: 'love', miss: 'worried', idle: ['love', 'happy'], charge: 'strain', go: 'crazy', win: 'laugh', lose: 'cry', grab: 'love' },
    sway: 1.0, bob: 1.3, jump: 'stiff', guard: -0.5,
    stand: (t) => ({ ua: [0, 0, 0.95 + 0.05 * sin(t * 2)], fa: [0, 0, 1.55], hd: [0, 0, 0.1 * sin(t * 1.6)] }),
    run: (p) => ({ ua: [0, 0, 0.9 + 0.22 * sin(p)], fa: [0, 0, 1.6], hd: [0, 0, 0.16 * sin(p)], sp: [0.05, 0, -0.1 * sin(p)] }),
    idle: [
      { dur: 3.0, f: (t) => { const k = env(t, 0.2, 0.8, 2.2, 3.0); return { ua: [-0.9 * k, 0, 1.0], fa: [-0.3 * k, 0, 0.5 - 0.4 * k], sp: [0.1 * k, 0, 0.08 * sin(t * 5)], hd: [0, 0, 0.22 * sin(t * 2.5)], face: 'love' }; } },
      { dur: 2.6, f: (t) => ({ ua: [-0.7, 0, 0.25], fa: [-1.3 + 0.5 * sin(t * 18), 0, 0], hip: [0.03 * sin(t * 9), -0.015, 0], hp: [0, 0, 0.12 * sin(t * 9)], hd: [0, 0, -0.14 * sin(t * 9)], face: 'happy' }) },
    ],
    taunt: { dur: 1.4, f: (t) => ({ ua: [-1.2, 0, 0.85 - 0.6 * pos(sin(t * 7))], fa: [-0.25, 0, 0], sp: [0.1, 0, 0.1 * sin(t * 7)], hd: [0, 0, 0.25], face: 'love' }), sfx: [[0.1, 'pop', 1.3, 0.5], [0.8, 'pop', 1.5, 0.5]] },
    win: { dur: 2.2, f: (t) => { const s = sin(t * 11.4); return { ua: [-1.0 + 0.3 * s, 0, 0.5], fa: [-1.0 - 0.6 * sin(t * 22.8), 0, 0], hp: [0, 0.4 * s, 0.14 * s], hip: [0.035 * s, -0.03 * abs(s), 0], ftL: [0, 0.05 * pos(s), 0], ftR: [0, 0.05 * pos(-s), 0], hd: [0, 0, -0.2 * s], face: 'laugh' }; } },
    charge: (t, u) => ({ ua: [-1.0 * u, 0, 0.9 - 1.25 * u], fa: [-1.7 * u, 0, 1.4 * (1 - u)], sp: [0.5 * u, 0, 0], hd: [0.4 * u, 0, 0], hip: [0, -0.08 * u, 0] }),
    go: { dur: 0.6, f: (t) => { const k = env(t, 0, 0.07, 0.35, 0.6); return { ua: [-0.3 * k, 0, 0.9 + 0.7 * k], fa: [0, 0, 1.4 * (1 - k)], sp: [-0.3 * k, 0, 0], hd: [-0.35 * k, 0, 0], ft: [0.06 * k, 0, 0], hop: 0.09 * env(t, 0, 0.08, 0.1, 0.3) }; } },
    finisher: 'headbutt',
  },
  // the yeti: knuckles low, head lower
  yeti: {
    face: { mad: 'roar', run: 'roar', hit: 'angry', heavy: 'jawdrop', land: 'evil', ko: 'roar', miss: 'confused', idle: ['confused', 'yawn'], charge: 'grin', go: 'roar', win: 'laugh', lose: 'sad', grab: 'evil' },
    sway: 1.9, bob: 0.9, jump: 'tuck', guard: -0.25,
    stand: (t) => ({ ua: [-0.35 + 0.05 * sin(t * 1.6), 0, 0.22], fa: [-0.25, 0, 0], sp: [0.28, 0, 0.04 * sin(t * 1.1)], hd: [-0.25, 0.2 * sin(t * 0.8), 0] }),
    run: (p) => ({ ua: [-0.5 + 0.95 * sin(p), 0, 0.25], fa: [-0.3, 0, 0], sp: [0.38, 0, 0.14 * sin(p)], hd: [-0.4, 0, 0] }),
    idle: [
      { dur: 2.8, f: (t) => ({ uaR: [-2.5, 0, 0.35], faR: [-1.7, 0, -0.4], haR: [0.6 * sin(t * 15), 0, 0], sp: [0.15, 0, -0.1], hd: [0, 0.25, 0.25], face: 'confused' }) },
      { dur: 3.0, f: (t) => { const k = env(t, 0.2, 0.9, 2.0, 2.9); return { ua: [-1.0 - 1.7 * k, 0, 0.7], fa: [-0.8, 0, 0], sp: [-0.25 * k, 0, 0], hd: [-0.25 * k, 0, 0], face: 'yawn' }; } },
    ],
    taunt: { dur: 1.5, f: (t) => { const s = sin(t * 20); return { uaL: [-0.95 - 0.25 * s, 0, 0.05], uaR: [-0.95 + 0.25 * s, 0, 0.05], faL: [-1.5 - 0.35 * s, 0, -0.6], faR: [-1.5 + 0.35 * s, 0, -0.6], sp: [-0.28, 0, 0], hd: [-0.35, 0, 0], face: 'roar' }; }, sfx: [0.1, 0.26, 0.42, 0.58, 0.74, 0.9, 1.06].map((t, i) => [t, 'body_impact', 0.75 + 0.06 * (i % 2), 0.55]) },
    win: { dur: 1.6, f: (t) => { const a = sin(t * 7.85); return { ua: [-2.8, 0, 0.35 + 0.15 * a], fa: [-0.3, 0, 0], hp: [0, 0, 0.18 * a], ftL: [0, 0.09 * pos(a), 0], ftR: [0, 0.09 * pos(-a), 0], hd: [-0.3, 0, -0.15 * a], face: beat(t, 1.25) ? 'roar' : 'laugh' }; } },
    charge: (t, u) => { const a = t * 13; return { uaL: [-1.0 + 0.22 * sin(a), 0, -0.05], uaR: [-1.0 - 0.22 * sin(a), 0, -0.05], faL: [-0.75 + 0.3 * cos(a), 0, -0.35], faR: [-0.75 - 0.3 * cos(a), 0, -0.35], sp: [0.35, 0, 0], hd: [0.1, 0, 0], hip: [0, -0.04 - 0.03 * u, 0] }; },
    go: { dur: 0.6, f: (t) => { const k = ease(t / 0.14); return { uaR: [1.0 - 2.7 * k, 0, 0.15], faR: [-0.2, 0, 0], uaL: [0.3 * k, 0, 0.6], sp: [0.6 - 0.35 * k, -0.4 + 0.8 * k, 0], hd: [-0.5, 0, 0], hip: [0, -0.07, 0.04], ftL: [0, 0, 0.07], ftR: [0, 0, -0.07] }; } },
    finisher: 'hammer',
  },
  // the robot: moves in steps, stops dead
  robot: {
    face: { mad: 'furious', run: 'focus', hit: 'dizzy', heavy: 'jawdrop', land: 'happy', ko: 'laugh', miss: 'confused', idle: ['suspicious', 'happy'], charge: 'focus', go: 'roar', win: 'laugh', lose: 'dizzy', grab: 'evil' },
    sway: 0.5, bob: 0.4, jump: 'stiff', guard: 0.1, snap: true,
    stand: (t) => { const q = floor(t * 1.4) % 4; return { ua: [-0.15, 0, 0.12], fa: [-1.35, 0, 0], hd: [0, [0, 0.45, 0, -0.45][q], 0], ch: [0, [0, 0.1, 0, -0.1][q], 0] }; },
    run: (p) => ({ ua: [sin(p) > 0 ? 0.75 : -0.75, 0, 0.12], fa: [-1.57, 0, 0], sp: [0.12, 0, 0], hd: [-0.1, 0, 0] }),
    idle: [
      { dur: 3.2, f: (t) => { const q = floor(t * 2.5) % 4; return { uaL: [q < 2 ? -1.57 : 0, 0, q === 3 ? 1.3 : 0.1], faL: [q % 2 ? -1.57 : 0, 0, 0], uaR: [q < 2 ? 0 : -1.57, 0, q === 1 ? 1.3 : 0.1], faR: [q % 2 ? 0 : -1.57, 0, 0], ch: [0, q < 2 ? 0.35 : -0.35, 0], hd: [0, q < 2 ? -0.6 : 0.6, 0], face: 'happy' }; } },
      { dur: 2.4, f: (t) => ({ ua: [-0.15, 0, 0.12], fa: [-1.35, 0, 0], hd: [0, 2 * PI * ease((t - 0.4) / 1.4), 0], face: 'suspicious' }) },
    ],
    taunt: { dur: 1.4, f: (t) => ({ ua: [-7 * t, 0, 0.35], fa: [0, 0, 0], hd: [0, 4 * PI * ease(t / 1.3), 0], hip: [0, -0.02 * beat(t, 9), 0], face: 'laugh' }), sfx: [[0.05, 'windmill_creak', 2.2, 1], [0.5, 'countdown_tick', 1.8, 0.4], [0.75, 'countdown_tick', 2.1, 0.4], [1.0, 'countdown_tick', 2.4, 0.4]] },
    win: { dur: 3.2, f: (t) => { const q = floor(t * 3.75) % 8, L = q % 2; return { uaL: [L ? -2.9 : -1.57, 0, 0.1], faL: [L ? 0 : -1.57, 0, 0], uaR: [L ? -1.57 : -2.9, 0, 0.1], faR: [L ? -1.57 : 0, 0, 0], hp: [0, [0.4, 0, -0.4, 0][q % 4], 0], hd: [0, [-0.7, 0, 0.7, 0][q % 4], 0], hop: 0.04 * abs(sin(t * 3.75 * PI)), face: q < 4 ? 'laugh' : 'wink' }; } },
    charge: (t, u) => ({ uaR: [-1.1, 0, 0.2], faR: [-0.45 + 0.05 * sin(t * 60) * u, 0, 0], haR: [0, 14 * t * u, 0], uaL: [-1.2, 0, -0.35], faL: [-0.9, 0, -0.5], ch: [0, -0.45 * u, 0], hd: [0, 0.4 * u, 0], hip: [0, -0.035 * u, -0.03 * u] }),
    go: { dur: 0.85, f: (t) => { const k = env(t, 0, 0.05, 0.6, 0.85), r = env(t, 0, 0.05, 0.1, 0.4); return { uaR: [-1.5, 0, -0.05], faR: [0, 0, 0], uaL: [-1.3 * k, 0, -0.5 * k], faL: [-0.6 * k, 0, -0.5 * k], sp: [-0.35 * r, 0, 0], ch: [0, 0.25 * k, 0], hd: [0, -0.2 * k, 0], hip: [0, 0, -0.07 * r] }; } },
    finisher: 'backfist',
  },
  // the skeleton: nothing is properly attached
  hueso: {
    face: { rest: 'happy', mad: 'evil', run: 'laugh', hit: 'dizzy', heavy: 'jawdrop', land: 'laugh', ko: 'wink', miss: 'whistle', idle: ['wink', 'laugh'], charge: 'evil', go: 'grin', win: 'laugh', lose: 'jawdrop', grab: 'crazy' },
    sway: 1.2, bob: 1.6, jump: 'flail', guard: 0.1,
    stand: (t) => ({ uaL: [-0.1, 0, 0.35], faL: [0.15 * sin(t * 3), 0, 0.5 + 0.2 * sin(t * 2.3)], uaR: [0.35, 0, 0.75], faR: [-0.3, 0, -1.6], hp: [0, 0, 0.09], sp: [0, 0, -0.1], hd: [0, 0, 0.12 * sin(t * 1.7)] }),
    run: (p) => ({ ua: [0.3 + 0.9 * sin(p), 0, 0.5], fa: [-0.8 + 0.8 * sin(p * 2), 0, 0.4], sp: [-0.12, 0, 0.14 * sin(p)], hd: [0.1 * sin(p * 2), 0, 0.2 * sin(p)] }),
    idle: [
      { dur: 2.6, f: (t) => { const k = env(t, 0.1, 0.6, 1.7, 2.4); return { uaR: [-2.3 * k, 0, 0.45], faR: [-1.5 * k, 0, -0.35 * k], uaL: HIPS.ua, faL: HIPS.fa, sp: [0.45 * env(t, 0.7, 1.0, 1.4, 1.8), 0, 0], dg: { hat: [0.55 * k, 0, 0] }, face: 'wink' }; } },
      { dur: 2.8, f: (t) => { const s = sin(t * 12.5); return { hip: [0, -0.04, 0], ftL: [-0.03 * s, 0, 0], ftR: [-0.03 * s, 0, 0], ua: [-0.55, 0, -0.05 + 0.15 * s], fa: [-1.0, 0, -0.75], sp: [0.25, 0, 0], hd: [-0.2, 0, 0.12 * s], face: 'laugh' }; } },
    ],
    taunt: { dur: 1.5, f: (t) => { const s = sin(t * 12.5); return { uaL: [-1.2, 0, 1.0 + 0.6 * s], uaR: [-1.2, 0, 1.0 - 0.6 * s], fa: [-0.3, 0, 0.6 * s], ftL: [0.03, 0.08 * pos(s), 0.09 * pos(s)], ftR: [0.03, 0.08 * pos(-s), 0.09 * pos(-s)], hp: [0, 0, 0.1 * s], hd: [0, 0, -0.25 * s], hip: [0, -0.02, 0], face: 'laugh' }; }, sfx: [0.12, 0.37, 0.62, 0.87, 1.12].map((t, i) => [t, 'crate_hit', 2.0 + 0.2 * (i % 2), 0.45]) },
    win: { dur: 2, f: (t) => { const s = sin(t * 12.5), k = cos(t * 6.28); return { uaL: [-2.4 + 0.5 * s, 0, 0.6], uaR: [-2.4 - 0.5 * s, 0, 0.6], fa: [0, 0, 0.8 * s], ftL: [0.04 * pos(s), 0.1 * pos(s), 0.1 * pos(s)], ftR: [0.04 * pos(-s), 0.1 * pos(-s), 0.1 * pos(-s)], hp: [0, 0.35 * k, 0.12 * s], hd: [0, 0, -0.3 * s], hop: 0.03 * abs(s), dg: { hat: [-0.35 * abs(s), 0, 0.2 * s] }, face: 'laugh' }; } },
    charge: (t, u) => ({ uaR: [-2.4 + 0.25 * u, 0, 0.55], faR: [-1.3 - 0.4 * u, 0, 0], uaL: [-1.4, 0, 0.1], faL: [-0.1, 0, 0], ch: [-0.1, -0.55 * u, 0], hd: [0, 0.5 * u, 0], ftL: [0, 0, 0.06], ftR: [0, 0, -0.05] }),
    go: { dur: 0.5, f: (t) => { const k = ease(t / 0.12); return { uaR: [-2.4 + 1.5 * k, 0, 0.55 - 0.6 * k], faR: [-1.7 + 1.5 * k, 0, 0], uaL: [0.5 * k, 0, 0.4], ch: [0.15 * k, -0.55 + 1.05 * k, 0], hd: [0, 0.4 - 0.6 * k, 0], ftL: [0, 0, 0.06], ftR: [0, 0.04 * k, -0.05] }; } },
    finisher: 'backfist',
  },
  // the crocodile: low, patient, tail always talking
  croco: {
    face: { rest: 'grin', mad: 'evil', run: 'evil', hit: 'angry', heavy: 'shock', land: 'evil', ko: 'laugh', miss: 'suspicious', idle: ['evil', 'suspicious'], charge: 'evil', go: 'roar', win: 'laugh', lose: 'cry', grab: 'evil' },
    sway: 1.7, bob: 0.8, jump: 'tuck', guard: -0.1,
    stand: (t) => ({ ua: [-0.55, 0, 0.35], fa: [-0.95 + 0.1 * sin(t * 2.5), 0, -0.35], sp: [0.18, 0, 0], hd: [-0.12, 0.25 * sin(t * 0.9), 0], dg: { tail: [0, 0.5 * sin(t * 1.9), 0] } }),
    run: (p) => ({ ua: [-0.7 + 0.5 * sin(p), 0, 0.5], fa: [-0.8, 0, -0.2], sp: [0.42, 0.18 * sin(p), 0], hd: [-0.4, -0.15 * sin(p), 0], dg: { tail: [0.2, 0.75 * sin(p), 0] } }),
    idle: [
      { dur: 2.4, f: (t) => { const c = env(saw(t, 0.6), 0, 0.35, 0.4, 0.5); return { ua: [-0.55, 0, 0.35], fa: [-0.95, 0, -0.35], sp: [0.2, 0, 0], hd: [-0.25 * c, 0.5 * sin(t * 2.6), 0], face: c > 0.45 ? 'jawdrop' : 'grin', dg: { tail: [0, 0.7 * sin(t * 5), 0] } }; }, sfx: [[0.32, 'countdown_tick', 0.6, 0.4], [0.92, 'countdown_tick', 0.6, 0.4], [1.52, 'countdown_tick', 0.6, 0.4], [2.12, 'countdown_tick', 0.55, 0.5]] },
      { dur: 2.8, f: (t) => ({ uaR: [-1.75, 0, 0.1], faR: [-1.35 + 0.18 * sin(t * 13), 0, -0.3], uaL: HIPS.ua, faL: HIPS.fa, hd: [-0.1, -0.25, 0.15], face: 'disgust', dg: { tail: [0, 0.3 * sin(t * 2), 0] } }) },
    ],
    taunt: { dur: 1.4, f: (t) => ({ ua: [-1.3, 0, 0.35], fa: [-0.6 - 0.8 * pos(sin(t * 11)), 0, 0], sp: [0.3, 0.2 * sin(t * 4), 0], hd: [-0.3, 0, 0.18 * sin(t * 5.5)], hip: [0, -0.03, 0], face: beat(t, 3.4) ? 'jawdrop' : 'evil', dg: { tail: [-0.3, 1.1 * sin(t * 13), 0] } }), sfx: [[0.29, 'countdown_tick', 0.6, 0.5], [0.88, 'countdown_tick', 0.6, 0.5]] },
    win: { dur: 2.0, f: (t) => ({ spin: 2 * PI * ease(t / 1.4), ua: [-2.4, 0, 0.5], fa: [-0.5 + 0.4 * sin(t * 16), 0, 0], hd: [-0.2, 0.45, 0.1], hop: 0.04 * abs(sin(t * 9)), face: 'laugh', dg: { tail: [-0.4, -1.0, 0] } }) },
    charge: (t, u) => ({ spin: -1.0 * u, sp: [0.45 * u, -0.45 * u, 0], ua: [-0.6, 0, 0.7], fa: [-0.9, 0, 0], hd: [-0.3, 1.2 * u, 0], hip: [0, -0.07 * u, 0], ft: [0.03 * u, 0, 0], dg: { tail: [-0.2, -1.1 * u, 0] } }),
    go: { dur: 0.7, f: (t) => { const k = ease(t / 0.42), r = env(t, 0, 0.06, 0.4, 0.7); return { spin: -1.0 + (2 * PI + 1.0) * k, sp: [0.5 * r, 0.2 * r, 0], ua: [-0.5, 0, 0.7 + 0.6 * r], fa: [-0.4, 0, 0], hd: [-0.35 * r, 0.3 * r, 0], hip: [0, -0.08 * r, 0], ft: [0.03 * r, 0, 0], dg: { tail: [-0.15 * r, -0.9 * r, 0] } }; } },
    finisher: 'hammer',
  },
  // the rooster: chest first, head on a hinge
  gallo: {
    face: { rest: 'angry', mad: 'furious', run: 'angry', hit: 'shock', heavy: 'jawdrop', land: 'proud', ko: 'proud', miss: 'furious', idle: ['suspicious', 'proud'], charge: 'furious', go: 'furious', win: 'proud', lose: 'furious', grab: 'furious' },
    sway: 1.1, bob: 1.2, jump: 'flap', guard: 0.05, snap: true,
    stand: (t) => { const q = floor(t * 1.7) % 5; return { ua: [0.45, 0, 0.4], fa: [-0.5, 0, -0.2], ch: [-0.2, 0, 0], hd: [[0, 0.1, -0.05, 0.12, 0][q], [0, 0.5, 0.45, -0.5, -0.1][q], [0, 0.15, 0, -0.18, 0][q]] }; },
    run: (p) => ({ ua: [0.85, 0, 0.55 + 0.2 * sin(p * 2)], fa: [-0.25, 0, 0], ch: [0.1, 0, 0], nk: [0.4 * sin(p * 2), 0, 0], hd: [-0.4 * sin(p * 2), 0, 0], dg: { tail: [0.15 * sin(p * 2), 0, 0] } }),
    idle: [
      { dur: 2.4, f: (t) => { const s = saw(t, 0.6); return { ua: [0.5, 0, 0.5], fa: [-0.4, 0, 0], sp: [0.35, 0, 0], hd: [0.45, 0, 0], ftR: [0, 0.06 * pos(sin(s * PI)), 0.09 - 0.2 * ease(s)], hip: [0.03, 0, 0], face: 'suspicious' }; }, sfx: [[0.3, 'footstep', 1.3, 1], [0.9, 'footstep', 1.3, 1], [1.5, 'footstep', 1.3, 1]] },
      { dur: 2.6, f: (t) => { const k = env(t, 0, 0.35, 2.1, 2.6); return { uaL: [-0.6 * k, 0, 1.3 * k], faL: [-0.7 * k, 0, 0.3], uaR: [0.45, 0, 0.4], hd: [0.35 * k + 0.18 * pos(sin(t * 17)) * k, 0.95 * k, 0], face: 'proud' }; } },
    ],
    taunt: { dur: 1.5, f: (t) => { const k = env(t, 0.1, 0.4, 1.15, 1.5), f = sin(t * 26); return { ua: [0.2, 0, 1.2 + 0.5 * f * k], fa: [0, 0, 0.4 * f * k], sp: [-0.25 * k, 0, 0], nk: [-0.2 * k, 0, 0], hd: [-0.55 * k, 0, 0.06 * f], hop: 0.03 * k, face: k > 0.4 ? 'roar' : 'proud', dg: { tail: [-0.35 * k, 0, 0], comb: [0, 0, 0.2 * f * k] } }; }, sfx: [[0.15, 'punch_swing', 1.6, 0.35], [0.45, 'punch_swing', 1.7, 0.35], [0.75, 'punch_swing', 1.65, 0.35], [1.0, 'punch_swing', 1.75, 0.35]] },
    win: { dur: 2.4, f: (t) => { const s = sin(t * 10.5); return { spin: 2 * PI * saw(t, 2.4), ua: [0.3, 0, 1.0 + 0.6 * abs(s)], fa: [0, 0, 0.2], ch: [-0.25, 0, 0], ftL: [0, 0.09 * pos(s), 0.06 * pos(s)], ftR: [0, 0.09 * pos(-s), 0.06 * pos(-s)], nk: [0.3 * s, 0, 0], hd: [-0.3 * s - 0.2, 0, 0], face: 'proud', dg: { tail: [-0.3, 0, 0] } }; } },
    charge: (t, u) => ({ ua: [0.6 * u, 0, 0.5 + 0.7 * u], fa: [-0.2, 0, 0], sp: [-0.3 * u, 0, 0], nk: [-0.3 * u, 0, 0], hd: [0.4 * u + 0.05 * sin(t * 50) * u, 0, 0], ftR: [0, 0.05 * pos(sin(t * 14)), -0.05], hip: [0, -0.02, -0.05 * u], dg: { tail: [-0.45 * u, 0, 0], comb: [0, 0, 0.2 * sin(t * 45) * u] } }),
    go: { dur: 1.0, f: (t) => { const k = env(t, 0, 0.06, 0.8, 1.0), s = pos(sin(t * 48)); return { ua: [0.9 * k, 0, 0.9], fa: [-0.1, 0, 0], sp: [0.45 * k, 0, 0], nk: [(0.7 * s - 0.2) * k, 0, 0], hd: [(0.35 * s - 0.45) * k, 0, 0], hip: [0, -0.03 * k, 0.05 * k], ftL: [0, 0.05 * pos(sin(t * 24)), 0], ftR: [0, 0.05 * pos(-sin(t * 24)), 0], dg: { tail: [-0.4 * k, 0, 0] } }; } },
    finisher: 'headbutt',
  },
  // the wizard: hands in his sleeves, half asleep
  hongo: {
    face: { rest: 'sleepy', mad: 'suspicious', run: 'blow', hit: 'shock', heavy: 'jawdrop', land: 'smug', ko: 'smug', miss: 'bored', idle: ['sleep', 'suspicious'], charge: 'strain', go: 'blow', win: 'happy', lose: 'bored', grab: 'smirk' },
    sway: 1.3, bob: 0.7, jump: 'stiff', guard: -0.3,
    stand: (t) => ({ ua: [-0.6, 0, 0.0], fa: [-0.7, 0, -1.0], sp: [0.06, 0, 0.05 * sin(t * 1.2)], hd: [0.08 + 0.06 * sin(t * 1.2), 0, 0.07 * sin(t * 0.9)] }),
    run: (p) => ({ ua: [0.85, 0, 0.3], fa: [-0.1, 0, 0], sp: [0.4, 0, 0.1 * sin(p)], hd: [-0.3, 0, -0.08 * sin(p)] }),
    idle: [
      { dur: 4.2, f: (t) => { const k = env(t, 0.2, 1.8, 3.5, 3.8), j = env(t, 3.5, 3.6, 3.7, 4.2); return { ua: [-0.6, 0, 0], fa: [-0.7, 0, -1.0], sp: [0.2 * k, 0, 0.12 * k], hd: [0.45 * k - 0.35 * j, 0, 0.2 * k], hop: 0.05 * j, face: j > 0.2 ? 'shock' : 'sleep', dg: { cap: [0.2 * k - 0.4 * j, 0, 0] } }; } },
      { dur: 3.0, f: (t) => ({ uaR: [-1.0, 0, -0.1], faR: [-1.55 + 0.35 * sin(t * 4), 0, -0.55], uaL: [0.4, 0, 0.1], faL: [-0.8, 0, -0.9], hd: [-0.05, 0.3 * sin(t * 1.4), 0.1], face: 'suspicious' }) },
    ],
    taunt: { dur: 1.5, f: (t) => ({ uaL: [-1.6 + 0.4 * sin(t * 9), 0, 0.3], uaR: [-1.6 - 0.4 * sin(t * 9), 0, 0.3], fa: [-0.5, 0, -0.3], ha: [0.5 * sin(t * 24), 0, 0], sp: [0.1, 0.2 * sin(t * 4.5), 0], hd: [0.05, 0, 0.12 * sin(t * 4.5)], face: 'crazy', dg: { cap: [0, 0, 0.25 * sin(t * 9)] } }), sfx: [[0.1, 'gem', 0.8, 0.8], [0.5, 'gem', 0.9, 0.8], [0.9, 'gem', 1.05, 0.8]] },
    win: { dur: 3.0, f: (t) => { const s = sin(t * 4.2); return { spin: 2 * PI * saw(t, 3), ua: [-2.6, 0, 0.35 + 0.15 * s], fa: [-0.2, 0, 0], ha: [0, 0, 0.5 * sin(t * 14)], hd: [-0.15, 0, 0.12 * s], hop: 0.05 * abs(sin(t * 6)), face: 'happy', dg: { cap: [0, 0, 0.3 * s] } }; } },
    charge: (t, u) => ({ ua: [-0.7 - 0.6 * u, 0, 0.1], fa: [-1.3, 0, -0.7], sp: [0.25 * u, 0, 0], hd: [0.35 * u, 0, 0.05 * sin(t * 40) * u], hip: [0, -0.1 * u, 0], dg: { cap: [0.15 * u, 0, 0.12 * sin(t * 40) * u] } }),
    go: { dur: 0.7, f: (t) => { const k = env(t, 0, 0.08, 0.4, 0.7); return { ua: [-2.5 * k, 0, 0.7], fa: [-0.2, 0, 0], sp: [-0.25 * k, 0, 0], hd: [-0.3 * k, 0, 0], hop: 0.13 * env(t, 0, 0.1, 0.14, 0.4), dg: { cap: [-0.6 * k, 0, 0] } }; } },
    finisher: 'uppercut',
  },
  // the captain: his arms have opinions of their own
  pulpo: {
    face: { mad: 'suspicious', run: 'grit', hit: 'pain', heavy: 'shock', land: 'smirk', ko: 'evil', miss: 'disgust', idle: ['suspicious', 'smug'], charge: 'evil', go: 'grin', win: 'laugh', lose: 'disgust', grab: 'evil' },
    sway: 1.6, bob: 1.0, jump: 'spin', guard: 0.05,
    stand: (t) => ({ uaL: [-0.3 + 0.2 * sin(t * 2.1), 0, 0.5 + 0.15 * sin(t * 1.6)], uaR: [-0.3 + 0.2 * sin(t * 2.1 + 2), 0, 0.5 + 0.15 * sin(t * 1.6 + 1)], faL: [-0.8 + 0.3 * sin(t * 2.1 - 0.8), 0, 0.2], faR: [-0.8 + 0.3 * sin(t * 2.1 + 1.2), 0, 0.2], hp: [0, 0, 0.05 * sin(t * 1.3)], hd: [-0.05, 0, -0.06 * sin(t * 1.3)] }),
    run: (p) => ({ uaL: [0.4 + 0.5 * sin(p * 2), 0, 1.0], uaR: [0.4 + 0.5 * sin(p * 2 + 2), 0, 1.0], faL: [0.7 * sin(p * 2 - 1), 0, 0.5 * sin(p * 2)], faR: [0.7 * sin(p * 2 + 1), 0, 0.5 * sin(p * 2 + 2)], sp: [0.22, 0, 0.12 * sin(p)], hd: [-0.15, 0, 0] }),
    idle: [
      { dur: 3.0, f: (t) => { const k = env(t, 0, 0.4, 2.6, 3.0); return { uaR: [-1.75 * k, 0, 0.05], faR: [-1.15 * k, 0, -0.35], uaL: [-1.6 * k, 0, 0.0], faL: [-0.45 * k, 0, -0.35], ch: [0, 0.6 * sin(t * 1.6) * k, 0], hd: [0, 0, -0.1], face: 'suspicious' }; } },
      { dur: 2.6, f: (t) => ({ uaL: [0, 0, 1.0 + 0.35 * sin(t * 6)], faL: [0, 0, 0.5 * sin(t * 6 - 1.1)], haL: [0, 0, 0.7 * sin(t * 6 - 2.2)], uaR: [0, 0, 1.0 + 0.35 * sin(t * 6 - 5)], faR: [0, 0, 0.5 * sin(t * 6 - 3.9)], haR: [0, 0, 0.7 * sin(t * 6 - 2.8)], ch: [0, 0, 0.08 * sin(t * 6 - 2.5)], face: 'smug' }) },
    ],
    taunt: { dur: 1.4, f: (t) => { const k = t < 0.7; return { uaR: k ? [-1.7, 0, 0.9] : HIPS.ua, faR: k ? [-1.9, 0, -0.35] : HIPS.fa, uaL: HIPS.ua, faL: HIPS.fa, sp: [k ? 0 : -0.2, 0, 0], hd: [k ? 0 : -0.2 + 0.08 * sin(t * 24), 0, 0], face: k ? 'smirk' : 'laugh', dg: { beard: [0.25 * sin(t * 24) * !k, 0, 0] } }; }, sfx: [[0.05, 'punch_swing', 1.8, 0.3], [0.75, 'bell', 1.4, 0.4]] },
    win: { dur: 2.0, f: (t) => { const s = sin(t * 12.5); return { ...CROSS, ftL: [0.03, 0.07 * pos(s), 0.1 * pos(s)], ftR: [0.03, 0.07 * pos(-s), 0.1 * pos(-s)], hop: 0.04 * abs(s), hp: [0, 0.25 * sin(t * 6.25), 0], hd: [0, 0, 0.12 * s], face: 'laugh', dg: { beard: [0.3 * abs(s), 0, 0.2 * s], feather: [0.3 * s, 0, 0] } }; } },
    charge: (t, u) => ({ uaR: [-0.6 + 1.6 * u, 0, 0.7], faR: [-1.2 - 0.4 * u, 0, 0.3 * sin(t * 20) * u], uaL: [-1.4, 0, 0.1], faL: [-0.2, 0, 0], ch: [0, -0.55 * u, 0], hd: [0, 0.5 * u, 0], hip: [0, -0.03 * u, 0], ftL: [0, 0, 0.05], ftR: [0, 0, -0.05] }),
    go: { dur: 0.95, f: (t) => { const k = ease(t / 0.08), r = env(t, 0.4, 0.55, 0.75, 0.95); return { uaR: [1.0 - 2.5 * k + 1.0 * r, 0, 0.1], faR: [-0.1 - 1.2 * r, 0, 0], uaL: [0.5 * k - 1.4 * r, 0, 0.4], faL: [-0.4 - 0.8 * r, 0, 0], ch: [0.1, -0.55 + 0.9 * k - 0.5 * r, 0], sp: [0.15 - 0.4 * r, 0, 0], ftL: [0, 0, 0.05], ftR: [0, 0, -0.05] }; } },
    finisher: 'hook',
  },
  // the diver: the whole world is under water
  buzo: {
    face: { rest: 'happy', mad: 'angry', run: 'strain', hit: 'ouch', heavy: 'jawdrop', land: 'happy', ko: 'laugh', miss: 'worried', idle: ['confused', 'happy'], charge: 'blow', go: 'blow', win: 'laugh', lose: 'sad', grab: 'grit' },
    sway: 2.2, bob: 0.5, jump: 'float', guard: -0.1,
    stand: (t) => ({ ua: [-0.35 + 0.18 * sin(t * 1.3), 0, 0.5 + 0.12 * sin(t * 1.3)], fa: [-0.6 + 0.15 * sin(t * 1.3 - 0.8), 0, 0], sp: [0.05 * sin(t * 1.3), 0, 0.06 * sin(t * 0.9)], hd: [0.04 * sin(t * 1.3 - 1), 0, -0.05 * sin(t * 0.9)] }),
    run: (p) => ({ ua: [-0.6 + 0.8 * sin(p), 0, 0.6 + 0.2 * cos(p)], fa: [-0.7 - 0.4 * cos(p), 0, 0], sp: [0.3, 0.25 * sin(p), 0.14 * sin(p)], hd: [-0.15, 0, 0] }),
    idle: [
      { dur: 2.4, f: (t) => ({ uaR: [-1.9, 0, 0.8], faR: [-1.75 + 0.35 * pos(sin(t * 13)), 0, -0.5], uaL: [-0.3, 0, 0.3], faL: [-0.4, 0, 0], hd: [0, 0.1, 0.12 + 0.05 * pos(sin(t * 13))], face: 'confused' }), sfx: [[0.4, 'crate_hit', 1.9, 0.5], [0.88, 'crate_hit', 1.9, 0.5], [1.36, 'crate_hit', 2.0, 0.5]] },
      { dur: 3.2, f: (t) => { const a = t * 3.9; return { ua: [-1.5 + 0.5 * cos(a), 0, 0.5 + 0.7 * sin(a)], fa: [-0.5 + 0.4 * cos(a), 0, 0], sp: [0.3, 0, 0], hd: [-0.35, 0, 0], hop: 0.03 + 0.03 * sin(a), face: 'happy' }; } },
    ],
    taunt: { dur: 1.6, f: (t) => { const k = env(t, 0, 0.3, 1.3, 1.6), a = t * 8; return { uaL: [-1.5 + 1.0 * sin(a), 0, 0.5], uaR: [-1.5 - 1.0 * sin(a), 0, 0.5], fa: [-0.3, 0, 0], sp: [0.5 * k, 0.3 * sin(a), 0], hd: [-0.5 * k, 0, 0.2 * sin(a)], hop: 0.07 * k, ft: [0, 0, -0.06 * k], face: 'blow' }; }, sfx: [[0.1, 'gulp', 1.3, 0.6], [0.8, 'gulp', 1.5, 0.6]] },
    win: { dur: 3.2, f: (t) => { const a = t * 3.93; return { hop: 0.12 + 0.05 * sin(a), ua: [-2.0 + 0.9 * cos(a), 0, 0.7 + 0.5 * sin(a)], fa: [-0.3, 0, 0], ftL: [0.02, 0, 0.06 * sin(a * 2)], ftR: [0.02, 0, -0.06 * sin(a * 2)], hd: [-0.2, 0, 0.15 * sin(a)], spin: 0.7 * sin(a / 2), face: 'laugh' }; } },
    charge: (t, u) => ({ ua: [-0.3, 0, 0.7 + 0.3 * u], fa: [-1.5, 0, -0.4], sp: [-0.3 * u, 0, 0], ch: [-0.2 * u, 0, 0], hd: [-0.25 * u, 0, 0], hip: [0, 0.01 * u, -0.05 * u] }),
    go: { dur: 0.75, f: (t) => { const k = env(t, 0, 0.12, 0.5, 0.75); return { ua: [-0.9 * k, 0, 0.7], fa: [-1.3, 0, -0.5], sp: [0.35 * k, 0, 0], hd: [-0.15 * k, 0, 0], hip: [0, -0.02, 0.05 * k] }; } },
    finisher: 'hammer',
  },
  // the mummy: four thousand years of good posture
  faraon: {
    face: { rest: 'bored', mad: 'furious', run: 'sleepy', hit: 'shock', heavy: 'jawdrop', land: 'smug', ko: 'bored', miss: 'disgust', idle: ['yawn', 'smug'], charge: 'focus', go: 'roar', win: 'proud', lose: 'disgust', grab: 'evil' },
    sway: 1.4, bob: 0.5, jump: 'stiff', guard: -0.15,
    stand: (t) => ({ ua: [-0.75, 0, -0.15], fa: [-0.85, 0, -1.25], ch: [-0.08, 0, 0], hd: [-0.08 + 0.03 * sin(t * 1.5), 0.15 * sin(t * 0.6), 0] }),
    run: (p) => ({ ua: [-1.55 + 0.1 * sin(p * 2), 0, 0.02], fa: [-0.05, 0, 0], ha: [0.5, 0, 0], sp: [0.05, 0, 0.16 * sin(p)], hd: [-0.1, 0, -0.2 * sin(p)] }),
    idle: [
      { dur: 3.4, f: (t) => { const k = env(t, 0.3, 1.2, 2.3, 3.2); return { uaR: [-1.4 * k - 0.75 * (1 - k), 0, 0.2], faR: [-1.9 * k - 0.85 * (1 - k), 0, -0.4], uaL: [0.2 - 1.0 * (1 - k), 0, 0.9 * k], faL: [-0.4, 0, -0.9 * (1 - k)], sp: [-0.2 * k, 0, 0], hd: [-0.1 * k, 0, 0.1 * k], face: 'yawn' }; } },
      { dur: 3.0, f: (t) => EGYPT(floor(t * 1.35) % 2, t) },
    ],
    taunt: { dur: 1.5, f: (t) => ({ ...EGYPT(floor(t * 3.4) % 2, t), nk: [0, 0, 0.22 * sin(t * 10.6)] }), sfx: [[0.05, 'pop', 0.7, 0.5], [0.35, 'pop', 0.8, 0.5], [0.65, 'pop', 0.7, 0.5], [0.95, 'pop', 0.8, 0.5]] },
    win: { dur: 2.4, f: (t) => { const q = floor(t * 3.33) % 2, s = sin(t * 10.5); return { ...EGYPT(q, t), hip: [0.05 * sin(t * 5.2), -0.02, 0], ftL: [0, 0.06 * pos(s), 0], ftR: [0, 0.06 * pos(-s), 0], hd: [0, q ? 0.9 : -0.9, 0], face: 'proud' }; } },
    charge: (t, u) => ({ ua: [-0.75, 0, -0.25], fa: [-1.2, 0, -1.3], sp: [0.12 * u, 0, 0], hd: [0.25 * u, 0, 0], hip: [0.006 * sin(t * 60) * u, -0.08 * u, 0], ft: [-0.02 * u, 0, 0] }),
    go: { dur: 1.05, f: (t) => { const e = ease((t - 0.62) / 0.08), r = env(t, 0.62, 0.7, 0.85, 1.05); return { ua: [-0.75 - 2.1 * r, 0, -0.2 + 0.6 * r], fa: [-1.2 * (1 - e), 0, -1.3 * (1 - e)], sp: [-0.25 * r, 0, 0], hd: [-0.4 * r, 0, 0] }; } },
    finisher: 'headbutt',
  },
  // the scarecrow: stuffed, so nothing hurts and nothing holds
  calabaza: {
    face: { rest: 'evil', mad: 'furious', run: 'crazy', hit: 'crazy', heavy: 'jawdrop', land: 'laugh', ko: 'evil', miss: 'laugh', idle: ['evil', 'crazy'], charge: 'evil', go: 'roar', win: 'crazy', lose: 'sad', grab: 'crazy' },
    sway: 1.5, bob: 1.4, jump: 'flail', guard: 0.0,
    stand: (t) => ({ uaL: [0, 0, 0.95 + 0.06 * sin(t * 1.9)], uaR: [0, 0, 0.95 + 0.06 * sin(t * 1.9 + 1.4)], fa: [0.25 * sin(t * 2.4), 0, -0.95], hp: [0, 0, 0.05 * sin(t * 1.2)], hd: [0.1, 0, 0.22 * sin(t * 1.2)] }),
    run: (p) => ({ uaL: [-1.3 + 0.9 * sin(p), 0, 0.7], uaR: [-1.3 - 0.9 * sin(p), 0, 0.7], fa: [0.7 * sin(p * 2), 0, 0.4 * cos(p)], sp: [-0.1, 0, 0.2 * sin(p)], hd: [0.2, 0, 0.35 * sin(p + 0.6)] }),
    idle: [
      { dur: 2.8, f: (t) => { const q = floor(t * 1.4) % 4; return { ua: [0, 0, 0.95], fa: [0, 0, -0.95], hd: [0.1, [0, 0.5, 0, -0.5][q], [0.75, 0.2, -0.75, -0.2][q]], face: 'evil' }; } },
      { dur: 2.4, f: (t) => { const s = sin(t * 14); return { uaL: [-1.2 + 0.7 * s, 0, 0.6], uaR: [-1.2 - 0.7 * s, 0, 0.6], fa: [0.6 * s, 0, 0], hip: [0.03 * s, 0, 0], hd: [0, 0, 0.35 * s], face: 'crazy' }; } },
    ],
    taunt: { dur: 1.3, f: (t) => { const a = env(t, 0, 0.35, 0.4, 0.5), b = env(t, 0.45, 0.52, 1.05, 1.3), s = sin(t * 45); return { ua: [-1.3 * a - 2.3 * b, 0, -0.2 * a + 0.8 * b], fa: [-1.7 * a, 0, -0.5 * a], ha: [0.4 * s * b, 0, 0], sp: [0.4 * a - 0.1 * b, 0, 0], hd: [0.4 * a - 0.2 * b, 0, 0.06 * s * b], hop: 0.08 * env(t, 0.45, 0.54, 0.56, 0.7), hip: [0, -0.05 * a, 0], face: b > 0.2 ? 'crazy' : 'evil' }; }, sfx: [[0.47, 'fall_off', 1.5, 0.5]] },
    win: { dur: 2.0, f: (t) => { const s = sin(t * 9.4), c = cos(t * 9.4); return { uaL: [-1.6 + 1.1 * s, 0, 0.8], uaR: [-1.6 - 1.1 * s, 0, 0.8], fa: [0.9 * c, 0, 0.5 * s], hp: [0, 0.3 * c, 0.2 * s], ftL: [0.02, 0.09 * pos(s), 0], ftR: [0.02, 0.09 * pos(-s), 0], hd: [0, 0, -0.5 * s], hop: 0.04 * abs(c), face: beat(t, 1) ? 'crazy' : 'laugh' }; } },
    charge: (t, u) => ({ ua: [0.6 * u, 0, 0.7], fa: [-0.3, 0, 0], sp: [-0.4 * u, 0, 0], hd: [-0.3 * u, 0, 0.05 * sin(t * 45) * u], hip: [0, 0.01, -0.05 * u] }),
    go: { dur: 1.15, f: (t) => { const k = env(t, 0, 0.1, 0.95, 1.15), s = sin(t * 50); return { ua: [0.8 * k, 0, 0.8], fa: [-0.2, 0, 0], sp: [0.45 * k, 0.18 * sin(t * 8) * k, 0], hd: [-0.35 * k, 0.12 * sin(t * 8) * k, 0.03 * s], hip: [0, -0.03 * k, 0.05 * k] }; } },
    finisher: 'uppercut',
  },
};
function EGYPT(q, t) {
  const a = q ? 'L' : 'R', b = q ? 'R' : 'L';
  return { ['ua' + a]: [-0.2, 0, 1.1], ['fa' + a]: [0, 0, 1.6], ['ha' + a]: [0, 0, 1.2], ['ua' + b]: [-0.1, 0, 0.8], ['fa' + b]: [0, 0, -1.3], ['ha' + b]: [0, 0, -1.2], hd: [0, q ? 0.9 : -0.9, 0], hip: [0, -0.02 * abs(sin(t * 8)), 0], face: 'smug' };
}

/** how the losers take it: each fighter's `lose` face picks one */
export const LOSE = {
  cry: { dur: 1.6, f: (t) => ({ ua: [-1.75, 0, 0.0], fa: [-1.95, 0, -0.45], ha: [0, 0, 0.35 * sin(t * 16)], sp: [0.3 + 0.05 * sin(t * 16), 0, 0], hd: [0.3, 0, 0], face: 'cry' }) },
  furious: { dur: 1.0, f: (t) => { const s = sin(t * 19); return { uaL: [-0.6 - 0.8 * pos(s), 0, 0.3], uaR: [-0.6 - 0.8 * pos(-s), 0, 0.3], fa: [-1.3, 0, 0], ftL: [0, 0.07 * pos(s), 0], ftR: [0, 0.07 * pos(-s), 0], sp: [0.2, 0, 0], hd: [0.1, 0, 0.12 * s], face: 'furious' }; } },
  sad: { dur: 2.4, f: (t) => ({ ua: [-0.15, 0, 0.0], fa: [-0.05, 0, 0], sp: [0.45, 0, 0], hd: [0.5, 0.25 * sin(t * 2.6), 0], ftR: [0, 0.03 * pos(sin(t * 5.2)), 0.06 * sin(t * 5.2)], face: 'sad' }) },
  bored: { dur: 1.8, f: (t) => ({ ua: [-1.15, 0, 0.12 * pos(sin(t * 7)) - 0.1], fa: [-0.9, 0, -0.35 + 0.25 * pos(sin(t * 7))], hd: [-0.05, 0, 0.12], face: 'bored' }) },
  disgust: { dur: 2.2, f: (t) => ({ ...CROSS, ch: [0, 0.5, 0], hd: [-0.12, 0.6 + 0.1 * sin(t * 9), 0], ftR: [0, 0.03 * pos(sin(t * 12)), 0], face: 'disgust' }) },
  dizzy: { dur: 1.6, f: (t) => ({ ua: [0.1, 0, 0.2], fa: [-0.2, 0, 0], sp: [0.35 + 0.08 * beat(t, 6), 0, 0.12 * sin(t * 4)], hd: [0.4, 0.3 * beat(t, 9), 0.3 * sin(t * 4)], face: 'dizzy' }) },
  jawdrop: { dur: 2.0, f: (t) => ({ ua: [-1.9, 0, 0.55], fa: [-1.9, 0, -0.15], sp: [-0.1, 0, 0], hd: [-0.1, 0.08 * sin(t * 14), 0], face: 'jawdrop' }) },
};

/** what a body does at the top of a jump (k: how close to the top, 0..1) */
export const JUMP = {
  tuck: (t) => ({ ua: [-0.9, 0, -0.3], fa: [-2.0, 0, 0], th: [-1.6, 0, 0.15], sh: [2.0, 0, 0], sp: [0.4, 0, 0], ooh: 1 }),
  star: () => ({ ua: [-0.6, 0, 1.9], fa: [0, 0, 0], th: [-0.1, 0, 0.7], sh: [0.1, 0, 0], sp: [-0.1, 0, 0], smile: 1 }),
  stiff: (t) => ({ ua: [0.1, 0, 0.35], fa: [0, 0, 0], th: [0, 0, 0], sh: [0.05, 0, 0], sp: [-0.05, 0, 0.06 * sin(t * 20)], ooh: 0.6 }),
  flail: (t) => ({ ua: [-1.8 + 1.1 * sin(t * 21), 0, 0.8], fa: [-0.6 + 0.6 * sin(t * 17), 0, 0.4 * sin(t * 13)], th: [-0.5 + 0.6 * sin(t * 18), 0, 0.3], sh: [0.7, 0, 0], sp: [0, 0, 0.15 * sin(t * 15)], open: 1 }),
  flap: (t) => ({ ua: [0.15, 0, 1.2 + 0.75 * sin(t * 30)], fa: [0, 0, 0.45 * sin(t * 30 - 1)], th: [0.35, 0, 0.1], sh: [0.7, 0, 0], sp: [0.1, 0, 0], open: 0.7 }),
  spin: (t) => ({ ua: [-0.3, 0, 1.25], fa: [0.4 * sin(t * 15), 0, 0.3], th: [-0.3, 0, 0.25], sh: [0.9, 0, 0], sp: [0, 0, 0], twirl: 1, smile: 0.8 }),
  float: (t) => ({ ua: [-1.3 + 0.5 * sin(t * 9), 0, 0.9], fa: [-0.3, 0, 0], th: [-0.5 + 0.35 * sin(t * 9), 0, 0.2], sh: [0.6, 0, 0], sp: [0.15, 0, 0], ooh: 1 }),
};

/** the clip of a fighter by name: 'taunt', 'win', 'lose', 'idle0', 'idle1', 'go' */
export function clipOf(P, name) {
  if (name === 'lose') return LOSE[P.face.lose] || LOSE.sad;
  if (name.startsWith('idle')) return P.idle[+name.slice(4) % P.idle.length];
  return P[name];
}
export { ease, env };
