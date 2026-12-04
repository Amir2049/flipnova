// usage: node cap.js <outDir> [t1,t2,...]   (no list = every frame at 30 fps)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const port = srv.address().port, out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text()); });
  await p.goto('http://127.0.0.1:' + port + '/index.html'); await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const dur = await p.evaluate(() => window.DUR); const ts = process.argv[3] ? process.argv[3].split(',').map(Number) : Array.from({ length: Math.round(dur * 30) }, (_, i) => i / 30);
  for (let i = 0; i < ts.length; i++) { await p.evaluate((t) => window.seek(t), ts[i]); await p.screenshot({ path: path.join(out, (process.argv[3] ? 't' + ts[i].toFixed(2) : String(i).padStart(4, '0')) + '.jpg'), type: 'jpeg', quality: 92 }); if (i % 60 === 0) console.log('frame', i, '/', ts.length); }
  await b.close(); srv.close(); console.log('done', ts.length);
});
