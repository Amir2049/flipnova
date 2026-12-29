# Packs the photographed sources (tools/photo_fetch.py) into the few pictures the game carries: python3 -I tools/photo_pack.py SRC models/photo
#   face_a  8 house fronts, colour            face_d  the same: normal x, normal y, roughness (0 = metal and glass: smooth), alpha: lit windows (from .25 up)
#   ground_a 8 surfaces, colour               ground_d the same: normal x, normal y, roughness, alpha: metal
#   sky     the upper half of a clear day with some clouds, square root of light / 6
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
FACE = ["Facade019B", "Facade024B", "Facade025B", "Facade023B", "Facade021B", "Facade002", "Facade019A", "Facade009"]
GROUND = ["concrete_floor_worn_001", "concrete_wall_008", "corrugated_iron_02", "metal_plate_02", "blue_metal_plate", "gravel_concrete", "denim_fabric_06", "fabric_leather_01"]
def im(d, k, size, grey=False):
    p = f"{src}/{d}/{k}.jpg"
    if not os.path.exists(p): return None
    return np.asarray(Image.open(p).convert("L" if grey else "RGB").resize((size, size), Image.LANCZOS), dtype=np.float32) / 255
def sheet(name, L, size, get, mode):
    o = np.zeros((size * 2, size * 4, len(mode)), np.float32)
    for i, d in enumerate(L): y, x = i // 4, i % 4; o[y * size:(y + 1) * size, x * size:(x + 1) * size] = get(d)
    Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype(np.uint8), mode).save(f"{out}/{name}.webp", quality=84, method=6, exact=True); print(name, o.shape, os.path.getsize(f"{out}/{name}.webp") // 1024, "KB")
def cool(d):      # nothing brown: what is warm loses its colour, dark walls get a little light
    c = im(d, "a", 1024); g = c @ np.array([.3, .59, .11], np.float32); warm = np.clip((c[..., 0] - c[..., 2]) * 4, 0, 1)[..., None]; k = c * (1 - .8 * warm) + g[..., None] * np.array([.94, 1., 1.10], np.float32) * .8 * warm
    return k * np.clip(.34 / max(.05, float(g.mean())), .75, 1.6)
def face_d(d):
    n = im(d, "n", 512); r = im(d, "r", 512, True); m = im(d, "m", 512, True); e = im(d, "e", 512); e = np.zeros_like(r) if e is None else e.max(-1)
    return np.dstack([n[..., 0], n[..., 1], r if m is None else r * (1 - .3 * m), .25 + .75 * e])
def ground_d(d):
    n = im(d, "n", 512); r = im(d, "r", 512, True); m = im(d, "m", 512, True)
    return np.dstack([n[..., 0], n[..., 1], r, np.full_like(r, .25) if m is None else .25 + .75 * m])
sheet("face_a", FACE, 1024, cool, "RGB"); sheet("face_d", FACE, 512, face_d, "RGBA"); sheet("ground_a", GROUND, 1024, cool, "RGB"); sheet("ground_d", GROUND, 512, ground_d, "RGBA")
def hdr(p):
    b = open(p, "rb"); assert b.readline().startswith(b"#?")
    while b.readline().strip(): pass
    q = b.readline().split(); h, w = int(q[1]), int(q[3]); raw = np.frombuffer(b.read(), np.uint8); o = np.zeros((h, w, 4), np.uint8); i = 0
    for y in range(h):
        i += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(raw[i]); i += 1
                if n > 128: o[y, x:x + n - 128, c] = raw[i]; i += 1; x += n - 128
                else: o[y, x:x + n, c] = raw[i:i + n]; i += n; x += n
    return o[..., :3].astype(np.float32) * np.exp2(o[..., 3:].astype(np.float32) - 136)
s = hdr(f"{src}/kloofendal_48d_partly_cloudy_puresky_4k.hdr"); h = s.shape[0]; s = s[:h // 2 + h // 32]; print("sky mean", s.mean(), "99.9%", np.percentile(s, 99.9)); s = s / s.mean() * .80
Image.fromarray((np.sqrt(np.clip(s / 6, 0, 1)) * 255 + .5).astype(np.uint8)).save(f"{out}/sky.webp", quality=97, method=6); print("sky", s.shape, os.path.getsize(f"{out}/sky.webp") // 1024, "KB")
