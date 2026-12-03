// FLIPNOVA — banner pack from the REAL game (the bot plays).
// Usage: node tools/marketing/make-banner-pack.js <gameRoot> <outDir>
// Static: key art 1920x1080, X/Twitter header 1500x500, YouTube banner 2560x1440 (logo inside the 1546x423 safe area),
//         Google Play feature graphic 1024x500.  Animated: 1500x500 banner (MP4 + GIF), 9 s, six worlds, real gameplay.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.resolve(outDir), '.anim-'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/supabase\.co/, (r) => r.abort());
  await p.goto('file://' + path.resolve(root) + '/index.html');
  await p.waitForFunction(() => window.FF && FF.UI && FF.UI.screen);
  await p.addScriptTag({ path: path.join(__dirname, 'hero-fix.js') });
  await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Bungee&display=swap' }).catch(() => {});
  await p.evaluate(() => document.fonts.load('400 100px Bungee')).catch(() => {});
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    FF.save.settings.lang = 'en';
    let rs = 4242; Math.random = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    const COL = FF.COLORS, NIGHT = '#05060d', AR = '"Bungee", sans-serif', C = FF.C, F = FF.F;
    FF.Game.prototype.renderHUD = function () {};
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const clamp = (v, a = 0, b2 = 1) => Math.min(b2, Math.max(a, v)), spring = (k) => (k >= 1 ? 1 : 1 - Math.exp(-7 * k) * Math.cos(11 * k));

    function game(idx, seed) {
      const g = new FF.Game({ mode: 'endless', seed, startX: idx * FF.Level.STAGE_LEN + 20, settings: Object.assign({}, FF.save.settings, { vibration: false, guides: false }), skin: 'flippo', trail: 'none', callbacks: { onEnd() {}, onEvent() {} }, seen: { all: 1 } });
      g.introT = 0; return g;
    }
    const step = (g) => { if (FF.Phys.botShouldFlip(g.p, g.L, g.time)) g.pendingFlip = true; g.tick(FF.STEP); };
    const gc = mk(320, 180), G = gc.getContext('2d'); G.imageSmoothingEnabled = false;
    const shot = (g) => { g.popups.length = 0; g.squash = 0; g.echoT = 0; G.clearRect(0, 0, 320, 180); g.render(G); return gc; };

    function txt(X, s, x, y, size, color, o = {}) {
      X.save(); X.font = `400 ${size}px ${AR}`; X.textAlign = o.align || 'center'; X.textBaseline = 'middle'; X.globalAlpha = o.alpha == null ? 1 : o.alpha;
      if (o.stroke) { X.lineJoin = 'round'; X.lineWidth = o.stroke; X.strokeStyle = NIGHT; X.strokeText(s, x, y); }
      X.fillStyle = color; X.fillText(s, x, y); X.restore();
    }
    // the FLIPNOVA wordmark in the game's own pixel font: FLIP white, NOVA yellow; t animates a letter wave
    function logo(X, cx, cy, scale, t) {
      const word = 'FLIPNOVA', adv = word.split('').map((ch) => FF.font.width(ch, 1) + 1), fw = adv.reduce((a, v) => a + v, 0) + 2;
      const c = mk(fw + 2, 16), x = c.getContext('2d'); let ox = 2;
      word.split('').forEach((ch, k) => { const dy = t == null ? 0 : Math.round(-2 * Math.max(0, Math.sin(t * 5 - k * 0.55)) ); FF.font.draw(x, ch, ox, 4 + dy, { color: k >= 4 ? COL.coin : '#ffffff', outline: NIGHT }); ox += adv[k]; });
      X.imageSmoothingEnabled = false; X.drawImage(c, Math.round(cx - (c.width * scale) / 2), Math.round(cy - (c.height * scale) / 2), c.width * scale, c.height * scale);
      return c.width * scale;
    }
    function sign(X, w, h, sz) { sz = sz || 30; X.font = `400 ${sz}px ${AR}`; X.textAlign = 'right'; X.textBaseline = 'alphabetic'; X.fillStyle = '#ffffff'; X.fillText('AMIR', w - sz, h - sz * 0.9); const aw = X.measureText('AMIR').width; X.fillStyle = COL.blue; X.fillRect(w - sz - aw, h - sz * 0.65, aw / 2, sz / 6); X.fillStyle = COL.purple; X.fillRect(w - sz - aw / 2, h - sz * 0.65, aw / 2, sz / 6); }

    // side layout (wide banners): gameplay fills the right, the brand panel sits on the left over a fade
    function side(X, W, H, frame, t, o = {}) {
      const s = H / (F - C + 12), gw = 320 * s, fx = W * 0.5, gx = fx - (FF.PLAYER_X + 6) * s, gy = H / 2 - ((C + F) / 2) * s; // Flippo sits at the middle, the road ahead fills the right
      X.fillStyle = NIGHT; X.fillRect(0, 0, W, H);
      X.imageSmoothingEnabled = false; X.drawImage(frame, gx, gy, gw, 180 * s);
      const pw = fx - 26 * s, gr = X.createLinearGradient(0, 0, fx - 10 * s, 0);
      gr.addColorStop(0, 'rgba(5,6,13,1)'); gr.addColorStop(0.62, 'rgba(5,6,13,0.94)'); gr.addColorStop(1, 'rgba(5,6,13,0)'); X.fillStyle = gr; X.fillRect(0, 0, fx - 10 * s, H);
      const cx = pw * 0.5, k = o.intro == null ? 1 : o.intro;
      const lw = logo(X, cx, H * 0.36, Math.floor((pw * 0.82) / 62), t);
      X.fillStyle = COL.blue; X.fillRect(cx - lw * 0.45 * k, H * 0.54, lw * 0.45 * k, Math.max(4, H * 0.012)); X.fillStyle = COL.purple; X.fillRect(cx, H * 0.54, lw * 0.45 * k, Math.max(4, H * 0.012));
      const ts = Math.round(Math.min(H * 0.085, pw * 0.07)); txt(X, 'ONE TAP. FLIP GRAVITY.', cx, H * 0.66, ts, '#ffffff', { stroke: ts * 0.22 });
      txt(X, 'FREE  •  NO ADS', cx, H * 0.79, Math.round(ts * 0.78), COL.perfect, { stroke: ts * 0.18 });
      if (o.tag) txt(X, o.tag, W - 22, 34, Math.round(H * 0.05), o.tagCol || '#ffffff', { align: 'right', stroke: 8 });
      sign(X, W, H, Math.round(H * 0.05));
    }
    // full layout (16:9): gameplay full-bleed, logo over a top fade, tagline at the bottom
    function full(X, W, H, frame, t, o = {}) {
      const s = Math.max(W / 320, H / 180), gw = 320 * s, gh = 180 * s; X.imageSmoothingEnabled = false; X.drawImage(frame, (W - gw) / 2, (H - gh) / 2, gw, gh);
      const ly = o.logoY || H * 0.24, band = o.band || H * 0.5;
      let gr = X.createLinearGradient(0, ly - band / 2, 0, ly + band / 2); gr.addColorStop(0, 'rgba(5,6,13,0)'); gr.addColorStop(0.25, 'rgba(5,6,13,0.86)'); gr.addColorStop(0.75, 'rgba(5,6,13,0.86)'); gr.addColorStop(1, 'rgba(5,6,13,0)'); X.fillStyle = gr; X.fillRect(0, ly - band / 2, W, band);
      const lw = logo(X, W / 2, ly - band * 0.08, o.logoScale || Math.floor(W / 120), t);
      { const hs = Math.round((o.logoScale || Math.floor(W / 120)) * 1.35), c = mk(16, 20); FF.drawFlippo(c.getContext('2d'), 2, 4, { skin: 'flippo', face: 'joy', foot: 1 }); X.imageSmoothingEnabled = false; // the hero, big, beside the wordmark
        const hx = W / 2 - lw / 2 - 17 * hs, hy = ly - band * 0.08 - 10 * hs + Math.round(Math.sin((t || 0) * 6) * hs); X.drawImage(c, hx, hy, 16 * hs, 20 * hs); }
      const ts = o.ts || Math.round(W * 0.03); txt(X, 'ONE TAP. FLIP GRAVITY.', W / 2, ly + band * 0.24, ts, '#ffffff', { stroke: ts * 0.22 });
      X.fillStyle = COL.blue; X.fillRect(W / 2 - lw * 0.4, ly + band * 0.11, lw * 0.4, 8); X.fillStyle = COL.purple; X.fillRect(W / 2, ly + band * 0.11, lw * 0.4, 8);
      sign(X, W, H, o.sign || Math.round(H * 0.035));
    }

    // worlds for the pack — the whole game (b67, Amir): classic stages first, then two of the new worlds
    const pick = (test) => FF.BOOK.stages.findIndex(test), named = (n) => pick((s) => s.name === n);
    const WORLDS = [
      { idx: 1, seed: 3, tag: 'ENDLESS', col: COL.blue },
      { idx: named('SAW FACTORY'), seed: 11, tag: 'SAW FACTORY', col: COL.hazard },
      { idx: named('LAVA RUN'), seed: 11, tag: 'LAVA RUN', col: COL.coin },
      { idx: pick((s) => s.mod === 'chase'), seed: 46, tag: 'NEW: GLITCH CHASE', col: '#1aff7a' },
      { idx: named('SKY TRIAL'), seed: 11, tag: 'SKY TRIAL', col: COL.blueLight },
      { idx: pick((s) => s.mod === 'rescue'), seed: 95, tag: 'NEW: RESCUE RUN', col: '#ff5ad1' }
    ];
    // a good still: Flippo mid-flip with a hazard ahead
    function still(w, minI) { const g = game(w.idx, w.seed); for (let i = 0; i < 4000 && !g.dead; i++) { step(g); if (i > (minI || 300) && g.p.y > C + 18 && g.p.y < F - 30 && g.L.near(g.p.x + 10, g.p.x + 90).some((o) => /spike|saw/.test(o.t))) break; } return shot(g); }

    window.__static = () => {
      const out = {};
      const a = mk(1920, 1080); full(a.getContext('2d'), 1920, 1080, still(WORLDS[0]), null); out.keyart_1920x1080 = a.toDataURL('image/png');
      const x = mk(1500, 500); side(x.getContext('2d'), 1500, 500, still(WORLDS[1]), null); out.header_x_1500x500 = x.toDataURL('image/png');
      const y = mk(2560, 1440); full(y.getContext('2d'), 2560, 1440, still(WORLDS[0], 1200), null, { logoY: 680, band: 440, logoScale: 16, ts: 62, sign: 40 }); out.youtube_banner_2560x1440 = y.toDataURL('image/png');
      const f = mk(1024, 500); side(f.getContext('2d'), 1024, 500, still(WORLDS[3]), null); out.feature_graphic_1024x500 = f.toDataURL('image/png');
      return out;
    };

    // animated: 9 s at 30 fps, a world every 1.5 s with a 3-frame glitch cut, letters wave, real bot gameplay underneath
    const AW = 1500, AH = 500, FPS = 30, per = 45, N = per * WORLDS.length; // 9 s, six worlds
    const runs = WORLDS.map((w) => { const g = game(w.idx, w.seed); for (let i = 0; i < 360; i++) step(g); return g; });
    const av = mk(AW, AH), AX = av.getContext('2d'), tc = mk(AW, AH), TX = tc.getContext('2d');
    window.__anim = (i) => {
      const wi = Math.floor(i / per) % WORLDS.length, w = WORLDS[wi], g = runs[wi], f = i % per;
      for (let k = 0; k < 2; k++) step(g); // 30 fps out, game at 60
      if (g.dead) { runs[wi] = game(w.idx, w.seed + 1); for (let k = 0; k < 360; k++) step(runs[wi]); }
      side(AX, AW, AH, shot(runs[wi]), i / FPS, { tag: w.tag, tagCol: w.col, intro: spring(clamp(f / 12)) });
      if (f < 3) { // glitch cut
        TX.globalCompositeOperation = 'copy'; TX.drawImage(av, 0, 0); TX.globalCompositeOperation = 'source-over';
        for (let k = 0; k < 7; k++) { const y0 = ((k * 97 + i * 31) % AH), h = 16 + ((k * 53 + i) % 60), dx = (((k * 37 + i * 11) % 120) - 60) * (3 - f); AX.drawImage(tc, 0, y0, AW, h, dx, y0, AW, h); if (k % 3 === 0) { AX.globalAlpha = 0.45; AX.fillStyle = [COL.blue, COL.purple, w.col][k % 3]; AX.fillRect((k * 211) % AW, y0, 220, h * 0.4); AX.globalAlpha = 1; } }
      }
      return av.toDataURL('image/png');
    };
    window.__N = N;
  });
  const st = await p.evaluate(() => window.__static());
  for (const [n, url] of Object.entries(st)) fs.writeFileSync(path.join(outDir, n + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  const N = await p.evaluate(() => window.__N);
  for (let i = 0; i < N; i++) { const url = await p.evaluate((i) => window.__anim(i), i); fs.writeFileSync(path.join(tmp, 'a' + String(i).padStart(4, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64')); }
  await b.close();
  const mp4 = path.join(outDir, 'animated_banner_1500x500.mp4'), gif = path.join(outDir, 'animated_banner_750x250.gif');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(tmp, 'a%04d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(tmp, 'a%04d.png'), '-vf', 'fps=20,scale=750:250:flags=neighbor,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', '-loop', '0', gif]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(Object.keys(st).join(' '), 'animated mp4 + gif', errs);
})();
