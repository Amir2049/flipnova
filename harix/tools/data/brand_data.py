#!/usr/bin/env python3
"""Put the game's own identity on a copy of zocram4cc's data folder (their code is Apache-2.0; their data is not ours
to ship as is).

  python3 harix/tools/data/brand_data.py <their data dir> <out dir> <brand dir from harix/tools/brand/make_mark.py>

- The pitch: their centre emblem (a 4chan board's) is cleared, the halfway line, centre circle and spot are redrawn,
  and the game's mark goes on the grass in chalk.
- Teams: the 4chan board teams become AFC's clubs (names, colours, invented players). The clubs that parody real ones
  keep the owner's choice of their parody names, but every real club crest and kit file goes; each team gets a crest
  and kits drawn from its own colours.
- The broadcast bug in the corner becomes the game's icon.
"""
import random
import re
import shutil
import sqlite3
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
FONT = str(ROOT / "assets/fonts/Changa-AFC.ttf")

# the board teams (by id) -> AFC's clubs, then six more invented ones
BOARD_TEAMS = [2, 6, 9, 10, 11, 12, 13, 16]
OWN_CLUBS = [
    ("Al-Hara FC", "HRA", (215, 38, 61), (255, 255, 255)),
    ("Delta Storm", "DST", (32, 94, 166), (255, 210, 63)),
    ("Port Sharks", "PSH", (12, 120, 140), (240, 240, 240)),
    ("Desert Kings", "DKG", (230, 170, 40), (30, 30, 30)),
    ("Northern Rovers", "NRA", (40, 140, 70), (255, 255, 255)),
    ("Riverside City", "RVC", (120, 40, 140), (255, 200, 0)),
    ("Oasis United", "OAS", (250, 120, 30), (20, 60, 90)),
    ("Nightfall Athletic", "NFA", (30, 30, 60), (180, 220, 255)),
]


def afc_names():
    src = (ROOT / "scripts/data/game_data.gd").read_text()
    pick = lambda key: re.findall(r'"([^"]+)"', re.search(r"const %s := \[(.*?)\]" % key, src, re.S).group(1))
    return pick("FIRST"), pick("LAST")


def parse_colour(v, fallback):
    if not v:
        return fallback
    v = v.strip()
    if v.startswith("#") and len(v) == 7:
        return tuple(int(v[i:i + 2], 16) for i in (1, 3, 5))
    try:
        return tuple(int(x) for x in v.split(","))[:3]
    except ValueError:
        return fallback


def kit(path, shirt, trim, shorts, socks, stripes):
    """Their kit texture layout (1024 px): shirt front 0-512 and back 512-1024 across the top ~420 px, shorts below,
    socks under the front."""
    im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1023, 420), fill=shirt)
    if stripes:
        for x in range(28, 1024, 64):
            d.rectangle((x, 0, x + 14, 420), fill=trim)
    d.rectangle((0, 0, 1023, 26), fill=trim)                       # collar band
    d.rectangle((0, 150, 110, 175), fill=trim)                     # sleeve cuffs
    d.rectangle((402, 150, 512, 175), fill=trim)
    d.rectangle((512, 150, 622, 175), fill=trim)
    d.rectangle((914, 150, 1023, 175), fill=trim)
    d.rectangle((0, 420, 1023, 582), fill=shorts)
    d.rectangle((0, 584, 560, 772), fill=socks)
    d.rectangle((0, 584, 560, 610), fill=trim)
    im.save(path)


def crest(path, name, short, c1, c2):
    """A plain round crest: the club's colours and its three letters."""
    im = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((8, 8, 248, 248), fill=c1, outline=c2, width=14)
    f = ImageFont.truetype(FONT, 78)
    d.text((128, 132), short[:3], font=f, anchor="mm", fill=c2)
    im.save(path)


def pitch(overlay_path, mark_path):
    im = Image.open(overlay_path).convert("RGBA")
    # their lines: x 240-3857 for the pitch length, y 154-1893 for its width (34.4 and 25.6 px a metre)
    cx, cy, sx, sy = 2048.5, 1023.5, (3857 - 240) / 105.0, (1893 - 154) / 68.0
    line = (152, 145, 171, 172)
    d = ImageDraw.Draw(im)
    d.rectangle((1470, 540, 2630, 1440), fill=(0, 0, 0, 0))       # their emblem, and the lines under it
    d.rectangle((2046, 540, 2051, 1440), fill=line)                  # halfway line
    rx, ry = 9.15 * sx, 9.15 * sy
    d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), outline=line, width=5)
    d.ellipse((cx - 7, cy - 6, cx + 7, cy + 6), fill=line)
    # the mark, 15 m across on the grass, in faint chalk
    m = Image.open(mark_path).convert("RGBA")
    w, h = int(15 * sx), int(15 * sy)
    m = m.resize((w, h), Image.LANCZOS)
    a = m.getchannel("A").point(lambda v: int(v * 0.62))
    m.putalpha(a)
    im.alpha_composite(m, (int(cx - w / 2), int(cy - h / 2)))
    im.save(overlay_path)


