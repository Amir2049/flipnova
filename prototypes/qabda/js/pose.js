// ------------------------------------------------------------ a pose is one flat list of numbers, so any two poses blend
export const SLOT = { hip: [0, 3], hr: [3, 3], ch: [6, 3], hd: [9, 3], lh: [12, 3], rh: [15, 3], le: [18, 3], re: [21, 3], lf: [24, 5], rf: [29, 5], lk: [34, 3], rk: [37, 3], rr: [40, 3], ro: [43, 3] }, PN = 46;
export function pose(base, o) { const p = new Float32Array(PN); if (base) p.set(base); for (const k in o) { const [i, n] = SLOT[k]; for (let j = 0; j < Math.min(n, o[k].length); j++) p[i + j] = o[k][j]; } return p; }
export const STANCE = pose(null, { hip: [0, -.085, 0], hr: [6, -38, 0], ch: [7, -8, 0], hd: [4, -8, 0], lh: [.03, 1.4, .43], rh: [-.17, 1.36, .25], le: [.75, -.8, -.1], re: [-.7, -.9, -.2], lf: [.08, 0, .25, 0, -18], rf: [-.13, 0, -.29, 0, -62], lk: [.25, 0, 1], rk: [-.75, 0, .7], rr: [0, 0, 0], ro: [0, 0, 0] });
export function mirror(a, o) { // left <-> right
  const sw = [['lh', 'rh'], ['le', 're'], ['lf', 'rf'], ['lk', 'rk']]; o.set(a); for (const k of ['hip', 'ro']) o[SLOT[k][0]] = -a[SLOT[k][0]]; for (const k of ['hr', 'ch', 'hd', 'rr']) { const i = SLOT[k][0]; o[i + 1] = -a[i + 1]; o[i + 2] = -a[i + 2]; }
  for (const [l, r] of sw) { const i = SLOT[l][0], j = SLOT[r][0], n = SLOT[l][1]; for (let q = 0; q < n; q++) { const s = q === 0 || q === 4 ? -1 : 1; o[i + q] = s * a[j + q]; o[j + q] = s * a[i + q]; } } return o;
}
export const mix = (a, b, t, o) => { for (let i = 0; i < PN; i++) o[i] = a[i] + (b[i] - a[i]) * t; return o; };

