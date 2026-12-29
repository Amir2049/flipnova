"""THE DUEL (8.0): the city that is cut, the pieces of it that fall, what hangs in his room and what stands in yours. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/rift.py -- OUT.glb
The sewing kit of sky.py (class M). Places and widths of the roofs come from sim/duel.gd: one source. Towers are hollow: shaders/rift_cloth.gdshader cuts them in two and paints the inside as a cut surface."""
import sys, os, re, ast
HERE = os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(HERE, 'sky.py')).read().split('# ================================================================== the whale')[0])
duel = open(os.path.join(HERE, '../../sim/duel.gd')).read(); FLOORS = [ast.literal_eval(q) for q in re.findall(r'"floor": (\[\[.*?\]\])', duel)]
WALL = [lin(c) for c in ("1C3A72", "24508C", "1A2C66", "2E3F8C", "1E5A84", "2A2E74")]; DEEP, RIB, SNOW, LAMP, COOL, OFF_, BLOOD, STEEL, DARK = [lin(c) for c in ("0C1436", "3F6CB0", "B8D4F4", "FFC860", "8FE8FF", "14204C", "FF2F4C", "AFC2DC", "0A0C22")]
def quad(m, a, b, c, d, col, k=0): o = len(m.v); m.v += [a, b, c, d]; m.c += [(*col, 1)] * 4; m.uv += [(p[0] + p[2] * .3, p[1] + p[2]) for p in (a, b, c, d)]; m.k += [(k, 0)] * 4; m.f.append((o, o + 1, o + 2, o + 3)); m.smooth.append(False)
def windows(m, x0, x1, y0, y1, z, q, dx=1.5, dy=2.3, w=.72, h=1.25, lit=.42):
    nx = max(1, int((x1 - x0) / dx)); ny = max(1, int((y1 - y0) / dy)); sx = (x1 - x0) / nx; sy = (y1 - y0) / ny
    for j in range(ny):
        row = q.random() < .12
        for i in range(nx):
            x = x0 + (i + .5) * sx; y = y0 + (j + .5) * sy; on = q.random() < (.9 if row else lit); c = (LAMP if q.random() < .84 else COOL) if on else OFF_; s = .55 + .45 * q.random() if on else 1
            quad(m, (x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z), tuple(v * s for v in c), 2 if on else 0)
def tier(m, x0, x1, y0, y1, d, col, q, lit=.42, ribs=True):
    cx = (x0 + x1) / 2; m.box((cx, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, d), col); m.box((cx, y1 + .15, 0), (x1 - x0 + .9, .7, d + .9), RIB, top=SNOW); m.box((cx, y1 - .55, d / 2 + .16), (x1 - x0 + .3, .18, .2), GOLD, 4)
    windows(m, x0 + .7, x1 - .7, y0 + .6, y1 - 1.2, d / 2 + .04, q, lit=lit)
    if ribs:
        for i in range(int((x1 - x0) / 3.6) + 1): x = x0 + .35 + (x1 - x0 - .7) * i / max(1, int((x1 - x0) / 3.6)); m.box((x, (y0 + y1) / 2 - .4, d / 2 + .10), (.34, y1 - y0 - .8, .34), RIB)
