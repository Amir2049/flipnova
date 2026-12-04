// 1080x1920 frame for the reel: brand bands in the safe zone (top 250 / bottom 380 kept clear of UI), transparent window for the film
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + __dirname + '/../latest/index.html'); await p.waitForTimeout(1200);
  const u = await p.evaluate(async () => { for (const w of [700, 900]) await document.fonts.load(w + ' 100px Cairo', 'عربي');
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 92px Cairo'; g.fillStyle = '#f2f4ff'; g.fillText('لعبة بضغطة واحدة', 540, 440);
    g.font = '800 58px Cairo'; g.fillStyle = '#ffd23f'; g.fillText('بتقلب الجاذبية', 540, 545);
    const y = 1372; g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(190, y, 700, 120, 26); g.fill();
    g.font = '900 64px Cairo'; g.fillStyle = '#1a0b00'; g.fillText('العب ببلاش', 540, y + 64);
    g.font = '700 44px Cairo'; g.fillStyle = '#a7aed8'; g.fillText('بدون إعلانات · على المتصفح والأندرويد', 540, y + 168);
    return c.toDataURL('image/png'); });
  fs.writeFileSync(__dirname + '/out/reel-overlay.png', Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
