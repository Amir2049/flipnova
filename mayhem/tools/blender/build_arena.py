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
FACE_SCALE = 1.0   # build_maps.py lowers this: the extra maps ship in the same single-file build


def G(x, y, z):
    """game coords -> blender coords"""
    return Vector((x, -z, y))


COL = dict(grass="#79b04a", grass2="#5f9a3c", dirt="#a5683c", rock="#ffffff", path="#d8c6a0",
           wall="#efe0c2", timber="#74472a", roof="#d4553a", roof2="#4a7fc2", door="#4f8a4a", window="#8fd0e8",
           pine="#3f8c4b", pine2="#2e7746", trunk="#76482a", oak="#8bbd40", oak2="#6ea532", stone="#b8b0a2",
           fence="#a8784a", mountain="#8f93a8", snow="#f3f5fa", cloud="#fbfbff", crate="#c98c4a", crate2="#8a5a30",
           barrel="#9c5b32", band="#4b4b58", mush="#e2443a", dots="#f7f0e0", stem="#eee1c4", bomb="#2a2e46",
           fuse="#d8c8a0", cap="#7d8295", canopy="#e04a3c", canopy2="#f7efe0", fruit="#f08a24", apple="#d8323a",
           pad_red="#d8473a", pad_teal="#2a9c9a", canvas="#3f86c8", gold="#e8b430", steel="#8d93a6",
           flower1="#f5d33a", flower2="#e86aa0", flower3="#f7f3ea", pu_red="#e2443a", pu_blue="#3d7fe0",
           pu_green="#53b84a", pu_box="#f4e9d2", water="#6fc6e8",
           ice="#a9dcf2", ice2="#e8f7ff", sticky="#6fbf3a", impact="#3a3640", stud="#e8533f", mine="#59604a", mine_btn="#e8433a",
           shield="#62b6ee", curse="#8b52c4", curse2="#2a1d3a")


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


def rock():
    lumps = [ell((0, 0, 0.25), (0.6, 0.5, 0.4))] + [ball((RND.uniform(-0.4, 0.4), RND.uniform(-0.3, 0.3), RND.uniform(0.2, 0.5)), RND.uniform(0.2, 0.32)) for _ in range(5)]
    return prop("rock", [("stone", lumps, dict(voxel=0.03, thumbs=10, lump=1.6))])


def ring_post(pad):
    """wrestling-ring corner post: clay pole, padded turnbuckle cushion, gold cap"""
    pc = "pad_red" if pad == 0 else "pad_teal"
    parts = [("steel", [cap((0, 0, -0.05), (0, 0, 0.8), 0.085), ball((0, 0, 0.0), 0.15)], dict(voxel=0.014, thumbs=4)),
             (pc, [ell((0, 0, z), (0.15, 0.15, 0.085)) for z in (0.28, 0.5, 0.72)], dict(voxel=0.012, thumbs=6)),
             ("gold", [ball((0, 0, 0.84), 0.1)], dict(voxel=0.01, kind="gloss", rough=0.35))]
    return prop(f"post{pad}", parts, ao_dist=0.12)


