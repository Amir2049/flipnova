"""Pack the one-chunk build (dist-single/) into ONE html file that opens by double-click (file://):
script and styles inline, fonts as data URIs, and every file the game fetch()es (models, sounds,
ode.wasm) embedded as base64 behind a small fetch() shim.
  npx vite build --config tools/publish/vite.single.config.js
  python3 -I tools/publish/single_html.py dist-single out/ProjectMayhem.html"""
import base64, json, pathlib, re, sys
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
html = (src / 'index.html').read_text()
MIME = {'.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg',
        '.json': 'application/json', '.wasm': 'application/wasm'}
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()

css_tag = re.search(r'<link rel="stylesheet"[^>]*href="\./([^"]+)"[^>]*>', html)
css = (src / css_tag[1]).read_text()
css = re.sub(r'url\(\.?/?(assets/)?([^)"\']+\.(?:woff2?|png|svg))\)',
             lambda m: f"url(data:{MIME.get(pathlib.Path(m[2]).suffix, 'application/octet-stream')};base64,{b64(src / 'assets' / m[2])})", css)
html = html.replace(css_tag[0], '<style>' + css + '</style>')

js_tag = re.search(r'<script type="module"[^>]*src="\./([^"]+)"[^>]*></script>', html)
js = (src / js_tag[1]).read_text().replace('</script', '<\\/script')
files = {}
# lookdev-only models the game never fetches: the static prototypes and the first two wrestlers
SKIP = {'models/relampago.glb', 'models/titan.glb'}
for d in ('models', 'audio', 'ode'):
    for p in sorted((src / d).rglob('*')):
        k = p.relative_to(src).as_posix()
        if p.is_file() and k not in SKIP and not k.startswith('models/proto/'):
            files[k] = [MIME.get(p.suffix, 'application/octet-stream'), b64(p)]
shim = """<script>
// every game file is inside this page: answer the game's fetch() from here, so it runs from a plain file
(() => {
  const F = %s, real = window.fetch ? window.fetch.bind(window) : null, cache = {};
  const bytes = (k) => cache[k] || (cache[k] = Uint8Array.from(atob(F[k][1]), (c) => c.charCodeAt(0)));
  window.fetch = (input, init) => {
    const u = String(input && input.url || input).split(/[?#]/)[0];
    const k = Object.keys(F).find((key) => u === key || u.endsWith('/' + key));
    if (k) return Promise.resolve(new Response(bytes(k), { status: 200, headers: { 'Content-Type': F[k][0] } }));
    return real ? real(input, init) : Promise.reject(new Error('offline: ' + u));
  };
})();
</script>""" % json.dumps(files, separators=(',', ':'))
html = html.replace(js_tag[0], shim + '\n<script type="module">' + js + '</script>')
html = re.sub(r'<link rel="modulepreload"[^>]*>', '', html)
dst.parent.mkdir(parents=True, exist_ok=True); dst.write_text(html)
print(dst, round(dst.stat().st_size / 1e6, 1), 'MB,', len(files), 'files inside')
