"""THE STOLEN SKY: what floats in it, all sewn from cloth. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/sky.py -- OUT.glb
Colours stand in the vertex colour (rgb, a = how open it lies), what a face is in the second coordinate (u: 0 cloth, 1 the patchwork of the whale, 2 it glows, 3 its belly, 4 polished; v: how far it swings with a fin or a wing),
metres of cloth in the first (for the brush and the seams). Axes of the game: x right, y up, z to the eye. Everything that carries somebody has its floor on y = 0."""
import bpy, sys, math, random
from mathutils import Vector, noise
OUT = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(9); tau = math.tau
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(((q + .055) / 1.055) ** 2.4 if q > .04045 else q / 12.92 for q in c)
def mix(a, b, t): return tuple(p + (q - p) * t for p, q in zip(a, b))
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
class M:
    def __init__(s, name): s.name = name; s.v = []; s.f = []; s.c = []; s.uv = []; s.k = []; s.smooth = []
    def grid(s, P, C, UV, K, loop=False, flip=False, smooth=True):
        """rows of points -> a skin. C, UV, K: per point"""
        o = len(s.v); n = len(P[0])
        for i, row in enumerate(P):
            for j, p in enumerate(row): s.v.append(p); s.c.append(C(i, j, p)); s.uv.append(UV(i, j, p)); s.k.append(K(i, j, p))
        for i in range(len(P) - 1):
            for j in range(n if loop else n - 1):
                a, b, c, d = o + i * n + j, o + i * n + (j + 1) % n, o + (i + 1) * n + (j + 1) % n, o + (i + 1) * n + j; s.f.append((a, d, c, b) if flip else (a, b, c, d)); s.smooth.append(smooth)
    def ball(s, at, r, col, low=None, k=0, seg=14, rings=9, v=0, squash=(1, 1, 1)):
        r = r if isinstance(r, tuple) else (r, r, r); P = []
        for i in range(rings + 1):
            t = math.pi * i / rings; P.append([(at[0] + r[0] * math.sin(t) * math.cos(tau * j / seg), at[1] + r[1] * math.cos(t), at[2] + r[2] * math.sin(t) * math.sin(tau * j / seg)) for j in range(seg)])
        lo = low or col; s.grid(P, lambda i, j, p: (*mix(col, lo, sm(.25, .85, i / rings)), .55 + .45 * (1 - i / rings)), lambda i, j, p: (p[0] * 1.0 + at[2], p[1] + p[2] * .5), lambda i, j, p: (k, v), True)
    def tube(s, pts, r, col, k=0, seg=6, v=0):
        P = []; n = len(pts); rr = r if isinstance(r, list) else [r] * n
        for i, p in enumerate(pts):
            a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(n - 1, i + 1)]); t = (b - a).normalized(); u = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))).normalized(); w = t.cross(u)
            P.append([tuple(Vector(p) + (u * math.cos(tau * j / seg) + w * math.sin(tau * j / seg)) * rr[i]) for j in range(seg)])
        l = [0]; [l.append(l[-1] + (Vector(pts[i + 1]) - Vector(pts[i])).length) for i in range(n - 1)]
        s.grid(P, lambda i, j, p: (*col, 1), lambda i, j, p: (l[i], j / seg), lambda i, j, p: (k, v[i] if isinstance(v, list) else v), True, True)
    def box(s, c, d, col, k=0, top=None):
        x, y, z = c; a, b, e = d[0] / 2, d[1] / 2, d[2] / 2
        for n, u, w in [((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (1, 0, 0), (0, 0, -1)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0))]:
            D = Vector((a, b, e)); N = Vector(n) * D; U = Vector(u) * D; W = Vector(w) * D; q = [Vector(c) + N + U * i + W * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; o = len(s.v); s.v += [tuple(p) for p in q]
            cc = top if top and n[1] > 0 else col; s.c += [(*cc, 1)] * 4; s.uv += [(p.x + p.z * .3, p.y + p.z) for p in q]; s.k += [(k, 0)] * 4; s.f.append((o, o + 1, o + 2, o + 3)); s.smooth.append(False)
    def leaf(s, line, wide, thick, col, tip, k=0, up=Vector((0, 1, 0)), amp=1.0):
        """a fin, a wing, a feather: along a line, as broad as `wide` says, swinging more to its end"""
        P = []; n = len(line)
        for i, p in enumerate(line):
            a, b = Vector(line[max(0, i - 1)]), Vector(line[min(n - 1, i + 1)]); t = (b - a).normalized(); sd = t.cross(up).normalized(); nn = sd.cross(t); w = wide[i]; h = thick * (1 - .8 * i / (n - 1))
            P.append([tuple(Vector(p) + sd * w * math.cos(q) + nn * h * math.sin(q)) for q in [tau * j / 10 for j in range(10)]])
        s.grid(P, lambda i, j, p: (*mix(col, tip, i / (n - 1)), .85), lambda i, j, p: (i * 1.3, wide[i] * math.cos(tau * j / 10)), lambda i, j, p: (k, amp * (i / (n - 1)) ** 1.5), True)
    def make(s):
        me = bpy.data.meshes.new(s.name); me.from_pydata([(p[0], -p[2], p[1]) for p in s.v], [], s.f); ca = me.color_attributes.new("Color", 'FLOAT_COLOR', 'CORNER'); u1 = me.uv_layers.new(name="UVMap"); u2 = me.uv_layers.new(name="UV2")
        for l in me.loops: i = l.vertex_index; ca.data[l.index].color = s.c[i]; u1.data[l.index].uv = s.uv[i]; u2.data[l.index].uv = s.k[i]
        me.polygons.foreach_set("use_smooth", s.smooth); me.validate(clean_customdata=False)
        o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o)
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces) if s.name != "moon" else None; b.to_mesh(me); b.free()
        m = bpy.data.materials.get("sky") or bpy.data.materials.new("sky"); me.materials.append(m); print("%-10s %6d" % (s.name, sum(len(p.vertices) - 2 for p in me.polygons))); return o
