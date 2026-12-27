"""THE PUPPET KING: a string puppet as tall as a house. White lacquer face and hands, a red coat, a gold crown. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/king.py -- OUT.glb
Parts by name (view/king.gd): head, jaw, chest, upper, fore, palm, seg0, seg1, thumb. Axes of the game: x right, y up, z to the eye. All on their own origin (the joint)."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
OUT = sys.argv[sys.argv.index('--') + 1]; PLUS = 'plus' in sys.argv; reset()      # plus = the richer body of PAINT+ (models/king_plus.glb): the same parts, joints and sizes, more on them
def sup(a, e): c, s = math.cos(a), math.sin(a); return (math.copysign(abs(s) ** (2 / e), s), math.copysign(abs(c) ** (2 / e), c))      # (sideways, forward), e = 2 round, more = boxy
def bump(x, y, cx, cy, wx, wy): return math.exp(-((x - cx) / wx) ** 2 - ((y - cy) / wy) ** 2)
def keys(tab, u):
    i = 0
    while i < len(tab) - 2 and u > tab[i + 1][0]: i += 1
    p, q = tab[i], tab[i + 1]; k = smooth(p[0], q[0], u) if q[0] != p[0] else 0; return [lerp(p[j], q[j], k) for j in range(1, len(p))]
def curve(pts, n=4):      # a soft line through the points
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * P[i][c] + (P[i + 1][c] - P[i - 1][c]) * t + (2 * P[i - 1][c] - 5 * P[i][c] + 4 * P[i + 1][c] - P[i + 2][c]) * t * t + (3 * P[i][c] - P[i - 1][c] - 3 * P[i + 1][c] + P[i + 2][c]) * t ** 3) for c in range(3)))
    return out + [tuple(pts[-1])]
def thick(r): return lambda u: lerp(r[min(int(u * (len(r) - 1)), len(r) - 2)], r[min(int(u * (len(r) - 1)), len(r) - 2) + 1], u * (len(r) - 1) - min(int(u * (len(r) - 1)), len(r) - 2))
def keys2(tab, u): u *= len(tab) - 1; i = min(int(u), len(tab) - 2); return [lerp(tab[i][j], tab[i + 1][j], u - i) for j in range(len(tab[0]))]
def blob(P, at, r, material, seg=14):      # a squashed ball
    n = seg // 2; P.sheet([[(at[0] + r[0] * math.sin(t) * math.cos(j * math.tau / seg), at[1] + r[1] * math.cos(t), at[2] - r[2] * math.sin(t) * math.sin(j * math.tau / seg)) for j in range(seg)] for t in [0.08 + (math.pi - 0.16) * i / n for i in range(n + 1)]], .05, material, 0, closed=True)

# ================================================================== the head: 5.2 wide, 6 high. A carved mask with a jaw like a nutcracker's, under a crown one can stand on
H = Part("head"); SK = [(-1.25, 1.72, 1.55), (-0.6, 1.98, 1.72), (0.3, 2.06, 1.80), (1.1, 2.10, 1.84), (1.75, 2.06, 1.86)]
def face(a, y):
    rx, rz = keys(SK, y); sx, cz = sup(a, 2.7); x, z = sx * rx, cz * rz; f = max(0.0, cz)
    d = -0.62 * (bump(x, y, .88, .30, .56, .42) + bump(x, y, -.88, .30, .56, .42)) + .30 * (bump(x, y, 1.18, -.42, .55, .34) + bump(x, y, -1.18, -.42, .55, .34)) + .34 * bump(abs(x), y, .85, .95, 1.0, .20) - .16 * bump(x, y, 0, 1.0, .22, .4) - .18 * bump(abs(x), y, .62, -.55, .16, .45); return (x + d * f * sx * .5, y, z + d * f)
H.sheet([[face(j * math.tau / 72, -1.25 + 3.0 * i / 30) for j in range(72)] for i in range(31)], .12, "bone", .02, closed=True)
for s in (-1, 1):
    blob(H, (s * .88, .28, 1.22), (.42, .30, .16), "dark"); H.lathe((s * .86, .27, 1.34), (0, 0, 1), [(0, .15), (.06, .14), (.10, .05)], "eye", 16)      # small lights deep in the sockets
    H.tube(curve([(s * .22, .74, 2.02), (s * .7, 1.00, 2.12), (s * 1.25, 1.12, 1.96), (s * 1.75, .92, 1.52)]), thick([.10, .17, .15, .04]), "dark", 9)      # brows of black lacquer: he frowns
    H.tube(curve([(s * .10, -.86, 2.06), (s * .6, -.98, 2.16), (s * 1.2, -.84, 2.02), (s * 1.72, -.42, 1.66), (s * 1.80, -.02, 1.52), (s * 1.58, .06, 1.62)]), thick([.16, .22, .20, .14, .09, .04]), "dark", 10)      # the moustache
    H.lathe((s * 1.86, -.95, .1), (s, 0, 0), [(0, .55), (.22, .55), (.28, .48), (.28, .34), (.42, .30), (.46, .18)], "brass", 22)      # the hinge of the jaw
    for i in range(6): a = i * math.tau / 6; H.rivet((s * 2.15, -.95 + math.cos(a) * .41, .1 + math.sin(a) * .41), (s, 0, 0), "dark", .05)
    for k in range(3): H.tube([(s * (.95 + .32 * k), -.02 - .10 * k, 1.86 - .20 * k), (s * (1.0 + .30 * k), -.40 - .10 * k, 1.99 - .24 * k)], [.035, .015], "plate", 6)      # painted tears
H.tube([(0, .82, 1.90), (0, .30, 2.22), (0, -.22, 2.62), (0, -.50, 2.60), (0, -.62, 2.10)], [.15, .20, .29, .25, .16], "bone", 12, True, 1.0)      # the nose
H.box((0, -1.16, .35), (2.9, .16, 2.6), "dark", (0, 0, 0), .03); H.lathe((0, -1.22, .2), (0, 1, 0), [(0, 1.0), (.06, .95)], "vein", 20)      # the roof of the mouth, and the fire behind it
for i in range(9): u = -1 + 2 * i / 8; H.box((u * 1.22, -1.32, 1.62 - .42 * u * u), (.26, .34, .16), "bone", (0, u * 24, 0), .03, .92)
# the crown
def ring(r, y, m=60, wav=0.0, k=0): return [(math.sin(j * math.tau / m) * (r + wav * math.cos(j * k * math.tau / m)), y, math.cos(j * math.tau / m) * (r + wav * math.cos(j * k * math.tau / m)) * .93) for j in range(m)]
H.sheet([ring(2.20, 1.50), ring(2.32, 1.56), ring(2.32, 1.68), ring(2.24, 1.74), ring(2.26, 2.10), ring(2.38, 2.16), ring(2.40, 2.28), ring(2.32, 2.34)], .16, "brass", .015, closed=True)
for i in range(10):
    a = (i + .5) * math.tau / 10; c, s = math.sin(a), math.cos(a) * .93; big = i % 2 == 0; w = .30 if big else .20; h = 3.42 if big else 2.95; t = (math.cos(a), -math.sin(a)); at = lambda r, y, k: (c * r + t[0] * k, y, s * r + t[1] * k)
    H.sheet([[at(2.32, 2.28, -w), at(2.35, 2.28, 0), at(2.32, 2.28, w)], [at(2.42, 2.52, -w * 1.15), at(2.47, 2.52, 0), at(2.42, 2.52, w * 1.15)], [at(2.52, lerp(2.5, h, .55), -w * .55), at(2.56, lerp(2.5, h, .55), 0), at(2.52, lerp(2.5, h, .55), w * .55)], [at(2.60, h, -.03), at(2.62, h, 0), at(2.60, h, .03)]], .10, "brass", .012)
    if big: H.lathe(at(2.60, h + .05, 0), (0, 1, 0), [(-.10, .03), (-.05, .10), (.02, .12), (.09, .08), (.12, .01)], "brass", 10)
    g = (c * 2.27, 1.92, s * 2.27); H.lathe(g, (c, 0, s), [(0, .17), (.04, .17), (.05, .12)], "brass", 12); H.lathe(g, (c, 0, s), [(.03, .115), (.10, .08), (.13, .01)], "vein" if big else "plate", 10)
H.lathe((0, 1.9, 0), (0, 1, 0), [(0, 2.16), (.45, 2.18), (.80, 2.0), (.98, 1.6), (1.04, .9), (1.06, .45)], "plate", 40)
for i in range(6): a = i * math.tau / 6; H.tube([(math.sin(a) * r, y, math.cos(a) * r * .95) for r, y in [(2.16, 2.40), (2.02, 2.72), (1.62, 2.92), (.95, 2.98), (.4, 3.0)]], .055, "brass", 6)
H.lathe((0, 2.94, 0), (0, 1, 0), [(0, .44), (.08, .46), (.14, .36), (.16, .15)], "brass", 20); H.sheet([[(math.cos(b) * (.24 + .07 * math.cos(q)), 3.28 + math.sin(b) * (.24 + .07 * math.cos(q)), .07 * math.sin(q)) for q in [k * math.tau / 8 for k in range(8)]] for b in [i * math.tau / 16 for i in range(17)]], .02, "brass", 0, closed=True)      # the eye the rope goes through

# ================================================================== the jaw hangs on its hinges
J = Part("jaw"); JO = (0, -.95, .1)
def jaw(a, y): rx, rz = keys([(-2.55, .92, .95), (-2.1, 1.40, 1.38), (-1.45, 1.62, 1.56)], y); sx, cz = sup(a, 3.0); return (sx * rx, y - JO[1], cz * rz * (1 if cz > 0 else .5) + .02 - JO[2] + (.22 * bump(sx * rx, y, 0, -2.2, .7, .3) if cz > 0 else 0))
J.sheet([[jaw(j * math.tau / 48, -2.55 + 1.10 * i / 10) for j in range(48)] for i in range(11)], .14, "bone", .02, closed=True); J.sheet([[(x * k, -2.52 - JO[1] - .06 * (1 - k), z * k) for x, _, z in [jaw(j * math.tau / 48, -2.55) for j in range(48)]] for k in (.05, .6, 1.0)], .05, "bone", 0, closed=True)
for i in range(8): u = -1 + 2 * i / 7; J.box((u * 1.14, -1.36 - JO[1], 1.50 - .40 * u * u), (.27, .34, .16), "bone", (0, u * 24, 0), .03, .92)
for s in (-1, 1): J.tube([(s * 1.84, 0, 0), (s * 1.70, -.45, .1), (s * 1.50, -1.05, .3)], [.24, .20, .14], "brass", 8, True, .5)
for i in range(5): u = (i - 2) / 2; J.spike((u * .62, -2.42 - JO[1], 1.10 - .25 * u * u), (u * .34, -3.12 - JO[1] + .28 * abs(u), 1.42 - .2 * u * u), .22, "dark", 8, .7)      # a beard of black splinters

# ================================================================== the chest: from the collar (origin) down to the belt
C = Part("chest"); CK = [(-11.0, 3.7, 2.4), (-8.0, 3.5, 2.3), (-4.5, 4.7, 2.9), (-2.0, 5.6, 3.1), (-.7, 5.0, 2.6), (.2, 2.3, 1.7)]
def chest(a, y): rx, rz = keys(CK, y); sx, cz = sup(a, 2.6); x, z = sx * rx, cz * rz; return (x, y, z + (.5 * bump(x, y, 0, -3.2, 2.2, 2.4) if cz > 0 else 0))
C.sheet([[chest(j * math.tau / 56, -11 + 11.2 * i / 22) for j in range(56)] for i in range(23)], .2, "plate", .03, closed=True)
for s in (-1, 1):
    fr = lambda x, y, o=.08: (x, y, keys(CK, y)[1] * (max(0.0, 1 - abs(x / keys(CK, y)[0]) ** 2.6) ** (1 / 2.6)) + .5 * bump(x, y, 0, -3.2, 2.2, 2.4) + o)
    C.sheet([[fr(s * lerp(a, b, k / 8), y, .16) for k in range(9)] for y, a, b in [keys2([(-.5, .5, 1.6), (-1.6, .55, 3.1), (-3.4, .6, 2.7), (-6.0, .55, 1.9), (-8.2, .5, 1.3)], i / 14) for i in range(15)]][::s], .10, "dark", .02)      # the lapels
    C.tube([fr(s * b, y, .16) for y, a, b in [keys2([(-.5, .5, 1.6), (-1.6, .55, 3.1), (-3.4, .6, 2.7), (-6.0, .55, 1.9), (-8.2, .5, 1.3)], i / 14) for i in range(15)]], .10, "brass", 7)
    for i in range(5): p = fr(s * .95, -2.2 - i * 1.3, .10); C.lathe(p, (0, 0, 1), [(0, .30), (.10, .30), (.16, .18)], "brass", 14)
    for i in range(3): p = fr(0, -3.0 - i * 1.6, .12); q = fr(s * .95, -2.7 - i * 1.6, .2); C.tube([q, (s * .4, p[1] - .02, p[2] + .08), p], .07, "brass", 6)
    # shoulder pieces with a fringe
    c = (s * 5.7, -1.0, 0); C.sheet([[(c[0] + s * (r * math.cos(b) * 1.15 - .2), c[1] + h, c[2] + r * math.sin(b) * 1.05) for b in [j * math.tau / 32 * -s for j in range(32)]] for r, h in [(.2, 1.15), (1.1, 1.02), (1.75, .62), (2.0, .12), (2.05, -.05)]], .14, "brass", .02, closed=True)
    for i in range(22): b = i * math.tau / 22; p = (c[0] + s * (1.95 * math.cos(b) * 1.15 - .2), c[1], 1.95 * math.sin(b) * 1.05); C.tube([p, (p[0] + s * .10 * math.cos(b), p[1] - 1.05, p[2] * 1.05)], [.13, .09], "brass", 6)
    C.lathe((s * 5.6, -1.7, 0), (s, 0, 0), [(-.6, .9), (.5, 1.0), (1.2, .7), (1.35, .3)], "dark", 20)
C.sheet([[(sup(j * math.tau / 56, 2.6)[0] * (r + .02), y, sup(j * math.tau / 56, 2.6)[1] * (r * .67 + .06)) for j in range(56)] for r, y in [(3.62, -8.9), (3.78, -8.8), (3.78, -8.0), (3.62, -7.9)]], .12, "dark", .02, closed=True); C.box((0, -8.35, 2.72), (1.5, 1.2, .3), "brass", (0, 0, 0), .06); C.box((0, -8.35, 2.86), (.9, .62, .2), "dark", (0, 0, 0), .03)
m = 26 * 4      # the ruff: folded white, twice round his neck
for y0, r1, k in [(.25, 3.3, .20), (.62, 2.9, .18)]: C.sheet([[(math.sin(j * math.tau / m) * r, y0 + (r - 1.4) * .10 + k * (r - 1.2) / 2 * math.sin(j * math.tau / 4), math.cos(j * math.tau / m) * r * .9) for j in range(m)] for r in (1.3, 1.9, 2.5, r1)], .07, "bone", 0, closed=True)
C.lathe((0, 0, 0), (0, 1, 0), [(-.4, 1.35), (.3, 1.25), (1.4, 1.05), (2.2, 1.0)], "dark", 24)

# ================================================================== the arms, along +x, ten metres each
U = Part("upper"); U.lathe((0, 0, 0), (1, 0, 0), [(-.75, .2), (-.5, .75), (0, 1.0), (.5, .75), (.7, .5)], "dark", 20); U.lathe((0, 0, 0), (1, 0, 0), [(.5, .85), (1.0, 1.15), (3.5, 1.22), (6.5, 1.02), (8.9, .80), (9.3, .62)], "plate", 22)
for x, r in [(1.4, 1.22), (5.0, 1.17), (8.6, .87)]: U.lathe((x, 0, 0), (1, 0, 0), [(-.16, r - .06), (-.12, r + .05), (.12, r + .05), (.16, r - .06)], "brass", 22)
F = Part("fore"); F.lathe((0, 0, 0), (1, 0, 0), [(-.7, .2), (-.5, .62), (0, .85), (.5, .62), (.7, .4)], "dark", 20); F.lathe((0, 0, 0), (1, 0, 0), [(.45, .70), (.9, .95), (3.0, 1.0), (6.6, 1.10), (7.2, 1.15)], "plate", 22)
F.lathe((0, 0, 0), (1, 0, 0), [(6.6, 1.12), (6.7, 1.42), (8.5, 1.66), (8.7, 1.60), (8.6, 1.2)], "dark", 26); F.lathe((8.5, 0, 0), (1, 0, 0), [(-.14, 1.60), (-.08, 1.74), (.10, 1.74), (.16, 1.62)], "brass", 26); F.lathe((6.75, 0, 0), (1, 0, 0), [(-.12, 1.38), (-.06, 1.50), (.08, 1.50), (.12, 1.40)], "brass", 26)
q = 16 * 4; F.sheet([[(x, math.sin(j * math.tau / q) * (r + (.12 * w) * math.sin(j * math.tau / 4)), math.cos(j * math.tau / q) * (r + (.12 * w) * math.sin(j * math.tau / 4))) for j in range(q)] for x, r, w in [(8.4, 1.15, 0), (8.9, 1.35, .6), (9.5, 1.62, 1.2)]], .06, "bone", 0, closed=True); F.lathe((0, 0, 0), (1, 0, 0), [(8.3, .55), (9.6, .52), (10.0, .3)], "dark", 14)

# ================================================================== the hand: palm down, fingers along +x. Six metres from the wrist to the tips
def slab(P, prof, material, e=3.0, seg=28, bevel=0.0): P.sheet([[(x, y + sup(j * math.tau / seg, e)[1] * h, sup(j * math.tau / seg, e)[0] * w) for j in range(seg)] for x, y, h, w in prof], .06, material, bevel, closed=True)
A = Part("palm"); slab(A, [(-2.78, 0, .10, .25), (-2.72, 0, .42, .75), (-2.3, 0, .58, 1.05), (-1.2, .02, .66, 1.42), (-.2, .02, .66, 1.56), (.42, .0, .58, 1.55), (.56, .0, .42, 1.45), (.60, 0, .12, 1.2)], "bone")
for z in (-1.14, -.38, .38, 1.14): blob(A, (.42, .30, z), (.42, .36, .34), "brass", 12); A.tube([(-2.1, .62, z * .55), (-.9, .69, z * .85), (.2, .62, z)], .055, "brass", 6)      # knuckles, and the wires that pull them
A.lathe((-2.75, 0, 0), (1, 0, 0), [(-.35, .6), (-.3, .74), (.12, .78), (.18, .7)], "brass", 22); A.lathe((-.1, .60, 0), (0, 1, 0), [(0, .62), (.10, .62), (.15, .5), (.16, .2)], "brass", 24); A.sheet([[(-.1 + math.cos(b) * (.25 + .08 * math.cos(k)), .98 + math.sin(b) * (.25 + .08 * math.cos(k)), .08 * math.sin(k)) for k in [i * math.tau / 8 for i in range(8)]] for b in [i * math.tau / 16 for i in range(17)]], .02, "brass", 0, closed=True)
for s in (-1, 1): A.tube([(-2.2, .30 , s * 1.02), (-1.0, .28, s * 1.43), (.3, .22, s * 1.56)], .05, "plate", 6)
def seg(name, L, r0, r1, tip):
    P = Part(name); blob(P, (0, 0, 0), (.27 * r0 / .33, .29 * r0 / .33, .30 * r0 / .33), "brass", 10)
    pr = [(.10, 0, r0 * .55, r0 * .55), (.18, 0, r0 * .95, r0 * .95), (L * .5, .02, r0 * 1.02, r0 * 1.0), (L * .88, 0, r1, r1), (L * .96, 0, r1 * .75, r1 * .75)]
    if tip: pr = [(.10, 0, r0 * .55, r0 * .55), (.18, 0, r0 * .95, r0 * .95), (L * .45, .02, r0, r0), (L * .82, -.02, r1 * 1.0, r1), (L * .95, -.06, r1 * .62, r1 * .7), (L, -.08, .05, .08)]
    slab(P, pr, "bone", 2.5, 16); return P
S0, S1, TH = seg("seg0", 1.35, .34, .31, False), seg("seg1", 1.28, .32, .27, True), seg("thumb", 1.55, .37, .29, True)
S1.sheet([[(x, .24 + .02 * math.cos(z * 6), z) for z in (-.14, -.05, .05, .14)] for x in (.72, .92, 1.1)], .04, "plate", .01)      # a painted nail

# ================================================================== PAINT+: what a tailor, a gilder and a clockmaker would add. No size of the game changes
if PLUS:
    def scroll(P, pts, r=.05, m="brass", seg=5): P.tube(curve(pts, 4), lambda u: r * (.45 + .75 * math.sin(math.pi * min(1, u * .9 + .1))), m, seg)
    def curl(P, f, x, y, k, s=1, turns=1.35, m="brass", r=.05):      # a tendril that rolls up; f puts (x, y) onto the cloth
        n = 16; Q = []
        for i in range(n + 1): u = i / n; a = u * turns * math.tau; q = k * (1 - .82 * u); Q.append(f(x + s * (math.cos(a) * q - k), y + math.sin(a) * q))
        P.tube(Q, lambda u: r * (1.1 - .6 * u), m, 5); P.lathe(Q[-1], (0, 0, 1), [(0, r * 1.9), (r * 1.2, r * 1.5), (r * 1.8, r * .4)], m, 7)
    # the face: lids, rouge, a painted line of gold, a seam where the mask was joined
    for s in (-1, 1):
        blob(H, (s * .88, .50, 1.30), (.47, .15, .20), "bone", 14); blob(H, (s * .88, .06, 1.30), (.44, .10, .18), "bone", 14); H.tube(curve([(s * .40, .34, 1.50), (s * .66, .60, 1.57), (s * 1.08, .60, 1.52), (s * 1.38, .34, 1.32)]), .035, "dark", 5)
        H.lathe((s * 1.28, -.38, 1.80), (s * .45, 0, 1), [(-.05, .30), (.03, .29), (.05, .22), (.055, .04)], "plate", 18); scroll(H, [(s * .5, 1.32, 1.98), (s * .85, 1.45, 1.93), (s * 1.3, 1.36, 1.80), (s * 1.62, 1.12, 1.56), (s * 1.70, .82, 1.44)], .035)
        for i in range(5): u = i / 4; H.lathe((s * (.36 + 1.24 * u), 1.20 - .30 * u * u, 1.99 - .42 * u * u), (0, 0, 1), [(0, .055), (.05, .04), (.06, .01)], "brass", 7)
        H.tube([(s * 1.86, -.45, .1), (s * 1.98, .5, .05), (s * 2.00, 1.45, .02)], .07, "brass", 6); H.lathe((s * 2.02, .25, .05), (s, 0, 0), [(0, .30), (.05, .30), (.07, .20), (.04, .18), (.04, .02)], "brass", 16)
    H.tube(curve([(0, 1.62, 2.0), (0, 1.25, 1.98), (0, 1.0, 1.96)]), [.05] * 9, "brass", 5); H.lathe((0, 1.28, 1.95), (0, 0, 1), [(0, .20), (.06, .20), (.08, .13), (.13, .08), (.15, .02)], "vein", 8)
    for i in range(20): a = i * math.tau / 20; H.lathe((math.sin(a) * 2.38, 2.22, math.cos(a) * 2.38 * .93), (math.sin(a), 0, math.cos(a)), [(0, .085), (.05, .07), (.08, .02)], "bone", 7)      # pearls on the band
    J.lathe((0, -1.52, 1.22), (0, -.2, 1), [(0, .16), (.05, .15), (.08, .05)], "plate", 12); [J.tube([(s * 1.42, -.62, 1.02), (s * 1.18, -1.30, 1.10)], .04, "brass", 5) for s in (-1, 1)]
    # the coat: gold thread sewn in tendrils, epaulettes with a boss, medals, a sash, a clock where the heart is
    zf = lambda x, y, o=.12: fr(max(-4.4, min(4.4, x)), y, o)
    for s in (-1, 1):
        f = lambda x, y, s=s: zf(s * x, y, .20)
        for y, k in ((-2.3, .50), (-3.9, .46), (-5.6, .38), (-7.0, .28)): curl(C, f, 3.72 if y > -5 else 2.75, y, k, 1, 1.3); curl(C, f, 3.60 if y > -5 else 2.66, y - .62, k * .8, 1, -1.3)
        scroll(C, [f(3.9, -1.2), f(4.25, -2.4), f(3.95, -3.6), f(3.7, -4.8), f(3.05, -6.2), f(2.75, -7.6)], .055)
        for i in range(9): u = i / 8; p = f(lerp(4.05, 2.9, u), -1.7 - 5.6 * u); C.lathe(p, (0, 0, 1), [(0, .075), (.05, .05), (.06, .01)], "bone", 6)      # small pearls along it
        c = (s * 5.7, -1.0, 0); C.lathe((c[0], c[1] + .95, 0), (s * .25, 1, 0), [(0, .62), (.10, .62), (.16, .45), (.30, .40), (.42, .12)], "brass", 18); C.lathe((c[0], c[1] + 1.12, 0), (s * .25, 1, 0), [(0, .24), (.22, .16), (.28, .03)], "vein", 10)
        for i in range(10): b = i * math.tau / 10; q = (c[0] + s * (1.25 * math.cos(b) * 1.15 - .2), c[1] + 1.04, 1.25 * math.sin(b) * 1.05); C.lathe(q, (0, 1, 0), [(0, .14), (.10, .10), (.14, .02)], "brass", 8)
        C.lathe((s * 6.55, -1.75, 0), (s, 0, 0), [(0, .78), (.12, .82), (.2, .70), (.2, .35), (.34, .30), (.38, .05)], "brass", 20); [C.rivet((s * 6.74, -1.75 + math.cos(i * math.tau / 8) * .55, math.sin(i * math.tau / 8) * .55), (s, 0, 0), "dark", .06) for i in range(8)]      # the ball of the shoulder sits in a bolted cup
    p = zf(-1.95, -4.35, .28); C.lathe(p, (0, 0, 1), [(0, .74), (.14, .74), (.20, .60), (.10, .56), (.10, .02)], "brass", 26); C.lathe((p[0], p[1], p[2] + .11), (0, 0, 1), [(0, .52), (.02, .52)], "bone", 20); C.box((p[0] + .10, p[1] + .12, p[2] + .17), (.07, .40, .05), "dark", (0, 0, 35), 0); C.box((p[0] - .10, p[1] - .02, p[2] + .17), (.07, .30, .05), "dark", (0, 0, -100), 0)
    for i, (x, y) in enumerate(((1.75, -3.7), (2.35, -3.9), (2.95, -3.75))): p = zf(x, y, .26); C.box((p[0], p[1] + .32, p[2] - .02), (.34, .52, .07), ["dark", "bone", "vein"][i], (0, 0, 0), .02); C.lathe((p[0], p[1] - .16, p[2]), (0, 0, 1), [(0, .24), (.06, .24), (.10, .12)], "brass", [5, 8, 6][i])
    for i in range(9): u = i / 8; C.lathe((lerp(-3.5, 3.5, u), -8.45, (1 - abs(lerp(-1, 1, u)) ** 2.6) ** (1 / 2.6) * 2.52 + .16 if abs(lerp(-1, 1, u)) < 1 else .2), (0, 0, 1), [(0, .17), (.06, .15), (.09, .03)], "brass", 8) if i != 4 else None
    for x in (-1, 1): scroll(C, [(x * 1.0, -8.0, 2.95), (x * 1.4, -8.35, 2.95), (x * 1.0, -8.7, 2.95)], .06)
    # sleeves: a puffed shoulder in gores, spirals of braid, and joints one can see work
    n = 8 * 5; U.sheet([[(x, math.sin(j * math.tau / n) * (r + w * abs(math.sin(j * math.tau / 10 ))), math.cos(j * math.tau / n) * (r + w * abs(math.sin(j * math.tau / 10)))) for j in range(n)] for x, r, w in [(.55, .92, 0), (.9, 1.28, .10), (1.7, 1.46, .16), (2.6, 1.34, .14), (3.15, 1.24, .02)]], .06, "plate", 0, closed=True); U.lathe((3.15, 0, 0), (1, 0, 0), [(-.12, 1.22), (-.08, 1.34), (.08, 1.34), (.12, 1.22)], "brass", 22)
    for ph in (0, math.pi): U.tube([(3.5 + 4.9 * k / 26, math.sin(ph + k * .36) * (1.235 - .32 * (k / 26) ** 1.4), math.cos(ph + k * .36) * (1.235 - .32 * (k / 26) ** 1.4)) for k in range(27)], .06, "brass", 5)
    for ph in (0, math.pi): F.tube([(1.2 + 5.0 * k / 26, math.sin(ph + k * .36) * (.985 + .10 * k / 26), math.cos(ph + k * .36) * (.985 + .10 * k / 26)) for k in range(27)], .055, "brass", 5)
    for z in (-1, 1):      # a fork that holds the elbow, a pin through it
        U.sheet([[(x, y, z * (.72 + .02 * i)) for y in (-w, 0, w)] for i, (x, w) in enumerate(((8.7, .55), (9.3, .52), (9.9, .50), (10.35, .34)))][::z], .16, "brass", .02); U.lathe((10.0, 0, z * .74), (0, 0, z), [(0, .34), (.12, .34), (.16, .24), (.30, .20), (.32, .03)], "dark", 14)
    F.lathe((0, 0, -.62), (0, 0, 1), [(0, .3), (0, .72), (.18, .80), (1.06, .80), (1.24, .72), (1.24, .3)], "brass", 24); [F.rivet((math.cos(a) * .55, math.sin(a) * .55, .64), (0, 0, 1), "dark", .07) for a in [i * math.tau / 7 for i in range(7)]]
    for k in range(10): a = k * math.tau / 10; F.lathe((7.6, math.sin(a) * 1.56, math.cos(a) * 1.56), (0, math.sin(a), math.cos(a)), [(0, .19), (.07, .17), (.11, .05)], "brass", 9)      # buttons round the cuff
    [F.tube([(6.95, math.sin(a) * 1.5, math.cos(a) * 1.5), (7.35, math.sin(a + .16) * 1.6, math.cos(a + .16) * 1.6), (8.2, math.sin(a) * 1.68, math.cos(a) * 1.68)], .05, "brass", 5) for a in [k * math.tau / 10 + .31 for k in range(10)]]
    # the hand: a carved back, wires in guides, a hinge with cheeks at every knuckle
    for z in (-1.14, -.38, .38, 1.14):
        A.lathe((.50, .02, z - .36), (0, 0, 1), [(0, .20), (.72, .20)], "dark", 12); [A.lathe((.50, .02, z + q * .33), (0, 0, q), [(0, .30), (.05, .30), (.09, .18), (.12, .04)], "brass", 14) for q in (-1, 1)]; A.lathe((-1.0, .70, z * .84), (1, 0, 0), [(0, .13), (.22, .13)], "brass", 8)
    A.tube(curve([(-1.9, .62, -.8), (-1.2, .74, -.35), (-1.75, .72, 0), (-1.2, .74, .35), (-1.9, .62, .8)]), .05, "brass", 5); [A.tube(curve([(-2.3, -.1, s * 1.08), (-1.6, .1, s * 1.36), (-.8, -.05, s * 1.52), (.1, .08, s * 1.62)]), .055, "brass", 5) for s in (-1, 1)]; A.lathe((-.1, .76, 0), (0, 1, 0), [(0, .30), (.10, .22), (.16, .05)], "vein", 10)
    for P, r in ((S0, .34), (S1, .32), (TH, .37)):      # each joint: a pin between two cheeks, a ring of gold behind it, the grain of the wood where the lacquer ends
        [P.lathe((0, 0, q * r * .86), (0, 0, q), [(0, r * .72), (.05, r * .72), (.08, r * .45), (.12, r * .1)], "brass", 12) for q in (-1, 1)]; P.lathe((.30, 0, 0), (1, 0, 0), [(-.05, r * .99), (-.03, r * 1.10), (.05, r * 1.10), (.07, r * .99)], "brass", 14)
    S0.tube([(.34, .33, 0), (.8, .36, 0), (1.22, .30, 0)], .035, "brass", 5); S1.tube([(.34, .31, 0), (.62, .33, 0)], .035, "brass", 5)

parts = [H, J, C, U, F, A, S0, S1, TH]; objs = [p.make() for p in parts]
shade([objs[0]], (), 28, 1.6); shade([objs[1]], (), 24, 1.0); shade([objs[2]], (), 28, 2.4)
for o in objs[3:]: shade([o], (), 20, .9)
for o in objs: print(o.name, tris(o))
print("all", sum(tris(o) for o in objs)); save(OUT, objs)
