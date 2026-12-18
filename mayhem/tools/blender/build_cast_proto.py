"""
CAST PROTOTYPE: three toy-proportioned clay wrestlers, sculpted as static blockouts to judge
silhouette and readability from the GAMEPLAY camera before any rigging (docs/CHARACTER_DIRECTION.md).

  blender -b --factory-startup -P tools/blender/build_cast_proto.py -- <out_dir> [relampago,titan,doble]

Toy grid (all three): feet at z 0, about 1.1-1.3 m tall, head 34-45 % of the height, legs <= 22 %,
arms that end at the hip, mitten hands, bean feet. Adult cues (goatee, walrus moustache, pencil
moustache, heavy brows) keep them grown-up wrestlers, not kids.
Conventions as build_character.py: Blender Z-up, faces -Y.
"""
import bpy, sys, os, math, re
from mathutils import Vector, Quaternion, Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, clay_lib
importlib.reload(clay_lib)
from clay_lib import *

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp"
WHO = (argv[1] if len(argv) > 1 else "relampago,titan,doble,sonrisa,casco").split(",")


def surf(c, s, x, z, k=1.0, back=False):
    """point on an ellipsoid head (centre c, half sizes s), front (-Y) or back (+Y) side"""
    dx, dz = (x - c[0]) / (s[0] * k), (z - c[2]) / (s[2] * k)
    t = math.sqrt(max(0.0, 1 - dx * dx - dz * dz)) * s[1] * k
    return Vector((x, c[1] + (t if back else -t), z))


def both(fn):
    return fn(1) + fn(-1)


def eyes(c, s, ex, ez, r, look=(0, 0), squash=1.0, name="eye", lid=None, tilt=0.0, lid_cover=0.32):
    """stop-motion eyes: round glossy eyeballs bulging well out of the head, a dark pupil, a highlight,
    and a heavy clay upper lid over each (tilt > 0 = angry/determined, < 0 = worried/sly)"""
    white = clay_material("eye_white", "#f2eee2", 0.28, "gloss")
    black = clay_material("pupil", "#141012", 0.22, "gloss")
    parts = []
    for sx in (1, -1):
        p = surf(c, s, ex * sx, ez) + Vector((0, r * 0.38, 0))               # about 60 % of the ball sticks out
        w = uv_sphere(f"{name}_w{sx}", p, r, (1, 0.95, 1.08 * squash), 24, 16, white); apply_transform(w)
        d = Vector((look[0] * 0.38 * sx, -1, look[1] * 0.3)).normalized()
        q = uv_sphere(f"{name}_p{sx}", p + d * r * 0.86, r * 0.46, (1, 0.42, 1.05), 16, 10, black)
        q.rotation_euler = Vector((0, -1, 0)).rotation_difference(d).to_euler(); apply_transform(q)
        h = uv_sphere(f"{name}_h{sx}", p + d * r * 0.98 + Vector((-r * 0.2, 0, r * 0.25)), r * 0.12, (1, 0.6, 1), 8, 6, white); apply_transform(h)
        parts += [w, q, h]
        if lid:
            L = uv_sphere(f"{name}_lid{sx}", (0, 0, 0), r * 1.1, (1, 1, 1.05), 24, 14, clay_material(f"{name}_lid", lid), keep=lambda co: co.z > r * (1 - 2 * lid_cover))
            L.rotation_euler = Euler((math.radians(-25), math.radians(tilt * sx), 0)); apply_transform(L)
            sol = L.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = r * 0.16; sol.offset = 1
            clay_lib._apply_all(L)
            L.location = p; apply_transform(L)
            parts.append(clay_finish(L, voxel=0.0035, lumpiness=0.6, seed=int(ex * 1000) + (sx > 0)))
    return parts


def strands(paths, r, taper=0.55):
    """sculpted hair: each path becomes a tapering clay strand; side by side they leave grooves"""
    L = []
    for pts in paths:
        n = len(pts) - 1
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            L.append(cap(a, b, r * (1 - taper * i / max(1, n))))
    return L


def nose(at, r, name, color):
    return region(name, color, [ball(tuple(at), r), ball(tuple(Vector(at) + Vector((0, -r * 0.35, -r * 0.35))), r * 0.8)], thumbs=1, seed=77, lumpiness=0.8, voxel=0.005)


def region(name, color, lumps, kind="clay", rough=0.8, voxel=0.008, thumbs=6, lumpiness=1.0, seed=1):
    """one clay part. Stop-motion finish: pressure lumps x2.6 and three times the thumb marks of the old cast"""
    return sculpt_region(name, lumps, clay_material(name, color, rough, kind), voxel=voxel, res=voxel * 1.3,
                         seed=seed, thumbs=thumbs * 3 + 3, target_faces=4500, lumpiness=lumpiness * 2.6)


def zig(points, r):
    return [cap(a, b, r) for a, b in zip(points, points[1:])]


def paint(ob, material, test):
    """give the faces of an already sculpted part whose centre passes test(world point) another clay colour
    (a costume painted onto the same clay surface: exact, no second shell, no z-fighting)"""
    names = [m.name for m in ob.data.materials]
    if material.name not in names:
        ob.data.materials.append(material); names.append(material.name)
    i, mw, n = names.index(material.name), ob.matrix_world, 0
    for f in ob.data.polygons:
        if test(mw @ f.center):
            f.material_index = i; n += 1
    return n


def cut(ob, co, no):
    """bisect a sculpted part with a plane, so a costume edge painted there is a clean line, not a zigzag of faces"""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector(co), plane_no=Vector(no))
    bm.to_mesh(ob.data); bm.free(); ob.data.update()


def loop_at(ob, z, eps=1e-4):
    """(world point, world normal) of the vertices a cut() left on the plane z, sorted around the body"""
    mw, nm = ob.matrix_world, ob.matrix_world.to_3x3()
    out = [(mw @ v.co, (nm @ v.normal).normalized()) for v in ob.data.vertices if abs((mw @ v.co).z - z) < eps]
    return sorted(out, key=lambda q: math.atan2(q[0].y, q[0].x))


def surface_arc(ob, centre, a0, a1, n):
    """points on a part's surface along an arc over it in the YZ plane through `centre` (front -Y, over the top, to +Y)"""
    c, inv, out = Vector(centre), ob.matrix_world.inverted(), []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        d = Vector((0, -math.cos(a), math.sin(a)))
        ok, loc, nrm, _ = ob.ray_cast(inv @ (c + d * 1.5), (inv.to_3x3() @ -d).normalized())
        if ok:
            out.append((ob.matrix_world @ loc, (ob.matrix_world.to_3x3() @ nrm).normalized()))
    return out


def seg_d(p, a, b):
    a, b = Vector(a), Vector(b); ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length


def cape_shell(name, color, r_off, thick, seed, A=math.radians(112)):
    """a flared clay cape hanging from the shoulders, behind the body: a cone segment with a scalloped
    hem, solidified and passed through clay_finish (voxel remesh, pressure lumps)"""
    import bmesh
    NA, NT = 28, 14
    bm = bmesh.new(); grid = []
    for j in range(NT + 1):
        t = j / NT; row = []
        for i in range(NA + 1):
            a = -A + 2 * A * i / NA
            r = 0.165 + 0.4 * t ** 1.1 + r_off
            z = 0.585 - 0.46 * t + 0.03 * t * t * math.cos(7 * a)          # scalloped, slightly lifted hem
            row.append(bm.verts.new((math.sin(a) * r, math.cos(a) * r * 0.92 + 0.03, z)))
        grid.append(row)
    for j in range(NT):
        for i in range(NA):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    me.materials.append(clay_material(name, color))
    sol = ob.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = thick; sol.offset = 0
    clay_lib._apply_all(ob)
    return clay_finish(ob, voxel=0.0055, lumpiness=0.45, target_faces=2500, seed=seed, thumbs=3)


