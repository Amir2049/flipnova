"""
Build a rigged, face-rigged claymation WRESTLER and export GLB + .blend.

  blender -b --factory-startup -P tools/blender/build_character.py -- titan <out_dir> <blend_dir>

Roster (original designs):
  * titan     — "Titan": colossal upper body (inverted-triangle), small head, skinny legs. Trunks, tape, boots.
  * relampago — "El Relámpago": lean, agile masked luchador; ornate mask, long baggy pants, bare chest.
Small heads with simple faces (small eyes, brows, small mouth) — the bodies carry the read.
Conventions (Blender Z-up, faces -Y; glTF -> Y-up, +Z forward). ~1.25 m tall. One shared skeleton.
"""
import bpy, sys, os, math, random
from mathutils import Vector, Quaternion, Euler, Matrix
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, clay_lib
importlib.reload(clay_lib)
from clay_lib import *

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["titan"]
CHAR = argv[0]
OUT = argv[1] if len(argv) > 1 else "/tmp"
BLEND_DIR = argv[2] if len(argv) > 2 else OUT

# ----------------------------------------------------------------------------- proportions / skeleton
HEAD_C = Vector((0, -0.01, 1.065))
HEAD_S = Vector((0.118, 0.116, 0.132))
EYE_X, EYE_Z, EYE_R = 0.043, 1.082, 0.021

L_SH, L_EL, L_WR, L_HA = (0.26, 0, 0.86), (0.36, -0.01, 0.675), (0.41, -0.04, 0.52), (0.43, -0.06, 0.44)
L_HIP, L_KN, L_AN, L_TOE = (0.11, 0, 0.5), (0.12, -0.01, 0.285), (0.125, 0.0, 0.095), (0.125, -0.12, 0.04)
MASK = {"v": 1.0}


def mx(p):
    return (-p[0], p[1], p[2])


