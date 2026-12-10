"""Replaces every team, league and player name in the engine database with HARIX's own.

The database came from zocram4cc: eight teams were 4chan boards (/a/, /ink/, /vn/ ...)
whose players carried board in-jokes for names, some of them obscene; the other six
were thin parodies of real clubs ("FC Cataluna", "Galacticos CF") with crest files
named after those clubs. All of it goes. What stays is what the game plays with:
attributes, roles, ages, heights, formations and tactics, untouched.

Names are made up here, from lists of common given names and surnames, one flavour
per league, with a fixed seed so a rebuild gives the same squads. Crests are drawn
(a shield in the team's colours with its initials); kits come from
harix/tools/kits/make_kits.py, which draws any team whose kit file is missing.

    original_league.py <databases/default dir> [--dry-run]

A copy of the database is left next to it as database.sqlite.before_original.
"""

import argparse
import os
import random
import shutil
import sqlite3

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
IMAGE_DIR = "images_teams/harix"
SEED = 2049

REGION = "Harix"
# country id -> name; leagues hang off countries one to one in this database
COUNTRIES = {1: "Nilia", 2: "Bergland", 3: "Lowmark", 4: "Solera"}
LEAGUES = {1: "Nile League", 2: "Berg Liga", 3: "Polder League", 4: "Liga Solera"}

# team id -> (name, short name, colour 1, colour 2). Ids and leagues as they were.
TEAMS = {
    2: ("Cairo Falcons", "CFA", "20, 120, 70", "245, 245, 240"),
    6: ("Giza Sphinx", "GIZ", "200, 30, 40", "20, 20, 24"),
    9: ("Luxor Lions", "LUX", "30, 70, 150", "230, 180, 40"),
    10: ("Delta Crocodiles", "DEL", "25, 60, 30", "230, 120, 40"),
    4: ("Berg United", "BRG", "180, 20, 50", "245, 245, 245"),
    5: ("Hafen Sturm", "HAF", "245, 210, 30", "25, 25, 25"),
    1: ("Kanaal FC", "KAN", "210, 40, 40", "250, 250, 250"),
    7: ("Molenstad", "MOL", "150, 20, 30", "200, 200, 205"),
    11: ("Duinwijk", "DUN", "240, 200, 40", "50, 50, 55"),
    12: ("Polder Rovers", "POL", "20, 130, 130", "245, 245, 245"),
    13: ("Zeehaven", "ZEE", "190, 30, 30", "20, 80, 170"),
    16: ("Tulpdam", "TUL", "240, 120, 20", "30, 60, 140"),
    3: ("Costa Azul", "CAZ", "30, 90, 190", "230, 40, 60"),
    8: ("Meseta CF", "MES", "245, 245, 245", "40, 40, 110"),
}

# a flavour per league (by league id): given names, surnames
NAMES = {
    1: (["Omar", "Youssef", "Karim", "Hassan", "Mostafa", "Ahmed", "Tarek", "Ziad", "Hamza", "Amr",
         "Khaled", "Mazen", "Seif", "Nour", "Adham", "Marwan", "Yassin", "Ali", "Fares", "Hesham",
         "Sherif", "Ramy", "Walid", "Kamal", "Ehab", "Bassem", "Sami", "Ashraf", "Taha", "Galal"],
        ["Fathy", "Mansour", "Ragab", "Saber", "Abdelaziz", "Fouad", "Gamal", "Hegazy", "Kandil",
         "Lotfy", "Morsy", "Nassar", "Osman", "Qassem", "Rashad", "Shawky", "Tawfik", "Wahba",
         "Zaki", "Badawi", "Darwish", "Elwan", "Ghoneim", "Hamdy", "Ismail", "Labib", "Metwally",
         "Naguib", "Radwan", "Sobhy", "Shehata", "Younis", "Afifi", "Barakat", "Khalil"]),
    2: (["Jonas", "Lukas", "Felix", "Max", "Tobias", "Jan", "Niklas", "Moritz", "Paul", "Leon",
         "Florian", "Matthias", "Simon", "Fabian", "Kilian", "Benedikt", "Dominik", "Erik"],
        ["Brandt", "Ecker", "Falk", "Gerber", "Hahn", "Jansen", "Kessler", "Lindner", "Maurer",
         "Neumann", "Ostertag", "Pfeiffer", "Rauch", "Seidel", "Thiel", "Ulrich", "Vogt", "Winkler",
         "Zeller", "Albers", "Brenner", "Dietz", "Engel", "Haas", "Kraft", "Lorenz"]),
    3: (["Daan", "Bram", "Sem", "Thijs", "Ruben", "Jesse", "Niels", "Joost", "Stijn", "Wouter",
         "Koen", "Lars", "Milan", "Timo", "Gijs", "Floris", "Jelle", "Pim", "Sven", "Ties"],
        ["Bakker", "de Groot", "Dekker", "Hendriks", "Jacobs", "Kok", "Mulder", "Peeters",
         "Ruiter", "Smit", "van Dam", "van Dijkhuis", "Verbeek", "Visser", "Vos", "Willems",
         "Zwart", "Brouwer", "de Wit", "Hoekstra", "Kuipers", "Meijer", "Postma", "Schouten",
         "Timmer", "van Leeuwen", "Veenstra", "Wolters"]),
    4: (["Pablo", "Diego", "Javier", "Sergio", "Adrian", "Hugo", "Mario", "Alvaro", "Rafael",
         "Ivan", "Marcos", "Daniel", "Raul", "Ruben", "Victor", "Gonzalo", "Andres", "Iker"],
        ["Alonso", "Blanco", "Castro", "Delgado", "Escobar", "Ferrer", "Gallego", "Herrera",
         "Iglesias", "Lozano", "Marin", "Navarro", "Ortega", "Pascual", "Quintero", "Romero",
         "Santos", "Toledo", "Vidal", "Molina", "Cabrera", "Duran", "Fuentes", "Prieto"]),
}

