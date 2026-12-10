// FLIPNOVA — "Inside One Flip" · Color-Coded Mechanism · 1080×1920
// A tiny painter's-algorithm 3D renderer on Canvas 2D: cel shading, own-colour outlines, dye fronts, a hatched cut.
// Every number on screen comes from the game's source (js/core.js, js/game.js, js/level.js).
import { clamp, lerp, seg, ss, eio, eo, ei, back, track } from '/core/lib.js';

export const W = 1080, H = 1920, DUR = 56;

// ---------- palette (roles never change) ----------
const GROUND = '#F3F0EA', NEUT = '#DDD8CF', INK = '#25282D', MID = '#8C867D', SUB = '#5E5A54';
const SYS = { in: '#E6B94F', phys: '#79B09F', judge: '#8A97D4', hero: '#E8472A' };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const C_NEUT = hex(NEUT), C_INK = hex(INK), C_WHITE = [255, 255, 255];

// ---------- game physics, straight from the code ----------
const STEP = 1 / 120, G = 2600, MAXV = 460, KICK = 60, PH = 12, CEIL = 36, FLOOR = 156;
// trajectory after a flip from a surface: dir -1 = floor→ceiling, +1 = ceiling→floor. Returns game-y of the top edge.
function flipTraj(tau, dir) {
  let y = dir < 0 ? FLOOR - PH : CEIL, vy = dir * KICK; const grav = dir;
  const n = Math.floor(Math.max(0, tau) / STEP), f = (Math.max(0, tau) - n * STEP) / STEP;
  let py = y, pv = vy;
  for (let i = 0; i <= n; i++) {
    py = y; pv = vy;
    vy += G * grav * STEP; if (vy > MAXV) vy = MAXV; if (vy < -MAXV) vy = -MAXV;
    y += vy * STEP;
    if (y + PH >= FLOOR) { y = FLOOR - PH; if (vy > 0) vy = 0; }
    if (y <= CEIL) { y = CEIL; if (vy < 0) vy = 0; }
  }
  return { y: lerp(py, y, f), vy: lerp(pv, vy, f) };
}
const FLIP_T = (() => { for (let k = 0; k < 200; k++) { if (flipTraj(k * STEP, -1).y <= CEIL) return k * STEP; } return .3; })();
const wy = gy => FLOOR - (gy + PH);           // game-y (top edge) → world height of Flippo's bottom

// ---------- master clock: real t → game time g (one speed curve drives everything) ----------
const KEYS = [ // [t, rate]
  [0, 1], [17.3, 1], [18.4, 1 / 60], [24.0, 1 / 60], [25.2, 1], [31.9, 1], [32.3, .1], [35.7, .1], [36.3, 1],
  [40.95, 1], [41.0, 0], [43.55, 0], [43.6, .25], [45.4, .25], [46.2, 1], [56, 1]];
function rate(t) { for (let i = 0; i < KEYS.length - 1; i++) { const [a, ra] = KEYS[i], [b, rb] = KEYS[i + 1]; if (t <= b) return lerp(ra, rb, ss(seg(t, a, b))); } return 1; }
const GT = []; { let g = 0; for (let i = 0; i <= DUR * 240 + 240; i++) { GT.push(g); g += rate(i / 240) / 240; } }
const gameT = t => { const x = clamp(t, 0, DUR + .9) * 240, i = Math.floor(x); return lerp(GT[i], GT[i + 1], x - i); };
const SPEED = 140;                               // run speed, game px/s
export const TAP1 = 32.3, TAP2 = 41.0, PRESS0 = 12.2;
const g1 = gameT(TAP1), g2 = gameT(TAP2);
function flippo(t) {
  const g = gameT(t);
  if (g < g1) return { y: 0, vy: 0, grav: 1 };
  if (g < g2) { const r = flipTraj(g - g1, -1); return { y: wy(r.y), vy: r.vy, grav: -1 }; }
  if (t < 43.6) return { y: wy(CEIL), vy: 0, grav: -1 };
  const r = flipTraj(g - gameT(43.6), 1); return { y: wy(r.y), vy: r.vy, grav: 1 };
}

// ---------- world layout (game px, y up: floor top 0, ceiling bottom 120) ----------
const X0 = -64, X1 = 264, ZB = -22, ZF = 22, PX = 64;
// spikes along the track: [trackX, 'f'|'c']; screen x = trackX − scroll
const scroll = t => gameT(t) * SPEED;
const sClimax = scroll(TAP2);
const SPIKES = [[scroll(8.0) + 64 + 200, 'c'], [scroll(14.5) + 64 + 200, 'c'], [scroll(27.5) + 64 + 200, 'c'],
  [scroll(37.2) + 64 + 200, 'f'], [sClimax + 76 + 26, 'c']];

