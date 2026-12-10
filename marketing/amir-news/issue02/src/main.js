const W = 1080, H = 1920, RED = '#d4162b', BLK = '#0a0a0c', WHT = '#f2efe8', GRY = '#8d8a84';
const X = document.getElementById('c').getContext('2d');
for (const f of ['900 80px "Noto Kufi Arabic"', '900 80px "Noto Serif"', 'italic 600 40px "Cormorant Garamond"', '900 40px "Noto Sans"']) await document.fonts.load(f, f.includes('Kufi') ? 'عربي' : 'A');
const T = (s, x, y, font, col, al = 'center', rtl = false) => { X.font = font; X.fillStyle = col; X.textAlign = al; X.direction = rtl ? 'rtl' : 'ltr'; X.fillText(s, x, y); };
window.render = t => {
  X.setTransform(1, 0, 0, 1, 0, 0);
  // red field, a giant glyph bleeding off the edge (flash card)
  X.fillStyle = RED; X.fillRect(0, 0, W, H);
  T('سري', W + 120, 760, '900 640px "Noto Kufi Arabic"', BLK, 'right', true);
  // anime fragment: the agent's eyes, extreme close-up, in a white panel cut on the diagonal
  X.save(); X.beginPath(); X.moveTo(0, 820); X.lineTo(W, 700); X.lineTo(W, 1420); X.lineTo(0, 1540); X.closePath(); X.fillStyle = WHT; X.fill(); X.clip();
  // one-point corridor (symbolic architecture), the king's black silhouette far away
  for (let k = 9; k >= 0; k--) { const z = Math.pow(.74, k), w = 1000 * z, h = 760 * z, cx = W / 2, cy = 1120; X.fillStyle = k % 2 ? WHT : '#d8d4cc'; X.fillRect(cx - w / 2, cy - h / 2, w, h); X.strokeStyle = k === 3 ? RED : BLK; X.lineWidth = 8 * z + 1; X.strokeRect(cx - w / 2, cy - h / 2, w, h); }
  X.fillStyle = BLK; X.fillRect(W / 2 - 40, 1150, 80, 70); X.beginPath(); [[-40,1150],[-40,1118],[-24,1134],[-10,1110],[0,1134],[10,1110],[24,1134],[40,1118],[40,1150]].forEach(([x,y],i)=> i ? X.lineTo(W/2+x,y) : X.moveTo(W/2+x,y)); X.fill();
  X.fillStyle = RED; X.fillRect(W / 2 - 52, 1160, 14, 60);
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
