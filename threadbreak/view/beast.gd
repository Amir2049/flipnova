extends Node3D
# THE STAMPEDE, from outside: half bull, half engine. Whatever it is about to do can be read from its body before it happens.
const Kit := preload("res://view/kit.gd")
var root := Node3D.new(); var body := Node3D.new(); var wheels := []; var eye_m: StandardMaterial3D; var core_m: StandardMaterial3D; var grill_m: StandardMaterial3D; var hull: ShaderMaterial; var core: MeshInstance3D; var lamp := OmniLight3D.new(); var warn: MeshInstance3D; var warn_m: StandardMaterial3D
var deep := 0.0; var size := 1.0      # the journey shows it on other rails and far away
var turn := PI; var roll := 0.0; var pitch := 0.0; var lift := 0.0; var kick := Vector2.ZERO; var gone := 0.0; var place; var wave_n := []; var bolt_n := []; var shake := 0.0; var lamps: StandardMaterial3D
var plate: ShaderMaterial; var vein: StandardMaterial3D; var armour := []; var dark_n: MeshInstance3D; var ride := 0.0; var ride_v := 0.0; var was_vx := 0.0; var power := 1.0; var heat := 0.0; var tip: StandardMaterial3D; var beam: MeshInstance3D; var torn := 0
const MODEL := preload("res://models/beast.glb")      # sculpted by tools/blender/beast.py
var head := Node3D.new(); var chin := Node3D.new(); var nod := 0.0; var gape := 0.0; var glare: Array = []; var tail := []; var tail_n := []; var mane: ShaderMaterial; var mane_n: MeshInstance3D; var mane_k := 0.0; var ember: StandardMaterial3D; var nostril: StandardMaterial3D; var bed: MeshInstance3D; var mats := {}
func _take(src: Node, what: String, into: Node3D, at := Vector3.ZERO, turned := false) -> MeshInstance3D:
	var o: MeshInstance3D = src.find_child(what, true, false); var n := MeshInstance3D.new(); n.mesh = o.mesh; n.layers = 2; n.position = at; into.add_child(n); if turned: n.rotation.y = PI
	for i in o.mesh.get_surface_count(): var k := o.mesh.surface_get_material(i).resource_name.get_slice(".", 0); n.set_surface_override_material(i, mats.get(k, mats.dark))
	return n
