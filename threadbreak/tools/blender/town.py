"""The town of iron at night, behind the way: moon, chimneys, a viaduct, and at the right the house of the beast with its burning window, so that the end of the way is seen from its start. Two lights like hall.py.
blender -b ... -P town.py -- OUTDIR cold|warm WIDTH SAMPLES THREADS"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
A = sys.argv[sys.argv.index('--') + 1:]; OUT, WHICH, WID, SPP = A[0], A[1], int(A[2]), int(A[3]); reset(); R = random.Random(12); S = bpy.context.scene; warm = WHICH != 'cold'; cold = WHICH != 'warm'
PW, PH, PY, PZ = 150.0, 62.0, 18.0, -46.0; EYE = (0, 14, 94)
def shader(name, col, rough, metal=0.0, em=None, scale=.5):
    m = mat(name); nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = (*em[:3], 1); b.inputs['Emission Strength'].default_value = em[3]; return
    g = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 7; nt.links.new(g.outputs['Object'], n.inputs['Vector']); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .40; r.color_ramp.elements[1].position = .66; r.color_ramp.elements[0].color = (*[c * .6 for c in col], 1); r.color_ramp.elements[1].color = (col[0] * 1.6 + .02, col[1] * 1.2, col[2], 1); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .4; u.inputs['Distance'].default_value = .2; nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal'])
shader('steel', (.06, .075, .09), .5, .5); shader('dark', (.028, .034, .042), .6, .2); shader('stone', (.075, .08, .088), .8); shader('brass', (.40, .21, .07), .4, 1.0); shader('win', (0, 0, 0), 1, 0, (1.0, .50, .16, 9 if warm else 0)); shader('heart', (0, 0, 0), 1, 0, (1.0, .34, .07, 16 if warm else 0)); shader('melt', (0, 0, 0), 1, 0, (1.0, .30, .05, 22 if warm else 0)); shader('moon', (0, 0, 0), 1, 0, (.62, .82, 1.0, 5.0 if cold else 0)); shader('cool', (0, 0, 0), 1, 0, (.35, .65, 1.0, 2.0 if cold else 0))
G0 = -26.0
m = mat('moon'); nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); g = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .075; n.inputs['Detail'].default_value = 6; r = nt.nodes.new('ShaderNodeValToRGB'); q = r.color_ramp.elements; q[0].position = .42; q[0].color = (.30, .46, .62, 1); q[1].position = .60; q[1].color = (.70, .88, 1, 1); nt.links.new(g.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Emission Color'])      # seas on the moon
def light(p, e, c, r=1.5):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = G(*p)
# the ground and a canal of iron
P = Part("ground"); P.box((0, G0 - 1, -220), (900, 2, 520), 'dark', bevel=0); P.box((30, G0 + .1, -104), (420, .4, 5), 'melt', bevel=0); P.box((30, G0 + .4, -99), (420, 1.6, 2), 'steel', bevel=0); P.make()
# a viaduct from side to side
P = Part("viaduct"); D = 15.0
for i in range(-9, 10):
    x = i * D; P.box((x, G0 + 13, -70), (3.4, 28, 6), 'stone', bevel=.3); P.box((x, G0 + 25.2, -70), (4.6, 1.2, 7.2), 'steel', bevel=.15)
    pts = [(x + D / 2 - math.cos(t) * (D / 2 - 1.7), G0 + 25 + math.sin(t) * 5.4, -70) for t in [k * math.pi / 12 for k in range(13)]]
    for dz in (-2.6, 2.6): P.tube([(a, b, c + dz) for a, b, c in pts], .55, 'steel', 8)
    for k in range(1, 12): P.tube([(pts[k][0], pts[k][1], -67.4), (pts[k][0], G0 + 32, -67.4)], .16, 'dark', 5)
    P.tube([(x, G0 + 33, -67), (x, G0 + 39, -67)], .16, 'dark', 6); P.lathe((x, G0 + 39, -67), (0, 1, 0), [(-.5, .55), (.2, .5), (.5, .1)], 'win', 10)
P.box((0, G0 + 32.4, -70), (300, 1.0, 7.4), 'steel', bevel=.1)
for y in (34.0, 34.9): P.tube([(-150, G0 + y, -66.6), (150, G0 + y, -66.6)], .10, 'dark', 5)
P.make()
# the drums that hold the gas
P = Part("drums")
for x, z, r, h in ((-58, -112, 15, 34), (-26, -135, 12, 40), (18, -150, 14, 30)):
    P.lathe((x, G0, z), (0, 1, 0), [(0, r), (h * .72, r), (h * .78, r * .94), (h * .84, r * .4)], 'stone', 40)
    for k in range(5): P.ringlathe_y((x, G0 + 3 + k * h * .23, z), r * 1.09, .45, 'steel') if hasattr(P, 'ringlathe_y') else P.tube([(x + math.cos(t) * r * 1.09, G0 + 3 + k * h * .23, z + math.sin(t) * r * 1.09) for t in [j * math.tau / 28 for j in range(29)]], .35, 'steel', 6)
    for k in range(14): t = k * math.tau / 14; P.tube([(x + math.cos(t) * r * 1.09, G0, z + math.sin(t) * r * 1.09), (x + math.cos(t) * r * 1.09, G0 + h * .98, z + math.sin(t) * r * 1.09)], .42, 'dark', 6)
P.make()
# chimneys
P = Part("stacks")
for x, z, r, h in ((-78, -128, 3.6, 78), (-70, -140, 3.0, 66), (-41, -170, 4.2, 88), (-8, -120, 2.6, 60), (4, -185, 4.6, 96), (26, -125, 2.8, 58), (36, -180, 3.8, 82), (96, -150, 4.0, 84), (108, -165, 3.6, 72), (-104, -170, 4.5, 80)):
    P.lathe((x, G0, z), (0, 1, 0), [(0, r * 1.5), (h * .1, r * 1.25), (h * .94, r * .8), (h * .95, r * 1.05), (h, r * 1.05), (h, r * .8), (h * .97, r * .7)], 'stone', 20)
    for k in range(4): u = .3 + k * .18; P.lathe((x, G0 + h * u, z), (0, 1, 0), [(0, r * 1.13), (.9, r * 1.10)], 'steel', 20)
    P.lathe((x, G0 + h * .985, z), (0, 1, 0), [(0, r * .78), (.1, r * .7)], 'melt', 16)
    if warm and z > -160: light((x, G0 + h + 3, z), 26000, (1, .42, .14), 2.0)
P.make()
# houses and halls in between, further = higher; small windows
P = Part("town")
for z0, n, h0, h1 in ((-88, 26, 8, 20), (-160, 34, 18, 44), (-230, 40, 34, 70)):
    x = -170.0 * (1 if z0 > -200 else 1.4)
    while x < 170 * (1 if z0 > -200 else 1.4):
        w = R.uniform(7, 16); h = R.uniform(h0, h1); z = z0 - R.uniform(0, 24)
        if not (40 < x + w / 2 < 104 and z0 > -200):
            P.box((x + w / 2, G0 + h / 2, z), (w, h, R.uniform(8, 14)), 'stone' if R.random() < .6 else 'dark', bevel=.2)
            if R.random() < .6: P.box((x + w / 2, G0 + h + 1, z), (w * .6, 3.2, 6), 'dark', bevel=.1)
            if R.random() < .35: P.tube([(x + w * .3, G0 + h, z), (x + w * .3, G0 + h + R.uniform(5, 12), z)], .3, 'dark', 5)
            for q in range(int(w * h / 26)):
                if R.random() < .5: P.box((x + R.uniform(.12, .88) * w, G0 + R.uniform(.15, .9) * h, z + 7.05), (.7, 1.3, .2), 'win', bevel=0)
        x += w + R.uniform(-1, 6)
P.make()
# the house of the beast
P = Part("house"); X, Z = 60.0, -118.0; W = 22.0
P.box((X, G0 + 24, Z - 14), (W * 2, 48, 28), 'stone', bevel=.3)
g = [[(X + s * u * (W + 1), G0 + 48 + (1 - u) * 19, Z + dz) for u in (1, .75, .5, .25, 0)] for dz in (0, -28) for s in (1,)]
for s in (-1, 1): P.sheet([[(X + s * u * (W + 1.5), G0 + 47 + (1 - u ** 1.15) * 20, Z + .8 - dz) for u in (1, .8, .6, .4, .2, 0)] for dz in (0, 10, 20, 30)], .8, 'steel', 0)
P.sheet([[(X + (1 - v) * s0, G0 + 47 + v * 19, Z) for s0 in [q * W / 4 for q in range(-4, 5)]] for v in (0, .25, .5, .75, .98)], .6, 'stone', 0)
C = (X, G0 + 44, Z + .5); P.lathe(C, (0, 0, 1), [(0, 11.2), (.5, 11.2)], 'heart', 48)
def hoop(r0, r1, h, m): P.ringlathe((C[0], C[1], C[2] + .3), [(0, r0), (h, r0), (h, r1), (0, r1)], m, 56)
hoop(11, 13.4, 2.6, 'steel'); hoop(13.4, 14.4, 1.6, 'brass'); hoop(6.6, 7.4, 1.6, 'steel'); hoop(2.6, 3.6, 2.0, 'brass')
for i in range(12): a = i * math.tau / 12; P.tube([(C[0] + math.cos(a) * 3, C[1] + math.sin(a) * 3, C[2] + 1), (C[0] + math.cos(a) * 11.4, C[1] + math.sin(a) * 11.4, C[2] + 1)], .42, 'steel', 6)
for s in (-1, 1):
    x = X + s * (W + 4); P.box((x, G0 + 32, Z), (9, 64, 10), 'stone', bevel=.4)
    for y in (18, 36, 54): P.box((x, G0 + y, Z), (10.4, 1.4, 11.4), 'steel', bevel=.2)
    P.lathe((x, G0 + 64, Z), (0, 1, 0), [(0, 6.4), (1, 6.4), (2, 4.6), (12, 2.4), (24, .2)], 'steel', 8)
    for y in (26, 44): P.box((x, G0 + y, Z + 5.1), (2.2, 8, .3), 'win', bevel=0)
    for q in range(3): P.box((X + s * (8 + q * 5.4), G0 + 14, Z + .4), (2.8, 14, .4), 'win', bevel=0); P.box((X + s * (5.3 + q * 5.4), G0 + 15, Z + 1.6), (1.4, 30, 3.4), 'steel', bevel=.2)
P.make()
beast = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../models/beast.glb'); old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=beast)
for o in [o for o in bpy.data.objects if o not in old]:
    if o.name.split('.')[0] in ('head', 'jaw'):
        for i in range(len(o.data.materials)): n = o.data.materials[i].name.split('.')[0]; o.data.materials[i] = mat('win' if n == 'eye' else 'stone' if n in ('bone', 'horn', 'hull', 'dark') else 'brass')
        q = o.copy(); bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation(G(X, G0 + 71, Z + 2)) @ Matrix.Rotation(math.radians(-90), 4, 'Z') @ Matrix.Scale(4.6, 4) @ Matrix.Translation(-G(2.1, 1.6, 0))
    o.hide_render = True
if warm: light((X, G0 + 64, Z + 16), 30000, (1, .40, .14), 3); light((X, G0 + 40, Z + 30), 160000, (1, .36, .10), 6); light((X, G0 + 6, Z + 20), 90000, (1, .34, .08), 4); [light((x, G0 + 5, -100), 45000, (1, .34, .08), 4) for x in (-70, -25, 15, 100)]
# the moon, light from behind, thick air
if cold:
    bpy.ops.mesh.primitive_circle_add(radius=30, vertices=96, fill_type='NGON'); m = bpy.context.object; m.location = G(-34, 62, -420); m.rotation_euler = (math.pi / 2, 0, 0); m.data.materials.append(mat('moon'))
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 5; l.color = (.55, .78, 1.0); l.angle = .02; o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector((.42, -1.0, -.42)).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); S.world = w; b = next((x for x in w.node_tree.nodes if x.type == 'BACKGROUND'), None); b.inputs[0].default_value = (.07, .16, .32, 1); b.inputs[1].default_value = .22 if cold else 0
bpy.ops.mesh.primitive_cube_add(size=1); v = bpy.context.object; v.scale = (800, 360, 150); v.location = G(0, 40, -240); m = bpy.data.materials.new('air'); nt = m.node_tree
for x in list(nt.nodes):
    if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
out = next((x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'), None) or nt.nodes.new('ShaderNodeOutputMaterial'); vs = nt.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value = .0026; vs.inputs['Anisotropy'].default_value = .5; nt.links.new(vs.outputs[0], out.inputs['Volume']); v.data.materials.append(m)
c = bpy.data.cameras.new('c'); D = EYE[2] - PZ; c.lens = 36.0 * D / PW; c.shift_y = (PY - EYE[1]) / PW; c.clip_end = 1200; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = G(*EYE); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o
S.render.engine = 'CYCLES'; q = S.cycles; q.samples = SPP; q.use_denoising = True; q.max_bounces = 5; q.volume_bounces = 1; q.diffuse_bounces = 2; q.sample_clamp_indirect = 6; q.use_adaptive_sampling = True; q.adaptive_threshold = .02; S.render.resolution_x = WID; S.render.resolution_y = int(WID * PH / PW); S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.join(OUT, 'town_%s.exr' % WHICH); S.render.threads_mode = 'FIXED'; S.render.threads = int(A[4]) if len(A) > 4 else 4
bpy.ops.render.render(write_still=True)
