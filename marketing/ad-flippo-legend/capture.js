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

const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/meta.json'), 'utf8'));
const COLS = ['#27d7ff','#ffb347','#8fb8ff','#ff7ac8','#3dff9a','#ff5a2a','#3fd0ff','#ffd23f','#bfe9ff','#ffb35c','#b48cff','#7dd66b'];
const WORLDS = META.worlds.map((w, i) => [w[1], 'WORLD ' + String(i + 1).padStart(2, '0'), COLS[i]]);
const ORB = [...META.worlds.map((w, i) => 'world-' + i), 'boss-niro-0', 'boss-niro-1', 'boss-niro-2', 'boss-niro-3', 'boss-niro-4', 'boss-niro-5', 'boss-tyrant-0', 'boss-tyrant-2', 'world-5', 'world-7', 'world-10', 'world-3'];
const orbVars = { speed: 1.15, background: '#05060d' }; ORB.forEach((n, i) => { orbVars['image' + (i + 1)] = '../../assets/' + n + '.png'; });
const CONFIGS = {
  portal: { file: 'blocks/wireframe-portal-title/wireframe-portal-title.html', id: 'wireframe-portal-title', from: 1.0, dur: 5.6,
    vars: { title: 'FLIPPO', replacementPhrase: 'FLIP THE WORLD', subtitle: '12 WORLDS  ·  2 BOSSES  ·  1 TAP', accent: '#ffd23f', phraseDuration: 1.4, phraseEasing: 6, settleGlitch: 0.6, burstChaos: 1.2 } },
  orbit: { file: 'blocks/carousel-orbit-2/carousel-orbit-2.html', id: 'carousel-orbit-2', from: 0, dur: 6, dsf: 2, vars: orbVars },
  cuboid: { file: 'blocks/cuboid-carousel/cuboid-carousel.html', id: 'cuboid-carousel', from: 0.0, dur: 4.8, worlds: true,
    vars: { cardsJson: JSON.stringify(WORLDS.map((w) => ({ title: w[0], category: w[1], color: w[2], pills: [] }))), heroCard: 10, count: 12, heroScale: 1.3, cameraTargetFov: 27, backdrop: '#07051a', bodyColor: '#141226', keyColor: '#d8c8ff', bottomColor: '#b45cff' } }
};

(async () => {
  const name = process.argv[2], cfg = CONFIGS[name];
  const si = process.argv.indexOf('--stills'), stills = si > 0 ? process.argv[si + 1].split(',').map(Number) : null;
  const fps = 30, n = Math.round(cfg.dur * fps);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: cfg.dsf || 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
  await p.addInitScript(({ vars, worlds, base }) => {
    window.__hfVariables = vars; window.__timelines = window.__timelines || {};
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
