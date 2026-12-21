"""
THE CAST: five adult clay wrestlers on ONE shared anatomy (wrestler()), each dressed in its own costume,
rigged to the game's single skeleton (docs/CHARACTER_DIRECTION.md, "Rebuild 2026-12-18").

  blender -b --factory-startup -P tools/blender/build_cast_proto.py -- <out_dir> [relampago,titan,doble,sonrisa,casco] [rig]

About 1.25-1.3 m to the top of the head, about four heads tall, neck, shoulders, pecs, real arm and leg
muscles. Adult cues (goatee, walrus moustache, pencil moustache, stubble) stay.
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


def eyes(c, s, ex, ez, r, look=(0, 0), squash=1.0, name="eye", lid=None, tilt=0.0, lid_cover=0.32, iris=None):
    """stop-motion eyes: round glossy eyeballs bulging well out of the head, a dark pupil, a highlight,
    and a heavy clay upper lid over each (tilt > 0 = angry/determined, < 0 = worried/sly)"""
    white = clay_material("eye_white", "#f2eee2", 0.28, "gloss")
    black = clay_material("pupil", "#141012", 0.22, "gloss")
    parts = []
    for sx in (1, -1):
        p = surf(c, s, ex * sx, ez) + Vector((0, r * 0.38, 0))               # about 60 % of the ball sticks out
        w = uv_sphere(f"{name}_w{sx}", p, r, (1, 0.95, 1.08 * squash), 24, 16, white); apply_transform(w)
        d = Vector((look[0] * 0.38 * sx, -1, look[1] * 0.3)).normalized()
        q = uv_sphere(f"{name}_p{sx}", p + d * r * 0.86, r * (0.56 if iris else 0.46), (1, 0.42, 1.05), 16, 10, clay_material(f"{name}_iris", iris, 0.22, "gloss") if iris else black)
        q.rotation_euler = Vector((0, -1, 0)).rotation_difference(d).to_euler(); apply_transform(q)
        if iris:      # a black pupil in the coloured iris
            k = uv_sphere(f"{name}_k{sx}", p + d * r * 1.0, r * 0.27, (1, 0.4, 1.05), 12, 8, black)
            k.rotation_euler = Vector((0, -1, 0)).rotation_difference(d).to_euler(); apply_transform(k); parts.append(k)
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


LUMPS = {}     # part name -> the lumps it was sculpted from (bone-tagged body lumps steer its skinning)


SEGMENTED = True     # one rigid clay piece per bone, as Ballistica draws a spaz (see region())
TRUNK, TRUNK_BONES = "trunk", {"chest", "spine", "hips"}   # split, the torso read as three stacked balls
FINISH = 1.6         # pressure-lump strength of the clay finish (was 2.6: read as lumpy, not hand-made)


def region(name, color, lumps, kind="clay", rough=0.8, voxel=0.008, thumbs=6, lumpiness=1.0, seed=1):
    """one clay part. With SEGMENTED, a part whose lumps name bones is split into one closed piece per bone,
    each bound 100 % to that bone: the method of Ballistica's spaz (spaz_node.cc DrawBodyParts: every body
    part is its own rigid mesh on its own body; MIT code, method only, no assets). The pieces overlap at
    round joint ends like a stop-motion puppet's, so a bent elbow or knee never stretches or tears the clay.
    Returns a list of pieces (one object when the part is not split)."""
    LUMPS[name] = list(lumps)
    mat = clay_material(name, color, rough, kind)
    pos = [L for L in lumps if not L.neg]
    tagged = [L for L in pos if getattr(L, "bone", None)]
    if not (SEGMENTED and tagged):
        return sculpt_region(name, lumps, mat, voxel=voxel, res=voxel * 1.3, seed=seed, thumbs=thumbs * 2 + 2,
                             target_faces=4500, lumpiness=lumpiness * FINISH)
    groups = {}
    for L in pos:      # untagged costume lumps join the bone of the nearest tagged lump of this part
        b = L.bone if getattr(L, "bone", None) else min(tagged, key=lambda T: T.norm_dist(L.a)).bone
        groups.setdefault(TRUNK if b in TRUNK_BONES else b, []).append(L)
    negs = [L for L in lumps if L.neg]
    out = []
    for i, (b, G) in enumerate(sorted(groups.items())):
        share = len(G) / len(pos)
        ob = sculpt_region(f"{name}~{b}", G + negs, mat, voxel=voxel, res=voxel * 1.3, seed=seed * 31 + i,
                           thumbs=max(1, round((thumbs * 2 + 2) * share)), target_faces=max(700, int(4500 * share)),
                           lumpiness=lumpiness * FINISH)
        if b == TRUNK:
            LUMPS[ob.name] = G          # the trunk stays one smooth piece, skinned by distance along the spine
        else:
            ob["seg_bone"] = b
        out.append(ob)
    return out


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


def cape_shell(name, color, r_off, thick, seed, A=math.radians(112), top=0.585, r0=0.165, length=0.46, flare=0.4):
    """a flared clay cape hanging from the shoulders, behind the body: a cone segment with a scalloped
    hem, solidified and passed through clay_finish (voxel remesh, pressure lumps)"""
    import bmesh
    NA, NT = 28, 14
    bm = bmesh.new(); grid = []
    for j in range(NT + 1):
        t = j / NT; row = []
        for i in range(NA + 1):
            a = -A + 2 * A * i / NA
            r = r0 + flare * t ** 1.1 + r_off
            z = top - length * t + 0.03 * t * t * math.cos(7 * a)          # scalloped, slightly lifted hem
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
# ONE WRESTLER ANATOMY FOR THE WHOLE CAST (playtest: "they all look bad": shapeless blobs, no neck or
# shoulders, a head as big as the body, so they read as toddlers, and every one in another style).
# Every character is now the same adult body, about four heads tall, built from the same muscle lumps:
# thick neck, trapezius slope, deltoid caps, pecs over a deep ribcage, a narrower waist (or a belly),
# biceps / triceps / forearm bulges, quads and calves. Characters only change the dials (height, shoulder
# width, bulk, belly, fists, legs) and what they wear. Blender Z-up, faces -Y, L side = +X.
def _v(*a): return Vector(a)
def _lerp(a, b, t): return a + (b - a) * t
def _side(v, s): return Vector((v.x * s, v.y, v.z))
def _grow(lumps, d):
    """the same lumps a little fatter: a costume layer laid over the body (one shell, no z-fighting)"""
    out = []
    for L in lumps:
        if L.shape == "ell": out.append(ell(L.a, tuple(x + d for x in L.size), rot=L.rot))
        elif L.shape == "cap": out.append(cap(L.a, L.b, L.r + d))
        elif L.shape == "ball": out.append(ball(L.a, L.r + d))
        else: out.append(box(L.a, L.size, r=L.r + d, rot=L.rot))
        out[-1].bone = L.bone
    return out


def tag(lumps, bone):
    for L in lumps: L.bone = bone
    return lumps


def wrestler(h=1.0, sw=1.0, bulk=1.0, belly=0.0, head=1.0, legb=1.0, arm=1.0, hipw=1.0, fist=1.0, raise_l=False):
    """landmarks K (joints, head ellipsoid) and lump lists Z by body zone for one adult wrestler.
    h scales heights, sw the shoulders and chest, bulk the muscles, belly a gut, head the head."""
    z = lambda v: v * h
    K = {}
    K["hc"], K["hs"] = _v(0, -0.01, z(1.1)), _v(0.122, 0.128, 0.142) * head
    K["jc"], K["js"] = _v(0, -0.05, K["hc"].z - 0.085 * head), _v(0.098, 0.094, 0.062) * head
    K["neck"] = z(0.95)
    K["top"] = K["hc"].z + K["hs"].z
    K["sh"] = _v(0.24 * sw, 0.0, z(0.885))
    K["el"] = K["sh"] + _v(0.05, 0.015, -0.2) * arm
    K["wr"] = K["el"] + _v(0.035, -0.035, -0.18) * arm
    K["fc"] = K["wr"] + _v(0.012, -0.02, -0.05) * fist
    K["ha"] = K["fc"] + _v(0.006, -0.012, -0.052) * fist
    K["hip"] = _v(0.098 * hipw, 0.0, z(0.5))
    K["kn"] = _v(0.106 * hipw, -0.012, z(0.29))
    K["an"] = _v(0.108 * hipw, 0.01, 0.095)
    K["toe"] = _v(0.108 * hipw, -0.15, 0.05)
    if raise_l:    # left arm up (Sonrisa's foam finger)
        K["sh_l"] = K["sh"]
        K["el_l"] = K["sh"] + _v(0.085, -0.01, 0.17) * arm
        K["wr_l"] = K["el_l"] + _v(0.04, -0.025, 0.17) * arm
        K["fc_l"] = K["wr_l"] + _v(0.01, -0.02, 0.05) * fist
        K["ha_l"] = K["fc_l"] + _v(0.005, -0.01, 0.05) * fist
    bk = bulk
    def arm_side(s, key=""):
        sh, el, wr, fc = (K[k + key] if (k + key) in K else K[k] for k in ("sh", "el", "wr", "fc"))
        return sh, el, wr, fc
    def arms(s):
        sh, el, wr, fc = arm_side(s, "_l" if (raise_l and s > 0) else "")
        sh, el, wr, fc = (_side(p, s) for p in (sh, el, wr, fc))
        fw = (el - sh).normalized()
        front = _v(0, -1, 0)
        return dict(
            upperarm=[cap(sh, el, 0.054 * bk),
                      ell(_lerp(sh, el, 0.55) + front * 0.02, (0.05 * bk, 0.049 * bk, 0.072 * bk), rot=_v(0, 0, 1).rotation_difference(fw)),   # biceps
                      ell(_lerp(sh, el, 0.42) - front * 0.02, (0.048 * bk, 0.045 * bk, 0.078 * bk), rot=_v(0, 0, 1).rotation_difference(fw))],  # triceps
            forearm=[cap(el, wr, 0.043 * bk), ell(_lerp(el, wr, 0.3), (0.053 * bk, 0.05 * bk, 0.068 * bk), rot=_v(0, 0, 1).rotation_difference((wr - el).normalized()))],
            fist=[ball(fc, 0.058 * fist * bk ** 0.5), ell(fc + front * 0.026 * fist, (0.05 * fist, 0.034 * fist, 0.044 * fist))],     # knuckles forward
            wrist=[cap(_lerp(el, wr, 0.72), wr + (wr - el).normalized() * 0.01, 0.047 * bk)])
    Z = {}
    hc, hs, jc, js = K["hc"], K["hs"], K["jc"], K["js"]
    Z["head"] = [ell(hc, hs)]
    Z["jaw"] = [ell(jc, js), ell(jc + _v(0, -0.03 * head, -0.025 * head), (0.058 * head, 0.05 * head, 0.04 * head))]    # square adult chin
    Z["neck"] = [cap(_v(0, 0.012, z(0.9)), _v(0, -0.004, jc.z + 0.015), 0.07 * bk)]
    Z["traps"] = both(lambda s: [cap(_v(0.03 * s, 0.025, z(0.985)), _v(0.185 * sw * s, 0.02, z(0.915)), 0.046 * bk)])
    Z["chest"] = [ell(_v(0, 0.015, z(0.8)), (0.182 * sw, 0.122 * bk, 0.13))] + \
        both(lambda s: [ell(_v(0.083 * sw * s, -0.068, z(0.828)), (0.092 * sw, 0.062 * bk, 0.072))])                  # pecs
    Z["delt"] = both(lambda s: [ell(_side(K["sh"], s) + _v(0.014 * s, 0, 0.012), (0.074 * bk, 0.07 * bk, 0.074 * bk))])
    Z["ribs"] = [ell(_v(0, 0.02, z(0.715)), (0.142 * sw, 0.1, 0.1))]
    Z["belly"] = [ell(_v(0, -0.005 - 0.055 * belly, z(0.63) - 0.01 * belly), (0.11 + 0.075 * belly, 0.082 + 0.085 * belly, 0.09 + 0.04 * belly))]
    Z["pelvis"] = [ell(_v(0, 0.008, z(0.53)), (0.132 * hipw + 0.03 * belly, 0.098 + 0.025 * belly, 0.08))]
    Z["glutes"] = both(lambda s: [ell(_v(0.065 * hipw * s, 0.06, z(0.5)), (0.075 * hipw, 0.06, 0.075))])
    A = [arms(1), arms(-1)]
    for k in ("upperarm", "forearm", "fist", "wrist"):
        Z[k] = A[0][k] + A[1][k]
        Z[k + "_l"], Z[k + "_r"] = A[0][k], A[1][k]
    def leg(s):
        hp, kn, an = (_side(K[k], s) for k in ("hip", "kn", "an"))
        return dict(thigh=[cap(hp, kn, 0.066 * legb), ell(_lerp(hp, kn, 0.42) + _v(0.006 * s, -0.018, 0), (0.068 * legb, 0.064 * legb, 0.1))],
                    shin=[cap(kn, an, 0.048 * legb), ell(_lerp(kn, an, 0.3) + _v(0, 0.022, 0), (0.056 * legb, 0.056 * legb, 0.072))],
                    knee=[ell(kn + _v(0, -0.018, 0), (0.05 * legb, 0.036 * legb, 0.045 * legb))],
                    foot=[ell(_v(an.x, -0.035, 0.06), (0.064 * legb ** 0.5, 0.112, 0.056)), ball(_v(an.x, -0.12, 0.052), 0.048), cap(an, an + _v(0, 0, 0.075), 0.058 * legb)],
                    sole=[ell(_v(an.x, -0.04, 0.02), (0.07 * legb ** 0.5, 0.124, 0.021))])
    G = [leg(1), leg(-1)]
    for i, S in enumerate(("L", "R")):
        tag(A[i]["upperarm"], "upperarm." + S); tag(A[i]["forearm"] + A[i]["wrist"], "forearm." + S); tag(A[i]["fist"], "hand." + S)
        tag(G[i]["thigh"], "thigh." + S); tag(G[i]["knee"] + G[i]["shin"], "shin." + S); tag(G[i]["foot"] + G[i]["sole"], "foot." + S)
    for k in ("thigh", "shin", "knee", "foot", "sole"):
        Z[k] = G[0][k] + G[1][k]
    tag(Z["head"] + Z["jaw"], "head"); tag(Z["neck"] + Z["traps"] + Z["chest"], "chest"); tag(Z["ribs"] + Z["belly"], "spine")
    tag(Z["pelvis"] + Z["glutes"], "hips")
    for S, s in (("L", 1), ("R", -1)):
        for L in Z["delt"]:
            if L.a.x * s > 0: L.bone = "upperarm." + S
    return K, Z


def zones(Z, *names):
    return [L for n in names for L in Z[n]]


def rig_from(K, r, head, chest=(), hand_l=(), heads=None, **extra):
    """the game skeleton's fit for one wrestler, straight from its landmarks"""
    R = dict(sh=tuple(K["sh"]), el=tuple(K["el"]), wr=tuple(K["wr"]), ha=tuple(K["ha"]), hip=tuple(K["hip"]), an=tuple(K["an"]), toe=tuple(K["toe"]),
             neck=K["neck"], top=K["top"], heads=heads or [(tuple(K["hc"]), tuple(K["hs"])), (tuple(K["jc"]), tuple(K["js"]))],
             r=r, head=list(head), chest=list(chest), hand_l=list(hand_l))
    if "sh_l" in K:
        R.update(sh_l=tuple(K["sh_l"]), el_l=tuple(K["el_l"]), wr_l=tuple(K["wr_l"]), ha_l=tuple(K["ha_l"]))
    R.update(extra)
    return R


