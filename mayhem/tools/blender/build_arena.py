"""
Sculpt the arena set + reusable props from src/game/arenaLayout.json.

  blender -b --factory-startup -P tools/blender/build_arena.py -- <models_out> <blend_out>

Outputs:  arena.glb  (island, static set pieces placed per layout, background diorama)
          props.glb  (prototypes the game instantiates: crate, barrel, bomb, mushroom, seesaw,
                      powerups, grass tuft, flowers, pebbles)
Layout is in GAME coords (Y up, +Z toward camera); Blender coords = (x, -z, y).
"""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion, Euler, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, clay_lib
importlib.reload(clay_lib)
from clay_lib import *

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp"
BLEND = argv[1] if len(argv) > 1 else OUT
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LAYOUT = json.load(open(os.path.join(ROOT, "src", "game", "arenaLayout.json")))
RND = random.Random(42)


def G(x, y, z):
    """game coords -> blender coords"""
    return Vector((x, -z, y))


COL = dict(grass="#79b04a", grass2="#5f9a3c", dirt="#a5683c", rock="#ffffff", path="#d8c6a0",
           wall="#efe0c2", timber="#74472a", roof="#d4553a", roof2="#4a7fc2", door="#4f8a4a", window="#8fd0e8",
           pine="#3f8c4b", pine2="#2e7746", trunk="#76482a", oak="#8bbd40", oak2="#6ea532", stone="#b8b0a2",
           fence="#a8784a", mountain="#8f93a8", snow="#f3f5fa", cloud="#fbfbff", crate="#c98c4a", crate2="#8a5a30",
           barrel="#9c5b32", band="#4b4b58", mush="#e2443a", dots="#f7f0e0", stem="#eee1c4", bomb="#2a2e46",
           fuse="#d8c8a0", cap="#7d8295", canopy="#e04a3c", canopy2="#f7efe0", fruit="#f08a24", apple="#d8323a",
           flower1="#f5d33a", flower2="#e86aa0", flower3="#f7f3ea", pu_red="#e2443a", pu_blue="#3d7fe0",
           pu_green="#53b84a", pu_box="#f4e9d2", water="#6fc6e8")


def mat(name, kind="clay", rough=0.74):
    return clay_material(name, COL[name], rough, kind)


def region(name, lumps, m, voxel=0.02, faces=3000, lump=1.0, thumbs=0, seed=0, res=None):
    return sculpt_region(name, lumps, m, voxel=voxel, res=res or voxel * 1.4, target_faces=faces,
                         lumpiness=lump, thumbs=thumbs, seed=seed)


def prop(name, parts, ground=True, ao_dist=0.25):
    """parts: list of (matname, lumps, opts). Joined into one multi-material object with baked AO."""
    objs = []
    for i, (mname, lumps, o) in enumerate(parts):
        m = mat(mname, o.get("kind", "clay"), o.get("rough", 0.74))
        objs.append(region(f"{name}_{mname}_{i}", lumps, m, voxel=o.get("voxel", 0.02), faces=o.get("faces", 2500),
                           lump=o.get("lump", 1.0), thumbs=o.get("thumbs", 0), seed=hash(name) % 1000 + i))
    bake = list(objs)
    gp = None
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.003))
        gp = bpy.context.active_object
        bake.append(gp)
    bake_vertex_ao(bake, rays=14, dist=ao_dist, strength=0.85)
    if gp:
        bpy.data.objects.remove(gp)
    ob = join(objs, name) if len(objs) > 1 else objs[0]
    ob.name = name
    return ob


