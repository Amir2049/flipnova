// Overlay: the game's own 5x7 pixel font (exported from the game), RPG chapter lines, a dialogue box, the end card
import DATA from './pixels.js';
import { seg, clamp, eo } from '/core/lib.js';
const G = DATA.glyphs, ov = document.getElementById('ov'), X = ov.getContext('2d');
const WW = 1080, HH = 1920;
const GOLD = '#ffd23f', PAPER = '#fff4dc', INK = '#120a20';

export const TEXTS = [
  { t0: .4, t1: 3.3, text: 'WORLD 1 - NEON ROOFTOPS' },
  { t0: 1.2, t1: 3.3, text: 'WHICH WAY' },
  { t0: 3.6, t1: 5.8, text: 'IS DOWN?' },
  { t0: 5.8, t1: 9.6, text: '12 WORLDS' },
  { t0: 10.5, t1: 14.0, text: 'STAY IN MY SPACE, AND YOU LOSE.' },
  { t0: 11.6, t1: 14.0, text: '2 BOSS FIGHTS' },
  { t0: 15.6, t1: 19.0, text: '40+ SKINS' },
  { t0: 21.0, t1: 26, text: 'FLIPNOVA' },
  { t0: 22.2, t1: 26, text: 'PLAY FREE' },
  { t0: 22.8, t1: 26, text: 'WEB + ANDROID - NO ADS' },
];
const tw = (s, k) => s.length * 6 * k - k;
function text(s, x, y, k, col, o = {}) {
  const w = tw(s, k); let cx = o.align === 'left' ? x : x - w / 2;
  const n = o.n ?? s.length;
  for (let i = 0; i < Math.min(n, s.length); i++) {
    const g = G[s[i]];
    if (g) for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '#') {
      if (o.shadow !== false) { X.fillStyle = o.sh ?? INK; X.fillRect(cx + c * k + k * .5, y + r * k + k * .75, k, k); }
    }
    cx += 6 * k;
  }
  cx = o.align === 'left' ? x : x - w / 2;
  for (let i = 0; i < Math.min(n, s.length); i++) {
    const g = G[s[i]];
    if (g) for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '#') { X.fillStyle = typeof col === 'function' ? col(r) : col; X.fillRect(cx + c * k, y + r * k, k, k); }
    cx += 6 * k;
  }
  return w;
}
// stepped alpha (no smooth fades on pixel text: 4 steps)
const step = a => Math.round(clamp(a) * 4) / 4;
function plate(x, y, w, h, a, border = GOLD) {
  X.globalAlpha = a * .82; X.fillStyle = '#0c0620'; X.fillRect(x, y, w, h);
  X.globalAlpha = a; X.fillStyle = border; const b = 6;
  X.fillRect(x, y, w, b); X.fillRect(x, y + h - b, w, b); X.fillRect(x, y, b, h); X.fillRect(x + w - b, y, b, h);
  X.fillStyle = '#6a4a10'; X.fillRect(x + b, y + b, w - 2 * b, 3);
  X.fillStyle = INK; for (const [cx, cy] of [[x, y], [x + w - b, y], [x, y + h - b], [x + w - b, y + h - b]]) X.fillRect(cx, cy, b, b);
}
const gradGold = r => ['#fff6c0', '#ffe27a', '#ffd23f', '#ffc12a', '#f0a018', '#d88410', '#b86a08'][r];
const vis = (t, a, b, fi = .12, fo = .2) => step(Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b)));