func setup(p) -> void:
	place = p; add_child(root); root.add_child(body); var src := MODEL.instantiate()
	hull = p.metal(Color("23262D"), {"local": true, "panel": 0.0, "rusty": 0.10, "worn": 0.65, "rough": 0.42, "metal": 0.55, "bare": Color("8E999F"), "relief": 0.6, "chip": 0.2}); plate = p.metal(Color("5C0E12"), {"local": true, "panel": 0.0, "rusty": 0.06, "worn": 0.70, "rough": 0.26, "metal": 0.45, "bare": Color("C48A4A"), "relief": 0.5, "chip": 0.12})
	tip = StandardMaterial3D.new(); tip.albedo_color = Color("241A17"); tip.roughness = 0.35; tip.emission_enabled = true; tip.emission_energy_multiplier = 0.0; nostril = Kit.lamp(Color(1.0, 0.36, 0.08), 1.5); ember = Kit.lamp(Color(1.0, 0.45, 0.12), 1.2)
	grill_m = nostril; lamps = ember; vein = Kit.lamp(Color(1.0, 0.36, 0.08), 1.6); eye_m = Kit.lamp(Color(1.0, 0.75, 0.3), 3.0)
	mats = {"hull": hull, "plate": plate, "dark": p.metal(Color("14171C"), {"local": true, "panel": 0.0, "rusty": 0.12, "worn": 0.45, "metal": 0.3, "bare": Color("6B757C"), "rough": 0.5, "relief": 0.5}), "brass": p.metal(Color("B0752E"), {"local": true, "panel": 0.0, "rusty": 0.0, "worn": 0.8, "metal": 0.85, "bare": Color("FFE0A0"), "rough": 0.28, "relief": 0.4}),
		"bone": p.metal(Color("8A7C64"), {"local": true, "panel": 0.0, "rusty": 0.10, "worn": 0.5, "chip": 0.0, "metal": 0.0, "bare": Color("B8AA8C"), "rust": Color("5A3A24"), "rough": 0.42, "relief": 0.8}), "horn": p.metal(Color("93836A"), {"local": true, "panel": 0.0, "rusty": 0.16, "worn": 0.3, "chip": 0.0, "metal": 0.0, "bare": Color("B8AA8C"), "rust": Color("6B4A30"), "rough": 0.34, "relief": 0.7}), "tip": tip, "vein": vein, "ember": ember, "nostril": nostril, "eye": eye_m}
	shapes = {"wheel": src.find_child("wheel_back", true, false).mesh, "armour": src.find_child("arm1_top", true, false).mesh}; none = StandardMaterial3D.new(); none.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; none.albedo_color = Color(0, 0, 0, 0); none.alpha_scissor_threshold = 0.5
	_take(src, "body", body); for i in 2: var n := Node3D.new(); body.add_child(n); armour.append(n)      # each plate is a thing of its own, so that it can fall alone
	for q in [["arm0_hump", 0], ["arm0_near", 0], ["arm0_far", 0], ["arm1_near", 1], ["arm1_far", 1]]: var n := Node3D.new(); armour[q[1]].add_child(n); _take(src, q[0], n)
	head.position = Vector3(2.05, 2.35, 0); body.add_child(head); skull = _take(src, "head", head, -head.position); chin.position = Vector3(0.25, -0.60, 0); head.add_child(chin); _take(src, "jaw", chin, -head.position - chin.position)
	for q in [["wheel_back", -1.78, 0.92, 1.48], ["wheel_front", 1.27, 1.06, 1.64]]: for z in [-1.0, 1.0]: var w := Node3D.new(); root.add_child(w); w.position = Vector3(q[1], q[2], z * q[3]); _take(src, q[0], w, Vector3.ZERO, z < 0); wheels.append([w, q[2]])
	for i in 7: var n := _take(src, "link" if i < 6 else "flail", self); n.top_level = true; tail_n.append(n); tail.append([Vector3.ZERO, Vector3.ZERO])
	_own(src); src.free(); core_m = Kit.lamp(Color(0.35, 0.9, 1.0), 1.2); core = MeshInstance3D.new(); core.layers = 2; var ball := SphereMesh.new(); ball.radius = 0.50; ball.height = 1.0; ball.radial_segments = 20; ball.rings = 10; core.mesh = ball; core.material_override = core_m; core.position = Vector3(-1.3, 3.55, 0); body.add_child(core); var halo: MeshInstance3D = p.glow(Color(0.35, 0.9, 1.0), 0.30, 0, Vector2(3.0, 3.0), Vector3.ZERO); halo.reparent(core); halo.position = Vector3(0, 0, 0.2); glare.append(halo)
	for z in [-0.62, 0.62]: var g: MeshInstance3D = p.glow(Color(1.0, 0.6, 0.2), 0.5, 0, Vector2(1.5, 0.9), Vector3.ZERO); g.reparent(head); g.position = Vector3(0.48, -0.10, z * 1.35); glare.append(g)
	bed = p.glow(Color(1.0, 0.36, 0.08), 0.0, 0, Vector2(6.4, 4.4), Vector3.ZERO); bed.reparent(body); bed.position = Vector3(0.4, 2.5, 1.7)      # the furnace lights the air round him once nothing covers it
	mane = ShaderMaterial.new(); mane.shader = preload("res://shaders/mane.gdshader"); mane.set_shader_parameter("grain", p.grain); mane.render_priority = 2; mane_n = MeshInstance3D.new(); mane_n.mesh = _spine(); mane_n.material_override = mane; mane_n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mane_n.layers = 2; body.add_child(mane_n); mane_n.visible = false
	lamp.position = Vector3(3.6, 1.7, 2.2); lamp.omni_range = 6; lamp.light_color = Color(1, 0.6, 0.3); lamp.light_energy = 1.2; lamp.light_specular = 0.2; root.add_child(lamp)
	beam = p.glow(Color(1.0, 0.62, 0.32), 0.2, 3, Vector2(7.5, 13.0), Vector3.ZERO); beam.reparent(root); beam.position = Vector3(9.2, 1.55, 0.2); beam.rotation = Vector3(0, 0, PI / 2 - 0.05); beam.layers = 2      # the head lamp: in dusty air its light can be seen, and it turns red before he comes
	dark_n = p.blob(Vector2(7.2, 4.4), 0.9)
	warn = MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = 0.965; t.outer_radius = 1.0; t.rings = 48; t.ring_segments = 4; warn.mesh = t; warn.rotation.x = PI / 2; warn_m = StandardMaterial3D.new(); warn_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; warn_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; warn_m.disable_fog = true; warn.material_override = warn_m; warn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(warn); warn.visible = false