ALL = []
def new(n): m = M(n); ALL.append(m); return m
GOLD, INK, IVORY, RED, IRON = lin("FFC23C"), lin("1A1238"), lin("FFF1DA"), lin("F0283C"), lin("2E2A5C")

# ================================================================== the whale: x -14 (tail) .. 50.5 (nose), its back is y = 0 from 0 to 44
W = new("whale"); X = [-14 + 64.5 * i / 72 for i in range(73)]
def top(x): return -.9 * sm(-2, -14, x) if x < 0 else 0 if x < 43 else -5.2 * (1 - math.sqrt(max(0, 1 - ((x - 43) / 7.5) ** 2)))
def bot(x): return -1.9 - 8.6 * sm(-6, 26, x) + (0 if x < 34 else 2.2 * sm(34, 44, x)) + (0 if x < 43 else 3.1 * (1 - math.sqrt(max(0, 1 - ((x - 43) / 7.5) ** 2)))) + (.9 * sm(-6, -14, x) if x < -6 else 0)
def wide(x): return (.45 + 6.6 * sm(-14, 30, x) ** 1.15) * (1 if x < 42 else math.sqrt(max(.0004, 1 - ((x - 42) / 8.55) ** 2)))
SEG = 44
def skin(x, a): t, b, h = top(x), bot(x), wide(x); m, r = (t + b) / 2, (t - b) / 2; c, s_ = math.cos(a), math.sin(a); return (x, m + r * math.copysign(abs(s_) ** (.62 if s_ > 0 else .9), s_), h * math.copysign(abs(c) ** (.80 if s_ > 0 else 1.0), c))
P = [[skin(x, tau * j / SEG) for j in range(SEG)] for x in X]; L = [0]
def belly(x, a): return sm(-.18, -.42, math.sin(a) - .10 * sm(30, 48, x)) * sm(4, 14, x)
W.grid(P, lambda i, j, p: (*IVORY, .35 + .65 * sm(-9.5, -1, p[1])), lambda i, j, p: (p[0], (j / SEG if j <= SEG * .75 else j / SEG - 1) * 26.0), lambda i, j, p: (1 + .4 * belly(p[0], tau * j / SEG), 0), True, True)
W.ball((-14, (top(-14) + bot(-14)) / 2, 0), (.5, .7, .5), lin("3A2C8C"), k=1)
for s in (1, -1):
    W.leaf([(30, -7.2, 5.4 * s), (28, -8.0, 8.0 * s), (25, -8.4, 10.4 * s), (21.5, -8.2, 12.2 * s), (18, -7.6, 13.2 * s), (15.4, -7.0, 13.6 * s)], [1.9, 2.5, 2.5, 2.1, 1.4, .25], .55, lin("4A34B0"), lin("FF7AB8"), up=Vector((0, 1, 0)), amp=1.0)      # its fins
    W.leaf([(-13.6, -.9, .2 * s), (-15.4, -.2, 2.2 * s), (-17.4, 1.2, 4.6 * s), (-19.6, 2.8, 6.6 * s), (-22.0, 4.2, 8.0 * s)], [1.3, 2.3, 2.3, 1.5, .2], .42, lin("4A34B0"), lin("FF9A7A"), amp=.55)      # its tail
    q = [skin(x, a if s > 0 else math.pi - a) for x, a in [(49.6, -.10), (48.6, -.24), (47.2, -.36), (45.4, -.42), (43.4, -.42), (41.4, -.34), (39.8, -.20), (39.0, -.08)]]; W.tube([(x, y, z + .06 * s) for x, y, z in q], [.10, .17, .2, .2, .2, .2, .17, .06], INK, seg=6)      # it smiles
    for x, a in [(47.9, -.30), (46.3, -.40), (44.4, -.43), (42.4, -.39), (40.5, -.27)]: p = skin(x, a if s > 0 else math.pi - a); W.tube([(p[0] - .12, p[1] + .34, p[2] + .16 * s), (p[0] + .12, p[1] - .34, p[2] + .2 * s)], .07, GOLD, 4, 5)      # sewn
    e = skin(42.6, .16 if s > 0 else math.pi - .16); W.ball((e[0], e[1], e[2] - .1 * s), (1.55, 1.55, .5), GOLD, k=4, seg=20); W.ball((e[0], e[1], e[2] + .18 * s), (1.22, 1.22, .55), IVORY, k=4, seg=20); W.ball((e[0] + .22, e[1] - .08, e[2] + .52 * s), (.78, .82, .34), lin("1C1450"), k=4, seg=16); W.ball((e[0] + .48, e[1] + .28, e[2] + .78 * s), (.22, .22, .12), (1, 1, 1), k=2, seg=8, rings=5)
    W.leaf([(e[0] - 1.7, e[1] + .45, e[2] + .3 * s), (e[0] - .8, e[1] + 1.22, e[2] + .55 * s), (e[0] + .5, e[1] + 1.34, e[2] + .55 * s), (e[0] + 1.6, e[1] + .8, e[2] + .2 * s)], [.10, .34, .36, .10], .22, lin("5A3FC8"), lin("5A3FC8"), up=Vector((0, 0, 1)), amp=0)      # its lid: a kind eye
