"""
TOY KIT: modelled pieces for the cast, the way toy figures and BombSquad-style game characters are built.
Every piece is a low-poly cage (a lathe profile, a box, a tube, a cut sphere) smoothed with Subdivision
Surface, with edge creases where a crisp edge is wanted (a hem, a sole, a brim). That gives clean, firm
shapes with tight edges. Metaball clay blobs could not give this: they read as dough.

Colour detail is painted per vertex into a 'Paint' attribute (seams, shading, an iris, stubble, plaid).
build_cast_sport.py multiplies it into the ambient-occlusion colour, which the game multiplies over the
material colour. Palette swaps still work because the paint is relative.

All functions work in world space (Blender Z-up, the character faces -Y, its left side is +X), and every
object keeps an identity transform.
"""
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler
from clay_lib import clay_material, _apply_all

KIND = "toy"          # clay shader kind for the cast (src/render/clayMaterial.js): firm vinyl-like clay


def mat(name, color, rough=0.6, kind=KIND):
    return clay_material(name, color, rough, kind)


def _crease_layer(bm):
    return bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")


def _obj(name, bm, material, level=2, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material:
        me.materials.append(material)
    if level:
        m = ob.modifiers.new("sub", 'SUBSURF')
        m.levels = m.render_levels = level
        m.quality = 3
        _apply_all(ob)
    for p in ob.data.polygons:
        p.use_smooth = smooth
    return ob


def _frame(z, ydir=(0, 1, 0)):
    """x, y axes perpendicular to z; y leans toward ydir (default: the character's back)"""
    y = Vector(ydir) - z * Vector(ydir).dot(z)
    if y.length < 1e-6:
        y = Vector((0, 0, 1)) - z * z.z
    y.normalize()
    x = y.cross(z).normalized()
    return x, y


def lathe(name, rows, material, a, b, segs=16, crease=None, level=2, ydir=(0, 1, 0), close=(True, True)):
    """a surface of revolution along a -> b.
    rows: (t, rx, ry=rx, dx=0, dy=0), t in 0..1 from a to b; rx, ry are the half sizes of the cross-section
    ellipse (x across, y toward `ydir`); dx, dy shift that ring. crease: {row index: 0..1} for crisp rings."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    z = (b - a) / L
    x, y = _frame(z, ydir)
    bm = bmesh.new()
    cl = _crease_layer(bm)
    rings = []
    for r in rows:
        t, rx = r[0], r[1]
        ry = r[2] if len(r) > 2 and r[2] is not None else rx
        dx = r[3] if len(r) > 3 else 0.0
        dy = r[4] if len(r) > 4 else 0.0
        c = a + z * (t * L) + x * dx + y * dy
        rings.append([bm.verts.new(c + x * (math.cos(2 * math.pi * i / segs) * rx) + y * (math.sin(2 * math.pi * i / segs) * ry)) for i in range(segs)])
    for k in range(len(rings) - 1):
        A, B = rings[k], rings[k + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((A[i], A[j], B[j], B[i]))
    for end, ring, row in ((0, rings[0], rows[0]), (1, rings[-1], rows[-1])):
        if close[end] and row[1] > 1e-5:
            c = sum((v.co for v in ring), Vector()) / segs
            pole = bm.verts.new(c)
            for i in range(segs):
                j = (i + 1) % segs
                bm.faces.new((ring[j], ring[i], pole) if end == 0 else (ring[i], ring[j], pole))
    bm.edges.ensure_lookup_table()
    for k, val in (crease or {}).items():
        ring = set(rings[k])
        for e in bm.edges:
            if e.verts[0] in ring and e.verts[1] in ring:
                e[cl] = val
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, material, level)


def vlathe(name, rows, material, cx=0.0, cy=0.0, **kw):
    """vertical lathe; rows: (z, rx, ry=rx, dy=0) with absolute z, bottom to top"""
    z0, z1 = rows[0][0], rows[-1][0]
    R = [((r[0] - z0) / (z1 - z0), r[1], r[2] if len(r) > 2 else r[1], 0.0, r[3] if len(r) > 3 else 0.0) for r in rows]
    return lathe(name, R, material, (cx, cy, z0), (cx, cy, z1), **kw)


def rbox(name, c, size, material, crease=0.5, level=3, rot=(0, 0, 0)):
    """a rounded box: half sizes `size`, crease 0 = a pillow, 1 = a hard box"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    cl = _crease_layer(bm)
    for e in bm.edges:
        e[cl] = crease
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = _obj(name, bm, material, level)
    ob.data.transform(Matrix.Translation(Vector(c)) @ Euler(rot).to_matrix().to_4x4())
    return ob


def ellipsoid(name, c, s, material, segs=32, rings=20, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    ob = _obj(name, bm, material, 0)
    ob.data.transform(Matrix.Translation(Vector(c)) @ Euler(rot).to_matrix().to_4x4())
    return ob


def tube(name, pts, radii, material, segs=10, closed=False, level=1, flat=1.0, up=(0, 0, 1), cap=True):
    """a tube swept along a polyline; radii per point (or one value). flat < 1 squashes the
    cross-section along `up` (ribbons, brows, moustaches)."""
    P = [Vector(p) for p in pts]
    n = len(P)
    R = radii if isinstance(radii, (list, tuple)) else [radii] * n
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(P):
        if closed:
            t = (P[(i + 1) % n] - P[i - 1])
        else:
            t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])
        t.normalize()
        u = Vector(up) - t * Vector(up).dot(t)
        if u.length < 1e-5:
            u = Vector((0, -1, 0)) - t * t.y
        u.normalize()
        w = t.cross(u).normalized()
        rings.append([bm.verts.new(p + w * (math.cos(2 * math.pi * k / segs) * R[i]) + u * (math.sin(2 * math.pi * k / segs) * R[i] * flat)) for k in range(segs)])
    last = n if closed else n - 1
    for i in range(last):
        A, B = rings[i], rings[(i + 1) % n]
        for k in range(segs):
            j = (k + 1) % segs
            bm.faces.new((A[k], A[j], B[j], B[k]))
    if not closed and cap:
        for end, ring in ((0, rings[0]), (1, rings[-1])):
            c = sum((v.co for v in ring), Vector()) / segs
            pole = bm.verts.new(c)
            for k in range(segs):
                j = (k + 1) % segs
                bm.faces.new((ring[j], ring[k], pole) if end == 0 else (ring[k], ring[j], pole))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, material, level)