# ------------------------------------------------------------------------------------------------
def relampago():
    """bouncy mover: round masked head wider than the body, pear torso, springy boots, two long mask ribbons"""
    C = dict(skin="#b97d55", mask="#3157a8", bolt="#e6bd4a", pants="#2b9a8a", boot="#e0b24c", sole="#2a2f36", band="#eee6d4", beard="#3a2418")   # muted, earthy stop-motion tones
    HC, HS = (0, 0.0, 0.84), (0.25, 0.235, 0.255)
    P = []
    P.append(region("rel_mask", C["mask"], [ell(HC, HS), ell((0, 0.06, 0.70), (0.2, 0.16, 0.08))], thumbs=6, seed=3))
    P.append(region("rel_skin", C["skin"], [
        ell((0, -0.07, 0.655), (0.15, 0.15, 0.085)),                        # chin and mouth below the mask
        ell((0, 0, 0.47), (0.16, 0.125, 0.13)), ell((0, -0.02, 0.43), (0.14, 0.12, 0.1))] +   # bare pear chest
        both(lambda s: [cap((0.15 * s, 0, 0.52), (0.25 * s, -0.03, 0.38), 0.048),          # short arms
                        ball((0.265 * s, -0.04, 0.34), 0.068)]), thumbs=10, seed=5))         # mitten fists
    # taped fists in the boot yellow: the punching hand reads against skin, mask and pants from the game camera
    P.append(region("rel_glove", C["boot"], both(lambda s: [ball((0.267 * s, -0.042, 0.338), 0.08)]), thumbs=3, seed=19))
    P.append(region("rel_band", C["band"], both(lambda s: [cap((0.232 * s, -0.025, 0.405), (0.25 * s, -0.035, 0.375), 0.052)]), thumbs=2, seed=7))
    P.append(region("rel_pants", C["pants"], [ell((0, 0, 0.33), (0.165, 0.13, 0.085))] +
                    both(lambda s: [cap((0.08 * s, 0, 0.3), (0.095 * s, 0, 0.15), 0.07), ball((0.095 * s, 0, 0.18), 0.078)]), thumbs=8, seed=9))
    P.append(region("rel_boot", C["boot"], both(lambda s: [ell((0.1 * s, -0.035, 0.085), (0.085, 0.12, 0.07)), ball((0.1 * s, -0.13, 0.08), 0.055)]), thumbs=4, seed=11))
    P.append(region("rel_sole", C["sole"], both(lambda s: [ell((0.1 * s, -0.04, 0.022), (0.09, 0.13, 0.024))]), thumbs=0, seed=12, lumpiness=0.3))
    # lightning bolt on the forehead, two long ribbons trailing from the back of the mask
    bolt = [surf(HC, HS, x, z, 1.035) for x, z in ((-0.045, 1.075), (0.03, 1.005), (-0.025, 0.995), (0.045, 0.925))]
    rib = both(lambda s: zig([(0.05 * s, 0.215, 0.86), (0.085 * s, 0.29, 0.75), (0.06 * s, 0.33, 0.63), (0.1 * s, 0.37, 0.52), (0.085 * s, 0.4, 0.42)], 0.027))
    P.append(region("rel_bolt", C["bolt"], zig(bolt, 0.028) + rib, thumbs=0, seed=13, lumpiness=0.4, voxel=0.006))
    # big expressive eyes in white mask holes, eager brows, grin with a little goatee (adult cue)
    holes = both(lambda s: [ell(tuple(surf(HC, HS, 0.09 * s, 0.85) + Vector((0, 0.015, 0))), (0.075, 0.03, 0.085))])
    P.append(region("rel_holes", C["band"], holes, thumbs=0, seed=14, lumpiness=0.3, voxel=0.006))
    P += eyes(HC, HS, 0.09, 0.85, 0.062, look=(0.15, 0), name="rel_eye", lid=C["mask"], tilt=12)
    P.append(region("rel_brow", C["bolt"], both(lambda s: [cap(tuple(surf(HC, HS, 0.035 * s, 0.945, 1.07)), tuple(surf(HC, HS, 0.16 * s, 0.99, 1.05)), 0.022)]), thumbs=0, seed=15, lumpiness=0.3, voxel=0.005))
    P.append(region("rel_nose", C["mask"], [ball(tuple(surf(HC, HS, 0, 0.77, 1.0)), 0.036), ball(tuple(surf(HC, HS, 0, 0.75, 1.0) + Vector((0, -0.012, 0))), 0.03)], thumbs=1, seed=18, lumpiness=0.6, voxel=0.005))   # nose bump under the mask
    JC, JS = (0, -0.07, 0.655), (0.15, 0.15, 0.085)
    P.append(region("rel_mouth", "#4a1c1a", zig([tuple(surf(JC, JS, x, 0.672 - 1.6 * (0.07 ** 2 - x * x)) + Vector((0, 0.006, 0))) for x in (-0.07, -0.04, 0, 0.04, 0.07)], 0.013),
                    thumbs=0, seed=16, lumpiness=0.2, voxel=0.005))
    g0 = surf((0, -0.07, 0.655), (0.15, 0.15, 0.085), 0, 0.61)
    P.append(region("rel_beard", C["beard"], strands([[tuple(g0 + Vector((dx, 0.006, 0))), tuple(g0 + Vector((dx * 1.3, -0.004, -0.035))), tuple(g0 + Vector((dx * 0.8, 0.0, -0.06)))] for dx in (-0.022, -0.008, 0.008, 0.022)], 0.012), thumbs=0, seed=17, lumpiness=0.3, voxel=0.004))   # strand-sculpted goatee
    return P


