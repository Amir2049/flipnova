"""The hall behind the king, built and lit here, path traced once and kept as two pictures: cold light (moon through the windows) and warm light (furnace, molten iron).
The game adds them up with weights of its own, so that the hall can flare up, burn red or go cold.   blender -b ... -P hall.py -- OUTDIR cold|warm|both WIDTH SAMPLES"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
A = sys.argv[sys.argv.index('--') + 1:]; OUT, WHICH, WID, SPP = A[0], A[1], int(A[2]), int(A[3]); reset(); R = random.Random(7); S = bpy.context.scene
PW, PH, PY, PZ = 118.0, 52.0, 16.0, -38.0; EYE = (0, 11, 26)      # the plate in the game: width, height, middle, depth; and the eye
def shader(name, col, rough, metal=0.0, em=None, bump=0.25, scale=1.2):
    m = mat(name); nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = (*em[:3], 1); b.inputs['Emission Strength'].default_value = em[3]; return m
    g = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 7; nt.links.new(g.outputs['Object'], n.inputs['Vector']); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .42; r.color_ramp.elements[1].position = .66; r.color_ramp.elements[0].color = (*[c * .7 for c in col], 1); r.color_ramp.elements[1].color = (col[0] * 1.5 + .03, col[1] * 1.15, col[2], 1); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .12; nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal']); return m
def crust(name, e):      # molten iron: hot in the cracks, dark where it has skinned over
    m = mat(name); nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); g = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .55; n.inputs['Detail'].default_value = 5; nt.links.new(g.outputs['Object'], n.inputs['Vector']); r = nt.nodes.new('ShaderNodeValToRGB'); q = r.color_ramp.elements; q[0].position = .40; q[0].color = (1.0, .50, .14, 1); q[1].position = .60; q[1].color = (.16, .018, .004, 1); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = e; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
warm = WHICH != 'cold'; cold = WHICH != 'warm'
shader('steel', (.050, .062, .075), .46, .6); shader('dark', (.022, .026, .032), .55, .3); shader('brass', (.42, .22, .07), .35, 1.0); shader('stone', (.060, .064, .070), .75, 0, None, .5, .5); shader('floor', (.030, .034, .038), .16, .2, None, .10, .35)
crust('melt', 9 if warm else 0); shader('heart', (0, 0, 0), 1, 0, (1.0, .36, .085, 7 if warm else 0)); shader('lamp', (0, 0, 0), 1, 0, (1.0, .60, .28, 14 if warm else 0)); shader('glass', (0, 0, 0), 1, 0, (.30, .60, .95, 1.5 if cold else 0))
W, SPR, BAY, N, Z0, OUTW = 33.0, 21.0, 17.0, 8, -47.0, 60.0
def arch(y0, w, k, n=20):      # a pointed arch from one side to the other
    r = w * k; c = r - w; top = math.acos(c / r); L = [(-w + r - r * math.cos(top * i / n), y0 + r * math.sin(top * i / n)) for i in range(n + 1)]; return L + [(-x, y) for x, y in reversed(L[:-1])]
def put(ob, z, flip=1): o = ob.copy(); bpy.context.collection.objects.link(o); o.location = G(0, 0, z); o.scale = (flip, 1, 1); return o
# ---------------------------------------------- one bay: two pillars, the rib over them, a wall of windows, a gallery
B = Part("bay")
for s in (-1, 1):
    B.box((s * W, 2, 0), (6.4, 11, 6.4), 'stone', bevel=.4); B.box((s * W, 8.1, 0), (7.4, 1.2, 7.4), 'steel', bevel=.2); B.box((s * W, 16, 0), (3.6, 16, 3.6), 'steel', bevel=.25)
    for dx, dz in ((-2.1, 2.1), (2.1, 2.1), (-2.1, -2.1), (2.1, -2.1)): B.tube([(s * W + dx, 8.5, dz), (s * W + dx, SPR + 1, dz)], .55, 'dark', 10)
    for y in (10.5, 14.5, 18.5): B.box((s * W, y, 0), (5.6, .55, 5.6), 'brass' if y == 14.5 else 'steel', bevel=.1)
    B.box((s * W, SPR + .8, 0), (7.6, 1.8, 7.6), 'steel', bevel=.3); B.lathe((s * W, 5.2, 3.2), (0, 0, 1), [(0, 1.7), (.3, 1.7), (.3, 1.3), (.1, 1.2)], 'brass', 24); B.lathe((s * W, 5.2, 3.3), (0, 0, 1), [(0, 1.05), (.12, .9)], 'lamp', 20)
    # the aisle: a lower vault, and at its end the outer wall with its windows
    x = s * OUTW; B.box((x, -2, -BAY / 2), (2, 16, BAY), 'stone', bevel=.1); B.box((x, 50, -BAY / 2), (2, 30, BAY), 'stone', bevel=.1); B.box((x - s, 6.3, -BAY / 2), (2.8, 1.0, BAY), 'steel', bevel=.1); B.box((x, 20, 0), (3.2, 34, 3.4), 'stone', bevel=.3)
    for i in range(4): B.box((x, 21, -3.6 - i * 3.3), (.6, 30, .45), 'dark', bevel=0)
    for y in (11, 16, 21, 26, 31): B.box((x, y, -BAY / 2), (.5, .36, BAY - 3), 'dark', bevel=0)
    v = arch(SPR - 2, (OUTW - W) / 2 - 1, 1.1, 10); m = s * (W + OUTW) / 2; B.tube([(m + a, b, 0) for a, b in v], .8, 'steel', 8); B.tube([(m + a * .86, SPR - 2 + (b - SPR + 2) * .86, 0) for a, b in v], .35, 'dark', 6)
    B.box((s * (W - 3.8), 9.0, -BAY / 2), (3.6, .5, BAY), 'steel', bevel=.05); [B.tube([(s * (W - 5.5), y, 0), (s * (W - 5.5), y, -BAY)], .09, 'brass', 6) for y in (10.0, 10.6)]; [B.tube([(s * (W - 5.5), 9, -i * BAY / 6), (s * (W - 5.5), 10.6, -i * BAY / 6)], .08, 'dark', 5) for i in range(6)]
    for k, y in enumerate((12.6, 13.6)): B.tube([(s * (W - 2.3), y, 0), (s * (W - 2.3), y, -BAY)], .42 - .12 * k, 'brass' if k else 'dark', 10)
a0, a1 = arch(SPR + 1.4, W - 1.5, 1.22), arch(SPR + 1.4, W + 1.6, 1.22)
for dz in (-1.5, 1.5): B.tube([(x, y, dz) for x, y in a0], .55, 'steel', 8); B.tube([(x, y, dz) for x, y in a1], .7, 'steel', 8)
for i in range(len(a0) - 1): j = i + 1 if i % 2 else i; q = i if i % 2 else i + 1; B.tube([(a0[j][0], a0[j][1], 1.5), (a1[q][0], a1[q][1], 1.5)], .26, 'dark', 6)
for i in range(2, len(a0) - 2, 4): B.tube([(a1[i][0], a1[i][1], 0), (a1[i][0], a1[i][1], -BAY)], .4, 'dark', 6)
B.lathe((0, SPR + W * 1.0, 0), (0, 0, 1), [(-2, 2.6), (2, 2.6), (2.4, 2.0), (2.4, 1.2)], 'brass', 24)
bay = B.make(); [put(bay, Z0 - i * BAY) for i in range(-1, N)]; bay.hide_render = True
# ---------------------------------------------- the floor: wet plates, a channel of iron down the middle
END = Z0 - N * BAY; F = Part("floor"); F.box((-34, -8.2, (Z0 + END) / 2 + 20), (62, .8, 260), 'floor', bevel=0); F.box((34, -8.2, (Z0 + END) / 2 + 20), (62, .8, 260), 'floor', bevel=0); F.box((0, -9.6, (Z0 + END) / 2 + 20), (6.4, .8, 260), 'melt', bevel=0)
for s in (-1, 1): F.box((s * 3.0, -7.5, (Z0 + END) / 2 + 20), (.9, 1.2, 260), 'steel', bevel=.1)
for q in (-1, 1): F.box((q * 34, 66, (Z0 + END) / 2 + 20), (70, 2, 260), 'dark', (0, 0, -q * 9), 0)
for q in (-1, 1): F.box((q * (OUTW + 1), 20, Z0 + BAY + 60), (2, 120, 120), 'dark', bevel=0)
F.make()
# ---------------------------------------------- the end: a furnace as a rose window
E_ = Part("end"); C = (0, 23, END + 4); E_.box((0, 20, END - 2), (150, 110, 3), 'stone', bevel=0); E_.lathe((C[0], C[1], END), (0, 0, 1), [(0, 25.0), (1.2, 25.0)], 'heart', 64)
def hoop(r0, r1, z, h, m, seg=64): E_.ringlathe((C[0], C[1], z), [(0, r0), (h, r0), (h, r1), (0, r1)], m, seg)
hoop(24.6, 29.5, END + 1, 5, 'steel'); hoop(29.5, 31.5, END + 1, 3.2, 'brass'); hoop(15.2, 16.6, END + 2, 3, 'steel'); hoop(6.4, 8.2, END + 2, 3.6, 'brass')
for i in range(12):
    a = i * math.tau / 12; c, s = math.cos(a), math.sin(a); E_.tube([(C[0] + c * 5, C[1] + s * 5, END + 3.5), (C[0] + c * 25, C[1] + s * 25, END + 3.5)], .85, 'steel', 8); b = a + math.tau / 24; p = lambda r, t: (C[0] + math.cos(t) * r, C[1] + math.sin(t) * r, END + 3.2)
    E_.tube([p(16, a), p(21, b - .06), p(24.8, b)], .5, 'dark', 6); E_.tube([p(16, a + math.tau / 12), p(21, b + .06), p(24.8, b)], .5, 'dark', 6); E_.lathe((C[0] + c * 27, C[1] + s * 27, END + 6), (0, 0, 1), [(0, 1.5), (.5, 1.3), (.8, .5)], 'brass', 14)
E_.lathe((C[0], C[1], END + 2), (0, 0, 1), [(0, 6.4), (4.4, 6.0), (5.4, 3.6), (5.8, .2)], 'steel', 32); E_.make()
# ---------------------------------------------- ladles that pour, chains, a gantry
def ladle(x, y, z, k, pour):
    P = Part("ladle"); P.lathe((x, y, z), (0, 1, 0), [(-3.2 * k, 1.7 * k), (-2.9 * k, 2.2 * k), (1.8 * k, 2.8 * k), (2.2 * k, 3.1 * k), (2.5 * k, 3.1 * k), (2.5 * k, 2.7 * k), (1.7 * k, 2.5 * k)], 'steel', 28); P.lathe((x, y + 1.6 * k, z), (0, 1, 0), [(0, 2.5 * k), (.2, 2.45 * k)], 'melt', 24); P.ringlathe((x, y, z), [(0, .1), (.1, .1)], 'dark', 4)
    for q in (-1, 1): P.tube([(x + q * 3.1 * k, y + .4, z), (x + q * 3.2 * k, y + 5 * k, z), (x + q * .4, y + 8 * k, z)], .28 * k, 'dark', 8)
    P.tube([(x, y + 8 * k, z), (x, 60, z)], .22, 'dark', 6)
    if pour:
        s = 1 if x < 0 else -1; b = (x + s * 3.0 * k, y + 2.2 * k); P.tube([(b[0] + s * 1.6 * k * min(1, (i / 5) ** .6), b[1] - (i / 13) ** 1.5 * (b[1] + 8.4), z) for i in range(14)], lambda u: (.62 - .22 * u) * k, 'melt', 10); P.lathe((b[0] + s * 1.6 * k, -7.75, z), (0, 1, 0), [(0, 2.6 * k), (.1, 2.2 * k)], 'melt', 20)
        if warm: l = bpy.data.lights.new('l', 'POINT'); l.energy = 20000 * k; l.color = (1, .36, .10); l.shadow_soft_size = 1.5; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = G(b[0] + s * 1.6 * k, 0, z + 2.0)
    P.make()
ladle(-20, 17, Z0 - 1.6 * BAY, 1.5, True); ladle(18, 20, Z0 - 3.4 * BAY, 1.5, True); ladle(-17, 23, Z0 - 5.4 * BAY, 1.4, True); ladle(27, 27, Z0 - .4 * BAY, 1.0, False)
K = Part("hang")
for i in range(16):
    x, z = R.uniform(-22, 22), Z0 - R.uniform(0, 7) * BAY; y = R.uniform(17, 34); K.tube([(x, y, z), (x, 60, z)], .13, 'dark', 5); K.lathe((x, y, z), (0, 1, 0), [(-.9, 1.25), (-.7, 1.3), (0, .4), (.4, .2)], 'steel', 14); K.lathe((x, y - .95, z), (0, 1, 0), [(0, .75), (.1, .7)], 'lamp', 10)
for z in (Z0 - 2.3 * BAY, Z0 - 5.2 * BAY):
    for dz in (-1.4, 1.4):
        for y in (30, 32.6): K.tube([(-W, y, z + dz), (W, y, z + dz)], .3, 'steel', 6)
        for i in range(18): u = -W + i * 3; K.tube([(u, 30 if i % 2 else 32.6, z + dz), (u + 3, 32.6 if i % 2 else 30, z + dz)], .16, 'dark', 5)
K.make()
# ---------------------------------------------- two rows of stone kings that watch the way to the furnace, and everybody who hung on his strings before
king = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../models/king.glb')
if os.path.exists(king):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=king); new = [o for o in bpy.data.objects if o not in old]
    for o in new:
        if o.name.split('.')[0] in ('head', 'jaw'):
            at = o.matrix_world.translation.copy()
            for i in range(len(o.data.materials)): n = o.data.materials[i].name.split('.')[0]; o.data.materials[i] = mat('lamp' if n in ('eye', 'glow') else 'brass' if n in ('brass', 'gold') else 'dark' if n in ('ink', 'hair', 'black', 'void') else 'stone')
            for x, s in ((-22, 1), (22, -1)):
                for z in (Z0 - 1.0 * BAY, Z0 - 4.0 * BAY):
                    q = o.copy(); q.data = o.data; q.parent = None; bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation(G(x, 3.6, z)) @ Matrix.Rotation(math.radians(38 * s), 4, 'Z') @ Matrix.Scale(2.5, 4) @ o.matrix_world
        o.hide_render = True
    T = Part("plinth")
    for x in (-22, 22):
        for z in (Z0 - BAY, Z0 - 4 * BAY): T.box((x, -5.5, z), (10, 5, 10), 'stone', bevel=.4); T.box((x, -2.7, z), (11, .8, 11), 'steel', bevel=.15)
    T.make()
def puppet(x, y, z, k, lean):      # limp, on four strings: head down, arms half up, legs loose
    P = Part("puppet"); p = lambda a, b, c=0: (x + (a + b * lean) * k, y + b * k, z + c * k)
    P.lathe(p(0, 0), (0, 1, 0), [(-1.3 * k, .55 * k), (-1.1 * k, .75 * k), (0, .55 * k), (.9 * k, .85 * k), (1.2 * k, .3 * k)], 'dark', 14); P.lathe(p(.25, 1.75, .35), (0.3, 1, 0), [(-.6 * k, .1 * k), (-.45 * k, .45 * k), (.1 * k, .62 * k), (.55 * k, .4 * k), (.68 * k, .05 * k)], 'stone', 14)
    for s in (-1, 1):
        up = R.uniform(.2, 1.5); P.tube([p(s * .85, .9), p(s * 1.7, .3), p(s * 2.3, up)], .2 * k, 'stone', 8); P.lathe(p(s * 2.35, up + .15), (0, 1, 0), [(-.3 * k, .05 * k), (0, .32 * k), (.3 * k, .05 * k)], 'brass', 8); P.tube([p(s * 2.35, up + .3), (x + s * 2.0 * k, 60, z)], .05 * k, 'brass', 5)
        P.tube([p(s * .4, -1.2), p(s * .5 + R.uniform(-.2, .2), -2.5, .3), p(s * .45, -3.8)], .22 * k, 'stone', 8); P.box(p(s * .45, -3.95, .2), (.5 * k, .35 * k, .9 * k), 'dark', bevel=.03)
    P.tube([p(.2, 2.3, .2), (x, 60, z)], .06 * k, 'brass', 5); P.make()
for x, y, z, k in ((-13, 19, .9, 1.5), (11, 23, 1.7, 1.6), (-8, 27, 2.6, 1.5), (15, 17.5, 2.9, 1.7), (-14, 21, 3.7, 1.7), (7, 25, 4.3, 1.6), (-25, 24, 1.9, 1.5), (25, 20, 1.3, 1.5), (3, 31, 1.2, 1.3), (-4, 20, 5.2, 1.7), (12, 21, 5.6, 1.7)): puppet(x, y, Z0 - z * BAY, k * 1.6, R.uniform(-.12, .12))
# ---------------------------------------------- light and air
def world(c, e): w = bpy.data.worlds.new('w'); S.world = w; b = next((x for x in w.node_tree.nodes if x.type == 'BACKGROUND'), None) or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (*c, 1); b.inputs[1].default_value = e
world((.10, .24, .46), .30 if cold else 0.0)
if cold:
    l = bpy.data.lights.new('moon', 'SUN'); l.energy = 60; l.color = (.55, .78, 1.0); l.angle = .012; o = bpy.data.objects.new('moon', l); bpy.context.collection.objects.link(o); o.rotation_euler = (Vector((-.80, .16, -.50))).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.mesh.primitive_cube_add(size=1); v = bpy.context.object; v.scale = (2 * OUTW - 2.2, 210, 74); v.location = G(0, 28, -80); m = bpy.data.materials.new('air'); nt = m.node_tree
for x in list(nt.nodes):
    if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
out = next((x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'), None) or nt.nodes.new('ShaderNodeOutputMaterial'); vs = nt.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value = .0034 if cold else .0042; vs.inputs['Anisotropy'].default_value = .35; nt.links.new(vs.outputs[0], out.inputs['Volume']); v.data.materials.append(m)
c = bpy.data.cameras.new('c'); D = EYE[2] - PZ; c.lens = 36.0 * D / PW; c.shift_y = (PY - EYE[1]) / PW; c.clip_end = 900; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = G(*EYE); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o
S.render.engine = 'CYCLES'; q = S.cycles; q.samples = SPP; q.use_denoising = True; q.max_bounces = 6; q.volume_bounces = 1; q.diffuse_bounces = 3; q.sample_clamp_indirect = 6; q.use_adaptive_sampling = True; q.adaptive_threshold = .02; S.render.resolution_x = WID; S.render.resolution_y = int(WID * PH / PW); S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.join(OUT, 'hall_%s.exr' % WHICH); S.render.threads_mode = 'FIXED'; S.render.threads = int(A[4]) if len(A) > 4 else 4
bpy.ops.render.render(write_still=True)