def shell(name, c, s, material, keep, thick=0.006, level=1, segs=48, rings=32, rot=(0, 0, 0), offset=1.0):
    """part of an ellipsoid surface (centre c, half sizes s) kept where keep(u) is true (u: the unit-sphere
    direction), thickened outward by `thick`: hair caps, helmets, lids, vests"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    rm = [v for v in bm.verts if not keep(v.co.copy())]
    bmesh.ops.delete(bm, geom=rm, context='VERTS')
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    ob = _obj(name, bm, material, 0)
    sol = ob.modifiers.new("sol", 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = offset
    sol.use_even_offset = True
    _apply_all(ob)
    if level:
        m = ob.modifiers.new("sub", 'SUBSURF')
        m.levels = m.render_levels = level
        _apply_all(ob)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.transform(Matrix.Translation(Vector(c)) @ Euler(rot).to_matrix().to_4x4())
    return ob


def warp(ob, fn):
    """move every vertex: fn(world position) -> new world position"""
    for v in ob.data.vertices:
        v.co = fn(v.co.copy())
    ob.data.update()
    return ob


def xform(ob, M):
    ob.data.transform(M)
    ob.data.update()
    return ob


def rot_about(ob, pivot, euler):
    pv = Vector(pivot)
    return xform(ob, Matrix.Translation(pv) @ Euler(euler).to_matrix().to_4x4() @ Matrix.Translation(-pv))


def _paint_attr(me):
    a = me.color_attributes.get("Paint")
    if a is None:
        a = me.color_attributes.new("Paint", 'FLOAT_COLOR', 'POINT')
        for d in a.data:
            d.color = (1.0, 1.0, 1.0, 1.0)
    return a


def paint(ob, fn):
    """multiply the piece's paint by fn(world position, world normal) -> (r, g, b)"""
    me = ob.data
    a = _paint_attr(me)
    for v in me.vertices:
        m = fn(v.co, v.normal)
        if m is None:
            continue
        c = a.data[v.index].color
        a.data[v.index].color = (c[0] * m[0], c[1] * m[1], c[2] * m[2], 1.0)
    return ob


def hexrgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in srgb)


def ratio(col, base):
    """the multiplier that turns base into col (both hex): paint a second colour onto a piece"""
    c, b = hexrgb(col), hexrgb(base)
    return tuple(min(1.0, c[i] / max(1e-4, b[i])) for i in range(3))


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def line(d, w):
    """1 on a painted line (distance d from its centre, half width w), soft edge"""
    return 1.0 - smooth(w * 0.6, w, abs(d))


def seg(ob, bone):
    """mark a piece as rigid on one bone (the Ballistica way: each body part is its own piece)"""
    ob["seg_bone"] = bone
    return ob


def arc(c, r, a0, a1, n, plane="xz", z=0.0):
    pts = []
    for i in range(n):
        a = a0 + (a1 - a0) * i / (n - 1)
        if plane == "xz":
            pts.append(Vector((c[0] + r[0] * math.cos(a), c[1], c[2] + r[1] * math.sin(a))))
        else:
            pts.append(Vector((c[0] + r[0] * math.cos(a), c[1] + r[1] * math.sin(a), c[2])))
    return pts


def scalp(name, c, s, material, lo, hi=None, a0=-math.pi, a1=math.pi, segs=72, rows=14, thick=0.01, level=1, k=1.03):
    """hair (or a cap) on an ellipsoid head, between two smooth hairlines: lo(phi), hi(phi) are latitudes in
    radians (-pi/2 bottom .. pi/2 top) for the azimuth phi (0 = front, +/-pi = back, +pi/2 = the left side).
    hi=None closes the piece over the crown. A band with a0..a1 shorter than a full turn tapers where hi-lo -> 0.
    Unlike a sphere with faces deleted, the edge is a smooth curve, not a staircase."""
    full = a1 - a0 >= 2 * math.pi - 1e-6
    n_az = segs if full else segs + 1
    bm = bmesh.new()
    grid = []
    for i in range(n_az):
        ph = a0 + (a1 - a0) * i / (segs if full else segs)
        l0 = lo(ph)
        l1 = hi(ph) if hi else math.radians(89.0)
        if l1 < l0:
            l1 = l0
        col = []
        for j in range(rows + 1):
            la = l0 + (l1 - l0) * j / rows
            u = Vector((math.sin(ph) * math.cos(la), -math.cos(ph) * math.cos(la), math.sin(la)))
            col.append(bm.verts.new(Vector((c[0] + u.x * s[0] * k, c[1] + u.y * s[1] * k, c[2] + u.z * s[2] * k))))
        grid.append(col)
    last = n_az if full else n_az - 1
    for i in range(last):
        A, B = grid[i], grid[(i + 1) % n_az]
        for j in range(rows):
            if A[j] is B[j] or A[j + 1] is B[j + 1]:
                continue
            bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    if hi is None:
        pole = bm.verts.new(Vector((c[0], c[1], c[2] + s[2] * k)))
        for i in range(last):
            bm.faces.new((grid[i][rows], grid[(i + 1) % n_az][rows], pole))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj(name, bm, material, 0)
    sol = ob.modifiers.new("sol", 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = 1
    sol.use_even_offset = True
    _apply_all(ob)
    if level:
        m = ob.modifiers.new("sub", 'SUBSURF')
        m.levels = m.render_levels = level
        _apply_all(ob)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob
