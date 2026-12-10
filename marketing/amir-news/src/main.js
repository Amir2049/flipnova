import { clamp, lerp, seg, ss, eo, back, hash, TAU } from '/core/lib.js';
// AMIR NEWS — a 1920s sound-newsreel parody about AMIR, vertical 1080×1920. No music: projector, foley, his own voice.
const W = 1080, H = 1920, GX = 40, GY = 170, GW = 1000, GH = 1480, FPS = 24;
const cv = document.getElementById('c'), X = cv.getContext('2d');
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const PIC = mk(GW, GH), P = PIC.getContext('2d');
const img = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; });
const KING = await img('king.png');
for (const f of ['48px Limelight', '600 30px Oswald', '700 60px Amiri', '700 60px "Old Standard TT"', '700 50px Cairo', '900 50px Cairo', '700 40px "Courier Prime"'])
  await document.fonts.load(f, f.includes('Amiri') || f.includes('Cairo') ? 'عربي' : 'A');

// ---- silver halftone of the king (the newspaper photo)
const PHOTO = (() => {
  const n = 120, s = mk(n, n), g = s.getContext('2d'); g.drawImage(KING, 170, 150, 740, 740, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data, out = mk(600, 600), o = out.getContext('2d');
  o.fillStyle = '#e9e3d4'; o.fillRect(0, 0, 600, 600); o.fillStyle = '#1b1915';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, L = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255, v = 1 - Math.min(1, L * 1.25 + .04);
    const r = 2.6 * Math.sqrt(v); if (r > .3) { o.beginPath(); o.arc(x * 5 + 2.5, y * 5 + 2.5, r, 0, TAU); o.fill(); }
  }
  return out;
})();