def hs_point(HC, HS, xr, zr, k=1.0, back=False):
    """surf() in head units: xr, zr in -1..1 of the head ellipsoid's half width / half height"""
    return surf(HC, HS, xr * HS[0], HC[2] + zr * HS[2], k, back)


BODY_LUMP = 0.9      # pressure lumps on the big body parts: hand-made, but muscles must still read


# ------------------------------------------------------------------------------------------------
def relampago():
    """EL RELÁMPAGO, the masked high-flyer: lean and V-shaped, a cobalt mask with a lightning bolt and two
    ribbons, bare chest, long teal tights with a yellow belt and knee pads, yellow gloves and boots"""
    C = dict(skin="#b97d55", mask="#3157a8", bolt="#e6bd4a", tights="#2b9a8a", boot="#e0b24c", sole="#2a2f36", band="#eee6d4", beard="#3a2418")
    K, Z = wrestler(h=0.99, sw=1.0, bulk=0.95, head=1.1, legb=0.95, fist=1.15)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = []
    # mask: the whole head and the back of the neck; the jaw and mouth stay bare below it
    P.append(region("rel_mask", C["mask"], Z["head"] + [ell((0, 0.04, K["neck"] + 0.07), (0.085, 0.07, 0.07))], thumbs=6, seed=3, lumpiness=0.7))
    P.append(region("rel_skin", C["skin"], zones(Z, "jaw", "neck", "traps", "chest", "delt", "ribs", "belly", "upperarm", "forearm"), thumbs=12, seed=5, lumpiness=BODY_LUMP))
    P.append(region("rel_band", C["band"], Z["wrist"], thumbs=2, seed=7))
    P.append(region("rel_glove", C["boot"], _grow(Z["fist"], 0.012), thumbs=3, seed=19))
    P.append(region("rel_tights", C["tights"], zones(Z, "pelvis", "glutes", "thigh", "shin"), thumbs=8, seed=9, lumpiness=BODY_LUMP))
    belt_z = K["hip"].z + 0.09
    P.append(region("rel_belt", C["bolt"], [ell((0, 0.005, belt_z), (0.148, 0.118, 0.03))], thumbs=1, seed=10, lumpiness=0.4))
    P.append(region("rel_kneepad", C["boot"], _grow(Z["knee"], 0.01), thumbs=1, seed=20, lumpiness=0.5))
    P.append(region("rel_boot", C["boot"], Z["foot"], thumbs=4, seed=11))
    P.append(region("rel_sole", C["sole"], Z["sole"], thumbs=0, seed=12, lumpiness=0.3))
    # lightning bolt on the forehead, two long ribbons trailing from the back of the mask
    bolt = [hs_point(HC, HS, x, zz, 1.035) for x, zz in ((-0.32, 0.82), (0.2, 0.47), (-0.17, 0.42), (0.32, 0.05))]
    bz = HC[2] - 0.15 * HS[2]
    rib = both(lambda s: zig([(0.035 * s, HS[1] * 0.95 + HC[1], bz), (0.06 * s, HC[1] + HS[1] + 0.07, bz - 0.1), (0.045 * s, HC[1] + HS[1] + 0.11, bz - 0.2),
                              (0.075 * s, HC[1] + HS[1] + 0.15, bz - 0.3), (0.06 * s, HC[1] + HS[1] + 0.18, bz - 0.38)], 0.022))
    P.append(region("rel_bolt", C["bolt"], zig(bolt, 0.022) + rib, thumbs=0, seed=13, lumpiness=0.4, voxel=0.005))
    # eyes in white mask holes, eager yellow brows, nose bump under the mask, a grin and a little goatee
    EX, EZ, ER = 0.4 * HS[0], HC[2] + 0.02 * HS[2], 0.3 * HS[0]
    holes = both(lambda s: [ell(tuple(surf(HC, HS, EX * s, EZ) + Vector((0, 0.012, 0))), (ER * 1.25, 0.022, ER * 1.4))])
    P.append(region("rel_holes", C["band"], holes, thumbs=0, seed=14, lumpiness=0.3, voxel=0.005))
    P += eyes(HC, HS, EX, EZ, ER, look=(0.15, 0), name="rel_eye", lid=C["mask"], tilt=12)
    P.append(region("rel_brow", C["bolt"], both(lambda s: [cap(tuple(hs_point(HC, HS, 0.14 * s, 0.6, 1.07)), tuple(hs_point(HC, HS, 0.66 * s, 0.75, 1.05)), 0.017)]), thumbs=0, seed=15, lumpiness=0.3, voxel=0.0045))
    P.append(region("rel_nose", C["mask"], [ball(tuple(hs_point(HC, HS, 0, -0.32)), 0.03), ball(tuple(hs_point(HC, HS, 0, -0.42) + Vector((0, -0.01, 0))), 0.025)], thumbs=1, seed=18, lumpiness=0.6, voxel=0.0045))
    JC, JS = tuple(K["jc"]), tuple(K["js"])
    mz = JC[2] + 0.1 * JS[2]
    P.append(region("rel_mouth", "#4a1c1a", zig([tuple(surf(JC, JS, x, mz - 1.8 * (0.055 ** 2 - x * x)) + Vector((0, 0.005, 0))) for x in (-0.055, -0.03, 0, 0.03, 0.055)], 0.011),
                    thumbs=0, seed=16, lumpiness=0.2, voxel=0.0045))
    g0 = surf(JC, JS, 0, JC[2] - 0.6 * JS[2])
    P.append(region("rel_beard", C["beard"], strands([[tuple(g0 + Vector((dx, 0.006, 0))), tuple(g0 + Vector((dx * 1.3, -0.008, -0.035))), tuple(g0 + Vector((dx * 0.8, -0.006, -0.06)))] for dx in (-0.02, -0.007, 0.007, 0.02)], 0.011), thumbs=0, seed=17, lumpiness=0.3, voxel=0.004))
    R = rig_from(K, (0.2, 0.06, 0.075), head=["rel_mask", "rel_bolt", "rel_holes", "rel_eye", "rel_brow", "rel_nose", "rel_mouth", "rel_beard"], side={"rel_glove": "hand", "rel_band": "forearm"})
    return P, R


