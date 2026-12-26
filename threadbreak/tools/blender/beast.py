"""THE STAMPEDE, sculpted: a bull of steel on wheels. blender -b --factory-startup --python-exit-code 1 -P tools/blender/beast.py -- OUT.glb
Shape language: one great wedge, all the mass over the front wheels, the head low, everything points at whoever stands in front."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
OUT = sys.argv[sys.argv.index('--') + 1]; reset(); R = random.Random(5)

# the trunk: (x, middle height, half height, half width)
TR = [(-2.85, 2.05, .25, .35), (-2.6, 2.10, .70, .80), (-2.1, 2.14, 1.0, 1.10), (-1.4, 2.08, 1.06, 1.14), (-0.7, 2.06, 1.08, 1.10), (0.0, 2.22, 1.24, 1.16), (0.6, 2.46, 1.52, 1.32), (1.15, 2.52, 1.62, 1.38), (1.7, 2.38, 1.38, 1.22), (2.15, 2.22, 1.02, .98), (2.6, 2.05, .70, .72)]
def trunk(x, a, off=0.0, n=2.5):
    i = 0
    while i < len(TR) - 2 and x > TR[i + 1][0]: i += 1
    p0, p1, p2, p3 = TR[max(i - 1, 0)], TR[i], TR[i + 1], TR[min(i + 2, len(TR) - 1)]; u = max(0, min(1, (x - p1[0]) / (p2[0] - p1[0])))
    c = [0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u ** 3) for k in (1, 2, 3)]
    r = math.radians(a); s, q = math.sin(r), math.cos(r); return (x, c[0] + (c[1] + off) * math.copysign(abs(q) ** (2 / n), q), (c[2] + off) * math.copysign(abs(s) ** (2 / n), s))
def patch(x0, x1, a0, a1, off, flare=0.0, nx=7, na=22, wave=0.0, point=0.0):
    """a piece of the trunk's skin, lifted off it; flare = how much more the front edge stands off; point = the front edge runs out to a tip on the spine"""
    g = []
    for i in range(nx):
        u = i / (nx - 1); row = []
        for j in range(na): v = j / (na - 1); a = lerp(a0, a1, v); m = 1 - abs(2 * v - 1); x = lerp(x0, x1 + point * m * m, u); row.append(trunk(x, a, off + flare * u * u + wave * math.sin(u * math.pi) + 0.05 * max(0, 1 - abs(a) / 9)))
        g.append(row)
    return g
def norm(x, a): p, q = trunk(x, a, 0), trunk(x, a, .2); d = [q[i] - p[i] for i in range(3)]; l = math.sqrt(sum(c * c for c in d)); return [c / l for c in d]
def studs(P, x0, x1, a0, a1, off, mat_, step=0.32, r=0.05):
    for a in (a0, a1):
        x = x0
        while x <= x1: P.rivet(trunk(x, a, off), norm(x, a), mat_, r); x += step
def bez(A, B, C, D, u): v = 1 - u; return tuple(A[i] * v ** 3 + 3 * B[i] * v * v * u + 3 * C[i] * v * u * u + D[i] * u ** 3 for i in range(3))

# ================================================================== body
B = Part("body")
B.sheet([[trunk(lerp(-2.84, 2.6, i / 34), j * 360 / 40, -0.16) for j in range(40)] for i in range(35)], 0.05, "dark", 0, closed=True)      # what is under all plates
for i, (x0, x1) in enumerate([(-2.78, -2.18), (-2.32, -1.62), (-1.78, -1.02)]):      # the rump: three bands like an armadillo's
    B.sheet(patch(x0, x1, -124, 124, 0.02 + 0.015 * i, 0.09, point=0.14), 0.07, "hull", 0.022); studs(B, x0 + .16, x1 - .06, -112, 112, 0.05 + .02 * i, "dark", .3)
    for a in (-82, -48, 48, 82): B.rivet(trunk(x0 + .22, a, .05 + .02 * i), norm(x0 + .22, a), "dark", .05)
for a in range(-150, 151, 12):      # sinews along the open waist, under the ribs
    if abs(a) > 100: B.tube([trunk(lerp(-1.1, .8, i / 8), a, -0.10 + 0.03 * math.sin(i)) for i in range(9)], 0.05, "dark", 6)