# ----------------------------------------------------------------------------- prop sculpts (blender coords, z up)
def cottage(variant=0):
    w, d, h = (1.05, 0.9, 0.95) if variant == 0 else (0.95, 0.85, 1.05)
    roof = "roof" if variant == 0 else "roof2"
    parts = [
        ("wall", [box((0, 0, h * 0.5 + 0.02), (w - 0.06, d - 0.06, h * 0.5 - 0.04), 0.06)], dict(voxel=0.03, thumbs=10)),
        ("timber", [box((sx * (w + 0.0), sy * (d + 0.0), h * 0.5), (0.035, 0.035, h * 0.5), 0.03) for sx in (1, -1) for sy in (1, -1)] +
                   [box((0, -d - 0.01, h * 0.98), (w, 0.03, 0.04), 0.025), box((0, d + 0.01, h * 0.98), (w, 0.03, 0.04), 0.025),
                    box((0, -d - 0.01, 0.08), (w, 0.03, 0.05), 0.025)], dict(voxel=0.02, thumbs=6)),
        (roof, [box((0, sy * d * 0.52, h + 0.42), (w + 0.18, d * 0.62, 0.07), 0.07, rot=Quaternion((1, 0, 0), -sy * 0.62)) for sy in (1, -1)] +
               [ball((sx * (w + 0.12), 0, h + 0.62), 0.07) for sx in (1, -1)], dict(voxel=0.03, thumbs=14)),
        ("door", [box((0.3 if variant == 0 else -0.25, -d - 0.02, 0.34), (0.17, 0.03, 0.3), 0.04)], dict(voxel=0.015)),
        ("window", [box((-0.42 if variant == 0 else 0.42, -d - 0.02, 0.58), (0.15, 0.02, 0.14), 0.03),
                    box((w + 0.02, 0.0, 0.6), (0.02, 0.16, 0.14), 0.03)], dict(voxel=0.015, kind="gloss", rough=0.3)),
        ("timber", [box((-0.42 if variant == 0 else 0.42, -d - 0.045, 0.58), (0.17, 0.012, 0.012), 0.012),
                    box((-0.42 if variant == 0 else 0.42, -d - 0.045, 0.58), (0.012, 0.012, 0.16), 0.012),
                    box(((-0.42 if variant == 0 else 0.42), -d - 0.04, 0.4), (0.19, 0.06, 0.03), 0.02)], dict(voxel=0.012)),
        ("stone", [ball((0.55 * (1 if variant == 0 else -1), 0.35, h + 0.55 + k * 0.15), 0.12 - k * 0.01) for k in range(4)] +
                  [ball((RND.uniform(-w, w), -d - 0.05, RND.uniform(0.03, 0.12)), RND.uniform(0.05, 0.09)) for _ in range(6)], dict(voxel=0.02, thumbs=4)),
    ]
    return prop(f"cottage{variant if variant else ''}", parts)


def pine():
    parts = [("trunk", [cap((0, 0, 0), (0, 0, 0.8), 0.13), ball((0, 0, 0.05), 0.17)], dict(voxel=0.025, thumbs=4))]
    tiers = []
    for k, (z, r) in enumerate(((0.75, 0.85), (1.3, 0.68), (1.8, 0.5), (2.25, 0.32))):
        tiers += [ell((0, 0, z), (r, r, 0.28)), ell((0, 0, z + 0.2), (r * 0.6, r * 0.6, 0.22))]
        for i in range(7):   # drooping clay "drips" around each tier
            a = i / 7 * 2 * math.pi + k
            tiers.append(ball((math.cos(a) * r * 0.85, math.sin(a) * r * 0.85, z - 0.12), 0.14 * r + 0.05))
    tiers.append(ball((0, 0, 2.62), 0.14))
    parts.append(("pine", tiers, dict(voxel=0.035, thumbs=16, faces=4000)))
    return prop("pine", parts)


def oak():
    parts = [("trunk", [cap((0, 0, 0), (0, 0, 1.0), 0.16), cap((0, 0, 0.8), (0.35, 0.1, 1.3), 0.08), ball((0, 0, 0.05), 0.22)], dict(voxel=0.025, thumbs=4))]
    leaves = []
    for i in range(14):
        th, ph = RND.uniform(0, 2 * math.pi), RND.uniform(0, 1.3)
        leaves.append(ball((math.sin(ph) * math.cos(th) * 0.75, math.sin(ph) * math.sin(th) * 0.75, 1.75 + math.cos(ph) * 0.55), RND.uniform(0.38, 0.5)))
    parts.append(("oak", leaves, dict(voxel=0.04, thumbs=14, faces=4000)))
    parts.append(("apple", [ball((math.cos(a) * 0.95, math.sin(a) * 0.95, 1.55 + 0.3 * math.sin(a * 3)), 0.07) for a in [i * 0.9 for i in range(7)]], dict(voxel=0.015)))
    return prop("oak", parts)


