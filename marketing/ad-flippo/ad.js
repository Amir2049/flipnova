// FLIPPO — 21 s vertical ad (1080×1920, 30 fps).
// Built the HyperFrames way: one paused timeline, every frame a pure function of its index,
// real game footage (the game's own renderer + its own bot), real logo, real fonts.
(function () {
  'use strict';
  const W = 1080, H = 1920, FPS = 30, DUR = 21;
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

  // ======================================================================= SHOTS
  const T = { hook: 0, rule: 2.6, worlds: 6.0, boss: 10.4, claim: 14.2, end: 17.2 };
  const shots = {};
  const lazy = (k, o) => shots[k] || (shots[k] = new Shot(o));
  const WORLD_SHOTS = [
    { id: 'clock', x: 3000, ar: 'مختبر التروس' }, { id: 'mirror', x: 6000, ar: 'فراغ المرايا' }, { id: 'candy', x: 9000, ar: 'دائرة الحلوى' },
    { id: 'glitch', x: 12000, ar: 'آركيد الخلل' }, { id: 'volcano', x: 15000, ar: 'قلب البركان' }, { id: 'ocean', x: 18000, ar: 'أعماق المحيط' },
    { id: 'sky', x: 21000, ar: 'معبد السماء' }, { id: 'ice', x: 24000, ar: 'القمم المتجمدة' }
  ];
  const CUT = 0.55;
  const CFG = window.AD_CFG || {};

  let shake = 0, flash = 0, flashCol = '#fff';
  const PANEL_Y = 1080;

  function frame(f) {
    const t = f / FPS;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
    // shake (seeded)
    let sx = 0, sy = 0; if (shake > 0) { sx = (hs(f * 3.1) - 0.5) * shake * 2; sy = (hs(f * 7.7) - 0.5) * shake * 2; shake *= 0.78; if (shake < 0.5) shake = 0; }
    g.save(); g.translate(sx, sy);

    if (t < T.rule) hookScene(f, t);
    else if (t < T.worlds) ruleScene(f, t);
    else if (t < T.boss) worldsScene(f, t);
    else if (t < T.claim) bossScene(f, t);
    else if (t < T.end) claimScene(f, t);
    else endScene(f, t);

    g.restore();
    if (flash > 0.02) { g.fillStyle = flashCol; g.globalAlpha = flash; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash *= 0.6; }
    finish(f);
  }

  // ---------- 1. HOOK (0 – 2.6): one tap… and the world turns over. Frame 0 already carries the line + the game.
  function hookScene(f, t) {
    const s = lazy('neon', { seed: 4242, startX: 0, pre: 1.2 });
    const src = s.frame();
    ground(BG0, BG1);
    // the whole world flips twice (whip-rotate with ghost blur), first at 0.9 s, back at 1.75 s
    const r1 = p2InOut(seg(t, 0.9, 1.3)), r2 = p2InOut(seg(t, 1.75, 2.15));
    const rot = Math.PI * (r1 - r2);
    const v1 = seg(t, 0.9, 1.3) > 0 && seg(t, 0.9, 1.3) < 1, v2 = seg(t, 1.75, 2.15) > 0 && seg(t, 1.75, 2.15) < 1;
    const ghost = v1 || v2 ? [rot - (v1 ? 0.22 : -0.22), rot - (v1 ? 0.11 : -0.11)] : null;
    const sc = 1 - 0.08 * Math.sin(Math.PI * (r1 > 0 && r1 < 1 ? r1 : r2 > 0 && r2 < 1 ? r2 : 0));
    if (f === Math.round(0.9 * FPS) || f === Math.round(1.75 * FPS)) { cue(f, 'flip', 1); shake = 10; }
    panel(src, { cy: PANEL_Y, rot, ghost, scale: sc, border: rot > Math.PI / 2 ? PURP : CYAN });
    // line 1 on screen from frame 0 (thumbnail = hook)
    const l1 = blurOut(W8('ضغطة واحدة…', TXT), t, 2.35);
    words(l1, W / 2, 330, 132);
    const l2 = blurOut(blurIn([{ w: 'والدنيا', c: TXT }, { w: 'تتقلب', c: YEL }], t, 0.95), t, 2.4);
    words(l2, W / 2, 480, 132);
  }

  // ---------- 2. THE RULE (2.6 – 6.0): the ground floods blue/purple on every real flip of the bot
  let floodFrom = 0, floodTo = 0, floodT = -9;
  function ruleScene(f, t) {
    const s = lazy('neon', {});
    const src = s.frame();
    const up = s.gm.p.grav < 0 ? 1 : 0;
    if (s.justFlipped) { floodFrom = floodTo; floodTo = up; floodT = t; cue(f, 'flip', 0.8); }
    const k = p2InOut(seg(t, floodT, floodT + 0.4));
    const m = lerp(floodFrom, floodTo, k); // 0 blue (floor) … 1 purple (ceiling)
    const top = mix('#04203a', '#1d0838', m), bot = mix('#0a4a7a', '#4a1a7a', m);
    ground(top, bot);
    const enter = expoOut(seg(t, T.rule, T.rule + 0.45));
    panel(src, { cy: PANEL_Y, border: m > 0.5 ? PURP : CYAN, scale: lerp(1.0, 1, enter) });
    const out = seg(t, 5.75, 5.95);
    words(blurOut(blurIn(W8('قاعدة واحدة بس:', MUT), t, T.rule + 0.05), t, 5.7).map((o) => Object.assign(o, {})), W / 2, 300, 60, { weight: 700 });
    const a1 = 1 - m * 0.65, a2 = 0.35 + m * 0.65;
    const l1 = blurOut(blurIn([{ w: 'الأزرق', c: CYAN, alpha: a1 }, { w: '=', c: TXT, alpha: a1 }, { w: 'أرض', c: TXT, alpha: a1 }], t, T.rule + 0.25), t, 5.72);
    const l2 = blurOut(blurIn([{ w: 'البنفسجي', c: PURP, alpha: a2 }, { w: '=', c: TXT, alpha: a2 }, { w: 'سقف', c: TXT, alpha: a2 }], t, T.rule + 0.5), t, 5.76);
    words(l1, W / 2, 410, 104);
    words(l2, W / 2, 530, 104);
    if (out > 0) { /* whip out handled by worlds scene entry */ }
  }

  // ---------- 3. WORLD AFTER WORLD (6.0 – 10.4): hard cuts every 0.55 s, channel split on each cut, the name rolls
  function worldsScene(f, t) {
    const lt = t - T.worlds;
    let i = 0; while (i < WORLD_SHOTS.length - 1 && f >= Math.round((T.worlds + (i + 1) * CUT) * FPS)) i++;
    const w = WORLD_SHOTS[i];
    const s = lazy('w' + i, { seed: 777 + i * 13, startX: w.x, pre: 1.3 });
    const src = s.frame();
    const cutF = Math.round((T.worlds + i * CUT) * FPS);
    if (f === cutF) { cue(f, i === 0 ? 'world' : 'line', i === 0 ? 1 : 0.7); }
    const sinceCut = f - cutF;
    ground('#07081a', '#1a0d33');
    // whip in on the first cut: arrives blurred from the right and sharpens
    const wk = i === 0 ? expoOut(seg(lt, 0, 0.3)) : 1;
    const punch = 1 + 0.06 * (1 - expoOut(seg(sinceCut, 0, 8))); // each cut lands slightly large and settles
    panel(src, { cy: PANEL_Y, dx: (1 - wk) * 900, filter: wk < 0.95 ? 'blur(' + ((1 - wk) * 18).toFixed(1) + 'px)' : null, split: sinceCut < 3 ? (3 - sinceCut) * 1.5 : 0, scale: punch, border: YEL });
    // header + rolling name (slot machine: old name leaves up with blur, new enters from below)
    words(blurIn(W8('عالم ورا عالم', TXT), t, T.worlds + 0.1), W / 2, 300, 72, { weight: 800 });
    const rk = expoOut(seg(sinceCut, 0, 5));
    if (i > 0 && rk < 1) words([{ w: WORLD_SHOTS[i - 1].ar, c: YEL, dy: -rk * 90, k: 1 - rk, blur: rk * 10 }], W / 2, 450, 112);
    words([{ w: w.ar, c: YEL, dy: (1 - rk) * 90, k: i === 0 ? seg(lt, 0.1, 0.25) : rk, blur: (1 - rk) * 10 }], W / 2, 450, 112);
    // pixel counter (the game's own font)
    const wd = FF.worldById ? FF.worldById(w.id) : null;
    pixelText('WORLD ' + String(wd && wd.idx ? wd.idx : i + 2).padStart(2, '0'), W / 2, 1665, 7, MUT);
    // dip cut into the boss: last 3 frames darken ~40%
    const dip = seg(t, T.boss - 0.1, T.boss); if (dip > 0) { g.fillStyle = 'rgba(0,0,0,' + (dip * 0.45) + ')'; g.fillRect(-20, -20, W + 40, H + 40); }
  }

  // ---------- 4. THE BOSS (10.4 – 14.2)
  function bossScene(f, t) {
    const lt = t - T.boss;
    const s = lazy('boss', { mode: 'boss', boss: 'tyrant', seed: 7, pre: CFG.bossPre || 32.3 });
    const src = s.frame();
    ground('#120206', '#3a0806');
    const slam = T.boss + 0.75;
    if (f === Math.round(slam * FPS)) { shake = 26; flash = 0.55; flashCol = '#ff5a2a'; cue(f, 'crash', 1); }
    if (f === Math.round(T.boss * FPS)) cue(f, 'glitch', 0.8);
    const zin = expoOut(seg(lt, 0, 0.5));
    panel(src, { cy: PANEL_Y + 40, crop: [48, 0, 272, FF.H], scale: lerp(1.12, 1, zin) + 0.03 * spring(seg(t, slam, slam + 0.6), 0.5, 18) * 0, border: '#ff5a2a', split: lt < 0.1 ? 3 : 0 });
    // a red wash on the ground behind
    const l0 = blurOut(blurIn(W8('وفي الآخر…', TXT), t, T.boss + 0.05), t, slam - 0.05, 0.13);
    words(l0, W / 2, 400, 100);
    // slam title: lands at full size from 1.6× with a long tail, then holds dead still
    const k = seg(t, slam, slam + 0.35);
    if (k > 0) {
      const sz = 112 * lerp(1.5, 1, expoOut(k));
      const out = seg(t, T.claim - 0.2, T.claim);
      words([{ w: 'الطاغية', c: '#ff5a2a', k: Math.min(1, k * 4) * (1 - out), blur: out * 10 }, { w: 'القرمزي', c: '#ff5a2a', k: Math.min(1, k * 4) * (1 - out), blur: out * 10 }], W / 2, 370, sz);
      g.save(); g.globalAlpha = seg(t, slam + 0.25, slam + 0.45) * (1 - out); g.font = '900 46px Cinzel'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb08a';
      g.fillText('THE CRIMSON TYRANT', W / 2, 500); g.restore();
    }
  }

  // ---------- 5. THE CLAIM (14.2 – 17.2): real facts only (index.html: "No ads, nothing to buy. Play free")
  function claimScene(f, t) {
    const s = lazy('sky', { seed: 31337, startX: 21000, pre: 3 });
    const src = s.frame();
    ground(BG0, BG1);
    const zin = expoOut(seg(t, T.claim, T.claim + 0.25));
    panel(src, { cy: PANEL_Y + 120, alpha: zin, filter: zin < 0.95 ? 'blur(' + ((1 - zin) * 8).toFixed(1) + 'px)' : null, border: CYAN, scale: 0.86 });
    // grey → ink, word by word
    const ink = (list, t0) => list.map((o, i) => Object.assign({}, o, { k: seg(t, t0 + i * 0.09, t0 + i * 0.09 + 0.12), c: o.c }));
    const L1 = ink([{ w: 'ببلاش.', c: YEL }], T.claim + 0.15);
    const L2 = ink(W8('من غير إعلانات.', TXT), T.claim + 0.7);
    const L3 = ink(W8('ومن غير ما تشتري حاجة.', TXT), T.claim + 1.35);
    [0.15, 0.7, 1.35].forEach((d, i) => { if (f === Math.round((T.claim + d) * FPS)) cue(f, 'coin', 0.8); });
    words(L1, W / 2, 300, 150);
    words(L2, W / 2, 440, 84, { weight: 800 });
    words(L3, W / 2, 540, 84, { weight: 800 });
    // iris close onto Flippo for the end card
    const ik = seg(t, T.end - 0.22, T.end);
    if (ik > 0) { const p = flippoPos(s, { cy: PANEL_Y + 120, scale: 0.86 }); irisTo(p.x, p.y, p3In(ik)); }
  }

  function flippoPos(s, o) {
    const crop = [PX - 40, 0, 188, FF.H], sc = (W / crop[2]) * (o.scale || 1);
    const gm = s.gm, camY = 0;
    return { x: W / 2 + ((PX + 5) - crop[0] - crop[2] / 2) * sc, y: o.cy + ((gm.p.y + 6) - crop[3] / 2) * sc };
  }
  let irisP = null;
  function irisTo(x, y, k) {
    irisP = { x, y };
    const R = Math.hypot(W, H);
    g.save(); g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.arc(x, y, R * (1 - k) + 1, 0, Math.PI * 2, true); g.fillStyle = '#0d0620'; g.fill('evenodd'); g.restore();
  }

  // ---------- 6. END CARD (17.2 – 21.0)
  function endScene(f, t) {
    const lt = t - T.end;
    ground('#0d0620', '#2a0f4a');
    // iris opens from Flippo's last spot
    const ok = expoOut(seg(lt, 0, 0.35));
    // Flippo: falls in with a playful spring, lands at centre
    const fy = lerp(-200, 690, spring(seg(lt, 0.05, 1.3), 0.5, 11));
    const sq = 1 + 0.12 * Math.sin(Math.PI * seg(lt, 0.35, 0.55));
    g.save(); g.translate(W / 2, fy); g.scale(1 / sq, sq);
    FF.drawFlippoBig(g, -10 * 14, -24 * 14, 14, {}); g.restore();
    if (f === Math.round((T.end + 0.35) * FPS)) cue(f, 'perfect', 0.9);
    // the real logo canvas from the game's home screen, wiped in left→right
    const logo = document.getElementById('logo');
    const lk = p4Out(seg(lt, 0.55, 1.0));
    if (lk > 0 && logo) {
      const sc = 7.4, lw = logo.width * sc, lh = logo.height * sc, lx = W / 2 - lw / 2, ly = 760;
      g.save(); g.beginPath(); g.rect(lx - 10, ly - 10, (lw + 20) * lk, lh + 20); g.clip(); g.imageSmoothingEnabled = false;
      g.filter = lk < 0.98 ? 'blur(' + ((1 - lk) * 6).toFixed(1) + 'px)' : 'none';
      g.drawImage(logo, lx, ly, lw, lh); g.restore();
    }
    if (f === Math.round((T.end + 0.55) * FPS)) cue(f, 'record', 0.8);
    // CTA pill
    const ck = expoOut(seg(lt, 1.15, 1.6));
    if (ck > 0) {
      const pw = 700, ph = 150, px = W / 2 - pw / 2, py = 1130 + (1 - ck) * 40;
      g.save(); g.globalAlpha = ck;
      g.fillStyle = '#000'; g.globalAlpha = ck * 0.55; rr(px, py + 12, pw, ph, 28); g.fill(); g.globalAlpha = ck;
      g.fillStyle = YEL; rr(px, py, pw, ph, 28); g.fill();
      g.restore();
      words([{ w: 'العب', c: '#1a0b00', k: ck, blur: 0 }, { w: 'دلوقتي', c: '#1a0b00', k: ck, blur: 0 }], W / 2, py + ph / 2 + 4, 80);
    }
    if (f === Math.round((T.end + 1.15) * FPS)) cue(f, 'uiGo', 0.9);
    words(blurIn(W8('على المتصفح والأندرويد', MUT), t, T.end + 1.5), W / 2, 1360, 50, { weight: 700 });
    if (ok < 1) { const p = irisP || { x: W / 2, y: H / 2 }; const R = Math.hypot(W, H); g.save(); g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.arc(p.x, p.y, R * ok + 1, 0, Math.PI * 2, true); g.fillStyle = '#0d0620'; g.fill('evenodd'); g.restore(); }
  }

  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function mix(a, b, k) { const A = FF.hexToRgb(a), B = FF.hexToRgb(b); const c = (i) => Math.round(lerp(A[i] !== undefined ? A[i] : [A.r, A.g, A.b][i], B[i] !== undefined ? B[i] : [B.r, B.g, B.b][i], k)); return 'rgb(' + c(0) + ',' + c(1) + ',' + c(2) + ')'; }
  const pc = document.createElement('canvas'); pc.width = 200; pc.height = 12;
  function pixelText(s, cx, cy, scale, color) {
    const x = pc.getContext('2d'); x.clearRect(0, 0, pc.width, pc.height); x.imageSmoothingEnabled = false;
    FF.font.draw(x, s, 100, 2, { align: 'center', color, outline: '#05060d' });
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(pc, cx - 100 * scale, cy - 6 * scale, 200 * scale, 12 * scale); g.restore();
  }

  window.AD = {
    W, H, FPS, DUR, frames: DUR * FPS, sfx: SFX,
    render(f) { frame(f); return C.toDataURL('image/jpeg', 0.93); },
    canvas: C
  };
})();
