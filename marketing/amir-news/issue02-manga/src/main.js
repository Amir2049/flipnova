import { hash, TAU } from '/core/lib.js';
// AMIR NEWS 02 — manga chase page (ink, screentone, speed lines), vertical
const W = 1080, H = 1920, INK = '#111', PAP = '#f4f1ea';
const X = document.getElementById('c').getContext('2d');
for (const f of ['48px "League Gothic"', '48px Lalezar', '700 40px Cairo']) await document.fonts.load(f, f.match(/Lalezar|Cairo/) ? 'عربي' : 'A');
const tone = (x, y, w, h, step = 12, r = 2.6) => { X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip(); X.fillStyle = INK; for (let j = 0; j < h / step + 2; j++) for (let i = 0; i < w / step + 2; i++) { X.beginPath(); X.arc(x + i * step + (j % 2) * step / 2, y + j * step, r, 0, TAU); X.fill(); } X.restore(); };
const speed = (x, y, w, h, cx, cy, n = 140, radial = true) => { X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip(); X.fillStyle = INK; for (let i = 0; i < n; i++) { const a = hash(i * 3.1) * TAU, r0 = 120 + hash(i * 7.7) * 200, r1 = 1400, wd = .004 + hash(i) * .012;
  if (radial) { X.beginPath(); X.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); X.lineTo(cx + Math.cos(a - wd) * r1, cy + Math.sin(a - wd) * r1); X.lineTo(cx + Math.cos(a + wd) * r1, cy + Math.sin(a + wd) * r1); X.fill(); }
  else { const yy = y + hash(i * 5.3) * h, ln = 200 + hash(i * 2.2) * 600, xx = x + hash(i * 9.1) * w; X.fillRect(xx, yy, ln, 1 + hash(i * 4.4) * 4); } } X.restore(); };
function king(x, y, s, flip = 1) { // AMIR: square king, crown, cape — solid ink with a white rim
  X.save(); X.translate(x, y); X.scale(s * flip, s); X.lineJoin = 'round';
  const body = () => { X.beginPath(); X.moveTo(-60, -60); X.lineTo(-60, -110); X.lineTo(-38, -88); X.lineTo(-20, -122); X.lineTo(0, -90); X.lineTo(20, -122); X.lineTo(38, -88); X.lineTo(60, -110); X.lineTo(60, -60); X.lineTo(64, 60); X.lineTo(-64, 60); X.closePath(); };
  X.beginPath(); X.moveTo(-50, -50); X.lineTo(-260, -10); X.lineTo(-300, 70); X.lineTo(-40, 40); X.closePath(); X.fillStyle = INK; X.fill(); X.strokeStyle = PAP; X.lineWidth = 8; X.stroke();
  body(); X.lineWidth = 12; X.strokeStyle = PAP; X.stroke(); X.fillStyle = INK; X.fill();
  X.fillStyle = PAP; X.fillRect(10, -30, 22, 22); X.fillRect(40, -30, 14, 22); // eyes, looking forward
  for (const [lx, a] of [[-30, .5], [30, -.5]]) { X.save(); X.translate(lx, 60); X.rotate(a); X.fillStyle = INK; X.fillRect(-14, 0, 28, 90); X.restore(); }
  X.restore();
}
function folder(x, y, s, r) { X.save(); X.translate(x, y); X.rotate(r); X.scale(s, s); X.fillStyle = PAP; X.strokeStyle = INK; X.lineWidth = 6;
  X.beginPath(); X.moveTo(-150, -110); X.lineTo(-40, -110); X.lineTo(-20, -90); X.lineTo(150, -90); X.lineTo(150, 110); X.lineTo(-150, 110); X.closePath(); X.fill(); X.stroke();
  tone(-150, -90, 300, 200, 10, 1.6); X.fillStyle = PAP; X.fillRect(-110, -18, 220, 52); X.strokeRect(-110, -18, 220, 52);
  X.fillStyle = INK; X.font = '44px "League Gothic"'; X.textAlign = 'center'; X.fillText('TOP SECRET', 0, 24); X.restore(); }
const panel = (pts, fn) => { X.save(); X.beginPath(); pts.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.closePath(); X.fillStyle = PAP; X.fill(); X.clip(); fn(); X.restore();
  X.beginPath(); pts.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.closePath(); X.lineWidth = 9; X.strokeStyle = INK; X.stroke(); };
const sfx = (t, x, y, sz, r) => { X.save(); X.translate(x, y); X.rotate(r); X.font = `${sz}px Lalezar`; X.direction = 'rtl'; X.textAlign = 'center'; X.lineJoin = 'round'; X.lineWidth = 16; X.strokeStyle = PAP; X.strokeText(t, 0, 0); X.fillStyle = INK; X.fillText(t, 0, 0); X.restore(); };
function box(t, x, y, w) { X.save(); X.font = '700 42px Cairo'; X.direction = 'rtl'; X.textAlign = 'right'; X.fillStyle = PAP; X.strokeStyle = INK; X.lineWidth = 5; X.fillRect(x - w, y - 50, w, 76); X.strokeRect(x - w, y - 50, w, 76); X.fillStyle = INK; X.fillText(t, x - 20, y); X.restore(); }
window.render = t => {
  X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = PAP; X.fillRect(0, 0, W, H);
  // panel 1: the file flies over the rooftops (wide, tilted)
  panel([[30, 30], [1050, 30], [1050, 560], [30, 660]], () => {
    speed(0, 0, W, 700, 0, 0, 120, false);
    X.fillStyle = INK; for (let i = 0; i < 9; i++) { const bx = i * 130 - 20, bh = 160 + hash(i * 3.3) * 220; X.fillRect(bx, 660 - bh, 112, bh); X.fillStyle = PAP; for (let w = 0; w < 6; w++) if (hash(i * 9 + w) > .5) X.fillRect(bx + 20 + (w % 2) * 46, 660 - bh + 30 + Math.floor(w / 2) * 50, 24, 26); X.fillStyle = INK; }
    folder(800, 220, 1, .25);
    box('الملف السري… طاير!', 640, 110, 400);
  });
  // panel 2: AGENT AMIR leaps (big, radial speed lines, breaks the border)
  panel([[30, 700], [1050, 600], [1050, 1380], [30, 1380]], () => { speed(0, 560, W, 900, 540, 1040, 170, true); tone(30, 1240, 1020, 140, 14, 3); });
  king(520, 1060, 2.4);
  sfx('ووووش!', 820, 1300, 150, -.12);
  box('العميل AMIR وراه!', 1020, 760, 420);
  // panel 3 + 4: the hand reaches / close-up eyes
  panel([[30, 1420], [520, 1420], [520, 1890], [30, 1890]], () => { speed(30, 1420, 490, 470, 275, 1655, 90, true); folder(300, 1640, .9, -.15); X.fillStyle = INK; X.beginPath(); X.moveTo(30, 1890); X.lineTo(160, 1700); X.lineTo(230, 1730); X.lineTo(120, 1890); X.fill(); });
  panel([[560, 1420], [1050, 1420], [1050, 1890], [560, 1890]], () => { tone(560, 1420, 490, 470, 12, 3.4); X.fillStyle = PAP; X.fillRect(600, 1560, 410, 190); X.fillStyle = INK; X.fillRect(600, 1560, 410, 190); X.fillStyle = PAP; X.fillRect(690, 1610, 80, 80); X.fillRect(840, 1610, 80, 80); X.fillStyle = INK; X.fillRect(715, 1635, 30, 30); X.fillRect(865, 1635, 30, 30); sfx('!?', 805, 1530, 120, .08); });
};
window.DUR = 1; window.READY = true;
