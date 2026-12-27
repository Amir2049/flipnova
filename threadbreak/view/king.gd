extends Node3D
# THE PUPPET KING, from outside: a string puppet as tall as a house, who hangs behind the floor and reaches over it. Everything he is about to do is seen in his hands and his face first. Sculpted by tools/blender/king.py
const Kit := preload("res://view/kit.gd"); const MODEL := preload("res://models/king.glb"); const BACK := -14.0; const BIG := 1.33; const ARM := 10.0
const NAME := "THE PUPPET KING"
var place; var mats := {}; var shots := preload("res://view/shots.gd").new(); var chest := Node3D.new(); var head := Node3D.new(); var chin := Node3D.new(); var eye_m: StandardMaterial3D; var vein: StandardMaterial3D; var arms := []; var palms := []; var mm := []; var ropes := []; var tops := [0.0, 0.0, 0.0]; var stumps := []; var signs_im := ImmediateMesh.new(); var signs_n := MeshInstance3D.new(); var lines_im := ImmediateMesh.new(); var lines_n := MeshInstance3D.new(); var shadows := []; var lamp := OmniLight3D.new(); var glare := []
var hands := []      # what is drawn, following the rules softly: [turn (y), tilt (z), curl of the fingers, spread]
var up := 0.0; var up_v := 0.0; var gape := 0.0; var nod := Vector3.ZERO; var kick := Vector2.ZERO; var shake := 0.0; var power := 0.0; var deep_k := 0.0; var fall_a := 0.0; var hum := [0.0, 0.0, 0.0]; var swing := [0.0, 0.0]; var swing_v := [0.0, 0.0]; var lean := 0.0; var cracks := 0.0
var deep := 0.0; var size := 1.0; var torn := 0; var armour := []; var wheels := []; var heat := 0.0; var own := {}      # what the rest of the picture asks of any boss
func _take(src: Node, what: String, into: Node3D) -> MeshInstance3D:
	var o: MeshInstance3D = src.find_child(what, true, false); var n := MeshInstance3D.new(); n.mesh = o.mesh; n.layers = 2; n.set_meta("part", what); into.add_child(n)
	for i in o.mesh.get_surface_count(): n.set_surface_override_material(i, mats[o.mesh.surface_get_material(i).resource_name.get_slice(".", 0)])
	return n
func _many(src: Node, what: String, count: int) -> MultiMesh:      # all fingers are one draw a material
	var o: MeshInstance3D = src.find_child(what, true, false); var me: ArrayMesh = o.mesh.duplicate(); for i in me.get_surface_count(): me.surface_set_material(i, mats[me.surface_get_material(i).resource_name.get_slice(".", 0)])
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.mesh = me; m.instance_count = count; var n := MultiMeshInstance3D.new(); n.multimesh = m; n.layers = 2; n.custom_aabb = Kit.EVERYWHERE; add_child(n); return m
func setup(p) -> void:
	place = p; shots.place = p; add_child(shots); var src := MODEL.instantiate()
	eye_m = Kit.lamp(Color(1.0, 0.75, 0.3), 3.0); vein = Kit.lamp(Color(1.0, 0.36, 0.08), 1.6)
	mats = {"bone": p.metal(Color("D9CFBB"), {"local": true, "panel": 0.0, "rusty": 0.04, "worn": 0.42, "chip": 0.45, "metal": 0.0, "bare": Color("4A3A2E"), "rust": Color("6A5238"), "rough": 0.30, "relief": 0.7}),
		"plate": p.metal(Color("5A0A12"), {"local": true, "panel": 0.0, "rusty": 0.05, "worn": 0.60, "rough": 0.26, "metal": 0.25, "bare": Color("C48A4A"), "relief": 0.5, "chip": 0.30}), "dark": p.metal(Color("15171E"), {"local": true, "panel": 0.0, "rusty": 0.05, "worn": 0.5, "metal": 0.2, "bare": Color("6B757C"), "rough": 0.30, "relief": 0.4}),
		"brass": p.metal(Color("B87E30"), {"local": true, "panel": 0.0, "rusty": 0.0, "worn": 0.8, "metal": 0.85, "bare": Color("FFE0A0"), "rough": 0.26, "relief": 0.4}), "vein": vein, "eye": eye_m}
	add_child(chest); _take(src, "chest", chest); add_child(head); _take(src, "head", head); head.add_child(chin); chin.position = Vector3(0, -0.95, 0.1); _take(src, "jaw", chin)
	for i in 2: var a := Node3D.new(); var b := Node3D.new(); add_child(a); add_child(b); _take(src, "upper", a); _take(src, "fore", b); arms.append([a, b]); var h := Node3D.new(); add_child(h); _take(src, "palm", h); palms.append(h); hands.append([0.0 if i == 0 else PI, 0.0, 0.1, 0.0]); shadows.append(p.blob(Vector2(7.4, 4.0), 0.85))
	shadows.append(p.blob(Vector2(6.4, 4.4), 0.9)); mm = [_many(src, "seg0", 8), _many(src, "seg1", 8), _many(src, "thumb", 2)]; src.free()
	for i in 3: var r := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = 1.0; c.bottom_radius = 1.0; c.height = 1.0; c.radial_segments = 24; c.rings = 60; c.cap_top = false; c.cap_bottom = false; r.mesh = c; var m := ShaderMaterial.new(); m.shader = preload("res://shaders/rope.gdshader"); r.material_override = m; r.layers = 2; add_child(r); ropes.append(r); var s := MeshInstance3D.new(); s.mesh = c; var m2: ShaderMaterial = m.duplicate(); s.material_override = m2; s.layers = 2; add_child(s); stumps.append(s)
	for q in [[signs_n, signs_im, true], [lines_n, lines_im, false]]:
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; if q[2]: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.disable_fog = true; m.render_priority = 3
		q[0].mesh = q[1]; q[0].material_override = m; q[0].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; q[0].custom_aabb = Kit.EVERYWHERE; add_child(q[0])
	lamp.omni_range = 9; lamp.light_color = Color(1, 0.6, 0.3); lamp.light_specular = 0.2; lamp.position = Vector3(0, -0.2, 3.4); head.add_child(lamp)
	for x in [-0.86, 0.86]: var g: MeshInstance3D = p.glow(Color(1.0, 0.6, 0.2), 0.5, 0, Vector2(2.0, 1.1), Vector3.ZERO); g.reparent(head); g.position = Vector3(x, 0.27, 1.75); glare.append(g)
