"""
THE SPORTS CAST: five adult sports champions, MODELLED from crisp toy pieces (tools/blender/toy_kit.py)
in the style studied in docs/research/bombsquad-style-study.md. Only style rules are used: no BombSquad
model, texture or design.

  blender -b --factory-startup -P tools/blender/build_cast_sport.py -- <out_dir> [relampago,titan,doble,sonrisa,casco] [rig]

Each character keeps its old roster slot (the slot key and its gameplay):
  relampago -> DUQUE, the boxer          titan  -> YAMA, the sumo           doble -> SENSEI, the karate master
  sonrisa   -> TEX, the rodeo cowboy     casco  -> BLOQUE, the hockey enforcer

The method follows Ballistica (each limb part is its own rigid piece on its bone):
- Pieces are lathed, boxed or swept cages, smoothed by Subdivision Surface, with creases at hems, soles and brims.
- Detail is painted per vertex: iris and pupil, eyeliner, stubble, cheeks, seams, laces, plaid, abs.
- The torso is the one piece that bends (distance skinning across hips, spine and chest).
- Proportions: about 3 heads tall, with a big head and face, big hands or gloves and chunky feet.
"""
import sys, os, math, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, clay_lib, toy_kit, build_cast_proto as bcp, build_cast_toy as bct
for m in (clay_lib, toy_kit):
    importlib.reload(m)
from clay_lib import reset_scene, bake_vertex_ao, build_armature, join, export_glb, clay_material
from toy_kit import *
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

V = Vector
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp"
WHO = (argv[1] if len(argv) > 1 else "relampago,titan,doble,sonrisa,casco").split(",")
SIDES = (("L", 1), ("R", -1))
DARK_LINE = "#2a1c18"


def g2(x, z, cx, cz, rx, rz):
    return math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2))


class Fig:
    """one character under construction: landmarks, materials, parts"""

    def __init__(self, pre, K, skin):
        self.pre, self.K, self.P = pre, K, []
        self.skin = skin
        self.mats = {}
        self.m("skin", skin, 0.55)

    def m(self, part, color=None, rough=0.6, kind=KIND):
        key = f"{self.pre}_{part}"
        if key not in self.mats:
            self.mats[key] = (clay_material(key, color, rough, kind), color)
        return self.mats[key][0]

    def col(self, part):
        return self.mats[f"{self.pre}_{part}"][1]

    def add(self, ob, bone=None):
        if bone:
            seg(ob, bone)
        self.P.append(ob)
        return ob

    def side(self, s, key):
        """landmark key for side s (the raised left arm has its own keys)"""
        k = self.K
        if s > 0 and (key + "_l") in k:
            return V(k[key + "_l"])
        p = V(k[key])
        return V((p.x * s, p.y, p.z))

    def knee(self, s):
        hip, an = self.side(s, "hip"), self.side(s, "an")
        kn = (hip + an) / 2
        return V((kn.x, kn.y - 0.012, kn.z))


