"""AMIR NEWS · ISSUE 02 - "Operation: The Next Idea". Path-traced Cycles, everything built from code.
Workflow based on a prompt by @chetaslua - https://x.com/chetaslua   (skill: blender-film-making)

Hero: AMIR, the golden cube king of the channel (dark face panel, glowing red eyes, gem crown, red cape).
Rival: the Shadow, a black hooded cube with violet eyes, who stole the NEXT GAME file.
Night, a neon city, a chase across rooftops. 16 shots, 24 fps, 630 frames.

  intro     1-40     AMIR close-up on his roof: the eyes switch on, the crown glints.
  city      41-88    crane over the neon city; the Shadow runs across a roof with the glowing file.
  folder    89-118   insert: the TOP SECRET file tumbles through the air (tossed and caught).
  eyes      119-142  extreme close-up: AMIR's eyes narrow. He's on it.
  run       143-190  side-tracking chase; AMIR jumps the first gap.
  leap      191-226  low angle: AMIR leaps the second gap against the moon, slow at the apex.
  feet/cape/look 227-262  three quick cuts: feet land, the cape snaps, the Shadow looks back.
  sign      263-310  the run past the "3 YEARS OF GAMES" billboard.
  catch     311-346  the big jump: AMIR snatches the file out of the Shadow's hand against the moon.
  land      347-358  impact: he lands with the file; the Shadow is gone.
  open      359-394  he opens the file.
  page      395-418  insert: the page inside. NEXT GAME. Nothing else. (silence)
  shock     419-442  his eyes go huge; the crown jumps off his head.
  stamp     443-478  a stamp slams down: NOT INVENTED YET.
  alone     479-550  wide: alone on the edge of the roof, the moon, the city.
  camera    551-630  he turns to us; happy eyes. "What game should I make?"
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
SK = os.path.join(HERE, "..", "..", ".claude", "skills")
sys.path[:0] = [os.path.join(SK, "blender-film", "scripts"), os.path.join(SK, "blender-film-making", "scripts"), HERE]
import filmkit as fk   # noqa: E402
import cinekit as ck   # noqa: E402
import kit             # noqa: E402

args = ck.parse_args()
D, Tr, VTr = ck.D, ck.Tr, ck.VTr
SPP = 12
SHOTS = [
    {"name": "intro", "start": 1, "end": 40, "key": 30},
    {"name": "city", "start": 41, "end": 88, "key": 70},
    {"name": "folder", "start": 89, "end": 118, "key": 104},
    {"name": "eyes", "start": 119, "end": 142, "key": 136},
    {"name": "run", "start": 143, "end": 190, "key": 168},
    {"name": "leap", "start": 191, "end": 226, "key": 208},
    {"name": "feet", "start": 227, "end": 238, "key": 232},
    {"name": "cape", "start": 239, "end": 250, "key": 244},
    {"name": "look", "start": 251, "end": 262, "key": 258},
    {"name": "sign", "start": 263, "end": 310, "key": 282},
    {"name": "catch", "start": 311, "end": 346, "key": 332},
    {"name": "land", "start": 347, "end": 358, "key": 352},
    {"name": "open", "start": 359, "end": 394, "key": 386},
    {"name": "page", "start": 395, "end": 418, "key": 410},
    {"name": "shock", "start": 419, "end": 442, "key": 428},
    {"name": "stamp", "start": 443, "end": 478, "key": 466},
    {"name": "alone", "start": 479, "end": 550, "key": 520},
    {"name": "camera", "start": 551, "end": 630, "key": 612},
]
for s in SHOTS:
    s["spp"] = SPP
LAST = SHOTS[-1]["end"]
SH = {s["name"]: s for s in SHOTS}

# ================================================================ geography
# roofs along +X: (x0, x1, top z). The chase runs +X at y = 0. Gaps are jumped.
ROOFS = [(-7.0, 0.0, 0.0), (1.1, 6.0, 0.0), (7.0, 12.5, -0.3), (13.6, 20.0, 0.15)]
MOON_DIR = Vector((0.35, 0.92, 0.32)).normalized()       # moon behind the chase line, up
MOON = MOON_DIR * 140


def roof_z(x):
    for x0, x1, z in ROOFS:
        if x0 - 0.05 <= x <= x1 + 0.05:
            return z
    return None


# ================================================================ the performance, as data
# AMIR: position along x per frame (pieces per shot; cuts may cheat continuity)
def lerp(a, b, t):
    return a + (b - a) * t


def seg(f, a, b):
    return min(1.0, max(0.0, (f - a) / (b - a)))


def gap_hop(x, xa, xb, za, zb, h):
    """z on an arc across a gap from (xa, za) to (xb, zb)."""
    k = seg(x, xa, xb)
    return lerp(za, zb, k) + h * 4 * k * (1 - k), 0.0 < k < 1.0


def amir_state(f):
    """-> dict: x, y, z, yaw (deg), run (phase or None), air, lean, plus face/arms."""
    S = {"x": -2.0, "y": 0.0, "z": 0.0, "yaw": 0.0, "run": None, "air": False, "lean": 0.0, "hand": None}
    if f <= 142:                       # intro / eyes: standing on roof A, facing the camera, then turning right
        S["yaw"] = 0.0 if f < 128 else lerp(0, 35, ck.ease(seg(f, 128, 140)))
    elif f <= 190:                     # run: roof A -> gap -> roof B
        x = lerp(-2.6, 3.0, (f - 143) / 47)
        z, air = gap_hop(x, -0.05, 1.15, 0.0, 0.0, 0.55)
        S.update(x=x, z=z, yaw=90, run=x / 0.62, air=air, lean=12)
    elif f <= 226:                     # leap B -> C, slow at the apex
        u = seg(f, 191, 226)
        u = 0.5 + 0.5 * math.copysign(abs(2 * u - 1) ** 0.55, 2 * u - 1)
        x = lerp(5.0, 8.0, u)
        z, air = gap_hop(x, 5.95, 7.05, 0.0, -0.3, 0.9)
        S.update(x=x, z=z, yaw=90, run=x / 0.62, air=air, lean=16)
    elif f <= 250:                     # feet / cape: landing and running on C
        x = lerp(7.9, 9.3, (f - 227) / 23)
        S.update(x=x, z=-0.3, yaw=90, run=x / 0.62, lean=12)
    elif f <= 262:
        x = lerp(9.3, 9.9, (f - 251) / 11)
        S.update(x=x, z=-0.3, yaw=90, run=x / 0.62, lean=12)
    elif f <= 310:                     # sign: running past the billboard
        x = lerp(8.6, 12.2, (f - 263) / 47)
        S.update(x=x, z=-0.3, yaw=90, run=x / 0.62, lean=13)
    elif f <= 346:                     # catch: the big jump C -> D, the file changes hands at f332
        u = seg(f, 311, 340)
        x = lerp(11.6, 15.0, ck.ease(u, "out") * 0.35 + u * 0.65)
        z, air = gap_hop(x, 12.3, 14.9, -0.3, 0.15, 1.25)
        S.update(x=x, z=z if f <= 340 else 0.15, yaw=90, run=None if air else x / 0.62, air=air and f <= 340, lean=18 if air else 6)
        S["hand"] = "reach" if 322 <= f < 332 else ("hold" if f >= 332 else None)
    elif f <= 394:                     # land / open
        S.update(x=15.0, z=0.15, yaw=lerp(90, 20, ck.ease(seg(f, 352, 364))), hand="hold" if f < 372 else "open")
    elif f <= 478:                     # shock (page and stamp are inserts)
        S.update(x=15.0, z=0.15, yaw=20, hand="open")
    elif f <= 550:                     # alone on the edge of roof D
        S.update(x=18.9, z=0.15, yaw=lerp(150, 165, ck.ease(seg(f, 479, 550))), hand="low")
    else:                              # to camera
        S.update(x=18.9, z=0.15, yaw=lerp(165, 0, ck.ease(seg(f, 556, 576), "back")), hand="low")
    return S


def shadow_state(f):
    S = {"x": 3.0, "y": 0.35, "z": 0.0, "yaw": 90.0, "run": None, "air": False, "lean": 0.0, "hide": False, "toss": False}
    if f < 41 or (119 <= f < 143):
        S["hide"] = True
    elif f <= 88:
        x = lerp(1.4, 5.0, (f - 41) / 47)
        S.update(x=x, run=x / 0.6, lean=14)
    elif f <= 118:                     # stops, tosses the file and catches it
        S.update(x=5.2, yaw=lerp(90, -10, ck.ease(seg(f, 89, 97))), toss=True)
    elif f <= 190:
        x = lerp(-2.6, 3.0, (f - 143) / 47) + 2.6
        z, air = gap_hop(x, -0.05, 1.15, 0.0, 0.0, 0.55)
        S.update(x=x, z=z, run=x / 0.6, air=air, lean=14)
    elif f <= 226:
        x = lerp(9.0, 10.6, (f - 191) / 35)
        S.update(x=x, z=-0.3, run=x / 0.6, lean=14)
    elif f <= 262:
        x = lerp(10.6, 11.5, (f - 227) / 35)
        S.update(x=x, z=-0.3, run=x / 0.6, lean=14, yaw=90 if f < 251 else lerp(90, -40, ck.ease(seg(f, 251, 257))))
    elif f <= 310:
        x = lerp(10.4, 15.6, (f - 263) / 47)
        z, air = gap_hop(x, 12.45, 13.65, -0.3, 0.15, 0.7)
        S.update(x=x, z=z if x < 13.65 else 0.15, run=x / 0.6, air=air, lean=14)
    elif f <= 346:                     # cornered on D: turns, holds the file up to taunt, loses it, flips away
        if f < 334:
            S.update(x=15.9, z=0.15, yaw=lerp(90, -60, ck.ease(seg(f, 311, 318))))
        else:
            u = seg(f, 334, 346)
            S.update(x=15.9 + 1.8 * u, y=0.35 + 2.5 * u, z=0.15 + 1.6 * math.sin(math.pi * u * 0.8), yaw=-60, air=True, lean=-40 * u)
    else:
        S["hide"] = True
    return S


EYE_OPEN = Tr((1, 0.0), (10, 0.0), (13, 1.0, "back"), (17, 0.7), (20, 1.0, "back"), (119, 1.0), (126, 1.0), (131, 0.42, "back"),
              (142, 0.45), (143, 1.0), (418, 1.0), (419, 1.7, "back"), (442, 1.7), (443, 1.0), (630, 1.0))
EYE_W = Tr((1, 1.0), (418, 1.0), (419, 1.35, "back"), (442, 1.35), (443, 1.0))
HAPPY = Tr((1, 0), (588, 0), (592, 1, "back"), (630, 1))
BLINKS = ck.blink(60, 175, 300, 372, 500, 560)
CROWN_HOP = (420, 432, 0.22)                    # crown jumps off the head in the shock
FILE_TOSS = (90, 116, 0.75)
COVER = Tr((1, 0), (366, 0), (378, 165, "out"), (630, 165))   # file cover opening (deg)
STAMP = Tr((443, 0.6), (452, 0.6), (458, 0.0, "in"), (466, 0.0), (472, 0.5, "out"), (478, 0.5))   # height above page
STAMP_HIT = 458


# ================================================================ materials
def mat_glow(name, color, k, base=(0.02, 0.02, 0.02)):
    n = kit.NT(name)
    n.set("Specular IOR Level", 0.15)
    oi = n.new("ShaderNodeObjectInfo")
    n.set("Base Color", base)
    n.set("Roughness", 0.35)
    n.set("Emission Color", color)
    n.set("Emission Strength", n.math("MULTIPLY", oi.outputs["Alpha"], k))
    return n.mat


def bevel(o, w=0.02, seg=3):
    m = o.modifiers.new("bevel", "BEVEL")
    m.width, m.segments = w, seg
    m.limit_method = "ANGLE"
    try:
        o.data.shade_smooth()
    except AttributeError:
        pass
    return o


def box(name, loc, size, mat, parent=None, bw=0.0, rot=(0, 0, 0)):
    o = fk.prim("cube", name, loc, rot, 1.0, mat, parent, size=1.0)
    o.data.transform(Matrix.Diagonal((*size, 1.0)))       # bake the size so bevels stay even
    if bw:
        bevel(o, bw)
    return o


def boxes(c, h):
    sg = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], dtype=float)
    V = (c[:, None, :] + h[:, None, :] * sg[None]).reshape(-1, 3)
    q = np.array([(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    Q = (np.arange(len(c))[:, None, None] * 8 + q[None]).reshape(-1, 4)
    return V, Q


NEON = np.array([(0.05, 0.75, 1.0), (1.0, 0.12, 0.55), (0.45, 0.25, 1.0), (1.0, 0.55, 0.15), (0.05, 0.75, 1.0)])


def mat_tower(scale=1.4):
    n = kit.NT("tower")
    _o = n.sep(n.coord("Object"))
    x, y, z = _o[0], _o[1], _o[2]
    tint = n.attr("tint").outputs["Color"]
    uz, uh = n.math("MULTIPLY", z, scale), n.math("MULTIPLY", n.math("ADD", x, y), scale * 0.8)
    cx = n.new("ShaderNodeCombineXYZ")
    n._set(cx.inputs[0], n.math("FLOOR", uh))
    n._set(cx.inputs[1], n.math("FLOOR", uz))
    n._set(cx.inputs[2], n.vmath("DOT_PRODUCT", tint, (12.9, 78.2, 37.7)))
    wn = n.new("ShaderNodeTexWhiteNoise", noise_dimensions="3D")
    n._set(wn.inputs["Vector"], cx.outputs[0])
    lit = n.math("GREATER_THAN", wn.outputs["Value"], 0.58)
    fz, fh = n.math("FRACT", uz), n.math("FRACT", uh)
    mz = n.math("MULTIPLY", n.math("GREATER_THAN", fz, 0.3), n.math("LESS_THAN", fz, 0.8))
    mh = n.math("MULTIPLY", n.math("GREATER_THAN", fh, 0.2), n.math("LESS_THAN", fh, 0.8))
    geo = n.new("ShaderNodeNewGeometry")
    side = n.math("LESS_THAN", n.math("ABSOLUTE", n.sep(geo.outputs["Normal"])[2]), 0.5)
    m = n.math("MULTIPLY", n.math("MULTIPLY", lit, side), n.math("MULTIPLY", mz, mh))
    n.set("Base Color", (0.05, 0.055, 0.08))
    n.set("Roughness", 0.35)
    n.set("Emission Color", n.mix(0.55, tint, (1.0, 0.78, 0.45)))
    n.set("Emission Strength", n.math("MULTIPLY", m, 3.0))
    return n.mat


# ================================================================ set
def mat_moon():
    n = kit.NT("moon")
    c = n.noise(0.9, 6, 0.6)
    n.set("Base Color", (0, 0, 0))
    n.set("Emission Color", n.mix(n.smooth(c, 0.35, 0.7), (0.55, 0.6, 0.72), (0.95, 0.97, 1.0)))
    n.set("Emission Strength", 4.0)
    return n.mat


def build_city():
    fk.world((0.004, 0.006, 0.018), 1.0)
    w = bpy.context.scene.world
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    rp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(sep.outputs[2], rp.inputs[0])
    els = rp.color_ramp.elements
    els[0].position, els[0].color = 0.47, (0.10, 0.035, 0.08, 1)
    els[1].position, els[1].color = 0.62, (0.004, 0.006, 0.02, 1)
    e = els.new(0.52)
    e.color = (0.045, 0.02, 0.07, 1)
    nt.links.new(rp.outputs[0], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    rng = np.random.default_rng(11)
    C, H, T = [], [], []
    while len(C) < 420:
        x = rng.uniform(-40, 60)
        side = rng.random()
        if side < 0.55:
            y = rng.uniform(5, 45)          # behind the chase line
        elif side < 0.8:
            y = rng.uniform(-48, -19)       # in front, far (keeps the camera corridor clear)
        else:
            continue
        w = rng.uniform(2.0, 5.0, 2) * (1 + abs(y) / 50)
        top = rng.uniform(-6, 2) + abs(y) * rng.uniform(0.05, 0.45)
        zb = -60.0
        C.append((x, y, (top + zb) / 2))
        H.append((w[0] / 2, w[1] / 2, (top - zb) / 2))
        T.append(NEON[rng.integers(len(NEON))] * rng.uniform(0.6, 1.0))
    C, H, T = np.array(C), np.array(H), np.array(T)
    V, Q = boxes(C, H)
    tw = kit.raw_mesh("city_towers", V, Q, mat=mat_tower(), colors=np.repeat(T, 8, axis=0), smooth=False)
    ck.glow_only(tw)
    nc, nh, nt = [], [], []
    for i in rng.choice(len(C), 160):
        c, h = C[i], H[i]
        top = c[2] + h[2]
        p = c.copy()
        sgn = -1 if c[1] > 0 else 1                      # signs face the chase line
        p[1] += sgn * (h[1] + 0.06)
        p[0] += rng.uniform(-0.7, 0.7) * h[0]
        if rng.random() < 0.6:
            L = rng.uniform(2, 8)
            hs = np.array([rng.uniform(0.06, 0.15), 0.05, L / 2])
        else:
            L = rng.uniform(0.8, 2.2)
            hs = np.array([rng.uniform(0.8, 2.0), 0.05, L / 2])
        p[2] = top - rng.uniform(0.4, 6) - L / 2
        nc.append(p)
        nh.append(hs)
        nt.append(NEON[rng.integers(len(NEON))])
    V, Q = boxes(np.array(nc), np.array(nh))
    n = kit.NT("neon")
    n.set("Base Color", (0.02, 0.02, 0.02))
    n.set("Emission Color", n.attr("tint").outputs["Color"])
    n.set("Emission Strength", 5.0)
    ck.glow_only(kit.raw_mesh("city_neon", V, Q, mat=n.mat, colors=np.repeat(np.array(nt), 8, axis=0), smooth=False))
    ns = 600
    d = rng.normal(size=(ns, 3))
    d[:, 2] = np.abs(d[:, 2]) * 0.8 + 0.08
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    V, Q = boxes(d * 260.0, np.repeat(rng.uniform(0.07, 0.2, (ns, 1)), 3, axis=1))
    ck.glow_only(kit.raw_mesh("city_stars", V, Q, mat=kit.mat_simple("star", (0, 0, 0), 0.5, emit=(0.7, 0.85, 1.0), strength=3.0), smooth=False))
    moon = fk.prim("sphere", "city_moon", tuple(MOON), (0, 0, 0), 1.0, mat_moon(), r=12.0, seg=48, rings=24)
    ck.glow_only(moon)


def build_roofs():
    conc = kit.mat_simple("roof", (0.075, 0.08, 0.095), 0.5, bump=(14, 0.3, 0.01))
    ledge = kit.mat_simple("ledge", (0.12, 0.12, 0.14), 0.4, bump=(30, 0.3, 0.01))
    wall = mat_tower(1.6)
    metal = kit.mat_simple("metal", (0.10, 0.10, 0.12), 0.35)
    rng = np.random.default_rng(3)
    for i, (x0, x1, z) in enumerate(ROOFS):
        cx, w = (x0 + x1) / 2, x1 - x0
        box("roof_slab%d" % i, (cx, 1.0, z - 0.1), (w, 6.0, 0.2), conc)
        wl = box("roof_wall%d" % i, (cx, 1.0, z - 15.2), (w, 6.0, 30.0), wall)
        kit.set_tint(wl, lambda P: np.broadcast_to(np.array((1.0, 0.75, 0.4)), P.shape))
        ck.glow_only(wl)
        for yy in (-1.95, 3.95):                                    # parapets front / back
            box("roof_par%d_%d" % (i, yy > 0), (cx, yy, z + 0.12), (w, 0.12, 0.24), ledge)
        # props
        ac = box("roof_ac%d" % i, (cx + rng.uniform(-1, 1) * w * 0.3, 2.6, z + 0.3), (0.8, 0.6, 0.6), metal, bw=0.02)
        box("roof_vent%d" % i, (x0 + 0.8, 3.0, z + 0.35), (0.35, 0.35, 0.7), metal, bw=0.015)
        if i != 2:                                                  # water tank
            tx = cx + (1.2 if i % 2 else -1.4) if i != 3 else x0 + 1.0
            for dx in (-0.35, 0.35):
                for dy in (-0.35, 0.35):
                    fk.prim("cyl", "roof_leg%d" % i, (tx + dx, 3.2 + dy, z + 0.5), (0, 0, 0), 1.0, metal, r=0.04, d=1.0, seg=8)
            fk.prim("cyl", "roof_tank%d" % i, (tx, 3.2, z + 1.55), (0, 0, 0), 1.0, kit.mat_simple("tank", (0.16, 0.12, 0.09), 0.6, bump=(8, 0.4, 0.02)), r=0.6, d=1.1, seg=32)
            fk.prim("cone", "roof_tankcap%d" % i, (tx, 3.2, z + 2.3), (0, 0, 0), 1.0, metal, r=0.66, d=0.4, seg=32)
        mast = x1 - 0.7
        fk.prim("cyl", "roof_mast%d" % i, (mast, 3.4, z + 1.2), (0, 0, 0), 1.0, metal, r=0.025, d=2.4, seg=8)
        b = fk.prim("sphere", "roof_beacon%d" % i, (mast, 3.4, z + 2.45), (0, 0, 0), 1.0, mat_glow("beacon%d" % i, (1.0, 0.08, 0.05), 6.0), r=0.05)
        b.color = (1, 1, 1, 1)
        ck.glow_only(b)
    # the billboard on roof C
    bx, bz = 10.4, -0.8
    for dx in (-1.3, 1.3):
        fk.prim("cyl", "sign_leg", (bx + dx, 2.4, bz + 0.9), (0, 0, 0), 1.0, metal, r=0.05, d=1.8, seg=8)
    box("sign_board", (bx, 2.45, bz + 2.4), (3.4, 0.12, 1.5), kit.mat_simple("board", (0.02, 0.02, 0.035), 0.4), bw=0.02)
    gy = mat_glow("sign_gold", (1.0, 0.7, 0.18), 5.0)
    cy = mat_glow("sign_cyan", (0.1, 0.85, 1.0), 5.0)
    t1 = fk.text("sign_t1", "3 YEARS", size=0.62, extrude=0.02, bevel=0.004, mat=gy, loc=(bx, 2.36, bz + 2.62))
    t2 = fk.text("sign_t2", "OF GAMES", size=0.42, extrude=0.02, bevel=0.004, mat=cy, loc=(bx, 2.36, bz + 1.98))
    for t in (t1, t2):
        t.color = (1, 1, 1, 1)
        ck.glow_only(t)
    L = ck.area("sign_light", (bx, 1.6, bz + 2.2), (bx, -0.5, bz + 0.3), 60, (1.0, 0.75, 0.35), 2.0)
    L.visible_camera = False
    ck.no_haze(L)


def build_insert():
    """The open file on a crate on roof D, for the page / stamp inserts (top-down ECU)."""
    P = Vector((17.0, -1.2, 0.15))
    box("ins_crate", P + Vector((0, 0, 0.25)), (0.9, 0.7, 0.5), kit.mat_simple("crate", (0.12, 0.08, 0.05), 0.7, bump=(20, 0.3, 0.01)), bw=0.01)
    top = P + Vector((0, 0, 0.51))
    manila = kit.mat_simple("manila", (0.62, 0.42, 0.16), 0.6)
    box("ins_back", top + Vector((0.17, 0, 0.004)), (0.33, 0.44, 0.006), manila)
    box("ins_front", top + Vector((-0.17, 0, 0.004)), (0.33, 0.44, 0.006), manila)
    paper = kit.mat_simple("paper", (0.78, 0.76, 0.70), 0.7)
    box("ins_page", top + Vector((0.17, 0, 0.009)), (0.29, 0.40, 0.003), paper)
    ink = kit.mat_simple("ink", (0.02, 0.02, 0.03), 0.6)
    fk.text("ins_title", "NEXT GAME", size=0.045, extrude=0.0005, bevel=0.0, mat=ink, loc=top + Vector((0.17, 0.15, 0.0115)), rot=(0, 0, 0))
    for k in range(8):
        box("ins_line%d" % k, top + Vector((0.17, 0.09 - k * 0.032, 0.0108)), (0.22, 0.0018, 0.0006), kit.mat_simple("rule", (0.25, 0.3, 0.45), 0.6))
    red = kit.mat_simple("stamp_ink", (0.55, 0.02, 0.03), 0.5)
    band = box("ins_band", top + Vector((-0.17, 0.0, 0.0085)), (0.29, 0.07, 0.002), red, rot=(0, 0, -8))
    fk.text("ins_ts", "TOP SECRET", size=0.03, extrude=0.0004, bevel=0.0, mat=kit.mat_simple("w", (0.85, 0.8, 0.7), 0.5), loc=top + Vector((-0.17, 0.0, 0.0102)), rot=(0, 0, -8))
    mark = fk.empty("ins_mark", top + Vector((0.17, -0.04, 0.0112)), (0, 0, 12))
    fk.text("ins_mark_t1", "NOT INVENTED", size=0.042, extrude=0.0005, bevel=0.0, mat=red, loc=(0, 0.016, 0), rot=(0, 0, 0), parent=mark)
    fk.text("ins_mark_t2", "YET", size=0.042, extrude=0.0005, bevel=0.0, mat=red, loc=(0, -0.03, 0), rot=(0, 0, 0), parent=mark)
    rim = kit.mat_simple("stamp_rim", (0.55, 0.02, 0.03), 0.5)
    for dy, sx in ((0.058, 0.24), (-0.06, 0.24)):
        box("ins_mark_bar", (0, dy, 0), (sx, 0.004, 0.0005), rim, parent=mark)
    for dx in (-0.12, 0.12):
        box("ins_mark_side", (dx, 0, 0), (0.004, 0.122, 0.0005), rim, parent=mark)
    stamp = fk.empty("stamp_root", top + Vector((0.17, -0.04, 0.6)))
    wood = kit.mat_simple("wood", (0.25, 0.12, 0.05), 0.5)
    box("stamp_base", (0, 0, 0.02), (0.26, 0.11, 0.04), kit.mat_simple("stamp_body", (0.05, 0.05, 0.06), 0.4), stamp, bw=0.004)
    box("stamp_pad", (0, 0, 0.003), (0.25, 0.10, 0.006), red, stamp)
    fk.prim("cyl", "stamp_neck", (0, 0, 0.08), (0, 0, 0), 1.0, wood, stamp, r=0.025, d=0.08, seg=16)
    fk.prim("sphere", "stamp_knob", (0, 0, 0.15), (0, 0, 0), 1.0, wood, stamp, r=0.05)
    return {"mark": mark, "stamp": stamp, "top": top}


# ================================================================ characters
GOLD = None


def build_amir():
    """AMIR: rig of empties. root (world pos + heading) -> body (squash pivot at the feet) -> head parts."""
    R = {"root": fk.empty("amir_root")}
    R["body"] = fk.empty("amir_body", parent=R["root"])
    gold = fk.material("amir_gold", (1.0, 0.70, 0.26), rough=0.26, metallic=1.0)
    gold_d = fk.material("amir_gold_dark", (0.80, 0.48, 0.14), rough=0.34, metallic=1.0)
    face = fk.material("amir_face", (0.012, 0.010, 0.018), rough=0.18, coat=1.0)
    cape = kit.mat_simple("amir_cape", (0.38, 0.015, 0.035), 0.55, sss=0.05, bump=(60, 0.15, 0.003))
    eye = mat_glow("amir_eye", (1.0, 0.0, 0.0), 1.1, base=(0.0, 0.0, 0.0))
    hl = mat_glow("amir_eyehl", (1.0, 0.62, 0.08), 1.2, base=(0.9, 0.6, 0.1))
    s = 0.5
    box("amir_block", (0, 0, 0.11 + s / 2), (s, 0.44, s), gold, R["body"], bw=0.035)
    box("amir_panel", (0, -0.222, 0.11 + 0.27), (0.38, 0.012, 0.25), face, R["body"], bw=0.006)
    R["eyes"] = []
    for sx in (-1, 1):
        piv = fk.empty("amir_eyepiv", (0.09 * sx, -0.232, 0.40), parent=R["body"])
        e = box("amir_eye", (0, 0, 0), (0.085, 0.01, 0.075), eye, piv, bw=0.006)
        h = box("amir_eyehl", (-0.052, 0, 0), (0.026, 0.011, 0.075), hl, piv, bw=0.004)
        for o in (e, h):
            o.color = (1, 1, 1, 1)
        R["eyes"].append(piv)
    R["happy"] = []
    for sx in (-1, 1):
        pts = [(0.09 * sx + 0.055 * math.cos(a), -0.236, 0.39 + 0.045 * math.sin(a)) for a in np.linspace(0.15, math.pi - 0.15, 9)]
        arc = fk.curve_tube("amir_happy", pts, bevel=0.012, mat=eye, parent=R["body"])
        arc.color = (1, 1, 1, 1)
        R["happy"].append(arc)
    box("amir_teeth", (0, -0.226, 0.19), (0.38, 0.012, 0.045), fk.material("amir_teeth", (1.0, 0.82, 0.32), 0.3, metallic=0.6), R["body"], bw=0.005)
    for dx in (-0.07, 0.11):
        box("amir_tooth_red", (dx, -0.233, 0.19), (0.04, 0.006, 0.045), fk.material("amir_red", (0.8, 0.05, 0.1), 0.35), R["body"])
    # crown (its own pivot so it can jump off the head)
    R["crown"] = fk.empty("amir_crown", (0, 0, 0.11 + s), parent=R["body"])
    box("amir_crownband", (0, 0, 0.05), (0.46, 0.40, 0.1), gold, R["crown"], bw=0.012)
    for i, x in enumerate((-0.19, -0.095, 0.0, 0.095, 0.19)):
        for y in (-0.17, 0.17):
            box("amir_prong", (x, y, 0.135), (0.06, 0.06, 0.09 + (0.03 if i == 2 else 0)), gold, R["crown"], bw=0.01)
    for x, col in ((-0.11, (0.9, 0.03, 0.08)), (0.0, (0.05, 0.75, 1.0)), (0.11, (0.15, 1.0, 0.45))):
        g = fk.prim("sphere", "amir_gem", (x, -0.205, 0.05), (0, 0, 0), (1, 0.6, 1), fk.material("amir_gem", col, 0.05, coat=1.0, emit=col, strength=0.6), R["crown"], r=0.032)
    fk.prim("sphere", "amir_topgem", (0, 0, 0.27), (0, 0, 45), (1, 1, 1.2), fk.material("amir_topgem", (1.0, 0.45, 0.08), 0.1, coat=1.0, emit=(1.0, 0.4, 0.05), strength=0.8), R["crown"], r=0.04)
    # feet and hands
    R["legs"] = []
    for sx in (-1, 1):
        piv = fk.empty("amir_legpiv", (0.13 * sx, 0, 0.13), parent=R["body"])
        box("amir_foot", (0, -0.02, -0.07), (0.12, 0.16, 0.12), gold_d, piv, bw=0.02)
        R["legs"].append(piv)
    R["arms"] = []
    for sx in (-1, 1):
        piv = fk.empty("amir_armpiv", (0.27 * sx, 0, 0.36), parent=R["body"])
        hand = box("amir_hand", (0.03 * sx, 0, -0.12), (0.09, 0.11, 0.09), gold_d, piv, bw=0.02)
        R["arms"].append(piv)
    # cape: three hinged panels behind, each follows the one above through a spring
    R["cape"] = []
    par = fk.empty("amir_capepiv", (0, 0.235, 0.6), parent=R["body"])
    for k in range(3):
        piv = par if k == 0 else fk.empty("amir_capepiv", (0, 0, -0.17), parent=R["cape"][-1])
        box("amir_cape", (0, 0.0, -0.085), (0.5 - 0.02 * k, 0.025, 0.18), cape, piv, bw=0.01)
        R["cape"].append(piv)
    # hand socket for the file (right hand)
    R["sock"] = fk.empty("amir_sock", (0.03, -0.06, -0.16), parent=R["arms"][1])
    return R


def build_shadow():
    R = {"root": fk.empty("shd_root")}
    R["body"] = fk.empty("shd_body", parent=R["root"])
    black = kit.mat_simple("shd_cloth", (0.012, 0.012, 0.018), 0.65, bump=(40, 0.2, 0.004))
    hood = kit.mat_simple("shd_hood", (0.02, 0.018, 0.03), 0.55)
    eye = mat_glow("shd_eye", (0.6, 0.15, 1.0), 9.0, base=(0.3, 0.1, 0.5))
    box("shd_block", (0, 0, 0.36), (0.48, 0.42, 0.52), black, R["body"], bw=0.06)
    box("shd_hood", (0, 0.02, 0.6), (0.54, 0.48, 0.3), hood, R["body"], bw=0.1)
    box("shd_face", (0, -0.215, 0.48), (0.34, 0.02, 0.16), fk.material("shd_void", (0.0, 0.0, 0.0), 0.9), R["body"], bw=0.02)
    for sx in (-1, 1):
        e = box("shd_eye", (0.08 * sx, -0.228, 0.49), (0.09, 0.01, 0.025), eye, R["body"], bw=0.004, rot=(0, -12 * sx, 0))
        e.color = (1, 1, 1, 1)
    R["legs"] = []
    for sx in (-1, 1):
        piv = fk.empty("shd_legpiv", (0.12 * sx, 0, 0.12), parent=R["body"])
        box("shd_foot", (0, -0.02, -0.06), (0.11, 0.15, 0.1), black, piv, bw=0.02)
        R["legs"].append(piv)
    R["arms"] = []
    for sx in (-1, 1):
        piv = fk.empty("shd_armpiv", (0.27 * sx, 0, 0.38), parent=R["body"])
        box("shd_hand", (0.02 * sx, 0, -0.11), (0.08, 0.1, 0.08), black, piv, bw=0.02)
        R["arms"].append(piv)
    R["scarf"] = []
    par = fk.empty("shd_scarfpiv", (0.12, 0.22, 0.52), parent=R["body"])
    sc = kit.mat_simple("shd_scarf", (0.22, 0.04, 0.45), 0.5, emit=(0.5, 0.1, 1.0), strength=0.6)
    for k in range(3):
        piv = par if k == 0 else fk.empty("shd_scarfpiv", (0, 0.16, 0), parent=R["scarf"][-1])
        box("shd_scarf", (0, 0.08, 0), (0.09, 0.17, 0.02), sc, piv, bw=0.006)
        R["scarf"].append(piv)
    R["sock"] = fk.empty("shd_sock", (0.02, -0.06, -0.15), parent=R["arms"][1])
    return R


def build_file():
    """The TOP SECRET file the chase is about: free object, positioned every frame."""
    F = {"root": fk.empty("file_root")}
    manila = kit.mat_simple("file_manila", (0.62, 0.42, 0.16), 0.55)
    glow = mat_glow("file_glow", (1.0, 0.75, 0.3), 1.2, base=(0.62, 0.42, 0.16))
    b = box("file_back", (0, 0, 0), (0.30, 0.012, 0.22), glow, F["root"], bw=0.003)
    b.color = (1, 1, 1, 1)
    box("file_tab", (-0.08, 0.0, 0.122), (0.1, 0.012, 0.03), manila, F["root"], bw=0.003)
    F["cover"] = fk.empty("file_cover", (-0.15, -0.008, 0), parent=F["root"])
    box("file_front", (0.15, 0, 0), (0.30, 0.006, 0.22), manila, F["cover"], bw=0.002)
    box("file_band", (0.15, -0.004, 0.0), (0.27, 0.003, 0.05), kit.mat_simple("file_red", (0.6, 0.02, 0.03), 0.45), F["cover"], rot=(0, 8, 0))
    fk.text("file_txt", "TOP SECRET", size=0.032, extrude=0.0006, bevel=0.0, mat=kit.mat_simple("file_w", (0.85, 0.8, 0.7), 0.5), loc=(0.15, -0.0062, 0.0), rot=(90, -8, 0), parent=F["cover"])
    F["light"] = fk.light("POINT", "file_light", (0, -0.15, 0.05), 1.5, (1.0, 0.75, 0.35), size=0.05, parent=F["root"])
    ck.no_haze(F["light"])
    F["light"].visible_glossy = False
    return F


# ================================================================ lights
def build_lights(A, SD):
    L = {}
    L["moon"] = fk.light("SUN", "moon_key", (0, 0, 30), 0.9, (0.55, 0.68, 1.0), size=1.2)
    L["moon"].rotation_euler = (-MOON_DIR).to_track_quat("-Z", "Y").to_euler()
    # lights that travel with the hero: cool fill from the front, magenta + cyan neon rims, a catch-light
    L["fill"] = fk.light("AREA", "hero_fill", (1.2, -2.2, 1.2), 70, (1.0, 0.72, 0.45), size=1.6, parent=A["root"])
    L["key2"] = fk.light("AREA", "hero_bounce", (-1.6, -1.6, 0.2), 25, (0.45, 0.55, 1.0), size=2.0, parent=A["root"])
    L["rim"] = fk.light("AREA", "hero_rim", (1.4, 1.6, 1.0), 90, (1.0, 0.16, 0.6), size=1.0, parent=A["root"])
    L["rim2"] = fk.light("AREA", "hero_rim2", (-1.4, 1.4, 0.9), 60, (0.15, 0.75, 1.0), size=1.0, parent=A["root"])
    L["top"] = fk.light("AREA", "hero_top", (0, 0.2, 3.0), 50, (0.4, 0.5, 1.0), size=3.0, parent=A["root"])
    for k, tgt in (("fill", (0, 0, 0.35)), ("key2", (0, 0, 0.4)), ("rim", (0, 0, 0.4)), ("rim2", (0, 0, 0.4)), ("top", (0, 0, 0))):
        o = L[k]
        o.rotation_euler = (Vector(tgt) - o.location).to_track_quat("-Z", "Y").to_euler()
        o.data.shape = "DISK"
        o.visible_camera = False
    ck.no_haze(L["fill"], L["key2"], L["rim"], L["rim2"], L["top"])
    L["srim"] = fk.light("AREA", "shd_rimlight", (0.0, 1.5, 1.2), 120, (0.6, 0.25, 1.0), size=1.0, parent=SD["root"])
    L["sfill"] = fk.light("AREA", "shd_filllight", (0.8, -1.8, 1.0), 18, (0.5, 0.6, 1.0), size=1.5, parent=SD["root"])
    for k in ("srim", "sfill"):
        o = L[k]
        o.rotation_euler = (Vector((0, 0, 0.4)) - o.location).to_track_quat("-Z", "Y").to_euler()
        o.data.shape = "DISK"
        o.visible_camera = False
    ck.no_haze(L["srim"], L["sfill"])
    return L


# ================================================================ animation
def pose_runner(R, f, st, kind):
    """Key one frame of a runner rig from its state."""
    x, y, z, yaw = st["x"], st["y"], st["z"], st["yaw"]
    ph = st["run"]
    bob, legA, armA, sq = 0.0, 0.0, 0.0, 1.0
    if ph is not None and not st["air"]:
        c = math.sin(ph * math.tau)
        bob = 0.05 * abs(math.cos(ph * math.tau))
        legA, armA = 42 * c, 38 * c
        sq = 1.0 + 0.05 * math.cos(2 * ph * math.tau)
    if st["air"]:
        legA, armA, sq = 30, -70, 1.06
    hide = st.get("hide")
    ck.keyobj(R["root"], f, loc=(x, y, (z + bob) if not hide else -200), rot=(0, 0, D(yaw)))
    ck.keyobj(R["body"], f, rot=(D(st["lean"]), 0, 0), scale=(1 / math.sqrt(sq), 1 / math.sqrt(sq), sq))
    for i, piv in enumerate(R["legs"]):
        ck.keyobj(piv, f, rot=(D(legA if i == 0 else -legA), 0, 0))
    return armA


def animate(A, Sd, F, INS, L):
    capeS = [ck.Spring(2.6, 0.32, 0.0) for _ in range(3)]
    scarfS = [ck.Spring(2.8, 0.3, 0.0) for _ in range(3)]
    prev_ax = amir_state(1)["x"]
    prev_sx = shadow_state(1)["x"]
    for f in range(1, LAST + 1):
        a = amir_state(f)
        armA = pose_runner(A, f, a, "amir")
        # arms: running swing, or the reach / hold / open poses
        h = a["hand"]
        if h == "reach":
            arms = [(-150, 0, 10), (-40, 0, -10)]
        elif h == "hold":
            arms = [(-70, 0, 0), (armA * 0.4, 0, 0)]
        elif h == "open":
            arms = [(-70, 0, 20), (-70, 0, -20)]
        elif h == "low":
            arms = [(-25, 0, 4), (0, 0, -4)]
        else:
            arms = [(armA, 0, 0), (-armA, 0, 0)] if a["run"] is not None or a["air"] else [(4, 0, 6), (4, 0, -6)]
        for piv, (rx, ry, rz) in zip(A["arms"], arms):
            ck.keyobj(piv, f, rot=(D(rx), D(ry), D(rz)))
        # cape: drag from speed, spring per panel
        v = abs(a["x"] - prev_ax) * 24
        prev_ax = a["x"]
        flap = 8 * math.sin(f * 0.9) * min(1.0, v / 2.0)
        tgt = -min(75.0, v * 26.0) - (25 if a["air"] else 0) - 4 + 3 * math.sin(f * 0.15)
        for k, piv in enumerate(A["cape"]):
            r = capeS[k].step(tgt * (0.7 if k == 0 else 0.35) + flap * (k + 1) * 0.6)
            ck.keyobj(piv, f, rot=(D(-r if k == 0 else -r), 0, 0))
        # face
        b = BLINKS(f)
        op = EYE_OPEN(f) * (1 - b) if HAPPY(f) < 0.5 else 0.0
        for piv in A["eyes"]:
            ck.keyobj(piv, f, scale=(EYE_W(f), 1, max(1e-3, op)))
        hp = HAPPY(f)
        for arc in A["happy"]:
            ck.keyobj(arc, f, scale=(1, 1, max(1e-3, hp)) if hp > 0.01 else (1e-3,) * 3)
        cz = 0.0
        if CROWN_HOP[0] <= f <= CROWN_HOP[1]:
            u = (f - CROWN_HOP[0]) / (CROWN_HOP[1] - CROWN_HOP[0])
            cz = CROWN_HOP[2] * 4 * u * (1 - u)
        ck.keyobj(A["crown"], f, loc=(0, 0, 0.61 + cz), rot=(0, D(10 * math.sin(math.pi * seg(f, *CROWN_HOP[:2]))), 0))
        # the Shadow
        s = shadow_state(f)
        sarm = pose_runner(Sd, f, s, "shd")
        if s["toss"] or (311 <= f < 334):
            sarms = [(-160 if (311 <= f < 334 and f > 318) else -60, 0, 0), (sarm, 0, 0)]
        else:
            sarms = [(sarm, 0, 0), (-sarm, 0, 0)] if s["run"] is not None else [(10, 0, 8), (10, 0, -8)]
        for piv, (rx, ry, rz) in zip(Sd["arms"], sarms):
            ck.keyobj(piv, f, rot=(D(rx), D(ry), D(rz)))
        sv = abs(s["x"] - prev_sx) * 24
        prev_sx = s["x"]
        for k, piv in enumerate(Sd["scarf"]):
            r = scarfS[k].step(min(60, sv * 22) * (0.6 if k == 0 else 0.3) + 10 * math.sin(f * 0.8 + k))
            ck.keyobj(piv, f, rot=(D(-55 + r if k == 0 else r * 0.3 - 10), 0, D(8 * math.sin(f * 0.5 + k))))
        # the file: in the Shadow's hand, tossed, snatched, then in AMIR's hand
        fp, fr = file_pose(f, a, s)
        ck.keyobj(F["root"], f, loc=tuple(fp), rot=fr)
        ck.keyobj(F["cover"], f, rot=(0, 0, D(-COVER(f))))
        # inserts: stamp + mark
        st = STAMP(f) if 443 <= f <= 478 else 0.6
        ck.keyobj(INS["stamp"], f, loc=tuple(INS["top"] + Vector((0.17, -0.04, 0.012 + st))))
        ck.keyobj(INS["mark"], f, scale=(1, 1, 1) if f >= STAMP_HIT else (1e-3,) * 3)
    rig = [A["root"], A["body"], A["crown"], F["root"], F["cover"], Sd["root"], Sd["body"], INS["stamp"], INS["mark"]]
    rig += A["eyes"] + A["happy"] + A["legs"] + A["arms"] + A["cape"] + Sd["legs"] + Sd["arms"] + Sd["scarf"]
    for o in rig:
        for path in ("location", "rotation_euler", "scale"):
            fk.interp(o, "LINEAR", path=path)


def heading(yaw):
    return Matrix.Rotation(D(yaw), 3, "Z")


def hand_world(st, side, out=0.36, up=0.30, fwd=-0.12):
    """Approximate world point in front of a character's hand (sx = +1 right)."""
    off = heading(st["yaw"]) @ Vector((side * out, fwd, up))
    return Vector((st["x"], st["y"], st["z"])) + off