def titan():
    """defensive heavy: a boulder dome of shoulders, head sunk forward into it, tiny legs, huge fists"""
    C = dict(skin="#b56e48", trunks="#56703c", band="#c2463a", tape="#e8dfcc", boot="#563a28", hair="#33211a")
    HC, HS = (0, -0.13, 0.99), (0.2, 0.19, 0.2)
    P = []
    P.append(region("tit_skin", C["skin"], [
        ell((0, 0.02, 0.62), (0.4, 0.3, 0.3)),                              # the dome
        ell((0, -0.02, 0.48), (0.33, 0.26, 0.2)),
        ell(HC, HS), ell((0, -0.19, 0.89), (0.15, 0.12, 0.08))] +             # head + jaw
        both(lambda s: [ball((0.38 * s, 0.02, 0.7), 0.15), cap((0.4 * s, 0, 0.66), (0.48 * s, -0.05, 0.4), 0.105),
                        ball((0.5 * s, -0.08, 0.31), 0.145)]), thumbs=14, seed=21, voxel=0.01))
    P.append(region("tit_tape", C["tape"], both(lambda s: [cap((0.47 * s, -0.05, 0.43), (0.49 * s, -0.065, 0.39), 0.112)]), thumbs=2, seed=22))
    # taped fists: big cream balls of tape around the skin fists, so a punch reads from the game camera
    P.append(region("tit_fist", C["tape"], both(lambda s: [ball((0.5 * s, -0.082, 0.308), 0.162)]), thumbs=4, seed=27, voxel=0.01))
    # a one-piece wrestling singlet in the trunks colour: the belly is the singlet (the skin clay cut clean at a
    # chest line and recoloured below it, with a rolled clay rim on the cut), and two flat clay straps are laid
    # over the shoulders. Breaks the terracotta boulder into head / bare chest and arms / singlet / taped fists.
    skin, NECK = P[0], 0.5
    def arm_or_head(p):
        for s in (1, -1):
            if seg_d(p, (0.4 * s, 0, 0.66), (0.48 * s, -0.05, 0.4)) < 0.16 or (p - Vector((0.38 * s, 0.02, 0.7))).length < 0.18 or (p - Vector((0.5 * s, -0.08, 0.31))).length < 0.21:
                return True
        return ((p.x - HC[0]) / HS[0]) ** 2 + ((p.y - HC[1]) / HS[1]) ** 2 + ((p.z - HC[2]) / HS[2]) ** 2 < 1.25
    cut(skin, (0, 0, NECK), (0, 0, 1))
    trunks_mat = clay_material("tit_trunks", C["trunks"], 0.8)
    n = paint(skin, trunks_mat, lambda p: p.z < NECK and not arm_or_head(p))
    paint(skin, clay_material("tit_fist", C["tape"]), lambda p: any((p - Vector((0.5 * s, -0.08, 0.31))).length < 0.175 for s in (1, -1)))   # no skin between tape and fist
    rim = [v for v in loop_at(skin, NECK) if not arm_or_head(v[0])]
    rim_l = [ball(tuple(co + no * 0.004), 0.016) for co, no in rim[::2]]
    straps = []
    for sx in (1, -1):
        prev = None
        for co, no in surface_arc(skin, (0.2 * sx, 0.02, 0.6), -0.25, math.pi + 0.25, 40):
            if co.z < NECK - 0.005 or (arm_or_head(co) and co.z > 0.78): continue
            if prev is None or (co - prev).length > 0.016:
                straps.append(ell(tuple(co + no * 0.009), (0.038, 0.038, 0.013), rot=Vector((0, 0, 1)).rotation_difference(no))); prev = co
    P.append(region("tit_strap", C["trunks"], rim_l + straps, thumbs=1, seed=28, lumpiness=0.35, voxel=0.005))
    print(f"[titan] singlet faces: {n}, rim balls {len(rim_l)}, strap lumps {len(straps)}")
    P.append(region("tit_trunks", C["trunks"], [ell((0, 0, 0.3), (0.31, 0.25, 0.13))] +
                    both(lambda s: [ball((0.15 * s, 0, 0.2), 0.11)]), thumbs=8, seed=23, voxel=0.01))
    P.append(region("tit_boot", C["boot"], both(lambda s: [cap((0.15 * s, 0, 0.16), (0.155 * s, -0.02, 0.07), 0.095), ell((0.155 * s, -0.06, 0.05), (0.11, 0.15, 0.055))]), thumbs=4, seed=24))
    kb = math.sqrt(1 - ((1.135 - HC[2]) / HS[2]) ** 2) * 1.04                 # headband up on the crown, clear of the unibrow
    ring_pts = [(HC[0] + math.sin(a) * HS[0] * kb, HC[1] - math.cos(a) * HS[1] * kb, 1.135) for a in [i / 24 * 2 * math.pi for i in range(24)]]
    P.append(region("tit_band", C["band"], [ball(p, 0.032) for p in ring_pts] + [cap((0.02, 0.0, 1.135), (0.07, 0.14, 1.0), 0.025), cap((-0.02, 0.0, 1.135), (-0.03, 0.15, 1.02), 0.025)], thumbs=0, seed=25, lumpiness=0.4, voxel=0.006))
    P += eyes(HC, HS, 0.078, 1.0, 0.058, look=(0, -0.05), squash=0.95, name="tit_eye", lid=C["skin"], tilt=18, lid_cover=0.38)
    P.append(nose(surf(HC, HS, 0, 0.95, 1.02), 0.052, "tit_nose", C["skin"]))
    # unibrow: two rows of short strands standing proud of the forehead, above the eyelids
    brow = [[tuple(surf(HC, HS, x - 0.02, 1.062 + 0.03 * abs(x) / 0.14, 1.1)), tuple(surf(HC, HS, x + 0.024, 1.066 + 0.03 * abs(x + 0.02) / 0.14, 1.1))]
            for x in (-0.14, -0.105, -0.07, -0.035, 0.0, 0.035, 0.07, 0.105)]
    # walrus moustache in front of the jaw, under the nose: strands sweeping down and out
    mou = both(lambda s: [[(0.012 * s + k * 0.005 * s, -0.375 + k * 0.004, 0.915 - k * 0.006),
                           (0.07 * s + k * 0.01 * s, -0.36 + k * 0.004, 0.9 - k * 0.008),
                           (0.12 * s + k * 0.008 * s, -0.315, 0.85 - k * 0.012)] for k in range(5)])
    P.append(region("tit_hair", C["hair"], strands(brow, 0.019, 0.25) + strands(mou, 0.019, 0.45), thumbs=0, seed=26, lumpiness=0.25, voxel=0.0042))   # sculpted strands, grooves between
    return P


