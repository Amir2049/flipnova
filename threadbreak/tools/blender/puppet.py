"""THE KING'S SMALL PUPPETS. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/puppet.py -- OUT.glb
Parts by name (view/puppets.gd), each on its own origin, the joint: phead (mask and tall hat), pcoat, parm (a segment that hangs), pleg, psword; bhead (small pointed hat), bbell (the heavy one: an iron bell with a coat over it). Axes of the game: x right, y up, z to the eye. About 1.9 high without the hat."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
OUT = sys.argv[sys.argv.index('--') + 1]; reset(); Y = (0, 1, 0)
def mask(P, r, seg=20):      # an egg of white lacquer with the king's face in small: brows, two lights, a moustache
    P.lathe((0, 0, 0), Y, [(-.98 * r, .12 * r), (-.86 * r, .46 * r), (-.55 * r, .80 * r), (-.1 * r, .98 * r), (.4 * r, .96 * r), (.8 * r, .66 * r), (.95 * r, .25 * r)], "bone", seg)
    for s in (-1, 1):
        P.lathe((s * .36 * r, .10 * r, .84 * r), (s * .3, 0, 1), [(0, .23 * r), (.05 * r, .22 * r), (.08 * r, .12 * r)], "dark", 12); P.lathe((s * .37 * r, .10 * r, .90 * r), (s * .3, 0, 1), [(0, .13 * r), (.05 * r, .11 * r), (.07 * r, .02 * r)], "eye", 10)
        P.tube([(s * .10 * r, .30 * r, 1.0 * r), (s * .45 * r, .52 * r, .92 * r), (s * .74 * r, .44 * r, .66 * r)], [.07 * r, .09 * r, .03 * r], "dark", 6)
        P.tube([(s * .04 * r, -.34 * r, 1.0 * r), (s * .36 * r, -.46 * r, .98 * r), (s * .66 * r, -.26 * r, .78 * r), (s * .70 * r, -.06 * r, .74 * r)], [.09 * r, .11 * r, .07 * r, .02 * r], "dark", 7)
    P.tube([(0, .16 * r, .95 * r), (0, -.16 * r, 1.16 * r), (0, -.26 * r, .96 * r)], [.07 * r, .13 * r, .08 * r], "bone", 8); P.lathe((0, -.66 * r, .70 * r), (0, -.2, 1), [(0, .17 * r), (.06 * r, .13 * r)], "dark", 10)
# the guard: a hat as tall as his face, a coat with tails, long thin limbs
A = Part("phead"); mask(A, .33)
A.lathe((0, .18, -.02), Y, [(0, .30), (.04, .37), (.12, .38), (.44, .42), (.60, .36), (.67, .18), (.69, .03)], "dark", 20); A.lathe((0, .19, -.02), Y, [(0, .385), (.07, .395), (.09, .38)], "brass", 20)
A.lathe((0, .50, .385), (0, 0, 1), [(0, .11), (.03, .10), (.05, .04)], "brass", 12); A.tube([(.20, .72, .1), (.30, .98, .06), (.22, 1.14, .0)], [.03, .07, .01], "plate", 7)      # a badge, a red feather
C = Part("pcoat")      # origin: the neck
C.lathe((0, 0, 0), Y, [(-.86, .34), (-.70, .30), (-.52, .22), (-.34, .27), (-.12, .29), (-.03, .20), (.03, .10)], "plate", 18); C.lathe((0, 0, 0), Y, [(-.56, .235), (-.52, .25), (-.47, .235)], "dark", 18); C.lathe((0, 0, 0), Y, [(-.89, .35), (-.86, .365), (-.82, .335)], "brass", 18); C.box((0, -.515, .25), (.12, .10, .04), "brass", (0, 0, 0), .01)
C.lathe((0, 0, 0), Y, [(-.05, .19), (0, .26), (.03, .23), (.06, .12)], "bone", 16)
for s in (-1, 1):
    C.lathe((s * .30, -.10, 0), Y, [(-.05, .13), (0, .17), (.04, .14), (.07, .03)], "brass", 12)
    for k in range(4): C.lathe((s * .11, -.16 - .10 * k, .27 - .012 * k), (0, 0, 1), [(0, .035), (.025, .02)], "brass", 8)
def limb(name, L, r, cuff, shoe=False):      # hangs down from its joint
    P = Part(name); P.lathe((0, 0, 0), Y, [(-.07, .02), (-.05, .065), (0, .085), (.05, .065), (.07, .02)], "dark", 10); P.lathe((0, 0, 0), Y, [(-L * .5, r * .82), (-L * .45, r), (-.06, r * .9), (-.02, r * .5)], cuff, 10)
    P.lathe((0, -L * .52, 0), Y, [(-.05, .03), (-.03, .055), (.03, .055), (.05, .03)], "dark", 10); P.lathe((0, 0, 0), Y, [(-L, r * .62), (-L * .96, r * .80), (-L * .56, r * .9), (-L * .54, r * .5)], "bone" if not shoe else "dark", 10)
    if shoe: P.tube([(0, -L, -.06), (0, -L + .01, .10), (0, -L - .01, .24)], [.07, .08, .04], "dark", 8, True, .8)
    else: P.lathe((0, -L, 0), Y, [(-.11, .03), (-.08, .07), (0, .075), (.03, .04)], "bone", 10)
    return P
B, L = limb("parm", .56, .085, "plate"), limb("pleg", .80, .10, "bone", True)
W = Part("psword")      # origin: the grip, the blade along +y
W.lathe((0, 0, 0), Y, [(-.14, .03), (-.11, .05), (-.08, .03), (.06, .03)], "dark", 8); W.lathe((0, .07, 0), Y, [(0, .13), (.02, .14), (.04, .06)], "brass", 12); W.tube([(0, .10, 0), (.02, .55, 0), (.10, 1.02, 0), (.21, 1.32, 0)], [.075, .07, .055, .005], "steel", 6, True, .25)
# the heavy one: a bell of iron with teeth under it, he sits in it like a cork
H = Part("bhead"); mask(H, .36); H.lathe((0, .20, -.02), Y, [(0, .36), (.05, .40), (.09, .38), (.40, .16), (.62, .05), (.66, .02)], "plate", 18); H.lathe((0, .20, -.02), Y, [(0, .39), (.05, .42), (.08, .39)], "brass", 18); H.lathe((0, .86, -.02), Y, [(-.05, .03), (0, .07), (.05, .03)], "brass", 10)
D = Part("bbell")      # origin: the neck
D.lathe((0, 0, 0), Y, [(-1.12, .60), (-1.04, .68), (-.92, .66), (-.66, .52), (-.34, .44), (-.12, .34), (.02, .16)], "dark", 24); D.lathe((0, 0, 0), Y, [(-.40, .47), (-.30, .49), (-.10, .38), (.0, .30), (.04, .15)], "plate", 22)
for y, r in ((-.44, .475), (-.88, .67)): D.lathe((0, 0, 0), Y, [(y - .05, r), (y, r + .035), (y + .05, r - .01)], "brass", 24)
D.lathe((0, 0, 0), Y, [(-.03, .26), (.02, .32), (.06, .28), (.09, .14)], "bone", 16)
for i in range(7): a = i * math.tau / 7; D.spike((math.sin(a) * .47, -1.08, math.cos(a) * .47), (math.sin(a) * .50, -1.42, math.cos(a) * .50), .10, "steel", 6)
for i in range(8): a = (i + .5) * math.tau / 8; D.rivet((math.sin(a) * .60, -.66 - .12, math.cos(a) * .60), (math.sin(a), 0, math.cos(a)), "brass", .035)
# the one with a shield: a tall board with rounded top, brass rim, the king's face pressed into it. Origin: its middle, it looks along +z
S = Part("pshield"); pts = [(-.58, -.95), (.58, -.95), (.62, .35), (.46, .74), (.20, .94), (-.20, .94), (-.46, .74), (-.62, .35)]
S.box((0, -.28, 0), (1.16, 1.30, .12), "dark", bevel=.03); S.lathe((0, .34, 0), (0, 0, 1), [(-.06, .02), (-.06, .60), (.0, .64), (.06, .60), (.07, .02)], "dark", 26)
for a, b in zip(pts, pts[1:] + pts[:1]): S.tube([(a[0], a[1], .05), (b[0], b[1], .05)], [.055, .055], "brass", 6)
S.lathe((0, .22, .06), (0, 0, 1), [(0, .34), (.05, .33), (.12, .22), (.15, .06)], "bone", 22)
for s in (-1, 1):
    S.lathe((s * .12, .28, .18), (0, 0, 1), [(0, .07), (.03, .05)], "dark", 10); S.tube([(s * .02, .10, .20), (s * .16, .05, .19), (s * .32, .16, .13)], [.035, .05, .015], "dark", 6)
    for y in (-.80, -.35): S.rivet((s * .44, y, .07), (0, 0, 1), "brass", .06)
S.box((0, -.52, .07), (.62, .09, .05), "plate", bevel=.02)
# the stagehand: a flat cap, a scarf, sleeves rolled up. Small and round
K = Part("whead"); mask(K, .32); K.lathe((0, .20, -.02), Y, [(-.02, .30), (.03, .36), (.10, .37), (.17, .28), (.20, .05)], "plate", 18); K.tube([(-.20, .20, .24), (0, .17, .46), (.20, .20, .24)], [.05, .075, .05], "dark", 8, True, .5)
K.lathe((0, -.33, -.02), Y, [(-.06, .22), (0, .29), (.05, .24)], "brass", 16)
parts = [A, C, B, L, W, H, D, S, K]; objs = [p.make() for p in parts]
for o in objs: shade([o], (), 20, .5); print(o.name, tris(o))
save(OUT, objs)