def titan():
    """TITAN, the heavy: huge shoulders and a big gut in a green wrestling singlet, a small bald head with a
    red headband sunk into a bull neck, a walrus moustache and a unibrow, giant taped fists, brown boots"""
    C = dict(skin="#b56e48", trunks="#56703c", band="#c2463a", tape="#e8dfcc", boot="#563a28", hair="#33211a")
    K, Z = wrestler(h=1.02, sw=1.25, bulk=1.15, belly=0.0, head=1.0, legb=1.12, hipw=1.1, fist=1.35)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = []
    skin = region("tit_skin", C["skin"], zones(Z, "head", "jaw", "neck", "traps", "chest", "delt", "upperarm", "forearm", "thigh", "shin", "knee"), thumbs=14, seed=21, voxel=0.009, lumpiness=BODY_LUMP)
    P.append(skin)
    skin_ray = next(o for o in skin if o.name.endswith("~trunk")) if isinstance(skin, list) else skin   # straps lie on the chest piece
    P.append(region("tit_tape", C["tape"], _grow(Z["wrist"], 0.012), thumbs=2, seed=22))
    P.append(region("tit_fist", C["tape"], _grow(Z["fist"], 0.022), thumbs=4, seed=27, voxel=0.009))
    # one-piece singlet: the gut, ribs, hips and the tops of the thighs, a layer over the body below the pecs;
    # two flat clay straps laid over the shoulders on the skin's own surface
    top = K["hc"].z * 0 + 0.74 * 1.02
    sing = _grow(zones(Z, "ribs", "belly", "pelvis", "glutes"), 0.012) + \
        both(lambda s: [cap(_side(K["hip"], s), _lerp(_side(K["hip"], s), _side(K["kn"], s), 0.4), 0.066 * 1.12 + 0.01)])
    P.append(region("tit_trunks", C["trunks"], sing, thumbs=8, seed=23, voxel=0.009, lumpiness=BODY_LUMP))
    straps = []
    for sx in (1, -1):
        prev = None
        for co, no in surface_arc(skin_ray, (0.1 * 1.3 * sx, 0.0, top), -0.35, math.pi + 0.35, 48):
            if co.z < top - 0.01 or co.z > K["neck"] + 0.04: continue
            if prev is None or (co - prev).length > 0.014:
                straps.append(ell(tuple(co + no * 0.008), (0.032, 0.032, 0.011), rot=Vector((0, 0, 1)).rotation_difference(no))); prev = co
    P.append(region("tit_strap", C["trunks"], straps, thumbs=1, seed=28, lumpiness=0.35, voxel=0.0045))
    print(f"[titan] strap lumps {len(straps)}")
    P.append(region("tit_boot", C["boot"], Z["foot"] + both(lambda s: [cap(_side(K["an"], s), _side(K["an"], s) + _v(0, 0, 0.12), 0.07)]), thumbs=4, seed=24))
    P.append(region("tit_sole", "#2e241c", Z["sole"], thumbs=0, seed=29, lumpiness=0.3))
    bz = HC[2] + 0.55 * HS[2]
    kb = math.sqrt(1 - ((bz - HC[2]) / HS[2]) ** 2) * 1.05
    ring_pts = [(HC[0] + math.sin(a) * HS[0] * kb, HC[1] - math.cos(a) * HS[1] * kb, bz) for a in [i / 24 * 2 * math.pi for i in range(24)]]
    P.append(region("tit_band", C["band"], [ball(p, 0.022) for p in ring_pts] + [cap((0.015, HC[1] + HS[1] * 0.9, bz), (0.05, HC[1] + HS[1] + 0.07, bz - 0.11), 0.018),
                                                                               cap((-0.015, HC[1] + HS[1] * 0.9, bz), (-0.02, HC[1] + HS[1] + 0.08, bz - 0.09), 0.018)], thumbs=0, seed=25, lumpiness=0.4, voxel=0.005))
    EX, EZ, ER = 0.36 * HS[0], HC[2] + 0.05 * HS[2], 0.26 * HS[0]
    P += eyes(HC, HS, EX, EZ, ER, look=(0, -0.05), squash=0.95, name="tit_eye", lid=C["skin"], tilt=18, lid_cover=0.4)
    P.append(nose(hs_point(HC, HS, 0, -0.25, 1.02), 0.036, "tit_nose", C["skin"]))
    brow = [[tuple(hs_point(HC, HS, x - 0.1, 0.42 + 0.15 * abs(x), 1.1)), tuple(hs_point(HC, HS, x + 0.12, 0.44 + 0.15 * abs(x + 0.1), 1.1))]
            for x in (-0.7, -0.52, -0.35, -0.17, 0.0, 0.17, 0.35, 0.52)]
    m0 = hs_point(HC, HS, 0, -0.45, 1.0)
    mou = both(lambda s: [[(0.008 * s + k * 0.004 * s, m0.y - 0.012 + k * 0.003, m0.z - k * 0.004),
                           (0.05 * s + k * 0.007 * s, m0.y - 0.002 + k * 0.003, m0.z - 0.012 - k * 0.006),
                           (0.085 * s + k * 0.006 * s, m0.y + 0.03, m0.z - 0.06 - k * 0.009)] for k in range(5)])
    P.append(region("tit_hair", C["hair"], strands(brow, 0.014, 0.25) + strands(mou, 0.014, 0.45), thumbs=0, seed=26, lumpiness=0.25, voxel=0.0038))
    R = rig_from(K, (0.28, 0.085, 0.1), head=["tit_band", "tit_eye", "tit_nose", "tit_hair"], side={"tit_fist": "hand", "tit_tape": "forearm"})
    return P, R