def doble():
    """tricky deceiver: tall egg head with a soft-serve swirl quiff, a SECOND painted face on the back
    of the head (which way is he facing?), neck ruff, harlequin tunic, thin legs, curled pointy shoes"""
    C = dict(skin="#d6a982", hair="#3a2050", tunic="#6b4a9e", diamond="#68b89a", ruff="#ece3cf", glove="#ece6d8", tights="#2c2438", shoe="#68b89a", paint="#2a1f33")
    HC, HS = (0, 0, 0.86), (0.215, 0.205, 0.27)
    P = []
    P.append(region("dob_skin", C["skin"], [ell(HC, HS)], thumbs=5, seed=31, voxel=0.007))
    # a big question-mark curl: his trademark, readable from the gameplay camera
    q = [(0, 0.03, 1.07), (0, 0.04, 1.17), (0, 0.0, 1.26), (0, -0.07, 1.29), (0, -0.13, 1.26), (0, -0.15, 1.2)]
    curl = [cap(a, b, 0.085 - i * 0.009) for i, (a, b) in enumerate(zip(q, q[1:]))] + [ball((0, -0.14, 1.19), 0.04)]
    comb = []                                                              # hair combed back in sculpted strands
    for x in [i * 0.032 for i in range(-6, 7)]:
        k = math.sqrt(max(0.05, 1 - (x / 0.215) ** 2))
        comb.append([(x * (1 + 0.04 * j), HC[1] + math.sin(th) * HS[1] * 1.03 * k, HC[2] + math.cos(th) * HS[2] * 1.03 * k)
                     for j, th in enumerate([math.radians(a) for a in (-48, -15, 20, 60, 100)])])
    P.append(region("dob_hair", C["hair"], curl + strands(comb, 0.026, 0.25) + [ell((0, 0.03, 1.0), (0.19, 0.185, 0.12))], thumbs=2, seed=32, voxel=0.0045, lumpiness=0.4))
    # a BIG two-tone pleated ruff: from the high gameplay camera he reads as a head on a wide plate
    pleat = lambda k: [ball((math.sin(a) * 0.2, -math.cos(a) * 0.185, 0.6 - 0.02 * (i % 2)), 0.075) for i, a in enumerate([j / 16 * 2 * math.pi for j in range(16)]) if i % 2 == k]
    P.append(region("dob_ruff", C["ruff"], pleat(0) + [ell((0, 0, 0.6), (0.12, 0.11, 0.05))], thumbs=0, seed=33, lumpiness=0.5))
    P.append(region("dob_ruff2", C["diamond"], pleat(1), thumbs=0, seed=40, lumpiness=0.5))
    P.append(region("dob_tunic", C["tunic"], [ell((0, 0, 0.45), (0.145, 0.115, 0.15)), ell((0, 0, 0.33), (0.15, 0.12, 0.07))] +
                    both(lambda s: [cap((0.13 * s, 0, 0.53), (0.245 * s, -0.04, 0.385), 0.045)]), thumbs=8, seed=34))
    dia = [box((x, -0.118, z), (0.018, 0.004, 0.018), r=0.008, rot=Quaternion((0, 1, 0), math.pi / 4)) for x, z in ((0, 0.5), (-0.055, 0.44), (0.055, 0.44), (0, 0.38))]
    P.append(region("dob_diamond", C["diamond"], dia, thumbs=0, seed=35, lumpiness=0.2, voxel=0.005))
    # REVERSIBLE TWO-TONE CAPE: violet outside, mint lining. From the high gameplay camera the mint lining
    # frames him and widens his shape (it was too close to Relámpago's, docs/CHARACTER_DIRECTION.md)
    P.append(cape_shell("dob_cape", C["tunic"], 0.0, 0.02, 41))
    P.append(cape_shell("dob_lining", C["diamond"], -0.022, 0.016, 42))
    P.append(region("dob_clasp", "#ffd23f", both(lambda s: [ball((0.12 * s, -0.06, 0.575), 0.03)]), thumbs=0, seed=43, lumpiness=0.3, voxel=0.005))
    P.append(region("dob_glove", C["glove"], both(lambda s: [ball((0.255 * s, -0.05, 0.355), 0.058)]), thumbs=2, seed=36))
    P.append(region("dob_tights", C["tights"], both(lambda s: [cap((0.07 * s, 0, 0.3), (0.08 * s, 0, 0.09), 0.056)]), thumbs=2, seed=37))
    P.append(region("dob_shoe", C["shoe"], both(lambda s: [ell((0.08 * s, -0.07, 0.05), (0.055, 0.14, 0.048)), cap((0.08 * s, -0.17, 0.06), (0.08 * s, -0.24, 0.11), 0.026), ball((0.08 * s, -0.235, 0.13), 0.03)]), thumbs=0, seed=38))
    # front face: big eyes, one brow cocked, sly smile, curled pencil moustache
    P += eyes(HC, HS, 0.078, 0.89, 0.056, look=(-0.45, 0), name="dob_eye", lid=C["skin"], tilt=-10, lid_cover=0.4)
    P.append(nose(surf(HC, HS, 0, 0.83, 1.0) + Vector((0, -0.01, 0)), 0.034, "dob_nose", C["skin"]))
    brows = [cap(tuple(surf(HC, HS, 0.03, 0.97, 1.02)), tuple(surf(HC, HS, 0.13, 1.0, 1.01)), 0.012),      # raised
             cap(tuple(surf(HC, HS, -0.03, 0.955, 1.02)), tuple(surf(HC, HS, -0.13, 0.94, 1.01)), 0.012)]   # flat
    mous = both(lambda s: zig([tuple(surf(HC, HS, 0.0, 0.775, 1.02)), tuple(surf(HC, HS, 0.05 * s, 0.77, 1.02)), tuple(surf(HC, HS, 0.085 * s, 0.79, 1.02))], 0.009))
    smile = zig([tuple(surf(HC, HS, x, 0.735 + 0.12 * x * x + (0.012 if x > 0 else 0), 1.01)) for x in (-0.05, -0.02, 0.01, 0.04, 0.065)], 0.009)
    # back face, painted on: closed eyes and a smirk, so from behind he still seems to look at you
    back = both(lambda s: zig([tuple(surf(HC, HS, (0.045 + d) * s, 0.885 - 6 * d * d, 1.01, back=True)) for d in (0, 0.02, 0.04, 0.06)], 0.008)) + \
        zig([tuple(surf(HC, HS, x, 0.76 - 0.1 * x * x, 1.01, back=True)) for x in (-0.05, -0.02, 0.01, 0.04)], 0.008)
    P.append(region("dob_paint", C["paint"], brows + mous + smile + back, thumbs=0, seed=39, lumpiness=0.2, voxel=0.0045))
    return P