def well():
    stones = []
    for k in range(3):
        for i in range(16):
            a = i / 16 * 2 * math.pi + k * 0.2
            stones.append(ball((math.cos(a) * 0.68, math.sin(a) * 0.68, 0.12 + k * 0.17), 0.13 + RND.uniform(-0.015, 0.015)))
    parts = [("stone", stones, dict(voxel=0.025, thumbs=10)),
             ("water", [ell((0, 0, 0.38), (0.55, 0.55, 0.03))], dict(voxel=0.02, kind="gloss", rough=0.2)),
             ("timber", [cap((sx * 0.62, 0, 0.3), (sx * 0.62, 0, 1.35), 0.05) for sx in (1, -1)] +
                        [cap((-0.68, 0, 1.2), (0.68, 0, 1.2), 0.035)], dict(voxel=0.015, thumbs=3)),
             ("roof", [box((0, sy * 0.3, 1.45), (0.85, 0.36, 0.05), 0.05, rot=Quaternion((1, 0, 0), -sy * 0.55)) for sy in (1, -1)], dict(voxel=0.025, thumbs=6)),
             ("crate2", [cap((0, 0, 1.2), (0, 0, 0.75), 0.008), ell((0, 0, 0.7), (0.1, 0.1, 0.09))], dict(voxel=0.01))]
    return prop("well", parts)


def fence(length=3.0):
    n = int(length / 0.75) + 1
    posts = [cap((-length / 2 + i * length / (n - 1), 0, 0), (-length / 2 + i * length / (n - 1), 0, 0.85), 0.06) for i in range(n)]
    posts += [ball((-length / 2 + i * length / (n - 1), 0, 0.88), 0.07) for i in range(n)]
    rails = [box((0, 0, z), (length / 2, 0.025, 0.05), 0.025, rot=Quaternion((1, 0, 0), 0.0)) for z in (0.35, 0.65)]
    return prop("fence", [("fence", posts + rails, dict(voxel=0.018, thumbs=8))])


def rock():
    lumps = [ell((0, 0, 0.25), (0.6, 0.5, 0.4))] + [ball((RND.uniform(-0.4, 0.4), RND.uniform(-0.3, 0.3), RND.uniform(0.2, 0.5)), RND.uniform(0.2, 0.32)) for _ in range(5)]
    return prop("rock", [("stone", lumps, dict(voxel=0.03, thumbs=10, lump=1.6))])


def stall():
    w, d = 0.8, 0.55
    parts = [("timber", [cap((sx * w, sy * d, 0), (sx * w, sy * d, 1.55 if sy > 0 else 1.3), 0.04) for sx in (1, -1) for sy in (1, -1)] +
                        [box((0, 0, 0.62), (w, d * 0.9, 0.05), 0.03)], dict(voxel=0.016, thumbs=6)),
             ("crate", [box((0, 0, 0.35), (w * 0.9, d * 0.8, 0.22), 0.05)], dict(voxel=0.02, thumbs=6))]
    stripes = []
    for i in range(6):
        x0 = -w - 0.1 + i * (2 * w + 0.2) / 6 + (2 * w + 0.2) / 12
        stripes.append((i % 2, box((x0, 0, 1.45), ((2 * w + 0.2) / 12, d + 0.15, 0.03), 0.03, rot=Quaternion((1, 0, 0), 0.2))))
    parts.append(("canopy", [b for k, b in stripes if k == 0], dict(voxel=0.018)))
    parts.append(("canopy2", [b for k, b in stripes if k == 1], dict(voxel=0.018)))
    fruit = [ball((RND.uniform(-w * 0.8, w * 0.8), RND.uniform(-d * 0.6, d * 0.6), 0.72 + RND.uniform(0, 0.05)), 0.075) for _ in range(9)]
    parts.append(("fruit", fruit[:5], dict(voxel=0.014)))
    parts.append(("apple", fruit[5:], dict(voxel=0.014)))
    return prop("stall", parts)


