// FLIPPO — "legendary" cut, 30.6 s 16:9. Beat grid 100 BPM @ 30 fps = 18 frames a beat (beat-sync-editing).
// Shot roles (code-game-trailer): hook → title → mechanic → scope → worlds → escalation → hero → boss rush → claim → end.
// 3D: HyperFrames registry blocks captured by their own timelines (gallery-tunnel, wireframe-portal-title,
// carousel-orbit-2, cuboid-carousel, extruded-logo). Seams: zoom-through / inverse zoom / rack-focus blur-cut
// (motion-cut-the-curve), one current left→right (motion-doctrine), stillness before the climax (the break).
// Effects: particle bursts (webgl-particle-system), glass shatter transition and count-up (mg-motion-effects),
// speed ramp + freeze-frame hit (beat-freeze-cut), RGB split, grain + vignette grade (motion-color).
(function () {
  'use strict';
  const W = 1920, H = 1080, FPS = 30, B = 18;
  const C = document.createElement('canvas'); C.width = W; C.height = H; const g = C.getContext('2d');
  let seed = 991; Math.random = function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hs = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
  const expoOut = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)), p2io = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), p3in = (x) => x * x * x, p4in = (x) => x * x * x * x, p4out = (x) => 1 - Math.pow(1 - x, 4);
  const p3out = (x) => 1 - Math.pow(1 - x, 3), backOut = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const CY = '#27d7ff', PU = '#b45cff', YE = '#ffd23f', RE = '#ff3355', TX = '#f2f4ff', MU = '#a7aed8', OR = '#ff5a2a';
  const S = {}; let b0 = 0;
  [['hook', 5], ['portal', 4], ['mech', 5], ['orbit', 5], ['worlds', 5], ['esc', 4], ['hero', 5], ['rush', 4], ['claim', 4], ['end', 8]].forEach(([k, n]) => { S[k] = { a: b0 * B, b: (b0 + n) * B }; b0 += n; });
  const N = b0 * B;
  const CUES = []; const cue = (f, name, vol) => CUES.push({ t: f / FPS, f, name, vol: vol || 1 });

  // ---------- game footage (the game's own renderer + bot)
  const gc = document.createElement('canvas'); gc.width = FF.W; gc.height = FF.H; const gx = gc.getContext('2d');
  function Shot(o) {
    this.gm = new FF.Game({ mode: o.mode || 'demo', seed: o.seed, startX: o.startX || 0, boss: o.boss, settings: FF.save.settings, skin: 'flippo', trail: 'pixel', silent: true, callbacks: { onEnd() {}, onEvent() {} } });
    this.gm.worldBanner = 0; if (o.world) { this.gm.L.opts.world = o.world; this.gm.world = FF.worldById(o.world); }
    for (let i = 0; i < (o.pre || 0) * FPS; i++) this.step(); this.fl = false;
  }
  Shot.prototype.step = function () { const gm = this.gm, gr = gm.p.grav; if (gm.boss && gm.boss.botShouldFlip()) gm.botAct(); gm.update(1 / FPS); this.fl = gm.p.grav !== gr; };
  Shot.prototype.frame = function (slow) { this.acc = (this.acc || 0) + (slow === undefined ? 1 : slow); let fl = false; while (this.acc >= 1) { this.acc -= 1; this.step(); fl = fl || this.fl; } this.flipped = fl; gx.clearRect(0, 0, gc.width, gc.height); this.gm.render(gx); return gc; };
  const shots = {}; const shot = (k, o) => shots[k] || (shots[k] = new Shot(o));
  const sc = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: FF.W, height: FF.H })), so = Object.assign(document.createElement('canvas'), { width: FF.W, height: FF.H });
  function split(src, dx) { const cols = ['#f00', '#0f0', '#00f'], off = [dx, 0, -dx]; sc.forEach((c, i) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = cols[i]; x.fillRect(0, 0, c.width, c.height); }); const o = so.getContext('2d'); o.globalCompositeOperation = 'source-over'; o.fillStyle = '#000'; o.fillRect(0, 0, so.width, so.height); o.globalCompositeOperation = 'lighter'; sc.forEach((c, i) => o.drawImage(c, off[i], 0)); o.globalCompositeOperation = 'source-over'; return so; }
  // draw a source full-frame; crop = fraction of the source to show (for the 2x orbit capture)
  function full(img, o) {
    o = o || {}; g.save(); g.imageSmoothingEnabled = !o.pixel; g.translate(W / 2 + (o.dx || 0), H / 2 + (o.dy || 0)); g.rotate(o.rot || 0); g.scale(o.s || 1, o.s || 1);
    if (o.filter) g.filter = o.filter; g.globalAlpha = o.a === undefined ? 1 : o.a;
    if (o.crop) { const sw = img.width * o.crop, sh = img.height * o.crop; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -W / 2, -H / 2, W, H); } else g.drawImage(img, -W / 2, -H / 2, W, H);
    g.restore();
  }
  // ---------- kinetic type: per-line mask reveal in Cairo, RTL
  function line(txt, cx, cy, size, color, k, o) {
    o = o || {}; if (k <= 0 && !o.out) return 0;
    g.save(); g.font = (o.w || 900) + ' ' + size + 'px Cairo'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(txt).width, hh = size * 0.78;
    g.beginPath(); g.rect(cx - tw / 2 - 40, cy - hh, tw + 80, hh * 2.05); g.clip();
    const y = cy + (1 - expoOut(k)) * hh * 2.1 - (o.out ? p3in(o.out) * hh * 2.1 : 0);
    if (o.shadow) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(txt, cx + 6, y + 8); }
    if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = '#05060d'; g.lineJoin = 'round'; g.strokeText(txt, cx, y); }
    g.fillStyle = color; g.fillText(txt, cx, y); g.restore(); return tw;
  }
  // word slam: scale from big to 1 with a hard landing (ad-social-vertical "word slams on the beat")
  function slam(txt, cx, cy, size, color, k, o) {
    o = o || {}; if (k <= 0) return; const z = lerp(o.from || 1.7, 1, expoOut(k));
    g.save(); g.translate(cx, cy); g.scale(z, z); g.globalAlpha = cl(k * 4) * (o.a === undefined ? 1 : o.a);
    g.font = (o.w || 900) + ' ' + size + 'px ' + (o.font || 'Cairo'); g.direction = o.ltr ? 'ltr' : 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(txt, size * 0.04, size * 0.06); g.fillStyle = color; g.fillText(txt, 0, 0); g.restore();
  }
  function band(y0, y1, a) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(5,6,13,' + a + ')'); gr.addColorStop(1, 'rgba(5,6,13,0)'); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function pill(txt, cx, cy, size, bg, fg, k) {
    if (k <= 0) return; g.save(); g.font = '900 ' + size + 'px Cairo'; g.direction = 'rtl'; const tw = g.measureText(txt).width, pw = tw + size * 1.2, ph = size * 1.45;
    g.translate(cx, cy); const z = lerp(0.4, 1, backOut(k)); g.scale(z, z); g.rotate(lerp(-0.25, -0.05, backOut(k))); g.globalAlpha = cl(k * 3);
    g.fillStyle = 'rgba(0,0,0,0.45)'; rr(-pw / 2 + 6, -ph / 2 + 8, pw, ph, ph / 2); g.fill(); g.fillStyle = bg; rr(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 4); g.restore();
  }

  // ---------- particles (seeded, integrated per frame: drag + gravity + spin)
  const P = [];
  function burst(x, y, n, cols, sp, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.35 + Math.random()); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat || 1) - (o.up || 0), life: 1, dec: 0.012 + Math.random() * 0.02, s: 6 + Math.random() * (o.size || 14), c: cols[i % cols.length], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, sq: Math.random() < 0.6 }); } }
  function particles() {
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.vx *= 0.93; p.vy = p.vy * 0.93 + 0.55; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= p.dec; if (p.life <= 0) P.splice(i, 1); }
    g.save(); for (const p of P) { g.globalAlpha = cl(p.life * 1.6); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.r); const s = p.s * (0.5 + p.life * 0.5); if (p.sq) g.fillRect(-s / 2, -s / 2, s, s); else { g.beginPath(); g.arc(0, 0, s / 2, 0, 7); g.fill(); } g.restore(); } g.restore();
  }
  // ---------- glass shatter (the outgoing frame breaks into shards that fly at the camera)
  const snapC = document.createElement('canvas'); snapC.width = W; snapC.height = H; const snapX = snapC.getContext('2d'); let shards = null;
  function makeShards() {
    const cols = 9, rows = 6, pts = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const ex = i > 0 && i < cols, ey = j > 0 && j < rows; pts.push([i / cols * W + (ex ? (hs(i * 7 + j * 13) - 0.5) * W / cols * 0.8 : 0), j / rows * H + (ey ? (hs(i * 3 + j * 29) - 0.5) * H / rows * 0.8 : 0)]); }
    const P0 = (i, j) => pts[j * (cols + 1) + i]; shards = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = P0(i, j), b = P0(i + 1, j), c = P0(i + 1, j + 1), d = P0(i, j + 1); const fl = hs(i + j * 31) < 0.5; (fl ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]).forEach((t) => { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3; shards.push({ t, cx, cy, vx: (cx - W / 2) * (0.03 + hs(cx) * 0.03), vy: (cy - H / 2) * 0.03 - 6 - hs(cy) * 10, vr: (hs(cx + cy) - 0.5) * 0.3, z: 1 + hs(cx * 0.3) * 0.04 }); }); }
  }
  function drawShards(k) {
    for (const s of shards) { const e = k * k; g.save(); g.translate(s.cx + s.vx * k * 30, s.cy + s.vy * k * 30 + 900 * e * e); g.rotate(s.vr * k * 6); g.scale(1 + k * 0.5, 1 + k * 0.5); g.translate(-s.cx, -s.cy);
      g.beginPath(); g.moveTo(s.t[0][0], s.t[0][1]); g.lineTo(s.t[1][0], s.t[1][1]); g.lineTo(s.t[2][0], s.t[2][1]); g.closePath(); g.save(); g.clip(); g.globalAlpha = 1 - e; g.drawImage(snapC, 0, 0); g.restore();
      g.strokeStyle = 'rgba(220,240,255,' + (0.8 * (1 - e)) + ')'; g.lineWidth = 2; g.stroke(); g.restore(); }
  }

  let shake = 0, flash = 0, flashCol = '#fff';
  const grains = [0, 1, 2, 3].map((n) => { const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d'); const d = x.createImageData(480, 270); for (let i = 0; i < d.data.length; i += 4) { const v = Math.floor(hs(i * 0.37 + n * 991) * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 16; } x.putImageData(d, 0, 0); return c; });
  function finish(f) { g.save(); g.globalCompositeOperation = 'overlay'; g.drawImage(grains[f % 4], 0, 0, W, H); g.restore(); const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  // zoom-through seam (cut-the-curve): outgoing pushes in with blur over the last n frames
  const exitZoom = (lt, len, n) => { const k = seg(lt, len - n, len); return { s: 1 + p4in(k) * 0.9, blur: p4in(k) * 18 }; };
  const enterZoom = (lt, n) => { const k = seg(lt, 0, n); return { s: lerp(0.62, 1, p4out(k)), blur: (1 - p4out(k)) * 14 }; };

  // ======================================================== SHOTS
  // HOOK — "gravity broke": built in Motion Canvas (VideoZero), absurd hook (hook-product-video-hooks):
  // the whole world falls UP on frame 1, slams the ceiling on beat 1, one tap on beat 2, slams back on beat 3.
  function hook(f, blk) {
    const lt = f - S.hook.a, len = S.hook.b - S.hook.a, ex = exitZoom(lt, len, 6);
    full(blk, { s: ex.s, filter: ex.blur > 0.5 ? 'blur(' + ex.blur + 'px)' : null });
    if (lt === 0) cue(f, 'whoosh', 0.8);
    if (lt === 18) { cue(f, 'land', 1); shake = 10; }
    if (lt === 34) cue(f, 'tap', 1);
    if (lt === 53) { cue(f, 'flip', 1); shake = 14; burst(W / 2, H - 150, 40, [CY, PU, YE, '#fff'], 26, { up: 10 }); }
  }
  // TITLE — the game's own logo, drawn with the game's pixel font exactly as main.js does it
  // (FLIP white, PO gold, #05060d outline, blue|purple bars, purple glow) over the real menu background world.
  const LOGO = 'FLIPNOVA', NL = LOGO.length, LSC = 30, LAND = [6, 11, 16, 21, 36, 36, 36, 36], BARW = 20.5;
  function letter(ch, x, y, col, sx, sy, glow) {
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.scale(sx, sy);
    if (glow) { g.shadowColor = 'rgba(180,92,255,' + glow + ')'; g.shadowBlur = 70; }
    FF.font.draw(g, ch, -3 * LSC, -4.5 * LSC, { scale: LSC, color: col, outline: '#05060d' }); g.restore();
  }
  function portal(f) {
    const lt = f - S.portal.a, len = S.portal.b - S.portal.a, en = enterZoom(lt, 7), ex = exitZoom(lt, len, 6);
    const bgS = shot('clockbg', { seed: 7, startX: 2600, world: 'clock', pre: 0.4 });
    full(bgS.frame(), { pixel: true, s: 1.04 * en.s * ex.s, filter: 'blur(' + (2 + en.blur + ex.blur) + 'px)' });
    g.fillStyle = 'rgba(5,6,13,0.55)'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(en.s * ex.s, en.s * ex.s); g.translate(-W / 2, -H / 2);
    if (ex.blur > 0.5) g.filter = 'blur(' + ex.blur + 'px)';
    const lw = NL * 6 * LSC, x0 = W / 2 - lw / 2, cy = 400, settled = seg(lt, 36, 44), glow = lt >= 36 ? 0.55 + 0.35 * Math.exp(-(lt - 36) / 6) : 0;
    for (let i = 0; i < NL; i++) {
      const t = LAND[i], up = i >= 4, cx = x0 + i * 6 * LSC + 3 * LSC, col = up ? FF.COLORS.coin : '#ffffff';
      if (lt < t - 9) continue;
      if (lt < t) { const k = p3in(seg(lt, t - 9, t)); letter(LOGO[i], cx, cy + (up ? 1 : -1) * (1 - k) * 760, col, 1, up ? -1 : 1, 0); continue; }
      const k = seg(lt, t, t + 9), sy = 1 - 0.32 * Math.pow(1 - k, 2) * Math.cos(k * 9), py = cy + (up ? -1 : 1) * 4.5 * LSC * (1 - sy);
      letter(LOGO[i], cx, py, col, 1 / sy, sy, glow);
      if (lt === t) { burst(cx, cy + (up ? -1 : 1) * 4.6 * LSC, up ? 30 : 16, up ? [YE, '#fff', PU] : ['#fff', CY], up ? 26 : 16, { flat: 0.4, size: 10 }); cue(f, up ? 'boom' : 'tick', up ? 0.7 : 0.8); if (!up) shake = 5; }
    }
    if (lt === 36) { flash = 0.4; flashCol = '#c9a2ff'; shake = 16; cue(f, 'flip', 0.8); }
    // the underline bars sweep out from the middle (blue left, purple right)
    const bw = BARW * LSC * p4out(settled), by = cy + 4.5 * LSC + 0.9 * LSC;
    g.fillStyle = FF.COLORS.blue; g.fillRect(W / 2 - bw, by, bw, LSC * 0.67); g.fillStyle = FF.COLORS.purple; g.fillRect(W / 2, by, bw, LSC * 0.67);
    // beat 3: Flippo dashes under the logo with a pixel trail (no call to action yet: they haven't seen the game)
    const fk = seg(lt, 44, 70);
    if (fk > 0 && fk < 1) { const fx = lerp(-260, W + 60, fk), hop = Math.abs(Math.sin(lt * 0.55)) * 22;
      g.save(); g.imageSmoothingEnabled = false; for (let j = 1; j <= 4; j++) { g.globalAlpha = 0.22 / j; FF.drawFlippoBig(g, fx - j * 70, 700 - hop, 10, { skin: 'flippo', t: lt / 30 }); }
      g.globalAlpha = 1; FF.drawFlippoBig(g, fx, 700 - hop, 10, { skin: 'flippo', face: 'joy', t: lt / 30 }); g.restore(); if (lt === 46) cue(f, 'whoosh', 0.6); }
    g.restore();
  }
  // "How to play": vector scene built and rendered in Motion Canvas (VideoZero skills), offset 7 frames so the taps land on the beat
  function howto(f, blk) {
    const lt = f - S.howto.a, en = enterZoom(lt, 6);
    full(blk, { s: en.s, filter: en.blur > 0.5 ? 'blur(' + en.blur + 'px)' : null });
    if (lt === 36 || lt === 63) cue(f, 'tap', 0.8);
    if (lt === 42 || lt === 69) cue(f, 'flip', 0.6);
  }
  // GAMEPLAY — real run (volcano, seed 11): close-up follow cam, 4 near-miss flips retimed onto the beats,
  // slow-mo into each flip (speed ramp), camera roll punch, shockwave, RGB split, combo counter in the game's font.
  let mFlip = 0, mFlipF = -99, mCount = 0, camY = null, mDir = 1;
  const MK = [[0, 52], [9, 70], [27, 96], [45, 121], [63, 147], [90, 179]];
  function mTarget(lt) { for (let i = 0; i < MK.length - 1; i++) { const [a, sa] = MK[i], [b, sb] = MK[i + 1]; if (lt <= b) { const u = (lt - a) / (b - a), w = 0.5 * u + 0.5 * (u * u * (3 - 2 * u)); return Math.round(sa + (sb - sa) * w); } } return 179; }
  function mech(f) {
    const lt = f - S.mech.a, len = S.mech.b - S.mech.a, ex = exitZoom(lt, len, 6);
    const s = shot('vol', { seed: 11, startX: 15000, world: 'volcano' }); s.n = s.n || 0;
    const gr0 = s.gm.p.grav; while (s.n < mTarget(lt)) { s.step(); s.n++; }
    gx.clearRect(0, 0, gc.width, gc.height); s.gm.render(gx);
    const p = s.gm.p;
    if (p.grav !== gr0 && lt > 0) { mFlip = p.grav < 0 ? 1 : 0; mFlipF = lt; mCount++; mDir = -mDir; cue(f, 'flip', 0.9); flash = 0.22; flashCol = mFlip ? '#c9a2ff' : '#9ff0ff'; shake = 12; }
    const d = lt - mFlipF, bump = d >= 0 && d < 12 ? Math.sin(Math.PI * d / 12) : 0;
    const Z = 1.85 - 0.3 * bump, cw = FF.W / Z, ch = FF.H / Z;
    if (camY === null) camY = p.y; camY += (p.y + FF.PH / 2 - camY) * 0.3;
    const sx = cl(FF.PLAYER_X + FF.PW / 2 - cw * 0.32, 0, FF.W - cw), sy = cl(camY - ch / 2, 0, FF.H - ch);
    const src = d >= 0 && d < 4 ? split(gc, (4 - d) * 2) : gc;
    const roll = mDir * 0.07 * (d >= 0 ? Math.exp(-d / 5) * Math.cos(d * 0.6) : 0), m = 1.08 * ex.s;
    g.save(); g.imageSmoothingEnabled = false; if (ex.blur > 0.5) g.filter = 'blur(' + ex.blur + 'px)';
    g.translate(W / 2, H / 2); g.rotate(roll); g.drawImage(src, sx, sy, cw, ch, -W / 2 * m, -H / 2 * m, W * m, H * m); g.restore();
    // shockwave ring from Flippo on each flip
    if (d >= 0 && d < 14) { const k = d / 14, px = (FF.PLAYER_X + FF.PW / 2 - sx) / cw * W, py = (p.y + FF.PH / 2 - sy) / ch * H;
      g.save(); g.strokeStyle = mFlip ? PU : CY; g.globalAlpha = 1 - k; g.lineWidth = 26 * (1 - k) + 2; g.beginPath(); g.arc(px, py, 40 + p4out(k) * 420, 0, Math.PI * 2); g.stroke(); g.restore();
      if (d === 0) burst(px, py, 34, [mFlip ? PU : CY, '#fff', YE], 30); }
    const col = mFlip ? PU : CY; g.fillStyle = col; g.fillRect(0, 0, W, 12); g.fillRect(0, H - 12, W, 12);
    band(0, 300, 0.75); line('اقلب… قبل الشوك', W / 2, 150, 120, TX, seg(lt, 3, 14), { shadow: true, out: seg(lt, len - 6, len) });
    // combo counter in the game's pixel font
    if (mCount > 0) { const pk = cl(1 - d / 8), sc = 1 + 0.5 * pk * pk, txt = 'FLIP x' + mCount, sz = 11, tw = FF.font.width(txt, sz);
      g.save(); g.imageSmoothingEnabled = false; g.translate(W - 120 - tw / 2, H - 150); g.scale(sc, sc); g.rotate(-0.06 * pk * mDir);
      FF.font.draw(g, txt, -tw / 2, -4.5 * sz, { scale: sz, color: mCount >= 4 ? FF.COLORS.coin : '#ffffff', outline: '#05060d' }); g.restore(); }
    if (lt < 4) { g.fillStyle = 'rgba(255,255,255,' + (1 - lt / 4) * 0.7 + ')'; g.fillRect(0, 0, W, H); }
  }
  function orbit(f, blk) {
    const lt = f - S.orbit.a, len = S.orbit.b - S.orbit.a, en = enterZoom(lt, 7), ex = exitZoom(lt, len, 5);
    full(blk, { crop: 0.62, s: en.s * ex.s, filter: en.blur + ex.blur > 0.5 ? 'blur(' + (en.blur + ex.blur) + 'px)' : null });
    if (lt === 0) cue(f, 'whoosh', 1);
    const g0 = g.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 620); g0.addColorStop(0, 'rgba(5,6,13,0.78)'); g0.addColorStop(1, 'rgba(5,6,13,0)'); g.fillStyle = g0; g.fillRect(0, 0, W, H);
    // count-up 1→12 on the beat, then the label lands
    const ck = seg(lt, 4, 2 * B), n = Math.max(1, Math.round(p2io(ck) * 12)); const last = shots._n || 0; if (n !== last && lt > 3) { shots._n = n; cue(f, 'tick', 0.25 + n / 30); }
    if (lt === 2 * B) { burst(W / 2, H / 2 - 60, 90, [YE, CY, PU, '#fff'], 30); cue(f, 'hit', 0.8); shake = 10; }
    slam(String(n), W / 2, H / 2 - 70, 340, n === 12 ? YE : TX, seg(lt, 2, 6), { font: 'Cairo', ltr: true, from: lt >= 2 * B ? lerp(1.25, 1, expoOut(seg(lt, 2 * B, 2 * B + 6))) : 1.5 });
    line('عالم', W / 2, H / 2 + 175, 110, TX, seg(lt, 2 * B + 2, 2 * B + 12), { shadow: true });
    line('+ بوسين بأبعاد بتتقلب', W / 2, H / 2 + 300, 62, CY, seg(lt, 3 * B, 3 * B + 12), { w: 800, shadow: true });
  }
  function worlds(f, blk) {
    const lt = f - S.worlds.a, en = enterZoom(lt, 7);
    full(blk, { s: en.s, filter: en.blur > 0.5 ? 'blur(' + en.blur + 'px)' : null });
    band(0, 300, 0.7);
    line('عالم ورا عالم', W / 2, 135, 104, TX, seg(lt, 3, 15), { shadow: true });
    if (lt === 3 * B + 6) { cue(f, 'coin', 1); burst(W / 2 + 330, 330, 40, [YE, '#fff'], 20); }
    pill('جديد', W / 2 + 330, 330, 54, YE, '#1a0b00', seg(lt, 3 * B + 6, 3 * B + 14));
  }
  const ESC = [['desert', 14000, 'أسرع.', '#ffb35c'], ['volcano', 15000, 'أصعب.', OR], ['nebula', 18000, 'أخطر.', '#b48cff'], ['jungle', 21000, 'أحلى.', '#7dd66b']];
  let frozen = null;
  function esc(f) {
    const lt = f - S.esc.a, i = Math.min(3, Math.floor(lt / B)), e = ESC[i], since = lt - i * B;
    const s = shot('e' + i, { seed: 300 + i * 7, startX: e[1], pre: 2.2, world: e[0] });
    // speed ramp: each beat opens fast (2x) and eases to 0.6x; the last beat freezes on its hit
    let src;
    if (i === 3 && since >= 6) { if (!frozen) { frozen = document.createElement('canvas'); frozen.width = FF.W; frozen.height = FF.H; frozen.getContext('2d').drawImage(s.frame(0), 0, 0); cue(f, 'freeze', 1); flash = 0.5; flashCol = '#fff'; } src = frozen; }
    else src = s.frame(lerp(2, 0.6, seg(since, 0, 10)));
    if (since < 4 && src !== frozen) src = split(src, (4 - since) * 1.5);
    const fr = src === frozen;
    full(src, { pixel: true, s: fr ? lerp(1.05, 1.16, expoOut(seg(since, 6, 18))) : 1 + 0.07 * (1 - expoOut(since / 8)), filter: fr ? 'saturate(1.6) contrast(1.15)' : null });
    if (since === 0) { cue(f, 'hit', 0.9); shake = 8; burst(W / 2, H / 2, 34, [e[3], '#fff'], 26); }
    g.save(); g.fillStyle = 'rgba(5,6,13,0.32)'; g.fillRect(0, 0, W, H); g.restore();
    slam(e[2], W / 2, H / 2, 270, e[3], seg(since, 0, 5), { from: 1.5 });
    if (fr) { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 14; g.globalAlpha = seg(since, 6, 9); g.strokeRect(40, 40, W - 80, H - 80); g.restore(); }
  }
  function hero(f) {
    const lt = f - S.hero.a;
    if (lt < B) { g.fillStyle = '#030208'; g.fillRect(0, 0, W, H); line('وفي الآخر…', W / 2, H / 2, 110, TX, seg(lt, 2, 12), { w: 800 }); return; }
    const s = shot('boss', { mode: 'boss', boss: 'tyrant', seed: 7, pre: window.BOSS_PRE || 32.6 }), src = s.frame(lt < B + 20 ? 0.5 : 1);
    if (lt === B) { cue(f, 'boom', 1); shake = 30; flash = 0.7; flashCol = OR; burst(W / 2, H * 0.55, 120, [OR, YE, RE, '#fff'], 40); }
    full(lt < B + 3 ? split(src, 3) : src, { pixel: true, s: lerp(1.15, 1.02, expoOut(seg(lt, B, B + 14))) });
    band(0, 430, 0.97);
    slam('الطاغية القرمزي', W / 2, 175, 150, OR, seg(lt, B, B + 6), { from: 1.6 });
    g.save(); g.globalAlpha = seg(lt, B + 8, B + 16); g.font = '900 44px Cinzel'; g.textAlign = 'center'; g.fillStyle = '#ffb08a'; g.fillText('THE CRIMSON TYRANT', W / 2, 300); g.restore();
  }
  // boss rush: Pale Niro, a new dimension every beat (inverse zoom seams between them)
  const RUSH = [[20.7, 'الضلمة', '#cfe6ff'], [36.4, 'أصداء المنشور', '#b8a6ff'], [47.4, 'الذكريات الدهبي', YE], [73.7, 'الحافة', '#9ff0ff']];
  function rush(f) {
    const lt = f - S.rush.a, i = Math.min(3, Math.floor(lt / B)), r = RUSH[i], since = lt - i * B;
    const s = shot('n' + i, { mode: 'boss', boss: 'niro', seed: 7, pre: r[0] }), src = s.frame();
    const z = lerp(1.35, 1.02, p4out(seg(since, 0, 7)));
    full(since < 3 ? split(src, (3 - since) * 2) : src, { pixel: true, s: z, filter: since < 3 ? 'blur(' + (3 - since) * 3 + 'px)' : null });
    if (since === 0) { cue(f, i === 0 ? 'boom' : 'hit', i === 0 ? 0.8 : 1); shake = 16; flash = 0.3; flashCol = r[2]; }
    band(0, 380, 0.92);
    slam('نيرو الباهت', W / 2, 150, 120, '#e8f1ff', seg(lt, 0, 6), { from: i === 0 ? 1.6 : 1 });
    g.save(); g.globalAlpha = seg(since, 1, 6); g.font = '800 56px Cairo'; g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = r[2]; g.fillText('البُعد ' + ['الأول', 'التاني', 'التالت', 'السادس'][i] + ': ' + r[1], W / 2, 280); g.restore();
    if (lt === S.rush.b - S.rush.a - 1) { snapX.drawImage(C, 0, 0); makeShards(); }
  }
  function claim(f, blk) {
    const lt = f - S.claim.a;
    full(blk, { filter: 'blur(10px) brightness(0.45)', s: 1.05 });
    line('ببلاش.', W / 2, 330, 230, YE, seg(lt, 3, 15), { shadow: true });
    line('من غير إعلانات.', W / 2, 640, 110, TX, seg(lt, 24, 36), { w: 800, shadow: true });
    [3, 24].forEach((d) => { if (lt === d) cue(f, 'coin', 0.8); });
    if (lt === 3) burst(W / 2, 330, 60, [YE, '#fff', CY], 26);
    if (shards && lt < 22) drawShards(seg(lt, 0, 22));
    if (lt === 0) { cue(f, 'shatter', 1); shake = 12; }
  }
  // END — Flippo leads a parade of the game's own skins; the whole line flips floor↔ceiling as a domino wave,
  // the pixel logo slams down on beat 3, the line flips again, and everyone lands for the final hold.
  const PAR = ['neon', 'cat', 'robo', 'candy', 'ghost', 'slime', 'alien', 'ninja', 'panda', 'bee', 'pengu', 'pumpkin', 'astro', 'dino', 'frost', 'phoenix', 'gold', 'cloud'];
  const SKC = (id) => (FF.SKINS.find((k) => k.id === id) || {}).body || '#fff';
  const FLIPS = [[18, 1], [36, 0]], FYL = 930, CYL = 150;
  function sideAt(t) { let sd = 0; for (const [e, up] of FLIPS) { const k = seg(t, e, e + 8); if (k > 0) sd = lerp(sd, up, k * k); } return sd; }
  function end(f) {
    const lt = f - S.end.a, LEN = S.end.b - S.end.a;
    const bg = shot('clockend', { seed: 19, startX: 900, world: 'clock', pre: 0.3 });
    full(bg.frame(), { pixel: true, s: 1.04, filter: 'blur(' + (lt < 5 ? 12 - lt * 2 : 3) + 'px)' }); g.fillStyle = 'rgba(5,6,13,0.68)'; g.fillRect(0, 0, W, H);
    // the game's floor (blue) and ceiling (purple), lit by whichever side the leader is on
    const ls = sideAt(lt); g.save(); g.shadowBlur = 30;
    g.shadowColor = CY; g.fillStyle = CY; g.globalAlpha = 0.5 + 0.5 * (1 - ls); g.fillRect(0, FYL, W, 8);
    g.shadowColor = PU; g.fillStyle = PU; g.globalAlpha = 0.5 + 0.5 * ls; g.fillRect(0, CYL - 8, W, 8); g.restore();
    // logo slams on beat 3
    const lw = NL * 6 * LSC, x0 = W / 2 - lw / 2, cy = 480, L0 = 44, glow = lt >= L0 ? 0.55 + 0.4 * Math.exp(-(lt - L0) / 8) : 0;
    for (let i = 0; i < NL; i++) { const t = L0 + i * 1.5, k = seg(lt, t - 6, t), up = i >= 4, cx = x0 + i * 6 * LSC + 3 * LSC;
      if (lt < t - 6) continue; const sy = lt < t ? 1 : 1 - 0.3 * Math.pow(1 - seg(lt, t, t + 8), 2);
      g.save(); g.globalAlpha = k; letter(LOGO[i], cx, cy + (1 - p4out(k)) * (up ? 300 : -300), up ? FF.COLORS.coin : '#ffffff', 1 / sy, sy, glow); g.restore(); }
    const bw = BARW * LSC * p4out(seg(lt, L0 + 10, L0 + 20)), by = cy + 5.4 * LSC; g.fillStyle = FF.COLORS.blue; g.fillRect(W / 2 - bw, by, bw, LSC * 0.67); g.fillStyle = FF.COLORS.purple; g.fillRect(W / 2, by, bw, LSC * 0.67);
    if (lt === L0 + 10) { cue(f, 'logo', 1); shake = 16; flash = 0.3; flashCol = '#c9a2ff'; burst(W / 2, cy, 120, [YE, CY, PU, RE, '#fff'], 38, { up: 4 }); }
    // the parade: leader + followers, each a little later in time (so the line ripples, compresses and stops like a train)
    const X = (t) => lerp(-200, 1560, p3out(seg(t, 0, 66)));
    g.save(); g.imageSmoothingEnabled = false;
    for (let i = PAR.length; i >= 0; i--) {
      const lead = i === 0, sc = lead ? 11 : 7, dl = lead ? 0 : 1.6 * i, t = lt - dl;
      const x = X(t) - (lead ? 0 : 80 + i * 98), moving = seg(t, 0, 66) < 0.97;
      if (x < -200 || x > W + 200) continue;
      const sd = sideAt(t), cyF = FYL - 6 * sc, cyC = CYL + 6 * sc;
      // run bob, a celebration hop wave after the logo, and a squash when the leader lands
      const bob = moving ? Math.abs(Math.sin((lt + i * 3) * 0.6)) * (lead ? 16 : 11) : 0, hw = (a, h) => Math.sin(Math.PI * seg(lt, a + i * 1.2, a + 12 + i * 1.2)) * h;
      const cel = hw(L0 + 12, lead ? 70 : 50) + hw(72, lead ? 90 : 70) + Math.sin(Math.PI * seg(lt, 90, 104)) * (lead ? 150 : 110);
      const hop = bob + cel, bcy = lerp(cyF, cyC, sd) - hop * (1 - 2 * sd), flipS = Math.cos(Math.PI * sd);
      const sk = lead ? 'flippo' : PAR[i - 1];
      if (sd > 0.04 && sd < 0.96) for (let j = 1; j <= 3; j++) { const sj = sideAt(t - j * 1.5), yj = lerp(cyF, cyC, sj); g.save(); g.globalAlpha = 0.28 / j; g.translate(x + 10 * sc, yj); g.scale(1, Math.cos(Math.PI * sj) || 0.2); FF.drawFlippoBig(g, -10 * sc, -12 * sc, sc, { skin: sk, t: 0 }); g.restore(); }
      g.save(); g.translate(x + 10 * sc, bcy); g.scale(1, Math.abs(flipS) < 0.25 ? 0.25 * Math.sign(flipS || 1) : flipS);
      FF.drawFlippoBig(g, -10 * sc, -12 * sc, sc, { skin: sk, face: lt > L0 ? 'joy' : 'focus', t: (lt + i * 5) / 30 }); g.restore();
    }
    g.restore();
    FLIPS.forEach(([e]) => { if (lt === e) { cue(f, 'flip', 0.9); shake = 8; } });
    if (lt === 72) cue(f, 'coin', 0.7);
    if (lt === 97) { cue(f, 'boom', 0.6); shake = 10; burst(W / 2, 760, 160, [YE, CY, PU, RE, '#fff'], 42, { up: 8 }); }
    if (lt === 0) cue(f, 'whoosh', 0.8);
    if (lt > LEN - 14) { g.fillStyle = 'rgba(0,0,0,' + seg(lt, LEN - 14, LEN) + ')'; g.fillRect(0, 0, W, H); }
  }
  const ORDER = ['hook', 'portal', 'mech', 'orbit', 'worlds', 'esc', 'hero', 'rush', 'claim', 'end'], FN = { hook, portal, mech, orbit, worlds, esc, hero, rush, claim, end };
  const secOf = (f) => ORDER.find((k) => f >= S[k].a && f < S[k].b) || 'end';
  function frame(f, blk) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H);
    let sx = 0, sy = 0; if (shake > 0.5) { sx = (hs(f * 3.1) - 0.5) * shake * 2; sy = (hs(f * 7.7) - 0.5) * shake * 2; shake *= 0.8; } else shake = 0;
    g.save(); g.translate(sx, sy); FN[secOf(f)](f, blk); particles(); g.restore();
    // Motion Canvas stripe wipe across the worlds → escalation cut (fully covered on the cut frame)
    const wf = f - (S.esc.a - 13); if (window.__WIPE && wf >= 0 && wf < window.__WIPE.length) { g.drawImage(window.__WIPE[wf], 0, 0, W, H); if (wf === 0) cue(f, 'wipe', 1); }
    if (flash > 0.02) { g.globalAlpha = flash; g.fillStyle = flashCol; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash *= 0.62; }
    finish(f);
  }
  // which captured block frame each ad frame needs (with speed ramps baked into the mapping)
  function blockFor(f) {
    const k = secOf(f), lt = f - S[k].a, len = S[k].b - S[k].a;
    if (k === 'hook') return ['mchook', Math.min(93, lt)];
    if (k === 'orbit') return ['orbit', Math.min(179, 40 + lt)];
    if (k === 'worlds') return ['cuboid', Math.min(143, 28 + Math.round(lt * 1.3))];
    if (k === 'claim') return ['tunnel2', lt];
    return null;
  }
  window.AD2 = { N, FPS, B, S, CUES, blockFor, async render(f, b64) { let blk = null; if (b64) { const r = await fetch('data:image/jpeg;base64,' + b64); blk = await createImageBitmap(await r.blob()); } frame(f, blk); if (blk) blk.close(); return C.toDataURL('image/jpeg', 0.93); } };
})();