def doble():
    """DOBLE, the trickster: tall and wiry, an egg head with a question-mark quiff and a SECOND painted face
    on the back, a big two-tone ruff, a harlequin tunic, a reversible cape, long gloves, tights, curled shoes"""
    C = dict(skin="#d6a982", hair="#3a2050", tunic="#6b4a9e", diamond="#68b89a", ruff="#ece3cf", glove="#ece6d8", tights="#2c2438", shoe="#68b89a", paint="#2a1f33")
    K, Z = wrestler(h=1.04, sw=0.88, bulk=0.82, head=1.05, legb=0.82, hipw=0.92)
    K["hs"] = _v(K["hs"].x * 0.95, K["hs"].y, K["hs"].z * 1.22)          # egg head
    K["hc"] = K["hc"] + _v(0, 0, 0.03); K["top"] = K["hc"].z + K["hs"].z
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = []
    P.append(region("dob_skin", C["skin"], [ell(HC, HS)] + zones(Z, "jaw", "neck"), thumbs=5, seed=31, voxel=0.007, lumpiness=0.7))
    # the big question-mark curl, and the hair combed back in strands
    t0 = K["top"]
    q = [(0, 0.03, t0 - 0.04), (0, 0.04, t0 + 0.04), (0, 0.0, t0 + 0.11), (0, -0.06, t0 + 0.13), (0, -0.11, t0 + 0.1), (0, -0.125, t0 + 0.05)]
    curl = [cap(a, b, 0.065 - i * 0.007) for i, (a, b) in enumerate(zip(q, q[1:]))] + [ball((0, -0.12, t0 + 0.045), 0.032)]
    comb = []
    for x in [i * 0.026 for i in range(-5, 6)]:
        k = math.sqrt(max(0.05, 1 - (x / HS[0]) ** 2))
        comb.append([(x * (1 + 0.04 * j), HC[1] + math.sin(th) * HS[1] * 1.03 * k, HC[2] + math.cos(th) * HS[2] * 1.03 * k)
                     for j, th in enumerate([math.radians(a) for a in (-48, -15, 20, 60, 100)])])
    P.append(region("dob_hair", C["hair"], curl + strands(comb, 0.021, 0.25) + [ell((0, HC[1] + 0.03, HC[2] + 0.55 * HS[2]), (HS[0] * 0.88, HS[1] * 0.9, HS[2] * 0.4))], thumbs=2, seed=32, voxel=0.0042, lumpiness=0.4))
    # tunic over the torso and upper arms; long white gloves to the elbow; tights; curled shoes
    P.append(region("dob_tunic", C["tunic"], _grow(zones(Z, "traps", "chest", "delt", "ribs", "belly", "pelvis", "glutes", "upperarm"), 0.008), thumbs=8, seed=34, lumpiness=BODY_LUMP))
    dia = [box((x, -0.13, K["neck"] - dz), (0.016, 0.004, 0.016), r=0.007, rot=Quaternion((0, 1, 0), math.pi / 4)) for x, dz in ((0, 0.12), (-0.05, 0.18), (0.05, 0.18), (0, 0.24), (0, 0.36))]
    P.append(region("dob_diamond", C["diamond"], dia, thumbs=0, seed=35, lumpiness=0.2, voxel=0.0045))
    P.append(region("dob_glove", C["glove"], _grow(zones(Z, "forearm", "wrist", "fist"), 0.006), thumbs=2, seed=36))
    P.append(region("dob_tights", C["tights"], zones(Z, "thigh", "shin", "knee"), thumbs=2, seed=37, lumpiness=BODY_LUMP))
    P.append(region("dob_shoe", C["shoe"], both(lambda s: [ell((K["an"].x * s, -0.06, 0.05), (0.05, 0.13, 0.045)), cap((K["an"].x * s, -0.16, 0.055), (K["an"].x * s, -0.22, 0.1), 0.022),
                                                         ball((K["an"].x * s, -0.215, 0.12), 0.026), cap(_side(K["an"], s), _side(K["an"], s) + _v(0, 0, 0.04), 0.045)]), thumbs=0, seed=38))
    # a big two-tone pleated ruff and a reversible two-tone cape: from the high camera a head on a wide plate
    nz = K["neck"] + 0.01
    pleat = lambda k: [ball((math.sin(a) * 0.17, -math.cos(a) * 0.155 + 0.01, nz - 0.018 * (i % 2)), 0.062) for i, a in enumerate([j / 16 * 2 * math.pi for j in range(16)]) if i % 2 == k]
    P.append(region("dob_ruff", C["ruff"], pleat(0) + [ell((0, 0.01, nz), (0.1, 0.09, 0.04))], thumbs=0, seed=33, lumpiness=0.5))
    P.append(region("dob_ruff2", C["diamond"], pleat(1), thumbs=0, seed=40, lumpiness=0.5))
    P.append(cape_shell("dob_cape", C["tunic"], 0.0, 0.02, 41, top=K["neck"] - 0.02, r0=0.2, length=0.62, flare=0.36))
    P.append(cape_shell("dob_lining", C["diamond"], -0.022, 0.016, 42, top=K["neck"] - 0.02, r0=0.2, length=0.62, flare=0.36))
    P.append(region("dob_clasp", "#ffd23f", both(lambda s: [ball((0.12 * s, -0.08, K["neck"] - 0.03), 0.026)]), thumbs=0, seed=43, lumpiness=0.3, voxel=0.0045))
    # front face: eyes glancing aside, one brow cocked, sly smile, curled pencil moustache; painted face on the back
    P += eyes(HC, HS, 0.4 * HS[0], HC[2] + 0.05 * HS[2], 0.28 * HS[0], look=(-0.45, 0), name="dob_eye", lid=C["skin"], tilt=-10, lid_cover=0.4)
    P.append(nose(hs_point(HC, HS, 0, -0.2, 1.0) + Vector((0, -0.008, 0)), 0.028, "dob_nose", C["skin"]))
    brows = [cap(tuple(hs_point(HC, HS, 0.15, 0.42, 1.02)), tuple(hs_point(HC, HS, 0.62, 0.52, 1.01)), 0.01),      # raised
             cap(tuple(hs_point(HC, HS, -0.15, 0.36, 1.02)), tuple(hs_point(HC, HS, -0.62, 0.32, 1.01)), 0.01)]   # flat
    mous = both(lambda s: zig([tuple(hs_point(HC, HS, 0.0, -0.36, 1.02)), tuple(hs_point(HC, HS, 0.24 * s, -0.38, 1.02)), tuple(hs_point(HC, HS, 0.4 * s, -0.3, 1.02))], 0.0075))
    smile = zig([tuple(hs_point(HC, HS, x, -0.52 + 0.5 * x * x + (0.04 if x > 0 else 0), 1.01)) for x in (-0.24, -0.1, 0.05, 0.19, 0.3)], 0.0075)
    back = both(lambda s: zig([tuple(hs_point(HC, HS, (0.21 + d) * s, 0.05 - 2.4 * d * d, 1.01, back=True)) for d in (0, 0.09, 0.18, 0.27)], 0.007)) + \
        zig([tuple(hs_point(HC, HS, x, -0.45 - 0.45 * x * x, 1.01, back=True)) for x in (-0.24, -0.1, 0.05, 0.19)], 0.007)
    P.append(region("dob_paint", C["paint"], brows + mous + smile + back, thumbs=0, seed=39, lumpiness=0.2, voxel=0.004))
    R = rig_from(K, (0.17, 0.05, 0.06), head=["dob_skin", "dob_hair", "dob_eye", "dob_nose", "dob_paint"], chest=["dob_ruff", "dob_clasp"],
                 cape=True, cape_parts=["dob_cape", "dob_lining"], heads=[(HC, HS), (tuple(K["jc"]), tuple(K["js"]))])
    return P, R


