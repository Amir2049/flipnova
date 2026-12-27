extends Node3D
# What a boss sends over the floor and through the air: waves of torn iron, glowing rivets. Only reads the lists of the rules
const Kit := preload("res://view/kit.gd")
var place; var wave_n := []; var bolt_n := []
## a wave along the floor: three teeth of hot iron. Its shape says danger, the light only helps
func _wave() -> Node3D:
	var n := Node3D.new(); place.add_child(n); var k := Kit.new(); var iron: Material = place.metal(Color("2A2226"), {"rusty": 0.2, "worn": 1.0, "panel": 0.0, "bare": Color("FF7A3A")}); var hot := Kit.lamp(Color(1.0, 0.24, 0.06), 1.7)
	for q in [[-0.72, 0.62, 0.20, 0.35], [-0.30, 1.02, 0.25, 0.10], [0.14, 1.42, 0.30, -0.12], [0.62, 0.86, 0.24, -0.42]]:      # plates of the floor, torn up and standing on edge
		k.add(k.rod(q[2], q[1], 4, 0.02), Vector3(q[0], q[1] / 2 - 0.05, 0), iron, Vector3(0, 0.7, q[3])); k.add(k.rod(q[2] * 0.45, q[1] * 0.72, 4, 0.01), Vector3(q[0] + 0.03, q[1] * 0.34, 0.24), hot, Vector3(0, 0.7, q[3]))
	k.done(n, false); var fire := ShaderMaterial.new(); fire.shader = preload("res://shaders/mane.gdshader"); fire.set_shader_parameter("grain", place.grain); fire.set_shader_parameter("mad", 1.0); fire.set_shader_parameter("lean", 0.55); fire.render_priority = 2
	for z in [-0.35, 0.40]:
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in 10: for c in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]: var u: float = (i + c[0]) / 10.0; st.set_uv(Vector2(u * 1.6 + z, c[1])); st.set_uv2(Vector2(u, 0)); st.add_vertex(Vector3(lerpf(1.25, -1.7, u), c[1] * 1.75, z))
		var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = fire; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(m)
	var g: MeshInstance3D = place.glow(Color(1.0, 0.2, 0.08), 0.35, 0, Vector2(3.6, 2.8), Vector3.ZERO); g.reparent(n); g.position = Vector3(-0.2, 0.5, -0.5); return n
func tick(time: float, waves: Array, bolts: Array, f: float) -> void:
	while wave_n.size() < waves.size(): wave_n.append(_wave())
	for i in wave_n.size(): var n: Node3D = wave_n[i]; n.visible = i < waves.size() and waves[i].go <= 0; if n.visible: n.position = Vector3(lerpf(waves[i].px, waves[i].x, f), waves[i].y, 0.5); n.scale = Vector3(signf(waves[i].x - waves[i].px + 0.0001), 1 + 0.12 * sin(time * 40), 1)
	while bolt_n.size() < bolts.size(): var n: MeshInstance3D = place.glow(Color(1, 0.4, 0.12), 0.9, 0, Vector2(2.0, 2.0), Vector3.ZERO); var c := MeshInstance3D.new(); var s := SphereMesh.new(); s.radius = 0.25; s.height = 0.5; c.mesh = s; c.material_override = Kit.lamp(Color(1, 0.5, 0.2), 1.9); n.add_child(c); bolt_n.append(n)
	for i in bolt_n.size():
		var n: MeshInstance3D = bolt_n[i]; n.visible = i < bolts.size(); if not n.visible: continue
		var q = bolts[i]; var p: Vector2 = q.pp.lerp(q.p, f); n.position = Vector3(p.x, p.y, 0.6); var c := Color(0.3, 0.9, 1.0) if q.mine else Kit.DANGER; n.material_override.set_shader_parameter("color", c); n.get_child(0).material_override.emission = c
