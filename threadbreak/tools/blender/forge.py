"""Shared tools of the Blender scripts: shapes made of numbers, wear and shade written into the vertex colours.
All places are given in the game's axes (x forward, y up, z to the eye); G() turns them for Blender.
Vertex colour: r = an edge that gets rubbed, g = dirt, a = how open the place is to light (ambient occlusion)."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

def G(x, y, z): return Vector((x, -z, y))
def lerp(a, b, u): return a + (b - a) * u
def smooth(a, b, x): u = max(0.0, min(1.0, (x - a) / (b - a))); return u * u * (3 - 2 * u)
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {}
def mat(name):
    if name not in MATS or MATS[name].name not in bpy.data.materials: MATS[name] = bpy.data.materials.new(name)
    return MATS[name]

class Part:
    """one object of the finished model; everything added becomes one mesh with several materials"""
    def __init__(self, name): self.name, self.v, self.f, self.m, self.names = name, [], [], [], []
    def _mi(self, n):
        if n not in self.names: self.names.append(n)
        return self.names.index(n)
    def raw(self, verts, faces, material):
        o = len(self.v); mi = self._mi(material); self.v += [tuple(p) for p in verts]
        for f in faces: self.f.append(tuple(i + o for i in f)); self.m.append(mi)
    def bm(self, b, material, rim=None):
        b.verts.index_update(); o = len(self.v); mi = self._mi(material); mr = self._mi(rim) if rim else mi; self.v += [tuple(p.co) for p in b.verts]
        for f in b.faces: self.f.append(tuple(v.index + o for v in f.verts)); self.m.append(mr if f.material_index == 1 else mi)
        b.free()
    # ------------------------------------------------ shapes
    def sheet(self, grid, thick, material, bevel=0.02, rim=None, closed=False):
        """a curved plate: grid[i][j] = points in game axes on the outside; grows inwards by thick"""
        n, m = len(grid), len(grid[0]); P = [[G(*p) for p in r] for r in grid]; b = bmesh.new(); N = [[None] * m for _ in range(n)]
        for i in range(n):
            for j in range(m):
                du = P[min(i + 1, n - 1)][j] - P[max(i - 1, 0)][j]; dv = (P[i][(j + 1) % m] - P[i][(j - 1) % m]) if closed else P[i][min(j + 1, m - 1)] - P[i][max(j - 1, 0)]; c = du.cross(dv); N[i][j] = c.normalized() if c.length > 1e-9 else Vector((0, 0, 1))
        A = [[b.verts.new(P[i][j]) for j in range(m)] for i in range(n)]; B = [[b.verts.new(P[i][j] - N[i][j] * thick) for j in range(m)] for i in range(n)]; mm = m if closed else m - 1
        for i in range(n - 1):
            for j in range(mm): k = (j + 1) % m; b.faces.new((A[i][j], A[i + 1][j], A[i + 1][k], A[i][k])); b.faces.new((B[i][j], B[i][k], B[i + 1][k], B[i + 1][j]))
        rims = []
        for j in range(mm): k = (j + 1) % m; rims += [b.faces.new((A[0][j], A[0][k], B[0][k], B[0][j])), b.faces.new((A[n - 1][j], B[n - 1][j], B[n - 1][k], A[n - 1][k]))]
        if not closed:
            for i in range(n - 1): rims += [b.faces.new((A[i][0], B[i][0], B[i + 1][0], A[i + 1][0])), b.faces.new((A[i][m - 1], A[i + 1][m - 1], B[i + 1][m - 1], B[i][m - 1]))]
        for f in rims: f.material_index = 1
        b.normal_update()
        if bevel > 0:
            e = [q for q in b.edges if len(q.link_faces) == 2 and abs(q.calc_face_angle(0)) > 0.9]
            bmesh.ops.bevel(b, geom=e, offset=bevel, segments=1, affect='EDGES', clamp_overlap=True, material=1 if rim else -1)
        self.bm(b, material, rim)
    def tube(self, pts, rad, material, seg=10, caps=True, squash=1.0):
        """a rod along points; rad = number, list or function of 0..1"""
        P = [G(*p) for p in pts]; n = len(P); R = [rad(i / (n - 1)) if callable(rad) else rad[i] if isinstance(rad, (list, tuple)) else rad for i in range(n)]; V, F = [], []; up = None
        for i in range(n):
            t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized(); up = (t.orthogonal() if up is None else (up - t * up.dot(t))).normalized(); s = t.cross(up)
            for j in range(seg): a = j * math.tau / seg; V.append(P[i] + (up * math.cos(a) * squash + s * math.sin(a)) * R[i])
        for i in range(n - 1):
            for j in range(seg): k = (j + 1) % seg; F.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
        if caps: F.append(tuple(reversed(range(seg)))); F.append(tuple((n - 1) * seg + j for j in range(seg)))
        self.raw(V, F, material)
    def lathe(self, at, axis, prof, material, seg=24):
        """prof = [(along, radius)] turned round axis (game axes)"""
        A = G(*axis).normalized(); O = G(*at); u = A.orthogonal().normalized(); w = A.cross(u); V, F = [], []; n = len(prof)
        for h, r in prof:
            for j in range(seg): a = j * math.tau / seg; V.append(O + A * h + (u * math.cos(a) + w * math.sin(a)) * max(r, 0.0005))
        for i in range(n - 1):
            for j in range(seg): k = (j + 1) % seg; F.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
        F.append(tuple(reversed(range(seg)))); F.append(tuple((n - 1) * seg + j for j in range(seg))); self.raw(V, F, material)
    def ringlathe(self, at, prof, material, seg=40):
        """like lathe round z, but open: a hoop without a lid"""
        n = len(prof); O = at; V = [G(O[0] + math.cos(j * math.tau / seg) * r, O[1] + math.sin(j * math.tau / seg) * r, O[2] + h) for h, r in prof for j in range(seg)]
        self.raw(V, [(i * seg + j, i * seg + (j + 1) % seg, ((i + 1) % n) * seg + (j + 1) % seg, ((i + 1) % n) * seg + j) for i in range(n) for j in range(seg)], material)
    def box(self, at, size, material, rot=(0, 0, 0), bevel=0.03, taper=1.0):
        """size in game axes, rot = degrees round the game's x, y, z"""
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1.0)
        for v in b.verts: k = taper if v.co.z > 0 else 1.0; v.co = Vector((v.co.x * size[0] * k, v.co.y * size[2] * k, v.co.z * size[1]))
        if bevel > 0: bmesh.ops.bevel(b, geom=list(b.edges), offset=min(bevel, min(size) * 0.3), segments=1, affect='EDGES')
        M = Matrix.Translation(G(*at)) @ Matrix.Rotation(-math.radians(rot[2]), 4, 'Y') @ Matrix.Rotation(math.radians(rot[1]), 4, 'Z') @ Matrix.Rotation(math.radians(rot[0]), 4, 'X'); b.transform(M); self.bm(b, material)
    def rivet(self, p, n, material, r=0.045):
        p, n = G(*p), G(*n).normalized(); u = n.orthogonal().normalized(); w = n.cross(u); V = [p + (u * math.cos(i * math.tau / 6) + w * math.sin(i * math.tau / 6)) * r for i in range(6)] + [p + n * r * 0.45 + (u * math.cos(i * math.tau / 6) + w * math.sin(i * math.tau / 6)) * r * 0.55 for i in range(6)]
        self.raw(V, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [tuple(range(6, 12))], material)
    def spike(self, a, b, r, material, seg=8, flat=1.0): self.tube([a, tuple(lerp(a[i], b[i], 0.6) for i in range(3)), b], [r, r * 0.55, 0.004], material, seg, True, flat)
    # ------------------------------------------------ finish
    def make(self):
        me = bpy.data.meshes.new(self.name); me.from_pydata(self.v, [], self.f)
        for n in self.names: me.materials.append(mat(n))
        me.polygons.foreach_set("material_index", self.m); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
        o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o); return o