def cone(m, a, b, r, col, k=0, seg=8): m.tube([a, tuple((p + s) / 2 for p, s in zip(a, b)), b], [r, r * .5, .02], col, k, seg)
def spool(m, x, y, r, h, col): m.tube([(x, y, 0), (x, y + .5, 0)], r, GOLD, 4, 16); m.tube([(x, y + .5, 0), (x, y + h - .5, 0)], r * .74, col, 0, 16); m.tube([(x, y + h - .5, 0), (x, y + h, 0)], r, GOLD, 4, 16); [m.tube([(x + r * .75 * math.cos(tau * j / 16), y + .8 + i * .55, r * .75 * math.sin(tau * j / 16)) for j in range(17)], .11, mix(col, SNOW, .3), 0, 4) for i in range(int((h - 1.4) / .55))]
def button(m, x, y, z, r): m.tube([(x, y, z - .3), (x, y, z + .3)], r, SNOW, 0, 24); m.tube([(x + r * math.cos(tau * j / 24), y + r * math.sin(tau * j / 24), z + .3) for j in range(25)], r * .10, GOLD, 4, 6); [m.tube([(x + a * r * .3, y + b * r * .3, z + .28), (x + a * r * .3, y + b * r * .3, z + .36)], r * .14, DEEP, 0, 8) for a in (-1, 1) for b in (-1, 1)]; [m.tube([(x - .3 * r, y + b * r * .3, z + .4), (x + .3 * r, y + b * r * .3, z + .4)], r * .05, LAMP, 2, 4) for b in (-1, 1)]
# ------------------------------------------------------------------ the towers of the city: foot on y 0
def tower(i):
    m = new("tower%d" % i); q = random.Random(40 + i); c = WALL[i % 6]
    if i == 0: tier(m, -5, 5, 0, 34, 8, c, q); tier(m, -3.6, 3.6, 34, 48, 6, c, q); tier(m, -2, 2, 48, 55, 4, c, q); m.tube([(0, 55, 0), (0, 70, 0)], [.5, .06], STEEL, 4, 8); m.tube([(-.3 + 1.0 * math.cos(tau * j / 14), 56.8 + 1.5 * math.sin(tau * j / 14), 0) for j in range(15)], .18, STEEL, 4, 6)      # a needle on top
    if i == 1: tier(m, -7, 7, 0, 38, 9, c, q); tier(m, -5, 5, 38, 47, 7, c, q); button(m, 0, 42.8, 3.9, 3.2); cone(m, (0, 47.3, 0), (0, 56, 0), 4.4, WALL[3])
    if i == 2: tier(m, -4, 4, 0, 52, 7, c, q, .5); spool(m, 0, 52.4, 3.6, 7.5, lin("E0486C")); m.tube([(0, 60, 0), (0, 65, 0)], .1, GOLD, 4, 5)
    if i == 3: tier(m, -8, 8, 0, 27, 10, c, q); tier(m, -8, -1.2, 27, 40, 8, c, q); tier(m, 1.6, 8, 27, 35, 8, c, q); m.ball((-4.6, 41, 0), (3.2, 2.8, 3.2), lin("F0487A"), lin("8C2A78"), seg=18, rings=9); [m.tube([(-4.6 + 2.4 * math.cos(a), 42.6 + .6 * math.sin(a * 2), 1.6 * math.sin(a)), (-4.6 + 3.6 * math.cos(a), 45.6, 2.4 * math.sin(a))], .08, STEEL, 4, 4) or m.ball((-4.6 + 3.6 * math.cos(a), 45.6, 2.4 * math.sin(a)), .34, LAMP, k=2, seg=8, rings=5) for a in (.6, 1.6, 2.7, 3.9, 5.2)]      # a pin cushion
    if i == 4: tier(m, -3.4, 3.4, 0, 62, 6, c, q, .36); tier(m, -4.4, 4.4, 58, 66, 7, c, q, .8); cone(m, (0, 66, 0), (0, 76, 0), 3.2, WALL[1])
    if i == 5: tier(m, -9, 9, 0, 22, 9, c, q, .5); tier(m, -6, 6, 22, 31, 8, c, q); [cone(m, (x, 31, 0), (x, 36.5, 0), 1.6, WALL[4]) for x in (-4, 0, 4)]