// ---------- geometry builders ----------
let FACES = [];
const V = (x, y, z) => [x, y, z];
function face(pts, part, o = {}) { FACES.push({ pts, part, ...o }); }
function box(x0, x1, y0, y1, z0, z1, part, o = {}) {
  const P = [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)];
  face([P[0], P[3], P[2], P[1]], part, { n: [0, 0, -1] });
  face([P[4], P[5], P[6], P[7]], part, { n: [0, 0, 1], cut: o.cutZ1 });
  face([P[0], P[4], P[7], P[3]], part, { n: [-1, 0, 0] });
  face([P[1], P[2], P[6], P[5]], part, { n: [1, 0, 0] });
  face([P[3], P[7], P[6], P[2]], part, { n: [0, 1, 0] });
  face([P[0], P[1], P[5], P[4]], part, { n: [0, -1, 0] });
}
// extruded 2D outline. plane 'xy' (axis z), 'xz' (axis y)
function prism(poly, plane, c, d0, d1, part, o = {}) {
  const P = (p, d) => plane === 'xy' ? V(c[0] + p[0], c[1] + p[1], c[2] + d) : V(c[0] + p[0], c[1] + d, c[2] + p[1]);
  const A = poly.map(p => P(p, d0)), B = poly.map(p => P(p, d1)), n = poly.length;
  const ax = plane === 'xy' ? [0, 0, 1] : [0, 1, 0];
  face(A.slice().reverse(), part, { n: ax.map(v => -v), cap: true });
  face(B, part, { n: ax, cap: true });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, e = [poly[j][0] - poly[i][0], poly[j][1] - poly[i][1]], L = Math.hypot(e[0], e[1]) || 1;
    const n2 = [e[1] / L, -e[0] / L];
    const nn = plane === 'xy' ? [n2[0], n2[1], 0] : [n2[0], 0, n2[1]];
    face([A[i], A[j], B[j], B[i]], part, { n: nn, smooth: o.smooth, ring: o.smooth ? { id: o.id, i, n } : null });
  }
}
const circle = (r, n = 28, a0 = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
function gearPoly(z, rt, rr, ang) {
  const p = [], s = Math.PI * 2 / z;
  for (let i = 0; i < z; i++) {
    const a = ang + i * s;
    p.push([Math.cos(a) * rr, Math.sin(a) * rr], [Math.cos(a + s * .18) * rt, Math.sin(a + s * .18) * rt],
      [Math.cos(a + s * .48) * rt, Math.sin(a + s * .48) * rt], [Math.cos(a + s * .62) * rr, Math.sin(a + s * .62) * rr]);
  }
  // add spoke windows as a separate inner ring drawn later; the outline is the tooth ring
  return p;
}
function pyramid(cx, y0, cz, s, h, up, part) {
  const a = V(cx - s / 2, y0, cz - s / 2), b = V(cx + s / 2, y0, cz - s / 2), c = V(cx + s / 2, y0, cz + s / 2), d = V(cx - s / 2, y0, cz + s / 2);
  const top = V(cx, y0 + (up ? h : -h), cz);
  const F = (p) => { const u = sub(p[1], p[0]), v = sub(p[2], p[0]); let n = norm(cross(u, v)); return n; };
  const tris = up ? [[a, b, top], [b, c, top], [c, d, top], [d, a, top]] : [[b, a, top], [c, b, top], [d, c, top], [a, d, top]];
  for (const tr of tris) { let n = F(tr); const cen = avg(tr); if (dot(n, sub(cen, V(cx, y0, cz))) < 0) n = n.map(v => -v); face(tr, part, { n }); }
  face(up ? [a, d, c, b] : [a, b, c, d], part, { n: [0, up ? -1 : 1, 0] });
}
// vector helpers
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const avg = ps => { const s = [0, 0, 0]; for (const p of ps) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map(v => v / ps.length); };

// ---------- explode → assemble (opening) ----------
const LAND = { base: .9, engine: 1.5, posts: 1.9, floor: 2.4, ceil: 2.9, hero: 3.5 };
const lift = (t, k, h) => { const tl = LAND[k]; if (t >= tl) return 0; const u = seg(t, tl - 1.1, tl); return h * (1 - eio(u)) + (t < tl - 1.1 ? h : 0) * 0; };

// ---------- dye fronts ----------
// each system: origin, start time, front speed (px/s)
const DYE = {
  in: { o: [0, -40, 44], t0: PRESS0, v: 70 },
  phys: { o: [12, -44, 44], t0: 17.6, v: 90 },
  phys2: { o: [150, -20, 20], t0: 25.4, v: 120 },
  judge: { o: [230, -40, 44], t0: 38.2, v: 60 },
  hero: { o: [PX + 6, 0, 0], t0: 31.4, v: 22 },
};
function dyeK(part, cen, t) {
  const key = part.dye || part.sys; const d = DYE[key]; if (!d || part.sys === 'neutral') return 0;
  const r = (t - d.t0) * d.v; if (r <= 0) return 0;
  const dist = Math.hypot(cen[0] - d.o[0], cen[1] - d.o[1], cen[2] - d.o[2]);
  return dist < r ? (r - dist < 5 ? 2 : 1) : 0;                     // 2 = wet edge
}

// ---------- the machine, built per frame ----------
function buildScene(t, opts = {}) {
  FACES = [];
  const sc = scroll(t);
  const L = k => lift(t, k, k === 'base' ? 260 : 220);
  const P = (sys, extra = {}) => ({ sys, ...extra });
  // base plate (drawn first)
  const lb = L('base');
  box(-74, 274, -58 + lb, -50 + lb, -32, 66, P('neutral', { layer: 0 }));
  // posts
  const lp = L('posts');
  for (const [x, z] of [[-40, -12], [-40, 12], [240, -12], [240, 12]]) prism(circle(4, 16), 'xz', [x, 0, z], -50 + lp, -8 + lp, P('neutral'), { smooth: true, id: 'post' + x + z });
  // corridor floor + ceiling: segmented along x so the dye front travels
  const lf = L('floor'), lc = L('ceil');
  const NS = 16;
  for (let i = 0; i < NS; i++) {
    const a = lerp(X0, X1, i / NS), b = lerp(X0, X1, (i + 1) / NS);
    box(a, b, -8 + lf, 0 + lf, ZB, ZF, P('phys', { dye: 'phys2', rail: 1 }));
    box(a, b, 120 + lc, 128 + lc, ZB, ZF, P('phys', { dye: 'phys2', rail: 1 }));
  }
  for (const x of [X0, X1 - 8]) box(x, x + 8, 0 + lf, 120 + lc, ZB, ZB + 6, P('neutral'));
  // rail notches that scroll with the world (make the run readable)
  for (let k = Math.floor((sc + X0) / 40); k * 40 - sc < X1; k++) {
    const x = k * 40 - sc; if (x < X0 + 3 || x > X1 - 5) continue;
    box(x, x + 2.5, -6 + lf, -1 + lf, ZF, ZF + .8, P('neutral', { notch: 1 }));
    box(x, x + 2.5, 121 + lc, 126 + lc, ZF, ZF + .8, P('neutral', { notch: 1 }));
  }
  // spikes (rise out of the rail near the ends)
  if (t > 3.0) for (const [tx, side] of SPIKES) {
    const x = tx - sc; if (x < X0 + 2 || x > X1 - 14) continue;
    const e = Math.min(seg(x, X1 - 14, X1 - 34), seg(x, X0 + 2, X0 + 22));
    const h = 12 * ss(e);
    if (h < .5) continue;
    const cx = x + 6;
    if (side === 'f') pyramid(cx, 0 + lf, 0, 12, h, true, P('neutral', { spike: 1 }));
    else pyramid(cx, 120 + lc, 0, 12, h, false, P('neutral', { spike: 1, climax: Math.abs(tx - SPIKES[4][0]) < 1 }));
  }
  // ---- engine block ----
  const le = L('engine');
  // TAP button: hollow housing (cut open by a plane z = cutZ), plunger + spring inside
  const cutZ = lerp(57, 44, eio(seg(t, 11.4, 12.0)));
  const hz0 = 32, hz1 = Math.min(56, cutZ), cut = cutZ < 56;
  const press = Math.max(env1(t, PRESS0 - .05, PRESS0 + .25), env1(t, TAP1 - .05, TAP1 + .25), env1(t, TAP2 - .05, TAP2 + .25));
  const yb = -50 + le;
  box(-13, -10, yb, yb + 14, hz0, hz1, P('neutral'), { cutZ1: cut });
  box(10, 13, yb, yb + 14, hz0, hz1, P('neutral'), { cutZ1: cut });
  box(-10, 10, yb, yb + 14, hz0, hz0 + 3, P('neutral'));
  if (!cut) box(-10, 10, yb, yb + 14, 53, 56, P('neutral'));
  else if (cutZ > 53) box(-10, 10, yb, yb + 14, 53, cutZ, P('neutral'), { cutZ1: true });
  const plY = yb + 18 - 4 * press;
  const plSys = (t > TAP1 - .4 && t < TAP1 + .9) || (t > TAP2 - .4 && t < TAP2 + .9) ? 'hero' : 'in';
  prism(circle(7, 20), 'xz', [0, 0, 44], plY - 3, plY + 1.5, P('in', { dye: 'in', heroNow: plSys === 'hero' }), { smooth: true, id: 'cap' });
  prism(circle(3, 12), 'xz', [0, 0, 44], yb + 4, plY - 3, P('in', { dye: 'in' }), { smooth: true, id: 'stem' });
  // spring coils as thin rings
  const top = plY - 3, nC = 4;
  for (let i = 0; i < nC; i++) { const y = lerp(yb + 2, top - 1, (i + .5) / nC); prism(ring(6.2, 4.8, 18), 'xz', [0, 0, 44], y - .7, y + .7, P('in', { dye: 'in' })); }
  // drive shaft to the clock
  box(13, 140, yb + 5, yb + 8, 42.5, 45.5, P('phys', { dye: 'phys' }));
  // clock wheel (12 teeth: one tooth = one physics tick)
  const gk = gameT(t) * 120, k = Math.floor(gk), fr = gk - k;
  const r_ = rate(t), imp = r_ < .2 ? ss(seg(fr, 0, .35)) : fr;     // slowed: the tooth snaps inside a short impulse window
  const ang = -(k + imp) * Math.PI * 2 / 12;
  const wc = [150, -20 + le, 44];
  prism(gearPoly(12, 26, 21, ang), 'xy', wc, -3, 3, P('phys', { dye: 'phys', wheel: 1 }));
  box(146, 154, yb, wc[1] - 4, 36, 40, P('neutral'));                                     // bracket
  prism(circle(4, 14), 'xy', wc, -9, 5, P('neutral'), { smooth: true, id: 'axle' });
  // pawl + escapement marker above the wheel (the "one tick" stop)
  box(147, 153, wc[1] + 28, wc[1] + 34, 41, 47, P('phys', { dye: 'phys' }));
  // drive rod from the wheel up into the corridor floor
  box(148, 152, wc[1] + 34, -8 + lf, 42, 46, P('phys', { dye: 'phys2' }));
  box(148, 152, -12 + lf, -8 + lf, 20, 46, P('phys', { dye: 'phys2' }));
  // judge: a drum with a needle, a little sim screen
  const jy = yb;
  prism(circle(15, 26), 'xz', [230, 0, 44], jy, jy + 12, P('judge', { dye: 'judge' }), { smooth: true, id: 'judge' });
  prism(circle(11, 22), 'xz', [230, 0, 44], jy + 12, jy + 14, P('neutral'), { smooth: true, id: 'judgeface' });
  const nd = judgeNeedle(t);
  const na = [Math.cos(nd) * 9, Math.sin(nd) * 9];
  face([V(230 - na[1] * .12, jy + 14.3, 44 + na[0] * .12), V(230 + na[0], jy + 14.3, 44 + na[1]), V(230 + na[1] * .12, jy + 14.3, 44 - na[0] * .12)], P('judge', { dye: 'judge' }), { n: [0, 1, 0] });
  box(200, 214, jy, jy + 3, 36, 52, P('neutral'));

  // ---- Flippo ----
  const lh = L('hero'), f = flippo(t);
  const fy = f.y + lh;
  const heroK = t >= DYE.hero.t0;
  heroCube(PX, fy, 0, P('hero', { dye: 'hero' }), t);
  // the judge's ghost: replays the moment WITHOUT the flip
  if (t > 41.15 && t < 44.3) {
    const gs = ghostSim(t);
    const gx = PX + gs.x;
    const k2 = 1 - seg(t, 43.4, 44.2);
    if (k2 > 0) {
      const sh = gs.dead ? 1 - .25 * eo(seg(t, gs.tHit, gs.tHit + .3)) : 1;
      ghostCube(gx, wy(CEIL) + (1 - sh) * 6, 0, sh * (0.3 + 0.7 * k2), P('judge', { ghost: 1 }));
    }
  }
  return { f, sc };
}
const env1 = (t, a, b) => (t < a || t > b) ? 0 : (t < a + .06 ? seg(t, a, a + .06) : 1 - seg(t, b - .18, b));
function ring(ro, ri, n) { const p = circle(ro, n); return p; }
function heroCube(x, y, z, part, t) {
  box(x, x + 12, y, y + 12, z - 6, z + 6, part);
  // eyes on the front face (white, ink pupils) — look toward the run
  const ez = z + 6.15, up = flippo(t).grav < 0;
  const ey = up ? y + 3 : y + 6;
  for (const ex of [x + 3, x + 7.5]) {
    face([V(ex, ey, ez), V(ex + 2.6, ey, ez), V(ex + 2.6, ey + 3.2, ez), V(ex, ey + 3.2, ez)], { sys: 'eye' }, { n: [0, 0, 1], flat: '#FFFFFF' });
    face([V(ex + 1.3, ey + .6, ez + .05), V(ex + 2.6, ey + .6, ez + .05), V(ex + 2.6, ey + 2.4, ez + .05), V(ex + 1.3, ey + 2.4, ez + .05)], { sys: 'eye' }, { n: [0, 0, 1], flat: INK, noline: 1 });
  }
}
function ghostCube(x, y, z, s, part) {
  const c = 6;
  box(x + c - c * s, x + c + c * s, y, y + 12 * s, z - c * s, z + c * s, part);
}
// the ghost: frozen world, Flippo keeps running on the ceiling for `simT` seconds of simulated time
const GH0 = 41.25, GH1 = 43.0;                 // shown slowed: 0.2 s of sim over 1.75 s
const SIM_DEATH = (SPIKES[4][0] - sClimax - 76 + 2) / SPEED;     // hazard box 1 px inside on both sides
function ghostSim(t) {
  const simT = Math.min(SIM_DEATH, .26 * seg(t, GH0, GH0 + (GH1 - GH0) * .26 / SIM_DEATH));
  const tHit = GH0 + (GH1 - GH0) * (SIM_DEATH / .26) * (.26 / SIM_DEATH) * (SIM_DEATH / .26) * 0 + (GH1 - GH0);
  return { x: simT * SPEED, simT, dead: simT >= SIM_DEATH - 1e-6, tHit: GH1 };
}
function judgeNeedle(t) {
  const base = -Math.PI * .75;
  if (t < 41.2) return base + Math.sin(t * 1.3) * .05;
  return base + Math.PI * 1.2 * eo(seg(t, 41.2, 43.0));
}

// ---------- camera ----------
const CAM = track([
  // t, [ex,ey,ez, tx,ty,tz, fovDeg]
  [0.0, [-700, 420, 520, 120, 60, 0, 36]],
  [5.0, [-380, 270, 260, 120, 40, 0, 40]],
  [10.6, [-320, 240, 200, 120, 45, 0, 40]],
  [11.7, [-70, 60, 210, 10, -34, 44, 32]],
  [16.6, [-60, 50, 195, 10, -36, 44, 32]],
  [18.0, [30, 40, 260, 150, -10, 40, 34]],
  [23.8, [50, 30, 240, 150, -12, 42, 34]],
  [25.4, [-320, 240, 200, 120, 45, 0, 40]],
  [30.4, [-300, 230, 190, 120, 50, 0, 40]],
  [31.7, [-260, 55, 230, 110, 92, 0, 42]],
  [36.9, [-250, 58, 222, 110, 94, 0, 42]],
  [38.2, [-300, 220, 220, 130, 40, 10, 40]],
  [40.8, [-170, 62, 175, 104, 96, 0, 42]],
  [44.5, [-160, 64, 168, 104, 97, 0, 42]],
  [47.0, [-320, 260, 220, 120, 40, 0, 40]],
  [50.8, [520, 1500, 700, 520, -30, -430, 40]],
  [56.0, [520, 1560, 740, 520, -30, -430, 40]],
]);
let CAMTEST = null; export const setCamTest = a => { CAMTEST = a; };
function camera(t) {
  const c = CAMTEST ? CAMTEST[Math.round(t) % CAMTEST.length] : CAM(t), E = [c[0], c[1], c[2]], T = [c[3], c[4], c[5]];
  const f = norm(sub(T, E)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const F = (H / 2) / Math.tan(c[6] * Math.PI / 360);
  return { E, f, r, u, F, cy: H * .5 + 40 };
}
function proj(cam, p) {
  const d = sub(p, cam.E), z = dot(d, cam.f);
  return [W / 2 + dot(d, cam.r) * cam.F / z, cam.cy - dot(d, cam.u) * cam.F / z, z];
}

// ---------- shading + drawing ----------
const LIGHT = norm([-.45, .85, .55]);
function shade(base, n) {
  const d = dot(n, LIGHT);
  if (d > .3) return base;
  if (d > -.25) return mixc(base.map(v => v * .82), [120, 130, 150], .06);
  return mixc(base.map(v => v * .7), [110, 120, 145], .08);
}
function faceColor(fc, t, cen) {
  const p = fc.part;
  if (fc.flat) return hex(fc.flat);
  if (p.ghost) return hex(SYS.judge);
  if (p.sys === 'neutral') return p.notch ? mixc(C_NEUT, C_INK, .18) : (p.spike && p.climax && t > 38.5 ? hex('#D9D3C8') : C_NEUT);
  if (p.heroNow) return hex(SYS.hero);
  if (p.sys === 'hero') { const k = dyeK(p, [cen[0], cen[1] - flippo(t).y, cen[2]], t); return k === 0 ? C_NEUT : k === 2 ? mixc(hex(SYS.hero), C_WHITE, .45) : hex(SYS.hero); }
  const k = dyeK(p, cen, t);
  const col = hex(SYS[p.sys]);
  return k === 0 ? C_NEUT : k === 2 ? mixc(col, C_WHITE, .5) : col;
}
function drawScene(g, t, cam) {
  const list = [];
  const facing = new Map();
  for (const fc of FACES) {
    const cen = avg(fc.pts);
    const vis = dot(fc.n, sub(cam.E, cen)) > 0;
    if (fc.ring) facing.set(fc.ring.id + ':' + fc.ring.i, vis);
    if (!vis) continue;
    const pp = fc.pts.map(p => proj(cam, p));
    if (pp.some(q => q[2] < 5)) continue;
    const dz = Math.hypot(...sub(cen, cam.E));
    list.push({ fc, pp, cen, dz: (fc.part.layer === 0 ? 1e9 : dz) - (fc.cap ? .4 : 0) - (fc.part.sys === 'eye' ? 3 : 0) });
  }
  list.sort((a, b) => b.dz - a.dz);
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const it of list) {
    const { fc, pp, cen } = it;
    let base = faceColor(fc, t, cen);
    const fill = fc.flat ? base : shade(base, fc.n);
    const line = mixc(base.map(v => v * .52), C_INK, .28);
    g.beginPath(); g.moveTo(pp[0][0], pp[0][1]); for (let i = 1; i < pp.length; i++) g.lineTo(pp[i][0], pp[i][1]); g.closePath();
    g.fillStyle = rgb(fill); g.fill();
    if (fc.cut) { hatchFace(g, fc, cam, line); }
    if (fc.noline) continue;
    if (fc.smooth) {
      g.strokeStyle = rgb(fill); g.lineWidth = 1.2; g.stroke();
      const { id, i, n } = fc.ring;
      const prev = facing.get(id + ':' + ((i - 1 + n) % n)), next = facing.get(id + ':' + ((i + 1) % n));
      g.strokeStyle = rgb(line); g.lineWidth = 2.4;
      // A[i],A[j],B[j],B[i]: left edge = B[i]→A[i], right edge = A[j]→B[j]; caps draw the rims
      if (!prev) { g.beginPath(); g.moveTo(pp[3][0], pp[3][1]); g.lineTo(pp[0][0], pp[0][1]); g.stroke(); }
      if (!next) { g.beginPath(); g.moveTo(pp[1][0], pp[1][1]); g.lineTo(pp[2][0], pp[2][1]); g.stroke(); }
    } else { g.strokeStyle = rgb(line); g.lineWidth = fc.part.notch ? 1.4 : 2.4; g.stroke(); }
  }
}
// 45° hatching computed on the cut plane (z = const) in world units: never swims with the camera
function hatchFace(g, fc, cam, line) {
  const xs = fc.pts.map(p => p[0]), ys = fc.pts.map(p => p[1]), z = fc.pts[0][2];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save();
  const pp = fc.pts.map(p => proj(cam, p));
  g.beginPath(); g.moveTo(pp[0][0], pp[0][1]); for (let i = 1; i < pp.length; i++) g.lineTo(pp[i][0], pp[i][1]); g.closePath(); g.clip();
  g.strokeStyle = rgb(line); g.lineWidth = 1.3;
  for (let k = Math.floor((x0 + y0) / 1.6) - 1; k * 1.6 < x1 + y1 + 2; k++) {
    const c = k * 1.6; // line x + y = c
    const a = proj(cam, [x0 - 2, c - x0 + 2, z]), b = proj(cam, [x1 + 2, c - x1 - 2, z]);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
  g.restore();
}

// ---------- type ----------
const F_HEAD = s => `650 ${s}px Inter`, F_NAME = s => `600 ${s}px Inter`, F_BODY = s => `400 ${s}px Inter`, F_MONO = s => `400 ${s}px "Plex Mono"`;
function tracked(g, s, x, y, sp, align = 'left') {
  if (align !== 'left') { let w = 0; for (const ch of s) w += g.measureText(ch).width + sp; w -= sp; x = align === 'right' ? x - w : x - w / 2; }
  for (const ch of s) { g.fillText(ch, x, y); x += g.measureText(ch).width + sp; }
}
// text that slides in and greys when old
function head(g, t, a, b, lines, opt = {}) {
  if (t < a || t > b) return;
  const k = eo(seg(t, a, a + .5)), out = seg(t, b - .35, b);
  const x = opt.x ?? 84, y0 = opt.y ?? 210, size = opt.size ?? 64;
  g.save(); g.globalAlpha = k * (1 - out); g.textBaseline = 'alphabetic';
  if (opt.fig) { g.font = F_MONO(22); g.fillStyle = MID; tracked(g, opt.fig, x, y0 - 82 + (1 - k) * 10, 3.2); }
  g.font = F_HEAD(size); g.fillStyle = opt.col || INK;
  lines.forEach((ln, i) => { const kk = eo(seg(t, a + i * .12, a + .5 + i * .12)); g.globalAlpha = kk * (1 - out); g.fillText(ln, x, y0 + i * size * 1.08 + (1 - kk) * 26); });
  g.restore();
}
// label grown out of a part: dot on the part → leader → colour dot → name + line
function label(g, t, a, b, cam, p3, side, y, name, sub_, sys, opt = {}) {
  if (t < a || t > b) return;
  const p = proj(cam, p3);
  const kl = eo(seg(t, a, a + .45)), kt = eo(seg(t, a + .3, a + .8)), out = seg(t, b - .35, b);
  const grey = opt.greyAt && t > opt.greyAt;
  const lx = side === 'L' ? 84 : W - 84, ex = side === 'L' ? lx + (opt.lw ?? 300) : lx - (opt.lw ?? 300);
  g.save(); g.globalAlpha = 1 - out;
  g.strokeStyle = sys === 'hero' ? SYS.hero : MID; g.lineWidth = 2;
  // leader: part → elbow → text column
  const ax = p[0], ay = p[1];
  const mx = lerp(ax, ex, .55);
  g.beginPath(); g.moveTo(ax, ay);
  const L1 = Math.hypot(ex - ax, y - ay) * kl;
  const pts = [[ax, ay], [mx, y], [ex, y]]; let rem = L1 * 1.25; g.moveTo(ax, ay);
  for (let i = 1; i < pts.length && rem > 0; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const u = Math.min(1, rem / d); g.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)); rem -= d; }
  g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 5, 0, Math.PI * 2); g.fill();
  // text block
  g.globalAlpha = kt * (1 - out);
  const al = side === 'L' ? 'left' : 'right', dx = (1 - kt) * (side === 'L' ? -24 : 24);
  g.textAlign = al; g.textBaseline = 'alphabetic';
  const sw = side === 'L' ? 1 : -1;
  g.fillStyle = sys ? SYS[sys] : NEUT; g.strokeStyle = sys ? mixColStr(SYS[sys]) : MID; g.lineWidth = 2;
  g.beginPath(); g.roundRect(lx + dx + (side === 'L' ? 0 : -22), y - 46, 22, 22, 4); g.fill(); g.stroke();
  g.font = F_NAME(48); g.fillStyle = grey ? MID : (sys === 'hero' ? SYS.hero : INK);
  g.fillText(name, lx + dx + sw * 36, y - 22);
  g.font = F_BODY(30); g.fillStyle = grey ? '#A8A298' : SUB;
  (Array.isArray(sub_) ? sub_ : [sub_]).forEach((s, i) => g.fillText(s, lx + dx, y + 26 + i * 40));
  g.restore();
}
const mixColStr = h => rgb(mixc(hex(h).map(v => v * .52), C_INK, .28));
function mono(g, s, x, y, col = MID, size = 24, align = 'left', a = 1) { g.save(); g.globalAlpha = a; g.font = F_MONO(size); g.fillStyle = col; g.textBaseline = 'alphabetic'; tracked(g, s, x, y, 2.4, align); g.restore(); }