def sonrisa():
    """SONRISA, the mascot who jumped the rail: a grown man with a dad belly in a sports jersey, wearing a
    giant round foam mascot head with a painted grin (the one oversized head in the cast: it is a costume).
    His stubbly chin shows in the neck gap; hairy forearms and shins; a big foam finger raised in one hand."""
    C = dict(head="#e9ad7d", cheek="#d8353b", mouth="#3a1218", teeth="#f6f1e6", brow="#18120f", tongue="#e8707a", tuft="#d0702c", skin="#c48a62",
             stub="#3a2a22", jersey="#b8433a", stripe="#efe6d2", shorts="#2f3d5c", shoe="#efe6d2", sole="#b8433a", foam="#5aa05a", zip="#8a8a86")
    K, Z = wrestler(h=0.95, sw=1.05, bulk=0.95, belly=0.0, head=1.0, legb=0.98, hipw=0.98, raise_l=True)
    # the foam head sits on the shoulders over a short gap where his own chin shows
    HS = (0.215, 0.2, 0.205)
    HC = (0, 0.0, K["neck"] + 0.075 + HS[2])
    kx, kz = HS[0] / 0.31, HS[2] / 0.3                 # the old face layout (head 0.31 x 0.3 at z 0.93), rescaled
    X = lambda x: x * kx
    Zz = lambda zz: HC[2] + (zz - 0.93) * kz
    P = []
    P.append(region("son_head", C["head"], [ell(HC, HS), ell((0, -0.015, HC[2] - 0.16), (0.165, 0.15, 0.07))], thumbs=2, seed=51, voxel=0.008, lumpiness=0.25))
    chin = (0, -0.045, K["neck"] + 0.045)
    P.append(region("son_skin", C["skin"], [ell(chin, (0.08, 0.075, 0.045))] + zones(Z, "neck", "forearm", "knee", "shin") + Z["upperarm"], thumbs=8, seed=52, lumpiness=BODY_LUMP))
    stub = [ball(tuple(Vector(chin) + Vector((x, -0.075 * math.sqrt(max(0, 1 - (x / 0.08) ** 2 - (dz / 0.045) ** 2)) - 0.003, dz))), 0.005)
            for x in [i * 0.018 for i in range(-4, 5)] for dz in (-0.02, -0.006, 0.008) if (x / 0.08) ** 2 + (dz / 0.045) ** 2 < 0.9]
    hairs = []
    for key, s in (("_r", -1), ("_l", 1)):
        el = Z["forearm" + key][0].a; wr = Z["forearm" + key][0].b
        for k in range(5):
            p = _lerp(el, wr, 0.2 + 0.13 * k) + _v(0, -0.045, 0)
            hairs.append(cap(p, p + _v(0.006 * s, -0.008, -0.01), 0.0045))
    for s in (1, -1):
        kn, an = _side(K["kn"], s), _side(K["an"], s)
        for k in range(4):
            p = _lerp(kn, an, 0.25 + 0.15 * k) + _v(0.01 * (k % 2) * s, -0.048, 0)
            hairs.append(cap(p, p + _v(0, -0.006, 0.012), 0.0045))
    P.append(region("son_stubble", C["stub"], stub + hairs, thumbs=0, seed=53, lumpiness=0.1, voxel=0.0032))
    # a big white mascot glove with a cuff on the free hand (the raised hand holds the foam finger)
    P.append(region("son_glove", "#f2ede2", _grow(Z["fist_r"], 0.022) + _grow(Z["wrist_r"], 0.012), thumbs=3, seed=68))
    # sports jersey over the gut, short sleeves, white trims; shorts; hairy shins; big sneakers
    sleeve = []
    for key in ("_l", "_r"):
        a, b = Z["upperarm" + key][0].a, Z["upperarm" + key][0].b
        sleeve.append(cap(a, _lerp(a, b, 0.55), 0.054 + 0.014))
    P.append(region("son_jersey", C["jersey"], _grow(zones(Z, "traps", "chest", "delt", "ribs", "belly"), 0.01) + sleeve, thumbs=8, seed=54, lumpiness=BODY_LUMP))
    bel = Z["belly"][0]
    hem_z = K["hip"].z + 0.07
    P.append(region("son_stripe", C["stripe"], [ball((math.sin(a) * (bel.size[0] + 0.012), bel.a.y - math.cos(a) * (bel.size[1] + 0.006), hem_z + 0.01), 0.014) for a in [i / 34 * 2 * math.pi for i in range(34)]] +
                    [ball(tuple(_lerp(sl.a, sl.b, 1.0) + _v(math.sin(a) * 0.064, math.cos(a) * 0.064, 0)), 0.011) for sl in sleeve for a in [i / 12 * 2 * math.pi for i in range(12)]],
                    thumbs=0, seed=55, lumpiness=0.3, voxel=0.0045))
    P.append(region("son_shorts", C["shorts"], _grow(zones(Z, "pelvis", "glutes"), 0.01) + both(lambda s: [cap(_side(K["hip"], s), _lerp(_side(K["hip"], s), _side(K["kn"], s), 0.6), 0.09)]), thumbs=6, seed=56, lumpiness=BODY_LUMP))
    P.append(region("son_shoe", C["shoe"], Z["foot"], thumbs=3, seed=58))
    P.append(region("son_sole", C["sole"], Z["sole"], thumbs=0, seed=59, lumpiness=0.3))
    # the giant foam finger on the raised hand
    fc, ha = Vector(K["fc_l"]), Vector(K["ha_l"])
    P.append(region("son_foam", C["foam"], [ell(fc + _v(0.005, -0.01, 0.02), (0.075, 0.065, 0.085)), cap(fc + _v(0.01, -0.015, 0.06), fc + _v(0.04, -0.03, 0.33), 0.042),
                                            ball(fc + _v(0.04, -0.03, 0.33), 0.046), ell(fc + _v(-0.05, -0.05, 0.05), (0.028, 0.032, 0.024))], thumbs=4, seed=60, voxel=0.006))
    # face: glossy black oval eyes with a highlight, thick brows, a huge open grin, red blush; tufts; zipper
    black = clay_material("son_eyeblack", "#141012", 0.18, "gloss")
    shine = clay_material("son_shine", "#ffffff", 0.2, "gloss")
    for sx in (1, -1):
        c = surf(HC, HS, X(0.105 * sx), Zz(1.0), 1.005)
        e = uv_sphere(f"son_eye{sx}", c, 0.045 * kx, (1, 0.4, 1.5), 24, 12, black)
        e.rotation_euler = Vector((0, -1, 0)).rotation_difference(-(c - Vector(HC)).normalized()).to_euler(); apply_transform(e)
        h = uv_sphere(f"son_shine{sx}", surf(HC, HS, X(0.105 * sx + 0.016), Zz(1.03), 1.06), 0.012 * kx, (1, 0.6, 1.2), 10, 6, shine); apply_transform(h)
        P += [e, h]
    brow = both(lambda s: [cap(tuple(surf(HC, HS, X((0.05 + 0.025 * i) * s), Zz(1.075 + 0.016 * i), 1.012)),
                               tuple(surf(HC, HS, X((0.075 + 0.025 * i) * s), Zz(1.091 + 0.016 * i), 1.012)), (0.021 - 0.002 * i) * kx) for i in range(3)])
    P.append(region("son_brow", C["brow"], brow, thumbs=0, seed=66, lumpiness=0.2, voxel=0.0045))
    P.append(region("son_cheek", C["cheek"], both(lambda s: [ell(tuple(surf(HC, HS, X(0.215 * s), Zz(0.9), 1.004)), (0.042 * kx, 0.012, 0.026 * kz))]), thumbs=0, seed=61, lumpiness=0.15, voxel=0.0045))
    MW, MT, MD = 0.15, 0.885, 0.125
    def top(x): return MT + 0.035 * (x / MW) ** 2
    def lip(x): return top(x) - (MD + 0.03 * (x / MW) ** 2) * math.sqrt(max(0.0, 1 - (x / MW) ** 2))
    mouth = [ell(tuple(surf(HC, HS, X(x), Zz(zz), 0.999)), (0.016 * kx, 0.01, 0.016 * kz))
             for x in [i * 0.012 for i in range(-12, 13)] for zz in [top(x) - j * 0.012 for j in range(12)] if zz >= lip(x) - 0.004]
    P.append(region("son_mouth", C["mouth"], mouth, thumbs=0, seed=62, lumpiness=0.1, voxel=0.0035))
    teeth = [ell(tuple(surf(HC, HS, X(x), Zz(top(x) - 0.01), 1.03)), (0.013 * kx, 0.01, 0.02 * kz)) for x in [i * 0.011 for i in range(-11, 12)]]
    P.append(region("son_teeth", C["teeth"], teeth, thumbs=0, seed=63, lumpiness=0.1, voxel=0.0032))
    P.append(region("son_tongue", C["tongue"], [ell(tuple(surf(HC, HS, 0.0, Zz(MT - MD + 0.032), 1.02)), (0.065 * kx, 0.01, 0.032 * kz))], thumbs=0, seed=67, lumpiness=0.1, voxel=0.0035))
    tz = HC[2] + HS[2] - 0.01
    tuft = [[(dx, 0.0, tz), (dx * 1.6, -0.025, tz + 0.06), (dx * 2.4 - 0.015, -0.06, tz + 0.075)] for dx in (-0.022, 0.0, 0.022)]
    P.append(region("son_tuft", C["tuft"], strands(tuft, 0.023, 0.6), thumbs=0, seed=64, lumpiness=0.3, voxel=0.0045))
    P.append(region("son_zip", C["zip"], [box(tuple(surf(HC, HS, 0, Zz(zz), 1.01, back=True)), (0.01, 0.004, 0.005), r=0.003) for zz in [0.68 + i * 0.03 for i in range(14)]], thumbs=0, seed=65, lumpiness=0.1, voxel=0.0032))
    R = rig_from(K, (0.21, 0.06, 0.075), head=["son_head", "son_eye", "son_shine", "son_brow", "son_cheek", "son_mouth", "son_teeth", "son_tongue", "son_tuft", "son_zip"],
                 hand_l=["son_foam"], side={"son_glove": "hand"}, heads=[(HC, HS), ((0, -0.015, HC[2] - 0.16), (0.165, 0.15, 0.07))], top=HC[2] + HS[2])
    return P, R