def main(src, out, brand):
    src, out, brand = Path(src), Path(out), Path(brand)
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(src, out)
    pitch(out / "media/textures/pitch/overlay.png", brand / "mark_chalk.png")
    for logo in ("media/menu/tvlogo.png", "media/menu/league.png"):     # the broadcast bug and the league badge
        size = Image.open(out / logo).size
        Image.open(brand / "app_icon.png").convert("RGBA").resize(size, Image.LANCZOS).save(out / logo)
    # the ad boards round the pitch carry other people's names: every board becomes the game's own
    boards = list((out / "media/textures/adboards").glob("*.png")) + [out / "media/objects/stadiums/test/abstractads.png"]
    for board in boards:
        bw, bh = Image.open(board).size
        im = Image.new("RGBA", (bw, bh), (46, 49, 56, 255))
        mk = Image.open(brand / "mark_color.png").convert("RGBA").resize((bh, bh), Image.LANCZOS)
        for x in range(bh // 4, bw, bh * 2):
            im.alpha_composite(mk, (x, 0))
        im.save(board)

    # the menu and loading backgrounds (a stock-looking stadium tunnel): night asphalt with the mark
    for bgf in [f for f in (out / "media/menu/backgrounds").glob("*") if f.suffix.lower() in (".png", ".jpg") and f.stem not in ("black", "white")]:
        bw, bh = Image.open(bgf).size
        im = Image.new("RGB", (bw, bh), (24, 26, 31))
        d = ImageDraw.Draw(im)
        for r in range(int(bh * 0.9), 0, -max(1, bh // 60)):                       # a sodium lamp glow from above
            k = 1 - r / (bh * 0.9)
            d.ellipse((bw / 2 - r * 1.6, -r * 0.6, bw / 2 + r * 1.6, r * 0.9), fill=(int(24 + 60 * k), int(26 + 36 * k), int(31 + 6 * k)))
        mk = Image.open(brand / "mark_color.png").convert("RGBA").resize((int(bh * 0.5),) * 2, Image.LANCZOS)
        im.paste(mk, ((bw - mk.width) // 2, int(bh * 0.22)), mk)
        im.save(bgf)

    db_dir = out / "databases/default"
    imgs = db_dir / "images_teams"
    shutil.rmtree(imgs)                                           # every real crest and kit
    (imgs / "afc").mkdir(parents=True)
    first, last = afc_names()
    rng = random.Random(2049)
    c = sqlite3.connect(db_dir / "database.sqlite")
    c.text_factory = lambda b: b.decode("utf-8", "replace")
    own = iter(OWN_CLUBS)
    for tid, name, short, c1, c2 in list(c.execute("select id, name, shortname, color1, color2 from teams")):
        if tid in BOARD_TEAMS:
            name, short, col1, col2 = next(own)
            used = set()
            for (pid,) in list(c.execute("select id from players where team_id=?", (tid,))):
                while True:
                    f, l = rng.choice(first), rng.choice(last)
                    if l not in used:
                        break
                used.add(l)
                c.execute("update players set firstname=?, lastname=? where id=?", (f, l, pid))
        else:
            col1, col2 = parse_colour(c1, (200, 40, 40)), parse_colour(c2, (255, 255, 255))
        slug = "t%d" % tid
        base = "images_teams/afc/" + slug
        crest(imgs / "afc" / (slug + "_logo.png"), name, short, col1, col2)
        kit(imgs / "afc" / (slug + "_kit_01.png"), col1, col2, col2 if sum(col2) < 600 else col1, col1, tid % 2 == 0)
        kit(imgs / "afc" / (slug + "_kit_02.png"), col2, col1, col1, col2, False)
        kit(imgs / "afc" / (slug + "_kit_03.png"), (240, 240, 235), col1, (40, 40, 48), col1, False)
        c.execute("update teams set name=?, shortname=?, logo_url=?, kit_url=?, color1=?, color2=? where id=?",
                  (name, short, base + "_logo.png", base, "%d, %d, %d" % col1, "%d, %d, %d" % col2, tid))
    c.commit()
    print("teams:", [r for r in c.execute("select id, name, shortname from teams")])


if __name__ == "__main__":
    main(*sys.argv[1:4])