B.sheet([[trunk(lerp(-1.05, 0.62, i / 10), lerp(-118, 118, j / 26), -0.10) for j in range(27)] for i in range(11)], 0.03, "vein", 0)      # the fire inside
for i in range(6):      # ribs, thick at the back, and between them the fire
    x = -0.98 + i * 0.30; g = []
    for k in range(4): v = k / 3; g.append([trunk(x + (v - .5) * .105 + 0.10 * math.cos(math.radians(a)), a, -0.02 + 0.07 * math.sin(v * math.pi)) for a in [lerp(-128, 128, j / 26) for j in range(27)]])
    B.sheet(g, 0.13, "hull", 0.02)
B.sheet(patch(-1.12, 0.85, -16, 16, 0.10, 0, 8, 7), 0.12, "hull", 0.03)      # the spine
# shoulders without armour: cords of steel, pistons, the skin torn open
for i in range(9):
    a = -96 + i * 24; B.tube([trunk(lerp(.42, 2.3, u / 9), a + 7 * math.sin(u * .7 + i), 0.0 + 0.07 * math.sin(u / 9 * math.pi)) for u in range(10)], lambda u: 0.13 + 0.10 * math.sin(u * math.pi), "hull" if i % 2 else "dark", 9)
B.sheet([[trunk(lerp(.6, 2.2, i / 8), lerp(-88, 88, j / 20), -0.10) for j in range(21)] for i in range(9)], 0.03, "vein", 0)
for s in (-1, 1):
    # hip and shoulder joints, forks down to the hubs: these are his legs
    B.lathe((1.18, 2.12, s * 1.16), (0, 0, s), [(0, .74), (.14, .78), (.24, .70), (.26, .46), (.36, .42), (.38, .20), (.46, .16)], "hull", 30); B.lathe((1.18, 2.12, s * 1.40), (0, 0, s), [(0, .52), (.05, .54), (.09, .50)], "brass", 30)
    B.sheet([[(lerp(1.62, 1.55, u) if q == 0 else lerp(.72, .98, u) if q == 2 else lerp(1.18, 1.27, u), lerp(2.25, 0.86, u), s * (1.48 + [0, .13, 0][q] + .28 * u)) for q in range(3)][::(1 if s > 0 else -1)] for u in [k / 6 for k in range(7)]], 0.16, "hull", 0.03)
    B.lathe((-1.78, 1.82, s * 1.06), (0, 0, s), [(0, .72), (.12, .74), (.22, .62), (.24, .36), (.34, .32)], "hull", 28); B.lathe((-1.78, 1.82, s * 1.27), (0, 0, s), [(0, .44), (.05, .46), (.08, .42)], "brass", 28)
    B.sheet([[(lerp([-1.36, -1.72, -2.14][q], [-1.55, -1.75, -1.95][q], u), lerp(1.95, 0.76, u), s * (1.32 + [0, .11, 0][q] + .26 * u)) for q in range(3)][::(1 if s > 0 else -1)] for u in [k / 5 for k in range(6)]], 0.14, "hull", 0.03)
    # belly: tank, pipes, hoses that sag
    B.tube([(-1.1, .95, s * .62), (0.35, .92, s * .66)], .27, "dark", 16); [B.tube([(x - .035, .94, s * .64), (x + .035, .94, s * .64)], .315, "brass", 18) for x in (-.85, -.35, .12)]
    for k in range(3): B.tube([bez((-1.25, 1.55 - k * .12, s * 1.08), (-.8, .95 - k * .1, s * 1.35), (.1, .95 - k * .12, s * 1.35), (.62, 1.7 - k * .16, s * 1.16), i / 12) for i in range(13)], .05 - .008 * k, ["dark", "brass", "dark"][k], 7)
    # pistons from the shoulder to the neck
    for k, (y0, y1) in enumerate([(3.28, 2.92), (2.72, 2.42)]): P0, P1 = (1.15, y0, s * 1.02), (2.28, y1, s * .86); M = tuple(lerp(P0[i], P1[i], .55) for i in range(3)); B.tube([P0, M], .115, "dark", 12); B.tube([M, P1], .06, "brass", 10); B.tube([tuple(lerp(P0[i], P1[i], .52) for i in range(3)), tuple(lerp(P0[i], P1[i], .58) for i in range(3))], .14, "brass", 14)
    # chimneys, laid back like ears of smoke
    for x, h, r in [(-.02, 1.18, .19), (-.56, .92, .16)]:
        b = trunk(x, s * 33, -.05); d = (-.36, 1.0, s * .20); at = lambda u: tuple(b[i] + d[i] * h * u for i in range(3)); B.tube([at(0), at(.5), at(.8), at(.94), at(1.0)], [r, r * .92, r * .95, r * 1.32, r * 1.38], "dark", 16, False); B.tube([at(.99), at(1.0), at(.80)], [r * 1.38, r * 1.12, r * .85], "brass", 16, False); B.tube([at(.12), at(.22)], r * 1.22, "brass", 16); B.tube([at(.60), at(.68)], r * 1.14, "brass", 16); B.tube([at(.84), at(.86)], r * .84, "ember", 14)
