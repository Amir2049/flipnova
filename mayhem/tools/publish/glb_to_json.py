"""Build a page-host copy of dist/: the artifact host does not serve .glb, so each model becomes
a JSON glTF (buffer embedded as a base64 data URI) and the bundle's model paths are rewritten.
Only dist/ is touched.  python3 -I tools/publish/glb_to_json.py dist"""
import base64, json, struct, sys, pathlib, re
d = pathlib.Path(sys.argv[1])
for glb in sorted((d / 'models').glob('*.glb')):
    b = glb.read_bytes()
    magic, ver, total = struct.unpack_from('<4sII', b, 0); assert magic == b'glTF' and ver == 2
    off, js, binc = 12, None, None
    while off < total:
        ln, typ = struct.unpack_from('<I4s', b, off); chunk = b[off + 8: off + 8 + ln]; off += 8 + ln
        if typ == b'JSON': js = json.loads(chunk)
        elif typ == b'BIN\x00': binc = chunk
    if binc is not None:
        js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binc).decode()
    out = glb.with_suffix('.json'); out.write_text(json.dumps(js, separators=(',', ':'))); glb.unlink()
    print(glb.name, '->', out.name, out.stat().st_size)
for js in (d / 'assets').glob('*.js'):
    s = js.read_text(); n = re.sub(r'(\w+)\.glb\b', r'\1.json', s)
    if n != s: js.write_text(n); print('patched', js.name)
