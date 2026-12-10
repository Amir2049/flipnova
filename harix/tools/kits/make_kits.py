"""Original kits for the teams in the engine database that have none (they play in plain white or black).

Each team gets a home kit (_kit_01), an away kit (_kit_02) and a keeper kit (_gk), drawn on the engine's
1024 x 1024 kit layout (database template_kit.png): shirt front on the left half, shirt back on the right half,
sleeves along the top band, shorts under the shirt bodies, socks along the bottom left. Colours come from the
team's own colour1 / colour2 in the database; the pattern is picked from the team name, so a team keeps its
kit between runs. Nothing is copied from a real club: patterns are generic (stripes, hoops, halves, sash...)
and the crest is a plain shield with the team's initial.

    python3 make_kits.py <databases/default> [--force] [--preview sheet.png]

--force redraws only kits this tool drew; a team's own kits are never overwritten.
"""
import argparse
import hashlib
import os
import sqlite3

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

N = 1024
SHIRT_Y1 = 420          # shirt bodies end, shorts begin
SHORTS_Y1 = 580
SOCKS = ((6, 584, 272, 768), (284, 584, 552, 768))
BODIES = ((104, 404), (616, 916))            # shirt body columns: front, back
COLLARS = (256, 768)                          # collar centres along the top edge
PATTERNS = ("stripes", "hoops", "halves", "sash", "pinstripes", "chevron", "panels", "gradient")
KEEPER = [(40, 200, 120), (150, 60, 190), (250, 200, 40), (30, 170, 200), (230, 90, 40)]
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def rgb(v, fallback):
    if not v:
        return fallback
    v = v.strip()
    if v.startswith("#"):
        return tuple(int(v[i:i + 2], 16) for i in (1, 3, 5))
    return tuple(int(float(x)) for x in v.split(","))


def mix(a, b, t):
    return tuple(int(round(x * (1 - t) + y * t)) for x, y in zip(a, b))


def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def trim_for(base, accent):
    """a trim colour that reads against the base: the accent if it differs enough, else white or near black"""
    if abs(lum(base) - lum(accent)) > 60:
        return accent
    return (245, 245, 245) if lum(base) < 128 else (20, 20, 24)


def fabric(seed):
    """knit texture: fine vertical ribs and weave noise, about +-5% brightness"""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N]
    ribs = 0.025 * np.sin(x * 2 * np.pi / 3.0) + 0.012 * np.sin(y * 2 * np.pi / 5.0)
    noise = rng.normal(0, 0.018, (N, N))
    folds = 0.035 * np.sin(x / 37.0 + np.sin(y / 61.0) * 2.0) * np.sin(y / 83.0)
    shade = -0.06 * (y / N)
    return 1.0 + ribs + noise + folds + shade


