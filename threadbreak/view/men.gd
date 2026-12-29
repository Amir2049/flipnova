extends "res://view/puppets.gd"
# HIS MEN (12.0): the same rules as the king's small puppets (sim/puppets.gd) and the same acting (view/puppets.gd moves joints that nobody sees), but on them hangs a real body: hood, white face with one red seam. The seam burns when he strikes, and is cyan when he is yours.
# Sculpted by tools/blender/people.py. Only reads.
const Real := preload("res://view/real.gd"); const MAN := preload("res://models/offcut.glb"); const SEVER := preload("res://models/sever.glb")
const TINT := {"cloth": "171922", "cloth2": "242733", "linen": "12141B", "leather": "0D0E13", "trim": "A81228", "pale": "E6E9F2", "brass": "B4122A", "steel": "AEB9CC"}; const SIZE := 1.24; const FOOT := -0.95
var skin := {}; var blade_: Mesh; var board: Mesh; var mask: Mesh; var stone: Material; var scrap := QuadMesh.new(); var turn_ := Basis(Vector3.UP, -PI / 2)
func setup(p, _from: Dictionary) -> void:
	place = p; cord = Color("8494B4"); calm = Kit.lamp(Color(1.0, 0.10, 0.12), 0.9); hot = Kit.lamp(Color(1.0, 0.12, 0.06), 6.0); ours = Kit.lamp(Color(0.40, 0.95, 1.0), 4.0)
	for k in TINT: var m := ShaderMaterial.new(); Real._worn(m, k, p.grain); m.set_shader_parameter("tint", Color(TINT[k])); skin[k] = m
	skin["void"] = Kit.flat(Color(0.008, 0.010, 0.016), 1.0); skin["glow"] = calm; stone = Real.solid(p.grain); var a := SEVER.instantiate(); blade_ = a.find_child("needle", true, false).mesh; a.free(); a = MAN.instantiate(); mask = a.find_child("mask", true, false).mesh; a.free(); scrap.size = Vector2(0.34, 0.42)
	var b := Real.Made.new(); b.box(Vector3.ZERO, Vector3(0.94, 1.52, 0.05), 24, 24, Color(0.42, 0.46, 0.56), 0.5); for x in [-0.44, 0.44]: b.rod(Vector3(x, -0.76, 0.05), Vector3(x, 0.76, 0.05), 0.045, 23, Color(0.7, 0.75, 0.85), 6)
	for y in [-0.74, 0.02, 0.74]: b.rod(Vector3(-0.46, y, 0.05), Vector3(0.46, y, 0.05), 0.045, 23, Color(0.7, 0.75, 0.85), 6)
	b.box(Vector3(0, 0.40, 0.04), Vector3(0.52, 0.10, 0.04), 30, 30, Color(0.8, 0.05, 0.08, 0.4)); board = b.done()
	for q in [[im, true], [lines, false]]:
		var n := MeshInstance3D.new(); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true
		if q[1]: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.render_priority = 3
		n.mesh = q[0]; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = Kit.EVERYWHERE; add_child(n)
func _dress(n: MeshInstance3D) -> void: n.layers = 2; for i in n.mesh.get_surface_count(): n.set_surface_override_material(i, skin[n.mesh.surface_get_material(i).resource_name.get_slice(".", 0)])
func _new(kind: String) -> Doll:
	var d := Doll.new(); d.n = Node3D.new(); add_child(d.n); d.body = Node3D.new(); d.n.add_child(d.body); d.head = Node3D.new(); d.body.add_child(d.head)
	var src := MAN.instantiate(); var sk: Skeleton3D = src.find_children("*", "Skeleton3D", true, false)[0]; var rig := sk.get_parent(); rig.get_parent().remove_child(rig); rig.owner = null; src.free(); d.body.add_child(rig); rig.rotation.y = -PI / 2; rig.scale = Vector3.ONE * SIZE; rig.position.y = FOOT
	var skin_: MeshInstance3D = sk.find_children("*", "MeshInstance3D", true, false)[0]; _dress(skin_); skin_.extra_cull_margin = 2.0; for i in skin_.mesh.get_surface_count(): if skin_.mesh.surface_get_material(i).resource_name.begins_with("glow"): d.eyes.append([skin_, i])
	var b := {}; for i in sk.get_bone_count(): b[sk.get_bone_name(i)] = i
	d.n.set_meta("sk", sk); d.n.set_meta("b", b)
	for s in [-1.0, 1.0]: var a := Node3D.new(); d.body.add_child(a); d.arms.append(a); var l := Node3D.new(); d.body.add_child(l); d.legs.append(l)
	if kind == "shield": d.plate = Node3D.new(); d.body.add_child(d.plate); d.plate.position = Vector3(0, -0.12, 0.62); var q := MeshInstance3D.new(); q.mesh = board; q.material_override = stone; q.layers = 2; q.position.y = 0.12; d.plate.add_child(q)
	if kind == "sword": var at := BoneAttachment3D.new(); at.bone_name = "hand0"; sk.add_child(at); var h := Node3D.new(); at.add_child(h); h.rotation.y = PI / 2; h.position = Vector3(0.02, -0.09, 0); d.blade = Node3D.new(); h.add_child(d.blade); var q := MeshInstance3D.new(); q.mesh = blade_; q.rotation.z = PI / 2; q.scale = Vector3.ONE * 0.60; _dress(q); d.blade.add_child(q)
	var o: MeshInstance3D = place.blob(Vector2(2.0, 1.3), 0.7); o.reparent(self); d.n.set_meta("blob", o); return d