## THE PARTS THAT COME OFF (sim/parts.gd). The horns belong to the head, the wheels stand under it, the rest is built here: a cage over the engine, two pipes at the back, a gun on its shoulder
var skull: MeshInstance3D; var none: StandardMaterial3D; var shapes := {}; var own := {}; var bare := 0.0; var sag := 0.0
func _own(src: Node) -> void:
	for k in ["armour", "pipes", "gun"]: var n := Node3D.new(); body.add_child(n); own[k] = n
	_take(src, "arm1_top", own.armour); var k := Kit.new(); var zs := [-0.62, 0.0, 0.62]
	for z in zs: for i in 5: var a := PI * i / 5.0; var b := PI * (i + 1) / 5.0; k.bar(Vector3(-1.3 - cos(a) * 0.78, 3.25 + sin(a) * 0.86, z * (1.0 - 0.25 * sin(a))), Vector3(-1.3 - cos(b) * 0.78, 3.25 + sin(b) * 0.86, z * (1.0 - 0.25 * sin(b))), 0.10, mats.plate, 7)      # the engine is seen through it
	k.bar(Vector3(-1.3, 4.10, -0.52), Vector3(-1.3, 4.10, 0.52), 0.11, mats.brass, 7); for x in [-2.08, -0.52]: k.bar(Vector3(x, 3.28, -0.66), Vector3(x, 3.28, 0.66), 0.13, mats.brass, 7)
	k.done(own.armour, true, 2); k = Kit.new()
	for z in [-0.80, 0.80]:
		k.bar(Vector3(-1.9, 2.1, z), Vector3(-2.75, 2.35, z), 0.20, mats.brass, 10); k.bar(Vector3(-2.75, 2.35, z), Vector3(-3.05, 3.9, z), 0.20, mats.brass, 10); k.add(k.ball(0.23, 10), Vector3(-2.75, 2.35, z), mats.brass)
		k.add(k.rod(0.24, 0.34, 12, 0.33), Vector3(-3.09, 4.05, z), mats.dark, Vector3(0, 0, 0.19)); for y in [2.75, 3.35]: k.add(k.ring(0.17, 0.28, 14, 5), Vector3(-2.75 - (y - 2.35) * 0.19, y, z), mats.dark, Vector3(0, 0, 0.19))
	k.done(own.pipes, true, 2); k = Kit.new(); for z in [-0.95, 0.95]:
		k.add(k.box(0.95, 0.42, 0.44, 0.06), Vector3(1.05, 4.25, z), mats.plate); k.add(k.rod(0.16, 1.15, 12), Vector3(1.95, 4.33, z), mats.dark, Vector3(0, 0, PI / 2 - 0.08)); k.add(k.ring(0.13, 0.25, 14, 5), Vector3(2.48, 4.37, z), mats.brass, Vector3(0, 0, PI / 2 - 0.08)); k.bar(Vector3(0.95, 3.2, z * 0.8), Vector3(1.0, 4.1, z), 0.13, mats.dark, 7)
	k.done(own.gun, true, 2)
	stump = Node3D.new(); body.add_child(stump); k = Kit.new(); for z in [-0.80, 0.80]: k.bar(Vector3(-1.9, 2.1, z), Vector3(-2.6, 2.32, z), 0.20, mats.dark, 9); k.add(k.ring(0.10, 0.24, 9, 5), Vector3(-2.62, 2.33, z), ember, Vector3(0, 0, 1.25))      # broken pipes glow at the end
	k.done(stump, true, 2)