func piece(_kind: String, _into: Node3D) -> void: pass
func hurt(i: int, d: Vector2, heavy: bool) -> void: kick += d * (0.5 if heavy else 0.25); shake = maxf(shake, 0.5 if heavy else 0.25); hum[i] = minf(0.30, hum[i] + (0.24 if heavy else 0.12)); if i < 2: hands[i][2] += 0.35

# ------------------------------------------------------------------ the pose of a hand: [curl, spread]
func _shape(b, i: int, time: float) -> Vector2:
	var l = b.limbs[i]; if l.cut: return Vector2(0.55, 0.0)
	var me: bool = b.cur == l; var u: float = clampf(b.t / b.n(b.st), 0, 1)
	if l.pose == "side": return Vector2(1.5, 0.0)
	if l.pose == "edge": return Vector2(-0.10 if b.st == "tell_clap" else 0.04, 0.10)
	if b.st in ["stagger"] or l.limp: return Vector2(0.35 + 0.06 * sin(time * 9.0 + i), 0.05)
	if me: match b.st:
		"tell_slam": return Vector2(-0.30 * u + (0.10 * sin(time * 40.0) if u > 0.6 else 0.0), 0.22 * u)
		"slam", "stuck": return Vector2(0.03, 0.16)
	if b.st in ["tell_spit", "tell_needle"]: return Vector2(0.6 + 0.5 * sin(time * 12.0 + i * 2.0), 0.1)      # he pulls the strings
	return Vector2(0.28, 0.05)
