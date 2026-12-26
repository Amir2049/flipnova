"""Quick picture of a GLB, path traced: blender -b ... -P look.py -- IN.glb OUT.png [side|front|back|top] [hide=name,name]"""
import bpy, sys, math
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); view = a[2] if len(a) > 2 else 'side'; hide = [q for x in a if x.startswith('hide=') for q in x[5:].split(',')]
C = {'hull': (.05, .055, .07, .45, .7), 'plate': (.23, .018, .015, .32, .35), 'dark': (.018, .02, .025, .5, .5), 'brass': (.55, .28, .08, .3, 1), 'bone': (.62, .54, .42, .45, 0), 'horn': (.62, .54, .42, .4, 0), 'tip': (.06, .04, .03, .4, 0)}; E = {'vein': (1, .25, .04, 6), 'ember': (1, .4, .1, 5), 'nostril': (1, .3, .05, 6), 'eye': (1, .6, .15, 8)}
for m in bpy.data.materials:
    n = m.name.split('.')[0]; b = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if not b: continue
    for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
    if n in C: c = C[n]; b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Roughness'].default_value = c[3]; b.inputs['Metallic'].default_value = c[4]
    if n in E: c = E[n]; b.inputs['Emission Color'].default_value = (*c[:3], 1); b.inputs['Emission Strength'].default_value = c[3]
def dup(src, at, rot=0):
    o = bpy.data.objects.get(src)
    if o: q = o.copy(); bpy.context.collection.objects.link(q); q.rotation_mode = 'XYZ'; q.location = at; q.rotation_euler = (0, 0, rot); return q
if bpy.data.objects.get('wheel_back'):
    for z in (1, -1): dup('wheel_back', (-1.78, -z * 1.46, .92), 0 if z > 0 else math.pi); dup('wheel_front', (1.27, -z * 1.62, 1.06), 0 if z > 0 else math.pi)
    for i in range(5): dup('link', (-2.75 - i * .42, 0, 2.1 - i * .12 * i * .3))
    dup('flail', (-4.75, 0, 1.6))
    for n in ('wheel_back', 'wheel_front', 'link', 'flail'): bpy.data.objects[n].hide_render = True
for h in hide:
    for o in bpy.data.objects:
        if o.name.startswith(h): o.hide_render = True
bpy.ops.mesh.primitive_plane_add(size=60); s = bpy.context.scene
w = bpy.data.worlds.new('w'); s.world = w; w.color = (.03, .045, .06)
bg = next((x for x in w.node_tree.nodes if x.type == 'BACKGROUND'), None)
if bg: bg.inputs[0].default_value = (.03, .045, .06, 1); bg.inputs[1].default_value = 1.6
def area(p, e, c, size=4): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.size = size; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = p; from mathutils import Vector; o.rotation_euler = (Vector((0.5, 0, 2)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
area((3, -8, 9), 1500, (.85, .93, 1)); area((-6, 7, 6), 2200, (1, .55, .25)); area((9, 3, 3), 700, (1, .4, .2))
P = {'side': (.6, -14, 3.0), 'front': (12, -6, 3.4), 'back': (-11, -7, 5), 'top': (2, -6, 13)}[view]; from mathutils import Vector
c = bpy.data.cameras.new('c'); c.lens = 50; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = P; o.rotation_euler = (Vector((.6, 0, 2.2)) - Vector(P)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 900, 560; s.render.filepath = a[1]; s.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