# ------------------------------------------------------------------------------------------------ head and face
class Head:
    """the head shell plus a BVH of it, so face parts sit exactly on its surface"""

    def __init__(self, F, jaw=1.0, chin=1.0, ridge=1.0, cheeks=1.0, ex=0.37, ez=0.1, er=0.34, flat_top=0.0):
        self.F = F
        K = F.K
        self.c, self.s = V(K["hc"]), V(K["hs"])
        self.ex, self.ez, self.er = ex, ez, er * self.s.x
        c, s = self.c, self.s

        def hw(p):
            u = V(((p.x - c.x) / s.x, (p.y - c.y) / s.y, (p.z - c.z) / s.z))
            front = smooth(0.1, 0.8, -u.y)
            lo = smooth(0.0, -0.9, u.z)
            q = p.copy()
            q.x = c.x + (p.x - c.x) * (1 + 0.1 * jaw * lo)                             # a square adult jaw
            cg = math.exp(-(u.x / 0.42) ** 2) * smooth(-0.3, -0.85, u.z) * front
            q.y -= 0.12 * chin * s.y * cg; q.z -= 0.05 * chin * s.z * cg                 # the chin juts
            q.y -= 0.05 * ridge * s.y * math.exp(-((u.z - 0.34) / 0.12) ** 2) * front * math.exp(-(u.x / 0.7) ** 2)   # brow ridge
            for sx in (1, -1):
                q.y -= 0.04 * cheeks * s.y * g2(u.x, u.z, 0.5 * sx, -0.18, 0.2, 0.18) * front                     # cheekbones
                d = g2(u.x, u.z, ex * sx, ez, 0.2, 0.2) * front                          # eye sockets
                q += (c - q).normalized() * self.er * 0.22 * d
            if flat_top:
                q.z -= flat_top * s.z * 0.12 * smooth(0.5, 1.0, u.z)
            q.y += 0.04 * s.y * smooth(0.3, 1.0, u.y) * smooth(-0.2, 0.6, u.z)           # a rounder back of the skull
            return q

        self.ob = F.add(warp(ellipsoid(f"{F.pre}_head", c, s, F.m("skin"), 56, 36), hw), "head")
        me = self.ob.data
        self.bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [list(p.vertices) for p in me.polygons])

    def pt(self, xr, zr, out=0.0):
        """the point of the head surface seen from the front at (xr, zr) in head units, pushed `out` along its normal"""
        o = V((self.c.x + xr * self.s.x, self.c.y - self.s.y * 3, self.c.z + zr * self.s.z))
        hit, n, _, _ = self.bvh.ray_cast(o, V((0, 1, 0)))
        if hit is None:
            return o, V((0, -1, 0))
        return hit + n * out, n

    def side_pt(self, sx, zr, yr=0.0, out=0.0):
        o = V((self.c.x + sx * self.s.x * 3, self.c.y + yr * self.s.y, self.c.z + zr * self.s.z))
        hit, n, _, _ = self.bvh.ray_cast(o, V((-sx, 0, 0)))
        return hit + n * out, n

    def paint_face(self, stubble=None, blush=0.0, brows_shadow=True):
        c, s, sk = self.c, self.s, self.F.skin

        def f(p, n):
            u = V(((p.x - c.x) / s.x, (p.y - c.y) / s.y, (p.z - c.z) / s.z))
            m = (1.0, 1.0, 1.0)
            front = smooth(0.0, 0.6, -u.y)
            if blush:
                for sx in (1, -1):
                    m = mix(m, ratio("#e0705a", sk), blush * 0.45 * g2(u.x, u.z, 0.5 * sx, -0.22, 0.2, 0.14) * front)
            if stubble:
                t = smooth(-0.12, -0.32, u.z) * smooth(-0.25, 0.25, -u.y + 0.2)
                t *= 1 - 0.85 * g2(u.x, u.z, 0, -0.42, 0.3, 0.1)       # the lip area stays clean
                t *= 1 - smooth(0.55, 0.95, abs(u.x)) * smooth(-0.35, -0.15, u.z)
                m = mix(m, ratio(stubble, sk), 0.75 * t)
            return m
        paint(self.ob, f)

    # --- eyes: a painted eyeball (iris and pupil on the ball, so it turns with the eye bone), a gloss glint,
    #     a heavy upper lid with a dark lash line, and a soft lower lid (adult bags)
    def eyes(self, iris="#6a4a2a", look=(0.0, 0.0), cover=0.32, tilt=8.0, lid_col=None, bags=False, size=1.0):
        F = self.F
        er = self.er * size
        white = clay_material("eyeball", "#ffffff", 0.25, "gloss")
        glint = clay_material("eye_glint", "#ffffff", 0.2, "gloss")
        lidm = F.m("lid", lid_col or F.skin, 0.55)
        out = []
        for S, sx in SIDES:
            p, n = self.pt(self.ex * sx, self.ez)
            cen = p - n * er * 0.3
            d = V((0.1 * sx + look[0] * sx, -1, look[1] - 0.04)).normalized()
            ball = ellipsoid(f"{F.pre}_eye_p{sx}", cen, (er, er, er * 1.04), white, 96, 64)
            ir, ic, dark = math.cos(math.radians(36)), hexrgb(iris), mix(hexrgb(iris), (0, 0, 0), 0.55)

            def pe(q, nn, cen=cen, d=d):
                cs = (q - cen).normalized().dot(d)
                th = math.degrees(math.acos(max(-1.0, min(1.0, cs))))
                t = max(0.0, min(1.0, (th - 15) / 21))
                irisc = mix(mix(ic, (min(1, ic[0] * 1.5), min(1, ic[1] * 1.5), min(1, ic[2] * 1.5)), 0.4 * (1 - t)), dark, smooth(0.6, 1.0, t))
                white_c = mix((1, 1, 1), (0.82, 0.8, 0.84), smooth(0.2, -0.6, cs))       # the white darkens toward the sides
                m = mix(irisc, white_c, smooth(35.0, 37.5, th))
                return mix((0.02, 0.018, 0.02), m, smooth(14.0, 16.5, th))
            paint(ball, pe)
            F.add(ball)
            h = ellipsoid(f"{F.pre}_eye_h{sx}", cen + (d + V((-0.42 * sx * 0 - 0.3, 0, 0.42))).normalized() * er * 0.97, (er * 0.16, er * 0.1, er * 0.16), glint, 12, 8)
            F.add(h)
            # upper lid, built at the origin, painted, then tilted and moved onto the eye
            zc = 1 - 2 * cover
            L = shell(f"{F.pre}_eye_lid{sx}", (0, 0, 0), (er * 1.05, er * 1.05, er * 1.06), lidm, keep=lambda u: u.z > zc, thick=er * 0.1, level=1, segs=40, rings=28)
            lash = ratio(DARK_LINE, lid_col or F.skin)
            paint(L, lambda q, nn: mix((1, 1, 1), lash, smooth(er * (zc + 0.16), er * (zc + 0.03), q.z)))
            xform(L, Matrix.Translation(cen) @ Euler((math.radians(10), math.radians(-tilt * sx), 0)).to_matrix().to_4x4())
            F.add(L)
            if bags:
                pts = [cen + V((math.cos(a) * er * 1.0, -er * 0.5, math.sin(a) * er * 0.98)) for a in [math.radians(x) for x in range(205, 340, 15)]]
                b = tube(f"{F.pre}_bag{sx}", pts, [er * 0.08 + er * 0.06 * math.sin(math.pi * i / (len(pts) - 1)) for i in range(len(pts))], F.m("skin"), segs=8)
                F.add(b, "head")
            out.append(cen)
        return out

    def brows(self, color, angry=0.0, thick=1.0, bushy=False, lift=0.0):
        F = self.F
        er = self.er
        mm = F.m("brow", color, 0.7)
        for S, sx in SIDES:
            pts, rad = [], []
            for i, t in enumerate((0.0, 0.35, 0.7, 1.0)):
                x = self.ex * sx + sx * (-0.62 + 1.3 * t) * er / self.s.x
                z = self.ez + (er * 0.98 + er * 0.22 * math.sin(math.pi * t) - angry * er * 0.5 * (1 - t) + angry * er * 0.15 * t) / self.s.z + lift
                p, n = self.pt(x, z, 0.004)
                pts.append(p)
                rad.append(er * (0.2 + 0.13 * math.sin(math.pi * (0.25 + 0.6 * t))) * thick * (1.4 if bushy else 1.0))
            F.add(tube(f"{F.pre}_brow{sx}", pts, rad, mm, segs=10, flat=0.55, up=(0, -1, 0.3), level=2))

    def nose(self, kind="round", size=1.0, plaster=None):
        F = self.F
        r = 0.026 * size * self.s.x / 0.165
        p, n = self.pt(0, -0.24)
        sk = F.m("skin")
        if kind == "boxer":        # broad and a little flattened, broken once
            bulb = ellipsoid(f"{F.pre}_nose", p + V((0.004, -r * 0.55, 0)), (r * 1.25, r * 0.85, r * 0.95), sk, 24, 16)
        elif kind == "hook":
            bulb = ellipsoid(f"{F.pre}_nose", p + V((0, -r * 0.7, -r * 0.15)), (r * 0.95, r, r * 1.05), sk, 24, 16)
        else:
            bulb = ellipsoid(f"{F.pre}_nose", p + V((0, -r * 0.6, 0)), (r * 1.05, r * 0.95, r * 0.95), sk, 24, 16)
        bc = sum((v.co for v in bulb.data.vertices), V()) / len(bulb.data.vertices)
        top, _ = self.pt(0, self.ez + 0.02, -0.002)
        bridge = tube(f"{F.pre}_nosebr", [top, top.lerp(bc, 0.5) + V((0, -r * 0.35 if kind == "hook" else -r * 0.15, 0)), bc + V((0, 0, r * 0.3))],
                      [r * 0.32, r * 0.45, r * 0.6], sk, segs=10)
        for sx in (1, -1):        # nostril wings
            F.add(ellipsoid(f"{F.pre}_nosew{sx}", bc + V((sx * r * 0.72, r * 0.3, -r * 0.38)), (r * 0.36, r * 0.34, r * 0.32), sk, 16, 10), "head")
        dk = ratio("#3a1a14", F.skin)
        paint(bulb, lambda q, nn: mix((1, 1, 1), dk, 0.9 * max(g2(q.x, q.z, bc.x + r * 0.45, bc.z - r * 0.62, r * 0.28, r * 0.22), g2(q.x, q.z, bc.x - r * 0.45, bc.z - r * 0.62, r * 0.28, r * 0.22)) * smooth(-0.2, -0.7, nn.z)))
        paint(bulb, lambda q, nn: mix((1, 1, 1), ratio("#e88a70", F.skin), 0.35 * smooth(0.0, -0.8, nn.y) * smooth(-0.4, 0.4, nn.z)))
        F.add(bulb, "head"); F.add(bridge, "head")
        if plaster:                # a sticking plaster across the bridge
            pm = F.m("plaster", plaster, 0.6)
            q, nn = self.pt(0, -0.1, 0.003)
            for a in (25, -25):
                F.add(rbox(f"{F.pre}_plaster{a}", q + V((0, -0.004, 0)), (r * 0.95, 0.003, r * 0.26), pm, crease=0.6, level=2, rot=(0, math.radians(a), 0)), "head")
        return bc

    def mouth(self, shape="smirk", width=1.0, z=-0.5, teeth=False, gap=False, lip=True):
        """the mouth: a dark slot on the face, white teeth on top for a grin, and a lower lip that moves with it"""
        F = self.F
        hw = 0.22 * width
        if shape == "grin":
            zz = lambda x: z + 0.9 * (x / hw) ** 2 * 0.1
        elif shape == "frown":
            zz = lambda x: z - 0.8 * (x / hw) ** 2 * 0.1
        elif shape == "smirk":
            zz = lambda x: z + (0.12 * (x / hw) ** 2 if x > 0 else 0.02 * (x / hw) ** 2)
        else:
            zz = lambda x: z
        xs = [hw * (-1 + 2 * i / 6) for i in range(7)]
        pts = [self.pt(x, zz(x), -0.003)[0] for x in xs]
        rad = [0.0045 + 0.004 * math.sin(math.pi * i / 6) ** 0.7 * (1.6 if shape == "grin" else 1.0) for i in range(7)]
        F.add(tube(f"{F.pre}_mouth", pts, rad, clay_material("mouth_in", "#3a1412", 0.6, KIND), segs=10, flat=0.75, up=(0, -1, 0), level=2))
        if teeth:
            tm = clay_material("teeth", "#f6f1e4", 0.35, "gloss")
            tp = [self.pt(x * 0.85, zz(x * 0.85) + (0.03 if shape == "grin" else 0.02), 0.0)[0] for x in xs[1:-1]]
            T = tube(f"{F.pre}_mouth_teeth", tp, [0.006, 0.0075, 0.0075, 0.0075, 0.006], tm, segs=10, flat=0.7, up=(0, -1, 0), level=2)
            if gap:      # a missing tooth (hockey)
                g0 = tp[3]
                paint(T, lambda q, nn: (0.08, 0.05, 0.05) if abs(q.x - g0.x - 0.012) < 0.006 else None)
            F.add(T)
        if lip:
            lp = [self.pt(x * 0.75, zz(x * 0.75) - 0.06, 0.0)[0] for x in xs[1:-1]]
            F.add(tube(f"{F.pre}_mouth_lip", lp, [0.004, 0.007, 0.008, 0.007, 0.004], F.m("lip", F.col("skin") if False else F.skin, 0.5), segs=8, flat=0.6, up=(0, -1, 0)))
            paint(F.P[-1], lambda q, nn: ratio("#c46a5a", F.skin))

    def ears(self, size=1.0, zr=-0.05):
        F = self.F
        for S, sx in SIDES:
            p, n = self.side_pt(sx, zr, 0.1)
            e = ellipsoid(f"{F.pre}_ear{sx}", p + V((sx * 0.012, 0.006, 0)), (0.016 * size, 0.032 * size, 0.046 * size), F.m("skin"), 24, 16, rot=(0, 0, math.radians(-18 * sx)))
            dk = ratio("#8a4a3a", F.skin)
            paint(e, lambda q, nn, sx=sx, p=p: mix((1, 1, 1), dk, 0.55 * smooth(0.3, 0.9, nn.x * sx) * g2(q.y, q.z, p.y + 0.008, p.z, 0.016 * size, 0.026 * size)))
            F.add(e, "head")

    def hair(self, name, color, lo, hi=None, a0=-math.pi, a1=math.pi, k=1.03, thick=0.012, strands=True, level=1):
        """hair between two smooth hairlines (latitudes in degrees as functions of the azimuth in degrees,
        0 = front, 180 = back)"""
        F = self.F
        hm = F.m(name, color, 0.7)
        L = lambda ph: math.radians(lo(math.degrees(ph)))
        Hh = (lambda ph: math.radians(hi(math.degrees(ph)))) if hi else None
        ob = scalp(f"{F.pre}_{name}", self.c, self.s, hm, L, Hh, a0, a1, thick=thick, level=level, k=k)
        if strands:      # combed grooves
            c = self.c
            paint(ob, lambda q, nn: (0.8 + 0.2 * abs(math.sin(math.atan2(q.x - c.x, -(q.y - c.y)) * 26)) ** 0.4,) * 3)
        return F.add(ob, "head")