# famous players whose names the generator could otherwise land on
NOT_THESE = {"Mohamed Salah", "Ahmed Hassan", "Hossam Hassan", "Mostafa Mohamed", "Omar Marmoush",
             "Daniel Alves", "Sergio Ramos", "Mario Gomez", "Ivan Rakitic"}


def squad_names(league_id, count, rng, taken):
    firsts, lasts = NAMES[league_id]
    out = []
    while len(out) < count:
        full = f"{rng.choice(firsts)} {rng.choice(lasts)}"
        if full in taken or full in NOT_THESE:
            continue
        taken.add(full)
        first, last = full.split(" ", 1)
        out.append((first, last))
    return out


def slug(name):
    return "".join(ch for ch in name.lower() if ch.isalnum())


def rgb(text):
    return tuple(int(v) for v in text.split(","))


def crest(name, c1, c2, size=128):
    """A shield in the team colours with its initials, on transparency."""
    ss = 4
    s = size * ss
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    m = s * 0.08
    shield = [(m, m), (s - m, m), (s - m, s * 0.55), (s / 2, s - m), (m, s * 0.55)]
    d.polygon(shield, fill=c1 + (255,))
    # a diagonal band in the second colour, clipped to the shield
    band = Image.new("L", (s, s), 0)
    ImageDraw.Draw(band).polygon([(m, s * 0.62), (s * 0.62, m), (s * 0.82, m), (m, s * 0.82)], fill=255)
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).polygon(shield, fill=255)
    band = ImageChops.darker(band, mask)
    im.paste(c2 + (255,), (0, 0), band)
    edge = tuple(max(0, int(v * 0.45)) for v in c1) + (255,)
    d = ImageDraw.Draw(im)
    d.line(shield + [shield[0]], fill=edge, width=int(s * 0.035), joint="curve")
    initials = "".join(w[0] for w in name.split() if w[0].isalnum())[:2].upper()
    light = sum(c1) / 3 > 140
    ink = (25, 25, 30, 255) if light else (250, 250, 245, 255)
    f = ImageFont.truetype(FONT, int(s * (0.34 if len(initials) == 2 else 0.42)))
    d.text((s / 2, s * 0.45), initials, font=f, fill=ink, anchor="mm",
           stroke_width=int(s * 0.012), stroke_fill=edge)
    return im.resize((size, size), Image.LANCZOS).filter(ImageFilter.SMOOTH)


def rewrite(db_dir, dry_run=False):
    path = os.path.join(db_dir, "database.sqlite")
    if not dry_run:
        backup = path + ".before_original"
        if not os.path.exists(backup):
            shutil.copy2(path, backup)
    con = sqlite3.connect(path)
    con.text_factory = bytes
    rng = random.Random(SEED)
    con.execute("update regions set name=?", (REGION,))
    for cid, name in COUNTRIES.items():
        con.execute("update countries set name=? where id=?", (name, cid))
    for lid, name in LEAGUES.items():
        con.execute("update leagues set name=? where id=?", (name, lid))
    league_of = dict(con.execute("select id, league_id from teams").fetchall())
    missing = set(league_of) ^ set(TEAMS)
    if missing:
        raise SystemExit(f"database teams and TEAMS differ: {sorted(missing)}")
    taken = set()
    out_dir = os.path.join(db_dir, IMAGE_DIR)
    os.makedirs(out_dir, exist_ok=True)
    for tid, (name, short, c1, c2) in TEAMS.items():
        base = f"{IMAGE_DIR}/{slug(name)}"
        con.execute("update teams set name=?, shortname=?, logo_url=?, kit_url=?, color1=?, color2=? where id=?",
                    (name, short, base + "_logo.png", base, c1, c2, tid))
        if not dry_run:
            crest(name, rgb(c1), rgb(c2)).save(os.path.join(db_dir, base + "_logo.png"))
        ids = [r[0] for r in con.execute("select id from players where team_id=? order by id", (tid,))]
        for pid, (first, last) in zip(ids, squad_names(league_of[tid], len(ids), rng, taken)):
            con.execute("update players set firstname=?, lastname=? where id=?", (first, last, pid))
    if dry_run:
        con.rollback()
    else:
        con.commit()
    return con


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("db_dir")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args(argv)
    con = rewrite(a.db_dir, a.dry_run)
    for tid, name, short in con.execute("select id, name, shortname from teams order by league_id, id"):
        print(tid, name.decode() if isinstance(name, bytes) else name, short)


if __name__ == "__main__":
    main()