W.tube([(-1.5 + i * 2.05, top(-1.5 + i * 2.05) + .05, 1.9 * sm(-14, 10, -1.5 + i * 2.05) + .4) for i in range(22)], .10, GOLD, 4, 5)      # a golden seam along its back
W.tube([(-13.5, -1.4, 0), (-17, -2.6, .6), (-21, -2.0, 1.0), (-25, -3.2, .4), (-30, -2.4, .8)], [.10, .09, .08, .07, .02], GOLD, 2, 5, [0, .1, .25, .4, .6])      # the thread it was sewn with

# ================================================================== where he can stand: cushions of cloud, cloths, the last roof
def isle(name, l, seed):
    I = new(name); q = random.Random(seed); hi, lo, deep = lin("FBF4FF"), lin("A79BFF"), lin("5A3FB8"); n = max(8, int(l / 1.1)); z0, z1 = -4.4, 1.7
    prof = [(z0, -.9), (z0 - .1, -.35), (z0 + .35, -.06), (z0 + .9, 0), (-1.6, 0), (.6, 0), (z1 - .35, -.04), (z1, -.32), (z1 - .1, -.9)]
    P = [[(-l / 2 + (l * i / n), y - (.10 if i in (0, n) else 0) + (0 if 0 < i < n else -.12), z * (1 if 0 < i < n else .9)) for z, y in prof] for i in range(n + 1)]
    I.grid(P, lambda i, j, p: (*mix(hi, lo, sm(-.1, -.9, p[1])), 1), lambda i, j, p: (p[0], p[2]), lambda i, j, p: (0, 0))
    for x in (-l / 2, l / 2): I.ball((x, -.62, -1.4), (.55, .58, 3.0), hi, lo)
    k = int(l * 1.5)
    for i in range(k):
        x = -l / 2 + .3 + (l - .6) * (i + .5) / k + q.uniform(-.3, .3); u = 1 - abs(2 * x / l) ** 2.2; r = q.uniform(.7, 1.15) * (.65 + .55 * u); y = -.75 - u * q.uniform(.1, min(3.6, l * .16)); z = q.uniform(-3.4, 1.0); I.ball((x, y, z), (r * 1.25, r, r), mix(hi, lo, sm(-.4, -2.4, y)), mix(lo, deep, sm(-.8, -3.4, y)), seg=12, rings=8)
    I.tube([(-l / 2 + l * i / 24, -.17 + .02 * math.sin(i * 2.4), z1 + .02) for i in range(25)], .075, GOLD, 4, 5)      # its hem
    for i in range(max(2, int(l / 5))): x = -l / 2 + l * (i + .5) / max(2, int(l / 5)); h = q.uniform(2.2, 4.4); I.tube([(x, -1.5, .9), (x + .1, -1.5 - h, .9)], .035, GOLD, 4, 4); s = q.uniform(.28, .42); star(I, (x + .1, -1.9 - h, .9), s, GOLD, 2)      # little stars hang under it