# ------------------------------------------------------------------------------------------------ body
def neck(F, r=0.05, part="skin"):
    K = F.K
    F.add(vlathe(f"{F.pre}_neck", [(K["neck"] - 0.05, r), (K["neck"] + 0.04, r * 0.95), (K["neck"] + 0.09, r * 0.9)], F.m(part), segs=16, level=2), "neck")


def torso(F, rows, part, name=None, crease=None, segs=24):
    """the trunk: one vertical lathe (z, rx, ry, dy), the one piece that bends"""
    return F.add(vlathe(name or f"{F.pre}_{part}", rows, F.m(part), segs=segs, crease=crease, level=2))


def arm(F, s, upper="skin", fore="skin", r=1.0, shoulder=True, sleeve=None, cuff=None):
    """rigid upper arm and forearm pieces; sleeve = (part, length 0..1 down the forearm or None, flare, hem crease)"""
    S = "L" if s > 0 else "R"
    sh, el, wr = F.side(s, "sh"), F.side(s, "el"), F.side(s, "wr")
    if shoulder:
        F.add(ellipsoid(f"{F.pre}_delt_{S}", sh + V((0.008 * s, 0, 0.0)), (0.056 * r, 0.054 * r, 0.058 * r), F.m(upper), 24, 16), f"upperarm.{S}")
    F.add(lathe(f"{F.pre}_uarm_{S}", [(-0.05, 0.03 * r), (0.0, 0.05 * r), (0.45, 0.05 * r), (1.0, 0.043 * r), (1.08, 0.03 * r)], F.m(upper), sh, el, segs=14), f"upperarm.{S}")
    F.add(ellipsoid(f"{F.pre}_elbow_{S}", el, (0.042 * r, 0.042 * r, 0.042 * r), F.m(fore if sleeve is None or sleeve[1] is None else sleeve[0]), 16, 10), f"forearm.{S}")
    F.add(lathe(f"{F.pre}_farm_{S}", [(-0.05, 0.03 * r), (0.0, 0.043 * r), (0.35, 0.047 * r), (1.0, 0.035 * r), (1.08, 0.025 * r)], F.m(fore), el, wr, segs=14), f"forearm.{S}")
    if sleeve:
        part, length, flare, cr = sleeve
        if length is None:       # short sleeve, above the elbow
            F.add(lathe(f"{F.pre}_slv_{S}", [(-0.15, 0.03), (0.0, 0.062 * r), (0.55, 0.06 * r + flare * 0.5), (0.62, 0.058 * r + flare), (0.64, 0.05 * r)],
                        F.m(part), sh, el, segs=16, crease={2: cr, 3: cr}, close=(True, False)), f"upperarm.{S}")
        else:
            F.add(lathe(f"{F.pre}_slv_{S}", [(-0.15, 0.03), (0.0, 0.062 * r), (1.0, 0.052 * r)], F.m(part), sh, el, segs=16), f"upperarm.{S}")
            F.add(lathe(f"{F.pre}_slvf_{S}", [(-0.1, 0.05 * r), (0.0, 0.054 * r), (length * 0.85, 0.052 * r + flare * 0.6), (length, 0.05 * r + flare), (length + 0.01, 0.04 * r)],
                        F.m(part), el, wr, segs=16, crease={2: cr, 3: cr}, close=(True, False)), f"forearm.{S}")
    if cuff:
        part, at, rr = cuff
        F.add(lathe(f"{F.pre}_cuff_{S}", [(0.0, rr * 0.92), (0.02, rr), (0.98, rr), (1.0, rr * 0.92)], F.m(part), el.lerp(wr, at), wr.lerp(el, -0.15), segs=16, crease={1: 0.7, 2: 0.7}), f"forearm.{S}")


def fist(F, s, part="skin", size=1.0, glove=False):
    """a big mitten fist: a rounded block, a thumb across the front and knuckle lines"""
    S = "L" if s > 0 else "R"
    fc = F.side(s, "fc")
    up = 1 if (s > 0 and "fc_l" in F.K) else -1          # the raised hand points up
    ob = rbox(f"{F.pre}_fist_{S}", fc + V((0.004 * s, -0.006, 0)), (0.046 * size, 0.05 * size, 0.054 * size), F.m(part), crease=0.32, level=3)
    k = fc
    paint(ob, lambda q, nn: (0.72,) * 3 if (nn.y < -0.25 and any(abs(q.x - (k.x + d * 0.022 * size)) < 0.0035 for d in (-1, 0, 1)) and (q.z - k.z) * up < 0.035 * size) else None)
    F.add(ob, f"hand.{S}")
    th = tube(f"{F.pre}_thumb_{S}", [fc + V((-0.034 * s, -0.03, 0.03 * -up)), fc + V((-0.012 * s, -0.052, 0.0)), fc + V((0.014 * s, -0.054, -0.01 * -up))],
              [0.017 * size, 0.016 * size, 0.014 * size], F.m(part), segs=10, level=2)
    F.add(th, f"hand.{S}")


def boxing_glove(F, s, part, cuff_part, size=1.0):
    S = "L" if s > 0 else "R"
    fc = F.side(s, "fc")
    g = F.add(rbox(f"{F.pre}_glove_{S}", fc + V((0.003 * s, -0.014, -0.004)), (0.066 * size, 0.074 * size, 0.074 * size), F.m(part, rough=0.35), crease=0.22, level=3), f"hand.{S}")
    paint(g, lambda q, nn: (0.84,) * 3 if abs(q.z - fc.z + 0.004) < 0.004 and nn.y > 0.2 else None)       # the seam round the back
    F.add(rbox(f"{F.pre}_gthumb_{S}", fc + V((-0.05 * s, -0.04, 0.016)), (0.024 * size, 0.03 * size, 0.042 * size), F.m(part), crease=0.15, level=3, rot=(math.radians(-15), 0, math.radians(20 * s))), f"hand.{S}")
    wr = F.side(s, "wr")
    cf = F.add(lathe(f"{F.pre}_gcuff_{S}", [(0.0, 0.05 * size), (0.04, 0.056 * size), (0.85, 0.056 * size), (1.0, 0.05 * size)], F.m(cuff_part, rough=0.45), fc.lerp(wr, 0.55), wr.lerp(F.side(s, "el"), 0.3), segs=18, crease={1: 0.8, 2: 0.8}), f"hand.{S}")
    lace = ratio("#d8d2c4", F.col(cuff_part)) if False else (0.55, 0.55, 0.55)
    paint(cf, lambda q, nn: lace if (nn.y < -0.5 and abs(q.x - wr.x) < 0.004) else None)


def leg(F, s, thigh="skin", shin="skin", r=1.0):
    S = "L" if s > 0 else "R"
    hip, an, kn = F.side(s, "hip"), F.side(s, "an"), F.knee(s)
    F.add(lathe(f"{F.pre}_thigh_{S}", [(-0.08, 0.035 * r), (0.0, 0.062 * r), (0.5, 0.06 * r), (1.0, 0.049 * r), (1.08, 0.035 * r)], F.m(thigh), hip, kn, segs=16), f"thigh.{S}")
    F.add(ellipsoid(f"{F.pre}_knee_{S}", kn + V((0, -0.006, 0)), (0.047 * r, 0.047 * r, 0.047 * r), F.m(shin), 16, 10), f"shin.{S}")
    F.add(lathe(f"{F.pre}_shin_{S}", [(-0.05, 0.035 * r), (0.0, 0.047 * r), (0.35, 0.051 * r), (1.0, 0.037 * r), (1.1, 0.03 * r)], F.m(shin), kn, an, segs=16), f"shin.{S}")


