"""
THE CLAY CAST: eight hand-pressed clay fighters. One clay, eight different bodies: Titan is the first Titan reborn
(the moustached strongman of commit 11d413e, the player's favourite); nobody else shares his body, eyes or hands.

  blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_cast_clay.py -- <out_dir> <name>
  names: titan, relampago, doble, sonrisa, casco, cacto, yeti, robot  (the game's slot keys; see src/game/assets.js for who is who)

What the first Titan got wrong, and how this file avoids it:
  * his arms were one skin with the torso, so a raised arm pulled a wing of clay with it. Here every limb is its
    own piece with a ball at the joint (the Ballistica way), so it turns inside the shoulder.
  * his fists were plain balls. Here a fist has four curled fingers, knuckles and a thumb.
  * his body had no detail. Here there are pecs, a navel, belts, boots with soles and laces, tape, ears.
Shapes come from toy_kit (lathes, tubes, ellipsoids), are fused by a voxel remesh, softened, then finished by
clay_lib.clay_finish (pressure lumps, thumb marks). Blender Z-up, faces -Y, the character's left is +X.
"""
import bpy, sys, os, math
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import clay_lib
from clay_lib import reset_scene, clay_material, clay_finish, bake_vertex_ao, build_armature, join, uv_sphere, apply_transform, export_glb
from toy_kit import lathe, vlathe, rbox, ellipsoid, tube, paint, smooth

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, WHO = argv[0], argv[1]
SIDES = (("L", 1), ("R", -1))
V = Vector


def lerp(a, b, t):
    return V(a) + (V(b) - V(a)) * t


