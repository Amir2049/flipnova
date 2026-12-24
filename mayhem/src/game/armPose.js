// How a weapon is carried and swung: where the hands go and which way the thing points. Pure functions of time, in the
// fighter's own frame (x = his left, y = up from the shoulders, z = forward, all in arm units), read by the animator
// (the hands) and by weaponsFx.js (the thing and its smear), so both always agree. Looks only.
const { sin, cos, min, max } = Math, ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const HIT = 0.085;      // s the blow itself takes; it is over at `wind`
export const CARRY = {
  over: { R: [-0.3, -0.12, 0.42], d: [-0.22, 0.86, -0.46] }, side: { R: [-0.34, -0.1, 0.36], d: [-0.3, 0.9, -0.3] }, slap: { R: [-0.34, -0.16, 0.5], d: [-0.22, 0.95, 0.22] }, aim: { R: [-0.16, -0.1, 0.52], L: [0.14, -0.06, 0.78], d: [0.02, 0.04, 1] },
};
/** S: { t, wind, dur, style, n } or null → { R, L (null: the left hand is free), d, turn (chest) } */
export function armPose(style, S = null) {
  const C = CARRY[style] || CARRY.side; if (!S) return { R: C.R, L: C.L || null, d: C.d, turn: 0 };
  const t = S.t, w0 = max(0.001, S.wind - HIT), up = ease(t / w0), hit = min(1, max(0, (t - w0) / HIT)), h = hit * hit, back = ease((t - S.wind - 0.1) / max(0.08, S.dur - S.wind - 0.1));
  if (style === 'over') {
    const A = { R: [-0.1, 0.95, -0.12], d: [0, 0.45, -0.9] }, a = -1.1 + h * 2.75, B = { R: [-0.04, 0.95 - 1.3 * h, -0.12 + 1.0 * sin(min(1, h) * 1.57)], d: [0, cos(a), sin(a)] }, P = hit > 0 ? B : { R: mix(C.R, A.R, up), d: mix(C.d, A.d, up) };
    const R = mix(P.R, C.R, back), d = mix(P.d, C.d, back), two = max(0, min(up, 1) - back); return { R, L: two > 0.4 ? [R[0] + 0.2, R[1] + 0.03, R[2] + 0.02] : null, d, turn: 0, lean: hit > 0 ? 0.55 * h * (1 - back) : -0.35 * up };
  }
  if (style === 'aim') { const k = t >= S.wind ? Math.exp(-(t - S.wind) * 9) : -0.35 * up; return { R: [C.R[0], C.R[1] + 0.08 * k, C.R[2] - 0.4 * max(0, k) + 0.1 * min(0, k)], L: [C.L[0], C.L[1] + 0.08 * k, C.L[2] - 0.4 * max(0, k)], d: [0.02, 0.04 + 0.35 * max(0, k), 1], turn: 0, lean: -0.3 * max(0, k) }; }
  const m = style === 'slap' && S.n % 2 ? -1 : 1, a0 = (style === 'slap' ? -1.5 : -2.25) * m, a1 = (style === 'slap' ? 1.25 : 1.75) * m, a = a0 + (a1 - a0) * h, at = (q, y) => ({ R: [0.5 * sin(q) - 0.08, y, 0.5 * max(-0.25, cos(q)) + 0.12], d: [sin(q), 0.12, cos(q)] });
  const W = at(a0, 0.22), P = hit > 0 ? at(a, 0.22 - 0.14 * h) : { R: mix(C.R, W.R, up), d: mix(C.d, W.d, up) }, R = mix(P.R, C.R, back), two = style === 'side' && up - back > 0.4; return { R, L: two ? [R[0] + 0.12, R[1] - 0.06, R[2] + 0.05] : null, d: mix(P.d, C.d, back), turn: (hit > 0 ? a * 0.36 : a0 * 0.36 * up) * (1 - back) };
}