def shorts(F, part, z_top, z_hem, waist, hip_r=1.0, flare=0.006, band=None, stripe=None):
    """trunks: a waist piece on the hips and one leg tube per thigh, crisp hems"""
    K = F.K
    torso(F, [(K["hip"][2] - 0.06, 0.06 * hip_r, 0.05), (K["hip"][2] - 0.03, 0.115 * hip_r, 0.088), (K["hip"][2] + 0.02, waist[0] * 1.02, waist[1] * 1.02), (z_top, waist[0], waist[1]), (z_top + 0.01, waist[0] * 0.9, waist[1] * 0.9)],
          part, name=f"{F.pre}_{part}_waist", crease={3: 0.6})
    if band:
        bp, bh = band
        F.add(vlathe(f"{F.pre}_{bp}_band", [(z_top - bh, waist[0] * 1.03, waist[1] * 1.03), (z_top - bh + 0.004, waist[0] * 1.06, waist[1] * 1.06), (z_top - 0.003, waist[0] * 1.06, waist[1] * 1.06), (z_top + 0.002, waist[0] * 1.0, waist[1] * 1.0)],
                     F.m(bp), segs=24, crease={1: 0.8, 2: 0.8}, close=(False, False)))
    for S, s in SIDES:
        hip, kn = F.side(s, "hip"), F.knee(s)
        t = (hip.z - z_hem) / max(0.01, hip.z - kn.z)
        F.add(lathe(f"{F.pre}_{part}_leg_{S}", [(-0.35, 0.07 * hip_r), (0.0, 0.075 * hip_r), (t - 0.03, 0.072 * hip_r + flare), (t, 0.072 * hip_r + flare), (t + 0.02, 0.06)],
                    F.m(part), hip, kn, segs=18, crease={2: 0.85, 3: 0.85}, close=(True, False)), f"thigh.{S}")
        if stripe:
            sp, w = stripe
            st = F.P[-1]
            paint(st, lambda q, nn, s=s: ratio(sp, F.col(part)) if (abs(nn.x * s) > 0.75) and abs(q.y - 0.0) < w else None)


def boot(F, s, kind, part, sole="#2a2a30", lace=None, top=0.09):
    S = "L" if s > 0 else "R"
    an = F.side(s, "an")
    bone = f"foot.{S}"
    pm = F.m(part, rough=0.45)
    smm = F.m("sole", sole, 0.6)
    if kind == "bare":
        f = rbox(f"{F.pre}_foot_{S}", V((an.x, -0.04, 0.032)), (0.05, 0.088, 0.032), F.m("skin"), crease=0.35, level=3)
        dk = ratio("#9a5a44", F.skin)
        paint(f, lambda q, nn: dk if (q.y < -0.095 and nn.z > 0.2 and any(abs(q.x - an.x - d) < 0.0025 for d in (-0.02, -0.004, 0.012))) else None)
        F.add(f, bone)
        F.add(ellipsoid(f"{F.pre}_btoe_{S}", V((an.x - 0.026 * s, -0.115, 0.03)), (0.018, 0.02, 0.018), F.m("skin"), 12, 8), bone)
        F.add(ellipsoid(f"{F.pre}_ankle_{S}", V((an.x, 0.0, an.z)), (0.04, 0.04, 0.045), F.m("skin"), 16, 10), bone)
        return
    if kind == "skate":
        F.add(vlathe(f"{F.pre}_bootup_{S}", [(0.03, 0.046, 0.054), (an.z + 0.06, 0.05, 0.052), (an.z + top, 0.054, 0.056), (an.z + top + 0.01, 0.044, 0.046)], pm, cx=an.x, cy=0.01, segs=16, crease={2: 0.7}, close=(True, False)), bone)
        F.add(rbox(f"{F.pre}_foot_{S}", V((an.x, -0.045, 0.05)), (0.05, 0.082, 0.032), pm, crease=0.4, level=3), bone)
        F.add(rbox(f"{F.pre}_holder_{S}", V((an.x, -0.035, 0.016)), (0.02, 0.085, 0.012), F.m("holder", "#f2f0ea", 0.4), crease=0.7, level=2), bone)
        F.add(rbox(f"{F.pre}_blade_{S}", V((an.x, -0.035, 0.002)), (0.006, 0.098, 0.006), clay_material("steel", "#c8ccd4", 0.25, "gloss"), crease=0.85, level=2), bone)
        return
    if kind == "cowboy":
        up = F.add(vlathe(f"{F.pre}_bootup_{S}", [(0.03, 0.044, 0.05), (an.z + 0.04, 0.046, 0.05), (an.z + top, 0.054, 0.058), (an.z + top + 0.004, 0.056, 0.06), (an.z + top + 0.008, 0.046, 0.05)],
                              pm, cx=an.x, cy=0.012, segs=18, crease={2: 0.8, 3: 0.8}, close=(True, False)), bone)
        st = ratio("#e8c890", F.col(part))
        paint(up, lambda q, nn: st if abs((q.z - an.z - 0.06) - 0.025 * math.sin((q.x - an.x) * 90)) < 0.0028 and abs(nn.y) > 0.4 else None)
        f = rbox(f"{F.pre}_foot_{S}", V((an.x, -0.05, 0.038)), (0.044, 0.09, 0.032), pm, crease=0.45, level=3)
        warp(f, lambda q: V((an.x + (q.x - an.x) * (1 - 0.55 * smooth(-0.07, -0.14, q.y)), q.y - 0.012 * smooth(-0.07, -0.14, q.y), q.z + 0.012 * smooth(-0.1, -0.14, q.y))))
        F.add(f, bone)
        F.add(rbox(f"{F.pre}_sole_{S}", V((an.x, -0.055, 0.012)), (0.046, 0.088, 0.008), smm, crease=0.8, level=2), bone)
        F.add(rbox(f"{F.pre}_heel_{S}", V((an.x, 0.022, 0.016)), (0.032, 0.022, 0.016), smm, crease=0.8, level=2), bone)
        return
    # sports / boxing boot: a high laced upper, a rounded foot and a crisp sole
    up = F.add(vlathe(f"{F.pre}_bootup_{S}", [(0.03, 0.048, 0.054), (an.z + 0.03, 0.05, 0.054), (an.z + top - 0.006, 0.05, 0.052), (an.z + top, 0.052, 0.054), (an.z + top + 0.004, 0.042, 0.044)],
                          pm, cx=an.x, cy=0.012, segs=18, crease={2: 0.8, 3: 0.8}, close=(True, False)), bone)
    f = F.add(rbox(f"{F.pre}_foot_{S}", V((an.x, -0.042, 0.04)), (0.05, 0.088, 0.034), pm, crease=0.4, level=3), bone)
    F.add(rbox(f"{F.pre}_sole_{S}", V((an.x, -0.042, 0.011)), (0.053, 0.093, 0.011), smm, crease=0.85, level=2), bone)
    if lace:
        lc = ratio(lace, F.col(part))
        for ob in (up, f):
            paint(ob, lambda q, nn: lc if (nn.y < -0.45 and (abs(q.x - an.x) < 0.003 or abs(abs(q.x - an.x) - abs(math.sin((q.z + q.y) * 260)) * 0.016) < 0.0025) and abs(q.x - an.x) < 0.018) else None)


def finish_rig(F, raise_l=False):
    K = F.K
    return bcp.rig_from(K, (0.2, 0.06, 0.075), head=[], chest=[])