export function drawOverlay(t) {
  X.clearRect(0, 0, WW, HH); X.imageSmoothingEnabled = false;
  // chapter line, top-left in the safe area
  let a = vis(t, .4, 3.3);
  if (a > 0) { X.globalAlpha = a; const s = 'WORLD 1 - NEON ROOFTOPS', n = Math.floor((t - .4) * 40); X.fillStyle = '#27d7ff'; X.fillRect(80, 300, 8, 44); text(s, 104, 304, 5, PAPER, { align: 'left', n }); }
  // the beat: WHICH WAY / IS DOWN?
  a = vis(t, 1.2, 3.3, .05, .15);
  if (a > 0) { X.globalAlpha = a; text('WHICH WAY', WW / 2, 470, 14, PAPER, { n: Math.floor((t - 1.2) * 30) + 1 }); }
  a = vis(t, 3.6, 5.75, .05, .2);
  if (a > 0) { X.globalAlpha = a; const k = t < 3.75 ? 17 : 14; text('IS DOWN?', WW / 2, 1080 - 7 * k / 2, k, gradGold, { sh: '#3a0a10' }); }
  // the map: a counter that follows the lights
  a = vis(t, 5.8, 9.6, .1, .3);
  if (a > 0) {
    X.globalAlpha = a; const lit = clamp(1 + Math.floor((t - 5.6) / .27) + 1, 1, 12), slam = lit === 12 ? Math.max(0, 1 - (t - 8.57) / .25) : 0, k = 15 + Math.round(slam * 4);
    const s = String(lit).padStart(2, '0'); const y = 330;
    text(s, WW / 2, y, k + 6, lit === 12 ? gradGold : PAPER, { sh: '#2a0a3a' });
    text('WORLDS', WW / 2, y + 7 * (k + 6) + 34, 10, PAPER);
  }
  // dialogue box
  a = vis(t, 10.5, 14.0, .1, .25);
  if (a > 0) {
    const x = 70, y = 1000, w = WW - 140, h = 210; plate(x, y, w, h, a);
    X.globalAlpha = a; const nm = 'THE CRIMSON TYRANT', nw = tw(nm, 4) + 40; plate(x + 30, y - 34, nw, 56, a, '#ff5a2a'); text(nm, x + 50, y - 20, 4, '#ff9a7a', { align: 'left' });
    const line = 'STAY IN MY SPACE,', line2 = 'AND YOU LOSE.', n = Math.floor((t - 10.8) * 22);
    text(line, x + 50, y + 62, 7, PAPER, { align: 'left', n }); text(line2, x + 50, y + 130, 7, PAPER, { align: 'left', n: n - line.length });
    if (n > line.length + line2.length && Math.floor(t * 3) % 2) { X.fillStyle = GOLD; X.fillRect(x + w - 60, y + h - 44, 20, 12); X.fillRect(x + w - 56, y + h - 32, 12, 8); }
  }
  a = vis(t, 11.6, 14.0, .05, .25);
  if (a > 0) { X.globalAlpha = a; const k = t < 11.7 ? 15 : 12; text('2 BOSS', WW / 2, 330, k, gradGold, { sh: '#3a0a10' }); text('FIGHTS', WW / 2, 330 + 7 * 12 + 30, 12, PAPER); }
  // skins
  a = vis(t, 15.6, 19.0, .05, .25);
  if (a > 0) { X.globalAlpha = a; const k = t < 15.7 ? 17 : 14; text('40+', WW / 2, 330, k + 2, gradGold, { sh: '#3a0a10' }); text('SKINS', WW / 2, 330 + 7 * 16 + 30, 12, PAPER);
 }
  // end card
  a = vis(t, 21.0, 26.2, .05, .2);
  if (a > 0) {
    X.globalAlpha = a; const k = t < 21.12 ? 22 : 18; const w = tw('FLIPNOVA', k);
    X.globalAlpha = a * .5; X.fillStyle = '#0c0620'; X.fillRect(WW / 2 - w / 2 - 40, 360 - 30, w + 80, 7 * k + 60); X.globalAlpha = a;
    text('FLIPNOVA', WW / 2, 360, k, r => ['#ff8a7a', '#ff6a5a', '#ff4a3a', '#ee3a2a', '#d42a1e', '#b01e16', '#8a140e'][r], { sh: '#20060a' });
    X.fillStyle = GOLD; X.fillRect(WW / 2 - w / 2, 360 + 7 * k + 18, w, 6);
  }
  a = vis(t, 22.2, 26.2, .05, .2);
  if (a > 0) { X.globalAlpha = a; const w = tw('PLAY FREE', 11) + 90; plate(WW / 2 - w / 2, 640, w, 7 * 11 + 70, a); X.globalAlpha = a; text('PLAY FREE', WW / 2, 675, 11, gradGold); }
  a = vis(t, 22.8, 26.2, .05, .2);
  if (a > 0) { X.globalAlpha = a; text('WEB + ANDROID - NO ADS', WW / 2, 850, 6, PAPER); }
  X.globalAlpha = 1;
}
