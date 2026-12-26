extends Node3D
# THE STAMPEDE, from outside: half bull, half engine. Whatever it is about to do can be read from its body before it happens.
const Kit := preload("res://view/kit.gd")
var root := Node3D.new(); var body := Node3D.new(); var wheels := []; var jaw: Node3D; var eye_m: StandardMaterial3D; var core_m: StandardMaterial3D; var grill_m: StandardMaterial3D; var hull: ShaderMaterial; var core: MeshInstance3D; var lamp := OmniLight3D.new(); var warn: MeshInstance3D; var warn_m: StandardMaterial3D
var turn := PI; var roll := 0.0; var pitch := 0.0; var lift := 0.0; var kick := Vector2.ZERO; var gone := 0.0; var place; var wave_n := []; var bolt_n := []; var shake := 0.0; var lamps: StandardMaterial3D
func setup(p) -> void:
	place = p; add_child(root); root.add_child(body); var k := Kit.new(); hull = p.metal(Color(0.21, 0.20, 0.21), Color(0.40, 0.15, 0.06), 0.0, 1.3); var dark := Kit.flat(Color(0.07, 0.08, 0.09), 0.4, 0.7); var bone := Kit.flat(Color(0.80, 0.72, 0.58), 0.45); var brass := Kit.flat(Color(0.75, 0.46, 0.18), 0.32, 0.8); grill_m = Kit.lamp(Color(1.0, 0.42, 0.10), 2.0); lamps = Kit.lamp(Color(1.0, 0.55, 0.2), 1.4)
	# +x is forward. the trunk: a boiler on a frame
	k.add(k.box(4.3, 0.5, 2.3), Vector3(-0.2, 1.0, 0), dark); k.add(k.rod(1.22, 3.5, 18), Vector3(-0.5, 2.15, 0), hull, Vector3(0, 0, PI / 2)); for x in [-1.9, -0.9, 0.1, 1.0]: k.add(k.ring(1.16, 1.32, 24), Vector3(x, 2.15, 0), dark, Vector3(0, 0, PI / 2))
	k.add(k.box(1.5, 1.9, 2.2), Vector3(-1.9, 2.1, 0), hull); k.add(k.box(1.7, 0.25, 2.4), Vector3(-1.9, 3.1, 0), dark)
	# shoulders and the head, low like a bull's
	k.add(k.box(1.5, 2.1, 2.5), Vector3(1.25, 2.2, 0), hull, Vector3(0, 0, -0.12)); k.add(k.box(1.3, 1.5, 1.9), Vector3(2.15, 1.75, 0), hull, Vector3(0, 0, -0.28)); k.add(k.box(0.35, 1.25, 1.5), Vector3(2.75, 1.45, 0), dark, Vector3(0, 0, -0.28))
	for i in 5: k.add(k.box(0.12, 0.9, 0.12), Vector3(2.92, 1.42, -0.52 + i * 0.26), grill_m, Vector3(0, 0, -0.28))
	k.add(k.box(1.5, 0.22, 2.6), Vector3(2.5, 0.62, 0), brass, Vector3(0, 0, 0.3)); for z in [-0.9, -0.3, 0.3, 0.9]: k.add(k.rod(0.12, 0.9, 8, 0.02), Vector3(3.15, 0.75, z), bone, Vector3(0, 0, -1.25))      # the plough
	for s in [-1.0, 1.0]:      # horns: out of the brow, forward and up, thick to thin along a curve
		var A := Vector3(2.15, 2.5, 0.7 * s); var B := Vector3(2.75, 2.45, 1.75 * s); var C := Vector3(4.3, 2.75, 1.35 * s); var D := Vector3(4.55, 4.35, 0.75 * s); var last := A
		for i in range(1, 13): var u := i / 12.0; var q := A.bezier_interpolate(B, C, D, u); k.bar(last, q + (q - last) * 0.12, lerpf(0.34, 0.035, pow(u, 0.85)), bone, 12); last = q
		k.add(k.ring(0.24, 0.42, 18), Vector3(2.3, 2.5, 0.92 * s), brass, Vector3(0.9 * s, 0, -0.3))
	for z in [-0.55, 0.55]: k.add(k.rod(0.22, 1.1, 10, 0.27), Vector3(0.45, 3.65, z), dark); k.add(k.ring(0.2, 0.34, 14), Vector3(0.45, 4.2, z), brass)
	for z in [-1.16, 1.16]: k.bar(Vector3(-2.4, 1.6, z), Vector3(1.4, 1.6, z), 0.11, brass, 8); k.bar(Vector3(-2.4, 2.75, z), Vector3(0.6, 2.75, z), 0.08, dark, 6); for i in 5: k.add(k.box(0.2, 0.12, 0.05), Vector3(-1.6 + i * 0.6, 2.35, z * 1.06), lamps)
	k.done(body)
	eye_m = Kit.lamp(Color(1.0, 0.75, 0.3), 3.0); for z in [-0.72, 0.72]: var e := MeshInstance3D.new(); e.mesh = k.box(0.62, 0.2, 0.3); e.material_override = eye_m; e.position = Vector3(2.42, 2.0, z * 1.32); e.rotation = Vector3(0, 0, -0.62); body.add_child(e)
	core_m = Kit.lamp(Color(0.35, 0.9, 1.0), 2.4); core = MeshInstance3D.new(); var s := SphereMesh.new(); s.radius = 0.52; s.height = 1.0; core.mesh = s; core.material_override = core_m; core.position = Vector3(-1.3, 3.55, 0); body.add_child(core); var cage := Kit.new(); for i in 4: cage.add(cage.ring(0.58, 0.68, 20), Vector3(-1.3, 3.5, 0), dark, Vector3(PI / 2, i * PI / 4, 0)); cage.done(body)
	for q in [[-1.65, 0.98], [1.35, 0.8]]: for z in [-1.25, 1.25]:
		var w := Node3D.new(); root.add_child(w); w.position = Vector3(q[0], q[1], z); var m := Kit.new(); m.add(m.rod(q[1], 0.5, 22), Vector3.ZERO, dark, Vector3(PI / 2, 0, 0)); m.add(m.ring(q[1] * 0.72, q[1] * 1.0, 24), Vector3(0, 0, signf(z) * 0.22), hull, Vector3(PI / 2, 0, 0)); m.add(m.rod(q[1] * 0.25, 0.7, 12), Vector3.ZERO, brass, Vector3(PI / 2, 0, 0))
		for i in 6: var a := i * TAU / 6; m.bar(Vector3(0, 0, signf(z) * 0.27), Vector3(cos(a) * q[1] * 0.8, sin(a) * q[1] * 0.8, signf(z) * 0.27), 0.07, brass, 5)
		for i in 14: var a := i * TAU / 14; m.add(m.box(0.2, 0.2, 0.56), Vector3(cos(a), sin(a), 0) * q[1], dark, Vector3(0, 0, a))
		m.done(w); wheels.append([w, q[1]])
	lamp.position = Vector3(3.6, 1.7, 2.2); lamp.omni_range = 7; lamp.light_color = Color(1, 0.6, 0.3); lamp.light_energy = 2.2; root.add_child(lamp)
	warn = MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = 0.95; t.outer_radius = 1.0; t.rings = 40; t.ring_segments = 4; warn.mesh = t; warn.rotation.x = PI / 2; warn_m = StandardMaterial3D.new(); warn_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; warn_m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; warn_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; warn.material_override = warn_m; warn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(warn); warn.visible = false
