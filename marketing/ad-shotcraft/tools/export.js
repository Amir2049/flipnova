// exports the game's own pixel font glyphs and skin sprites (as pixel grids) to JSON
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const GAME = path.resolve(__dirname, '../../latest'), HERE = __dirname;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/export.html' ? path.join(HERE, 'export.html') : path.join(GAME, u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/export.html');
  const out = await p.evaluate(() => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!.,-+/?%&*><#';
    const glyphs = {};
    for (const ch of chars) { const c = document.createElement('canvas'); c.width = 6; c.height = 7; const g = c.getContext('2d'); FF.font._raw(g, ch, 0, 0, 1, '#fff');
      const d = g.getImageData(0, 0, 5, 7).data; const rows = []; for (let y = 0; y < 7; y++) { let s = ''; for (let x = 0; x < 5; x++) s += d[(y * 5 + x) * 4 + 3] > 128 ? '#' : '.'; rows.push(s); } glyphs[ch] = rows; }
    const skins = [];
    for (const k of FF.SKINS) { const c = document.createElement('canvas'); c.width = 28; c.height = 32; const g = c.getContext('2d'); FF.drawFlippo(g, 4, 6, { skin: k.id, t: 0 });
      const d = g.getImageData(0, 0, 28, 32).data; const px = [];
      for (let y = 0; y < 32; y++) for (let x = 0; x < 28; x++) { const i = (y * 28 + x) * 4; if (d[i + 3] > 100) px.push([x, y, '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')]); }
      skins.push({ id: k.id, name: k.name, unlock: k.unlock || '', body: k.body, glow: k.glow || '', px }); }
    return { glyphs, skins };
  });
  fs.writeFileSync(path.join(HERE, '../src/data/pixels.json'), JSON.stringify(out));
  const ok = out.skins.filter((s) => !['owner', 'soon', 'code'].includes(s.unlock));
  console.log('glyphs', Object.keys(out.glyphs).length, 'skins', out.skins.length, 'obtainable', ok.length, 'sample px', out.skins[0].px.length);
  const xs = out.skins[0].px.map((p) => p[0]), ys = out.skins[0].px.map((p) => p[1]); console.log('bbox', Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
  await b.close(); srv.close();
});
