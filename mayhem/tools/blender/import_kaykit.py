# Convert a KayKit character (Kay Lousberg, CC0 — see docs/ASSET_LICENSES.md; Adventurers and Mystery Monthly share the rig) onto the game's
# shared fighter skeleton, so the procedural animator, punches, grabs and the ragdoll drive it unchanged.
#
#   blender -b --factory-startup --python-exit-code 1 -P tools/blender/import_kaykit.py -- <in.glb> <out.glb> [head joint height] [subdivision levels]
#
# What it does: drops the weapons, shields and IK/control bones; renames the deform bones to ours
# (upperarm.L, forearm.L, hand.L, thigh.L, shin.L, foot.L, neck); lowers the T-pose arms so they hang
# (the animator's rest frame expects hanging limbs); scales to the game's height; exports without clips.
import bpy, sys, math
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, DST = argv[0], argv[1]
NECK = float(argv[2]) if len(argv) > 2 else 0.64   # height of the head joint: one scale for the whole pack, hats stick up
ARM_DROP = math.radians(72)
SUBDIV = int(argv[3]) if len(argv) > 3 else 2   # T-pose -> arms hanging, a little out from the body

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
arm = next(o for o in sc.objects if o.type == 'ARMATURE')
arm.animation_data_clear()

# 1) props held in hand slots and the preview sphere go
for o in list(sc.objects):
    if o.type != 'MESH': continue
    if o.parent is None or (o.parent_type == 'BONE' and o.parent_bone.startswith('handslot')):
        bpy.data.objects.remove(o, do_unlink=True)
# hats, helmets and capes hang on a bone: make them skinned (all weight on that bone) so scaling and the
# exporter treat them like the body
bpy.context.view_layer.update()
for o in list(sc.objects):
    if o.type == 'MESH' and o.parent_type == 'BONE':
        bone, mw = o.parent_bone, o.matrix_world.copy()
        o.parent = None; o.matrix_world = mw
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        vg = o.vertex_groups.new(name=bone); vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
        o.parent = arm; o.matrix_parent_inverse = arm.matrix_world.inverted()
        m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm
skinned = [o for o in sc.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)]

# 2) lower the arms in pose mode, bake that into the meshes, make it the rest pose
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE')
for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)   # the importer leaves the last clip's pose on
bpy.context.view_layer.update()
for side, sgn in (('l', 1), ('r', -1)):
    pb = arm.pose.bones['upperarm.' + side]
    h = pb.head.copy()
    pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(sgn * ARM_DROP, 4, 'Y') @ Matrix.Translation(-h) @ pb.matrix
    bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode='OBJECT')
for o in skinned:
    mod = next(m for m in o.modifiers if m.type == 'ARMATURE')
    name = mod.name
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=name)
# clay look: round every hard low-poly edge the way a thumb would (subdivision; UVs stay inside their palette swatch)
for o in skinned:
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-4)   # the glTF import splits vertices at UV seams: subdivided apart they crack
    bpy.ops.object.mode_set(mode='OBJECT')
    if SUBDIV > 0:
        sd = o.modifiers.new('Clay', 'SUBSURF'); sd.levels = SUBDIV; sd.render_levels = SUBDIV; sd.uv_smooth = 'NONE'
        bpy.ops.object.modifier_apply(modifier=sd.name)
    for f in o.data.polygons: f.use_smooth = True
print('KAYKIT tris %d' % sum(sum(len(f.vertices) - 2 for f in o.data.polygons) for o in skinned))
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE')
bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode='OBJECT')
for o in skinned:
    m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm

# 3) bones: drop IK/control/slot bones, rename to the game's names, add a neck
DROP = ('IK', 'control', 'handslot', 'kneeIK', 'elbowIK', 'heelIK', 'handIK')
REN = {'upperarm': 'upperarm', 'lowerarm': 'forearm', 'wrist': 'hand', 'hand': 'palm',
       'upperleg': 'thigh', 'lowerleg': 'shin', 'foot': 'foot', 'toes': 'toe'}
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
eb = arm.data.edit_bones
for b in list(eb):
    if any(k in b.name for k in DROP): eb.remove(b)
chest, head = eb['chest'], eb['head']
neck = eb.new('neck'); neck.head = chest.tail.copy(); neck.tail = head.head.copy()
if (neck.tail - neck.head).length < 0.01: neck.tail = neck.head + Vector((0, 0, 0.02))
neck.parent = chest; neck.use_deform = False
head.parent = neck
bpy.ops.object.mode_set(mode='OBJECT')
for b in arm.data.bones:
    base, _, side = b.name.rpartition('.')
    if side in ('l', 'r') and base in REN: b.name = REN[base] + '.' + side.upper()   # vertex groups follow
for o in sc.objects:
    if o.type == 'MESH':
        for vg in list(o.vertex_groups):
            if any(k in vg.name for k in DROP): o.vertex_groups.remove(vg)

# 4) scale to the game's size by the head joint (same skeleton in every pack character), feet on the ground
top = max((o.matrix_world @ Vector(c)).z for o in sc.objects if o.type == 'MESH' for c in o.bound_box)
s = NECK / (arm.matrix_world @ arm.data.bones['head'].head_local).z
arm.scale = (s, s, s)
bpy.ops.object.select_all(action='DESELECT')
for o in sc.objects: o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
print('KAYKIT scale %.3f top %.3f -> %.3f' % (s, top, top * s))
for b in arm.data.bones: print('KBONE', b.name, b.parent.name if b.parent else None, tuple(round(x, 3) for x in b.head_local))

bpy.ops.export_scene.gltf(filepath=DST, export_format='GLB', export_animations=False, export_skins=True,
                          export_apply=False, export_yup=True, export_texcoords=True, export_normals=True)