// readouts drawn as small instrument panels
function panel(g, x, y, w, h, a) { g.save(); g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.restore(); }

// ---------- the film ----------
export function renderFilm(g, t) {
  g.fillStyle = GROUND; g.fillRect(0, 0, W, H);
  const cam = camera(t);
  const st = buildScene(t);
  // contact shadow under the base plate
  {
    const lb = lift(t, 'base', 260);
    const pts = [[-74, -58 + lb - 1, -32], [274, -58 + lb - 1, -32], [274, -58 + lb - 1, 66], [-74, -58 + lb - 1, 66]].map(p => proj(cam, p));
    g.save(); g.filter = 'blur(26px)'; g.fillStyle = 'rgba(60,50,40,.20)';
    g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1] + 14) : g.moveTo(q[0], q[1] + 14)); g.closePath(); g.fill(); g.restore();
  }
  // ending: the other 11 worlds rise around this one
  if (t > 47) worlds(g, t, cam);
  drawScene(g, t, cam);
  overlay(g, t, cam, st);
}

function worlds(g, t, cam) {
  const save = FACES; FACES = [];
  let i = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    if (r === 0 && c === 0) { i++; continue; }
    const ox = c * 420, oz = -r * 300;
    const k = eo(seg(t, 47.6 + i * .16, 48.4 + i * .16)); i++;
    if (k <= 0) continue;
    const dy = (1 - k) * -120;
    box(-74 + ox, 274 + ox, -58 + dy, -50 + dy, -32 + oz, 66 + oz, { sys: 'neutral' });
    box(-64 + ox, 264 + ox, -8 + dy, 0 + dy, -22 + oz, 22 + oz, { sys: 'neutral' });
    box(-64 + ox, 264 + ox, 120 + dy, 128 + dy, -22 + oz, 22 + oz, { sys: 'neutral' });
    for (const x of [-40, 240]) box(x - 4 + ox, x + 4 + ox, -50 + dy, -8 + dy, -4 + oz, 4 + oz, { sys: 'neutral' });
  }
  const extra = FACES; FACES = save.concat(extra);
}

