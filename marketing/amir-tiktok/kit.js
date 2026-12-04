// Amir — TikTok creator kit, drawn with the game engine's own pixel font and the "AMIR ♔" (emperor) skin.
// Outputs: avatar.png, avatar-name.png, wordmark.png, cover-*.png, endcard.png, brand-sheet.png, intro frames.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'out'; fs.mkdirSync(OUT + '/intro', { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); await p.route('**/*supabase.co/**', (r) => r.abort());
  await p.goto('file:///tmp/claude-0/s/142319115971/scratchpad/latest/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(async () => { for (const w of [700, 800, 900]) await document.fonts.load(w + ' 100px Cairo', 'عربي'); });
  const files = await p.evaluate(() => {
    const INK = '#05060d', GOLD = '#ffd23f', PU = '#b45cff', CY = '#27d7ff', RE = '#ff3355', TX = '#f2f4ff';
    const res = {}; const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
    let sd = 3; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    function bg(g, w, h, cx, cy) {
      const r = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75); r.addColorStop(0, '#2b1456'); r.addColorStop(0.55, '#120a26'); r.addColorStop(1, INK); g.fillStyle = r; g.fillRect(0, 0, w, h);
      // pixel stars
      for (let i = 0; i < w * h / 9000; i++) { const s = rnd() < 0.15 ? 8 : 4; g.fillStyle = ['#ffffff', GOLD, PU, CY][Math.floor(rnd() * 4)]; g.globalAlpha = 0.25 + rnd() * 0.5; g.fillRect(Math.floor(rnd() * w / 4) * 4, Math.floor(rnd() * h / 4) * 4, s, s); } g.globalAlpha = 1;
    }
    function glow(g, cx, cy, r, col, a) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, col.replace(')', ',' + a + ')').replace('rgb', 'rgba')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); }
    // sprite: 20x24 canvas, body 12x12 at (4,6) → centre of body at (10,12)
    const king = (g, cx, cy, s, face) => FF.drawFlippoBig(g, Math.round(cx - 10 * s), Math.round(cy - 12 * s), s, { skin: 'emperor', face: face || 'focus', t: 0 });
    function word(g, text, cx, y, sc, col, bars) {
      const w = FF.font.width(text, sc); g.save(); g.shadowColor = 'rgba(255,210,63,0.55)'; g.shadowBlur = sc * 4; FF.font.draw(g, text, Math.round(cx - w / 2), y, { scale: sc, color: col, outline: INK }); g.restore();
      if (bars) { const bw = w * 0.46, by = y + 9 * sc; g.fillStyle = CY; g.fillRect(cx - bw, by, bw, sc * 0.67); g.fillStyle = PU; g.fillRect(cx, by, bw, sc * 0.67); }
      return w;
    }
    function txt(g, s, x, y, size, col, weight) { g.save(); g.font = (weight || 900) + ' ' + size + 'px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillText(s, x + size * 0.04, y + size * 0.05); g.fillStyle = col; g.fillText(s, x, y); g.restore(); }
    function pill(g, s, cx, cy, size, bgc, fg) { g.save(); g.font = '900 ' + size + 'px Cairo'; const w = g.measureText(s).width + size * 1.1, h = size * 1.5; g.fillStyle = bgc; g.fillRect(cx - w / 2, cy - h / 2, w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cx - w / 2, cy + h / 2 - 8, w, 8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = fg; g.fillText(s, cx, cy + 2); g.restore(); }
    const save = (n, c) => { res[n] = c.toDataURL('image/png'); };

    // 1) avatar (circle-safe): the king, big, gold glow
    { const [c, g] = mk(1080, 1080); bg(g, 1080, 1080, 540, 520); glow(g, 540, 560, 460, 'rgb(255,210,63)', 0.28); king(g, 540, 590, 34, 'focus'); save('avatar', c); }
    // 2) avatar with the name
    { const [c, g] = mk(1080, 1080); bg(g, 1080, 1080, 540, 460); glow(g, 540, 430, 400, 'rgb(255,210,63)', 0.25); king(g, 540, 440, 25, 'focus'); word(g, 'AMIR', 540, 770, 22, GOLD, true); save('avatar-name', c); }
    // 3) wordmark (transparent)
    { const [c, g] = mk(1600, 520); king(g, 230, 250, 15); word(g, 'AMIR', 960, 150, 40, GOLD, true); save('wordmark', c); }
    // 4) covers (9:16): one per series, the same frame every time so the profile grid reads as one brand
    const covers = [['devlog', 'DEVLOG #01', 'بعمل لعبة', 'في 7 أيام', GOLD], ['newgame', 'لعبة جديدة', 'FLIPNOVA', 'اقلب الجاذبية', CY], ['bts', 'ورا الكواليس', 'إزاي بعمل', 'الشخصيات؟', PU]];
    for (const [n, tag, l1, l2, col] of covers) {
      const [c, g] = mk(1080, 1920); bg(g, 1080, 1920, 540, 820);
      g.fillStyle = col; g.fillRect(0, 0, 1080, 14); g.fillRect(0, 1906, 1080, 14);
      word(g, 'AMIR', 540, 300, 12, GOLD, true);
      pill(g, tag, 540, 520, 64, col, INK);
      if (n === 'newgame') { const sc = 18, tw = FF.font.width('FLIPNOVA', sc), x0 = 540 - tw / 2, fw = 4 * 6 * sc; g.save(); g.shadowColor = 'rgba(180,92,255,0.6)'; g.shadowBlur = 60; FF.font.draw(g, 'FLIP', x0, 700, { scale: sc, color: '#ffffff', outline: INK }); FF.font.draw(g, 'NOVA', x0 + fw, 700, { scale: sc, color: GOLD, outline: INK }); g.restore(); } else txt(g, l1, 540, 760, 150, TX);
      txt(g, l2, 540, n === 'newgame' ? 1000 : 960, n === 'newgame' ? 110 : 150, col);
      glow(g, 540, 1420, 380, 'rgb(255,210,63)', 0.22); king(g, 540, 1440, 22, n === 'devlog' ? 'focus' : 'joy');
      save('cover-' + n, c);
    }
    // 5) end card
    { const [c, g] = mk(1080, 1920); bg(g, 1080, 1920, 540, 760); glow(g, 540, 760, 420, 'rgb(255,210,63)', 0.3); king(g, 540, 780, 26, 'joy');
      word(g, 'AMIR', 540, 1180, 18, GOLD, true); txt(g, 'تابعني عشان تشوف ألعابي الجاية', 540, 1500, 70, TX); pill(g, 'FOLLOW +', 540, 1680, 70, GOLD, INK); save('endcard', c); }
    // 6) intro sting frames (1080x1920, 45 frames): the crown drops, the king lands with a squash, AMIR slams under him
    for (let f = 0; f < 45; f++) {
      const [c, g] = mk(1080, 1920); bg(g, 1080, 1920, 540, 900); sd = 3 + f % 3;
      const k = Math.min(1, f / 10), fy = -500 + (900 + 500) * k * k, land = f - 10;
      const sq = land >= 0 ? 1 - 0.25 * Math.exp(-land / 3) * Math.cos(land * 0.9) : 1;
      if (land >= 0) glow(g, 540, 880, 380 + land * 6, 'rgb(255,210,63)', 0.3 * Math.min(1, land / 4));
      g.save(); g.translate(540, 900 + 12 * 24); g.scale(1 / sq, sq); g.translate(-540, -(900 + 12 * 24)); king(g, 540, Math.min(fy, 900), 24, 'focus'); g.restore();
      const w = f - 16; if (w >= 0) { const s = 1 + 0.6 * Math.exp(-w / 2.5); g.save(); g.translate(540, 1420); g.scale(s, s); g.translate(-540, -1420); word(g, 'AMIR', 540, 1340, 20, GOLD, w > 3); g.restore(); }
      if (f === 10 || f === 16) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, 1080, 1920); }
      res['intro/' + String(f).padStart(3, '0')] = c.toDataURL('image/png');
    }
    // 7) brand sheet
    { const [c, g] = mk(1920, 1080); g.fillStyle = INK; g.fillRect(0, 0, 1920, 1080); bg(g, 760, 1080, 380, 480);
      glow(g, 380, 470, 330, 'rgb(255,210,63)', 0.3); king(g, 380, 480, 22); word(g, 'AMIR', 380, 800, 14, GOLD, true);
      g.font = '900 64px Cairo'; g.fillStyle = TX; g.textAlign = 'left'; g.fillText('Amir — Brand', 840, 130);
      g.font = '700 34px Cairo'; g.fillStyle = '#a7aed8'; g.fillText('TikTok creator kit · pixel king · game dev', 840, 185);
      [[INK, 'INK #05060d'], [GOLD, 'GOLD #ffd23f'], [PU, 'PURPLE #b45cff'], [CY, 'CYAN #27d7ff'], [RE, 'RED #ff3355']].forEach(([col, n], i) => { g.fillStyle = col; g.fillRect(840 + i * 200, 250, 170, 170); g.strokeStyle = '#2a2f55'; g.lineWidth = 3; g.strokeRect(840 + i * 200, 250, 170, 170); g.fillStyle = TX; g.font = '700 22px Cairo'; g.fillText(n, 840 + i * 200, 455); });
      g.fillStyle = TX; g.font = '800 34px Cairo'; g.fillText('Logo / titles: the game pixel font', 840, 560); FF.font.draw(g, 'AMIR FLIPNOVA', 840, 590, { scale: 6, color: GOLD, outline: INK });
      g.font = '800 34px Cairo'; g.fillStyle = TX; g.fillText('Arabic text: Cairo 900', 840, 740); g.font = '900 72px Cairo'; g.fillStyle = GOLD; g.direction = 'rtl'; g.textAlign = 'right'; g.fillText('بعمل ألعاب بإيدي', 1840, 840);
      g.direction = 'ltr'; g.textAlign = 'left'; g.font = '700 28px Cairo'; g.fillStyle = '#a7aed8'; g.fillText('Mascot: the "AMIR ♔" skin from FLIPNOVA · gold on deep purple', 840, 960);
      save('brand-sheet', c); }
    return res;
  });
  for (const [n, u] of Object.entries(files)) fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  console.log(Object.keys(files).length); await b.close();
})();
