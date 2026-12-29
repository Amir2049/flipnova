"""BURN HIS FLEET: the king's ships of cloth, wood and gold, hung from strings; his crew of dolls. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/fleet.py -- OUT.glb
Shares the sewing kit of sky.py (class M, colours in the vertices, second coordinate u: 0 cloth, 2 glows, 4 polished; v: how far it swings, for the dolls which limb it is). The ships are read from sim/fleet.gd, so picture and rules have one source.
Every ship is two halves (a left of its heart, b right of it) with fire inside: that is where it breaks."""
import sys, os, re, ast
HERE = os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(HERE, 'sky.py')).read().split('# ================================================================== the whale')[0])
src = open(os.path.join(HERE, '../../sim/fleet.gd')).read(); FLEET = ast.literal_eval(re.search(r'const FLEET := (\[.*?\]\})\]\n', src, re.S).group(1) + ']')
NAVY, INDIGO, CRIM, ROSE, VIO, DARK, FIRE, HOT, LAMP, SAIL, SAIL2, BONE = [lin(c) for c in ("2A2470", "3C34A0", "C41F4E", "F0487A", "6A34A8", "140E34", "FF7A1E", "FFD070", "FFB648", "8C2A78", "4A2E9C", "F4E2D8")]
def quad(m, a, b, c, d, col, k=0): o = len(m.v); m.v += [a, b, c, d]; m.c += [(*col, 1)] * 4; m.uv += [(p[0] + p[2] * .3, p[1] + p[2]) for p in (a, b, c, d)]; m.k += [(k, 0)] * 4; m.f.append((o, o + 1, o + 2, o + 3)); m.smooth.append(False)
def cone(m, a, b, r, col, k=0, seg=6): m.tube([a, tuple((p + q) / 2 for p, q in zip(a, b)), b], [r, r * .5, .01], col, k, seg)

# ------------------------------------------------------------------ hulls
PROF = [(-6.4, 0), (2.5, 0), (2.75, -.22), (2.8, -.55), (2.8, -1.7), (2.45, -3.0), (1.9, -4.4), (1.1, -6.2), (0, -8.0), (-1.8, -9.6), (-4.2, -9.0), (-6.4, -5.0)]
DEEP = lin("34268C"); BAND = [INDIGO, INDIGO, GOLD, GOLD, CRIM, CRIM, DEEP, DEEP, NAVY, NAVY, NAVY, NAVY]
def hull(m, xa, xb, x0, x1, y, cap_a, cap_b, deep=1.0, seed=0):
    """deck on y, from xa to xb of a ship that goes from x0 to x1: thin at both ends"""
    n = max(2, int((xb - xa) / 2.5)); X = [xa + (xb - xa) * i / n for i in range(n + 1)]
    def e(x): return .42 + .58 * sm(0, 13, x - x0) * (.55 + .45 * sm(0, 9, x1 - x))
    P = [[(x, y + (py if j < 3 else -.22 + (py + .22) * e(x) * deep), z if j < 4 else z * (.6 + .4 * e(x)) if z > 0 else z) for j, (z, py) in enumerate(PROF)] for x in X]
    # each band has its own rows, so the colours have an edge
    for j in range(len(PROF) - 1): m.grid([[r[j], r[j + 1]] for r in P], lambda i, q, p, j=j: (*BAND[j + 1], 1 - .45 * sm(0, 9, j)), lambda i, q, p: (p[0], p[1] + p[2]), lambda i, q, p, j=j: (4 if j in (1, 2) else 0, 0), smooth=False)
    for x, on in ((xa, cap_a), (xb, cap_b)):
        if not on: r = P[0] if x == xa else P[-1]; [quad(m, r[j], r[j + 1], r[11 - j - 1], r[11 - j], CRIM if j < 3 else NAVY) for j in range(5)]
        else:      # torn open: fire inside, ribs before it
            r = P[0] if x == xa else P[-1]; s = 1 if x == xa else -1
            for j in range(5): quad(m, *[(p[0] + s * .5, p[1], p[2]) for p in (r[j], r[j + 1], r[11 - j - 1], r[11 - j])], FIRE if j % 2 else HOT, 2)
            for j in range(3): m.box((x + s * .2, y - 1.4 - j * 2.3 * deep, -1.6), (.5, .22, 7.6 - j * 1.4), CRIM)
    q = random.Random(seed + int(xa)); k = int((xb - xa) / 4.2)
    for i in range(k):      # gun ports with a lamp behind
        x = xa + (xb - xa) * (i + .5) / k; r = e(x) * deep
        if r < .55: continue
        yy = y - 1.15; m.box((x, yy, 2.82), (1.7, 1.3, .22), GOLD, 4); m.box((x, yy, 2.93), (1.25, .9, .1), FIRE if i % 3 else HOT, 2); m.tube([(x, yy - .05, 2.6), (x, yy - .1, 3.7)], [.30, .36], IRON, 4, 8)
        y2 = y - .22 - 4.2 * r; z = 1.75 * (.6 + .4 * e(x)); m.ball((x + 2.1, y2, z), (.46, .46, .2), LAMP, k=2, seg=10, rings=5); m.tube([(x + 2.1 + .56 * math.cos(tau * j / 12), y2 + .56 * math.sin(tau * j / 12), z + .1) for j in range(13)], .10, GOLD, 4, 5)
    for i in range(int((xb - xa) / 1.9)): x = xa + .9 + i * 1.9; m.box((x, y - .02, 0), (.10, .06, 5.0), VIO)      # planks
    m.tube([(xa, y + .62, -6.2), ((xa + xb) / 2, y + .62, -6.2), (xb, y + .62, -6.2)], .12, GOLD, 4, 5)
    for i in range(int((xb - xa) / 2.4)): m.box((xa + 1.2 + i * 2.4, y + .3, -6.2), (.16, .6, .16), GOLD, 4)
