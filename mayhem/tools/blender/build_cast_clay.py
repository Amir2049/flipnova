"""
THE CLAY CAST: thirteen hand-pressed clay fighters. One clay, thirteen different creatures: wrestlers, a cactus, a yeti,
a robot, a skeleton, a crocodile, a rooster, a toadstool wizard, an octopus captain, a diver, a mummy, a pumpkin.
Titan is the first Titan reborn (the moustached strongman of commit 11d413e, the player's favourite).

  blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_cast_clay.py -- <out_dir> <name>
  names: the functions listed in CAST at the end (the game's character keys, src/game/assets.js)

How a piece is made: raw shapes from toy_kit (lathes, tubes, ellipsoids) are fused by a voxel remesh and softened, then worked
by "hand": pressure lumps, flats cut by paddle() the way thumbs flatten plasticine, thumb marks. Every limb is its own piece
with a ball at the joint (the Ballistica way), so a raised arm never drags the torso's skin with it.
The vertex colour carries the finish for the shader (src/render/clayMaterial.js, kind `hand`): rgb = occlusion x painted detail,
alpha = curvature, so creases go deep and rich and worn edges go pale.
Blender Z-up, faces -Y, the character's left is +X.
"""
import bpy, sys, os, math
import numpy as np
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


# ------------------------------------------------------------------------------------------------ hand finish
def _co(me):
    a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", a); b = np.empty(len(a)); me.vertices.foreach_get("normal", b)
    return a.reshape(-1, 3), b.reshape(-1, 3)


def paddle(ob, seed, amount=1.0, per=0.0021):
    """flatten the lump the way thumbs and a paddle do: cut many shallow flats across the bulges, edges left sharp-ish.
    per: one flat for this much surface (m2)"""
    me = ob.data
    p, n = _co(me)
    if len(p) < 60:
        return
    rng = np.random.default_rng(seed)
    size = sorted(p.max(0) - p.min(0))
    area = sum(f.area for f in me.polygons)
    r0 = min(0.075, max(0.016, size[1] * 0.3))
    for _ in range(int(min(90, max(4, area / max(per, r0 * r0 * 1.1))))):
        i = rng.integers(len(p)); r = r0 * rng.uniform(0.6, 1.15)
        d = np.linalg.norm(p - p[i], axis=1); m = (d < r) & (n @ n[i] > 0.35)
        if m.sum() < 6:
            continue
        ax = n[m].mean(0) + rng.normal(0, 0.09, 3); ax /= np.linalg.norm(ax)
        h = (p[m] - p[i]) @ ax
        cut = np.quantile(h, 0.62) if amount >= 1 else np.quantile(h, 0.8)
        over = np.clip(h - cut, 0, 0.09 * size[0] / 0.85)      # never through a thin piece
        p[m] -= np.outer(over * 0.85 * min(1.0, amount) * np.clip((r - d[m]) / (0.25 * r), 0, 1), ax)
    me.vertices.foreach_set("co", p.ravel()); me.update()


def curvature(ob, it=10):
    """0..1 per vertex: 0.5 flat, 1 a raised edge, 0 a crease (against the piece's own average roundness)"""
    me = ob.data
    p, n = _co(me)
    e = np.empty(len(me.edges) * 2, dtype=np.int64); me.edges.foreach_get("vertices", e); e = e.reshape(-1, 2)
    q, k = p.copy(), np.maximum(1, np.bincount(e.ravel(), minlength=len(p)))[:, None]
    for _ in range(it):
        s = np.zeros_like(q); np.add.at(s, e[:, 0], q[e[:, 1]]); np.add.at(s, e[:, 1], q[e[:, 0]]); q = 0.35 * q + 0.65 * s / k
    c = ((p - q) * n).sum(1)
    c -= np.median(c)
    return np.clip(0.5 + 0.5 * c / (np.quantile(np.abs(c), 0.94) + 0.0026), 0, 1)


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

    def clay(self, name, part, prims, bone, voxel=0.008, soft=4, lump=1.6, thumbs=6, faces=4000, kind="clay", rough=0.78, flat=1.0):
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
        clay_finish(ob, voxel=voxel, lumpiness=lump, seed=self.seed)
        if flat and lump > 0.25:
            paddle(ob, self.seed, flat)
        if len(ob.data.polygons) > faces * 0.41:
            ob.modifiers.new("dec", 'DECIMATE').ratio = faces * 0.41 / len(ob.data.polygons)
            clay_lib._apply_all(ob)
            for f in ob.data.polygons:
                f.use_smooth = True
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
            loc, n, _, _ = self.t.find_nearest(V(o) - V(d) * V(o).dot(V(d)))      # missed: the nearest point to where the ray passes the axis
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


HAND = dict(n=4, fat=0.27, body=1.0, knob=0.0, tip=0.74, claw=None)


def fist(C, S, s, r, part):
    """a closed fist: the knuckles lead (they are what lands), fingers curl to the palm, thumb across them. C.hand (over HAND)
    makes it this character's own: how many fingers, how fat, knobbly joints, pointed tips, claws"""
    h = {**HAND, **getattr(C, "hand", {})}; w, b = h["fat"], h["body"]
    wr, ha = C.p("wr", s), C.p("ha", s)
    d = (ha - wr).normalized()
    f = V((0, -1, 0)); f = (f - d * f.dot(d)).normalized()      # front, where the thumb is
    n = d.cross(f).normalized()                                  # toward the body: the palm
    if n.x * s > 0:
        n = -n
    q = lambda a, b, c: ha + (f * a + n * b + d * c) * r
    M = Matrix((f, n, d)).transposed().to_4x4()
    palm = ellipsoid("p", (0, 0, 0), (r * 0.98 * b, r * 0.82 * b, r * 0.92 * b), None)
    palm.data.transform(Matrix.Translation(ha) @ M)
    pr = [palm, ellipsoid("f", q(0.12, 0.42 * b, 0.3), (r * 0.66 * b,) * 3, None), ellipsoid("f", q(-0.42, 0.3 * b, 0.3), (r * 0.6 * b,) * 3, None)]
    claws = []
    for i in range(h["n"]):
        a = 0.69 - 1.38 * i / (h["n"] - 1)
        k = (0.95, 1.04, 1.0, 0.86)[i] if h["n"] == 4 else (0.96, 1.04, 0.92)[i]
        P = [q(a, -0.62, 0.3), q(a, -0.46, 0.74 * k), q(a, 0.1, 0.94 * k), q(a, 0.62, 0.68 * k), q(a, 0.7, 0.2), q(a, 0.5, -0.05)]
        pr.append(tube("g", P, [r * w * x for x in (0.74, 1, 1, 1, 1, h["tip"])], None, segs=12))
        if h["knob"]:
            pr += [ellipsoid("k", P[m], (r * h["knob"],) * 3, None) for m in (1, 3)]
        if h["claw"]:
            claws.append(tube("c", [q(a, -0.5, 0.86 * k), q(a, -0.52, 1.14 * k), q(a, -0.3, 1.34 * k)], [r * 0.19, r * 0.14, r * 0.02], None, segs=10))
    if claws:
        C.clay(f"nails{S}", h["claw"], claws, f"hand.{S}", voxel=0.0042, soft=0, lump=0.0, thumbs=0, faces=900, kind="gloss", rough=0.4)
    pr.append(tube("t", [q(0.45, 0.2, -0.6), q(0.8, 0.52, -0.12), q(0.78, 0.86, 0.3), q(0.28, 1.0, 0.5)], [r * x for x in (0.3, 0.33, 0.3, 0.25)], None, segs=12))
    pr.append(tube("w", [lerp(wr, ha, -0.25), ha], [r * 0.52, r * 0.6], None, segs=12))      # the wrist, tucked into the sleeve
    C.clay(f"fist{S}", part, pr, f"hand.{S}", voxel=0.0058, soft=2, lump=0.7, thumbs=1, faces=4200, flat=0)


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
        w = uv_sphere("w", p, r, (1, 0.95, 1.1), 28, 18, white); apply_transform(w); C.add(w, f"ball.{S}")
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
        o = uv_sphere("e", p, r, (1, 0.95, tall), 26, 18, black); apply_transform(o); C.add(o, f"ball.{S}")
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


HEAD_BONES = ("head", "ball", "eye", "lid", "brow", "mouth")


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
    C.clay("petals", "petal", [ellipsoid("p", c + T @ V((math.cos(a) * 0.075, math.sin(a) * 0.075, 0.012)), (0.052, 0.038, 0.016), None, rot=(0.3, 0.28 - 0.35 * math.cos(a) * 0, a)) for a in [2 * math.pi * i / 7 for i in range(7)]], "head", voxel=0.0045, soft=1, lump=0.4, thumbs=0, faces=3000, flat=0)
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
    o = uv_sphere("w", p, r, (1.05, 0.95, 1), 36, 24, white); apply_transform(o); C.add(o, "ball.L")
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
    G = METAL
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


# ------------------------------------------------------------------------------------------------ more shapes
def paws(C, part, claw, L=0.14, w=0.105):
    """bare feet with three clawed toes"""
    for S, s in SIDES:
        an = C.p("an", s)
        toes = [V((an.x + (0.59 * w * k + 0.012) * s, -L - 0.015 + 0.018 * abs(k), 0.05)) for k in (-1, 0, 1)]
        C.clay(f"boot{S}", part, [ellipsoid("f", (an.x + 0.008 * s, -0.045, 0.056), (w, L, 0.056), None)] + [ellipsoid("t", q, (w * 0.42, 0.058, 0.046), None) for q in toes], f"foot.{S}", soft=3, thumbs=3, faces=3000)
        C.clay(f"claw{S}", claw, [tube("c", [q + V((0, -0.035, 0.012)), q + V((0, -0.066, 0.006)), q + V((0, -0.086, -0.012))], [0.019, 0.015, 0.003], None, segs=10) for q in toes], f"foot.{S}", voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=900, kind="gloss", rough=0.4)


def ray(q, d, L, r, bend=(0, 0, 0), flat=1.0, up=(0, 0, 1), tip=0.12):
    """a tapering point: spike, tooth, feather"""
    q, d, b = V(q), V(d).normalized(), V(bend)
    return tube("r", [q - d * r * 0.5, q + d * L * 0.45 + b * 0.35, q + d * L + b], [r, r * 0.82, r * tip], None, segs=9, flat=flat, up=up)