# the mane: blades along the ridge, the tallest over the shoulders
for i in range(9):
    x = 2.18 - i * .235; h = .30 + .42 * math.sin((i + 1) / 10 * math.pi); p = trunk(x, 0, -.02)
    for z, k in ((0, 1.0), (.23, .66), (-.23, .66)): q = trunk(x - .05 * (z != 0), math.copysign(14, z) if z else 0, -.03); B.tube([(q[0] + .10, q[1], q[2]), (q[0] - .10 * k, q[1] + h * .55 * k, q[2] * 1.10), (q[0] - .52 * k, q[1] + h * k * 1.12, q[2] * 1.25)], [.135 * k, .10 * k, .006], "hull", 6, True, .42)
B.lathe((-1.3, 2.98, 0), (0, 1, 0), [(0, .78), (.16, .80), (.24, .72), (.30, .66)], "hull", 30); B.lathe((-1.3, 3.20, 0), (0, 1, 0), [(0, .70), (.09, .73), (.15, .66)], "brass", 30)      # the seat of the heart
for i in range(5):      # claws that hold it
    a = i * math.tau / 5 + .3; c, d = math.cos(a), math.sin(a); B.tube([(-1.3 + c * .66, 3.22, d * .66), (-1.3 + c * .76, 3.58, d * .76), (-1.3 + c * .60, 3.98, d * .60), (-1.3 + c * .30, 4.16, d * .30)], [.10, .085, .06, .012], "brass", 8)
for i in range(7): a = (i - 3) * 14; B.spike((2.30, .98 + .04 * abs(i - 3), .30 * (i - 3)), (3.12 - .10 * abs(i - 3), .42, .36 * (i - 3)), .15, "bone", 9)      # tusks under the chest
B.sheet([[(lerp(1.7, 2.62, u), lerp(.62, 1.16, u) + .10 * math.sin(v * math.pi), lerp(-1.12, 1.12, v)) for v in [j / 10 for j in range(11)]][::-1] for u in [i / 4 for i in range(5)]], .14, "dark", .03); B.tube([(2.62, 1.14 + .10 * math.sin(j / 10 * math.pi), lerp(-1.14, 1.14, j / 10)) for j in range(11)], .09, "brass", 10)

# ================================================================== armour: lacquer with a brass edge
A0 = Part("arm0_hump")
for i, (x0, x1, c) in enumerate([(.28, 1.02, 100), (.86, 1.58, 96), (1.42, 2.10, 84)]):
    A0.sheet(patch(x0, x1, -c, c, .15 + .05 * i, .10, 7, 30, .03, .20), .08, "plate", .026, "brass"); studs(A0, x0 + .2, x1 - .05, -c + 9, c - 9, .19 + .06 * i, "brass", .24, .045)
    for a in range(-72, 73, 24): A0.rivet(trunk(x0 + .24, a, .19 + .05 * i), norm(x0 + .24, a), "brass", .045)