var drag := [[0.0, 0.0], [0.0, 0.0]]
func _hand(b, i: int, at: Vector2, time: float, dt: float) -> Transform3D:
	var l = b.limbs[i]; var h: Array = hands[i]; var turn := 0.0 if i == 0 else PI; if l.pose == "side": turn = 0.0 if b.side > 0 else PI
	var tilt := PI / 2 if l.pose == "edge" else 0.0; var s := _shape(b, i, time); var e := 1 - exp(-16 * dt); h[0] = lerpf(h[0], turn, 1 - exp(-11 * dt)); h[1] = lerpf(h[1], tilt, e); h[2] = lerpf(h[2], s.x, e); h[3] = lerpf(h[3], s.y, e)
	var sway := 0.0; if not l.cut and not l.limp and (b.on or b.guest): sway = clampf(-l.v.x * 0.012, -0.25, 0.25) + 0.05 * sin(time * 1.9 + i * 2.0); if b.st == "tell_slam" and b.cur == l: sway += 0.22 * clampf(b.t / b.n("tell_slam") * 1.4, 0, 1) * (1.0 if i == 0 else -1.0)
	# somebody hangs from his wrist: the hand is dragged down by it, turns after him, the fingers spring open, and his own rope sings
	var got: bool = b.pl and b.pl.a and b.pl.a == l.ring; if got and drag[i][0] < 0.02: drag[i][1] = 9.0; hum[i] = 1.0
	if dt > 0: drag[i][1] += ((1.0 if got else 0.0) - drag[i][0]) * 260.0 * minf(dt, 0.03) - drag[i][1] * 14.0 * minf(dt, 0.03); drag[i][0] += drag[i][1] * minf(dt, 0.03)
	var dg: float = drag[i][0]; at.y -= 0.32 * dg; sway += 0.20 * dg * (clampf((b.pl.p.x - l.p.x) * 0.4, -1, 1) if got else 0.0); h[2] -= 0.10 * dg
	var bas := Basis(Vector3.UP, h[0]) * Basis(Vector3(0, 0, 1), h[1] + (sway if h[0] < 1.6 else -sway)); var off := bas * Vector3(0.9 if l.pose == "side" else 0.0, 0, 0); return Transform3D(bas, Vector3(at.x, at.y, 0.0) + off + Vector3(kick.x, kick.y, 0) * (1.0 if b.cur == l else 0.0))
func _fingers(i: int, t: Transform3D, time: float) -> void:
	var h: Array = hands[i]; var zs := [-1.14, -0.38, 0.38, 1.14]
	for k in 4:
		var w := 0.05 * sin(time * 2.3 + k * 0.9 + i * 2.0) * clampf(1.4 - h[2], 0, 1); var a: float = -h[2] * (1.0 + 0.10 * k) + w; var q := t * Transform3D(Basis(Vector3.UP, -zs[k] * h[3]) * Basis(Vector3(0, 0, 1), a), Vector3(0.60, 0.02, zs[k])); mm[0].set_instance_transform(i * 4 + k, q); mm[1].set_instance_transform(i * 4 + k, q * Transform3D(Basis(Vector3(0, 0, 1), a * 0.9 - 0.10), Vector3(1.38, 0, 0)))
	var s := -1.0 if i == 0 else 1.0; mm[2].set_instance_transform(i, t * Transform3D(Basis(Vector3.UP, -s * (0.55 - 0.3 * clampf(h[2], 0, 1))) * Basis(Vector3(0, 0, 1), -0.15 - 0.5 * clampf(h[2], 0, 1.4)), Vector3(-0.85, -0.12, s * 1.28)))
## two bones from the shoulder to the wrist, the elbow outwards. He is a puppet: when it is too far, the joints open
func _arm(i: int, a: Vector3, b: Vector3, side: float) -> void:
	var d := b - a; var l := maxf(d.length(), 0.5); var k := maxf(1.0, l / (ARM * 1.97)); var n := d / l; var r := ARM * k; var h := sqrt(maxf(0.0, r * r - l * l / 4)); var pole := Vector3(side * 1.0, 0.35, 0.25); pole = (pole - n * pole.dot(n)).normalized(); var e := a + d / 2 + pole * h
	for q in [[arms[i][0], a, e], [arms[i][1], e, b]]: var x: Vector3 = (q[2] - q[1]).normalized(); var z := x.cross(Vector3.UP); z = z.normalized() if z.length() > 0.01 else Vector3(0, 0, 1); q[0].transform = Transform3D(Basis(x * k, z.cross(x), z), q[1])
func _rope(n: MeshInstance3D, a: Vector3, b: Vector3, r: float) -> void:      # a = the lower end
	var d := b - a; var l := maxf(0.05, d.length()); var y := -d / l; var x := y.cross(Vector3(0, 0, 1)).normalized(); n.transform = Transform3D(Basis(x * r, y * l, x.cross(y) * r), (a + b) / 2); n.material_override.set_shader_parameter("len", l)
func _bar(im: ImmediateMesh, a: Vector3, b: Vector3, w: float, c: Color, c2 := Color(-1, 0, 0)) -> void:
	var d := b - a; var s := Vector3(-d.y, d.x, 0).normalized() * w; if c2.r < 0: c2 = c
	for q in [[a + s, c], [a - s, c], [b - s, c2], [a + s, c], [b - s, c2], [b + s, c2]]: im.surface_set_color(q[1]); im.surface_add_vertex(q[0])