var stump: Node3D
## whole, shaking or gone. Read anew every frame, so a new fight mends it by itself
func _pieces(dt: float, time: float, b) -> void:
	var q = b.get("parts"); var st := func(k: String) -> int: return q.st(k) if q else 0
	for k in own: var n: Node3D = own[k]; var s: int = st.call(k); n.visible = s < 3 and b.hp > 0 or q == null; var l := 1.0 if s == 2 else 0.0; n.rotation.z = l * 0.05 * sin(time * 31.0); n.position = Vector3(sin(time * 47.0) * 0.05 * l, absf(sin(time * 23.0)) * 0.07 * l, 0)      # what is loose rattles
	stump.visible = st.call("pipes") == 3; var horns: bool = st.call("horns") < 3
	for i in skull.mesh.get_surface_count(): var k: String = skull.mesh.surface_get_material(i).resource_name.get_slice(".", 0); if k in ["horn", "tip"]: skull.set_surface_override_material(i, mats[k] if horns else none)
	if st.call("horns") == 2: head.rotation.x = 0.05 * sin(time * 29.0)
	else: head.rotation.x = 0.0
	for i in wheels.size(): var s: int = st.call("wheel_b" if i < 2 else "wheel_f"); wheels[i][0].visible = s < 3; if b.hp > 0: wheels[i][0].rotation.x = 0.15 * sin(time * 11.0 + i) if s == 2 else 0.0
	var lean := (-0.115 if st.call("wheel_f") == 3 else 0.0) + (0.125 if st.call("wheel_b") == 3 else 0.0); sag = lerpf(sag, lean, 1 - exp(-7 * dt)); low = lerpf(low, 0.42 if st.call("wheel_f") == 3 and st.call("wheel_b") == 3 else 0.0, 1 - exp(-7 * dt)); bare = lerpf(bare, 1.0 if st.call("armour") == 3 else 0.0, 1 - exp(-5 * dt))
var low := 0.0
## what is left of a part, for view/cords.gd: it lies about, hangs on a thread, flies
func piece(kind: String, into: Node3D) -> void:
	var put := func(mesh: Mesh, at: Vector3, turned := 0.0) -> MeshInstance3D:
		var n := MeshInstance3D.new(); n.mesh = mesh; n.position = at; n.rotation.y = turned; into.add_child(n); for i in mesh.get_surface_count(): n.set_surface_override_material(i, mats.get(mesh.surface_get_material(i).resource_name.get_slice(".", 0), mats.dark))
		return n
	var k := Kit.new()
	match kind:
		"wheel": put.call(shapes.wheel, Vector3(0, 0, 0.55)); put.call(shapes.wheel, Vector3(0, 0, -0.75), PI); k.add(k.rod(0.16, 1.6, 10), Vector3(0, 0, -0.1), mats.dark, Vector3(PI / 2, 0, 0))
		"armour":
			var c: Vector3 = shapes.armour.get_aabb().get_center(); var n: MeshInstance3D = put.call(shapes.armour, -c + Vector3(0.75, 0.02, 0)); n.scale = Vector3(1, 0.7, 1.2); k.add(k.box(2.9, 0.22, 1.3, 0.05), Vector3(0, -0.02, 0), mats.plate); for x in [-1.25, -0.45, 0.35, 1.15]: k.bar(Vector3(x, 0.10, -0.68), Vector3(x, 0.10, 0.68), 0.08, mats.brass, 7)
		"tusk":
			for i in 7: var u := i / 7.0; var w := (i + 1) / 7.0; k.bar(Vector3(-0.75 + 1.5 * u, -0.16 + 0.55 * u * u, 0), Vector3(-0.75 + 1.5 * w, -0.16 + 0.55 * w * w, 0), 0.22 * (1.0 - 0.85 * w) + 0.02, mats.horn if i < 5 else mats.bone, 9)
			k.add(k.ring(0.16, 0.30, 16, 5), Vector3(-0.70, -0.16, 0), mats.brass, Vector3(0, 0, PI / 2 - 0.1))
	k.done(into, true)
## a sheet of fire that stands on his back from the brow to the chimneys: UV.x along the spine, UV.y = 0 at the root
func _spine() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var line := [Vector2(1.95, 3.35), Vector2(1.5, 3.9), Vector2(0.9, 4.05), Vector2(0.3, 3.75), Vector2(-0.3, 3.35), Vector2(-0.9, 3.10)]
	for z in [-0.5, 0.35]:
		for i in line.size() - 1: for c in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]:
			var k: int = i + c[0]; var u := float(k) / (line.size() - 1); var q: Vector2 = line[k]; st.set_uv(Vector2(u + z, c[1])); st.set_uv2(Vector2(u, 0)); st.set_normal(Vector3(0, 0, 1)); st.add_vertex(Vector3(q.x - 0.75 * c[1], q.y - 0.25 + c[1] * 2.1, z))
	return st.commit()
## the tail: joints on a string that follow late, with a spiked weight at the end
func _swing(dt: float, time: float, b) -> void:
	var at := body.to_global(Vector3(-2.75, 2.05, 0)); var back := -body.global_basis.x.normalized(); var l := 0.42; if tail[0][0].distance_to(at) > 4.0 or dt <= 0: for i in tail.size(): tail[i][0] = at + back * l * i; tail[i][1] = tail[i][0]
	tail[0][0] = at; var lash: float = 26.0 if b.st in ["roar", "tell_charge", "tell_turn", "tell_shake"] else 7.0
	for i in range(1, tail.size()):
		var q: Array = tail[i]; var v: Vector3 = (q[0] - q[1]) * 0.965; q[1] = q[0]; var u := i / 6.0; q[0] += v + (Vector3(0, -15.0 + 9.0 * power * (1.0 - u) + sin(time * 5.0 - i * 0.5) * lash * u, cos(time * 3.7 - i * 0.6) * lash * 0.5 * u) + back * 13.0 * power * (1.0 - 0.7 * u)) * minf(dt, 0.03) * minf(dt, 0.03)
	for k in 3: for i in range(1, tail.size()): var d: Vector3 = tail[i][0] - tail[i - 1][0]; tail[i][0] = tail[i - 1][0] + d.normalized() * l; tail[i][0].y = maxf(tail[i][0].y, b.y + 0.3); tail[i][0].z = clampf(tail[i][0].z, deep - 3.0, deep + 1.2)
	var up: float = clampf(b.t / b.n("tell_tail"), 0, 1) if b.st == "tell_tail" else 1.0 if b.st == "tail" else 0.0      # the tail says it first: it stands up like a scorpion's, then it comes down flat behind him
	if up > 0 and dt > 0:
		var s := smoothstep(0.0, 0.10, b.t) if b.st == "tail" else 0.0; var k := smoothstep(0.0, 0.55, up)
		for i in range(1, tail.size()): var w := i / 6.0; var hi := at + back * sin(w * 2.0) * 1.7 + Vector3(0, w * w * 2.9 + 0.3 * w, 0); var lo := at + back * w * 3.6 + Vector3(0, -1.0 * w, 0.4 * w); var to := hi.lerp(lo, s); tail[i][0] = tail[i][0].lerp(to, k if s <= 0 else maxf(k, 0.8)); tail[i][1] = tail[i][0]
	for i in tail.size(): tail_n[i].visible = size < 1.1; var a: Vector3 = tail[i][0]; var d: Vector3 = (tail[i + 1][0] - a) if i < tail.size() - 1 else (a - tail[i - 1][0]); var x := -d.normalized(); var z := x.cross(Vector3.UP).normalized(); tail_n[i].global_transform = Transform3D(Basis(x, z.cross(x), z), a)