## what a joint nobody sees does becomes a bone
func _bone(d: Doll, k: String, e: Vector3) -> void: var sk: Skeleton3D = d.n.get_meta("sk"); sk.set_bone_pose_rotation(d.n.get_meta("b")[k], Quaternion(turn_.inverse() * Basis.from_euler(e) * turn_))
func tick(dt: float, time: float, puppets, f: float) -> void:
	super(dt, time, puppets, f); var who := {}; for z in puppets.list: who[z.id] = z
	for k in pool: for d in pool[k]: if d.n.visible and who.has(d.id): _act(d, who[d.id], time)
func _act(d: Doll, z, time: float) -> void:
	d.body.scale = Vector3.ONE.lerp(d.body.scale, 0.35); var free: bool = z.st in ["air", "hurl", "fly", "pulled", "snared"]; var u := sin(time * 1.7 + z.id * 2.0); var drop: bool = z.kind == "drop"
	_bone(d, "spine", Vector3(0.06 + d.body.rotation.x * 0.35 + 0.02 * u, 0, 0)); _bone(d, "chest", Vector3(0.04 + 0.03 * u + d.body.rotation.x * 0.25, 0, 0)); _bone(d, "head", d.head.rotation * 0.6)
	for i in 2:
		var s: float = [-1.0, 1.0][i]; var a: Vector3 = d.arms[i].rotation; var l: Vector3 = d.legs[i].rotation; var el := 0.45 + 0.2 * absf(a.x) if not free else 0.7 + 0.4 * sin(time * 9.0 + i * 2.0); var kn := 0.10 + clampf(-l.x, 0, 1.4) * 1.1
		if drop:      # he comes from above, curled up, then feet first
			if z.st in ["fall"]: l = Vector3(-0.25 + 0.4 * i, 0, 0); kn = 0.3; a = Vector3(-2.6, 0, s * 0.5)
			elif z.up() and z.p.y > z.y + 2.0 and not free: l = Vector3(-1.55, 0, s * 0.15); kn = 2.1; a = Vector3(-1.3, 0, s * -0.25); el = 1.5
			elif not free: l = Vector3(-0.7 if i else 0.25, 0, s * 0.16); kn = 0.9 if i else 0.5
		elif z.st in ["wait", "tell", "come"] and absf(l.x) < 0.3: l.z += s * 0.14; l.x += [-0.22, 0.16][i]; kn += 0.18
		_bone(d, "arm%d" % (1 - i), a); _bone(d, "fore%d" % (1 - i), Vector3(-el, 0, 0)); _bone(d, "leg%d" % (1 - i), l); _bone(d, "shin%d" % (1 - i), Vector3(kn, 0, 0)); _bone(d, "foot%d" % (1 - i), Vector3(clampf(-l.x - kn, -0.6, 0.5), 0, 0))
## he comes apart: he was only cloth. The white face falls last
func shatter(e: Dictionary, _tall: bool) -> void:
	for i in 9: if bits_.size() < 30:
		var n := MeshInstance3D.new(); n.layers = 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; if i == 0: n.mesh = mask; n.set_surface_override_material(0, skin.pale); n.scale = Vector3.ONE * SIZE
		else: n.mesh = scrap; n.material_override = skin[["cloth", "linen", "cloth2", "trim"][i % 4]]; n.scale = Vector3.ONE * randf_range(0.6, 1.3)
		add_child(n); n.position = Vector3(e.p.x + randf_range(-0.3, 0.3), e.p.y + randf_range(-0.5, 0.7), randf_range(-0.2, 0.4)); bits_.append({"n": n, "v": Vector3(e.v.x * 0.35 + randf_range(-4, 4), 4 + randf() * 5 + e.v.y * 0.15, randf_range(-1.5, 2.5)), "w": Vector3(randf_range(-9, 9), randf_range(-6, 6), randf_range(-12, 12)), "t": 0.0, "lo": e.get("floor", e.p.y - 0.95) + 0.08})
