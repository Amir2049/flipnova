import { head80 } from './head80.js';
import { PAL } from './pal.js';
const W = 1080, H = 1920, RED = '#d4162b', BLK = '#0a0a0c', WHT = '#f2efe8', GRY = '#8d8a84';
const X = document.getElementById('c').getContext('2d');
for (const f of ['900 80px "Noto Kufi Arabic"', '900 80px "Noto Serif"', 'italic 600 40px "Cormorant Garamond"', '900 40px "Noto Sans"']) await document.fonts.load(f, f.includes('Kufi') ? 'عربي' : 'A');
const P = JSON.parse(JSON.stringify(PAL.day));
Object.assign(P.hair, { f: '#1b1b1f', s: '#0a0a0c', h: '#4a4a55', l: '#000000' });
Object.assign(P.jacket, { f: '#1b1b1f', s: '#0a0a0c', h: '#3a3a44', l: '#000000' });
Object.assign(P.scarf, { f: RED, s: '#8e0e1c', h: '#ff5a6a', l: '#3a0008' });
Object.assign(P.eye, { f: '#d4162b', s: '#6a0812', h: '#ff8a96', l: '#2a0006' });
const T = (s, x, y, font, col, al = 'center', rtl = false) => { X.font = font; X.fillStyle = col; X.textAlign = al; X.direction = rtl ? 'rtl' : 'ltr'; X.fillText(s, x, y); };
window.render = t => {
  X.setTransform(1, 0, 0, 1, 0, 0);
  // red field, a giant glyph bleeding off the edge (flash card)
  X.fillStyle = RED; X.fillRect(0, 0, W, H);
  T('سري', W + 120, 760, '900 640px "Noto Kufi Arabic"', BLK, 'right', true);
  // anime fragment: the agent's eyes, extreme close-up, in a white panel cut on the diagonal
  X.save(); X.beginPath(); X.moveTo(0, 820); X.lineTo(W, 700); X.lineTo(W, 1420); X.lineTo(0, 1540); X.closePath(); X.fillStyle = WHT; X.fill(); X.clip();
  X.translate(560, 1020); X.scale(5.2, 5.2); X.translate(-10, -22);
  head80(X, P, { view: 'q', expr: 'determined', look: [.3, 0], wind: .4, reflect: RED, detail: true, ponytail: false });
  X.restore();
  X.fillStyle = BLK; X.beginPath(); X.moveTo(0, 820); X.lineTo(W, 700); X.lineTo(W, 712); X.lineTo(0, 832); X.fill();
  X.beginPath(); X.moveTo(0, 1540); X.lineTo(W, 1420); X.lineTo(W, 1432); X.lineTo(0, 1552); X.fill();
  // speaker rail at the bottom (held line)
  X.fillStyle = BLK; X.fillRect(0, 1560, W, 360); X.fillStyle = RED; X.fillRect(0, 1560, W, 10);
  T('ملف سري… جواه اللعبة الجاية', W - 60, 1700, '900 70px "Noto Kufi Arabic"', WHT, 'right', true);
  T('A secret file. Inside: the next game.', W - 60, 1770, 'italic 600 42px "Cormorant Garamond"', GRY, 'right');
  T('AMIR NEWS · 02', 60, 1860, '900 34px "Noto Sans"', RED, 'left');
  T('TOP SECRET', 60, 140, '900 54px "Noto Serif"', BLK, 'left');
};
window.DUR = 1; window.READY = true;