## a wave along the floor: three teeth of hot iron, a child of the place because it runs on its own. Its shape says danger, the light only helps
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
func tick(dt: float, time: float, b, at: float, waves: Array, bolts: Array, f: float) -> void:
	position = Vector3(at, b.y, deep); scale = Vector3.ONE * size; turn = lerpf(turn, 0.0 if b.face > 0 else PI, 1 - exp(-13 * dt)); root.rotation.y = turn - 0.34 * cos(turn)
	var tell: bool = b.st.begins_with("tell"); var u: float = clampf(b.t / 0.7, 0, 1); var g: float = clampf(b.t / b.n(b.st), 0, 1) if b.st in ["tell_gore", "tell_tail"] else 0.0; var out: bool = b.st in ["crash", "stagger"]; var P := 0.0; var Li := 0.0; var spinv: float = b.vx * b.face; shake = maxf(0, shake - dt * 3)
	# he hangs on springs: speeding up lifts the nose, braking pushes it down, the wall throws all of it forward
	var acc: float = clampf((b.vx - was_vx) / maxf(dt, 0.001), -120, 120) * b.face if dt > 0.001 else 0.0; was_vx = b.vx; ride_v += (-160.0 * ride - 11.0 * ride_v + acc * 0.55) * minf(dt, 0.03); ride += ride_v * minf(dt, 0.03); ride = clampf(ride, -0.16, 0.16)
	match b.st:
		"tell_charge": P = 0.13 * u - 0.24 * smoothstep(0.45, 1.0, u); spinv = 34 * u; shake = maxf(shake, 0.35 * u)
		"tell_over": var o: float = clampf(b.t / b.n("tell_over"), 0, 1); P = -0.05 - 0.05 * o; Li = -0.30 * smoothstep(0.0, 0.25, o); spinv = 20 + 60 * o; shake = maxf(shake, 0.35 + 0.75 * o)      # down on its wheels, and it shakes more and more: nothing else looks like this
		"tell_turn": P = -0.1; shake = 0.5
		"charge": P = -0.09 + sin(time * 40) * 0.012
		"tell_stomp": P = 0.42 * smoothstep(0.0, 0.8, u); Li = 0.8 * u
		"tell_bolt": P = 0.10; shake = maxf(shake, 0.22)
		"tell_shake": shake = 1.0
		"roar": P = 0.24 * sin(clampf(b.t / 1.0, 0, 1) * PI); shake = 0.6
		"crash": P = -0.10 + 0.04 * sin(time * 7)
		"tell_gore": P = 0.16 * smoothstep(0, 0.6, g) - 0.06; spinv = -3.0 * (1 - g); shake = maxf(shake, 0.25 * g)      # it draws back, the horns low
		"gore": P = -0.16 + 0.42 * smoothstep(0.02, 0.14, b.t)
		"tell_tail": P = -0.12 * g; shake = maxf(shake, 0.15 * g)
		"tail": P = 0.10
		"reel": P = 0.36 * sin(clampf(b.t / 0.85, 0, 1) * PI); shake = 0.4 * (1 - clampf(b.t / 0.85, 0, 1))
		"stagger": P = -0.17 * smoothstep(0, 0.2, b.t) * (1 - smoothstep(1.6, 1.9, b.t)) + 0.015 * sin(time * 5); Li = -0.34 * smoothstep(0, 0.2, b.t) * (1 - smoothstep(1.6, 1.9, b.t))
	var N := 0.03 * sin(time * 2.2); var G := 0.05 + 0.03 * sin(time * 2.2)      # the head speaks first: down = he comes, up and open = he roars or spits, hanging = he is dazed
	match b.st:
		"tell_charge": N = 0.18 * sin(u * 9.0) * (1 - u) - 0.42 * smoothstep(0.35, 1.0, u); G = 0.10
		"charge": N = -0.40 + sin(time * 40) * 0.015
		"tell_over": N = -0.55 + 0.05 * sin(time * 55); G = 0.45
		"tell_turn": N = 0.12 * sin(time * 20)
		"tell_stomp": N = 0.30 * u; G = 0.35 * u
		"tell_bolt": N = 0.26 * u; G = 0.62 * u
		"tell_shake": N = 0.20 * sin(time * 34); G = 0.3
		"roar": var q := sin(clampf(b.t / 1.0, 0, 1) * PI); N = 0.42 * q + 0.03 * sin(time * 50) * q; G = 0.75 * q
		"tell_gore": N = -0.62 * smoothstep(0, 0.7, g); G = 0.05
		"gore": N = -0.55 + 1.25 * smoothstep(0.0, 0.12, b.t); G = 0.35
		"tell_tail": N = 0.22 * g + 0.05 * sin(time * 30) * g
		"reel": N = 0.50 * sin(clampf(b.t / 0.85, 0, 1) * PI); G = 0.55
		"stagger": N = -0.46 + 0.10 * sin(time * 4); G = 0.50 + 0.1 * sin(time * 4)
		"crash": N = -0.30 + 0.12 * sin(time * 5); G = 0.40 + 0.1 * sin(time * 5)
	if b.hp <= 0: N = -0.5; G = 0.55
	N += 0.25 * clampf(b.hurt_t / 0.18, 0, 1); nod = lerpf(nod, N, 1 - exp(-(14 if b.st != "gore" else 40) * dt)); gape = lerpf(gape, G, 1 - exp(-16 * dt)); head.rotation.z = nod - ride * 0.6; chin.rotation.z = -gape
	pitch = lerpf(pitch, P, 1 - exp(-(30.0 if b.st in ["rest", "gore", "stagger"] else 12.0) * dt)); lift = lerpf(lift, Li, 1 - exp(-(34.0 if b.st == "rest" else 9.0) * dt)); kick = kick.lerp(Vector2.ZERO, 1 - exp(-15 * dt))
	body.rotation.z = pitch + ride + sag; body.position = Vector3(kick.x * cos(turn) + sin(time * 71) * 0.07 * shake, lift - low + kick.y + sin(time * 93) * 0.05 * shake + 0.02 * sin(time * 9), 0); body.scale = Vector3(1 - absf(kick.x) * 0.12, 1 + absf(kick.x) * 0.08 + kick.y * 0.1, 1)
	for i in wheels.size(): wheels[i][0].rotation.z -= spinv / wheels[i][1] * dt; wheels[i][0].position.y = wheels[i][1] + (lift if i > 1 else 0.0)
	for i in 2: armour[i].visible = b.phase < i + 1
	heat = move_toward(heat, 1.0 if b.st in ["charge", "crash"] and b.t < 1.2 else 0.0, dt * (1.6 if b.st in ["charge", "crash"] else 0.30)); tip.emission = Color(1.0, 0.10, 0.02).lerp(Color(1.0, 0.40, 0.08), heat); tip.emission_energy_multiplier = 1.05 * heat * heat      # BLACK-BODY: iron that has rubbed and struck glows, and cools slowly
	dark_n.position = Vector3(at, b.y + 0.025, deep); dark_n.visible = visible; dark_n.scale = Vector3.ONE * (1.0 - 0.25 * lift)
	var red: float = u if tell else 1.0 if b.st in ["charge", "gore", "tail"] else 0.0; var hot := Color(1.0, 0.50, 0.10).lerp(Color(1.0, 0.07, 0.03), red); eye_m.emission = hot; eye_m.emission_energy_multiplier = 0.25 if out else (1.6 + 1.6 * red) * power; grill_m.emission_energy_multiplier = (1.0 + 1.2 * red + b.phase * 0.2 + 0.2 * sin(time * 12)) * power; grill_m.emission = Color(1.0, 0.42, 0.10).lerp(Kit.DANGER, red); vein.emission_energy_multiplier = (0.9 + 0.5 * sin(time * (3 + 3 * b.phase)) + red) * power; lamps.emission = hot; lamp.light_color = hot; lamp.light_energy = (0.9 + 1.5 * red) * power; lamps.emission_energy_multiplier = (0.7 + red) * power
	beam.visible = b.on or power > 0 and b.hp <= 0; beam.material_override.set_shader_parameter("color", Color(1.0, 0.62, 0.32).lerp(Color(1.0, 0.16, 0.08), red)); beam.material_override.set_shader_parameter("power", (0.16 + 0.50 * red) * power * (0.4 if out else 1.0))
	var cc := Color(0.35, 0.9, 1.0); if out: cc = Color(1.0, 0.85, 0.35)
	if b.st == "tell_shake": cc = Color(1.0, 0.12, 0.05) if fmod(time, 0.12) < 0.06 else Color(1, 0.8, 0.6)
	core_m.emission = cc; core_m.emission_energy_multiplier = ((1.3 if out or b.st == "tell_shake" else 1.1) + 0.8 * b.hurt_t / 0.18 + 0.25 * bare) * power; core.scale = Vector3.ONE * (1.0 + 0.10 * sin(time * (16 if out else 5)) + b.hurt_t * 1.2 + 0.22 * bare)
	var blow := Color(1.0, 0.82, 0.6) * (0.15 * clampf(b.hurt_t / 0.18, 0, 1)); hull.set_shader_parameter("hot", blow); plate.set_shader_parameter("hot", blow)
	for i in glare.size(): glare[i].material_override.set_shader_parameter("color", core_m.emission if i == 0 else hot); glare[i].material_override.set_shader_parameter("power", (0.30 + 0.25 * bare if i == 0 else 0.10 if out else 0.35 + 0.65 * red) * power)
	var bare_k: float = 0.0 if b.hp <= 0 else [0.0, 0.16, 0.26][clampi(b.phase, 0, 2)]; bed.material_override.set_shader_parameter("power", (bare_k + 0.05 * sin(time * (3 + 3 * b.phase)) * signf(bare_k)) * power); mane_k = move_toward(mane_k, 1.0 if b.phase >= 2 and b.hp > 0 else 0.0, dt * 1.6); mane_n.visible = mane_k > 0.01; mane.set_shader_parameter("up", mane_k); mane.set_shader_parameter("lean", clampf(spinv * 0.05, -0.4, 1.6)); mane.set_shader_parameter("mad", red)
	_swing(dt, time, b)
	warn.visible = b.st == "tell_shake" and b.hp > 0; if warn.visible: var r: float = b.N.shake_r + 1.6; warn.position = Vector3(0, b.H * 0.6, 0.8); warn.scale = Vector3.ONE * r * (1.25 - 0.25 * minf(1, b.t / b.n("tell_shake"))); warn_m.albedo_color = Color(1.0, 0.31, 0.29, 0.9)
	while wave_n.size() < waves.size(): wave_n.append(_wave())
	for i in wave_n.size(): var n: Node3D = wave_n[i]; n.visible = i < waves.size() and waves[i].go <= 0; if n.visible: n.position = Vector3(lerpf(waves[i].px, waves[i].x, f), waves[i].y, 0.5); n.scale = Vector3(signf(waves[i].x - waves[i].px + 0.0001), 1 + 0.12 * sin(time * 40), 1)
	while bolt_n.size() < bolts.size(): var n: MeshInstance3D = place.glow(Color(1, 0.4, 0.12), 0.9, 0, Vector2(2.0, 2.0), Vector3.ZERO); var c := MeshInstance3D.new(); var s := SphereMesh.new(); s.radius = 0.25; s.height = 0.5; c.mesh = s; c.material_override = Kit.lamp(Color(1, 0.5, 0.2), 1.9); n.add_child(c); bolt_n.append(n)
	for i in bolt_n.size():
		var n: MeshInstance3D = bolt_n[i]; n.visible = i < bolts.size(); if not n.visible: continue
		var q = bolts[i]; var p: Vector2 = q.pp.lerp(q.p, f); n.position = Vector3(p.x, p.y, 0.6); var c := Color(0.3, 0.9, 1.0) if q.mine else Kit.DANGER; n.material_override.set_shader_parameter("color", c); n.get_child(0).material_override.emission = c
	if b.hp <= 0 and b.st == "die":      # it goes out piece by piece: the lights flicker, the nose drops, a wheel gives way
		gone = minf(gone + dt, 9); power = 0.0 if gone > 1.9 else (0.25 if fmod(gone, 0.23) < 0.09 else 1.0 - gone * 0.45); var e := 1 - exp(-2.2 * gone); body.rotation.z = -0.20 * e; body.position.y -= 0.42 * e; body.position.x += sin(time * 60) * 0.07 * maxf(0, 1 - gone); wheels[3][0].rotation.x = 0.55 * e; wheels[2][0].rotation.x = -0.35 * e; armour[0].visible = false; armour[1].visible = false
	else: gone = 0; power = 1.0; wheels[3][0].rotation.x = 0; wheels[2][0].rotation.x = 0
	_pieces(dt, time, b)