# ------------------------------------------------------------------------------------------------ the five
def duque():
    """relampago -> DUQUE, the boxer: a tall flat-top, big red gloves, satin trunks, white boots, a plaster on his nose"""
    K, _ = bct.toy(h=1.02, sw=1.12, bulk=1.05, head=0.98, legb=0.95, fist=1.15)
    F = Fig("rel", K, "#9a6440")
    F.m("gloves", "#d8282a"); F.m("trunks", "#d8282a"); F.m("trim", "#f4f0e6"); F.m("boots", "#f4f0e6"); F.m("hair", "#1c1614")
    H = Head(F, jaw=1.3, chin=1.0, ridge=1.3, cheeks=1.0, ex=0.37, ez=0.08, er=0.33)
    H.paint_face(stubble="#5a3a2a", blush=0.2)
    H.eyes(iris="#6a3a1a", cover=0.36, tilt=12, look=(0.05, 0.0))
    H.brows("#1c1614", angry=0.7, thick=1.15)
    H.nose("boxer", 0.95, plaster="#f2e6d0")
    H.mouth("smirk", 0.95, z=-0.52, lip=True)
    H.ears(1.0)
    # the flat-top: hair straight up, cut flat, short at the sides
    hc, hs = H.c, H.s
    H.hair("hair", "#1c1614", lo=lambda a: 30 - 10 * math.cos(math.radians(a) * 2) - 22 * smooth(90, 180, abs(a)) + 6 * math.exp(-(a / 25) ** 2), k=1.025, thick=0.014)
    neck(F, 0.056)
    # a V torso: broad chest, narrow waist; pecs and abs painted
    torso(F, [(0.37, 0.07, 0.06), (0.4, 0.104, 0.078), (0.46, 0.108, 0.08), (0.53, 0.128, 0.088, -0.004), (0.6, 0.152, 0.094, -0.008), (0.655, 0.16, 0.09, -0.004), (0.7, 0.11, 0.075), (0.725, 0.05, 0.05)], "skin", name="rel_body")
    body = F.P[-1]
    dk = ratio("#6a3c24", F.skin)

    def abs_(q, nn):
        if nn.y > -0.2:
            return None
        ax, z = abs(q.x), q.z
        v = 0.0
        if ax < 0.135 and 0.5 < z < 0.64:
            v = max(v, line(z - (0.575 - 1.6 * (ax - 0.075) ** 2 * 6), 0.006))           # the lower edge of the pecs
        if ax < 0.007 and 0.43 < z < 0.6:
            v = max(v, line(ax, 0.004))
        for zz in (0.515, 0.475):
            if ax < 0.05:
                v = max(v, line(z - zz - 0.02 * ax, 0.0035) * 0.8)
        v = max(v, 0.9 * g2(q.x, z, 0.0, 0.44, 0.006, 0.007))
        return mix((1, 1, 1), dk, 0.22 * v)
    paint(body, abs_)
    shorts(F, "trunks", 0.47, 0.33, (0.112, 0.084), hip_r=1.02, flare=0.01, band=("trim", 0.035), stripe=("#f4f0e6", 0.008))
    for S, s in SIDES:
        arm(F, s, r=1.05)
        boxing_glove(F, s, "gloves", "trim", 1.15)
        leg(F, s, r=0.95)
        boot(F, s, "sport", "boots", sole="#2a2a30", lace="#c8c0b0", top=0.11)
    return F, dict(brow=["rel_brow"], mouth=["rel_mouth"])


def yama():
    """titan -> YAMA, the sumo: a topknot, a thick purple belt with a fringe, a huge firm body, bare feet"""
    K, _ = bct.toy(h=1.06, sw=1.3, bulk=1.25, head=1.0, legb=1.25, fist=1.2, hipw=1.2)
    F = Fig("tit", K, "#e0a47c")
    F.m("mawashi", "#5a2a8a"); F.m("fringe", "#e8c040"); F.m("hair", "#16121a")
    H = Head(F, jaw=1.5, chin=0.7, ridge=1.0, cheeks=1.6, ex=0.34, ez=0.06, er=0.27)
    H.paint_face(stubble=None, blush=0.45)
    H.eyes(iris="#3a2414", cover=0.5, tilt=-4, look=(0.0, -0.05))
    H.brows("#16121a", angry=0.35, thick=1.35)
    H.nose("round", 1.15)
    H.mouth("frown", 0.85, z=-0.55, lip=True)
    H.ears(1.1)
    hc, hs = H.c, H.s
    H.hair("hair", "#16121a", lo=lambda a: 30 - 8 * math.cos(math.radians(a) * 2) - 30 * smooth(90, 180, abs(a)), k=1.02, thick=0.01)
    # the topknot (chonmage): a short folded tail of hair on the crown, tied at its root
    t0 = hc + V((0, 0.02, hs.z * 0.98))
    F.add(tube("tit_knot", [t0 + V((0, 0.03, -0.01)), t0 + V((0, 0.0, 0.03)), t0 + V((0, -0.05, 0.045)), t0 + V((0, -0.1, 0.028))], [0.024, 0.03, 0.028, 0.02], F.m("hair"), segs=12, flat=0.6, up=(0, 0, 1), level=2), "head")
    F.add(tube("tit_tie", [t0 + V((-0.03, 0.0, 0.03)), t0 + V((0, -0.006, 0.045)), t0 + V((0.03, 0.0, 0.03))], 0.007, F.m("tie", "#f4f0e6"), segs=8), "head")
    neck(F, 0.075)
    # one big, firm, round trunk (chest and belly one egg, not a hanging belly)
    torso(F, [(0.37, 0.09, 0.08), (0.4, 0.15, 0.13), (0.46, 0.185, 0.16, -0.02), (0.53, 0.195, 0.165, -0.022), (0.6, 0.19, 0.145, -0.012), (0.66, 0.18, 0.115), (0.72, 0.12, 0.085), (0.745, 0.06, 0.05)], "skin", name="tit_body")
    body = F.P[-1]
    dk = ratio("#a8644a", F.skin)
    paint(body, lambda q, nn: mix((1, 1, 1), dk, 0.3 * max(line(q.z - (0.6 - 3.5 * (abs(q.x) - 0.085) ** 2), 0.006) * (abs(q.x) < 0.15) * (nn.y < -0.3),
                                                         0.9 * g2(q.x, q.z, 0, 0.5, 0.007, 0.009) * (nn.y < -0.3))))
    # the mawashi: a thick belt (crisp edges), the knot panel behind and a fringe of stiff cords in front
    z0, z1 = 0.405, 0.475
    bw = F.add(vlathe("tit_mawashi", [(z0 - 0.002, 0.15, 0.14, -0.012), (z0, 0.178, 0.165, -0.016), (z1, 0.188, 0.172, -0.02), (z1 + 0.003, 0.168, 0.155, -0.018)], F.m("mawashi", rough=0.5), segs=32, crease={1: 0.85, 2: 0.85}, close=(False, False)))
    paint(bw, lambda q, nn: (0.82,) * 3 if abs(q.z - (z0 + z1) / 2) < 0.003 else None)
    torso(F, [(0.31, 0.03, 0.06), (0.33, 0.07, 0.13), (0.37, 0.12, 0.15), (0.41, 0.15, 0.16, -0.012)], "mawashi", name="tit_mawashi_low", crease={2: 0.4})
    F.add(rbox("tit_mawashi_knot", V((0, 0.17, 0.44)), (0.05, 0.03, 0.05), F.m("mawashi"), crease=0.4, level=3))
    for i in range(9):
        x = -0.08 + 0.02 * i
        p0 = V((x, -0.172 - 0.004 * math.cos(x * 12), 0.44))
        F.add(tube(f"tit_fringe{i}", [p0, p0 + V((0, -0.012, -0.06)), p0 + V((0, -0.014, -0.12))], [0.0065, 0.006, 0.006], F.m("fringe"), segs=8, level=1), "hips")
    for S, s in SIDES:
        arm(F, s, r=1.35)
        fist(F, s, "skin", 1.2)
        leg(F, s, r=1.45)
        boot(F, s, "bare", "skin")
    return F, dict(brow=["tit_brow"], mouth=["tit_mouth"])