def crate():
    s = 0.4
    body = [box((0, 0, s), (s - 0.05, s - 0.05, s - 0.05), 0.05)]
    frame = []
    for sx in (1, -1):
        for sy in (1, -1):
            frame.append(box((sx * s, sy * s, s), (0.045, 0.045, s), 0.035))
            frame.append(box((sx * s, 0, s + sy * s), (0.045, s, 0.045), 0.035))
            frame.append(box((0, sx * s, s + sy * s), (s, 0.045, 0.045), 0.035))
    return prop("crate", [("crate", body, dict(voxel=0.016, thumbs=8)), ("crate2", frame, dict(voxel=0.014, thumbs=6))], ao_dist=0.15)


def barrel():
    body = [cap((0, 0, 0.12), (0, 0, 0.88), 0.36), ball((0, 0, 0.5), 0.41)]
    bands = []
    for z in (0.12, 0.38, 0.62, 0.88):
        r = 0.39 if z in (0.38, 0.62) else 0.35
        bands += [ball((math.cos(a) * r, math.sin(a) * r, z), 0.025) for a in [i / 32 * 2 * math.pi for i in range(32)]]
    return prop("barrel", [("barrel", body, dict(voxel=0.016, thumbs=8)), ("band", bands, dict(voxel=0.012, kind="gloss", rough=0.45))], ao_dist=0.15)


def bomb():
    return prop("bomb", [("bomb", [ball((0, 0, 0), 0.26), ell((0, 0, 0.02), (0.27, 0.27, 0.25))], dict(voxel=0.01, thumbs=8)),
                         ("cap", [cap((0, 0, 0.22), (0, 0, 0.3), 0.07)], dict(voxel=0.008)),
                         ("fuse", [cap((0, 0, 0.3), (0.04, 0, 0.4), 0.018), cap((0.04, 0, 0.4), (0.1, 0, 0.44), 0.016)], dict(voxel=0.006, lump=0.4))],
                ground=False, ao_dist=0.1)


def mushroom(r=0.95):
    capl = [ell((0, 0, 0.62), (r, r, 0.32)), ell((0, 0, 0.5), (r * 0.9, r * 0.9, 0.2))]
    dots = [ball((math.cos(a) * r * rr, math.sin(a) * r * rr, 0.62 + 0.32 * math.sqrt(max(0, 1 - rr * rr)) - 0.01), 0.07 + 0.03 * (1 - rr))
            for rr, n, off in ((0.0, 1, 0), (0.45, 5, 0.3), (0.78, 8, 0.0)) for a in [i / n * 2 * math.pi + off for i in range(n)]]
    stem = [cap((0, 0, 0), (0, 0, 0.5), 0.3), ball((0, 0, 0.06), 0.36)]
    return prop("mushroom", [("mush", capl, dict(voxel=0.02, thumbs=10)), ("dots", dots, dict(voxel=0.012)), ("stem", stem, dict(voxel=0.02, thumbs=6))])


def seesaw(length=3.2):
    plank = [box((0, 0, 0), (length / 2, 0.24, 0.05), 0.04)] + [box((sx * (length / 2 - 0.15), 0, 0.08), (0.06, 0.24, 0.06), 0.03) for sx in (1, -1)]
    a = prop("seesaw_plank", [("fence", plank, dict(voxel=0.018, thumbs=8))], ground=False, ao_dist=0.1)
    base = [box((0, 0, 0.18), (0.12, 0.28, 0.16), 0.08), ball((0, 0, 0.34), 0.09)]
    b = prop("seesaw_base", [("timber", base, dict(voxel=0.016, thumbs=4))])
    return a, b