def casco():
    """CASCO, the stunt rider: a grown man in black racing leathers who never takes his full-face helmet off.
    Pearl helmet, smoked glossy visor with two eye glints, orange racing stripe and tail fin, big layered
    shoulder pads (a T silhouette), elbow and knee pads, orange gloves, a gold belt buckle"""
    C = dict(helmet="#e6e1d6", stripe="#e0632a", visor="#1b2130", glint="#cfe6f2", leather="#2a2a30", pad="#e6e1d6",
             glove="#e0632a", boot="#2a2a30", sole="#6b6b70", buckle="#c9a646")
    K, Z = wrestler(h=1.0, sw=1.08, bulk=1.05, head=1.0, legb=1.05, fist=1.15)
    HS = tuple(K["hs"] * 1.28)                     # the helmet is bigger than the head inside it
    HC = tuple(K["hc"] + _v(0, 0.0, -0.01))
    kx, kz = HS[0] / 0.27, HS[2] / 0.3              # the old helmet layout (0.27 x 0.3 at z 0.9), rescaled
    X = lambda x: x * kx
    Zz = lambda zz: HC[2] + (zz - 0.9) * kz
    P = []
    chin_c, chin_s = (0, -0.045, HC[2] - 0.6 * HS[2]), (0.15 * kx / 0.75, 0.13 * kx / 0.75, 0.075 * kz)
    P.append(region("cas_helmet", C["helmet"], [ell(HC, HS), ell(chin_c, (HS[0] * 0.74, HS[1] * 0.66, 0.1 * kz))], thumbs=3, seed=71, voxel=0.008, lumpiness=0.35))
    stripe = []
    for k in range(34):
        f = math.radians(-52 + k * 5)
        for dx in (-0.021, 0.0, 0.021):
            stripe.append(ball((dx, HC[1] + HS[1] * math.sin(f) * 0.97, HC[2] + HS[2] * math.cos(f) * 0.97), 0.017))
    stripe += [cap((0, HC[1] + HS[1] * 0.74, HC[2] + 0.66 * HS[2]), (0, HC[1] + HS[1] * 1.07, HC[2] + 0.33 * HS[2]), 0.022), ell((0, HC[1] + HS[1] * 0.93, HC[2] + 0.53 * HS[2]), (0.011, 0.045, 0.038))]
    P.append(region("cas_stripe", C["stripe"], stripe, thumbs=0, seed=72, lumpiness=0.3, voxel=0.005))
    VK, VW = 1.022, 0.24
    def vtop(x): return 1.0 - 0.05 * (x / VW) ** 2
    def vbot(x): return 0.775 + 0.16 * (x / VW) ** 2
    N, M = 72, 18
    def lp(u, j):
        x = u / N * 2 * VW - VW
        return tuple(surf(HC, HS, X(x), Zz(vbot(x) + (vtop(x) - vbot(x)) * j / M), VK))
    verts = [lp(u, j) for u in range(N + 1) for j in range(M + 1)]
    faces = [(u * (M + 1) + j, (u + 1) * (M + 1) + j, (u + 1) * (M + 1) + j + 1, u * (M + 1) + j + 1) for u in range(N) for j in range(M)]
    me = bpy.data.meshes.new("cas_visor"); me.from_pydata(verts, [], faces); me.update()
    v = bpy.data.objects.new("cas_visor", me); bpy.context.scene.collection.objects.link(v)
    v.data.materials.append(clay_material("cas_visor", C["visor"], 0.12, "gloss"))
    bpy.ops.object.select_all(action="DESELECT"); v.select_set(True)
    m = v.modifiers.new("thick", "SOLIDIFY"); m.thickness = 0.011; m.offset = -1
    bpy.context.view_layer.objects.active = v; bpy.ops.object.modifier_apply(modifier="thick")
    for f in v.data.polygons: f.use_smooth = True
    P.append(v)
    streak = clay_material("cas_streak", "#9aa6b8", 0.15, "gloss")
    for i in range(-12, 5):
        x = i * 0.011
        q = uv_sphere(f"cas_streak{i}", surf(HC, HS, X(x), Zz(vtop(x) - 0.04 - 0.02 * (x / VW) ** 2), VK + 0.004), 0.0075 * kx, (1.6, 0.3, 0.5), 8, 6, streak); apply_transform(q); P.append(q)
    glint = clay_material("cas_glint", C["glint"], 0.2, "gloss")
    for sx in (1, -1):
        g = uv_sphere(f"cas_glint{sx}", surf(HC, HS, X(0.075 * sx), Zz(0.87), VK + 0.004), 0.02 * kx, (1, 0.35, 0.8), 12, 8, glint); apply_transform(g); P.append(g)
    # black racing leathers over the whole body, orange trims, a belt with a gold buckle
    P.append(region("cas_leather", C["leather"], _grow(zones(Z, "neck", "traps", "chest", "delt", "ribs", "belly", "pelvis", "glutes", "upperarm", "forearm", "thigh", "shin"), 0.006), thumbs=8, seed=75, lumpiness=BODY_LUMP))
    P.append(region("cas_trim", C["stripe"], both(lambda s: [cap((0.07 * s, -0.135, K["neck"] - 0.06), (0.1 * s, -0.115, K["hip"].z + 0.12), 0.016)]), thumbs=0, seed=76, lumpiness=0.3, voxel=0.0045))
    bz = K["hip"].z + 0.075
    P.append(region("cas_belt", C["leather"], [ell((0, 0.005, bz), (0.152, 0.122, 0.026))], thumbs=0, seed=83, lumpiness=0.3))
    P.append(region("cas_buckle", C["buckle"], [box((0, -0.125, bz), (0.035, 0.01, 0.02), r=0.007)], kind="gloss", rough=0.3, thumbs=0, seed=77, lumpiness=0.1, voxel=0.0035))
    # armour: big layered shoulder pads (the T silhouette), elbow and knee pads
    shp = lambda s: [ell(_side(K["sh"], s) + _v(-0.03 * s, 0.0, 0.065), (0.13, 0.12, 0.055)), ell(_side(K["sh"], s) + _v(0.04 * s, 0.0, 0.02), (0.1, 0.105, 0.05)),
                     ell(_side(K["sh"], s) + _v(0.09 * s, 0.0, -0.03), (0.07, 0.09, 0.045))]
    P.append(region("cas_shoulder", C["pad"], both(shp), thumbs=4, seed=82, lumpiness=0.6))
    P.append(region("cas_elbow", C["pad"], both(lambda s: [ball(_side(K["el"], s) + _v(0.01 * s, 0.03, 0), 0.05)]), thumbs=2, seed=84, lumpiness=0.6))
    P.append(region("cas_pad", C["pad"], _grow(Z["knee"], 0.016), thumbs=4, seed=78, lumpiness=0.6))
    P.append(region("cas_glove", C["glove"], _grow(Z["fist"], 0.012) + _grow(Z["wrist"], 0.014), thumbs=4, seed=79))
    P.append(region("cas_boot", C["boot"], Z["foot"] + both(lambda s: [cap(_side(K["an"], s), _side(K["an"], s) + _v(0, 0, 0.13), 0.066)]), thumbs=4, seed=80))
    P.append(region("cas_sole", C["sole"], Z["sole"], thumbs=0, seed=81, lumpiness=0.3))
    R = rig_from(K, (0.21, 0.065, 0.08), head=["cas_helmet", "cas_stripe", "cas_visor", "cas_streak", "cas_glint"], chest=["cas_shoulder"],      # armour rides the torso; the arm moves under it
                 heads=[(HC, HS), (chin_c, (HS[0] * 0.74, HS[1] * 0.66, 0.1 * kz))], top=HC[2] + HS[2], side={"cas_glove": "hand", "cas_elbow": "forearm"})
    return P, R