def file_pose(f, a, s):
    if f < 89 or (143 <= f < 334 and not (119 <= f < 143)):
        if s.get("hide") or f < 41:
            return Vector((0, 0, -200)), (0, 0, 0)
        p = hand_world(s, -1, up=0.26 if f < 311 else 0.62)
        return p, (0, D(10 * math.sin(f * 0.3)), D(s["yaw"]))
    if 89 <= f <= 118:                 # tossed and caught
        u = seg(f, FILE_TOSS[0], FILE_TOSS[1])
        base = hand_world(s, -1)
        return base + Vector((0, 0, FILE_TOSS[2] * 4 * u * (1 - u))), (D(360 * u), D(25 * math.sin(u * 6)), D(s["yaw"] + 200 * u))
    if 119 <= f < 143:
        return Vector((0, 0, -200)), (0, 0, 0)
    # f >= 334: AMIR has it
    if f <= 358:
        p = hand_world(a, -1, out=0.38, up=0.42, fwd=-0.1)
        return p, (0, 0, D(a["yaw"]))
    if f <= 478:                       # held open in front of him
        p = Vector((a["x"], a["y"], a["z"])) + heading(a["yaw"]) @ Vector((0.0, -0.40, 0.13))
        return p, (D(-72), 0, D(a["yaw"]))
    p = hand_world(a, -1, out=0.36, up=0.2, fwd=-0.05)
    return p, (D(80), 0, D(a["yaw"] + 90))