## what is about to happen, in red: on the floor where the hand will fall, along the floor where it will sweep, from the ceiling where a needle will drop, in the air where the hands will meet
func _mark(x: float, w: float, fy: float, u: float, lock: bool, time: float, arrows := true) -> void:
	var red := Color(1.0, 0.16, 0.10); var blink := 1.0 if lock else 0.55 + 0.2 * sin(time * 18.0); var c := red * blink; var z := 1.0; _bar(signs_im, Vector3(x - w, fy + 0.07, z), Vector3(x + w, fy + 0.07, z), 0.09, c)
	for s in [-1.0, 1.0]: _bar(signs_im, Vector3(x + s * w, fy + 0.05, z), Vector3(x + s * w, fy + 1.5 + 1.2 * float(lock), z), 0.07, c, c * 0.0)      # brackets: this wide, no more
	if arrows: for k in 3: var y := fy + 1.2 + fmod(k * 1.5 + 4.5 - fmod(time * (3.0 + 6.0 * u), 4.5), 4.5); var f := 0.5 * blink * (1.0 - (y - fy - 1.2) / 4.5); for s in [-1.0, 1.0]: _bar(signs_im, Vector3(x + s * 0.8, y + 0.45, z), Vector3(x, y, z), 0.08, red * f)      # arrows that fall
func _signs(b, time: float) -> void:
	signs_im.clear_surfaces(); lines_im.clear_surfaces(); var red := Color(1.0, 0.16, 0.10); var fy: float = b.fy; var top: float = b.room.end.y; var u: float = clampf(b.t / maxf(0.01, b.winds() if b.has_method("winds") else 1.0), 0, 1); var l = b.cur; var any := false
	if (b.on or b.guest) and b.hp > 0: match b.st:
		"tell_slam", "tell_chomp", "slam", "chomp":
			any = true; signs_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); _mark(l.tx if b.st.begins_with("tell") else l.p.x, l.half.x, fy, u, b.lock or b.st in ["slam", "chomp"], time)
		"tell_sweep":
			any = true; signs_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); var r: Rect2 = b.room; var n := int(r.size.x / 2.4)
			for i in n: var d := fmod(i * 2.4 + time * (4.0 + 16.0 * u), n * 2.4); var x := (r.position.x + d) if b.side > 0 else (r.end.x - d); var c := red * (0.30 + 0.6 * u) * smoothstep(0, 3, d); for s in [-1.0, 1.0]: _bar(signs_im, Vector3(x - b.side * 0.45, fy + 0.85 + s * 0.55, 0.9), Vector3(x, fy + 0.85, 0.9), 0.09, c)
		"tell_clap":
			any = true; signs_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); var y: float = b.hold; var c := red * (1.0 if b.lock or u > 0.7 else 0.6 + 0.2 * sin(time * 18.0))
			for s in [-1.0, 1.0]: var x: float = b.tx_of() + s * (6.2 - 4.2 * u); for k in [-1.0, 1.0]: _bar(signs_im, Vector3(x + s * 0.9, y + k * 1.7, 1.2), Vector3(x, y, 1.2), 0.12, c)
			_bar(signs_im, Vector3(b.tx_of(), y - 2.0, 1.2), Vector3(b.tx_of(), y + 2.0, 1.2), 0.06, c * 0.8)
		"tell_needle", "needle":
			any = true; signs_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); for q in b.needles: var hit: bool = b.st == "needle"; var w: float = (0.40 * maxf(0.0, 1.0 - b.t * 5.0) + 0.05) if hit else 0.06 + 0.07 * u; _bar(signs_im, Vector3(q.x, fy, 0.8), Vector3(q.x, top, 0.8), w, (Color(1.0, 0.8, 0.6) if hit else red) * (0.55 + 0.45 * u)); for s in [-1.0, 1.0]: _bar(signs_im, Vector3(q.x + s * 0.55, fy + 0.06, 0.9), Vector3(q.x + s * 0.15, fy + 0.06, 0.9), 0.07, red * (0.4 + 0.6 * u))
		"tell_swing":
			any = true; signs_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); var r: float = b._long(l); for i in 13: var a: float = b.N.swing_a * (1.0 - fmod(i / 6.5 + time * (0.5 + 1.2 * u), 2.0)) * b.side; var at := Vector2(b.cx + sin(a) * r, top - cos(a) * r); var tan_: Vector2 = Vector2(cos(a), sin(a)) * -b.side; var c := red * (0.3 + 0.6 * u); for s in [-1.0, 1.0]: _bar(signs_im, Vector3(at.x - tan_.x * 0.6 - tan_.y * s * 0.7, at.y - tan_.y * 0.6 + tan_.x * s * 0.7, 1.0), Vector3(at.x, at.y, 1.0), 0.10, c)
	if any: signs_im.surface_end()
	any = false
	for q in b.strings:      # his strings stay: a ring at the end of each. The last second they tremble
		if not q.on: continue
		if not any: any = true; lines_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
		var tr: float = 0.10 * sin(time * 50.0) if q.f.x < 1.2 else 0.0; _bar(lines_im, Vector3(q.p.x + tr, q.p.y + 0.3, -0.1), Vector3(q.p.x, top + 6, -0.3), 0.045, Color("8A7450"), Color("3A3024"))
	if any: lines_im.surface_end()

