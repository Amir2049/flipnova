// The microgames. Each one is a FLIPNOVA world drawn in a different medium, into a full 1080x1920 canvas.
// Shared rule: a corridor with a floor and a ceiling; Flippo runs at x≈300 and FLIPS between them.
// Flippo's marks survive every medium: a red square, two square eyes, a small smile.
import { pass, canvas, staticTex } from './glpass.js';
import { clamp, seg, eo, ei, eio, lerp, mulberry, vnoise, hash } from '/core/lib.js';
import DATA from './pixels.js';
const TAU = Math.PI * 2;
export const FLOOR = 1320, CEIL = 620, HX = 300, HS = 150;   // screen corridor + hero box size

// flips: times (local seconds) at which gravity flips; returns k (0 = floor, 1 = ceiling), u = progress of the current flip
export function grav(t, flips, d = .2, start = 0) {
  let side = start, k = start, u = 1;
  for (const f of flips) { if (t < f) break; const p = clamp((t - f) / d); side = 1 - side; u = p; k = lerp(1 - side, side, eio(p)); }
  return { k, side, u, inv: k > .5 };
}
const step = (t, fps) => Math.floor(t * fps) / fps;

// ═════════ PIXEL (the game's own look): indexed low-res buffer ×10, game sprites and font ═════════
const PW = 108, PH = 192, [pxC, px] = canvas(PW, PH);
const skin = DATA.skins.find(s => s.id === 'flippo').px;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function pset(x, y, c) { px.fillStyle = c; px.fillRect(x | 0, y | 0, 1, 1); }
export function pglyph(g, s, x, y, k, col) {   // the game's 5x7 font (k = pixels per cell)
  g.fillStyle = col;
  for (const ch of s) { const G = DATA.glyphs[ch]; if (G) for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (G[r][c] === '#') g.fillRect(x + c * k, y + r * k, k, k); x += 6 * k; }
}
export const pw = (s, k) => s.length * 6 * k - k;
function sprite(x, y, inv, frame = 0) {   // Flippo 28x32 sprite; body 12x12 at (4..15, 6..17); x,y = top-left of the body
  for (const [sx, sy, c] of skin) { const yy = inv ? 17 - (sy - 6) : sy - 6 + (frame ? 0 : 0); pset(x + sx - 4, y + (inv ? 11 - (sy - 6) : sy - 6) + (frame && !inv ? 0 : 0), c); }
}
const PB = { flo: 132, cei: 62 };   // buffer rows for floor/ceiling surfaces
function pxCorridor(T, scroll, o = {}) {
  // sky: three bands, Bayer-dithered
  const bands = o.sky || ['#05031a', '#120a30', '#1f1250', '#3a2068'];
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const v = clamp((y - 20) / 160) * (bands.length - 1), i = Math.floor(v), f = v - i; pset(x, y, bands[Math.min(bands.length - 1, i + ((BAY[(y & 3) * 4 + (x & 3)] + .5) / 16 < f ? 1 : 0))]); }
  // skyline (parallax), lit windows
  if (!o.noCity) for (let k = -1; k < 9; k++) {
    const bx = Math.round(k * 16 - (scroll * .35) % 16), h = 30 + hash(k + Math.floor(scroll * .35 / 16)) * 40 | 0, top = PB.flo - h;
    px.fillStyle = '#0b0820'; px.fillRect(bx, top, 14, h);
    for (let wy = top + 3; wy < PB.flo - 3; wy += 5) for (let wx = bx + 2; wx < bx + 12; wx += 4) if (hash(wx * 3.1 + wy * 7.7 + k) > .45) pset(wx, wy, hash(wx + wy) > .7 ? '#27d7ff' : '#ffc870');
  }
  // ceiling slab + rail, floor slab + rail
  px.fillStyle = '#140f33'; px.fillRect(0, 40, PW, PB.cei - 40); px.fillStyle = '#b45cff'; px.fillRect(0, PB.cei - 2, PW, 2);
  px.fillStyle = '#140f33'; px.fillRect(0, PB.flo, PW, 22); px.fillStyle = '#27d7ff'; px.fillRect(0, PB.flo, PW, 2);
  for (let x = -((scroll | 0) % 12); x < PW; x += 12) { pset(x, PB.flo + 2, '#0d5a70'); pset(x, PB.cei - 3, '#5a2a80'); px.fillStyle = '#1c1646'; px.fillRect(x + 1, PB.flo + 5, 10, 6); px.fillRect(x + 1, 44, 10, 6); }
}
function pspike(x, ceil) {   // 7-wide pixel spike
  for (let r = 0; r < 6; r++) { const w = 7 - r - (r > 2 ? r - 2 : 0); const half = Math.max(0, 3 - Math.floor(r / 2)); for (let c = -half; c <= half; c++) pset(x + c, ceil ? PB.cei + r : PB.flo - 1 - r, r === 5 ? '#ffffff' : c === half ? '#a8102a' : '#ff3355'); }
}
function pxOut(g) { g.imageSmoothingEnabled = false; g.drawImage(pxC, 0, 0, PW, PH, 0, 0, 1080, 1920); g.imageSmoothingEnabled = true; }
export function scenePixel(g, lt, o = {}) {
  const T = step(lt, 8), scroll = lt * 30;
  pxCorridor(T, scroll);
  const spikes = [88, 96, 104].map(x => x - scroll);
  spikes.forEach(x => pspike(Math.round(x), false));
  [140, 148].forEach(x => pspike(Math.round(x - scroll), true));
  if (!o.noHero) {
    const G = grav(lt, [1.25], .2);
    const y = Math.round(lerp(PB.flo - 12, PB.cei, G.k)) + (G.u >= 1 ? (Math.floor(lt * 8) % 2) * (G.inv ? 1 : -1) : 0);
    if (G.u < 1) for (let i = 1; i < 5; i++) { pset(26 - i, y + 6 + (G.inv ? -i : i), '#ff8a5a'); }
    sprite(28, y, G.inv);
  }
  pglyph(px, 'WORLD 1', 4, 162, 1, '#27d7ff'); pglyph(px, 'NEON ROOFTOPS', 4, 171, 1, '#ffffff');
  pxOut(g);
}