for i in range(6): tower(i)
# ------------------------------------------------------------------ the roofs one stands on: the floor is y 0, everything else below it or behind z -3.4
def roof(k, w):
    m = new("roof%d" % k); q = random.Random(90 + k); h = w / 2; c = WALL[(k * 2 + 1) % 6]; D = 40
    m.box((0, -.32, -1.9), (w + .5, .64, 9.4), RIB, top=SNOW); m.box((0, -.80, 2.75), (w + .3, .22, .24), GOLD, 4); m.box((0, -D / 2 - .7, -1.9), (w - .5, D, 8.4), c); windows(m, -h + .9, h - .9, -D + 2, -2.2, 2.36, q, 1.7, 2.6, .85, 1.45, .46)
    for i in range(int(w / 4) + 1): m.box((-h + .5 + (w - 1) * i / int(w / 4), -D / 2 - 1.2, 2.42), (.42, D - 1, .42), RIB)
    for y in (-13.5, -26.5): m.box((0, y, 2.3), (w + .1, .6, .7), RIB, top=SNOW); m.box((0, y - .45, 2.5), (w - .1, .14, .5), GOLD, 4)
    m.tube([(-h, .85, -6.2), (0, .85, -6.2), (h, .85, -6.2)], .07, STEEL, 4, 5); [m.box((-h + .2 + (w - .4) * i / int(w / 2), .4, -6.2), (.10, .9, .10), STEEL, 4) for i in range(int(w / 2) + 1)]
    if k == 0: m.box((-h + 3, 1.9, -5.0), (3.6, 3.8, 2.6), c, top=SNOW); quad(m, (-h + 2.3, 0, -3.66), (-h + 3.7, 0, -3.66), (-h + 3.7, 2.4, -3.66), (-h + 2.3, 2.4, -3.66), LAMP, 2); [m.tube([(h - 3, y, -5), (h - 3, y + .8, -5)], 1.4, WALL[4], 0, 14) for y in (1.4, 2.2)]; cone(m, (h - 3, 3.0, -5), (h - 3, 4.4, -5), 1.6, RIB); [m.tube([(h - 3 + a, 0, -5 + b), (h - 3 + a * .8, 1.5, -5 + b * .8)], .1, STEEL, 4, 5) for a in (-1, 1) for b in (-1, 1)]
    if k == 1: spool(m, -2.2, 0, 1.5, 3.6, lin("22C8D8")); m.v[:] = m.v; [m.box((2 + i * 1.7, .55, -5.1), (1.2, 1.1, 1.2), WALL[(i + 2) % 6], top=SNOW) for i in range(2)]
    if k == 2: [m.tube([(-4 + i * 4, .1, -5), (-4 + i * 4, 2.2, -5)], .62, WALL[2], 0, 10) or m.tube([(-4 + i * 4, 2.1, -5), (-4 + i * 4, 2.5, -5)], .85, RIB, 0, 10) for i in range(3)]
    if k == 3: m.tube([(0, 0, -5.6), (0, 7.5, -5.6)], [.22, .08], STEEL, 4, 6); [m.tube([(-1.6 + .3 * i, 2.4 + 1.6 * i, -5.6), (1.6 - .3 * i, 2.4 + 1.6 * i, -5.6)], .06, STEEL, 4, 4) for i in range(3)]; m.ball((0, 7.6, -5.6), .3, BLOOD, k=2, seg=8, rings=5)
    if k == 4: m.box((h - 4, 2.4, -5.0), (5.4, 4.8, 2.6), c, top=SNOW); windows(m, h - 6.5, h - 1.5, .6, 4.4, -3.66, q, 1.6, 1.9, .8, 1.1, .8); button(m, -3, 2.6, -5.2, 2.0)
for k, f in enumerate(FLOORS[0]): roof(k, f[1] - f[0])
# spools stood in front of z -3.4: push what stands on roof 1 back
for m in ALL:
    if m.name == "roof1": m.v[:] = [(p[0], p[1], p[2] - 5.2) if p[1] > -.01 and abs(p[2]) < 1.7 and p[0] < 0 else p for p in m.v]
