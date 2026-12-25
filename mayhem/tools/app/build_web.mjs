// The game without a server, from the same source as the published site:
//   node tools/app/build_web.mjs --file out.html      everything inside one .html that opens with a double click
//   node tools/app/build_web.mjs --www dir            a plain folder, for the Android app (build_apk.sh)
// Online both meet players of the site, and share the site's link. All three carry a name made from the source (tools/
// source_name.mjs) and only play with the same name: rebuild them together.
import { build } from 'vite'; import { sourceName } from '../source_name.mjs'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { packed } from '../squeeze.mjs'; import { unused } from '../unused.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, root = path.resolve(import.meta.dirname, '../..'), P = path.join(root, 'public');
const site = arg('site', 'https://amir2049.github.io/flipnova/play/'), version = process.env.VITE_SOURCE ||= sourceName();
let hits = 0; const swap = (code, a, b) => { if (!code.includes(a)) throw new Error('not found: ' + a); hits++; return code.replace(a, () => b); };
const r = await build({ root, base: './', logLevel: 'error', build: { write: false, assetsInlineLimit: 1e8, cssCodeSplit: false, target: 'es2022', chunkSizeWarningLimit: 9000, rolldownOptions: { input: path.join(root, 'index.html'), output: { codeSplitting: false } } },
  plugins: [{ name: 'no-server', enforce: 'pre', transform(code, id) { if (id.endsWith('ui/onlineUi.js')) return swap(code, 'new URL(location.href)', `new URL(${JSON.stringify(site)})`); } }] });
const js = r.output.filter((f) => f.type === 'chunk'); if (hits !== 1 || js.length !== 1) throw new Error(`patched ${hits}, ${js.length} chunks`);
const css = r.output.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n'), files = [], old = /^models\/(proto\/|titan\.glb|relampago\.glb)/;
(function walk(d) { for (const e of fs.readdirSync(path.join(P, d), { withFileTypes: true })) { const f = d ? d + '/' + e.name : e.name; if (e.isDirectory()) walk(f); else if (!old.test(f) && !unused(f)) files.push(f); } })('');
const small = async (f) => { const b = fs.readFileSync(path.join(P, f)); return f.endsWith('.glb') ? packed(f.slice(7), b) : b; };      // the models packed and zipped, as on the site
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script type="module"[^]*?<\/script>/, ''), put = (a, b) => html.replace('</head>', () => a + '\n</head>').replace('</body>', () => b + '\n</body>');
const N = 'node_modules/', notices = ['third_party/BALLISTICA_LICENSE.txt', N + 'three/LICENSE', N + '@dimforge/rapier3d-compat/LICENSE', N + 'peerjs/LICENSE', N + 'meshoptimizer/LICENSE.md', N + '@fontsource/nunito/LICENSE', N + '@fontsource/lilita-one/LICENSE', ...fs.readdirSync(path.join(root, 'third_party/ode'), { recursive: true }).filter((f) => /licen[sc]e[^/]*$/i.test(f)).map((f) => 'third_party/ode/' + f)]
  .filter((f) => fs.statSync(path.join(root, f)).isFile()).map((f) => `===== ${f.replace(N, '')} =====\n\n${fs.readFileSync(path.join(root, f), 'utf8')}`).join('\n\n');

if (arg('www')) {
  const out = path.resolve(arg('www')); fs.mkdirSync(out, { recursive: true }); for (const f of files) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), await small(f)); }
  fs.writeFileSync(path.join(out, 'game.js'), js[0].code); fs.writeFileSync(path.join(out, 'game.css'), css); fs.writeFileSync(path.join(out, 'THIRD_PARTY_NOTICES.txt'), notices);
  fs.writeFileSync(path.join(out, 'index.html'), put('<link rel="stylesheet" href="game.css">', '<script>if (window.App) navigator.share = (d) => { App.share((d.text || \'\') + \'\\n\' + d.url); return Promise.resolve(); };</script>\n<script type="module" src="game.js"></script>')); console.log(out, files.length + 4, 'files, version', version);
}
if (arg('file')) {
  const data = []; for (const f of files) data.push(`<script type="text/plain" data-f="${f}">${(f.endsWith('.glb') ? await small(f) : zlib.gzipSync(fs.readFileSync(path.join(P, f)), { level: 9 })).toString('base64')}</script>`);
  const shim = `{ const own = window.fetch.bind(window), type = (f) => f.endsWith('.json') ? 'application/json' : f.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream', M = new Map([...document.querySelectorAll('script[data-f]')].map((s) => [s.dataset.f, s]));
window.fetch = async (r, o) => { const u = decodeURIComponent(String(r?.url ?? r)); if (!/^(blob|data|https?):/.test(u)) for (const [f, s] of M) if (u === f || u.endsWith('/' + f)) {
  const t = atob(s.textContent), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
  const d = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return new Response(d, { status: 200, headers: { 'Content-Type': type(f), 'Content-Length': String(d.byteLength) } }); } return own(r, o); }; }`;
  // the game itself is zipped too: opened here and started as a module
  const start = `(async () => { const t = atob(document.getElementById('game-code').textContent), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); const s = document.createElement('script'); s.type = 'module'; s.textContent = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); document.body.append(s); })();`;
  const out = path.resolve(arg('file')), t = put(`<script type="text/plain" id="third-party-notices">\n${notices.replaceAll('</script', '<\\/script')}\n</script>\n<style>${css.replaceAll('</style', '<\\/style')}</style>`, `${data.join('\n')}\n<script>${shim}</script>\n<script type="text/plain" id="game-code">${zlib.gzipSync(js[0].code, { level: 9 }).toString('base64')}</script>\n<script>${start}</script>`);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, t); console.log(out, (t.length / 1e6).toFixed(1) + ' MB,', files.length, 'files inside, version', version);
}
