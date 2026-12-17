"""Silhouette metrics for mizan/cast-readability.mjs output.  python3 -I mizan/cast_metrics.py [out/cast]
Per character: silhouette size in game pixels. Per pair: IoU of the silhouettes normalised to the same
height (lower = easier to tell apart). Also writes readability_sheet.png (game pixels, 4x)."""
import json, sys
from PIL import Image, ImageDraw
D = sys.argv[1] if len(sys.argv) > 1 else 'out/cast'
R = json.load(open(f'{D}/rects.json'))
px = lambda im: list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())
def masks(tag):
    sil = Image.open(f'{D}/silhouette_{tag}.png').convert('L'); col = Image.open(f'{D}/game_{tag}.png').convert('RGB'); out = []
    for r in R[tag]:
        x0, y0, x1, y1 = r['rect']; box = (x0 - 12, y0 - 12, x1 + 12, y1 + 12)
        m = sil.crop(box).point(lambda v: 255 if v < 100 else 0); bb = m.getbbox()
        out.append((r['name'], m.crop(bb), col.crop(box).crop(bb)))
    return out
def norm(m):
    w = max(1, round(m.size[0] * 64 / m.size[1])); C = Image.new('L', (128, 64), 0); C.paste(m.resize((w, 64)), ((128 - w) // 2, 0)); return [v > 127 for v in px(C)]
res = {}
for tag in ('close', 'wide'):
    M = masks(tag); N = [(n, norm(m)) for n, m, _ in M]
    res[tag] = {'size': {n: list(m.size) for n, m, _ in M}, 'iou': {}}
    for i in range(len(N)):
        for j in range(i + 1, len(N)):
            a, b = N[i][1], N[j][1]
            res[tag]['iou'][f'{N[i][0]} | {N[j][0]}'] = round(sum(x and y for x, y in zip(a, b)) / sum(x or y for x, y in zip(a, b)), 2)
    if tag == 'close':
        S = 4; W = sum(m.size[0] * S + 20 for _, m, _ in M) + 20; H = max(m.size[1] for _, m, _ in M) * S * 2 + 60
        sheet = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(sheet); x = 20
        for n, m, c in M:
            sheet.paste(c.resize((c.size[0] * S, c.size[1] * S), Image.NEAREST), (x, 10))
            sm = Image.new('RGB', m.size, 'white'); sm.paste((0, 0, 0), mask=m)
            sheet.paste(sm.resize((m.size[0] * S, m.size[1] * S), Image.NEAREST), (x, 20 + c.size[1] * S)); d.text((x, H - 22), n, fill=(0, 0, 0)); x += m.size[0] * S + 20
        sheet.save(f'{D}/readability_sheet.png')
json.dump(res, open(f'{D}/metrics.json', 'w'), indent=1)
print(json.dumps(res, indent=1))