def pattern_mask(kind, seed):
    """1 where the second colour goes, over the whole sheet (only the shirt band uses it)"""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    xl = x % 512                                   # front and back share the same design
    if kind == "stripes":
        w = 300 / 7
        return ((xl - 104) // w % 2 == 1).astype(float)
    if kind == "hoops":
        return ((y - 150) // 52 % 2 == 1).astype(float)
    if kind == "halves":
        return (xl > 256).astype(float)
    if kind == "sash":
        d = (xl - 104) + (y - 150) * 0.9
        return ((d > 120) & (d < 210)).astype(float)
    if kind == "pinstripes":
        return (((xl - 104) % 28) < 3).astype(float)
    if kind == "chevron":
        v = 230 + 70 - np.abs(xl - 256) * 0.55
        return ((y > v - 30) & (y < v + 30)).astype(float)
    if kind == "gradient":
        return np.clip((y - 150) / 300.0, 0, 1) ** 1.5
    return np.zeros((N, N))                        # panels: colour only on the sides, drawn later


def draw_kit(base, accent, kind, seed, initial):
    trim = trim_for(base, accent)
    m = pattern_mask(kind, seed)
    img = np.empty((N, N, 3))
    for c in range(3):
        img[..., c] = base[c] * (1 - m) + accent[c] * m
    # shorts and socks in their own colours: shorts take the accent on a dark or light base, socks the base
    shorts = accent if kind in ("panels", "gradient") else mix(base, (15, 15, 20) if lum(base) > 90 else (240, 240, 240), 0.15)
    img[SHIRT_Y1:SHORTS_Y1] = shorts
    for x0, y0, x1, y1 in SOCKS:
        img[y0:y1, x0:x1] = base
    img = np.clip(img * fabric(seed)[..., None], 0, 255).astype(np.uint8)
    im = Image.fromarray(img, "RGB")
    d = ImageDraw.Draw(im)
    for bx0, bx1 in BODIES:
        # side panels down the shirt body and a stripe down each side of the shorts
        d.rectangle((bx0, 150, bx0 + 26, SHIRT_Y1), fill=trim)
        d.rectangle((bx1 - 26, 150, bx1, SHIRT_Y1), fill=trim)
        d.rectangle((bx0, SHIRT_Y1, bx0 + 12, SHORTS_Y1), fill=trim)
        d.rectangle((bx1 - 12, SHIRT_Y1, bx1, SHORTS_Y1), fill=trim)
        d.line((bx0, SHIRT_Y1 + 2, bx1, SHIRT_Y1 + 2), fill=mix(shorts, (0, 0, 0), 0.35), width=6)   # waistband
    for cx in COLLARS:
        # a two-tone crew collar
        d.ellipse((cx - 78, -78, cx + 78, 78), outline=trim, width=14)
        d.ellipse((cx - 62, -62, cx + 62, 62), outline=mix(trim, base, 0.5), width=3)
    # sleeve cuffs at the outer ends of the sleeve band
    for x0 in (0, 512):
        d.rectangle((x0, 0, x0 + 18, 150), fill=trim)
        d.rectangle((x0 + 494, 0, x0 + 511, 150), fill=trim)
    for x0, y0, x1, y1 in SOCKS:
        # turnover band and two hoops on each sock
        d.rectangle((x0, y0, x1, y0 + 22), fill=trim)
        d.rectangle((x0, y0 + 36, x1, y0 + 44), fill=accent if accent != base else trim)
    # crest: a plain shield with the initial, on the wearer's left chest
    cx, cy = 310, 215
    shield = [(cx - 22, cy - 26), (cx + 22, cy - 26), (cx + 22, cy + 4), (cx, cy + 28), (cx - 22, cy + 4)]
    d.polygon(shield, fill=trim, outline=mix(trim, (0, 0, 0), 0.4))
    f = ImageFont.truetype(FONT, 30)
    t = trim_for(trim, base)
    d.text((cx, cy - 2), initial, font=f, fill=t, anchor="mm")
    return im.filter(ImageFilter.GaussianBlur(0.6))


def kits_for(name, c1, c2):
    h = int(hashlib.sha1(name.encode()).hexdigest()[:8], 16)
    home_kind = PATTERNS[h % len(PATTERNS)]
    away_kind = PATTERNS[(h // len(PATTERNS) + 1 + PATTERNS.index(home_kind)) % len(PATTERNS)]
    if away_kind == home_kind:
        away_kind = PATTERNS[(PATTERNS.index(home_kind) + 3) % len(PATTERNS)]
    initial = next((ch for ch in name.upper() if ch.isalnum()), "H")
    home = draw_kit(c1, c2, home_kind, h % 9973, initial)
    away_base = c2 if abs(lum(c2) - lum(c1)) > 40 else mix(c1, (255, 255, 255), 0.8)
    away = draw_kit(away_base, c1, away_kind, h % 9967, initial)
    gk = KEEPER[h % len(KEEPER)]
    keeper = draw_kit(gk, mix(gk, (0, 0, 0), 0.45), "panels", h % 9949, initial)
    return dict(kit_01=home, kit_02=away, gk=keeper), (home_kind, away_kind)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("db_dir", help="the engine's databases/default directory")
    ap.add_argument("--force", action="store_true",
                    help="redraw kits this tool made before (marked by <team>_kit.made); never touches other kits")
    ap.add_argument("--preview")
    a = ap.parse_args()
    con = sqlite3.connect(os.path.join(a.db_dir, "database.sqlite"))
    made = []
    for tid, name, url, c1, c2 in con.execute("select id, name, kit_url, color1, color2 from teams"):
        base = os.path.join(a.db_dir, url)
        ours = os.path.exists(base + "_kit.made")
        if os.path.exists(base + "_kit_01.png") and not (a.force and ours):
            continue
        c1 = rgb(c1, (200, 200, 205))
        c2 = rgb(c2, (30, 30, 40))
        kits, kinds = kits_for(name, c1, c2)
        os.makedirs(os.path.dirname(base), exist_ok=True)
        for k, im in kits.items():
            im.save(f"{base}_{k}.png")
        open(base + "_kit.made", "w").write("drawn by harix/tools/kits/make_kits.py\n")
        made.append((name, kits))
        print(f"{name}: home {kinds[0]}, away {kinds[1]} -> {base}_kit_0*.png")
    if a.preview and made:
        sheet = Image.new("RGB", (3 * 256, 256 * len(made)), "white")
        for i, (_, kits) in enumerate(made):
            for j, k in enumerate(("kit_01", "kit_02", "gk")):
                sheet.paste(kits[k].resize((256, 256)), (j * 256, i * 256))
        sheet.save(a.preview)


if __name__ == "__main__":
    main()