def sonrisa():
    """SONRISA, the mascot who jumped the rail: a grown man in a giant round foam mascot head with a
    painted grin. His real stubbly chin shows in the neck gap; hairy forearms and shins; a big foam
    finger. Painted flat costume eyes (not bulging): the one cast member whose face never changes."""
    C = dict(head="#e9ad7d", cheek="#d8353b", mouth="#3a1218", teeth="#f6f1e6", brow="#18120f", tongue="#e8707a", tuft="#d0702c", skin="#c48a62",
             stub="#3a2a22", jersey="#b8433a", stripe="#efe6d2", shorts="#2f3d5c", shoe="#efe6d2", sole="#b8433a", foam="#5aa05a", zip="#8a8a86")
    HC, HS = (0, 0, 0.93), (0.31, 0.285, 0.3)
    P = []
    P.append(region("son_head", C["head"], [ell(HC, HS), ell((0, -0.02, 0.7), (0.24, 0.22, 0.1))], thumbs=2, seed=51, voxel=0.009, lumpiness=0.25))   # smooth, polished
    # the neck gap: his own chin, stubbled, peeking out under the foam head
    P.append(region("son_skin", C["skin"], [ell((0, -0.06, 0.6), (0.11, 0.1, 0.06)), ell((0, 0, 0.56), (0.08, 0.08, 0.05))] +
                    [cap((-0.17, 0, 0.5), (-0.27, -0.03, 0.36), 0.05), ball((-0.285, -0.04, 0.32), 0.068),
                     cap((0.17, 0, 0.5), (0.33, -0.02, 0.6), 0.05), cap((0.33, -0.02, 0.6), (0.4, -0.04, 0.74), 0.048)], thumbs=8, seed=52))
    stub = [ball(tuple(Vector((x, -0.06, 0.6)) + Vector((0, -0.1 * math.sqrt(max(0, 1 - (x / 0.11) ** 2 - ((z - 0.6) / 0.06) ** 2)) - 0.004, z - 0.6))), 0.006)
            for x in [i * 0.022 for i in range(-4, 5)] for z in (0.575, 0.592, 0.61) if (x / 0.11) ** 2 + ((z - 0.6) / 0.06) ** 2 < 0.9]
    hairs = [cap((-0.2 - 0.012 * k, -0.035, 0.46 - 0.025 * k), (-0.215 - 0.012 * k, -0.052, 0.452 - 0.025 * k), 0.005) for k in range(4)] + \
        [cap((0.34 + 0.014 * k, -0.06, 0.62 + 0.03 * k), (0.345 + 0.014 * k, -0.075, 0.635 + 0.03 * k), 0.005) for k in range(4)] + \
        both(lambda s: [cap((0.09 * s + 0.015 * (k % 2) * s, -0.072, 0.16 + 0.025 * k), (0.1 * s + 0.015 * (k % 2) * s, -0.078, 0.172 + 0.025 * k), 0.005) for k in range(4)])
    P.append(region("son_stubble", C["stub"], stub + hairs, thumbs=0, seed=53, lumpiness=0.1, voxel=0.0035))
    # a big white mascot glove with a cuff on the free hand (the other one holds the foam finger)
    P.append(region("son_glove", "#f2ede2", [ball((-0.288, -0.042, 0.318), 0.088), cap((-0.272, -0.035, 0.37), (-0.262, -0.032, 0.395), 0.062)], thumbs=3, seed=68))
    # sports jersey with a round belly, white stripes; shorts; hairy shins; big sneakers
    P.append(region("son_jersey", C["jersey"], [ell((0, 0, 0.42), (0.19, 0.155, 0.15)), ell((0, -0.04, 0.37), (0.17, 0.15, 0.11))] +
                    both(lambda s: [ball((0.17 * s, 0, 0.5), 0.065)]), thumbs=8, seed=54))
    P.append(region("son_stripe", C["stripe"], [ball((math.sin(a) * 0.192, -math.cos(a) * 0.165 - 0.012, 0.44), 0.018) for a in [i / 30 * 2 * math.pi for i in range(30)]] +
                    both(lambda s: [ball((math.sin(a) * 0.066 + 0.19 * s, -math.cos(a) * 0.066, 0.47), 0.013) for a in [i / 12 * 2 * math.pi for i in range(12)]]), thumbs=0, seed=55, lumpiness=0.3, voxel=0.005))
    P.append(region("son_shorts", C["shorts"], [ell((0, 0, 0.27), (0.18, 0.15, 0.07))] + both(lambda s: [cap((0.09 * s, 0, 0.26), (0.1 * s, 0, 0.2), 0.08)]), thumbs=6, seed=56))
    P.append(region("son_legs", C["skin"], both(lambda s: [cap((0.095 * s, 0, 0.2), (0.1 * s, -0.01, 0.1), 0.05)]), thumbs=2, seed=57))
    P.append(region("son_shoe", C["shoe"], both(lambda s: [ell((0.1 * s, -0.04, 0.07), (0.085, 0.13, 0.065)), ball((0.1 * s, -0.14, 0.065), 0.055)]), thumbs=3, seed=58))
    P.append(region("son_sole", C["sole"], both(lambda s: [ell((0.1 * s, -0.045, 0.02), (0.09, 0.14, 0.022))]), thumbs=0, seed=59, lumpiness=0.3))
    # the giant foam finger on his right hand: an asymmetric shape no one else has
    P.append(region("son_foam", C["foam"], [ell((0.41, -0.05, 0.8), (0.1, 0.085, 0.11)), cap((0.42, -0.06, 0.86), (0.47, -0.08, 1.2), 0.054), ball((0.47, -0.08, 1.2), 0.058), ell((0.35, -0.1, 0.85), (0.035, 0.04, 0.03))], thumbs=4, seed=60, voxel=0.007))
    # the face, in the spirit of a smooth wooden-doll mascot: solid glossy black oval eyes with a highlight,
    # thick determined brows, a huge open grin (dark mouth, white teeth band, pink tongue), round red blush
    black = clay_material("son_eyeblack", "#141012", 0.18, "gloss")
    shine = clay_material("son_shine", "#ffffff", 0.2, "gloss")
    for sx in (1, -1):
        c = surf(HC, HS, 0.105 * sx, 1.0, 1.005)
        e = uv_sphere(f"son_eye{sx}", c, 0.045, (1, 0.4, 1.5), 24, 12, black)
        e.rotation_euler = Vector((0, -1, 0)).rotation_difference(-(c - Vector(HC)).normalized()).to_euler(); apply_transform(e)
        h = uv_sphere(f"son_shine{sx}", surf(HC, HS, 0.105 * sx + 0.016, 1.03, 1.06), 0.012, (1, 0.6, 1.2), 10, 6, shine); apply_transform(h)
        P += [e, h]
    brow = both(lambda s: [cap(tuple(surf(HC, HS, (0.05 + 0.025 * i) * s, 1.075 + 0.016 * i, 1.012)),
                               tuple(surf(HC, HS, (0.075 + 0.025 * i) * s, 1.091 + 0.016 * i, 1.012)), 0.021 - 0.002 * i) for i in range(3)])
    P.append(region("son_brow", C["brow"], brow, thumbs=0, seed=66, lumpiness=0.2, voxel=0.005))
    P.append(region("son_cheek", C["cheek"], both(lambda s: [ell(tuple(surf(HC, HS, 0.215 * s, 0.9, 1.004)), (0.042, 0.014, 0.026))]), thumbs=0, seed=61, lumpiness=0.15, voxel=0.005))
    MW, MT, MD = 0.15, 0.885, 0.125        # grin half width, top line, depth at the centre
    def top(x): return MT + 0.035 * (x / MW) ** 2                    # corners turn up: a grin, not a box
    def lip(x): return top(x) - (MD + 0.03 * (x / MW) ** 2) * math.sqrt(max(0.0, 1 - (x / MW) ** 2))
    mouth = [ell(tuple(surf(HC, HS, x, z, 0.999)), (0.016, 0.012, 0.016))
             for x in [i * 0.012 for i in range(-12, 13)] for z in [top(x) - j * 0.012 for j in range(12)] if z >= lip(x) - 0.004]
    P.append(region("son_mouth", C["mouth"], mouth, thumbs=0, seed=62, lumpiness=0.1, voxel=0.004))
    teeth = [ell(tuple(surf(HC, HS, x, top(x) - 0.01, 1.03)), (0.013, 0.012, 0.02)) for x in [i * 0.011 for i in range(-11, 12)]]
    P.append(region("son_teeth", C["teeth"], teeth, thumbs=0, seed=63, lumpiness=0.1, voxel=0.0035))
    P.append(region("son_tongue", C["tongue"], [ell(tuple(surf(HC, HS, 0.0, MT - MD + 0.032, 1.02)), (0.065, 0.012, 0.032))], thumbs=0, seed=67, lumpiness=0.1, voxel=0.004))
    # three hair tufts on top, and the costume zipper down the back of the head
    tuft = [[(0.0 + dx, 0.0, 1.21), (dx * 1.6, -0.03, 1.29), (dx * 2.4 - 0.02, -0.08, 1.31)] for dx in (-0.03, 0.0, 0.03)]
    P.append(region("son_tuft", C["tuft"], strands(tuft, 0.03, 0.6), thumbs=0, seed=64, lumpiness=0.3, voxel=0.005))
    P.append(region("son_zip", C["zip"], [box(tuple(surf(HC, HS, 0, z, 1.01, back=True)), (0.012, 0.004, 0.006), r=0.003) for z in [0.68 + i * 0.03 for i in range(14)]], thumbs=0, seed=65, lumpiness=0.1, voxel=0.0035))
    return P


