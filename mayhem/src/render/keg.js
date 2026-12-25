// The powder barrel of the fights (feel.js TNT): red, with its three letters all the way round, so that nobody takes it for a box to
// hide behind. Modelled in code; one shape and one material for all of them.
import { BoxGeometry } from 'three';
import { Pile, ball, cyl, lathe } from './shapes.js';
const RED = 0xe23b2a, DARK = 0x3a2a2a, PAPER = 0xffefcf;
let kept = null;
function make() {
  const P = new Pile(), rAt = (y) => 0.345 + 0.075 * Math.sin((y - 0.05) / 0.9 * Math.PI), side = [[0.01, 0.05]]; for (let i = 0; i <= 12; i++) { const y = 0.05 + 0.9 * i / 12; side.push([rAt(y), y]); } side.push([0.3, 0.965], [0.29, 0.92], [0.01, 0.92]);
  P.add(lathe(side, 34), RED, { dark: 0.22 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = 0.35; for (const y of [0.13, 0.87]) P.add(new BoxGeometry(0.018, 0.15, 0.02), DARK, { at: [Math.sin(a) * rAt(y) * 0.995, y, Math.cos(a) * rAt(y) * 0.995], rot: [0, a, 0] }); }
  for (const y of [0.24, 0.76]) P.add(lathe([[rAt(y) - 0.02, y - 0.045], [rAt(y) + 0.025, y - 0.035], [rAt(y) + 0.03, y], [rAt(y) + 0.025, y + 0.035], [rAt(y) - 0.02, y + 0.045]], 34), DARK);
  P.add(lathe([[0.4, 0.33], [0.437, 0.34], [0.444, 0.5], [0.437, 0.66], [0.4, 0.67]], 34), PAPER);
  const put = (a0, x, y, w, h, tilt = 0) => { const R = 0.452, a = a0 + x / R; P.add(new BoxGeometry(w, h, 0.035), DARK, { at: [Math.sin(a) * R, 0.5 + y, Math.cos(a) * R], rot: [0, a, tilt] }); };
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; for (const x of [-0.265, 0.265]) { put(a, x - 0.05, 0.09, 0.1, 0.055); put(a, x + 0.05, 0.09, 0.1, 0.055); put(a, x, -0.025, 0.058, 0.2); } put(a, -0.078, 0, 0.052, 0.24); put(a, 0.078, 0, 0.052, 0.24); put(a, 0, 0, 0.05, 0.255, 0.55); }
  P.add(cyl(0.05, 0.06, 0.07, 12), DARK, { at: [0, 0.95, 0] }).add(cyl(0.022, 0.022, 0.2, 8), 0xe8d8a8, { at: [0.03, 1.05, 0], rot: [0, 0, -0.35] }).add(ball(0.045, 10, 8), 0xffc23a, { at: [0.066, 1.15, 0] });
  const m = P.mesh({ scale: 2.4, shadow: true }); m.castShadow = true; m.name = 'tnt'; return m;
}
/** stands on y 0.05 like the wooden barrel; the letters are part of the shape */
export function keg() { return (kept ||= make()).clone(); }
