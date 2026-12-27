"""The king put together, path traced, to look at the sculpture alone: BL -b --factory-startup -P king_look.py -- models/king.glb OUT.png"""
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); s = bpy.context.scene
C = {'plate': (.20, .012, .012, .28, .2), 'dark': (.016, .018, .024, .35, .3), 'brass': (.60, .32, .09, .28, 1), 'bone': (.72, .68, .58, .32, 0)}; E = {'vein': (1, .3, .06, 5), 'eye': (1, .75, .35, 12)}
for m in bpy.data.materials:
    n = m.name.split('.')[0]; b = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if not b: continue
    for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
    if n in C: c = C[n]; b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Roughness'].default_value = c[3]; b.inputs['Metallic'].default_value = c[4]
    if n in E: c = E[n]; b.inputs['Emission Color'].default_value = (*c[:3], 1); b.inputs['Emission Strength'].default_value = c[3]
def G(x, y, z): return Vector((x, -z, y))
def put(n, at, rot=(0, 0, 0), k=1.0): o = bpy.data.objects[n].copy(); bpy.context.collection.objects.link(o); o.rotation_mode = 'XYZ'; o.location = G(*at); o.rotation_euler = (rot[0], -rot[2], rot[1]); o.scale = (k, k, k); return o
src = list(bpy.data.objects); put('chest', (0, 9, -6)); put('head', (0, 14.6, -5), (0, 0, 0), 1.33); put('jaw', (0, 14.6 - .95 * 1.33, -4.87), (.22, 0, 0), 1.33)
for sd in (-1, 1):
    put('upper', (sd * 5.6, 7.3, -6), (0, 0, -1.0) if sd > 0 else (0, 0, -math.pi + 1.0)); put('palm', (sd * 9, .8, 0), (0, math.pi if sd > 0 else 0, 0))
    for i, z in enumerate((-1.14, -.38, .38, 1.14)):
        c = -.25 - .1 * i; d = -sd
        for nm, x, y, r in (('seg0', .62, .1, 0), ('seg1', .62 + 1.35, .1, -.12)): put(nm, (sd * 9 + d * x, .8 + y, z), (0, math.pi if sd > 0 else 0, r if sd < 0 else 0))
for o in src: o.hide_render = True
bpy.ops.mesh.primitive_plane_add(size=90); w = bpy.data.worlds.new('w'); s.world = w; bg = next((x for x in w.node_tree.nodes if x.type == 'BACKGROUND'), None); bg.inputs[0].default_value = (.03, .045, .06, 1); bg.inputs[1].default_value = 1.8
def area(p, e, c, size=6): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.size = size; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 4, 9)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
area((8, -22, 24), 9000, (.85, .93, 1)); area((-14, 14, 18), 12000, (1, .55, .25)); area((-16, -10, 4), 2500, (1, .6, .4))
v = a[2] if len(a) > 2 else 'all'; P, T, L = {'all': ((3, -40, 9), (0, 0, 9), 50), 'head': ((3, -13, 15), (0, 5, 14.6), 45), 'hand': ((-6, -12, 5), (-9, 0, 1), 45)}[v]
c = bpy.data.cameras.new('c'); c.lens = L; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = P; o.rotation_euler = (Vector(T) - Vector(P)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
s.render.engine = 'CYCLES'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 800, 560; s.render.filepath = a[1]; s.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
