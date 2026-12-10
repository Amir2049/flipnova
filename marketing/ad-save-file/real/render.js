// usage: node render.js <gameRoot> <out.mp4|frames-dir> [--at t1,t2,...] [--bossPre N]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [root, out] = process.argv.slice(2);
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route('**/*supabase.co/**', (r) => r.abort());
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + root + '/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(async () => { await document.fonts.load('900 100px Cairo', 'عربي'); await document.fonts.load('700 100px Cairo', 'عربي'); await document.fonts.load('800 100px Cairo', 'عربي'); await document.fonts.load('900 40px Cinzel', 'A'); FF.save.settings.lang = 'en'; });
  await p.evaluate((c) => { window.AD_CFG = c; }, { bossPre: arg('bossPre') ? +arg('bossPre') : undefined });
  await p.addScriptTag({ path: process.env.AD_JS || path.join(__dirname, "ad.js") });
  const N = await p.evaluate(() => AD.frames);
  const at = arg('at') ? arg('at').split(',').map((x) => Math.round(+x * 30)) : null;
  if (at) {
    fs.mkdirSync(out, { recursive: true });
    const last = Math.max(...at);
    for (let f = 0; f <= last; f++) { const u = await p.evaluate((f) => AD.render(f), f); if (at.includes(f)) fs.writeFileSync(path.join(out, 'f' + String(f).padStart(4, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); }
  } else {
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.silent.mp4']);
    ff.stderr.on('data', (d) => process.stderr.write(d));
    for (let f = 0; f < N; f++) {
      const u = await p.evaluate((f) => AD.render(f), f);
      const ok = ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'));
      if (!ok) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write('.');
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    const sfx = await p.evaluate(() => AD.sfx);
    fs.writeFileSync(out + '.sfx.json', JSON.stringify(sfx, null, 1));
    console.log('\nframes', N, 'sfx', sfx.length);
  }
  await b.close();
})();