def turns(a, b, r0, r1, n, tilt=0.012):
    """a limb wound with bandage: overlapping turns, every other one tilted the other way"""
    a, b, pr = V(a), V(b), []
    for i in range(n):
        t, h = (i + 0.5) / n, 0.72 / n
        r = r0 + (r1 - r0) * t
        k = V((tilt * (-1) ** i, tilt * 0.8 * (-1) ** (i // 2), 0))
        pr.append(lathe("w", [(0, r * 0.86), (0.14, r * 1.03), (0.86, r * 0.99), (1, r * 0.86)], None, lerp(a, b, t - h) - k, lerp(a, b, t + h) + k, segs=18))
    return pr


def dots(C, name, part, qs, r, bone, **kw):
    """little balls pressed on: rivets, buttons, beads"""
    return C.clay(name, part, [ellipsoid("d", q, (r,) * 3, None, 12, 8) for q in qs], bone, **{**dict(voxel=max(0.0032, r * 0.26), soft=0, lump=0.0, thumbs=0, faces=170 * len(qs)), **kw})


METAL = dict(kind="metal", rough=0.4)


# ------------------------------------------------------------------------------------------------ the odd ones
def hueso():
    """HUESO: a skeleton off to a wedding. Painted sugar-skull face, a sombrero with pompoms, a bow tie, boots."""
    C = Cast("hueso", dict(bone="#dccfb0", dark="#2a1c22", hat="#1f7f86", trim="#e6b23c", band="#c9342c", bow="#c9342c", petal="#e0508a", petal2="#2fa7a0", boot="#8a3b24", sole="#2b2220", teeth="#f6efdc", mouth="#2a1c22"),
             dict(sh=(0.2, 0.01, 0.7), el=(0.335, 0.02, 0.55), wr=(0.39, -0.03, 0.385), ha=(0.403, -0.06, 0.27), hip=(0.092, 0.0, 0.37), kn=(0.108, -0.015, 0.235), an=(0.118, 0.0, 0.09), toe=(0.135, -0.17, 0.04), neck=0.77, top=1.36))
    C.hand = dict(fat=0.19, body=0.84, knob=0.25)
    C.zspine, C.zchest = 0.47, 0.6
    tw = torso_w(C)
    C.clay("spine", "bone", [tube("s", [V((0, 0.045 - 0.02 * math.sin(i / 14 * 3.14), 0.37 + 0.42 * i / 14)) for i in range(15)], [0.046 if i % 2 else 0.032 for i in range(15)], None, segs=12)], tw, voxel=0.006, soft=1, faces=2400)
    C.clay("core", "dark", [ellipsoid("c", (0, 0.01, 0.61), (0.1, 0.066, 0.12), None)], tw, thumbs=0, faces=900)
    C.clay("pelvis", "bone", [ellipsoid("p", (0.085 * s, 0.0, 0.4), (0.08, 0.06, 0.055), None, rot=(0, -0.5 * s, 0)) for s in (1, -1)] + [ellipsoid("m", (0, 0.0, 0.365), (0.085, 0.055, 0.04), None)], "hips", soft=2, thumbs=4, faces=2400)
    pr = []
    for i, (w, d) in enumerate(((0.128, 0.09), (0.16, 0.112), (0.168, 0.118), (0.156, 0.112), (0.126, 0.095))):
        z = 0.722 - 0.05 * i
        pr.append(tube("r", [V((w * math.sin(a), 0.01 - d * math.cos(a), z - 0.022 * math.cos(a))) for a in [2 * math.pi * k / 26 for k in range(26)]], 0.0205, None, segs=10, closed=True))
    pr.append(ellipsoid("st", (0, -0.103, 0.61), (0.036, 0.02, 0.115), None))
    pr += [tube("c", [V((0.01 * s, -0.095, 0.735)), V((0.1 * s, -0.075, 0.755)), C.p("sh", s)], [0.022, 0.02, 0.026], None, segs=10) for s in (1, -1)]
    C.clay("ribs", "bone", pr, tw, voxel=0.0058, soft=1, lump=0.8, thumbs=0, faces=9000, flat=0)
    shaft = lambda a, b, r: [lathe("b", [(0, r * 0.9), (0.08, r * 1.15), (0.24, r * 0.68), (0.5, r * 0.58), (0.76, r * 0.68), (0.92, r * 1.12), (1, r * 0.9)], None, a, b, segs=14), ellipsoid("k", a, (r * 1.2,) * 3, None)]
    for S, s in SIDES:
        P = {k: C.p(k, s) for k in ("sh", "el", "wr", "ha", "hip", "kn", "an")}
        for nm, a, b, r, bn in (("ua", "sh", "el", 0.05, "upperarm"), ("fa", "el", "wr", 0.047, "forearm"), ("th", "hip", "kn", 0.052, "thigh"), ("sn", "kn", "an", 0.048, "shin")):
            C.clay(nm + S, "bone", shaft(P[a], P[b], r), f"{bn}.{S}", voxel=0.0058, soft=1, thumbs=2, faces=1900)
        fist(C, S, s, 0.108, "bone")
    boots(C, 0.08, 0.17, top=0.25, cuff="band")
    y = -0.115
    C.clay("bow", "bow", [ellipsoid("k", (0, y - 0.03, 0.765), (0.028, 0.026, 0.03), None)] + [lathe("w", [(0, 0.02), (0.4, 0.04), (0.9, 0.062, 0.03), (1, 0.05, 0.022)], None, (0.01 * s, y - 0.02, 0.765), (0.125 * s, y - 0.012, 0.765), segs=14) for s in (1, -1)], "chest", voxel=0.0055, soft=1, thumbs=2, faces=2200)
    H = head(C, (0, 0.0, 1.0), (0.198, 0.192, 0.182), [ellipsoid("j", (0, -0.065, 0.86), (0.128, 0.115, 0.066), None), ellipsoid("m", (0, -0.075, 0.905), (0.12, 0.11, 0.06), None)] + [ellipsoid("z", (0.115 * s, -0.115, 0.925), (0.055, 0.05, 0.034), None) for s in (1, -1)], part="bone", soft=5)
    ov = lambda cx, cz, a, b: (lambda x: cz + b * max(0.0, 1 - ((x - cx) / a) ** 2) ** 0.5, lambda x: cz - b * max(0.0, 1 - ((x - cx) / a) ** 2) ** 0.5)
    for S, s in SIDES:
        t, b = ov(0.08 * s, 0.99, 0.068, 0.068)
        C.clay(f"socket{S}", "dark", [patch("s", C.face, 0.08 * s - 0.068, 0.08 * s + 0.068, t, b, -0.002, 0.008)], "head", voxel=0.005, soft=1, lump=0.1, thumbs=0, faces=1500)
        qs = [C.face.front(0.08 * s + 0.083 * math.sin(a), 0.99 + 0.083 * math.cos(a), 0.0) for a in [2 * math.pi * i / 14 for i in range(14)]]
        dots(C, f"petA{S}", "petal", qs[::2], 0.0145, "head"); dots(C, f"petB{S}", "petal2", qs[1::2], 0.0145, "head")
    eyes(C, 0.08, 0.988, 0.048, iris="#d8662c", lid="bone", tilt=15, cover=0.34, out=0.4)
    C.clay("nose", "dark", [ellipsoid("n", C.face.front(0.013 * s, 0.916, 0.0), (0.013, 0.01, 0.024), None, rot=(0, -0.35 * s, 0)) for s in (1, -1)], "head", voxel=0.004, soft=0, lump=0.1, thumbs=0, faces=500)
    brows(C, "petal2", (0.02, 1.078), (0.14, 1.112), 0.014, mid=0.008, off=0.008)
    grin(C, 0.858, 0.092, 0.05, 0.016)
    dots(C, "chin", "petal", [C.face.front(x, z, 0) for x, z in ((0, 0.808), (-0.022, 0.815), (0.022, 0.815))], 0.0095, "mouth")
    # the sombrero
    T = Matrix.Translation((0, 0.02, 1.105)) @ Euler((math.radians(-7), math.radians(5), 0)).to_matrix().to_4x4()
    def put(o):
        o.data.transform(T); return o
    hat = put(lathe("h", [(0.1, 0.13), (0.0, 0.2), (0.03, 0.3), (0.19, 0.352), (0.27, 0.355), (0.22, 0.32), (0.1, 0.25), (0.13, 0.19), (0.3, 0.165), (0.62, 0.142), (0.88, 0.115), (1, 0.05)], None, (0, 0, 0), (0, 0, 0.27), segs=36))
    C.clay("hat", "hat", [hat], "head", voxel=0.0075, soft=2, lump=1.2, thumbs=10, faces=7500)
    ring = lambda r, z, t, n=40: put(tube("r", [V((r * math.cos(a), r * math.sin(a), z)) for a in [2 * math.pi * i / n for i in range(n)]], t, None, segs=10, closed=True))
    C.clay("hattrim", "trim", [ring(0.356, 0.068, 0.0135), ring(0.262, 0.036, 0.008)], "head", voxel=0.005, soft=1, lump=0.4, thumbs=0, faces=3600)
    C.clay("hatband", "band", [ring(0.177, 0.058, 0.019), ring(0.17, 0.085, 0.016)], "head", voxel=0.0055, soft=2, lump=0.4, thumbs=0, faces=2200)
    dots(C, "poms", "band", [T @ V((0.362 * math.cos(a), 0.362 * math.sin(a), 0.04)) for a in [2 * math.pi * (i + 0.5) / 18 for i in range(18)]], 0.0185, "head", lump=0.8)
    return C


def croco():
    """CROCO: all jaw. A crocodile in purple shorts with a neckerchief, a thick tail and too many teeth."""
    C = Cast("croco", dict(skin="#6f9a3a", belly="#e6d59a", ridge="#46702c", trunks="#7a48b8", claw="#efe6cf", teeth="#f8f2e0", mouth="#7a2430", scarf="#e2702a", nostril="#33431f"),
             dict(sh=(0.262, 0.0, 0.655), el=(0.395, 0.02, 0.5), wr=(0.45, -0.03, 0.34), ha=(0.465, -0.06, 0.22), hip=(0.13, 0.0, 0.28), kn=(0.142, -0.012, 0.18), an=(0.15, 0.0, 0.085), toe=(0.165, -0.16, 0.04), neck=0.76, top=1.13))
    C.hand = dict(n=3, fat=0.37, claw="claw")
    torso(C, [(0.17, 0.13, 0.13), (0.24, 0.225, 0.205), (0.35, 0.272, 0.245, -0.01), (0.48, 0.268, 0.238, -0.01), (0.6, 0.246, 0.2), (0.7, 0.215, 0.168), (0.79, 0.14, 0.13), (0.85, 0.1, 0.1)])
    wd = lambda z: 0.165 * max(0.05, 1 - ((z - 0.5) / 0.28) ** 2) ** 0.5
    C.clay("belly", "belly", [tube("b", [C.body.front(wd(z) * k / 5, z, -0.012) for k in range(-5, 6)], [0.034 * (0.55 + 0.45 * (1 - (k / 5) ** 4)) for k in range(-5, 6)], None, segs=12) for z in [0.33 + 0.053 * i for i in range(8)]], torso_w(C), voxel=0.0068, soft=1, lump=0.9, thumbs=6, faces=6500)
    arms(C, (0.115, 0.094, 0.078, 0.094, 0.078), cuff=None, fist_r=0.128)
    legs(C, (0.108, 0.088, 0.084)); paws(C, "skin", "claw")
    trunks(C, [(0.185, 0.12, 0.12), (0.21, 0.205, 0.185), (0.28, 0.268, 0.243), (0.35, 0.285, 0.258, -0.01), (0.372, 0.28, 0.254, -0.01)], 0.124, 0.6)
    tl = [V(q) for q in ((0, 0.13, 0.33), (0, 0.27, 0.24), (0.02, 0.4, 0.15), (0.09, 0.5, 0.1), (0.19, 0.55, 0.12))]
    C.clay("tail", "skin", [tube("t", tl, [0.15, 0.118, 0.085, 0.056, 0.014], None, segs=18, level=2)], "hips", thumbs=6, faces=3800)
    TL = Surf(C.parts[-1][0])
    sp = [(C.body.back(0, z), V((0, 1, 0.35))) for z in (0.72, 0.62, 0.52, 0.42)] + [(TL.cast(lerp(tl[i], tl[i + 1], t) + V((0, 0, 0.6)), (0, 0, -1), 0), V((0, 0.35, 1))) for i, t in ((0, 0.75), (1, 0.35), (1, 0.95), (2, 0.6), (3, 0.3))]
    C.clay("spikes", "ridge", [ray(q, d, 0.075 - 0.004 * i, 0.034 - 0.0022 * i) for i, (q, d) in enumerate(sp)], lambda p, w=torso_w(C): w(p) if p.z > 0.38 and p.y < 0.3 else {"hips": 1}, voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=2800)
    # the head: skull, eye bumps, a long flat snout
    H = head(C, (0, 0.01, 0.935), (0.175, 0.165, 0.13), [tube("s", [V((0, -0.06, 0.925)), V((0, -0.2, 0.915)), V((0, -0.33, 0.905)), V((0, -0.4, 0.905))], [0.15, 0.122, 0.112, 0.09], None, segs=20, flat=0.56, level=2)] +
             [ellipsoid("e", (0.086 * s, -0.06, 1.045), (0.07, 0.07, 0.066), None) for s in (1, -1)] + [ellipsoid("n", (0.045 * s, -0.4, 0.952), (0.034, 0.036, 0.026), None) for s in (1, -1)], soft=5)
    jaw = lambda p: (lambda t: {"mouth": 0.75 * t, "head": 1 - 0.75 * t})(smooth(-0.05, -0.2, p.y))
    C.mouth = (V((0, -0.3, 0.855)), 0.1)
    C.clay("maw", "mouth", [tube("m", [V((0, -0.05, 0.858)), V((0, -0.2, 0.858)), V((0, -0.38, 0.858))], [0.13, 0.104, 0.082], None, segs=18, flat=0.3, level=2)], jaw, soft=1, lump=0.2, thumbs=0, faces=1300)
    C.clay("jaw", "skin", [tube("j", [V((0, 0.02, 0.83)), V((0, -0.18, 0.815)), V((0, -0.3, 0.815)), V((0, -0.375, 0.82))], [0.14, 0.114, 0.102, 0.082], None, segs=20, flat=0.36, level=2)], jaw, thumbs=5, faces=3400)
    JW = Surf(C.parts[-1][0])
    C.clay("jawb", "belly", [tube("j", [V((0, 0.0, 0.798)), V((0, -0.2, 0.788)), V((0, -0.34, 0.795))], [0.11, 0.092, 0.07], None, segs=16, flat=0.3, level=2)], jaw, thumbs=2, faces=1500)
    up, lo = [], []
    for s in (1, -1):
        for i, yy in enumerate((-0.15, -0.205, -0.26, -0.315, -0.365)):
            q = C.face.cast((s, yy, 0.885), (-s, 0, 0), -0.014)
            up.append(ray(q, (0.12 * s, 0, -1), 0.058 if i % 2 else 0.044, 0.0165))
            q = JW.cast((s, yy + 0.028, 0.828), (-s, 0, 0), -0.014)
            if i: lo.append(ray(q, (0.12 * s, 0, 1), 0.042, 0.0135))
    for x in (-0.045, 0.0, 0.045):
        up.append(ray(C.face.front(x, 0.885, -0.016), (0, -0.1, -1), 0.046, 0.0155))
    C.clay("teethU", "teeth", up, "head", voxel=0.0042, soft=0, lump=0.0, thumbs=0, faces=2600, kind="gloss", rough=0.35)
    C.clay("teethL", "teeth", lo, jaw, voxel=0.0042, soft=0, lump=0.0, thumbs=0, faces=1600, kind="gloss", rough=0.35)
    C.clay("nostril", "nostril", [ellipsoid("n", C.face.front(0.047 * s, 0.955, 0.001), (0.012, 0.007, 0.01), None) for s in (1, -1)], "head", voxel=0.0035, soft=0, lump=0.0, thumbs=0, faces=300)
    eyes(C, 0.086, 1.06, 0.056, iris="#e6b91f", tilt=17, cover=0.34, out=0.35)
    brows(C, "ridge", (0.042, 1.078), (0.132, 1.086), 0.021, mid=0.012, off=0.036)
    C.clay("bumps", "ridge", [ellipsoid("b", C.face.cast((x, y, 2), (0, 0, -1), -0.004), (0.022, 0.024, 0.014), None) for x, y in ((0.05, -0.2), (-0.05, -0.2), (0.04, -0.27), (-0.04, -0.27), (0, -0.235), (0, -0.16))] + [ray(C.face.back(0, z), (0, 1, 0.5), 0.06, 0.03) for z in (0.9, 1.0)], "head", voxel=0.0048, soft=1, lump=0.3, thumbs=0, faces=1700)
    ring = C.body.ring(0.765, 0.018, 36, tilt=-0.02)
    k = C.body.front(0, 0.735, 0.03)
    C.clay("scarf", "scarf", [tube("s", ring, 0.034, None, segs=12, closed=True), ellipsoid("k", k, (0.036, 0.03, 0.034), None)] + [ray(k, (0.35 * s, -0.25, -1), 0.13, 0.034, flat=0.5, up=(0, 1, 0), tip=0.5) for s in (1, -1)], "chest", soft=2, thumbs=4, faces=3000)
    return C


def gallo():
    """GALLO: a fighting cock the shape of an egg. Comb like a crown, sickle tail, a beak that has opinions."""
    C = Cast("gallo", dict(body="#d9cbab", hackle="#e09a2c", tail="#1f6f78", tail2="#b8322c", comb="#d2322a", beak="#eeb12e", leg="#e0982a", claw="#5a4632", brow="#b8702a", mouth="#5a1c1c"),
             dict(sh=(0.238, 0.02, 0.655), el=(0.37, 0.04, 0.505), wr=(0.428, -0.02, 0.345), ha=(0.443, -0.05, 0.225), hip=(0.105, 0.02, 0.3), kn=(0.115, 0.0, 0.2), an=(0.12, 0.01, 0.06), toe=(0.13, -0.15, 0.03), neck=0.77, top=1.2))
    C.hand = dict(n=3, fat=0.38, tip=0.2, body=0.92)
    torso(C, [(0.2, 0.12, 0.13, 0.02), (0.27, 0.23, 0.232, 0.02), (0.4, 0.278, 0.272), (0.52, 0.262, 0.252, -0.012), (0.64, 0.202, 0.2, -0.01), (0.74, 0.142, 0.142), (0.82, 0.112, 0.112)], part="body")
    ring = lambda sf, z: lambda t: (sf.polar(2 * math.pi * t, z, 0.0), V((math.sin(2 * math.pi * t), -math.cos(2 * math.pi * t), 0)))
    pr = []
    for j, (z, n) in enumerate(((0.3, 20), (0.38, 21), (0.46, 20), (0.54, 18))):
        pr += tufts(ring(C.body, z), n, 0.075, 0.05, 0.5 * (j % 2), out=0.01, jitter=0.004)
    C.clay("down", "body", pr, torso_w(C), voxel=0.0076, soft=2, lump=0.6, thumbs=0, faces=9500)
    H = head(C, (0, -0.015, 1.0), (0.142, 0.145, 0.15), [vlathe("n", [(0.78, 0.13, 0.13), (0.86, 0.128, 0.128), (0.95, 0.13, 0.13)], None, segs=24)], part="body")
    pr = []
    for j, (z, n, L) in enumerate(((0.875, 15, 0.15), (0.92, 14, 0.12))):
        pr += tufts(ring(C.face, z), n, L, 0.036, 0.5 * j, out=0.055)
    C.clay("hackle", "hackle", pr, "neck", voxel=0.0068, soft=1, lump=0.5, thumbs=0, faces=7000)
    arms(C, (0.105, 0.088, 0.072, 0.084, 0.07), part="body", cuff=None, fist_r=0.122, fist_part="hackle")
    for S, s in SIDES:
        sh, el, wr = (C.p(k, s) for k in ("sh", "el", "wr"))
        for nm, a, b, bone, part in (("wingA", sh, el, "upperarm", "hackle"), ("wingB", el, wr, "forearm", "tail")):
            C.clay(nm + S, part, [ray(lerp(a, b, t) + V((0.03 * s, 0.03, 0)), (0.55 * s, 0.75, -0.5), 0.15 + 0.035 * t, 0.036, (0, 0.0, -0.03), flat=0.55, up=(1, 0, 0.4), tip=0.35) for t in (0.1, 0.38, 0.66, 0.94)], f"{bone}.{S}", voxel=0.0062, soft=1, lump=0.5, thumbs=0, faces=2200)
        hp, kn, an = (C.p(k, s) for k in ("hip", "kn", "an"))
        C.clay(f"thigh{S}", "body", [ellipsoid("t", lerp(hp, kn, 0.35), (0.1, 0.105, 0.09), None)] + tufts(lambda t: (lerp(hp, kn, 0.6) + V((math.cos(2 * math.pi * t) * 0.07, math.sin(2 * math.pi * t) * 0.07, 0)), V((math.cos(2 * math.pi * t), math.sin(2 * math.pi * t), 0))), 10, 0.05, 0.032, out=0.02), f"thigh.{S}", soft=1, thumbs=0, faces=2200)
        C.clay(f"shank{S}", "leg", [tube("s", [lerp(kn, an, i / 8) for i in range(9)], [0.038 if i % 2 else 0.031 for i in range(9)], None, segs=12), ellipsoid("k", kn, (0.042,) * 3, None)], f"shin.{S}", voxel=0.0055, soft=0, thumbs=0, faces=1200)
        toes = [(V((0.09 * k * s + 0.01 * s, -0.17 + 0.03 * abs(k), 0)), k) for k in (-1, 0, 1)] + [(V((0, 0.12, 0)), 2)]
        C.clay(f"boot{S}", "leg", [ellipsoid("f", (an.x, 0.0, 0.045), (0.055, 0.06, 0.042), None)] + [tube("t", [V((an.x, 0.0, 0.045)), V((an.x, 0, 0.05)) + q * 0.5, V((an.x, 0, 0.03)) + q * 0.95], [0.034, 0.031, 0.024], None, segs=12) for q, k in toes], f"foot.{S}", voxel=0.006, soft=1, thumbs=1, faces=2400)
        C.clay(f"claw{S}", "claw", [ray(V((an.x, 0, 0.032)) + q * 0.95, V((q.x, q.y, -0.03)), 0.05, 0.017) for q, k in toes], f"foot.{S}", voxel=0.004, soft=0, lump=0.0, thumbs=0, faces=800, kind="gloss", rough=0.4)
    for part, ks in (("tail", (-3, -1, 1, 3)), ("tail2", (-2, 0, 2))):
        pr = []
        for k in ks:
            x, u = k / 3, 1 - 0.1 * abs(k)
            b = V((0.045 * x, 0.2, 0.4))
            pr.append(tube("f", [b, b + V((0.07 * x, 0.12, 0.16 * u)), b + V((0.18 * x, 0.2, 0.38 * u)), b + V((0.29 * x, 0.3, 0.44 * u)), b + V((0.38 * x, 0.38, 0.32 * u))], [0.045, 0.06, 0.066, 0.056, 0.016], None, segs=12, flat=0.5, up=(1, 0, 0)))
        C.clay(part, part, pr, "hips", voxel=0.0065, soft=1, lump=0.7, thumbs=4, faces=3600)
    C.clay("comb", "comb", [ellipsoid("c", (0, y, z), (0.026, 0.036, h), None, rot=(r, 0, 0)) for y, z, h, r in ((-0.125, 1.12, 0.055, 0.5), (-0.075, 1.17, 0.075, 0.25), (-0.012, 1.195, 0.085, 0.0), (0.052, 1.178, 0.075, -0.3), (0.108, 1.13, 0.06, -0.65))], "head", voxel=0.0058, soft=2, lump=1.0, thumbs=4, faces=2600)
    y = C.face.front(0, 0.975).y
    C.clay("beak", "beak", [tube("b", [V((0, y + 0.04, 0.985)), V((0, y - 0.04, 0.985)), V((0, y - 0.11, 0.963)), V((0, y - 0.145, 0.925))], [0.066, 0.056, 0.034, 0.008], None, segs=16, flat=0.8)], "head", voxel=0.0055, soft=1, lump=0.5, thumbs=1, faces=1700)
    C.mouth = (V((0, y - 0.03, 0.928)), 0.055)
    jw = {"mouth": 0.8, "head": 0.2}
    C.clay("tongue", "mouth", [tube("b", [V((0, y + 0.04, 0.945)), V((0, y - 0.075, 0.94))], [0.05, 0.024], None, segs=12, flat=0.5)], lambda p: jw, voxel=0.005, soft=1, lump=0.1, thumbs=0, faces=600)
    C.clay("beakL", "beak", [tube("b", [V((0, y + 0.04, 0.92)), V((0, y - 0.03, 0.916)), V((0, y - 0.095, 0.918))], [0.05, 0.04, 0.012], None, segs=14, flat=0.6)], lambda p: jw, voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=1000)
    C.clay("wattle", "comb", [ellipsoid("w", (0.03 * s, y - 0.006, 0.852), (0.03, 0.022, 0.056), None, rot=(0, 0.12 * s, 0)) for s in (1, -1)], lambda p: {"mouth": 0.5, "head": 0.5}, voxel=0.0055, soft=1, thumbs=2, faces=1300)
    eyes(C, 0.076, 1.045, 0.052, iris="#d8742a", lid="body", tilt=20, cover=0.35, out=0.36)
    brows(C, "brow", (0.02, 1.1), (0.13, 1.132), 0.0165, mid=0.004, off=0.014)
    return C


def hongo():
    """HONGO: a wizard who is mostly hat, and the hat is a toadstool. Sleepy eyes, a beard to the belt."""
    C = Cast("hongo", dict(skin="#ecd3ac", cap="#cf3a2c", spot="#e4d9c0", gill="#e8cfa4", robe="#6a4a9c", rope="#d9a63a", beard="#d6d0c2", boot="#5a3826", sole="#2b2220", nose="#dc8f72", mouth="#3a1414", star="#efc53c"),
             dict(sh=(0.2, 0.0, 0.585), el=(0.335, 0.02, 0.445), wr=(0.397, -0.03, 0.3), ha=(0.415, -0.06, 0.19), hip=(0.09, 0.0, 0.26), kn=(0.1, -0.01, 0.17), an=(0.108, 0.0, 0.08), toe=(0.12, -0.14, 0.04), neck=0.67, top=1.24))
    C.hand = dict(fat=0.25, body=0.92)
    torso(C, [(0.125, 0.12, 0.11), (0.135, 0.225, 0.2), (0.18, 0.24, 0.215), (0.3, 0.222, 0.198), (0.45, 0.204, 0.175), (0.58, 0.175, 0.15), (0.67, 0.115, 0.105)], [tube("f", [V((0.2 * math.sin(a), -0.18 * math.cos(a), 0.14)), V((0.2 * math.sin(a), -0.17 * math.cos(a), 0.3))], [0.045, 0.02], None, segs=8) for a in [2 * math.pi * i / 11 for i in range(11)]], part="robe", soft=4)
    belt(C, 0.37, 0.024, part="rope", plate=None, off=0.006)
    k = C.body.front(0.1, 0.365, 0.02)
    C.clay("ropeend", "rope", [ellipsoid("k", k, (0.026,) * 3, None)] + [tube("r", [k, k + V((x, -0.02, -0.07)), k + V((x * 1.6, 0.0, -0.13))], [0.013, 0.013, 0.02], None, segs=8) for x in (0.02, -0.015)], "hips", voxel=0.005, soft=1, thumbs=0, faces=1100)
    C.clay("stars", "star", star(C.body.front(-0.13, 0.24, 0.0), 0.034, 0.01) + star(C.body.front(0.145, 0.225, 0.0), 0.026, 0.01) + star(C.body.back(0.02, 0.4, 0.0), 0.06, 0.014), torso_w(C), voxel=0.0042, soft=0, lump=0.2, thumbs=0, faces=1600)
    arms(C, (0.098, 0.084, 0.078, 0.086, 0.07), part="robe", cuff=None, fist_r=0.115)
    for S, s in SIDES:
        el, wr = C.p("el", s), C.p("wr", s)
        C.clay(f"cuff{S}", "robe", [lathe("c", [(0, 0.075), (0.6, 0.108), (0.95, 0.128), (1, 0.105)], None, lerp(el, wr, 0.4), lerp(el, wr, 1.02), segs=22)], f"forearm.{S}", soft=2, thumbs=3, faces=1700)
        C.clay(f"hem{S}", "rope", [tube("r", [lerp(el, wr, 0.99) + V((math.cos(a) * 0.12, math.sin(a) * 0.12, 0)) - (wr - el).normalized() * (V((math.cos(a) * 0.12, math.sin(a) * 0.12, 0)).dot((wr - el).normalized())) for a in [2 * math.pi * i / 24 for i in range(24)]], 0.013, None, segs=8, closed=True)], f"forearm.{S}", voxel=0.005, soft=1, lump=0.3, thumbs=0, faces=1000)
    legs(C, (0.075, 0.062, 0.062)); boots(C, 0.085, 0.14, top=0.2)
    H = head(C, (0, -0.01, 0.83), (0.192, 0.18, 0.18), [vlathe("n", [(0.66, 0.12, 0.11), (0.74, 0.165, 0.15)], None, segs=20)])
    T = Matrix.Translation((0, 0.012, 0.93)) @ Euler((math.radians(-9), math.radians(-6), 0)).to_matrix().to_4x4()
    def put(o):
        o.data.transform(T); return o
    C.clay("cap", "cap", [put(lathe("c", [(0.2, 0.12), (0.1, 0.25), (0.0, 0.335), (0.08, 0.362), (0.24, 0.355), (0.46, 0.312), (0.68, 0.236), (0.87, 0.14), (1, 0.03)], None, (0, 0, 0), (0, 0, 0.31), segs=36))], "head", voxel=0.0085, soft=4, lump=2.2, thumbs=16, faces=7500)
    CP = Surf(C.parts[-1][0])
    C.clay("gills", "gill", [put(tube("g", [V((0.15 * math.cos(a), 0.15 * math.sin(a), 0.03)), V((0.24 * math.cos(a), 0.24 * math.sin(a), 0.016)), V((0.325 * math.cos(a), 0.325 * math.sin(a), 0.006))], [0.02, 0.022, 0.012], None, segs=8)) for a in [2 * math.pi * i / 30 for i in range(30)]], "head", voxel=0.0058, soft=0, lump=0.3, thumbs=0, faces=6000)
    pr = []
    for a, el_, r in ((0.35, 0.55, 0.062), (-0.75, 0.42, 0.05), (1.45, 0.4, 0.056), (-0.12, 1.12, 0.055), (2.5, 0.6, 0.062), (-1.75, 0.65, 0.058), (-2.7, 0.35, 0.05), (0.85, 0.95, 0.036), (-0.3, 0.22, 0.032), (3.3, 1.0, 0.045), (2.0, 0.2, 0.034), (0.95, 0.18, 0.034)):
        d = V((math.sin(a) * math.cos(el_), -math.cos(a) * math.cos(el_), math.sin(el_)))
        o = V((0, 0.012, 0.95)); q = CP.cast(o + d * 1.2, -d, 0.0)
        e = ellipsoid("s", (0, 0, 0), (r, r * 0.94, r * 0.32), None, 24, 12); e.data.transform(Matrix.Translation(q) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); pr.append(e)
    C.clay("spots", "spot", pr, "head", voxel=0.0055, soft=1, lump=0.8, thumbs=6, faces=5200)
    eyes(C, 0.072, 0.865, 0.054, iris="#3a7ab8", tilt=4, cover=0.44, out=0.4)
    nose(C, 0.8, 0.044, part="nose", wide=1.05)
    # a mouth under the moustache, then the beard: combed locks, long in the middle
    grin(C, 0.735, 0.05, 0.036, 0.004, teeth=False)
    fall = lambda p: (lambda t: {"mouth": 0.35 * (1 - t), "head": 0.65 * (1 - t), "chest": t})(smooth(0.68, 0.45, p.z))
    pr = []
    for i in range(-5, 6):
        x = i / 5
        q = C.face.front(0.155 * x, 0.722 + 0.075 * x * x, 0.004)
        L = 0.34 * (1 - 0.62 * x * x)
        pr.append(tube("b", [q + V((0, 0.02, 0.02)), q + V((0.02 * x, -0.045, -L * 0.3)), V((q.x * 0.95, min(q.y, C.body.front(q.x * 0.8, max(0.4, q.z - L * 0.7)).y) - 0.035, q.z - L * 0.68)), V((q.x * 0.55, C.body.front(q.x * 0.5, max(0.36, q.z - L)).y - 0.045, q.z - L))], [0.027, 0.0265, 0.022, 0.006], None, segs=10))
    pr.append(ellipsoid("i", (0, C.face.front(0, 0.7).y + 0.012, 0.66), (0.14, 0.035, 0.09), None))
    C.clay("beard", "beard", pr, fall, voxel=0.0055, soft=0, flat=0, lump=0.5, thumbs=0, faces=6500)
    pr = []
    for s in (1, -1):
        for u in (0, 1, 2):
            pr.append(tube("m", [C.face.front(x * s, z - 0.017 * u, o) for x, z, o in ((0.006, 0.778, 0.022), (0.05, 0.772, 0.032), (0.105, 0.752, 0.03), (0.15 - 0.012 * u, 0.722, 0.022))], [0.016, 0.021, 0.018, 0.005], None, segs=9))
    C.clay("tache", "beard", pr, lambda p: (lambda t: {"head": 1 - t, ("mouth.L" if p.x > 0 else "mouth.R"): t})(0.6 * smooth(0.03, 0.14, abs(p.x))), voxel=0.0046, soft=1, lump=0.3, thumbs=0, faces=2600)
    brows(C, "beard", (0.014, 0.925), (0.15, 0.922), 0.022, mid=0.008, off=0.022, strands=2)
    return C


def pulpo():
    """PULPO: an octopus who took over the ship. A tentacle beard, coiled fists, a tricorn and an admiral's coat."""
    C = Cast("pulpo", dict(skin="#dd6a4c", spot="#b8443a", sucker="#f2cdb0", coat="#2f5a94", trim="#e6b23c", shirt="#efe6cf", hat="#5a2a38", feather="#f2ead6", pants="#efe6cf", boot="#6a3a24", sole="#2b2220", belt="#4a2c20", gold="#e6b23c", stone="#2fa7a0", mouth="#3a1018"),
             dict(sh=(0.245, 0.01, 0.665), el=(0.38, 0.02, 0.51), wr=(0.435, -0.03, 0.35), ha=(0.45, -0.06, 0.235), hip=(0.105, 0.0, 0.31), kn=(0.115, -0.012, 0.2), an=(0.12, 0.0, 0.09), toe=(0.135, -0.16, 0.04), neck=0.755, top=1.3))
    torso(C, [(0.185, 0.14, 0.13), (0.195, 0.23, 0.2), (0.26, 0.23, 0.2), (0.38, 0.212, 0.185), (0.5, 0.226, 0.182), (0.62, 0.242, 0.176), (0.71, 0.2, 0.15), (0.79, 0.11, 0.1)], part="coat", soft=5)
    tw = torso_w(C)
    ed = lambda z: 0.035 + 0.05 * smooth(0.36, 0.74, z) + 0.05 * smooth(0.36, 0.2, z)
    N = 26
    vs = [[C.body.front(ed(z) * k / 4, z, 0.002) for k in range(-4, 5)] for z in [0.2 + 0.54 * i / N for i in range(N + 1)]]
    C.clay("shirt", "shirt", [tube("v", [C.body.front(ed(z) * k, z, -0.004) for z in [0.215 + 0.52 * i / N for i in range(N + 1)]], 0.022, None, segs=8) for k in (-0.75, -0.25, 0.25, 0.75)], tw, soft=4, thumbs=2, faces=2600)
    for S, s in SIDES:
        C.clay(f"lapel{S}", "trim", [tube("l", [C.body.front(s * (ed(z) + 0.012), z, 0.006) for z in [0.205 + 0.535 * i / 20 for i in range(21)]], 0.0165, None, segs=10)], tw, voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=1300)
        dots(C, f"button{S}", "trim", [C.body.front(s * (ed(z) + 0.05), z, 0.003) for z in (0.45, 0.53, 0.61, 0.69)], 0.0175, tw, kind="gloss", rough=0.35)
        sh, el, wr, ha = (C.p(k, s) for k in ("sh", "el", "wr", "ha"))
        C.clay(f"epaulette{S}", "trim", [ellipsoid("e", sh + V((0.015 * s, 0, 0.062)), (0.108, 0.104, 0.05), None)] + tufts(lambda t: (sh + V((0.015 * s + math.cos(2 * math.pi * t) * 0.092, math.sin(2 * math.pi * t) * 0.09, 0.05)), V((math.cos(2 * math.pi * t), math.sin(2 * math.pi * t), 0))), 14, 0.06, 0.02, out=0.012, jitter=0.002), f"upperarm.{S}", voxel=0.0055, soft=1, lump=0.5, thumbs=2, faces=3000)
        C.clay(f"cuff{S}", "trim", [lathe("c", [(0, 0.085), (0.15, 0.108), (0.85, 0.122), (1, 0.1)], None, lerp(el, wr, 0.58), lerp(el, wr, 1.0), segs=22)], f"forearm.{S}", soft=2, thumbs=2, faces=1500)
        # the fist: a tentacle coiled up tight, suckers out
        co = lambda a, k=0.0: ha + V((math.cos(a) * s, -0.012 - k * 0.4, math.sin(a))) * 1.0
        pts, rad, suck = [], [], []
        for i in range(27):
            t = i / 26; a = math.pi * 0.5 + t * 3.6 * math.pi; r = 0.094 * (1 - t) ** 0.8 + 0.002
            pts.append(ha + V((math.cos(a) * r * s, -0.045 - 0.075 * t, math.sin(a) * r))); rad.append(0.034 * (1 - t) + 0.02)
            if i % 2 == 0 and t < 0.55:
                suck.append(pts[-1] + V((math.cos(a) * s * 0.3, -0.95, math.sin(a) * 0.3)).normalized() * rad[-1] * 0.97)
        C.clay(f"fist{S}", "skin", [tube("c", pts, rad, None, segs=14), ellipsoid("p", ha + V((0, 0.02, 0)), (0.112, 0.08, 0.112), None), tube("w", [wr, ha + V((0, 0, 0.03))], [0.07, 0.08], None, segs=14)], f"hand.{S}", voxel=0.0055, soft=1, lump=0.6, thumbs=0, faces=5200, flat=0)
        dots(C, f"suck{S}", "sucker", suck, 0.0145, f"hand.{S}")
    arms(C, (0.102, 0.086, 0.074, 0.086, 0.072), part="coat", cuff=None, fist_r=0)
    belt(C, 0.36, 0.034, pw=0.07, ph=0.055, stone="stone", off=0.014)
    legs(C, (0.088, 0.072, 0.07), part="pants"); boots(C, 0.094, 0.165, top=0.15, cuff="belt")
    H = head(C, (0, 0.03, 1.06), (0.205, 0.205, 0.19), [ellipsoid("f", (0, -0.02, 0.91), (0.178, 0.172, 0.125), None)], soft=8)
    C.clay("spots", "spot", [ellipsoid("s", C.face.polar(a, z, -0.024 * k, (0, C.hc.y)), (0.042 * k, 0.042 * k, 0.034 * k), None) for a, z, k in ((1.5, 1.06, 1), (1.9, 0.98, 0.7), (-1.5, 1.03, 1), (-2.0, 1.08, 0.8), (2.6, 1.05, 1.1), (3.3, 0.96, 1.2), (-2.6, 0.95, 0.8), (1.2, 0.92, 0.6), (-1.25, 0.93, 0.7))], "head", voxel=0.0052, soft=1, lump=0.3, thumbs=0, faces=2600)
    eyes(C, 0.085, 0.978, 0.063, iris="#e0a62c", tilt=12, cover=0.38, out=0.38)
    brows(C, "spot", (0.018, 1.052), (0.155, 1.082), 0.021, mid=0.006, off=0.03)
    grin(C, 0.875, 0.066, 0.036, -0.004, teeth=False)
    pr, suck = [], []
    for i in range(7):
        x = (i - 3) / 3
        q = C.face.front(0.135 * x, 0.842 + 0.024 * x * x, -0.008); L = 0.21 - 0.05 * abs(x) + 0.02 * (i % 2); c = 1 if x > 0 else -1 if x < 0 else 0.6
        P = [q, q + V((0.02 * x, -0.055, -0.3 * L)), q + V((0.06 * x, -0.06, -0.72 * L)), q + V((0.11 * x + 0.01 * c, -0.075, -L)), q + V((0.11 * x + 0.05 * c, -0.095, -0.93 * L)), q + V((0.11 * x + 0.055 * c, -0.095, -0.76 * L))]
        pr.append(tube("t", P, [0.038, 0.035, 0.027, 0.021, 0.016, 0.007], None, segs=12, level=2))
        suck += [lerp(P[1], P[2], t) + V((0, -r, 0)) for t, r in ((0.1, 0.034), (0.5, 0.03), (0.9, 0.026))]
    fall = lambda p: (lambda t: {"head": 1 - t, "mouth": t})(0.65 * smooth(0.87, 0.78, p.z))
    C.clay("tentacles", "skin", pr, fall, voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=6500)
    dots(C, "tsuck", "sucker", suck, 0.0105, fall)
    # tricorn: a brim turned up on three sides, points to the front and the back corners
    T = Matrix.Translation((0, 0.025, 1.115)) @ Euler((math.radians(-6), math.radians(4), 0)).to_matrix().to_4x4()
    n, m = 72, 8
    def brim(a, t):
        c = 0.5 + 0.5 * math.cos(3 * a)                     # 1 at the three points (front first), 0 at the turned-up sides
        r = 0.175 + (0.155 + 0.035 * c - 0.05 * (1 - c)) * t
        return T @ V((math.sin(a) * r, -math.cos(a) * r, 0.02 + 0.02 * c * t + 0.15 * (1 - c) * t ** 1.5))
    me = bpy.data.meshes.new("b"); me.from_pydata([tuple(brim(2 * math.pi * i / n, j / m)) for i in range(n) for j in range(m + 1)], [], [(i * (m + 1) + j, ((i + 1) % n) * (m + 1) + j, ((i + 1) % n) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]); me.update()
    b = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(b); so = b.modifiers.new("s", 'SOLIDIFY'); so.thickness = 0.026; so.offset = 0; clay_lib._apply_all(b)
    cr = lathe("c", [(0, 0.19), (0.35, 0.185), (0.7, 0.165), (0.92, 0.12), (1, 0.05)], None, (0, 0, 0.0), (0, 0, 0.17), segs=28); cr.data.transform(T)
    C.clay("hat", "hat", [b, cr], "head", voxel=0.0072, soft=2, lump=1.0, thumbs=10, faces=7500)
    C.clay("hattrim", "trim", [tube("t", [brim(2 * math.pi * i / n, 1.0) for i in range(n)], 0.0145, None, segs=10, closed=True)], "head", voxel=0.0052, soft=1, lump=0.4, thumbs=0, faces=2600)
    q = brim(math.radians(62), 0.75)
    C.clay("feather", "feather", [tube("f", [q, q + V((0.05, 0.05, 0.08)), q + V((0.09, 0.14, 0.13)), q + V((0.09, 0.24, 0.1))], [0.022, 0.044, 0.042, 0.008], None, segs=12, flat=0.45, up=(1, 0, 0))], "head", voxel=0.0055, soft=1, thumbs=3, faces=1500)
    return C


def buzo():
    """BUZO: a deep-sea diver. A brass helmet like a goldfish bowl, a grin inside it, lead boots, a hose to nowhere."""
    C = Cast("buzo", dict(skin="#d99a72", suit="#c79a56", brass="#d39a3a", lead="#6f767c", rubber="#8a3428", glove="#7a4426", belt="#4a2c20", boot="#7a4426", sole="#6f767c", glass="#17262e", hose="#8a3428", hair="#b8552a", mouth="#3a1414", teeth="#f4ecd8"),
             dict(sh=(0.25, 0.01, 0.65), el=(0.385, 0.02, 0.5), wr=(0.44, -0.03, 0.345), ha=(0.455, -0.06, 0.225), hip=(0.125, 0.0, 0.3), kn=(0.135, -0.012, 0.2), an=(0.14, 0.0, 0.1), toe=(0.155, -0.17, 0.04), neck=0.75, top=1.25))
    C.hand = dict(n=3, fat=0.38, body=1.04)
    torso(C, [(0.19, 0.13, 0.13), (0.25, 0.24, 0.212), (0.36, 0.262, 0.23), (0.5, 0.256, 0.218), (0.62, 0.246, 0.186), (0.7, 0.2, 0.16), (0.78, 0.12, 0.12)], part="suit", soft=5)
    fold = lambda z, t, r: tube("f", C.body.ring(z, -0.004, 40, tilt=t), r, None, segs=10, closed=True)
    C.clay("folds", "suit", [fold(0.29, 0.012, 0.02), fold(0.335, -0.01, 0.017), fold(0.47, 0.014, 0.018), fold(0.52, -0.012, 0.02)], torso_w(C), soft=4, thumbs=4, faces=4200)
    arms(C, (0.118, 0.102, 0.094, 0.104, 0.082), part="suit", cuff="rubber", cuff_t=0.7, fist_r=0.134, fist_part="glove")
    legs(C, (0.118, 0.104, 0.1), part="suit"); boots(C, 0.112, 0.17, top=0.42, cuff="rubber")
    for S, s in SIDES:
        an = C.p("an", s)
        C.clay(f"toecap{S}", "brass", [ellipsoid("t", (an.x + 0.02 * s, -0.128, 0.075), (0.13, 0.104, 0.076), None)], f"foot.{S}", thumbs=2, flat=0, faces=1400, **METAL)
        el, sh = C.p("el", s), C.p("sh", s)
        C.clay(f"crease{S}", "suit", [lathe("c", [(0, 0.09), (0.5, 0.112), (1, 0.09)], None, lerp(sh, el, t - 0.09), lerp(sh, el, t + 0.09), segs=18) for t in (0.45, 0.68, 0.9)], f"upperarm.{S}", soft=2, thumbs=0, faces=1700)
    # breastplate and collar
    C.clay("collar", "brass", [lathe("c", [(0, 0.2, 0.16), (0.02, 0.262, 0.208), (0.16, 0.262, 0.208), (0.3, 0.236, 0.186), (0.62, 0.192, 0.165), (0.8, 0.18, 0.16), (1, 0.165, 0.155)], None, (0, 0, 0.635), (0, 0, 0.815), segs=32, crease={1: 0.4, 2: 0.4})], "chest", soft=2, thumbs=6, faces=4200, **METAL)
    CL = Surf(C.parts[-1][0])
    dots(C, "bolts", "brass", [CL.polar(2 * math.pi * (i + 0.5) / 14, 0.655, 0.002) for i in range(14)], 0.0185, "chest", **METAL)
    belt(C, 0.4, 0.034, plate=None, off=0.02)
    C.clay("weights", "lead", [rbox("w", C.body.polar(a, 0.4, 0.042), (0.036, 0.024, 0.042), None, crease=0.5, rot=(0, 0, a)) for a in (-1.25, -0.78, -0.3, 0.3, 0.78, 1.25)], "hips", voxel=0.0062, soft=1, lump=0.8, thumbs=3, faces=3000, **METAL)
    # the man inside
    c = V((0, 0.0, 0.985))
    H = head(C, c, (0.172, 0.165, 0.175))
    eyes(C, 0.064, 1.012, 0.05, iris="#3a8a86", tilt=8, cover=0.32, out=0.36)
    nose(C, 0.958, 0.043, wide=1.2)
    brows(C, "hair", (0.008, 1.07), (0.118, 1.082), 0.0175, mid=0.006, off=0.02, strands=2)
    grin(C, 0.892, 0.07, 0.044, 0.014)
    blush(H, C, [(0.1, 0.94, 0.055, (1.0, 0.66, 0.6)), (-0.1, 0.94, 0.055, (1.0, 0.66, 0.6)), (0, 0.95, 0.06, (1.0, 0.7, 0.64))])
    # and the bowl round him, open at the front
    R = 0.242; cut = -0.73
    from toy_kit import shell
    C.clay("helmet", "brass", [shell("h", c + V((0, 0.012, 0)), (R, R, R * 1.02), None, lambda u: u.y > cut, 0.02)], "head", voxel=0.0078, soft=2, lump=1.3, thumbs=16, faces=9000, **METAL)
    HM = Surf(C.parts[-1][0])
    yo, ro = 0.012 + cut * R, R * (1 - cut * cut) ** 0.5
    port = [V((math.cos(a) * ro, yo - 0.004, c.z + math.sin(a) * ro * 1.02)) for a in [2 * math.pi * i / 36 for i in range(36)]]
    C.clay("port", "brass", [tube("p", port, 0.0245, None, segs=12, closed=True)], "head", voxel=0.006, soft=1, lump=0.6, thumbs=4, faces=3200, flat=0, **METAL)
    dots(C, "pbolts", "brass", [q + V((0, -0.024, 0)) for q in port[::4]], 0.013, "head", **METAL)
    gl, br = [], []
    for s in (1, -1):               # side windows with a grille
        d = V((s * 0.93, -0.18, 0.12)).normalized(); q = HM.cast(c + d * 0.9, -d, 0.0); M = Matrix.Translation(q) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        g = ellipsoid("g", (0, 0, 0), (0.062, 0.062, 0.016), None); g.data.transform(M); gl.append(g)
        t = tube("r", [V((math.cos(a) * 0.066, math.sin(a) * 0.066, 0.006)) for a in [2 * math.pi * i / 24 for i in range(24)]], 0.0165, None, segs=10, closed=True); t.data.transform(M); br.append(t)
        for x in (-0.024, 0.024):
            for ax in (0, 1):
                w = (0.066 ** 2 - x * x) ** 0.5
                t = tube("b", [V((x, -w, 0.018)) if ax else V((-w, x, 0.018)), V((x, w, 0.018)) if ax else V((w, x, 0.018))], 0.0075, None, segs=8); t.data.transform(M); br.append(t)
    C.clay("glass", "glass", gl, "head", voxel=0.0055, soft=1, lump=0.0, thumbs=0, faces=900, kind="gloss", rough=0.1)
    C.clay("grille", "brass", br, "head", voxel=0.0045, soft=1, lump=0.2, thumbs=0, faces=4200, **METAL)
    zt = c.z + R * 1.02
    C.clay("valve", "brass", [lathe("v", [(0, 0.075), (0.25, 0.078), (0.32, 0.04), (0.6, 0.036), (0.66, 0.052), (1, 0.046)], None, (0, 0.012, zt - 0.02), (0, 0.012, zt + 0.07), segs=20)] + [tube("h", [V((-0.075, 0.012, zt + 0.055)), V((0, 0.012, zt + 0.06)), V((0.075, 0.012, zt + 0.055))], [0.02, 0.013, 0.02], None, segs=10)], "head", voxel=0.0055, soft=1, lump=0.5, thumbs=0, faces=2200, flat=0, **METAL)
    C.clay("neckring", "brass", [tube("n", [V((math.cos(a) * 0.178, 0.004 + math.sin(a) * 0.17, z)) for a in [2 * math.pi * i / 32 for i in range(32)]], 0.021, None, segs=10, closed=True) for z in (0.812,)], "neck", voxel=0.006, soft=1, lump=0.5, thumbs=0, faces=2200, **METAL)
    pts = [V((0.0, 0.225, 1.03)), V((0, 0.31, 1.0)), V((-0.02, 0.36, 0.86)), V((-0.07, 0.345, 0.68)), V((-0.13, 0.29, 0.54)), V((-0.16, 0.2, 0.44))]
    fine = [lerp(pts[int(t)], pts[min(5, int(t) + 1)], t - int(t)) for t in [5 * i / 36 for i in range(37)]]
    C.clay("hose", "hose", [tube("h", fine, [0.034 if i % 2 else 0.027 for i in range(37)], None, segs=12)], lambda p: (lambda t: {"head": t, "chest": 1 - t})(smooth(0.7, 1.0, p.z)), voxel=0.0058, soft=0, lump=0.3, thumbs=0, faces=3400)
    return C


def faraon():
    """FARAON: four thousand years in a box and in no mood. Bandages, a striped headcloth, gold, one loose thread."""
    C = Cast("faraon", dict(wrap="#d9c79c", dark="#2a2018", gold="#e6ae34", blue="#2456a4", turq="#2fa7a0", red="#c23a30", kilt="#d8cfb8", sole="#c8902c", mouth="#2a1410", teeth="#e6d9b0"),
             dict(sh=(0.212, 0.01, 0.765), el=(0.345, 0.02, 0.605), wr=(0.402, -0.03, 0.44), ha=(0.417, -0.06, 0.325), hip=(0.092, 0.0, 0.395), kn=(0.108, -0.012, 0.25), an=(0.115, 0.0, 0.09), toe=(0.13, -0.15, 0.04), neck=0.84, top=1.32))
    torso(C, [(0.33, 0.09, 0.08), (0.38, 0.152, 0.128), (0.48, 0.142, 0.118), (0.58, 0.16, 0.126), (0.69, 0.202, 0.138), (0.77, 0.184, 0.122), (0.85, 0.09, 0.085), (0.93, 0.08, 0.08)], part="wrap", soft=4)
    tw = torso_w(C)
    def band(sf, z, w, tilt, ph, c=(0, 0), off=0.0, n=40):
        """a flat strip of bandage wound round a piece, a little askew"""
        vs = [sf.polar(2 * math.pi * i / n, z + tilt * math.sin(2 * math.pi * i / n + ph) + w * j, off + (0.004 if j else 0), c) for i in range(n) for j in (-0.5, 0, 0.5)]
        me = bpy.data.meshes.new("b"); me.from_pydata([tuple(v) for v in vs], [], [(i * 3 + j, ((i + 1) % n) * 3 + j, ((i + 1) % n) * 3 + j + 1, i * 3 + j + 1) for i in range(n) for j in (0, 1)]); me.update()
        ob = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(ob)
        m = ob.modifiers.new("s", 'SOLIDIFY'); m.thickness = 0.017; m.offset = 1; clay_lib._apply_all(ob)
        return ob
    C.clay("bands", "wrap", [band(C.body, 0.44 + 0.047 * i, 0.05, 0.02 * (-1) ** i, i * 1.3) for i in range(7)], tw, voxel=0.0055, soft=1, lump=0.7, thumbs=0, faces=6500, flat=0)
    for S, s in SIDES:
        P = {k: C.p(k, s) for k in ("sh", "el", "wr", "ha", "hip", "kn", "an")}
        for nm, a, b, r0, r1, bn, n in (("ua", "sh", "el", 0.072, 0.058, "upperarm", 5), ("fa", "el", "wr", 0.064, 0.056, "forearm", 5), ("th", "hip", "kn", 0.08, 0.062, "thigh", 4), ("sn", "kn", "an", 0.064, 0.058, "shin", 4)):
            C.clay(nm + S, "wrap", [ellipsoid("j", P[a], (r0 * 1.02,) * 3, None)] + turns(P[a], P[b], r0, r1, n), f"{bn}.{S}", voxel=0.0055, soft=1, lump=0.7, thumbs=0, faces=2500)
        fist(C, S, s, 0.112, "wrap")
        C.clay(f"bracer{S}", "gold", [lathe("c", [(0, 0.052), (0.1, 0.072), (0.9, 0.078), (1, 0.056)], None, lerp(P["el"], P["wr"], 0.55), lerp(P["el"], P["wr"], 0.98), segs=20)], f"forearm.{S}", voxel=0.0055, soft=1, lump=0.7, thumbs=2, faces=1300, **METAL)
        w = P["wr"]
        if s > 0:
            C.clay("loose", "wrap", [tube("l", [w + V((0.05, 0.03, 0.04)), w + V((0.1, 0.06, -0.02)), w + V((0.09, 0.1, -0.12)), w + V((0.13, 0.13, -0.22))], [0.018, 0.028, 0.03, 0.022], None, segs=10, flat=0.32, up=(1, 0, 0))], "forearm.L", voxel=0.0055, soft=1, thumbs=0, faces=900)
    boots(C, 0.076, 0.15, part="wrap", top=0.2)
    # kilt, apron, sash, broad collar
    C.clay("kilt", "kilt", [vlathe("k", [(0.225, 0.13, 0.12), (0.232, 0.19, 0.168), (0.32, 0.182, 0.158), (0.42, 0.166, 0.14), (0.468, 0.158, 0.132)], None, segs=30)] + [tube("p", [V((0.186 * math.sin(a), -0.164 * math.cos(a), 0.235)), V((0.16 * math.sin(a), -0.134 * math.cos(a), 0.45))], [0.021, 0.01], None, segs=8) for a in [2 * math.pi * i / 22 for i in range(22)]], "hips", soft=1, lump=0.8, thumbs=3, faces=5200)
    K = Surf(C.parts[-1][0])
    for part, x0, x1, zb, off in (("gold", -0.06, 0.06, 0.2, 0.006), ("blue", -0.036, 0.036, 0.215, 0.016)):
        C.clay("apron" + part, part, [patch("a", K, x0, x1, lambda x: 0.45, lambda x: zb + 0.035 * (1 - abs(x) / x1) * -0.4 + 0.03, off, 0.014)], "hips", voxel=0.0052, soft=1, lump=0.4, thumbs=2, faces=1300)
    belt(C, 0.462, 0.026, part="blue", pw=0.062, ph=0.045, stone="turq", off=0.03)
    for i, (z, part, r) in enumerate(((0.848, "gold", 0.02), (0.818, "turq", 0.018), (0.788, "red", 0.018), (0.757, "gold", 0.021))):
        C.clay(f"collar{i}", part, [tube("c", C.body.ring(z, 0.012, 36, tilt=-0.028 - 0.006 * i), r, None, segs=10, closed=True)], "chest", voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=1900, **(METAL if part == "gold" else {}))
    # the head: a dark slit between the bandages, two lit eyes in it
    H = head(C, (0, -0.01, 1.04), (0.17, 0.168, 0.185), [ellipsoid("j", (0, -0.05, 0.94), (0.118, 0.118, 0.075), None)], part="wrap")
    hb = []
    for i, z in enumerate((0.9, 0.938, 0.972, 1.112, 1.15)):
        hb.append(band(C.face, z, 0.042, 0.012 * (-1) ** i, i * 1.9, (0, C.hc.y)))
    C.clay("slit", "dark", [patch("s", C.face, -0.145, 0.145, lambda x: 1.092, lambda x: 0.994 + 0.01 * math.cos(x * 9), -0.002, 0.007)], "head", voxel=0.005, soft=1, lump=0.1, thumbs=0, faces=1700)
    C.clay("hbands", "wrap", hb, "head", voxel=0.0055, soft=1, lump=0.6, thumbs=0, faces=4500, flat=0)
    eyes(C, 0.07, 1.042, 0.05, iris="#7ac83a", lid="wrap", tilt=15, cover=0.3, out=0.4)
    brows(C, "wrap", (0.012, 1.098), (0.13, 1.118), 0.017, mid=0.004, off=0.024)
    grin(C, 0.93, 0.062, 0.034, 0.002)
    for o, _ in C.parts[-2:]:                       # the mouth opens through the bandages
        for v in o.data.vertices:
            v.co.y -= 0.02
    C.clay("chinbeard", "blue", [tube("b", [V((0, -0.165, 0.89)), V((0, -0.19, 0.83)), V((0, -0.215, 0.765))], [0.026, 0.03, 0.037], None, segs=14)], lambda p: {"mouth": 0.6, "head": 0.4}, voxel=0.0052, soft=1, lump=0.5, thumbs=0, faces=900)
    C.clay("chinrings", "gold", [tube("b", [V((math.cos(a) * r, y + math.sin(a) * r, z)) for a in [2 * math.pi * i / 14 for i in range(14)]], 0.0085, None, segs=8, closed=True) for y, z, r in ((-0.178, 0.86, 0.029), (-0.194, 0.82, 0.032), (-0.208, 0.78, 0.036))], lambda p: {"mouth": 0.6, "head": 0.4}, voxel=0.0045, soft=0, lump=0.2, thumbs=0, faces=1300, **METAL)
    # the nemes: rolls of cloth, gold and blue in turn; closed over the crown, open round the face below the brow
    G, B = [], []
    zs = [1.262 - 0.031 * i for i in range(15)]
    for i, z in enumerate(zs):
        if z > 1.135:
            t = (z - 1.02) / 0.25
            r = 0.205 * max(0.12, 1 - t * t) ** 0.5
            o = tube("n", [V((r * math.sin(a), 0.012 - r * 0.98 * math.cos(a), z + 0.012 * math.cos(a))) for a in [2 * math.pi * k / 34 for k in range(34)]], 0.022, None, segs=10, closed=True)
        else:
            u = (1.135 - z) / 0.32
            hw, d, a0 = 0.2 + 0.085 * u - 0.05 * max(0, u - 0.75), 0.185 - 0.02 * u, math.radians(64 - 14 * u)
            o = tube("n", [V((hw * math.sin(a), 0.02 - d * math.cos(a), z)) for a in [a0 + (2 * math.pi - 2 * a0) * k / 26 for k in range(27)]], [0.012] + [0.0225] * 25 + [0.012], None, segs=10)
        (B if i % 2 else G).append(o)
        if z <= 1.135:              # cloth behind the rolls
            B.append(tube("i", [V(((hw - 0.022) * math.sin(a), 0.02 - (d - 0.022) * math.cos(a), z)) for a in [a0 + 0.25 + (2 * math.pi - 2 * a0 - 0.5) * k / 20 for k in range(21)]], 0.02, None, segs=8))
    G.append(ellipsoid("t", (0, 0.012, 1.268), (0.06, 0.06, 0.026), None))
    for s in (1, -1):               # the lappets down the chest
        for i in range(8):
            z = 0.822 - 0.03 * i; x = 0.135 - 0.0035 * i; w = 0.043 - 0.001 * i
            y = min(C.body.front(x * s, max(z, 0.6)).y, -0.1) - 0.03
            (B if i % 2 else G).append(tube("l", [V(((x - w) * s, y - 0.004, z)), V((x * s, y - 0.01, z)), V(((x + w) * s, y + 0.012, z))], 0.0215, None, segs=10))
    cloth = lambda p: (lambda t: {"head": 1 - t, "chest": t})(smooth(0.93, 0.8, p.z))
    fill = lathe("d", [(0, 0.17), (0.35, 0.18), (0.7, 0.14), (0.9, 0.085), (1, 0.03)], None, (0, 0.012, 1.08), (0, 0.012, 1.262), segs=28)
    C.clay("nemesG", "gold", G, cloth, voxel=0.0068, soft=1, lump=0.6, thumbs=0, faces=7500, flat=0)
    C.clay("nemesB", "blue", B + [fill], cloth, voxel=0.0068, soft=1, lump=0.6, thumbs=0, faces=7500, flat=0)
    C.clay("brow", "gold", [tube("b", [V((0.206 * math.sin(a), 0.012 - 0.203 * math.cos(a), 1.136 + 0.004 * math.cos(a))) for a in [math.radians(-95 + 190 * i / 24) for i in range(25)]], 0.0205, None, segs=10)], "head", voxel=0.0055, soft=1, lump=0.4, thumbs=0, faces=1500, **METAL)
    q = V((0, -0.2, 1.14))
    C.clay("cobra", "gold", [tube("c", [q, q + V((0, -0.035, 0.03)), q + V((0, -0.03, 0.075)), q + V((0, -0.035, 0.115)), q + V((0, -0.068, 0.12))], [0.02, 0.022, 0.02, 0.021, 0.012], None, segs=12), ellipsoid("h", q + V((0, -0.026, 0.07)), (0.044, 0.016, 0.042), None)], "head", voxel=0.0048, soft=1, lump=0.2, thumbs=0, faces=1700, **METAL)
    dots(C, "ceyes", "red", [q + V((0.016 * s, -0.056, 0.125)) for s in (1, -1)], 0.0075, "head", kind="gloss", rough=0.2)
    # one bandage came undone behind him
    q = C.body.back(0.06, 0.5, 0.012)
    C.clay("strip", "wrap", [tube("s", [q, q + V((0.02, 0.07, -0.05)), q + V((-0.03, 0.13, -0.17)), q + V((0.02, 0.18, -0.29)), q + V((-0.05, 0.27, -0.4))], [0.026, 0.03, 0.032, 0.03, 0.018], None, segs=10, flat=0.3, up=(0, 1, 0.3))], "hips", voxel=0.0048, soft=1, lump=0.5, thumbs=0, faces=1300, flat=0)
    return C


def calabaza():
    """CALABAZA: the scarecrow the crows are scared of. A lit pumpkin on a stuffed shirt, straw at every seam."""
    C = Cast("calabaza", dict(skin="#e07a22", dark="#4a1f10", glow="#ffd650", stem="#5a7a34", shirt="#a8392f", denim="#3f6494", patch="#e6b23c", straw="#dfb452", glove="#8a5a34", boot="#6a4428", sole="#2b2220", trim="#e6b23c", mouth="#4a1f10"),
             dict(sh=(0.2, 0.01, 0.695), el=(0.337, 0.02, 0.545), wr=(0.393, -0.03, 0.385), ha=(0.408, -0.06, 0.27), hip=(0.09, 0.0, 0.35), kn=(0.105, -0.012, 0.225), an=(0.112, 0.0, 0.085), toe=(0.127, -0.16, 0.04), neck=0.775, top=1.24))
    T_ = torso(C, [(0.28, 0.1, 0.09), (0.33, 0.165, 0.14), (0.45, 0.17, 0.142), (0.58, 0.192, 0.145), (0.69, 0.188, 0.135), (0.78, 0.1, 0.09)], part="shirt", soft=5)
    plaid = lambda p, n: tuple(k * (0.6 if (p.z * 1.0) % 0.075 < 0.017 else 1) * (0.6 if (p.x + 0.5) % 0.075 < 0.017 else 1) for k in (1, 1, 1))
    paint(T_, plaid)
    tw = torso_w(C)
    # dungarees: trousers up to the waist, a bib, straps, patches
    trunks(C, [(0.255, 0.08, 0.08), (0.285, 0.15, 0.13), (0.35, 0.182, 0.158), (0.44, 0.186, 0.16), (0.485, 0.185, 0.158)], 0.105, 0.7, part="denim")
    legs(C, (0.094, 0.08, 0.082), part="denim")
    C.clay("bib", "denim", [patch("b", C.body, -0.105, 0.105, lambda x: 0.655, lambda x: 0.44, 0.004, 0.02)], tw, soft=2, thumbs=3, faces=2200)
    for S, s in SIDES:
        C.clay(f"strap{S}", "denim", [tube("s", [C.body.front(0.082 * s, 0.63, 0.018), C.body.front(0.09 * s, 0.7, 0.016), C.body.cast((0.1 * s, 0, 2), (0, 0, -1), 0.012), C.body.back(0.085 * s, 0.68, 0.012), C.body.back(0.05 * s, 0.56, 0.012), C.body.back(0.03 * s, 0.48, 0.012)], 0.021, None, segs=10, flat=0.7)], tw, voxel=0.006, soft=1, thumbs=0, faces=1500)
        sh, el, wr, ha = (C.p(k, s) for k in ("sh", "el", "wr", "ha"))
        i = len(C.parts)
        C.clay(f"kpatch{S}", "patch", [rbox("p", C.p("kn", s) + V((0.004 * s, -0.076, 0.01)), (0.042, 0.016, 0.04), None, crease=0.6, rot=(0, 0.2 * s, 0))], f"shin.{S}", voxel=0.0055, soft=1, lump=0.5, thumbs=1, faces=700)
        d = (ha - wr).normalized()
        lock = lambda c, r, ax, n, L: [ray(c + o * r * 0.7, ax + o * (0.55 + 0.25 * math.sin(k * 2.1)), L * (1 + 0.25 * math.sin(k * 3.7)), 0.0135) for k in range(n) for o in [(V((math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n), 0)) - ax * ax.dot(V((math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n), 0)))).normalized()]]
        C.clay(f"strawW{S}", "straw", lock(wr - d * 0.03, 0.06, d, 13, 0.085), f"forearm.{S}", voxel=0.0048, soft=0, lump=0.2, thumbs=0, faces=2200)
        an = C.p("an", s)
        C.clay(f"strawA{S}", "straw", lock(an + V((0, 0, 0.05)), 0.075, V((0, 0, 1)), 12, 0.07), f"shin.{S}", voxel=0.0048, soft=0, lump=0.2, thumbs=0, faces=2000)
        C.clay(f"cuff{S}", "shirt", [lathe("c", [(0, 0.062), (0.2, 0.08), (0.85, 0.09), (1, 0.07)], None, lerp(el, wr, 0.62), lerp(el, wr, 0.98), segs=20)], f"forearm.{S}", soft=1, thumbs=2, faces=1200)
    dots(C, "buttons", "trim", [C.body.front(0.082 * s, 0.628, 0.03) for s in (1, -1)], 0.0175, tw, kind="gloss", rough=0.35)
    C.clay("pocket", "patch", [rbox("p", C.body.front(0.03, 0.555, 0.03), (0.036, 0.011, 0.033), None, crease=0.6, rot=(0, 0.16, 0))], tw, voxel=0.005, soft=1, lump=0.5, thumbs=0, faces=600)
    j = len(C.parts)
    arms(C, (0.092, 0.076, 0.064, 0.076, 0.064), part="shirt", cuff=None, fist_r=0.115, fist_part="glove")
    for o, _ in C.parts[j:]:
        if "arm" in o.name: paint(o, plaid)
    boots(C, 0.086, 0.165, top=0.45)
    C.clay("ruff", "straw", tufts(lambda t: (V((0.1 * math.sin(2 * math.pi * t), -0.095 * math.cos(2 * math.pi * t), 0.785)), V((math.sin(2 * math.pi * t), -math.cos(2 * math.pi * t), 0))), 22, 0.085, 0.017, out=0.1, jitter=0.02) +
           tufts(lambda t: (V((0.085 * math.sin(2 * math.pi * t), -0.08 * math.cos(2 * math.pi * t), 0.8)), V((math.sin(2 * math.pi * t), -math.cos(2 * math.pi * t), 0))), 18, 0.05, 0.015, 0.5, out=0.11, jitter=0.02), "chest", voxel=0.0048, soft=0, lump=0.2, thumbs=0, faces=5200)
    # the pumpkin
    c = V((0, -0.005, 0.99)); n = 11
    H = C.clay("head", "skin", [ellipsoid("r", c + V((0.112 * math.sin(a), -0.104 * math.cos(a), 0)), (0.082, 0.124, 0.178), None, rot=(0, 0, a)) for a in [2 * math.pi * i / n for i in range(n)]] + [ellipsoid("c", c, (0.15, 0.14, 0.15), None)], "head", voxel=0.0075, soft=3, lump=1.0, thumbs=8, faces=8500, flat=0.4)
    C.hc, C.face = c, Surf(H)
    tri = lambda s, k: (lambda x: 1.0 + (0.052 * k) * (1 - 0.0) + 0.32 * (abs(x) - 0.085), lambda x: 1.0 - 0.045 * k + max(0.0, abs(abs(x) - 0.08) - 0.004) * 0.75)
    C.eye, C.brow = {}, {}
    for S, s in SIDES:
        for nm, part, k, off, kw in (("cut", "dark", 1.0, -0.003, {}), ("lit", "glow", 0.66, 0.003, dict(kind="gloss", rough=0.35))):
            hw = 0.062 * k
            t, b = tri(s, k)
            C.clay(nm + S, part, [patch("e", C.face, 0.085 * s - hw, 0.085 * s + hw, t, lambda x, b=b, t=t: min(b(x), t(x) - 0.002), off, 0.008)], "head" if nm == "cut" else (lambda p, S=S: {f"eye.{S}": 0.3, "head": 0.7}), voxel=0.0042, soft=1, lump=0.1, thumbs=0, faces=1300, **kw)
        p = C.face.front(0.085 * s, 1.0); C.eye[S] = p + V((0, 0.03, 0))
        L = uv_sphere("l", (0, 0, 0), 0.076, (1, 0.8, 1), 26, 18, None, keep=lambda co: co.z > 0.016)
        m = L.modifiers.new("sol", 'SOLIDIFY'); m.thickness = 0.008; m.offset = 1; clay_lib._apply_all(L)
        L.data.transform(Matrix.Translation(p + V((0, 0.056, 0.0))) @ Euler((math.radians(-60), 0, 0)).to_matrix().to_4x4())
        C.clay(f"lid{S}", "skin", [L], f"lid.{S}", voxel=0.0055, soft=0, lump=0.2, thumbs=0, faces=900)
    brows(C, "stem", (0.028, 1.062), (0.158, 1.108), 0.0175, mid=0.004, off=0.008)
    C.clay("nose", "dark", [patch("n", C.face, -0.022, 0.022, lambda x: 0.952 - 1.5 * abs(x), lambda x: 0.918, -0.002, 0.008)], "head", voxel=0.0042, soft=0, lump=0.1, thumbs=0, faces=400)
    hw, z = 0.135, 0.875
    w = mouth_w(C, 0, z, hw)
    cur = lambda x: 2.0 * x * x
    notch = lambda x, ph: 0.024 if ((x / 0.054 + ph) % 1.0) < 0.36 else 0.0
    up = lambda x: z + 0.034 * max(0.0, 1 - (x / hw) ** 2) ** 0.5 + cur(x)
    lo = lambda x: z - 0.04 * max(0.0, 1 - (x / hw) ** 2) ** 0.5 + cur(x)
    C.clay("gap", "mouth", [patch("m", C.face, -hw, hw, lambda x: up(x) + 0.006, lambda x: lo(x) - 0.006, -0.003, 0.008, nu=60)], w, voxel=0.0042, soft=1, lump=0.1, thumbs=0, faces=2200)
    k = 0.94
    C.clay("fire", "glow", [patch("m", C.face, -hw * k, hw * k, lambda x: up(x) - 0.004 - notch(x, 0.18), lambda x: min(up(x) - 0.008 - notch(x, 0.18), lo(x) + 0.004 + notch(x, 0.68)), 0.003, 0.008, nu=110)], w, voxel=0.0036, soft=0, lump=0.05, thumbs=0, faces=3000, kind="gloss", rough=0.35)
    q = V((0, -0.005, 1.135))
    C.clay("stem", "stem", [tube("s", [q, q + V((0.004, 0.005, 0.05)), q + V((0.03, 0.02, 0.1)), q + V((0.075, 0.03, 0.125))], [0.062, 0.038, 0.032, 0.036], None, segs=12)] + [tube("r", [q + V((0, 0, 0.012)), q + V((0.075 * math.cos(a), 0.075 * math.sin(a), 0.014))], [0.026, 0.008], None, segs=8) for a in [2 * math.pi * i / 6 for i in range(6)]] +
           [tube("v", [q + V((-0.03, -0.03, 0.02)) + V((-0.1 * t - 0.022 * math.cos(9 * t), -0.075 * t, 0.045 * math.sin(3.1 * t) + 0.022 * math.sin(9 * t))) for t in [i / 22 for i in range(23)]], [0.011 * (1 - 0.6 * i / 22) for i in range(23)], None, segs=8)], "head", voxel=0.0048, soft=1, lump=0.6, thumbs=2, faces=3000)
    C.clay("leaf", "stem", [tube("l", [q + V((0.03, -0.03, 0.02)), q + V((0.085, -0.08, 0.035)), q + V((0.14, -0.12, 0.012))], [0.018, 0.056, 0.008], None, segs=14, flat=0.26)], "head", voxel=0.005, soft=1, lump=0.6, thumbs=2, faces=900)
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
              (f"ball.{S}", e, e + V((0, -0.05, 0)), "head", True), (f"eye.{S}", e, e + V((0, -0.05, 0)), f"ball.{S}", True), (f"lid.{S}", e, e + V((0, -0.05, 0)), f"ball.{S}", True), (f"brow.{S}", b, b + up, "head", True), (f"mouth.{S}", q, q + up, "head", True)]
    if C.tongue is not None:
        B.append(("tongue", C.tongue, C.tongue + V((0, -0.05, 0)), "head", True))
    for name, parent, pts in C.loose:               # loose clay: chains the game swings (src/game/dangle.js)
        for i in range(len(pts) - 1):
            B.append((f"sp_{name}{i}", pts[i], pts[i + 1], f"sp_{name}{i - 1}" if i else parent, True))
    return [(n, tuple(h), tuple(t), p, d) for n, h, t, p, d in B]


# ------------------------------------------------------------------------------------------------ loose clay
def dangle(C, name, parts, parent, path, keep=None, rigid=False):
    """hang finished pieces on a chain of bones. path(lo, hi) -> points, from the box of the kept clay; keep(p): which of it"""
    on = lambda o: o.name.split(".")[0] in {f"{C.who}_{x}" for x in parts}
    q = [v.co for o, _ in C.parts if on(o) for v in o.data.vertices if keep is None or keep(v.co)]
    assert q, (C.who, name, [o.name for o, _ in C.parts])
    lo, hi = (V([f(p[i] for p in q) for i in range(3)]) for f in (min, max))
    pts = [V(x) for x in path(lo, hi)]
    n = len(pts) - 1

    def along(p):
        """how far down the chain a point is, in bones (below 0 = before the root)"""
        best = (1e9, 0.0)
        for i in range(n):
            d = pts[i + 1] - pts[i]
            t = (p - pts[i]).dot(d) / d.length_squared
            u = max(0.0 if i else -1.0, min(1.0 if i < n - 1 else 2.0, t))
            best = min(best, ((p - pts[i] - d * u).length, i + u))
        return best[1]

    def weigh(b):
        def w(p):
            base = {b: 1.0} if isinstance(b, str) else b(p)
            if keep is not None and not keep(p):
                return base
            if rigid:
                return {f"sp_{name}0": 1.0}
            t = along(p)
            s0 = smooth(-0.12, 0.3, t)
            out = {k: x * (1 - s0) for k, x in base.items()}
            for i in range(n):
                a = 1.0 if i == 0 else smooth(i - 0.35, i + 0.35, t)
                z = 0.0 if i == n - 1 else smooth(i + 0.65, i + 1.35, t)
                out[f"sp_{name}{i}"] = s0 * max(0.0, a - z)
            return dict(sorted(out.items(), key=lambda kv: -kv[1])[:4])
        return w
    for i, (o, b) in enumerate(C.parts):
        if on(o):
            C.parts[i] = (o, weigh(b))
    C.loose.append((name, parent, pts))


def tongue(C):
    """a tongue rolled up behind the lips: the game keeps it shrunk to nothing until someone sticks it out"""
    c, hw = C.mouth
    k = {"croco": 0.62, "gallo": 0.55, "yeti": 0.5, "calabaza": 0.42, "titan": 0.5}.get(C.who, 0.62) * hw
    C.c["bleh"] = {"hueso": "#e0508a", "calabaza": "#f0902a", "faraon": "#6a9a5a", "pulpo": "#7a3aa0"}.get(C.who, "#e0607a")
    C.tongue = c + V((0, 0.012, 0))
    q = c + V((0, 0.02, 0))
    ob = C.clay("tongue2", "bleh", [tube("t", [q, q + V((0, -0.045, 0.004)), q + V((0, -0.045 - 0.5 * k, -0.35 * k)), q + V((0, -0.045 - 0.62 * k, -1.35 * k))], [k * 0.62, k * 0.72, k * 0.78, k * 0.5], None, segs=16, flat=0.36, up=(0, -0.7, 1), level=1)],
                "tongue", voxel=0.0042, soft=2, lump=0.3, thumbs=0, faces=1100, kind="gloss", rough=0.4)
    return ob


def loosen(C):
    """what swings on whom"""
    C.loose = []
    mid = lambda a, b, t=0.5: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
    drop = lambda lo, hi: [(0, lo.y + 0.02, hi.z), (0, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2), (0, hi.y - 0.01, lo.z)]
    up = lambda lo, hi: [((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z), ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, hi.z)]
    w = C.who
    if w == "titan":
        dangle(C, "band", ["band"], "head", drop, keep=lambda p: p.z < 1.082 and p.y > 0)
    elif w == "relampago":
        dangle(C, "ribbon", ["ribbon"], "head", drop)
    elif w == "cacto":
        dangle(C, "flower", ["petals", "heart"], "head", up, rigid=True)
    elif w == "robot":
        dangle(C, "lamp", ["spring", "lamp"], "head", lambda lo, hi: [(0, 0, lo.z), (0, 0, lo.z + 0.055), (0, 0, hi.z)])
    elif w == "hueso":
        dangle(C, "hat", ["hat", "hattrim", "hatband", "poms"], "head", lambda lo, hi: [(0, 0.02, lo.z + 0.05), (0, 0.02, hi.z)], rigid=True)
    elif w == "croco":
        dangle(C, "tail", ["tail", "spikes"], "hips", lambda lo, hi: [(0, 0.16, 0.31), (0, 0.29, 0.225), (0.03, 0.42, 0.14), (0.19, 0.56, 0.12)], keep=lambda p: p.y > 0.17 and p.z < 0.45)
    elif w == "gallo":
        dangle(C, "tail", ["tail", "tail2"], "hips", lambda lo, hi: [(0, 0.2, 0.4), (0, 0.38, 0.68), (0, hi.y, hi.z)])
        dangle(C, "comb", ["comb"], "head", up)
        dangle(C, "wattle", ["wattle"], "head", lambda lo, hi: [(0, (lo.y + hi.y) / 2, hi.z), (0, (lo.y + hi.y) / 2, lo.z)])
    elif w == "hongo":
        dangle(C, "cap", ["cap", "gills", "spots"], "head", lambda lo, hi: [(0, 0.012, lo.z + 0.05), (0, 0.012, hi.z)], rigid=True)
        dangle(C, "rope", ["ropeend"], "hips", lambda lo, hi: [((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, hi.z), ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)])
    elif w == "pulpo":
        dangle(C, "beard", ["tentacles", "tsuck"], "head", lambda lo, hi: [(0, -0.17, 0.835), (0, -0.21, 0.76), (0, -0.23, lo.z)])
        dangle(C, "feather", ["feather"], "head", lambda lo, hi: [(lo.x + 0.02, lo.y + 0.02, lo.z + 0.02), mid(lo, hi, 0.55), (hi.x - 0.02, hi.y, hi.z - 0.03)])
    elif w == "faraon":
        dangle(C, "strip", ["strip"], "hips", lambda lo, hi: [(hi.x - 0.03, lo.y + 0.02, hi.z - 0.02), ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2), (lo.x + 0.03, hi.y - 0.02, lo.z + 0.01)])
    elif w == "calabaza":
        dangle(C, "stem", ["stem", "leaf"], "head", up)