function overlay(g, t, cam, st) {
  // FIG lines (tertiary)
  const figs = [[0.4, 11.0, 'FIG. 1 · THE FLIPNOVA ENGINE, OPENED'], [11.0, 17.0, 'FIG. 2 · INPUT'], [17.0, 25.0, 'FIG. 3 · THE CLOCK'],
    [25.0, 31.0, 'FIG. 4 · GRAVITY'], [31.0, 38.0, 'FIG. 5 · THE FLIP'], [38.0, 47.0, 'FIG. 6 · THE JUDGE'], [47.0, 56, 'FIG. 7 · ONE OF TWELVE']];
  for (const [a, b, s] of figs) if (t >= a && t < b) mono(g, s, 84, 112, MID, 24, 'left', ss(seg(t, a, a + .4)) * (1 - seg(t, b - .3, b)));

  // 1 · opening title (≥ 4 s)
  head(g, t, .6, 5.6, ['You tap.', '0.3 s later, Flippo', 'is on the ceiling.'], { size: 84, y: 250 });
  if (t > 1.4 && t < 5.6) { const a = ss(seg(t, 1.4, 2.0)) * (1 - seg(t, 5.25, 5.6)); g.save(); g.globalAlpha = a; g.font = F_BODY(34); g.fillStyle = SUB; g.font = F_NAME(40); g.fillStyle = SYS.hero; g.fillText('What happens in between?', 84, 520); g.restore(); }

  // 2 · three systems + colour key
  head(g, t, 5.9, 11.0, ['Every flip passes', 'through three systems.'], { size: 66, y: 250 });
  if (t > 6.6 && t < 56) {
    const items = [['in', 'Input', PRESS0], ['phys', 'Physics', 17.6], ['judge', 'Judge', 38.2], ['hero', 'Flippo', 31.4]];
    const a = ss(seg(t, 6.6, 7.2)) * (1 - seg(t, 46.6, 47.2));
    if (a > 0) {
      g.save(); g.globalAlpha = a; g.font = F_NAME(30); g.textBaseline = 'middle';
      let x = 84; const y = H - 90;
      for (const [s, n, t0] of items) {
        const on = t > t0;
        g.fillStyle = on ? SYS[s] : NEUT; g.strokeStyle = on ? mixColStr(SYS[s]) : MID; g.lineWidth = 2;
        g.beginPath(); g.roundRect(x, y - 13, 26, 26, 5); g.fill(); g.stroke();
        g.fillStyle = on ? INK : MID; g.fillText(n, x + 40, y + 1);
        x += 40 + g.measureText(n).width + 56;
      }
      g.restore();
    }
  }

  // 3 · input
  label(g, t, 12.4, 16.9, cam, [0, -32 + 0, 44], 'R', 260, 'Input', ['One tap flips you.', 'Then flipping locks', 'for 0.07 s.'], 'in', { lw: 340 });
  if (t > 12.0 && t < 16.9) mono(g, 'SECTION CUT · HOUSING ONLY', W - 84, 560, MID, 22, 'right', ss(seg(t, 12.0, 12.4)) * (1 - seg(t, 16.5, 16.9)));

  // 4 · clock
  head(g, t, 18.0, 24.8, ['Physics never', 'follows your screen.'], { size: 66, y: 250 });
  label(g, t, 18.9, 24.8, cam, [150, -20 + 26, 44], 'L', 560, 'Clock', ['Every step is exactly 1/120 s:', '120 ticks a second,', 'at any frame rate.'], 'phys', { lw: 260 });
  if (t > 19.6 && t < 24.8) {
    const a = ss(seg(t, 19.6, 20.1)) * (1 - seg(t, 24.4, 24.8));
    const g0 = gameT(t), k = Math.floor(g0 * 120);
    mono(g, 'SLOWED 60×', W - 84, 1020, SYS.hero, 26, 'right', a);
    mono(g, `TICK  ${String(k).padStart(5, '0')}`, 84, 1580, INK, 30, 'left', a);
    mono(g, 'acc += frame time', 84, 1630, MID, 26, 'left', a);
    mono(g, 'while acc ≥ 1/120 → tick()', 84, 1672, MID, 26, 'left', a);
  }

  // 5 · gravity: label + live vy curve from the game's own step
  label(g, t, 25.8, 30.9, cam, [PX + 6, 12, 6], 'L', 250, 'Gravity', ['2,600 px/s² pulls you', 'toward the floor or the ceiling.', 'Top speed: 460 px/s.'], 'phys', { lw: 300 });
  if (t > 26.4 && t < 30.9) vyChart(g, t, 84, 440, 912, 170, ss(seg(t, 26.4, 26.9)) * (1 - seg(t, 30.5, 30.9)));

  // 6 · flip
  if (t > 31.6 && t < 37.9) {
    const a = ss(seg(t, 31.6, 32.0)) * (1 - seg(t, 37.5, 37.9));
    g.save(); g.globalAlpha = a; g.font = F_HEAD(150); g.fillStyle = SYS.hero; g.fillText('FLIP', 84, 330);
    g.font = F_BODY(36); g.fillStyle = SUB; g.fillText('gravity × −1, plus a 60 px/s kick off the ground', 88, 400); g.restore();
    const f = st.f;
    if (t > TAP1 - .1) {
      mono(g, `vy  ${(-f.vy).toFixed(0).padStart(5)} px/s   ${f.vy < 0 ? '▲' : f.vy > 0 ? '▼' : '■'}`, 84, 500, INK, 34, 'left', a);
      const tau = Math.max(0, gameT(t) - g1);
      mono(g, `t   ${Math.min(tau, FLIP_T).toFixed(3)} s   ${tau >= FLIP_T ? 'ON THE CEILING' : ''}`, 84, 552, MID, 30, 'left', a);
    }
    mono(g, 'SLOWED 10×', W - 84, 500, SYS.hero, 26, 'right', a * (rate(t) < .5 ? 1 : .3));
  }

  // 7 · judge
  label(g, t, 38.6, 46.8, cam, [230, -36, 44], 'R', 1210, 'Judge', ['Replays your moment', 'without the flip.'], 'judge', { lw: 300, greyAt: 45.0 });
  head(g, t, 38.6, 40.9, ['Then the game', 'asks a question.'], { size: 66, y: 250 });
  head(g, t, 41.0, 43.6, ['What if you', 'hadn’t flipped?'], { size: 66, y: 250, col: SYS.judge });
  if (t > 41.2 && t < 46.8) {
    const a = ss(seg(t, 41.2, 41.5)) * (1 - seg(t, 46.4, 46.8));
    const gs = ghostSim(t);
    mono(g, 'SIMULATION · NO FLIP', 84, 440, SYS.judge, 28, 'left', a);
    mono(g, `t   ${gs.simT.toFixed(3)} s`, 84, 492, INK, 34, 'left', a);
    if (t > GH1) {
      const k = back(seg(t, GH1, GH1 + .3));
      g.save(); g.globalAlpha = a; g.font = F_NAME(44); g.fillStyle = INK; g.fillText(`✕  dead after ${SIM_DEATH.toFixed(2)} s`, 84, 556 + (1 - k) * 12); g.restore();
    }
  }
  if (t > 43.55 && t < 46.8) {
    const a = 1 - seg(t, 46.4, 46.8), k = back(seg(t, 43.55, 43.85), 2.2);
    g.save(); g.globalAlpha = a; g.translate(84, 300); g.scale(k, k);
    g.font = F_HEAD(132); g.textAlign = 'left'; g.fillStyle = SYS.hero; g.fillText('PERFECT', 0, 0);
    g.font = F_MONO(28); g.fillStyle = INK; tracked(g, 'NO-FLIP DEATH ≤ 0.26 s + YOU SURVIVED', 4, 62, 2.4, 'left');
    g.restore();
  }
  // hitbox fact (secondary, under the climax)
  if (t > 44.6 && t < 46.8) mono(g, 'HAZARDS HIT A BOX 1 PX INSIDE THEIR ART', 84, 640, MID, 24, 'left', ss(seg(t, 44.6, 45.0)) * (1 - seg(t, 46.4, 46.8)));

  // 8 · ending
  head(g, t, 46.9, 51.2, ['Every PERFECT you hit', 'was judged like this.'], { size: 70, y: 250 });
  head(g, t, 51.2, 56.2, ['One machine.', 'Twelve worlds.'], { size: 86, y: 270 });
  if (t > 51.6) {
    const a = ss(seg(t, 51.6, 52.2));
    g.save(); g.globalAlpha = a; g.font = F_BODY(34); g.fillStyle = SUB;
    g.fillText('Built from scratch in JavaScript.', 84, 470); g.fillText('No game engine.', 84, 516); g.restore();
  }
  if (t > 50.8) titleBlock(g, t);
}