func tick(dt: float, time: float, b, _at: float, waves: Array, bolts: Array, f: float) -> void:
	shots.tick(time, waves, bolts, f); position = Vector3.ZERO; kick = kick.lerp(Vector2.ZERO, 1 - exp(-13 * dt)); shake = maxf(0, shake - dt * 2.0); var fy: float = b.fy; var top: float = b.room.end.y; var u: float = clampf(b.t / maxf(0.01, b.n(b.st)), 0, 1); var dead: bool = b.st == "die" and b.hp <= 0
	# he is pulled up by his strings: a jerk, then he hangs there and sways
	var want := 0.0 if b.st in ["sleep", "leave"] or b.st == "roar" and b.t < b.n("roar") * 0.24 else 1.0; if dead: want = 1.0 - smoothstep(0.5, 3.0, b.t) * 0.55
	if dt > 0: up_v += (150.0 * (want - up) - 13.0 * up_v) * minf(dt, 0.03) * (1.0 if not dead else 0.3); up += up_v * minf(dt, 0.03)
	if b.st == "sleep": up = 0.0; up_v = 0.0; power = 0.0
	power = move_toward(power, 0.0 if dead and b.t > 1.4 or b.st in ["sleep"] or b.st == "roar" and b.t < b.n("roar") * 0.5 else 1.0, dt * 4.0); if dead and b.t < 1.4: power = 0.2 if fmod(b.t, 0.21) < 0.09 else 0.9
	var mid := 0.0; for l in b.limbs: if l.out and not l.cut: mid += (l.p.x - b.cx) * 0.5
	lean = lerpf(lean, clampf(mid * 0.30, -4.5, 4.5), 1 - exp(-3.0 * dt)); var br := sin(time * 1.6); var sx := sin(time * 61.0) * 0.12 * shake; var arms_off := float(b.limbs[0].cut) - float(b.limbs[1].cut)
	chest.position = Vector3(b.cx + lean + sx, fy + 9.0 - 24.0 * (1.0 - up) + 0.18 * br, BACK); chest.rotation = Vector3(0.05 + 0.02 * br, clampf(lean * 0.05, -0.2, 0.2), -lean * 0.02 + arms_off * 0.10 + 0.02 * sin(time * 0.9)); if b.phase >= 2: chest.rotation.x = 0.35; chest.position.y -= 1.5
	_head(b, dt, time, u, fy, dead)
	# the hands, the arms that hold them, the fingers
	for i in 2:
		var l = b.limbs[i]; var at: Vector2 = l.pp.lerp(l.p, f); if b.st == "stagger" and not l.cut: at.y += 0.05 * absf(sin(time * 11.0 + i))
		var t: Transform3D = _hand(b, i, at, time, dt); palms[i].transform = t; palms[i].visible = b.st != "sleep" or l.cut; _fingers(i, t, time)
		var sd := -1.0 if i == 0 else 1.0; var sh := chest.transform * Vector3(sd * 5.6, -1.6, 0.2); var wrist: Vector3 = t * Vector3(-3.0, 0.0, 0.0)
		if l.cut:      # the arm without its rope: it hangs from the shoulder and swings on
			if dt > 0: swing_v[i] += (-9.0 * swing[i] - 0.7 * swing_v[i] + (chest.position.x - b.cx) * 0.15) * minf(dt, 0.03); swing[i] += swing_v[i] * minf(dt, 0.03)
			wrist = sh + Vector3(sin(swing[i]) * 17.0 + sd * 1.5, -cos(swing[i]) * 17.0, 1.5)
		else: swing[i] = 0.9 * sd; swing_v[i] = 0.0
		_arm(i, sh, wrist, sd); shadows[i].visible = palms[i].visible and at.y > fy - 1; var hi := clampf((at.y - fy) / 12.0, 0, 1); shadows[i].position = Vector3(at.x, fy + 0.035, 0.0); shadows[i].scale = Vector3.ONE * (1.0 - 0.35 * hi); shadows[i].material_override.set_shader_parameter("power", 0.95 - 0.6 * hi)
	# the ropes: what is left of each can be seen where he cuts it
	for i in 3:
		var l = b.limbs[i]; var at: Vector2 = l.pp.lerp(l.p, f); var r: MeshInstance3D = ropes[i]; var m: ShaderMaterial = r.material_override; var z := 0.0; var eye := Vector3(at.x, at.y + l.half.y + 0.25, 0)
		if i == 2 and not (l.out and deep_k > 0.98): eye = head.transform * Vector3(0, 3.3, 0)
		elif i < 2: eye = palms[i].transform * Vector3(-0.1, 1.0, 0) if l.pose != "edge" else palms[i].transform * Vector3(2.6, 0.0, 0)
		z = eye.z; tops[i] = lerpf(tops[i], (b.cx if i == 2 else eye.x), 1 - exp(-3.5 * dt)); r.visible = not l.cut and (b.st != "sleep" or i == 2) or l.cut and i < 2; stumps[i].visible = l.cut
		if l.cut:
			if i < 2: _rope(r, Vector3(l.end.p.x + 0.4 * sin(time * 0.8 + i), l.end.p.y + 0.3, -0.1), Vector3(l.end.p.x, top + 6, -0.3), 0.17); m.set_shader_parameter("cut", 1.0); m.set_shader_parameter("glow", 0.0); m.set_shader_parameter("left", 1.0)
			_rope(stumps[i], eye + Vector3(0.9, 0.35 if i < 2 else 0.6, 0.6), eye - Vector3(0.0, 0.1, 0), 0.16); stumps[i].material_override.set_shader_parameter("cut", 1.0); continue
		_rope(r, eye, Vector3(tops[i], top + 6, z - 0.3), 0.19 if i < 2 else 0.24); hum[i] *= exp(-5.0 * dt); m.set_shader_parameter("hum", hum[i]); m.set_shader_parameter("cut", 0.0); m.set_shader_parameter("left", l.hp / l.HP); m.set_shader_parameter("glow", ((0.55 + 0.35 * sin(time * 9.0)) if b.open() and l.limp or b.open() and b.cur == l else 0.05) * float(b.on) + 1.6 * clampf(l.hurt_t / 0.18, 0, 1))
	_signs(b, time)
