// THE CRIMSON TYRANT — Sci-fi Hologram HUD style frame (1080×1920). Every value comes from js/boss.js.
export const W = 1080, H = 1920;
const HUE = [127, 232, 255], ACC = '#ff3355', HOT = [225, 252, 255];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const BOSS = ['..##........##..', '..###......###..', '...##########...', '..############..', '.##############.', '.###....##....##', '.##.EE..##..EE.#',
  '.##.EE..##..EE.#', '.###....##....##', '.##############.', '.#.M.M.M.M.M.M#.', '.##############.', '..#.M.M.M.M.M...', '...##########...'];
const filled = (x, y) => y >= 0 && y < 14 && x >= 0 && x < 16 && BOSS[y][x] !== '.';

function camera(yaw, pitch, dist, cx, cy, F) {
  const cy_ = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return p => { // world: x right, y up, z toward viewer
    let x = p[0] * cy_ + p[2] * sy, z = -p[0] * sy + p[2] * cy_, y = p[1];
    const y2 = y * cp - z * sp, z2 = y * sp + z * cp;
    const d = dist - z2; return [cx + x * F / d, cy - y2 * F / d, d];
  };
}
function line(g, P, a, b, col, al, w = 1.4) { const A = P(a), B = P(b); g.strokeStyle = rgba(col, al); g.lineWidth = w; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }

