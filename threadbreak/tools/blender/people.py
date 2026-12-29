"""THE PEOPLE (12.0): him, SEVER and SEVER's men with real proportions. The body is Blender Studio's CC0 human base mesh (docs/PHOTO_SOURCES.md), set into the hero's own rest pose, so every pose of view/moves.gd still fits; what they wear is grown from it and dropped on it with a cloth simulation, so that the folds are real folds.
BL -b --factory-startup --python-exit-code 1 -P tools/blender/people.py -- hero|sever|offcut OUT.glb human_base_meshes_bundle.blend"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, 'hero.py')).read(); __file__ = os.path.join(HERE, 'hero.py'); A_ = sys.argv[sys.argv.index('--') + 1:]; WHO, OUT_, BUNDLE = A_[0], A_[1], A_[2]; sys.argv = ['x', '--', OUT_]
exec(src.split('# ---- trunk')[0]); END_ = src.split('# ---- the reel alone')[1]; REEL_ = 'def reel(' + src.split('def reel(')[1].split('\nreel(B')[0]; exec(REEL_)
import numpy as np
from mathutils import noise
# ------------------------------------------------------------------ the body, from its own stance into the rest pose of the bones (all in the game's axes: x forward, y up, z to the eye)
with bpy.data.libraries.load(BUNDLE) as (a, b): b.objects = ['GEO-body_male_realistic']
bo = b.objects[0]; bpy.context.collection.objects.link(bo); bo.modifiers.clear(); bo.parent = None; bo.matrix_world = Matrix(); [bo.vertex_groups.remove(g) for g in list(bo.vertex_groups)]
J = {"hips": (0, .93, 0), "spine": (0, 1.02, 0), "chest": (0, 1.17, -.01), "head": (.0, 1.44, 0), "top": (.03, 1.69, 0)}      # his own joints, x forward
for i, s in ((0, -1), (1, 1)): J.update({f"arm{i}": (-.012, 1.345, s * .178), f"fore{i}": (-.02, 1.075, s * .305), f"hand{i}": (.055, .825, s * .392), f"tip{i}": (.115, .70, s * .432), f"leg{i}": (-.005, .885, s * .098), f"shin{i}": (.0, .475, s * .135), f"foot{i}": (-.055, .085, s * .172), f"toe{i}": (.075, .02, s * .205)})
def B_(p): return Vector((-p[2], -p[0], p[1]))      # game -> the base mesh: it looks along -y, its right is -x
NEXT = {"hips": "spine", "spine": "chest", "chest": "head", "head": "top", **{f"{a}{i}": f"{b}{i}" for a, b in (("arm", "fore"), ("fore", "hand"), ("hand", "tip"), ("leg", "shin"), ("shin", "foot"), ("foot", "toe")) for i in (0, 1)}}
am = bpy.data.armatures.new("t"); ta = bpy.data.objects.new("t", am); bpy.context.collection.objects.link(ta); bpy.context.view_layer.objects.active = ta; bpy.ops.object.mode_set(mode='EDIT')
for n, m in NEXT.items(): e = am.edit_bones.new(n); e.head = B_(J[n]); e.tail = B_(J[m])
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); bo.select_set(True); ta.select_set(True); bpy.context.view_layer.objects.active = ta; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
NAMES = list(NEXT); P = np.array([(-v.co.y, v.co.z, -v.co.x) for v in bo.data.vertices]); WG = np.zeros((len(P), len(NAMES))); gi = {g.index: NAMES.index(g.name) for g in bo.vertex_groups if g.name in NAMES}
for v in bo.data.vertices:
    for g in v.groups:
        if g.group in gi: WG[v.index, gi[g.group]] = g.weight
assert (WG.sum(1) > 0).mean() > .99, (WG.sum(1) > 0).mean(); WG /= np.maximum(WG.sum(1, keepdims=True), 1e-6)
TO = {n: np.array(BONES[n][0], float) for n in NAMES}; TO["top"] = np.array((.03, 1.62, 0.)); TO["head"] = np.array((.0, 1.375, 0.))
for i, s in ((0, -1), (1, 1)): TO[f"tip{i}"] = TO[f"hand{i}"] + np.array((.012, -.135, 0)); TO[f"toe{i}"] = TO[f"foot{i}"] + np.array((.135, -.062, s * .02))
def turn(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
Q = np.zeros_like(P)
for k, n in enumerate(NAMES):
    a, a2, t, t2 = np.array(J[n]), np.array(J[NEXT[n]]), TO[n], TO[NEXT[n]]; R = turn(a2 - a, t2 - t); L = np.linalg.norm(t2 - t) / np.linalg.norm(a2 - a); d = (t2 - t) / np.linalg.norm(t2 - t); q = (P - a) @ R.T; al = q @ d; q = q + np.outer(al * (L - 1), d); Q += WG[:, k:k + 1] * (q + t)
# the fingers close round what he holds
for i, s in ((0, -1), (1, 1)):
    h = WG[:, NAMES.index(f"hand{i}")] > .6; o = TO[f"hand{i}"]; u = o[1] - Q[:, 1]; r = .021; u0 = .082; Q[h, 0] = np.where(u[h] > .05, o[0] + .020 + (Q[h, 0] - o[0] - .020) * (1 - .42 * np.clip((u[h] - .05) / .03, 0, 1)), Q[h, 0]); g = h & (u > u0); th = np.minimum((u[g] - u0) / r, 3.5); w_ = (o[2] - s * .012) - Q[g, 2]; w_ *= s; cz = o[2] - s * (.012 + r); rr = r - w_ * .9; Q[g, 1] = o[1] - u0 - np.sin(th) * rr; Q[g, 2] = cz + s * np.cos(th) * rr
FACES = [tuple(p.vertices) for p in bo.data.polygons]; HB = list(BONES); bpy.data.objects.remove(bo); bpy.data.objects.remove(ta)
def G2(q): return [(x, -z, y) for x, y, z in q]
def weigh(o, near=1):      # weights of whatever was grown from him: those of the nearest places of his skin
    kd = KDTree(len(Q)); [kd.insert(Vector(q), i) for i, q in enumerate(G2(Q))]; kd.balance(); out = []
    for v in o.data.vertices:
        w = np.zeros(len(NAMES)); 
        for co, i, d in kd.find_n(v.co, 6): w += WG[i] / (d + .004)
        w /= w.sum(); out.append({NAMES[k]: float(w[k]) for k in range(len(NAMES)) if w[k] > .02})
    return out
def cut_(keep, off, name, sm=2):      # a piece of his skin, moved outwards
    me = bpy.data.meshes.new(name); ok = keep(Q[:, 0], Q[:, 1], Q[:, 2], WG); F = [f for f in FACES if all(ok[i] for i in f)]; used = sorted({i for f in F for i in f}); ix = {v: k for k, v in enumerate(used)}
    me.from_pydata(G2(Q[used]), [], [tuple(ix[i] for i in f) for f in F]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for k, n_ in enumerate(NAMES):      # it keeps the weights of the very skin it came from: trousers next to a hand stay trousers
        g = o.vertex_groups.new(name="w_" + n_); [g.add([ix[v]], float(WG[v][k]), 'REPLACE') for v in used if WG[v][k] > .01]
    b = bmesh.new(); b.from_mesh(me); [bmesh.ops.smooth_vert(b, verts=b.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True) for _ in range(sm)]; b.normal_update()
    for v in b.verts: y = v.co.z; v.co += v.normal * (off(v.co.x, y, -v.co.y) if callable(off) else off)
    b.to_mesh(me); b.free(); return o
def bake(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d), preserve_all_data_layers=True, depsgraph=d); o.modifiers.clear(); o.data = me
def skin_(name, arms=True): me = bpy.data.meshes.new(name); me.from_pydata(G2(Q), [], [f for f in FACES if arms or max(WG[i][ARM + HAND].sum() for i in f) < .4]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def drape(o, pin, grow=.07, frames=26, stiff=14.0, fine=1, bend=.35, pull=1.0, arms=True):      # cloth bigger than he is, held where `pin` says, falls into folds on him
    if fine: m = o.modifiers.new("s", 'SUBSURF'); m.levels = m.render_levels = fine; bake(o)
    hard = skin_("hard", arms); hard.modifiers.new("c", 'COLLISION'); hard.collision.thickness_outer = .006; hard.collision.cloth_friction = 12
    vg = o.vertex_groups.new(name="pin"); [vg.add([v.index], w, 'REPLACE') for v in o.data.vertices for w in [pin(v.co.x, v.co.z, -v.co.y)] if w > 0]
    c = o.modifiers.new("cloth", 'CLOTH'); q = c.settings; q.quality = 6; q.mass = .25; q.tension_stiffness = q.compression_stiffness = stiff; q.shear_stiffness = 6; q.bending_stiffness = bend; q.effector_weights.gravity = pull; q.vertex_group_mass = "pin"; q.pin_stiffness = 1.0; q.shrink_min = -grow; q.air_damping = 3; c.collision_settings.distance_min = .005; c.collision_settings.collision_quality = 3
    c.point_cache.frame_start = 1; c.point_cache.frame_end = frames; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    bake(o); bpy.data.objects.remove(hard); sc.frame_set(1); return o
def finish(o, thick, most):
    if thick: m = o.modifiers.new("t", 'SOLIDIFY'); m.thickness = thick; m.offset = -1; m.use_rim = True; bake(o)
    n = tris(o); 
    if n > most: m = o.modifiers.new("d", 'DECIMATE'); m.ratio = most / n; m.use_collapse_triangulate = True; bake(o)
    return o
def wear(o, material, fix=None):      # into the one mesh that has his bones
    names = {g.index: g.name[2:] for g in o.vertex_groups if g.name.startswith("w_")}; own = [{names[g.group]: g.weight for g in v.groups if g.group in names and g.weight > .02} for v in o.data.vertices]; w = weigh(o); kept = sum(1 for q in own if q); w = [q or z for q, z in zip(own, w)]; print("wear", o.name, kept, len(w))
    if fix: w = [fix(v.co.x, v.co.z, -v.co.y) or q for v, q in zip(o.data.vertices, w)]
    B.raw([tuple(v.co) for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons], material); s = [sum(q.values()) for q in w]; W.extend({k: a / t for k, a in q.items() if a > .001} for q, t in zip(w, s)); bpy.data.objects.remove(o)
def melt(o, size, sm=6):      # one closed smooth thing: the toes of a boot
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.holes_fill(b, edges=b.edges, sides=0); b.to_mesh(o.data); b.free(); m = o.modifiers.new("r", 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size; bake(o); m = o.modifiers.new("s", 'SMOOTH'); m.iterations = sm; m.factor = .6; bake(o); return o
ARM = [NAMES.index(f"{k}{i}") for k in ("arm", "fore") for i in (0, 1)]; HAND = [NAMES.index(f"hand{i}") for i in (0, 1)]; HEAD_ = NAMES.index("head"); FORE = [NAMES.index(f"fore{i}") for i in (0, 1)]
# ------------------------------------------------------------------ what lies ON something: found by looking for its surface
def tree(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
def back(c): return (c.x, c.z, -c.y)
def cling(T, pts, off, fine=4):
    out = []
    for i in range(len(pts) - 1):
        for k in range(fine): out.append(tuple(lerp(pts[i][j], pts[i + 1][j], k / fine) for j in range(3)))
    out.append(pts[-1]); res = []
    for p in out:
        c, n, _, _ = T.find_nearest(G(*p)); d = G(*p) - c; n = n if n.dot(d) >= 0 or d.length < .03 else -n; res.append(back(c + n * off))
    for _ in range(2): res = [res[0]] + [tuple((res[i - 1][j] + 2 * res[i][j] + res[i + 1][j]) / 4 for j in range(3)) for i in range(1, len(res) - 1)] + [res[-1]]
    return res
def band(o, y, keep, off, n=30):      # the outline of a thing at one height, a little further out
    q = np.array([(v.co.x, -v.co.y) for v in o.data.vertices if abs(v.co.z - y) < .022 and keep(v.co.x, -v.co.y)]); c = (q.min(0) + q.max(0)) / 2; a = [k * T2 / n for k in range(n)]; r = [max(((q - c) @ np.array((math.cos(t), math.sin(t)))).max(), .01) for t in a]
    r = [(r[k - 1] + 2 * r[k] + r[(k + 1) % n]) / 4 + off for k in range(n)]; P_ = []      # support distances -> points of the outline
    for k in range(n): t = a[k]; d = (r[(k + 1) % n] - r[k - 1]) / (a[1] * 2); P_.append((c[0] + r[k] * math.cos(t) - d * math.sin(t), y, c[1] + r[k] * math.sin(t) + d * math.cos(t)))
    return P_ + [P_[0]]
def strap(P_, h, m, thick=.006): B.sheet([[(x, y + k * h, z) for x, y, z in P_[:-1]] for k in (1, 0, -1)], thick, m, 0, closed=True)      # a flat strap round something
def pad(T, c, n, a, w, h, off, m="trim"):      # a rounded plate pressed on something: c = where, n = out of it, a = its breadth
    n, a = Vector(n).normalized(), Vector(a).normalized(); b = n.cross(a); b = b if b.y > 0 else -b; g = []
    for i in range(9):
        r = []
        for j in range(9):
            u, v = i / 4 - 1, j / 4 - 1; k = math.sqrt(1 - u * u / 2), math.sqrt(1 - v * v / 2); d = Vector(c) + a * (v * k[0] * w) + b * (-u * k[1] * h); q = T.ray_cast(G(*(d + n * .25)), -G(*n), .5); q = q[0] if q[0] is not None else G(*d); r.append(tuple(Vector(back(q)) + n * (off + .006 * (1 - max(abs(u), abs(v)) ** 3))))
        g.append(r)
    for _ in range(3): g = [[tuple((g[i][j][k] * 2 + g[max(i - 1, 0)][j][k] + g[min(i + 1, 8)][j][k] + g[i][max(j - 1, 0)][k] + g[i][min(j + 1, 8)][k]) / 6 for k in range(3)) for j in range(9)] for i in range(9)]
    B.sheet(g, .014, m, 0)
def patch(o, keep, off, name):      # a piece of something finished, laid over it
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v.co) for v in o.data.vertices], [], [tuple(p.vertices) for p in o.data.polygons]); q = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(q); b = bmesh.new(); b.from_mesh(me); b.normal_update()
    bmesh.ops.delete(b, geom=[v for v in b.verts if not keep(*back(v.co))], context='VERTS'); b.normal_update()
    for _ in range(4): bmesh.ops.smooth_vert(b, verts=b.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in b.verts: v.co += v.normal * off
    b.to_mesh(me); b.free(); return q
def loose(grid, name):      # a sheet of cloth from points
    n, m = len(grid), len(grid[0]); me = bpy.data.meshes.new(name); me.from_pydata([tuple(G(*p)) for r in grid for p in r], [], [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
HE = WHO == "hero"; LONG = WHO == "sever"; hem = .80 if not LONG else .86
# ---- trousers: wide over the calf, gathered at the boot
wide = .75 if HE else 1.0 if not LONG else .6
tr = cut_(lambda x, y, z, w: (y > .125) & (y < .99) & (w[:, ARM].sum(1) + w[:, HAND].sum(1) < .3), lambda x, y, z: (.012 + .014 * smooth(.84, .60, y) + .012 * smooth(.45, .25, y) - .016 * smooth(.19, .13, y)) * wide, "trousers")
drape(tr, lambda x, y, z: 1.0 if y > .92 or y < .145 else 0.0, .06); PADS = []
for i, s in (): q = patch(tr, lambda x, y, z: ((y - .462) / .070) ** 2 + ((z - TO[f"shin{i}"][2]) / .058) ** 2 < 1 and x > TO[f"shin{i}"][0] + .005, .012, "knee"); PADS.append(finish(q, .012, 460))
finish(tr, 0, 3800)
# ---- jacket
ja = cut_(lambda x, y, z, w: ((y > hem) | (w[:, ARM].sum(1) > .5)) & (y < 1.40) & (w[:, HAND].sum(1) < .45) & (w[:, HEAD_] < .55), lambda x, y, z: .020 + .010 * smooth(1.25, 1.0, y) + .008 * smooth(.95, .82, y), "jacket", 9)
drape(ja, lambda x, y, z: 1.0 if y > 1.33 or (abs(z) > .15 and y < .765) else .65 if y < hem + .03 else 0.0, .075 if not LONG else .05)
if 0: PADS.append(finish(patch(ja, lambda x, y, z: z > .10 and ((y - 1.255) / .085) ** 2 + ((x + .005) / .078) ** 2 < 1, .012, "pauldron"), .014, 520))
finish(ja, .016 if HE else .012, 4200 if HE else 6800); TJ = tree(ja); TT = tree(tr)
# ---- gloves, boots
if HE:      # bare hands and neck: a human being. The only light on him is the thread round his wrists
    o = cut_(lambda x, y, z, w: (w[:, HAND].sum(1) > .30) | ((y > 1.30) & (w[:, HEAD_] < .5) & (w[:, ARM].sum(1) < .2)), .004, "bare", 1); finish(o, 0, 3600); wear(o, "flesh")
else: o = cut_(lambda x, y, z, w: w[:, HAND].sum(1) > .30, .004, "gloves", 1); finish(o, 0, 2000); wear(o, "leather" if not LONG else "pale")
for i, s in ((0, -1), (1, 1)):
    o = melt(cut_(lambda x, y, z, w: (y < .25) & (z * s > 0), lambda x, y, z: .012 + .004 * smooth(.10, .04, y), "boot", 1), .012, 6); top = lambda x: x
    f = Q[(Q[:, 1] < .06) & (Q[:, 2] * s > 0)]; cx, cz = (f[:, 0].min() + f[:, 0].max()) / 2, (f[:, 2].min() + f[:, 2].max()) / 2; lx, lz = f[:, 0].max() - f[:, 0].min() + .035, f[:, 2].max() - f[:, 2].min() + .030; low = f[:, 1].min()
    B.sheet([[(cx + math.cos(a) * lx / 2 * (1 - .08 * k), .024 - .024 * k, cz + math.sin(a) * lz / 2 * (1.0 if math.cos(a) > -.3 else .86)) for a in [q * T2 / 22 for q in range(22)]] for k in (0, 1)], .004, "void", 0, closed=True); put(lambda x, y, z, i=i: {f"foot{i}": 1})
    for y in (.205, .150): strap(band(o, y, lambda x, z: True, .003, 18), .010, "trim", .004); put(lambda x, y, z, i=i: {f"shin{i}": 1})
    finish(o, 0, 850); wear(o, "pale" if HE else "leather")
    # pads on the knees and shoulders, straps round wrist and thigh
    if not LONG and not HE: pad(TT, (.03, .462, TO[f"shin{i}"][2]), (1, 0, 0), (0, 0, 1), .046, .064, .010); put(lambda x, y, z, i=i: {f"leg{i}": .45, f"shin{i}": .55})
    if not LONG and not HE: pad(TJ, (-.005, 1.245, s * .19), (0, .35, s), (1, 0, 0), .066, .078, .010); put(lambda x, y, z, i=i: {f"arm{i}": .8, "chest": .2})
    if not LONG and not HE: strap(band(tr, .60, lambda x, z: z * s > .02, .005, 22), .014, "trim"); put(lambda x, y, z, i=i: {f"leg{i}": 1})
    zs = lambda x, z: z * s > .13
    strap(band(ja, .785, zs, .005, 18), .014 if HE else .012, "glow" if HE else "trim"); put(lambda x, y, z, i=i: {f"fore{i}": 1})
# ---- belt, harness
TB = tr if HE else ja; strap(band(TB, .925, lambda x, z: abs(z) < .155, .007, 36), .019, "trim", .008); fx = band(TB, .925, lambda x, z: abs(z) < .155, .006, 36)[0][0]; B.box((fx + .004, .925, 0), (.018, .042, .056), "steel", bevel=.005); put(trunk)
hx, hy = .035, 1.497; HEAD = lambda x, y, z: {"head": 1}
hv = Q[(WG[:, HEAD_] > .6) & (Q[:, 1] > 1.40)]; hb = bmesh.new(); [hb.verts.new(G(*q)) for q in hv]; r_ = bmesh.ops.convex_hull(hb, input=hb.verts); hb.faces.ensure_lookup_table(); TH = BVHTree.FromBMesh(hb); HC = (float((hv[:, 0].min() + hv[:, 0].max()) / 2), 1.515, 0.0)
def skull(d, off): d = Vector(d).normalized(); c = TH.ray_cast(G(*HC), G(*d)); r = c[3] if c[0] else .1; return tuple(HC[j] + d[j] * (r + off) for j in range(3))
face = cut_(lambda x, y, z, w: w[:, HEAD_] > .35, .003, "face", 1); finish(face, 0, 1700)
def hood():
    R_, C_ = 15, 40; el = [1.50, 1.20, .95, .72, .50, .30, .10, -.10, -.30, -.48, -.62]; op = [.0, .0, .0, .10, .42, .72, .84, .86, .80, .66, .52]; G_ = []
    for k, (e, a0) in enumerate(zip(el, op)):
        row = []
        for j in range(C_ + 1):
            a = lerp(a0, T2 - a0, j / C_); ed = min(j, C_ - j) / C_; f = math.cos(a); off = .020 + .012 * max(0, -f) + .018 * smooth(.09, 0, ed) * smooth(1.0, .5, e) + .006 * math.sin(a * 5 + e * 4) * max(0, -f) * (1 - abs(e)) + .010 * smooth(.2, .9, -f) * smooth(.4, -.3, e)
            row.append(skull((math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)), off))
        G_.append(row)
    for y, rx, rz, a0 in ((1.405, .085, .090, .50), (1.375, .092, .108, .46), (1.345, .112, .145, .44)): G_.append([(-.012 + math.cos(a) * rx + .004 * math.sin(a * 6), y + .010 * math.sin(a * 5 + 1) * (y < 1.38), math.sin(a) * rz) for a in [lerp(a0, T2 - a0, j / C_) for j in range(C_ + 1)]])
    B.sheet(G_, .009, "cloth2" if WHO == "hero" else "cloth", 0); put(lambda x, y, z: {"head": 1} if y > 1.44 else {"head": smooth(1.36, 1.44, y), "chest": 1 - smooth(1.36, 1.44, y)})
if HE:      # his eyes and brows
    TF = tree(face)
    for s in (-1, 1):
        B.tube(cling(TF, [(.16, 1.531, s * .020), (.16, 1.533, s * .032), (.13, 1.532, s * .044)], .000, 3), [.001, .004, .006, .006, .006, .004, .001], "pale", 6); put(HEAD)
        B.tube(cling(TF, [(.16, 1.532, s * .029), (.16, 1.532, s * .035)], .003, 3), [.002, .0045, .0045, .002], "void", 6); put(HEAD)
        B.tube(cling(TF, [(.16, 1.548, s * .012), (.16, 1.553, s * .030), (.13, 1.547, s * .052)], .002, 3), [.002, .004, .005, .005, .004, .003, .001], "hair", 5); put(HEAD)
if WHO != "hero":      # a white face laid over his own
    q = cut_(lambda x, y, z, w: (w[:, HEAD_] > .5) & (x > .045) & (y > 1.402) & (y < 1.60), .010, "mask", 14); m = q.modifiers.new("s", 'SUBSURF'); m.levels = m.render_levels = 1; bake(q); TM = tree(q); finish(q, .006, 1500)
    if WHO == "offcut": k_ = q.copy(); k_.data = q.data.copy(); k_.name = "mask_1"; bpy.context.collection.objects.link(k_)
    wear(q, "pale", lambda x, y, z: {"head": 1})
    if WHO == "offcut": B.tube(cling(TM, [(.2, 1.590 - .0185 * k, .003 * math.sin(k * 2.2)) for k in range(11)], .001, 2), [.001] + [.0042] * 19 + [.001], "glow", 5); put(HEAD)      # one red seam down it
    else:
        for s in (-1, 1): B.tube(cling(TM, [(.17, 1.528, s * .014), (.16, 1.532, s * .034), (.13, 1.541, s * .056)], .001, 3), [.001, .004, .006, .006, .005, .003, .001], "glow", 6); put(HEAD)
        B.tube(cling(TM, [(.2, 1.595 - .019 * k, .004 * math.sin(k * 2.2)) for k in range(11)], .0, 2), [.001] + [.0036] * 19 + [.001], "void", 5); put(HEAD)
wear(face, "flesh" if HE else "void" if not LONG else "leather", lambda x, y, z: {"head": 1} if y > 1.42 else None)
if HE:      # his hair: short, dark, swept back
    import random; R_ = random.Random(11)
    for i in range(150):      # rooted all over the skull, longest at the crown, swept back
        u = (i + .5) / 150; p_ = .72 + 2.25 * u + R_.uniform(-.1, .1); lat = ((i * .618) % 1 * 2 - 1) * 1.22; d = (math.cos(p_) * math.cos(lat), math.sin(p_) * math.cos(lat), math.sin(lat))
        q = skull(d, -.01); f = (.040 + .055 * math.exp(-((p_ - 1.35) / .55) ** 2)) * R_.uniform(.8, 1.25) * (1 - .3 * abs(lat)); w = Vector((-1.0, .55 - .75 * u, .25 * d[2])).normalized(); o_ = Vector(d); L = [q]
        for k in (1, 2, 3, 4): t = k / 4; L.append(tuple(Vector(q) + o_ * (.045 * math.sin(t * 2.2)) + (o_ * (1 - t) + w * t).normalized() * f * t + Vector((0, -.05 * t * t * u, 0))))
        B.tube(L, [.012, .017, .014, .009, .001], "hair", 5); put(lambda x, y, z: {"head": 1} if x > -.12 else mix("hood1", "head", (x + .22) / .10))
    B.tube(cling(TJ, [(.2, y, .0) for y in (.80, .90, 1.0, 1.10, 1.20, 1.28)], .003, 2), .005, "steel", 5); put(trunk)      # the zip
    B.sheet([ring(1.330, .086, .104, -.012, 30, .42, T2 - .42), ring(1.385, .082, .090, -.010, 30, .50, T2 - .50), ring(1.425, .088, .094, -.010, 30, .62, T2 - .62)], .010, "vest", 0, "trim"); put(lambda x, y, z: {"chest": .8, "head": .2} if y > 1.38 else {"chest": 1})
elif not LONG:
    for s in (-1, 1): B.tube(cling(TJ, [(.16, .955, s * .085), (.18, 1.10, s * .090), (.16, 1.25, s * .098), (.03, 1.42, s * .095), (-.16, 1.28, s * .085), (-.20, 1.12, s * .07), (-.18, .955, s * .06)], .005), .014, "trim", 6, squash=.45); put(trunk)
    c = cling(TJ, [(.2, 1.17, -.09), (.2, 1.17, 0), (.2, 1.17, .09)], .006); B.tube(c, .012, "trim", 6, squash=.45); B.box((c[4][0] + .004, 1.17, c[4][2]), (.014, .032, .042), "steel", bevel=.004); put(trunk); hood()
    q = [(c_[0], c_[1]) for c_ in [cling(TJ, [(.2, y, .0), (.2, y, .001)], .004, 1)[0] for y in (.98, 1.05, 1.12, 1.22, 1.29)]]; B.tube([(a_, b_, .0) for a_, b_ in q], .004, "steel", 5); put(trunk)      # the zip
# ---- the skirt of the coat: hung on the belt, falls by itself; the hind part moves with the bones of the two tails
def coat(hf, hb_, a0, flare, pts, n=16, m=52):
    g = []
    for i in range(n + 1):
        u = i / n; row = []
        for j in range(m + 1): a = lerp(a0, T2 - a0, j / m); f = .5 + .5 * math.cos(a); L = .955 - lerp(hb_, hf, f); r = lerp(.150, .150 + flare, u) + .010 * math.sin(a * 9 + 1.3) * u; row.append((.012 + math.cos(a) * r * .92, .955 - L * u - pts * abs(math.sin(a * 5)) * smooth(.7, 1, u) * (1 - f), math.sin(a) * r * 1.10))
        g.append(row)
    o = loose(g, "coat"); drape(o, lambda x, y, z: 1.0 if y > .925 else 0.0, .0, 20, 30, 0, 14.0, .30, False); finish(o, .009, 3400 if LONG else 2200)
    def w(x, y, z):
        i = 1 if z > 0 else 0; b_ = smooth(.02, -.07, x); d = smooth(.86, .55, y) * .6; q = {"hips": (1 - d) * (1 - b_), f"leg{i}": d * (1 - b_)}
        t_ = mix(f"tail{i}0", "hips", (y - .80) / .12) if y > .80 else mix(f"tail{i}1", f"tail{i}0", (y - .64) / .14) if y > .60 else mix(f"tail{i}2", f"tail{i}1", (y - .44) / .14)
        for k, a in t_.items(): q[k] = q.get(k, 0) + a * b_
        return q
    wear(o, "cloth", w)
if HE: reel(B, (-.205, 1.13, 0), .62); put(lambda x, y, z: {"reel": 1})
if WHO == "offcut":      # his mask once more, alone: it falls when he is gone
    M_ = Part("mask"); MK = [v for v in bpy.data.objects if v.name.startswith("mask_")][0]; M_.raw([tuple(v.co - Vector((.09, 0, 1.50))) for v in MK.data.vertices], [tuple(f.vertices) for f in MK.data.polygons], "pale"); bpy.data.objects.remove(MK); mk = M_.make(); shade([mk], (), 12, .3, sharp=50); mk.name = "mask"
    strap(band(ja, 1.14, lambda x, z: z > .15, .007, 18), .024, "brass"); put(lambda x, y, z: {"arm1": 1})
if LONG:
    coat(.40, .20, .36, .15, .06)
    B.sheet([ring(1.325, .090, .112, -.012, 30, .50, T2 - .50), ring(1.385, .090, .098, -.012, 30, .62, T2 - .62), ring(1.445, .104, .108, -.016, 30, .95, T2 - .95), ring(1.475, .116, .118, -.020, 30, 1.15, T2 - 1.15)], .008, "cloth2", 0, "trim"); put(lambda x, y, z: {"chest": .7, "head": .3} if y > 1.4 else {"chest": 1})
    for y in (.99, 1.08, 1.17, 1.26): c = cling(TJ, [(.2, y, .02), (.2, y, .021)], .004, 1)[0]; B.box(c, (.012, .018, .050), "steel", bevel=.003); put(trunk)
    import random; R_ = random.Random(4)
    for i in range(64):      # long white hair, combed back over the skull and down
        a = (i - 31.5) / 31.5; lat = a * 1.25; j = R_.uniform(-1, 1); L = [skull((math.cos(p_) * math.cos(lat), math.sin(p_) * math.cos(lat), math.sin(lat)), .008 + .006 * R_.random() + .006 * math.sin(k)) for k, p_ in enumerate((.95 + .1 * j, 1.35, 1.85, 2.35, 2.85))]
        x, y, z = L[-1]; f = .10 + .20 * R_.random(); L += [(x - .012 - .010 * j, y - .06 - f * .25, z * .95 + .006 * j), (x - .030 - .012 * j, y - .10 - f * .7, z * 1.0 + .014 * j), (x - .030 - .020 * j, y - .13 - f * 1.15, z * .95 + .022 * j)]
        B.tube(L, [.005, .013, .014, .014, .013, .011, .008, .001], "hair", 5); put(lambda x, y, z: {"head": 1} if y > 1.45 else mix("hood1", "head", (y - 1.33) / .12) if y > 1.30 else mix("hood2", "hood1", (y - 1.20) / .10))
wear(tr, "legs" if HE else "linen"); wear(ja, "vest" if HE else "cloth")
o = B.make(); shade([o], (), 20, .30, sharp=60)
# ---- pictures are laid on by place: metres, by the side a face looks to
uv = o.data.uv_layers.new(name="UVMap"); me = o.data
for p in me.polygons:
    n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
    for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (c.y, c.z) if a == 0 else (c.x, c.z) if a == 1 else (c.x, c.y)
END_ = END_.replace('export_texcoords=False', 'export_texcoords=True')
if WHO == "sever":
    sv = open(os.path.join(HERE, 'sever.py')).read(); mid = sv.split("# ---- what does not hang on his bones")[1].split('\n', 1)[1].split("arm_ = END_")[0]; exec(mid); arm_ = END_.split("arm = bpy.data.armatures", 1)[1]; exec(('arm = bpy.data.armatures' + arm_).replace('"hero", tris(o), "spool"', '"sever", tris(o), "rings"'))
else: exec(END_.split('\n', 1)[1].replace('(o, ao, r, n_)', '(o, ao, r, n_)' if WHO == 'hero' else '(o, ao, mk)').replace('"hero", tris(o)', 'WHO, tris(o)'))