def sensei():
    """doble -> SENSEI, the karate master: bald with grey sides, a red headband with long tails, a long grey
    moustache and goatee, a white gi with a black belt, bare feet"""
    K, _ = bct.toy(h=1.0, sw=1.0, bulk=0.95, head=0.98, legb=1.0, fist=1.05)
    F = Fig("dob", K, "#d8a070")
    F.m("gi", "#f4f1ea"); F.m("belt", "#1c1a1e"); F.m("band", "#d22a2a"); F.m("grey", "#c8c6c4")
    H = Head(F, jaw=0.9, chin=0.8, ridge=1.4, cheeks=1.2, ex=0.35, ez=0.1, er=0.27)
    H.paint_face(stubble=None, blush=0.15)
    H.eyes(iris="#4a6a7a", cover=0.55, tilt=12, look=(0.05, 0.0))
    H.brows("#e4e2de", angry=0.25, thick=1.15, bushy=True, lift=-0.04)
    H.nose("hook", 1.05)
    H.mouth("flat", 0.7, z=-0.5, lip=False)
    H.ears(1.15)
    hc, hs = H.c, H.s
    # wrinkles on the forehead
    paint(H.ob, lambda q, nn: (0.8,) * 3 if (nn.y < -0.5 and abs(q.x - hc.x) < hs.x * 0.45 and any(abs((q.z - hc.z) / hs.z - zz - 0.06 * ((q.x - hc.x) / hs.x) ** 2) < 0.012 for zz in (0.5, 0.62))) else None)
    # grey hair round the back and sides, bald on top
    gr = H.hair("grey", "#a8a49e", lo=lambda a: -30 + 6 * smooth(110, 180, abs(a)) - 5 * abs(math.sin(math.radians(a) * 9)), hi=lambda a: -30 + 30 * smooth(96, 128, abs(a)), a0=math.radians(96), a1=math.radians(264), k=1.03, thick=0.02, strands=False)
    warp(gr, lambda q: hc + (q - hc) * (1 + 0.05 * abs(math.sin(math.atan2(q.x - hc.x, q.y - hc.y) * 7)) ** 0.5))     # tufts
    # the headband round the forehead, with two long tails behind
    bandz = 0.62
    F.add(vlathe("dob_band", [(hc.z + hs.z * (bandz - 0.11), hs.x * 1.02, hs.y * 1.02, 0.0), (hc.z + hs.z * (bandz - 0.1), hs.x * 1.06, hs.y * 1.06), (hc.z + hs.z * (bandz + 0.06), hs.x * 0.97, hs.y * 0.97), (hc.z + hs.z * (bandz + 0.07), hs.x * 0.92, hs.y * 0.92)],
                 F.m("band"), cx=hc.x, cy=hc.y, segs=40, crease={1: 0.8, 2: 0.8}, close=(False, False)), "head")
    kn = hc + V((0.03, hs.y * 1.0, hs.z * (bandz - 0.02)))
    F.add(ellipsoid("dob_bandknot", kn, (0.022, 0.016, 0.02), F.m("band"), 16, 10), "head")
    for i, (dx, dz) in enumerate(((0.05, -0.02), (0.075, -0.05))):
        F.add(tube(f"dob_tail{i}", [kn, kn + V((dx * 0.5, 0.05, -0.01)), kn + V((dx, 0.1, dz)), kn + V((dx * 1.3, 0.15, dz * 2.2))], [0.012, 0.012, 0.011, 0.009], F.m("band"), segs=10, flat=0.3, up=(1, 0, 0.3), level=2), "head")
    # a long drooping moustache and a pointed goatee
    for S, s in SIDES:
        p0, _ = H.pt(0.03 * s, -0.36, 0.002)
        pts = [p0, p0 + V((0.03 * s, -0.004, -0.01)), p0 + V((0.05 * s, -0.008, -0.045)), p0 + V((0.056 * s, -0.004, -0.1)), p0 + V((0.054 * s, 0.002, -0.14))]
        F.add(tube(f"dob_stache{s}", pts, [0.009, 0.011, 0.009, 0.007, 0.004], F.m("grey"), segs=10, level=2), "head")
    cp, _ = H.pt(0, -0.78, -0.004)
    F.add(lathe("dob_goatee", [(0.0, 0.02, 0.014), (0.4, 0.017, 0.012), (1.0, 0.002, 0.002)], F.m("grey"), cp, cp + V((0, -0.01, -0.07)), segs=12), "head")
    neck(F, 0.05)
    # the gi jacket: a lathed torso, crossed lapels, a black belt with a knot and two ends
    torso(F, [(0.33, 0.095, 0.08), (0.36, 0.122, 0.096), (0.42, 0.118, 0.09), (0.5, 0.124, 0.09), (0.6, 0.142, 0.095), (0.65, 0.148, 0.092), (0.7, 0.1, 0.07), (0.722, 0.052, 0.05)], "gi", name="dob_gi", crease={1: 0.7})
    gi = F.P[-1]
    paint(gi, lambda q, nn: (0.78,) * 3 if (nn.y < -0.3 and abs(abs(q.x) - (0.06 - (q.z - 0.47) * 0.5)) < 0.004 and 0.45 < q.z < 0.7) else None)
    for S, s in SIDES:       # lapels: a raised band down each side of the V
        pts = [V((0.045 * s, -0.07, 0.715)), V((0.03 * s, -0.093, 0.62)), V((0.0, -0.1, 0.52)), V((-0.04 * s, -0.098, 0.46))]
        F.add(tube(f"dob_lapel{s}", pts, 0.009, F.m("gi"), segs=10, flat=0.45, up=(0, -1, 0), level=2))
    F.add(vlathe("dob_belt", [(0.43, 0.122, 0.092), (0.432, 0.128, 0.098), (0.462, 0.128, 0.098), (0.464, 0.122, 0.092)], F.m("belt"), segs=28, crease={1: 0.85, 2: 0.85}, close=(False, False)))
    F.add(rbox("dob_beltknot", V((0.015, -0.1, 0.447)), (0.022, 0.012, 0.018), F.m("belt"), crease=0.4, level=2), "hips")
    for i, dx in enumerate((-0.01, 0.03)):
        F.add(tube(f"dob_beltend{i}", [V((0.015, -0.104, 0.44)), V((0.015 + dx, -0.11, 0.4)), V((0.015 + dx * 1.4, -0.108, 0.36))], 0.008, F.m("belt"), segs=8, flat=0.45, up=(0, -1, 0), level=2), "hips")
    # wide trousers, flaring at the ankle
    for S, s in SIDES:
        hip, kn, an = F.side(s, "hip"), F.knee(s), F.side(s, "an")
        F.add(lathe(f"dob_pant_{S}", [(-0.3, 0.07), (0.0, 0.074), (1.0, 0.064), (1.08, 0.05)], F.m("gi"), hip, kn, segs=18), f"thigh.{S}")
        F.add(lathe(f"dob_pantl_{S}", [(-0.1, 0.058), (0.0, 0.064), (0.85, 0.064), (0.88, 0.066), (0.9, 0.05)], F.m("gi"), kn, an, segs=18, crease={2: 0.85, 3: 0.85}, close=(True, False)), f"shin.{S}")
        arm(F, s, upper="gi", fore="skin", r=1.0, sleeve=("gi", 0.55, 0.018, 0.85))
        fist(F, s, "skin", 1.05)
        boot(F, s, "bare", "skin")
    return F, dict(brow=["dob_brow"], mouth=["dob_mouth"])