function wire(g, P, t, S) {
  // voxel mass: 16×14 cells, depth 3 cells. Draw the exposed outline at front/back and silhouette depth edges.
  const D = 3 * S, ox = -8 * S, oy = 7 * S;
  const X = i => ox + i * S, Y = j => oy - j * S;
  const zf = D / 2, zb = -D / 2;
  const fog = z => .35 + .65 * (z - zb) / (zf - zb);
  for (let j = 0; j <= 14; j++) for (let i = 0; i <= 16; i++) {
    // horizontal edge between (i,j-1) and (i,j) along x from i to i+1
    if (i < 16) {
      const a = filled(i, j - 1), b = filled(i, j);
      if (a !== b) for (const z of [zf, zb]) line(g, P, [X(i), Y(j), z], [X(i + 1), Y(j), z], HUE, .75 * fog(z));
      else if (a && b) line(g, P, [X(i), Y(j), zf], [X(i + 1), Y(j), zf], HUE, .12);
    }
    if (j < 14) {
      const a = filled(i - 1, j), b = filled(i, j);
      if (a !== b) for (const z of [zf, zb]) line(g, P, [X(i), Y(j), z], [X(i), Y(j + 1), z], HUE, .75 * fog(z));
      else if (a && b) line(g, P, [X(i), Y(j), zf], [X(i), Y(j + 1), zf], HUE, .12);
    }
    // depth edges at outline corners
    const n = [filled(i - 1, j - 1), filled(i, j - 1), filled(i - 1, j), filled(i, j)].filter(Boolean).length;
    if (n === 1 || n === 3) line(g, P, [X(i), Y(j), zf], [X(i), Y(j), zb], HUE, .32);
  }
  // hot parts: eyes and mouth teeth glow
  for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) {
    const c = BOSS[j][i]; if (c !== 'E' && c !== 'M') continue;
    const z = zf + 1, pts = [[X(i), Y(j), z], [X(i + 1), Y(j), z], [X(i + 1), Y(j + 1), z], [X(i), Y(j + 1), z]].map(P);
    g.fillStyle = rgba(HOT, c === 'E' ? .55 + .2 * Math.sin(t * 6) : .35);
    g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill();
    g.strokeStyle = rgba(HOT, .95); g.lineWidth = 1.6; g.stroke();
  }
  // scan plane (horizontal) passing
  const sy = oy - ((t * .35) % 1) * 14 * S;
  const R = 11 * S;
  g.strokeStyle = rgba(HOT, .5); g.lineWidth = 2;
  g.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2, q = P([Math.cos(a) * R, sy, Math.sin(a) * R]); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke();
  return { X, Y, zf };
}
function pad(g, P, y, t) {
  const ring = (r, al, w, dash) => { g.setLineDash(dash || []); g.strokeStyle = rgba(HUE, al); g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2 + t * .2, q = P([Math.cos(a) * r, y, Math.sin(a) * r]); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.setLineDash([]); };
  ring(240, .85, 2.2); ring(205, .35, 1.2, [10, 8]); ring(290, .2, 1); ring(330, .1, 1);
  for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2 + t * .2; line(g, P, [Math.cos(a) * 240, y, Math.sin(a) * 240], [Math.cos(a) * (k % 6 ? 252 : 268), y, Math.sin(a) * (k % 6 ? 252 : 268)], HUE, .5, 1.2); }
  // beam: faint cone from the pad up
  const L = P([-240, y, 0]), Rr = P([240, y, 0]), T1 = P([-200, y + 520, 0]), T2 = P([200, y + 520, 0]);
  const gr = g.createLinearGradient(0, L[1], 0, T1[1]); gr.addColorStop(0, rgba(HUE, .12)); gr.addColorStop(1, rgba(HUE, 0));
  g.fillStyle = gr; g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(T1[0], T1[1]); g.lineTo(T2[0], T2[1]); g.lineTo(Rr[0], Rr[1]); g.closePath(); g.fill();
}
function plate(g, x, y, w, h) {
  g.fillStyle = 'rgba(2,8,12,.78)'; g.fillRect(x, y, w, h); g.strokeStyle = rgba(HUE, .45); g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w, h);
  g.strokeStyle = rgba(HUE, .95); g.lineWidth = 2; const c = 12;
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.beginPath(); g.moveTo(px + sx * c, py); g.lineTo(px, py); g.lineTo(px, py + sy * c); g.stroke(); }
}
function txt(g, s, x, y, font, col, sp = 0, align = 'left') {
  g.font = font; g.fillStyle = col; g.textBaseline = 'alphabetic';
  if (!sp) { g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left'; return; }
  let w = 0; for (const ch of s) w += g.measureText(ch).width + sp; w -= sp; if (align === 'right') x -= w; else if (align === 'center') x -= w / 2;
  for (const ch of s) { g.fillText(ch, x, y); x += g.measureText(ch).width + sp; }
}
function target(g, x, y, w, h, hot) {
  const c = 18; g.strokeStyle = hot ? rgba(HOT, 1) : rgba(HUE, .95); g.lineWidth = 2.4;
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.beginPath(); g.moveTo(px + sx * c, py); g.lineTo(px, py); g.lineTo(px, py + sy * c); g.stroke(); }
  g.strokeStyle = rgba(HUE, .25); g.lineWidth = 1; g.strokeRect(x - 8, y - 8, w + 16, h + 16);
}
function leader(g, ax, ay, bx, by) {
  g.strokeStyle = rgba(HUE, .85); g.lineWidth = 1.6;
  g.beginPath(); g.arc(ax, ay, 7, 0, Math.PI * 2); g.stroke();
  const mx = bx + (ax > bx ? 60 : -60); g.beginPath(); g.moveTo(ax, ay); g.lineTo(mx, by); g.lineTo(bx, by); g.stroke();
}
function card(g, x, y, w, label, value, unit, sub) {
  plate(g, x, y, w, 150);
  txt(g, label, x + 22, y + 38, '500 26px Rajdhani', rgba(HUE, .9), 4);
  txt(g, value, x + 22, y + 108, '300 76px Rajdhani', ACC, 2);
  g.font = '300 76px Rajdhani'; let vw = 0; for (const ch of value) vw += g.measureText(ch).width + 2;
  if (unit) txt(g, unit, x + 30 + vw, y + 106, '500 28px Rajdhani', rgba(HUE, .8), 2);
  if (sub) txt(g, sub, x + 22, y + 138, '20px STM', rgba(HUE, .6), 1);
}