## ON THE WAY: h = where the journey says that he is (view/road.gd). Far off he walks behind the houses; at the train his hand comes over the wagons out of the dark, shows its fingers, and takes the last one
var walk := 0.0; var grab := Vector3.ZERO; var hot_u := 0.0
func hunt(dt: float, time: float, h, far_: float, u: float, me: Vector2, j) -> void:
	position = Vector3.ZERO; shots.tick(time, [], [], 0.0); signs_im.clear_surfaces(); lines_im.clear_surfaces(); power = move_toward(power, 1.0, dt * 2.0); shake = maxf(0, shake - dt * 2.0); walk += dt; for q in shadows: q.visible = false
	for s in stumps: s.visible = false
	var away: bool = far_ < -20; var step := walk * 1.7; var sway := sin(step); var up_ := absf(cos(step)) * 1.1
	if away: chest.position = Vector3(h.x, h.y + 5.0 + up_, -43.0); chest.rotation = Vector3(0.05, 0.45, 0.05 * sway)
	else:
		var want := Vector3(me.x - 14.5 + 2.0 * u, h.y + 5.0 + up_ * 0.6 - 1.2 * u, -25.0); if grab == Vector3.ZERO: chest.position = want + Vector3(-30, -6, 0); grab = Vector3(h.x - 26, h.y + 16, -8)
		chest.position = chest.position.lerp(want, 1 - exp(-2.2 * dt)); chest.rotation = Vector3(0.16 + 0.10 * u, 0.55, 0.04 * sway)
	head.scale = Vector3.ONE * BIG; head.position = chest.position + Vector3(0.6 + 0.3 * sway, 5.9 + 0.2 * up_, 1.6); deep_k = 0.0; var bite := u > 0.62; var look := 0.75 if away else clampf(0.5 + 0.2 * sin(walk * 0.7), 0, 1); nod = nod.lerp(Vector3(0.10 + 0.16 * u, look, 0.10 * sway), 1 - exp(-5 * dt)); gape = lerpf(gape, 0.12 + 0.7 * u, 1 - exp(-9 * dt)); head.rotation = nod; chin.rotation.x = gape * 0.62; chin.position.y = -0.95 - 0.30 * gape
	var hot := Color(1.0, 0.62, 0.20).lerp(Color(1.0, 0.07, 0.03), u); eye_m.emission = hot; eye_m.emission_energy_multiplier = 3.4 * power; vein.emission = Color(1.0, 0.42, 0.10); vein.emission_energy_multiplier = 1.4 * power; lamp.light_color = hot; lamp.light_energy = 0.8 * power; for g in glare: g.material_override.set_shader_parameter("color", hot); g.material_override.set_shader_parameter("power", 0.55 * power)
	for i in 2:
		var sd := -1.0 if i == 0 else 1.0; var sh := chest.transform * Vector3(sd * 5.6, -1.6, 0.2); var a: Array = hands[i]; var t: Transform3D
		if away or i == 0:      # the hand that swings along
			var w_ := sin(step + PI * i); var p := sh + Vector3(3.0 + 5.0 * w_, -9.0 + 3.0 * absf(w_), 4.0); a[2] = 0.5; a[3] = 0.05; t = Transform3D(Basis(Vector3.UP, -0.4) * Basis(Vector3(0, 0, 1), -0.5), p)
		else:      # the hand that hunts: it hangs over the last wagon, opens, and falls on it
			var high := 6.4 + 0.5 * sin(walk * 2.1) + 1.8 * smoothstep(0.0, 0.5, u); var to := Vector3(h.x - 1.2, h.y + 3.0 + lerpf(high, 1.05, smoothstep(0.62, 0.86, u)), lerpf(-3.4, 0.2, smoothstep(0.1, 0.6, u))); var fast := bite; if j.slam.size():      # it leaves the last wagon alone and comes for him
				var su: float = clampf(j.slam.t / j.SLAM.need, 0, 1) if j.slam.st == "tell" else 1.0; to = Vector3(j.slam.x, j.TOP + (1.05 if j.slam.st == "down" else lerpf(6.0, 9.5, su)), 0.1); fast = true
			grab = grab.lerp(to, 1 - exp(-(30.0 if fast else 6.0) * dt)); var curl := 0.3 + 0.12 * sin(walk * 3.0); if u > 0: curl = lerpf(curl, -0.32, smoothstep(0.05, 0.45, u)); if bite: curl = lerpf(-0.32, 1.1, smoothstep(0.80, 1.0, u))
			if j.slam.size(): curl = -0.25 if j.slam.st == "tell" else 0.03
			a[2] = lerpf(a[2], curl, 1 - exp(-16 * dt)); a[3] = lerpf(a[3], 0.20 * clampf(u * 2.0, 0, 1), 1 - exp(-10 * dt)); t = Transform3D(Basis(Vector3.UP, 0.12) * Basis(Vector3(0, 0, 1), 0.10 * sway + (0.24 * smoothstep(0.0, 0.5, u) if not bite else 0.0)), grab)
		palms[i].transform = t; palms[i].visible = true; _fingers(i, t, time); _arm(i, sh, t * Vector3(-3.0, 0, 0), sd); hands[i][0] = 0.0; hands[i][1] = 0.0
		var eye := t * Vector3(-0.1, 1.0, 0); _rope(ropes[i], eye, eye + Vector3(-2.0 * sway * 0.3, 46.0, 0), 0.19); ropes[i].visible = true
	var c := head.transform * Vector3(0, 3.3, 0); _rope(ropes[2], c, c + Vector3(-1.0 * sway, 50.0, 0), 0.24); ropes[2].visible = true
	for r in ropes: r.material_override.set_shader_parameter("left", 1.0); r.material_override.set_shader_parameter("glow", 0.05); r.material_override.set_shader_parameter("cut", 0.0)
	for n in [chest, head]: n.visible = true
	if away: return
	var car := []; if u > 0: for c_ in j.CARS: if c_[2] > j.t: car = c_; break
	if car.is_empty() and j.slam.is_empty(): return
	signs_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); if car.size(): _mark((car[0] + car[1]) / 2, (car[1] - car[0]) / 2 - 0.2, j.TOP, u, u > 0.6, time, false)      # this wagon is his
	if j.slam.size(): _mark(j.slam.x, j.SLAM.half, j.TOP, clampf(j.slam.t / j.SLAM.need, 0, 1), j.slam.lock, time)
	signs_im.surface_end()