SH = []
for s, nm in ((1, "arm0_near"), (-1, "arm0_far")):
    P = Part(nm); SH.append(P); C = (1.18, 2.30)
    for k, (r0, r1, z, h) in enumerate([(.0, .62, 1.72, .22), (.50, .98, 1.58, .14), (.86, 1.30, 1.46, .06)]):      # three shells like a samurai's shoulder, open at the bottom
        a0, a1 = (0, 360) if k == 0 else (-52, 232); m = 30 if k else 28; g = []
        for i in range(6):
            u = i / 5; r = lerp(r0 + .02, r1, u); g.append([(C[0] + math.cos(math.radians(a)) * r, C[1] + math.sin(math.radians(a)) * r, s * (z + .10 + h * math.cos(u * 1.5) - .05 * u)) for a in [lerp(a0, a1, j / (m - 1)) for j in range(m)]][::(1 if s > 0 else -1)])
        P.sheet(g, .07, "plate", .022, "brass")
        if k:
            for a in range(int(a0) + 14, int(a1), 24): P.rivet((C[0] + math.cos(math.radians(a)) * (r1 - .1), C[1] + math.sin(math.radians(a)) * (r1 - .1), s * (z + .10 + h * math.cos(1.4) - .02)), (0, 0, s), "brass", .045)
    P.lathe((C[0], C[1], s * 1.98), (0, 0, s), [(0, .26), (.06, .28), (.10, .20), (.12, .12), (.34, .02)], "brass", 20)
A1 = []
for s, nm in ((1, "arm1_near"), (-1, "arm1_far")):
    P = Part(nm); A1.append(P)
    for k, (a0, a1) in enumerate([(22, 58), (54, 90), (86, 118)]):
        P.sheet([r[::(1 if s > 0 else -1)] for r in patch(-1.04 + .06 * k, .50, s * a0, s * a1, .16 - .035 * k, .02, 6, 9, .05)] if s > 0 else [list(r) for r in patch(-1.04 + .06 * k, .50, s * a1, s * a0, .16 - .035 * k, .02, 6, 9, .05)], .08, "plate", .024, "brass")
        for x in (-.86, -.5, -.14, .22): P.rivet(trunk(x, s * (a0 + 7), .21 - .03 * k), norm(x, s * (a0 + 7)), "brass", .045)
    for i in range(4): x = -.80 + i * .33; p = trunk(x, s * 74, .20); P.box((p[0], p[1], p[2]), (.20, .30, .09), "ember", (0, 0, -14), .02)
A2 = Part("arm1_top"); A2.sheet(patch(-1.00, .42, -20, 20, .24, 0, 6, 9, .03), .08, "plate", .026, "brass")

# ================================================================== the head: a mask of pale steel, its own thing so that it can nod. Turns round (2.05, 2.35)
H = Part("head"); HA, HB = (1.98, 2.62), (3.36, 1.22); L = math.hypot(HB[0] - HA[0], HB[1] - HA[1]); ex, ey = (HB[0] - HA[0]) / L, (HB[1] - HA[1]) / L; nx, ny = -ey, ex      # n = up and forward, away from the brow
ST = [(-.12, .50, .50), (.10, .80, .66), (.27, .90, .70), (.42, .76, .60), (.60, .54, .47), (.78, .47, .41), (.92, .50, .42), (1.02, .42, .34), (1.07, .22, .18)]
def head(s, a, off=0.0, n=2.4):
    i = 0
    while i < len(ST) - 2 and s > ST[i + 1][0]: i += 1
    p, q = ST[i], ST[i + 1]; u = max(0, min(1, (s - p[0]) / (q[0] - p[0]))); u = u * u * (3 - 2 * u) * .5 + u * .5; w, h = lerp(p[1], q[1], u) + off, lerp(p[2], q[2], u) + off; r = math.radians(a); c, d = math.cos(r), math.sin(r); up = h * math.copysign(abs(c) ** (2 / n), c); z = w * math.copysign(abs(d) ** (2 / n), d); return (HA[0] + ex * s * L + nx * up, HA[1] + ey * s * L + ny * up, z)