export function renderFrame(g, t = 2.2) {
  // stage
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#02070a'; g.fillRect(0, 0, W, H);
  let rg = g.createRadialGradient(W / 2, 980, 50, W / 2, 980, 900); rg.addColorStop(0, 'rgba(30,90,110,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  for (let y = 40; y < H; y += 48) for (let x = 30 + (t * 4) % 48; x < W; x += 48) { g.fillStyle = rgba(HUE, .07); g.fillRect(x, y, 2, 2); }
  // subject
  const P = camera(.42, .2, 1500, W / 2, 1000, 1500);
  g.save(); g.globalCompositeOperation = 'lighter';
  pad(g, P, -330, t);
  const S = 34; const gp = wire(g, P, t, S);
  g.restore();
  // glow pass
  g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(14px)'; g.globalAlpha = .55; g.drawImage(g.canvas, 0, 0); g.restore();
  // vignette
  rg = g.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);

  // target boxes on the eyes and the jaw (projected)
  const box = (i0, j0, i1, j1) => { const ps = [[gp.X(i0), gp.Y(j0), gp.zf], [gp.X(i1), gp.Y(j1), gp.zf]].map(P); return [Math.min(ps[0][0], ps[1][0]), Math.min(ps[0][1], ps[1][1]), Math.abs(ps[1][0] - ps[0][0]), Math.abs(ps[1][1] - ps[0][1])]; };
  const eyeL = box(4, 6, 6, 8), eyeR = box(12, 6, 14, 8), jaw = box(2, 10, 15, 13);
  target(g, ...eyeR, true); target(g, ...jaw, false);
  leader(g, eyeR[0] + eyeR[2] + 8, eyeR[1] + eyeR[3] / 2, W - 84 - 420, 470);
  leader(g, jaw[0] - 8, jaw[1] + jaw[3] / 2, 84 + 440, 1480);
  card(g, W - 84 - 420, 400, 420, 'TELEGRAPH · PHASE 3', '0▪66', 'S', 'WARNING BEFORE EACH ATTACK');
  card(g, 84, 1410, 440, 'ATTACK KINDS', '9', '', 'SLASH · CLEAVE · PILLAR · BEAM …');

  // HUD furniture
  txt(g, 'SUBJECT // BOSS 01', 64, 92, '22px STM', rgba(HUE, .75), 2);
  txt(g, 'SCAN 100%  ·  LOCK 2/2', W - 64, 92, '22px STM', rgba(HUE, .75), 2, 'right');
  for (let y = 160; y < H - 160; y += 24) { g.fillStyle = rgba(HUE, y % 120 === 40 ? .5 : .18); g.fillRect(40, y, y % 120 === 40 ? 18 : 9, 1.5); g.fillRect(W - 40 - (y % 120 === 40 ? 18 : 9), y, y % 120 === 40 ? 18 : 9, 1.5); }
  // title rolls in as a value
  txt(g, 'THE CRIMSON', 84, 210, '300 92px Rajdhani', rgba(HOT, 1), 10);
  txt(g, 'TYRANT', 84, 300, '600 92px Rajdhani', rgba(HOT, 1), 18);
  txt(g, 'HP', 84, 362, '500 28px Rajdhani', rgba(HUE, .85), 4); txt(g, '140', 128, 364, '300 40px Rajdhani', ACC, 3);
  txt(g, '·  3 PHASES  ·  5 DIMENSIONS  ·  3 HEARTS', 210, 362, '500 26px Rajdhani', rgba(HUE, .85), 3);
  // attack chips rail (docked values)
  const chips = ['SLASH', 'CLEAVE', 'PILLAR', 'BEAM', 'MIRROR', 'COMET', 'GRAVITY', 'CHASE', 'SHARD'];
  chips.forEach((c, i) => { const x = W - 84 - 200, y = 640 + i * 60; plate(g, x, y, 200, 44); txt(g, c, x + 16, y + 31, '600 24px Rajdhani', i < 4 ? rgba(HOT, .95) : rgba(HUE, .7), 3); txt(g, String(i + 1).padStart(2, '0'), x + 184, y + 30, '18px STM', rgba(HUE, .5), 0, 'right'); });
  // quote as a HUD subtitle
  plate(g, 140, 1650, W - 280, 110);
  for (let k = 0; k < 18; k++) { const h = 6 + 22 * Math.abs(Math.sin(k * 1.7 + t * 9)); g.fillStyle = rgba(HUE, .7); g.fillRect(170 + k * 9, 1705 - h / 2, 4, h); }
  txt(g, '"YOU DARE STAND BEFORE A KING?"', 350, 1718, '600 34px Rajdhani', rgba(HOT, 1), 2);
  txt(g, 'CITADEL  ·  SEED-DRIVEN FIGHT ON 1/120 S TICKS  ·  FLIPNOVA', W / 2, 1850, '19px STM', rgba(HUE, .55), 2, 'center');
}
