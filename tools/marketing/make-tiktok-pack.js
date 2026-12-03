// FLIPNOVA — TikTok / store image pack from the REAL game (the bot plays, we freeze good moments).
// Usage: node tools/marketing/make-tiktok-pack.js <gameRoot> <outDir>
// Writes: shot1..shot6 (1080x1920 portrait screenshots), tiktok_avatar (1080x1080), tiktok_cover_update (1080x1920).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/supabase\.co/, (r) => r.abort());
  await p.goto('file://' + path.resolve(root) + '/index.html');
  await p.waitForFunction(() => window.FF && FF.UI && FF.UI.screen);
  await p.addScriptTag({ path: path.join(__dirname, 'hero-fix.js') });
  await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Bungee&display=swap' }).catch(() => {});
  await p.evaluate(() => document.fonts.load('400 100px Bungee')).catch(() => {});
  await p.waitForTimeout(800);
  const files = await p.evaluate(() => {
    FF.save.settings.lang = 'en';
    let rs = 777; Math.random = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    const COL = FF.COLORS, NIGHT = '#05060d', AR = '"Bungee", sans-serif', C = FF.C, F = FF.F;
    FF.Game.prototype.renderHUD = function () {};
    const out = {};
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

    function game(stageTest, seed) {
      const idx = FF.BOOK.stages.findIndex(stageTest);
      const g = new FF.Game({ mode: 'endless', seed, startX: idx * FF.Level.STAGE_LEN + 20, settings: Object.assign({}, FF.save.settings, { vibration: false, guides: false }), skin: 'flippo', trail: 'none', callbacks: { onEnd() {}, onEvent() {} }, seen: { all: 1 } });
      g.introT = 0; g.idx = idx; return g;
    }
    // play with the bot until want(g) is true (after a warm-up), then render the real frame
    function moment(stageTest, want, seeds) {
      let fb = null;
      for (const seed of seeds) {
        const g = game(stageTest, seed);
        for (let i = 0; i < 4000 && !g.dead; i++) {
          if (FF.Phys.botShouldFlip(g.p, g.L, g.time)) g.pendingFlip = true; g.tick(FF.STEP);
          const snap = () => { g.popups.length = 0; g.squash = 0; g.echoT = 0; const c = mk(320, 180), x = c.getContext('2d'); x.imageSmoothingEnabled = false; g.render(x); return { c, g }; };
          if (i > 150 && want(g)) return snap();
          if (!fb && i > 400 && inAir(g)) fb = snap(); // fallback: a mid-flip frame on the same stage
        }
      }
      if (fb) { const r = fb.g.rule; (out.fallbacks = out.fallbacks || []).push(String(want).slice(0, 60) + ' rule=' + JSON.stringify(r && { k: r.kind, gap: r.gap, pil: r.pil && r.pil.length, train: r.train && r.train.length, mod: fb.g.mod })); return fb; }
      throw new Error('no moment');
    }
    const spike = (g, a, b2) => g.L.near(g.p.x + a, g.p.x + b2).some((o) => /spike|saw/.test(o.t));
    const inAir = (g) => g.p.y > C + 14 && g.p.y < F - 26;

    function txt(X, s, x, y, size, color, o = {}) {
      X.save(); X.font = `400 ${size}px ${AR}`; X.textAlign = o.align || 'center'; X.textBaseline = 'middle';
      if (o.stroke) { X.lineJoin = 'round'; X.lineWidth = o.stroke; X.strokeStyle = NIGHT; X.strokeText(s, x, y); }
      X.fillStyle = color; X.fillText(s, x, y); X.restore();
    }
    function fit(X, s, max, size) { X.font = `400 ${size}px ${AR}`; while (X.measureText(s).width > max && size > 30) { size -= 4; X.font = `400 ${size}px ${AR}`; } return size; }
    function bg(X, w, h, a = '#05060d', b2 = '#2a0f4a') { const gr = X.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b2); X.fillStyle = gr; X.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { const sx = (i * 397) % w, sy = (i * 619) % h; X.fillStyle = i % 3 ? 'rgba(255,255,255,0.35)' : 'rgba(39,215,255,0.5)'; X.fillRect(sx, sy, i % 5 ? 4 : 8, i % 5 ? 4 : 8); } }
    function sign(X, w, h) { X.font = `400 34px ${AR}`; X.textAlign = 'right'; X.textBaseline = 'alphabetic'; X.fillStyle = '#ffffff'; X.fillText('AMIR', w - 44, h - 44); const aw = X.measureText('AMIR').width; X.fillStyle = COL.blue; X.fillRect(w - 44 - aw, h - 34, aw / 2, 6); X.fillStyle = COL.purple; X.fillRect(w - 44 - aw / 2, h - 34, aw / 2, 6); }
    function logo(X, cx, cy, scale) { const fw = FF.font.width('FLIPNOVA', 1); const c = mk(fw + 4, 12), x = c.getContext('2d');
      'FLIPNOVA'.split('').reduce((ox, ch, k) => { FF.font.draw(x, ch, ox, 2, { color: k >= 4 ? COL.coin : '#ffffff', outline: NIGHT }); return ox + FF.font.width(ch, 1) + 1; }, 2);
      X.imageSmoothingEnabled = false; X.drawImage(c, cx - (c.width * scale) / 2, cy - (c.height * scale) / 2, c.width * scale, c.height * scale); }
    function cube(X, skin, cx, cy, scale, face) { const c = mk(16, 20); FF.drawFlippo(c.getContext('2d'), 2, 4, { skin, face: face || 'run', foot: 1, t: 0 }); X.imageSmoothingEnabled = false; X.drawImage(c, cx - 8 * scale, cy - 10 * scale, 16 * scale, 20 * scale); }

    // ------- portrait screenshot: headline on top, a big real gameplay window, the stage name below
    function shot(name, lines, accent, m, tag, back) {
      const W = 1080, H = 1920, cv = mk(W, H), X = cv.getContext('2d'); bg(X, W, H);
      const VW = 118, pxs = FF.PLAYER_X + 6, sx = Math.max(0, Math.min(320 - VW, pxs - (back || 44))), sy = Math.max(0, Math.min(180 - VW, m.g.p.y + 6 - VW / 2)); // 150x150 window around Flippo, room ahead
      const S = 1080 / VW, gy = 560, gh = VW * S;
      X.fillStyle = accent; X.fillRect(0, gy - 14, W, gh + 28);
      X.imageSmoothingEnabled = false; X.drawImage(m.c, sx, sy, VW, VW, 0, gy, W, gh);
      // headline
      let y = 200; lines.forEach(([s, c, k]) => { const sz = fit(X, s, 960, Math.round(118 * k)); txt(X, s, W / 2, y, sz, c, { stroke: 18 }); y += sz * 1.12; });
      X.fillStyle = accent; X.fillRect(W / 2 - 160, 470, 320, 12);
      // stage label
      const by = gy + gh + 100; X.font = `400 56px ${AR}`; const lw = X.measureText(tag).width + 120;
      X.fillStyle = 'rgba(5,6,13,0.92)'; X.fillRect(W / 2 - lw / 2, by - 56, lw, 112); X.fillStyle = accent; X.fillRect(W / 2 - lw / 2, by - 56, 12, 112);
      txt(X, tag, W / 2 + 6, by, 56, '#ffffff');
      logo(X, W / 2, H - 70, 6); sign(X, W, H);
      out[name] = cv.toDataURL('image/png');
    }

    const isMod = (k) => (s) => s.mod === k;
    shot('shot1_one_tap', [['ONE TAP.', '#ffffff', 1], ['FLIP GRAVITY.', COL.blue, 1]], COL.blue,
      moment((s, i) => i === 1, (g) => inAir(g) && spike(g, 8, 70), [3, 5, 7]), 'ENDLESS RUN');
    // b67 whole game (Amir): classic stages first, the new worlds as a part of it — not an update-only set
    const byName = (n) => (s) => s.name === n;
    shot('shot2_saws', [['DODGE', '#ffffff', 0.9], ['EVERYTHING.', COL.hazard, 1]], COL.hazard,
      moment(byName('SAW FACTORY'), (g) => inAir(g) && g.L.near(g.p.x + 8, g.p.x + 60).length > 0, [11, 4, 18, 25]), 'SAW FACTORY', 60);
    shot('shot3_lava', [['EVERY STAGE', '#ffffff', 0.85], ['A NEW WORLD.', COL.coin, 1]], COL.coin,
      moment(byName('LAVA RUN'), (g) => inAir(g) && g.L.near(g.p.x + 8, g.p.x + 60).length > 0, [11, 4, 18, 25]), 'LAVA RUN', 60);
    shot('shot4_glitch', [['OUTRUN', '#ffffff', 0.9], ['THE GLITCH.', '#1aff7a', 1]], '#1aff7a',
      moment(isMod('chase'), (g) => g.rule && g.rule.kind === 'chase' && g.rule.gap < 45 && g.rule.gap > 14, [46, 11, 18, 25, 32, 4]), 'NEW: GLITCH CHASE', 70);
    shot('shot5_rescue', [['SAVE FRIENDS.', '#ffffff', 1], ['UNLOCK SKINS.', '#ff5ad1', 1]], '#ff5ad1',
      moment(isMod('rescue'), (g) => g.rule && g.rule.kind === 'rescue' && g.rule.train && g.rule.train.length >= 1, [95, 32, 11, 18, 25, 46, 4]), 'NEW: RESCUE RUN');
    shot('shot7_dark', [['FLIP TO', '#ffffff', 0.9], ['LIGHT THE DARK.', COL.blueLight, 1]], COL.blueLight,
      moment(isMod('dark'), (g) => g.rule && g.rule.kind === 'dark' && g.rule.pulse > 0.25 && g.rule.pulse < 0.5, [11, 4, 9]), 'NEW: DEEP DARK');
    shot('shot8_avalanche', [['EVERY FLIP', '#ffffff', 0.9], ['PLANTS ICE.', '#7fe8ff', 1]], '#7fe8ff',
      moment(isMod('avalanche'), (g) => g.rule && g.rule.kind === 'avalanche' && g.rule.pil && g.rule.pil.length >= 1 && g.rule.gap < 50, [11, 4, 18, 25, 32, 46]), 'NEW: AVALANCHE', 70);

    // shot 6: the promise (all true: free, no ads in the game, skins you unlock by playing)
    { const W = 1080, H = 1920, cv = mk(W, H), X = cv.getContext('2d'); bg(X, W, H);
      logo(X, W / 2, 420, 16);
      txt(X, 'FREE.', W / 2, 760, 150, COL.coin, { stroke: 22 }); txt(X, 'NO ADS.', W / 2, 930, 150, '#ffffff', { stroke: 22 });
      txt(X, 'SKINS YOU WIN BY PLAYING', W / 2, 1110, fit(X, 'SKINS YOU WIN BY PLAYING', 960, 52), COL.perfect, { stroke: 10 });
      ['flippo', 'neon', 'robo', 'cat', 'slime', 'alien', 'ninja', 'ghost', 'knight', 'sir', 'astro', 'bee'].map(FF.skinById).filter((s, i, a) => a.indexOf(s) === i).slice(0, 8)
        .forEach((s, k) => cube(X, s.id, 150 + (k % 4) * 260, 1330 + Math.floor(k / 4) * 260, 11, k % 3 ? 'run' : 'blink'));
      txt(X, '6 NEW WORLDS IN ENDLESS', W / 2, 1720, fit(X, '6 NEW WORLDS IN ENDLESS', 960, 54), '#ffffff', { stroke: 10 });
      sign(X, W, H); out.shot6_free = cv.toDataURL('image/png'); }

    // TikTok profile picture: shown as a small circle — one big hero, nothing near the corners
    { const W = 1080, cv = mk(W, W), X = cv.getContext('2d'); const gr = X.createRadialGradient(W / 2, W / 2, 60, W / 2, W / 2, 620); gr.addColorStop(0, '#4a1d80'); gr.addColorStop(1, NIGHT); X.fillStyle = gr; X.fillRect(0, 0, W, W);
      X.strokeStyle = COL.blue; X.lineWidth = 26; X.beginPath(); X.arc(W / 2, W / 2, 470, 0, Math.PI * 2); X.stroke();
      X.strokeStyle = COL.purple; X.lineWidth = 14; X.beginPath(); X.arc(W / 2, W / 2, 440, 0, Math.PI * 2); X.stroke();
      cube(X, 'flippo', W / 2, W / 2 - 30, 38, 'run');
      out.tiktok_avatar = cv.toDataURL('image/png'); }

    // TikTok cover for the whole-game trailer: classic worlds + new worlds
    { const W = 1080, H = 1920, cv = mk(W, H), X = cv.getContext('2d'); bg(X, W, H);
      const tiles = [['WARM UP', COL.blue, null], ['SAW FACTORY', COL.hazard, null], ['LAVA RUN', COL.coin, null], ['SKY TRIAL', COL.blueLight, null], ['GLITCH CHASE', '#1aff7a', 'chase'], ['RESCUE RUN', '#ff5ad1', 'rescue']];
      logo(X, W / 2, 380, 15); txt(X, 'ONE TAP. FLIP GRAVITY.', W / 2, 520, fit(X, 'ONE TAP. FLIP GRAVITY.', 960, 64), '#ffffff', { stroke: 12 });
      tiles.forEach(([nm, col, k], i) => { const m = moment(k ? isMod(k) : byName(nm), (g) => (k ? g.rule && g.rule.kind === k : true) && inAir(g), [11, 46, 32]);
        const tw = 470, th = 265, x0 = 50 + (i % 2) * 510, y0 = 610 + Math.floor(i / 2) * 330, sx = Math.max(0, FF.PLAYER_X - 40);
        const cw = 160, ch = 90, cx0 = Math.max(0, Math.min(320 - cw, FF.PLAYER_X + 6 - 40)), cy0 = Math.max(0, Math.min(180 - ch, m.g.p.y + 6 - 34)); // tight crop: Flippo big, above the label
        X.fillStyle = col; X.fillRect(x0 - 8, y0 - 8, tw + 16, th + 16); X.imageSmoothingEnabled = false; X.drawImage(m.c, cx0, cy0, cw, ch, x0, y0, tw, th);
        X.fillStyle = 'rgba(5,6,13,0.9)'; X.fillRect(x0, y0 + th - 58, tw, 58); txt(X, (k ? 'NEW: ' : '') + nm, x0 + tw / 2, y0 + th - 29, 34, col); });
      txt(X, 'FREE  •  NO ADS', W / 2, 1680, 72, COL.coin, { stroke: 12 });
      sign(X, W, H); out.tiktok_cover_game = cv.toDataURL('image/png'); }

    // TikTok cover for the update video (the important part sits in the middle 1080x1440 that the grid crops to)
    { const W = 1080, H = 1920, cv = mk(W, H), X = cv.getContext('2d'); bg(X, W, H);
      const tiles = [['chase', 'GLITCH CHASE', '#1aff7a', [46]], ['avalanche', 'AVALANCHE', '#7fe8ff', [11]], ['fireflies', 'FIREFLIES', '#d8ff5a', [11]], ['gears', 'WIND-UP', COL.coin, [25]], ['dark', 'DEEP DARK', COL.blueLight, [11]], ['rescue', 'RESCUE RUN', '#ff5ad1', [32]]];
      txt(X, 'NEW', W / 2, 330, 120, COL.coin, { stroke: 18 }); txt(X, 'WORLDS', W / 2, 470, 170, '#ffffff', { stroke: 24 });
      tiles.forEach(([k, nm, col, seeds], i) => { const m = moment(isMod(k), (g) => g.rule && g.rule.kind === k && inAir(g), seeds);
        const tw = 470, th = 265, x0 = 50 + (i % 2) * 510, y0 = 610 + Math.floor(i / 2) * 330, sx = Math.max(0, FF.PLAYER_X - 40);
        X.fillStyle = col; X.fillRect(x0 - 8, y0 - 8, tw + 16, th + 16); X.imageSmoothingEnabled = false; X.drawImage(m.c, sx, 0, 320 - sx, 180, x0, y0, tw, th);
        X.fillStyle = 'rgba(5,6,13,0.9)'; X.fillRect(x0, y0 + th - 58, tw, 58); txt(X, nm, x0 + tw / 2, y0 + th - 29, 34, col); });
      logo(X, W / 2, 1640, 12); txt(X, 'UPDATE', W / 2, 1760, 64, COL.perfect, { stroke: 12 });
      sign(X, W, H); out.tiktok_cover_update = cv.toDataURL('image/png'); }
    return out;
  });
  console.log('fallbacks', files.fallbacks || []); delete files.fallbacks;
  for (const [n, url] of Object.entries(files)) fs.writeFileSync(path.join(outDir, n + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(Object.keys(files).join(' '), errs);
  await b.close();
})();
