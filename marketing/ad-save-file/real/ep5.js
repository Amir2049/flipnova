// FLIPPO — 21 s vertical ad (1080×1920, 30 fps).
// Built the HyperFrames way: one paused timeline, every frame a pure function of its index,
// real game footage (the game's own renderer + its own bot), real logo, real fonts.
(function () {
  'use strict';
  const W = 1080, H = 1920, FPS = 30, DUR = 12;
  const C = document.createElement('canvas'); C.width = W; C.height = H;
  const g = C.getContext('2d');

  // ---------- determinism: seeded Math.random for the game's particles
  let seed = 20261204;
  Math.random = function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hs = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- easing (by role, per the HyperFrames motion doctrine)
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const expoOut = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const p4Out = (x) => 1 - Math.pow(1 - x, 4);
  const p2InOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const p3In = (x) => x * x * x;
  const spring = (x, z = 0.55, w = 14) => (x <= 0 ? 0 : 1 - Math.exp(-z * w * x) * Math.cos(w * Math.sqrt(1 - z * z) * x));

  // ---------- palette (brand: visual-guidelines.md)
  const BG0 = '#05060d', BG1 = '#2a0f4a', CYAN = '#27d7ff', PURP = '#b45cff', YEL = '#ffd23f', RED = '#ff3355', TXT = '#f2f4ff', MUT = '#a7aed8';

  // ---------- SFX cue sheet (mixed by ffmpeg afterwards)
  const SFX = []; const cue = (f, name, vol) => SFX.push({ t: f / FPS, name, vol: vol || 1 });

  // ---------- text: per-word RTL layout so each word can animate on its own
  function words(list, cx, y, size, opts) {
    // list: [{w:'كلمة', c:color, k:0..1 progress, blur, alpha}] in reading order (right → left)
    opts = opts || {};
    g.save();
    g.font = (opts.weight || 900) + ' ' + size + 'px Cairo';
    g.textBaseline = 'middle'; g.direction = 'rtl'; g.textAlign = 'right';
    const gap = size * 0.28;
    const ws = list.map((o) => g.measureText(o.w).width);
    const total = ws.reduce((a, b) => a + b, 0) + gap * (list.length - 1);
    let x = cx + total / 2;
    list.forEach((o, i) => {
      const k = o.k === undefined ? 1 : o.k;
      if (k > 0) {
        g.save();
        g.globalAlpha = cl(k) * (o.alpha === undefined ? 1 : o.alpha);
        const b = o.blur !== undefined ? o.blur : (1 - cl(k)) * 8;
        if (b > 0.3) g.filter = 'blur(' + b.toFixed(1) + 'px)';
        g.fillStyle = o.c || TXT;
        g.fillText(o.w, x, y + (o.dy || 0));
        g.restore();
      }
      x -= ws[i] + gap;
    });
    g.restore();
    return total;
  }
  const W8 = (s, c) => s.split(' ').map((w) => ({ w, c }));
  // per-word blur-in: 0.13 s each, 0.067 s apart (motion.md "Titles")
  const blurIn = (list, t, t0, step = 0.067, d = 0.13) => list.map((o, i) => Object.assign({}, o, { k: seg(t, t0 + i * step, t0 + i * step + d) }));
  const blurOut = (list, t, t0, d = 0.18) => list.map((o, i) => Object.assign({}, o, { k: Math.min(o.k === undefined ? 1 : o.k, 1 - seg(t, t0 + i * 0.04, t0 + i * 0.04 + d)), blur: seg(t, t0 + i * 0.04, t0 + i * 0.04 + d) * 10 }));

  // ---------- game footage: the game's own renderer, driven by its own bot
  const gc = document.createElement('canvas'); gc.width = FF.W; gc.height = FF.H; const gx = gc.getContext('2d'); gx.imageSmoothingEnabled = false;
  const PX = FF.PLAYER_X || 64;
  function Shot(o) {
    const gm = new FF.Game({ mode: o.mode || 'demo', seed: o.seed, startX: o.startX || 0, boss: o.boss, settings: FF.save.settings, skin: 'flippo', trail: 'pixel', silent: true, callbacks: { onEnd() {}, onEvent() {} } });
    gm.worldBanner = 0;
    this.gm = gm; this.flips = 0; this.flipF = -99; this.f = 0;
    for (let i = 0; i < (o.pre || 0) * FPS; i++) this.step(true);
    if (gm.particles) gm.particles.length = 0;
    if (gm.popups && o.clearPopups) gm.popups.length = 0;
  }
  Shot.prototype.step = function (pre) {
    const gm = this.gm, gr = gm.p.grav;
    if (gm.boss && gm.boss.botShouldFlip()) gm.botAct();
    gm.update(1 / FPS);
    this.f++;
    if (gm.p.grav !== gr) { this.flips++; this.flipF = this.f; if (!pre) this.justFlipped = true; }
  };
  Shot.prototype.frame = function () { this.justFlipped = false; this.step(false); gx.clearRect(0, 0, gc.width, gc.height); this.gm.render(gx); return gc; };

  // channel split (the cut accent from the Dec-2 trailer), done at game resolution then scaled
  const sc = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = FF.W; c.height = FF.H; return c; });
  const scOut = document.createElement('canvas'); scOut.width = FF.W; scOut.height = FF.H;
  function split(src, dx) {
    const cols = ['#ff0000', '#00ff00', '#0000ff'], off = [dx, 0, -dx];
    sc.forEach((c, i) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = cols[i]; x.fillRect(0, 0, c.width, c.height); });
    const o = scOut.getContext('2d'); o.globalCompositeOperation = 'source-over'; o.fillStyle = '#000'; o.fillRect(0, 0, scOut.width, scOut.height);
    o.globalCompositeOperation = 'lighter'; sc.forEach((c, i) => o.drawImage(c, off[i], 0)); o.globalCompositeOperation = 'source-over';
    return scOut;
  }

  // panel: a crop of the game, drawn pixel-crisp, with optional rotation (+ ghost blur), split, border
  function panel(src, o) {
    const crop = o.crop || [PX - 40, 0, 188, FF.H];
    const sw = crop[2], sh = crop[3], s = W / sw, dw = W, dh = sh * s;
    const cy = o.cy;
    let img = src; if (o.split) img = split(src, o.split);
    const draw = (rot, a) => {
      g.save(); g.globalAlpha = a; g.translate(W / 2 + (o.dx || 0), cy + (o.dy || 0)); g.rotate(rot); g.scale(o.scale || 1, o.scale || 1);
      g.imageSmoothingEnabled = false;
      if (o.filter) g.filter = o.filter;
      g.drawImage(img, crop[0], crop[1], sw, sh, -dw / 2, -dh / 2, dw, dh);
      g.filter = 'none';
      if (o.border) { g.fillStyle = o.border; g.fillRect(-dw / 2, -dh / 2 - 8, dw, 8); g.fillRect(-dw / 2, dh / 2, dw, 8); }
      g.restore();
    };
    if (o.ghost) o.ghost.forEach((r) => draw(r, 0.22));
    draw(o.rot || 0, o.alpha === undefined ? 1 : o.alpha);
    return { top: cy - dh / 2, bot: cy + dh / 2, h: dh };
  }

  function ground(top, bot, k) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }

  // grain + vignette (finishing)
  const grains = [0, 1, 2, 3].map((n) => { const c = document.createElement('canvas'); c.width = 270; c.height = 480; const x = c.getContext('2d'); const d = x.createImageData(270, 480); for (let i = 0; i < d.data.length; i += 4) { const v = Math.floor(hs(i * 0.37 + n * 991) * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 18; } x.putImageData(d, 0, 0); return c; });
  function finish(f) {
    g.save(); g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'overlay'; g.drawImage(grains[f % 4], 0, 0, W, H); g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function mix(a, b, k) { const A = FF.hexToRgb(a), B = FF.hexToRgb(b); const c = (i) => Math.round(lerp(A[i] !== undefined ? A[i] : [A.r, A.g, A.b][i], B[i] !== undefined ? B[i] : [B.r, B.g, B.b][i], k)); return 'rgb(' + c(0) + ',' + c(1) + ',' + c(2) + ')'; }
  const pc = document.createElement('canvas'); pc.width = 200; pc.height = 12;
  function pixelText(s, cx, cy, scale, color) {
    const x = pc.getContext('2d'); x.clearRect(0, 0, pc.width, pc.height); x.imageSmoothingEnabled = false;
    FF.font.draw(x, s, 100, 2, { align: 'center', color, outline: '#05060d' });
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(pc, cx - 100 * scale, cy - 6 * scale, 200 * scale, 12 * scale); g.restore();
  }

  // ===================================================== EPISODE 5 — SAVE FILE 66 (style frames)
  const shots = {}; const lazy = (k, o) => shots[k] || (shots[k] = new Shot(o));
  const CFG = window.AD_CFG || {};
  const GOLD = '#ffd23f';
  // save-slot chip in the game's own pixel font
  function chip(label, y, col) {
    const w = 560, h = 116, x = W / 2 - w / 2;
    g.fillStyle = 'rgba(5,6,13,0.85)'; rr(x, y, w, h, 18); g.fill();
    g.lineWidth = 6; g.strokeStyle = col; rr(x, y, w, h, 18); g.stroke();
    pixelText(label, W / 2, y + h / 2 + 2, 7, col);
  }
  // build timeline: dots for every chapter, the current one lit
  const LV = [37, 55, 56, 60, 66];
  function timeline(cur, y) {
    const x0 = 170, x1 = W - 170;
    g.fillStyle = 'rgba(167,174,216,0.35)'; g.fillRect(x0, y - 3, x1 - x0, 6);
    LV.forEach((v, i) => {
      const x = lerp(x0, x1, i / (LV.length - 1)), on = v <= cur, me = v === cur;
      g.fillStyle = me ? GOLD : on ? CYAN : '#2a2f55'; g.fillRect(x - (me ? 18 : 12), y - (me ? 18 : 12), me ? 36 : 24, me ? 36 : 24);
      pixelText(String(v), x, y + 52, 4, me ? GOLD : MUT);
    });
  }
  function scene(f, t, o) {
    const s = lazy(o.key, o.shot);
    const src = s.frame();
    ground(o.bg[0], o.bg[1]);
    panel(src, Object.assign({ cy: 1060, border: o.col }, o.panel || {}));
    chip(o.chip, 150, o.col);
    words(W8(o.l1, TXT), W / 2, 370, 92);
    words(o.l2, W / 2, 490, 104);
    timeline(o.lv, 1700);
  }
  function frame(f) {
    const t = f / FPS;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
    if (t < 4) scene(f, t, { key: 'a', shot: { seed: 4242, startX: 0, pre: 1.2 }, bg: [BG0, BG1], col: GOLD, chip: 'SAVE FILE 66', l1: 'اللعبة دي…', l2: [{ w: 'اتعملت', c: TXT }, { w: '66', c: GOLD }, { w: 'مرة', c: TXT }], lv: 66 });
    else if (t < 8) scene(f, t, { key: 'b', shot: { seed: 909, startX: 12000, pre: 2 }, bg: ['#04203a', '#0a4a7a'], col: CYAN, chip: 'BUILD 56', l1: 'السرعة كانت بتزيد', l2: [{ w: 'لحد', c: TXT }, { w: 'ما', c: TXT }, { w: 'بقت', c: TXT }, { w: 'ظلم', c: RED }], lv: 56 });
    else scene(f, t, { key: 'c', shot: { mode: 'boss', boss: 'tyrant', seed: 7, pre: CFG.bossPre || 32.3 }, bg: ['#120206', '#3a0806'], col: '#ff5a2a', panel: { crop: [48, 0, 272, FF.H] }, chip: 'BUILD 37', l1: 'الزعيم اتكتب من جديد', l2: [{ w: 'المتعة', c: '#ff5a2a' }, { w: 'قبل', c: TXT }, { w: 'الصعوبة', c: '#ff5a2a' }], lv: 37 });
    finish(f);
  }
  window.AD = { W, H, FPS, DUR, frames: DUR * FPS, sfx: SFX, render(f) { frame(f); return C.toDataURL('image/jpeg', 0.93); }, canvas: C };
})();
