"""HARIX touch controls: one texture atlas the phone overlay draws from (opengl_renderer3d.cpp, ZfDrawTouchOverlay).

  python3 harix/tools/ui/make_controls.py <out.png> [preview.png]

4 x 4 cells of 256 px, drawn at 4x and scaled down so every edge is smooth:
  0 pass  1 shoot  2 lob/cross  3 through   4 sprint  5 skill  6 switch  7 press
  8 slide 9 team press 10 keeper out 11 (free) 12 stick base 13 stick knob
Each button is a dark glass disc with a chalk ring, a white icon and its Arabic name; the overlay lights the ring
in the button's colour while it is held. Our own drawing, no third-party art.
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[3]
FONT = str(ROOT / "assets/fonts/Changa-AFC.ttf")
CELL, SS = 256, 4
C = CELL * SS
WHITE = (247, 244, 236, 255)

# (cell, Arabic label, accent rgb) - the accent is only used for the preview; the game tints the ring itself
BUTTONS = [
    (0, "تمرير", (72, 190, 110)),
    (1, "شوت", (255, 158, 28)),
    (2, "عرضية", (40, 168, 168)),
    (3, "بينية", (120, 150, 255)),
    (4, "جري", (230, 230, 230)),
    (5, "مهارة", (214, 92, 255)),
    (6, "تبديل", (230, 230, 230)),
    (7, "ضغط", (72, 190, 110)),
    (8, "زحلقة", (200, 70, 50)),
    (9, "ضغط جماعي", (255, 158, 28)),
    (10, "الحارس", (40, 168, 168)),
]


def line(d, pts, w):
    d.line(pts, fill=WHITE, width=w, joint="curve")
    r = w // 2
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - r, y - r, x + r, y + r), fill=WHITE)


def arrow_head(d, tip, ang, size):
    a1, a2 = ang + math.radians(150), ang - math.radians(150)
    d.polygon([tip, (tip[0] + size * math.cos(a1), tip[1] + size * math.sin(a1)),
               (tip[0] + size * math.cos(a2), tip[1] + size * math.sin(a2))], fill=WHITE)


def ball(d, cx, cy, r, w):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=WHITE, width=w)
    # pentagon patch in the middle
    pts = [(cx + r * .42 * math.cos(math.radians(-90 + 72 * i)), cy + r * .42 * math.sin(math.radians(-90 + 72 * i)))
           for i in range(5)]
    d.polygon(pts, fill=WHITE)
    for x, y in pts:
        ex, ey = cx + (x - cx) * 2.3, cy + (y - cy) * 2.3
        d.line([(x, y), (ex, ey)], fill=WHITE, width=w // 2)


def icon(d, k, cx, cy, s):
    """s = icon half-size in pixels (4x space)."""
    w = int(s * .17)
    if k == 0:   # pass: a ball sent along the ground
        line(d, [(cx - s, cy + s * .25), (cx + s * .75, cy + s * .25)], w)
        arrow_head(d, (cx + s * 1.05, cy + s * .25), 0, s * .55)
        d.ellipse((cx - s * 1.05, cy - s * .55, cx - s * .45, cy + s * .05), fill=WHITE)
    elif k == 1:  # shoot: ball with speed lines
        ball(d, cx + s * .35, cy, s * .62, w)
        for i, dy in enumerate((-.45, 0, .45)):
            x0 = cx - s * (1.1 - .15 * abs(i - 1))
            line(d, [(x0, cy + s * dy), (cx - s * .45, cy + s * dy)], int(w * .8))
    elif k == 2:  # lob / cross: an arc over a line
        pts = [(cx - s + 2 * s * t, cy + s * .55 - math.sin(math.pi * t) * s * 1.25) for t in [i / 30 for i in range(28)]]
        line(d, pts, w)
        arrow_head(d, (cx + s, cy + s * .55), math.radians(60), s * .55)
        d.line([(cx - s * 1.1, cy + s * .85), (cx + s * 1.1, cy + s * .85)], fill=WHITE, width=int(w * .5))
    elif k == 3:  # through ball: arrow splitting two defenders
        for dx in (-.55, .55):
            d.ellipse((cx + s * dx - s * .2, cy - s * .2 - s * .7, cx + s * dx + s * .2, cy + s * .2 - s * .7), fill=WHITE)
        line(d, [(cx, cy + s * 1.0), (cx, cy - s * .55)], w)
        arrow_head(d, (cx, cy - s * 1.15), -math.pi / 2, s * .55)
    elif k == 4:  # sprint: double chevron
        for dx in (-.45, .35):
            line(d, [(cx + s * (dx - .35), cy - s * .75), (cx + s * (dx + .35), cy), (cx + s * (dx - .35), cy + s * .75)], w)
    elif k == 5:  # skill: a ball rolled round a spiral
        pts = []
        for i in range(60):
            t = i / 59 * 3.4 * math.pi
            r = s * (.15 + .75 * i / 59)
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
        line(d, pts, int(w * .8))
        d.ellipse((cx - s * .22, cy - s * .22, cx + s * .22, cy + s * .22), fill=WHITE)
    elif k == 6:  # switch: two arrows chasing round
        for a0 in (0, math.pi):
            pts = [(cx + s * .8 * math.cos(a0 + t), cy + s * .8 * math.sin(a0 + t)) for t in [i / 20 * 2.3 for i in range(21)]]
            line(d, pts, w)
            ae = a0 + 2.3
            arrow_head(d, (cx + s * .8 * math.cos(ae + .25), cy + s * .8 * math.sin(ae + .25)), ae + math.pi / 2, s * .5)
    elif k == 7:  # press: two arrows closing on a ball
        d.ellipse((cx - s * .3, cy - s * .3, cx + s * .3, cy + s * .3), fill=WHITE)
        for sgn in (-1, 1):
            line(d, [(cx + sgn * s * 1.15, cy), (cx + sgn * s * .62, cy)], w)
            arrow_head(d, (cx + sgn * s * .45, cy), math.pi if sgn > 0 else 0, s * .45)
    elif k == 8:  # slide: a low sweep along the ground with a strike
        pts = [(cx - s * 1.05 + 2.1 * s * t, cy - s * .7 + s * 1.3 * t * t) for t in [i / 20 for i in range(21)]]
        line(d, pts, w)
        d.line([(cx - s * 1.1, cy + s * .82), (cx + s * 1.1, cy + s * .82)], fill=WHITE, width=int(w * .55))
        d.ellipse((cx + s * .55, cy + s * .05, cx + s * 1.05, cy + s * .55), fill=WHITE)
    elif k == 9:  # team press: three arrows converging
        d.ellipse((cx - s * .25, cy - s * .25, cx + s * .25, cy + s * .25), fill=WHITE)
        for a in (math.radians(-90), math.radians(30), math.radians(150)):
            p0 = (cx + s * 1.15 * math.cos(a), cy + s * 1.15 * math.sin(a))
            p1 = (cx + s * .62 * math.cos(a), cy + s * .62 * math.sin(a))
            line(d, [p0, p1], int(w * .85))
            arrow_head(d, (cx + s * .42 * math.cos(a), cy + s * .42 * math.sin(a)), a + math.pi, s * .42)
    elif k == 10:  # keeper out: a glove (palm + fingers) leaping forward
        d.rounded_rectangle((cx - s * .55, cy - s * .05, cx + s * .45, cy + s * .85), radius=int(s * .25), fill=WHITE)
        for i in range(4):
            x = cx - s * .5 + i * s * .26
            d.rounded_rectangle((x, cy - s * .8 + abs(i - 1.5) * s * .12, x + s * .2, cy + s * .1), radius=int(s * .1), fill=WHITE)
        d.rounded_rectangle((cx + s * .42, cy - s * .05, cx + s * .78, cy + s * .25), radius=int(s * .12), fill=WHITE)


def disc(img, cx, cy, r):
    """Dark glass: a soft shadow, a translucent body, a chalk ring and a faint highlight on top."""
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((cx - r, cy - r + r * .06, cx + r, cy + r + r * .06), fill=(0, 0, 0, 120))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(r * .08)))
    d = ImageDraw.Draw(img)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(18, 24, 22, 150))
    hl = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(hl).ellipse((cx - r * .82, cy - r * .92, cx + r * .82, cy + r * .1), fill=(255, 255, 255, 22))
    img.alpha_composite(hl)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(247, 244, 236, 215), width=int(r * .06))


def label(d, text, cx, y, size):
    f = ImageFont.truetype(FONT, size, layout_engine=ImageFont.Layout.RAQM)
    bb = d.textbbox((0, 0), text, font=f, direction="rtl", language="ar")
    tw = bb[2] - bb[0]
    d.text((cx - tw / 2 - bb[0], y), text, font=f, fill=WHITE, direction="rtl", language="ar")


def cell(k):
    img = Image.new("RGBA", (C, C), (0, 0, 0, 0))
    cx = cy = C / 2
    r = C * .46
    if k == 12:  # stick base: a ring with four direction ticks
        d = ImageDraw.Draw(img)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(18, 24, 22, 90), outline=(247, 244, 236, 170), width=int(r * .035))
        d.ellipse((cx - r * .62, cy - r * .62, cx + r * .62, cy + r * .62), outline=(247, 244, 236, 60), width=int(r * .02))
        for a in range(4):
            ang = a * math.pi / 2
            tip = (cx + r * .9 * math.cos(ang), cy + r * .9 * math.sin(ang))
            arrow_head(d, tip, ang, r * .12)
        return img
    if k == 13:  # stick knob: a solid chalk disc with a soft edge
        disc(img, cx, cy, r * .95)
        d = ImageDraw.Draw(img)
        d.ellipse((cx - r * .55, cy - r * .55, cx + r * .55, cy + r * .55), fill=(247, 244, 236, 200))
        return img
    names = {b[0]: b[1] for b in BUTTONS}
    if k not in names:
        return img
    disc(img, cx, cy, r)
    d = ImageDraw.Draw(img)
    icon(d, k, cx, cy - r * .16, r * .36)
    label(d, names[k], cx, cy + r * .3, int(r * (.2 if len(names[k]) > 6 else .25)))
    return img


def main():
    out = Path(sys.argv[1])
    atlas = Image.new("RGBA", (CELL * 4, CELL * 4), (0, 0, 0, 0))
    for k in range(16):
        atlas.alpha_composite(cell(k).resize((CELL, CELL), Image.LANCZOS), ((k % 4) * CELL, (k // 4) * CELL))
    out.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(out)
    if len(sys.argv) > 2:   # preview on a grass-ish background
        pv = Image.new("RGBA", atlas.size, (46, 96, 52, 255))
        pv.alpha_composite(atlas)
        pv.convert("RGB").save(sys.argv[2])


if __name__ == "__main__":
    main()
