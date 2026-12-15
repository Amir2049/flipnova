"""
clay_lib.py — reusable Blender (5.x) pipeline for HANDCRAFTED CLAYMATION assets.

Core idea: every asset is "sculpted" as a set of clay *regions*. A region is a soft
union of primitive lumps (metaball balls / capsules / ellipsoids), polygonised,
voxel-remeshed into one watertight lump, then roughened with low-frequency
hand-pressed displacement. Fine detail (fingerprints, tool marks, lint) is added
in the real-time shader so it stays crisp at any distance.

Skinning: each lump is tagged with a bone. A vertex's weight for bone B is the
sum of the metaball-style fields of the lumps tagged B, evaluated at the vertex.
That gives smooth, artefact-free blends at joints, independent of topology.

Run inside Blender:  blender -b --factory-startup -P build_character.py -- <args>
"""
import bpy, bmesh, math, random
from mathutils import Vector, Quaternion, Matrix
from mathutils.bvhtree import BVHTree

STIFF = 2.0
THRESH = 0.6
SURF = 0.5748  # surface radius / element radius for a lone ball at STIFF/THRESH


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    return sc


def hexcol(h, a=1.0):
    h = h.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    # sRGB -> linear for Blender colours
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)


def clay_material(name, color, rough=0.72, kind="clay"):
    """Principled material; the game engine swaps it for its clay shader, reading
    base colour / roughness and the custom 'kind' property (clay|gloss|fabric|metal|glass)."""
    m = bpy.data.materials.get("clay_" + name)
    if m:
        return m
    m = bpy.data.materials.new("clay_" + name)
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = hexcol(color)
    bsdf.inputs["Roughness"].default_value = rough
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.08
    m.diffuse_color = hexcol(color)
    m["kind"] = kind
    return m


# ----------------------------------------------------------------------------- lumps
class Lump:
    """One primitive of a clay region. shape: ball | cap | ell"""

    def __init__(self, shape, a, b=None, r=0.05, bone=None, size=None, rot=None, neg=False):
        self.shape, self.a = shape, Vector(a)
        self.b = Vector(b) if b is not None else None
        self.r, self.bone, self.size, self.rot, self.neg = r, bone, size, rot, neg

    # distance from point to the lump core, normalised so that 1.0 == surface
    def norm_dist(self, p):
        if self.shape == "ball":
            return (p - self.a).length / self.r
        if self.shape == "cap":
            ab = self.b - self.a
            t = max(0.0, min(1.0, (p - self.a).dot(ab) / max(ab.length_squared, 1e-9)))
            return (p - (self.a + ab * t)).length / self.r
        if self.shape == "box":
            q = (self.rot or Quaternion()).inverted() @ (p - self.a)
            d = Vector((max(abs(q.x) - self.size[0], 0), max(abs(q.y) - self.size[1], 0), max(abs(q.z) - self.size[2], 0)))
            return d.length / self.r
        if self.shape == "ell":
            q = (self.rot or Quaternion()).inverted() @ (p - self.a)
            sx, sy, sz = self.size
            return Vector((q.x / sx, q.y / sy, q.z / sz)).length
        raise ValueError(self.shape)

    def field(self, p, spread=1.0):
        x = self.norm_dist(p) * SURF / spread
        if x >= 1.0:
            return 0.0
        return (1.0 - x * x) ** 3


def ball(c, r, bone=None, neg=False):
    return Lump("ball", c, r=r, bone=bone, neg=neg)


def cap(a, b, r, bone=None):
    return Lump("cap", a, b, r=r, bone=bone)


def box(c, half, r=0.02, bone=None, rot=None, neg=False):
    """rounded box: half extents of the inner core + rounding radius r"""
    L = Lump("box", c, size=half, r=r, bone=bone, rot=rot, neg=neg)
    return L


def ell(c, size, bone=None, rot=None):
    return Lump("ell", c, size=size, bone=bone, rot=rot)


def _metaball_from_lumps(name, lumps, res):
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    mb.threshold = THRESH
    for L in lumps:
        e = mb.elements.new()
        e.stiffness = STIFF
        e.use_negative = L.neg
        if L.shape == "ball":
            e.type = 'BALL'
            e.co = L.a
            e.radius = L.r / SURF
        elif L.shape == "cap":
            e.type = 'CAPSULE'
            ab = L.b - L.a
            e.co = (L.a + L.b) * 0.5
            e.radius = L.r / SURF
            e.size_x = max(ab.length * 0.5, 1e-4)
            e.rotation = Vector((1, 0, 0)).rotation_difference(ab.normalized()) if ab.length > 1e-6 else Quaternion()
        elif L.shape == "box":
            e.type = 'CUBE'
            e.co = L.a
            e.radius = L.r / SURF
            e.size_x, e.size_y, e.size_z = L.size
            if L.rot:
                e.rotation = L.rot
        elif L.shape == "ell":
            e.type = 'ELLIPSOID'
            e.co = L.a
            m = max(L.size)
            e.radius = m / SURF
            e.size_x, e.size_y, e.size_z = (s / m for s in L.size)
            if L.rot:
                e.rotation = L.rot
    ob = bpy.data.objects.new(name, mb)
    bpy.context.scene.collection.objects.link(ob)
    return ob