def powerup(kind):
    boxl = [box((0, 0, 0), (0.24, 0.24, 0.24), 0.07)]
    if kind == "gloves":
        icon = [ell((0, -0.32, 0.02), (0.12, 0.06, 0.14)), cap((0.1, -0.33, 0.0), (0.13, -0.33, 0.08), 0.045), cap((0, -0.32, -0.12), (0, -0.3, -0.2), 0.06)]
        col = "pu_red"
    elif kind == "bombs":
        icon = [ball((x, -0.31, z), 0.075) for x, z in ((-0.08, -0.05), (0.08, -0.05), (0, 0.08))]
        col = "bomb"
    else:
        icon = [ball((sx * 0.065, -0.31, 0.05), 0.085) for sx in (1, -1)] + [box((0, -0.31, -0.06), (0.06, 0.04, 0.06), 0.03, rot=Quaternion((0, 1, 0), math.pi / 4))]
        col = "pu_green" if kind == "health" else "pu_blue"
        if kind == "health":
            col = "pu_red"
    icons = []
    for k in range(4):   # emblem on all 4 sides
        q = Quaternion((0, 0, 1), k * math.pi / 2)
        for L in icon:
            c = Lump(L.shape, q @ L.a, (q @ L.b) if L.b is not None else None, r=L.r, size=L.size, rot=(q @ L.rot) if L.rot else (q if L.shape == "box" else None))
            if L.shape == "box":
                c.rot = q @ (L.rot or Quaternion())
            icons.append(c)
    return prop(f"pu_{kind}", [("pu_box", boxl, dict(voxel=0.012, thumbs=6)), (col, icons, dict(voxel=0.01))], ground=False, ao_dist=0.08)


def scatter_protos():
    tuft = []
    for i in range(7):
        a = i / 7 * 2 * math.pi
        tuft.append(cap((0, 0, 0), (math.cos(a) * 0.06, math.sin(a) * 0.06, 0.16 + 0.05 * (i % 3)), 0.022))
    t = prop("tuft", [("grass2", tuft, dict(voxel=0.008, faces=600, lump=0.4))], ground=True, ao_dist=0.06)
    fl = []
    for k, c in enumerate(("flower1", "flower2", "flower3")):
        petals = [ball((math.cos(a) * 0.035, math.sin(a) * 0.035, 0.16), 0.026) for a in [i / 5 * 2 * math.pi for i in range(5)]]
        f = prop(f"flower{k}", [("grass2", [cap((0, 0, 0), (0, 0, 0.15), 0.012)], dict(voxel=0.006, faces=200)),
                                (c, petals, dict(voxel=0.006, faces=500, lump=0.3)),
                                ("fruit", [ball((0, 0, 0.165), 0.018)], dict(voxel=0.005, faces=150))], ao_dist=0.05)
        fl.append(f)
    pebbles = []
    for k in range(3):
        p = prop(f"pebble{k}", [("path", [ell((0, 0, 0.0), (0.22 + 0.05 * k, 0.17 + 0.03 * k, 0.05))], dict(voxel=0.012, faces=400, lump=1.5))], ao_dist=0.05)
        pebbles.append(p)
    return [t] + fl + pebbles


# ----------------------------------------------------------------------------- island
def superellipse(a, b, n, t):
    c, s = math.cos(t), math.sin(t)
    return a * math.copysign(abs(c) ** (2 / n), c), b * math.copysign(abs(s) ** (2 / n), s)


