"""Render one panel as 3 images: beauty (lit), normal (camera space), object id. No GPU / Freestyle needed.
Usage (bpy python): passes.py <blend> <camera> <frame> <w> <h> <outprefix>"""
import sys

import bpy

blend, cam, frame, w, h, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
sc.frame_set(frame)
sc.camera = bpy.data.objects[cam]
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
sc.render.use_motion_blur = False
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_depth = "8"
vl = sc.view_layers[0]

# 1 beauty
sc.cycles.samples = 12
sc.render.filepath = out + "_beauty.png"
bpy.ops.render.render(write_still=True)

# data passes: emission-only override, plain view transform, no denoise / compositor
sc.render.use_compositing = False
sc.cycles.use_denoising = False
sc.cycles.samples = 6
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0


def override(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], o.inputs[0])
    build(nt, em)
    return m


def b_normal(nt, em):
    g = nt.nodes.new("ShaderNodeNewGeometry")
    tr = nt.nodes.new("ShaderNodeVectorTransform")
    tr.vector_type, tr.convert_from, tr.convert_to = "NORMAL", "WORLD", "CAMERA"
    mp = nt.nodes.new("ShaderNodeVectorMath")
    mp.operation = "MULTIPLY_ADD"
    mp.inputs[1].default_value = (0.5, 0.5, 0.5)
    mp.inputs[2].default_value = (0.5, 0.5, 0.5)
    nt.links.new(g.outputs["Normal"], tr.inputs[0])
    nt.links.new(tr.outputs[0], mp.inputs[0])
    nt.links.new(mp.outputs[0], em.inputs["Color"])


def b_id(nt, em):
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    hs = nt.nodes.new("ShaderNodeCombineColor")
    hs.mode = "HSV"
    nt.links.new(oi.outputs["Random"], hs.inputs[0])
    hs.inputs[1].default_value = 1.0
    cd = nt.nodes.new("ShaderNodeCameraData")
    mr = nt.nodes.new("ShaderNodeMapRange")                 # value = near-ness, so depth breaks show too
    mr.inputs[1].default_value, mr.inputs[2].default_value = 0.2, 40.0
    mr.inputs[3].default_value, mr.inputs[4].default_value = 1.0, 0.25
    nt.links.new(cd.outputs["View Z Depth"], mr.inputs[0])
    nt.links.new(mr.outputs[0], hs.inputs[2])
    nt.links.new(hs.outputs[0], em.inputs["Color"])


for nm, fn in (("normal", b_normal), ("id", b_id)):
    for o in bpy.data.objects:                              # lights off for the data passes
        if o.type == "LIGHT":
            o.hide_render = True
    vl.material_override = override("ovr_" + nm, fn)
    sc.render.filepath = out + "_" + nm + ".png"
    bpy.ops.render.render(write_still=True)
print("passes ok")
