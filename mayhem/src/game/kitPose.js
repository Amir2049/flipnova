// How each fighter's own attack and quick move are acted (rules: kits.js). Pure functions of time in his own frame, like
// armPose.js: where the hands go (R, L: x = his left, y = up from the shoulders, z = forward, in arm units), how far the chest
// turns and leans, and which other joints help (j). Read by the animator and by kitsFx.js, so the prop and the hand agree. Looks only.
const { sin, cos, min, max, PI } = Math, ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const REST = { R: [-0.3, -0.1, 0.4], L: [0.3, -0.1, 0.4] };
/** S: { t, wind, dur, style, n } */
export function kitPose(S) {
  const { t, wind, dur, style, n } = S, w = max(0.02, wind), up = ease(t / w), hit = t >= wind ? 1 : 0, h = ease((t - wind + 0.05) / 0.08), back = ease((t - wind - 0.09) / max(0.06, dur - wind - 0.1)), out = h * (1 - back), pre = up * (1 - h);
  const P = (R, L, o = {}) => ({ R, L, turn: 0, lean: 0, j: null, open: 0.7, ...o });
  if (style === 'over') return P(mix(mix(REST.R, [-0.32, 0.8, -0.45], up), [-0.02, 0.18, 1.05], h).map((v, i) => v + (REST.R[i] - v) * back), mix(REST.L, [0.3, 0.35, 0.6], pre), { turn: 0.55 * pre - 0.55 * out, lean: -0.3 * pre + 0.42 * out });
  if (style === 'fling') { const a = mix(REST.R, [0.22, 0.05, 0.38], up), b = [-0.75, 0.22, 0.5]; const R = mix(mix(a, b, h), REST.R, back); return P(R, [-R[0], R[1], R[2]], { lean: 0.25 * pre - 0.3 * out }); }
  if (style === 'lob') return P(mix(mix(mix(REST.R, [-0.3, -0.55, -0.35], up), [-0.12, 0.85, 0.75], h), REST.R, back), mix(REST.L, [0.35, 0.2, 0.5], up * (1 - back)), { turn: 0.4 * pre - 0.3 * out, lean: 0.3 * pre - 0.22 * out });
  if (style === 'spring') return P(mix(mix(mix(REST.R, [-0.38, 0.0, -0.4], up), [-0.08, 0.1, 0.9], h), REST.R, back), mix(REST.L, [0.25, 0.0, 0.1], up * (1 - back)), { turn: 0.75 * pre - 0.6 * out, lean: 0.14 * out - 0.14 * pre });
  if (style === 'bite') { const g = pre, c = out; return P([-0.1, 0.1 + 0.62 * g + 0.1 * c, 0.5 + 0.42 * h * (1 - back)], [0.1, 0.0 - 0.4 * g - 0.02 * c, 0.5 + 0.42 * h * (1 - back)], { lean: -0.2 * pre + 0.75 * out, open: up * (1 - h) * 1.2, j: { neck: [-0.25 * pre + 0.3 * out, 0, 0], head: [-0.35 * pre + 0.25 * out, 0, 0] } }); }
  if (style === 'peck') { const s = n % 2 ? 1 : -1; return P([-0.42, 0.05 + 0.3 * out, -0.35], [0.42, 0.05 + 0.3 * out, -0.35], { lean: -0.15 * pre + 0.62 * out, turn: 0.18 * s * out, open: 0.2, j: { neck: [-0.5 * pre + 0.7 * out, 0, 0], head: [-0.2 * pre + 0.35 * out, 0.1 * s * out, 0] } }); }
  if (style === 'whip' || style === 'lash') { const a0 = style === 'whip' ? -1.7 : -0.9, a = a0 * up + (1.9 - (style === 'lash' ? 0.8 : 0)) * h, R = [0.6 * sin(a) - 0.05, 0.16 + (style === 'lash' ? 0.6 * pre : 0), 0.55 * max(-0.3, cos(a)) + 0.12]; return P(mix(R, REST.R, back), mix(REST.L, [0.4, 0.15, 0.1], up * (1 - back)), { turn: a * 0.42 * (1 - back), lean: 0.16 * out }); }
  if (style === 'spray') { const k = hit ? Math.exp(-(t - wind) * 14) : 0; return P([-0.17, 0.08, 0.72 - 0.22 * k], [0.17, 0.08, 0.72 - 0.22 * k], { lean: 0.08 - 0.16 * k, open: 0.9 }); }
  if (style === 'spit') return P([-0.42, -0.05 + 0.15 * pre, 0.1 - 0.25 * out], [0.42, -0.05 + 0.15 * pre, 0.1 - 0.25 * out], { lean: -0.35 * pre + 0.5 * out, open: 1.2 * out, j: { neck: [-0.3 * pre + 0.25 * out, 0, 0], head: [-0.4 * pre + 0.2 * out, 0, 0] } });
  if (style === 'knee') { const k = ease(t / 0.05) * (1 - ease((t - 0.2) / 0.12)), s = n % 2 ? 'L' : 'R', o = s === 'L' ? 'R' : 'L'; return P([-0.45, 0.28, -0.25 * k], [0.45, 0.28, -0.25 * k], { lean: -0.2 * k, turn: 0.2 * k * (s === 'L' ? -1 : 1), j: { ['thigh' + s]: [-1.75 * k, 0, 0], ['shin' + s]: [2.0 * k, 0, 0], ['thigh' + o]: [0.55 * k, 0, 0], ['shin' + o]: [0.6 * k, 0, 0] }, legs: k }); }
  // the quick moves
  const k = ease(t / 0.07) * (1 - ease((t - dur + 0.08) / 0.1));
  if (style === 'bump') return P([-0.75, -0.1, -0.45 * k], [0.75, -0.1, -0.45 * k], { lean: -0.62 * k, open: 1, j: { head: [0.4 * k, 0, 0] } });
  if (style === 'dash') return P([-0.35, 0.1, -0.5 * k], [0.35, 0.1, -0.5 * k], { lean: 0.8 * k, open: 0.3, j: { head: [-0.6 * k, 0, 0] } });
  if (style === 'roll') return P([-0.12, 0.55 * k, 0.8], [0.12, -0.3 * k, 0.8], { lean: 0.95 * k, open: 1.3, j: { head: [-0.7 * k, 0, 0] } });
  if (style === 'hop') return P([-0.6, 0.55 * k, 0.3], [0.6, 0.55 * k, 0.3], { lean: -0.3 * k, open: 1 });
  if (style === 'plant') return P(mix(REST.R, [-0.15, -0.65, 0.75], k), mix(REST.L, [0.15, -0.65, 0.75], k), { lean: 0.8 * k, open: 0.3 });
  if (style === 'show') return P(mix(REST.R, [-0.55, 0.95, 0.25], k), mix(REST.L, [0.55, 0.95, 0.25], k), { lean: -0.35 * k, open: 1.3 * k, j: { head: [-0.35 * k, 0, 0] } });
  return P(REST.R, REST.L, { open: 0 });
}
/** how each quick move is acted, and for how long */
export const QUICK_ACT = { titan: 'bump', relampago: 'dash', cacto: 'plant', yeti: 'plant', robot: 'show', croco: 'roll', gallo: 'show', hongo: 'plant', pulpo: 'hop', buzo: 'show', faraon: 'over', calabaza: 'hop' };