# ------------------------------------------------------------------------------------------------ sculpting
class Cast:
    """one character: palette, landmarks and the finished pieces with the bones that carry them"""

    def __init__(self, who, colors, marks):
        self.who, self.c, self.m, self.parts, self.seed = who, colors, marks, [], 11

    def mat(self, part, kind="clay", rough=0.78):
        return clay_material(f"{self.who}_{part}", self.c[part], rough, kind)

    def p(self, name, s):
        """landmark on side s (+1 left, -1 right)"""
        q = self.m[name]
        return V((q[0] * s, q[1], q[2]))

    def clay(self, name, part, prims, bone, voxel=0.008, soft=4, lump=1.6, thumbs=6, faces=4000, kind="clay", rough=0.78):
        """fuse raw shapes into one lump of clay. bone: a bone name (rigid) or a weight function p -> {bone: w}"""
        self.seed += 7
        ob = join(prims, f"{self.who}_{name}") if len(prims) > 1 else prims[0]
        ob.name = f"{self.who}_{name}"
        ob.data.materials.clear()
        ob.data.materials.append(self.mat(part, kind, rough))
        r = ob.modifiers.new("fuse", 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
        if soft:
            s = ob.modifiers.new("soft", 'SMOOTH'); s.factor = 0.5; s.iterations = soft
        clay_lib._apply_all(ob)
        clay_finish(ob, voxel=voxel, lumpiness=lump, target_faces=int(faces * 0.45), seed=self.seed)
        if thumbs:
            clay_lib.add_thumb_presses(ob, thumbs, self.seed)
        return self.add(ob, bone)

    def add(self, ob, bone):
        self.parts.append((ob, bone))
        return ob


class Surf:
    """a finished piece as something to stick clay on"""

    def __init__(self, ob):
        self.t = BVHTree.FromPolygons([v.co.copy() for v in ob.data.vertices], [list(p.vertices) for p in ob.data.polygons])

    def cast(self, o, d, off):
        loc, n, _, _ = self.t.ray_cast(V(o), V(d).normalized())
        if loc is None:
            loc, n, _, _ = self.t.find_nearest(V(o) + V(d))
        if n.dot(V(d)) > 0:
            n = -n
        return loc + n * off

    def front(self, x, z, off=0.0):
        return self.cast((x, -2, z), (0, 1, 0), off)

    def back(self, x, z, off=0.0):
        return self.cast((x, 2, z), (0, -1, 0), off)

    def polar(self, a, z, off=0.0, c=(0, 0)):
        """angle a: 0 = front, +90 deg = the character's left"""
        d = V((math.sin(a), -math.cos(a), 0))
        return self.cast(V((c[0], c[1], z)) + d * 2, -d, off)

    def ring(self, z, off=0.0, n=40, c=(0, 0), tilt=0.0):
        return [self.polar(2 * math.pi * i / n, z + tilt * math.cos(2 * math.pi * i / n), off, c) for i in range(n)]


def patch(name, S, x0, x1, top, bot, off=0.004, thick=0.006, nu=40, nv=10):
    """a flat piece of clay pressed on the front of a surface, between two curves"""
    verts = [S.front(x0 + (x1 - x0) * i / nu, bot(x0 + (x1 - x0) * i / nu) + (top(x0 + (x1 - x0) * i / nu) - bot(x0 + (x1 - x0) * i / nu)) * j / nv, off) for i in range(nu + 1) for j in range(nv + 1)]
    W = nv + 1
    faces = [(i * W + j, (i + 1) * W + j, (i + 1) * W + j + 1, i * W + j + 1) for i in range(nu) for j in range(nv)]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new("sol", 'SOLIDIFY'); m.thickness = thick; m.offset = 1
    clay_lib._apply_all(ob)
    for f in ob.data.polygons:
        f.use_smooth = True
    return ob


# ------------------------------------------------------------------------------------------------ weights
def limb_w(a, b, joint, up_dir, width):
    """two bones blended across the joint plane"""
    j, d = V(joint), V(up_dir).normalized()

    def w(p):
        t = smooth(-width, width, (p - j).dot(d))
        return {a: 1 - t, b: t}
    return w


def torso_w(C):
    z1, z2 = C.zspine, C.zchest

    def w(p):
        a, b = smooth(z1 - 0.07, z1 + 0.07, p.z), smooth(z2 - 0.07, z2 + 0.07, p.z)
        return {"hips": 1 - a, "spine": a * (1 - b), "chest": a * b}
    return w


# ------------------------------------------------------------------------------------------------ body parts
def torso(C, rows, extra=(), part="skin", **kw):
    m = C.m
    hz, nz = m["hip"][2], m["neck"]
    C.zspine, C.zchest = hz + (nz - hz) * 0.33, hz + (nz - hz) * 0.66
    ob = C.clay("torso", part, [vlathe("t", rows, None, segs=28)] + list(extra), torso_w(C), **{**dict(voxel=0.009, soft=8, thumbs=14, faces=8000), **kw})
    C.body = Surf(ob)
    return ob


def arms(C, r, part="skin", cuff="tape", cuff_t=0.52, fist_part="skin", fist_r=0.12, sleeve=None):
    """r: radii of shoulder, biceps, elbow, forearm, wrist"""
    r = (r[0], r[1], max(r[2], 0.9 * min(r[1], r[3])), r[3], r[4])      # a thin elbow makes the arm a string of beads
    for S, s in SIDES:
        sh, el, wr, ha = (C.p(k, s) for k in ("sh", "el", "wr", "ha"))
        L1, L2 = (el - sh).length, (wr - el).length
        w = limb_w(f"upperarm.{S}", f"forearm.{S}", el, wr - sh, r[2] * 0.55)
        prims = [ellipsoid("b", sh, (r[0],) * 3, None),
                 lathe("u", [(0, r[0] * 0.92), (0.3, r[1] * 1.0), (0.55, r[1] * 1.04), (0.85, r[2] * 1.1), (1, r[2] * 1.06)], None, sh, el, segs=16),
                 ellipsoid("e", el, (r[2] * 1.02,) * 3, None),
                 lathe("f", [(0, r[2] * 1.04), (0.35, r[3]), (0.6, r[3] * 0.97), (0.85, r[4] * 1.08), (1.05, r[4])], None, el, wr, segs=16)]
        C.clay(f"arm{S}", part, prims, w, soft=12, thumbs=6, faces=4200)
        if sleeve:
            sp, t, k = sleeve
            C.clay(f"sleeve{S}", sp, [ellipsoid("b", sh, (r[0] * k,) * 3, None), lathe("u", [(0, r[0] * k), (t * 0.6, r[1] * k), (t, r[1] * k * 1.05)], None, sh, el, segs=16)], f"upperarm.{S}", thumbs=2, faces=2200)
        if cuff:                    # wrapped tape: overlapping turns, so it reads as a bandage
            n = 4
            pr = [lathe("c", [(0, r[3] * 1.1), (0.5, (r[3] + r[4]) * 0.56), (1, r[4] * 1.13)], None, lerp(el, wr, cuff_t + 0.03), lerp(el, wr, 1.04), segs=20)]
            for i in range(n):
                t = cuff_t + (1.06 - cuff_t) * (i + 0.5) / n
                rr = r[3] + (r[4] - r[3]) * max(0, (t - 0.5) / 0.55)
                h = (1.06 - cuff_t) / n * 0.8
                pr.append(lathe("c", [(0, rr * 0.9), (0.12, rr * 1.12), (0.88, rr * 1.09), (1, rr * 0.9)], None, lerp(el, wr, t - h), lerp(el, wr, t + h) + V((0, 0.006 * (-1) ** i, 0)), segs=20))
            C.clay(f"tape{S}", cuff, pr, f"forearm.{S}", voxel=0.006, soft=1, lump=0.5, thumbs=0, faces=2600)
        if fist_r:
            fist(C, S, s, fist_r, fist_part)


def fist(C, S, s, r, part):
    """a closed fist: the knuckles lead (they are what lands), fingers curl to the palm, thumb across them"""
    wr, ha = C.p("wr", s), C.p("ha", s)
    d = (ha - wr).normalized()
    f = V((0, -1, 0)); f = (f - d * f.dot(d)).normalized()      # front, where the thumb is
    n = d.cross(f).normalized()                                  # toward the body: the palm
    if n.x * s > 0:
        n = -n
    q = lambda a, b, c: ha + (f * a + n * b + d * c) * r
    M = Matrix((f, n, d)).transposed().to_4x4()
    palm = ellipsoid("p", (0, 0, 0), (r * 0.98, r * 0.82, r * 0.92), None)
    palm.data.transform(Matrix.Translation(ha) @ M)
    pr = [palm, ellipsoid("f", q(0.12, 0.42, 0.3), (r * 0.66,) * 3, None), ellipsoid("f", q(-0.42, 0.3, 0.3), (r * 0.6,) * 3, None)]
    for i in range(4):
        a = 0.69 - 0.46 * i
        k = (0.95, 1.04, 1.0, 0.86)[i]
        pr.append(tube("g", [q(a, -0.62, 0.3), q(a, -0.46, 0.74 * k), q(a, 0.1, 0.94 * k), q(a, 0.62, 0.68 * k), q(a, 0.7, 0.2), q(a, 0.5, -0.05)], [r * x for x in (0.2, 0.27, 0.27, 0.27, 0.27, 0.2)], None, segs=12))
    pr.append(tube("t", [q(0.45, 0.2, -0.6), q(0.8, 0.52, -0.12), q(0.78, 0.86, 0.3), q(0.28, 1.0, 0.5)], [r * x for x in (0.3, 0.33, 0.3, 0.25)], None, segs=12))
    C.clay(f"fist{S}", part, pr, f"hand.{S}", voxel=0.0058, soft=2, lump=0.7, thumbs=1, faces=4200)


def legs(C, r, part="skin", thumbs=3):
    """r: thigh, knee, calf"""
    for S, s in SIDES:
        hp, kn, an = (C.p(k, s) for k in ("hip", "kn", "an"))
        C.clay(f"leg{S}", part, [ellipsoid("b", hp, (r[0],) * 3, None), lathe("t", [(0, r[0]), (0.5, r[0] * 0.95), (1, r[1])], None, hp, kn, segs=16), ellipsoid("k", kn, (r[1] * 1.02,) * 3, None),
                                  lathe("s", [(0, r[1]), (0.45, r[2]), (1, r[2] * 0.8)], None, kn, an, segs=16)], limb_w(f"thigh.{S}", f"shin.{S}", kn, an - hp, r[1] * 0.6), thumbs=thumbs, faces=2600)


def boots(C, r, length, part="boot", sole="sole", lace=None, top=0.35, cuff=None):
    """boots: a shaft on the shin, a rounded toe cap, a separate sole, laces"""
    for S, s in SIDES:
        kn, an = C.p("kn", s), C.p("an", s)
        out = 0.12 * s                                          # toes turned out a little
        t0 = lerp(kn, an, top)
        C.clay(f"shaft{S}", part, [lathe("s", [(0, r * 0.96), (0.08, r * 1.06), (0.5, r * 0.98), (1, r)], None, t0, an + V((0, 0, -0.03)), segs=18)], f"shin.{S}", soft=2, thumbs=2, faces=1600)
        if cuff:
            C.clay(f"bcuff{S}", cuff, [lathe("s", [(0, r * 0.9), (0.2, r * 1.2), (0.8, r * 1.2), (1, r * 0.9)], None, t0 + V((0, 0, 0.018)), t0 + V((0, 0, -0.03)), segs=18)], f"shin.{S}", soft=2, voxel=0.006, thumbs=0, faces=1200)
        toe = an + V((out * length, -length * 0.62, 0))
        zt = 0.022
        C.clay(f"boot{S}", part, [ellipsoid("h", (an.x, an.y + r * 0.15, zt + r * 0.62), (r * 1.02, r * 1.05, r * 0.85), None),
                                  ellipsoid("m", (lerp(an, toe, 0.5).x, lerp(an, toe, 0.5).y, zt + r * 0.55), (r * 0.98, length * 0.45, r * 0.62), None),
                                  ellipsoid("t", (toe.x, toe.y, zt + r * 0.5), (r * 1.08, r * 1.0, r * 0.62), None)], f"foot.{S}", soft=5, thumbs=3, faces=2400)
        base = [(an.x, an.y + r * 0.2), (toe.x, toe.y)]
        so = tube("o", [(base[0][0], base[0][1], zt), tuple(lerp((*base[0], zt), (*base[1], zt), 0.5)), (base[1][0], base[1][1], zt)], [r * 1.0, r * 0.98, r * 1.06], None, segs=20, flat=0.26)
        e1 = ellipsoid("e", (base[0][0], base[0][1], zt), (r * 1.03, r * 1.04, 0.026), None)
        e2 = ellipsoid("e", (base[1][0], base[1][1], zt), (r * 1.1, r * 1.08, 0.026), None)
        C.clay(f"sole{S}", sole, [so, e1, e2], f"foot.{S}", voxel=0.006, soft=2, lump=0.3, thumbs=0, faces=1300)
        if lace:
            pr = []
            for i in range(3):
                c = lerp(t0, an, 0.25 + 0.27 * i) + V((0, -r * 1.01, 0))
                for k in (1, -1):
                    pr.append(tube("l", [c + V((-0.42 * r, 0.1 * r, 0.013 * k)), c + V((0, -0.02 * r, 0)), c + V((0.42 * r, 0.1 * r, -0.013 * k))], 0.008, None, segs=8))
            C.clay(f"lace{S}", lace, pr, f"shin.{S}", voxel=0.004, soft=0, lump=0.2, thumbs=0, faces=900)


def trunks(C, rows, leg_r, leg_t, part="trunks"):
    """briefs or shorts: a shell on the hips and a sleeve on each thigh, so the legs swing freely"""
    C.clay("trunks", part, [vlathe("t", rows, None, segs=28)], "hips", thumbs=8, soft=3, faces=3600)
    for S, s in SIDES:
        hp, kn = C.p("hip", s), C.p("kn", s)
        C.clay(f"trunk{S}", part, [ellipsoid("b", hp, (leg_r,) * 3, None), lathe("t", [(0, leg_r), (leg_t * 0.7, leg_r * 1.0), (leg_t, leg_r * 1.03)], None, hp, kn, segs=18)], f"thigh.{S}", thumbs=2, soft=3, faces=1600)


def belt(C, z, h, part="belt", plate="gold", pw=0.1, ph=0.07, stone=None, bone="hips", off=0.004):
    S = C.body if not hasattr(C, "over") else C.over
    C.clay("belt", part, [tube("b", S.ring(z, off, 44), h * 0.42, None, segs=12, closed=True), tube("b", S.ring(z + h * 0.45, off, 44), h * 0.4, None, segs=12, closed=True), tube("b", S.ring(z - h * 0.45, off, 44), h * 0.4, None, segs=12, closed=True)],
           bone, voxel=0.0065, soft=3, lump=0.5, thumbs=0, faces=2600)
    if plate:                       # the champion's plate: an oval with a raised rim and a boss
        c = V((0, min(S.front(0, z + k * ph, 0).y for k in (-0.9, 0, 0.9)) - 0.012, z))
        rim = [c + V((math.cos(a) * pw, 0.055 * (math.cos(a) ** 2) * pw / 0.1, math.sin(a) * ph)) for a in [2 * math.pi * i / 28 for i in range(28)]]
        pr = [ellipsoid("p", c + V((0, 0.012, 0)), (pw * 1.02, 0.03, ph * 1.02), None), tube("r", [q + V((0, -0.006, 0)) for q in rim], 0.012, None, segs=10, closed=True)]
        C.clay("plate", plate, pr, bone, voxel=0.005, soft=1, lump=0.3, thumbs=0, faces=2200, kind="gloss", rough=0.35)
        if stone:
            C.clay("stone", stone, star(c + V((0, -0.02, 0)), min(pw, ph) * 0.72, 0.014), bone, voxel=0.004, soft=1, lump=0.1, thumbs=0, faces=900, kind="gloss", rough=0.3)


def star(c, r, d, rot=0.0):
    """a five-pointed star facing -Y, as raw shapes"""
    pr = [ellipsoid("s", c, (r * 0.45, d, r * 0.45), None)]
    for i in range(5):
        a = math.pi / 2 + rot + i * 2 * math.pi / 5
        pr.append(tube("a", [c, c + V((math.cos(a) * r * 0.55, 0, math.sin(a) * r * 0.55)), c + V((math.cos(a) * r, 0, math.sin(a) * r))], [r * 0.36, r * 0.25, r * 0.08], None, segs=10, flat=min(1.0, d / (r * 0.36)), up=(0, -1, 0)))
    return pr


# ------------------------------------------------------------------------------------------------ faces
def head(C, c, s, extra=(), part="skin", soft=6):
    ob = C.clay("head", part, [ellipsoid("h", c, s, None, 40, 28)] + list(extra), "head", voxel=0.0075, soft=soft, lump=0.9, thumbs=4, faces=6500)
    C.hc, C.hs, C.face = V(c), V(s), Surf(ob)
    return ob


def eyes(C, x, z, r, iris="#5a3a22", lid="skin", tilt=12, cover=0.34, look=(0.0, 0.0), out=0.42, lash=False):
    """round glossy eyeballs with an iris, a pupil and a glint, and a heavy clay lid (tilt > 0 = angry)"""
    white = clay_material("eye_white", "#f4f0e4", 0.26, "gloss")
    black = clay_material("pupil", "#120e10", 0.2, "gloss")
    ir = clay_material(f"{C.who}_iris", iris, 0.25, "gloss")
    C.eye = {}
    for S, s in SIDES:
        p = C.face.front(x * s, z) + V((0, r * out, 0))
        C.eye[S] = p
        w = uv_sphere("w", p, r, (1, 0.95, 1.1), 28, 18, white); apply_transform(w); C.add(w, "head")
        d = V((look[0] - 0.1 * s, -1, look[1])).normalized()
        q = V((0, -1, 0)).rotation_difference(d).to_euler()
        for mt, k, fl, dep in ((ir, 0.6, 0.26, 0.82), (black, 0.4, 0.2, 0.965)):
            o = uv_sphere("i", p + V((d.x * r, d.y * r * 0.95, d.z * r)) * dep, r * k, (1, fl, 1.08), 20, 10, mt); o.rotation_euler = q; apply_transform(o); C.add(o, f"eye.{S}")
        g = uv_sphere("g", p + d * r * 1.05 + V((-r * 0.17, -0.002, r * 0.22)), r * 0.13, (1, 0.5, 1), 10, 6, white); apply_transform(g); C.add(g, f"eye.{S}")
        L = uv_sphere("l", (0, 0, 0), r * 1.09, (1, 1, 1.08), 32, 20, None, keep=lambda co: co.z > r * (1 - 2 * cover))
        sol = L.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = r * 0.2; sol.offset = 1
        clay_lib._apply_all(L)
        L.data.transform(Matrix.Translation(p) @ Euler((math.radians(-14), math.radians(-tilt * s), 0)).to_matrix().to_4x4())
        pr = [L]
        if lash:
            for a in (0.15, 0.55, 0.95):
                pass
        C.clay(f"lid{S}", lid, pr, f"lid.{S}", voxel=0.0045, soft=1, lump=0.3, thumbs=0, faces=1200)


def brows(C, part, inner, outer, r, mid=0.0, off=0.012, strands=1, taper=0.55):
    """a brow per side from (x, z) inner to outer, `mid` arches it"""
    for S, s in SIDES:
        pr = []
        for k in range(strands):
            pts = []
            for i in range(6):
                t = i / 5
                x, z = inner[0] + (outer[0] - inner[0]) * t, inner[1] + (outer[1] - inner[1]) * t + mid * 4 * t * (1 - t)
                pts.append(C.face.front(x * s, z + (k - (strands - 1) / 2) * r * 0.95 * (1 - 0.35 * t), off))
            pr.append(tube("b", pts, [r * (1 - taper * (i / 5) ** 2) for i in range(6)], None, segs=10))
        C.clay(f"brow{S}", part, pr, f"brow.{S}", voxel=0.0045, soft=1, lump=0.4, thumbs=0, faces=1300)
        C.brow = getattr(C, "brow", {}); C.brow[S] = C.face.front((inner[0] + outer[0]) / 2 * s, (inner[1] + outer[1]) / 2)


def nose(C, z, r, part="skin", wide=1.15, drop=0.25):
    p = C.face.front(0, z, r * 0.45)
    pr = [ellipsoid("n", p, (r * wide, r, r * 0.95), None)] + [ellipsoid("n", p + V((s * r * 0.85, r * 0.45, -r * drop)), (r * 0.52, r * 0.6, r * 0.5), None) for s in (1, -1)]
    return C.clay("nose", part, pr, "head", voxel=0.005, soft=3, lump=0.5, thumbs=1, faces=1500)


def ears(C, z, r, part="skin", y=0.0):
    for s in (1, -1):
        x = C.face.cast((2 * s, C.hc.y + y, z), (-s, 0, 0), 0.0)
        rim = [x + V((s * 0.012, math.cos(a) * r * 0.62 + 0.004, math.sin(a) * r)) for a in [2 * math.pi * i / 14 for i in range(14)]]
        C.clay(f"ear{s}", part, [tube("r", rim, r * 0.27, None, segs=10, closed=True), ellipsoid("e", x, (r * 0.24, r * 0.6, r * 0.9), None)], "head", voxel=0.005, soft=2, lump=0.4, thumbs=0, faces=1000)


def mouth_w(C, x, z, hw):
    C.mouth = (C.face.front(x, z), hw)

    def w(p):
        t = min(1.0, abs(p.x - x) / hw); t = smooth(0.3, 1.0, t)
        return {"mouth": 1 - t, ("mouth.L" if p.x > x else "mouth.R"): t}
    return w


def grin(C, z, hw, h, curve, teeth=True, lip=None, dark="mouth", skew=0.0):
    """an open grin: a dark gap, a row of teeth, optional lips. curve > 0 smiles; skew lifts one corner (a smirk)"""
    w = mouth_w(C, 0, z, hw)
    top = lambda x: z + h * 0.42 * max(0.0, 1 - (x / hw) ** 2) ** 0.5 + curve * (x / hw) ** 2 + skew * x / hw
    bot = lambda x: z - h * 0.58 * max(0.0, 1 - (x / hw) ** 2) ** 0.5 + curve * (x / hw) ** 2 + skew * x / hw
    C.clay("gap", dark, [patch("m", C.face, -hw, hw, top, bot, 0.001, 0.007)], w, voxel=0.004, soft=1, lump=0.1, thumbs=0, faces=1500)
    if teeth:
        k = 0.86
        tb = lambda x: max(bot(x) + 0.004, top(x) - h * 0.46)
        ob = C.clay("teeth", "teeth", [patch("t", C.face, -hw * k, hw * k, lambda x: top(x) - 0.004, tb, 0.006, 0.007)], w, voxel=0.0035, soft=1, lump=0.1, thumbs=0, faces=1500, kind="gloss", rough=0.35)
        n = 6
        paint(ob, lambda p, _: (0.45, 0.4, 0.36) if any(abs(p.x - hw * k * (2 * i / n - 1)) < 0.0022 for i in range(1, n)) else None)
    if lip:
        N = 24
        up = [C.face.front(-hw + 2 * hw * i / N, top(-hw + 2 * hw * i / N) + 0.002, 0.006) for i in range(N + 1)]
        lo = [C.face.front(-hw + 2 * hw * i / N, bot(-hw + 2 * hw * i / N) - 0.002, 0.006) for i in range(N + 1)]
        rr = lambda q: [q * (0.45 + 0.55 * math.sin(math.pi * i / N)) for i in range(N + 1)]
        C.clay("lips", lip, [tube("u", up, rr(0.012), None, segs=10), tube("l", lo, rr(0.015), None, segs=10)], w, voxel=0.004, soft=1, lump=0.2, thumbs=0, faces=1600)


def blush(ob, C, spots):
    """warm the clay round points on the face: (x, z, radius, rgb)"""
    pts = [(C.face.front(x, z), r, c) for x, z, r, c in spots]

    def f(p, n):
        m = [1.0, 1.0, 1.0]
        for q, r, c in pts:
            t = 1 - smooth(0.2, 1.0, (p - q).length / r)
            m = [m[i] * (1 + (c[i] - 1) * t) for i in range(3)]
        return m
    paint(ob, f)


def pecs(C, x, y, z, s):
    return [ellipsoid("p", (x * k, y, z), s, None, rot=(0.15, 0, 0.22 * k)) for k in (1, -1)]


def bead(C, x, z, r, tall=1.45, lid="skin", color="#15100f", out=0.55):
    """cartoon eyes: solid glossy black ovals with a glint; the lid hides in the head until a blink"""
    black, shine = clay_material(f"{C.who}_bead", color, 0.16, "gloss"), clay_material("eye_white", "#f4f0e4", 0.26, "gloss")
    C.eye = {}
    for S, s in SIDES:
        p = C.face.front(x * s, z) + V((0, r * out, 0))
        C.eye[S] = p
        o = uv_sphere("e", p, r, (1, 0.95, tall), 26, 18, black); apply_transform(o); C.add(o, "head")
        for dx, dz, k in ((-0.3, 0.55, 0.24), (0.28, -0.4, 0.12)):
            y = -math.sqrt(max(0.05, 1 - dx * dx - dz * dz)) * r * 0.97
            g = uv_sphere("g", p + V((dx * r, y, dz * r * tall)), r * k, (1, 0.5, 1.2), 10, 8, shine); apply_transform(g); C.add(g, f"eye.{S}")
        if lid:
            L = uv_sphere("l", (0, 0, 0), r * 1.1, (1, 1, tall), 28, 18, None, keep=lambda co: co.z > r * tall * 0.15)
            m = L.modifiers.new("sol", 'SOLIDIFY'); m.thickness = r * 0.16; m.offset = 1
            clay_lib._apply_all(L)
            L.data.transform(Matrix.Translation(p) @ Euler((math.radians(-62), 0, 0)).to_matrix().to_4x4())
            C.clay(f"lid{S}", lid, [L], f"lid.{S}", voxel=0.0045, soft=1, lump=0.2, thumbs=0, faces=900)


def mitt(C, S, s, r, part, cuff=None):
    """a boxing glove"""
    wr, ha = C.p("wr", s), C.p("ha", s)
    d = (ha - wr).normalized()
    C.clay(f"fist{S}", part, [ellipsoid("m", ha + d * r * 0.1, (r * 0.95, r * 1.12, r * 1.08), None), ellipsoid("p", ha - d * r * 0.55, (r * 0.72, r * 0.8, r * 0.6), None),
                              tube("t", [ha + V((-0.25 * r * s, -0.75 * r, 0.5 * r)), ha + V((-0.45 * r * s, -1.12 * r, 0.05 * r)), ha + V((-0.55 * r * s, -0.95 * r, -0.45 * r))], [r * 0.34, r * 0.4, r * 0.32], None, segs=12)],
           f"hand.{S}", voxel=0.0065, soft=3, lump=0.9, thumbs=2, faces=2600)
    if cuff:
        C.clay(f"mcuff{S}", cuff, [lathe("c", [(0, r * 0.62), (0.15, r * 0.82), (0.85, r * 0.82), (1, r * 0.62)], None, ha - d * r * 1.45, ha - d * r * 0.8, segs=20)], f"hand.{S}", voxel=0.006, soft=1, lump=0.4, thumbs=0, faces=1000)


def tufts(place, n, L, r, phase=0.0, out=0.05, jitter=0.012):
    """a ring of fur locks: place(i / n) -> (point, outward direction)"""
    pr = []
    for i in range(n):
        q, o = place((i + phase) / n)
        q, l = q + V((0, 0, 0.012 * math.sin(i * 4.7 + n))), L * (1 + 0.22 * math.sin(i * 3.3 + n))
        pr.append(tube("f", [q - o * 0.02 + V((0, 0, 0.3 * l)), q + o * out * 0.7 + V((0, 0, -0.1 * l)), q + o * out + V((jitter * math.sin(i * 7.3), jitter * math.cos(i * 5.1), -l))], [r, r * 0.94, r * 0.2], None, segs=9))
    return pr


HEAD_BONES = ("head", "eye", "lid", "brow", "mouth")


def reshape(C, pivot, k, shift=(0, 0, 0), only_head=None, since=0):
    """scale the finished pieces (all, only the head's, or only the body's) about a pivot, with their landmarks"""
    pv, sh, k = V(pivot), V(shift), V(k if hasattr(k, "__len__") else (k,) * 3)
    f = lambda q: V((pv.x + (q[0] - pv.x) * k.x, pv.y + (q[1] - pv.y) * k.y, pv.z + (q[2] - pv.z) * k.z)) + sh
    inv = lambda q: V((pv.x + (q[0] - sh.x - pv.x) / k.x, pv.y + (q[1] - sh.y - pv.y) / k.y, pv.z + (q[2] - sh.z - pv.z) / k.z))
    heads = lambda b: (b if isinstance(b, str) else next(iter(b(V((0, -0.2, C.m["neck"] + 0.1)))))).split(".")[0] in HEAD_BONES
    for i, (o, b) in enumerate(C.parts):
        if i < since or (only_head is not None and heads(b) != only_head):
            continue
        for v in o.data.vertices:
            v.co = f(v.co)
        o.data.update()
        if not isinstance(b, str):
            C.parts[i] = (o, lambda p, b=b: b(inv(p)))
    if only_head is not False:
        C.eye = {S: f(q) for S, q in C.eye.items()}; C.brow = {S: f(q) for S, q in C.brow.items()}
        C.mouth = (f(C.mouth[0]), C.mouth[1] * k.x)
        C.m["top"] = f((0, 0, C.m["top"])).z
    if only_head is not True:
        for n in ("sh", "el", "wr", "ha", "hip", "kn", "an", "toe"):
            C.m[n] = tuple(f(C.m[n]))
        C.m["neck"], C.zspine, C.zchest = (f((0, 0, z)).z for z in (C.m["neck"], C.zspine, C.zchest))


# ------------------------------------------------------------------------------------------------ the cast
def titan():
    """TITAN, reborn: the moustached strongman. A boulder of shoulders with his head sunk forward into it."""
    C = Cast("titan", dict(skin="#b86f49", trunks="#4f6f3a", belt="#4a2c20", gold="#d9a63a", stone="#b8362c", band="#c23a30", tape="#ece2cd", boot="#5a3826", sole="#2b2220", hair="#2c1c17", mouth="#3a1414", teeth="#f2ead6", lace="#ece2cd"),
             dict(sh=(0.365, 0.02, 0.735), el=(0.5, 0.03, 0.565), wr=(0.545, -0.03, 0.395), ha=(0.555, -0.06, 0.27), hip=(0.15, 0.0, 0.27), kn=(0.16, -0.012, 0.175), an=(0.165, 0.0, 0.085), toe=(0.18, -0.17, 0.04), neck=0.83, top=1.21))
    torso(C, [(0.2, 0.2, 0.17), (0.28, 0.285, 0.235), (0.38, 0.318, 0.27, -0.015), (0.5, 0.325, 0.275, -0.015), (0.62, 0.352, 0.268), (0.72, 0.368, 0.25), (0.81, 0.32, 0.215, 0.015), (0.885, 0.21, 0.165, 0.02), (0.93, 0.1, 0.09, 0.02)],
          pecs(C, 0.145, -0.175, 0.66, (0.165, 0.11, 0.11)) + [ellipsoid("b", (0, -0.12, 0.45), (0.24, 0.185, 0.155), None)])
    # navel
    paint(C.parts[0][0], lambda p, n: (0.42, 0.34, 0.32) if (p - C.body.front(0, 0.44)).length < 0.017 else None)
    arms(C, (0.158, 0.132, 0.098, 0.13, 0.092), fist_r=0.135)
    legs(C, (0.12, 0.092, 0.09))
    trunks(C, [(0.185, 0.12, 0.12), (0.215, 0.235, 0.2), (0.28, 0.305, 0.255), (0.35, 0.326, 0.28, -0.012), (0.375, 0.322, 0.276, -0.012)], 0.137, 0.62)
    belt(C, 0.375, 0.042, pw=0.105, ph=0.074, stone="stone", off=0.006)
    boots(C, 0.1, 0.16, lace="lace", top=0.05)
    H = head(C, (0, -0.13, 0.985), (0.2, 0.19, 0.205), [ellipsoid("j", (0, -0.17, 0.895), (0.175, 0.15, 0.1), None), ellipsoid("n", (0, 0.0, 0.88), (0.17, 0.15, 0.1), None)])
    ears(C, 0.975, 0.048, y=0.03)
    eyes(C, 0.082, 1.01, 0.062, iris="#6b4426", tilt=16, cover=0.33)
    nose(C, 0.945, 0.052)
    brows(C, "hair", (0.012, 1.078), (0.16, 1.112), 0.026, mid=0.008, off=0.026, strands=2)
    w = mouth_w(C, 0, 0.86, 0.085)
    C.clay("gap", "mouth", [patch("m", C.face, -0.06, 0.06, lambda x: 0.862 + 0.2 * x * x, lambda x: 0.836 + 1.6 * x * x, 0.002, 0.008)], w, voxel=0.004, soft=1, lump=0.1, thumbs=0, faces=800)
    # walrus moustache: five combed strands a side, thick at the middle, tips swept out and up
    pr = []
    for s in (1, -1):
        for k in range(5):
            u = k / 4
            pts = [(0.008, 0.912 - 0.018 * u), (0.055, 0.905 - 0.036 * u), (0.11, 0.872 - 0.036 * u), (0.155, 0.852 - 0.018 * u), (0.192 - 0.012 * u, 0.872 + 0.004 * u)]
            pr.append(tube("m", [C.face.front(x * s, z, o) for (x, z), o in zip(pts, (0.034, 0.04, 0.034, 0.026, 0.024))], [0.02, 0.023, 0.02, 0.014, 0.006], None, segs=10))
    C.clay("moustache", "hair", pr, lambda p: (lambda t: {"head": 1 - t, ("mouth.L" if p.x > 0 else "mouth.R"): t})(0.75 * smooth(0.04, 0.17, abs(p.x))), voxel=0.0045, soft=1, lump=0.35, thumbs=0, faces=4200)
    # headband with a knot and two tails
    ring = [C.face.polar(a, 1.125 + 0.012 * math.cos(a), 0.004, (0, C.hc.y)) for a in [2 * math.pi * i / 36 for i in range(36)]]
    kn = C.face.polar(math.pi, 1.113, 0.02, (0, C.hc.y))
    C.clay("band", "band", [tube("b", ring, 0.027, None, segs=12, closed=True), ellipsoid("k", kn, (0.034, 0.028, 0.03), None)] +
           [tube("t", [kn, kn + V((0.035 * s, 0.05, -0.05)), kn + V((0.055 * s, 0.075, -0.13)), kn + V((0.05 * s, 0.1, -0.2))], [0.018, 0.026, 0.03, 0.02], None, segs=10, flat=0.45, up=(0, 1, 0)) for s in (1, -1)], "head", voxel=0.0055, soft=2, lump=0.5, thumbs=0, faces=2600)
    paint(H, lambda p, n: tuple(1 - (1 - k) * smooth(0.93, 0.87, p.z) * smooth(0.02, -0.12, p.y) for k in (0.72, 0.66, 0.66)))   # stubble
    blush(H, C, [(0, 0.95, 0.09, (1.0, 0.72, 0.66)), (0.12, 0.93, 0.07, (1.0, 0.76, 0.7)), (-0.12, 0.93, 0.07, (1.0, 0.76, 0.7))])
    return C


def relampago():
    """RAYO: the masked flyer. A gigantic round masked head on a pint-sized body, red boxing gloves, ribbons trailing."""
    C = Cast("relampago", dict(skin="#c08255", mask="#2f5fb8", trim="#efbf3f", hole="#f1e9d6", tights="#2f5fb8", bolt="#efbf3f", belt="#efbf3f", gold="#efbf3f", tape="#efe6d2", boot="#efbf3f", sole="#2b2f3a", pad="#efe6d2", mouth="#3a1414", teeth="#f6f0e0", hair="#2f1d16", glove="#d23c2e"),
             dict(sh=(0.235, 0.01, 0.695), el=(0.365, 0.02, 0.53), wr=(0.425, -0.03, 0.355), ha=(0.438, -0.06, 0.25), hip=(0.1, 0.0, 0.345), kn=(0.115, -0.015, 0.22), an=(0.12, 0.0, 0.085), toe=(0.135, -0.16, 0.04), neck=0.755, top=1.17))
    torso(C, [(0.27, 0.1, 0.09), (0.33, 0.155, 0.128), (0.42, 0.15, 0.124), (0.5, 0.168, 0.132), (0.58, 0.208, 0.148), (0.66, 0.228, 0.15), (0.73, 0.175, 0.125, 0.01), (0.79, 0.09, 0.08, 0.01), (0.82, 0.05, 0.05)],
          pecs(C, 0.09, -0.095, 0.615, (0.1, 0.065, 0.068)) + [ellipsoid("a", (0.036 * s, -0.115, z), (0.036, 0.028, 0.026), None) for s in (1, -1) for z in (0.53, 0.482, 0.436)], soft=5)
    arms(C, (0.098, 0.082, 0.064, 0.082, 0.062), fist_r=0.0)
    for S, s in SIDES:
        mitt(C, S, s, 0.135, "glove", "tape")
    legs(C, (0.098, 0.074, 0.078), part="tights")
    C.clay("trunks", "tights", [vlathe("t", [(0.26, 0.08, 0.08), (0.29, 0.14, 0.125), (0.35, 0.166, 0.14), (0.425, 0.162, 0.135)], None, segs=24)], "hips", thumbs=5, soft=3)
    belt(C, 0.42, 0.028, pw=0.062, ph=0.045, off=0.014)
    for S, s in SIDES:              # knee pads and a bolt down each thigh
        kn, hp = C.p("kn", s), C.p("hip", s)
        C.clay(f"pad{S}", "pad", [ellipsoid("k", kn + V((0, -0.055, 0.0)), (0.062, 0.04, 0.056), None)], f"shin.{S}", soft=2, thumbs=1, faces=900)
        q = [(0.0, 0.395), (0.045, 0.335), (0.015, 0.33), (0.05, 0.262)]
        C.clay(f"bolt{S}", "bolt", [tube("b", [V((hp.x + (0.062 + x * 0.6) * s, -0.062 + 0.0, z)) for x, z in q], [0.012, 0.017, 0.017, 0.007], None, segs=10)], f"thigh.{S}", voxel=0.0045, soft=0, lump=0.2, thumbs=0, faces=700)
    boots(C, 0.086, 0.15, top=0.3, cuff="pad")
    H = head(C, (0, -0.01, 0.945), (0.212, 0.2, 0.212), [ellipsoid("j", (0, -0.06, 0.825), (0.14, 0.13, 0.075), None)], part="mask")
    # chin and mouth show under the mask
    chin = C.clay("chin", "skin", [patch("c", C.face, -0.105, 0.105, lambda x: 0.872 - 1.2 * x * x, lambda x: 0.79 + 1.7 * x * x, 0.0, 0.012)], "head", voxel=0.005, soft=2, lump=0.3, thumbs=1, faces=1600)
    edge = [C.face.front(math.cos(a) * 0.112, 0.832 + math.sin(a) * 0.05 , 0.008) for a in [2 * math.pi * i / 32 for i in range(32)]]
    # flame-shaped eye holes with a gold rim
    for s in (1, -1):
        out = [(0.018, 0.94), (0.035, 0.905), (0.085, 0.888), (0.135, 0.91), (0.16, 0.955), (0.182, 1.02), (0.128, 1.005), (0.075, 1.0), (0.032, 0.98)]
        rim = [C.face.front(x * s, z, 0.006) for x, z in out]
        C.clay(f"rim{s}", "trim", [tube("r", rim, 0.0125, None, segs=10, closed=True)], "head", voxel=0.0045, soft=1, lump=0.3, thumbs=0, faces=1500)
        up, lo = out[5:] + out[:1], out[:6]
        def at(q, x):
            q = sorted(q); x = min(max(x, q[0][0]), q[-1][0])
            k = next(i for i in range(len(q) - 1) if q[i + 1][0] >= x)
            return q[k][1] + (q[k + 1][1] - q[k][1]) * (x - q[k][0]) / max(1e-6, q[k + 1][0] - q[k][0])
        C.clay(f"hole{s}", "hole", [patch("h", C.face, *((0.02, 0.18) if s > 0 else (-0.18, -0.02)), lambda x: at(up, abs(x)), lambda x: min(at(lo, abs(x)), at(up, abs(x)) - 0.002), 0.0, 0.007)], "head", voxel=0.0045, soft=1, lump=0.1, thumbs=0, faces=1200)
    C.clay("mrim", "trim", [tube("r", edge, 0.0115, None, segs=10, closed=True)], "head", voxel=0.0045, soft=1, lump=0.3, thumbs=0, faces=1500)
    eyes(C, 0.085, 0.95, 0.056, iris="#2c7a4a", lid="mask", tilt=16, cover=0.3, out=0.4)
    nose(C, 0.893, 0.034, part="mask")
    brows(C, "trim", (0.03, 1.018), (0.165, 1.068), 0.017, mid=0.004, off=0.01)
    C.face = Surf(chin)
    grin(C, 0.84, 0.072, 0.054, 0.012)
    C.clay("goatee", "hair", [tube("g", [C.face.front(x, 0.8, 0.012), C.face.front(x * 0.8, 0.8, 0.03) + V((0, 0, -0.025)), C.face.front(x * 0.3, 0.8, 0.03) + V((0, 0, -0.06))], [0.012, 0.014, 0.005], None, segs=8) for x in (-0.024, -0.008, 0.008, 0.024)], "mouth", voxel=0.004, soft=1, lump=0.2, thumbs=0, faces=900)
    C.face = Surf(H)
    z = [(-0.03, 1.135), (0.038, 1.085), (-0.012, 1.075), (0.028, 1.02)]
    C.clay("bolt", "bolt", [tube("b", [C.face.front(x, y, 0.012) for x, y in z], [0.014, 0.026, 0.026, 0.008], None, segs=10)], "head", voxel=0.005, soft=0, lump=0.3, thumbs=0, faces=1200)
    kn = C.face.back(0, 0.96, 0.02)
    C.clay("ribbon", "trim", [ellipsoid("k", kn, (0.036, 0.03, 0.032), None)] + [tube("r", [kn, kn + V((0.05 * s, 0.05, 0.0)), kn + V((0.09 * s, 0.09, -0.09)), kn + V((0.08 * s, 0.13, -0.2)), kn + V((0.12 * s, 0.17, -0.31))], [0.016, 0.026, 0.032, 0.032, 0.014], None, segs=10, flat=0.42, up=(0, 1, 0)) for s in (1, -1)], "head", voxel=0.0055, soft=2, lump=0.5, thumbs=0, faces=2600)
    reshape(C, (0, 0, 0), (0.86, 0.9, 0.7), only_head=False)            # squash the body...
    reshape(C, (0, 0, 0.76), 1.36, (0, 0, C.m["neck"] - 0.775), only_head=True)    # ...and blow up the head
    return C


def doble():
    """PUNKY: the punk. Tall and stringy, a green mohawk like a buzz saw, a studded vest and a sneer."""
    C = Cast("doble", dict(skin="#d9a27c", hair="#58b947", vest="#2c2b33", stud="#d6d3cb", pants="#a8332f", belt="#d6d3cb", tape="#2c2b33", boot="#2c2b33", sole="#e7e0cf", lace="#58b947", mouth="#3a1414", teeth="#f4ecd8", brow="#3c2a20", ring="#d9b24a", shirt="#ece4d2", patch="#d9b24a", shades="#17161c", frame="#e0457b"),
             dict(sh=(0.215, 0.01, 0.845), el=(0.325, 0.02, 0.68), wr=(0.37, -0.03, 0.515), ha=(0.382, -0.055, 0.405), hip=(0.095, 0.0, 0.45), kn=(0.11, -0.015, 0.28), an=(0.12, 0.0, 0.095), toe=(0.14, -0.19, 0.04), neck=0.925, top=1.27))
    torso(C, [(0.39, 0.09, 0.08), (0.44, 0.135, 0.11), (0.54, 0.138, 0.112), (0.64, 0.16, 0.12), (0.75, 0.192, 0.13), (0.83, 0.196, 0.125), (0.89, 0.13, 0.1, 0.01), (0.94, 0.066, 0.066), (1.0, 0.06, 0.06)], part="shirt", soft=5)
    # neck, bare
    C.clay("neck", "skin", [vlathe("n", [(0.88, 0.085, 0.08), (0.93, 0.068, 0.068), (1.02, 0.066, 0.066)], None, segs=18)], "neck", thumbs=2, faces=1200)
    # open leather vest: a shell round the back, two front flaps, studs along the edges
    def vest(a0, a1, z0, z1, off):
        n, m = 40, 14
        vs = [C.body.polar(a0 + (a1 - a0) * i / n, z0 + (z1 - z0) * j / m, off + 0.012 * (1 - j / m)) for i in range(n + 1) for j in range(m + 1)]
        me = bpy.data.meshes.new("v"); me.from_pydata([tuple(v) for v in vs], [], [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]); me.update()
        ob = bpy.data.objects.new("v", me); bpy.context.scene.collection.objects.link(ob)
        s = ob.modifiers.new("s", 'SOLIDIFY'); s.thickness = 0.026; s.offset = 1
        clay_lib._apply_all(ob)
        return ob
    A = math.radians(32)
    ob = C.clay("vest", "vest", [vest(A, 2 * math.pi - A, 0.55, 0.885, 0.0)], torso_w(C), voxel=0.007, soft=3, lump=0.8, thumbs=8, faces=5000)
    VS = Surf(ob)
    st = [ellipsoid("s", VS.polar(s * math.radians(43), z, 0.004), (0.013,) * 3, None, 10, 8) for s in (1, -1) for z in (0.6, 0.65, 0.7, 0.75, 0.8)]
    C.clay("studs", "stud", st, torso_w(C), voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=1800, kind="gloss", rough=0.3)
    C.clay("badge", "patch", star(VS.polar(math.radians(180), 0.74, 0.0), 0.075, 0.014), "chest", voxel=0.005, soft=1, lump=0.3, thumbs=0, faces=900)
    arms(C, (0.07, 0.05, 0.044, 0.053, 0.043), fist_r=0.094, cuff_t=0.68)
    for S, s in SIDES:              # spiked shoulders
        sh = C.p("sh", s)
        C.clay(f"shoulder{S}", "vest", [ellipsoid("b", sh + V((0.008 * s, 0, 0.018)), (0.095, 0.1, 0.085), None)], f"upperarm.{S}", soft=3, thumbs=2, faces=1500)
        dirs = [V((0.55 * s, -0.55, 0.62)), V((0.75 * s, 0, 0.66)), V((0.55 * s, 0.55, 0.62)), V((0.2 * s, -0.25, 0.95))]
        C.clay(f"spike{S}", "stud", [tube("k", [sh + d.normalized() * 0.085 + V((0.008 * s, 0, 0.018)), sh + d.normalized() * 0.15 + V((0.008 * s, 0, 0.018))], [0.022, 0.004], None, segs=12) for d in dirs], f"upperarm.{S}", voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=1000, kind="gloss", rough=0.3)
    legs(C, (0.074, 0.053, 0.05), part="pants")
    C.clay("trunks", "pants", [vlathe("t", [(0.352, 0.08, 0.08), (0.385, 0.135, 0.118), (0.46, 0.158, 0.132), (0.535, 0.152, 0.126)], None, segs=24)], "hips", thumbs=5, soft=3, faces=2600)
    belt(C, 0.53, 0.026, plate=None, off=0.012)
    for S, s in SIDES:              # ripped knee: a patch of skin
        C.clay(f"rip{S}", "skin", [ellipsoid("k", C.p("kn", s) + V((0, -0.046, 0.0)), (0.036, 0.022, 0.028), None)], f"shin.{S}", voxel=0.005, soft=1, thumbs=0, faces=500)
    boots(C, 0.088, 0.18, lace="lace", top=0.3)
    H = head(C, (0, -0.02, 1.105), (0.158, 0.16, 0.185), [ellipsoid("j", (0, -0.055, 0.995), (0.112, 0.115, 0.085), None), ellipsoid("c", (0, -0.13, 0.955), (0.055, 0.045, 0.04), None)])
    ears(C, 1.09, 0.05, y=0.02)
    # wraparound shades: he never takes them off
    C.eye = {S: C.face.front(0.068 * s, 1.115) + V((0, 0.03, 0)) for S, s in SIDES}
    tp = lambda x: 1.152 + 0.05 * abs(x) - 0.9 * max(0.0, abs(x) - 0.1) ** 1.5
    bt = lambda x: 1.074 + 0.035 * math.exp(-(x / 0.022) ** 2) + 2.2 * max(0.0, abs(x) - 0.085) ** 1.6
    C.clay("shades", "shades", [patch("s", C.face, -0.142, 0.142, tp, bt, 0.012, 0.016)], "head", voxel=0.0045, soft=2, lump=0.1, thumbs=0, faces=3000, kind="gloss", rough=0.12)
    C.clay("frame", "frame", [tube("f", [C.face.front(x, tp(x) + 0.004, 0.022) for x in [-0.142 + 0.284 * i / 24 for i in range(25)]], 0.0095, None, segs=10)] +
           [tube("a", [C.face.front(0.142 * s, 1.15, 0.014), C.face.cast((0.6 * s, -0.06, 1.14), (-s, 0, 0), 0.012), C.face.cast((0.6 * s, 0.0, 1.125), (-s, 0, 0), 0.012)], 0.0085, None, segs=8) for s in (1, -1)], "head", voxel=0.0045, soft=1, lump=0.2, thumbs=0, faces=1800)
    SH = Surf(C.parts[-2][0])
    for S, s in SIDES:              # a slash of light on each lens
        C.clay(f"slash{S}", "stud", [tube("l", [SH.front(0.068 * s - 0.022, 1.108, 0.001), SH.front(0.068 * s + 0.004, 1.142, 0.001)], [0.0055, 0.0055], None, segs=8, flat=0.5, up=(0, -1, 0))], "head", voxel=0.003, soft=0, lump=0.0, thumbs=0, faces=250, kind="gloss", rough=0.2)
    nose(C, 1.05, 0.044, wide=0.9)
    brows(C, "brow", (0.018, 1.182), (0.128, 1.222), 0.016, mid=0.006, off=0.012)
    grin(C, 0.998, 0.062, 0.036, 0.006, skew=0.014)
    np = C.face.front(0, 1.04, 0.045)
    C.clay("nosering", "ring", [tube("r", [np + V((math.cos(a) * 0.016, 0, math.sin(a) * 0.018 - 0.012)) for a in [2 * math.pi * i / 16 for i in range(16)]], 0.0055, None, segs=8, closed=True)], "head", voxel=0.003, soft=0, lump=0.0, thumbs=0, faces=700, kind="gloss", rough=0.3)
    # the mohawk: seven thick tapering blades in a fan, front to back
    pr = []
    for i in range(8):
        th = math.radians(-46 + i * 23)
        d = V((0, math.sin(th), math.cos(th)))
        b = V((0, C.hc.y + math.sin(th) * 0.15, C.hc.z + math.cos(th) * 0.172))
        L = (0.12, 0.17, 0.2, 0.205, 0.19, 0.16, 0.13, 0.1)[i]
        side = V((0, d.z, -d.y))
        pr.append(tube("m", [b - d * 0.03, b + d * L * 0.45 + side * 0.008, b + d * L + side * 0.035], [0.066, 0.056, 0.01], None, segs=14, flat=0.5, up=(1, 0, 0)))
    C.clay("mohawk", "hair", pr, "head", voxel=0.0055, soft=1, lump=0.6, thumbs=2, faces=5000)
    sh = lambda p, n: (0.72, 0.66, 0.66) if p.z > 1.17 and abs(p.x) > 0.03 and p.y > C.hc.y - 0.1 else None    # shaved sides
    paint(H, sh)
    blush(H, C, [(0, 1.058, 0.06, (1.0, 0.72, 0.68)), (0.09, 1.045, 0.05, (1.0, 0.8, 0.76)), (-0.09, 1.045, 0.05, (1.0, 0.8, 0.76))])
    reshape(C, (0, 0, 0), (0.86, 0.9, 1.1), only_head=False)            # stretch him
    reshape(C, (0, 0, 0.94), (0.95, 0.95, 1.0), (0, 0, C.m["neck"] - 0.925), only_head=True)
    return C


def sonrisa():
    """BJORN: the viking. As wide as he is tall: a keg on two stumps, beady eyes under a horned helmet, all beard."""
    C = Cast("sonrisa", dict(skin="#dba07c", hair="#c4562a", helmet="#8d929c", rim="#d9a63a", horn="#efe4c8", fur="#7a5a40", vest="#5a3d2c", trousers="#46566e", belt="#33241c", gold="#d9a63a", tape="#7a4a30", boot="#4a3326", sole="#29201c", mouth="#3a1414", teeth="#f2ead6"),
             dict(sh=(0.305, 0.01, 0.66), el=(0.43, 0.02, 0.49), wr=(0.485, -0.03, 0.33), ha=(0.497, -0.06, 0.215), hip=(0.13, 0.0, 0.27), kn=(0.14, -0.012, 0.175), an=(0.145, 0.0, 0.085), toe=(0.16, -0.16, 0.04), neck=0.745, top=1.16))
    ob = torso(C, [(0.2, 0.16, 0.15), (0.27, 0.25, 0.22), (0.36, 0.3, 0.275, -0.02), (0.46, 0.315, 0.29, -0.025), (0.56, 0.31, 0.265, -0.01), (0.65, 0.3, 0.23), (0.73, 0.23, 0.18, 0.01), (0.79, 0.13, 0.12, 0.01), (0.82, 0.07, 0.07)], part="vest", soft=8)
    # stitched front seam on the leather vest
    C.clay("stitch", "horn", [tube("s", [C.body.front(-0.022, z, 0.003), C.body.front(0, z + 0.006, 0.008), C.body.front(0.022, z + 0.012, 0.003)], 0.006, None, segs=8) for z in (0.42, 0.455, 0.49, 0.525, 0.56)], torso_w(C), voxel=0.004, soft=0, lump=0.1, thumbs=0, faces=900)
    # fur collar: overlapping tufts
    pr = []
    for row, (z, n, L) in enumerate(((0.7, 26, 0.07), (0.735, 22, 0.065))):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * row) / n
            q = C.body.polar(a, z, 0.0)
            o = V((math.sin(a), -math.cos(a), 0))
            pr.append(tube("f", [q - o * 0.02 + V((0, 0, 0.012)), q + o * 0.035 + V((0, 0, -0.01)), q + o * 0.05 + V((0.01 * math.sin(i * 7), 0, -L))], [0.036, 0.034, 0.008], None, segs=10))
    C.clay("fur", "fur", pr, "chest", voxel=0.0068, soft=1, lump=0.6, thumbs=0, faces=7000)
    arms(C, (0.128, 0.108, 0.084, 0.112, 0.082), fist_r=0.125)
    legs(C, (0.115, 0.09, 0.088), part="trousers")
    C.clay("trunks", "trousers", [vlathe("t", [(0.175, 0.1, 0.1), (0.205, 0.2, 0.18), (0.27, 0.268, 0.236), (0.34, 0.302, 0.275, -0.018)], None, segs=26)], "hips", thumbs=6, soft=3, faces=3000)
    belt(C, 0.352, 0.036, pw=0.075, ph=0.06, off=0.008)
    boots(C, 0.098, 0.15, top=0.05, cuff="fur")
    H = head(C, (0, -0.06, 0.91), (0.182, 0.175, 0.18), [ellipsoid("j", (0, -0.09, 0.83), (0.15, 0.14, 0.09), None)])
    ears(C, 0.9, 0.042, y=0.02)
    bead(C, 0.066, 0.935, 0.026, tall=1.25)
    nose(C, 0.89, 0.068, wide=1.25)
    w = mouth_w(C, 0, 0.815, 0.075)
    # beard: thick combed locks from ear to ear, then two braids with gold rings
    pr = []
    for i in range(15):
        u = i / 14 * 2 - 1
        x = 0.155 * math.sin(u * 1.35)
        z = 0.835 - 0.03 * (1 - u * u) + 0.03 * u * u
        q = C.face.front(x, z, 0.006) if abs(u) < 0.9 else C.face.cast((0.5 * u, C.hc.y - 0.06, z), (-u, 0, 0), 0.006)
        L = 0.1 + 0.07 * (1 - u * u)
        o = V((u * 0.35, -0.55, 0))
        pr.append(tube("b", [q + V((0, 0.01, 0.01)), q + o * 0.05 + V((0, 0, -L * 0.4)), q + o * 0.05 + V((-x * 0.18, -0.01, -L))], [0.026, 0.034, 0.014], None, segs=10))
    beard = C.clay("beard", "hair", pr + [ellipsoid("m", (0, -0.2, 0.775), (0.13, 0.07, 0.075), None), ellipsoid("m", (0, -0.215, 0.72), (0.075, 0.045, 0.07), None)], "head", voxel=0.0055, soft=1, lump=0.5, thumbs=0, faces=6500)
    pr, rings = [], []
    for s in (1, -1):
        a = V((0.055 * s, -0.255, 0.735))
        for k in range(5):
            for t in (1, -1):
                pr.append(ellipsoid("k", a + V((0.013 * t + 0.004 * k * s, -0.012 * k * (k < 3) - 0.024 * (k >= 3), -0.04 * k)), (0.026 - 0.0018 * k, 0.025, 0.029), None, 14, 10, rot=(0, 0.6 * t, 0)))
        e = a + V((0.02 * s, -0.026, -0.2))
        rings.append(tube("r", [e + V((math.cos(q) * 0.023, math.sin(q) * 0.023, 0.006)) for q in [2 * math.pi * i / 16 for i in range(16)]], 0.0095, None, segs=8, closed=True))
        pr.append(tube("t", [e + V((0, 0, 0.012)), e + V((0.002 * s, -0.004, -0.045))], [0.022, 0.006], None, segs=10))
    C.clay("braid", "hair", pr, "head", voxel=0.0048, soft=0, lump=0.3, thumbs=0, faces=4500)
    C.clay("bring", "gold", rings, "head", voxel=0.0042, soft=0, lump=0.0, thumbs=0, faces=1200, kind="gloss", rough=0.35)
    pr = []                         # moustache over an open, roaring mouth
    for s in (1, -1):
        for k in range(4):
            u = k / 3
            pts = [(0.006, 0.846 - 0.012 * u), (0.05, 0.846 - 0.026 * u), (0.1, 0.815 - 0.024 * u), (0.135, 0.772 - 0.012 * u)]
            pr.append(tube("m", [C.face.front(x * s, z, o) for (x, z), o in zip(pts, (0.03, 0.044, 0.046, 0.05))], [0.017, 0.02, 0.017, 0.006], None, segs=10))
    C.clay("moustache", "hair", pr, lambda p: (lambda t: {"head": 1 - t, ("mouth.L" if p.x > 0 else "mouth.R"): t})(0.6 * smooth(0.03, 0.12, abs(p.x))), voxel=0.0045, soft=1, lump=0.3, thumbs=0, faces=3600)
    BS = Surf(beard)
    pr = []
    for i in range(13):             # long hair down the nape, from under the helmet
        a = math.radians(100 + 160 * i / 12)
        q = C.face.polar(a, 0.95, 0.004, (0, C.hc.y)); o = V((math.sin(a), -math.cos(a), 0))
        pr.append(tube("h", [q + V((0, 0, 0.05)), q + o * 0.018 + V((0, 0, -0.03)), q + o * 0.025 + V((0, 0, -0.1)), q + o * 0.035 + V((0, 0, -0.165 - 0.02 * (i % 2)))], [0.03, 0.036, 0.034, 0.01], None, segs=10))
    C.clay("nape", "hair", pr, "head", voxel=0.006, soft=1, lump=0.5, thumbs=0, faces=4000)
    C.clay("gap", "mouth", [patch("m", BS, -0.045, 0.045, lambda x: 0.822, lambda x: 0.79 + 9 * x * x, 0.003, 0.012)], w, voxel=0.004, soft=1, lump=0.1, thumbs=0, faces=900)
    C.clay("teeth", "teeth", [patch("m", BS, -0.034, 0.034, lambda x: 0.822, lambda x: 0.809, 0.014, 0.008)], w, voxel=0.0035, soft=1, lump=0.1, thumbs=0, faces=600, kind="gloss", rough=0.35)
    brows(C, "hair", (0.01, 0.972), (0.142, 0.992), 0.027, mid=0.012, off=0.026, strands=2)
    # helmet: a steel bowl low on the brow, gold rim and nose guard, cream horns
    c, s0 = C.hc + V((0, 0.012, 0.035)), (0.202, 0.2, 0.185)
    hm = C.clay("helmet", "helmet", [vlathe("h", [(c.z + 0.075, 0.186, 0.184), (c.z + 0.11, 0.176, 0.174), (c.z + 0.15, 0.142, 0.14), (c.z + 0.18, 0.09, 0.09), (c.z + 0.197, 0.03, 0.03)], None, cx=0, cy=c.y, segs=28)], "head", soft=3, lump=0.7, thumbs=6, faces=3200, kind="gloss", rough=0.5)
    HS = Surf(hm)
    zr = c.z + 0.082
    pr = [tube("r", HS.ring(zr, 0.002, 40, (0, c.y)), 0.02, None, segs=12, closed=True)]
    pr += [tube("s", [HS.cast(V((0, c.y, c.z)) + V((0, math.sin(t), math.cos(t))) * 2, -V((0, math.sin(t), math.cos(t))), 0.002) for t in [math.radians(-62 + 124 * i / 12) for i in range(13)]], 0.015, None, segs=10)]
    C.clay("rim", "rim", pr, "head", voxel=0.005, soft=1, lump=0.3, thumbs=0, faces=3000, kind="gloss", rough=0.4)
    pr = []
    for s in (1, -1):
        b = V((0.165 * s, c.y, c.z + 0.115))
        pr.append(tube("h", [b, b + V((0.075 * s, 0, 0.015)), b + V((0.135 * s, -0.01, 0.07)), b + V((0.14 * s, -0.02, 0.145)), b + V((0.11 * s, -0.025, 0.2))], [0.062, 0.06, 0.047, 0.03, 0.008], None, segs=16))
    C.clay("horns", "horn", pr, "head", voxel=0.006, soft=2, lump=0.6, thumbs=2, faces=3000)
    blush(H, C, [(0, 0.885, 0.08, (1.0, 0.66, 0.6)), (0.11, 0.872, 0.06, (1.0, 0.72, 0.66)), (-0.11, 0.872, 0.06, (1.0, 0.72, 0.66))])
    reshape(C, (0, 0, 0), (1.12, 1.1, 0.8), only_head=False)            # a keg
    reshape(C, (0, 0, 0.76), 1.24, (0, 0, C.m["neck"] - 0.765), only_head=True)
    return C


