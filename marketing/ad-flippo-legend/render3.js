// usage: node render2.js <gameRoot> <outPrefix> [--at f1,f2,...] [--bossPre N]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'), path = require('path');
const [root, out] = process.argv.slice(2); const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route('**/*supabase.co/**', (r) => r.abort()); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + root + '/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(async (bp) => { for (const w of [700, 800, 900]) await document.fonts.load(w + ' 100px Cairo', 'عربي'); await document.fonts.load('900 40px Cinzel', 'A'); FF.save.settings.lang = 'en'; if (bp) window.BOSS_PRE = bp; }, arg('bossPre') ? +arg('bossPre') : null);
  await p.addScriptTag({ path: path.join(__dirname, 'ad3.js') });
  const wd = path.join(__dirname, 'frames', 'wipe'); const wipe = fs.existsSync(wd) ? fs.readdirSync(wd).sort().map((f) => 'data:image/png;base64,' + fs.readFileSync(path.join(wd, f)).toString('base64')) : [];
  await p.evaluate(async (w) => { window.__WIPE = await Promise.all(w.map(async (u) => createImageBitmap(await (await fetch(u)).blob()))); }, wipe);
  const N = await p.evaluate(() => AD2.N);
  const blk = async (f) => { const m = await p.evaluate((f) => AD2.blockFor(f), f); if (!m) return null; const file = path.join(__dirname, 'frames', m[0], String(m[1]).padStart(4, '0') + '.jpg'); return fs.existsSync(file) ? fs.readFileSync(file).toString('base64') : null; };
  const at = arg('at') ? arg('at').split(',').map(Number) : null;
  let ff = null;
  if (!at) { ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', out + '.silent.mp4']); ff.stderr.on('data', (d) => process.stderr.write(d)); }
  else fs.mkdirSync(out, { recursive: true });
  const last = at ? Math.max(...at) : N - 1;
  for (let f = 0; f <= last; f++) {
    const u = await p.evaluate(async ([f, b]) => AD2.render(f, b), [f, await blk(f)]);
    const buf = Buffer.from(u.split(',')[1], 'base64');
    if (at) { if (at.includes(f)) fs.writeFileSync(path.join(out, 'f' + String(f).padStart(4, '0') + '.jpg'), buf); }
    else if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); fs.writeFileSync(out + '.cues.json', JSON.stringify(await p.evaluate(() => ({ cues: AD2.CUES, S: AD2.S, B: AD2.B, N: AD2.N, FPS: AD2.FPS })), null, 1)); }
  console.log('done', last + 1); await b.close();
})();