// ---- the newspaper, drawn once
const PAPER = (() => {
  const pw = 940, ph = 1240, c = mk(pw, ph), g = c.getContext('2d');
  g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, pw, ph);
  for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(60,50,35,${hash(k) * .06})`; g.fillRect(hash(k * 1.3) * pw, hash(k * 2.7) * ph, 2, 2); }
  const ink = '#1b1915'; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '700 92px "Old Standard TT"'; g.fillText('The Daily Pixel', pw / 2, 120);
  g.fillRect(40, 140, pw - 80, 4); g.fillRect(40, 186, pw - 80, 2);
  g.font = '600 22px Oswald'; g.letterSpacing = '4px'; g.fillText('EGYPT EDITION  ·  1926  ·  TWO CENTS', pw / 2, 172); g.letterSpacing = '0px';
  g.font = '700 118px "Old Standard TT"'; g.fillText('EXTRA! EXTRA!', pw / 2, 318);
  g.font = '700 54px "Old Standard TT"'; g.fillText('A SCHOOLBOY BUILDS', pw / 2, 400); g.fillText('HIS OWN GAMES — ALONE!', pw / 2, 462);
  g.fillRect(40, 492, pw - 80, 2);
  // photo with caption
  g.drawImage(PHOTO, 60, 520, 470, 470); g.lineWidth = 3; g.strokeStyle = ink; g.strokeRect(60, 520, 470, 470);
  g.font = 'italic 600 21px Oswald'; g.textAlign = 'left'; g.fillText('MR. AMIR, PICTURED (WEARING HIS CROWN)', 60, 1020);
  // columns of type, as grey lines (no invented article text)
  const col = (x, y0, y1, w) => { for (let y = y0; y < y1; y += 22) { const lw = w * (y % 154 === 0 ? .55 : .9 + hash(y * x) * .1); g.fillStyle = 'rgba(27,25,21,.55)'; g.fillRect(x, y, lw, 9); } };
  g.font = '700 30px "Old Standard TT"'; g.fillStyle = ink; g.fillText('NO COMPANY.', 560, 548); g.fillText('NO STUDIO.', 560, 588); g.fillText('JUST AMIR.', 560, 628);
  col(560, 660, 1000, 320); col(60, 1060, 1200, 380); col(480, 1060, 1200, 400);
  return c;
})();

// ---- newsreel helpers (after lemo-opuscar newsreel: globe, sunburst, beams, silver type, grease pencil)
function globe(c, cx, cy, R, rot, alpha = 1) {
  c.save(); c.globalAlpha = alpha;
  const g = c.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
  g.addColorStop(0, '#f4f1ea'); g.addColorStop(.55, '#a9a49a'); g.addColorStop(1, '#34312c');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
  const tilt = .38, ct = Math.cos(tilt), st = Math.sin(tilt);
  const P3 = (la, lo) => { const x = Math.cos(la) * Math.sin(lo + rot), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo + rot); return [cx + R * x, cy - R * (y * ct - z * st), y * st + z * ct]; };
  c.strokeStyle = 'rgba(20,18,15,.75)'; c.lineWidth = Math.max(1.2, R * .012);
  const line = pts => { c.beginPath(); let on = false; for (const p of pts) { if (p[2] > 0) { on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true; } else on = false; } c.stroke(); };
  for (let k = 0; k < 12; k++) { const pts = []; for (let a = -90; a <= 90; a += 4) pts.push(P3(a * Math.PI / 180, k * TAU / 12)); line(pts); }
  for (let la = -60; la <= 60; la += 30) { const pts = []; for (let a = 0; a <= 360; a += 4) pts.push(P3(la * Math.PI / 180, a * Math.PI / 180)); line(pts); }
  c.lineWidth = Math.max(2, R * .025); c.strokeStyle = 'rgba(10,9,8,.9)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.restore();
}
function sunburst(c, cx, cy, rot, a) { c.save(); c.globalAlpha = a; for (let i = 0; i < 36; i++) { const a0 = rot + i * TAU / 36; c.fillStyle = i % 2 ? '#2a2723' : '#1b1916'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 1800, a0, a0 + TAU / 72); c.closePath(); c.fill(); } c.restore(); }
function beams(c, t, on) {
  if (on <= 0) return; c.save(); c.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const ox = GW / 2 + side * 380, oy = GH + 40, ang = -Math.PI / 2 - side * (.3 + .18 * Math.sin(t * 1.9 + (side > 0 ? 1.1 : 0))), L = 1500, sp = .085;
    const g = c.createLinearGradient(ox, oy, ox + Math.cos(ang) * L, oy + Math.sin(ang) * L);
    g.addColorStop(0, `rgba(255,252,240,${.55 * on})`); g.addColorStop(.7, `rgba(255,250,235,${.16 * on})`); g.addColorStop(1, 'rgba(255,250,235,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(ang - sp) * L, oy + Math.sin(ang - sp) * L); c.lineTo(ox + Math.cos(ang + sp) * L, oy + Math.sin(ang + sp) * L); c.closePath(); c.fill();
  }
  c.restore();
}
function silver(c, txt, x, y, size, font) {
  c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .12; c.strokeStyle = '#0c0b0a'; c.strokeText(txt, x, y);
  const g = c.createLinearGradient(0, y - size * .5, 0, y + size * .5); g.addColorStop(0, '#fff'); g.addColorStop(.48, '#d9d4ca'); g.addColorStop(.52, '#9e978a'); g.addColorStop(1, '#efebe2');
  c.fillStyle = g; c.fillText(txt, x, y);
}
function pencil(c, pts, u, wid = 7) {
  if (u <= 0) return; const n = Math.max(2, Math.floor(pts.length * clamp(u)));
  for (const [dx, dy, a, lw] of [[0, 0, .92, wid], [1.6, -1.2, .4, wid * .55]]) { c.save(); c.strokeStyle = `rgba(250,248,240,${a})`; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i < n; i++) { const [x, y] = pts[i], j = (hash(i * 1.7 + x * .01) - .5) * 1.6; i ? c.lineTo(x + dx + j, y + dy + j) : c.moveTo(x + dx, y + dy); } c.stroke(); c.restore(); }
}
const ring = (cx, cy, rx, ry, rot = 0) => [...Array(64).keys()].map(i => { const a = -2.2 + i / 63 * TAU * 1.12, r = 1 + .05 * Math.sin(i * .7); return [cx + Math.cos(a + rot) * rx * r, cy + Math.sin(a + rot) * ry * r]; });
const lineP = (x0, y0, x1, y1, n = 20) => [...Array(n).keys()].map(i => { const u = i / (n - 1); return [lerp(x0, x1, u), lerp(y0, y1, u)]; });

// ---- timeline (seconds)
const T = { beams: .15, title: .45, paperFly: 3.0, slam: 3.9, push: 8.3, ring: 8.8,
  tele: 11.0, teleType: 11.6, cross: 14.6, ticket: 16.0, stamp: 16.9, bug: 20.6, ul1: 23.2, ul2: 24.4, stop: 26.6, end: 27.4, DUR: 32 };
const SUBS = [
  [4.1, 6.2, 'خبر عاجل! طالب في المدرسة…'], [6.3, 8.2, 'وبيشتغل… وبيعمل ألعاب بقاله أكتر من ٣ سنين!'], [8.8, 10.7, 'وده هو… لابس التاج كمان!'],
  [11.7, 14.4, 'في الأول… صاحبه قاله: «مش هتعرف».'], [16.6, 19.8, 'وأول واحد لعب لعبته؟ صاحبه سامي.'],
  [21.0, 23.1, 'وأصعب باج قابله؟ مكانش في الكود…'], [23.2, 26.2, 'كان: إزاي اللعبة تبقى ممتعة.'], [28.2, 31.4, 'والحكاية لسه مكملة… تابعوا AMIR!']];
const tLoc = (t, a) => t - a;
function desk(c, k = 0) { const g = c.createRadialGradient(GW / 2, GH * .45, 100, GW / 2, GH / 2, 1100); g.addColorStop(0, k ? '#4a4741' : '#5b5751'); g.addColorStop(1, '#151413'); c.fillStyle = g; c.fillRect(0, 0, GW, GH); }
function sceneIdent(c, t, end = false) {
  c.fillStyle = '#121110'; c.fillRect(0, 0, GW, GH);
  const b0 = end ? T.end : 0, tt = t - b0;
  const on = tt < T.beams ? 0 : clamp(1 - .6 * Math.exp(-(tt - T.beams) * 9));
  sunburst(c, GW / 2, GH * .4, t * .12, on); beams(c, t, on);
  globe(c, GW / 2, GH * .34, lerp(60, 190, eo(seg(tt, .1, .9))), t * 1.4, clamp(on * 1.4));
  const u = seg(tt, T.title, T.title + .5);
  if (u > 0) { c.save(); c.translate(GW / 2, GH * .62); const s = lerp(2.4, 1, back(u, 1.3)); c.scale(s, s); c.globalAlpha = clamp(u * 3); silver(c, end ? 'AMIR' : 'AMIR NEWS', 0, 0, end ? 230 : 132, 'Limelight'); c.restore(); }
  const v = seg(tt, T.title + .35, T.title + .65);
  if (v > 0) { c.save(); c.globalAlpha = v; silver(c, end ? 'تابعوا الحلقة الجاية' : 'أخبار أمير', GW / 2, GH * .62 + (end ? 170 : 140), end ? 76 : 92, 'Amiri'); c.restore(); }
  const w = seg(tt, 1.4, 1.7); if (w > 0) { c.save(); c.globalAlpha = w; c.font = '500 28px Oswald'; c.letterSpacing = '9px'; c.textAlign = 'center'; c.fillStyle = '#b9b2a4'; c.fillText(end ? 'THE END · النهاية' : 'IT SPEAKS · IT FLIPS · IT CODES', GW / 2 + 4, GH * .93); c.restore(); }
  if (tt >= T.beams) { const f = Math.exp(-(tt - T.beams) * 7); c.fillStyle = `rgba(255,255,250,${f * .5})`; c.fillRect(0, 0, GW, GH); }
}
function scenePaper(c, t) {
  desk(c);
  const im = PAPER, sFit = (GW - 40) / im.width;
  const at = (s, rot, fx, fy, a, oy = 0) => { c.save(); c.globalAlpha = a; c.translate(GW / 2, GH / 2 + oy); c.rotate(rot); c.scale(s, s); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40 / s; c.shadowOffsetY = 14 / s; c.drawImage(im, -fx * im.width, -fy * im.height); c.restore(); };
  if (t < T.slam) { for (let k = 3; k >= 0; k--) { const u = clamp((t - k * .018 - T.paperFly) / (T.slam - T.paperFly)); at(sFit * (.06 + .94 * Math.pow(u, 2.3)), -Math.pow(1 - u, 1.25) * 2.5 * TAU, .5, .5, k ? .22 : 1); } return; }
  const d = t - T.slam, jolt = Math.exp(-d * 14) * Math.sin(d * 70) * 16;
  const pu = eo(seg(t, T.push, T.push + .16)), drift = ss(seg(t, T.slam + .15, T.push));
  const s = lerp(lerp(sFit, sFit * 1.08, drift), sFit * 1.75, pu) * (1 + .03 * seg(t, T.push, T.tele)), fx = lerp(.5, .4, pu), fy = lerp(lerp(.5, .3, drift), .6, pu);
  at(s, 0, fx, fy, 1, jolt);
  if (t > T.ring) {
    const toG = (x, y) => [GW / 2 + (x - fx * im.width) * s, GH / 2 + jolt + (y - fy * im.height) * s];
    const [cx, cy] = toG(295, 740);
    pencil(c, ring(cx, cy, 330, 360, .2), seg(t, T.ring, T.ring + .3), 9);
    pencil(c, lineP(cx + 440, cy - 330, cx + 320, cy - 210), seg(t, T.ring + .5, T.ring + .65), 9);
    pencil(c, lineP(cx + 320, cy - 210, cx + 325, cy - 270, 8), seg(t, T.ring + .65, T.ring + .72), 9);
    pencil(c, lineP(cx + 320, cy - 210, cx + 380, cy - 212, 8), seg(t, T.ring + .72, T.ring + .79), 9);
    const h = seg(t, T.ring + .8, T.ring + .95); if (h > 0) { c.save(); c.globalAlpha = h; c.font = '700 80px Oswald'; c.fillStyle = 'rgba(250,248,240,.95)'; c.textAlign = 'center'; c.fillText('HIM!', cx + 460, cy - 360); c.restore(); }
  }
}
// telegram: a strip of paper with taped typed lines; the friend's words, then a grease-pencil strike
const TELE = (() => {
  const w = 860, h = 620, c = mk(w, h), g = c.getContext('2d');
  g.fillStyle = '#e6dfcc'; g.fillRect(0, 0, w, h); for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(60,50,35,${hash(k * 3.3) * .06})`; g.fillRect(hash(k * 1.1) * w, hash(k * 2.9) * h, 2, 2); }
  g.fillStyle = '#1b1915'; g.textAlign = 'center'; g.font = '700 74px "Old Standard TT"'; g.fillText('TELEGRAM', w / 2, 100);
  g.fillRect(50, 124, w - 100, 3); g.font = '600 24px Oswald'; g.letterSpacing = '4px'; g.fillText('FROM: A FRIEND   ·   TO: AMIR', w / 2, 170); g.letterSpacing = '0px';
  return c;
})();
const TAPES = ['YOU WON\'T MAKE IT', 'STOP'];
function sceneTele(c, t) {
  desk(c, 1);
  const u = eo(seg(t, T.tele, T.tele + .45)), s = lerp(.8, 1.12, u), rot = lerp(-.18, -.03, u), y = lerp(GH * .9, GH * .46, u);
  c.save(); c.translate(GW / 2, y); c.rotate(rot); c.scale(s * (1 + .02 * seg(t, T.tele + .5, T.ticket)), s);
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40; c.shadowOffsetY = 14; c.drawImage(TELE, -TELE.width / 2, -TELE.height / 2); c.shadowColor = 'transparent';
  // typed tapes appear letter by letter
  const L = TAPES.join('|'), n = Math.floor(seg(t, T.teleType, T.teleType + 1.6) * L.length);
  const shown = L.slice(0, n).split('|');
  shown.forEach((txt, i) => { if (!txt) return; const ty = -40 + i * 110; c.font = '700 54px "Courier Prime"'; const tw = c.measureText(TAPES[i]).width + 50;
    c.fillStyle = '#f3ecd8'; c.fillRect(-tw / 2, ty - 42, tw, 74); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(-tw / 2, ty + 28, tw, 4);
    c.fillStyle = '#1b1915'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, -tw / 2 + 25, ty); });
  c.restore();
  // grease pencil strikes the friend's line
  if (t > T.cross) { const yy = y - 40 * s; pencil(c, lineP(GW / 2 - 340, yy + 34, GW / 2 + 340, yy - 34, 28), seg(t, T.cross, T.cross + .25), 12); }
}
function sceneTicket(c, t) {
  desk(c);
  const u = back(seg(t, T.ticket, T.ticket + .4), 1.4), x = GW / 2, y = GH * .46;
  c.save(); c.translate(lerp(-700, x, u), y); c.rotate(.05); c.scale(1.12, 1.12);
  const w = 820, h = 420; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.fillStyle = '#d9d2bf'; c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.fill(); c.shadowColor = 'transparent';
  c.fillStyle = '#121110'; for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(-w / 2, -h / 2 + 24 + k * 47, 13, 0, TAU); c.arc(w / 2, -h / 2 + 24 + k * 47, 13, 0, TAU); c.fill(); }
  c.strokeStyle = '#1b1915'; c.lineWidth = 3; c.strokeRect(-w / 2 + 36, -h / 2 + 26, w - 72, h - 52); c.setLineDash([10, 10]); c.beginPath(); c.moveTo(w / 2 - 210, -h / 2 + 26); c.lineTo(w / 2 - 210, h / 2 - 26); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#1b1915'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '600 30px Oswald'; c.letterSpacing = '8px'; c.fillText('ADMIT ONE', -105, -125); c.letterSpacing = '0px';
  c.font = '700 64px "Old Standard TT"'; c.fillText('PLAYER No. 1', -105, -40);
  c.font = '84px Limelight'; c.fillText('SAMI', -105, 70);
  c.save(); c.translate(w / 2 - 105, 0); c.rotate(-Math.PI / 2); c.font = '600 30px Oswald'; c.letterSpacing = '6px'; c.fillText('No. 0001', 0, 0); c.restore();
  c.restore();
  // stamp lands
  const sk = seg(t, T.stamp, T.stamp + .12);
  if (sk > 0) { c.save(); c.translate(GW / 2 + 120, GH * .46 + 170); c.rotate(-.2); const sc = lerp(1.8, 1, sk); c.scale(sc, sc); c.globalAlpha = clamp(sk * 2) * .85;
    c.strokeStyle = '#2a201b'; c.lineWidth = 7; c.strokeRect(-210, -52, 420, 104); c.fillStyle = '#2a201b'; c.font = '700 54px Oswald'; c.letterSpacing = '6px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FIRST PLAYER', 0, 4); c.restore(); }
}
const BUG = (() => {
  const w = 900, h = 1180, c = mk(w, h), g = c.getContext('2d');
  g.fillStyle = '#e9e3d3'; g.fillRect(0, 0, w, h); for (let k = 0; k < 8000; k++) { g.fillStyle = `rgba(60,50,35,${hash(k * 7.1) * .05})`; g.fillRect(hash(k * 1.9) * w, hash(k * 4.3) * h, 2, 2); }
  g.fillStyle = '#1b1915'; g.textAlign = 'left'; g.font = '700 64px "Old Standard TT"'; g.fillText('BUG REPORT No. 1', 70, 140); g.fillRect(70, 170, w - 140, 3);
  g.font = '700 38px "Courier Prime"';
  const rows = [['FILED BY:', 'AMIR'], ['WHERE:', 'NOT IN THE CODE'], ['', ''], ['PROBLEM:', ''], ['', 'THE GAME IS'], ['', 'NOT FUN YET.'], ['', ''], ['STATUS:', 'STILL WORKING']];
  rows.forEach(([a, b], i) => { g.fillText(a, 70, 280 + i * 92); g.fillText(b, 330, 280 + i * 92); });
  return c;
})();
function sceneBug(c, t) {
  desk(c, 1);
  const u = eo(seg(t, T.bug, T.bug + .5)), push = ss(seg(t, T.bug + .6, T.ul1));
  const s = lerp(.92, 1.0, u) * lerp(1, 1.22, push), fy = lerp(.5, .62, push);
  c.save(); c.translate(GW / 2, GH / 2 + (1 - u) * 300); c.rotate(lerp(.08, 0, u)); c.scale(s, s); c.globalAlpha = clamp(u * 2);
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40; c.shadowOffsetY = 14; c.drawImage(BUG, -BUG.width / 2, -fy * BUG.height); c.restore();
  const toG = (x, y) => [GW / 2 + (x - BUG.width / 2) * s, GH / 2 + (1 - u) * 300 + (y - fy * BUG.height) * s];
  // soft-lead underlines under the two lines of the problem
  const dark = (pts, k) => { if (k <= 0) return; const n = Math.max(2, Math.floor(pts.length * k)); c.save(); c.strokeStyle = 'rgba(40,36,30,.85)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); pts.slice(0, n).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); };
  const [a0, a1] = [toG(330, 280 + 4 * 92 + 16), toG(640, 280 + 4 * 92 + 16)], [b0, b1] = [toG(330, 280 + 5 * 92 + 16), toG(660, 280 + 5 * 92 + 16)];
  dark(lineP(a0[0], a0[1], a1[0], a1[1]), seg(t, T.ul1, T.ul1 + .3)); dark(lineP(b0[0], b0[1], b1[0], b1[1]), seg(t, T.ul2, T.ul2 + .3));
  if (t > T.ul2 + .5) { const [rx, ry] = toG(320, 280 + 1 * 92 - 12); pencil(c, ring(rx + 150, ry, 220, 50, 0), seg(t, T.ul2 + .5, T.ul2 + .8), 8); }
}
function filmLook(f) {
  P.save(); P.globalCompositeOperation = 'multiply'; P.fillStyle = '#efe7d6'; P.fillRect(0, 0, GW, GH);
  P.globalCompositeOperation = 'screen'; P.fillStyle = '#17140f'; P.fillRect(0, 0, GW, GH); P.globalCompositeOperation = 'source-over';
  const g = P.createRadialGradient(GW / 2, GH / 2, GH * .42, GW / 2, GH / 2, GH * .95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); P.fillStyle = g; P.fillRect(0, 0, GW, GH);
  for (let k = 0; k < 3; k++) { const id = Math.floor((f + k * 5) / 9) * 7 + k; if (hash(id * 1.3) > .55) continue; const x = hash(id * 2.1) * GW; P.fillStyle = hash(id) > .5 ? 'rgba(255,250,240,.22)' : 'rgba(0,0,0,.28)'; const y0 = hash(id * 5.1) * GH * .4; P.fillRect(x, y0, 1 + hash(id * 8.2) * 1.6, GH - hash(id * 6.3) * GH * .3 - y0); }
  const n = Math.floor(hash(f * .91) * 5); for (let k = 0; k < n; k++) { const s = f * 13 + k * 3.1; P.fillStyle = hash(s + 3) > .35 ? 'rgba(10,8,6,.55)' : 'rgba(255,252,245,.45)'; P.beginPath(); P.arc(hash(s) * GW, hash(s + 1) * GH, 1 + hash(s + 2) * 4, 0, TAU); P.fill(); }
  const fl = 1 + (hash(f * 1.7) - .5) * .07; P.fillStyle = fl < 1 ? `rgba(0,0,0,${1 - fl})` : `rgba(255,250,240,${fl - 1})`; P.fillRect(0, 0, GW, GH);
  P.restore();
}
function subtitle(t) {
  const s = SUBS.find(([a, b]) => t >= a && t < b), band = clamp(seg(t, SUBS[0][0] - .25, SUBS[0][0]));
  if (band > 0) { const g = X.createLinearGradient(0, GY + GH - 200, 0, GY + GH); g.addColorStop(0, 'rgba(10,9,8,0)'); g.addColorStop(.3, `rgba(10,9,8,${.94 * band})`); g.addColorStop(1, `rgba(10,9,8,${.96 * band})`); X.fillStyle = g; X.fillRect(GX, GY + GH - 200, GW, 200); }
  if (!s) return; const k = Math.min(seg(t, s[0], s[0] + .12), 1 - seg(t, s[1] - .1, s[1]));
  X.save(); X.globalAlpha = k; X.font = '700 50px Cairo'; X.direction = 'rtl'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = 9; X.strokeStyle = '#000'; X.strokeText(s[2], W / 2, GY + GH - 82); X.fillStyle = '#f3eee4'; X.fillText(s[2], W / 2, GY + GH - 82); X.restore();
}
const CARDS = [[4.0, 6.2, 'EGYPT · 2026', 'مصر · ٢٠٢٦'], [11.1, 13.6, 'THE DOUBTER', 'اللي ماصدقش'], [16.1, 18.6, 'PLAYER No. 1', 'أول لاعب'], [20.7, 23.0, 'THE HARDEST BUG', 'أصعب باج']];
function placeCard(t) {
  const cd = CARDS.find(([a, b]) => t >= a && t < b + .2); if (!cd) return;
  const u = seg(t, cd[0], cd[0] + .22), o = 1 - seg(t, cd[1], cd[1] + .15); if (u <= 0 || o <= 0) return;
  const x = GX + 40, y = GY + 40, w = 440, h = 120; X.save(); X.globalAlpha = o; X.beginPath(); X.rect(x, y, w * eo(u), h); X.clip();
  X.fillStyle = 'rgba(12,11,10,.85)'; X.fillRect(x, y, w, h); X.strokeStyle = '#f3eee4'; X.lineWidth = 2; X.strokeRect(x + 8, y + 8, w - 16, h - 16);
  X.fillStyle = '#f3eee4'; X.font = '600 30px Oswald'; X.letterSpacing = '5px'; X.textAlign = 'left'; X.fillText(cd[2], x + 28, y + 50); X.letterSpacing = '0px';
  X.font = '700 34px Cairo'; X.direction = 'rtl'; X.textAlign = 'right'; X.fillStyle = '#d6cfc0'; X.fillText(cd[3], x + w - 28, y + 94); X.restore();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// scenes + the newsreel's own transitions (each used once)
function sceneAt(c, t) {
  if (t < T.paperFly) return sceneIdent(c, t);
  if (t < T.tele) return scenePaper(c, t);
  if (t < T.ticket) return sceneTele(c, t);
  if (t < T.bug) return sceneTicket(c, t);
  if (t < T.end) { sceneBug(c, t); if (t >= T.stop) { c.fillStyle = '#000'; c.fillRect(0, 0, GW, GH); } return; }
  return sceneIdent(c, t, true);
}
const TMP = mk(GW, GH), T2 = TMP.getContext('2d');
function trans(t) {
  // iris close on the king → telegram; diagonal wipe → ticket; clock wipe → bug report; iris open on the end card
  const iris = (k, cx, cy) => { P.save(); P.globalCompositeOperation = 'destination-in'; P.beginPath(); P.arc(cx, cy, Math.hypot(GW, GH) * k + .1, 0, TAU); P.fill(); P.globalCompositeOperation = 'destination-over'; P.fillStyle = '#000'; P.fillRect(0, 0, GW, GH); P.restore(); };
  if (t >= T.tele - .35 && t < T.tele) iris(1 - seg(t, T.tele - .35, T.tele), GW * .42, GH * .52);
  if (t >= T.tele && t < T.tele + .3) iris(seg(t, T.tele, T.tele + .3), GW / 2, GH / 2);
  if (t >= T.ticket - .3 && t < T.ticket) { const k = seg(t, T.ticket - .3, T.ticket); T2.setTransform(1, 0, 0, 1, 0, 0); sceneTicket(T2, T.ticket);
    P.save(); P.beginPath(); const x = lerp(-GH, GW, k); P.moveTo(x, 0); P.lineTo(x + GH * .5, GH); P.lineTo(-GH, GH); P.lineTo(-GH, 0); P.closePath(); P.clip(); P.drawImage(TMP, 0, 0); P.restore();
    P.save(); P.strokeStyle = 'rgba(255,250,240,.9)'; P.lineWidth = 6; P.beginPath(); P.moveTo(x, 0); P.lineTo(x + GH * .5, GH); P.stroke(); P.restore(); }
  if (t >= T.bug - .35 && t < T.bug) { const k = seg(t, T.bug - .35, T.bug); T2.setTransform(1, 0, 0, 1, 0, 0); sceneBug(T2, T.bug + .3);
    P.save(); P.beginPath(); P.moveTo(GW / 2, GH / 2); P.arc(GW / 2, GH / 2, 2000, -Math.PI / 2, -Math.PI / 2 + TAU * k); P.closePath(); P.clip(); P.drawImage(TMP, 0, 0); P.restore(); }
  if (t >= T.end && t < T.end + .35) iris(seg(t, T.end, T.end + .35), GW / 2, GH * .4);
}
window.render = t => {
  const f = Math.floor(t * FPS + 1e-6);
  P.setTransform(1, 0, 0, 1, 0, 0); P.globalAlpha = 1; P.globalCompositeOperation = 'source-over';
  sceneAt(P, t); trans(t);
  filmLook(f);
  X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  const wx = (hash(Math.floor(t * 6)) - .5) * 3.2, wy = (hash(Math.floor(t * 6) + 9) - .5) * 4.4;
  X.save(); rrect(X, GX, GY, GW, GH, 26); X.clip(); X.drawImage(PIC, GX + wx, GY + wy); X.restore();
  if (t < T.stop || t >= T.end) { placeCard(t); subtitle(t); }
};
// sound cue sheet, read by mix.py
window.EV = [
  { t: .15, s: 'arc' }, { t: .95, s: 'thump', v: .7 }, { t: T.paperFly, s: 'whoosh', d: .9 }, { t: T.slam, s: 'slam' }, { t: T.push, s: 'thump', v: .5 },
  { t: T.ring, s: 'squeak', d: .3 }, { t: T.ring + .5, s: 'squeak', d: .29 }, { t: T.tele - .35, s: 'iris' },
  ...[...Array(19).keys()].map(i => ({ t: T.teleType + i * 1.6 / 19, s: 'key' })), { t: T.cross, s: 'squeak', d: .25 },
  { t: T.ticket - .3, s: 'wipe' }, { t: T.ticket + .25, s: 'slap' }, { t: T.stamp, s: 'stamp' }, { t: T.bug - .35, s: 'wipe' }, { t: T.bug + .3, s: 'slap' },
  { t: T.ul1, s: 'lead', d: .3 }, { t: T.ul2, s: 'lead', d: .3 }, { t: T.ul2 + .5, s: 'squeak', d: .3 }, { t: T.stop, s: 'cut' }, { t: T.end, s: 'arc' }, { t: T.end + .95, s: 'thump', v: .8 }];
window.DUR = T.DUR; window.READY = true;
