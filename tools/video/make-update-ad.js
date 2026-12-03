// FLIPPO b67 update ad: a vertical motion-graphics video of the six new world-rule stages of Endless.
// Real gameplay from the real game (the game's bot plays each stage), the game drawn big and bright,
// a yellow hook from frame 1, one counter on screen (NEW STAGE n/6), sound effects only (no voice, no music),
// and an end card under 2.5 s — the rules in marketing/TIKTOK-QUALITY.md.
// usage: node tools/video/make-update-ad.js <gameRoot> <out.mp4>
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
(async () => {
  const [root, out] = process.argv.slice(2);
  const tmp = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), '.adframes-'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/supabase\.co/, (r) => r.abort());
  await p.goto('file://' + path.resolve(root) + '/index.html');
  await p.waitForFunction(() => window.FF && FF.UI && FF.UI.screen);
  const N = await p.evaluate(() => {
    FF.save.settings.lang = 'en';
    const FW = 1080, FH = 1920, FPS = 60, COL = FF.COLORS, NIGHT = '#05060d', font = FF.font;
    const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; const X = cv.getContext('2d'); X.imageSmoothingEnabled = false;
    const gc = document.createElement('canvas'); gc.width = 320; gc.height = 180; const G = gc.getContext('2d'); G.imageSmoothingEnabled = false;
    let rs = 11; Math.random = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }; // same video every render
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
    const out3 = (k) => 1 - Math.pow(1 - k, 3), spring = (k) => (k >= 1 ? 1 : 1 - Math.exp(-7 * k) * Math.cos(11 * k)), inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    // the six stages, in the order they come in Endless
    const SEG = [
      { kind: 'chase', len: 3.2, hook: [['THE GLITCH', '#ffffff'], ['IS COMING', COL.coin]], lines: [['COINS', COL.coin], ['PUSH IT BACK', '#1aff7a']], at: 1.5, col: '#1aff7a', warm: 0.86 },
      { kind: 'avalanche', len: 2.8, lines: [['EVERY FLIP', '#ffffff'], ['PLANTS ICE', '#7fe8ff']], col: '#7fe8ff', warm: 0.55 },
      { kind: 'fireflies', len: 2.8, lines: [['FLIP:', '#ffffff'], ['LIGHTS OUT', '#d8ff5a']], col: '#d8ff5a', warm: 0.35 },
      { kind: 'gears', len: 2.6, lines: [['EVERY FLIP', '#ffffff'], ['COSTS A GEAR', COL.coin]], col: COL.coin, warm: 0.45 },
      { kind: 'dark', len: 2.6, lines: [['FLIP', '#ffffff'], ['FOR LIGHT', COL.blueLight]], col: COL.blueLight, warm: 0.3 },
      { kind: 'rescue', len: 3.4, lines: [['SAVE', '#ffffff'], ['LOST FRIENDS', '#ff5ad1']], lines2: [['NEW', '#ffffff'], ['SKIN!', COL.perfect]], col: '#ff5ad1', fast: 2 }
    ];
    const END = 2.4;
    let t0 = 0; SEG.forEach((s) => { s.t0 = t0; t0 += s.len; });
    const DUR = t0 + END;
    const events = []; // [time, sound]
    // a stage game, started at its stage; the bot plays it (perfect timing, so the camera sees a clean run)
    function makeGame(sg, seed) {
      const idx = FF.BOOK.stages.findIndex((s) => s.mod === sg.kind);
      const g = new FF.Game({ mode: 'endless', seed, startX: idx * FF.Level.STAGE_LEN + 20, settings: Object.assign({}, FF.save.settings, { vibration: false, guides: false }), skin: 'flippo', trail: 'pixel', callbacks: { onEnd() {}, onEvent() {} }, seen: { all: 1 } });
      g.introT = 0; g.idx = idx; return g;
    }
    function botTick(g) { if (FF.Phys.botShouldFlip(g.p, g.L, g.time)) g.pendingFlip = true; g.tick(FF.STEP); }
    // pick a seed where the bot survives warm-up + the shot, and (rescue) reaches HOME with a friend
    function prepare(sg) {
      for (let seed = 31 + sg.t0 * 7 | 0; seed < 400; seed += 13) {
        const g = makeGame(sg, seed), ex = g.L.stageStartX(g.idx + 2), sx = g.L.stageStartX(g.idx + 1);
        let n = 0, ok = true;
        const warmTo = sg.kind === 'rescue' ? null : sx + (ex - sx) * sg.warm;
        if (sg.kind === 'rescue') { // carrying a friend, HOME about half-way through the shot
          for (let i = 0; i < 120 * 2 && !g.rule; i++) botTick(g);
          if (!g.rule) continue;
          const lead = g.p.speed * sg.len * sg.fast * 0.5;
          while (!g.dead && g.p.x < g.rule.home - lead && n++ < 120 * 60) botTick(g);
          if (g.dead || !g.rule || !g.rule.train.length) continue;
        } else while (!g.dead && g.p.x < warmTo && n++ < 120 * 60) botTick(g);
        if (g.dead) continue;
        const sim = makeGame(sg, seed); // replay the same seed to check the shot itself
        let m = 0; const steps = Math.round(sg.len * (sg.fast || 1) * 120);
        while (!sim.dead && sim.p.x < g.p.x && m++ < 120 * 60) botTick(sim);
        for (let i = 0; i < steps && !sim.dead; i++) botTick(sim);
        if (sim.dead) ok = false;
        if (sg.kind === 'rescue' && !(sim.rule && sim.rule.saved)) ok = false;
        if (ok) { sg.seed = seed; sg.start = g.p.x; return; }
      }
      sg.seed = 31; sg.start = 0;
    }
    SEG.forEach(prepare);
    let cur = null, game = null, lastSnd = 0;
    const play0 = FF.audio.play.bind(FF.audio);
    FF.audio.play = (name) => { if (game && game.adRec) { const t = window.__t || 0; if (!(name === 'coin' && t - lastSnd < 0.03)) events.push([t, name]); lastSnd = t; } };
    function enter(sg) {
      cur = sg; game = makeGame(sg, sg.seed); game.adRec = false;
      while (!game.dead && game.p.x < sg.start) botTick(game);
      game.particles.length = 0; game.popups.length = 0; game.stageBanner = 0; game.worldBanner = 0; game.adRec = true;
      sg.ev = []; sg.prevCoins = game.coins; sg.prevPil = 0; sg.prevSaved = 0; sg.prevDark = 0; sg.prevGears = null;
    }
    // ---------- drawing helpers ----------
    const ptxt = (s, x, y, sc, color, o = {}) => font.draw(X, s, x, y, Object.assign({ scale: sc, align: 'center', color, outline: NIGHT }, o));
    function slam(s, x, y, sc, color, ts, t) {
      if (t < ts) return; const k = spring(seg(t, ts, ts + 0.3)), d = Math.max(0, 1 - (t - ts) / 0.25), z = (1.7 - 0.7 * clamp(k * 1.2)) * Math.min(1, k * 5);
      X.save(); X.translate(x, y); X.scale(z, z);
      if (d > 0.05) { X.globalAlpha = 0.8; ptxt(s, -18 * d, -10 * d, sc, COL.blue); ptxt(s, 18 * d, 10 * d, sc, COL.purple); X.globalAlpha = 1; }
      ptxt(s, 0, -Math.round(sc * 3.5), sc, color); X.restore();
    }
    function bg(t, col) {
      const g = X.createLinearGradient(0, 0, 0, FH); g.addColorStop(0, '#0b0730'); g.addColorStop(1, '#2a0f4a'); X.fillStyle = g; X.fillRect(0, 0, FW, FH);
      X.save(); X.translate(FW / 2, FH / 2); X.rotate(-0.42); X.globalAlpha = 0.07; X.fillStyle = col; for (let x = -2200 + (t * 220) % 160; x < 2200; x += 160) X.fillRect(x, -2200, 52, 4400); X.restore(); X.globalAlpha = 1;
    }
    // the game: corridor cropped around Flippo, drawn big, brighter, with punch-zooms on rule moments
    const GX = 0, GY = 540, GW = 1080, GH = 1000; // 136x126 game px → ~7.94x (from x 26: room behind Flippo for the chasers)
    function drawGame(t, u, sg) {
      game.render(G);
      let z = 1 + 0.14 * (1 - out3(seg(u, 0, 0.45)));
      for (const e of sg.ev) { const d = u - e; if (d >= 0 && d < 0.3) z += 0.07 * (1 - d / 0.3); }
      const sh = sg.ev.some((e) => u - e >= 0 && u - e < 0.12) ? 10 : 0;
      X.save(); X.beginPath(); X.rect(GX, GY, GW, GH); X.clip();
      X.translate(GX + GW / 2 + (Math.random() - 0.5) * sh, GY + GH / 2 + (Math.random() - 0.5) * sh); X.scale(z, z);
      X.filter = 'brightness(1.3) saturate(1.35) contrast(1.08)';
      X.drawImage(gc, 26, 34, 136, 126, -GW / 2, -GH / 2, GW, GH); X.filter = 'none'; X.restore();
      // frame of the game window in the stage colour
      X.fillStyle = sg.col; X.fillRect(0, GY - 10, FW, 10); X.fillRect(0, GY + GH, FW, 10);
      X.fillStyle = NIGHT; X.fillRect(0, GY - 14, FW, 4); X.fillRect(0, GY + GH + 10, FW, 4);
    }
    function counter(t, sgi) { // the one number: NEW STAGE n/6 and its bar
      const y = 1660, k = out3(seg(t - SEG[sgi].t0, 0, 0.35));
      ptxt('NEW STAGE ' + (sgi + 1) + '/6', FW / 2, y, 7, '#ffffff');
      X.fillStyle = '#20233a'; X.fillRect(140, y + 80, 800, 26);
      X.fillStyle = SEG[sgi].col; X.fillRect(140, y + 80, 800 * ((sgi + k) / 6), 26);
      for (let i = 1; i < 6; i++) { X.fillStyle = NIGHT; X.fillRect(140 + i * 800 / 6 - 2, y + 80, 4, 26); }
    }
    function tag(sg, u) { // the stage name, as it is in the game
      const name = FF.BOOK.stages[FF.BOOK.stages.findIndex((s) => s.mod === sg.kind)].name, a = out3(seg(u, 0.1, 0.35));
      X.globalAlpha = a; X.fillStyle = 'rgba(5,6,13,.85)'; const w = font.width(name, 6) + 70; X.fillRect(FW / 2 - w / 2, GY + 24, w, 74);
      ptxt(name, FW / 2, GY + 40, 6, sg.col); X.globalAlpha = 1;
    }
    function wipe(t) { // pixel-block wipe across every cut
      SEG.slice(1).map((s) => s.t0).concat([DUR - END]).forEach((c, i) => {
        const d = t - c; if (d < -0.14 || d > 0.14) return; const cov = d < 0 ? seg(d, -0.14, 0) : 1 - seg(d, 0, 0.14), cell = 120;
        for (let y = 0; y < FH; y += cell) for (let x = 0; x < FW; x += cell) {
          const thr = ((x / cell) + (y / cell) * 0.35) / (FW / cell + FH / cell * 0.35), s = clamp((cov - thr * 0.6) * 3) * cell;
          if (s > 0) { X.fillStyle = (x / cell + y / cell) % 5 ? NIGHT : SEG[Math.min(i + 1, 5)].col; X.fillRect(x + (cell - s) / 2, y + (cell - s) / 2, s + 1, s + 1); }
        }
      });
    }
    function endCard(u) {
      bg(u + 30, COL.coin);
      const lg = document.createElement('canvas'); lg.width = 120; lg.height = 48; const lc = lg.getContext('2d');
      const fw = font.width('FLIPPO', 3);
      'FLIPPO'.split('').forEach((ch, k) => { const q = spring(seg(u, 0.05 + k * 0.05, 0.4 + k * 0.05)); if (q > 0) font.draw(lc, ch, Math.round(60 - fw / 2 + k * 18), Math.round(10 - (1 - q) * 30), { scale: 3, color: k >= 4 ? COL.coin : '#ffffff', outline: NIGHT }); });
      X.drawImage(lg, FW / 2 - 480, 560, 960, 384);
      const bp = out3(seg(u, 0.4, 0.7)); X.fillStyle = COL.blue; X.fillRect(FW / 2 - 400 * bp, 930, 400 * bp, 16); X.fillStyle = COL.purple; X.fillRect(FW / 2, 930, 400 * bp, 16);
      slam('6 NEW STAGES', FW / 2, 290, 11, COL.coin, 0.02, u);
      slam('IN ENDLESS', FW / 2, 420, 8, '#ffffff', 0.15, u);
      ['flippo', 'neon', 'robo', 'cat', 'slime', 'ghost'].forEach((id, k) => { const q = spring(seg(u, 0.5 + k * 0.05, 0.85 + k * 0.05)); if (q <= 0) return;
        const c = document.createElement('canvas'); c.width = 16; c.height = 20; FF.drawFlippo(c.getContext('2d'), 2, 4, { skin: id, face: 'joy', foot: -1, t: u });
        X.drawImage(c, FW / 2 - 3 * 150 + k * 150 + 15, 1040 + (1 - q) * 160 - Math.abs(Math.sin(u * 7 + k)) * 24, 120, 150); });
      const bq = spring(seg(u, 0.7, 1.0)); if (bq > 0) { X.save(); X.translate(FW / 2, 1400); X.scale(bq, bq); X.fillStyle = '#157a3a'; X.fillRect(-380, -70, 760, 150); X.fillStyle = '#22c55e'; X.fillRect(-380, -80, 760, 146); ptxt('FREE - NO ADS', 0, -20, 7, '#ffffff'); X.restore(); }
      if (u > 1.0) ptxt('LINK IN BIO', FW / 2, 1600, 9, Math.floor(u * 4) % 2 ? COL.coin : '#ffffff');
    }
    // ---------- one frame ----------
    window.__frame = (i) => {
      const t = i / FPS; window.__t = t;
      if (t >= DUR - END) { endCard(t - (DUR - END)); if (!window.__endSnd) { window.__endSnd = 1; events.push([DUR - END + 0.02, 'record']); events.push([DUR - END + 0.75, 'uiGo']); } wipe(t); return cv.toDataURL('image/jpeg', 0.92); }
      const sgi = SEG.findIndex((s) => t >= s.t0 && t < s.t0 + s.len), sg = SEG[sgi], u = t - sg.t0;
      if (cur !== sg) { enter(sg); events.push([t, 'uiGo']); }
      const steps = Math.round(120 / FPS * (sg.fast || 1));
      for (let k = 0; k < steps && !game.dead; k++) botTick(game);
      const r = game.rule;
      // rule moments get a punch-zoom
      if (r) {
        if (game.coins > sg.prevCoins && (sg.kind === 'chase' || sg.kind === 'gears')) sg.ev.push(u);
        if (sg.kind === 'avalanche' && r.pil && r.pil.length > sg.prevPil) sg.ev.push(u);
        if (sg.kind === 'fireflies' && r.darkT > 0 && !(sg.prevDark > 0)) sg.ev.push(u);
        if (sg.kind === 'dark' && r.pulse > 0.95) sg.ev.push(u);
        if (sg.kind === 'rescue' && (r.saved || 0) > sg.prevSaved) { sg.ev.push(u); sg.savedAt = u; }
        sg.prevCoins = game.coins; sg.prevPil = r.pil ? r.pil.length : 0; sg.prevDark = r.darkT; sg.prevSaved = r.saved || 0;
      }
      bg(t, sg.col);
      drawGame(t, u, sg);
      tag(sg, u);
      // top: the hook on frame 1, then the stage's rule in 2-3 words
      X.fillStyle = 'rgba(5,6,13,.55)'; X.fillRect(0, 0, FW, 526);
      let ls = sg.lines, ts = 0.05;
      if (sg.hook && u < sg.at) { ls = sg.hook; ts = -1; } else if (sg.hook) ts = sg.at;
      if (sg.lines2 && sg.savedAt !== undefined) { ls = sg.lines2; ts = sg.savedAt; }
      if (i === 0) ts = -1; // frame 1 is finished
      ls.forEach(([s, c], k) => slam(s, FW / 2, 165 + k * 195, k ? 15 : 13, c, ts + k * 0.12, u));
      counter(t, sgi);
      wipe(t);
      // vignette
      const vg = X.createRadialGradient(FW / 2, FH / 2, FH * 0.35, FW / 2, FH / 2, FH * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); X.fillStyle = vg; X.fillRect(0, 0, FW, FH);
      return cv.toDataURL('image/jpeg', 0.92);
    };
    window.__audio = async () => {
      const ev = events.filter((e) => e[0] < DUR - 0.05).map(([t, n]) => [t, n]);
      const buf = await FF.audio.renderOffline(ev, DUR, 44100);
      const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, wav = new DataView(new ArrayBuffer(44 + n * 4));
      const ws = (o, s) => { for (let i = 0; i < s.length; i++) wav.setUint8(o + i, s.charCodeAt(i)); };
      ws(0, 'RIFF'); wav.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 2, true); wav.setUint32(24, 44100, true); wav.setUint32(28, 44100 * 4, true); wav.setUint16(32, 4, true); wav.setUint16(34, 16, true); ws(36, 'data'); wav.setUint32(40, n * 4, true);
      for (let i = 0; i < n; i++) { wav.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true); wav.setInt16(46 + i * 4, clamp(R[i], -1, 1) * 32767, true); }
      const by = new Uint8Array(wav.buffer); let s = ''; for (let i = 0; i < by.length; i += 32768) s += String.fromCharCode.apply(null, by.subarray(i, i + 32768));
      return { b64: btoa(s), n: ev.length };
    };
    window.__seeds = SEG.map((s) => s.kind + ':' + s.seed);
    return Math.round(DUR * FPS);
  });
  const only = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : null;
  for (let i = 0; i < N; i++) {
    const url = await p.evaluate((i) => window.__frame(i), i);
    if (!only || only.includes(i)) fs.writeFileSync(path.join(tmp, 'f' + String(i).padStart(5, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('seeds', await p.evaluate(() => window.__seeds));
  if (only) { console.log('sample frames in', tmp, errs); await b.close(); return; }
  const a = await p.evaluate(() => window.__audio());
  fs.writeFileSync(path.join(tmp, 'sfx.wav'), Buffer.from(a.b64, 'base64'));
  await b.close();
  const P = (L) => ['-hide_banner', '-y', '-loglevel', 'error', '-framerate', '60', '-i', path.join(tmp, 'f%05d.jpg'), '-i', path.join(tmp, 'sfx.wav'), '-af', `loudnorm=I=-14:TP=-2:LRA=11:linear=false,alimiter=limit=${L}:level=false`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out];
  execFileSync('ffmpeg', P(0.7));
  console.log(out, N + ' frames, ' + a.n + ' sounds', errs.length ? errs : '');
})();