# ------------------------------------------------------------------ THE FALL: what was a storey a moment ago. Floor y 0, its underside torn off along one straight cut
def chunk(k, w):
    m = new("chunk%d" % k); q = random.Random(130 + k); h = w / 2; c = WALL[(k + 1) % 6]; s = (-1 if k % 2 else 1) * (.35 + .1 * (k % 3)); dep = 5.6
    def low(x): return -dep + s * x
    m.box((0, -.30, -1.6), (w + .3, .6, 7.4), RIB, top=SNOW); m.box((0, -.72, 2.15), (w + .2, .2, .22), GOLD, 4)
    for z, n in ((1.9, 1), (-5.0, -1)): quad(m, *([(-h, low(-h), z), (h, low(h), z), (h, -.6, z), (-h, -.6, z)][::n]), c)
    quad(m, (-h, low(-h), -5), (-h, low(-h), 1.9), (-h, -.6, 1.9), (-h, -.6, -5), c); quad(m, (h, low(h), 1.9), (h, low(h), -5), (h, -.6, -5), (h, -.6, 1.9), c); quad(m, (-h, low(-h), 1.9), (-h, low(-h), -5), (h, low(h), -5), (h, low(h), 1.9), BLOOD, 2)
    m.tube([(-h, low(-h), 1.95), (h, low(h), 1.95)], .10, lin("FFD0C0"), 2, 5)
    n = int(w / 1.7)
    for i in range(n):
        x = -h + (i + .5) * w / n
        for y in (-1.9, -3.9):
            if y - .8 > low(x) + abs(s) * .9: on = q.random() < .6; cc = LAMP if on else OFF_; quad(m, (x - .45, y - .7, 1.95), (x + .45, y - .7, 1.95), (x + .45, y + .7, 1.95), (x - .45, y + .7, 1.95), cc, 2 if on else 0)
    for x in (-h + .2, h - .2): m.box((x, (low(x) - .6) / 2, 1.95), (.4, -.6 - low(x), .4), RIB)
    [m.tube([(x, -.2, -4.6), (x + q.random() - .5, 1.2 + q.random(), -4.6)], .06, STEEL, 4, 4) for x in (-h + .6, h - .8)]
for k, f in enumerate(FLOORS[1]): chunk(k, f[1] - f[0])
# splinters of the city that rush by
for i in range(3):
    m = new("shard%d" % i); q = random.Random(170 + i); w, hh, d = ((3, 2.2, 2), (2, 4.5, 1.6), (5, 1.2, 2.4))[i]; m.box((0, 0, 0), (w, hh, d), WALL[i * 2], top=SNOW); windows(m, -w / 2 + .2, w / 2 - .2, -hh / 2 + .2, hh / 2 - .2, d / 2 + .02, q, 1.1, 1.4, .5, .8, .6)
# ------------------------------------------------------------------ his room: blades that hang by their rings, points down. Yours: the posts of a loom, a shuttle
m = new("hang"); K = 14; W_ = lambda u: 1.0 * (1 - u ** 2.2) + .04
m.grid([[(x * W_(i / K), -1.5 - 20 * i / K, z * (1 - .5 * i / K)) for x, z in ((-1, 0), (.2, .34), (1, 0), (.2, -.34))] for i in range(K + 1)], lambda i, j, p: (*mix(lin("5A6E9C"), lin("B4C6E8"), .5 + .5 * (j == 1)), 1), lambda i, j, p: (p[0], p[1]), lambda i, j, p: (4, 0), True, smooth=False)
m.tube([(-W_(i / K) * 1.0 - .01, -1.5 - 20 * i / K, 0) for i in range(K + 1)], .07, BLOOD, 2, 5); m.tube([(1.5 * math.cos(tau * j / 24), .4 + 1.9 * math.sin(tau * j / 24), 0) for j in range(25)], .30, STEEL, 4, 8); m.tube([(0, 2.2, 0), (0, 60, 0)], .05, BLOOD, 2, 4)
m = new("post"); m.box((0, 13, 0), (1.6, 30, 1.6), lin("204C98"), top=SNOW); [m.box((0, y, 0), (2.1, .5, 2.1), GOLD, 4) for y in (-1, 7, 15, 23)]; m.box((0, 0, 0), (3.0, 2.4, 3.0), lin("2A64B4"), top=SNOW); m.ball((0, 29.4, 0), 1.3, GOLD, k=4, seg=12, rings=8); [m.tube([(0, y, .8), (0, y, 1.0)], .5, COOL, 2, 12) for y in (3, 11, 19)]
m = new("beam"); m.tube([(-9, 0, 0), (9, 0, 0)], .7, GOLD, 4, 12); [m.tube([(x + .0, .75 * math.cos(tau * j / 12), .75 * math.sin(tau * j / 12)) if False else (x, .78 * math.cos(tau * j / 12), .78 * math.sin(tau * j / 12)) for j in range(13)], .10, COOL, 2, 4) for x in [-8 + i * .9 for i in range(19)]]
OBJ = [m.make() for m in ALL]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in OBJ]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_normals=True, export_texcoords=True, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