function vyChart(g, t, x, y, w, h, a) {
  g.save(); g.globalAlpha = a;
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
  const T = .3, vy = tau => Math.min(MAXV, 60 + G * tau);       // falling from rest after a flip kick: the game's cap at 460
  const sx = tau => x + tau / T * w, sy = v => y + h - v / 500 * h;
  // cap line
  g.setLineDash([8, 8]); g.strokeStyle = MID; g.beginPath(); g.moveTo(x, sy(MAXV)); g.lineTo(x + w, sy(MAXV)); g.stroke(); g.setLineDash([]);
  mono(g, 'MAXV 460', x + w, sy(MAXV) - 14, MID, 22, 'right');
  const u = seg(t, 26.9, 29.4);
  g.strokeStyle = SYS.phys; g.lineWidth = 5; g.beginPath();
  for (let i = 0; i <= 100 * u; i++) { const tau = i / 100 * T; const X = sx(tau), Y = sy(vy(tau)); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
  g.stroke();
  mono(g, 'SPEED px/s', x, y - 16, MID, 22);
  mono(g, '0.3 s', x + w, y + h + 34, MID, 22, 'right');
  mono(g, 'slope 2,600 px/s²', x + 24, y + h - 30, SYS.phys, 22);
  g.restore();
}

function titleBlock(g, t) {
  const x = 84, y = 1440, w = W - 168, rows = [['WORLDS', '12'], ['BOSS FIGHTS', '2'], ['SKINS', '40+'], ['ADS', 'NONE'], ['PRICE', 'FREE'], ['PLAY ON', 'WEB + ANDROID']];
  const k = seg(t, 50.8, 51.6);
  g.save();
  g.strokeStyle = INK; g.lineWidth = 3;
  const rh = 62, top = y + 150;
  // outer frame draws on
  const per = 2 * (w + 150 + rows.length / 2 * rh);
  g.fillStyle = GROUND; g.globalAlpha = ss(seg(t, 50.8, 51.4)); g.fillRect(x, y, w, 150 + Math.ceil(rows.length / 2) * rh); g.globalAlpha = 1;
  g.setLineDash([per * eio(k), per]); g.strokeRect(x, y, w, 150 + Math.ceil(rows.length / 2) * rh); g.setLineDash([]);
  const a = ss(seg(t, 51.3, 51.9));
  g.globalAlpha = a;
  g.font = F_HEAD(96); g.fillStyle = INK; g.fillText('FLIPNOVA', x + 30, y + 108);
  g.fillStyle = SYS.hero; g.beginPath(); g.roundRect(x + w - 280, y + 36, 250, 82, 10); g.fill();
  g.font = F_NAME(40); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('PLAY FREE', x + w - 155, y + 92); g.textAlign = 'left';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, top); g.lineTo(x + w, top); g.stroke();
  rows.forEach((r, i) => {
    const c = i % 2, rr = Math.floor(i / 2), cx = x + c * w / 2, cy = top + rr * rh;
    const ka = ss(seg(t, 51.6 + i * .12, 52.0 + i * .12));
    g.globalAlpha = a * ka;
    if (c === 1) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + rh); g.stroke(); }
    if (rr > 0 && c === 0) { g.beginPath(); g.moveTo(x, cy); g.lineTo(x + w, cy); g.stroke(); }
    g.font = F_MONO(20); g.fillStyle = MID; tracked(g, r[0], cx + 22, cy + 38, 2.4);
    g.font = F_NAME(34); g.fillStyle = INK; g.textAlign = 'right'; g.fillText(r[1], cx + w / 2 - 22, cy + 42); g.textAlign = 'left';
  });
  g.restore();
}