# ----------------------------------------------------------------------------- game rig
# The game drives every fighter through ONE skeleton (src/game/animator.js, ragdoll.js, the Ballistica
# spaz port): same bone names as build_character.py. Each prototype gets that skeleton fitted to its own
# proportions; the animator reads rest poses from the model, so short toy limbs just work.
# Per character (L side = +X, Blender Z-up, faces -Y): shoulder, wrist, hand tip, hip, ankle, toe,
# neck height, head top, head ellipsoids, bone radii (torso, arm, leg), parts bound rigidly to one bone.
# (each character function returns its rig fit: rig_from(), from the same landmarks as its body)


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
        el = R["el"] if "el" in R else lerp3(sh, wr, 0.5)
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


def skin_proto(parts, arm, R, k=9.0, F=None, face=None, eye_z=0.0):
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
    chain = {}
    for b in arm.data.bones:
        chain.setdefault(b.name, {b.name})
        if b.parent:
            chain[b.name].add(b.parent.name); chain.setdefault(b.parent.name, {b.parent.name}).add(b.name)
    rigid = {n: "head" for n in R["head"]}
    rigid.update({n: "chest" for n in R["chest"]}); rigid.update({n: "hand.L" for n in R["hand_l"]}); rigid.update({n: "hips" for n in R.get("hips", [])})
    for ob in parts:
        for n in names:
            ob.vertex_groups.new(name=n)
        fixed = next((bn for pre, bn in rigid.items() if ob.name.startswith(pre)), None)
        side = "L" if ob.name.endswith("1") and not ob.name.endswith("-1") else "R"
        if re.search(r"_(p|h|k)-?1$", ob.name) or re.search(r"_glint-?1$", ob.name):
            fixed = f"eye.{side}"                          # pupil and highlight turn with the eye
        elif re.search(r"_lid-?1$", ob.name):
            fixed = f"lid.{side}"                          # upper lid blinks
        if ob.get("seg_bone"):
            ob.vertex_groups[ob["seg_bone"]].add(range(len(ob.data.vertices)), 1.0, "REPLACE")
        elif ob.name.startswith(tuple(R.get("cape_parts", []))):
            mw = ob.matrix_world                           # top rides the chest, the hem swings with the cape bone
            for v in ob.data.vertices:
                t = max(0.0, min(1.0, (R["neck"] - 0.02 - (mw @ v.co).z) / 0.25))
                if t < 1: ob.vertex_groups["chest"].add([v.index], 1 - t, "REPLACE")
                if t > 0: ob.vertex_groups["cape"].add([v.index], t, "REPLACE")
        elif any(ob.name.startswith(n) for n in R.get("side", {})):
            mw, bone = ob.matrix_world, next(b for n, b in R["side"].items() if ob.name.startswith(n))
            for v in ob.data.vertices:
                ob.vertex_groups[bone + (".L" if (mw @ v.co).x > 0 else ".R")].add([v.index], 1.0, "REPLACE")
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
            tagged = [L for L in LUMPS.get(ob.name, []) if getattr(L, "bone", None)]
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
                # blend only along the chain: the nearest bone with its parent and children. A fist at rest beside the
                # thigh, or a glove layer over the forearm, never borrows weight from a bone it is not jointed to
                # (that left clay spikes hanging in the air when the arm moved).
                b0 = min(d, key=d.get)
                if tagged:    # the body lump this vertex belongs to names its bone; blend only along that bone's chain
                    lb = min(tagged, key=lambda L: L.norm_dist(p)).bone
                    if lb in d: b0 = lb
                near = chain.get(b0, {b0}) | {"head"}
                best = sorted(((bn, x) for bn, x in d.items() if bn in near), key=lambda kv: kv[1])[:3]
                w = [(bn, math.exp(-k * (x - best[0][1]))) for bn, x in best]
                tot = sum(x for _, x in w)
                for bn, x in w:
                    if x / tot > 0.03:
                        ob.vertex_groups[bn].add([v.index], x / tot, "REPLACE")
        mod = ob.modifiers.new("Armature", "ARMATURE"); mod.object = arm
        ob.parent = arm