# ================================================================ cameras
def track(f0, f1, fn, step=4):
    fr = list(range(f0, f1 + 1, step))
    if fr[-1] != f1:
        fr.append(f1)
    return [(f, tuple(fn(f))) for f in fr]


def build_cameras():
    s = SH
    A = amir_state

    def apos(f, dx=0.0, dy=0.0, dz=0.0):
        a = A(f)
        return Vector((a["x"] + dx, a["y"] + dy, a["z"] + dz))

    def spos(f, dx=0.0, dy=0.0, dz=0.0):
        a = shadow_state(f)
        return Vector((a["x"] + dx, a["y"] + dy, a["z"] + dz))

    def fpos(f):
        return file_pose(f, A(f), shadow_state(f))[0]
    # 1 intro: close on the face, slow push, low
    ck.cam(s["intro"], 40, [(1, (-1.4, -2.5, 0.32)), (40, (-1.58, -2.0, 0.38))], [(1, (-2.0, 0, 0.5)), (40, (-2.0, 0, 0.52))], 2.0, focus=[(1, (-2.0, -0.22, 0.4))])
    # 2 city: crane down from high over the city onto roof B; the Shadow runs left to right
    ck.cam(s["city"], 30, [(41, (0.6, -10.0, 7.5)), (88, (2.6, -4.4, 1.0))], [(41, (2.6, 2.0, 1.2)), (88, (4.2, 0.3, 0.45))], 5.6, focus=[(41, (2.6, 0.35, 0.4)), (88, (4.6, 0.35, 0.4))])
    # 3 folder insert: tight on the tossed file
    fa = track(89, 118, lambda f: fpos(f) * 0.6 + fpos(104) * 0.4, 2)
    ck.cam(s["folder"], 70, track(89, 118, lambda f: fpos(104) + Vector((-0.5 + 0.004 * (f - 89), -1.3, -0.15))), fa, 2.4, focus=track(89, 118, fpos, 2))
    # 4 eyes: extreme close-up
    ck.cam(s["eyes"], 105, [(119, (-2.0, -1.25, 0.40)), (142, (-2.0, -1.12, 0.40))], [(119, (-2.0, 0, 0.40))], 2.0, focus=[(119, (-2.0, -0.23, 0.40))])
    # 5 run: side tracking at the hero's height, a little ahead
    pos, aim = [], []
    for f in range(143, 191, 6):
        x = A(f)["x"]
        pos.append((f, (x + 1.3, -5.0, 0.7)))
        aim.append((f, (x + 1.3, 0, 0.7)))
    ck.cam(s["run"], 35, pos, aim, 4.0, focus=[(f, (p[0] - 1.3, 0, 0.4)) for f, p in aim])
    # 6 leap: low, from below the gap, looking up against the moon
    apex = Vector((6.5, 0, 0.85))
    c0 = apex - MOON_DIR * 11.0
    ck.cam(s["leap"], 70, [(191, tuple(c0 + Vector((-0.4, 0, 0)))), (226, tuple(c0 + Vector((0.4, 0, 0))))], [(191, (5.9, 0, 0.6)), (208, tuple(apex)), (226, (7.2, 0, 0.5))], 5.6,
           focus=[(191, (5.6, 0, 0.3)), (208, tuple(apex)), (226, (7.6, 0, 0))])
    # 7 three quick cuts
    ck.cam(s["feet"], 50, track(227, 238, lambda f: apos(f, 0.3, -1.1, 0.12), 2), track(227, 238, lambda f: apos(f, 0.15, 0, 0.08), 2), 2.0,
           focus=track(227, 238, lambda f: apos(f, 0.1, -0.1, 0.06), 2))
    ck.cam(s["cape"], 45, track(239, 250, lambda f: apos(f, -1.3, -0.7, 0.55), 2), track(239, 250, lambda f: apos(f, -0.1, 0, 0.42), 2), 2.0,
           focus=track(239, 250, lambda f: apos(f, -0.25, 0, 0.4), 2))
    ck.cam(s["look"], 50, track(251, 262, lambda f: spos(f, 1.0, -1.6, 0.45), 2), track(251, 262, lambda f: spos(f, 0, 0, 0.42), 2), 2.2,
           focus=track(251, 262, lambda f: spos(f, 0, -0.2, 0.45), 2))
    # 8 sign: wide tracking past the billboard
    pos, aim = [], []
    for f in range(263, 311, 8):
        x = A(f)["x"]
        pos.append((f, (x + 0.9, -3.3, 0.25)))
        aim.append((f, (x + 0.2, 1.2, 0.75)))
    ck.cam(s["sign"], 30, pos, aim, 4.5, focus=[(f, (p[0] + 0.0, 0.0, 0.2)) for f, p in aim])
    # 9 catch: low wide against the moon (moon is behind +y), the jump crosses the frame
    apex = Vector((14.4, 0.15, 1.15))
    c0 = apex - MOON_DIR * 8.0
    ck.cam(s["catch"], 42, [(311, tuple(c0 + Vector((-0.3, 0, -0.2)))), (346, tuple(c0 + Vector((0.5, 0, 0.0))))], [(311, (13.6, 0.2, 0.8)), (332, tuple(apex)), (346, (15.3, 0.2, 0.6))], 6.0,
           focus=[(311, (13.6, 0.2, 0.8)), (332, tuple(apex)), (346, (15.3, 0.2, 0.6))])
    # 10 land: tight, low
    ck.cam(s["land"], 40, [(347, (15.8, -1.95, 0.28)), (358, (15.75, -1.8, 0.3))], [(347, (15.0, 0, 0.5))], 2.4, focus=[(347, (15.0, -0.2, 0.4))])
    # 11 open: over his face, the file opens
    ck.cam(s["open"], 55, [(359, (15.1, -1.8, 0.62)), (394, (15.1, -1.55, 0.6))], [(359, (15.05, -0.2, 0.42)), (394, (15.1, -0.3, 0.45))], 2.4,
           focus=[(359, (15.05, -0.3, 0.42)), (394, (15.1, -0.4, 0.45))])
    # 12 page: top-down ECU of the insert file
    t = Vector((17.17, -1.12, 0.665))
    ck.cam(s["page"], 35, [(395, (17.17, -1.42, 1.12)), (418, (17.17, -1.38, 1.04))], [(395, tuple(t))], 4.0, focus=[(395, tuple(t))])
    # 13 shock: fast push on the face
    ck.cam(s["shock"], 45, [(419, (15.5, -2.6, 0.55)), (424, (15.38, -2.0, 0.55)), (442, (15.35, -1.9, 0.56))], [(419, (15.0, 0, 0.68))], 2.0,
           focus=[(419, (15.08, -0.22, 0.42))])
    # 14 stamp: low 3/4 on the insert
    ck.cam(s["stamp"], 40, [(443, (17.6, -1.75, 0.95)), (478, (17.55, -1.7, 0.9))], [(443, (17.15, -1.22, 0.68))], 3.2, focus=[(443, (17.17, -1.24, 0.67))])
    # 15 alone: wide, from behind the far side, the moon over the city, slow pull back
    ck.cam(s["alone"], 24, [(479, (18.45, -3.5, 0.5)), (550, (18.5, -3.0, 0.5))], [(479, (19.2, 3.0, 1.45)), (550, (19.2, 3.0, 1.45))], 5.6, focus=[(479, (18.9, 0, 0.4))])
    # 16 to camera: medium close-up, he turns to us
    ck.cam(s["camera"], 40, [(551, (18.75, -2.2, 0.45)), (630, (18.85, -1.8, 0.48))], [(551, (18.9, 0, 0.5))], 2.2, focus=[(551, (18.9, -0.22, 0.42))])
    fk.bind_shots(SHOTS)


def main():
    fk.reset()
    build_city()
    build_roofs()
    INS = build_insert()
    A = build_amir()
    Sd = build_shadow()
    F = build_file()
    L = build_lights(A, Sd)
    animate(A, Sd, F, INS, L)
    build_cameras()
    ck.freeze_static(moving_prefixes=("amir_", "shd_", "file_", "stamp_", "ins_mark"))
    res = (int(os.environ.get("RES_X", 1280)), int(os.environ.get("RES_Y", 536)))
    ck.setup_cycles(args, res=res)
    fk.bloom(strength=0.5, threshold=2.5)
    ck.render_shots(SHOTS, args, env="FILM")


main()