// ---------- sound events (effects only) ----------
export function events() {
  const ev = [];
  for (const k of Object.keys(LAND)) ev.push({ t: LAND[k], type: 'clack', k: k === 'base' ? 1 : .7 });
  ev.push({ t: 11.4, type: 'swish' });
  for (const tp of [PRESS0, TAP1, TAP2]) ev.push({ t: tp - .03, type: 'press' });
  // clock ticks while slowed (one per physics step)
  let last = Math.floor(gameT(18.0) * 120);
  for (let t = 18.0; t < 25.0; t += 1 / 240) { const k = Math.floor(gameT(t) * 120); if (k !== last) { ev.push({ t, type: 'tick' }); last = k; } }
  ev.push({ t: TAP1 + .02, type: 'flip', slow: 10 });
  ev.push({ t: TAP1 + FLIP_T / .1, type: 'land', k: .8 });
  ev.push({ t: 41.2, type: 'sim' });
  ev.push({ t: GH1, type: 'crack' });
  ev.push({ t: 43.55, type: 'perfect' });
  ev.push({ t: 43.62, type: 'flip', slow: 4 });
  ev.push({ t: 43.6 + FLIP_T / .25, type: 'land', k: .8 });
  ev.push({ t: 47.4, type: 'rise' });
  for (let i = 0; i < 11; i++) ev.push({ t: 48.4 + (i + 1) * .16, type: 'clack', k: .35 });
  ev.push({ t: 51.35, type: 'stamp' });
  return ev.sort((a, b) => a.t - b.t);
}
export const _dbg = { FLIP_T, SIM_DEATH, g1, g2 };