SPECS = dict(relampago=relampago, titan=titan, doble=doble, sonrisa=sonrisa, casco=casco)


def build_cast(specs, faces, who, out, rigged):
    """sculpt, rig and export each named character of `specs` (name -> function returning (parts, R))"""
    os.makedirs(out, exist_ok=True)
    for name in who:
        reset_scene()
        parts, R = specs[name]()
        parts = [q for o in parts for q in (o if isinstance(o, list) else [o])]     # segmented parts come back as lists
        bake_vertex_ao(parts, rays=16, dist=0.12, strength=0.85)
        if rigged:
            eye_c = {}
            for o in parts:      # eyeball centres from the sculpt itself (whites; Casco: behind his visor glints)
                m = re.search(r"_(w|glint)(-?1)$", o.name)
                if m:
                    c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
                    if m.group(1) == "glint": c += Vector((0, 0.17, 0))
                    eye_c["L" if m.group(2) == "1" else "R"] = tuple(c)
            eye_z = sum(c[2] for c in eye_c.values()) / len(eye_c) if eye_c else R["heads"][0][0][2]
            face = face_geom(parts, R, faces[name], eye_z)
            print(f"[face] {name}: " + ", ".join(f"{k}={tuple(round(x, 3) for x in v) if hasattr(v, 'x') else round(v, 3)}" for k, v in face.items()))
            arm = build_armature(f"{name}_rig", rig_bones(R, eye_c, face))
            arm["clay_character"] = name
            skin_proto(parts, arm, R, F=faces[name], face=face, eye_z=eye_z)
            ob = join(parts, f"{name}_body")
        else:
            ob = join(parts, f"proto_{name}")
        bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
        h = max(v.z for v in bb) - min(v.z for v in bb)
        w = max(v.x for v in bb) - min(v.x for v in bb)
        print(f"[proto] {name}: height {h:.2f} m, width {w:.2f} m, {len(ob.data.vertices)} verts" + (" (rigged)" if rigged else ""))
        export_glb(os.path.join(out, f"{name}.glb" if rigged else f"proto_{name}.glb"))


if __name__ == "__main__":
    build_cast(SPECS, FACE, WHO, OUT, "rig" in argv[2:])
