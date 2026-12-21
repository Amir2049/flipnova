"""
THE TOY CAST: five new adult brawlers, sculpted in the chunky toy style studied in
docs/research/bombsquad-style-study.md (style rules only: no BombSquad model, texture or design is used).

  blender -b --factory-startup -P tools/blender/build_cast_toy.py -- <out_dir> [relampago,titan,doble,sonrisa,casco] [rig]

The five keep the game's roster slots (the slot keys and their gameplay), each with a brand-new character:
  relampago -> COCO, the lifeguard      titan  -> BRUNO, the lumberjack     doble -> DOÑA PEPA, the grandma
  sonrisa   -> DJ BAJO, the hype man    casco  -> CHISPA, the firefighter
The style, in short:
- About 3 heads tall: a big round head on a small barrel body, with short legs, chunky boots and mitten fists.
- Big eyes under a heavy lid.
- Smooth, simple shapes, with the detail laid on as coloured clay rather than sculpted anatomy.
- One big shape on the head per character, and two strong colours each.
Everyone is an adult: beards, moustaches, stubble, wrinkles, grey hair.
Rigged on the game's one skeleton through build_cast_proto.py's tools (rigid limb pieces, one trunk).
Conventions as build_cast_proto.py: Blender Z-up, faces -Y, L side = +X.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, build_cast_proto as bcp
importlib.reload(bcp)
from build_cast_proto import *          # region, eyes, strands, zig, surf, hs_point, rig_from, build_cast, clay_lib ...
from build_cast_proto import _v, _lerp, _side, _grow

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp"
WHO = (argv[1] if len(argv) > 1 else "relampago,titan,doble,sonrisa,casco").split(",")
SMOOTH = 0.35        # toy finish: smooth clay, few thumb marks (the old cast's 0.9 read as lumpy)


def toy(h=1.0, sw=1.0, bulk=1.0, head=1.0, legb=1.0, fist=1.0, hipw=1.0, raise_l=False):
    """landmarks K and bone-tagged lumps Z of one toy brawler: about 3 heads tall, a barrel torso,
    short legs and big mitten fists. Same keys as build_cast_proto.wrestler(), so the rig and skinning fit."""
    K = {}
    z = lambda v: v * h
    K["neck"] = z(0.7)
    K["hs"] = _v(0.165, 0.158, 0.172) * head
    K["hc"] = _v(0, -0.01, K["neck"] + 0.02 + K["hs"].z * 0.88)
    K["jc"], K["js"] = K["hc"] + _v(0, -0.03, -0.075 * head), _v(0.112, 0.104, 0.072) * head
    K["top"] = K["hc"].z + K["hs"].z
    K["sh"] = _v(0.15 * sw, 0.0, z(0.635))
    K["el"] = K["sh"] + _v(0.05, 0.012, -0.175)
    K["wr"] = K["el"] + _v(0.022, -0.035, -0.155)
    K["fc"] = K["wr"] + _v(0.008, -0.016, -0.05) * fist
    K["ha"] = K["fc"] + _v(0.004, -0.01, -0.05) * fist
    K["hip"] = _v(0.074 * hipw, 0.0, z(0.4))
    K["kn"] = _v(0.08 * hipw, -0.01, z(0.235))
    K["an"] = _v(0.084 * hipw, 0.01, 0.085)
    K["toe"] = _v(0.084 * hipw, -0.13, 0.04)
    if raise_l:      # left arm held high (DJ Bajo's microphone)
        K["sh_l"] = K["sh"]
        K["el_l"] = K["sh"] + _v(0.08, -0.01, 0.15)
        K["wr_l"] = K["el_l"] + _v(0.035, -0.02, 0.15)
        K["fc_l"] = K["wr_l"] + _v(0.008, -0.015, 0.05) * fist
        K["ha_l"] = K["fc_l"] + _v(0.004, -0.01, 0.05) * fist
    Z = {}
    hc, hs, jc, js = K["hc"], K["hs"], K["jc"], K["js"]
    Z["head"] = [ell(hc, hs)]
    Z["jaw"] = [ell(jc, js)]
    Z["neck"] = [cap(_v(0, 0.01, K["neck"] - 0.04), _v(0, -0.005, K["neck"] + 0.06), 0.06 * bulk)]
    Z["traps"] = []
    Z["chest"] = [ell(_v(0, 0.01, z(0.585)), (0.145 * sw, 0.105 * bulk, 0.1))]
    Z["delt"] = both(lambda s: [ell(_side(K["sh"], s) + _v(0.006 * s, 0, 0.004), (0.056 * bulk, 0.054 * bulk, 0.056 * bulk))])
    Z["ribs"] = [ell(_v(0, 0.01, z(0.5)), (0.122 * sw, 0.092 * bulk, 0.075))]
    Z["belly"] = []
    Z["pelvis"] = [ell(_v(0, 0.006, z(0.425)), (0.112 * hipw, 0.085, 0.062))]
    Z["glutes"] = []

    def arms(s):
        key = "_l" if (raise_l and s > 0) else ""
        sh, el, wr, fc = (_side(K[k + key] if (k + key) in K else K[k], s) for k in ("sh", "el", "wr", "fc"))
        front = _v(0, -1, 0)
        return dict(upperarm=[cap(sh, el, 0.046 * bulk)],
                    forearm=[cap(el, wr, 0.043 * bulk), ell(_lerp(el, wr, 0.4), (0.05 * bulk, 0.048 * bulk, 0.06), rot=_v(0, 0, 1).rotation_difference((wr - el).normalized()))],
                    fist=[ball(fc, 0.064 * fist), ell(fc + front * 0.024 * fist, (0.056 * fist, 0.04 * fist, 0.05 * fist))],     # a big mitten fist
                    wrist=[cap(_lerp(el, wr, 0.75), wr, 0.044 * bulk)])
    A = [arms(1), arms(-1)]
    for k in ("upperarm", "forearm", "fist", "wrist"):
        Z[k] = A[0][k] + A[1][k]
        Z[k + "_l"], Z[k + "_r"] = A[0][k], A[1][k]

    def leg(s):
        hp, kn, an = (_side(K[k], s) for k in ("hip", "kn", "an"))
        return dict(thigh=[cap(hp, kn, 0.056 * legb)], shin=[cap(kn, an, 0.047 * legb)], knee=[],
                    foot=[ell(_v(an.x, -0.03, 0.058), (0.062 * legb ** 0.5, 0.1, 0.056)), ball(_v(an.x, -0.1, 0.05), 0.05), cap(an, an + _v(0, 0, 0.07), 0.058 * legb)],
                    sole=[ell(_v(an.x, -0.035, 0.018), (0.068 * legb ** 0.5, 0.112, 0.02))])
    G = [leg(1), leg(-1)]
    for i, S in enumerate(("L", "R")):
        tag(A[i]["upperarm"], "upperarm." + S); tag(A[i]["forearm"] + A[i]["wrist"], "forearm." + S); tag(A[i]["fist"], "hand." + S)
        tag(G[i]["thigh"], "thigh." + S); tag(G[i]["shin"], "shin." + S); tag(G[i]["foot"] + G[i]["sole"], "foot." + S)
    for k in ("thigh", "shin", "knee", "foot", "sole"):
        Z[k] = G[0][k] + G[1][k]
    tag(Z["head"] + Z["jaw"], "head"); tag(Z["neck"] + Z["chest"], "chest"); tag(Z["ribs"], "spine"); tag(Z["pelvis"], "hips")
    for S, s in (("L", 1), ("R", -1)):
        for L in Z["delt"]:
            if L.a.x * s > 0: L.bone = "upperarm." + S
    return K, Z


def R_(name, color, lumps, **kw):
    """region() with the toy finish"""
    kw.setdefault("lumpiness", SMOOTH); kw.setdefault("thumbs", 2)
    return region(name, color, lumps, **kw)


def face(pre, K, C, ex=0.4, ez=0.08, er=0.33, tilt=10, cover=0.42, look=(0.1, 0), lid=None, iris="#6a58c8", brow=None, mouth="smirk"):
    """the toy face: big eyes under heavy lids, a small round nose, a short mouth line, brows"""
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    EX, EZ, ER = ex * HS[0], HC[2] + ez * HS[2], er * HS[0]
    P = eyes(HC, HS, EX, EZ, ER, look=look, name=f"{pre}_eye", lid=lid or C["skin"], tilt=tilt, lid_cover=cover, iris=iris)
    P.append(nose(hs_point(HC, HS, 0, -0.3, 1.0), 0.028, f"{pre}_nose", C["skin"]))
    mz = -0.56           # on the head's own front surface (the jaw sits inside it)
    if mouth == "smirk":
        xs = (-0.22, -0.08, 0.06, 0.2, 0.28); zz = lambda x: mz + (0.1 * (x / 0.28) ** 2 if x > 0 else 0.02 * (x / 0.22) ** 2)
    elif mouth == "grin":
        xs = (-0.3, -0.15, 0, 0.15, 0.3); zz = lambda x: mz - 0.1 + 1.1 * x * x
    else:
        xs = (-0.22, -0.08, 0.08, 0.22); zz = lambda x: mz - 1.2 * x * x
    P.append(R_(f"{pre}_mouth", "#4a1c1a", zig([tuple(hs_point(HC, HS, x, zz(x), 1.06)) for x in xs], 0.013), thumbs=0, voxel=0.0045, lumpiness=0.2))
    if brow:
        P.append(R_(f"{pre}_brow", brow, both(lambda s: [cap(tuple(hs_point(HC, HS, 0.16 * s, 0.5, 1.07)), tuple(hs_point(HC, HS, 0.66 * s, 0.62, 1.05)), 0.02)]),
                    thumbs=0, voxel=0.0045, lumpiness=0.25))
    return P


def boots(pre, Z, K, col, sole="#2a2f36", cuff=0.06):
    return [R_(f"{pre}_boot", col, Z["foot"], thumbs=2), R_(f"{pre}_sole", sole, Z["sole"], thumbs=0, lumpiness=0.2)]


# ------------------------------------------------------------------------------------------------
def coco():
    """COCO, the lifeguard (fast slot): lean and tanned, spiky blond hair under a red visor, a white stripe of
    sunscreen across the nose, red shorts, an orange float ring round his waist, a whistle on a cord, white sneakers"""
    C = dict(skin="#c98457", hair="#f0c24a", visor="#d8392c", shorts="#d8392c", ring="#f08a24", stripe="#f6f1e6", shoe="#f2eee6", zinc="#f6f1e6", whistle="#f2c230")
    K, Z = toy(h=1.0, sw=0.98, bulk=0.95, head=1.0, legb=0.95, fist=1.05)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = [R_("rel_skin", C["skin"], zones(Z, "head", "jaw", "neck", "chest", "delt", "ribs", "upperarm", "forearm", "wrist", "fist", "shin"), thumbs=4)]
    P.append(R_("rel_shorts", C["shorts"], _grow(Z["pelvis"], 0.012) + both(lambda s: [cap(_side(K["hip"], s), _lerp(_side(K["hip"], s), _side(K["kn"], s), 0.75), 0.064)]) + Z["thigh"], thumbs=3))
    # float ring: a fat orange torus at the waist with four white bands
    rz, rr = K["hip"].z + 0.075, 0.155
    ring = [ball((math.sin(a) * rr, 0.006 - math.cos(a) * rr * 0.86, rz), 0.052) for a in [i / 28 * 2 * math.pi for i in range(28)]]
    P.append(R_("rel_ring", C["ring"], ring, thumbs=1, voxel=0.007))
    bands = [ell((math.sin(a) * rr, 0.006 - math.cos(a) * rr * 0.86, rz), (0.03, 0.03, 0.056), rot=_v(1, 0, 0).rotation_difference(_v(math.cos(a), math.sin(a) * 0.86, 0).normalized()))
             for a in (math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4)]
    P.append(R_("rel_band", C["stripe"], bands, thumbs=0, voxel=0.005, lumpiness=0.2))
    P += boots("rel", Z, K, C["shoe"], sole=C["visor"])
    # spiky hair: tufts fanning up and back from under the visor
    tufts = []
    for i in range(9):
        a = -1.0 + i * 0.25
        base = hs_point(HC, HS, 0.85 * math.sin(a), 0.62, 0.96, back=(i % 2 == 0))
        tip = Vector(HC) + (base - Vector(HC)).normalized() * (HS[0] * 1.18) + _v(0, 0.07, 0.0)
        tufts.append(cap(tuple(base), tuple(tip), 0.03))
    P.append(R_("rel_hair", C["hair"], [ell((0, HC[1] + 0.01, HC[2] + 0.1), (HS[0] * 0.98, HS[1] * 0.96, HS[2] * 0.62))] + tufts, thumbs=1, voxel=0.006))
    # red visor: a curved brim over the brow and a band round the head
    vz = HC[2] + 0.55 * HS[2]
    kb = math.sqrt(1 - 0.55 ** 2) * 1.04
    band = [ball((math.sin(a) * HS[0] * kb, HC[1] - math.cos(a) * HS[1] * kb, vz), 0.02) for a in [i / 30 * 2 * math.pi for i in range(30)]]
    brim = [ell((0, HC[1] - HS[1] * 0.98, vz - 0.01), (HS[0] * 0.78, 0.075, 0.014), rot=Euler((math.radians(-12), 0, 0)).to_quaternion())]
    P.append(R_("rel_visor", C["visor"], band + brim, thumbs=0, voxel=0.005, lumpiness=0.2))
    # sunscreen stripe on the nose, a whistle on a cord
    cz = K["neck"] - 0.02
    cord = [ball((math.sin(a) * 0.07, -math.cos(a) * 0.075 + 0.005, cz - 0.08 * math.cos(a) ** 6), 0.006) for a in [i / 24 * 2 * math.pi - math.pi for i in range(25)] if abs(a) < 1.3]
    P.append(R_("rel_cord", "#2a2f36", cord, thumbs=0, voxel=0.0035, lumpiness=0.1))
    P.append(R_("rel_whistle", C["whistle"], [ell((0, -0.112, cz - 0.1), (0.022, 0.018, 0.016)), cap((0, -0.112, cz - 0.1), (0.03, -0.12, cz - 0.1), 0.011)], thumbs=0, voxel=0.004, lumpiness=0.1, kind="gloss"))
    P += face("rel", K, C, tilt=14, cover=0.4, look=(0.15, 0), iris="#3f7fd0", brow="#b98a2a", mouth="smirk")
    R = rig_from(K, (0.16, 0.05, 0.06), head=["rel_hair", "rel_visor", "rel_eye", "rel_nose", "rel_mouth", "rel_brow"],
                 chest=["rel_cord", "rel_whistle"], hips=["rel_ring", "rel_band"])
    return P, R


def bruno():
    """BRUNO, the lumberjack (heavy slot): wide and strong, a huge orange beard over his chest, a green beanie
    with a folded cuff and a pompom, a red check shirt with black braces, brown work trousers, big dark boots"""
    C = dict(skin="#d29a72", beard="#b5562a", beanie="#3f7d4a", shirt="#c0392b", check="#5a1c16", brace="#1f1f24", pants="#6a4a32", boot="#3a2a20")
    K, Z = toy(h=1.03, sw=1.32, bulk=1.3, head=1.02, legb=1.25, fist=1.4, hipw=1.2)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = [R_("tit_skin", C["skin"], zones(Z, "head", "jaw", "neck", "fist"), thumbs=3)]
    P.append(R_("tit_shirt", C["shirt"], _grow(zones(Z, "chest", "delt", "ribs", "upperarm", "forearm", "wrist"), 0.01), thumbs=3))
    # check pattern: a few dark clay bands laid round the shirt and down the sleeves
    ch = []
    for zz in (0.5, 0.58, 0.66):
        zc = zz * 1.03
        ch += [ball((math.sin(a) * 0.168 * 1.32 * (0.9 if zz < 0.55 else 1.0), 0.012 - math.cos(a) * 0.12 * 1.3, zc), 0.008) for a in [i / 40 * 2 * math.pi for i in range(40)]]
    for x in (-0.1, -0.035, 0.035, 0.1):
        ch += [ball((x * 1.32, -0.13 * 1.27 + 0.004 * abs(x) * 30, (0.47 + 0.02 * k) * 1.03), 0.008) for k in range(11)]
    P.append(R_("tit_pants", C["pants"], _grow(Z["pelvis"], 0.012) + _grow(Z["thigh"] + Z["shin"], 0.008), thumbs=3))
    P += boots("tit", Z, K, C["boot"], sole="#1f1a16")
    # braces: two black straps from the waist over the shoulders
    br = []
    for s in (1, -1):
        for t in [i / 14 for i in range(15)]:
            zc = 0.45 * 1.03 + t * 0.24
            yb = 0.01 - (0.105 if zc > 0.55 else 0.092) * 1.3 - 0.016 if t < 0.85 else -0.1 + (t - 0.85) * 1.2
            br.append(ball((0.075 * 1.32 * s, yb, zc), 0.014))
    P.append(R_("tit_brace", C["brace"], br, thumbs=0, voxel=0.0045, lumpiness=0.1))
    # beard: a big bushy wedge from the cheeks over the chin onto the chest, in strands
    JC, JS = Vector(K["jc"]), Vector(K["js"])
    paths = []
    for i in range(9):
        x = (i - 4) / 4
        top = surf(tuple(JC), tuple(JS), x * JS[0] * 0.92, JC[2] + 0.25 * JS[2] * (1 - abs(x)), 1.0)
        paths.append([tuple(top), tuple(top + _v(x * 0.02, -0.05, -0.08)), tuple(top + _v(x * 0.035, -0.06, -0.17 + 0.05 * abs(x)))])
    beard = [ball(tuple(hs_point(HC, HS, x, zr, 0.97)), 0.05 - 0.012 * abs(x)) for x in (-0.75, -0.45, -0.15, 0.15, 0.45, 0.75) for zr in (-0.55, -0.8)] + \
        [ell((0, HC[1] - HS[1] * 0.72, HC[2] - HS[2] * 1.02), (HS[0] * 0.7, 0.07, 0.07))]
    P.append(R_("tit_beard", C["beard"], beard, thumbs=1, voxel=0.006, lumpiness=0.3))
    # moustache over a hidden mouth; the mouth line peeks between
    m0 = hs_point(HC, HS, 0, -0.42, 1.02)
    P.append(R_("tit_stache", C["beard"], both(lambda s: [cap(tuple(m0 + _v(0.008 * s, -0.012, 0)), tuple(m0 + _v(0.07 * s, 0.0, -0.03)), 0.022)]), thumbs=0, voxel=0.005, lumpiness=0.3))
    # beanie: a dome over the top of the head, a folded cuff, a pompom
    bz = HC[2] + 0.38 * HS[2]
    P.append(R_("tit_beanie", C["beanie"], [ell((0, HC[1] + 0.005, HC[2] + 0.42 * HS[2]), (HS[0] * 1.06, HS[1] * 1.06, HS[2] * 0.66)),
                                             ell((0, HC[1], bz), (HS[0] * 1.1, HS[1] * 1.1, 0.04)),
                                             ball((0, HC[1] + 0.02, HC[2] + HS[2] * 1.28), 0.042)], thumbs=2, voxel=0.007, lumpiness=0.5))
    P += face("tit", K, C, ex=0.4, ez=0.05, er=0.3, tilt=20, cover=0.46, look=(0, -0.05), iris="#7a5a3a", brow=C["beard"], mouth="frown")
    R = rig_from(K, (0.2, 0.065, 0.075), head=["tit_beanie", "tit_beard", "tit_stache", "tit_eye", "tit_nose", "tit_mouth", "tit_brow"], chest=["tit_brace"])
    return P, R


def pepa():
    """DOÑA PEPA, the grandma (tricky slot): short and spry, lilac hair set in a bun of bright curlers, red
    cat-eye glasses, a pink dressing gown with a white fluffy collar and belt, pearl necklace, fluffy slippers"""
    C = dict(skin="#e3b18e", hair="#b9a6d8", curl1="#7fc7e8", curl2="#f2a0c0", robe="#e57fae", fluff="#f6f1ea", glass="#d8392c", pearl="#f6f1ea", slip="#f2a0c0")
    K, Z = toy(h=0.94, sw=0.9, bulk=0.85, head=1.02, legb=0.85, fist=0.95, hipw=1.0)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = [R_("dob_skin", C["skin"], zones(Z, "head", "jaw", "neck", "fist", "shin"), thumbs=3)]
    # dressing gown: torso, sleeves and a skirt flaring to the knees
    skirt = [ell((0, 0.01, K["hip"].z - 0.03), (0.13, 0.11, 0.1)), ell((0, 0.01, K["kn"].z + 0.03), (0.15, 0.13, 0.07))]
    P.append(R_("dob_robe", C["robe"], _grow(zones(Z, "chest", "delt", "ribs", "pelvis", "upperarm", "forearm"), 0.012) + skirt + Z["thigh"], thumbs=3))
    P.append(R_("dob_fluff", C["fluff"], [ball((math.sin(a) * 0.1, -math.cos(a) * 0.085 + 0.01, K["neck"] - 0.02 - 0.03 * math.cos(a)), 0.028) for a in [i / 16 * 2 * math.pi for i in range(16)]] +
                [ell((0, 0.01, K["hip"].z + 0.06), (0.13, 0.105, 0.022))] +
                [ball(tuple(_lerp(L.a, L.b, 1.0)), 0.05) for L in Z["wrist"]], thumbs=1, voxel=0.006, lumpiness=0.6))
    P.append(R_("dob_pearl", C["pearl"], [ball((math.sin(a) * 0.085, -math.cos(a) * 0.082, K["neck"] - 0.035 - 0.05 * math.cos(a) ** 4), 0.011) for a in [i / 20 * 2 * math.pi - math.pi for i in range(21)] if abs(a) < 1.2],
                thumbs=0, voxel=0.0035, lumpiness=0.1, kind="gloss"))
    slip = [ell((L.a.x, L.a.y, L.a.z + 0.01), (L.size[0] * 1.12, L.size[1] * 1.08, L.size[2] * 1.05)) for L in Z["foot"] if L.shape == "ell"] + [ball(tuple(_v(L.a.x, -0.13, 0.06)), 0.045) for L in Z["foot"] if L.shape == "ell"]
    for L in slip: L.bone = "foot.L" if L.a.x > 0 else "foot.R"
    P.append(R_("dob_slip", C["slip"], slip, thumbs=1, lumpiness=0.7))
    P.append(R_("dob_sole", "#f6f1ea", Z["sole"], thumbs=0, lumpiness=0.2))
    # hair: a lilac cap of curls with a bun, and five curlers laid across it
    hair = [ell((0, HC[1] + 0.03, HC[2] + 0.28 * HS[2]), (HS[0] * 1.04, HS[1] * 1.0, HS[2] * 0.85)), ball((0, HC[1] + HS[1] * 0.75, HC[2] + 0.55 * HS[2]), 0.085)]
    P.append(R_("dob_hair", C["hair"], hair, thumbs=2, voxel=0.007, lumpiness=0.9))
    curls = [[], []]
    for i, (xr, zr) in enumerate(((-0.5, 0.82), (0.0, 0.98), (0.5, 0.82), (-0.3, 0.6), (0.3, 0.6))):
        p = hs_point(HC, HS, xr, zr, 1.12, back=True) + _v(0, -0.01, 0.02)
        curls[i % 2].append(cap(tuple(p - _v(0, 0.035, 0)), tuple(p + _v(0, 0.035, 0)), 0.028))
    P.append(R_("dob_curler", C["curl1"], curls[0], thumbs=0, voxel=0.005, lumpiness=0.1, kind="gloss"))
    P.append(R_("dob_curler2", C["curl2"], curls[1], thumbs=0, voxel=0.005, lumpiness=0.1, kind="gloss"))
    P += face("dob", K, C, ex=0.4, ez=0.02, er=0.3, tilt=-12, cover=0.4, look=(0.3, 0), iris="#4a8a5a", brow="#8a7aa8", mouth="smirk")
    # red cat-eye glasses: a ring round each eye with an up-swept outer corner
    EX, EZ, ER = 0.4 * HS[0], HC[2] + 0.02 * HS[2], 0.3 * HS[0]
    rim = []
    for s in (1, -1):
        c = surf(HC, HS, EX * s, EZ) + Vector((0, -ER * 0.55, 0))
        rim += [ball(tuple(c + _v(math.cos(a) * ER * 1.25 * s, 0, math.sin(a) * ER * 1.12 + (0.02 if math.cos(a) > 0.5 and math.sin(a) > 0 else 0))), 0.009) for a in [i / 26 * 2 * math.pi for i in range(26)]]
        rim.append(cap(tuple(c + _v(ER * 1.2 * s, 0, ER * 0.6)), tuple(c + _v(ER * 1.6 * s, 0.01, ER * 1.1)), 0.011))
    rim.append(cap(tuple(surf(HC, HS, EX * 0.35, EZ) + Vector((0, -ER * 0.6, 0))), tuple(surf(HC, HS, -EX * 0.35, EZ) + Vector((0, -ER * 0.6, 0))), 0.008))
    P.append(R_("dob_glass", C["glass"], rim, thumbs=0, voxel=0.0035, lumpiness=0.1, kind="gloss"))
    R = rig_from(K, (0.15, 0.048, 0.055), head=["dob_hair", "dob_curler", "dob_glass", "dob_eye", "dob_nose", "dob_mouth", "dob_brow"], chest=["dob_pearl"])
    return P, R


def bajo():
    """DJ BAJO, the hype man (hype slot): a huge round afro with red headphones over it, a goatee, a yellow
    tracksuit with black stripes, a gold chain, white high-top sneakers, a microphone held high in his left hand"""
    C = dict(skin="#7a4a30", afro="#211812", phones="#e0352f", suit="#f2c230", stripe="#1f1f24", shoe="#f2eee6", chain="#e8b830", mic="#2a2a30", goatee="#211812")
    K, Z = toy(h=1.0, sw=1.02, bulk=1.0, head=1.0, legb=1.0, fist=1.05, raise_l=True)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = [R_("son_skin", C["skin"], zones(Z, "head", "jaw", "neck", "fist"), thumbs=3)]
    P.append(R_("son_suit", C["suit"], _grow(zones(Z, "chest", "delt", "ribs", "pelvis", "upperarm", "forearm", "wrist", "thigh", "shin"), 0.01), thumbs=3))
    st = []
    for key in ("_l", "_r"):
        for L in Z["upperarm" + key] + Z["forearm" + key][:1]:
            out = _v(1 if L.a.x > 0 else -1, 0, 0)
            st.append(cap(tuple(L.a + out * (L.r + 0.012)), tuple(L.b + out * (L.r + 0.012)), 0.011))
    for s in (1, -1):
        st.append(cap(tuple(_side(K["hip"], s) + _v(0.07 * s, 0, 0.02)), tuple(_side(K["kn"], s) + _v(0.058 * s, 0, 0)), 0.011))
        st.append(cap(tuple(_side(K["kn"], s) + _v(0.058 * s, 0, 0)), tuple(_side(K["an"], s) + _v(0.054 * s, 0, 0.04)), 0.011))
    for L in st: L.bone = None
    P.append(R_("son_stripe", C["stripe"], st, thumbs=0, voxel=0.0045, lumpiness=0.1))
    P += boots("son", Z, K, C["shoe"], sole="#e0352f")
    P.append(R_("son_chain", C["chain"], [ball((math.sin(a) * 0.09, -math.cos(a) * 0.1 + 0.005, K["neck"] - 0.03 - 0.07 * math.cos(a) ** 4), 0.012) for a in [i / 22 * 2 * math.pi - math.pi for i in range(23)] if abs(a) < 1.25],
                thumbs=0, voxel=0.004, lumpiness=0.1, kind="gloss"))
    # the afro: one big round mass behind and above the face
    P.append(R_("son_afro", C["afro"], [ell((0, HC[1] + 0.035, HC[2] + 0.1), (HS[0] * 1.42, HS[1] * 1.32, HS[2] * 1.18))], thumbs=2, voxel=0.008, lumpiness=1.2))
    # headphones: a band over the afro and two big cups on the sides
    band = [ball((math.sin(a) * HS[0] * 1.48, HC[1] + 0.03, HC[2] + 0.1 + math.cos(a) * HS[2] * 1.24), 0.022) for a in [i / 24 * math.pi - math.pi / 2 for i in range(25)]]
    cups = both(lambda s: [ell((HS[0] * 1.08 * s, HC[1], HC[2] - 0.01), (0.04, 0.075, 0.085))])
    P.append(R_("son_phones", C["phones"], band + cups, thumbs=0, voxel=0.005, lumpiness=0.2, kind="gloss"))
    # microphone in the raised hand
    fc = Vector(K["fc_l"])
    P.append(R_("son_mic", C["mic"], [cap(tuple(fc + _v(0, -0.01, -0.03)), tuple(fc + _v(0.005, -0.015, 0.06)), 0.02), ball(tuple(fc + _v(0.008, -0.018, 0.09)), 0.04)], thumbs=0, voxel=0.005, lumpiness=0.3))
    JC, JS = Vector(K["jc"]), Vector(K["js"])
    g0 = surf(tuple(JC), tuple(JS), 0, JC[2] - 0.62 * JS[2])
    P.append(R_("son_goatee", C["goatee"], strands([[tuple(g0 + _v(dx, 0.005, 0.01)), tuple(g0 + _v(dx * 1.2, -0.012, -0.03)), tuple(g0 + _v(dx * 0.7, -0.01, -0.055))] for dx in (-0.022, -0.008, 0.008, 0.022)], 0.012), thumbs=0, voxel=0.004))
    P += face("son", K, C, ex=0.4, ez=0.06, er=0.31, tilt=6, cover=0.36, look=(0, 0.05), iris="#5a3a20", brow=C["afro"], mouth="grin")
    R = rig_from(K, (0.16, 0.05, 0.06), head=["son_afro", "son_phones", "son_goatee", "son_eye", "son_nose", "son_mouth", "son_brow"], chest=["son_chain"], hand_l=["son_mic"])
    return P, R


def chispa():
    """CHISPA, the firefighter (rusher slot): a yellow fire helmet with a long rear brim and a red front badge,
    a big grey walrus moustache and ruddy cheeks, a tan turnout coat with silver-yellow reflective bands,
    big black gloves, dark trousers, black boots"""
    C = dict(skin="#d9a07a", helmet="#f2c230", badge="#d8392c", stache="#9a9a96", coat="#34363e", band="#e8e2a0", glove="#1f1f24", pants="#3a3a40", boot="#1f1f24", cheek="#d86a5a")
    K, Z = toy(h=1.0, sw=1.12, bulk=1.12, head=1.0, legb=1.08, fist=1.25, hipw=1.05)
    HC, HS = tuple(K["hc"]), tuple(K["hs"])
    P = [R_("cas_skin", C["skin"], zones(Z, "head", "jaw", "neck"), thumbs=3)]
    hem = [ell((0, 0.01, K["hip"].z - 0.02), (0.13 * 1.05, 0.105, 0.075))]
    P.append(R_("cas_coat", C["coat"], _grow(zones(Z, "chest", "delt", "ribs", "pelvis", "upperarm", "forearm"), 0.014) + hem, thumbs=3))
    bz = [(K["hip"].z - 0.07, 0.142 * 1.05, 0.118), (0.5, 0.135 * 1.12, 0.11)]
    for nm, (zc, rx, ry) in zip(("cas_hem", "cas_band"), bz):      # hem stripe rides the hips, chest stripe the chest
        P.append(R_(nm, C["band"], [ball((math.sin(a) * rx, 0.01 - math.cos(a) * ry, zc), 0.012) for a in [i / 36 * 2 * math.pi for i in range(36)]], thumbs=0, voxel=0.0045, lumpiness=0.1))
    cuffs = []
    for L in Z["wrist"]:
        d = (L.b - L.a).normalized()
        cuffs += [ball(tuple(L.b - d * 0.02 + (d.cross(_v(0, 0, 1)).normalized() * math.cos(a) + d.cross(d.cross(_v(0, 0, 1))).normalized() * math.sin(a)) * 0.056), 0.01) for a in [i / 14 * 2 * math.pi for i in range(14)]]
        for c in cuffs[-14:]: c.bone = L.bone
    P.append(R_("cas_cuff", C["band"], cuffs, thumbs=0, voxel=0.0045, lumpiness=0.1))
    P.append(R_("cas_glove", C["glove"], _grow(Z["fist"], 0.016), thumbs=1))
    P.append(R_("cas_pants", C["pants"], Z["thigh"] + _grow(Z["shin"], 0.006), thumbs=2))
    P += boots("cas", Z, K, C["boot"], sole="#111114")
    # helmet: dome, a long brim sweeping down at the back, a crest along the top, a red badge on the front
    dome = [ell((0, HC[1] + 0.005, HC[2] + 0.32 * HS[2]), (HS[0] * 1.1, HS[1] * 1.12, HS[2] * 0.9))]
    brim = [ell((0, HC[1] + 0.05, HC[2] - 0.05 * HS[2]), (HS[0] * 1.38, HS[1] * 1.5, 0.022), rot=Euler((math.radians(14), 0, 0)).to_quaternion())]
    crest = [cap((0, HC[1] - HS[1] * 0.7, HC[2] + HS[2] * 0.95), (0, HC[1] + HS[1] * 0.9, HC[2] + HS[2] * 0.9), 0.024)]
    P.append(R_("cas_helmet", C["helmet"], dome + brim + crest, thumbs=1, voxel=0.007, lumpiness=0.2, kind="gloss"))
    P.append(R_("cas_badge", C["badge"], [ell(tuple(hs_point(HC, HS, 0, 0.78, 1.14)), (0.05, 0.016, 0.055))], thumbs=0, voxel=0.004, lumpiness=0.1, kind="gloss"))
    m0 = hs_point(HC, HS, 0, -0.45, 1.02)
    P.append(R_("cas_stache", C["stache"], both(lambda s: [cap(tuple(m0 + _v(0.006 * s, -0.015, 0.005)), tuple(m0 + _v(0.06 * s, -0.005, -0.02)), 0.026),
                                                          cap(tuple(m0 + _v(0.06 * s, -0.005, -0.02)), tuple(m0 + _v(0.085 * s, 0.01, -0.06)), 0.018)]), thumbs=0, voxel=0.005, lumpiness=0.4))
    P.append(R_("cas_cheek", C["cheek"], both(lambda s: [ell(tuple(hs_point(HC, HS, 0.6 * s, -0.25, 1.0)), (0.03, 0.01, 0.022))]), thumbs=0, voxel=0.004, lumpiness=0.1))
    P += face("cas", K, C, ex=0.4, ez=0.02, er=0.31, tilt=16, cover=0.44, look=(0.05, 0), iris="#3a6ab0", brow=C["stache"], mouth="frown")
    R = rig_from(K, (0.17, 0.055, 0.065), head=["cas_helmet", "cas_badge", "cas_stache", "cas_cheek", "cas_eye", "cas_nose", "cas_mouth", "cas_brow"], side={"cas_glove": "hand"}, chest=["cas_band"], hips=["cas_hem"])
    return P, R


SPECS_TOY = dict(relampago=coco, titan=bruno, doble=pepa, sonrisa=bajo, casco=chispa)
FACE_TOY = dict(relampago=dict(brow=["rel_brow"], mouth=["rel_mouth"]), titan=dict(brow=["tit_brow"], mouth=["tit_mouth"]),
                doble=dict(brow=["dob_brow"], mouth=["dob_mouth"]), sonrisa=dict(brow=["son_brow"], mouth=["son_mouth"]),
                casco=dict(brow=["cas_brow"], mouth=["cas_mouth"]))

if __name__ == "__main__":
    build_cast(SPECS_TOY, FACE_TOY, WHO, OUT, "rig" in argv[2:])
