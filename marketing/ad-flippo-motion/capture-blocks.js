// Capture HyperFrames registry blocks frame by frame, the way the HyperFrames renderer does:
// variables via window.__hyperframes.getVariables(), wait for __hf.buildReady, then seek the
// paused timeline in window.__timelines[id] to each time and screenshot.
// usage: node capture-blocks.js <name> [--stills t1,t2]   (configs below)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

const WORLDS = [
  ['أسطح النيون', 'WORLD 01', '#27d7ff'], ['مختبر التروس', 'WORLD 02', '#ffb347'], ['فراغ المرايا', 'WORLD 03', '#8fb8ff'],
  ['دائرة الحلوى', 'WORLD 04', '#ff7ac8'], ['آركيد الخلل', 'WORLD 05', '#3dff9a'], ['قلب البركان', 'WORLD 06', '#ff5a2a'],
  ['أعماق المحيط', 'WORLD 07', '#3fd0ff'], ['معبد السماء', 'WORLD 08', '#ffd23f'], ['القمم المتجمدة', 'WORLD 09', '#bfe9ff']
];
const PAL = '#27d7ff,#b45cff,#ffd23f,#ff3355,#7dffb2,#2a0f4a';
const CONFIGS = {
  tunnel: { file: 'blocks/gallery-tunnel/gallery-tunnel.html', id: 'gallery-tunnel', from: 1.2, dur: 3.0,
    vars: { images: WORLDS.map((w, i) => '../../assets/world-' + i + '.png').join(','), imageMix: 0.85, speed: 4.2, palette: PAL, backdrop: '#05060d', fog: 12, edgeColor: '#b45cff', edgeOpacity: 0.6 } },
  cuboid: { file: 'blocks/cuboid-carousel/cuboid-carousel.html', id: 'cuboid-carousel', from: 0.0, dur: 5.4, worlds: true,
    vars: { cardsJson: JSON.stringify(WORLDS.slice(0, 8).map((w) => ({ title: w[0], category: w[1], color: w[2], pills: [] }))), heroCard: 6, count: 8, heroScale: 1.3, cameraTargetFov: 27, backdrop: '#07051a', bodyColor: '#141226', keyColor: '#d8c8ff', bottomColor: '#b45cff' } },
  tunnel2: { file: 'blocks/gallery-tunnel/gallery-tunnel.html', id: 'gallery-tunnel', from: 6.0, dur: 3.0,
    vars: { images: WORLDS.map((w, i) => '../../assets/world-' + i + '.png').join(','), imageMix: 0.85, speed: 1.6, palette: PAL, backdrop: '#05060d', fog: 9, edgeColor: '#b45cff', edgeOpacity: 0.5 } },
  glass: { file: 'blocks/glass-shard-title/glass-shard-title.html', id: 'glass-shard-title', from: 0.4, dur: 3.0,
    vars: { headline: 'FREE. NO ADS.' } },
  logo: { file: 'blocks/extruded-logo/extruded-logo.html', id: 'extruded-logo', from: 0.0, dur: 4.2,
    vars: { text: 'FLIPPO', tagline: '', finish: 'gold', rim_color: '#b45cff', background: '#0d0620' } }
};

(async () => {
  const name = process.argv[2], cfg = CONFIGS[name];
  const si = process.argv.indexOf('--stills'), stills = si > 0 ? process.argv[si + 1].split(',').map(Number) : null;
  const fps = 30, n = Math.round(cfg.dur * fps);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
  await p.addInitScript(({ vars, worlds, base }) => {
    window.__hfVariables = vars;
    window.__hyperframes = { getVariables: () => vars };
    if (worlds) {
      const st = document.createElement('style');
      st.textContent = "@font-face{font-family:'Cairo';font-weight:200 1000;src:url(" + base + "/assets/fonts/cairo-arabic.woff2) format('woff2');unicode-range:U+0600-06FF,U+FB50-FDFF,U+FE70-FEFC}@font-face{font-family:'Cairo';font-weight:200 1000;src:url(" + base + "/assets/fonts/cairo-latin.woff2) format('woff2');unicode-range:U+0000-00FF}";
      document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
      window.__WORLD_IMG = {};
      window.__PREP = new Promise((res) => {
        document.addEventListener('DOMContentLoaded', async () => {
          await Promise.all(worlds.map((w, i) => new Promise((ok) => { const im = new Image(); im.onload = ok; im.onerror = ok; im.src = base + '/assets/world-' + i + '.png'; window.__WORLD_IMG[w[0]] = im; })));
          await document.fonts.load("900 62px Cairo", 'عالم'); await document.fonts.load("700 26px Cairo", 'WORLD');
          res();
        });
      });
    }
  }, { vars: cfg.vars, worlds: cfg.worlds ? WORLDS : null, base: 'http://127.0.0.1:' + port });
  await p.goto('http://127.0.0.1:' + port + '/' + cfg.file, { waitUntil: 'load' });
  await p.waitForFunction((id) => !!(window.__timelines && window.__timelines[id]), cfg.id, { timeout: 90000, polling: 500 });
  await p.evaluate(async () => { const r = (window.__hf && window.__hf.buildReady) || {}; await Promise.all(Object.values(r)); });
  await p.waitForTimeout(500);
  const out = path.join(ROOT, 'frames', name + (stills ? '-stills' : ''));
  fs.mkdirSync(out, { recursive: true });
  const times = stills ? stills : Array.from({ length: n }, (_, i) => cfg.from + i / fps);
  const t0 = Date.now();
  for (let i = 0; i < times.length; i++) {
    await p.evaluate(({ id, t }) => {
      const tl = window.__timelines[id];
      tl.totalTime(Math.min(t, tl.totalDuration()), false);
      window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: t } }));
    }, { id: cfg.id, t: times[i] });
    await p.screenshot({ path: path.join(out, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
  }
  console.log(name, times.length, 'frames', ((Date.now() - t0) / times.length).toFixed(0) + ' ms/frame');
  await b.close(); server.close();
})();