def casco():
    """CASCO, the stunt rider: a grown man in racing leathers who never takes his full-face helmet off.
    A pearl helmet with a smoked glossy visor (two small eye glints show through), an orange racing stripe
    ending in a little tail fin, a chin bar; wide padded shoulders give him a T silhouette."""
    C = dict(helmet="#e6e1d6", stripe="#e0632a", visor="#1b2130", glint="#cfe6f2", leather="#2a2a30", pad="#e6e1d6",
             glove="#e0632a", boot="#2a2a30", sole="#6b6b70", buckle="#c9a646")
    HC, HS = (0, 0, 0.9), (0.27, 0.27, 0.3)
    P = []
    P.append(region("cas_helmet", C["helmet"], [ell(HC, HS), ell((0, -0.1, 0.72), (0.2, 0.17, 0.1))], thumbs=3, seed=71, voxel=0.009, lumpiness=0.35))
    # racing stripe over the top, front to back, ending in a small tail fin
    stripe = []
    for k in range(34):
        f = math.radians(-52 + k * 5)
        for dx in (-0.028, 0.0, 0.028):
            stripe.append(ball((dx, HS[1] * math.sin(f) * 0.97, HC[2] + HS[2] * math.cos(f) * 0.97), 0.022))
    stripe += [cap((0, 0.2, 1.1), (0, 0.29, 1.0), 0.03), ell((0, 0.25, 1.06), (0.014, 0.06, 0.05))]
    P.append(region("cas_stripe", C["stripe"], stripe, thumbs=0, seed=72, lumpiness=0.3, voxel=0.006))
    # smoked visor: one smooth glossy shell that wraps the helmet, a lens shape whose lower edge dips at the centre
    VK, VW = 1.022, 0.24
    def top(x): return 1.0 - 0.05 * (x / VW) ** 2
    def bot(x): return 0.775 + 0.16 * (x / VW) ** 2
    N, M = 72, 18                       # a grid laid out in the lens itself, so its edges are clean curves
    def lp(u, j):
        x = u / N * 2 * VW - VW
        return tuple(surf(HC, HS, x, bot(x) + (top(x) - bot(x)) * j / M, VK))
    verts = [lp(u, j) for u in range(N + 1) for j in range(M + 1)]
    faces = [(u * (M + 1) + j, (u + 1) * (M + 1) + j, (u + 1) * (M + 1) + j + 1, u * (M + 1) + j + 1) for u in range(N) for j in range(M)]
    me = bpy.data.meshes.new("cas_visor"); me.from_pydata(verts, [], faces); me.update()
    v = bpy.data.objects.new("cas_visor", me); bpy.context.scene.collection.objects.link(v)
    v.data.materials.append(clay_material("cas_visor", C["visor"], 0.12, "gloss"))
    bpy.ops.object.select_all(action="DESELECT"); v.select_set(True)
    m = v.modifiers.new("thick", "SOLIDIFY"); m.thickness = 0.014; m.offset = -1
    bpy.context.view_layer.objects.active = v; bpy.ops.object.modifier_apply(modifier="thick")
    for f in v.data.polygons: f.use_smooth = True
    P.append(v)
    # a soft reflection streak across the upper visor, like the light of the arena on it
    streak = clay_material("cas_streak", "#9aa6b8", 0.15, "gloss")
    for i in range(-12, 5):
        x = i * 0.011
        q = uv_sphere(f"cas_streak{i}", surf(HC, HS, x, top(x) - 0.04 - 0.02 * (x / VW) ** 2, VK + 0.004), 0.0075, (1.6, 0.3, 0.5), 8, 6, streak); apply_transform(q); P.append(q)
    glint = clay_material("cas_glint", C["glint"], 0.2, "gloss")
    for sx in (1, -1):    # his eyes, just visible through the smoke
        g = uv_sphere(f"cas_glint{sx}", surf(HC, HS, 0.075 * sx, 0.87, VK + 0.004), 0.02, (1, 0.35, 0.8), 12, 8, glint); apply_transform(g); P.append(g)
    # racing leathers: barrel chest, belt with a gold buckle, black collar
    P.append(region("cas_leather", C["leather"], [ell((0, 0, 0.45), (0.19, 0.145, 0.15)), ell((0, -0.03, 0.38), (0.17, 0.14, 0.1)), ell((0, 0, 0.6), (0.12, 0.11, 0.04)),
                    ell((0, 0, 0.27), (0.17, 0.14, 0.07))] + both(lambda s: [cap((0.17 * s, 0, 0.53), (0.33 * s, -0.03, 0.39), 0.055),
                    cap((0.09 * s, 0, 0.26), (0.1 * s, 0, 0.14), 0.072)]), thumbs=8, seed=75))
    P.append(region("cas_trim", C["stripe"], both(lambda s: [cap((0.07 * s, -0.135, 0.56), (0.12 * s, -0.13, 0.34), 0.02)]), thumbs=0, seed=76, lumpiness=0.3, voxel=0.005))
    P.append(region("cas_buckle", C["buckle"], [box((0, -0.15, 0.315), (0.04, 0.012, 0.025), r=0.008)], kind="gloss", rough=0.3, thumbs=0, seed=77, lumpiness=0.1, voxel=0.004))
    # armour: big layered shoulder pads (the T silhouette), elbow and knee pads
    P.append(region("cas_shoulder", C["pad"], both(lambda s: [ell((0.25 * s, 0.0, 0.6), (0.15, 0.13, 0.07)), ell((0.33 * s, 0.0, 0.55), (0.12, 0.12, 0.06)),   # oversized: wider than the helmet
                                                            ell((0.39 * s, 0.0, 0.5), (0.085, 0.105, 0.05))]), thumbs=4, seed=82, lumpiness=0.6))
    pads = both(lambda s: [
                           ball((0.31 * s, -0.03, 0.43), 0.042), ell((0.1 * s, -0.06, 0.2), (0.055, 0.035, 0.05))])
    P.append(region("cas_pad", C["pad"], pads, thumbs=4, seed=78, lumpiness=0.6))
    P.append(region("cas_glove", C["glove"], both(lambda s: [ball((0.345 * s, -0.045, 0.35), 0.078), ell((0.335 * s, -0.03, 0.41), (0.06, 0.06, 0.035))]), thumbs=4, seed=79))
    P.append(region("cas_boot", C["boot"], both(lambda s: [ell((0.1 * s, -0.035, 0.085), (0.09, 0.13, 0.075)), ball((0.1 * s, -0.14, 0.075), 0.06),
                                                         cap((0.1 * s, 0, 0.1), (0.1 * s, 0, 0.16), 0.075)]), thumbs=4, seed=80))
    P.append(region("cas_sole", C["sole"], both(lambda s: [ell((0.1 * s, -0.045, 0.022), (0.095, 0.145, 0.025))]), thumbs=0, seed=81, lumpiness=0.3))
    return P