H.sheet([[head(lerp(-.12, 1.06, i / 16), j * 360 / 30, -.10) for j in range(30)] for i in range(17)], .04, "dark", 0, closed=True)
def mask(s0, s1, a0, a1, off, ns=8, na=17, cut=None): return [[head(lerp(s0, s1, i / (ns - 1)), lerp(a0, a1, j / (na - 1)), off(i / (ns - 1), j / (na - 1)) if callable(off) else off) for j in range(na)] for i in range(ns)]
H.sheet(mask(.02, .40, -74, 74, lambda u, v: .03 + .05 * u), .10, "bone", .03); H.sheet(mask(.36, 1.03, -40, 40, lambda u, v: .02 + .05 * math.sin(u * 3.1) + .05 * max(0, 1 - abs(2 * v - 1) * 4)), .10, "bone", .03, None)      # brow and the long bone of the nose
for s in (-1, 1):
    H.sheet(mask(.47, .92, *((62, 118) if s > 0 else (-118, -62)), .03, 6, 8), .08, "bone", .025); H.sheet(mask(.06, .44, *((84, 128) if s > 0 else (-128, -84)), .05, 6, 8), .08, "hull", .025)      # cheeks
    H.sheet([[head(lerp(.18, .60, i / 7), s * lerp(*((34, 60) if s > 0 else (60, 34)), j / 4) + s * 10 * (.5 - i / 7), .10 + .15 * math.sin((j + .5) / 5 * math.pi) + .06 * (1 - i / 7)) for j in range(5)] for i in range(8)], .12, "bone", .03)      # the brow over the eye, drawn down to the nose: anger
    H.sheet(mask(.27, .47, *((58, 84) if s > 0 else (-84, -58)), .0, 5, 5), .04, "eye", 0)
    c = head(.90, s * 34, .02); H.lathe(c, (nx + ex * .8, ny + ey * .8, s * .55), [(-.04, .15), (.05, .165), (.08, .13), (.03, .10)], "dark", 14); H.lathe(c, (nx + ex * .8, ny + ey * .8, s * .55), [(.0, .10), (.045, .095)], "nostril", 12)
    for i in range(4): p = head(.56 + i * .13, s * 124, .02); H.spike(p, (p[0] + .10 * ex - .24 * nx, p[1] + .10 * ey - .24 * ny, p[2] * .94), .065, "bone", 7)      # teeth
    for i in range(3): p = head(.12 + i * .1, s * 66, .10); H.rivet(p, (nx, ny, s * 1.2), "brass", .045)
    # horns: out of the brow, forward and up, rings of growth, dark at the point
    A, Bz, C, D = (2.10, 2.92, .62 * s), (2.30, 3.05, 1.95 * s), (3.95, 2.35, 2.05 * s), (4.72, 4.10, 1.18 * s); rad = lambda u: (.37 * (1 - u) ** .72 + .012) * (1 + .055 * abs(math.sin(u * 46)) * (1 - u) ** .6)
    n = 64; k = 46; pts = [bez(A, Bz, C, D, i / n) for i in range(n + 1)]; rr = [rad(i / n) for i in range(n + 1)]; H.tube(pts[:k + 1], rr[:k + 1], "horn", 16); H.tube(pts[k:], rr[k:], "tip", 14)
    for u0 in (.075, .20): i = int(u0 * n); H.tube([pts[i], pts[i + 1], pts[i + 3], pts[i + 4]], [rr[i] * 1.16, rr[i] * 1.27, rr[i + 3] * 1.27, rr[i + 4] * 1.16], "brass", 18)
H.sheet(mask(.10, .56, -7, 7, lambda u, v: .10 + .07 * math.sin(u * 3)), .08, "brass", .025); H.lathe(head(.22, 0, .12), (nx, ny, 0), [(0, .19), (.07, .20), (.11, .15)], "brass", 20); H.lathe(head(.22, 0, .22), (nx, ny, 0), [(0, .12), (.05, .10)], "nostril", 14)      # a crest with an ember in it
c = head(1.02, 180, -.06); ring = [(c[0] + ex * .05 + math.cos(t) * .0, c[1] - .16 + math.cos(t) * .24, math.sin(t) * .24) for t in [i * math.tau / 24 for i in range(25)]]; H.tube(ring, .05, "brass", 8)
J = Part("jaw")      # hangs from (2.3, 1.75)
JS = [(0, .50, .16), (.35, .46, .17), (.75, .36, .15), (1.0, .26, .10)]
def jaw(u, a):
    i = 0
    while i < 2 and u > JS[i + 1][0]: i += 1
    p, q = JS[i], JS[i + 1]; k = (u - p[0]) / (q[0] - p[0]); w, h = lerp(p[1], q[1], k), lerp(p[2], q[2], k); r = math.radians(a); return (lerp(2.02, 3.06, u), lerp(1.62, .92, u) + math.cos(r) * h, math.sin(r) * w)
J.sheet([[jaw(i / 8, j * 18) for j in range(20)] for i in range(9)], .05, "hull", 0, closed=True)
for s in (-1, 1):
    for i in range(4): p = jaw(.45 + i * .17, s * 62); J.spike(p, (p[0] + .10, p[1] + .30 - .03 * i, p[2]), .06, "bone", 7)
