#!/usr/bin/env python3
"""The game's mark: an H built from Egyptian street football - the two-brick goal of the hara, with the dribbler's
chalk line weaving between the bricks as the crossbar and the ball at its end.

  python3 harix/tools/brand/make_mark.py <out dir>

Writes mark_color.png (transparent, full colour), mark_chalk.png (white only, for painting on a pitch),
app_icon.png (512, on the asphalt disc). Every irregular detail (brick tilt, mortar, the weave of the line, chalk grain)
comes from a seed derived from the owner's nickname, so the mark is this one and no other.
"""
import hashlib
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ASPHALT = (46, 49, 56)
CHALK = (236, 235, 228)
SODIUM = (255, 159, 28)      # Cairo's sodium street lamps: the one bold colour, given to the ball and its run
BRICK = (168, 67, 43)
NILE = (31, 138, 138)

SEED = int(hashlib.sha256(b"elharif").hexdigest()[:12], 16)
S = 2048                     # drawn large, scaled down for clean edges


def brick(d, rng, cx, cy, w, h, tilt_deg, colour):
    """An upright brick: a slightly uneven quad, two mortar grooves, a chipped corner."""
    t = math.radians(tilt_deg)
    def rot(x, y):
        return (cx + x * math.cos(t) - y * math.sin(t), cy + x * math.sin(t) + y * math.cos(t))
    j = lambda: rng.uniform(-0.035, 0.035) * w
    pts = [rot(-w / 2 + j(), -h / 2 + j()), rot(w / 2 + j(), -h / 2 + j()), rot(w / 2 + j(), h / 2 + j()), rot(-w / 2 + j(), h / 2 + j())]
    d.polygon(pts, fill=colour)
    # the side the street lamp catches: a lighter strip down the left face
    lit = tuple(min(255, v + 34) for v in colour[:3]) + (255,)
    d.polygon([pts[0], rot(-w / 2 + w * 0.16, -h / 2), rot(-w / 2 + w * 0.16, h / 2), pts[3]], fill=lit)
    # the chip off one top corner, in asphalt
    c = rng.choice([0, 1])
    corner = pts[c]
    inward = rot((0.5 - c) * w * 0.55, -h / 2 + w * 0.18)
    d.polygon([corner, ((corner[0] * 2 + inward[0]) / 3, corner[1]), ((corner[0] + inward[0]) / 2, (corner[1] + inward[1]) / 2)], fill=(0, 0, 0, 0))
    # the brick's two frogs (the hollows a real brick has), as darker grooves
    for k in (-0.22, 0.22):
        a = rot(-w * 0.28, h * k)
        b = rot(w * 0.28, h * k)
        d.line([a, b], fill=tuple(max(0, v - 38) for v in colour[:3]) + (255,), width=int(w * 0.07))
    return pts


def dribble(rng, x0, x1, y, amp):
    """The dribbler's run: three sharp cut-backs (the burn past a defender, "الحرق") from one brick to the ball,
    each corner's height and place from the seed, the corners only just rounded."""
    xs = [0.0, rng.uniform(0.24, 0.3), rng.uniform(0.5, 0.56), rng.uniform(0.74, 0.8), 1.0]
    ys = [0.0, -rng.uniform(0.8, 1.0), rng.uniform(0.75, 0.95), -rng.uniform(0.3, 0.45), 0.0]
    pts = [(x0 + (x1 - x0) * u, y + amp * v) for u, v in zip(xs, ys)]
    for _ in range(2):   # Chaikin, twice: a turn of the foot, not a curve
        out = [pts[0]]
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            out += [(ax * 0.85 + bx * 0.15, ay * 0.85 + by * 0.15), (ax * 0.15 + bx * 0.85, ay * 0.15 + by * 0.85)]
        out.append(pts[-1])
        pts = out
    return pts


def chalk_line(img, pts, width, colour, rng):
    """A line that looks drawn with chalk on asphalt: grainy edge, a few gaps of dust."""
    layer = Image.new("L", img.size, 0)
    d = ImageDraw.Draw(layer)
    d.line(pts, fill=255, width=width, joint="curve")
    for p in (pts[0], pts[-1]):   # round ends only
        r = width / 2
        d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=255)
    # solid in the middle, dusty at the edge: erode a grainy copy and keep the full core
    core = layer.filter(ImageFilter.MinFilter(9))
    grain = Image.effect_noise(img.size, 90).point(lambda v: 255 if v > 95 else 0)
    edge = Image.composite(layer, Image.new("L", img.size, 0), grain)
    layer = Image.composite(core, edge, core).filter(ImageFilter.GaussianBlur(1.0))
    img.paste(Image.new("RGBA", img.size, colour + (255,)), (0, 0), layer)


def ball(d, cx, cy, r, body, seam):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=body)
    # one curved panel seam, like the cheap street ball
    d.arc((cx - r * 1.6, cy - r * 0.9, cx + r * 0.4, cy + r * 1.1), 300, 40, fill=seam, width=max(2, int(r * 0.16)))


def mark(mono=None):
    rng = random.Random(SEED)
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bw, bh = S * 0.2, S * 0.44
    lx, rx, cy = S * 0.27, S * 0.73, S * 0.5
    brick(d, rng, lx, cy, bw, bh, rng.uniform(-6, -3), (mono or BRICK) + (255,))
    brick(d, rng, rx, cy + S * 0.015, bw, bh * 0.97, rng.uniform(2, 5), (mono or BRICK) + (255,))
    run = dribble(rng, lx + bw * 0.45, rx - bw * 0.72, cy - S * 0.01, S * 0.085)
    chalk_line(img, run, int(S * 0.046), mono or SODIUM, rng)
    ex, ey = run[-1]
    ball(ImageDraw.Draw(img), ex + S * 0.04, ey, S * 0.062, (mono or SODIUM) + (255,), (ASPHALT if not mono else (0, 0, 0)) + (255,))
    return img


def app_icon():
    rng = random.Random(SEED ^ 0x5EED)
    bg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(bg)
    d.ellipse((0, 0, S - 1, S - 1), fill=ASPHALT + (255,))
    # the asphalt's grit and one worn chalk pitch line across the bottom
    grit = Image.effect_noise((S, S), 40).point(lambda v: 30 if v > 168 else 0)
    disc = Image.new("L", (S, S), 0)
    ImageDraw.Draw(disc).ellipse((0, 0, S - 1, S - 1), fill=255)
    bg.paste(Image.new("RGBA", (S, S), CHALK + (255,)), (0, 0), Image.composite(grit, Image.new("L", (S, S), 0), disc))
    chalk_line(bg, [(S * 0.12, S * 0.84), (S * 0.88, S * 0.8)], int(S * 0.012), NILE, rng)
    m = mark()
    bg.alpha_composite(m.resize((int(S * 0.84), int(S * 0.84)), Image.LANCZOS), (int(S * 0.08), int(S * 0.06)))
    bg = Image.composite(bg, Image.new("RGBA", (S, S), (0, 0, 0, 0)), disc)
    return bg


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    mark().resize((1024, 1024), Image.LANCZOS).save(out / "mark_color.png")
    mark(mono=CHALK).resize((1024, 1024), Image.LANCZOS).save(out / "mark_chalk.png")
    app_icon().resize((512, 512), Image.LANCZOS).save(out / "app_icon.png")
    print("wrote", out)