# ----------------------------------------------------------------------------- game rig
# The game drives every fighter through ONE skeleton (src/game/animator.js, ragdoll.js, the Ballistica
# spaz port): same bone names as build_character.py. Each prototype gets that skeleton fitted to its own
# proportions; the animator reads rest poses from the model, so short toy limbs just work.
# Per character (L side = +X, Blender Z-up, faces -Y): shoulder, wrist, hand tip, hip, ankle, toe,
# neck height, head top, head ellipsoids, bone radii (torso, arm, leg), parts bound rigidly to one bone.
RIG = dict(
    relampago=dict(sh=(0.15, 0, 0.52), wr=(0.25, -0.03, 0.38), ha=(0.275, -0.045, 0.31), hip=(0.085, 0, 0.31), an=(0.1, -0.01, 0.1), toe=(0.1, -0.15, 0.06),
                   neck=0.58, top=1.1, heads=[((0, 0, 0.84), (0.25, 0.235, 0.255)), ((0, -0.07, 0.655), (0.15, 0.15, 0.085))], r=(0.16, 0.06, 0.08),
                   head=["rel_mask", "rel_bolt", "rel_holes", "rel_eye", "rel_brow", "rel_nose", "rel_mouth", "rel_beard"], chest=[], hand_l=[]),
    titan=dict(sh=(0.36, 0.0, 0.7), wr=(0.48, -0.05, 0.4), ha=(0.51, -0.09, 0.27), hip=(0.15, 0, 0.28), an=(0.155, -0.02, 0.08), toe=(0.155, -0.19, 0.04),
               neck=0.82, top=1.2, heads=[((0, -0.13, 0.99), (0.2, 0.19, 0.2)), ((0, -0.19, 0.89), (0.15, 0.12, 0.08))], r=(0.3, 0.13, 0.11),
               head=["tit_band", "tit_eye", "tit_nose", "tit_hair"], chest=[], hand_l=[]),
    doble=dict(sh=(0.13, 0, 0.53), wr=(0.245, -0.04, 0.385), ha=(0.265, -0.055, 0.32), hip=(0.07, 0, 0.3), an=(0.08, 0, 0.09), toe=(0.08, -0.22, 0.08),
               neck=0.6, top=1.2, heads=[((0, 0, 0.86), (0.215, 0.205, 0.27))], r=(0.15, 0.055, 0.065),
               head=["dob_skin", "dob_hair", "dob_eye", "dob_nose", "dob_paint"], chest=["dob_ruff", "dob_clasp"], hand_l=[], cape=True, cape_parts=["dob_cape", "dob_lining"]),
    sonrisa=dict(sh=(0.17, 0, 0.5), wr=(0.285, -0.03, 0.37), ha=(0.3, -0.045, 0.3), hip=(0.09, 0, 0.27), an=(0.1, -0.01, 0.09), toe=(0.1, -0.17, 0.06),
                 sh_l=(0.17, 0, 0.5), el_l=(0.33, -0.02, 0.6), wr_l=(0.4, -0.04, 0.74), ha_l=(0.42, -0.06, 0.86),     # the raised foam-finger arm
                 neck=0.6, top=1.25, heads=[((0, 0, 0.93), (0.31, 0.285, 0.3)), ((0, -0.02, 0.7), (0.24, 0.22, 0.1))], r=(0.19, 0.06, 0.07),
                 head=["son_head", "son_eye", "son_shine", "son_brow", "son_cheek", "son_mouth", "son_teeth", "son_tongue", "son_tuft", "son_zip"], chest=[], hand_l=["son_foam"]),
    casco=dict(sh=(0.17, 0, 0.53), wr=(0.33, -0.03, 0.39), ha=(0.35, -0.05, 0.31), hip=(0.09, 0, 0.26), an=(0.1, 0, 0.1), toe=(0.1, -0.18, 0.06),
               neck=0.62, top=1.22, heads=[((0, 0, 0.9), (0.27, 0.27, 0.3)), ((0, -0.1, 0.72), (0.2, 0.17, 0.1))], r=(0.19, 0.07, 0.08),
               head=["cas_helmet", "cas_stripe", "cas_visor", "cas_streak", "cas_glint"], chest=[], hand_l=[], upperarm=["cas_shoulder"]),
)


# Face rig: which parts are brows, which are the mouth, and which mixed paint/hair parts are split by height
# (above the eyes = brow, below the nose = mouth/moustache, behind the head centre = head).
FACE = dict(relampago=dict(brow=["rel_brow"], mouth=["rel_mouth", "rel_beard"]),
            titan=dict(split=["tit_hair"]),
            doble=dict(split=["dob_paint"]),
            sonrisa=dict(brow=["son_brow"], mouth=["son_mouth", "son_teeth", "son_tongue"]),
            casco=dict())


def face_class(name, p, F, R, eye_z):
    """'browL' / 'browR' / 'mouth' / None for one vertex (world position p) of part `name`"""
    side = "L" if p.x > 0 else "R"
    if name.startswith(tuple(F.get("brow", []))): return "brow" + side
    if name.startswith(tuple(F.get("mouth", []))): return "mouth"
    if name.startswith(tuple(F.get("split", []))):
        if p.y > R["heads"][0][0][1]: return None
        if p.z > eye_z + 0.01: return "brow" + side
        if p.z < eye_z - 0.06: return "mouth"
    return None


def face_geom(parts, R, F, eye_z):
    """brow centroids per side, mouth centre and half width, measured from the sculpt"""
    acc = dict(browL=[], browR=[], mouth=[])
    for ob in parts:
        for v in ob.data.vertices:
            p = ob.matrix_world @ v.co
            c = face_class(ob.name, p, F, R, eye_z)
            if c: acc[c].append(p)
    g = {}
    for k, pts in acc.items():
        if pts: g[k] = sum(pts, Vector()) / len(pts)
    if acc["mouth"]:
        xs = [q.x for q in acc["mouth"]]
        g["mouth_hw"] = max(0.02, (max(xs) - min(xs)) / 2)
        g["mouth"] = Vector(((max(xs) + min(xs)) / 2, g["mouth"].y, g["mouth"].z))
    return g


def rig_bones(R, eyes=None, face=None):
    mxv = lambda p: (-p[0], p[1], p[2])
    lerp3 = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
    hz, nz = R["hip"][2], R["neck"]
    z1, z2 = hz + (nz - hz) * 0.33, hz + (nz - hz) * 0.66
    B = [("root", (0, 0, 0), (0, 0.12, 0), None, False),
         ("hips", (0, 0, hz), (0, 0, z1), "root", True), ("spine", (0, 0, z1), (0, 0, z2), "hips", True),
         ("chest", (0, 0, z2), (0, 0, nz), "spine", True), ("neck", (0, 0, nz), (0, 0, nz + 0.03), "chest", True),
         ("head", (0, 0, nz + 0.03), (0, 0, R["top"]), "neck", True), ("jaw", (0, -0.06, nz + 0.08), (0, -0.13, nz + 0.07), "head", False)]
    hc, hs = R["heads"][0]
    ey = hc[1] - hs[1] * 0.9
    def eye_at(s):    # eye and lid bones pivot at the eyeball centre: the animator's blink and look rotate about it
        c = eyes[s] if eyes and s in eyes else ((0.09 if s == "L" else -0.09), ey, hc[2])
        return tuple(c), (c[0], c[1] - 0.05, c[2])
    if R.get("cape"):  # Doble's cape: a bone from the nape down the back, for follow-through
        B.append(("cape", (0, 0.1, nz), (0, 0.24, 0.25), "chest", True))
    for s, f in (("L", lambda p: p), ("R", mxv)):
        sh, wr, ha = R["sh"], R["wr"], R["ha"]
        el = lerp3(sh, wr, 0.5)
        el = (el[0], el[1] + 0.012, el[2])                    # a hint of elbow bend for the IK pole
        if s == "L" and "sh_l" in R:
            sh, el, wr, ha = R["sh_l"], R["el_l"], R["wr_l"], R["ha_l"]
            f = lambda p: p
        kn = lerp3(R["hip"], R["an"], 0.5); kn = (kn[0], kn[1] - 0.012, kn[2])
        B += [(f"upperarm.{s}", f(sh), f(el), "chest", True), (f"forearm.{s}", f(el), f(wr), f"upperarm.{s}", True), (f"hand.{s}", f(wr), f(ha), f"forearm.{s}", True),
              (f"thigh.{s}", f(R["hip"]), f(kn), "hips", True), (f"shin.{s}", f(kn), f(R["an"]), f"thigh.{s}", True), (f"foot.{s}", f(R["an"]), f(R["toe"]), f"shin.{s}", True),
              (f"eye.{s}", *eye_at(s), "head", True),
              (f"lid.{s}", *eye_at(s), "head", True),
              (f"brow.{s}", f((0.09, ey, hc[2] + 0.06)), f((0.09, ey - 0.04, hc[2] + 0.06)), "head", False)]
    face = face or {}
    for i, b in enumerate(B):       # brows that exist in the sculpt get a real, deforming bone at their centroid (pointing up)
        if b[0].startswith("brow.") and ("brow" + b[0][-1]) in face:
            c = face["brow" + b[0][-1]]
            B[i] = (b[0], tuple(c), (c.x, c.y, c.z + 0.04), "head", True)
    if "mouth" in face:             # mouth: centre bone (scaled: open / ooh) and two corner bones (moved: smile / frown)
        c, hw = face["mouth"], face["mouth_hw"]
        B += [("mouth", tuple(c), (c.x, c.y, c.z + 0.04), "head", True)]
        for s, sx in (("L", 1), ("R", -1)):
            q = (c.x + sx * hw * 0.8, c.y, c.z)
            B += [(f"mouth.{s}", q, (q[0], q[1], q[2] + 0.04), "head", True)]
    return B