_noise_cache = {}


def _noise_tex(kind, size, seed):
    key = (kind, size, seed)
    if key in _noise_cache:
        try:
            _noise_cache[key].name   # still alive? (a scene reset between props and arena frees it)
            return _noise_cache[key]
        except ReferenceError:
            del _noise_cache[key]
    t = bpy.data.textures.new(f"n_{kind}_{size}_{seed}", type='CLOUDS')
    t.noise_scale = size
    t.noise_depth = 2
    t.noise_basis = 'ORIGINAL_PERLIN' if seed % 2 else 'BLENDER_ORIGINAL'
    t.noise_type = 'SOFT_NOISE'
    _noise_cache[key] = t
    return t


def sculpt_region(name, lumps, material, voxel=0.009, res=0.012, lumpiness=1.0,
                  target_faces=None, seed=0, smooth=0.0, thumbs=0):
    """Build one watertight clay lump from primitives. Returns a mesh object."""
    mbo = _metaball_from_lumps("MB" + name.replace(".", "_"), lumps, res)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(mbo.evaluated_get(dg))
    bpy.data.objects.remove(mbo)
    me.name = name
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(material)
    return clay_finish(ob, voxel, lumpiness, target_faces, seed, smooth, thumbs)


def clay_finish(ob, voxel=0.02, lumpiness=1.0, target_faces=None, seed=0, smooth=0.0, thumbs=0):
    """Turn any closed mesh object into hand-made clay: voxel remesh, pressure lumps, thumb prints."""
    name = ob.name
    rnd = random.Random(seed)
    # voxel remesh = one continuous sculpted surface, even topology
    m = ob.modifiers.new("remesh", 'REMESH')
    m.mode = 'VOXEL'
    m.voxel_size = voxel
    m.adaptivity = 0.0
    m.use_smooth_shade = True
    if smooth:
        s = ob.modifiers.new("smooth", 'SMOOTH')
        s.factor = smooth
        s.iterations = 3
    # hand-pressed unevenness: large soft lumps + medium pressure marks
    for size, strength in ((0.09, 0.0055), (0.03, 0.0022)):
        d = ob.modifiers.new(f"disp{size}", 'DISPLACE')
        d.texture = _noise_tex("c", size, seed + int(size * 1000))
        d.texture_coords = 'OBJECT'
        tc = bpy.data.objects.new(f"tc_{name}_{size}", None)
        bpy.context.scene.collection.objects.link(tc)
        tc.location = (rnd.uniform(-5, 5), rnd.uniform(-5, 5), rnd.uniform(-5, 5))
        d.texture_coords_object = tc
        d.strength = strength * lumpiness
        d.mid_level = 0.5
    _apply_all(ob)
    if thumbs:
        add_thumb_presses(ob, thumbs, seed)
    if target_faces and len(ob.data.polygons) > target_faces:
        dm = ob.modifiers.new("dec", 'DECIMATE')
        dm.ratio = target_faces / len(ob.data.polygons)
        _apply_all(ob)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def _apply_all(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    new = bpy.data.meshes.new_from_object(ev)
    old = ob.data
    ob.modifiers.clear()
    ob.data = new
    new.name = old.name
    bpy.data.meshes.remove(old)


def add_thumb_presses(ob, count, seed, radius=(0.012, 0.03), depth=0.003):
    """Shallow oval dents like a sculptor's thumb smoothing the clay."""
    rnd = random.Random(seed * 7 + 3)
    me = ob.data
    verts = me.vertices
    if not len(verts):
        return
    me.calc_normals_split() if hasattr(me, "calc_normals_split") else None
    for _ in range(count):
        v = verts[rnd.randrange(len(verts))]
        c, n = v.co.copy(), v.normal.copy()
        r = rnd.uniform(*radius)
        for w in verts:
            d = (w.co - c).length
            if d < r:
                f = 0.5 + 0.5 * math.cos(math.pi * d / r)
                w.co -= n * depth * f


# ----------------------------------------------------------------------------- armature
def build_armature(name, bones):
    """bones: list of (name, head, tail, parent, deform)"""
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones
    for bn, h, t, parent, deform in bones:
        b = eb.new(bn)
        b.head, b.tail = Vector(h), Vector(t)
        b.roll = 0.0
        b.use_deform = deform
        if parent:
            b.parent = eb[parent]
            b.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def skin_by_fields(ob, lumps, arm, spread=1.6, fixed_bone=None, max_infl=3):
    """Assign vertex groups. fixed_bone: rigid 100% to one bone."""
    names = [b.name for b in arm.data.bones]
    for n in names:
        if not ob.vertex_groups.get(n):
            ob.vertex_groups.new(name=n)
    if fixed_bone:
        ob.vertex_groups[fixed_bone].add(range(len(ob.data.vertices)), 1.0, 'REPLACE')
    else:
        tagged = [L for L in lumps if L.bone]
        for v in ob.data.vertices:
            w = {}
            best, bestd = None, 1e9
            for L in tagged:
                f = L.field(v.co, spread)
                if f > 0:
                    w[L.bone] = w.get(L.bone, 0.0) + f
                d = L.norm_dist(v.co)
                if d < bestd:
                    best, bestd = L.bone, d
            if not w:
                w = {best: 1.0}
            items = sorted(w.items(), key=lambda kv: -kv[1])[:max_infl]
            tot = sum(x for _, x in items)
            for bn, x in items:
                if x / tot > 0.02:
                    ob.vertex_groups[bn].add([v.index], x / tot, 'REPLACE')
    mod = ob.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm
    ob.parent = arm


# ----------------------------------------------------------------------------- AO bake
def bake_vertex_ao(objs, rays=24, dist=0.12, strength=0.85, tint=None, seed=1):
    """Ambient occlusion per vertex via BVH ray casting (works headless, no GPU).
    Result stored in colour attribute 'Col' (linear), multiplied in the engine.
    tint: optional fn(world_pos)->(r,g,b) multiplier (blush, dirt...)."""
    verts, polys, off = [], [], 0
    for o in objs:
        mw = o.matrix_world
        verts += [mw @ v.co for v in o.data.vertices]
        polys += [[off + i for i in p.vertices] for p in o.data.polygons]
        off += len(o.data.vertices)
    bvh = BVHTree.FromPolygons(verts, polys, epsilon=0.0)
    rnd = random.Random(seed)
    # cosine-weighted hemisphere directions (in +Z frame)
    dirs = []
    for i in range(rays):
        u, v = (i + rnd.random()) / rays, rnd.random()
        r, th = math.sqrt(u), 2 * math.pi * v
        dirs.append(Vector((r * math.cos(th), r * math.sin(th), math.sqrt(max(0, 1 - u)))))
    for o in objs:
        mw = o.matrix_world
        nm = mw.to_3x3().inverted().transposed()
        me = o.data
        attr = me.color_attributes.get("Col") or me.color_attributes.new("Col", 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = attr
        try:
            me.color_attributes.render_color_index = me.color_attributes.active_color_index
        except Exception:
            pass
        for v in me.vertices:
            p = mw @ v.co
            n = (nm @ v.normal).normalized()
            rot = Vector((0, 0, 1)).rotation_difference(n)
            hits = 0.0
            for d in dirs:
                wd = rot @ d
                loc, _, _, hd = bvh.ray_cast(p + n * 0.002, wd, dist)
                if loc is not None:
                    hits += 1.0 - (hd / dist) ** 0.5
            ao = 1.0 - strength * hits / rays
            ao = max(0.2, ao)
            c = (ao, ao, ao)
            if tint:
                t = tint(p)
                c = (c[0] * t[0], c[1] * t[1], c[2] * t[2])
            attr.data[v.index].color = (c[0], c[1], c[2], 1.0)


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    objs[0].data.name = name
    return objs[0]


def uv_sphere(name, center, radius, scale=(1, 1, 1), segs=24, rings=14, material=None, keep=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if keep:
        rm = [v for v in bm.verts if not keep(v.co)]
        bmesh.ops.delete(bm, geom=rm, context='VERTS')
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = center
    if material:
        me.materials.append(material)
    for p in me.polygons:
        p.use_smooth = True
    return ob


def apply_transform(ob):
    ob.data.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix.Identity(4)


def export_glb(path, objects=None, animations=False):
    bpy.ops.object.select_all(action='DESELECT')
    sel = objects or list(bpy.context.scene.objects)
    for o in sel:
        o.select_set(True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=False,
              export_yup=True, export_skins=True, export_morph=True, export_animations=animations,
              export_morph_normal=True, export_extras=True)
    try:
        bpy.ops.export_scene.gltf(export_vertex_color='ACTIVE', **kw)
    except TypeError:
        bpy.ops.export_scene.gltf(export_colors=True, **kw)