// ═════════ CRAYON (CANDY CIRCUIT): RGB = wax colour, A = pressure; the shader lays it on paper tooth ═════════
const [crC, cx] = canvas();
const CR = { ink: '#2d3263', yel: '#f5c63c', pink: '#ee8ea4', red: '#e0452f', mint: '#7fd6b0', sky: '#79acd9', violet: '#6a5aa6', white: '#fbfaf4', brown: '#7a4b31' };
let BOIL = 0;
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${clamp(a)})`;
function cline(pts, o = {}) {
  const w = o.w || 7, col = o.col || CR.ink, pr = o.p ?? .85, seed = (o.seed || 1) + BOIL * 17, P = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  P.push(pts[pts.length - 1]);
  const N = P.length, off = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, j = (vnoise(i * .09 + seed) - .5) * 3.4; return [P[i][0] - dy / d * j, P[i][1] + dx / d * j]; };
  cx.save(); cx.lineCap = cx.lineJoin = 'round';
  for (let k = 0; k < 2; k++) { cx.beginPath(); for (let i = 0; i < N; i++) { const [x, y] = off(i); i ? cx.lineTo(x + k * (vnoise(i * .3 + seed) - .5) * 2, y) : cx.moveTo(x, y); } cx.strokeStyle = rgba(col, pr * (k ? .55 : .95)); cx.lineWidth = w * (k ? .45 : 1); cx.stroke(); }
  cx.restore();
}
const cpts = (x, y, rx, ry = rx, n = 40) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
function hatch(pts, col, o = {}) {
  const pr = o.p ?? .78, gap = o.gap || 10, ang = o.ang ?? -.6, seed = (o.seed || 1) + BOIL * 13;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, gr = 1 + 6 / Math.max(20, x1 - x0);
  cx.save(); cx.beginPath(); pts.forEach((p, i) => { const q = [mx + (p[0] - mx) * gr, my + (p[1] - my) * gr]; i ? cx.lineTo(...q) : cx.moveTo(...q); }); cx.closePath(); cx.clip();
  cx.translate(mx, my); cx.rotate(ang); const R = Math.hypot(x1 - x0, y1 - y0) / 2 + 10, r = mulberry(seed * 31 + 7);
  cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); let k = 0;
  for (let y = -R; y <= R; y += gap, k++) { const j = (r() - .5) * 3; cx.lineTo(k % 2 ? R : -R, y + j); }
  cx.strokeStyle = rgba(col, pr * (.75 + r() * .3)); cx.lineWidth = (o.lw || 11) * .85; cx.stroke(); cx.restore();
}
function knock(pts) { cx.save(); cx.globalCompositeOperation = 'destination-out'; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p)); cx.closePath(); cx.fill(); cx.restore(); }
function ctext(s, x, y, size, col, rot = 0) { cx.save(); cx.translate(x, y); cx.rotate(rot); cx.font = `${size}px Gochi`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = rgba(col, .95); cx.fillText(s, 0, 0); cx.restore(); }
function flippoCrayon(x, y, s, inv, face = 'smile') {   // x,y = top-left of the box, s = size
  const b = rect(x, y, s, s); knock(b); hatch(b, CR.red, { p: .95, seed: 3, gap: 9 }); hatch(b, '#ff8a6a', { p: .4, seed: 4, gap: 14, ang: .8 }); cline(b, { w: 8, seed: 5 });
  const ey = inv ? y + s * .55 : y + s * .25;
  for (const ex of [x + s * .15, x + s * .58]) { const e = rect(ex, ey, s * .27, s * .22); knock(e); hatch(e, CR.white, { p: .9, seed: 6, gap: 7 }); cline(e, { w: 5, seed: 7 }); const pp = rect(ex + s * .12, ey + (inv ? 0 : s * .09), s * .12, s * .12); hatch(pp, CR.ink, { p: 1, seed: 8, gap: 5, lw: 9 }); }
  const my = inv ? y + s * .3 : y + s * .7; cline(face === 'yay' ? [[x + s * .35, my], [x + s * .5, my + (inv ? -14 : 14)], [x + s * .65, my]] : [[x + s * .4, my], [x + s * .6, my]], { w: 6, seed: 9 });
}
export function sceneCrayon(g, lt, o = {}) {
  const T = step(lt, 8); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, 1080, 1920); BOIL = Math.floor(lt * 12);
  // sky: lollipop trees in the back
  for (const [x, c] of [[160, CR.pink], [520, CR.mint], [880, CR.yel]]) { cline([[x, CEIL + 60], [x, FLOOR - 4]], { w: 10, col: CR.brown, seed: x }); const p = cpts(x, CEIL + 180, 90); hatch(p, c, { p: .7, seed: x + 1 }); cline(p, { w: 7, seed: x + 2 }); }
  // ceiling: candy stripes; floor: candy stripes
  for (const [y0, h, ca, cb] of [[CEIL - 220, 220, CR.pink, CR.white], [FLOOR, 230, CR.mint, CR.white]]) {
    hatch(rect(0, y0, 1080, h), cb, { p: .5, seed: y0 }); const off = (T * 160) % 120;
    for (let x = -120 - off; x < 1200; x += 120) { const st = [[x, y0], [x + 60, y0], [x + 60 + h * .4, y0 + h], [x + h * .4, y0 + h]]; hatch(st, ca, { p: .85, seed: x + y0 | 0, gap: 9 }); }
    cline([[0, y0 + (y0 === FLOOR ? 0 : h)], [1080, y0 + (y0 === FLOOR ? 0 : h)]], { w: 9, seed: y0 + 3 });
  }
  // the saw: a rolling lollipop wheel
  const sx = 1250 - lt * 420, rot = -lt * 8, R = 120;
  if (sx > -200) { const w = cpts(sx, FLOOR - R, R); knock(w); hatch(w, CR.pink, { p: .9, seed: 31 }); const sp = []; for (let i = 0; i < 60; i++) { const a = rot + i * .35, r = i / 60 * R * .9; sp.push([sx + Math.cos(a) * r, FLOOR - R + Math.sin(a) * r]); } cline(sp, { w: 10, col: CR.white, seed: 32 }); for (let i = 0; i < 12; i++) { const a = rot + i / 12 * TAU; cline([[sx + Math.cos(a) * R, FLOOR - R + Math.sin(a) * R], [sx + Math.cos(a) * (R + 26), FLOOR - R + Math.sin(a) * (R + 26)]], { w: 8, seed: 40 + i }); } cline(w, { w: 8, seed: 33 }); }
  if (!o.noHero) { const G = grav(T, [1.5], .25), y = lerp(FLOOR - HS, CEIL, G.k) - (G.u >= 1 && !G.inv ? (Math.floor(lt * 8) % 2) * 8 : 0); flippoCrayon(HX - HS / 2, y, HS, G.inv, lt > 2.3 ? 'yay' : 'smile'); if (lt > 2.3) ctext('yay!', HX + 170, CEIL + 230, 90, CR.red, -.15); if (G.u < 1) ctext('whoosh', HX + 150, (CEIL + FLOOR) / 2, 64, CR.ink, -.3); }
  ctext('candy circuit', 540, 1640, 96, CR.violet, -.04);
  g.drawImage(pass('crayon', crC, { pageOff: [0, 0], pageScale: 1, layer: 0 }), 0, 0);
}

// ═════════ INK WASH (SKY TEMPLE): R = wet ink, G = dry brush; a vermilion seal-red Flippo printed on top ═════════
const [inC, ix] = canvas();
const wet = (fn, a) => { ix.save(); ix.globalCompositeOperation = 'lighter'; ix.fillStyle = `rgba(255,0,0,${a})`; ix.beginPath(); fn(ix); ix.fill(); ix.restore(); };
const dry = (pts, w, a = 1, seed = 1) => { ix.save(); ix.globalCompositeOperation = 'lighter'; ix.lineCap = 'round'; ix.lineJoin = 'round'; for (let k = 0; k < 3; k++) { ix.beginPath(); pts.forEach((p, i) => { const j = (hash(i * 3.3 + k * 7 + seed) - .5) * w * .3; i ? ix.lineTo(p[0], p[1] + j) : ix.moveTo(p[0], p[1] + j); }); ix.strokeStyle = `rgba(0,255,0,${a * (k ? .45 : .9)})`; ix.lineWidth = w * (1 - k * .3); ix.stroke(); } ix.restore(); };
function ridge(y, amp, f, seed) { return c => { c.moveTo(0, 1920); for (let x = 0; x <= 1080; x += 20) c.lineTo(x, y - amp * (.6 * Math.sin(x * f + seed) + .4 * Math.sin(x * f * 2.7 + seed * 3)) - amp * vnoise(x * .01 + seed)); c.lineTo(1080, 1920); c.closePath(); }; }
function inkWorld(lt) {
  ix.setTransform(1, 0, 0, 1, 0, 0); ix.globalCompositeOperation = 'source-over'; ix.fillStyle = '#000'; ix.fillRect(0, 0, 1080, 1920);
  wet(ridge(1180, 260, .006, 1), .14); wet(ridge(1250, 180, .009, 4), .26);
  // temple roof as the ceiling: a long curved eave, dry brush
  const sc = lt * 260;
  dry([[-40, CEIL - 40], [300, CEIL - 10], [800, CEIL - 10], [1120, CEIL - 50]], 46, 1, 2);
  for (let x = -((sc) % 90); x < 1100; x += 90) dry([[x, CEIL - 120], [x + 10, CEIL - 20]], 14, .8, x);
  wet(c => c.rect(0, 0, 1080, CEIL - 60), .55);
  // floor: one long stroke and stone joints
  dry([[-20, FLOOR + 6], [1100, FLOOR]], 34, 1, 9);
  for (let x = -(sc % 160); x < 1100; x += 160) dry([[x, FLOOR + 30], [x - 20, FLOOR + 140]], 10, .6, x + 1);
  wet(c => c.rect(0, FLOOR + 20, 1080, 600), .2);
  // a pine on a rock, far right (slow parallax)
  const px0 = 900 - lt * 60; dry([[px0, FLOOR], [px0 + 20, FLOOR - 260], [px0 - 30, FLOOR - 420]], 22, 1, 31); for (let k = 0; k < 4; k++) wet(c => c.ellipse(px0 - 30 + k * 30 - 40, FLOOR - 300 - k * 40, 110 - k * 15, 30, -.2, 0, TAU), .5);
  // spikes: dry triangles
  return sc;
}
const SPK3 = 1100;
function inkSpikes(sc) { for (let i = 0; i < 3; i++) { const x = SPK3 + i * 70 - sc; dry([[x - 32, FLOOR], [x, FLOOR - 90], [x + 32, FLOOR]], 14, 1, 50 + i); wet(c => { c.moveTo(x - 30, FLOOR); c.lineTo(x, FLOOR - 86); c.lineTo(x + 30, FLOOR); c.closePath(); }, .7); } }
function inkHero(g, lt, sc) {
  // flips too late (at 1.8 s): the first spike (x = SPK3 - sc) reaches HX at ~ (1100-300-30)/260 = 2.96 s... timeline tuned by speed
  const hit = 1.95, G = grav(lt, [1.8], .26), bonk = lt > hit;
  let y = lerp(FLOOR - HS, CEIL, G.k), x = HX - HS / 2, rot = 0;
  if (bonk) { const u = lt - hit; x -= Math.min(160, u * 600); y = FLOOR - HS - Math.max(0, 220 * Math.sin(Math.min(1, u * 2.4) * Math.PI)) + (u > .42 ? 0 : 0); rot = -Math.min(1, u * 3) * 1.2; }
  return { x, y, rot, inv: G.inv && !bonk, bonk };
}
export function sceneInk(g, lt, o = {}) {
  const T = step(lt, 10), Tw = Math.min(T, 1.95), sc0 = inkWorld(Tw);
  inkSpikes(Tw * 260 + 198);   // the first spike reaches Flippo at 1.95 s
  const H = inkHero(g, T, sc0);
  if (!o.noHero) { ix.save(); ix.translate(H.x + HS / 2, H.y + HS / 2); ix.rotate(H.rot); dry([[-HS / 2, -HS / 2], [HS / 2, -HS / 2], [HS / 2, HS / 2], [-HS / 2, HS / 2], [-HS / 2, -HS / 2]], 12, 1, 70); ix.restore(); }
  if (H.bonk && !o.noHero) { const u = T - 1.95; wet(c => c.arc(HX + 40, FLOOR - 70, 40 + Math.min(1, u * 5) * 120, 0, TAU), .55); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; dry([[HX + 40 + Math.cos(a) * 140, FLOOR - 70 + Math.sin(a) * 140], [HX + 40 + Math.cos(a) * (150 + u * 300), FLOOR - 70 + Math.sin(a) * (150 + u * 300)]], 10, .9, i); } }
  g.drawImage(pass('ink', inC, { pageOff: [0, 0], layer: 0 }), 0, 0);
  if (!o.noHero) {   // vermilion Flippo, printed like a seal
    g.save(); g.translate(H.x + HS / 2, H.y + HS / 2); g.rotate(H.rot); g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(214,52,32,.92)'; g.fillRect(-HS / 2 + 6, -HS / 2 + 6, HS - 12, HS - 12);
    g.globalCompositeOperation = 'source-over'; const ey = H.inv ? 12 : -38;
    g.fillStyle = '#f3ecdc'; g.fillRect(-50, ey, 38, 32); g.fillRect(14, ey, 38, 32); g.fillStyle = '#141210'; g.fillRect(H.bonk ? -40 : -30, ey + 10, 16, 16); g.fillRect(H.bonk ? 24 : 34, ey + 10, 16, 16);
    if (H.bonk) { g.strokeStyle = '#141210'; g.lineWidth = 6; g.beginPath(); g.arc(0, 40, 16, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    g.restore();
  }
  // world name: a vertical seal-and-brush label
  g.save(); g.fillStyle = 'rgba(214,52,32,.92)'; g.fillRect(930, 1480, 90, 90); g.fillStyle = '#f3ecdc'; g.font = '44px Arch'; g.textAlign = 'center'; g.fillText('天', 975, 1541); g.fillStyle = '#1a1714'; g.font = '62px Arch'; g.textAlign = 'right'; g.fillText('sky temple', 910, 1545); g.restore();
}

// ═════════ RISO (DEEP OCEAN): R = blue plate, G = yellow plate, B = pink plate; pink + yellow overprint = Flippo red ═════════
const [riC, rx] = canvas();
function plate(ch, a, fn) { rx.save(); rx.globalCompositeOperation = 'lighter'; rx.fillStyle = ch === 'b' ? `rgba(255,0,0,${a})` : ch === 'y' ? `rgba(0,255,0,${a})` : `rgba(0,0,255,${a})`; rx.beginPath(); fn(rx); rx.fill(); rx.restore(); }
export function sceneRiso(g, lt, o = {}) {
  const T = step(lt, 10), sc = T * 300;
  rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.fillStyle = '#000'; rx.fillRect(0, 0, 1080, 1920);
  plate('b', .32, c => c.rect(0, 0, 1080, 1920));
  for (let k = 0; k < 7; k++) plate('b', .18, c => { const y = 700 + k * 90; c.moveTo(0, y); for (let x = 0; x <= 1080; x += 30) c.lineTo(x, y + 18 * Math.sin(x * .012 + k + T * 3)); c.lineTo(1080, y + 26); c.lineTo(0, y + 26); });
  plate('b', .85, c => { c.moveTo(0, 0); c.lineTo(1080, 0); c.lineTo(1080, CEIL); for (let x = 1080; x >= 0; x -= 54) c.lineTo(x, CEIL - (x / 54 % 2 ? 30 : 0)); c.closePath(); });
  plate('y', .55, c => c.rect(0, FLOOR, 1080, 600)); plate('b', .25, c => c.rect(0, FLOOR, 1080, 600));
  for (let i = 0; i < 6; i++) { const x = ((i * 230 - sc * .6) % 1380 + 1380) % 1380 - 150; plate('p', .75, c => { c.moveTo(x, FLOOR); c.quadraticCurveTo(x - 40, FLOOR - 140, x + 10, FLOOR - 230); c.lineTo(x + 30, FLOOR - 230); c.quadraticCurveTo(x + 20, FLOOR - 120, x + 50, FLOOR); }); }
  for (let i = 0; i < 14; i++) { const bx = (hash(i) * 1080 - sc * .2 + 2000) % 1080, by = 1250 - ((T * 220 + hash(i + 5) * 600) % 600); plate('b', .6, c => c.arc(bx, by, 6 + hash(i + 9) * 12, 0, TAU)); }
  // the gem hanging under the ceiling, reached at the flip
  const gx = 615 - sc, got = T > 1.05;
  if (!got && gx > -100) { plate('y', 1, c => { c.moveTo(gx, CEIL + 20); c.lineTo(gx + 55, CEIL + 90); c.lineTo(gx, CEIL + 170); c.lineTo(gx - 55, CEIL + 90); c.closePath(); }); plate('p', .25, c => { c.moveTo(gx, CEIL + 20); c.lineTo(gx + 55, CEIL + 90); c.lineTo(gx, CEIL + 90); c.closePath(); }); }
  if (got) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 80 + (T - 1.05) * 500; plate('y', clamp(1.4 - (T - 1.05) * 2), c => c.arc(HX + Math.cos(a) * r, CEIL + 90 + Math.sin(a) * r, 14, 0, TAU)); }
  if (!o.noHero) {
    const G = grav(T, [.86], .2), y = lerp(FLOOR - HS, CEIL, G.k), x = HX - HS / 2;
    plate('p', 1, c => c.rect(x, y, HS, HS)); plate('y', 1, c => c.rect(x, y, HS, HS));
    const ey = G.inv ? y + 80 : y + 34; rx.save(); rx.globalCompositeOperation = 'destination-out'; rx.fillRect(x + 22, ey, 40, 34); rx.fillRect(x + 88, ey, 40, 34); rx.restore();
    plate('b', 1, c => { c.rect(x + 38, ey + 12, 18, 18); c.rect(x + 104, ey + 12, 18, 18); });
    if (got) { rx.save(); rx.font = '120px Lilita'; rx.globalCompositeOperation = 'lighter'; rx.fillStyle = 'rgba(0,0,255,1)'; rx.fillText('+1', HX + 110, CEIL + 300); rx.restore(); }
  }
  rx.save(); rx.font = '110px Lilita'; rx.textAlign = 'center'; rx.globalCompositeOperation = 'lighter'; rx.fillStyle = 'rgba(255,0,0,1)'; rx.fillText('DEEP OCEAN', 540, 1660); rx.restore();
  const kick = Math.max(0, 1 - (T % .43) / .2) * 4;
  g.drawImage(pass('riso', riC, { offB: [2 + kick, -1], offY: [-2, 2 - kick], offP: [1, kick], seed: 3, layer: 0 }), 0, 0);
}

// ═════════ AMBER TERMINAL (GLITCH ARCADE): greyscale negative → glyphs → phosphor CRT; Flippo is an inverse block ═════════
const CW = 16, CH = 32, COLS = 68, ROWS = 60;
const [luC, lx] = canvas(), [txC, tx] = canvas(), [smC, smx] = canvas(COLS, ROWS);
let RAMP = null;
function buildRamp() { const [c, x] = canvas(40, 60), res = []; for (const ch of " .,:;-=+*oxO#%@") { x.fillStyle = '#000'; x.fillRect(0, 0, 40, 60); x.fillStyle = '#fff'; x.font = '60px VT'; x.textBaseline = 'top'; x.fillText(ch, 0, 0); const d = x.getImageData(0, 0, 40, 60).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; res.push([s, ch]); } res.sort((a, b) => a[0] - b[0]); const mx = res[res.length - 1][0]; RAMP = res.map(([s, ch]) => [s / mx, ch]); }
function rasterize() {
  if (!RAMP) buildRamp(); smx.clearRect(0, 0, COLS, ROWS); smx.drawImage(luC, 0, 0, 1080, 1920, 0, 0, COLS, ROWS);
  const d = smx.getImageData(0, 0, COLS, ROWS).data, at = (c, r) => d[(Math.max(0, Math.min(ROWS - 1, r)) * COLS + Math.max(0, Math.min(COLS - 1, c))) * 4] / 255;
  tx.font = `${CH}px VT`; tx.textBaseline = 'top'; tx.fillStyle = '#fff';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    let L = at(c, r); if (L < .05) continue; let ch = ' '; for (const [v, gl] of RAMP) { if (v <= L * .92) ch = gl; else break; }
    const gx = at(c + 1, r) - at(c - 1, r), gy = (at(c, r + 1) - at(c, r - 1)) * 2;
    if (Math.hypot(gx, gy) > .55 && L < .85) { const a = (Math.atan2(gy, gx) * 180 / Math.PI + 180) % 180; ch = a < 22.5 || a >= 157.5 ? '|' : a < 67.5 ? '/' : a < 112.5 ? (gy > 0 ? '_' : '-') : '\\'; L = Math.max(L, .8); }
    tx.globalAlpha = .7 + .3 * L; tx.fillText(ch, c * CW, r * CH);
  }
  tx.globalAlpha = 1;
}
const cellY = y => Math.round(y / CH), cellX = x => Math.round(x / CW);
export function sceneAscii(g, lt, o = {}) {
  const T = step(lt, 12), sc = T * 420;
  for (const x of [lx, tx]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1920); }
  // arcade cabinets in the back, floor and ceiling slabs
  for (let i = 0; i < 5; i++) { const x = ((i * 300 - sc * .4) % 1500 + 1500) % 1500 - 200; lx.fillStyle = '#3a3a3a'; lx.fillRect(x, FLOOR - 420, 180, 420); lx.fillStyle = '#8a8a8a'; lx.fillRect(x + 25, FLOOR - 380, 130, 100); }
  lx.fillStyle = '#b0b0b0'; lx.fillRect(0, 0, 1080, CEIL); lx.fillRect(0, FLOOR, 1080, 600);
  rasterize();
  // spikes as glyph rows: floor spikes reach Flippo at ~0.9 s, ceiling spikes at ~1.6 s
  tx.font = `${CH}px VT`; tx.fillStyle = '#fff';
  const fsp = [690, 722, 754, 786].map(x => x - sc), csp = [1000, 1032, 1064, 1096, 1128].map(x => x - sc);
  for (const x of fsp) if (x > -20 && x < 1080) { tx.fillText('^', x, FLOOR - CH); tx.fillText('A', x, FLOOR - CH * 2 + 6); }
  for (const x of csp) if (x > -20 && x < 1080) { tx.fillText('V', x, CEIL); tx.fillText('v', x, CEIL + CH - 6); }
  if (!o.noHero) {   // inverse block: bright cells with two dark eye cells
    const G = grav(T, [.64, 1.29], .12), y = lerp(FLOOR - HS, CEIL, G.k), x0 = HX - HS / 2;
    tx.fillStyle = '#fff'; const c0 = cellX(x0), r0 = cellY(y), cw = Math.round(HS / CW), rh = Math.round(HS / CH);
    tx.fillRect(c0 * CW, r0 * CH, cw * CW, rh * CH);
    tx.fillStyle = '#000'; const er = G.inv ? r0 + rh - 2 : r0 + 1; tx.fillRect((c0 + 2) * CW, er * CH, CW * 2, CH); tx.fillRect((c0 + cw - 4) * CW, er * CH, CW * 2, CH);
    tx.fillText('_', (c0 + 4) * CW, (G.inv ? r0 : r0 + rh - 2) * CH - 6);
    if (G.u < 1) { tx.fillStyle = '#fff'; for (let k = 1; k < 4; k++) tx.fillText(':', (c0 - k * 2) * CW, (r0 + (G.inv ? -k : k)) * CH); }
  }
  tx.fillStyle = '#fff'; tx.font = `${CH * 2}px VT`; tx.fillText('> GLITCH_ARCADE' + (Math.floor(lt * 3) % 2 ? '_' : ''), 60, 1540);
  tx.font = `${CH}px VT`; tx.fillText(`LIVES:2  HI:000${Math.floor(T * 7) % 10}40`, 60, 1610);
  g.drawImage(pass('crt', txC, { on: 1, uflat: 0, time: T }), 0, 0);
}

// ═════════ BLUEPRINT (CLOCKWORK LAB): white line weights on blue paper, one signal-red accent ═════════
function gearPath(g, x, y, r, teeth, rot) { g.beginPath(); for (let i = 0; i <= teeth * 4; i++) { const a = rot + i / (teeth * 4) * TAU, rr = (i % 4 < 2) ? r : r - 34; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function dim(g, x0, y0, x1, y1, label) { g.save(); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); for (const [x, y, s] of [[x0, y0, 1], [x1, y1, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 18 * Math.cos(a - .35), y + s * 18 * Math.sin(a - .35)); g.moveTo(x, y); g.lineTo(x + s * 18 * Math.cos(a + .35), y + s * 18 * Math.sin(a + .35)); g.stroke(); } g.font = '34px Arch'; g.fillStyle = 'rgba(235,245,255,.95)'; g.textAlign = 'center'; g.fillText(label, (x0 + x1) / 2 + 30, (y0 + y1) / 2 - 12); g.restore(); }
export function sceneBlue(g, lt, o = {}) {
  const T = step(lt, 12);
  g.drawImage(staticTex('blueprint', { seed: 4 }), 0, 0);
  g.save(); g.strokeStyle = 'rgba(235,245,255,.95)'; g.fillStyle = 'rgba(235,245,255,.95)';
  g.lineWidth = 1; g.globalAlpha = .18; for (let x = 0; x < 1080; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1920); g.stroke(); } for (let y = 0; y < 1920; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y); g.stroke(); } g.globalAlpha = 1;
  g.lineWidth = 6; g.beginPath(); g.moveTo(0, CEIL); g.lineTo(1080, CEIL); g.moveTo(0, FLOOR); g.lineTo(1080, FLOOR); g.stroke();
  g.lineWidth = 2; for (let x = -(T * 200 % 40); x < 1080; x += 40) { g.beginPath(); g.moveTo(x, FLOOR); g.lineTo(x - 24, FLOOR + 24); g.moveTo(x, CEIL); g.lineTo(x - 24, CEIL - 24); g.stroke(); }
  // the crusher: a big gear turning just above the ceiling at Flippo's x; its teeth sweep the ceiling
  const rot = T * 2.2; g.lineWidth = 5; gearPath(g, HX, CEIL - 120, 230, 12, rot); g.stroke(); g.beginPath(); g.arc(HX, CEIL - 120, 60, 0, TAU); g.stroke(); g.beginPath(); g.arc(HX, CEIL - 120, 14, 0, TAU); g.fill();
  g.lineWidth = 3; gearPath(g, 820, 360, 150, 9, -rot * 1.5); g.stroke(); g.beginPath(); g.arc(820, 360, 40, 0, TAU); g.stroke();
  g.lineWidth = 3; gearPath(g, 860, FLOOR + 260, 170, 10, rot * 1.2); g.stroke();
  dim(g, 60, CEIL + 40, 60, FLOOR - 40, '700');
  g.setLineDash([16, 10]); g.lineWidth = 2; g.beginPath(); g.moveTo(HX, CEIL - 120); g.lineTo(HX, FLOOR + 80); g.stroke(); g.setLineDash([]);
  if (!o.noHero) {
    const crush = T > 1.06, G = grav(T, [.86], .2);
    let y = lerp(FLOOR - HS, CEIL, G.k), sy = 1; if (crush) { y = CEIL + 10; sy = Math.max(.35, 1 - (T - 1.06) * 4); }
    const x = HX - HS / 2, h = HS * sy, yy = G.inv ? y : y + HS - h;
    g.lineWidth = 6; g.strokeRect(x, yy, HS, h);
    g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(HX, yy + h / 2, 34 * Math.min(1, sy + .2), 0, TAU); g.fill();   // the signal-red dot = Flippo
    g.fillStyle = 'rgba(235,245,255,.95)'; const ey = G.inv ? yy + h - 46 * sy : yy + 22 * sy; g.fillRect(x + 22, ey, 34, 24 * sy); g.fillRect(x + HS - 56, ey, 34, 24 * sy);
    if (crush) { g.strokeStyle = '#ff3b30'; g.lineWidth = 6; g.beginPath(); g.arc(HX, CEIL + 40, 130 + (T - 1.06) * 80, 0, TAU); g.stroke(); g.font = '52px Arch'; g.fillStyle = '#ff3b30'; g.textAlign = 'left'; g.fillText('fig. 6 — 0.2 s too early', 120, CEIL + 300); }
  }
  g.font = '64px Arch'; g.fillStyle = 'rgba(235,245,255,.95)'; g.textAlign = 'left'; g.fillText('CLOCKWORK LAB', 70, 1600); g.font = '34px Arch'; g.fillText('sheet 6 of 12  ·  scale 1:1', 72, 1652);
  g.restore();
}

// ═════════ BOSS (VOLCANO CORE): the game's pixel tyrant over tiles of every medium so far ═════════
const BOSS = ['..##........##..', '..###......###..', '...##########...', '..############..', '.##############.', '.###....##....##', '.##.EE..##..EE.#', '.##.EE..##..EE.#', '.###....##....##', '.##############.', '.#.M.M.M.M.M.M#.', '.##############.', '..#.M.M.M.M.M...', '...##########...'];
const [bfC, bf] = canvas(PW, PH);
function bset(x, y, c) { bf.fillStyle = c; bf.fillRect(x | 0, y | 0, 1, 1); }
export const BOSS_BEAT = .375, BOSS_FLIPS = [1, 3, 5, 7, 9].map(b => b * BOSS_BEAT - .08);
export function sceneBossFg(g, lt, o = {}) {
  const T = step(lt, 16), B = lt / BOSS_BEAT;
  bf.clearRect(0, 0, PW, PH);
  // rails (same as the game)
  bf.fillStyle = '#ff5a2a'; bf.fillRect(0, PB.cei - 2, PW, 2); bf.fillRect(0, PB.flo, PW, 2);
  // boss: 16x14 pattern at x4 scale, hit flash and shatter at the end
  const dead = B >= 12, freeze = B >= 10 && B < 12, sh = dead ? (B - 12) : 0;
  const bx = 46 + Math.round(Math.sin(T * 6) * (dead ? 0 : 1)), by = 70;
  BOSS.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    let c = ch === 'E' ? (freeze ? '#ffffff' : '#ffe08a') : ch === 'M' ? '#ff6a2a' : (y < 3 ? '#8c1a26' : '#b8323a');
    if (dead && B < 12.15) c = '#ffffff';
    for (let a = 0; a < 4; a++) for (let b2 = 0; b2 < 4; b2++) {
      let X = bx + x * 4 + a, Y = by + y * 4 + b2;
      if (dead) { const r = hash(x * 31 + y * 17 + a * 5 + b2); X += (r - .3) * sh * 70; Y += (hash(x + y * 7 + a + b2 * 3) - .5) * sh * 80 + sh * sh * 30; if (hash(X + Y) < sh * .5) continue; }
      bset(X, Y, c);
    }
  }));
  // fireballs: one per attack beat, alternating floor / ceiling lanes
  [0, 2, 4, 6, 8].forEach((b, i) => { const t0 = b * BOSS_BEAT, u = (lt - t0) / (BOSS_BEAT * 6.5); if (u < 0 || u > 1 || lt / BOSS_BEAT >= 10) return; const x = 44 - u * 60, lane = i % 2 ? PB.cei + 2 : PB.flo - 8; for (let a = 0; a < 6; a++) for (let b2 = 0; b2 < 6; b2++) if ((a - 2.5) ** 2 + (b2 - 2.5) ** 2 < 8) bset(x + a, lane + b2, a < 2 ? '#ffe08a' : '#ff6a2a'); for (let k = 1; k < 5; k++) bset(x + 6 + k * 2, lane + 2 + (k % 2), '#ff9a2a'); });
  // Flippo: flips on every attack, then slams into the boss on beat 12
  const G = grav(lt, BOSS_FLIPS, .12, 0);
  let hx = 22, hy = Math.round(lerp(PB.flo - 12, PB.cei, G.k));
  if (B >= 11.5 && B < 12.2) { const u = clamp((B - 11.5) / .5); hx = Math.round(lerp(22, 56, ei(u))); hy = Math.round(lerp(hy, 96, u)); }
  if (B >= 12.2) { hx = 30; hy = PB.flo - 12; }
  const save = px; // draw sprite into the boss layer
  for (const [sx, sy, c] of skin) bset(hx + sx - 4, hy + (G.inv && B < 11.5 ? 11 - (sy - 6) : sy - 6), c);
  if (G.u < 1) for (let i = 1; i < 5; i++) bset(hx - i, hy + 6 + (G.inv ? -i : i), '#ff8a5a');
  pglyph(bf, 'THE CRIMSON', 4, 160, 1, '#ff5a2a'); pglyph(bf, 'TYRANT', 4, 169, 1, '#ffffff');
  // boss HP bar
  bf.fillStyle = '#2a0710'; bf.fillRect(4, 24, 100, 5); bf.fillStyle = '#ff3355'; bf.fillRect(5, 25, Math.round(98 * (dead ? 0 : 1 - Math.min(B, 12) / 24)), 3);
  g.imageSmoothingEnabled = false; g.drawImage(bfC, 0, 0, PW, PH, 0, 0, 1080, 1920); g.imageSmoothingEnabled = true;
}
export const SCENES = { pixel: scenePixel, crayon: sceneCrayon, ink: sceneInk, riso: sceneRiso, ascii: sceneAscii, blue: sceneBlue };