def tex():
    """sonrisa -> TEX, the rodeo cowboy: a big hat, a lasso twirled high in his left hand, a plaid shirt and
    leather vest, a big buckle, jeans and heeled boots, a horseshoe moustache"""
    K, _ = bct.toy(h=1.04, sw=1.05, bulk=1.0, head=0.98, legb=1.0, fist=1.05, raise_l=True)
    F = Fig("son", K, "#d08860")
    F.m("hat", "#8a5a30"); F.m("shirt", "#d83a34"); F.m("vest", "#5a3420"); F.m("jeans", "#3a5a98"); F.m("boots", "#6a3a1e"); F.m("buckle", "#e8b840", 0.3)
    F.m("rope", "#d8b878"); F.m("bandana", "#2a58b8"); F.m("belt", "#3a2416"); F.m("stache", "#5a3018")
    H = Head(F, jaw=1.2, chin=1.1, ridge=1.1, cheeks=1.0, ex=0.35, ez=0.07, er=0.3)
    H.paint_face(stubble="#7a5040", blush=0.35)
    H.eyes(iris="#3a7a6a", cover=0.4, tilt=-6, look=(0.06, 0.05))
    H.brows("#5a3018", angry=-0.2, thick=1.1, lift=0.02)
    H.nose("round", 1.1)
    H.mouth("grin", 1.0, z=-0.54, teeth=True, lip=False)
    H.ears(1.0)
    hc, hs = H.c, H.s
    H.hair("hairb", "#6a3a1c", lo=lambda a: -26 + 8 * smooth(120, 180, abs(a)) - 4 * abs(math.sin(math.radians(a) * 8)), hi=lambda a: -26 + 50 * smooth(100, 130, abs(a)), a0=math.radians(100), a1=math.radians(260), k=1.025, thick=0.012)
    for S, s in SIDES:      # a horseshoe moustache: over the lip and down past the corners
        p0, _ = H.pt(0.0, -0.4, 0.003)
        pts = [p0 + V((0.003 * s, 0, 0.004)), p0 + V((0.05 * s, -0.002, 0.0)), p0 + V((0.072 * s, 0.006, -0.03)), p0 + V((0.074 * s, 0.014, -0.075))]
        F.add(tube(f"son_stache{s}", pts, [0.014, 0.014, 0.011, 0.008], F.m("stache"), segs=10, flat=0.8, level=2), "head")
    # the hat: a pinched crown, a band, a wide brim curled up at the sides
    crown = vlathe("son_hatcrown", [(hc.z + hs.z * 0.55, hs.x * 0.82, hs.y * 0.86), (hc.z + hs.z * 0.95, hs.x * 0.84, hs.y * 0.86), (hc.z + hs.z * 1.45, hs.x * 0.74, hs.y * 0.78), (hc.z + hs.z * 1.58, hs.x * 0.62, hs.y * 0.66), (hc.z + hs.z * 1.6, hs.x * 0.2, hs.y * 0.2)],
                   F.m("hat", rough=0.7), cx=hc.x, cy=hc.y, segs=28, crease={2: 0.4}, level=2)
    zt = hc.z + hs.z * 1.6
    warp(crown, lambda q: q - V((0, 0, 0.035 * math.exp(-(((q.x - hc.x) / 0.04) ** 2)) * smooth(zt - 0.06, zt, q.z))) + V((0, 0.02 * math.exp(-(((q.x - hc.x) / 0.05) ** 2)) * smooth(-0.3, -0.9, (q.y - hc.y) / hs.y) * smooth(zt - 0.12, zt, q.z), 0)))
    F.add(crown, "head")
    F.add(vlathe("son_hatband", [(hc.z + hs.z * 0.6, hs.x * 0.86, hs.y * 0.89), (hc.z + hs.z * 0.61, hs.x * 0.88, hs.y * 0.91), (hc.z + hs.z * 0.76, hs.x * 0.875, hs.y * 0.9), (hc.z + hs.z * 0.77, hs.x * 0.85, hs.y * 0.88)],
                 F.m("band", "#2a1a12"), cx=hc.x, cy=hc.y, segs=28, crease={1: 0.8, 2: 0.8}, close=(False, False)), "head")
    bz = hc.z + hs.z * 0.6
    brim = lathe("son_brim", [(0.0, hs.x * 0.8, hs.y * 0.84), (0.0, hs.x * 1.9, hs.y * 1.75), (1.0, hs.x * 1.92, hs.y * 1.77), (1.0, hs.x * 0.8, hs.y * 0.84)], F.m("hat"),
                 (hc.x, hc.y, bz - 0.006), (hc.x, hc.y, bz + 0.006), segs=40, crease={1: 0.6, 2: 0.6}, close=(False, False), level=2)
    warp(brim, lambda q: q + V((0, 0, 0.9 * max(0, abs(q.x - hc.x) - hs.x * 0.8) ** 2 - 0.02 * smooth(-0.5, -1.2, (q.y - hc.y) / hs.y))))
    F.add(brim, "head")
    neck(F, 0.054)
    F.add(rbox("son_bandana", V((0, -0.07, K["neck"] - 0.02)), (0.06, 0.02, 0.04), F.m("bandana"), crease=0.2, level=3, rot=(math.radians(-10), 0, math.radians(45))), "chest")
    F.add(vlathe("son_bandring", [(K["neck"] - 0.02, 0.06, 0.058), (K["neck"] + 0.02, 0.058, 0.056)], F.m("bandana"), segs=16, close=(False, False)), "neck")
    # the shirt: plaid painted; the vest: the same lathe, larger, open at the front
    torso(F, [(0.37, 0.1, 0.08), (0.42, 0.116, 0.088), (0.5, 0.122, 0.09), (0.6, 0.142, 0.094), (0.65, 0.15, 0.092), (0.7, 0.1, 0.07), (0.722, 0.052, 0.05)], "shirt", name="son_shirt")
    pl = ratio("#7a1a1a", "#d83a34"); pw = ratio("#f0d0c8", "#d83a34")

    def plaid(q, nn):
        a = abs(math.sin(q.x * 70)) ** 6
        b = abs(math.sin(q.z * 70)) ** 6
        m = mix((1, 1, 1), pl, 0.55 * (a + b))
        if abs(math.sin(q.x * 70 + 1.2)) ** 30 > 0.5 or abs(math.sin(q.z * 70 + 1.2)) ** 30 > 0.5:
            m = mix(m, pw, 0.5)
        return m
    paint(F.P[-1], plaid)
    vest = vlathe("son_vest", [(0.42, 0.124, 0.096), (0.5, 0.13, 0.098), (0.6, 0.15, 0.102), (0.65, 0.158, 0.1), (0.7, 0.106, 0.076)], F.m("vest", rough=0.55), segs=28, level=2, close=(False, False))
    bm_del = [v.index for v in vest.data.vertices if v.co.y < -0.04 and abs(v.co.x) < 0.035 + (v.co.z - 0.42) * 0.12]
    import bmesh as _bm
    bm = _bm.new(); bm.from_mesh(vest.data); bm.verts.ensure_lookup_table()
    _bm.ops.delete(bm, geom=[bm.verts[i] for i in bm_del], context='VERTS'); bm.to_mesh(vest.data); bm.free()
    sol = vest.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = 0.008; sol.offset = 1
    import clay_lib as _cl
    _cl._apply_all(vest)
    for p in vest.data.polygons:
        p.use_smooth = True
    F.add(vest)
    stv = ratio("#e8c890", "#5a3420")
    paint(vest, lambda q, nn: stv if (abs(q.y + 0.04) < 0.004 or q.z < 0.428) and nn.y < 0 else None)
    # jeans with a belt and a big buckle
    shorts(F, "jeans", 0.44, 0.24, (0.118, 0.09), hip_r=1.0, flare=0.0, band=("belt", 0.022))
    F.add(rbox("son_buckle", V((0, -0.098, 0.43)), (0.034, 0.008, 0.024), F.m("buckle", rough=0.3), crease=0.75, level=2), "hips")
    for S, s in SIDES:
        kn, an = F.knee(s), F.side(s, "an")
        F.add(lathe(f"son_jeansl_{S}", [(-0.15, 0.058), (0.0, 0.058), (1.0, 0.05)], F.m("jeans"), kn, an, segs=16, close=(True, False)), f"shin.{S}")
        arm(F, s, upper="shirt", fore="shirt", r=1.0, cuff=("shirt", 0.8, 0.044))
        paint(F.P[-1], plaid)
        fist(F, s, "skin", 1.05)
        boot(F, s, "cowboy", "boots", sole="#2a1a12", top=0.12)
        F.add(ellipsoid(f"son_knee_{S}", kn, (0.05, 0.05, 0.05), F.m("jeans"), 16, 10), f"shin.{S}")
    for ob in F.P:
        if re.match(r"son_(uarm|farm|delt|elbow)_", ob.name):
            paint(ob, plaid)
    # the lasso: a big loop twirled over the raised left hand
    fcl = V(K["fc_l"])
    c0 = fcl + V((-0.06, -0.02, 0.17))
    loop = [c0 + V((0.17 * math.cos(a), 0.15 * math.sin(a), 0.03 * math.sin(a * 2))) for a in [2 * math.pi * i / 28 for i in range(28)]]
    F.add(tube("son_lasso", loop, 0.009, F.m("rope", rough=0.8), segs=8, closed=True), "hand.L")
    F.add(tube("son_lassoline", [fcl + V((0, 0, 0.03)), fcl.lerp(loop[14], 0.5) + V((0.0, 0, 0.02)), loop[14]], 0.0075, F.m("rope"), segs=8), "hand.L")
    return F, dict(brow=["son_brow"], mouth=["son_mouth"])


