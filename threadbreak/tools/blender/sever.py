"""SEVER (8.0), the king's last hand: the one who cuts. The hero's own skeleton, so he can play the same poses, but another man: taller, narrow, a bone-white coat cut in long points, a face of porcelain with ONE cut down it, hair like threads cut off straight.
Behind his head stand the two finger rings of a pair of shears, in each hand he has one half of it.   BL -b --factory-startup --python-exit-code 1 -P tools/blender/sever.py -- OUT.glb"""
import os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, 'hero.py')).read(); __file__ = os.path.join(HERE, 'hero.py')
def sub(a, b): global src; assert src.count(a) == 1, (src.count(a), a[:60]); src = src.replace(a, b)
# the coat: closed over the breast, long, in points; no strap, no reel
sub('B.tube([(-.02, 1.335, .13), (.10, 1.27, .115)', '0 and B.tube([(-.02, 1.335, .13), (.10, 1.27, .115)'); sub('B.tube([(-.02, 1.335, .13), (-.12, 1.22, .10)', '0 and B.tube([(-.02, 1.335, .13), (-.12, 1.22, .10)')
sub('lerp(.60, .73, f), u), math.sin(a) * r * 1.02)', 'lerp(.34, .66, f), u) - .10 * abs(math.sin(a * 5)) * smooth(.75, 1, u) * (1 - f), math.sin(a) * r * 1.02)')
sub('w = lerp(.105, .135, u) * (1 - .55 * smooth(.82, 1, u))', 'w = lerp(.105, .125, u) * (1 - .93 * smooth(.55, 1, u))'); sub('lerp(.92, .30, u)', 'lerp(.92, .06, u)')
sub('ring(1.43, .165, .182, -.02, 26, .42, T2 - .42)', 'ring(1.44, .175, .190, -.03, 26, .62, T2 - .62), ring(1.56, .225, .235, -.055, 26, .92, T2 - .92), ring(1.63, .255, .255, -.075, 26, 1.25, T2 - 1.25)')
body, rest = src.split('# ---- head: hood'); END_ = rest.split('# ---- the reel alone')[1]
exec(body)
hx, hy = .03, 1.50
def oval(u, t, k=1.0): a = math.pi * u; w = math.sin(a) ** .8; return (hx + .012 + k * .150 * w * math.cos(t) * (1.0 if math.cos(t) > 0 else .95), hy - .02 + k * .205 * math.cos(a) - .012 * w * max(0, math.cos(t)) * (u > .5), k * (.118 - .030 * u) * w * math.sin(t))
HEAD = lambda x, y, z: {"head": 1}
B.sheet([[oval(lerp(.03, .97, i / 12), lerp(-1.75, 1.75, j / 16)) for j in range(17)] for i in range(13)], .014, "pale", 0, "trim"); put(HEAD)      # the mask
B.sheet([[oval(lerp(.03, .97, i / 10), t, .93) for t in [k * T2 / 20 for k in range(20)]] for i in range(11)], .01, "void", 0, closed=True); put(HEAD)
B.tube([(p[0] + .004, p[1], .006 * math.sin(i * 2.2)) for i, p in enumerate(oval(u, 0) for u in [.10 + .078 * k for k in range(11)])], [.006, .014, .018, .016, .019, .016, .017, .014, .012, .009, .004], "void", 6); put(HEAD)      # the one cut down his face
for s in (-1, 1): B.tube([(q[0] + .004, q[1], q[2]) for q in (oval(.415, s * .30), oval(.40, s * .52), oval(.372, s * .80))], [.010, .026, .006], "glow", 6); put(HEAD)      # two slits
B.lathe((hx - .02, hy - .16, 0), (0, -1, 0), [(-.05, .06), (.02, .062), (.06, .07)], "void", 14); put(HEAD)
import random; R_ = random.Random(4)
for i in range(17):      # hair: threads swept back, each cut off straight
    a = (i - 8) / 8; z = .115 * a; up = .165 * (1 - .55 * a * a); l = .42 + .22 * R_.random() - .10 * abs(a); lift = .16 * (1 - abs(a)) + .10 * R_.random(); P = [(hx + .075 - .05 * abs(a), hy + up * .92, z * .85), (hx - .02, hy + up + .055, z * 1.05)] + [(hx - .02 - l * u, hy + up + .055 + lift * math.sin(u * 2.4) - .10 * u * u * (abs(a) + .3), z * (1.05 + .5 * u)) for u in (.3, .6, .85, 1)]
    B.tube(P, [.020, .034, .036, .031, .024, .021], "hair", 6); put(lambda x, y, z: {"head": 1} if x > -.10 else mix("hood1", "head", (x + .19) / .09) if x > -.19 else mix("hood2", "hood1", (x + .36) / .12))
o = B.make(); shade([o], (), 26, .30, sharp=34)
# ---- what does not hang on his bones: the rings behind him, one half of the shears, the pin that held them together
def hoop(P, c, r, t, m, flat=.6, n=40, tilt=0.0): P.tube([(c[0], c[1] + math.sin(k * T2 / n) * r * 1.12, c[2] + math.cos(k * T2 / n) * r) for k in range(n + 1)], t, m, 8, False, flat)
R = Part("rings")      # they stand across his way, x = forward: two loops of iron, one crossing the other, and the stumps of the blades below
for s in (-1, 1):
    hoop(R, (0, .10, s * .40), .40, .052, "steel"); hoop(R, (0, .10, s * .40), .335, .016, "glow", 1.0); R.tube([(0, -.28, s * .18), (0, -.62, s * .02), (0, -.92, -s * .10)], [.06, .055, .03], "steel", 8); R.lathe((0, -.60, 0), (1, 0, 0), [(-.05, .0), (-.05, .07), (.05, .07), (.06, .04), (.06, .0)], "brass", 14)
r = R.make(); shade([r], (), 20, .3, sharp=30)
N = Part("needle")      # one half of the shears; along x, his fist at 0
def blade(u): return lerp(.085, .012, u ** 1.5)
K = 12; P = [[(lerp(.10, 1.75, i / K), y * blade(i / K) + .05 * (i / K), z * (1 - .6 * i / K)) for y, z in ((-1, 0), (.55, .022), (1, .014), (1, -.014), (.55, -.022))] for i in range(K + 1)]
N.sheet(P, .001, "steel", 0, closed=True); N.tube([(lerp(.12, 1.74, i / 8), -blade(i / 8) + .05 * i / 8 - .004, 0) for i in range(9)], [.012] * 7 + [.008, .002], "glow", 6)
N.tube([(-.10, 0, 0), (.02, 0, 0), (.14, 0, 0)], [.030, .034, .045], "void", 8); N.tube([(-.24 + math.cos(k * T2 / 20) * .145, math.sin(k * T2 / 20) * .115 - .02, 0) for k in range(21)], .024, "steel", 8); n_ = N.make(); shade([n_], (), 12, .3, sharp=30)
arm_ = END_.split('n_ = N.make(); shade([n_], (), 12, .3, sharp=30)\n')[1]; exec(arm_.replace('"hero", tris(o), "spool"', '"sever", tris(o), "rings"'))