def lerp(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def head_surface_y(x, z, infl=None):
    infl = MASK["v"] if infl is None else infl
    dx, dz = (x - HEAD_C.x) / (HEAD_S.x * infl), (z - HEAD_C.z) / (HEAD_S.z * infl)
    return HEAD_C.y - HEAD_S.y * infl * math.sqrt(max(0.0, 1 - dx * dx - dz * dz))


def make_bones():
    ey = head_surface_y(EYE_X, EYE_Z) + EYE_R * 0.35
    B = [
        ("root", (0, 0, 0), (0, 0.12, 0), None, False),
        ("hips", (0, 0, 0.5), (0, 0, 0.63), "root", True),
        ("spine", (0, 0, 0.63), (0, 0, 0.77), "hips", True),
        ("chest", (0, 0, 0.77), (0, 0, 0.93), "spine", True),
        ("neck", (0, 0, 0.93), (0, 0, 0.975), "chest", True),
        ("head", (0, 0, 0.975), (0, 0, 1.2), "neck", True),
        ("jaw", (0, -0.06, 1.01), (0, -0.13, 0.995), "head", True),
    ]
    for s, f in (("L", lambda p: p), ("R", mx)):
        B += [
            (f"upperarm.{s}", f(L_SH), f(L_EL), "chest", True),
            (f"forearm.{s}", f(L_EL), f(L_WR), f"upperarm.{s}", True),
            (f"hand.{s}", f(L_WR), f(L_HA), f"forearm.{s}", True),
            (f"thigh.{s}", f(L_HIP), f(L_KN), "hips", True),
            (f"shin.{s}", f(L_KN), f(L_AN), f"thigh.{s}", True),
            (f"foot.{s}", f(L_AN), f(L_TOE), f"shin.{s}", True),
            (f"eye.{s}", f((EYE_X, ey, EYE_Z)), f((EYE_X, ey - 0.05, EYE_Z)), "head", True),
            (f"lid.{s}", f((EYE_X, ey, EYE_Z)), f((EYE_X, ey - 0.04, EYE_Z)), "head", True),
            (f"brow.{s}", f((EYE_X, ey, EYE_Z + 0.035)), f((EYE_X, ey - 0.04, EYE_Z + 0.035)), "head", True),
        ]
    return B, ey


def both(fn):
    return fn(1, lambda p: p, "L") + fn(-1, mx, "R")


def ring(center, rx, ry, r, n, bone, zwob=0.0):
    return [ball((center[0] + math.sin(a) * rx, center[1] - math.cos(a) * ry, center[2] + zwob * math.cos(a)), r, bone)
            for a in [i / n * 2 * math.pi for i in range(n)]]


# ----------------------------------------------------------------------------- shared anatomy (parametric)
def head_lumps(jaw=1.0):
    """Simple small head: skull, jaw, little nose, small ears. No extra facial sculpting."""
    return [ell(HEAD_C, tuple(HEAD_S), "head"),
            ell((0, -0.035, 1.0), (0.105 * jaw, 0.09, 0.065), "head"),
            ball((0, head_surface_y(0, 1.05, 1.0) - 0.008, 1.05), 0.024, "head")] + \
           [ell((0.118 * s, 0.0, 1.06), (0.018, 0.026, 0.032), "head") for s in (1, -1)]


def arm_lumps(f, sx, k, upto=1.0, delt=1.0):
    """k scales muscle mass. deltoid, trap, upper arm, bicep, forearm."""
    L = [ball(f((0.24, 0.0, 0.875)), 0.085 * k * delt, "chest"),
         ball(f((0.12, 0.04, 0.93)), 0.075 * k * delt, "chest"),
         cap(f(L_SH), f(L_EL), 0.062 * k, f"upperarm.{sx}"),
         ball(tuple(Vector(f(lerp(L_SH, L_EL, 0.5))) + Vector((0, -0.028 * k, 0))), 0.074 * k, f"upperarm.{sx}")]
    if upto > 0:
        L += [ball(f(lerp(L_EL, L_WR, 0.15)), 0.062 * k, f"forearm.{sx}"),
              cap(f(L_EL), f(lerp(L_EL, L_WR, upto)), 0.055 * k, f"forearm.{sx}"),
              ball(f(lerp(L_EL, L_WR, min(upto, 0.38))), 0.064 * k, f"forearm.{sx}")]
    return L


def fist_lumps(f, s, sx, k=1.0):
    h, w = Vector(f(L_HA)), Vector(f(L_WR))
    d = (h - w).normalized()
    rot = Vector((0, 0, 1)).rotation_difference(-d)
    return [ell(tuple(h), (0.062 * k, 0.055 * k, 0.064 * k), f"hand.{sx}", rot=rot),
            ell(tuple(h + d * 0.032 * k + Vector((0, -0.01, 0))), (0.06 * k, 0.052 * k, 0.04 * k), f"hand.{sx}", rot=rot),
            cap(tuple(h + Vector((-0.028 * s, -0.045, 0.018)) * k), tuple(h + Vector((-0.014 * s, -0.06, -0.01)) * k), 0.021 * k, f"hand.{sx}")]


def boot_lumps(f, sx, top=0.45, k=1.0):
    an = Vector(f(L_AN))
    return [cap(f(lerp(L_KN, L_AN, top)), tuple(an + Vector((0, -0.005, -0.03))), 0.062 * k, f"shin.{sx}"),
            ell(tuple(an + Vector((0, -0.05, -0.05))), (0.066 * k, 0.11 * k, 0.05 * k), f"foot.{sx}"),
            ball(tuple(an + Vector((0, -0.12, -0.055))), 0.054 * k, f"foot.{sx}")]


def sole_lumps(f, sx, k=1.0):
    an = Vector(f(L_AN))
    return [ell(tuple(an + Vector((0, -0.055, -0.088))), (0.072 * k, 0.13 * k, 0.016), f"foot.{sx}")]


# ----------------------------------------------------------------------------- characters
def spec_titan():
    """TITAN — giant inverted-triangle powerhouse on comically skinny legs. Small buzz-cut head."""
    C = dict(skin="#d8966a", trunks="#b8222c", belt="#f0b82e", tape="#efe9dc", pad="#1f1c22", boot="#26232a",
             lace="#f0b82e", sole="#141216", hair="#2c1d16")
    K = 1.35   # muscle mass
    R = {}
    R["skin"] = dict(color=C["skin"], thumbs=16, lumps=[
        cap((0, 0.0, 0.88), (0, -0.005, 0.99), 0.075, "neck"),
        ell((0, 0.01, 0.8), (0.27, 0.18, 0.17), "chest"),                     # barrel chest
        ell((0, 0.0, 0.67), (0.175, 0.145, 0.12), "spine"),                    # tapered waist
        ball((0, 0.05, 0.95), 0.1, "chest")] +                                 # trap mound behind the small head
        [ball((0.105 * s, -0.1, 0.82), 0.11, "chest") for s in (1, -1)] +     # pecs
        [ell((0.16 * s, 0.03, 0.73), (0.09, 0.12, 0.13), "chest") for s in (1, -1)] +   # lats
        [ball((0.045 * s, -0.12, y), 0.045, "spine") for s in (1, -1) for y in (0.7, 0.645)] +  # abs
        both(lambda s, f, x: arm_lumps(f, x, K, 0.8, 1.12) +
             [cap(f(lerp(L_HIP, L_KN, 0.3)), f(L_KN), 0.058, f"thigh.{x}"),
              cap(f(L_KN), f(lerp(L_KN, L_AN, 0.5)), 0.045, f"shin.{x}"),
              ball(f(lerp(L_KN, L_AN, 0.3)), 0.05, f"shin.{x}")]))
    R["trunks"] = dict(color=C["trunks"], thumbs=8, lumps=[ell((0, 0.0, 0.555), (0.17, 0.14, 0.085), "hips")] +
                       both(lambda s, f, x: [cap(f(L_HIP), f(lerp(L_HIP, L_KN, 0.3)), 0.072, f"thigh.{x}")]))
    R["belt"] = dict(color=C["belt"], kind="gloss", rough=0.4, lumps=ring((0, 0, 0.6), 0.19, 0.158, 0.024, 30, "spine") + [ell((0, -0.168, 0.6), (0.07, 0.025, 0.05), "spine")])
    R["tape"] = dict(color=C["tape"], thumbs=4, lumps=both(lambda s, f, x: [cap(f(lerp(L_EL, L_WR, 0.72)), f(L_WR), 0.06 * K * 0.95, f"forearm.{x}")]))
    R["fist"] = dict(color=C["skin"], mat="skin", thumbs=4, lumps=both(lambda s, f, x: fist_lumps(f, s, x, 1.18)))
    R["pad"] = dict(color=C["pad"], thumbs=2, lumps=both(lambda s, f, x: [ell(tuple(Vector(f(L_KN)) + Vector((0, -0.025, 0))), (0.062, 0.05, 0.06), f"shin.{x}")]))
    R["boot"] = dict(color=C["boot"], thumbs=6, lumps=both(lambda s, f, x: boot_lumps(f, x, 0.45, 0.95)))
    R["lace"] = dict(color=C["lace"], lumps=both(lambda s, f, x: [
        cap(tuple(Vector(f(lerp(L_KN, L_AN, t))) + Vector((0, -0.058, 0))), tuple(Vector(f(lerp(L_KN, L_AN, t + 0.08))) + Vector((0, -0.06, 0))), 0.007, f"shin.{x}")
        for t in (0.5, 0.64, 0.78)]))
    R["sole"] = dict(color=C["sole"], lumps=both(lambda s, f, x: sole_lumps(f, x, 0.95)))
    R["hair"] = dict(color=C["hair"], fixed="head", lumpiness=0.4, lumps=[   # flat-top buzz cut
        ell(HEAD_C + Vector((0, 0.012, 0.03)), (HEAD_S.x * 1.03, HEAD_S.y * 1.02, HEAD_S.z * 0.92), "head"),
        ell((0, 0.0, 1.16), (0.1, 0.1, 0.035), "head")])
    return dict(regions=R, skin=C["skin"], jaw=1.25, brow=C["hair"], brow_r=0.011, brow_tilt=0.5,
                lips="#5c2420", mask=1.0, lid=None)


def spec_relampago():
    """EL RELÁMPAGO — lean high-flying luchador: ornate mask, long baggy pants, bare chest."""
    C = dict(skin="#b77a4c", mask="#1c9aa6", trim="#f2c23a", white="#f3efe6", pants="#1c9aa6", stripe="#f2c23a",
             band="#f3efe6", boot="#f3efe6", sole="#1f2a33", eyetrim="#f3efe6")
    K = 0.86
    R = {}
    R["skin"] = dict(color=C["skin"], thumbs=14, lumps=[
        cap((0, 0.0, 0.88), (0, -0.005, 0.99), 0.055, "neck"),
        ell((0, 0.01, 0.8), (0.19, 0.13, 0.14), "chest"),
        ell((0, 0.0, 0.67), (0.15, 0.115, 0.12), "spine")] +
        [ball((0.075 * s, -0.08, 0.815), 0.075, "chest") for s in (1, -1)] +
        [ball((0.035 * s, -0.095, y), 0.035, "spine") for s in (1, -1) for y in (0.71, 0.66)] +
        both(lambda s, f, x: arm_lumps(f, x, K, 0.66)))
    R["fist"] = dict(color=C["skin"], mat="skin", thumbs=4, lumps=both(lambda s, f, x: fist_lumps(f, s, x, 0.92)))
    R["band"] = dict(color=C["band"], thumbs=3, lumps=both(lambda s, f, x: [cap(f(lerp(L_EL, L_WR, 0.6)), f(L_WR), 0.054, f"forearm.{x}")]))
    # long, baggy luchador pants flaring over the boots
    R["pants"] = dict(color=C["pants"], thumbs=12, lumps=[ell((0, 0.0, 0.575), (0.16, 0.128, 0.1), "hips"),
                                                          ell((0, 0.0, 0.625), (0.155, 0.12, 0.05), "spine")] +
                      both(lambda s, f, x: [cap(f(L_HIP), f(L_KN), 0.085, f"thigh.{x}"),
                                            ball(f(lerp(L_HIP, L_KN, 0.45)), 0.092, f"thigh.{x}"),
                                            cap(f(L_KN), f(lerp(L_KN, L_AN, 0.85)), 0.08, f"shin.{x}"),
                                            ball(f(lerp(L_KN, L_AN, 0.75)), 0.09, f"shin.{x}")]))
    R["stripe"] = dict(color=C["stripe"], lumps=ring((0, 0, 0.645), 0.157, 0.122, 0.014, 24, "spine") +
                       both(lambda s, f, x: [cap(f((0.19, -0.005, 0.56)), f((0.205, -0.01, 0.3)), 0.012, f"thigh.{x}"),
                                             cap(f((0.2, -0.012, 0.27)), f((0.215, -0.012, 0.12)), 0.012, f"shin.{x}")] +
                       ring(f(lerp(L_KN, L_AN, 0.85)), 0.085, 0.085, 0.013, 14, f"shin.{x}")))
    R["boot"] = dict(color=C["boot"], thumbs=6, lumps=both(lambda s, f, x: boot_lumps(f, x, 0.75, 0.9)))
    R["sole"] = dict(color=C["sole"], lumps=both(lambda s, f, x: sole_lumps(f, x, 0.9)))
    # ornate mask covering the whole head except mouth & chin
    MI = 1.055
    R["mask"] = dict(color=C["mask"], fixed="head", thumbs=5, lumps=[
        ell(HEAD_C + Vector((0, 0.004, 0.012)), tuple(HEAD_S * MI), "head"),
        ell((0, 0.09, 1.0), (0.1, 0.06, 0.05), "head")])
    trim = []
    # big flame-shaped eye surrounds
    for s in (1, -1):
        pts = [(0.012 * s, 1.11), (0.05 * s, 1.125), (0.085 * s, 1.11), (0.105 * s, 1.08), (0.115 * s, 1.12), (0.12 * s, 1.16)]
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            trim.append(cap((x0, head_surface_y(x0, z0, MI) + 0.002, z0), (x1, head_surface_y(x1, z1, MI) + 0.004, z1), 0.009, "head"))
    # crest line over the top + chevron on the forehead
    for i in range(10):
        a0, a1 = -0.2 + i * 0.25, -0.2 + (i + 1) * 0.25
        trim.append(cap((0, HEAD_C.y - math.cos(a0) * 0.0 + math.sin(a0) * HEAD_S.y * MI, HEAD_C.z + 0.012 + math.cos(a0) * HEAD_S.z * MI),
                        (0, HEAD_C.y + math.sin(a1) * HEAD_S.y * MI, HEAD_C.z + 0.012 + math.cos(a1) * HEAD_S.z * MI), 0.011, "head"))
    for s in (1, -1):
        trim.append(cap((0, head_surface_y(0, 1.17, MI) - 0.002, 1.17), (0.04 * s, head_surface_y(0.04, 1.14, MI), 1.14), 0.009, "head"))
    R["trim"] = dict(color=C["trim"], fixed="head", lumpiness=0.3, lumps=trim)
    eyetrim = []
    for s in (1, -1):
        for i in range(14):
            a = i / 14 * 2 * math.pi
            x, z = EYE_X * s + math.cos(a) * 0.03, EYE_Z + math.sin(a) * 0.035
            eyetrim.append(ball((x, head_surface_y(x, z, MI) + 0.003, z), 0.008, "head"))
    R["eyetrim"] = dict(color=C["eyetrim"], fixed="head", lumpiness=0.3, lumps=eyetrim)
    return dict(regions=R, skin=C["skin"], jaw=0.95, brow=C["mask"], brow_r=0.0, brow_tilt=0.0,
                lips="#3b1816", mask=MI, lid=C["mask"])


SPECS = dict(titan=spec_titan, relampago=spec_relampago)


# ----------------------------------------------------------------------------- build
def build(name):
    reset_scene()
    spec = SPECS[name]()
    MASK["v"] = spec.get("mask", 1.0)
    BONES, ey = make_bones()
    arm = build_armature(name + "_rig", BONES)
    seed = sum(map(ord, name))
    body_parts, rigid_parts = [], []

    skin_mat = clay_material(f"{name}_skin", spec["skin"])
    for i, (rname, R) in enumerate(spec["regions"].items()):
        mat = skin_mat if R.get("mat") == "skin" else clay_material(f"{name}_{rname}", R["color"], R.get("rough", 0.72), R.get("kind", "clay"))
        ob = sculpt_region(f"{name}_{rname}", R["lumps"], mat, voxel=0.0075, res=0.01, seed=seed + i * 13,
                           thumbs=R.get("thumbs", 0), target_faces=2600, lumpiness=R.get("lumpiness", 1.0))
        skin_by_fields(ob, R["lumps"], arm, fixed_bone=R.get("fixed"))
        (rigid_parts if R.get("fixed") else body_parts).append(ob)

    head = sculpt_region(f"{name}_head", head_lumps(spec["jaw"]), skin_mat, voxel=0.006,
                         res=0.007, seed=seed + 101, target_faces=3500, thumbs=4)
    skin_by_fields(head, [], arm, fixed_bone="head")

    # --- simple face: small eyes (pupil on eye bone), lids (blink), optional brows, small mouth with shape keys
    white = clay_material("eye_white", "#f3efe4", 0.32, "gloss")
    black = clay_material("pupil", "#171212", 0.26, "gloss")
    lid_mat = skin_mat if not spec["lid"] else clay_material(f"{name}_mask", spec["lid"])
    face_parts = []
    for s, sfx in ((1, "L"), (-1, "R")):
        c = Vector((EYE_X * s, ey, EYE_Z))
        scl = uv_sphere(f"sclera.{sfx}", c, EYE_R, (1, 0.62, 1.15), segs=18, rings=10, material=white)
        apply_transform(scl)
        skin_by_fields(scl, [], arm, fixed_bone="head")
        pup = uv_sphere(f"pupil.{sfx}", c + Vector((0.0, -EYE_R * 0.5, -0.002)), EYE_R * 0.52, (1, 0.45, 1.15), segs=14, rings=8, material=black)
        apply_transform(pup)
        skin_by_fields(pup, [], arm, fixed_bone=f"eye.{sfx}")
        lid = uv_sphere(f"lid.{sfx}", (0, 0, 0), EYE_R * 1.12, (1, 1, 1), segs=18, rings=10, material=lid_mat,
                        keep=lambda co: co.z > -0.002)
        lid.rotation_euler = Euler((math.radians(-42), 0, 0))
        apply_transform(lid)
        lid.data.transform(Matrix.Diagonal((1.05, 0.72, 1.18, 1)))
        lid.location = c
        apply_transform(lid)
        sol = lid.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = 0.004
        clay_lib._apply_all(lid)
        skin_by_fields(lid, [], arm, fixed_bone=f"lid.{sfx}")
        face_parts += [scl, pup, lid]
        if spec["brow_r"] > 0:
            bc = Vector((EYE_X * s, head_surface_y(EYE_X, EYE_Z + 0.034) - 0.003, EYE_Z + 0.035))
            t = spec["brow_tilt"]
            brow = sculpt_region(f"brow.{sfx}", [cap(tuple(bc + Vector((-0.022 * s, 0.003, -0.01 * t))), tuple(bc + Vector((0.025 * s, 0.009, 0.01 * t))), spec["brow_r"], f"brow.{sfx}")],
                                 clay_material(f"{name}_brow", spec["brow"], 0.8), voxel=0.0035, res=0.0045, seed=seed + 7 + s, lumpiness=0.3)
            skin_by_fields(brow, [], arm, fixed_bone=f"brow.{sfx}")
            face_parts.append(brow)

    mouth = build_mouth(name, head, clay_material(f"{name}_lips", spec["lips"], 0.6))
    skin_by_fields(mouth, [], arm, fixed_bone="jaw")

    allp = body_parts + rigid_parts + [head] + face_parts + [mouth]
    bake_vertex_ao(allp, rays=20, dist=0.11, strength=0.9)

    body = join(body_parts, f"{name}_body")
    rig = join([head] + rigid_parts + face_parts, f"{name}_headparts")
    arm["clay_character"] = name
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (body, rig, mouth))
    print(f"[clay] {name}: body {len(body.data.vertices)}v  head {len(rig.data.vertices)}v  tris~{tris}")
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(BLEND_DIR, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND_DIR, f"{name}.blend"))
    export_glb(os.path.join(OUT, f"{name}.glb"))
    print("[clay] exported", os.path.join(OUT, f"{name}.glb"))


