// FLIPNOVA — a fully drawn film (no gameplay footage). One device from the first frame to the last: GRAVITY FLIPS.
// Every scene is a room with a floor (cyan) and a ceiling (purple), every seam is a fast camera move, every hit is on
// the 100 BPM grid of js/timeline.mjs. Drawn with the game's own pixel font and skins (assets/game/*.js) on one
// canvas; every frame is a pure function of t (hash() instead of Math.random, analytic particles).
import { clamp, lerp, hash, noise1 } from '../engine.js';
import { W, H, S, CUE, b } from '../timeline.mjs';

const INK = '#05060d', CY = '#27d7ff', PU = '#b45cff', YE = '#ffd23f', RE = '#ff3355', TX = '#f2f4ff', OR = '#ff5a2a';
const WORLDS = [['NEON ROOFTOPS', '#27d7ff'], ['CLOCKWORK LAB', '#ffb347'], ['MIRROR VOID', '#8fb8ff'], ['CANDY CIRCUIT', '#ff7ac8'], ['GLITCH ARCADE', '#3dff9a'], ['VOLCANO CORE', '#ff5a2a'],
  ['DEEP OCEAN', '#3fd0ff'], ['SKY TEMPLE', '#ffd23f'], ['FROZEN PEAKS', '#bfe9ff'], ['SANDSTORM DUNES', '#ffb35c'], ['NEBULA DRIFT', '#b48cff'], ['JUNGLE RUINS', '#7dd66b']];
const seg = (t, a, z) => clamp((t - a) / (z - a));
const eo = (x) => 1 - Math.pow(1 - clamp(x), 3), ei = (x) => Math.pow(clamp(x), 3), expo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(x)));
const backOut = (x) => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const zlog = (p, a, z) => a * Math.pow(z / a, clamp(p));