def island():
    I = LAYOUT["island"]
    a, b, n = I["a"], I["b"], I["n"]
    rings = [(0.0, 1.0), (-0.12, 1.012), (-0.35, 1.0), (-0.8, 0.95), (-1.5, 0.86), (-2.4, 0.7), (-3.4, 0.5), (-4.4, 0.28), (-5.2, 0.1), (-5.6, 0.02)]
    N = 128
    bm = bmesh.new()
    rows = []
    noise = [RND.uniform(-1, 1) for _ in range(N)]
    for k, (z, sc) in enumerate(rings):
        row = []
        for i in range(N):
            t = i / N * 2 * math.pi
            x, y = superellipse(a, b, n, t)
            wob = 1.0 + (0.06 * (noise[i] + noise[(i + 3) % N] * 0.5) * min(1, k / 3) if k > 1 else 0)
            row.append(bm.verts.new((x * sc * wob, -y * sc * wob, z)))
        rows.append(row)
    top_c = bm.verts.new((0, 0, 0))
    bot_c = bm.verts.new((0, 0, -5.8))
    for i in range(N):
        j = (i + 1) % N
        bm.faces.new((top_c, rows[0][i], rows[0][j]))
        for k in range(len(rows) - 1):
            bm.faces.new((rows[k][j], rows[k][i], rows[k + 1][i], rows[k + 1][j]))
        bm.faces.new((rows[-1][j], rows[-1][i], bot_c))
    me = bpy.data.meshes.new("island")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("island", me)
    bpy.context.scene.collection.objects.link(ob)
    # subdivide top so remesh keeps it flat, then voxel remesh + rock lumps on the underside only
    m = ob.modifiers.new("rm", 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.09; m.adaptivity = 0
    clay_lib._apply_all(ob)
    for v in ob.data.vertices:      # flatten playable top exactly; lumpy cliffs below
        if v.co.z > -0.03:
            v.co.z = 0.0
        elif v.co.z < -0.4:
            nz = math.sin(v.co.x * 1.7 + v.co.y * 0.9) * math.cos(v.co.y * 2.1 - v.co.z * 1.3)
            k = min(1.0, (-0.4 - v.co.z) / 0.6)
            r = Vector((v.co.x, v.co.y, 0)).normalized() if abs(v.co.x) + abs(v.co.y) > 0.01 else Vector()
            v.co += r * nz * 0.18 * k
    sm = ob.modifiers.new("sm", 'SMOOTH'); sm.factor = 0.4; sm.iterations = 2
    sm.vertex_group = ""
    clay_lib._apply_all(ob)
    for v in ob.data.vertices:
        if v.co.z > -0.05:
            v.co.z = 0.0
    dm = ob.modifiers.new("dec", 'DECIMATE'); dm.ratio = min(1.0, 26000 / max(1, len(ob.data.polygons)))
    clay_lib._apply_all(ob)
    grass = clay_material("grass", COL["grass"], 0.82, "ground")
    earth = clay_material("earth", COL["rock"], 0.85, "ground")
    ob.data.materials.append(grass)
    ob.data.materials.append(earth)
    for p in ob.data.polygons:
        p.use_smooth = True
        p.material_index = 0 if (p.center.z > -0.06 and p.normal.z > 0.5) else 1
    return ob


def strata_colors(ob):
    """layered-clay cake: horizontal bands of earth tones (multiplied by AO later)"""
    bands = [(-0.0, "#7b4a2c"), (-0.45, "#a5683c"), (-0.9, "#c0814a"), (-1.4, "#8e5a3a"), (-2.0, "#b98a5c"),
             (-2.7, "#7d6a5e"), (-3.5, "#958a80"), (-4.4, "#6f6672"), (-9, "#5d5664")]
    cols = [(z, Vector(hexcol(h)[:3])) for z, h in bands]
    attr = ob.data.color_attributes.get("Col")
    for v in ob.data.vertices:
        z = v.co.z + math.sin(v.co.x * 2.3 + v.co.y) * 0.08
        c = cols[-1][1]
        for i in range(len(cols) - 1):
            if z <= cols[i][0] and z > cols[i + 1][0]:
                t = (cols[i][0] - z) / (cols[i][0] - cols[i + 1][0])
                t = t * t * (3 - 2 * t)
                c = cols[i][1].lerp(cols[i + 1][1], t * 0.35)
                break
        if v.co.z > -0.06:
            c = Vector((1, 1, 1))
        a = attr.data[v.index].color
        attr.data[v.index].color = (a[0] * c.x, a[1] * c.y, a[2] * c.z, 1)


def grass_lip():
    """rolled clay band hugging the top edge, with drips running down the cliff"""
    I = LAYOUT["island"]
    lumps = []
    N = 150
    for i in range(N):
        t0, t1 = i / N * 2 * math.pi, (i + 1) / N * 2 * math.pi
        x0, y0 = superellipse(I["a"] * 1.006, I["b"] * 1.006, I["n"], t0)
        x1, y1 = superellipse(I["a"] * 1.006, I["b"] * 1.006, I["n"], t1)
        lumps.append(cap((x0, -y0, -0.05), (x1, -y1, -0.05), 0.11))
        if RND.random() < 0.22:
            L = RND.uniform(0.15, 0.45)
            ox, oy = Vector((x0, -y0, 0)).normalized().x * 0.08, Vector((x0, -y0, 0)).normalized().y * 0.08
            lumps.append(cap((x0 + ox, -y0 + oy, -0.08), (x0 + ox * 1.1, -y0 + oy * 1.1, -0.08 - L), 0.06))
            lumps.append(ball((x0 + ox * 1.1, -y0 + oy * 1.1, -0.08 - L), 0.075))
    return region("grass_lip", lumps, clay_material("grass", COL["grass"], 0.82, "ground"), voxel=0.03, faces=14000, thumbs=0, lump=0.8)


# ----------------------------------------------------------------------------- background diorama
def mountains():
    objs = []
    for i in range(9):
        ang = math.radians(-160 + i * 140 / 8) + RND.uniform(-0.08, 0.08)
        dist = RND.uniform(42, 60)
        cx, cy = math.cos(ang) * dist, -math.sin(ang) * dist * -1
        h, r = RND.uniform(13, 24), RND.uniform(9, 14)
        lumps, snow = [], []
        for k in range(6):
            z = k / 5 * h
            rr = r * (1 - k / 6) + 1.2
            lumps.append(ell((cx + RND.uniform(-1, 1), cy + RND.uniform(-1, 1), z - 8), (rr, rr * 0.85, h / 5)))
        snow.append(ell((cx, cy, h - 8 - 0.5), (r * 0.36, r * 0.32, h * 0.12)))
        for d in range(6):
            a = d / 6 * 2 * math.pi
            snow.append(cap((cx, cy, h - 8.6), (cx + math.cos(a) * r * 0.42, cy + math.sin(a) * r * 0.42, h - 8 - h * 0.28), 0.9))
        objs.append(region(f"mtn{i}", lumps, clay_material("mountain", COL["mountain"], 0.9, "ground"), voxel=0.45, faces=2500, lump=8))
        objs.append(region(f"snow{i}", snow, clay_material("snow", COL["snow"], 0.8), voxel=0.3, faces=1500, lump=4))
    return objs


def cloud(name, c, scale):
    lumps = [ball((c[0] + RND.uniform(-1.6, 1.6) * scale, c[1] + RND.uniform(-0.6, 0.6) * scale, c[2] + RND.uniform(-0.2, 0.5) * scale), RND.uniform(0.6, 1.1) * scale) for _ in range(7)]
    lumps.append(ell((c[0], c[1], c[2] - 0.2 * scale), (2.2 * scale, 0.9 * scale, 0.35 * scale)))
    return region(name, lumps, clay_material("cloud", COL["cloud"], 0.9), voxel=0.12 * scale, faces=1500, lump=2)


def far_island(name, c, r):
    lumps = [ell((c[0], c[1], c[2] - r * 0.5), (r, r * 0.8, r * 0.6)), ell((c[0], c[1], c[2] - r * 1.2), (r * 0.5, r * 0.45, r * 0.6))]
    rock_ = region(name, lumps, clay_material("earth", COL["rock"], 0.85, "ground"), voxel=0.12, faces=2500, lump=3)
    for v in rock_.data.vertices:
        if v.co.z > c[2] - 0.15:
            v.co.z = c[2] - 0.15 + (v.co.z - c[2] + 0.15) * 0.1
    top = region(name + "_top", [ell((c[0], c[1], c[2] - 0.1), (r * 1.02, r * 0.82, 0.18))], clay_material("grass", COL["grass"], 0.82, "ground"), voxel=0.1, faces=1500, lump=2)
    return [rock_, top]


def windmill(base):
    bx, by, bz = base
    tower = [ell((bx, by, bz + 1.6 - k * 0.0), (1.0 - k * 0.05, 1.0 - k * 0.05, 1.7)) for k in range(1)] + \
            [box((bx, by, bz + 1.5), (0.75, 0.75, 1.4), 0.25)]
    roofl = [ell((bx, by, bz + 3.3), (1.05, 1.05, 0.7)), ball((bx, by, bz + 3.9), 0.25)]
    t = region("windmill_tower", tower, clay_material("wall", COL["wall"], 0.78), voxel=0.06, faces=3000, thumbs=10)
    rf = region("windmill_roof", roofl, clay_material("roof", COL["roof"], 0.78), voxel=0.05, faces=2000, thumbs=8)
    blades = [cap((0, 0, 0), (0, -0.4, 0), 0.18)]
    for k in range(4):
        a = k * math.pi / 2
        d = Vector((math.cos(a), 0, math.sin(a)))
        blades.append(cap(tuple(d * 0.2 + Vector((0, -0.45, 0))), tuple(d * 2.6 + Vector((0, -0.45, 0))), 0.06))
        side = Vector((-d.z, 0, d.x))
        blades.append(box(tuple(d * 1.6 + side * 0.25 + Vector((0, -0.45, 0))), (0.95, 0.02, 0.22), 0.03,
                          rot=Quaternion((0, 1, 0), -a)))
    bl = region("windmill_blades", blades, clay_material("canopy2", COL["canopy2"], 0.8), voxel=0.03, faces=3000, thumbs=6)
    bl.location = (bx, by - 1.0, bz + 3.0)
    return [t, rf, bl]


# ----------------------------------------------------------------------------- assemble
def place(proto, entry, coll):
    x, y, z = entry["pos"]
    o = bpy.data.objects.new(f"{proto.name}@{x:.1f},{z:.1f}", proto.data)
    coll.objects.link(o)
    o.location = G(x, y, z)
    o.rotation_euler = Euler((0, 0, entry.get("rot", 0)))
    s = entry.get("scale", 1.0)
    o.scale = (s, s, s)
    return o


def main():
    reset_scene()
    sc = bpy.context.scene
    # -------- props.glb
    protos = {}
    protos["crate"] = crate()
    protos["barrel"] = barrel()
    protos["bomb"] = bomb()
    protos["mushroom"] = mushroom(LAYOUT["bouncers"][0]["radius"])
    a, b = seesaw(LAYOUT["seesaws"][0]["len"])
    protos["seesaw_plank"], protos["seesaw_base"] = a, b
    for k in ("gloves", "bombs", "health"):
        protos[f"pu_{k}"] = powerup(k)
    for p in scatter_protos():
        protos[p.name] = p
    for i, (k, o) in enumerate(protos.items()):
        o.location = (i * 2.0, 20, 0)
        o.name = k
    os.makedirs(OUT, exist_ok=True)
    export_glb(os.path.join(OUT, "props.glb"), objects=list(protos.values()))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, "props.blend"))
    print("[clay] props:", ", ".join(protos))

    # -------- arena.glb
    reset_scene()
    sc = bpy.context.scene
    statics = {"cottage": cottage(0), "cottage2": cottage(1), "pine": pine(), "oak": oak(), "well": well(),
               "fence": fence(3.0), "rock": rock(), "stall": stall()}
    hidden = bpy.data.collections.new("protos")
    for o in statics.values():
        for c in o.users_collection:
            c.objects.unlink(o)
        hidden.objects.link(o)
    placed = []
    for e in LAYOUT["static"]:
        placed.append(place(statics[e["type"]], e, sc.collection))
    isl = island()
    lip = grass_lip()
    bake_vertex_ao([isl, lip], rays=12, dist=0.6, strength=0.7)
    strata_colors(isl)
    bg = mountains()
    for i, (c, s) in enumerate((((-24, 30, 9), 1.8), ((18, 34, 12), 2.2), ((32, 12, 6), 1.5), ((-36, 8, 14), 2.0), ((4, 44, 16), 2.4))):
        bg.append(cloud(f"cloud{i}", c, s))
    for i, (c, s) in enumerate((((-14, 24, -14), 4.0), ((16, 26, -11), 3.5), ((-8, -26, -16), 5.0), ((24, -12, -15), 4.5))):   # sea of clouds below
        bg.append(cloud(f"lowcloud{i}", c, s))
    bg += far_island("far_isle0", (-17, 15, -1.5), 3.2) + far_island("far_isle1", (19, 17, 0.5), 3.8)
    bg += windmill((19, 17, 0.4))
    for k, (x, y, z) in enumerate(((-17.8, 14.6, -1.6), (-16, 16, -1.6))):
        o = bpy.data.objects.new(f"bgpine{k}", statics["pine"].data); sc.collection.objects.link(o)
        o.location = (x, y, z); o.scale = (0.9, 0.9, 0.9)
    for o in bg:
        o["background"] = True
    export_glb(os.path.join(OUT, "arena.glb"), objects=[o for o in sc.collection.objects])
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, "arena.blend"))
    print("[clay] arena exported; island verts", len(isl.data.vertices))


main()
