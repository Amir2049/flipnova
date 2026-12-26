#!/usr/bin/env python3
"""python3 tools/one_file.py out/web out/THREADBREAK.html : the web export as ONE html that opens with a double click (no server)."""
import sys, base64, re, os, subprocess
src, out = sys.argv[1:3]
rd = lambda n: open(os.path.join(src, n), 'rb').read()
b64 = lambda b: base64.b64encode(b).decode()
def brotli(b):   # a third smaller than gzip for the engine; node does the work (about 80 s for the engine, so it is kept until the engine changes)
    import hashlib; keep = os.path.join(os.path.dirname(out) or '.', '.br', hashlib.sha256(b).hexdigest()[:24])
    if not os.path.exists(keep):
        os.makedirs(os.path.dirname(keep), exist_ok=True)
        js_ = "const z=require('zlib'),c=z.constants,b=require('fs').readFileSync(0);process.stdout.write(z.brotliCompressSync(b,{params:{[c.BROTLI_PARAM_QUALITY]:11,[c.BROTLI_PARAM_LGWIN]:24,[c.BROTLI_PARAM_SIZE_HINT]:b.length}}))"
        o = subprocess.run(['node', '-e', js_], input=b, capture_output=True, check=True).stdout; open(keep + '.t', 'wb').write(o); os.rename(keep + '.t', keep)
    return open(keep, 'rb').read()
html = rd('index.html').decode(); js = rd('index.js').decode()
files = {n: b64(brotli(rd(n))) for n in ('index.wasm', 'index.pck')}
work = {n: b64(rd(n)) for n in ('index.audio.worklet.js', 'index.audio.position.worklet.js')}
vend = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor/unbrotli.js")).read()
assert "</script" not in vend.lower()
shim = "<script>" + vend + "</script>" + """
<script>
(() => {   // the page has no server behind it: what the engine asks for comes out of this file
  const F = window.__F = {}, real = window.fetch ? window.fetch.bind(window) : null, W = {};
  const bytes = (id) => { const s = atob(document.getElementById(id).textContent), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  const name = (u) => String(u && u.url || u).split(/[?#]/)[0].split('/').pop();
  window.fetch = (u, o) => { const n = name(u); if (!document.getElementById('f:' + n)) return real(u, o);
    let st; try { st = new Blob([bytes('f:' + n)]).stream().pipeThrough(new DecompressionStream('brotli')); } catch (e) { st = window.__unbr(bytes('f:' + n)); }   // most browsers cannot do brotli by themselves yet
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