def shade(objs, others=(), rays=28, far=1.6, floor=None, sharp=38, power=1.0):
    """wear on the edges, dirt and shade in the corners, written into the colours of every corner"""
    V, F = [], []
    for o in list(objs) + list(others):
        k = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [tuple(i + k for i in p.vertices) for p in o.data.polygons]
    if floor is not None: k = len(V); V += [Vector((-60, -60, floor)), Vector((60, -60, floor)), Vector((60, 60, floor)), Vector((-60, 60, floor))]; F.append((k, k + 1, k + 2, k + 3))
    tree = BVHTree.FromPolygons(V, F); rnd = random.Random(3); dirs = []
    for i in range(rays): u = (i + 0.5) / rays; a = i * 2.399963; r = math.sqrt(u); dirs.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    for o in objs:
        me = o.data; b = bmesh.new(); b.from_mesh(me); b.normal_update(); b.faces.ensure_lookup_table(); worn = {}
        for f in b.faces:
            w = 0.0; short = min(e.calc_length() for e in f.edges)
            if short < 0.075:
                q = [e for e in f.edges if len(e.link_faces) == 2 and e.calc_face_angle_signed(0) > 0.22 and e.calc_length() > short * 1.3]
                if len(q) >= 2: w = 1.0
            worn[f.index] = w
        b.free(); me.set_sharp_from_angle(angle=math.radians(sharp)); at = me.color_attributes.new("Color", 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = at; me.color_attributes.render_color_index = 0
        W = o.matrix_world; ao = {}
        def open_(p, n, key):
            if key in ao: return ao[key]
            u = n.orthogonal().normalized(); w = n.cross(u); s = 0.0; q = p + n * 0.012
            for d in dirs:
                h = tree.ray_cast(q, (u * d[0] + w * d[1] + n * d[2]), far); s += 1.0 if h[0] is None else min(1.0, h[3] / far) ** 0.7
            ao[key] = (s / rays) ** power; return ao[key]
        cn = me.corner_normals; col = np.ones(len(me.loops) * 4, dtype=np.float32)
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index; n = Vector(cn[li].vector); k = (vi, round(n.x * 4), round(n.y * 4), round(n.z * 4)); a = open_(W @ me.vertices[vi].co, n, k); col[li * 4] = worn[p.index]; col[li * 4 + 1] = max(0.0, min(1.0, (0.62 - a) * 1.6)); col[li * 4 + 2] = 0.0; col[li * 4 + 3] = max(0.02, a)
        at.data.foreach_set("color", col)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def save(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_normals=True, export_texcoords=False, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT')