def face(m, at, r, turn=0.0):
    """the king's own face on the bow: it looks to the left, or up"""
    c, s = math.cos(turn), math.sin(turn)
    def T(x, y, z): return (at[0] + (x * c - y * s) * r, at[1] + (x * s + y * c) * r, at[2] + z * r)
    P = [[T(-.30 * math.cos(a) * b - (.34 if abs(math.sin(a)) < .3 and False else 0), .0 + 1.25 * (1 - 2 * i / 12), .92 * math.sin(a) * b) for a in [tau * j / 18 for j in range(18)]] for i in range(13) for b in [math.sqrt(max(.02, 1 - (1 - 2 * i / 12) ** 2)) * (1 - .16 * i / 12)]]
    m.grid(P, lambda i, j, p: (*mix(BONE, ROSE, .35 * sm(6, 12, i)), .9), lambda i, j, p: (p[0] + p[2], p[1]), lambda i, j, p: (0, 0), True)
    for q in (1, -1): a = T(-.26, .22, .40 * q); m.ball(a, (.10 * r, .20 * r, .24 * r), DARK, k=4, seg=10, rings=6); a = T(-.34, .18, .40 * q); m.ball(a, (.05 * r, .10 * r, .12 * r), lin("FF2A44"), k=2, seg=8, rings=5); m.tube([T(-.30, .52, .12 * q), T(-.30, .62, .40 * q), T(-.18, .44, .72 * q)], .055 * r, DARK, 4, 5)
    cone(m, T(-.25, .05, 0), T(-.95, -.22, 0), .15 * r, BONE)      # a long nose
    m.tube([T(-.30, -.42, -.42), T(-.38, -.62, 0), T(-.30, -.42, .42)], .07 * r, CRIM, 4, 6)
    for i in range(7): z = -.6 + .2 * i; a = T(-.12, .98 - .25 * abs(z), z); b = T(-.22, 1.62 - .5 * abs(z), z * 1.3); cone(m, a, b, .11 * r, GOLD, 4)      # crown
    m.tube([T(-.16, .95 - .25 * abs(-.7 + .175 * i), -.7 + .175 * i) for i in range(9)], .09 * r, GOLD, 4, 6)