func _head(b, dt: float, time: float, u: float, fy: float, dead: bool) -> void:
	var l = b.limbs[2]; var out: bool = l.out and b.st != "sleep"; deep_k = move_toward(deep_k, 1.0 if out else 0.0, dt / 1.2) if out else 0.0; var k := smoothstep(0, 1, deep_k); var back := Vector3(chest.position.x + 0.3 * sin(time * 1.1), chest.position.y + 5.9 + 0.12 * sin(time * 1.6 + 0.6), BACK + 1.0); var front := Vector3(l.p.x, l.p.y, 0.0) + Vector3(kick.x, kick.y, 0) * 0.8
	head.position = back.lerp(front, k); head.scale = Vector3.ONE * lerpf(BIG, 1.0, k)
	var R := Vector3(0.04, clampf((b.pl.p.x - head.position.x) * 0.045, -0.7, 0.7), 0.03 * sin(time * 0.9)); var G := 0.06 + 0.03 * sin(time * 2.0); var tell: bool = b.st.begins_with("tell")
	match b.st:
		"roar": var q := clampf((u - 0.5) / 0.4, 0, 1); G = 0.62 * sin(q * PI); R.x = 0.55 * (1.0 - smoothstep(0.36, 0.52, u)) - 0.25 * sin(q * PI)
		"phase": G = 0.55 + 0.08 * sin(time * 40.0); R.z = 0.16 * sin(time * 30.0) * (1 - u); shake = maxf(shake, 0.6 * (1 - u))
		"head": G = 0.5; R.z = 0.25 * sin(time * 13.0) * (1 - u)
		"tell_slam", "tell_clap": G = 0.22 * u; R.x = 0.14 * u
		"slam", "clap": G = 0.50
		"tell_sweep": R.z = -0.16 * b.side * u; G = 0.2
		"tell_spit": G = 0.62 * smoothstep(0.2, 0.9, u); R.x = -0.18 * u
		"spit": G = 0.7; R.x = 0.16
		"tell_needle": R.x = -0.30 * u; G = 0.12
		"tell_swing": R.y = 0.6 * -b.side; G = 0.15 + 0.10 * sin(time * 30.0) * u
		"swing": R.y = clampf(b.av * 0.9, -0.9, 0.9); R.z = -b.a * 0.7; G = 0.45
		"tell_chomp": G = 0.75 * u; R.x = 0.20 * u
		"chomp": G = 0.75; R.x = 0.2
		"stuck", "stagger", "clapped":
			if out: G = 0.28 + 0.06 * sin(time * 8.0); R = Vector3(0.10, R.y * 0.4, -0.10 + 0.05 * sin(time * 3.0))
			elif b.st == "stagger": R.x = 0.45; G = 0.4
	if dead: G = 0.5; R = Vector3(0.12, 0.35, -0.42 * smoothstep(0.1, 0.6, b.t))
	R.z -= kick.x * 0.25; var e := 1 - exp(-(26.0 if b.st in ["slam", "chomp", "clap", "spit"] else 10.0) * dt); nod = nod.lerp(R, e); gape = lerpf(gape, G, 1 - exp(-18 * dt)); head.rotation = nod; chin.rotation.x = gape * 0.62; chin.position.y = -0.95 - 0.30 * gape
	var hot := Color(1.0, 0.62, 0.20).lerp(Color(1.0, 0.07, 0.03), u if tell else 1.0 if b.st in ["slam", "sweep", "clap", "swing", "chomp"] else 0.0); var dazed: bool = b.open() and (out or b.st == "stagger"); var pw := power * (0.25 if dazed else 1.0); eye_m.emission = hot; eye_m.emission_energy_multiplier = 3.0 * pw; vein.emission = Color(1.0, 0.42, 0.10).lerp(Kit.DANGER, b.anger()); vein.emission_energy_multiplier = (1.0 + 1.6 * gape + 0.4 * sin(time * 5.0)) * pw; lamp.light_color = hot; lamp.light_energy = (0.5 + 1.6 * gape) * pw
	for g in glare: g.material_override.set_shader_parameter("color", hot); g.material_override.set_shader_parameter("power", (0.30 + 0.35 * float(tell)) * pw)
	shadows[2].visible = k > 0.5; shadows[2].position = Vector3(head.position.x, fy + 0.04, 0.0); shadows[2].scale = Vector3.ONE * (1.0 - 0.3 * clampf((head.position.y - fy) / 14.0, 0, 1)); cracks = lerpf(cracks, 0.45 + 0.35 * b.phase, 1 - exp(-2.0 * dt)); mats.bone.set_shader_parameter("chip", cracks); var blow := Color(1.0, 0.82, 0.6) * (0.12 * clampf(b.hurt_t / 0.18, 0, 1)); mats.bone.set_shader_parameter("hot", blow)
