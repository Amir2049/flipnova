"""HE, made anew for 4.0: a body that can act. Long legs, an open coat with two tails, big gloves and boots, hood with a long tip, the reel on his back, a needle in his hand. ONE skinned mesh.
blender -b ... -P hero.py -- OUT.glb      x = forward, y = up, z = to the eye, origin between his feet. Every bone stands upright in its rest, so a turn round z swings any limb forward."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
OUT = sys.argv[sys.argv.index('--') + 1]; reset(); T2 = math.tau
BONES = {"hips": ((0, .84, 0), None), "spine": ((0, .97, 0), "hips"), "chest": ((0, 1.11, 0), "spine"), "head": ((.01, 1.37, 0), "chest"), "hood1": ((-.13, 1.53, 0), "head"), "hood2": ((-.30, 1.55, 0), "hood1"), "reel": ((-.235, 1.13, 0), "chest")}
for i, s in ((0, -1), (1, 1)):
    BONES[f"arm{i}"] = ((0, 1.265, s * .185), "chest"); BONES[f"fore{i}"] = ((0, .975, s * .195), f"arm{i}"); BONES[f"hand{i}"] = ((0, .715, s * .20), f"fore{i}")
    BONES[f"leg{i}"] = ((0, .82, s * .085), "hips"); BONES[f"shin{i}"] = ((0, .455, s * .09), f"leg{i}"); BONES[f"foot{i}"] = ((0, .085, s * .09), f"shin{i}")
    for k in range(3): BONES[f"tail{i}{k}"] = ((-.125 - .02 * k, .90 - .19 * k, s * .085), "hips" if k == 0 else f"tail{i}{k-1}")
B = Part("hero"); W = []
def put(fn):      # the weights of everything added since the last time
    for v in B.v[len(W):]: x, y, z = v[0], v[2], -v[1]; q = fn(x, y, z); s = sum(q.values()); W.append({k: a / s for k, a in q.items() if a > .001})
def mix(a, b, u): u = smooth(0, 1, u); return {a: 1 - u, b: u}
def trunk(x, y, z):
    if y < .97: return mix("hips", "spine", (y - .86) / .12)
    return mix("spine", "chest", (y - 1.0) / .14)
def limb(a, b, c, y1, y2, w=.05): return lambda x, y, z: mix(b, a, (y - y1 + w) / (2 * w)) if y > (y1 + y2) / 2 else mix(c, b, (y - y2 + w * .6) / (1.2 * w))
def ring(y, rx, rz, x0=0, n=28, a0=0, a1=T2, wave=0): return [(x0 + math.cos(a0 + (a1 - a0) * j / (n if a1 - a0 >= T2 - .01 else n - 1)) * rx, y, math.sin(a0 + (a1 - a0) * j / (n if a1 - a0 >= T2 - .01 else n - 1)) * rz) for j in range(n)]
# ---- trunk: broad shoulders, narrow waist
B.sheet([ring(*q) for q in [(1.355, .062, .075, .0), (1.325, .085, .115, -.005), (1.285, .115, .175, -.008), (1.22, .138, .192, -.008), (1.13, .137, .172, -.004), (1.03, .118, .142, .0), (.95, .112, .132, .0), (.88, .124, .148, .0), (.80, .118, .150, .0), (.76, .07, .09, .0)]], .03, "cloth", 0, closed=True); put(trunk)
B.sheet([[(.142 + .003 * math.sin(k) - .030 * abs(j - 2) ** 1.5 / 2.8 - .03 * smooth(.8, 1.0, k / 6), lerp(.90, 1.30, k / 6), (j - 2) * .030) for j in range(5)] for k in range(7)], .012, "pale", 0); put(trunk)      # the shirt in the open coat
for s in (-1, 1): B.tube([(.128, .90, s * .070), (.150, 1.10, s * .072), (.135, 1.25, s * .075), (.085, 1.335, s * .07)], .013, "trim", 6); put(trunk)
B.tube([(math.cos(t) * .134, .945 + .008 * math.sin(t * 2), math.sin(t) * .154) for t in [k * T2 / 32 for k in range(33)]], .026, "leather", 8); B.box((.142, .945, 0), (.035, .075, .085), "brass", bevel=.01); put(trunk)
B.tube([(-.02, 1.335, .13), (.10, 1.27, .115), (.158, 1.12, .02), (.150, .99, -.09), (.04, .94, -.158)], .019, "leather", 8); B.tube([(-.02, 1.335, .13), (-.12, 1.22, .10), (-.16, 1.08, -.02), (-.13, .97, -.10), (.04, .94, -.158)], .019, "leather", 8); put(trunk)      # the strap that holds the reel
# ---- the coat below the belt: short in front, open; behind it two long tails
def skirt(u, a): r = lerp(.135, .225, u ** .9) + .012 * math.sin(a * 6) * u; f = .5 + .5 * math.cos(a); return (math.cos(a) * r * .95, lerp(.955, lerp(.60, .73, f), u), math.sin(a) * r * 1.02)
def skirtw(x, y, z): d = smooth(.86, .62, y) * .55; return {"hips": 1 - d, "leg1" if z > 0 else "leg0": d}
B.sheet([[skirt(i / 6, lerp(.42, T2 - .42, j / 36)) for j in range(37)] for i in range(7)], .022, "cloth", 0, "trim"); put(skirtw)
for s, i in ((-1, 0), (1, 1)):
    def tail(u, t): w = lerp(.105, .135, u) * (1 - .55 * smooth(.82, 1, u)); return (-.128 - .055 * u - .025 * math.cos(t * 3) * (1 - .3 * u), lerp(.92, .30, u) - .05 * (1 - abs(t)) * smooth(.7, 1, u), s * .088 + t * w * .92 + s * .02 * u)
    B.sheet([[tail(k / 12, j / 3 - 1) for j in range(7)] for k in range(13)], .018, "cloth2", 0, "trim")
    def tw(x, y, z, i=i):
        if y > .80: return mix(f"tail{i}0", "hips", (y - .80) / .12)
        return mix(f"tail{i}1", f"tail{i}0", (y - .64) / .14) if y > .60 else mix(f"tail{i}2", f"tail{i}1", (y - .44) / .14)
    put(tw)
# ---- collar
B.sheet([ring(1.30, .100, .135, -.01, 26, .55, T2 - .55), ring(1.36, .125, .150, -.015, 26, .5, T2 - .5), ring(1.43, .165, .182, -.02, 26, .42, T2 - .42)], .018, "cloth2", 0, "trim"); put(lambda x, y, z: {"chest": 1})
# ---- arms, legs
def tube(pts, rad, m, seg=14, sq=1.0): B.tube(pts, rad, m, seg, True, sq)
for i, s in ((0, -1), (1, 1)):
    z0, z1, z2 = s * .185, s * .195, s * .20; aw = limb(f"arm{i}", f"fore{i}", f"hand{i}", .975, .715, .05)
    tube([(0, 1.30, s * .165), (0, 1.27, z0), (0, 1.20, z0), (0, 1.10, z0 + s * .004), (0, 1.02, z1), (0, .975, z1), (0, .93, z1), (0, .85, z1), (0, .775, z2), (0, .745, z2)], [.045, .083, .080, .068, .061, .060, .061, .066, .078, .084], "cloth"); put(lambda x, y, z, f=aw, i=i: {"chest": .5, f"arm{i}": .5} if y > 1.285 else f(x, y, z))
    B.lathe((0, 1.265, z0 + s * .012), (0, s * .35, s * 1), [(-.05, .088), (.0, .104), (.045, .092), (.075, .055), (.085, .0)], "cloth2", 16); put(lambda x, y, z, i=i: {f"arm{i}": 1})
    B.tube([(math.cos(t) * .086, .748, z2 + math.sin(t) * .086) for t in [k * T2 / 14 for k in range(15)]], .014, "trim", 6); put(lambda x, y, z, i=i: {f"fore{i}": 1})
    B.tube([(0, .755, z2), (0, .70, z2), (.004, .665, z2)], [.060, .060, .070], "pale", 12); B.lathe((.008, .625, z2), (0, -1, 0), [(-.07, .040), (-.045, .078), (0, .090), (.045, .080), (.075, .048), (.085, .0)], "pale", 14); B.tube([(.055, .665, z2 - s * .02), (.098, .625, z2 - s * .03), (.100, .580, z2 - s * .025)], [.028, .032, .018], "pale", 8); put(lambda x, y, z, i=i: {f"hand{i}": 1})
    a0, a1, a2 = s * .085, s * .09, s * .09; lw = limb(f"leg{i}", f"shin{i}", f"foot{i}", .455, .085, .055)
    tube([(0, .86, a0), (0, .80, a0), (.004, .70, a0), (.008, .57, a1), (.012, .48, a1), (.010, .44, a1), (.0, .36, a1), (.0, .30, a1)], [.07, .102, .100, .082, .070, .068, .072, .066], "linen"); put(lambda x, y, z, f=lw, i=i: {"hips": .5, f"leg{i}": .5} if y > .84 else f(x, y, z))
    B.lathe((.062, .462, a1), (1, 0, 0), [(-.02, .058), (.012, .056), (.028, .03), (.032, .0)], "brass", 12); put(lambda x, y, z, i=i: {f"leg{i}": .5, f"shin{i}": .5})
    tube([(.0, .365, a1), (.0, .34, a1), (-.004, .24, a1), (-.004, .15, a1), (.004, .075, a1)], [.094, .096, .080, .066, .070], "leather"); B.tube([(math.cos(t) * .096, .358 - .012 * math.cos(t), a1 + math.sin(t) * .096) for t in [k * T2 / 16 for k in range(17)]], .016, "brass", 6); put(lw)
    B.sheet([[(lerp(-.085, .215, q / 7), .012 + (.125 - .062 * (q / 7) ** 1.6) * max(0, math.sin(math.pi * j / 10)) ** .55, a1 + (-1 + 2 * j / 10) * (.076 - .026 * (q / 7) ** 3)) for j in range(11)] for q in range(8)], .02, "leather", 0); B.box((.06, .016, a1), (.30, .032, .155), "void", bevel=.01); put(lambda x, y, z, i=i: {f"foot{i}": 1})
# ---- head: hood with a long tip that flies, a dark face
K = .64; hx, hy = .02, 1.49
pts = [(.205, .00, 0), (.235, .005, 0), (.17, .012, 0), (.06, .022, 0), (-.06, .045, 0), (-.17, .085, 0), (-.27, .115, 0), (-.38, .125, 0), (-.50, .105, 0), (-.64, .06, 0), (-.78, .00, 0), (-.90, -.05, 0)]; rad = [.235, .272, .318, .345, .340, .290, .215, .145, .100, .068, .038, .010]
B.sheet([[(hx + K * (x - .035 * math.cos(t) * (1 if k < 3 else .3)), hy + K * (y + math.cos(t) * r), K * math.sin(t) * r * (.96 if k < 6 else .85)) for t in [q * T2 / 30 for q in range(30)]] for k, ((x, y, z), r) in enumerate(zip(pts, rad))], .016, "cloth", 0, closed=True)
put(lambda x, y, z: {"head": 1} if x > -.10 else mix("hood1", "head", (x + .19) / .09) if x > -.19 else mix("hood2", "hood1", (x + .36) / .12))
B.tube([(hx + K * (.232 - .035 * math.cos(t)), hy + K * (.005 + math.cos(t) * .272), K * math.sin(t) * .262) for t in [k * T2 / 32 for k in range(33)]], .013, "trim", 8); B.lathe((hx, hy, 0), (1, 0, 0), [(q[0] * K, q[1] * K) for q in [(.02, .29), (.10, .275), (.150, .20), (.172, .10), (.178, .0)]], "void", 24); B.lathe((hx - .02, hy - .14, 0), (0, -1, 0), [(-.03, .10), (.02, .085), (.06, .075)], "cloth2", 16); put(lambda x, y, z: {"head": 1})
# ---- the reel on his back
def reel(P, c, k=1.0): P.lathe((c[0], c[1], c[2] - .135 * k), (0, 0, 1), [(q * k, r * k) for q, r in [(0, .160), (.035, .166), (.042, .09), (.228, .09), (.235, .166), (.27, .160)]], "brass", 22); P.lathe((c[0], c[1], c[2] - .092 * k), (0, 0, 1), [(q * k, r * k) for q, r in [(0, .132), (.025, .147), (.16, .147), (.184, .132)]], "glow", 20); [P.lathe((c[0], c[1], c[2] + s * .135 * k), (0, 0, s), [(0, .045 * k), (.045 * k, .04 * k), (.055 * k, .018 * k)], "brass", 10) for s in (-1, 1)]
reel(B, (-.235, 1.13, 0)); put(lambda x, y, z: {"reel": 1})
o = B.make(); shade([o], (), 26, .30, sharp=34)
# ---- the reel alone, and what else flies by itself
R = Part("spool"); reel(R, (0, 0, 0)); r = R.make(); shade([r], (), 20, .3, sharp=30)
N = Part("needle")      # as long as his arm and a half, the thread through its eye; lies along x, his fist at 0
N.tube([(-.22, 0, 0), (-.12, 0, 0), (.24, 0, 0), (.58, 0, 0), (.84, 0, 0)], [.024, .027, .025, .017, .002], "steel", 8); N.tube([(-.28 + math.cos(t) * .066, math.sin(t) * .032, 0) for t in [k * T2 / 14 for k in range(15)]], .015, "steel", 6); N.tube([(-.07, 0, 0), (.06, 0, 0)], .034, "leather", 8); n_ = N.make(); shade([n_], (), 12, .3, sharp=30)
arm = bpy.data.armatures.new("bones"); ao = bpy.data.objects.new("rig", arm); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for n, (p, up) in BONES.items(): b = arm.edit_bones.new(n); b.head = G(*p); b.tail = G(p[0], p[1] + .08, p[2]); b.roll = 0; b.parent = arm.edit_bones[up] if up else None
bpy.ops.object.mode_set(mode='OBJECT')
for n in BONES: o.vertex_groups.new(name=n)
assert len(W) == len(o.data.vertices), (len(W), len(o.data.vertices))
for i, q in enumerate(W):
    for k, a in q.items(): o.vertex_groups[k].add([i], a, 'REPLACE')
m = o.modifiers.new("rig", 'ARMATURE'); m.object = ao; o.parent = ao
print("hero", tris(o), "spool", tris(r)); bpy.ops.object.select_all(action='DESELECT')
for q in (o, ao, r, n_): q.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_skins=True, export_animations=False, export_normals=True, export_texcoords=False, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_def_bones=False)