J.tube([jaw(1.0, j * 18) for j in range(21)], .05, "brass", 7)

# ================================================================== wheels, made once each and used on both sides (outside = +z)
def wheel(name, r, w, spokes, teeth):
    P = Part(name); P.lathe((0, 0, -w / 2), (0, 0, 1), [(0, r * .60), (0, r * .90), (.05, r * .95), (w - .05, r * .95), (w, r * .90), (w, r * .72), (w - .10, r * .69), (w * .30, r * .64), (w * .26, r * .30)], "dark", 44); P.ringlathe((0, 0, w / 2 - .06), [(0, r * .66), (.10, r * .655), (.12, r * .68), (.12, r * .76), (.05, r * .78)], "hull", 40)
    P.lathe((0, 0, -w / 2 + .05), (0, 0, 1), [(0, r * .68), (.06, r * .68)], "dark", 32); P.ringlathe((0, 0, w / 2 + .02), [(0, r * .80), (.045, r * .795), (.045, r * .765), (0, r * .76)], "tip", 40)      # a brake ring that glows when he has worked hard
    for i in range(spokes):
        a = i * math.tau / spokes; q = [(math.cos(a + .34 * math.sin(u * 1.57)) * lerp(.16, .66, u) * r, math.sin(a + .34 * math.sin(u * 1.57)) * lerp(.16, .66, u) * r, w / 2 - .03 + .05 * math.sin(u * 3.1)) for u in [k / 5 for k in range(6)]]; P.tube(q, lambda u: lerp(.13, .085, u) * r / .95, "brass", 8)
    P.lathe((0, 0, -w / 2 - .02), (0, 0, 1), [(0, r * .16), (w + .06, r * .26), (w + .12, r * .27), (w + .16, r * .20), (w + .20, r * .20), (w + .24, r * .13), (w + .40, .01)], "hull", 24); P.lathe((0, 0, w / 2 + .09), (0, 0, 1), [(0, r * .285), (.05, r * .29), (.07, r * .25)], "brass", 24)
    for i in range(6): a = i * math.tau / 6; P.rivet((math.cos(a) * r * .235, math.sin(a) * r * .235, w / 2 + .10), (0, 0, 1), "dark", .04)
    for i in range(teeth): a = i * math.tau / teeth; c, s = math.cos(a), math.sin(a); P.box((c * r * .985, s * r * .985, 0), (r * .13, r * .165, w * .96), "dark", (0, 0, math.degrees(a)), .025)
    return P
W0, W1 = wheel("wheel_back", .92, .52, 7, 18), wheel("wheel_front", 1.06, .60, 8, 20)
T = Part("link")      # one joint of the tail, length 0.42 along -x
T.box((-.10, 0, 0), (.30, .30, .30), "hull", (0, 0, 0), .06, .8); T.tube([(-.20, 0, 0), (-.46, 0, 0)], .075, "dark", 8); T.box((-.1, .20, 0), (.12, .16, .10), "brass", (0, 0, 20), .02, .4)
F = Part("flail"); F.lathe((-.30, 0, 0), (-1, 0, 0), [(-.30, .10), (-.18, .24), (.0, .33), (.18, .26), (.34, .10)], "hull", 16); F.lathe((-.30, 0, 0), (-1, 0, 0), [(-.04, .345), (.04, .345)], "tip", 18)
for i in range(6): a = i * math.tau / 6; F.spike((-.30, math.cos(a) * .28, math.sin(a) * .28), (-.40, math.cos(a) * .62, math.sin(a) * .62), .09, "bone", 7)
F.spike((-.55, 0, 0), (-1.02, 0, 0), .11, "bone", 8)

parts = [B, A0] + SH + A1 + [A2, H, J]; objs = [p.make() for p in parts]; still = [W0.make(), W1.make(), T.make(), F.make()]
for o in still: shade([o], (), 20, .8)
base = [o for o in objs if o.name in ("body", "head", "jaw")]; shade(base, (), 26, 1.5, 0.0); shade([o for o in objs if o not in base], base, 20, .9)      # what is under the armour is shaded as if it were open: it will be
for o in objs + still: print(o.name, tris(o))
print("all", sum(tris(o) for o in objs + still)); save(OUT, objs + still)