def _seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.length_squared)))
    return (p - (a + ab * t)).length


def skin_proto(parts, arm, R, k=14.0, F=None, face=None, eye_z=0.0):
    """weights by distance: each bone is a capsule of its radius, each head an ellipsoid; the nearest
    (in units of radius) wins, blending only where two are nearly tied (the joints)."""
    rt, ra, rl = R["r"]
    radius = dict(hips=rt, spine=rt, chest=rt, upperarm=ra, forearm=ra * 0.9, hand=ra * 1.2, thigh=rl, shin=rl * 0.9, foot=rl * 0.9)
    segs = []
    for b in arm.data.bones:
        if not b.use_deform or b.name.split(".")[0] in ("neck", "head", "eye", "lid", "cape", "brow", "mouth"):
            continue
        segs.append((b.name, Vector(b.head_local), Vector(b.tail_local), radius[b.name.split(".")[0]]))
    names = [b.name for b in arm.data.bones]
    rigid = {n: "head" for n in R["head"]}
    rigid.update({n: "chest" for n in R["chest"]}); rigid.update({n: "hand.L" for n in R["hand_l"]})
    for ob in parts:
        for n in names:
            ob.vertex_groups.new(name=n)
        fixed = next((bn for pre, bn in rigid.items() if ob.name.startswith(pre)), None)
        side = "L" if ob.name.endswith("1") and not ob.name.endswith("-1") else "R"
        if re.search(r"_(p|h)-?1$", ob.name) or re.search(r"_glint-?1$", ob.name):
            fixed = f"eye.{side}"                          # pupil and highlight turn with the eye
        elif re.search(r"_lid-?1$", ob.name):
            fixed = f"lid.{side}"                          # upper lid blinks
        if ob.name.startswith(tuple(R.get("cape_parts", []))):
            mw = ob.matrix_world                           # top rides the chest, the hem swings with the cape bone
            for v in ob.data.vertices:
                t = max(0.0, min(1.0, (R["neck"] - 0.02 - (mw @ v.co).z) / 0.25))
                if t < 1: ob.vertex_groups["chest"].add([v.index], 1 - t, "REPLACE")
                if t > 0: ob.vertex_groups["cape"].add([v.index], t, "REPLACE")
        elif any(ob.name.startswith(n) for n in R.get("upperarm", [])):     # armour plates ride their own arm, each side
            mw = ob.matrix_world
            for v in ob.data.vertices:
                ob.vertex_groups["upperarm.L" if (mw @ v.co).x > 0 else "upperarm.R"].add([v.index], 1.0, "REPLACE")
        elif F and face and any(ob.name.startswith(n) for n in F.get("brow", []) + F.get("mouth", []) + F.get("split", [])):
            mw, names_ = ob.matrix_world, set(names)
            for v in ob.data.vertices:
                p = mw @ v.co
                c = face_class(ob.name, p, F, R, eye_z)
                if c and c.startswith("brow") and f"brow.{c[-1]}" in names_:
                    ob.vertex_groups[f"brow.{c[-1]}"].add([v.index], 1.0, "REPLACE")
                elif c == "mouth" and "mouth" in names_:
                    m, hw = face["mouth"], face["mouth_hw"]
                    t = min(1.0, abs(p.x - m.x) / hw)
                    w = max(0.0, min(1.0, (t - 0.3) / 0.7)); w = w * w * (3 - 2 * w)      # smoothstep: corners follow the corner bones
                    if w < 1: ob.vertex_groups["mouth"].add([v.index], 1 - w, "REPLACE")
                    if w > 0: ob.vertex_groups["mouth.L" if p.x > m.x else "mouth.R"].add([v.index], w, "REPLACE")
                else:
                    ob.vertex_groups["head"].add([v.index], 1.0, "REPLACE")
        elif fixed:
            ob.vertex_groups[fixed].add(range(len(ob.data.vertices)), 1.0, "REPLACE")
        else:
            mw = ob.matrix_world
            for v in ob.data.vertices:
                p = mw @ v.co
                d = {}
                for bn, a, b, r in segs:
                    d[bn] = _seg_dist(p, a, b) / r
                dh = min(Vector(((p.x - c[0]) / s[0], (p.y - c[1]) / s[1], (p.z - c[2]) / s[2])).length for c, s in R["heads"])
                if dh <= 1.15 and p.z > R["neck"] - 0.03:      # inside the head volume (chin included): all head
                    ob.vertex_groups["head"].add([v.index], 1.0, "REPLACE")
                    continue
                d["head"] = dh * 1.15
                best = sorted(d.items(), key=lambda kv: kv[1])[:3]
                w = [(bn, math.exp(-k * (x - best[0][1]))) for bn, x in best]
                tot = sum(x for _, x in w)
                for bn, x in w:
                    if x / tot > 0.03:
                        ob.vertex_groups[bn].add([v.index], x / tot, "REPLACE")
        mod = ob.modifiers.new("Armature", "ARMATURE"); mod.object = arm
        ob.parent = arm


SPECS = dict(relampago=relampago, titan=titan, doble=doble, sonrisa=sonrisa, casco=casco)
RIGGED = "rig" in argv[2:]          # ... -- <out_dir> <names> rig : skinned game models <out_dir>/<name>.glb
os.makedirs(OUT, exist_ok=True)
for who in WHO:
    reset_scene()
    parts = SPECS[who]()
    bake_vertex_ao(parts, rays=16, dist=0.12, strength=0.85)
    if RIGGED:
        eye_c = {}
        for o in parts:      # eyeball centres from the sculpt itself (whites; Casco: behind his visor glints)
            m = re.search(r"_(w|glint)(-?1)$", o.name)
            if m:
                c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
                if m.group(1) == "glint": c += Vector((0, 0.17, 0))
                eye_c["L" if m.group(2) == "1" else "R"] = tuple(c)
        eye_z = sum(c[2] for c in eye_c.values()) / len(eye_c) if eye_c else RIG[who]["heads"][0][0][2]
        face = face_geom(parts, RIG[who], FACE[who], eye_z)
        print(f"[face] {who}: " + ", ".join(f"{k}={tuple(round(x, 3) for x in v) if hasattr(v, 'x') else round(v, 3)}" for k, v in face.items()))
        arm = build_armature(f"{who}_rig", rig_bones(RIG[who], eye_c, face))
        arm["clay_character"] = who
        skin_proto(parts, arm, RIG[who], F=FACE[who], face=face, eye_z=eye_z)
        ob = join(parts, f"{who}_body")
    else:
        ob = join(parts, f"proto_{who}")
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    h = max(v.z for v in bb) - min(v.z for v in bb)
    w = max(v.x for v in bb) - min(v.x for v in bb)
    print(f"[proto] {who}: height {h:.2f} m, width {w:.2f} m, {len(ob.data.vertices)} verts" + (" (rigged)" if RIGGED else ""))
    export_glb(os.path.join(OUT, f"{who}.glb" if RIGGED else f"proto_{who}.glb"))