def casco():
    """ROSA: the ring queen. An hourglass on big thighs, a beehive taller than her face, cartoon eyes, boxing gloves."""
    C = Cast("casco", dict(skin="#a9683f", hair="#3b2036", scarf="#e0457b", dot="#f6ecd8", suit="#e0457b", trim="#f6ecd8", belt="#f0b93a", gold="#f0b93a", stone="#7a2ea0", tape="#f6ecd8", boot="#f6ecd8", sole="#8a2c52", lace="#e0457b", lips="#c0242f", mouth="#3a1014", teeth="#f8f2e4", glove="#c0242f", shadow="#7a4fb0"),
             dict(sh=(0.195, 0.01, 0.735), el=(0.31, 0.02, 0.59), wr=(0.365, -0.03, 0.44), ha=(0.378, -0.055, 0.325), hip=(0.135, 0.0, 0.36), kn=(0.135, -0.015, 0.23), an=(0.135, 0.0, 0.09), toe=(0.15, -0.16, 0.04), neck=0.81, top=1.18))
    torso(C, [(0.27, 0.13, 0.12), (0.34, 0.252, 0.212), (0.41, 0.262, 0.222), (0.48, 0.205, 0.17), (0.56, 0.138, 0.118), (0.63, 0.165, 0.132), (0.7, 0.186, 0.135), (0.77, 0.14, 0.105, 0.01), (0.82, 0.066, 0.064, 0.01), (0.88, 0.056, 0.056)],
          [ellipsoid("c", (0, -0.058, 0.665), (0.15, 0.09, 0.072), None)], soft=7)
    # leotard: a shell offset from the torso up to a scooped neckline, with a cream edge and a star
    n, m = 56, 20
    topz = lambda a: 0.735 - 0.055 * max(0.0, math.cos(a)) ** 2 - 0.03 * max(0.0, -math.cos(a)) ** 2 - 0.05 * abs(math.sin(a)) ** 3
    ang = [2 * math.pi * i / n for i in range(n)]
    vs = [C.body.polar(a, 0.33 + (topz(a) - 0.33) * j / m, 0.0) for a in ang for j in range(m + 1)]
    me = bpy.data.meshes.new("s"); me.from_pydata([tuple(v) for v in vs], [], [(i * (m + 1) + j, ((i + 1) % n) * (m + 1) + j, ((i + 1) % n) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]); me.update()
    so = bpy.data.objects.new("s", me); bpy.context.scene.collection.objects.link(so)
    q = so.modifiers.new("s", 'SOLIDIFY'); q.thickness = 0.024; q.offset = 0.4
    clay_lib._apply_all(so)
    suit = C.clay("suit", "suit", [so], torso_w(C), voxel=0.0075, soft=2, lump=1.0, thumbs=10, faces=6500)
    C.clay("neckline", "trim", [tube("e", [C.body.polar(a, topz(a), 0.012) for a in ang], 0.0125, None, segs=10, closed=True)], torso_w(C), voxel=0.0055, soft=1, lump=0.3, thumbs=0, faces=2200)
    C.over = Surf(suit)
    for S, s in SIDES:              # straps over the shoulders
        pts = [C.body.cast(V((0.1 * s, 0, 0.68)) + V((0, -math.cos(q), math.sin(q))) * 2, V((0, math.cos(q), -math.sin(q))), 0.004) for q in [math.radians(-6 + 192 * i / 14) for i in range(15)]]
        C.clay(f"strap{S}", "suit", [tube("s", pts, 0.017, None, segs=12)], "chest", voxel=0.006, soft=2, lump=0.4, thumbs=0, faces=1100)
    arms(C, (0.073, 0.06, 0.052, 0.058, 0.048), fist_r=0.0)
    for S, s in SIDES:
        mitt(C, S, s, 0.112, "glove", "tape")
    legs(C, (0.138, 0.086, 0.08))
    trunks(C, [(0.25, 0.1, 0.1), (0.28, 0.2, 0.17), (0.34, 0.267, 0.226), (0.42, 0.274, 0.233)], 0.146, 0.3, part="suit")
    belt(C, 0.56, 0.032, pw=0.066, ph=0.05, stone="stone", off=0.002, bone="spine")
    boots(C, 0.092, 0.145, lace="lace", top=0.12, cuff="lace")
    H = head(C, (0, -0.02, 0.985), (0.172, 0.168, 0.178), [ellipsoid("j", (0, -0.05, 0.895), (0.125, 0.12, 0.08), None)])
    bead(C, 0.066, 0.99, 0.036, tall=1.6)
    for S, s in SIDES:              # violet eye shadow and three fat lashes a side
        p = C.eye[S]
        C.clay(f"shadow{S}", "shadow", [patch("s", C.face, *((0.025, 0.118) if s > 0 else (-0.118, -0.025)), lambda x: 1.066 - 9 * (abs(x) - 0.07) ** 2, lambda x: 1.03 - 9 * (abs(x) - 0.07) ** 2, 0.002, 0.006)], "head", voxel=0.004, soft=1, lump=0.1, thumbs=0, faces=700)
        C.clay(f"lash{S}", "hair", [tube("h", [p + V((math.cos(q) * 0.03 * s, -0.022, math.sin(q) * 0.055)), p + V((math.cos(q) * 0.062 * s, -0.03, math.sin(q) * 0.088 + 0.006)), p + V((math.cos(q) * 0.078 * s, -0.032, math.sin(q) * 0.088 + 0.026))], [0.009, 0.0075, 0.002], None, segs=8) for q in (math.radians(2), math.radians(24), math.radians(46))], "head", voxel=0.0035, soft=0, lump=0.0, thumbs=0, faces=900)
    nose(C, 0.935, 0.024, wide=1.1)
    brows(C, "hair", (0.03, 1.09), (0.13, 1.082), 0.0105, mid=0.018, off=0.01)
    grin(C, 0.872, 0.054, 0.05, 0.022, lip="lips")
    C.clay("mole", "hair", [ellipsoid("m", C.face.front(0.088, 0.905, 0.002), (0.0085,) * 3, None, 12, 8)], "head", voxel=0.003, soft=0, lump=0.0, thumbs=0, faces=200)
    # hair: a swept fringe under a knotted scarf, a towering coiled bun
    pr = [vlathe("c", [(0.99, 0.176, 0.13, 0.055), (1.05, 0.186, 0.165, 0.03), (1.11, 0.165, 0.165, 0.0), (1.16, 0.115, 0.12), (1.185, 0.05, 0.05)], None, cy=-0.01, segs=28), ellipsoid("n", (0, 0.095, 0.96), (0.15, 0.1, 0.1), None)]
    for k in range(5):
        x0 = 0.02 + 0.028 * k
        for s in (1, -1):
            pr.append(tube("f", [C.face.front(x0 * 0.6 * s, 1.135 - 0.004 * k, 0.012), C.face.front((x0 + 0.03) * s, 1.112 - 0.012 * k, 0.02), C.face.cast((0.6 * s, C.hc.y - 0.05, 1.05 - 0.02 * k), (-s, 0, 0), 0.012)], [0.02, 0.028, 0.02], None, segs=10))
    HR = C.clay("hair", "hair", pr, "head", voxel=0.0058, soft=2, lump=0.6, thumbs=3, faces=6000)
    # the beehive: one thick rope of hair wound up into a tower
    N = 90
    prof = lambda t: 0.135 * (1 - t ** 2.4) ** 0.5 * (0.86 + 0.28 * math.sin(math.pi * min(1, t * 1.25)))
    coil = [V((math.cos(9 * math.pi * t) * prof(t), 0.028 + math.sin(9 * math.pi * t) * prof(t), 1.14 + 0.37 * t)) for t in [i / N for i in range(N + 1)]]
    C.clay("beehive", "hair", [tube("c", coil, [0.05 - 0.018 * i / N for i in range(N + 1)], None, segs=12), vlathe("i", [(1.12, 0.1, 0.1), (1.2, 0.135, 0.135), (1.32, 0.13, 0.13), (1.42, 0.09, 0.09), (1.5, 0.03, 0.03)], None, cy=0.028)], "head", voxel=0.0065, soft=1, lump=0.5, thumbs=2, faces=7000)
    HS = Surf(HR)
    ring = [HS.polar(a, 1.11 + 0.016 * math.cos(a), -0.004, (0, C.hc.y)) for a in [2 * math.pi * i / 40 for i in range(40)]]
    ring = [(ring[i - 1] + ring[i] * 2 + ring[(i + 1) % 40]) / 4 for i in range(40)]
    kn = HS.front(0.045, 1.135, 0.04)
    sc = C.clay("scarf", "scarf", [tube("s", ring, 0.03, None, segs=14, closed=True), ellipsoid("k", kn, (0.03, 0.026, 0.028), None)] +
           [tube("e", [kn, kn + V((0.05 * s, -0.01, 0.045)), kn + V((0.095 * s, 0.0, 0.05 + 0.01 * s))], [0.016, 0.036, 0.012], None, segs=12, flat=0.5, up=(0, 1, 0)) for s in (1, -1)], "head", voxel=0.0055, soft=2, lump=0.5, thumbs=1, faces=4200)
    SC = Surf(sc)
    C.clay("dots", "dot", [ellipsoid("d", SC.polar(a, 1.11 + 0.016 * math.cos(a) + (0.014 if i % 2 else -0.012), -0.002, (0, C.hc.y)), (0.0125, 0.0125, 0.0125), None, 12, 8) for i, a in enumerate([2 * math.pi * (i + 0.5) / 22 for i in range(22)])], "head", voxel=0.004, soft=1, lump=0.0, thumbs=0, faces=2200)
    for s in (1, -1):               # hoops
        x = V((0.196 * s, -0.045, 0.9))
        C.clay(f"hoop{s}", "gold", [tube("h", [x + V((math.cos(a) * 0.036, 0.012 * math.cos(a) * s, math.sin(a) * 0.036)) for a in [2 * math.pi * i / 24 for i in range(24)]], 0.0085, None, segs=8, closed=True)], "head", voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=1100, kind="gloss", rough=0.3)
    blush(H, C, [(0.11, 0.925, 0.06, (1.0, 0.62, 0.58)), (-0.11, 0.925, 0.06, (1.0, 0.62, 0.58)), (0, 0.94, 0.05, (1.0, 0.82, 0.78))])
    C.m["top"] = 1.3
    return C


def cacto():
    """CACTO: a cactus who walked out of the garden still wearing his pot. No neck, no chin, all prickles."""
    C = Cast("cacto", dict(skin="#4f9a52", spine="#f3e7c0", pot="#c4683c", rim="#d57c4c", soil="#4a3024", petal="#ef6fa0", heart="#f6c63c", boot="#d8402f", sole="#f3ead6", lace="#f3ead6", mouth="#4a1620", tongue="#e0707a", teeth="#f8f2e4", cheek="#ef8f7a", brow="#2c5a34"),
             dict(sh=(0.2, 0.0, 0.62), el=(0.345, 0.01, 0.535), wr=(0.385, -0.03, 0.39), ha=(0.395, -0.05, 0.275), hip=(0.105, 0.0, 0.25), kn=(0.115, -0.012, 0.165), an=(0.12, 0.0, 0.085), toe=(0.135, -0.16, 0.04), neck=0.7, top=1.2))
    def ribs(ob, n=11, k=0.055):
        for v in ob.data.vertices:
            a = math.atan2(v.co.x, -v.co.y); q = 1 + k * math.cos(n * a)
            v.co.x *= q; v.co.y *= q
        return ob
    C.zspine, C.zchest = 0.4, 0.55
    b = C.clay("torso", "skin", [ribs(vlathe("t", [(0.32, 0.17, 0.165), (0.42, 0.195, 0.185), (0.55, 0.212, 0.2), (0.68, 0.212, 0.2), (0.78, 0.17, 0.16), (0.82, 0.08, 0.08)], None, segs=66, level=1))], torso_w(C), soft=2, thumbs=5, faces=7000)
    C.body = Surf(b)
    H = C.clay("head", "skin", [ribs(vlathe("h", [(0.66, 0.12, 0.12), (0.71, 0.204, 0.192), (0.82, 0.218, 0.205), (0.95, 0.214, 0.2), (1.06, 0.182, 0.17), (1.14, 0.115, 0.108), (1.175, 0.04, 0.04)], None, segs=66, level=1))], "head", soft=2, thumbs=5, faces=8000)
    C.face, C.hc = Surf(H), V((0, 0, 0.93))
    # the pot is his trunks
    C.clay("pot", "pot", [vlathe("p", [(0.2, 0.12, 0.12), (0.215, 0.185, 0.175), (0.3, 0.212, 0.2), (0.4, 0.235, 0.222)], None, segs=30)], "hips", soft=2, thumbs=10, faces=4200)
    C.clay("rim", "rim", [vlathe("p", [(0.385, 0.21, 0.2), (0.392, 0.262, 0.248), (0.45, 0.272, 0.258), (0.46, 0.215, 0.205)], None, segs=30, crease={1: 0.5, 2: 0.5})], "hips", soft=2, thumbs=6, faces=3200)
    C.clay("soil", "soil", [ellipsoid("s", (0, 0, 0.452), (0.236, 0.224, 0.02), None)], "hips", soft=1, thumbs=4, lump=3, faces=1200)
    for S, s in SIDES:
        sh, el, wr, ha = (C.p(k, s) for k in ("sh", "el", "wr", "ha"))
        C.clay(f"arm{S}", "skin", [tube("a", [sh, lerp(sh, el, 0.5), el, lerp(el, wr, 0.5), wr], [0.07, 0.076, 0.082, 0.082, 0.07], None, segs=16, level=2), ellipsoid("b", sh, (0.078,) * 3, None), ellipsoid("e", el, (0.086,) * 3, None)], limb_w(f"upperarm.{S}", f"forearm.{S}", el, wr - sh, 0.045), soft=6, thumbs=4, faces=3600)
        A = Surf(C.parts[-1][0])
        C.clay(f"fist{S}", "skin", [ellipsoid("m", ha, (0.115, 0.125, 0.13), None), ellipsoid("t", ha + V((-0.045 * s, -0.105, 0.035)), (0.05, 0.055, 0.06), None), ellipsoid("k", ha + V((0.075 * s, 0.05, 0.075)), (0.05, 0.05, 0.055), None)], f"hand.{S}", soft=6, thumbs=3, faces=3000)
        F = Surf(C.parts[-1][0])
        thorn = lambda q, o, L=0.036: tube("k", [q - o * 0.006, q + o * L], [0.0085, 0.0018], None, segs=8)
        for nm, bone, sf, c, zs in (("u", f"upperarm.{S}", A, lerp(sh, el, 0.72), (0,)), ("f", f"forearm.{S}", A, lerp(el, wr, 0.55), (-0.03, 0.03)), ("h", f"hand.{S}", F, ha, (-0.045, 0.025))):
            pr = []
            for z in zs:
                for i in range(6):
                    a = 2 * math.pi * (i + 0.5 * (z > 0)) / 6
                    d = V((math.sin(a), -math.cos(a), 0.15 if z > 0 else -0.2)).normalized()
                    if nm == "u" and d.x * s < 0.2: continue
                    pr.append(thorn(sf.cast(c + V((0, 0, z)) + d * 0.6, -d, 0), d))
            C.clay(f"th{nm}{S}", "spine", pr, bone, voxel=0.0036, soft=0, lump=0.0, thumbs=0, faces=900)
    def thorns(nm, sf, bone, zs, skip):
        pr = []
        for j, z in enumerate(zs):
            for i in range(11):
                a = 2 * math.pi * i / 11
                aa = (a + math.pi) % (2 * math.pi) - math.pi
                if skip(aa, z): continue
                o = V((math.sin(a), -math.cos(a), 0.25))
                q = sf.polar(a, z, 0.0)
                for t in (-0.35, 0.35):
                    e = V((math.sin(a + t), -math.cos(a + t), 0.25))
                    pr.append(tube("k", [q - e * 0.005, q + e * 0.036], [0.008, 0.0018], None, segs=7))
        C.clay(nm, "spine", pr, bone, voxel=0.0036, soft=0, lump=0.0, thumbs=0, faces=4200)
    thorns("thb", C.body, "chest", (0.52, 0.6), lambda a, z: 1.2 < abs(a) < 1.9)
    thorns("thh", C.face, "head", (0.78, 0.88, 0.98, 1.07), lambda a, z: abs(a) < 1.0 and z < 1.05)
    legs(C, (0.085, 0.066, 0.062))
    boots(C, 0.094, 0.16, lace="lace", top=0.35, cuff="sole")
    bead(C, 0.092, 0.96, 0.044, tall=1.4)
    brows(C, "brow", (0.045, 1.052), (0.142, 1.074), 0.015, mid=0.006, off=0.008)
    w = mouth_w(C, 0, 0.845, 0.075)
    top = lambda x: 0.868 + 1.2 * x * x
    bot = lambda x: 0.868 - 0.075 * max(0.0, 1 - (x / 0.076) ** 2) ** 0.5 + 1.2 * x * x
    C.clay("gap", "mouth", [patch("m", C.face, -0.076, 0.076, top, bot, 0.001, 0.008)], w, voxel=0.004, soft=1, lump=0.1, thumbs=0, faces=1500)
    C.clay("tongue", "tongue", [patch("m", C.face, -0.042, 0.042, lambda x: 0.822 - 5 * x * x, lambda x: max(0.8, bot(x) + 0.004), 0.007, 0.007)], w, voxel=0.0038, soft=1, lump=0.1, thumbs=0, faces=700)
    C.clay("teeth", "teeth", [rbox("t", C.face.front(-0.022, 0.857, 0.008), (0.014, 0.006, 0.014), None, crease=0.4)], w, voxel=0.0035, soft=1, lump=0.1, thumbs=0, faces=400, kind="gloss", rough=0.35)
    C.clay("cheek", "cheek", [ellipsoid("c", C.face.front(0.15 * s, 0.888, -0.004), (0.03, 0.014, 0.023), None, rot=(0, 0, 0.7 * s)) for s in (1, -1)], "head", voxel=0.0045, soft=1, lump=0.1, thumbs=0, faces=700)
    # the flower on his crown, a little off centre
    c = V((0.035, -0.02, 1.185)); T = Euler((0.3, 0.28, 0)).to_matrix()
    C.clay("petals", "petal", [ellipsoid("p", c + T @ V((math.cos(a) * 0.075, math.sin(a) * 0.075, 0.012)), (0.052, 0.038, 0.016), None, rot=(0.3, 0.28 - 0.35 * math.cos(a) * 0, a)) for a in [2 * math.pi * i / 7 for i in range(7)]], "head", voxel=0.0045, soft=1, lump=0.4, thumbs=0, faces=3000)
    C.clay("heart", "heart", [ellipsoid("h", c + T @ V((0, 0, 0.026)), (0.038, 0.038, 0.028), None)], "head", voxel=0.0045, soft=0, lump=0.6, thumbs=0, faces=700)
    return C


def yeti():
    """YETI: a snowball with arms. One eye, two horns, an underbite and more fur than body."""
    C = Cast("yeti", dict(fur="#b4c6d4", skin="#5f9fc4", horn="#4a3f58", iris="#e08a2c", mouth="#241a3a", teeth="#f8f2e4", claw="#4a3f58", brow="#7f9fb4", tongue="#d86a8a"),
             dict(sh=(0.29, 0.0, 0.66), el=(0.43, 0.02, 0.47), wr=(0.475, -0.03, 0.28), ha=(0.485, -0.06, 0.165), hip=(0.15, 0.0, 0.22), kn=(0.155, -0.012, 0.15), an=(0.16, 0.0, 0.08), toe=(0.175, -0.16, 0.04), neck=0.7, top=1.16))
    torso(C, [(0.13, 0.14, 0.13), (0.2, 0.27, 0.24), (0.32, 0.335, 0.3), (0.46, 0.34, 0.305), (0.6, 0.315, 0.28), (0.72, 0.26, 0.23), (0.8, 0.14, 0.13)], part="fur", soft=6)
    H = C.clay("head", "fur", [vlathe("h", [(0.64, 0.15, 0.14), (0.7, 0.262, 0.236), (0.82, 0.268, 0.242), (0.95, 0.238, 0.214), (1.06, 0.165, 0.15), (1.12, 0.06, 0.06)], None, segs=30)], "head", soft=5, thumbs=5, faces=5000)
    HS = Surf(H)
    C.clay("face", "skin", [patch("f", HS, -0.178, 0.178, lambda x: 0.86 + 0.165 * max(0, 1 - (x / 0.18) ** 2) ** 0.5, lambda x: 0.86 - 0.16 * max(0, 1 - (x / 0.18) ** 2) ** 0.5, 0.0, 0.024)], "head", soft=4, thumbs=6, faces=4500)
    C.face, C.hc = Surf(C.parts[-1][0]), V((0, 0, 0.88))
    ring = lambda sf, z: lambda t: (sf.polar(2 * math.pi * t, z, 0.0), V((math.sin(2 * math.pi * t), -math.cos(2 * math.pi * t), 0)))
    tw = torso_w(C)
    pr = []
    for j, (z, n) in enumerate(((0.27, 26), (0.37, 26), (0.47, 25), (0.57, 23), (0.66, 21))):
        pr += tufts(ring(C.body, z), n, 0.105, 0.048, 0.5 * (j % 2), out=0.042)
    C.clay("furb", "fur", pr, tw, voxel=0.0078, soft=1, lump=0.6, thumbs=0, faces=15000)
    pr = []                         # a ruff of fur round the face, a tousled crown
    for i in range(26):
        a = 2 * math.pi * i / 26
        d = V((math.sin(a), 0, math.cos(a)))
        q = HS.front(0.182 * d.x, 0.86 + 0.172 * d.z, 0.004) if abs(d.x) < 0.995 else HS.front(0.18 * d.x, 0.86, 0.004)
        L = 0.06 + 0.02 * math.sin(i * 2.4)
        pr.append(tube("r", [q - d * 0.02, q + d * 0.02 + V((0, -0.024, 0)), q + d * L + V((0, 0.012, -0.012))], [0.03, 0.03, 0.006], None, segs=9))
    for j, (z, n) in enumerate(((0.76, 24), (0.86, 24), (0.96, 20), (1.05, 13))):
        for t in range(n):
            a = 2 * math.pi * (t + 0.5 * (j % 2)) / n
            aa = (a + math.pi) % (2 * math.pi) - math.pi
            if abs(aa) < 0.85 and z < 1.0: continue
            pr += tufts(lambda _, a=a, z=z: ring(HS, z)(a / 2 / math.pi), 1, 0.09, 0.044, out=0.04)
    for i in range(7):
        a = 2 * math.pi * i / 7
        pr.append(tube("c", [V((0.03 * math.sin(a), 0.03 * math.cos(a), 1.09)), V((0.06 * math.sin(a), 0.06 * math.cos(a), 1.15)), V((0.1 * math.sin(a), 0.1 * math.cos(a) - 0.01, 1.165 + 0.02 * math.sin(3 * i)))], [0.036, 0.03, 0.005], None, segs=9))
    C.clay("furh", "fur", pr, "head", voxel=0.0072, soft=1, lump=0.5, thumbs=0, faces=11000)
    for S, s in SIDES:              # gorilla arms down to the ground, in fur sleeves
        sh, el, wr, ha = (C.p(k, s) for k in ("sh", "el", "wr", "ha"))
        w = limb_w(f"upperarm.{S}", f"forearm.{S}", el, wr - sh, 0.05)
        pr = [ellipsoid("b", sh, (0.115,) * 3, None), tube("a", [sh, lerp(sh, el, 0.5), el, lerp(el, wr, 0.5), lerp(el, wr, 0.95)], [0.105, 0.095, 0.092, 0.105, 0.1], None, segs=16, level=2)]
        ax = (wr - sh).normalized()
        for j, t in enumerate((0.2, 0.62, 1.05, 1.5, 1.86)):
            c = lerp(sh, el, t) if t < 1 else lerp(el, wr, t - 1)
            rad = 0.098
            for i in range(11):
                a = 2 * math.pi * (i + 0.5 * (j % 2)) / 11
                o = V((math.cos(a), math.sin(a), 0)); o = (o - ax * o.dot(ax)).normalized()
                pr.append(tube("f", [c + o * rad * 0.8, c + o * (rad + 0.018) + ax * 0.035, c + o * (rad + 0.03) + ax * 0.1], [0.036, 0.034, 0.006], None, segs=8))
        C.clay(f"arm{S}", "fur", pr, w, voxel=0.0078, soft=1, lump=0.6, thumbs=0, faces=8000)
        fist(C, S, s, 0.145, "skin")
        hp, kn, an = (C.p(k, s) for k in ("hip", "kn", "an"))
        C.clay(f"leg{S}", "fur", [tube("l", [hp, kn, an + V((0, 0, 0.0))], [0.115, 0.108, 0.1], None, segs=16, level=2)] + tufts(lambda t: (kn + V((math.cos(2 * math.pi * t) * 0.09, math.sin(2 * math.pi * t) * 0.09, 0.0)), V((math.cos(2 * math.pi * t), math.sin(2 * math.pi * t), 0))), 13, 0.085, 0.036, out=0.03), limb_w(f"thigh.{S}", f"shin.{S}", kn, an - hp, 0.04), voxel=0.0075, soft=1, lump=0.5, thumbs=0, faces=3400)
        toes = [V((an.x + (0.062 * k + 0.012) * s, -0.155 + 0.018 * abs(k), 0.052)) for k in (-1, 0, 1)]
        C.clay(f"boot{S}", "skin", [ellipsoid("f", (an.x + 0.008 * s, -0.045, 0.058), (0.105, 0.14, 0.057), None)] + [ellipsoid("t", q, (0.044, 0.058, 0.048), None) for q in toes], f"foot.{S}", soft=3, thumbs=3, faces=3200)
        C.clay(f"claw{S}", "claw", [tube("c", [q + V((0, -0.035, 0.012)), q + V((0, -0.066, 0.006)), q + V((0, -0.084, -0.012))], [0.019, 0.015, 0.003], None, segs=10) for q in toes], f"foot.{S}", voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=900, kind="gloss", rough=0.4)
    # the eye: one, enormous. Both lid bones share the lid, so his blink stays level
    r, p = 0.092, C.face.front(0, 0.925) + V((0, 0.03, 0))
    C.eye = {"L": p, "R": p}
    white, black = clay_material("eye_white", "#f4f0e4", 0.26, "gloss"), clay_material("pupil", "#120e10", 0.2, "gloss")
    o = uv_sphere("w", p, r, (1.05, 0.95, 1), 36, 24, white); apply_transform(o); C.add(o, "head")
    for m, k, fl, d in ((clay_material("yeti_iris", C.c["iris"], 0.25, "gloss"), 0.56, 0.26, 0.84), (black, 0.32, 0.2, 0.985), (white, 0.1, 0.4, 1.07)):
        o = uv_sphere("i", p + V((-0.02 if k < 0.2 else 0, -r * d, 0.025 if k < 0.2 else 0)), r * k, (1, fl, 1), 28, 14, m); apply_transform(o); C.add(o, "eye.L")
    L = uv_sphere("l", (0, 0, 0), r * 1.09, (1.05, 1, 1), 36, 24, None, keep=lambda co: co.z > r * 0.42)
    m = L.modifiers.new("sol", 'SOLIDIFY'); m.thickness = r * 0.17; m.offset = 1
    clay_lib._apply_all(L)
    L.data.transform(Matrix.Translation(p) @ Euler((math.radians(-10), 0, 0)).to_matrix().to_4x4())
    C.clay("lid", "skin", [L], lambda q: {"lid.L": 0.5, "lid.R": 0.5}, voxel=0.0055, soft=1, lump=0.3, thumbs=0, faces=2200)
    F, C.face = C.face, HS          # the brow sits on the skull, over the eye
    brows(C, "brow", (0.004, 1.034), (0.125, 1.052), 0.03, mid=0.004, off=0.062, strands=2)
    C.face = F
    # underbite
    w = mouth_w(C, 0, 0.775, 0.11)
    top = lambda x: 0.8 - 1.4 * x * x
    bot = lambda x: 0.755 - 1.4 * x * x + 0.02 * (x / 0.115) ** 2
    C.clay("gap", "mouth", [patch("m", C.face, -0.115, 0.115, top, bot, 0.001, 0.008)], w, voxel=0.0045, soft=1, lump=0.1, thumbs=0, faces=1600)
    pr = [tube("t", [C.face.front(x, bot(x) - 0.004, 0.012), C.face.front(x, bot(x) + h, 0.02)], [rr, rr * 0.25], None, segs=10) for x, h, rr in ((-0.08, 0.075, 0.021), (0.08, 0.075, 0.021), (-0.035, 0.03, 0.014), (0.0, 0.028, 0.014), (0.035, 0.03, 0.014))]
    C.clay("teeth", "teeth", pr, w, voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=1600, kind="gloss", rough=0.35)
    pr = []
    for s in (1, -1):
        b = V((0.13 * s, -0.01, 1.02))
        pr.append(tube("h", [b, b + V((0.07 * s, 0, 0.04)), b + V((0.105 * s, -0.005, 0.1)), b + V((0.085 * s, -0.02, 0.165))], [0.044, 0.04, 0.027, 0.005], None, segs=14))
    C.clay("horns", "horn", pr, "head", voxel=0.0055, soft=1, lump=1.0, thumbs=0, faces=2400)
    return C


def robot():
    """TORNILLO: a tin toy the size of a fridge. A box on hoses, a screen for a face, a lamp on a spring."""
    C = Cast("robot", dict(shell="#d9822e", steel="#9aa3ab", hose="#4a5058", screen="#132028", glow="#7af0d0", panel="#efe3c6", red="#d8402f", green="#58b947", boot="#4a5058", dark="#2c3036"),
             dict(sh=(0.3, 0.0, 0.66), el=(0.42, 0.02, 0.5), wr=(0.46, -0.03, 0.34), ha=(0.468, -0.06, 0.21), hip=(0.13, 0.0, 0.31), kn=(0.135, -0.015, 0.2), an=(0.14, 0.0, 0.095), toe=(0.145, -0.16, 0.04), neck=0.78, top=1.18))
    G = dict(kind="gloss", rough=0.48)
    C.zspine, C.zchest = 0.45, 0.6
    b = C.clay("torso", "shell", [rbox("b", (0, 0, 0.55), (0.262, 0.2, 0.225), None, crease=0.62, level=4)], "spine", soft=3, lump=1.3, thumbs=16, faces=6500, **G)
    B = C.body = Surf(b)
    C.clay("hipbox", "steel", [rbox("b", (0, 0, 0.32), (0.2, 0.155, 0.06), None, crease=0.5)], "hips", soft=2, thumbs=4, faces=1800, **G)
    # chest plate, a gauge, two buttons, rivets
    C.clay("plate", "panel", [rbox("p", (0, B.front(0, 0.56).y + 0.004, 0.56), (0.165, 0.022, 0.12), None, crease=0.7)], "spine", soft=2, lump=0.6, thumbs=4, faces=2200)
    y = B.front(0, 0.56).y - 0.024
    c = V((-0.07, y, 0.585))
    C.clay("dial", "dark", [ellipsoid("d", c, (0.062, 0.016, 0.062), None), tube("r", [c + V((math.cos(a) * 0.062, -0.004, math.sin(a) * 0.062)) for a in [2 * math.pi * i / 24 for i in range(24)]], 0.011, None, segs=8, closed=True)], "spine", voxel=0.005, soft=1, lump=0.2, thumbs=0, faces=1500, **G)
    C.clay("needle", "red", [tube("n", [c + V((0, -0.018, 0)), c + V((0.03, -0.018, 0.034))], [0.009, 0.004], None, segs=8), ellipsoid("n", c + V((0, -0.016, 0)), (0.012,) * 3, None, 12, 8), ellipsoid("b", (0.055, y - 0.004, 0.61), (0.03, 0.022, 0.03), None)], "spine", voxel=0.004, soft=0, lump=0.1, thumbs=0, faces=1000, **G)
    C.clay("green", "green", [ellipsoid("b", (0.115, y - 0.002, 0.548), (0.026, 0.02, 0.026), None)], "spine", voxel=0.0045, soft=0, lump=0.1, thumbs=0, faces=500, **G)
    C.clay("slots", "dark", [tube("s", [(0.02, y + 0.004, z), (0.085, y + 0.004, z)], 0.0075, None, segs=8) for z in (0.505, 0.48)], "spine", voxel=0.0035, soft=0, lump=0.0, thumbs=0, faces=600)
    C.clay("rivets", "steel", [ellipsoid("r", B.front(x * s, z, 0.002), (0.016,) * 3, None, 12, 8) for s in (1, -1) for x, z in ((0.205, 0.72), (0.205, 0.395), (0.215, 0.56))] + [ellipsoid("r", B.back(x * s, z, 0.002), (0.016,) * 3, None, 12, 8) for s in (1, -1) for z in (0.72, 0.395) for x in (0.205, 0.07)], "spine", voxel=0.0042, soft=0, lump=0.0, thumbs=0, faces=2200, **G)
    k0 = B.back(0, 0.57, 0.03)      # a wind-up key in his back
    C.clay("key", "steel", [tube("k", [k0 - V((0, 0.04, 0)), k0 + V((0, 0.07, 0))], 0.02, None, segs=10)] + [tube("w", [k0 + V((0.058 * s + math.cos(a) * 0.045, 0.085, math.sin(a) * 0.05)) for a in [2 * math.pi * i / 18 for i in range(18)]], 0.018, None, segs=8, closed=True) for s in (1, -1)], "spine", voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=2600, **G)
    def hose(nm, a, m, e, r, bone_fn, n=9):
        pts, rad = [], []
        for i in range(n * 2 + 1):
            t = i / (n * 2)
            pts.append(lerp(a, m, t * 2) if t < 0.5 else lerp(m, e, t * 2 - 1)); rad.append(r * (1.12 if i % 2 else 0.84))
        C.clay(nm, "hose", [tube("h", pts, rad, None, segs=16, level=1)], bone_fn, voxel=0.0058, soft=0, lump=0.4, thumbs=0, faces=3400)
    for S, s in SIDES:
        sh, el, wr, ha = (C.p(k, s) for k in ("sh", "el", "wr", "ha"))
        C.clay(f"shoulder{S}", "steel", [ellipsoid("s", sh, (0.098,) * 3, None)], f"upperarm.{S}", soft=1, thumbs=2, faces=1500, **G)
        hose(f"arm{S}", sh, el, wr, 0.062, limb_w(f"upperarm.{S}", f"forearm.{S}", el, wr - sh, 0.05))
        d = (wr - el).normalized()
        C.clay(f"cuff{S}", "shell", [lathe("c", [(0, 0.075), (0.1, 0.1), (0.85, 0.125), (1, 0.1)], None, wr - d * 0.075, wr + d * 0.03, segs=24, crease={1: 0.4, 2: 0.5})], f"hand.{S}", soft=1, lump=0.7, thumbs=2, faces=1700, **G)
        fist(C, S, s, 0.13, "steel")
        hp, kn, an = (C.p(k, s) for k in ("hip", "kn", "an"))
        hose(f"leg{S}", hp, kn, an, 0.066, limb_w(f"thigh.{S}", f"shin.{S}", kn, an - hp, 0.035), 6)
        C.clay(f"boot{S}", "shell", [rbox("b", (an.x, -0.045, 0.062), (0.1, 0.155, 0.058), None, crease=0.45)], f"foot.{S}", soft=3, thumbs=4, faces=2000, **G)
        C.clay(f"sole{S}", "dark", [rbox("b", (an.x, -0.045, 0.016), (0.108, 0.163, 0.018), None, crease=0.6)], f"foot.{S}", soft=1, thumbs=0, lump=0.3, faces=1200)
    # head: a rounded box with a dark screen, bolts for ears, a lamp on a spring
    C.clay("neck", "hose", [lathe("n", [(0, 0.08), (0.2, 0.1), (0.4, 0.078), (0.6, 0.1), (0.8, 0.078), (1, 0.09)], None, (0, 0, 0.75), (0, 0, 0.86), segs=20)], "neck", voxel=0.006, soft=0, lump=0.3, thumbs=0, faces=1300)
    H = C.clay("head", "shell", [rbox("h", (0, -0.01, 0.995), (0.232, 0.19, 0.162), None, crease=0.55, level=4)], "head", soft=3, lump=1.0, thumbs=10, faces=5500, **G)
    HS = Surf(H)
    y = HS.front(0, 0.99).y
    C.clay("bezel", "steel", [rbox("b", (0, y + 0.008, 0.99), (0.19, 0.03, 0.122), None, crease=0.6)], "head", soft=2, lump=0.5, thumbs=0, faces=2400, **G)
    C.clay("screen", "screen", [rbox("s", (0, y - 0.004, 0.99), (0.166, 0.028, 0.1), None, crease=0.55)], "head", voxel=0.006, soft=2, lump=0.1, thumbs=0, faces=2400, kind="gloss", rough=0.1)
    C.face, C.hc = Surf(C.parts[-1][0]), V((0, 0, 0.99))
    glow = lambda nm, pr, bone, n=700: C.clay(nm, "glow", pr, bone, voxel=0.0042, soft=1, lump=0.1, thumbs=0, faces=n, kind="gloss", rough=0.3)
    C.eye = {}
    for S, s in SIDES:
        p = C.face.front(0.075 * s, 1.0, 0.001); C.eye[S] = p + V((0, 0.02, 0))
        glow(f"eye{S}", [rbox("e", p, (0.03, 0.009, 0.04), None, crease=0.35)], f"eye.{S}")
        L = uv_sphere("l", (0, 0, 0), 0.055, (1, 0.8, 1), 24, 16, None, keep=lambda co: co.z > 0.012)
        m = L.modifiers.new("sol", 'SOLIDIFY'); m.thickness = 0.005; m.offset = 1
        clay_lib._apply_all(L)
        L.data.transform(Matrix.Translation(p + V((0, 0.04, 0))) @ Euler((math.radians(-60), 0, 0)).to_matrix().to_4x4())
        C.clay(f"lid{S}", "screen", [L], f"lid.{S}", voxel=0.0045, soft=0, lump=0.0, thumbs=0, faces=700, kind="gloss", rough=0.1)
    C.brow = {}
    for S, s in SIDES:
        q0, q1 = C.face.front(0.036 * s, 1.048, 0.003), C.face.front(0.118 * s, 1.068, 0.003)
        glow(f"brow{S}", [tube("b", [q0, lerp(q0, q1, 0.5), q1], 0.0085, None, segs=8)], f"brow.{S}", 400)
        C.brow[S] = lerp(q0, q1, 0.5)
    w = mouth_w(C, 0, 0.93, 0.07)
    glow("mouth", [rbox("m", C.face.front(x, 0.93 + 1.4 * x * x, 0.002), (0.0085, 0.007, 0.011 + 0.006 * (i % 2)), None, crease=0.4) for i, x in enumerate((-0.066, -0.044, -0.022, 0.0, 0.022, 0.044, 0.066))], w, 1200)
    C.clay("bolts", "steel", [lathe("b", [(0, 0.06), (0.3, 0.062), (0.35, 0.036), (0.9, 0.034), (1, 0.02)], None, (0.215 * s, 0, 0.99), (0.3 * s, 0, 0.99), segs=16) for s in (1, -1)], "head", voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=2200, **G)
    zt = HS.cast((0, 0, 2), (0, 0, -1), 0).z
    C.clay("spring", "steel", [tube("s", [V((math.cos(a) * 0.026, math.sin(a) * 0.026, zt - 0.01 + 0.1 * i / 50)) for i in range(51) for a in [i / 50 * 9 * math.pi]], 0.008, None, segs=8)], "head", voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=2200, **G)
    C.clay("lamp", "red", [ellipsoid("l", (0, 0, zt + 0.128), (0.05,) * 3, None)], "head", soft=0, lump=0.5, thumbs=0, faces=900, kind="gloss", rough=0.2)
    return C


# ------------------------------------------------------------------------------------------------ rig
def bones(C):
    m, up = C.m, V((0, 0, 0.04))
    hz, nz = m["hip"][2], m["neck"]
    B = [("root", (0, 0, 0), (0, 0.12, 0), None, False), ("hips", (0, 0, hz), (0, 0, C.zspine), "root", True), ("spine", (0, 0, C.zspine), (0, 0, C.zchest), "hips", True),
         ("chest", (0, 0, C.zchest), (0, 0, nz), "spine", True), ("neck", (0, 0, nz), (0, 0, nz + 0.03), "chest", True), ("head", (0, 0, nz + 0.03), (0, 0, m["top"]), "neck", True)]
    c, hw = C.mouth
    B.append(("mouth", c, c + up, "head", True))
    for S, s in SIDES:
        P = {k: C.p(k, s) for k in ("sh", "el", "wr", "ha", "hip", "kn", "an", "toe")}
        q, e, b = c + V((s * hw * 0.8, 0, 0)), C.eye[S], C.brow[S]
        B += [(f"upperarm.{S}", P["sh"], P["el"], "chest", True), (f"forearm.{S}", P["el"], P["wr"], f"upperarm.{S}", True), (f"hand.{S}", P["wr"], P["ha"], f"forearm.{S}", True),
              (f"thigh.{S}", P["hip"], P["kn"], "hips", True), (f"shin.{S}", P["kn"], P["an"], f"thigh.{S}", True), (f"foot.{S}", P["an"], P["toe"], f"shin.{S}", True),
              (f"eye.{S}", e, e + V((0, -0.05, 0)), "head", True), (f"lid.{S}", e, e + V((0, -0.05, 0)), "head", True), (f"brow.{S}", b, b + up, "head", True), (f"mouth.{S}", q, q + up, "head", True)]
    return [(n, tuple(h), tuple(t), p, d) for n, h, t, p, d in B]


def build(who):
    reset_scene()
    C = dict(titan=titan, relampago=relampago, doble=doble, sonrisa=sonrisa, casco=casco, cacto=cacto, yeti=yeti, robot=robot)[who]()
    obs = [o for o, _ in C.parts]
    bake_vertex_ao(obs, rays=14, dist=0.09, strength=0.7)
    for o in obs:
        for y in o.data.color_attributes["Col"].data:
            y.color = (*(max(0.52, c) for c in y.color[:3]), 1.0)
    for o in obs:                                   # painted detail multiplies the occlusion colour
        a, col = o.data.color_attributes.get("Paint"), o.data.color_attributes["Col"]
        if a:
            for x, y in zip(a.data, col.data):
                y.color = (*(y.color[i] * x.color[i] for i in range(3)), 1.0)
            o.data.color_attributes.remove(o.data.color_attributes["Paint"])
        o.data.color_attributes.active_color = o.data.color_attributes["Col"]
    arm = build_armature(f"{who}_rig", bones(C))
    arm["clay_character"] = who
    names = {b.name for b in arm.data.bones}
    for o, bone in C.parts:
        for n in names:
            o.vertex_groups.new(name=n)
        if isinstance(bone, str):
            o.vertex_groups[bone].add(range(len(o.data.vertices)), 1.0, 'REPLACE')
        else:
            for v in o.data.vertices:
                for n, w in bone(v.co).items():
                    if w > 0.01:
                        o.vertex_groups[n].add([v.index], w, 'REPLACE')
    body = join(obs, f"{who}_body")
    body.modifiers.clear()
    body.modifiers.new("Armature", 'ARMATURE').object = arm
    body.parent = arm
    bpy.ops.object.select_all(action='DESELECT')
    bb = [v.co for v in body.data.vertices]
    size = [max(p[i] for p in bb) - min(p[i] for p in bb) for i in range(3)]
    print(f"[cast] {who}: {size[0]:.2f} x {size[1]:.2f} x {size[2]:.2f} m, {sum(len(p.vertices) - 2 for p in body.data.polygons)} tris, {len(body.data.materials)} materials")
    os.makedirs(OUT, exist_ok=True)
    export_glb(os.path.join(OUT, f"{who}.glb"), [body, arm])


build(WHO)
