"""Draws the pitch markings texture (media/textures/pitch/overlay.png) from the Laws of
the Game, with nothing else on it.

The overlay the engine came with carried a 4chan board crest over the centre circle
(which it hid), lines in lavender (158,130,180) rather than white - under a brighter
sun they read purple, then blue - and a touchline drawn for a 106 m pitch while the
engine plays on 105 x 68 (gametypes.hpp).

Mapping (proceduralpitch.cpp): texture u = (x / pitchFullHalfW) * 0.5 + 0.5, v likewise
with pitchFullHalfH; the texture spans the full 120 x 80 m including the rim, so a
metre is a different number of pixels across than down and circles are ellipses here.

    make_pitch_overlay.py --out overlay.png [--size 4096x2048] [--line 0.12]
"""

import argparse

import numpy as np
from PIL import Image, ImageDraw

HALF_W, HALF_H = 52.5, 34.0          # gametypes.hpp pitchHalfW / pitchHalfH
FULL_HALF_W, FULL_HALF_H = 60.0, 40.0  # pitchFullHalfW / pitchFullHalfH
LINE = 0.12                          # m; Law 1: no wider than 12 cm
SS = 2                               # supersampling, for smooth edges
COLOUR = (246, 246, 240)             # painted white
ALPHA = 0.92


def markings():
    """Every line as ('line', x0, y0, x1, y1) or ('arc', cx, cy, r, a0, a1) in metres
    (angles in degrees, 0 along +x), or ('dot', cx, cy, r)."""
    m = []
    w, h = HALF_W, HALF_H
    m += [("line", -w, -h, w, -h), ("line", -w, h, w, h),  # touchlines
          ("line", -w, -h, -w, h), ("line", w, -h, w, h),  # goal lines
          ("line", 0, -h, 0, h),                           # halfway
          ("arc", 0, 0, 9.15, 0, 360), ("dot", 0, 0, 0.11)]
    for s in (-1, 1):
        gx = s * w
        for depth, half in ((16.5, 20.16), (5.5, 9.16)):  # penalty area, goal area
            ix = gx - s * depth
            m += [("line", gx, -half, ix, -half), ("line", gx, half, ix, half), ("line", ix, -half, ix, half)]
        spot = gx - s * 11.0
        m.append(("dot", spot, 0, 0.11))
        # the arc of radius 9.15 about the spot, only outside the penalty area
        a = np.degrees(np.arccos((16.5 - 11.0) / 9.15))
        centre = 180.0 if s > 0 else 0.0
        m.append(("arc", spot, 0, 9.15, centre - a, centre + a))
        for cy in (-h, h):  # corner arcs, radius 1 m, inside the field
            start = {(1, -1): 90, (1, 1): 180, (-1, -1): 0, (-1, 1): 270}[(s, int(np.sign(cy)))]
            m.append(("arc", gx, cy, 1.0, start, start + 90))
    return m


def draw(width, height, line=LINE):
    sx = width * SS / (2 * FULL_HALF_W)   # px per metre across
    sy = height * SS / (2 * FULL_HALF_H)  # px per metre down
    px = lambda x, y: ((x + FULL_HALF_W) * sx, (y + FULL_HALF_H) * sy)
    mask = Image.new("L", (width * SS, height * SS), 0)
    d = ImageDraw.Draw(mask)
    lw = max(1, int(round(line * (sx + sy) / 2)))
    for item in markings():
        kind = item[0]
        if kind == "line":  # a rectangle the line's width around it, capped so corners close
            _, x0, y0, x1, y1 = item
            (ax, ay), (bx, by) = px(x0, y0), px(x1, y1)
            hx, hy = line / 2 * sx, line / 2 * sy
            d.rectangle([min(ax, bx) - hx, min(ay, by) - hy, max(ax, bx) + hx, max(ay, by) + hy], fill=255)
        elif kind == "arc":
            _, cx, cy, r, a0, a1 = item
            c = px(cx, cy)
            # PIL strokes an arc inward from its box, so grow the box by half a line
            # to keep the line centred on the radius
            ox, oy = r * sx + lw / 2, r * sy + lw / 2
            d.arc([c[0] - ox, c[1] - oy, c[0] + ox, c[1] + oy], a0, a1, fill=255, width=lw)
        else:
            _, cx, cy, r = item
            c = px(cx, cy)
            d.ellipse([c[0] - r * sx, c[1] - r * sy, c[0] + r * sx, c[1] + r * sy], fill=255)
    mask = mask.resize((width, height), Image.LANCZOS)
    alpha = (np.asarray(mask, np.float32) * ALPHA).astype(np.uint8)
    rgba = np.zeros((height, width, 4), np.uint8)
    rgba[..., :3] = COLOUR
    rgba[..., 3] = alpha
    return Image.fromarray(rgba, "RGBA")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", required=True)
    ap.add_argument("--size", default="4096x2048")
    ap.add_argument("--line", type=float, default=LINE, help="line width in metres")
    a = ap.parse_args(argv)
    w, h = (int(v) for v in a.size.split("x"))
    draw(w, h, a.line).save(a.out, optimize=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
