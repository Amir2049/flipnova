"""He, sewn anew: hood with a peak, a cape with a cut hem over a cloak that falls in folds, the spool on his back, boots, gloves. Small on the screen: big shapes, clear edges.
blender -b ... -P weaver.py -- OUT.glb      (parts sit where view/weaver.gd hangs them; x = forward)"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
OUT = sys.argv[sys.argv.index('--') + 1]; reset(); T2 = math.tau
B = Part("cloak")      # round the trunk, centre 0,0,0; skirt to y = -0.36
def skirt(u, t, out=0.0): r = lerp(.165, .37, u ** 1.15) + out + u * u * .035 * math.sin(t * 7 + 1.2) + u * .012 * math.sin(t * 13); y = lerp(.30, -.31, u) - (.035 * math.sin(t * 7 + .4) + .02) * u ** 3; return (math.cos(t) * r * 1.02 - .02 * u, y, math.sin(t) * r * .96)
B.sheet([[skirt(i / 9, j * T2 / 56) for j in range(56)] for i in range(10)], .028, "cloth", 0, closed=True)
B.sheet([[skirt(lerp(.965, 1.0, i / 2), j * T2 / 56, .010) for j in range(56)] for i in range(3)], .02, "trim", 0, closed=True)
def cape(u, t): pt = abs(((t / T2 * 6) % 1) * 2 - 1); r = lerp(.15, .335, u ** .8) + .014 * math.sin(t * 8) * u; return (math.cos(t) * r - .01, lerp(.40, .10 + .075 * pt, u) - .02 * u * u, math.sin(t) * r * 1.06)
B.sheet([[cape(i / 7, j * T2 / 64) for j in range(64)] for i in range(8)], .026, "cloth2", 0, closed=True)
B.sheet([[tuple(a * (1.03 if k != 1 else 1.0) for k, a in enumerate(cape(lerp(.94, 1.0, i / 2), j * T2 / 64))) for j in range(64)] for i in range(3)], .016, "trim", 0, closed=True)
B.tube([skirt(.60, t, .016) for t in [k * T2 / 56 for k in range(57)]], .027, "leather", 8); B.box((.318, -.095, 0), (.05, .10, .11), "brass", bevel=.012)
for a in (.9, -.9, 1.7, -1.7): B.box((math.cos(a) * .325, -.135, math.sin(a) * .315), (.075, .10, .075), "leather", (0, -math.degrees(a), 0), .015)      # pouches
P = Part("spool")      # lies across his back; turns round z
P.lathe((0, 0, -.16), (0, 0, 1), [(0, .185), (.045, .19), (.05, .10), (.27, .10), (.275, .19), (.32, .185)], "brass", 26); P.lathe((0, 0, -.105), (0, 0, 1), [(0, .155), (.03, .172), (.18, .172), (.21, .155)], "glow", 22)
for s in (-1, 1):
    for i in range(6): a = i * T2 / 6; P.lathe((math.cos(a) * .125, math.sin(a) * .125, s * .163), (0, 0, s), [(0, .026), (.008, .022)], "leather", 8)
    P.lathe((0, 0, s * .16), (0, 0, s), [(0, .05), (.05, .045), (.06, .02)], "brass", 10)
H = Part("hood")      # centre of the head at 0,0,0
pts = [(.205, .00, 0), (.235, .005, 0), (.17, .012, 0), (.06, .022, 0), (-.06, .045, 0), (-.17, .085, 0), (-.27, .125, 0), (-.37, .140, 0), (-.46, .115, 0), (-.53, .055, 0), (-.56, .00, 0)]; rad = [.235, .272, .318, .345, .340, .295, .215, .135, .080, .042, .010]
H.sheet([[(x - .035 * math.cos(t) * (1 if k < 3 else .3), y + math.cos(t) * r, math.sin(t) * r * (.96 if k < 6 else .85)) for t in [q * T2 / 36 for q in range(36)]] for k, ((x, y, z), r) in enumerate(zip(pts, rad))], .022, "cloth", 0, closed=True)
H.tube([(.232 - .035 * math.cos(t), .005 + math.cos(t) * .272, math.sin(t) * .262) for t in [k * T2 / 36 for k in range(37)]], .017, "trim", 8)
F = Part("face"); F.lathe((.0, 0, 0), (1, 0, 0), [(.02, .29), (.10, .275), (.150, .20), (.172, .10), (.178, .0)], "void", 26)
L = Part("boot"); L.tube([(0, .02, 0), (0, -.10, 0), (.005, -.20, 0)], [.078, .074, .082], "leather", 12); L.sheet([[(lerp(-.09, .185, i / 6), -.29 + (.115 - .055 * (i / 6) ** 2) * max(0, math.sin(math.pi * j / 10)) ** .6, (-1 + 2 * j / 10) * (.082 - .03 * (i / 6) ** 3)) for j in range(11)] for i in range(7)], .03, "leather", 0); L.box((.045, -.305, 0), (.30, .035, .18), "void", bevel=.012); L.tube([(math.cos(t) * .088, .0, math.sin(t) * .088) for t in [k * T2 / 14 for k in range(15)]], .020, "brass", 6)
A = Part("glove"); A.tube([(0, .10, 0), (0, -.02, 0), (0, -.075, 0)], [.105, .082, .062], "leather", 12); A.tube([(math.cos(t) * .102, .095, math.sin(t) * .102) for t in [k * T2 / 14 for k in range(15)]], .014, "brass", 6); A.lathe((0, -.13, 0), (0, 1, 0), [(-.085, .02), (-.06, .068), (0, .085), (.05, .072), (.07, .05)], "pale", 12); A.tube([(.05, -.09, 0), (.095, -.125, 0), (.10, -.165, 0)], [.03, .032, .018], "pale", 8)
D = Part("caster"); D.box((-.075, .02, 0), (.10, .19, .15), "brass", bevel=.02); D.lathe((-.13, .02, 0), (-1, 0, 0), [(0, .06), (.03, .055), (.035, .03)], "glow", 14); D.tube([(-.07, -.06, .0), (-.05, -.13, 0)], .022, "brass", 8)
objs = [p.make() for p in (B, P, H, F, L, A, D)]
for o in objs: shade([o], (), 24, .35, sharp=30) if o.name != "face" else shade([o], (), 4, .05)
for o in objs: print(o.name, tris(o))
save(OUT, objs)