def mast(m, x, y, h, w=11.0, sails=2, seed=0, z=-7.4):
    m.tube([(x, y - 1, z), (x, y + h, z)], [.42, .22], NAVY, 0, 8); m.ball((x, y + h, z), .5, GOLD, k=4, seg=10, rings=6)
    for s in (-1, 1): m.tube([(x, y + h, z), (x + s * 2.5, y + h + 60, z - 4)], .05, GOLD, 2, 4)      # it hangs from somebody's hand
    for i in range(sails):
        t = y + h - 1.5 - i * (h - 5) / sails; b = t - (h - 5) / sails + 1.0; ww = w * (.8 + .22 * i); m.tube([(x - ww / 2 - .6, t, z + .3), (x + ww / 2 + .6, t, z + .3)], .18, GOLD, 4, 6); N, K = 16, 8
        P = [[(x - ww / 2 + ww * a / N - .8 * math.sin(math.pi * c / K), t + (b - t) * c / K - .5 * math.sin(math.pi * a / N) * (c / K) ** 2, z + .3 + 2.2 * math.sin(math.pi * a / N) * math.sin(math.pi * min(1, c / K * .9))) for c in range(K + 1)] for a in range(N + 1)]
        m.grid(P, lambda a, c, p: (*mix(SAIL if (a // 2) % 2 else SAIL2, DARK, .25 * c / K), 1), lambda a, c, p: (p[0], p[1]), lambda a, c, p: (0, .10 * math.sin(math.pi * c / K)))
        if i == 0:      # his face sewn on the topmost: two eyes, a crown, a grin
            cx, cy = x - .8, (t + b) / 2 + .4
            for s in (-1, 1): m.box((cx + s * 1.5, cy + .3, z + 3.0), (1.3, .5, .1), lin("FF4A5E"), 2)
            m.tube([(cx + 2.6 * math.sin(q), cy - .4 - 1.2 * math.cos(q), z + 2.9) for q in [-.9 + .3 * j for j in range(7)]], .16, GOLD, 4, 5)
def castle(m, xa, xb, y0, y1):
    m.box(((xa + xb) / 2, (y0 + y1 - .3) / 2, -2.2), (xb - xa, y1 - y0 - .3, 8.0), CRIM); m.box(((xa + xb) / 2, y1 - .2, -2.0), (xb - xa + .5, .4, 8.8), GOLD, 4, top=INDIGO)
    k = max(1, int((xb - xa) / 3.2))
    for i in range(k): x = xa + (xb - xa) * (i + .5) / k; m.box((x, (y0 + y1) / 2 - .1, 1.85), (1.5, (y1 - y0) * .55, .12), HOT if i % 2 else LAMP, 2); m.box((x, (y0 + y1) / 2 - .1, 1.95), (.14, (y1 - y0) * .55, .1), DARK); m.box((x, (y0 + y1) / 2 + (y1 - y0) * .30, 1.95), (2.0, .2, .25), GOLD, 4)
def ledge(m, xa, xb, y):
    m.box(((xa + xb) / 2, y - .19, -1.0), (xb - xa, .38, 5.4), CRIM, top=INDIGO); m.box(((xa + xb) / 2, y - .2, 1.75), (xb - xa + .2, .30, .2), GOLD, 4)
    for x in (xa + .3, xb - .3): m.tube([(x, y - .1, -3.4), (x, y + 22, -7.0)], .06, GOLD, 4, 4)
    for i in range(int((xb - xa) / 1.6)): cone(m, (xa + .8 + i * 1.6, y - .4, 1.6), (xa + .8 + i * 1.6, y - 1.25, 1.6), .55, ROSE if i % 2 else GOLD)      # pennants
for i, S in enumerate(FLEET):
    if i == 3: continue
    x0, x1, y = S['x0'], S['x1'], S['y']
    if i == 2:      # the burning one: eleven pieces, each falls by itself
        for k, (a, b, h) in enumerate(S['decks']): m = new("sec%d" % k); hull(m, a, b, a - 20, b + 20, h, True, True, .8, k); (mast(m, (a + b) / 2, h, 17, 7.0, 2) if k % 3 == 1 else None); (face(m, (a - 3.4, h - 2.4, .4), 2.6) if k == 0 else None)
        continue
    c = S['core'][0]
    for half in (0, 1):
        m = new("ship%d%s" % (i, "ab"[half])); a, b = (x0, c) if half == 0 else (c, x1); hull(m, a, b, x0, x1, y, half == 1, half == 0, 1.0, i)
        for xa, xb, h in S['decks']:
            if h > y: xa, xb = max(xa, a), min(xb, b); (castle(m, xa, xb, y, h) if xb > xa + .5 else None)
        for xa, xb, h in S['thin']: (ledge(m, xa, xb, h) if (xa + xb) / 2 < c and half == 0 or (xa + xb) / 2 >= c and half == 1 else None)
        if half == 0: face(m, (x0 - 4.2, y - 2.6, .2), 4.0); m.tube([(x0 - 1, y + .2, -1), (x0 - 7, y + 3.4, -1), (x0 - 13, y + 5.4, -1)], [.4, .3, .08], GOLD, 4, 8)
        else:      # its stern: a lit room with a balcony
            m.box((x1 + .8, y + 1.4, -2.2), (3.0, 5.4, 7.4), CRIM); m.box((x1 + .8, y + 4.3, -2.2), (3.8, .5, 8.2), GOLD, 4); [m.box((x1 + .8, y + 1.3 - 2.2 * j, 1.56), (1.8, 1.5, .1), HOT, 2) for j in range(2)]
        for j, x in enumerate([x0 + 10 + 17 * q for q in range(8)]):
            if a + 2 < x < b - 2 and x < x1 - 5: mast(m, x, y, [25, 31, 27][j % 3], 12, 3 if j % 3 == 1 else 2, j)
# the tower: a ship that stands on its stern
S = FLEET[3]
for half in (0, 1):
    m = new("ship3%s" % "ab"[half]); ya, yb = (-6, 34) if half == 0 else (34, 64); N = 20; Y = [ya + (yb - ya) * i / N for i in range(N + 1)]
    def wd(h): return 19.0 * (1 - .75 * sm(44, 66, h) ** 1.4) * (.72 + .28 * sm(-8, 10, h))
    P = [[(454 + wd(h) * math.sin(q) * (1 if abs(q) < 2 else 1), h, -9.0 + 3.6 * math.cos(q * 1.15) - 1.2) for q in [-1.45 + 2.9 * j / 14 for j in range(15)]] for h in Y]
    m.grid(P, lambda i, j, p: (*(CRIM if j in (0, 13, 14) else lin('A94FBC') if (j // 2) % 2 else lin('C56BC4')), 1), lambda i, j, p: (p[1], p[0]), lambda i, j, p: (0, 0), smooth=False)
    for j in (1, 7, 13): m.tube([(r[j][0], r[j][1], r[j][2] + .1) for r in P], .26, GOLD, 4, 6)
    for i, h in enumerate(Y[1:-1]):
        if i % 2: continue
        for s in (-1, 1):
            x = 454 + s * wd(h) * .52; m.box((x, h, -6.6), (2.2, 1.8, .5), GOLD, 4); m.box((x, h, -6.3), (1.6, 1.25, .3), HOT if (i // 2) % 3 else FIRE, 2)
    if half == 0: hull(m, 436, 472, 416, 492, 8, False, False, .8, 9); face(m, (432.4, 5.2, .4), 3.2)
    else: face(m, (454, 66, -8), 6.0, -math.pi / 2); [m.tube([(454 + s * 8, 60, -8), (454 + s * 16, 130, -12)], .07, GOLD, 2, 4) for s in (-1, 1)]
    for xa, xb, h in S['thin']: (ledge(m, xa, xb, h) if (h < 34) == (half == 0) else None)
    for h in ([14, 30] if half == 0 else [47]):      # masts that lie: this ship stands
        for s in (-1, 1): m.tube([(454 + s * 14, h, -9), (454 + s * 34, h + 4, -10)], [.4, .15], NAVY, 0, 8); P2 = [[(454 + s * (17 + 14 * u / 8), h + 3 - 10 * v / 6 + (u / 8) * 2, -9.5 + 1.8 * math.sin(math.pi * v / 6)) for v in range(7)] for u in range(9)]; m.grid(P2, lambda i, j, p: (*(SAIL if (i // 2) % 2 else SAIL2), 1), lambda i, j, p: (p[0], p[1]), lambda i, j, p: (0, .1 * math.sin(math.pi * j / 6)))

# ------------------------------------------------------------------ the heart, guns, balls, powder, kites
H = new("heart"); P = []      # a stuffed heart in chains of gold, fire in it
for i in range(17):
    t = math.pi * i / 16; row = []
    for j in range(20): a = tau * j / 20; x = math.sin(t) * math.cos(a); yy = math.cos(t); z = math.sin(t) * math.sin(a); row.append((1.5 * x * (1 + .25 * yy), 1.45 * yy + .62 * abs(x) ** .8 - .35, .95 * z))
    P.append(row)
H.grid(P, lambda i, j, p: (*mix(lin("FF3A5A"), FIRE, sm(.2, -1.2, p[1])), 1), lambda i, j, p: (p[0], p[1]), lambda i, j, p: (2, 0), True)
for a in (.5, -.5): H.tube([(1.75 * math.cos(q) * math.cos(a), 1.75 * math.cos(q) * math.sin(a) + .05, 1.15 * math.sin(q)) for q in [tau * j / 20 for j in range(21)]], .11, GOLD, 4, 6)
G = new("gun"); G.tube([(1.7, 0, 0), (1.2, 0, 0), (.2, 0, 0), (-1.4, 0, 0), (-1.75, 0, 0), (-1.95, 0, 0)], [.36, .66, .62, .48, .66, .60], IRON, 4, 14); G.ball((-1.92, 0, 0), (.12, .46, .46), lin("FF5030"), k=2, seg=12, rings=6); G.ball((1.75, 0, 0), .34, GOLD, k=4, seg=10, rings=6)
for x in (1.0, .1, -1.0): G.tube([(x - .09, 0, 0), (x + .09, 0, 0)], .72, GOLD, 4, 14)
for s in (1, -1): G.ball((-1.35, .42, .40 * s), (.16, .16, .12), lin("FF2A44"), k=2, seg=8, rings=5); cone(G, (-1.1, .55, .35 * s), (-.8, 1.15, .6 * s), .16, GOLD, 4)      # it has eyes and horns
C2 = new("cradle"); C2.box((.1, -.62, 0), (2.2, .5, 1.3), CRIM); [C2.tube([(x, -.78, z - .1), (x, -.78, z + .1)], .40, GOLD, 4, 12) for x in (-.7, .9) for z in (-.75, .75)]
Q = new("great"); Q.tube([(9, 0, 0), (7.4, 0, 0), (3, 0, 0), (-2.4, 0, 0), (-3.4, 0, 0), (-4.2, 0, 0)], [1.4, 3.2, 3.0, 2.5, 3.3, 3.0], IRON, 4, 24); Q.ball((-4.0, 0, 0), (.5, 2.4, 2.4), lin("FF5030"), k=2, seg=20, rings=10)
for x in (6, 3.2, .4, -2.2): Q.tube([(x - .25, 0, 0), (x + .25, 0, 0)], 3.35, GOLD, 4, 24)
for i in range(14): a = tau * i / 14; cone(Q, (-4.0, 2.75 * math.cos(a), 2.75 * math.sin(a)), (-5.6, 2.2 * math.cos(a), 2.2 * math.sin(a)), .42, BONE)      # teeth
for s in (1, -1): Q.ball((-2.0, 2.1, 1.9 * s), (.8, .9, .7), LAMP, k=2, seg=14, rings=8); Q.ball((-2.55, 2.1, 2.1 * s), (.3, .5, .4), DARK, k=4, seg=10, rings=6)
for i in range(5): z = -2 + i; cone(Q, (0, 2.9 - .2 * abs(z), z), (.4, 5.6 - .5 * abs(z), z * 1.3), .6, GOLD, 4)
Q.box((3, -2.7, 0), (9, 1.6, 6), CRIM); Q.box((3, -3.3, 0), (9.6, .5, 6.6), GOLD, 4)
B = new("powder"); B.tube([(0, -.62, 0), (0, -.35, 0), (0, 0, 0), (0, .35, 0), (0, .62, 0)], [.42, .52, .56, .52, .42], lin("D8234F"), 0, 14); [B.tube([(0, y - .05, 0), (0, y + .05, 0)], .57, GOLD, 4, 14) for y in (-.4, .4)]; B.ball((0, .60, 0), (.42, .06, .42), DARK, seg=14, rings=4); B.ball((0, 0, .50), (.26, .26, .12), HOT, k=2, seg=10, rings=5); B.tube([(0, .6, 0), (.1, .85, .1), (.22, .95, .1)], .05, HOT, 2, 5)
def kite(name, arms):
    m = new(name); a = [(0, 2.0), (1.45, .35), (0, -1.9), (-1.45, .35)]; mid = (0, .2, .35)
    for i in range(4): p, q = a[i], a[(i + 1) % 4]; o = len(m.v); m.v += [mid, (p[0], p[1], 0), (q[0], q[1], 0)]; col = (ROSE, lin("FF9A3A"), VIO, CRIM)[i]; m.c += [(*mix(col, (1, 1, 1), .15), 1), (*col, 1), (*col, 1)]; m.uv += [(v[0], v[1]) for v in m.v[-3:]]; m.k += [(0, 0)] * 3; m.f.append((o, o + 1, o + 2)); m.smooth.append(False)
    m.tube([(0, 2.05, .05), (0, -1.95, .05)], .07, GOLD, 4, 5); m.tube([(-1.5, .35, .05), (0, .5, .2), (1.5, .35, .05)], .07, GOLD, 4, 5)
    for s in (-1, 1): m.box((.48 * s, .62, .36), (.55, .22, .1), lin("FFF0B0"), 2)
    m.tube([(-.6, -.15, .36), (-.2, -.4, .4), (.2, -.4, .4), (.6, -.15, .36)], .07, DARK, 4, 5); pts = [(.35 * math.sin(i * 1.3), -1.9 - i * .5, 0) for i in range(9)]; m.tube(pts, .05, GOLD, 4, 4, [i / 9 for i in range(9)]); [cone(m, (pts[i][0] + s * .4, pts[i][1], 0), (pts[i][0], pts[i][1], 0), .22, ROSE if i % 4 else LAMP) for i in (2, 4, 6) for s in (-1, 1)]; m.tube([(0, .4, -.1), (3, 40, -9)], .035, GOLD, 2, 4)
    if arms: m.tube([(.6, -.6, .5), (-1.5, -1.0, .5)], [.28, .24], IRON, 4, 10); m.ball((-1.5, -1.0, .5), (.12, .2, .2), lin("FF5030"), k=2, seg=8, rings=5)
kite("kite", False); kite("kite2", True)
U = new("shot"); U.ball((0, 0, 0), .62, IRON, k=4, seg=14, rings=9); U.tube([(.64 * math.cos(tau * j / 16), .64 * math.sin(tau * j / 16), 0) for j in range(17)], .10, FIRE, 2, 6); U.tube([(.64 * math.cos(tau * j / 16), 0, .64 * math.sin(tau * j / 16)) for j in range(17)], .10, FIRE, 2, 6)
U = new("bigshot"); U.ball((0, 0, 0), 2.2, IRON, k=4, seg=22, rings=14); [cone(U, tuple(2.0 * q for q in d), tuple(3.05 * q for q in d), .5, GOLD, 4) for d in [(math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b)) for b in (-.7, 0, .7) for a in [tau * j / 7 + b for j in range(7)]]]
for s in (-1, 1): U.ball((.85 * s, .5, 1.85), (.55, .4, .25), FIRE, k=2, seg=10, rings=6)
U.tube([(-1.1, -.5, 1.85), (-.4, -.95, 1.98), (.4, -.95, 1.98), (1.1, -.5, 1.85)], .16, FIRE, 2, 6)
F = new("far"); X = [-22 + 44 * i / 14 for i in range(15)]      # a ship far away: only its outline and its lamps
P = [[(x, y, z) for y, z in [(0, -2), (0, 2), (-2.2 * k, 2.4), (-6.5 * k, .6), (-6.0 * k, -2)]] for x in X for k in [.4 + .6 * sm(0, 9, x + 22) * (.6 + .4 * sm(0, 7, 22 - x))]]; F.grid(P, lambda i, j, p: (*NAVY, 1), lambda i, j, p: (p[0], p[1]), lambda i, j, p: (0, 0), smooth=False)
for x, h in ((-13, 18), (0, 24), (12, 19)):
    F.tube([(x, 0, 0), (x, h, 0)], .3, DARK, 0, 5); F.tube([(x, h, 0), (x + 2, h + 60, 0)], .06, GOLD, 2, 3)
    for j in range(2): t = h - 1.5 - j * (h - 4) / 2; P = [[(x + (a / 6 - .5) * (9 + 2 * j) - .8 * math.sin(math.pi * c / 4), t - c / 4 * (h - 7) / 2, 1.4 * math.sin(math.pi * a / 6)) for c in range(5)] for a in range(7)]; F.grid(P, lambda i, k, p: (*(SAIL if i % 2 else SAIL2), 1), lambda i, k, p: (p[0], p[1]), lambda i, k, p: (0, 0))
for i in range(9): F.box((-15 + i * 3.7, -1.6, 2.35), (1.0, .8, .2), HOT if i % 2 else FIRE, 2)
cone(F, (-22, -1, 0), (-29, 3, 0), .8, GOLD, 4)

# ------------------------------------------------------------------ his crew: dolls, looking to the left. v = limb / 10 (1, 2 arms, 3, 4 legs, 5 head, 6 thorns), hinges at (0, .35) and (0, -.22), feet on y = -.95
def doll(name, coat, coat2, headc, fat=1.0, hat=None, extra=None):
    m = new(name); EYE = lin("FF3A3A")
    P = [[(r * fat * math.cos(a), y, r * fat * .82 * math.sin(a)) for a in [tau * j / 12 for j in range(12)]] for y, r in [(-.36, .10), (-.34, .34), (-.10, .36), (.14, .30), (.36, .26), (.50, .13), (.52, .02)]]; m.grid(P, lambda i, j, p: (*(coat if (j // 2) % 2 else coat2), 1), lambda i, j, p: (p[0] * 2, p[1]), lambda i, j, p: (0, 0), True)
    m.tube([(.35 * fat * math.cos(tau * j / 12), -.12, .30 * fat * math.sin(tau * j / 12)) for j in range(13)], .06, GOLD, 4, 5)
    for s, l in ((1, .1), (-1, .2)): m.tube([(0, .36, .30 * s * fat), (-.05, .10, .42 * s * fat), (-.12, -.18, .42 * s * fat)], [.12, .10, .09], coat2, 0, 7, l); m.ball((-.14, -.28, .42 * s * fat), .15, headc, seg=8, rings=6, v=l)
    for s, l in ((1, .3), (-1, .4)): m.tube([(0, -.22, .17 * s * fat), (0, -.55, .18 * s * fat), (0, -.80, .18 * s * fat)], [.14, .11, .10], NAVY, 0, 7, l); m.ball((-.10, -.85, .18 * s * fat), (.24, .11, .13), DARK, k=4, seg=8, rings=6, v=l)
    m.ball((-.03, .82, 0), (.36, .38, .34), headc, seg=14, rings=10, v=.5)
    for s in (1, -1): m.ball((-.33, .88, .15 * s), (.08, .11, .10), EYE, k=2, seg=8, rings=5, v=.5); m.tube([(-.31, 1.06, .06 * s), (-.30, 1.02, .28 * s)], .035, DARK, 0, 4, .5)
    m.tube([(-.34, .66, -.14), (-.38, .62, 0), (-.34, .66, .14)], .035, DARK, 0, 4, .5); m.tube([(0, 1.2, 0), (.6, 12, -.6)], .022, GOLD, 2, 4, .7)
    if hat == "cap": m.ball((.02, 1.08, 0), (.38, .18, .36), CRIM, seg=12, rings=6, v=.5); cone(m, (.1, 1.12, 0), (.62, 1.30, 0), .24, CRIM); m.ball((.64, 1.3, 0), .11, GOLD, k=4, seg=8, rings=5, v=.5)
    if hat == "wide": m.tube([(0, 1.06, 0), (0, 1.12, 0)], .66, VIO, 0, 14, .5); m.tube([(0, 1.1, 0), (0, 1.5, 0)], [.34, .26], VIO, 0, 12, .5); m.ball((0, 1.5, 0), (.26, .05, .26), VIO, seg=10, rings=4, v=.5); m.tube([(0, 1.14, 0), (0, 1.22, 0)], .36, GOLD, 4, 12, .5); cone(m, (.2, 1.3, .2), (.9, 1.8, .3), .14, ROSE)
    if hat == "top": m.tube([(0, 1.06, 0), (0, 1.12, 0)], .58, DARK, 4, 14, .5); m.tube([(0, 1.1, 0), (0, 1.85, 0)], [.36, .42], DARK, 4, 12, .5); m.ball((0, 1.85, 0), (.42, .05, .42), DARK, k=4, seg=10, rings=4, v=.5); m.tube([(0, 1.14, 0), (0, 1.28, 0)], .39, CRIM, 0, 12, .5)
    if extra: extra(m)
    return m
def blade(m): m.tube([(-.14, -.28, .42), (-.72, -.02, .46), (-1.25, .30, .46)], [.05, .13, .01], lin("FFF4E0"), 4, 5, .1); m.tube([(-.20, -.42, .43), (-.22, -.10, .43)], .06, GOLD, 4, 5, .1)
doll("rag", CRIM, BONE, BONE, hat="cap", extra=blade)
def musket(m): m.tube([(.1, -.2, .42), (-.5, -.22, .46), (-1.5, -.24, .46)], [.13, .09, .11], IRON, 4, 8, .1); m.ball((-1.52, -.24, .46), (.05, .09, .09), lin("FF5030"), k=2, seg=8, rings=4, v=.1)
doll("gunner", VIO, INDIGO, BONE, hat="wide", extra=musket)
def keg(m): m.ball((.12, .10, 0), (.62, .60, .58), lin("FF9A2A"), HOT, k=0, seg=16, rings=10); [m.tube([(.12 + .60 * math.cos(tau * j / 16) * c, y, .56 * math.sin(tau * j / 16) * c) for j in range(17)], .055, IRON, 4, 5) for y, c in ((.34, .92), (-.12, .94))]; m.ball((-.42, .12, 0), (.16, .24, .24), HOT, k=2, seg=10, rings=6); m.tube([(.2, .68, 0), (.42, .95, .05), (.38, 1.2, .1)], .05, HOT, 2, 5); m.ball((.38, 1.24, .1), .13, HOT, k=2, seg=8, rings=5)
doll("boom", FIRE, HOT, lin("FFE0A0"), extra=keg)
def spikes(m):
    for i in range(13): a = tau * i / 13; b = [-.2, .1, .4][i % 3]; d = (math.cos(a), .35 * (b - .1), math.sin(a)); o = len(m.k); cone(m, (.30 * d[0], b + .05, .26 * d[2]), (1.05 * d[0], b + .05 + d[1], .95 * d[2]), .13, lin("FF2A3C"), 2); m.k[o:] = [(2, .6)] * (len(m.k) - o)
    for i in range(5): a = -.8 + .4 * i; o = len(m.k); cone(m, (.30 * math.sin(a), 1.05 + .1 * math.cos(a), 0), (.95 * math.sin(a), 1.25 + .75 * math.cos(a), 0), .13, lin("FF2A3C"), 2); m.k[o:] = [(2, .6)] * (len(m.k) - o)
doll("thorn", lin("4A1F8C"), lin("E0357E"), lin("8A4AC8"), extra=spikes)
def shears(m):
    for s in (1, -1): m.tube([(-.14, -.28, .46), (-.7, -.05 + .18 * s, .46), (-1.7, .10 + .05 * s, .46)], [.05, .16, .02], lin("FFF4E0"), 4, 5, .1); m.tube([(-.05 + .16 * math.cos(q), -.34 + s * .16 + .13 * math.sin(q), .46) for q in [tau * j / 8 for j in range(9)]], .05, GOLD, 4, 4, .1)
doll("tailor", INDIGO, VIO, BONE, fat=1.45, hat="top", extra=shears)
O = [m.make() for m in ALL]; [o.select_set(True) for o in O]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_normals=True, export_texcoords=True, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