def star(I, at, r, col, k=0, thick=.34, pts=5, seg=None):
    n = pts * 2; o = len(I.v); rim = [(at[0] + r * (1 if i % 2 == 0 else .50) * math.sin(math.pi * i / pts), at[1] + r * (1 if i % 2 == 0 else .50) * math.cos(math.pi * i / pts), at[2]) for i in range(n)]
    for s in (1, -1):
        c = (at[0], at[1], at[2] + s * r * thick); q = len(I.v); I.v += [c] + rim; I.c += [(*col, 1)] + [(*mix(col, (1, .45, .1), .35), 1) if i % 2 else (*mix(col, (1, 1, .9), .5), 1) for i in range(n)]; I.uv += [(0, 0)] + [(p[0], p[1]) for p in rim]; I.k += [(k, 0)] * (n + 1)
        for i in range(n): I.f.append((q, q + 1 + i, q + 1 + (i + 1) % n) if s < 0 else (q, q + 1 + (i + 1) % n, q + 1 + i)); I.smooth.append(False)
for i, l in enumerate([16, 14, 12, 20, 16, 48]): isle("isle%d" % i, l, 20 + i)
H = new("sheet"); n = 24; ros, crm = lin("FF6E9C"), lin("FFF0DC")      # a cloth hung out on two golden threads
P = [[(-3 + 6 * i / n, -.05 - .30 * abs(2 * i / n - 1) ** 6 - (.12 * math.sin(i * 1.9) + .9 if j in (0, 6) else 0) , z) for j, z in enumerate([-3.6, -3.5, -2.2, -.8, .6, 1.5, 1.6])] for i in range(n + 1)]
H.grid(P, lambda i, j, p: (*(ros if (i // 3) % 2 else crm), 1 if 0 < j < 6 else .8), lambda i, j, p: (p[0], p[2]), lambda i, j, p: (0, 0)); H.tube([(-3 + 6 * i / n, P[i][5][1] + .02, 1.55) for i in range(n + 1)], .07, GOLD, 4, 5)
for x in (-3, 3): H.tube([(x, -.3, 1.0), (x * 1.03, 8, .2), (x * 1.06, 26, -1.0)], .045, GOLD, 4, 4); H.ball((x, -.45, 1.0), .26, GOLD, k=4, seg=8, rings=6)
T = new("roof"); wall, slate = lin("4636A0"), lin("2B2170")      # the last roof of the town, x -16 .. 6
T.box((-5, -.35, -1.4), (22.4, .7, 6.6), lin("F6E8FF"), top=lin("FBF4FF")); T.box((-5, -1.0, -1.4), (21.4, .7, 6.0), GOLD, 4); T.box((-5, -12, -1.6), (20, 21.4, 5.2), wall)
for i in range(6): x = -13.4 + i * 3.35; T.box((x, -4.2, 1.02), (1.5, 3.4, .12), lin("FFD27A"), 2); T.box((x, -4.2, 1.1), (.14, 3.5, .12), slate); T.box((x, -2.35, 1.12), (2.0, .3, .3), GOLD, 4); T.box((x, -6.1, 1.12), (2.0, .3, .4), GOLD, 4); T.box((x, -10.6, 1.02), (1.5, 3.4, .12), lin("7A5CE0") if i % 2 else lin("FFD27A"), 0 if i % 2 else 2); T.box((x + 1.67, -11, 1.05), (.34, 19, .3), lin("5A48C0"))
T.tube([(-15, 0, -3.4), (-15, 7.5, -3.4)], [.16, .06], GOLD, 4, 6); star(T, (-15, 8.1, -3.4), .7, GOLD, 4)

# ================================================================== stars, cage, moon, crow, gaffs
A = new("star"); star(A, (0, 0, 0), 1.0, (1, 1, 1), 2, .36)
B = new("button"); B.ball((0, 0, 0), (.30, .30, .16), (1, 1, 1), k=4, seg=14)
C = new("cage")
for i in range(8): a = tau * i / 8; C.tube([(1.15 * math.cos(a) * w, y, 1.15 * math.sin(a) * w) for w, y in [(.25, -1.35), (.9, -1.1), (1, -.4), (1, .4), (.8, 1.0), (.2, 1.45)]], .065, IRON, 4, 5)
for y, w in [(-1.1, .9), (0, 1.02), (1.0, .8)]: C.tube([(1.15 * w * math.cos(tau * i / 20), y, 1.15 * w * math.sin(tau * i / 20)) for i in range(21)], .07, RED if y == 0 else IRON, 4, 5)
C.tube([(0, 1.4, 0), (0, 14, 0)], .06, IRON, 4, 5); C.ball((0, 1.5, 0), .2, GOLD, k=4, seg=8, rings=6)
N = new("moon"); P = []      # a crescent, stuffed and sewn; it sleeps
for i in range(41):
    a = math.radians(-118 + 236 * i / 40) + math.pi; w = max(.02, math.cos(math.radians(-90 + 180 * i / 40)) ** .75); c = (6.2 * math.cos(a), 6.2 * math.sin(a), 0); P.append([(c[0] + 2.4 * w * math.cos(t) * math.cos(a), c[1] + 2.4 * w * math.cos(t) * math.sin(a), 1.7 * w * math.sin(t)) for t in [tau * j / 14 for j in range(14)]])
N.grid(P, lambda i, j, p: (*mix(lin("FFF6DC"), lin("FFC58A"), sm(2, -7, p[1])), 1), lambda i, j, p: (i * .6, j * .6), lambda i, j, p: (0, 0), True); N.tube([(-6.9 + .25 * i, .5 - .32 * math.sin(math.pi * i / 6), 1.75) for i in range(7)], .10, INK, seg=5); N.tube([(-5.9 + .2 * i, -2.3 - .18 * math.sin(math.pi * i / 5), 1.7) for i in range(6)], .08, INK, seg=5)
K = new("crow"); blk, edge = lin("150C2C"), lin("5A2A8C")      # cut from black cloth, it looks to -x
K.leaf([(-.78, .10, 0), (-.5, .16, 0), (-.1, .08, 0), (.4, 0, 0), (.95, .02, 0)], [.10, .27, .33, .24, .03], .30, blk, edge, up=Vector((0, 0, 1)), amp=0); K.ball((-.72, .20, 0), (.26, .24, .22), blk, edge, seg=10, rings=7); K.leaf([(-.9, .20, 0), (-1.12, .13, 0), (-1.36, .02, 0)], [.10, .08, .01], .09, GOLD, RED, 4, up=Vector((0, 0, 1)), amp=0)
for s in (1, -1):
    K.ball((-.80, .27, .19 * s), (.095, .095, .05), RED, k=2, seg=8, rings=5)
    for j, (dx, ln) in enumerate([(-.10, 1.75), (.22, 1.5), (.50, 1.15)]): K.leaf([(-.15 + dx * .5, .12, .16 * s), (-.05 + dx, .30, .75 * s), (.15 + dx * 1.3, .34, ln * s), (.40 + dx * 1.5, .22, (ln + .45) * s)], [.20, .26, .20, .015], .035, blk, edge, amp=1.0)
    K.leaf([(.8, .0, .04 * s), (1.2, .04, .20 * s), (1.65, -.02, .42 * s)], [.10, .16, .02], .03, blk, edge, amp=.2)
def gaff(name, sg):      # sg 1: it comes up out of the sea and ends at y = 0; -1: it hangs down and ends at y = 0
    g = new(name); y = lambda q: -q * sg
    g.tube([(.0, y(18), 0), (0, y(3.0), 0)], .17, IRON, 4, 8); [g.tube([(0, y(3.2 + i * 1.5), 0), (0, y(3.8 + i * 1.5), 0)], .19, RED, 0, 8) for i in range(5)]
    g.tube([(0, y(3.2), 0), (.05, y(1.6), 0), (-.05, y(.55), 0), (-.55, y(.12), 0), (-1.05, y(.35), 0), (-1.25, y(1.0), 0), (-1.02, y(1.75), 0)], [.17, .19, .20, .20, .17, .12, .02], RED, 4, 8); g.ball((0, y(3.2), 0), .30, GOLD, k=4, seg=10, rings=7)
gaff("gaff_low", 1); gaff("gaff_high", -1)
O = [m.make() for m in ALL]; [o.select_set(True) for o in O]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_normals=True, export_texcoords=True, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