CAST = {f.__name__: f for f in (titan, relampago, cacto, yeti, robot, hueso, croco, gallo, hongo, pulpo, buzo, faraon, calabaza)}


def build(who):
    reset_scene()
    C = CAST[who]()
    C.tongue = None
    if who != "robot":                              # his mouth is a row of lamps
        tongue(C)
    loosen(C)
    obs = [o for o, _ in C.parts]
    bake_vertex_ao(obs, rays=14, dist=0.1, strength=0.85)
    for o in obs:                                   # rgb: occlusion, a: curvature (src/render/clayMaterial.js, CLAY_HAND)
        eye = o.data.materials[0].name in ("clay_eye_white", "clay_pupil") or "_iris" in o.data.materials[0].name or "_bead" in o.data.materials[0].name
        cv, lo = curvature(o), 0.88 if eye else 0.42
        for i, y in enumerate(o.data.color_attributes["Col"].data):
            y.color = (*(max(lo, c) for c in y.color[:3]), cv[i])
    for o in obs:                                   # painted detail multiplies the occlusion colour
        a, col = o.data.color_attributes.get("Paint"), o.data.color_attributes["Col"]
        if a:
            for x, y in zip(a.data, col.data):
                y.color = (*(y.color[i] * x.color[i] for i in range(3)), y.color[3])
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