def loft(name, levels, cx, cy, hx, n, N=96, cap_top=True, cap_bottom=True):
    """closed solid through superellipse rings: levels = [(scale, z), ...] bottom -> top"""
    bm = bmesh.new()
    rows = []
    for sc, z in levels:
        row = []
        for i in range(N):
            x, y = superellipse(hx * sc, hx * sc, n, i / N * 2 * math.pi)
            row.append(bm.verts.new((cx + x, cy - y, z)))
        rows.append(row)
    for k in range(len(rows) - 1):
        for i in range(N):
            j = (i + 1) % N
            bm.faces.new((rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]))
    if cap_top:
        c = bm.verts.new((cx, cy, levels[-1][1]))
        for i in range(N):
            bm.faces.new((rows[-1][i], rows[-1][(i + 1) % N], c))
    if cap_bottom:
        c = bm.verts.new((cx, cy, levels[0][1]))
        for i in range(N):
            bm.faces.new((rows[0][(i + 1) % N], rows[0][i], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def ring():
    """rounded-square clay wrestling ring (no ropes - the island edge is the danger).
    Built from exact lofts so the visual matches the frustum collider in arena.js."""
    R = LAYOUT["ring"]
    cx, cy, cz = G(*R["pos"])
    hx, n, h, sk = R["half"], R["n"], R["h"], R["skirt"]
    # apron: sloped red plinth, ground (skirt) -> mat edge (1.0), with a rolled lip
    apron = loft("ring_apron", [(sk + 0.02, cz - 0.15), (sk, cz + 0.02), (1.0 + (sk - 1) * 0.35, cz + h * 0.72), (1.02, cz + h - 0.02), (0.995, cz + h)], cx, cy, hx, n)
    apron.data.materials.append(mat("pad_red"))
    clay_finish(apron, voxel=0.03, lumpiness=1.4, target_faces=7000, seed=11, thumbs=22)
    # canvas mat: slightly proud slab inside the lip
    canvas = loft("ring_mat", [(0.95, cz + h - 0.06), (0.95, cz + h + 0.012), (0.93, cz + h + 0.024)], cx, cy, hx, n)
    canvas.data.materials.append(mat("canvas"))
    clay_finish(canvas, voxel=0.025, lumpiness=0.8, target_faces=5000, seed=12, thumbs=14)
    border, star = [], []
    N = 80
    for i in range(N):
        t0, t1 = i / N * 2 * math.pi, (i + 1) / N * 2 * math.pi
        x0, y0 = superellipse(hx * 0.965, hx * 0.965, n, t0)
        x1, y1 = superellipse(hx * 0.965, hx * 0.965, n, t1)
        border.append(cap((cx + x0, cy - y0, cz + h + 0.02), (cx + x1, cy - y1, cz + h + 0.02), 0.055))
    for k in range(5):     # five-point clay star in the middle of the mat
        a = math.pi / 2 + k * 2 * math.pi / 5
        star.append(cap((cx, cy, cz + h + 0.03), (cx + math.cos(a) * 0.62, cy + math.sin(a) * 0.62, cz + h + 0.03), 0.1))
    star.append(ball((cx, cy, cz + h + 0.03), 0.22))
    bd = region("ring_border", border, clay_material("gold", COL["gold"], 0.4, "gloss"), voxel=0.02, faces=4000, thumbs=10)
    st = region("ring_star", star, clay_material("gold", COL["gold"], 0.35, "gloss"), voxel=0.014, faces=1500)
    for o, top in ((bd, cz + h + 0.05), (st, cz + h + 0.045)):   # press flat so nothing sticks up to trip on
        for v in o.data.vertices:
            if v.co.z > top:
                v.co.z = top + (v.co.z - top) * 0.15
    return [apron, canvas, bd, st]


def bridge(br):
    """plank bridge; top surface at y=0, no rails (you CAN fall off)"""
    (x0, z0), (x1, z1), hw = br["from"], br["to"], br["hw"]
    a, b = G(x0, 0, z0), G(x1, 0, z1)
    d = (b - a); L = d.length; d.normalize()
    side = Vector((-d.y, d.x, 0))
    planks, ropes, posts = [], [], []
    n = int(L / 0.26)
    for i in range(n + 1):
        p = a + d * (i * L / n)
        sag = -0.06 * math.sin(math.pi * i / n)
        planks.append(box(tuple(p + Vector((RND.uniform(-0.02, 0.02), 0, -0.06 + sag))), (0.11, hw + RND.uniform(-0.04, 0.04), 0.055), 0.03,
                          rot=Quaternion((0, 0, 1), math.atan2(d.y, d.x) + RND.uniform(-0.06, 0.06))))
    for s in (1, -1):
        ropes.append(cap(tuple(a + side * s * (hw - 0.1) + Vector((0, 0, -0.13))), tuple(b + side * s * (hw - 0.1) + Vector((0, 0, -0.13))), 0.035))
        for e in (a - d * 0.15, b + d * 0.15):
            posts.append(cap(tuple(e + side * s * (hw + 0.12) + Vector((0, 0, -0.3))), tuple(e + side * s * (hw + 0.12) + Vector((0, 0, 0.45))), 0.07))
            posts.append(ball(tuple(e + side * s * (hw + 0.12) + Vector((0, 0, 0.47))), 0.085))
    pl = region(f"bridge_planks{int(x0)}", planks, mat("fence"), voxel=0.018, faces=int(5000 * FACE_SCALE), thumbs=16)
    for v in pl.data.vertices:
        if v.co.z > 0:
            v.co.z *= 0.2
    return [pl, region(f"bridge_rope{int(x0)}", ropes, mat("fuse"), voxel=0.014, faces=int(1500 * FACE_SCALE), lump=0.5),
            region(f"bridge_posts{int(x0)}", posts, mat("timber"), voxel=0.02, faces=int(2000 * FACE_SCALE), thumbs=6)]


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
    body = []
    for k in range(9):
        z = 0.1 + k * 0.1
        r = 0.31 + 0.06 * math.sin(math.pi * (z - 0.06) / 0.88)
        body.append(ell((0, 0, z), (r, r, 0.085)))
    lid = [ell((0, 0, 0.9), (0.28, 0.28, 0.035)), ell((0, 0, 0.1), (0.28, 0.28, 0.035))]
    bands = []
    for z in (0.16, 0.36, 0.64, 0.84):
        r = 0.32 + 0.06 * math.sin(math.pi * (z - 0.06) / 0.88)
        bands += [cap((math.cos(a0) * r, math.sin(a0) * r, z), (math.cos(a1) * r, math.sin(a1) * r, z), 0.035)
                  for a0, a1 in [(i / 24 * 2 * math.pi, (i + 1) / 24 * 2 * math.pi) for i in range(24)]]
    return prop("barrel", [("barrel", body, dict(voxel=0.016, thumbs=8, lump=0.7)), ("crate2", lid, dict(voxel=0.012)),
                           ("band", bands, dict(voxel=0.012, kind="gloss", rough=0.45))], ao_dist=0.15)


def bomb():
    return prop("bomb", [("bomb", [ball((0, 0, 0), 0.26), ell((0, 0, 0.02), (0.27, 0.27, 0.25))], dict(voxel=0.01, thumbs=8)),
                         ("cap", [cap((0, 0, 0.22), (0, 0, 0.3), 0.07)], dict(voxel=0.008)),
                         ("fuse", [cap((0, 0, 0.3), (0.04, 0, 0.4), 0.018), cap((0.04, 0, 0.4), (0.1, 0, 0.44), 0.016)], dict(voxel=0.006, lump=0.4))],
                ground=False, ao_dist=0.1)


def bomb_variants():
    """Ballistica's bomb types (ice / sticky / impact / land mine), sculpted in our clay style."""
    fuse = [cap((0, 0, 0.3), (0.04, 0, 0.4), 0.018), cap((0.04, 0, 0.4), (0.1, 0, 0.44), 0.016)]
    out = {}
    # ice: pale glassy ball with frosty facets
    shards = [ball((0.26 * math.cos(a) * math.cos(e), 0.26 * math.sin(a) * math.cos(e), 0.26 * math.sin(e)), 0.075)
              for e in (-0.5, 0.15, 0.75) for a in [i / 6 * 2 * math.pi + e for i in range(6)]]
    out["bomb_ice"] = prop("bomb_ice", [("ice", [ball((0, 0, 0), 0.25)], dict(voxel=0.01, thumbs=6)), ("ice2", shards, dict(voxel=0.009, lump=0.5)),
                                        ("cap", [cap((0, 0, 0.22), (0, 0, 0.3), 0.07)], dict(voxel=0.008)), ("fuse", fuse, dict(voxel=0.006, lump=0.4))], ground=False, ao_dist=0.1)
    # sticky: green goo ball with drips
    goo = [ball((0, 0, 0), 0.26)] + [ell((0.2 * math.cos(a), 0.2 * math.sin(a), -0.08), (0.08, 0.08, 0.16)) for a in [i / 5 * 2 * math.pi for i in range(5)]]
    out["bomb_sticky"] = prop("bomb_sticky", [("sticky", goo, dict(voxel=0.01, thumbs=4, lump=1.4)),
                                              ("cap", [cap((0, 0, 0.22), (0, 0, 0.3), 0.07)], dict(voxel=0.008)), ("fuse", fuse, dict(voxel=0.006, lump=0.4))], ground=False, ao_dist=0.1)
    # impact: dark ball covered in red studs (explodes on contact once armed)
    studs = [ball((0.25 * math.cos(a) * math.cos(e), 0.25 * math.sin(a) * math.cos(e), 0.25 * math.sin(e)), 0.06)
             for e in (-0.9, -0.3, 0.3, 0.9) for a in [i / 5 * 2 * math.pi + e for i in range(5)]]
    out["bomb_impact"] = prop("bomb_impact", [("impact", [ball((0, 0, 0), 0.24)], dict(voxel=0.01, thumbs=6)), ("stud", studs, dict(voxel=0.008))],
                              ground=False, ao_dist=0.1)
    # land mine: flat clay puck with a red push-button
    out["land_mine"] = prop("land_mine", [("mine", [ell((0, 0, 0.06), (0.32, 0.32, 0.07)), ell((0, 0, 0.1), (0.22, 0.22, 0.05))], dict(voxel=0.01, thumbs=8)),
                                          ("mine_btn", [ell((0, 0, 0.15), (0.08, 0.08, 0.05))], dict(voxel=0.008))], ground=False, ao_dist=0.1)
    return out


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
    elif kind in ("ice", "sticky", "impact"):
        col = kind
        if kind == "ice":   # snowflake: three crossed bars
            icon = [cap((math.cos(a) * 0.13, -0.31, math.sin(a) * 0.13), (-math.cos(a) * 0.13, -0.31, -math.sin(a) * 0.13), 0.028) for a in (0, math.pi / 3, 2 * math.pi / 3)]
        elif kind == "sticky":
            icon = [ball((0, -0.31, 0.03), 0.09), ell((0.05, -0.31, -0.08), (0.03, 0.03, 0.07)), ell((-0.05, -0.31, -0.06), (0.03, 0.03, 0.05))]
        else:
            icon = [ball((0, -0.31, 0), 0.08)] + [ball((math.cos(a) * 0.1, -0.31, math.sin(a) * 0.1), 0.03) for a in [i / 6 * 2 * math.pi for i in range(6)]]
    elif kind == "mines":
        icon = [ell((0, -0.31, -0.02), (0.13, 0.04, 0.05)), ell((0, -0.31, 0.04), (0.05, 0.04, 0.03))]
        col = "mine_btn"
    elif kind == "shield":   # dome bubble outline
        icon = [cap((math.cos(a0) * 0.13, -0.31, math.sin(a0) * 0.13 - 0.05), (math.cos(a1) * 0.13, -0.31, math.sin(a1) * 0.13 - 0.05), 0.025)
                for a0, a1 in [(i / 8 * math.pi, (i + 1) / 8 * math.pi) for i in range(8)]] + [cap((-0.14, -0.31, -0.06), (0.14, -0.31, -0.06), 0.025)]
        col = "shield"
    elif kind == "curse":    # frowning face
        icon = [ball((sx * 0.06, -0.31, 0.05), 0.03) for sx in (1, -1)] + [cap((math.cos(a0) * 0.08, -0.31, math.sin(a0) * 0.08 - 0.1), (math.cos(a1) * 0.08, -0.31, math.sin(a1) * 0.08 - 0.1), 0.02)
                                                                            for a0, a1 in [(i / 5 * math.pi, (i + 1) / 5 * math.pi) for i in range(5)]]
        col = "curse"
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
    boxcol = "curse2" if kind == "curse" else "pu_box"
    return prop(f"pu_{kind}", [(boxcol, boxl, dict(voxel=0.012, thumbs=6)), (col, icons, dict(voxel=0.01))], ground=False, ao_dist=0.08)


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


def island(I=None, name="island", cx=0.0, cy=0.0):
    I = I or LAYOUT["island"]
    a, b, n = I["a"], I["b"], I["n"]
    ds = I.get("depth", 5.5) / 5.5
    rings = [(0.0, 1.0), (-0.12, 1.012), (-0.35, 1.0), (-0.8, 0.95), (-1.5, 0.86), (-2.4, 0.7), (-3.4, 0.5), (-4.4, 0.28), (-5.2, 0.1), (-5.6, 0.02)]
    rings = [(z * ds if k > 2 else z, sc) for k, (z, sc) in enumerate(rings)]
    N = 128 if a > 5 else 64
    bm = bmesh.new()
    rows = []
    noise = [RND.uniform(-1, 1) for _ in range(N)]
    for k, (z, sc) in enumerate(rings):
        row = []
        for i in range(N):
            t = i / N * 2 * math.pi
            x, y = superellipse(a, b, n, t)
            wob = 1.0 + (0.06 * (noise[i] + noise[(i + 3) % N] * 0.5) * min(1, k / 3) if k > 1 else 0)
            row.append(bm.verts.new((cx + x * sc * wob, cy - y * sc * wob, z)))
        rows.append(row)
    top_c = bm.verts.new((cx, cy, 0))
    bot_c = bm.verts.new((cx, cy, -5.8 * ds))
    for i in range(N):
        j = (i + 1) % N
        bm.faces.new((top_c, rows[0][i], rows[0][j]))
        for k in range(len(rows) - 1):
            bm.faces.new((rows[k][j], rows[k][i], rows[k + 1][i], rows[k + 1][j]))
        bm.faces.new((rows[-1][j], rows[-1][i], bot_c))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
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
            r = Vector((v.co.x - cx, v.co.y - cy, 0)).normalized() if abs(v.co.x - cx) + abs(v.co.y - cy) > 0.01 else Vector()
            v.co += r * nz * 0.18 * k
    sm = ob.modifiers.new("sm", 'SMOOTH'); sm.factor = 0.4; sm.iterations = 2
    sm.vertex_group = ""
    clay_lib._apply_all(ob)
    for v in ob.data.vertices:
        if v.co.z > -0.05:
            v.co.z = 0.0
    dm = ob.modifiers.new("dec", 'DECIMATE'); dm.ratio = min(1.0, (26000 if a > 5 else 6000) * FACE_SCALE / max(1, len(ob.data.polygons)))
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


def grass_lip(I=None, name="grass_lip", cx=0.0, cy=0.0, skip=None):
    """rolled clay band hugging the top edge, with drips running down the cliff"""
    I = I or LAYOUT["island"]
    lumps = []
    N = 150 if I["a"] > 5 else 60
    for i in range(N):
        t0, t1 = i / N * 2 * math.pi, (i + 1) / N * 2 * math.pi
        x0, y0 = superellipse(I["a"] * 1.006, I["b"] * 1.006, I["n"], t0)
        x1, y1 = superellipse(I["a"] * 1.006, I["b"] * 1.006, I["n"], t1)
        if skip and skip(cx + x0, y0):
            continue
        lumps.append(cap((cx + x0, cy - y0, -0.05), (cx + x1, cy - y1, -0.05), 0.11))
        if RND.random() < 0.22:
            L = RND.uniform(0.15, 0.45)
            ox, oy = Vector((x0, -y0, 0)).normalized().x * 0.08, Vector((x0, -y0, 0)).normalized().y * 0.08
            lumps.append(cap((cx + x0 + ox, cy - y0 + oy, -0.08), (cx + x0 + ox * 1.1, cy - y0 + oy * 1.1, -0.08 - L), 0.06))
            lumps.append(ball((cx + x0 + ox * 1.1, cy - y0 + oy * 1.1, -0.08 - L), 0.075))
    return region(name, lumps, clay_material("grass", COL["grass"], 0.82, "ground"), voxel=0.03, faces=int(14000 * (FACE_SCALE if FACE_SCALE == 1.0 else FACE_SCALE * N / 150)), thumbs=0, lump=0.8)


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
    protos.update(bomb_variants())
    for k in ("gloves", "bombs", "health", "ice", "sticky", "impact", "mines", "shield", "curse"):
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
    statics = {"pine": pine(), "rock": rock(), "post0": ring_post(0), "post1": ring_post(1)}
    hidden = bpy.data.collections.new("protos")
    for o in statics.values():
        for c in o.users_collection:
            c.objects.unlink(o)
        hidden.objects.link(o)
    placed = []
    for e in LAYOUT["static"]:
        key = e["type"] + (str(e.get("pad", 0)) if e["type"] == "post" else "")
        placed.append(place(statics[key], e, sc.collection))
    on_bridge = lambda x, gz: any(abs(gz - br["from"][1]) < br["hw"] + 0.15 and min(br["from"][0], br["to"][0]) - 0.3 < x < max(br["from"][0], br["to"][0]) + 0.3
                                  for br in LAYOUT["bridges"])
    lands = [island()]
    lips = [grass_lip(skip=lambda x, gz: on_bridge(x, gz))]
    for k, it in enumerate(LAYOUT["islets"]):
        gx, gz = it["c"]
        lands.append(island(it, f"islet{k}", gx, -gz))
        lips.append(grass_lip(it, f"islet_lip{k}", gx, -gz, skip=lambda x, y_, gz0=gz: on_bridge(x, gz0 + y_)))
    set_pieces = ring()
    for br in LAYOUT["bridges"]:
        set_pieces += bridge(br)
    bake_vertex_ao(lands + lips + set_pieces, rays=12, dist=0.6, strength=0.7)
    for isl in lands:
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


if __name__ == "__main__":
    main()
