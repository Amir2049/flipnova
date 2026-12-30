"""THE WORLD OF PAINT+: a kit of roofs, workshops and stage machines for a town that makes puppets. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/world.py -- OUT.glb [name,name]
Every piece is one mesh with ONE material: what a face is made of (ROLES) stands in the texture coordinate (u = role, v = its own shade of it), edge / dirt / open sky in the vertex colour. view/plus.gd puts the pieces into the world and joins them, shaders/plus.gdshader paints them.
Axes of the game: x right, y up, z to the eye. Houses hang from their roof line (y = 0, front at z = 0), what stands stands on y = 0, what hangs hangs from y = 0."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
A_ = sys.argv[sys.argv.index('--') + 1:]; OUT = A_[0]; ONLY = A_[1].split(',') if len(A_) > 1 else None; reset()
ROLES = ["stone", "brick", "slate", "wood", "iron", "teal", "gold", "porcelain", "velvet", "cloth", "lit", "glass", "rope", "copper", "plank", "ink"]
R = random.Random(5); KIT = []; tau = math.tau
class Piece(Part):
    def __init__(self, name): super().__init__(name); self.tone = []; KIT.append(self)
    def raw(self, v, f, m): super().raw(v, f, m); self.tone += [R.random()] * len(f)
    def bm(self, b, m, rim=None): n = len(self.f); super().bm(b, m, rim); self.tone += [R.random()] * (len(self.f) - n)
    # ---------------------------------------- shapes of the town
    def b(self, x, y, z, sx, sy, sz, m, rot=(0, 0, 0), bev=.05, taper=1.0): self.box((x, y, z), (sx, sy, sz), m, rot, bev, taper)
    def rod(self, a, c, r, m, seg=8): self.tube([a, c], r, m, seg)
    def cyl(self, at, r, h, m, seg=18, top=None, axis=(0, 1, 0)): t = r if top is None else top; self.lathe(at, axis, [(0, r), (h, t)], m, seg)
    def fan(self, pts, m): self.raw([G(*p) for p in pts], [tuple(range(len(pts)))], m)
    def window(self, x, y, w, h, z, lit=True, arch=False, sill=True, m="stone", bars=(1, 2)):
        """a pane with a deep frame round it; y = its foot"""
        g = "lit" if lit else "glass"; t = .17; top = y + h
        if arch:
            r = w / 2; P = [(x - r, y, z + .03), (x + r, y, z + .03)] + [(x + r * math.cos(a), top + r * math.sin(a), z + .03) for a in [math.pi * i / 7 for i in range(8)]]; self.fan(P, g)
            self.tube([(x + (r + .06) * math.cos(a), top + (r + .06) * math.sin(a), z + .10) for a in [math.pi * i / 7 for i in range(8)]], t * .85, m, 4); self.b(x, top + r + .12, z + .16, .26, .42, .34, m, bev=0)
        else: self.fan([(x - w / 2, y, z + .03), (x + w / 2, y, z + .03), (x + w / 2, top, z + .03), (x - w / 2, top, z + .03)], g); self.b(x, top + .1, z + .14, w + .55, .26, .36, m, bev=0)
        for s in (-1, 1): self.b(x + s * (w / 2 + .05), y + h / 2, z + .11, t, h + .1, .26, m, bev=0)
        for i in range(bars[0]): self.b(x + (i + 1) * w / (bars[0] + 1) - w / 2, y + h / 2 + (w * .22 if arch else 0), z + .07, .06, h + (w * .44 if arch else 0), .07, "iron", bev=0)
        for i in range(bars[1]): self.b(x, y + (i + 1) * h / (bars[1] + 1), z + .07, w, .06, .07, "iron", bev=0)
        if sill: self.b(x, y - .1, z + .19, w + .5, .2, .42, m, bev=0)
    def cornice(self, x0, x1, y, z, m="stone", d=.42, dent=True):
        c, l = (x0 + x1) / 2, x1 - x0; self.b(c, y - .14, z + d * .5, l + d * 1.4, .28, d + .1, m); self.b(c, y - .42, z + d * .32, l + d * .8, .24, d * .72, m); self.b(c, y - 1.02, z + .06, l + .1, .12, .18, m)
        if dent:
            n = max(2, int(l / 1.0))
            for i in range(n): self.b(x0 + (i + .5) * l / n, y - .68, z + .13, .24, .28, .28, m, bev=0)
    def pipe(self, pts, r, m="copper", fl=True):
        """a pipe with round elbows and flanges"""
        P = [pts[0]]
        for i in range(1, len(pts) - 1):
            a, b, c = [Vector(p) for p in pts[i - 1:i + 2]]; k = min(r * 2.6, (a - b).length * .45, (c - b).length * .45); u, v = (a - b).normalized() * k, (c - b).normalized() * k
            for q in range(4): t = q / 3; P.append(tuple(b + u * (1 - t) ** 2 + v * t ** 2))
        P.append(pts[-1]); self.tube(P, r, m, 9)
        if fl:
            for i in range(len(pts) - 1):
                a, b = Vector(pts[i]), Vector(pts[i + 1]); d = (b - a); l = d.length; d.normalize()
                for t in ([.5] if l < 3 else [.2, .5, .8]): p = a + d * l * t; self.lathe(tuple(p - d * r * .4), tuple(d), [(0, r * 1.45), (r * .8, r * 1.45)], "iron", 8)
    def stave(self, x, y, z, r, h, m="wood", n=14):      # a tub of staves with hoops
        for i in range(n): a = i * tau / n; self.b(x + math.cos(a) * r, y + h / 2, z + math.sin(a) * r, r * tau / n * .96, h, .13, m, (0, 90 - math.degrees(a), 0), 0)
        for k in (.12, .5, .88): self.lathe((x, y + h * k - .07, z), (0, 1, 0), [(0, r + .10), (.14, r + .10)], "iron", 20)
    def bend(self, k=0.0, w=0.0, s=0.0):
        """made by hand: nothing is quite plumb"""
        self.v = [(v[0] + k * v[2] * .02 + w * math.sin(v[2] * .35 + s) * .10, v[1], v[2] + w * math.sin(v[0] * .55 + s) * .06) for v in self.v]
def gear(P, at, r, n, m="gold", t=.5, spokes=5, hub="iron"):
    x, y, z = at; seg = n * 4; prof = []
    for i in range(seg): k = i % 4; q = r * (1.0 if k in (0, 3) else 1.13); a = (i + (.25 if k in (1,) else -.25 if k == 2 else 0)) * tau / seg; prof.append((math.cos(a) * q, math.sin(a) * q))
    ri = r * .80; V = []
    for zz in (z + t / 2, z - t / 2): V += [G(x + px, y + py, zz) for px, py in prof] + [G(x + math.cos(i * tau / seg) * ri, y + math.sin(i * tau / seg) * ri, zz) for i in range(seg)]
    F = []
    for i in range(seg): j = (i + 1) % seg; F += [(i, j, seg + j, seg + i), (2 * seg + i, 3 * seg + i, 3 * seg + j, 2 * seg + j), (i, 2 * seg + i, 2 * seg + j, j), (seg + i, seg + j, 3 * seg + j, 3 * seg + i)]
    P.raw(V, F, m); P.ringlathe((x, y, z), [(t * .5, r * .86), (t * .72, r * .90), (t * .5, r * .94)], m, 28)
    for i in range(spokes):
        a = i * tau / spokes; c, s = math.cos(a), math.sin(a); P.tube([(x + c * r * .16, y + s * r * .16, z), (x + c * r * .5, y + s * r * .5, z), (x + c * r * .84, y + s * r * .84, z)], [r * .095, r * .06, r * .085], m, 6)
    P.lathe((x, y, z - t * .7), (0, 0, 1), [(0, r * .24), (t * 1.2, r * .24), (t * 1.4, r * .17), (t * 1.7, r * .14), (t * 1.8, r * .05)], hub, 18)
def spool(P, at, r, h, m="velvet", axis=(0, 1, 0), g=26, k=.10):
    """a reel of thread: two turned discs, the thread between them in windings one can count"""
    x, y, z = at; q = []
    for i in range(int(h * .72 / (k * r) / 2) * 2 + 1): u = i / max(1, int(h * .72 / (k * r) / 2) * 2); q.append((h * (.14 + .72 * u), r * (.70 + .10 * math.sin(u * math.pi) + (.028 if i % 2 else 0))))
    P.lathe(at, axis, q, m, g)
    for o in (0, .86): P.lathe(tuple(at[k] + axis[k] * h * o for k in range(3)), axis, [(0, r * .90), (h * .03, r), (h * .10, r), (h * .13, r * .92), (h * .14, r * .3)], "wood", g)
    P.lathe(tuple(at[k] + axis[k] * h * 1.0 for k in range(3)), axis, [(-.02 * h, r * .34), (h * .02, r * .34), (h * .02, r * .16), (0, r * .14)], "gold", max(6, g // 2))
def puppet(P, dress, hat, s=1.0, pose=0):
    """a marionette on its cross: 0 = where the cross hangs"""
    P.b(0, -.1, 0, 2.5 * s, .16, .22, "wood"); P.b(0, .0, 0, .22, .16, 1.7 * s, "wood"); y = -4.2 * s; sw = .25 * pose
    P.lathe((sw, y - 1.75 * s, 0), (0, 1, 0), [(0, .95 * s), (.10 * s, 1.0 * s), (.9 * s, .62 * s), (1.55 * s, .42 * s), (1.75 * s, .34 * s), (1.85 * s, .16 * s)], dress, 18)
    for i in range(12): a = i * tau / 12; P.tube([(sw + math.cos(a) * .98 * s, y - 1.68 * s, math.sin(a) * .98 * s), (sw + math.cos(a) * .40 * s, y - .2 * s, math.sin(a) * .40 * s)], .035 * s, "gold", 4)
    P.lathe((sw, y + .02 * s, 0), (0, 1, 0), [(0, .46 * s), (.06 * s, .60 * s), (.12 * s, .46 * s)], "porcelain", 16)
    P.lathe((sw, y + .14 * s, 0), (0, 1, 0), [(0, .16 * s), (.10 * s, .34 * s), (.34 * s, .47 * s), (.62 * s, .46 * s), (.84 * s, .30 * s), (.94 * s, .05 * s)], "porcelain", 18)
    for q in (-1, 1): P.lathe((sw + q * .17 * s, y + .60 * s, .40 * s), (0, 0, 1), [(0, .07 * s), (.05 * s, .06 * s), (.07 * s, .02 * s)], "ink", 8); P.lathe((sw + q * .28 * s, y + .42 * s, .36 * s), (q * .3, 0, 1), [(0, .08 * s), (.03 * s, .05 * s)], "velvet", 8)
    if hat == 0: P.lathe((sw, y + .92 * s, 0), (0, 1, 0), [(0, .62 * s), (.06 * s, .62 * s), (.08 * s, .36 * s), (.62 * s, .40 * s), (.66 * s, .1 * s)], "ink", 18); P.lathe((sw, y + 1.02 * s, 0), (0, 1, 0), [(0, .385 * s), (.12 * s, .395 * s)], "gold", 18)
    elif hat == 1:
        for q in (-1, 1): P.tube([(sw + q * .15 * s, y + .9 * s, 0), (sw + q * .55 * s, y + 1.35 * s, 0), (sw + q * .95 * s, y + 1.1 * s, 0), (sw + q * 1.05 * s, y + .75 * s, 0)], [.28 * s, .22 * s, .12 * s, .04 * s], ["velvet", "teal"][q > 0], 8); P.lathe((sw + q * 1.05 * s, y + .62 * s, 0), (0, 1, 0), [(0, .03), (.05 * s, .1 * s), (.14 * s, .1 * s), (.19 * s, .03)], "gold", 8)
    else: P.lathe((sw, y + .95 * s, 0), (0, 1, 0), [(0, .40 * s), (.12 * s, .44 * s), (.14 * s, .36 * s)], "gold", 16); [P.tube([(sw + math.cos(i * tau / 6) * .38 * s, y + 1.05 * s, math.sin(i * tau / 6) * .38 * s), (sw + math.cos(i * tau / 6) * .46 * s, y + 1.38 * s, math.sin(i * tau / 6) * .46 * s)], [.10 * s, .02], "gold", 5) for i in range(6)]
    for q in (-1, 1):
        hx = sw + q * (1.15 + .15 * pose) * s; hy = y + (.35 if q == (1 if pose > 0 else -1) else -.85) * s; P.tube([(sw + q * .38 * s, y - .15 * s, 0), (sw + q * .85 * s, y - .45 * s, .1), (hx, hy, .2 * s)], [.17 * s, .15 * s, .12 * s], dress, 7); P.lathe((hx, hy - .12 * s, .2 * s), (0, 1, 0), [(0, .05 * s), (.08 * s, .15 * s), (.2 * s, .14 * s), (.28 * s, .05 * s)], "porcelain", 8)
        P.rod((hx, hy, .2 * s), (q * 1.15 * s, -.1, 0), .022 * s, "rope", 4); P.rod((sw + q * .2 * s, y + .9 * s, 0), (0, 0, q * .75 * s), .022 * s, "rope", 4)
        P.tube([(sw + q * .30 * s, y - 1.7 * s, 0), (sw + q * .34 * s, y - 2.5 * s, .12), (sw + q * (.36 + .1 * pose) * s, y - 3.2 * s, 0)], [.13 * s, .11 * s, .09 * s], "wood", 7); P.b(sw + q * .38 * s, y - 3.3 * s, .12 * s, .24 * s, .2 * s, .5 * s, "ink")
    P.rod((0, 0, 0), (0, 14, 0), .05, "rope", 5)

# ================================================================== houses: each with a roof one knows again
def body(P, w, h=30, m="brick", d=7.0): P.b(0, -h / 2, -d / 2, w, h, d, m, bev=.09); [P.b(s * (w / 2 - .35), -h / 2 - .4, .10, .7, h - .6, .34, "stone") for s in (-1, 1)]
def rows(P, w, n, y0, dy, ww, hh, arch, k, lit=.45, m="stone"):
    for j in range(k):
        for i in range(n): P.window((i - (n - 1) / 2) * w / n * .92, y0 - j * dy, ww, hh, 0, R.random() < lit, arch and j == 0, True, m)
def roof(P, w, y, h, d, m="slate", over=.5, hip=0.0, z=0):
    """a pitched roof with its ridge along x"""
    x = w / 2 + over; f = d / 2 + over; n = max(3, int(h / .8)); r = x - hip
    for s in (1, -1):
        for i in range(n):      # courses of slates that stand off a little
            a, b = i / n, (i + 1) / n; A = (lerp(x, r, a), y + h * a + .10, z - d / 2 + s * lerp(f, 0, a) + s * .08); B = (lerp(x, r, b), y + h * b, z - d / 2 + s * lerp(f, 0, b)); P.raw([G(-A[0], A[1], A[2]), G(A[0], A[1], A[2]), G(B[0], B[1], B[2]), G(-B[0], B[1], B[2]), G(-A[0], A[1] - .12, A[2]), G(A[0], A[1] - .12, A[2])], [(0, 1, 2, 3), (4, 5, 1, 0)], m)
    for s in (1, -1): P.raw([G(s * x * .985, y, z - d / 2 + f), G(s * x * .985, y, z - d / 2 - f), G(s * r * .985, y + h, z - d / 2)], [(0, 1, 2)], "brick" if hip == 0 else m)
    P.tube([(-r, y + h, z - d / 2), (r, y + h, z - d / 2)], .16, "copper", 7)
def stack(P, x, y, z, h, w=1.3, pots=2):
    P.b(x, y + h / 2, z, w, h, w * .85, "brick", bev=.06); P.b(x, y + h * .72, z, w * 1.12, .22, w * .98, "stone"); P.b(x, y + h, z, w * 1.32, .32, w * 1.15, "stone"); P.b(x, y + h + .24, z, w * 1.12, .2, w * .95, "brick")
    for i in range(pots): P.lathe((x + (i - (pots - 1) / 2) * w * .46, y + h + .3, z), (0, 1, 0), [(0, w * .17), (.55, w * .13), (.62, w * .19), (.74, w * .19), (.74, w * .10)], "copper", 10)
def dormer(P, x, y, z, w=1.7): P.b(x, y + .9, z - .8, w, 1.8, 1.7, "stone"); P.window(x, y + .35, w * .55, 1.0, z + .05, True, False, True, "wood", (1, 1)); P.raw([G(x - w * .66, y + 1.75, z + .3), G(x + w * .66, y + 1.75, z + .3), G(x, y + 2.75, z + .3), G(x - w * .66, y + 1.75, z - 2), G(x + w * .66, y + 1.75, z - 2), G(x, y + 2.75, z - 2)], [(0, 1, 2), (1, 4, 5, 2), (0, 2, 5, 3)], "slate")

P = Piece("house0")      # the spinning mill: saw teeth of glass
body(P, 14); P.cornice(-7, 7, .1, 0); rows(P, 14, 4, -5.0, 6.4, 1.5, 2.6, True, 4)
for i in range(3):
    x = -4.7 + i * 4.7; P.raw([G(x - 2.3, .1, 0), G(x + 2.3, .1, 0), G(x - 2.3, 3.6, 0), G(x - 2.3, .1, -7), G(x + 2.3, .1, -7), G(x - 2.3, 3.6, -7)], [(0, 1, 2), (0, 2, 5, 3)], "brick"); P.raw([G(x - 2.36, 3.7, .3), G(x + 2.36, .2, .3), G(x + 2.36, .2, -7), G(x - 2.36, 3.7, -7)], [(0, 1, 2, 3)], "lit" if i == 1 else "glass")
    for q in range(6): P.tube([(x - 2.4, 3.76, .3 - q * 1.45), (x + 2.4, .24, .3 - q * 1.45)], .07, "iron", 4)
    for q in range(1, 4): P.rod((x - 2.4 + q * 1.2, 3.76 - q * .88, .3), (x - 2.4 + q * 1.2, 3.76 - q * .88, -7), .05, "iron", 4)
    P.tube([(x - 2.4, 3.7, .32), (x + 2.4, .18, .32)], .12, "copper", 5)
P.pipe([(6.1, -30, .5), (6.1, -1.6, .5), (5.2, -1.0, .5), (5.2, .4, .4)], .16); stack(P, -6.0, 0, -5.4, 7.5, 1.5, 1); P.bend(.3, .6, 1)
P = Piece("house1")      # the little theatre: columns, a gable with a mask, a dome with a crown
body(P, 13, m="stone"); P.cornice(-6.5, 6.5, 0, 0, d=.7); [P.lathe((x, -11.6, .75), (0, 1, 0), [(0, .72), (.25, .72), (.35, .55), (5.2, .50), (9.6, .44), (9.8, .62), (10.1, .66), (10.2, .5), (10.45, .5)], "stone", 16) for x in (-5.2, -1.9, 1.9, 5.2)]
P.raw([G(-6.9, .1, .5), G(6.9, .1, .5), G(0, 3.7, .5), G(-6.9, .1, -1.2), G(6.9, .1, -1.2), G(0, 3.7, -1.2)], [(0, 1, 2), (1, 4, 5, 2), (0, 2, 5, 3)], "stone"); [P.tube([(s * 7.0, .15, .62), (0, 3.85, .62)], .2, "gold", 6) for s in (-1, 1)]; P.lathe((0, 1.65, .45), (0, 0, 1), [(0, 1.05), (.2, 1.05), (.25, .8), (.25, .1)], "gold", 24)
for q in (-1, 1): P.lathe((q * .30, 1.80, .7), (0, 0, 1), [(0, .15), (.05, .1)], "ink", 8)
P.tube([(-.42, 1.35, .74), (0, 1.12, .78), (.42, 1.35, .74)], .07, "ink", 6); P.lathe((0, 1.4, -4.4), (0, 1, 0), [(0, 3.5), (.5, 3.7), (.7, 3.35), (1.6, 3.3), (2.8, 2.9), (3.9, 2.0), (4.6, .9), (4.8, .5), (5.4, .5), (5.6, .7), (5.75, .2), (6.6, .05)], "copper", 24); [P.tube([(math.cos(a) * r, y, -4.4 + math.sin(a) * r) for r, y in [(3.4, 3.0), (3.0, 4.2), (2.1, 5.3), (.95, 6.0)]], .09, "gold", 5) for a in [i * tau / 10 for i in range(10)]]
for x in (-3.55, 0, 3.55): P.window(x, -8.4, 1.6, 4.0, 0, True, True, True, "gold", (1, 3))
rows(P, 13, 3, -17, 6, 1.6, 2.6, False, 2); P.b(0, -11.9, .7, 13.4, .6, 1.9, "stone")
P = Piece("house2")      # the carver's shop: a steep gable, a beam and a reel hung out as a sign
body(P, 9); roof(P, 9, 0, 6.2, 7); P.raw([G(-4.5, 0, .05), G(4.5, 0, .05), G(0, 6.0, .05)], [(0, 1, 2)], "wood")
for s in (-1, 1): P.tube([(s * 5.1, -.35, .62), (0, 6.6, .62)], .17, "wood", 6); P.tube([(s * 2.0, .2, .2), (s * .2, 5.2, .2)], .12, "wood", 5)
P.b(0, 1.0, .2, 6.4, .3, .3, "wood"); P.b(0, 3.2, .2, 3.3, .3, .3, "wood"); P.window(0, 1.35, 1.5, 1.5, .05, True, False, True, "wood"); P.b(0, 4.7, 1.3, .36, .4, 3.6, "wood"); P.rod((0, 4.6, 2.8), (0, 3.0, 2.8), .05, "rope", 5); spool(P, (0, 1.2, 2.8), .85, 1.8)
P.cornice(-4.5, 4.5, -.6, 0, "wood", .4); rows(P, 9, 3, -5.0, 5.4, 1.3, 2.0, False, 4, .5, "wood"); stack(P, 3.0, 1.0, -5.0, 6.0); P.bend(-.7, 1.0, 2)
P = Piece("house3")      # the long house: a broken roof with three dormers
body(P, 16, m="stone"); P.cornice(-8, 8, 0, 0); P.raw([G(-8.3, .1, .4), G(8.3, .1, .4), G(7.2, 3.6, -1.1), G(-7.2, 3.6, -1.1), G(8.3, .1, -7.3), G(7.2, 3.6, -6), G(-8.3, .1, -7.3), G(-7.2, 3.6, -6)], [(0, 1, 2, 3), (1, 4, 5, 2), (0, 3, 7, 6)], "slate"); roof(P, 14.4, 3.6, 1.6, 4.9, "slate", .1, 2.0, -1.1); P.tube([(-7.3, 3.65, -1.0), (7.3, 3.65, -1.0)], .14, "copper", 6)
for x in (-4.8, 0, 4.8): dormer(P, x, .5, .3)
rows(P, 16, 5, -4.4, 5.6, 1.3, 2.4, False, 4); stack(P, -6.3, 1, -4, 6.4, 1.5, 3); stack(P, 6.6, 1, -4, 5.0, 1.2, 2); P.pipe([(-7.4, -30, .5), (-7.4, -.9, .5)], .15); P.b(0, -6.9, .6, 9, .2, 1.3, "iron"); [P.rod((x, -6.9, 1.2), (x, -5.9, 1.2), .04, "iron", 4) for x in [-4.4 + i * .55 for i in range(17)]]; P.b(0, -5.85, 1.2, 9, .08, .08, "iron", bev=0); P.bend(.4, .5, 3)
P = Piece("house4")      # the clock that everybody hears
body(P, 5.6, 34, "stone", 5.6); P.cornice(-2.8, 2.8, 0, 0, d=.6); P.b(0, 2.9, -2.8, 5.0, 5.8, 5.0, "brick"); P.lathe((0, 3.0, -.28), (0, 0, 1), [(0, 2.05), (.25, 2.05), (.32, 1.8), (.14, 1.72), (.14, .05)], "gold", 30); P.lathe((0, 3.0, -.10), (0, 0, 1), [(0, 1.7), (.05, 1.7)], "lit", 28)
for i in range(12): a = i * tau / 12; P.b(math.cos(a) * 1.42, 3 + math.sin(a) * 1.42, .0, .30, .10, .08, "ink", (0, 0, math.degrees(a)), 0)
P.b(.35, 3.45, .06, .14, 1.35, .08, "ink", (0, 0, 38), 0); P.b(-.45, 3.12, .06, .14, .95, .08, "ink", (0, 0, -105), 0); P.cornice(-2.6, 2.6, 6.1, -.3, "stone", .5); P.lathe((0, 6.1, -2.8), (0, 1, 0), [(0, 3.9), (.35, 3.8), (1.4, 2.5), (3.4, 1.5), (6.4, .55), (8.6, .12), (9.0, .3), (9.3, .3), (9.6, .05), (11.0, .03)], "copper", 8); [P.window(0, -4.6 - i * 6, 1.4, 2.6, 0, i % 2 == 0, True) for i in range(4)]; P.bend(.5, .4, 4)
P = Piece("house5")      # the store: flat, a tub of water, a great hand of wood that points
body(P, 12); P.cornice(-6, 6, .5, 0, d=.55); P.b(0, .5, -3.5, 12.2, .5, 7.2, "stone"); [P.b(x, 2.2, -3.6 + z, .28, 3.6, .28, "wood") for x in (-4.6, -1.6) for z in (-1.4, 1.4)]; P.b(-3.1, 4.0, -3.6, 4.2, .24, 4.2, "wood"); P.stave(-3.1, 4.1, -3.6, 1.9, 3.4); P.lathe((-3.1, 7.4, -3.6), (0, 1, 0), [(0, 2.35), (.1, 2.35), (1.7, .2), (1.9, .05)], "slate", 18)
for a, b in (((-4.6, .6), (-1.6, 3.8)), ((-1.6, .6), (-4.6, 3.8))): P.rod((a[0], a[1], -2.2), (b[0], b[1], -2.2), .08, "iron", 5)
for x in (1.2, 4.8): P.b(x, 2.4, -1.2, .26, 4.2, .26, "iron"); P.rod((x, .8, -3.6), (x, 3.8, -1.2), .09, "iron", 5)
P.b(3.0, 4.6, -.9, 5.8, 3.6, .22, "plank"); P.b(3.0, 6.45, -.8, 6.2, .22, .4, "gold"); P.b(3.0, 2.75, -.8, 6.2, .22, .4, "gold"); P.b(3.6, 4.4, -.70, 1.9, 1.7, .3, "porcelain", bev=.15); [P.b(2.3 - .3 * (i % 2), 5.05 - i * .46, -.66, 1.6 if i else 2.3, .38, .28, "porcelain", (0, 0, 0), .14) for i in range(4)]; P.b(5.0, 4.4, -.7, .8, 2.1, .36, "velvet")
rows(P, 12, 4, -4.6, 5.4, 1.4, 2.2, False, 4); P.pipe([(-6.2, -30, .4), (-6.2, -3, .4), (-5, -3, .5), (-5, -13, .5)], .2); P.bend(-.3, .6, 5)
P = Piece("house6")      # the kettle house: a round tower of iron with a stair round it
P.lathe((0, -30, -4), (0, 1, 0), [(0, 4.6), (29.6, 4.6)], "brick", 26); [P.lathe((0, y, -4), (0, 1, 0), [(0, 4.7), (.1, 4.95), (.5, 4.95), (.6, 4.7)], "stone", 26) for y in (-.7, -7, -14, -21)]; P.lathe((0, 0, -4), (0, 1, 0), [(0, 4.8), (.4, 4.9), (.6, 4.4), (2.4, 4.0), (4.0, 2.9), (5.1, 1.4), (5.4, .9), (6.6, .9), (6.8, 1.3), (7.1, 1.3), (7.6, .2)], "teal", 26); [P.tube([(math.cos(a) * r, y, -4 + math.sin(a) * r) for r, y in [(4.45, .7), (4.05, 2.4), (2.95, 4.0), (1.5, 5.1)]], .10, "gold", 5) for a in [i * tau / 12 for i in range(12)]]
for k in range(3): [P.window(math.sin(a) * 4.62, -5 - k * 7, 1.1, 2.3, -4 + math.cos(a) * 4.62 - .02, (k + i) % 2 == 0, True) for i, a in enumerate((0,))]; P.b(0, -5 - k * 7 - .6, .9, 3.0, .18, 1.0, "iron")
P.pipe([(4.4, -30, -1.2), (4.9, -3, -1.0), (4.9, 3.0, -1.6), (2.6, 4.4, -2.4)], .34)
P = Piece("house7")      # the crooked one, with a bay
body(P, 7, m="stone"); roof(P, 7, 0, 4.6, 7, "slate", .6, 1.6); P.b(-.4, -5.4, .8, 3.6, 6.6, 1.7, "wood"); [P.window(-.4 + s * .85, -7.6, 1.1, 3.6, 1.66, True, False, True, "wood", (1, 3)) for s in (-1, 1)]; P.raw([G(-2.5, -2.1, 1.9), G(1.7, -2.1, 1.9), G(1.2, -.5, 0), G(-2.0, -.5, 0), G(-2.5, -2.1, 0), G(1.7, -2.1, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], "copper"); P.lathe((-.4, -8.7, .7), (0, -1, 0), [(0, 1.8), (.4, 1.6), (1.6, .3), (1.9, .05)], "wood", 12)
rows(P, 7, 2, -15, 5.4, 1.3, 2.2, False, 2, .5, "wood"); stack(P, 2.3, 1.2, -4.6, 5.6, 1.1, 1); P.b(2.9, -11.4, 1.4, .12, .12, 2.6, "iron"); P.b(2.9, -12.5, 2.0, .16, 1.7, 1.4, "teal"); P.bend(1.2, 1.4, 6)

# ================================================================== far off: only their outline counts
P = Piece("far0"); P.b(0, -14, 0, 12, 28, 6, "brick", bev=0); P.b(-2, 3, 0, 1.6, 14, 1.6, "brick", bev=0, taper=.75); P.b(-2, 10.2, 0, 1.7, .5, 1.7, "stone", bev=0); P.b(3.2, 1.2, 0, 4.4, 5, 5, "brick", bev=0); P.lathe((3.2, 3.6, 0), (0, 1, 0), [(0, 2.8), (1.6, 2.2), (2.6, 1.0), (3.6, .1), (5.5, .04)], "copper", 12); rows(P, 12, 4, -4, 5, 1.2, 2, False, 2, .5)
P = Piece("far1")      # a crane that lifts a puppet as big as a house
P.b(0, -12, 0, 9, 24, 6, "brick", bev=0); [P.rod((x, 0, z), (x * .5, 20, z * .5), .22, "iron", 5) for x in (-1.4, 1.4) for z in (-1.2, 1.2)]
for i in range(5): y = i * 4; w = 1.4 * (1 - y / 40); P.rod((-w, y, 1), (w, y + 4, 1), .12, "iron", 4); P.rod((w, y, 1), (-w, y + 4, 1), .12, "iron", 4); P.b(0, y, 0, w * 2.2, .25, 2, "iron", bev=0)
for y in (20, 21.4): P.rod((-7, y, 0), (17, y - (0 if y < 21 else .9), 0), .18, "iron", 5)
[P.rod((-7 + i * 2, 20, 0), (-6 + i * 2, 21.2, 0), .10, "iron", 4) for i in range(12)]; P.rod((0, 25, 0), (16.5, 20.8, 0), .07, "rope", 4); P.rod((0, 25, 0), (-7, 21, 0), .07, "rope", 4); P.rod((0, 20, 0), (0, 25, 0), .2, "iron", 5); P.b(-6.2, 19, 0, 2.4, 2.2, 1.6, "stone", bev=0)
P = Piece("far2"); [P.b(x, y - 15, 0, w, 30, 6, "brick", bev=0) for x, y, w in ((-5, 0, 5), (0, 4, 4), (5, -2, 6))]; roof(P, 5, 0, 3.6, 6, "slate", .3); P.v = [(v[0] - (5 if i > len(P.v) - 1 else 0), v[1], v[2]) for i, v in enumerate(P.v)]; P.lathe((0, 4, 3), (0, 1, 0), [(0, 2.4), (2, 1.5), (6, .3), (8.5, .04)], "slate", 8); P.b(6.8, 4, 0, 1.2, 14, 1.2, "brick", bev=0, taper=.8); P.b(3.6, 2, 0, 1.1, 9, 1.1, "brick", bev=0, taper=.8)
P = Piece("far3")      # the great reel over the roofs, on its trestle
for s in (-1, 1): P.rod((s * 5, 0, s * 1.6), (0, 11, 0), .34, "wood", 6); P.rod((s * 5, 0, -s * 1.6), (0, 11, 0), .34, "wood", 6)
spool(P, (0, 11, -3.4), 6.0, 6.8, "velvet", (0, 0, 1)); P.b(0, -12, 0, 13, 24, 7, "stone", bev=0); P.cornice(-6.5, 6.5, 0, 3.5)
P = Piece("far4")      # the machine that sews: as large as a church
P.b(0, 1.0, 0, 22, 2, 6, "wood"); P.b(0, -11, 0, 20, 22, 6, "brick", bev=0); P.cornice(-10, 10, -.1, 3)
P.b(6.8, 6.4, 0, 4.4, 9, 3.6, "ink", bev=.9); P.b(-1, 10.6, 0, 17, 3.4, 3.2, "ink", bev=1.0); P.b(-8.6, 8.2, 0, 3.2, 5.0, 3.2, "ink", bev=.8); P.rod((-8.6, 6, 0), (-8.6, 2.2, 0), .22, "iron", 6); P.b(-8.6, 2.6, 0, 1.8, .3, 1.6, "iron"); P.lathe((9.1, 9.6, 0), (1, 0, 0), [(0, 1.2), (.3, 2.9), (1.0, 3.0), (1.2, 2.6), (1.2, .5), (1.7, .4)], "gold", 24); spool(P, (1.5, 12.2, 0), 1.3, 3.0, "teal"); [P.tube([(x0, y0, 1.72), ((x0 + x1) / 2, y0 + .9, 1.75), (x1, y1, 1.72)], .13, "gold", 5) for x0, y0, x1, y1 in ((-6, 10.4, -1, 10.6), (-1, 10.6, 4, 10.4), (6, 4, 7.4, 8))]

# ================================================================== what stands on the roofs
P = Piece("chimney"); stack(P, 0, -.3, 0, 3.6, 1.5, 2); P.pipe([(.95, -.2, .3), (.95, 2.3, .3), (.5, 2.6, .3)], .08, "copper", False)
P = Piece("chimney2"); P.lathe((0, -.3, 0), (0, 1, 0), [(0, 1.0), (.4, 1.0), (.5, .85), (5.4, .62), (5.5, .82), (5.9, .86), (6.0, .62), (6.0, .3)], "brick", 16); [P.lathe((0, y, 0), (0, 1, 0), [(0, .84 - y * .035), (.16, .84 - y * .035)], "iron", 16) for y in (1.4, 2.9, 4.3)]
P = Piece("vent"); P.cyl((0, 0, 0), .34, 1.3, "copper", 14); P.lathe((0, 1.2, 0), (0, 1, 0), [(0, .36), (.05, .75), (.18, .75), (.45, .25), (.55, .05)], "copper", 16); P.lathe((0, 0, 0), (0, 1, 0), [(0, .6), (.12, .6), (.2, .36)], "iron", 14); [P.rod((math.cos(a) * .5, .1, math.sin(a) * .5), (math.cos(a) * .7, 1.25, math.sin(a) * .7), .03, "iron", 4) for a in (0, 2.1, 4.2)]
P = Piece("cowl"); P.pipe([(0, 0, 0), (0, 1.5, 0), (-1.0, 1.9, .3)], .30, "copper"); P.lathe((-.9, 1.86, .27), (-1, .3, .3), [(0, .3), (.25, .55), (.32, .55), (.30, .4), (.0, .1)], "gold", 16)
P = Piece("tub"); [P.b(x, 1.2, z, .22, 2.4, .22, "wood") for x in (-1.2, 1.2) for z in (-1.0, 1.0)]; [P.rod((s * 1.2, .1, 1.05), (-s * 1.2, 2.3, 1.05), .07, "iron", 5) for s in (-1, 1)]; P.b(0, 2.45, 0, 3.3, .2, 3.0, "wood"); P.stave(0, 2.55, 0, 1.45, 2.7); P.lathe((0, 5.2, 0), (0, 1, 0), [(0, 1.85), (.08, 1.85), (1.4, .15), (1.6, .04)], "slate", 16); P.pipe([(.9, 2.6, 1.2), (.9, .3, 1.2), (2.4, .3, 1.2)], .11)
P = Piece("skylight"); P.b(0, .35, 0, 4.0, .7, 2.2, "stone"); [P.raw([G(-1.9, .7, s * 1.0), G(1.9, .7, s * 1.0), G(1.9, 1.7, 0), G(-1.9, 1.7, 0)], [(0, 1, 2, 3)], "lit") for s in (1, -1)]; [P.tube([(-1.9 + i * .76, .72, 1.05), (-1.9 + i * .76, 1.74, 0)], .05, "iron", 4) for i in range(6)]; P.tube([(-2, 1.74, 0), (2, 1.74, 0)], .09, "copper", 6); [P.raw([G(s * 1.92, .7, 1), G(s * 1.92, .7, -1), G(s * 1.92, 1.7, 0)], [(0, 1, 2)], "stone") for s in (-1, 1)]
P = Piece("reel"); spool(P, (0, 0, 0), 1.0, 2.2); P.tube([(.72, .5, .5), (1.3, .1, .8), (2.0, .04, .7), (2.7, .05, 1.0)], .035, "velvet", 4)
P = Piece("reels"); spool(P, (-1.1, 0, 0), .75, 1.7, "teal"); spool(P, (.6, .75, .1), .75, 1.5, "gold", (0, 0, 1)); spool(P, (-.2, 1.72, -.1), .5, 1.1, "velvet"); P.b(-.6, 1.66, 0, 1.6, .1, 1.4, "wood")
P = Piece("crane"); P.b(0, .3, 0, 1.6, .6, 1.6, "iron"); P.rod((0, .5, 0), (0, 5.2, 0), .2, "wood", 8); P.tube([(-.8, 4.6, 0), (3.6, 6.4, 0)], [.18, .11], "wood", 7); P.rod((0, 2.6, 0), (2.0, 5.7, 0), .10, "wood", 6); P.lathe((3.5, 6.2, -.12), (0, 0, 1), [(0, .3), (.08, .22), (.16, .22), (.24, .3)], "gold", 14); P.rod((3.78, 6.2, 0), (3.78, 3.4, 0), .035, "rope", 4); P.b(3.78, 2.7, 0, 1.3, 1.2, 1.1, "wood"); P.tube([(3.2, 3.2, 0), (3.78, 3.6, 0), (4.36, 3.2, 0)], .035, "rope", 4); P.lathe((-.5, 1.4, .3), (0, 0, 1), [(0, .5), (.1, .5), (.12, .3), (.5, .3), (.52, .5), (.62, .5)], "gold", 14)
P = Piece("pipes"); P.pipe([(-4, 0, 0), (-4, 1.3, 0), (3.4, 1.3, 0), (3.4, 0, 0)], .20); P.pipe([(-3.3, 0, .3), (-3.3, .75, .3), (4.2, .75, .3), (4.2, 0, .3)], .12, "teal"); P.lathe((-.4, 1.5, 0), (0, 1, 0), [(0, .07), (.35, .07)], "iron", 6); P.ringlathe((1.4, 1.3, .30), [(0, .30), (.05, .34), (.1, .30), (.05, .26)], "velvet", 16); [P.rod((1.4, 1.3, .35), (1.4 + math.cos(a) * .3, 1.3 + math.sin(a) * .3, .35), .025, "iron", 4) for a in (0, 1.57, 3.14, 4.71)]; [P.b(x, .5, 0, .16, 1.0, .5, "iron") for x in (-1.8, .6, 2.6)]
P = Piece("line"); [P.rod((s * 3.6, 0, 0), (s * 3.6, 2.6, 0), .07, "wood", 6) for s in (-1, 1)]; P.tube([(-3.6 + i * .72, 2.5 - .35 * math.sin(i / 10 * math.pi), 0) for i in range(11)], .02, "rope", 4)
for i, (x, m) in enumerate(((-2.6, "cloth"), (-1.5, "velvet"), (-.2, "porcelain"), (1.2, "teal"), (2.4, "cloth"))): y = 2.42 - .35 * math.sin((x + 3.6) / 7.2 * math.pi); P.sheet([[(x - .42 + k * .21 + .05 * j * math.sin(k), y - j * .30, .08 * math.sin(k * 1.7 + i) * (.4 + j * .3)) for k in range(5)] for j in range(4)], .03, m, 0)
P = Piece("needle"); P.tube([(0, 0, 0), (.4, 5.2, 0), (.62, 8.0, 0)], [.05, .16, .13], "iron", 8); P.sheet([[(.62 + math.cos(a) * r, 8.4 + math.sin(a) * r * 2.4, z) for a in [i * tau / 16 for i in range(16)]] for r, z in ((.2, .08), (.32, .1), (.32, -.1), (.2, -.08))], .02, "iron", 0, closed=True); P.tube([(.62, 8.5, 0), (1.2, 7.4, .3), (1.0, 5.6, .5), (1.7, 3.6, .4), (1.5, 1.4, .6), (2.4, .1, .7)], .05, "velvet", 5); P.lathe((0, 0, 0), (0, 1, 0), [(0, 1.5), (.35, 1.75), (.9, 1.5), (1.2, .8), (1.3, .1)], "velvet", 18); [P.tube([(math.cos(a) * 1.72, .35, math.sin(a) * 1.72), (math.cos(a) * 1.2, 1.05, math.sin(a) * 1.2), (0, 1.32, 0)], .05, "gold", 4) for a in [i * tau / 8 for i in range(8)]]
P = Piece("shears")      # stuck in the roof like a sword
for s in (-1, 1): P.sheet([[(s * lerp(.12, .55, j / 6) - s * .1, 4.4 - j * .72, .05 * s + .05), (s * lerp(.12, .55, j / 6) + s * lerp(.42, .10, j / 6), 4.4 - j * .72, .05 * s - .02)] for j in range(7)][::s], .07, "iron", .015); P.tube([(s * .15, 4.5, 0), (-s * .5, 5.4, .05), (-s * .9, 6.0, .05)], .16, "gold", 7); P.ringlathe((-s * 1.15, 6.75, 0), [(0, .60), (.14, .74), (0, .88), (-.14, .74)], "gold", 20)
P.lathe((0, 4.45, -.14), (0, 0, 1), [(0, .24), (.3, .24), (.36, .1)], "gold", 12)
P = Piece("gear"); gear(P, (0, 0, 0), 1.0, 18, "gold", .28)
P = Piece("gear2"); gear(P, (0, 0, 0), 1.0, 26, "iron", .16, 6, "gold")
P = Piece("fan"); P.lathe((0, 0, -.1), (0, 0, 1), [(0, .2), (.3, .2), (.4, .06)], "gold", 14); [P.sheet([[(math.cos(a + k * .30) * r, math.sin(a + k * .30) * r, .12 - .10 * k) for k in range(4)] for r in (.2, .55, .92)], .03, "teal", 0) for a in [i * tau / 5 for i in range(5)]]
P = Piece("hoop"); P.ringlathe((0, 0, 0), [(-.2, 1.0), (.2, 1.0), (.24, 1.12), (-.24, 1.12)], "iron", 28); [P.b(0, 0, -.25, 2.1 if i else .1, .1 if i else 2.1, .1, "iron", bev=0) for i in range(2)]

# ================================================================== the wall under his feet: four metres of house front, y = 0 the edge he runs on
def face(name, kind):
    P = Piece(name); P.b(0, -9, -.15, 4.0, 18, .30, "brick", bev=0); P.b(-1.86, -9, .12, .5, 18, .32, "stone"); P.cornice(-2, 2, -.16, .05, "stone", .34); P.b(0, -5.6, .10, 4.0, .26, .26, "stone")
    if kind == 0: P.window(.2, -4.6, 1.5, 1.7, 0, True, True); P.window(.2, -9.6, 1.5, 2.4, 0, False, False)
    if kind == 1: P.window(.2, -4.6, 1.5, 1.7, 0, False, True); P.window(.2, -9.6, 1.5, 2.4, 0, True, False); P.pipe([(1.62, -18, .34), (1.62, -2.2, .34), (1.62, -1.2, .5)], .13); [P.b(1.62, y, .2, .42, .12, .36, "iron") for y in (-3.4, -7.4, -11.4)]
    if kind == 2: P.b(.2, -3.4, .06, 2.3, 2.4, .2, "wood"); [P.b(.2, -4.45 + i * .36, .20, 2.0, .14, .3, "wood", (28, 0, 0), .02) for i in range(6)]; P.pipe([(-1.2, -2.0, .4), (.9, -2.0, .4), (.9, -8, .4)], .12, "teal"); P.window(.2, -9.6, 1.5, 2.4, 0, True, False)
    if kind == 3:      # a shop: striped awning, a sign on an arm
        P.b(.2, -4.0, .05, 2.6, 2.6, .16, "wood"); P.fan([(-.95, -5.2, .15), (1.35, -5.2, .15), (1.35, -3.3, .15), (-.95, -3.3, .15)], "lit"); [P.b(-.95 + i * .575, -4.25, .2, .07, 1.9, .08, "wood", bev=0) for i in range(5)]; P.sheet([[(-1.4 + 3.2 * k / 12, -2.5 - .22 * j, .15 + .36 * j) for k in range(13)] for j in range(4)], .05, "cloth", 0); [P.lathe((-1.27 + i * .267 * 2, -3.2, 1.22), (0, 0, 1), [(0, .26), (.04, .26)], "cloth", 10) for i in range(6)]; P.window(.2, -9.6, 1.5, 2.4, 0, True, False)
for i in range(4): face("face%d" % i, i)
P = Piece("deck"); P.b(0, -1.6, -2.6, 4.0, 3.1, 5.2, "stone", bev=0); P.b(0, -.05, -2.6, 4.0, .1, 5.2, "copper", bev=0); [P.b(x, .03, -2.6, .09, .12, 5.2, "copper", bev=0) for x in (-1.9, -.65, .65)]
P = Piece("edge")      # four metres of the lip itself: stone slabs with a worn nose
for i in range(4): P.b(-1.5 + i, -.10, .05, .97, .22, .36 + .03 * (i % 2), "stone", bev=.05)
P = Piece("parapet"); P.b(0, .42, 0, 4.0, .84, .34, "brick", bev=0); P.b(0, .92, 0, 4.1, .18, .52, "stone"); P.b(-1.8, .6, 0, .55, 1.2, .55, "stone"); P.lathe((-1.8, 1.2, 0), (0, 1, 0), [(0, .24), (.05, .32), (.12, .15), (.3, .26), (.5, .24), (.62, .05)], "stone", 12)

# ================================================================== behind the stage and in the hall
P = Piece("rack")      # shelves of reels up to the ceiling
for x in (-5, 0, 5): P.b(x, 7.5, 0, .4, 15, 1.9, "wood")
cols = ["velvet", "teal", "gold", "cloth", "copper", "porcelain"]
for j in range(5):
    P.b(0, .4 + j * 3.1, 0, 10.6, .24, 2.1, "wood")
    for i in range(7):
        if R.random() < .82: x = -4.2 + i * 1.4 + (.0 if i < 4 else .15); spool(P, (x, .52 + j * 3.1, .1), .52 + .12 * R.random(), 1.3 + R.random() * .8, cols[(i * 2 + j * 3) % 6], (0, 1, 0), 10, .34)
P.cornice(-5.4, 5.4, 15.4, 1.0, "wood", .5)
P = Piece("balcony")      # a box for guests who never came
P.lathe((0, -1.5, 0), (0, 1, 0), [(-1.9, .1), (-1.7, .5), (-.8, 1.4), (0, 2.6), (.3, 2.9), (.5, 2.9), (.55, 2.6)], "gold", 28); P.lathe((0, -1.0, 0), (0, 1, 0), [(0, 2.62), (1.3, 2.72), (1.32, 2.95), (1.55, 2.98), (1.58, 2.4)], "velvet", 28); [P.lathe((math.cos(a) * 2.72, -.35, math.sin(a) * 2.72), (math.cos(a), 0, math.sin(a)), [(0, .34), (.08, .30), (.12, .1)], "gold", 10) for a in [math.pi * i / 6 for i in range(7)]]
for s in (-1, 1): P.lathe((s * 2.3, .4, .2), (0, 1, 0), [(0, .3), (.2, .2), (4.6, .17), (4.8, .32), (5.1, .34)], "gold", 12); P.sheet([[(s * (2.4 - 1.5 * (1 - (j / 8) ** .6) * (k / 7)), 5.4 - j * .62, .25 + .10 * math.sin(k * 2.6)) for k in range(8)] for j in range(9)][::s], .05, "velvet", 0)
P.b(0, 5.6, 0, 5.8, .5, 1.6, "gold"); P.fan([(-2.2, .4, -.6), (2.2, .4, -.6), (2.2, 5.4, -.6), (-2.2, 5.4, -.6)], "ink"); P.sheet([[(-2.6 + 5.2 * k / 16, 5.3 - j * .3 - .55 * j / 3 * abs(math.sin(k / 16 * math.pi * 3)), .75 + .06 * math.sin(k * 2.0)) for k in range(17)] for j in range(4)], .05, "velvet", 0)
P = Piece("column"); P.lathe((0, 0, 0), (0, 1, 0), [(0, 1.5), (.7, 1.5), (.8, 1.25), (1.3, 1.25), (1.5, 1.0), (13.0, .88), (24, .82), (24.3, 1.2), (24.9, 1.3), (25.0, .9), (26, .9)], "stone", 20); [P.tube([(math.cos(a + y * .20) * .97, 1.6 + y, math.sin(a + y * .20) * .97) for y in [k * .9 for k in range(25)]], .085, "gold", 5) for a in (0, math.pi)]; P.lathe((0, 7, 0), (0, 1, 0), [(0, 1.0), (.1, 1.2), (.5, 1.2), (.6, 1.0)], "gold", 20)
P = Piece("curtain")      # velvet that is tied back, with a gold hem
def cl(u, v): w = 1 - .62 * smooth(.0, .62, v) + .42 * smooth(.62, 1.0, v); return (3.2 * (u * w), -v * 22, .42 * math.sin(u * 34) * (.5 + .5 * v) + .2)
P.sheet([[cl(k / 40, j / 14) for k in range(41)] for j in range(15)], .08, "velvet", 0); P.tube([cl(k / 40, 1.0) for k in range(41)], .13, "gold", 5); [P.tube([cl(k / 40, 1.0), (cl(k / 40, 1.0)[0], -22.5, cl(k / 40, 1.0)[2])], [.07, .04], "gold", 4) for k in range(0, 41, 2)]; P.tube([(-.3, -13.4, .5), (.6, -13.8, .75), (1.4, -13.3, .5)], .2, "gold", 7); P.lathe((-.3, -14.8, .4), (0, 1, 0), [(0, .28), (.9, .16), (1.1, .24), (1.3, .1)], "gold", 10)
P = Piece("swag")      # what hangs over a stage: 8 m of it
def sw(u, v): return (-4 + 8 * u, -.4 - v * (1.4 + 2.4 * math.sin(u * math.pi) ** 1.0), .5 + .22 * math.sin(u * 24 + v * 3) + .5 * v)
P.sheet([[sw(k / 36, j / 7) for k in range(37)] for j in range(8)], .06, "velvet", 0); P.tube([sw(k / 36, 1) for k in range(37)], .12, "gold", 5); [P.tube([sw(k / 36, 1), (sw(k / 36, 1)[0], sw(k / 36, 1)[1] - .55, sw(k / 36, 1)[2])], [.07, .04], "gold", 4) for k in range(37)]; P.b(0, -.2, .4, 8.1, .5, .6, "gold"); P.lathe((-4, -.6, .8), (0, 0, 1), [(0, .55), (.2, .55), (.3, .3)], "gold", 14)
P = Piece("shell"); P.lathe((0, -.25, 0), (0, 0, 1), [(0, .12), (.1, .3), (.2, .42), (.24, .42), (.2, .3)], "gold", 12); P.lathe((0, -.22, .2), (0, 0, 1), [(0, .2), (.08, .16), (.12, .05)], "lit", 10)
P = Piece("doll0"); puppet(P, "velvet", 0, 1.0, 1)
P = Piece("doll1"); puppet(P, "teal", 1, .9, -1)
P = Piece("doll2"); puppet(P, "cloth", 2, 1.1, 0)
P = Piece("loom")      # the wall machine: drums, rods, a great wheel's bed
P.b(0, 1.0, 0, 9, 2.0, 2.4, "wood"); [P.b(x, 5, 0, .6, 8, 1.2, "iron") for x in (-4, 4)]; P.b(0, 9.2, 0, 9.4, .7, 1.6, "iron"); [P.lathe((-3.7, y, .3), (1, 0, 0), [(0, .5), (.2, .8), (.4, .55), (7.0, .55), (7.2, .8), (7.4, .5)], m, 16) for y, m in ((3.4, "wood"), (7.2, "gold"))]; [P.rod((-3.0 + i * .30, 3.8, .75), (-3.0 + i * .30, 7.0, .75), .022, ["velvet", "rope", "teal"][i % 3], 4) for i in range(21)]; P.b(0, 5.2, .9, 7.0, .3, .3, "gold"); P.lathe((4.4, 5, 0), (1, 0, 0), [(0, .4), (.1, 1.7), (.4, 1.75), (.5, 1.4), (.5, .3)], "gold", 24); P.cornice(-4.7, 4.7, 10.0, .8, "wood", .3)
P = Piece("batten"); P.tube([(-6, 0, 0), (6, 0, 0)], .11, "iron", 7); [P.rod((x, 0, 0), (x, 16, 0), .03, "rope", 4) for x in (-5, 0, 5)]; [(P.lathe((x, -.95, 0), (0, 1, 0), [(0, .52), (.1, .5), (.55, .3), (.8, .16)], "copper", 12), P.lathe((x, -.98, 0), (0, 1, 0), [(0, .42), (.05, .42)], "lit", 12)) for x in (-4, -1.3, 1.3, 4)]
P = Piece("crate"); P.b(0, .7, 0, 1.8, 1.4, 1.4, "wood", bev=.02); [P.b(x, .7, .74, .18, 1.42, .1, "plank") for x in (-.8, .8)]; [P.b(0, y, .74, 1.8, .18, .1, "plank") for y in (.1, 1.3)]; P.b(0, .7, .74, 1.9, .16, .08, "plank", (0, 0, 36), 0)
P = Piece("side")      # the flank of a wagon, four metres, y = 0 its floor
P.b(0, -1.12, 0, 3.94, 1.5, .10, "teal"); [P.b(-1.5 + i * 1.0, -1.12, .07, .9, 1.3, .06, "teal", bev=.03) for i in range(4)]; P.b(0, -.36, .10, 4.0, .16, .14, "gold"); P.b(0, -1.94, .10, 4.0, .18, .16, "iron"); [P.b(x, -1.12, .12, .15, 1.6, .16, "iron") for x in (-2.0, 0, 2.0)]; P.lathe((1.0, -1.12, .10), (0, 0, 1), [(0, .40), (.06, .40), (.08, .28), (.03, .26), (.03, .02)], "gold", 18)
for x in (-2.0, 0, 2.0): [P.rivet((x, y, .2), (0, 0, 1), "gold", .05) for y in (-.6, -1.1, -1.6)]
P = Piece("wheel"); P.ringlathe((0, 0, 0), [(-.12, .50), (.12, .50), (.14, .58), (.02, .60), (-.14, .56)], "iron", 24); [P.tube([(0, 0, .02), (math.cos(a) * .52, math.sin(a) * .52, .02)], .045, "gold", 5) for a in [i * tau / 8 for i in range(8)]]; P.lathe((0, 0, -.1), (0, 0, 1), [(0, .15), (.25, .15), (.3, .05)], "gold", 12)

# ================================================================== 5.0: what tells of the town and of its king, and wood where iron stood
def cut(P, pts, z, m, t=.10):      # a shape sawn out of a board
    n = len(pts); P.raw([G(x, y, z) for x, y in pts] + [G(x, y, z - t) for x, y in pts], [tuple(range(n))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], m)
def disc(P, x, y, z, r, m, k=1.0, a0=0, a1=tau, n=20): P.fan([(x + math.cos(a0 + (a1 - a0) * i / n) * r, y + math.sin(a0 + (a1 - a0) * i / n) * r * k, z) for i in range(n if a1 - a0 > 6.2 else n + 1)], m)
def mask(P, x, y, z, s, m="porcelain"):      # the face of the town: half of it laughs
    P.lathe((x, y, z), (0, 0, 1), [(0, .52 * s), (.12 * s, .50 * s), (.22 * s, .34 * s), (.27 * s, .05 * s)], m, 20)
    for q in (-1, 1): P.lathe((x + q * .19 * s, y + .10 * s, z + .20 * s), (0, 0, 1), [(0, .11 * s), (.05 * s, .07 * s)], "ink", 9); P.tube([(x + q * .32 * s, y + .27 * s, z + .2 * s), (x + q * .10 * s, y + .30 * s, z + .26 * s)], .025 * s, "ink", 4)
    P.tube([(x + (i / 6 - .5) * .52 * s, y - .16 * s - .12 * s * math.sin(i / 6 * math.pi), z + .23 * s) for i in range(7)], .035 * s, "velvet", 5)
def crown(P, x, y, z, w, h, m="gold"): P.fan([(x - w / 2, y, z), (x + w / 2, y, z), (x + w * .56, y + h, z), (x + w * .28, y + h * .5, z), (x, y + h * 1.15, z), (x - w * .28, y + h * .5, z), (x - w * .56, y + h, z)], m)
P = Piece("gate")      # a leaf of the theatre's door: four wide, six high, front at z = 0, y = 0 its foot
P.b(0, 3, -.12, 4, 6, .24, "velvet", bev=0); [P.b(x, 3, .02, .42, 6, .30, "wood", bev=.03) for x in (-1.80, 1.80)]; [P.b(0, y, .03, 3.3, .34, .28, "wood", bev=.03) for y in (.17, 5.83)]
[P.tube([(sx * 1.45, .5, .06), (sx * 1.45, 5.5, .06)], .06, "gold", 5) for sx in (-1, 1)]; [P.tube([(-1.45, y, .06), (1.45, y, .06)], .06, "gold", 5) for y in (.5, 5.5)]
for i in range(4): P.tube([(-1.45 + .725 * i, .5, .03), (-.72 + .725 * i, 1.6 if i % 2 else 1.3, .05), (-1.45 + .725 * (i + 1), .5, .03)], .035, "gold", 4)
P.lathe((0, 3.4, .0), (0, 0, 1), [(0, 1.02), (.1, 1.02), (.16, .88), (.08, .82), (.08, .02)], "gold", 26); mask(P, 0, 3.4, .1, 1.35); [P.rivet((sx * 1.8, y, .18), (0, 0, 1), "gold", .07) for sx in (-1, 1) for y in (.5, 1.75, 3, 4.25, 5.5)]
P = Piece("pilaster")      # the carved frame of the stage: three wide, twelve high
P.b(0, 6, -.2, 3.0, 12, .5, "wood", bev=0); P.b(0, 6, .08, 2.0, 11.2, .12, "teal", bev=.03); [P.b(sx * 1.25, 6, .14, .34, 12, .34, "gold", bev=.06) for sx in (-1, 1)]; P.b(0, .35, .2, 3.3, .7, .7, "wood"); P.b(0, .78, .24, 3.4, .16, .8, "gold"); P.b(0, 11.6, .2, 3.3, .5, .7, "gold")
for i in range(3): y = 2.6 + i * 3.1; P.tube([(math.sin(a) * .72, y + 1.1 * math.cos(a) * (1 if a < math.pi else 1), .16) for a in [k * tau / 18 for k in range(19)]], .055, "gold", 5); P.lathe((0, y - 1.5, .12), (0, 0, 1), [(0, .26), (.14, .18), (.18, .03)], "gold", 10)
mask(P, 0, 8.8, .14, 1.25); mask(P, 0, 2.6, .14, 1.0, "gold"); spool(P, (0, 5.1, .30), .34, 1.1, "velvet", (0, 1, 0), 12, .06)
P = Piece("beam")      # eight metres of old wood, y = 0 its middle: what carries the ropes
P.b(0, 0, 0, 8, .8, .7, "wood", bev=.05); P.b(0, -1.5, 0, 8, .5, .5, "wood", bev=.05); [P.rod((-4 + i * 2, -.3 if i % 2 else -1.4, .1), (-2 + i * 2, -1.4 if i % 2 else -.3, .1), .13, "plank", 6) for i in range(4)]; [P.b(x, -.7, .02, .22, 1.9, .76, "iron", bev=0) for x in (-3.8, 0, 3.8)]; [P.rivet((x, y, .42), (0, 0, 1), "gold", .06) for x in (-3.8, 0, 3.8) for y in (.1, -1.5)]
P = Piece("mast")      # eight metres of a post, y = 0 its foot
P.lathe((0, 0, 0), (0, 1, 0), [(0, .48), (8, .44)], "wood", 12); [P.lathe((0, y, 0), (0, 1, 0), [(0, .53), (.18, .53)], "iron", 12) for y in (.3, 4.0, 7.4)]; P.tube([(math.sin(a) * .54, 1.4 + a * .045, math.cos(a) * .54) for a in [k * .55 for k in range(36)]], .06, "rope", 5)
P = Piece("catwalk")      # four metres of a board to stand on, y = 0 the top: planks, a gold lip, a fringe
[P.b(-1.75 + i * .5, -.09, -.6, .47, .18, 3.3, "plank", bev=.02) for i in range(8)]; P.b(0, -.14, 1.12, 4.0, .30, .14, "gold", bev=.03); P.b(0, -.26, -.6, 4.0, .16, .3, "iron", bev=0)
def fr(u, v): return (-2 + 4 * u, -.28 - v * (.34 + .30 * abs(math.sin(u * math.pi * 4))), 1.10 + .04 * math.sin(u * 60))
P.sheet([[fr(k / 32, j / 2) for k in range(33)] for j in range(3)], .03, "teal", 0); P.tube([fr(k / 32, 1) for k in range(33)], .035, "gold", 4)
def bill(name):
    P = Piece(name); P.b(0, 0, -.02, 2.5, 3.5, .06, "wood", bev=0); P.fan([(-1.12, -1.6, .03), (1.10, -1.63, .03), (1.13, 1.6, .03), (-1.1, 1.62, .03)], "porcelain"); return P
P = bill("bill0")      # THE KING, tonight: his face
P.fan([(-1.0, -1.05, .04), (1.0, -1.05, .04), (1.0, 1.5, .04), (-1.0, 1.5, .04)], "velvet"); [P.fan([(0, .2, .05), (math.cos(a) * 1.0, max(-1.05, min(1.5, .2 + math.sin(a) * 1.5)), .05), (math.cos(a + .2) * 1.0, max(-1.05, min(1.5, .2 + math.sin(a + .2) * 1.5)), .05)], "gold") for a in [i * tau / 12 for i in range(12)]]
disc(P, 0, -.05, .06, .56, "porcelain", 1.15); crown(P, 0, .42, .07, 1.0, .62); [disc(P, s * .21, .08, .075, .08, "ink") for s in (-1, 1)]; [P.fan([(0, -.22, .08), (s * .52, -.12, .08), (s * .60, .02, .08), (s * .36, -.30, .08)][::s], "ink") for s in (-1, 1)]; P.fan([(-.7, -1.42, .04), (.7, -1.42, .04), (.7, -1.22, .04), (-.7, -1.22, .04)], "ink")
P = bill("bill1")      # a hand over a town
P.fan([(-1.0, -1.05, .04), (1.0, -1.05, .04), (1.0, 1.5, .04), (-1.0, 1.5, .04)], "teal"); disc(P, .3, .5, .05, .5, "gold"); P.fan([(-.55, 1.0, .065), (.45, 1.0, .065), (.6, 1.5, .065), (-.7, 1.5, .065)], "porcelain"); [P.fan([(-.55 + i * .26, .45 + .1 * (i % 2), .065), (-.37 + i * .26, .45 + .1 * (i % 2), .065), (-.35 + i * .26, 1.0, .065), (-.57 + i * .26, 1.0, .065)], "porcelain") for i in range(4)]
for i, (x, h) in enumerate(((-.8, .5), (-.45, .8), (-.05, .55), (.35, .95), (.75, .6))): P.fan([(x - .17, -1.05, .06), (x + .17, -1.05, .06), (x + .17, -1.05 + h, .06), (x, -.85 + h, .06), (x - .17, -1.05 + h, .06)], "ink"); P.fan([(x - .008, -.9 + h, .062), (x + .008, -.9 + h, .062), (x + .008, .5, .062), (x - .008, .5, .062)], "porcelain")
P.fan([(-.8, -1.42, .04), (.5, -1.42, .04), (.5, -1.22, .04), (-.8, -1.22, .04)], "velvet")
P = bill("bill2")      # wanted: a small one in blue with a red scarf
P.fan([(-1.0, -.7, .04), (1.0, -.7, .04), (1.0, 1.2, .04), (-1.0, 1.2, .04)], "cloth"); disc(P, 0, .30, .05, .52, "glass", 1.1); disc(P, .1, .26, .06, .33, "ink", 1.1); [disc(P, .1 + s * .13, .28, .07, .07, "porcelain", 1.4) for s in (-1, 1)]; P.fan([(-.6, -.32, .06), (.55, -.32, .06), (.6, -.12, .06), (-.55, -.1, .06)], "velvet"); P.fan([(-.6, -.32, .058), (-.3, -.3, .058), (-.8, -.66, .058)], "velvet"); [P.fan([(-w, y, .04), (w, y, .04), (w, y + .14, .04), (-w, y + .14, .04)], "ink") for w, y in ((.8, -1.0), (.55, -1.35), (.7, 1.32))]
P = Piece("bunting"); py = lambda x: -1.1 * math.sin((x + 4) / 8 * math.pi); P.tube([(-4 + i * .5, py(-4 + i * .5), 0) for i in range(17)], .03, "rope", 4)
for i in range(11): x = -3.7 + i * .74; y = py(x); P.sheet([[(x - .27, y, 0), (x + .27, py(x + .27), 0)], [(x - .13, y - .42, .06), (x + .13, y - .42, .06)], [(x - .01, y - .78, .02), (x + .01, y - .78, .02)]], .02, ["velvet", "gold", "teal", "porcelain"][i % 4], 0)
P = Piece("vane")      # a weathercock with a crown and strings; y = 0 where it turns
P.rod((0, -1.8, 0), (0, .3, 0), .06, "iron", 6); P.tube([(-1.1, 0, 0), (1.1, 0, 0)], .045, "gold", 5); cut(P, [(1.1, -.22), (1.6, 0), (1.1, .22)], .04, "gold", .08); cut(P, [(-1.5, -.25), (-1.0, 0), (-1.5, .25), (-1.25, 0)], .04, "gold", .08); cut(P, [(-.45, .35), (.10, .28), (.42, .62), (.5, 1.05), (.78, 1.15), (.5, 1.32), (.3, 1.42), (.05, .92), (-.3, .80), (-.72, 1.25), (-.80, .7)], .04, "copper", .08); cut(P, [(.14, 1.40), (.5, 1.38), (.55, 1.7), (.40, 1.55), (.32, 1.75), (.23, 1.55), (.10, 1.72)], .05, "gold", .1)
P = Piece("statue")      # the king in stone, holding small ones by their threads
P.b(0, .8, 0, 2.8, 1.6, 2.4, "stone"); P.cornice(-1.4, 1.4, 1.75, 1.2, "stone", .25, False); P.lathe((0, 1.7, 0), (0, 1, 0), [(0, .95), (.5, .80), (1.9, .62), (2.6, .82), (2.9, .55), (3.05, .30)], "stone", 14); P.lathe((0, 4.7, 0), (0, 1, 0), [(0, .28), (.2, .46), (.8, .50), (1.15, .36)], "stone", 14); P.lathe((0, 5.7, 0), (0, 1, 0), [(0, .46), (.2, .48), (.5, .62), (.48, .44), (.2, .3)], "gold", 8)
[P.tube([(s * .16, 5.0, .5), (s * .5, 4.98, .46), (s * .66, 5.16, .30)], [.09, .07, .02], "stone", 6) for s in (-1, 1)]; [P.tube([(s * .7, 4.2, 0), (s * 1.5, 4.0, .3), (s * 2.0, 4.8, .7)], [.28, .22, .16], "stone", 8) for s in (-1, 1)]
for s in (-1, 1): [P.rod((s * 2.0 + q * .28, 4.8, .8), (s * 2.0 + q * .28, 3.2 - abs(q) * .3, .8), .02, "rope", 4) for q in (-1, 0, 1)]; [(P.lathe((s * 2.0 + q * .5, 2.3, .8), (0, 1, 0), [(0, .16), (.35, .12), (.42, .05)], ["velvet", "teal", "cloth"][(q + s) % 3], 8), P.lathe((s * 2.0 + q * .5, 2.8, .8), (0, 0, 1), [(-.1, .05), (0, .13), (.1, .05)], "porcelain", 8), P.rod((s * 2.0 + q * .5, 2.9, .8), (s * 2.0 + q * .28, 4.8, .8), .015, "rope", 4)) for q in (-1, 1)]
P = Piece("sea")      # a board of waves, eight metres: somebody turns a handle and it goes to and fro
W_ = [(-4 + i * .25, .9 + .55 * abs(math.sin((i * .25) * math.pi / 2.0)) ** .7 + .12 * math.sin(i * 1.3)) for i in range(33)]; cut(P, [(-4, -2.5), (4, -2.5)] + W_[::-1], 0, "teal", .12); [P.tube([(x, y - .05 - k * .5, .04) for x, y in W_], .07 - k * .015, "porcelain" if k == 0 else "glass", 4) for k in range(3)]
for x in (-2, 2): P.tube([(x + .55 * math.cos(a) * (1 - a / 9), 1.25 + .5 * math.sin(a) * (1 - a / 9), .06) for a in [k * .45 for k in range(13)]], .06, "porcelain", 4)
P = Piece("cloud")      # sawn out, painted, on two ropes; hangs from y = 0
pts = []
for cx, cy, r, a0, a1 in ((-2.6, -7.2, .9, 200, 80), (-1.2, -6.5, 1.3, 170, 50), (.8, -6.3, 1.5, 150, 30), (2.5, -7.0, 1.1, 120, -20)): pts += [(cx + math.cos(math.radians(lerp(a0, a1, i / 7))) * r, cy + math.sin(math.radians(lerp(a0, a1, i / 7))) * r) for i in range(8)]
pts = pts[::-1]; cut(P, [(-3.4, -7.9), (3.4, -7.9)] + pts, 0, "porcelain", .12); [P.tube([(x, y, .03) for x, y in pts], .07, "gold", 4)]; P.fan([(-3.0, -7.75, .02), (3.0, -7.75, .02), (2.2, -7.2, .02), (0, -7.0, .02), (-2.2, -7.3, .02)], "glass"); [P.rod((x, 0, -.05), (x, -5.6, -.05), .05, "rope", 4) for x in (-1.3, 1.1)]; P.v = [(v[0], v[1], v[2]) for v in P.v]
def guest(name, dress, hat):      # who sits in the boxes: down to the belt, a thread from the head
    P = Piece(name); P.lathe((0, 0, 0), (0, 1, 0), [(0, .52), (.5, .44), (.95, .56), (1.15, .40), (1.22, .16)], dress, 12); P.lathe((0, 1.2, 0), (0, 1, 0), [(0, .13), (.1, .26), (.4, .33), (.68, .26), (.8, .06)], "porcelain", 14); P.rod((0, 1.9, 0), (0, 9, 0), .022, "rope", 4)
    [P.lathe((s * .12, 1.62, .26), (0, 0, 1), [(0, .07), (.05, .04)], "ink", 8) for s in (-1, 1)]; P.tube([(-.13, 1.42, .28), (0, 1.36, .31), (.13, 1.42, .28)], .025, "velvet", 4); [P.tube([(s * .5, .98, 0), (s * .62, .45, .35), (s * .30, .60, .62)], [.13, .11, .09], dress, 7) for s in (-1, 1)]; [P.lathe((s * .26, .62, .66), (0, 0, 1), [(-.1, .05), (0, .13), (.1, .05)], "porcelain", 8) for s in (-1, 1)]; P.tube([(math.cos(a) * .30, 1.17, math.sin(a) * .30) for a in [k * tau / 14 for k in range(15)]], .08, "porcelain", 5)
    if hat == 0: P.lathe((0, 1.92, 0), (0, 1, 0), [(0, .50), (.05, .50), (.08, .28), (.62, .32), (.64, .05)], "ink", 14); P.lathe((0, 2.0, 0), (0, 1, 0), [(0, .30), (.12, .30)], "velvet", 14)
    if hat == 1: P.lathe((0, 1.75, -.05), (0, 1, 0), [(0, .36), (.35, .48), (.85, .34), (1.05, .10)], "cloth", 12); [P.lathe((s * .36, 1.75, 0), (0, 1, 0), [(-.18, .05), (0, .17), (.18, .05)], "cloth", 8) for s in (-1, 1)]; P.lathe((0, 2.4, .36), (0, 0, 1), [(0, .12), (.06, .03)], "velvet", 8)
    if hat == 2: P.tube([(-.6, 1.98, .1), (0, 2.32, .05), (.6, 1.98, .1)], [.05, .24, .05], "teal", 8); P.tube([(.1, 2.2, 0), (.45, 2.75, -.1), (.9, 2.7, -.1)], [.05, .10, .02], "velvet", 6)
guest("guest0", "ink", 0); guest("guest1", "velvet", 1); guest("guest2", "gold", 2); guest("guest3", "teal", 0)
P = Piece("bird")      # folded from a sheet of paper; x = to its wing tips
P.raw([G(0, .10, .42), G(0, -.10, .05), G(0, .02, -.55), G(-.10, .06, 0), G(.10, .06, 0), G(0, .20, .30)], [(0, 3, 1), (0, 1, 4), (3, 2, 1), (1, 2, 4), (0, 5, 3), (0, 4, 5), (3, 5, 4), (3, 4, 2)], "porcelain"); [P.raw([G(s * .06, .06, .18), G(s * .06, .06, -.16), G(s * .52, .10, -.16), G(s * .86, .08, -.34), G(s * .50, .10, .10)], [(0, 1, 2, 4) if s > 0 else (4, 2, 1, 0), (4, 2, 3) if s > 0 else (3, 2, 4)], "porcelain") for s in (-1, 1)]; [P.raw([G(s * .06, .055, .18), G(s * .06, .055, -.16), G(s * .52, .095, -.16), G(s * .86, .075, -.34), G(s * .50, .095, .10)], [(4, 2, 1, 0) if s > 0 else (0, 1, 2, 4), (3, 2, 4) if s > 0 else (4, 2, 3)], "cloth") for s in (-1, 1)]
def sign(name): P = Piece(name); P.b(0, 0, .9, .14, .14, 1.9, "iron", bev=0); P.tube([(0, -.8, .1), (0, -.35, 1.0), (0, 0, 1.6)], .05, "gold", 5); [P.rod((0, 0, z), (0, -.4, z), .025, "iron", 4) for z in (.75, 1.45)]; return P      # hangs out over the street, seen from the side it is a board
P = sign("sign0"); P.lathe((-.06, -1.05, 1.1), (1, 0, 0), [(0, .62), (.12, .62)], "teal", 16); spool(P, (.10, -1.05, 1.1), .30, .2, "velvet", (1, 0, 0), 8, .04)
P = Piece("proplamp")      # a lantern of the street on its bracket
P.b(0, 0, .5, .12, .12, 1.2, "iron", bev=0); P.tube([(0, -.6, .05), (0, -.25, .5), (0, 0, .9)], .04, "gold", 5); P.lathe((0, -1.0, 1.0), (0, 1, 0), [(0, .12), (.08, .24), (.62, .34), (.70, .40), (1.0, .06)], "iron", 8); P.lathe((0, -.94, 1.0), (0, 1, 0), [(0, .20), (.54, .32)], "lit", 8)

# ================================================================== 12.1: what he bounces on, climbs and is stabbed by (view/climb.gd). In a file of their own: ... -P tools/blender/world.py -- models/climb.glb cushion,pins,quilt,brace,spike,eyelet
def pin(P, x, y, z, dx, dz, l, m): a = Vector((dx, 1, dz)).normalized() * l; P.rod((x, y, z), (x + a.x, y + a.y, z + a.z), .028, "iron", 5); P.lathe((x + a.x, y + a.y - .02, z + a.z), (0, 1, 0), [(0, .03), (.03, .13), (.12, .17), (.22, .13), (.26, .03)], m, 9)
P = Piece("cushion")      # a pincushion as broad as a bed: y = 0 where he lands. Eight gores, a seam of gold between them, a button in the middle
def cu(a, t): g = abs(math.sin(a * 4)) ** .5; h = math.pi * t; r = 1.9 * math.sin(h) ** .72 * (.90 + .10 * g); return (r * math.cos(a), -.70 + .70 * math.cos(h) * (.93 + .07 * g) - .10 * math.exp(-(t / .10) ** 2), r * math.sin(a) * .86)
P.sheet([[cu(i * tau / 64, .015 + .97 * j / 13) for j in range(14)] for i in range(65)], .05, "teal", 0); [P.tube([tuple(c * k for c, k in zip(cu(i * tau / 8, .03 + .94 * j / 14), (1.025, 1.0, 1.025))) for j in range(15)], .045, "gold", 5) for i in range(8)]
P.lathe((0, -.16, 0), (0, 1, 0), [(0, .34), (.07, .34), (.12, .22), (.13, .04)], "gold", 16); P.lathe((0, -1.52, 0), (0, 1, 0), [(0, 1.62), (.10, 1.74), (.24, 1.62)], "wood", 26)
for i, (a, m) in enumerate([(.35, "porcelain"), (.95, "gold"), (1.75, "porcelain"), (2.35, "velvet"), (2.85, "gold"), (3.8, "porcelain"), (5.2, "velvet")]): q = cu(a, .40); pin(P, q[0] * .97, q[1], q[2] * .97, math.cos(a) * 1.5, math.sin(a) * 1.1, .62 + .12 * (i % 3), m)
P = Piece("pins")      # four metres of a pit of pins, y = 0 their points
for i in range(34): x = -1.94 + (i % 17) * .243 + R.uniform(-.05, .05); z = (.95 if i > 16 else -.4) + R.uniform(-.35, .35); h = R.uniform(1.0, 1.5); t = R.uniform(-.10, .10); P.tube([(x, -h - .4, z), (x + t, -h * .35, z), (x + t * 1.4, -R.uniform(0, .22), z)], [.06, .055, .004], "iron", 6)
P.b(0, -1.5, 0, 4.0, .5, 3.2, "velvet", bev=.12)
P = Piece("quilt")      # padding that is sewn to a corner he can climb: four metres down from y = 0, its corner at x = 0, he is on the left
def qu(u, v): k = u * 3; j = v * 8; return (abs(math.sin(math.pi * (k + j) / 1.0)) * abs(math.sin(math.pi * (k - j) / 1.0))) ** .45
P.sheet([[(-.02 + 1.1 * u, -4 * v, .10 + .17 * qu(u, v)) for v in [j / 32 for j in range(33)]] for u in [i / 12 for i in range(13)]], .05, "copper", 0)
P.sheet([[(-.02 - .07 * qu(u, v), -4 * v, .10 - 2.4 * u) for v in [j / 32 for j in range(33)]] for u in [i / 12 for i in range(13)]], .05, "copper", 0)
[P.lathe((.18 + .37 * (i % 3), -.25 - .5 * j, .10), (0, 0, 1), [(0, .10), (.05, .10), (.08, .04)], "gold", 8) for j in range(8) for i in range(3) if (i + j) % 2]; P.tube([(-.04, 0, .16), (-.04, -4, .16)], .075, "gold", 6); P.tube([(1.1, 0, .14), (1.1, -4, .14)], .075, "gold", 6)
P = Piece("brace")      # polished brass on a corner he can only kick off: four metres down from y = 0, corner at x = 0
P.b(.24, -2, .10, .52, 4.0, .16, "gold", bev=.03); P.b(-.03, -2, -1.2, .10, 4.0, 2.6, "gold", bev=.02); [P.b(.24, -.5 - k, .20, .60, .16, .10, "copper", bev=.02) for k in range(4)]; [P.rivet((x, -k, .19), (0, 0, 1), "iron", .05) for x in (.08, .40) for k in range(1, 4)]
P = Piece("spike")      # the king's needle, 4.4 m, its point at x = 0, it comes from the left
P.tube([(-4.9, 0, 0), (-4.6, 0, 0), (-1.2, 0, 0), (0, 0, 0)], [.10, .15, .13, .005], "porcelain", 10); P.tube([(-4.4, .02, .13), (-3.7, .02, .13)], .045, "ink", 5); P.lathe((-1.9, 0, 0), (1, 0, 0), [(0, .15), (.05, .20), (.20, .20), (.25, .15)], "velvet", 12); P.lathe((-1.35, 0, 0), (1, 0, 0), [(0, .14), (.05, .18), (.12, .18), (.17, .13)], "velvet", 12)
P = Piece("eyelet")      # the hole it comes out of, seen from the front: half a ring that stands out of the wall
P.ringlathe((0, 0, 0), [(-.10, .30), (.10, .30), (.16, .44), (.10, .56), (-.10, .56)], "gold", 20); P.lathe((0, 0, -.08), (0, 0, 1), [(0, .30), (.02, .30)], "ink", 16)

# ================================================================== 13.0: the inside of the house. In a file of its own: ... -P tools/blender/world.py -- models/theatre.glb skirt,trestle,panel,shut,chandelier,tier,wing,spot,sandbag,setree,sehouse,semoon,secastle,secloud,sesun,rail
P = Piece("skirt")      # four metres of a stage from the front: a gold lip, velvet to the floor of the house. y = 0 the boards, front at z = 0
P.b(0, -.22, .10, 4.0, .44, .34, "gold", bev=.06); P.b(0, -.62, .02, 4.0, .36, .22, "wood", bev=.03); [P.lathe((-1.5 + i, -.62, .13), (0, 0, 1), [(0, .11), (.05, .08), (.07, .02)], "gold", 9) for i in range(4)]
def sk(u, v): return (-2 + 4 * u, -.8 - v * 17.2, .24 + .20 * math.sin(u * math.pi * 10) * (.35 + .65 * min(1, v * 3)))
P.sheet([[sk(k / 40, j / 5) for k in range(41)] for j in range(6)], .05, "velvet", 0)
def va(u, v): return (-2 + 4 * u, -.78 - v * (.5 + .75 * abs(math.sin(u * math.pi * 2))), .50 + .05 * math.sin(u * 50))
P.sheet([[va(k / 32, j / 3) for k in range(33)] for j in range(4)], .04, "velvet", 0); P.tube([va(k / 32, 1) for k in range(33)], .07, "gold", 5); [P.tube([va(k / 32, 1), (va(k / 32, 1)[0], va(k / 32, 1)[1] - .28, .50)], [.035, .02], "gold", 4) for k in range(1, 32, 2)]
P = Piece("trestle")      # four metres of what a stage stands on, the side the house never sees: posts, crosses, a lamp
P.b(0, -.22, .10, 4.0, .44, .30, "gold", bev=.05); P.b(0, -.72, -.05, 4.0, .5, .3, "wood", bev=.03); P.fan([(-2, -18, .0), (2, -18, .0), (2, -.4, .0), (-2, -.4, .0)], "ink"); [P.b(x, -9.5, .12, .34, 17, .30, "wood", bev=.03) for x in (-1.83, 1.83)]
for q in range(3): y = -1.4 - q * 5.6; [P.b(0, y - 2.6, .10 - .05 * (s > 0), .24, 6.0, .12, "plank", (0, 0, s * 33), 0) for s in (-1, 1)]; P.b(0, y - 5.3, .12, 4.0, .36, .28, "wood", bev=.03); [P.rivet((x, y - 5.3, .28), (0, 0, 1), "gold", .07) for x in (-1.83, 1.83)]
P.rod((0, -1.0, .3), (0, -1.9, .3), .03, "rope", 4); P.lathe((0, -2.35, .3), (0, 1, 0), [(0, .05), (.1, .17), (.26, .17), (.36, .08), (.45, .04)], "lit", 10); P.lathe((0, -2.08, .3), (0, 1, 0), [(0, .24), (.14, .10)], "iron", 10)
P = Piece("panel")      # four metres of the front of a box: carved, a wreath, a shell of light above it
P.b(0, -.22, .12, 4.0, .44, .44, "gold", bev=.08); P.b(0, -9.5, -.10, 4.0, 18, .3, "wood", bev=0); P.b(0, -2.6, .06, 3.3, 3.2, .14, "teal", bev=.04); P.b(0, -7.2, .06, 3.3, 5.0, .14, "teal", bev=.04); [P.b(x, -9.5, .08, .36, 17.6, .26, "gold", bev=.05) for x in (-1.82, 1.82)]; [P.b(0, y, .10, 4.0, .30, .30, "gold", bev=.05) for y in (-4.5, -10.2)]
P.tube([(math.sin(a) * 1.05, -2.6 + math.cos(a) * 1.05, .18) for a in [k * tau / 20 for k in range(21)]], .09, "gold", 5); mask(P, 0, -2.6, .16, 1.15, "gold"); P.tube([(math.sin(a) * .9, -7.2 + 1.7 * math.cos(a), .16) for a in [k * tau / 20 for k in range(21)]], .07, "gold", 5)
P = Piece("shut")      # the curtain that falls: 3.4 m broad, y = 0 its middle, sixteen down and sixteen up
def sh(u, v): return (-1.75 + 3.5 * u, 16 - v * 32, .30 * math.sin(u * math.pi * 9 + v * .8) + .06 * math.sin(v * 9 + u * 5))
P.sheet([[sh(k / 36, j / 12) for k in range(37)] for j in range(13)], .07, "velvet", 0); P.tube([sh(k / 36, 1) for k in range(37)], .15, "gold", 6); [P.tube([sh(k / 36, 1), (sh(k / 36, 1)[0], -16.6, sh(k / 36, 1)[2])], [.08, .04], "gold", 4) for k in range(0, 37, 2)]; P.tube([(x + .0, y, z + .10) for x, y, z in [sh(k / 36, .94) for k in range(37)]], .07, "gold", 5)
P = Piece("chandelier")      # hangs from y = 0
P.rod((0, 0, 0), (0, 16, 0), .05, "rope", 5); P.lathe((0, -5.2, 0), (0, 1, 0), [(0, .05), (.3, .35), (.7, .20), (1.2, .5), (1.9, .55), (2.4, .22), (3.6, .16), (4.4, .45), (4.8, .2), (5.2, .08)], "gold", 14)
for r, y, n in ((2.9, -3.6, 12), (1.8, -1.9, 8)):
    P.ringlathe((0, y, 0), [(-.10, r), (0, r + .10), (.10, r)], "gold", 32) if False else P.tube([(math.sin(a) * r, y, math.cos(a) * r) for a in [k * tau / 28 for k in range(29)]], .09, "gold", 6)
    for k in range(n): a = k * tau / n; x, z = math.sin(a) * r, math.cos(a) * r; P.tube([(x * .12, y - .5, z * .12), (x * .6, y - .75, z * .6), (x, y, z)], .05, "gold", 5); P.lathe((x, y, z), (0, 1, 0), [(0, .16), (.12, .22), (.16, .10)], "gold", 8); P.lathe((x, y + .16, z), (0, 1, 0), [(0, .09), (.35, .09)], "porcelain", 7); P.lathe((x, y + .50, z), (0, 1, 0), [(0, .05), (.14, .15), (.34, .08), (.52, .01)], "lit", 7)
    [P.tube([(math.sin(k * tau / n) * r, y - .1, math.cos(k * tau / n) * r), (math.sin((k + .5) * tau / n) * r * .97, y - .75, math.cos((k + .5) * tau / n) * r * .97), (math.sin((k + 1) * tau / n) * r, y - .1, math.cos((k + 1) * tau / n) * r)], .035, "porcelain", 4) for k in range(n)]
P = Piece("tier")      # twelve metres of the boxes of the house, one floor of them: y = 0 where they sit, front at z = 0. Two arches, a rail that swells, velvet, a row of lamps
P.b(0, 3.4, -2.4, 12, 7.6, .2, "ink", bev=0); P.b(0, -.5, -.9, 12, 1.0, 3.2, "wood", bev=0)
def ra(u, v): x = -6 + 12 * u; return (x, -.9 + v * 2.0, .75 + .45 * math.cos(u * tau * 2 + math.pi) * .5 + .28 * math.sin(v * math.pi))
P.sheet([[ra(k / 32, j / 4) for k in range(33)] for j in range(5)], .08, "velvet", 0); [P.tube([(x, y + dy, z + .06) for x, y, z in [ra(k / 32, v) for k in range(33)]], rr, "gold", 6) for v, dy, rr in ((1, .05, .16), (0, -.05, .13), (.5, 0, .04))]
for i in range(6): x, y, z = ra((i + .5) / 6, .5); P.lathe((x, y - .1, z + .08), (0, 0, 1), [(0, .34), (.10, .30), (.16, .10)], "gold", 10); P.lathe((x, y + .55, z + .12), (0, 0, 1), [(0, .13), (.10, .10), (.14, .03)], "lit", 8)
for x in (-6, 0, 6): P.lathe((x, 1.0, .1), (0, 1, 0), [(0, .42), (.2, .30), (4.6, .24), (4.8, .45), (5.2, .5)], "gold", 10); 
for c in (-3, 3): P.tube([(c + 2.55 * math.cos(a), 4.6 + 1.5 * math.sin(a), .1) for a in [math.pi * k / 12 for k in range(13)]], .16, "gold", 5); [P.sheet([[(c + s * (2.7 - 1.6 * (1 - (j / 6) ** .7) * (k / 5)), 5.6 - j * .72, -.2 + .08 * math.sin(k * 2.4)) for k in range(6)] for j in range(7)][::s], .04, "velvet", 0) for s in (-1, 1)]
P.b(0, 6.6, -.4, 12, .9, 1.2, "wood", bev=.05); P.b(0, 7.0, .1, 12, .2, .7, "gold", bev=.04)
P = Piece("wing")      # a leg of black velvet beside a stage, thirty high, five broad: y = 0 its foot
def wi(u, v): return (-2.5 + 5 * u, v * 34, .32 * math.sin(u * math.pi * 7) )
P.sheet([[wi(k / 28, j / 4) for k in range(29)] for j in range(5)][::-1], .05, "cloth", 0); P.tube([wi(k / 28, 0) for k in range(29)], .10, "gold", 5)
P = Piece("rail")      # four metres of a low rail with a velvet top, y = 0 its foot
P.b(0, 1.0, 0, 4.0, .20, .34, "velvet", bev=.06); P.b(0, .86, 0, 4.0, .08, .26, "gold", bev=.02); P.b(0, .06, 0, 4.0, .12, .30, "gold", bev=.02); [P.lathe((-1.75 + i * .5, .1, 0), (0, 1, 0), [(0, .10), (.10, .06), (.28, .13), (.50, .05), (.72, .10)], "porcelain", 7) for i in range(8)]
P = Piece("spot")      # a lamp of the stage on its foot, it looks to the right and down
P.lathe((0, 0, 0), (0, 1, 0), [(0, .55), (.10, .50), (.16, .08), (1.7, .07)], "iron", 12); P.lathe((-.45, 2.10, 0), (.9, -.42, 0), [(0, .20), (.1, .34), (.75, .36), (.85, .46), (.95, .46)], "teal", 14); P.lathe((.36, 1.72, 0), (.9, -.42, 0), [(0, .40), (.06, .30), (.10, .02)], "lit", 14); [P.b(.05 + .32 * s, 2.1 + .46 * s, 0, .06, .5, .6, "iron", (0, 0, -25 + s * 40), 0) for s in (-1, 1)]
P = Piece("sandbag"); P.rod((0, 0, 0), (0, 22, 0), .045, "rope", 5); P.lathe((0, -1.5, 0), (0, 1, 0), [(0, .12), (.1, .42), (.45, .52), (.9, .40), (1.2, .16), (1.35, .20), (1.5, .06)], "cloth", 12); P.tube([(math.sin(a) * .19, -.28, math.cos(a) * .19) for a in [k * tau / 10 for k in range(11)]], .05, "gold", 5)
# scenery: sawn out of boards, painted on one side, with the strut that holds it in plain sight. y = 0 its foot
def strut(P, x, h): P.b(x, h * .5, -.22, .18, h, .12, "plank", bev=0); P.b(x + .9, h * .34, -.55, .13, h * .78, .10, "plank", (0, 0, 24), 0); P.b(x + .4, .08, -.4, 2.6, .16, .9, "wood", bev=.02)
def rimmed(P, pts, m, rim=.10, z=0): cut(P, pts, z, m, .14); P.tube([(x, y, z + .02) for x, y in pts + pts[:1]], rim, "porcelain", 4)
P = Piece("setree"); strut(P, 0, 5); rimmed(P, [(-.4, 0), (.4, 0), (.28, 2.4), (-.28, 2.4)], "plank"); rimmed(P, [(math.cos(a) * (2.3 + .38 * math.cos(a * 7)), 4.6 + math.sin(a) * (2.5 + .38 * math.cos(a * 7))) for a in [k * tau / 42 for k in range(42)]], "teal", .10, .12); [P.tube([(x + math.cos(a) * r, y + math.sin(a) * r, .28) for a in [k * math.pi / 6 + .4 for k in range(7)]], .06, "porcelain", 4) for x, y, r in ((-.9, 4.2, .6), (.8, 5.2, .7), (.2, 3.4, .5), (-.4, 5.9, .5))]
P = Piece("sehouse"); strut(P, 1.2, 6); rimmed(P, [(-2.6, 0), (2.6, 0), (2.6, 5.2), (0, 8.0), (-2.6, 5.2)], "brick"); [P.fan([(x - .55, y, .08), (x + .55, y, .08), (x + .55, y + 1.3, .08), (x, y + 1.75, .08), (x - .55, y + 1.3, .08)], "lit") for x, y in ((-1.3, 3.1), (1.3, 3.1), (0, 5.2))]; P.fan([(-.7, 0, .08), (.7, 0, .08), (.7, 1.9, .08), (0, 2.5, .08), (-.7, 1.9, .08)], "velvet"); P.tube([(-2.9, 5.0, .1), (0, 8.2, .1), (2.9, 5.0, .1)], .16, "gold", 5)
P = Piece("secastle"); strut(P, -1.0, 7); rimmed(P, [(-4, 0), (4, 0), (4, 6.4), (3.4, 6.4), (3.4, 7), (2.8, 7), (2.8, 6.4), (2.2, 6.4), (2.2, 4.6), (1.1, 4.6), (1.1, 9.0), (0, 11.4), (-1.1, 9.0), (-1.1, 4.6), (-2.2, 4.6), (-2.2, 6.4), (-2.8, 6.4), (-2.8, 7), (-3.4, 7), (-3.4, 6.4), (-4, 6.4)], "cloth"); [P.fan([(x - .4, y, .08), (x + .4, y, .08), (x + .4, y + 1.0, .08), (x, y + 1.4, .08), (x - .4, y + 1.0, .08)], "lit") for x, y in ((-3.1, 4.4), (3.1, 4.4), (0, 7.0), (0, 5.0))]; P.fan([(-.9, 0, .08), (.9, 0, .08), (.9, 2.2, .08), (0, 3.2, .08), (-.9, 2.2, .08)], "ink"); P.fan([(0, 11.4, .1), (1.5, 12.0, .1), (0, 12.6, .1)], "velvet")
P = Piece("semoon"); P.rod((0, 1.8, -.1), (0, 26, -.1), .05, "rope", 4); rimmed(P, [(math.cos(a) * 2.0, math.sin(a) * 2.0) for a in [math.radians(60) + k * math.radians(240) / 18 for k in range(19)]] + [(math.cos(a) * 1.75 + .95, math.sin(a) * 1.72) for a in [math.radians(282) - k * math.radians(204) / 14 for k in range(15)]], "gold", .08)
P = Piece("sesun"); P.rod((0, 1.8, -.1), (0, 26, -.1), .05, "rope", 4); P.fan([(math.cos(k * tau / 32) * (2.9 if k % 2 else 1.9), math.sin(k * tau / 32) * (2.9 if k % 2 else 1.9), 0) for k in range(32)], "gold"); disc(P, 0, 0, .06, 1.6, "porcelain"); mask(P, 0, 0, .02, 2.2, "gold")
P = Piece("secloud"); [P.rod((x, .6, -.1), (x, 26, -.1), .04, "rope", 4) for x in (-1.6, 1.6)]; rimmed(P, [(-3, -.7), (3, -.7), (3.3, -.1), (2.7, .6), (1.9, .6), (1.5, 1.4), (.4, 1.7), (-.6, 1.3), (-1.1, .8), (-2.1, 1.0), (-2.9, .5), (-3.3, -.1)], "porcelain", .07)

# ================================================================== 15.0: the machines of his plays and the scenery that says which play it is (view/props.gd). In a file of its own: ... -P tools/blender/world.py -- models/shows.glb bigball,keg,pin,stackbox,horn,wavetop,ship,mill,drum,gun,carriage,portrait,arch,bigtop,ferris,flags,light,fish,bolt,brolly,rain,fort,banner,smokecut,star
def pie(P, r, mats, n=12, k=9, cap=None):      # a ball whose stripes meet in the middle of the side one sees: when it rolls, one sees it roll
    for q in range(n):
        V, F = [], []
        for i in range(k + 1):
            a = math.pi * i / k
            for j in range(3): b = tau * (q + j / 2) / n; V.append(G(math.sin(a) * math.cos(b) * r, math.sin(a) * math.sin(b) * r, math.cos(a) * r))
        for i in range(k):
            for j in range(2): o = i * 3 + j; F.append((o, o + 3, o + 4, o + 1))
        P.raw(V, F, mats[q % len(mats)])
    for s in (1, -1): P.lathe((0, 0, s * r * .955), (0, 0, s), [(0, r * .30), (r * .06, r * .26), (r * .085, .02)], cap or "gold", 16)
def star(P, x, y, z, r, m, n=5, k=.45, a0=math.pi / 2): [P.raw([G(x, y, z), G(x + math.cos(a0 + i * math.pi / n) * r * (k if i % 2 else 1), y + math.sin(a0 + i * math.pi / n) * r * (k if i % 2 else 1), z), G(x + math.cos(a0 + (i + 1) * math.pi / n) * r * (1 if i % 2 else k), y + math.sin(a0 + (i + 1) * math.pi / n) * r * (1 if i % 2 else k), z)], [(0, 1, 2)], m) for i in range(2 * n)]
P = Piece("bigball"); pie(P, 1.0, ["velvet", "porcelain", "teal", "porcelain"], 12)      # one metre from the middle to the skin
P = Piece("keg")      # powder: red staves, gold hoops, a burst painted on the belly, the fuse on top. y = 0 its middle
KP = [(-.62, .44), (-.5, .52), (-.2, .60), (.2, .60), (.5, .52), (.62, .44)]
P.lathe((0, 0, 0), (0, 1, 0), KP, "velvet", 18); [P.lathe((0, y, 0), (0, 1, 0), [(-.05, r), (.05, r)], "gold", 18) for y, r in ((-.42, .585), (.42, .585), (-.60, .47), (.60, .47))]
for a in (0, math.pi): c, s_ = math.cos(a), math.sin(a); P.lathe((0, 0, c * .50), (0, 0, c), [(0, .33), (.115, .30), (.125, .02)], "porcelain", 14)
star(P, 0, 0, .64, .27, "ink", 8, .5); star(P, 0, 0, .65, .15, "velvet", 8, .5); P.tube([(0, .6, 0), (.05, .78, .02), (.16, .88, .03), (.24, 1.0, .0)], .04, "rope", 6); P.lathe((.25, 1.02, 0), (0, 1, 0), [(-.05, .03), (0, .09), (.06, .07), (.14, .01)], "lit", 8)
P = Piece("pin")      # a wooden guard, as thick as a skittle: red coat, white face, tall hat. y = 0 its middle, 1.6 high
P.lathe((0, -.8, 0), (0, 1, 0), [(0, .24), (.06, .27), (.40, .30), (.62, .24)], "teal", 14); P.lathe((0, -.18, 0), (0, 1, 0), [(0, .245), (.10, .25), (.40, .17), (.46, .10)], "velvet", 14); P.lathe((0, .26, 0), (0, 1, 0), [(0, .09), (.05, .17), (.20, .20), (.34, .16), (.38, .08)], "porcelain", 14); P.lathe((0, .56, 0), (0, 1, 0), [(0, .19), (.04, .20), (.24, .17), (.28, .02)], "ink", 14)
P.lathe((0, -.20, 0), (0, 1, 0), [(0, .262), (.07, .262)], "gold", 14); [P.lathe((s * .08, .47, .175), (0, 0, 1), [(0, .035), (.03, .02)], "ink", 6) for s in (-1, 1)]; P.lathe((0, .41, .19), (0, 0, 1), [(0, .045), (.05, .02)], "velvet", 7); [P.lathe((0, y, .22 - .05 * i), (0, 0, 1), [(0, .035), (.03, .01)], "gold", 6) for i, y in enumerate((-.06, .08))]
P = Piece("stackbox")      # a metre and a half of a stack that gives way: boards, corners of gold, a burst painted on it. y = 0 its middle
P.b(0, 0, 0, 1.40, 1.40, 1.40, "wood", bev=0); [P.b(0, -.46 + i * .46, .71, 1.36, .40, .07, "plank", bev=.02) for i in range(3)]; [P.b(s * .66, 0, .74, .16, 1.5, .12, "cloth", bev=.02) for s in (-1, 1)]; [P.b(0, s * .67, .75, 1.5, .16, .12, "cloth", bev=.02) for s in (-1, 1)]; [P.rivet((s * .66, q * .66, .81), (0, 0, 1), "gold", .06) for s in (-1, 1) for q in (-1, 1)]
star(P, 0, 0, .765, .46, "gold", 8, .52); star(P, 0, 0, .775, .30, "velvet", 8, .52)
P = Piece("horn")      # what spits the balls: a great brass horn with teeth, its mouth at x = 0 looks to the left
P.lathe((0, 0, 0), (1, 0, 0), [(.02, 1.0), (0, 1.25), (-.12, 1.32), (-.14, 1.22), (.25, 1.02), (.9, .74), (1.8, .60), (3.4, .52)], "gold", 22); P.lathe((-.02, 0, 0), (1, 0, 0), [(0, 1.0), (.04, 1.0)], "ink", 20); [P.lathe((x, 0, 0), (1, 0, 0), [(-.1, r), (.1, r)], "velvet", 20) for x, r in ((.95, .80), (1.9, .67), (2.8, .62))]
for i in range(12): a = i * tau / 12; P.spike((-.10, math.cos(a) * 1.12, math.sin(a) * 1.12), (-.30, math.cos(a) * .66, math.sin(a) * .66), .15, "porcelain", 6, .6)
P = Piece("wavetop")      # a board of the sea one can stand on: 4.6 wide, flat foam on top (y = 0), its front at z = 1.2
P.b(0, -.16, 0, 4.7, .32, 2.5, "porcelain", bev=.08); P.b(0, -.42, .1, 4.4, .24, 2.4, "glass", bev=.04)
for z, m, dx in ((1.30, "teal", 0), (1.12, "glass", .35)):
    pts = [(-2.35, -.30)] + [(-2.35 + 4.7 * i / 24, -.34 + .20 * abs(math.sin(i / 24 * math.pi * 3 + dx))) for i in range(25)] + [(2.1, -1.9), (0, -2.5 - dx), (-2.1, -1.9)]; cut(P, pts, z, m, .10)
for x in (-1.55, 0, 1.55): P.tube([(x + math.cos(a) * r, -.95 + math.sin(a) * r, 1.36) for a, r in [(k * .42, .42 - k * .024) for k in range(14)]], .05, "porcelain", 4)
P.rod((-1.5, -1.6, 0), (-1.5, -14, 0), .10, "iron", 6); P.rod((1.5, -1.6, 0), (1.5, -14, 0), .10, "iron", 6)
P = Piece("ship")      # his ship: sixteen metres of deck (y = 0), a painted hull on wheels, a mast behind the deck with his crown on the sail. It sails to the right
P.b(0, -.16, 0, 16, .32, 3.0, "plank", bev=.04); P.b(0, -.06, 1.52, 16.2, .30, .22, "gold", bev=.06)
hull = [(-8.6, .9), (-7.7, -.05), (8.0, -.05), (10.4, 1.0), (9.4, -.7), (8.0, -2.0), (6.6, -2.7), (-6.8, -2.7), (-8.2, -1.7)]
cut(P, hull, 1.62, "velvet", .24); cut(P, hull, -1.4, "velvet", .24); P.b(0, -1.5, 0, 14.4, 2.3, 2.6, "wood", bev=0)
[P.tube([(-8.3, y0, 1.68), (0, y0 - .18, 1.68), (8.6 - q, y0, 1.68)], .07, "gold", 5) for y0, q in ((-.62, 0), (-2.1, 1.1))]; P.tube([(-8.6, .9, 1.66), (-7.7, 0, 1.66)], .10, "gold", 5); P.tube([(8.0, 0, 1.66), (10.4, 1.0, 1.66), (10.75, 1.35, 1.6), (10.5, 1.6, 1.5)], .12, "gold", 6)
for i in range(6): x = -5.6 + i * 2.2; P.lathe((x, -1.35, 1.60), (0, 0, 1), [(0, .46), (.10, .46), (.12, .34), (.04, .33)], "gold", 14); P.lathe((x, -1.35, 1.60), (0, 0, 1), [(.03, .33), (.05, .33)], "lit", 14)
mask(P, 9.1, .15, 1.5, 1.35, "gold"); [P.lathe((x, -3.0, 1.0), (0, 0, 1), [(-.12, .52), (.12, .52), (.16, .2)], "iron", 14) for x in (-5.5, -1.8, 1.8, 5.5)]
P.rod((-1.0, 0, -2.2), (-1.0, 12.2, -2.2), .20, "plank", 8); P.rod((-5.4, 9.6, -2.1), (3.4, 9.6, -2.1), .12, "plank", 6); P.rod((-4.8, 3.6, -2.0), (2.8, 3.6, -2.0), .12, "plank", 6)
P.sheet([[(-1.0 + (u / 10 - .5) * (8.2 - 1.0 * (v / 6)), 9.5 - v * .97, -2.0 + 1.0 * math.sin(u / 10 * math.pi) * math.sin(v / 6 * math.pi)) for u in range(11)] for v in range(7)], .05, "porcelain", 0)
[P.sheet([[(-1.0 + (u0 + u / 4 * .16) * (8.2 - 1.0 * (v / 6)), 9.5 - v * .97, -1.95 + 1.0 * math.sin((u0 + .5 + u / 4 * .16) * math.pi) * math.sin(v / 6 * math.pi)) for u in range(5)] for v in range(7)], .03, "velvet", 0) for u0 in (-.46, .30)]
crown(P, -1.0, 6.0, -.90, 2.1, 1.3); cut(P, [(-.9, 12.1), (2.2, 11.5), (-.9, 10.9)], -2.2, "velvet", .05); [P.rod((-1.0, 11.4, -2.2), (x, .1, -1.5), .035, "rope", 4) for x in (-7.4, 7.6)]
P = Piece("mill")      # the wind machine of a theatre: a horn on trestles that looks to the right; "drum" turns in it. y = 0 the middle of the drum, one metre above the boards
[P.b(s * .62, -.55, z, .16, 1.25, .16, "teal", (0, 0, s * 16), .02) for s in (-1, 1) for z in (-.72, .72)]; [P.b(0, -.92, z, 1.9, .16, .22, "teal", bev=.03) for z in (-.72, .72)]; P.rod((0, 0, -.95), (0, 0, .95), .09, "gold", 8)
P.lathe((.55, .25, 0), (1, .06, 0), [(0, .62), (.5, .66), (1.1, .95), (1.45, 1.20), (1.55, 1.24), (1.50, 1.10), (1.0, .80)], "velvet", 20); P.lathe((2.02, .34, 0), (1, .06, 0), [(0, 1.24), (.10, 1.26)], "gold", 20); [P.tube([(2.1, .34 + math.cos(a) * 1.15, math.sin(a) * 1.15), (2.7, .30 + math.cos(a) * 1.10, math.sin(a) * 1.10), (3.3, .42 + math.cos(a) * 1.18, math.sin(a) * 1.18)], [.06, .05, .01], "porcelain", 4) for a in [k * tau / 7 for k in range(7)]]
P = Piece("drum")      # slats and canvas round an axle, z to the eye
for i in range(12): a = i * tau / 12; P.b(math.cos(a) * .86, math.sin(a) * .86, 0, .30, .10, 1.30, "porcelain" if i % 2 else "gold", (0, 0, math.degrees(a)), .02)
[P.ringlathe((0, 0, z), [(-.05, .70), (.05, .70), (.05, .86), (-.05, .86)], "gold", 22) for z in (-.62, .62)]; [P.b(0, 0, .62, 1.5, .12, .08, "teal", (0, 0, d), .02) for d in (0, 60, 120)]; P.lathe((0, 0, .60), (0, 0, 1), [(0, .20), (.14, .16), (.18, .02)], "gold", 12)
P = Piece("gun")      # the barrel, along x, turning point at 0, its mouth at 2.5: velvet, rings of gold, stars
P.lathe((-1.05, 0, 0), (1, 0, 0), [(-.32, .10), (-.22, .26), (-.10, .14), (0, .50), (.22, .82), (.9, .90), (2.2, .74), (3.25, .70), (3.42, .92), (3.56, .92), (3.56, .66), (3.1, .62)], "velvet", 24); P.lathe((2.36, 0, 0), (1, 0, 0), [(0, .64), (.05, .64)], "ink", 20)
[P.lathe((x, 0, 0), (1, 0, 0), [(-.09, r), (.09, r)], "gold", 24) for x, r in ((-.80, .86), (.10, .96), (1.15, .84), (2.42, .95))]; [star(P, x, 0, z, r, "gold", 5, .45, .4) for x, z, r in ((-.35, .965, .34), (.62, .915, .30), (1.75, .775, .27))]
P = Piece("carriage")      # what it stands on: y = 0 the floor, the turning point 1.15 above it
P.b(0, .62, 0, 2.2, .42, 1.1, "teal", bev=.06); [P.fan([(-.95, .5, z), (.95, .5, z), (.42, 1.42, z), (-.42, 1.42, z)], "teal") for z in (1.0, -1.0)]; [P.b(0, .98, z, .9, .9, .16, "teal", bev=.03, taper=.6) for z in (.98, -.98)]; P.lathe((0, 1.15, 1.02), (0, 0, 1), [(0, .28), (.12, .22), (.16, .02)], "gold", 14)
for x in (-.88, .92):
    P.ringlathe((x, .56, 1.12), [(-.10, .44), (.10, .44), (.10, .58), (-.10, .58)], "gold", 22); [P.b(x, .56, 1.12, .95, .10, .10, "porcelain", (0, 0, d), .02) for d in (0, 45, 90, 135)]; P.lathe((x, .56, 1.12), (0, 0, 1), [(0, .15), (.16, .10), (.18, .01)], "velvet", 10)
P = Piece("portrait")      # himself, ten wide and seventeen high, y = 0 its foot: what the last shot goes through
P.b(0, 8.5, -.1, 9.4, 16.4, .2, "glass", bev=0); P.fan([(-4.4, .9, .02), (4.4, .9, .02), (4.4, 16, .02), (-4.4, 16, .02)], "ink"); [P.b(s * 4.85, 8.5, .1, .8, 17, .6, "gold", bev=.12) for s in (-1, 1)]; [P.b(0, y, .1, 10.4, .8, .6, "gold", bev=.12) for y in (.4, 16.6)]
P.fan([(-4.3, .9, .06), (4.3, .9, .06), (3.6, 4.4, .06), (2.2, 6.0, .06), (-2.2, 6.0, .06), (-3.6, 4.4, .06)], "velvet"); P.fan([(-1.5, 5.0, .08), (1.5, 5.0, .08), (1.9, 6.6, .08), (-1.9, 6.6, .08)], "porcelain"); P.fan([(math.cos(a) * 2.35, 9.0 + math.sin(a) * 3.1, .10) for a in [k * tau / 28 for k in range(28)]], "porcelain")
[P.fan([(s * .95 + math.cos(a) * .62, 9.7 + math.sin(a) * .42, .14) for a in [k * tau / 14 for k in range(14)]], "ink") for s in (-1, 1)]; [star(P, s * .95, 9.7, .17, .22, "gold", 4, .4) for s in (-1, 1)]; P.fan([(-.28, 8.9, .14), (.28, 8.9, .14), (0, 8.3, .14)], "cloth")
P.tube([((i / 10 - .5) * 2.7, 7.5 - .62 * math.sin(i / 10 * math.pi), .16) for i in range(11)], .13, "velvet", 5); [P.tube([(s * .3, 10.55, .15), (s * 1.6, 11.0, .15)], .10, "ink", 4) for s in (-1, 1)]; crown(P, 0, 11.7, .16, 4.4, 2.5); [P.lathe((x, 12.1, .2), (0, 0, 1), [(0, .24), (.12, .06)], "velvet", 8) for x in (-1.2, 0, 1.2)]; [P.rivet((s * 4.85, y, .4), (0, 0, 1), "porcelain", .16) for s in (-1, 1) for y in (1.6, 5, 8.5, 12, 15.4)]
P = Piece("arch")      # the front of one of his plays: twelve wide between the posts, thirteen high, curtains drawn aside, the board over it. y = 0 the boards
[P.b(s * 6.6, 6.0, 0, 1.2, 12, 1.0, "teal", bev=.06) for s in (-1, 1)]; [P.b(s * 6.6, y, .1, 1.5, .5, 1.2, "gold", bev=.08) for s in (-1, 1) for y in (.25, 11.8)]; P.b(0, 12.6, 0, 15.6, 1.5, 1.1, "teal", bev=.08); [P.b(0, y, .1, 16.0, .24, 1.2, "gold", bev=.05) for y in (11.9, 13.35)]
P.sheet([[(-6.0 + 12 * u / 48, 11.8 - v / 4 * (1.2 + .9 * abs(math.sin(u / 48 * math.pi * 5))), .35 + .14 * math.sin(u * 1.3)) for u in range(49)] for v in range(5)][::-1], .05, "velvet", 0)
for s in (-1, 1): P.sheet([[(s * (6.0 - (1.9 - 1.1 * math.sin(min(1, v / 7) * math.pi * .55)) * u / 12), 11.6 - v * 1.1, .18 + .16 * math.sin(u * 1.5)) for u in range(13)] for v in range(11)], .05, "velvet", 0); P.lathe((s * 5.2, 3.4, .3), (s, .25, 0), [(-.5, .32), (.5, .30)], "gold", 10)
P.b(0, 13.4, .45, 9.6, 2.7, .30, "gold", bev=.10); P.b(0, 13.4, .60, 9.1, 2.2, .14, "ink", bev=.05); [P.lathe((-7 + i * 1.0, 12.6, .58), (0, 0, 1), [(0, .17), (.12, .10)], "lit", 8) for i in range(15) if abs(-7 + i) > 5]
P = Piece("bigtop")      # the tent of the fair, painted on boards: fourteen wide, fifteen high
def tent(u, y): return u * lerp(7.0, 5.6, min(1, y / 6)) if y <= 6 else u * 6.6 * ((14 - y) / 8) ** 1.35
strut(P, -2, 9); N_ = 10
for i in range(N_):
    u0, u1 = -1 + 2 * i / N_, -1 + 2 * (i + 1) / N_; ys = [0, 6]; P.fan([(tent(u0, 0), 0, 0), (tent(u1, 0), 0, 0), (tent(u1, 6), 6, 0), (tent(u0, 6), 6, 0)], "cloth" if i % 2 else "copper"); yy = [6, 7.5, 9, 10.5, 12, 13.2, 14]
    for a, c in zip(yy, yy[1:]): P.fan([(tent(u0, a + .001) , a, .1), (tent(u1, a + .001), a, .1), (tent(u1, c), c, .1), (tent(u0, c), c, .1)], "porcelain" if i % 2 else "velvet")
P.tube([(-6.8 + 13.6 * i / 40, 5.9 - .45 * abs(math.sin(i / 40 * math.pi * 10)), .16) for i in range(41)], .12, "gold", 5); P.fan([(-1.3, 0, .06), (1.3, 0, .06), (.9, 3.2, .06), (0, 4.2, .06), (-.9, 3.2, .06)], "ink"); P.rod((0, 13.8, .1), (0, 16.2, .1), .07, "gold", 5); cut(P, [(0, 16.2), (2.0, 15.7), (0, 15.2)], .1, "teal", .04)
P = Piece("ferris")      # a great wheel of one metre: rim, spokes, lamps, ten boats
[P.ringlathe((0, 0, 0), [(-.02, r - .012), (.02, r - .012), (.02, r + .012), (-.02, r + .012)], m, 40) for r, m in ((1.0, "gold"), (.86, "porcelain"), (.30, "gold"))]
for i in range(10): a = i * tau / 10; c, s_ = math.cos(a), math.sin(a); P.tube([(0, 0, 0), (c, s_, 0)], .012, "porcelain", 4); P.tube([(c * .3, s_ * .3, 0), (math.cos(a + .31) * .86, math.sin(a + .31) * .86, 0)], .008, "gold", 4); P.lathe((c, s_, .02), (0, 0, 1), [(0, .035), (.03, .02)], "lit", 8); P.lathe((c * 1.07, s_ * 1.07, 0), (0, 0, 1), [(-.05, .075), (.05, .075)], ["velvet", "teal", "copper"][i % 3], 10)
P.lathe((0, 0, 0), (0, 0, 1), [(0, .11), (.05, .09), (.07, .01)], "velvet", 14)
P = Piece("flags"); P.tube([(-6 + 12 * i / 20, -1.6 * (1 - ((i - 10) / 10) ** 2), 0) for i in range(21)], .04, "rope", 4)      # twelve metres of little flags
for i in range(12): x = -5.5 + i; y = -1.6 * (1 - (x / 6) ** 2); P.fan([(x - .36, y, .02), (x, y - .95, .06), (x + .36, y, .02)], ["velvet", "gold", "teal", "porcelain"][i % 4])
P = Piece("light")      # a lighthouse, fourteen high, on its rock
rimmed(P, [(-3.4, 0), (3.6, 0), (2.6, 1.6), (1.2, 2.3), (-1.0, 2.6), (-2.6, 1.3)], "wood", .09, -.1)
for i in range(6): a, c = 2 + i * 1.5, 2 + (i + 1) * 1.5; P.lathe((0, a, 0), (0, 1, 0), [(0, 1.5 - .09 * i), (1.5, 1.5 - .09 * (i + 1))], "velvet" if i % 2 else "porcelain", 16)
P.lathe((0, 11, 0), (0, 1, 0), [(0, 1.35), (.25, 1.4), (.3, .8)], "gold", 16); P.lathe((0, 11.3, 0), (0, 1, 0), [(0, .7), (1.5, .7)], "lit", 12); P.lathe((0, 12.8, 0), (0, 1, 0), [(0, 1.05), (.7, .5), (1.2, .06)], "teal", 14)
P = Piece("fish")      # a painted fish on two strings, it looks to the left
[P.rod((x, .6, -.1), (x, 24, -.1), .035, "rope", 4) for x in (-1.0, 1.1)]; rimmed(P, [(-2.6, 0), (-1.9, .8), (-.6, 1.25), (.9, .95), (1.9, .3), (3.1, 1.15), (2.8, 0), (3.1, -1.15), (1.9, -.3), (.9, -.95), (-.6, -1.2), (-1.9, -.75)], "teal", .07); disc(P, -1.6, .3, .06, .28, "porcelain"); disc(P, -1.66, .3, .09, .13, "ink"); [P.tube([(x + .5 * math.cos(a), .55 * math.sin(a), .06) for a in [math.pi * .6 + k * math.pi * .8 / 6 for k in range(7)]], .05, "gold", 4) for x in (-.1, .7, 1.4)]; P.fan([(-.3, 1.2, .05), (.8, 1.05, .05), (.5, 1.9, .05)], "gold")
P = Piece("bolt"); P.rod((0, 2.9, -.1), (0, 26, -.1), .04, "rope", 4); rimmed(P, [(-.4, 3), (1.2, 3), (.4, .8), (1.5, .8), (-.9, -3.4), (-.1, -.5), (-1.2, -.5)], "gold", .07)
P = Piece("brolly")      # an umbrella the wind has taken, on a string
P.rod((0, 1.2, 0), (0, 26, 0), .03, "rope", 4)
for q in range(8): a, c = q * tau / 8, (q + 1) * tau / 8; P.raw([G(0, 1.0, 0)] + [G(math.cos(b) * r, y, math.sin(b) * r) for r, y in ((.9, .7), (1.6, 0)) for b in (a, (a + c) / 2, c)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3)], "velvet" if q % 2 else "porcelain")
P.tube([(0, 1, 0), (0, -1.5, 0), (.15, -1.75, 0), (.35, -1.6, 0)], .05, "gold", 5)
P = Piece("rain"); R2 = random.Random(3)      # rain of the theatre: strings with beads of glass, six wide, sixteen long
for i in range(9): x = -2.8 + i * .7; P.rod((x, 0, 0), (x - 1.4, -16, 0), .018, "porcelain", 3); [P.lathe((x - 1.4 * k / 16, -k, 0), (-.09, -1, 0), [(0, .01), (.16, .06), (.26, .01)], "glass", 5) for k in [R2.uniform(.5, 15.5) for _ in range(7)]]
P = Piece("fort"); strut(P, 2, 8); M_ = [(-6, 0), (6, 0), (6, 7)]      # his fort: a wall with teeth and two towers
for i in range(6): x = 6 - i * 2; M_ += [(x - 1, 7), (x - 1, 6), (x - 2, 6), (x - 2, 7)] if i < 5 else []
M_ += [(-5, 7), (-6, 7)]; rimmed(P, M_, "wood", .09); [rimmed(P, [(x - 1.7, 0), (x + 1.7, 0), (x + 1.7, 9), (x + 2.1, 9.4), (x + 2.1, 10.6), (x + .8, 10.6), (x + .8, 9.9), (x - .8, 9.9), (x - .8, 10.6), (x - 2.1, 10.6), (x - 2.1, 9.4), (x - 1.7, 9)], "iron", .09, .15) for x in (-6, 6)]; [P.fan([(x - .35, y, .2), (x + .35, y, .2), (x + .35, y + 1.5, .2), (x - .35, y + 1.5, .2)], "velvet") for x in (-6, 6) for y in (3, 6.4)]; [P.lathe((x, 3.6, 0), (0, 0, 1), [(0, .62), (.5, .55), (.5, .36), (.2, .34)], "gold", 14) for x in (-2.4, 0, 2.4)]
P = Piece("banner")      # his flag, ten long, hanging, torn at the foot
P.rod((-1.5, 0, 0), (1.5, 0, 0), .10, "gold", 6); [P.rod((x, 0, 0), (x, 20, 0), .035, "rope", 4) for x in (-1.3, 1.3)]; P.sheet([[(-1.25 + 2.5 * u / 10, -v * (1.0 if v < 8 else 1.0 + .10 * abs(math.sin(u * 1.9)) * (v - 7)), .12 * math.sin(u * 1.2 + v * .4)) for u in range(11)] for v in range(10)][::-1], .04, "velvet", 0); crown(P, 0, -4.6, .22, 1.7, 1.1); [P.tube([(s * 1.15, -v, .16 + .12 * math.sin((5 + s * 5) * 1.2 + v * .4)) for v in range(8)], .05, "gold", 4) for s in (-1, 1)]
P = Piece("smokecut"); P.rod((0, 0, -.2), (0, -10, -.2), .09, "plank", 5); rimmed(P, [(math.cos(a) * (2.0 + .45 * math.cos(a * 6)), 1.2 + math.sin(a) * (1.5 + .35 * math.cos(a * 6))) for a in [k * tau / 48 for k in range(48)]], "cloth", .08); star(P, 0, 1.0, .06, 1.1, "velvet", 8, .55); star(P, 0, 1.0, .10, .62, "gold", 8, .5)      # the smoke of a shot, sawn out
P = Piece("star"); star(P, 0, 0, .05, 1.0, "gold"); star(P, 0, 0, .09, .55, "porcelain")

# ================================================================== finish: shade, then one material and what it is made of in the coordinates
KIT = [p for p in KIT if not ONLY or p.name in ONLY]; objs = []; total = 0
for P in KIT:
    names = list(P.names); tone = P.tone; mi = list(P.m); o = P.make(); assert len(o.data.polygons) == len(tone), P.name
    shade([o], (), 18, 2.2 if not P.name.startswith("far") else 5.0, sharp=34); uv = o.data.uv_layers.new(name="UVMap")
    at = o.data.color_attributes["Color"]; big = {p.index for p in o.data.polygons if p.area > 9}
    for p in o.data.polygons:      # a wall has one corner in the shade, not the whole wall
        if p.index in big:
            for li in p.loop_indices: k = at.data[li].color; at.data[li].color = (k[0], k[1] * .3, 0, max(.78, k[3]))
        u = (ROLES.index(names[mi[p.index]]) + .5) / 16
        for li in p.loop_indices: uv.data[li].uv = (u, tone[p.index])
    o.data.materials.clear(); o.data.materials.append(mat("kit")); o.data.polygons.foreach_set("material_index", [0] * len(mi)); objs.append(o); total += tris(o); print("%-10s %5d" % (P.name, tris(o)))
print("all", total)
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_normals=True, export_texcoords=True, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT')