export async function build(ctx) {
  const FF = window.FF;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', zIndex: '2' }); ctx.stage.appendChild(cv);
  const g = cv.getContext('2d');
  // skins that a player can get (not owner-only, not "soon", not secret codes)
  const AVAIL = FF.SKINS.filter((s) => !['owner', 'soon', 'code'].includes(s.unlock)).map((s) => s.id);
  const SHOW = ['neon', 'cat', 'robo', 'candy', 'ghost', 'slime', 'alien', 'ninja', 'panda', 'bee', 'pengu', 'pumpkin', 'astro', 'dino', 'frost', 'phoenix', 'gold', 'cloud', 'lava', 'pharaoh'].filter((id) => AVAIL.includes(id));
  // sprite cache: the game's 20x24 sprite per (skin, face)
  const cache = new Map();
  const sprite = (id, face) => { const k = id + '|' + (face || ''); if (!cache.has(k)) { const c = document.createElement('canvas'); c.width = 20; c.height = 24; FF.drawFlippo(c.getContext('2d'), 4, 6, { skin: id, face: face || 'focus', t: 0 }); cache.set(k, c); } return cache.get(k); };
  // draw a skin centred on its body (sprite px 10,12), s = px per sprite pixel, sy = vertical flip (-1 upside down)
  function guy(id, x, y, s, o = {}) { g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = o.a ?? 1; g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.sx ?? 1), (o.sy ?? 1)); g.drawImage(sprite(id, o.face), -10 * s, -12 * s, 20 * s, 24 * s); g.restore(); }
  // pixel text centred; sc = px per font pixel (glyph 5x7, advance 6)
  function px(str, x, y, sc, col, o = {}) {
    const w = FF.font.width(str, sc); g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = o.a ?? 1;
    if (o.rgb) { g.globalCompositeOperation = 'lighter'; FF.font.draw(g, str, Math.round(x - w / 2 - o.rgb), Math.round(y - 3.5 * sc), { scale: sc, color: '#ff2050' }); FF.font.draw(g, str, Math.round(x - w / 2 + o.rgb), Math.round(y - 3.5 * sc), { scale: sc, color: '#20c8ff' }); g.globalCompositeOperation = 'source-over'; }
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = sc * 4; }
    if (!o.flat) FF.font.draw(g, str, Math.round(x - w / 2 + sc * 0.8), Math.round(y - 3.5 * sc + sc), { scale: sc, color: 'rgba(0,0,0,0.55)' });
    FF.font.draw(g, str, Math.round(x - w / 2), Math.round(y - 3.5 * sc), o.nol ? { scale: sc, color: col } : { scale: sc, color: col, outline: INK }); g.restore(); return w;
  }
  // a word that slams on at t0: big → 1 (expo), RGB split on the way in
  function slam(str, t, t0, x, y, sc, col, o = {}) {
    if (t < t0) return; const k = seg(t, t0, t0 + 0.22), z = lerp(o.from || 1.9, 1, expo(k));
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(z, z); px(str, 0, 0, sc, col, { a: clamp(k * 5) * (o.a ?? 1), rgb: (1 - k) * 22, glow: o.glow }); g.restore();
  }
  // camera shake from kicks [[t0, amp]]: decaying smooth noise
  function shake(t, kicks) { let x = 0, y = 0, r = 0; for (const [t0, a] of kicks) { const d = t - t0; if (d < 0 || d > 0.6) continue; const e = a * Math.exp(-d * 9); x += noise1(d * 30, t0 * 7) * e; y += noise1(d * 30, t0 * 13 + 3) * e; r += noise1(d * 20, t0 * 3 + 9) * e * 0.0012; } return { x, y, r }; }
  function ring(t, t0, x, y, R, col, wd, dur = 0.45) { const k = seg(t, t0, t0 + dur); if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = wd * (1 - k) + 2; g.beginPath(); g.arc(x, y, R * eo(k) + 20, 0, Math.PI * 2); g.stroke(); g.restore(); }
  // analytic particle burst: drag k, gravity gy; squares of brand colours
  function burst(t, t0, x, y, n, cols, sp, seed, o = {}) {
    const d = t - t0; if (d < 0 || d > 1.2) return; g.save();
    for (let i = 0; i < n; i++) { const a = (o.dir ?? 0) + (hash(i, seed) - 0.5) * (o.cone ?? Math.PI * 2), v = sp * (0.35 + hash(i, seed + 1)), kd = 4, f = (1 - Math.exp(-kd * d)) / kd;
      const px_ = x + Math.cos(a) * v * f, py = y + Math.sin(a) * v * f + 0.5 * (o.gy ?? 1400) * d * d, life = 1 - d / (0.6 + hash(i, seed + 2) * 0.6); if (life <= 0) continue;
      const s = (8 + hash(i, seed + 3) * 18) * (0.4 + 0.6 * life); g.globalAlpha = clamp(life * 1.5); g.fillStyle = cols[i % cols.length]; g.fillRect(px_ - s / 2, py - s / 2, s, s); }
    g.restore();
  }
  function bg(t, c1, c2, sp = 120) {
    const gr = g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, H * 0.75); gr.addColorStop(0, c1); gr.addColorStop(1, c2 || INK); g.fillStyle = gr; g.fillRect(-300, -300, W + 600, H + 600);
    g.strokeStyle = 'rgba(140,150,255,0.07)'; g.lineWidth = 2; const o = (t * sp * 0.5) % 90; g.beginPath(); for (let x = -o - 270; x < W + 300; x += 90) { g.moveTo(x, -300); g.lineTo(x, H + 300); } for (let y = -270; y < H + 300; y += 90) { g.moveTo(-300, y); g.lineTo(W + 300, y); } g.stroke();
    for (let i = 0; i < 90; i++) { const l = 1 + (i % 3), x = ((hash(i, 5) * (W + 200) - t * sp * l * 0.6) % (W + 200) + W + 200) % (W + 200) - 100, y = hash(i, 9) * H; g.globalAlpha = 0.2 + 0.18 * l; g.fillStyle = [TX, YE, PU, CY][i % 4]; g.fillRect(Math.round(x), Math.round(y), l * 4, l * 4); } g.globalAlpha = 1;
  }
  function rays(cx, cy, rot, col, a, n = 16, len = 2400, wd = 120) { g.save(); g.translate(cx, cy); g.rotate(rot); g.fillStyle = col; g.globalAlpha = a; for (let i = 0; i < n; i++) { g.rotate((Math.PI * 2) / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(-wd, -len); g.lineTo(wd, -len); g.closePath(); g.fill(); } g.restore(); }
  function lines(fy, cy, a = 1) { g.save(); g.globalAlpha = a; g.shadowBlur = 30; g.shadowColor = CY; g.fillStyle = CY; g.fillRect(-300, fy, W + 600, 14); g.shadowColor = PU; g.fillStyle = PU; g.fillRect(-300, cy - 14, W + 600, 14); g.restore(); }
  function spikes(x, y, n, up, h = 110) { g.save(); g.fillStyle = RE; g.strokeStyle = '#ff9fb0'; g.lineWidth = 6; g.shadowColor = RE; g.shadowBlur = 24; for (let i = 0; i < n; i++) { const x0 = x + i * 90; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 45, y + (up ? -h : h)); g.lineTo(x0 + 90, y); g.closePath(); g.fill(); g.stroke(); } g.restore(); }
  // squash after a landing at t0 (area kept): returns [sx, sy]
  const squash = (t, t0) => { const d = t - t0; if (d < 0 || d > 0.5) return [1, 1]; const k = 0.3 * Math.exp(-d * 9) * Math.cos(d * 30); return [1 + k, 1 - k]; };

  // ---------------------------------------------------------------- scenes (lt = seconds into the scene)
  const FLH = 1560, CEH = 360;
  function hook(t, lt) {
    bg(t, '#2a1454', INK, 260); lines(FLH, CEH);
    const s = 18, half = 6 * s, tap = CUE.tap0, land = CUE.land0;
    // Flippo: already flying UP on frame 1, slams the ceiling on beat 1, a tap on beat 3 → falls, lands on beat 4
    let y, sy, sq = [1, 1];
    if (lt < CUE.w2) { y = lerp(1250, CEH + half, Math.pow(lt / CUE.w2, 1.6)); sy = Math.cos(Math.PI * clamp(lt / 0.35)); }
    else if (lt < tap) { y = CEH + half; sy = -1; sq = squash(lt, CUE.w2); }
    else if (lt < land) { const k = (lt - tap) / (land - tap); y = lerp(CEH + half, FLH - half, k * k); sy = Math.cos(Math.PI * (1 - clamp(k / 0.5))); }
    else { y = FLH - half; sy = 1; sq = squash(lt, land); }
    // speed streaks behind him while he flies
    if (lt < CUE.w2 || (lt > tap && lt < land)) { g.save(); g.globalAlpha = 0.5; g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const xx = 540 - 140 + i * 45, len = 120 + hash(i, 4) * 220, dir = lt < CUE.w2 ? 1 : -1; g.fillRect(xx, y + dir * (half + 30 + hash(i, 8) * 80), 8, len * dir); } g.restore(); }
    guy('flippo', 540, y + (sy > 0 ? half * (1 - sq[1]) : -half * (1 - sq[1])), s, { sx: sq[0], sy: sy * sq[1], face: lt > land ? 'joy' : 'focus' });
    // the three words, one per beat; they jump when he lands
    const jump = (i) => Math.sin(Math.PI * seg(lt, land + i * 0.05, land + 0.3 + i * 0.05)) * 60;
    slam('GRAVITY', t, CUE.w1 - 0.05, 540, 820 - jump(0), 22, TX);
    slam('IS', t, CUE.w2, 540, 1010 - jump(1), 22, TX);
    slam('OPTIONAL.', t, CUE.w3, 540, 1190 - jump(2), 17, YE, { glow: 'rgba(255,210,63,0.6)' });
    // the tap: a finger ring at the bottom
    const tk = seg(lt, tap - 0.3, tap); if (lt < land + 0.2 && tk > 0) { g.save(); g.globalAlpha = tk; g.fillStyle = YE; g.beginPath(); g.arc(540, 1760, 46 + 8 * Math.sin(lt * 20), 0, 7); g.fill(); g.restore(); px('TAP', 540, 1850, 6, YE, { a: tk }); }
    ring(lt, tap, 540, 1760, 300, YE, 18);
    ring(lt, CUE.w2, 540, CEH + 20, 600, PU, 24); ring(lt, land, 540, FLH, 700, CY, 28);
    burst(lt, CUE.w2, 540, CEH + 10, 40, [PU, '#fff', YE], 900, 11, { dir: Math.PI / 2, cone: 2.2, gy: 800 });
    burst(lt, land, 540, FLH - 10, 50, [CY, '#fff', YE], 1000, 12, { dir: -Math.PI / 2, cone: 2.2 });
    return [[CUE.w1, 18], [CUE.w2, 40], [CUE.w3, 14], [tap, 10], [land, 46]];
  }
  const TFL = 1400, TCE = 560, V = 980, FLIPS = CUE.flips.map((f) => f - S.tap[0]);
  function tapScene(t, lt) {
    bg(t, '#0f2b4a', INK, 600); lines(TFL, TCE);
    const s = 12, half = 6 * s, X = 300;
    // side: 0 floor, 1 ceiling; toggles on each beat
    let side = 0; FLIPS.forEach((f, k) => { const p = seg(lt, f, f + 0.14); side = k % 2 === 0 ? lerp(side, 1, p * p) : lerp(side, 0, p * p); });
    // spikes arrive on the side he just left, just after each flip (world scrolls at V px/s)
    FLIPS.forEach((f, k) => { const wx = X - 60 + V * (f + 0.22) - V * lt, onFloor = k % 2 === 0; spikes(wx, onFloor ? TFL : TCE, 3, onFloor); });
    spikes(X - 60 + V * 3.4 - V * lt, TFL, 3, true);
    const y = lerp(TFL - half, TCE + half, side), bob = Math.abs(Math.sin(lt * 18)) * 14 * (1 - Math.abs(side - Math.round(side)) * 2), sy = Math.cos(Math.PI * side);
    for (let j = 1; j <= 3; j++) { g.save(); g.globalAlpha = 0.16 / j; guy('flippo', X - j * 70, y, s, { sy: Math.abs(sy) < 0.2 ? 0.2 : sy }); g.restore(); }
    guy('flippo', X, y - bob * (1 - 2 * side), s, { sy: Math.abs(sy) < 0.2 ? 0.2 * Math.sign(sy || 1) : sy, face: 'joy' });
    let n = 0; FLIPS.forEach((f, k) => { if (lt >= f) n = k + 1; ring(lt, f, X, y, 320, side > 0.5 ? PU : CY, 24); ring(lt, f, 540, 1700, 260, YE, 16); burst(lt, f, X, y, 26, [YE, '#fff', CY], 800, 30 + k); });
    slam('ONE TAP', t, S.tap[0] + 0.02, 540, 230, 20, TX);
    slam('ONE FLIP', t, S.tap[0] + FLIPS[0], 540, 400, 13, YE, { glow: 'rgba(255,210,63,0.5)' });
    if (n > 0) { const lf = FLIPS[n - 1], pk = 1 - seg(lt, lf, lf + 0.25); g.save(); g.translate(720, 980); g.scale(1 + 0.6 * pk * pk, 1 + 0.6 * pk * pk); g.rotate(-0.08); px('FLIP x' + n, 0, 0, 11, n === 4 ? YE : TX); g.restore(); }
    // the tap button
    g.save(); g.fillStyle = YE; g.globalAlpha = 0.9; g.beginPath(); g.arc(540, 1700, 50, 0, 7); g.fill(); g.restore(); px('TAP', 540, 1810, 6, YE);
    return FLIPS.map((f) => [S.tap[0] + f, 16]);
  }
  function tile(i, x, y, w, h, lt) {
    const [name, col] = WORLDS[i];
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#0a0b1e'); gr.addColorStop(1, col); g.fillStyle = gr; g.fillRect(x, y, w, h);
    // skyline silhouettes (seeded per world)
    g.fillStyle = 'rgba(5,6,13,0.55)'; for (let k = 0; k < 7; k++) { const bw = 30 + hash(k, i * 7) * 40, bh = 40 + hash(k, i * 7 + 1) * 120; g.fillRect(x + k * (w / 7), y + h - 40 - bh, bw, bh); }
    g.fillStyle = col; g.fillRect(x, y + h - 40, w, 6); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + 34, w, 4);
    guy('flippo', x + w * 0.3 + ((lt * 200 + i * 37) % (w * 0.5)), y + h - 40 - 30, 5, { face: 'joy' });
    px(String(i + 1).padStart(2, '0'), x + 34, y + 18, 3, '#fff', { flat: true });
    const sc = FF.font.width(name, 3) > w - 20 ? 2 : 3; px(name, x + w / 2, y + h * 0.42, sc, '#fff');
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4; g.strokeRect(x, y, w, h);
  }
  function worlds(t, lt) {
    bg(t, '#16143a', INK, 140);
    const tw = 300, th = 290, gap = 30, x0 = (W - (3 * tw + 2 * gap)) / 2, y0 = 470;
    let n = 0;
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(i / 3), c = i % 3, t0 = 0.05 + i * 0.055, k = seg(lt, t0, t0 + 0.22); if (k <= 0) continue; if (k > 0.5) n++;
      const wv = seg(lt, CUE.wave - S.worlds[0] + (r + c) * 0.05, CUE.wave - S.worlds[0] + (r + c) * 0.05 + 0.3), fl = Math.cos(Math.PI * 2 * wv);
      const x = x0 + c * (tw + gap), y = y0 + r * (th + gap);
      g.save(); g.translate(x + tw / 2, y + th / 2); g.scale(backOut(k) * 1, Math.abs(fl) < 0.06 ? 0.06 : fl); g.translate(-(x + tw / 2), -(y + th / 2)); tile(i, x, y, tw, th, lt); g.restore();
    }
    const n12 = CUE.n12 - S.worlds[0];
    if (lt < n12) px(n + ' WORLDS', 540, 280, 16, TX);
    else slam('12 WORLDS', t, CUE.n12, 540, 280, 16, YE, { from: 1.5, glow: 'rgba(255,210,63,0.6)' });
    burst(lt, n12, 540, 280, 70, [YE, '#fff', CY, PU], 1100, 41);
    return [[CUE.n12, 22], [CUE.wave, 8]];
  }
  // an original pixel boss (16 x 14): horns, glowing eyes, jagged jaw
  const BOSS = ['..##........##..', '..###......###..', '...##########...', '..############..', '.##############.', '.###....##....##', '.##.EE..##..EE.#', '.##.EE..##..EE.#', '.###....##....##', '.##############.', '.#.M.M.M.M.M.M#.', '.##############.', '..#.M.M.M.M.M..'.padEnd(16, '.'), '...##########...'];
  function boss(t, lt) {
    const hole = CUE.bossIn - S.boss[0];
    if (lt < hole) { g.fillStyle = '#030208'; g.fillRect(-300, -300, W + 600, H + 600); const str = 'AND THEN...', nc = Math.floor(clamp(lt / (hole * 0.7)) * str.length); px(str.slice(0, nc).padEnd(str.length, ' '), 540, 960, 12, TX); return []; }
    const d = lt - hole; bg(t, '#4a0812', '#05000a', 200); rays(540, 1100, lt * 0.4, OR, 0.13, 14);
    const pk = 46, bw = 16 * pk, bh = 14 * pk, rise = expo(seg(d, 0, 0.2)), roar = CUE.roar - S.boss[0], ro = Math.sin(Math.PI * seg(lt, roar, roar + 0.5));
    const bx = W / 2 - bw / 2, by = 760 + (1 - rise) * 1200 - ro * 20;
    g.save(); g.shadowColor = RE; g.shadowBlur = 80;
    for (let r = 0; r < BOSS.length; r++) for (let c = 0; c < 16; c++) { const ch = BOSS[r][c]; if (ch === '.') continue;
      const jaw = r >= 10 ? ro * 60 : 0; g.fillStyle = ch === 'E' ? (Math.sin(lt * 14) > 0 || ro > 0.2 ? YE : '#ffef9a') : ch === 'M' ? '#fff' : (r < 2 ? '#3a0410' : (r + c) % 2 ? '#8c1028' : '#a8142f'); g.fillRect(bx + c * pk, by + r * pk + jaw, pk + 1, pk + 1); }
    g.restore();
    // pupils follow Flippo
    g.fillStyle = RE; for (const ex of [4, 12]) g.fillRect(bx + (ex - 0.6) * pk, by + 6.6 * pk, pk * 0.9, pk * 0.9);
    for (let k = 0; k < 3; k++) ring(lt, roar + k * 0.12, 540, by + 11 * pk, 900, k % 2 ? OR : YE, 30, 0.6);
    // tiny Flippo in front: flips to the ceiling in fright on the roar
    const fy = lerp(1720, 1640, 0), fs = Math.cos(Math.PI * seg(lt, roar + 0.05, roar + 0.2)); lines(1780, 200, 0.9);
    guy('flippo', 220, fs > 0 ? 1780 - 66 : 200 + 66, 11, { sy: Math.abs(fs) < 0.2 ? 0.2 : fs, face: lt > roar ? 'joy' : 'focus' }); void fy;
    slam('2 BOSSES', t, CUE.bosses, 540, 330, 20, OR, { glow: 'rgba(255,90,42,0.7)' });
    burst(lt, hole, 540, 1300, 90, [OR, YE, RE, '#fff'], 1600, 51, { dir: -Math.PI / 2, cone: 2.6 });
    return [[CUE.bossIn, 70], [CUE.bosses, 20], [CUE.roar, 50]];
  }
  function skins(t, lt) {
    bg(t, '#2b1456', INK, 160); rays(540, 1000, lt * 0.5, YE, 0.1, 16, 2400, 90);
    const end = CUE.skinsN - S.skins[0] + 0.9, idx = lt < end ? Math.floor(lt / 0.15) % SHOW.length : -1, swap = lt < end ? lt % 0.15 : lt - end;
    // orbit of small skins
    for (let i = 0; i < 12; i++) { const a = lt * 0.9 + (i / 12) * Math.PI * 2, r = 420; guy(SHOW[(i * 3) % SHOW.length], 540 + Math.cos(a) * r, 1000 + Math.sin(a) * r * 0.55, 5, { face: 'joy', a: 0.85 }); }
    const pun = 1 + 0.25 * Math.exp(-swap * 25);
    g.save(); g.translate(540, 1000); g.scale(pun, pun); g.translate(-540, -1000); guy(idx < 0 ? 'flippo' : SHOW[idx], 540, 1000, 22, { face: 'joy' }); g.restore();
    if (idx >= 0) ring(lt, lt - swap, 540, 1000, 340, [CY, PU, YE][idx % 3], 14, 0.15);
    ring(lt, end, 540, 1000, 900, YE, 30, 0.6); burst(lt, end, 540, 1000, 80, [YE, CY, PU, RE, '#fff'], 1500, 61);
    const nk = CUE.skinsN - S.skins[0], n = Math.round(40 * eo(seg(lt, 0.1, nk)));
    if (lt < nk) px(n + ' SKINS', 540, 300, 17, TX); else slam('40+ SKINS', t, CUE.skinsN, 540, 300, 17, YE, { from: 1.5, glow: 'rgba(255,210,63,0.6)' });
    px('UNLOCK THEM ALL', 540, 1640, 8, CY, { a: seg(lt, nk + 0.2, nk + 0.4) });
    return [[CUE.skinsN, 16], [S.skins[0] + end, 24]];
  }
  function free(t, lt) {
    bg(t, '#3a2a05', INK, 200); rays(540, 700, lt * 0.6, YE, 0.12, 18);
    // coins rain
    for (let i = 0; i < 30; i++) { const x = hash(i, 71) * W, sp = 900 + hash(i, 72) * 900, y = ((lt * sp + hash(i, 73) * H) % (H + 200)) - 100, w = Math.abs(Math.cos(lt * 8 + i)) * 26 + 6; g.fillStyle = YE; g.globalAlpha = 0.85; g.fillRect(x - w / 2, y - 22, w, 44); } g.globalAlpha = 1;
    slam('FREE.', t, CUE.free, 540, 640, 34, YE, { rot: -0.07, glow: 'rgba(255,210,63,0.7)', from: 2.4 });
    burst(lt, 0, 540, 640, 90, [YE, '#fff', OR], 1500, 81);
    const na = CUE.noads - S.free[0], ak = backOut(seg(lt, na - 0.35, na - 0.1));
    if (ak > 0) { g.save(); g.translate(540, 1130); g.scale(ak, ak); g.fillStyle = '#1b1d33'; g.fillRect(-190, -120, 380, 240); g.strokeStyle = TX; g.lineWidth = 10; g.strokeRect(-190, -120, 380, 240); px('AD', 0, 0, 16, TX, { flat: true });
      const xk = seg(lt, na, na + 0.15), xk2 = seg(lt, na + 0.08, na + 0.23); g.strokeStyle = RE; g.lineWidth = 34; g.lineCap = 'round'; g.shadowColor = RE; g.shadowBlur = 30;
      g.beginPath(); g.moveTo(-230, -160); g.lineTo(-230 + 460 * xk, -160 + 320 * xk); g.stroke(); if (xk2 > 0) { g.beginPath(); g.moveTo(230, -160); g.lineTo(230 - 460 * xk2, -160 + 320 * xk2); g.stroke(); } g.restore(); }
    slam('NO ADS.', t, CUE.noads + 0.1, 540, 1480, 18, TX);
    return [[CUE.free, 40], [CUE.noads, 24]];
  }
  const LOGO = 'FLIPNOVA', LSC = 20;
  function lockup(t, lt) {
    const push = 1 + 0.04 * seg(lt, 1.5, 5.8); g.save(); g.translate(540, 960); g.scale(push, push); g.translate(-540, -960);
    bg(t, '#1d0d3d', INK, 90); const FY = 1520, CYY = 460; lines(FY, CYY);
    const L0 = CUE.logo - S.lockup[0], lw = FF.font.width(LOGO, LSC), x0 = 540 - lw / 2, ly = 880, glow = lt >= L0 + 0.4 ? 0.6 : 0;
    for (let i = 0; i < 8; i++) { const t0 = L0 + i * 0.05, k = seg(lt, t0 - 0.18, t0); if (k <= 0) continue; const up = i >= 4, sq = 1 - 0.3 * Math.exp(-(lt - t0) * 12) * (lt >= t0 ? 1 : 0);
      const yy = ly + (1 - ei(k)) * (up ? 900 : -900); g.save(); g.translate(x0 + i * 6 * LSC + 2.5 * LSC, yy); g.scale(1 / sq, sq); if (glow) { g.shadowColor = 'rgba(180,92,255,0.8)'; g.shadowBlur = 60; }
      FF.font.draw(g, LOGO[i], -2.5 * LSC, -3.5 * LSC, { scale: LSC, color: up ? YE : '#fff', outline: INK }); g.restore(); }
    const bk = eo(seg(lt, L0 + 0.5, L0 + 0.8)), bw = lw * 0.48 * bk; g.fillStyle = CY; g.fillRect(540 - bw, ly + 4.6 * LSC, bw, 14); g.fillStyle = PU; g.fillRect(540, ly + 4.6 * LSC, bw, 14);
    ring(lt, L0 + 0.35, 540, ly, 900, '#c9a2ff', 30, 0.6); burst(lt, L0 + 0.35, 540, ly, 120, [YE, CY, PU, RE, '#fff'], 1700, 91);
    // call to action
    const ck = CUE.cta - S.lockup[0], pk = backOut(seg(lt, ck, ck + 0.3));
    if (pk > 0) { g.save(); g.translate(540, 1150); g.scale(pk, pk); g.rotate(-0.04); const pw = FF.font.width('PLAY FREE', 10) + 110; g.fillStyle = YE; g.shadowColor = 'rgba(255,210,63,0.7)'; g.shadowBlur = 40; g.fillRect(-pw / 2, -70, pw, 140); g.shadowBlur = 0; px('PLAY FREE', 0, 0, 10, '#1a0b00', { flat: true, nol: true }); g.restore(); }
    px('WEB + ANDROID', 540, 1320, 7, CY, { a: seg(lt, ck + 0.3, ck + 0.5) });
    // the parade along the floor: Flippo leads; a hop wave on beat 39, a big jump on the last hit
    const hop = CUE.hop - S.lockup[0], fin = CUE.final - S.lockup[0];
    const X = (u) => lerp(-200, 960, eo(seg(u, 0, 1.6)));
    for (let i = 13; i >= 0; i--) { const lead = i === 0, sc = lead ? 10 : 6.5, u = lt - (lead ? 0 : 0.05 * i), x = X(u) - (lead ? 0 : 60 + i * 66); if (x < -150) continue;
      const run = seg(u, 0, 1.6) < 0.98 ? Math.abs(Math.sin(u * 16 + i)) * 14 : 0, hw = Math.sin(Math.PI * seg(lt, hop + i * 0.03, hop + 0.35 + i * 0.03)) * 70 + Math.sin(Math.PI * seg(lt, fin + i * 0.02, fin + 0.5 + i * 0.02)) * 160;
      guy(lead ? 'flippo' : SHOW[i % SHOW.length], x, FY - 6 * sc - run - hw, sc, { face: lt > L0 ? 'joy' : 'focus' }); }
    burst(lt, fin, 540, FY - 100, 120, [YE, CY, PU, RE, '#fff'], 1500, 95, { dir: -Math.PI / 2, cone: 2.4 });
    g.restore();
    return [[CUE.logo + 0.35, 40], [CUE.final, 20]];
  }

  const ORDER = [['hook', hook], ['tap', tapScene], ['worlds', worlds], ['boss', boss], ['skins', skins], ['free', free], ['lockup', lockup]];
  // seams: every scene leaves with an accelerating camera move and the next one arrives still moving
  const EXIT = { hook: 'zoom', tap: 'up', worlds: 'zoomTile', boss: 'zoom', skins: 'left', free: 'zoom' };
  const ENTER = { tap: 'zoomIn', worlds: 'fromBottom', boss: null, skins: 'zoomIn', free: 'fromRight', lockup: 'zoomIn' };
  return (t) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = INK; g.fillRect(0, 0, W, H);
    const i = Math.max(0, ORDER.findIndex(([k]) => t >= S[k][0] && t < S[k][1]) === -1 ? ORDER.length - 1 : ORDER.findIndex(([k]) => t >= S[k][0] && t < S[k][1]));
    const [name, fn] = ORDER[i], lt = t - S[name][0], len = S[name][1] - S[name][0];
    // camera: seam moves
    g.save(); const ex = seg(lt, len - 0.3, len), en = seg(lt, 0, 0.3);
    let cx = 540, cy = 960, z = 1, dx = 0, dy = 0;
    const e = EXIT[name];
    if (e === 'zoom') z *= zlog(ei(ex), 1, 7); if (e === 'zoomTile') { z *= zlog(ei(ex), 1, 9); cx = 540; cy = 470 + 290 + 30 + 145; }
    if (e === 'up') dy -= ei(ex) * 2100; if (e === 'left') dx -= ei(ex) * 1500;
    const n = ENTER[name];
    if (n === 'zoomIn') z *= zlog(eo(en), 0.35, 1); if (n === 'fromBottom') dy += (1 - eo(en)) * 2100; if (n === 'fromRight') dx += (1 - eo(en)) * 1500;
    // shake from the scene's own kicks (computed in a dry pass: the kicks are static per scene)
    g.translate(dx, dy); g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy);
    const sh = shake(t, kicksOf(name)); g.translate(sh.x, sh.y); g.rotate(sh.r);
    fn(t, lt); g.restore();
    // flashes on the big hits
    const fl = [[CUE.w2, 0.18], [CUE.land0, 0.25], [CUE.bossIn, 0.6], [CUE.free, 0.3], [CUE.logo + 0.35, 0.35], [CUE.final, 0.2], [S.tap[0], 0.2], [S.skins[0], 0.25]];
    let fa = 0; for (const [t0, a] of fl) { const d = t - t0; if (d >= 0 && d < 0.25) fa = Math.max(fa, a * (1 - d / 0.25)); }
    if (fa > 0) { g.fillStyle = t >= CUE.bossIn && t < CUE.bossIn + 0.3 ? '#ff6a3a' : '#fff'; g.globalAlpha = fa; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    // scanlines (subtle CRT, the game's pixel world)
    g.fillStyle = 'rgba(0,0,0,0.10)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
  };
  function kicksOf(name) {
    const K = { hook: [[CUE.w1, 18], [CUE.w2, 40], [CUE.w3, 14], [CUE.tap0, 10], [CUE.land0, 46]], tap: CUE.flips.map((f) => [f, 16]), worlds: [[CUE.n12, 22], [CUE.wave, 8]],
      boss: [[CUE.bossIn, 70], [CUE.bosses, 20], [CUE.roar, 50]], skins: [[CUE.skinsN, 16], [CUE.skinsN + 0.9, 24]], free: [[CUE.free, 40], [CUE.noads, 24]], lockup: [[CUE.logo + 0.35, 40], [CUE.final, 20]] };
    return K[name] || [];
  }
}