def bloque():
    """casco -> BLOQUE, the hockey enforcer: a helmet with a cage, a mullet, a missing tooth, a padded
    striped jersey, big gloves, pads and skates"""
    K, _ = bct.toy(h=1.04, sw=1.25, bulk=1.15, head=0.98, legb=1.1, fist=1.2)
    F = Fig("cas", K, "#f0b896")
    F.m("jersey", "#f07a1a"); F.m("stripe", "#1c1c22"); F.m("white", "#f4f1ea"); F.m("helmet", "#1c1c22", 0.35); F.m("pants", "#1c1c22"); F.m("gloves", "#1c1c22", 0.45)
    F.m("cage", "#d8dce4", 0.3); F.m("skates", "#1c1c22", 0.4)
    H = Head(F, jaw=1.4, chin=1.2, ridge=1.2, cheeks=1.1, ex=0.35, ez=0.07, er=0.29)
    H.paint_face(stubble="#8a6a5a", blush=0.55)
    H.eyes(iris="#3a6ac8", cover=0.4, tilt=6, look=(0.04, 0.0))
    H.brows("#a8682a", angry=0.4, thick=1.15)
    H.nose("round", 1.0)
    H.mouth("grin", 1.05, z=-0.55, teeth=True, gap=True, lip=False)
    H.ears(1.0)
    hc, hs = H.c, H.s
    # a scar on the cheek
    paint(H.ob, lambda q, nn: ratio("#c07060", F.skin) if (nn.y < -0.3 and abs((q.x - hc.x) + 0.6 * (q.z - hc.z) - 0.09) < 0.0025 and -0.12 < (q.z - hc.z) / hs.z < 0.02 and q.x > hc.x) else None)
    # the mullet: out from under the helmet at the back
    mul = H.hair("mullet", "#8a5424", lo=lambda a: -66 + 24 * smooth(150, 110, abs(a)) - 5 * abs(math.sin(math.radians(a) * 8)), hi=lambda a: -66 + 84 * smooth(105, 135, abs(a)), a0=math.radians(105), a1=math.radians(255), k=1.03, thick=0.016)
    warp(mul, lambda q: q + V((0, 0.012 * smooth(0.0, -0.8, (q.z - hc.z) / hs.z), -0.02 * smooth(0.0, -0.8, (q.z - hc.z) / hs.z))))
    # the helmet: a dome with ear guards and a crisp edge, the cage in front of the face
    hel = shell("cas_helmet", hc, hs * 1.1, F.m("helmet"), keep=lambda u: u.z > 0.3 - 0.3 * max(0, u.y), thick=0.012, level=2)
    warp(hel, lambda q: q + V((0, 0, 0.0)))
    F.add(hel, "head")
    F.add(vlathe("cas_helmetrim", [(hc.z + hs.z * 0.3, hs.x * 1.06, hs.y * 1.06), (hc.z + hs.z * 0.33, hs.x * 1.1, hs.y * 1.1), (hc.z + hs.z * 0.44, hs.x * 1.08, hs.y * 1.08), (hc.z + hs.z * 0.47, hs.x * 1.02, hs.y * 1.02)],
                 F.m("jersey"), cx=hc.x, cy=hc.y, segs=40, crease={1: 0.85, 2: 0.85}, close=(False, False)), "head")
    Rc, yc = hs.x * 1.12, hc.y - 0.01             # the cage: a curved grid in front of the face, on two side posts
    cp = lambda th, zr: V((hc.x + Rc * math.sin(th), yc - Rc * 1.02 * math.cos(th), hc.z + zr * hs.z))
    ths = [math.radians(a) for a in range(-62, 63, 8)]
    for zr in (0.02, -0.4, -0.78):
        F.add(tube(f"cas_cageh{int(-zr*100)}", [cp(t, zr) for t in ths], 0.0045, F.m("cage"), segs=8, level=1), "head")
    for a in (-38, -13, 13, 38):
        F.add(tube(f"cas_cagev{a + 50}", [cp(math.radians(a), zr) for zr in (0.06, -0.2, -0.5, -0.82)], 0.0045, F.m("cage"), segs=8, level=1), "head")
    for sx in (1, -1):
        F.add(tube(f"cas_cagep{sx + 1}", [cp(math.radians(62 * sx), 0.06), cp(math.radians(62 * sx), -0.8)], 0.005, F.m("cage"), segs=8, level=1), "head")
    neck(F, 0.06)
    # the jersey over shoulder pads: wide, square shoulders, stripes at the hem; laces at the collar
    torso(F, [(0.37, 0.12, 0.09), (0.39, 0.135, 0.1), (0.5, 0.135, 0.098), (0.6, 0.158, 0.106), (0.665, 0.18, 0.11), (0.7, 0.14, 0.09), (0.725, 0.06, 0.055)], "jersey", name="cas_jersey", crease={1: 0.7})
    jer = F.P[-1]
    sw = ratio("#f4f1ea", "#f07a1a"); sb = ratio("#1c1c22", "#f07a1a")
    paint(jer, lambda q, nn: sb if 0.405 < q.z < 0.425 else (sw if (0.395 < q.z < 0.405 or 0.425 < q.z < 0.435) else None))
    for S, s in SIDES:
        arm(F, s, upper="jersey", fore="jersey", r=1.25, shoulder=True)
        el, wr = F.side(s, "el"), F.side(s, "wr")
        for ob in F.P[-4:]:
            if "_farm_" in ob.name:
                paint(ob, lambda q, nn, el=el, wr=wr: sb if abs((q - el).dot((wr - el).normalized()) - 0.06) < 0.012 else (sw if abs((q - el).dot((wr - el).normalized()) - 0.06) < 0.02 else None))
        # big hockey gloves: a boxy cuff and a padded fist
        fc = F.side(s, "fc")
        F.add(rbox(f"cas_glove_{S}", fc + V((0.002 * s, -0.008, -0.004)), (0.058, 0.062, 0.064), F.m("gloves"), crease=0.4, level=3), f"hand.{S}")
        F.add(lathe(f"cas_gcuff_{S}", [(0.0, 0.062, 0.066), (0.05, 0.068, 0.072), (0.95, 0.07, 0.074), (1.0, 0.062, 0.066)], F.m("jersey", rough=0.5), fc.lerp(wr, 0.6), wr.lerp(el, 0.35), segs=4, crease={0: 0.6, 1: 0.6, 2: 0.6, 3: 0.6}), f"hand.{S}")
        g = F.P[-2]
        paint(g, lambda q, nn, fc=fc: (0.7,) * 3 if (nn.y < -0.3 and any(abs(q.z - fc.z - d) < 0.0035 for d in (-0.015, 0.012))) else None)
        # padded pants (on the hips and thighs), white shin pads, orange socks with a stripe, skates
        hip, kn, an = F.side(s, "hip"), F.knee(s), F.side(s, "an")
        F.add(lathe(f"cas_pants_{S}", [(-0.35, 0.09), (0.0, 0.096), (0.7, 0.094), (0.8, 0.095), (0.82, 0.07)], F.m("pants"), hip, kn, segs=18, crease={2: 0.8, 3: 0.8}, close=(True, False)), f"thigh.{S}")
        F.add(lathe(f"cas_sock_{S}", [(-0.05, 0.05), (0.0, 0.054), (1.0, 0.044), (1.05, 0.03)], F.m("jersey"), kn, an, segs=16), f"shin.{S}")
        paint(F.P[-1], lambda q, nn, kn=kn: sb if abs(q.z - kn.z + 0.06) < 0.008 else None)
        pad = F.add(rbox(f"cas_shinpad_{S}", kn.lerp(an, 0.4) + V((0, -0.036, 0)), (0.04, 0.026, 0.085), F.m("white"), crease=0.45, level=3), f"shin.{S}")
        paint(pad, lambda q, nn, kn=kn: (0.78,) * 3 if nn.y < -0.5 and any(abs(q.z - kn.z + d) < 0.003 for d in (0.05, 0.1)) else None)
        F.add(ellipsoid(f"cas_kneecap_{S}", kn + V((0, -0.04, 0)), (0.046, 0.032, 0.044), F.m("white"), 20, 12), f"shin.{S}")
        boot(F, s, "skate", "skates", top=0.07)
    torso(F, [(0.33, 0.04, 0.05), (0.35, 0.1, 0.09), (0.39, 0.145, 0.108), (0.45, 0.15, 0.11), (0.455, 0.13, 0.1)], "pants", name="cas_pantsw", crease={3: 0.7})
    return F, dict(brow=["cas_brow"], mouth=["cas_mouth"])


SPECS = dict(relampago=duque, titan=yama, doble=sensei, sonrisa=tex, casco=bloque)


def build(name, out, rigged=True):
    reset_scene()
    F, Fc = SPECS[name]()
    parts = F.P
    for o in parts:      # every piece needs the paint layer before they are joined
        toy_kit._paint_attr(o.data)
    bake_vertex_ao(parts, rays=16, dist=0.1, strength=0.8)
    for o in parts:      # AO x paint -> the one colour layer the game reads
        me = o.data
        col, pa = me.color_attributes.get("Col"), me.color_attributes.get("Paint")
        eye = re.search(r"_eye_(p|h)-?1$", o.name) is not None
        for i in range(len(me.vertices)):
            c, p = col.data[i].color, pa.data[i].color
            if eye:
                c = (1.0, 1.0, 1.0, 1.0)
            col.data[i].color = (c[0] * p[0], c[1] * p[1], c[2] * p[2], 1.0)
        me.color_attributes.remove(pa)
        me.color_attributes.active_color = me.color_attributes.get("Col")
    R = bcp.rig_from(F.K, (0.2, 0.06, 0.075), head=[], chest=[])
    eye_c = {}
    for o in parts:
        m = re.search(r"_eye_p(-?1)$", o.name)
        if m:
            c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
            eye_c["L" if m.group(1) == "1" else "R"] = tuple(c)
    eye_z = sum(c[2] for c in eye_c.values()) / len(eye_c)
    face = bcp.face_geom(parts, R, Fc, eye_z)
    print(f"[face] {name}: " + ", ".join(f"{k}={tuple(round(x, 3) for x in v) if hasattr(v, 'x') else round(v, 3)}" for k, v in face.items()))
    if rigged:
        arm_ob = build_armature(f"{name}_rig", bcp.rig_bones(R, eye_c, face))
        arm_ob["clay_character"] = name
        bcp.skin_proto(parts, arm_ob, R, F=Fc, face=face, eye_z=eye_z)
    ob = join(parts, f"{name}_body")
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    print(f"[sport] {name}: height {max(v.z for v in bb) - min(v.z for v in bb):.2f} m, width {max(v.x for v in bb) - min(v.x for v in bb):.2f} m, {len(ob.data.vertices)} verts, {len(ob.data.materials)} materials")
    os.makedirs(out, exist_ok=True)
    export_glb(os.path.join(out, f"{name}.glb"))


if __name__ == "__main__":
    for n in WHO:
        build(n, OUT, "rig" in argv[2:])
