#!/usr/bin/env python3
"""python3 tools/one_file.py out/web out/THREADBREAK.html : the web export as ONE html that opens with a double click (no server)."""
import sys, gzip, base64, re, os
src, out = sys.argv[1:3]
rd = lambda n: open(os.path.join(src, n), 'rb').read()
b64 = lambda b: base64.b64encode(b).decode()
html = rd('index.html').decode(); js = rd('index.js').decode()
files = {n: b64(gzip.compress(rd(n), 9)) for n in ('index.wasm', 'index.pck')}
work = {n: b64(rd(n)) for n in ('index.audio.worklet.js', 'index.audio.position.worklet.js')}
shim = """
<script>
(() => {   // the page has no server behind it: what the engine asks for comes out of this file
  const F = window.__F = {}, real = window.fetch ? window.fetch.bind(window) : null, W = {};
  const bytes = (id) => { const s = atob(document.getElementById(id).textContent), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  const name = (u) => String(u && u.url || u).split(/[?#]/)[0].split('/').pop();
  window.fetch = (u, o) => { const n = name(u); if (!document.getElementById('f:' + n)) return real(u, o);
    const st = new Blob([bytes('f:' + n)]).stream().pipeThrough(new DecompressionStream('gzip'));
    return Promise.resolve(new Response(st, { status: 200, headers: { 'Content-Type': n.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' } })); };
  if (location.protocol === 'file:' && navigator.serviceWorker) { ServiceWorkerContainer.prototype.getRegistration = () => Promise.resolve(undefined); }
  if (window.AudioWorklet) { const add = AudioWorklet.prototype.addModule; AudioWorklet.prototype.addModule = function (u, o) { const n = name(u); if (!document.getElementById('f:' + n)) return add.call(this, u, o); return add.call(this, 'data:text/javascript;base64,' + document.getElementById('f:' + n).textContent, o); }; }
})();
</script>
"""
data = ''.join('<script type="text/plain" id="f:%s">%s</script>\n' % kv for kv in {**files, **work}.items())
assert '</script' not in js.lower()
i = html.index('<script src="index.js"></script>')
html = html[:i] + data + shim + '<script>' + js + '</script>' + html[i + len('<script src="index.js"></script>'):]
html = html.replace('"ensureCrossOriginIsolationHeaders":true', '"ensureCrossOriginIsolationHeaders":false')
for n in ('index.png', 'index.icon.png', 'index.apple-touch-icon.png'):
    if os.path.exists(os.path.join(src, n)): html = html.replace('"%s"' % n, '"data:image/png;base64,%s"' % b64(rd(n)))
open(out, 'w').write(html); print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')
