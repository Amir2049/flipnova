"""THE TWO STRONG ONES. Run: BL -b --factory-startup --python-exit-code 1 -P tools/blender/strong.py -- OUT.glb
BIG JAW, the nutcracker who keeps the door: jbody (origin: hips), jhead (origin: neck), jjaw (origin: the hinge), jarm, jfore, jleg, jhammer (origin: the grip, head of it along +y)
LADY POINT, the dancer who never stops: lbody (origin: hips), lhead (origin: neck), lskirt (origin: waist), larm, lleg, lneedle. They look along +z, limbs hang down from their joint."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
OUT = sys.argv[sys.argv.index('--') + 1]; reset(); Y = (0, 1, 0)
def ring(P, y, r, m='brass', h=.05, seg=26): P.lathe((0, 0, 0), Y, [(y - h, r), (y, r + h * .8), (y + h, r)], m, seg)
# ------------------------------------------------------------------ BIG JAW: twice as wide as he is deep in mind. Shoulders like a cupboard, small legs, a mouth that is half his head
B = Part('jbody'); B.lathe((0, 0, 0), Y, [(-.30, .30), (-.18, .56), (.0, .66), (.35, .76), (.75, .98), (1.05, 1.06), (1.28, .92), (1.40, .55), (1.45, .30)], 'plate', 30)
B.lathe((0, 0, 0), Y, [(-.02, .70), (.06, .75), (.16, .74), (.22, .70)], 'dark', 30); B.box((0, .10, .73), (.40, .28, .10), 'brass', bevel=.03); B.box((0, .10, .79), (.20, .12, .06), 'dark', bevel=.02)
for y in (.42, .66, .90, 1.12):      # the frogs across his chest, each with two buttons
    r = .80 + (y - .42) * .36; B.tube([(-.52, y + .05, r * .80), (0, y, r * 1.02), (.52, y + .05, r * .80)], [.045, .055, .045], 'brass', 8)
    for s in (-1, 1): B.lathe((s * .30, y + .01, r * .95), (s * .25, 0, 1), [(0, .085), (.05, .07), (.07, .02)], 'bone', 12)
for s in (-1, 1):      # epaulettes with fringe
    B.lathe((s * 1.02, 1.16, 0), (s * .35, 1, 0), [(-.10, .30), (-.02, .42), (.06, .38), (.12, .15)], 'brass', 20)
    for k in range(9): a = k * math.tau / 9; B.tube([(s * 1.05 + .36 * math.sin(a), 1.08, .36 * math.cos(a)), (s * 1.08 + .40 * math.sin(a), .88, .40 * math.cos(a))], [.05, .025], 'brass', 6)
B.tube([(-.80, 1.26, .42), (0, .72, .98), (.62, .20, .62)], [.09, .10, .09], 'bone', 8, True, .5)      # a sash
H = Part('jhead'); H.lathe((0, 0, 0), Y, [(-.10, .36), (.02, .44), (.16, .60), (.36, .66), (.62, .64), (.80, .50), (.86, .30)], 'bone', 28)
H.box((0, .20, .34), (1.02, .16, .74), 'bone', bevel=.05)      # the upper gum
for k in range(6): H.box((-.40 + .16 * k, .09, .66), (.14, .17, .12), 'steel', bevel=.025)      # teeth like a fence
for s in (-1, 1):
    H.lathe((s * .27, .52, .56), (s * .30, .05, 1), [(0, .20), (.05, .19), (.08, .10)], 'dark', 16); H.lathe((s * .275, .52, .62), (s * .30, .05, 1), [(0, .11), (.05, .09), (.07, .02)], 'eye', 14)
    H.tube([(s * .06, .66, .66), (s * .30, .80, .60), (s * .58, .74, .34)], [.09, .12, .04], 'dark', 8)      # brows
    H.tube([(s * .03, .33, .74), (s * .32, .26, .74), (s * .62, .40, .50), (s * .80, .66, .34)], [.10, .15, .10, .02], 'dark', 9)      # a moustache that stands up
    H.lathe((s * .64, .22, .02), (s, 0, 0), [(-.05, .16), (.05, .18), (.10, .12)], 'brass', 16)      # the hinge
H.tube([(0, .56, .62), (0, .38, .84), (0, .30, .70)], [.09, .17, .10], 'bone', 10)
H.lathe((0, .74, -.03), Y, [(0, .58), (.05, .66), (.12, .66), (.18, .56)], 'dark', 28); H.lathe((0, .90, -.03), Y, [(0, .54), (.36, .62), (.72, .72), (.78, .70), (.80, .40)], 'plate', 28)      # the hat, wider above
H.lathe((0, .90, -.03), Y, [(.0, .57), (.07, .60), (.14, .57)], 'brass', 28); H.lathe((0, .90, -.03), Y, [(.68, .735), (.75, .76), (.81, .72)], 'brass', 28)
H.lathe((0, 1.28, .60), (0, .12, 1), [(0, .22), (.05, .20), (.08, .06)], 'brass', 18); H.tube([(0, 1.66, .30), (.10, 2.05, .22), (-.02, 2.40, .02)], [.07, .15, .02], 'eye', 9)
J = Part('jjaw')      # a drawer with teeth, it opens downward from the hinge
J.box((0, -.18, .40), (.98, .34, .78), 'bone', bevel=.07); J.box((0, -.02, .42), (.80, .06, .60), 'dark', bevel=.02); J.lathe((0, -.42, .55), Y, [(-.34, .02), (-.22, .15), (-.02, .24), (.08, .22)], 'dark', 14)      # his beard
for k in range(6): J.box((-.40 + .16 * k, .04, .72), (.14, .18, .11), 'steel', bevel=.025)
A = Part('jarm'); A.lathe((0, 0, 0), Y, [(-.78, .16), (-.70, .25), (-.36, .31), (-.04, .30), (.12, .20), (.16, .05)], 'plate', 18); ring(A, -.66, .25)
F = Part('jfore'); F.lathe((0, 0, 0), Y, [(-.10, .16), (.0, .22), (.08, .16)], 'dark', 16); F.lathe((0, 0, 0), Y, [(-.66, .30), (-.60, .36), (-.42, .30), (-.10, .22), (-.02, .16)], 'plate', 18); ring(F, -.56, .35)
F.lathe((0, -.84, 0), Y, [(-.24, .06), (-.18, .22), (0, .28), (.16, .24), (.22, .12)], 'bone', 16)
G = Part('jleg'); G.lathe((0, 0, 0), Y, [(-.52, .20), (-.46, .25), (-.10, .27), (.05, .20)], 'bone', 16); G.lathe((0, 0, 0), Y, [(-.98, .27), (-.92, .30), (-.60, .25), (-.52, .28), (-.48, .27)], 'dark', 18); G.tube([(0, -.93, -.12), (0, -.93, .22), (0, -.98, .46)], [.20, .24, .13], 'dark', 12, True, .7); ring(G, -.52, .28)
M = Part('jhammer'); M.tube([(0, -.55, 0), (0, 1.75, 0)], [.075, .085], 'dark', 10); ring(M, -.5, .09); ring(M, 1.10, .10); M.lathe((0, 1.85, 0), (0, 0, 1), [(-.78, .40), (-.70, .50), (-.52, .50), (-.46, .40), (.46, .40), (.52, .50), (.70, .50), (.78, .40)], 'steel', 26); M.lathe((0, 1.85, 0), (0, 0, 1), [(-.12, .42), (-.08, .46), (.08, .46), (.12, .42)], 'brass', 26)
for s in (-1, 1): M.lathe((0, 1.85, s * .78), (0, 0, s), [(0, .36), (.03, .30)], 'dark', 24)
# ------------------------------------------------------------------ LADY POINT: a compass that dances
C = Part('lbody'); C.lathe((0, 0, 0), Y, [(-.12, .10), (-.04, .20), (.06, .21), (.24, .13), (.44, .19), (.60, .23), (.72, .19), (.80, .08), (.92, .06)], 'plate', 22)
for s in (-1, 1): C.tube([(s * .03, .06, .20), (s * .05, .28, .14), (s * .13, .58, .20), (s * .17, .74, .08)], [.022, .022, .022, .02], 'brass', 6); C.lathe((s * .23, .72, 0), (s, .3, 0), [(-.05, .06), (0, .11), (.05, .09), (.08, .02)], 'brass', 12)
for k in range(4): C.tube([(-.06, .16 + .10 * k, .16 + .012 * k), (.06, .22 + .10 * k, .17 + .012 * k)], [.012, .012], 'bone', 5)
L = Part('lhead'); r = .27; L.lathe((0, .20, 0), Y, [(-1.02 * r, .10 * r), (-.9 * r, .42 * r), (-.55 * r, .80 * r), (0, r), (.5 * r, .92 * r), (.86 * r, .52 * r), (.98 * r, .2 * r)], 'bone', 22)
for s in (-1, 1):
    L.lathe((s * .105, .23, .235), (s * .3, 0, 1), [(0, .072), (.02, .066), (.03, .03)], 'dark', 12); L.lathe((s * .108, .23, .255), (s * .3, 0, 1), [(0, .040), (.02, .03)], 'eye', 10); L.tube([(s * .16, .27, .235), (s * .25, .33, .17)], [.018, .004], 'dark', 5); L.tube([(s * .04, .34, .255), (s * .12, .38, .235), (s * .20, .35, .185)], [.012, .018, .006], 'dark', 5)
L.lathe((0, .085, .255), (0, -.2, 1), [(0, .045), (.02, .03)], 'plate', 10); L.lathe((0, .27, -.05), Y, [(-.16, .20), (-.04, .285), (.10, .285), (.22, .17), (.26, .05)], 'dark', 20); L.lathe((0, .53, -.10), Y, [(-.06, .06), (0, .14), (.12, .15), (.20, .05)], 'dark', 16)      # hair, a knot of it
L.tube([(-.26, .72, -.10), (.26, .52, -.10)], [.016, .016], 'brass', 6)
for k in range(5): a = (k - 2) * .42; L.spike((.28 * math.sin(a), .42, .22 * math.cos(a) - .04), (.34 * math.sin(a), .42 + .24 - .05 * abs(k - 2), .24 * math.cos(a) - .04), .032, 'brass', 5)      # a small crown
K = Part('lskirt')      # a saw blade of stiff cloth: twelve leaves with a bright edge
n = 14
for ly, (r0, r1, y0, y1, m) in enumerate([(.16, .98, .02, .10, 'plate'), (.16, .84, -.03, -.02, 'bone')]):
    for k in range(n):
        a0, a1 = (k + .5 * ly) * math.tau / n, (k + 1 + .5 * ly) * math.tau / n; am = (a0 + a1) / 2; P0 = lambda a, rr, y: (rr * math.sin(a), y, rr * math.cos(a)); th = .02
        v = [P0(a0, r0, y0), P0(a1, r0, y0), P0(a1, r1 * .90, y1), P0(am, r1 * 1.06, y1 + .03), P0(a0, r1 * .90, y1)]; low = [(x, y - th, z) for x, y, z in v]
        K.raw(v + low, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)], m)
        if ly == 0: K.tube([v[4], v[3], v[2]], [.018, .022, .018], 'brass', 5)
ring(K, .06, .19, 'brass', .035)
E1 = Part('larm'); E1.lathe((0, 0, 0), Y, [(-.40, .035), (-.36, .05), (-.05, .06), (.03, .06), (.07, .02)], 'bone', 10); E1.lathe((0, -.42, 0), Y, [(-.05, .03), (0, .05), (.05, .03)], 'brass', 10); E1.lathe((0, 0, 0), Y, [(-.86, .025), (-.80, .04), (-.50, .045), (-.45, .03)], 'plate', 10); E1.lathe((0, -.88, 0), Y, [(-.16, .008), (-.08, .035), (0, .04), (.03, .03)], 'bone', 9)
Q = Part('lleg'); Q.lathe((0, 0, 0), Y, [(-.60, .06), (-.40, .085), (-.05, .10), (.04, .07)], 'bone', 12); Q.lathe((0, -.62, 0), Y, [(-.06, .04), (0, .07), (.06, .04)], 'brass', 12); Q.lathe((0, 0, 0), Y, [(-1.05, .045), (-.84, .07), (-.66, .055)], 'bone', 12); Q.lathe((0, 0, 0), Y, [(-1.55, .004), (-1.30, .035), (-1.12, .055), (-1.02, .06), (-.98, .05)], 'steel', 12)      # the foot is a needle
Z = Part('lneedle'); Z.tube([(0, 0, -.55), (0, 0, .35), (0, 0, .62)], [.030, .045, .003], 'steel', 8); Z.ringlathe((0, 0, -.60), [(.05, -.012), (.075, 0), (.05, .012)], 'brass', 12)
parts = [B, H, J, A, F, G, M, C, L, K, E1, Q, Z]; objs = [p.make() for p in parts]
for o in objs: shade([o], (), 18, .5); print(o.name, tris(o))
save(OUT, objs)
