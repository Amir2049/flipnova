# Pixel-art previewer: renders sprites.json frames at native and 8x over the game's backgrounds.
import json, sys
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'sprites.json'))
PAL = {k: v for k, v in D['palette'].items()}
def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def frame_img(rows, outline=True):
    h = len(rows); w = max(len(r) for r in rows)
    g = [list(r.ljust(w, '.')) for r in rows]
    im = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0)); px = im.load()
    for y in range(h):
        for x in range(w):
            c = g[y][x]
            if c != '.': px[x + 1, y + 1] = hexrgb(PAL[c][0]) + (255,)
    if outline:
        for y in range(h + 2):
            for x in range(w + 2):
                if px[x, y][3]: continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    gx, gy = x - 1 + dx, y - 1 + dy
                    if 0 <= gx < w and 0 <= gy < h and g[gy][gx] != '.' and len(PAL[g[gy][gx]]) > 1:
                        px[x, y] = hexrgb(PAL[g[gy][gx]][1]) + (255,); break
    return im
def build(name, spec):
    rows = []
    for part in spec:
        if isinstance(part, dict):   # overlay a part onto rows already placed (non-'.' pixels win)
            for j, line in enumerate(D['parts'][part['over']]):
                y = part['y'] + j
                while len(rows) <= y: rows.append('')
                base = list(rows[y].ljust(max(len(rows[y]), len(line)), '.'))
                for i, ch in enumerate(line):
                    if ch != '.': base[i] = ch
                rows[y] = ''.join(base)
        else: rows += D['parts'][part] if isinstance(part, str) else part
    return rows
if __name__ == '__main__':
    out = sys.argv[2] if len(sys.argv) > 2 else 'preview.png'
    names = [n for n in D['frames']]
    ims = [frame_img(build(n, D['frames'][n])) for n in names]
    S = 8; cw = max(i.width for i in ims) * S + 16; ch = max(i.height for i in ims) * S + 40
    bgs = [(13, 16, 32), (58, 63, 85), (26, 50, 56), (60, 22, 14)]
    sheet = Image.new('RGB', (cw * len(ims), ch * 2 + 120), (20, 18, 26)); d = ImageDraw.Draw(sheet)
    for i, (n, im) in enumerate(zip(names, ims)):
        for row, bg in enumerate(bgs[:2]):
            x0, y0 = i * cw, row * ch
            sheet.paste(Image.new('RGB', (cw, ch), bg), (x0, y0))
            big = im.resize((im.width * S, im.height * S), Image.NEAREST)
            sheet.paste(big, (x0 + 8, y0 + 8), big)
        d.text((i * cw + 6, ch * 2 + 4), n, fill=(240, 230, 210))
        for k, bg in enumerate(bgs):   # native 1x and 3x thumbnails on each zone colour
            x0, y0 = i * cw + 6 + k * 30, ch * 2 + 24
            sheet.paste(Image.new('RGB', (28, 32), bg), (x0, y0)); sheet.paste(im, (x0 + 2, y0 + 2), im)
            sm = im.resize((im.width * 3, im.height * 3), Image.NEAREST)
    sheet.save(out); print('ok', len(ims), 'frames')