func tick(dt: float, time: float, b, at: float, waves: Array, bolts: Array, f: float) -> void:
	position = Vector3(at, b.y, 0); turn = lerpf(turn, 0.0 if b.face > 0 else PI, 1 - exp(-13 * dt)); root.rotation.y = turn - 0.22 * cos(turn)
	var tell: bool = b.st.begins_with("tell"); var u: float = clampf(b.t / 0.7, 0, 1); var P := 0.0; var Li := 0.0; var spinv: float = b.vx * b.face; shake = maxf(0, shake - dt * 3)
	match b.st:
		"tell_charge": P = 0.13 * u; spinv = 34 * u; shake = maxf(shake, 0.35 * u)
		"tell_turn": P = -0.1; shake = 0.5
		"charge": P = -0.05 + sin(time * 40) * 0.012
		"tell_stomp": P = 0.42 * smoothstep(0.0, 0.8, u); Li = 0.8 * u
		"tell_bolt": P = 0.10; shake = maxf(shake, 0.22)
		"tell_shake": shake = 1.0
		"roar": P = 0.24 * sin(clampf(b.t / 1.0, 0, 1) * PI); shake = 0.6
		"crash": P = -0.10 + 0.04 * sin(time * 7)
	pitch = lerpf(pitch, P, 1 - exp(-(30.0 if b.st == "rest" else 12.0) * dt)); lift = lerpf(lift, Li, 1 - exp(-(34.0 if b.st == "rest" else 9.0) * dt)); kick = kick.lerp(Vector2.ZERO, 1 - exp(-15 * dt))
	body.rotation.z = pitch; body.position = Vector3(kick.x * cos(turn) + sin(time * 71) * 0.07 * shake, lift + kick.y + sin(time * 93) * 0.05 * shake + 0.02 * sin(time * 9), 0); body.scale = Vector3(1 - absf(kick.x) * 0.12, 1 + absf(kick.x) * 0.08 + kick.y * 0.1, 1)
	for i in wheels.size(): wheels[i][0].rotation.z -= spinv / wheels[i][1] * dt; wheels[i][0].position.y = wheels[i][1] + (lift if i > 1 else 0.0)
	var red: float = u if tell else 1.0 if b.st == "charge" else 0.0; var hot := Color(1.0, 0.72, 0.28).lerp(Color(1.0, 0.10, 0.04), red); eye_m.emission = hot; eye_m.emission_energy_multiplier = 0.25 if b.st == "crash" else 2.6 + 4.0 * red; grill_m.emission_energy_multiplier = 1.3 + 3.2 * red + b.phase * 0.7 + 0.3 * sin(time * 12); lamps.emission = hot; lamp.light_color = hot; lamp.light_energy = 1.8 + 3.5 * red; lamps.emission_energy_multiplier = 1.0 + 2 * red
	var cc := Color(0.35, 0.9, 1.0); if b.st == "crash": cc = Color(1.0, 0.85, 0.35)
	if b.st == "tell_shake": cc = Color(1.0, 0.12, 0.05) if fmod(time, 0.12) < 0.06 else Color(1, 0.8, 0.6)
	core_m.emission = cc; core_m.emission_energy_multiplier = (4.5 if b.st in ["crash", "tell_shake"] else 2.2) + 6.0 * b.hurt_t / 0.18; core.scale = Vector3.ONE * (1.0 + 0.10 * sin(time * (16 if b.st == "crash" else 5)) + b.hurt_t * 1.2)
	hull.set_shader_parameter("tint", Color(0.21, 0.20, 0.21).lerp(Color(1.0, 0.9, 0.8), clampf(b.hurt_t / 0.18, 0, 1) * 0.55).lerp(Color(0.34, 0.13, 0.09), 0.35 * b.phase))
	warn.visible = b.st == "tell_shake" and b.hp > 0; if warn.visible: var r: float = b.N.shake_r + 1.6; warn.position = Vector3(0, b.H * 0.6, 0.8); warn.scale = Vector3.ONE * r * (1.25 - 0.25 * minf(1, b.t / b.n("tell_shake"))); warn_m.albedo_color = Color(1, 0.25, 0.1, 0.8)
	while wave_n.size() < waves.size(): var n: MeshInstance3D = place.glow(Color(1.0, 0.62, 0.25), 2.0, 0, Vector2(2.4, 2.9), Vector3.ZERO); wave_n.append(n)
	for i in wave_n.size(): var n: MeshInstance3D = wave_n[i]; n.visible = i < waves.size() and waves[i].go <= 0; if n.visible: n.position = Vector3(lerpf(waves[i].px, waves[i].x, f), waves[i].y + 0.35, 0.8); n.scale.y = 1 + 0.15 * sin(time * 40)
	while bolt_n.size() < bolts.size(): var n: MeshInstance3D = place.glow(Color(1, 0.4, 0.12), 3.0, 0, Vector2(1.9, 1.9), Vector3.ZERO); var c := MeshInstance3D.new(); var s := SphereMesh.new(); s.radius = 0.25; s.height = 0.5; c.mesh = s; c.material_override = Kit.lamp(Color(1, 0.5, 0.2), 4.0); n.add_child(c); bolt_n.append(n)
	for i in bolt_n.size():
		var n: MeshInstance3D = bolt_n[i]; n.visible = i < bolts.size(); if not n.visible: continue
		var q = bolts[i]; var p: Vector2 = q.pp.lerp(q.p, f); n.position = Vector3(p.x, p.y, 0.6); var c := Color(0.3, 0.9, 1.0) if q.mine else Color(1, 0.4, 0.12); n.material_override.set_shader_parameter("color", c); n.get_child(0).material_override.emission = c
	if b.hp <= 0 and b.st == "die": gone = minf(gone + dt, 9); body.rotation.z = -0.25 * minf(1, gone); body.position.y -= minf(0.5, gone); visible = gone < 2.4; body.position.x += sin(time * 60) * 0.1
	else: gone = 0; visible = true