def build_mouth(name, head, mat):
    """Small mouth = thin clay crescent projected onto the face. Shape keys: open, smile, frown, ooh."""
    import bmesh
    bvh = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
    NU, NV = 14, 4
    z0, w0 = 1.02, 0.034

    def shape(w, curve, thin, open_, roundness=0.0):
        pts = []
        for j in range(NV + 1):
            v = j / NV * 2 - 1
            for i in range(NU + 1):
                u = i / NU * 2 - 1
                x = w * u * (1 - roundness * 0.5 * (1 - abs(v)))
                zc = z0 + curve * (u * u - 0.35)
                t = thin + open_ * (1 - u * u) ** 0.8
                z = zc + v * t * (1.0 if v < 0 else 0.45)
                loc, nrm, _, _ = bvh.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)), 3.0)
                if loc is None:
                    loc, nrm = Vector((x, -0.15, z)), Vector((0, -1, 0))
                pts.append(loc + nrm * 0.002)
        return pts

    base = shape(w0, -0.003, 0.004, 0.0)
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in base]
    for j in range(NV):
        for i in range(NU):
            a = j * (NU + 1) + i
            bm.faces.new((vs[a], vs[a + 1], vs[a + NU + 2], vs[a + NU + 1]))
    me = bpy.data.meshes.new(f"{name}_mouth")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(f"{name}_mouth", me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    sol = ob.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = 0.0025; sol.offset = 1
    clay_lib._apply_all(ob)
    for p in ob.data.polygons:
        p.use_smooth = True
    n = len(base)
    ob.shape_key_add(name="Basis")
    keys = dict(open=shape(w0 * 0.85, 0.002, 0.006, 0.028), smile=shape(w0 * 1.2, 0.016, 0.006, 0.01),
                frown=shape(w0 * 0.95, -0.014, 0.005, 0.004), ooh=shape(w0 * 0.5, 0.0, 0.009, 0.017, 1.0))
    for kname, pts in keys.items():
        sk = ob.shape_key_add(name=kname)
        for i, p in enumerate(pts):
            sk.data[i].co = p
            sk.data[i + n].co = p + Vector((0, 0.0025, 0))
    return ob


build(CHAR)
