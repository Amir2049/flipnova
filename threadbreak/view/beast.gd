extends Node3D
# THE STAMPEDE, from outside: half bull, half engine. Whatever it is about to do can be read from its body before it happens.
const Kit := preload("res://view/kit.gd")
var root := Node3D.new(); var body := Node3D.new(); var wheels := []; var jaw: Node3D; var eye_m: StandardMaterial3D; var core_m: StandardMaterial3D; var grill_m: StandardMaterial3D; var hull: ShaderMaterial; var core: MeshInstance3D; var lamp := OmniLight3D.new(); var warn: MeshInstance3D; var warn_m: StandardMaterial3D
var turn := PI; var roll := 0.0; var pitch := 0.0; var lift := 0.0; var kick := Vector2.ZERO; var gone := 0.0; var place; var wave_n := []; var bolt_n := []; var shake := 0.0; var lamps: StandardMaterial3D
var plate: ShaderMaterial; var vein: StandardMaterial3D; var armour := []; var rods := []; var dark_n: MeshInstance3D; var ride := 0.0; var ride_v := 0.0; var was_vx := 0.0; var power := 1.0; var heat := 0.0; var tip: StandardMaterial3D; var beam: MeshInstance3D; var torn := 0
func setup(p) -> void:
	place = p; add_child(root); root.add_child(body); var k := Kit.new()
	hull = p.metal(Color("2B2A30"), {"local": true, "panel": 1.25, "rusty": 0.3, "worn": 0.75, "rough": 0.5, "bare": Color("8C8F92")}); plate = p.metal(Color("5A2118"), {"local": true, "panel": 0.9, "rusty": 0.35, "worn": 0.9, "rough": 0.46, "bare": Color("8A8178")})
	var dark: Material = p.metal(Color("171C21"), {"local": true, "panel": 0.0, "rusty": 0.25, "worn": 0.35, "metal": 0.0, "bare": Color("4A5258"), "rough": 0.6}); var bone := Kit.flat(Color("8C7B60"), 0.5); tip = Kit.flat(Color("3B2A20"), 0.4); tip.emission_enabled = true; tip.emission_energy_multiplier = 0.0; var brass: Material = p.metal(Color("9C6330"), {"local": true, "panel": 0.0, "rusty": 0.15, "worn": 0.9, "metal": 0.6, "bare": Color("F0C588"), "rough": 0.36})
	grill_m = Kit.lamp(Color(1.0, 0.42, 0.10), 2.0); lamps = Kit.lamp(Color(1.0, 0.55, 0.2), 1.0); vein = Kit.lamp(Color(1.0, 0.36, 0.08), 1.6)
	# +x is forward. the trunk: a boiler on a frame, ribs round it, and what burns inside shows between them when the armour is gone
	for z in [-0.85, 0.85]: k.add(k.box(4.7, 0.42, 0.34), Vector3(-0.15, 1.02, z), dark)
	for x in [-1.9, -0.2, 1.5]: k.add(k.box(0.3, 0.3, 1.9), Vector3(x, 1.0, 0), dark)
	k.add(k.rod(1.16, 3.5, 20), Vector3(-0.5, 2.15, 0), hull, Vector3(0, 0, PI / 2)); for x in [-1.0, -0.35, 0.3, 0.95]: k.add(k.ring(1.14, 1.30, 26), Vector3(x, 2.15, 0), dark, Vector3(0, 0, PI / 2))
	for z in [-1.0, 1.0]: for x in [-0.67, -0.02, 0.62]: k.add(k.box(0.34, 0.9, 0.12), Vector3(x, 2.35, z * 1.10), vein, Vector3(-0.16 * z, 0, 0))
	k.add(k.box(1.5, 1.9, 2.2), Vector3(-1.95, 2.1, 0), hull); k.add(k.box(1.75, 0.2, 2.45), Vector3(-1.95, 3.13, 0), dark); k.add(k.box(0.9, 0.7, 0.1), Vector3(-1.95, 2.35, 1.12), dark); for i in 3: k.add(k.box(0.75, 0.08, 0.08), Vector3(-1.95, 2.15 + i * 0.2, 1.18), brass)
	# shoulders and the head, low like a bull's
	k.add(k.box(1.4, 1.9, 2.35), Vector3(1.25, 2.15, 0), hull, Vector3(0, 0, -0.12)); k.add(k.box(1.3, 1.4, 1.8), Vector3(2.15, 1.72, 0), hull, Vector3(0, 0, -0.28)); k.add(k.box(0.35, 1.2, 1.5), Vector3(2.75, 1.45, 0), dark, Vector3(0, 0, -0.28))
	for i in 5: k.add(k.box(0.12, 0.86, 0.12), Vector3(2.92, 1.42, -0.52 + i * 0.26), grill_m, Vector3(0, 0, -0.28))
	k.add(k.ring(0.16, 0.24, 18), Vector3(3.10, 0.98, 0), brass, Vector3(PI / 2, 0, 0))
	k.add(k.box(1.5, 0.2, 2.6), Vector3(2.5, 0.60, 0), dark, Vector3(0, 0, 0.3)); for z in [-0.9, -0.3, 0.3, 0.9]: k.add(k.rod(0.12, 0.8, 8, 0.02), Vector3(3.12, 0.72, z), bone, Vector3(0, 0, -1.25))      # the plough
	for s in [-1.0, 1.0]:      # horns: out of the brow, forward and up, thick to thin along a curve, dark at the point
		var A := Vector3(2.15, 2.5, 0.7 * s); var B := Vector3(2.75, 2.45, 1.75 * s); var C := Vector3(4.3, 2.75, 1.35 * s); var D := Vector3(4.55, 4.35, 0.75 * s); var last := A
		for i in range(1, 15): var u := i / 14.0; var q := A.bezier_interpolate(B, C, D, u); k.bar(last, q + (q - last) * 0.12, lerpf(0.36, 0.04, pow(u, 0.9)), tip if u > 0.76 else bone, 12); last = q
		for q in [[0.12, 0.44], [0.30, 0.38]]: var c := A.bezier_interpolate(B, C, D, q[0]); var e := (A.bezier_interpolate(B, C, D, q[0] + 0.02) - c).normalized(); k.bar(c - e * 0.07, c + e * 0.07, q[1], brass, 14)
	for z in [-0.55, 0.55]: k.add(k.rod(0.20, 1.1, 12, 0.26), Vector3(0.45, 3.65, z), dark); k.add(k.ring(0.2, 0.33, 16), Vector3(0.45, 4.2, z), brass); k.add(k.ring(0.2, 0.30, 16), Vector3(0.45, 3.45, z), brass)
	for z in [-1.2, 1.2]:
		k.bar(Vector3(-2.3, 1.5, z), Vector3(1.3, 1.5, z), 0.09, brass, 8); k.bar(Vector3(-1.2, 3.02, z * 0.6), Vector3(0.9, 3.02, z * 0.6), 0.07, brass, 6); for x in [-1.1, 0.2]: k.bar(Vector3(x, 1.5, z), Vector3(x, 1.02, z * 0.8), 0.07, dark, 6)
		k.add(k.rod(0.26, 0.95, 14), Vector3(0.25, 0.98, z * 1.24), dark, Vector3(0, 0, PI / 2)); k.add(k.ring(0.2, 0.31, 14), Vector3(-0.22, 0.98, z * 1.24), brass, Vector3(0, 0, PI / 2))      # the cylinder that turns the back wheels
	k.done(body, true, 2)
	# armour in three pieces: brow and shoulders go with the second part of the fight, the side plates with the third
	for i in 2: var n := Node3D.new(); body.add_child(n); armour.append(n)
	k.add(k.box(1.65, 1.0, 2.62), Vector3(1.22, 2.95, 0), plate, Vector3(0, 0, -0.14)); k.add(k.box(1.15, 0.24, 2.0), Vector3(2.22, 2.52, 0), plate, Vector3(0, 0, -0.30)); for z in [-1.36, 1.36]: k.add(k.rod(0.42, 0.14, 16), Vector3(1.2, 2.55, z), brass, Vector3(PI / 2, 0, 0)); k.add(k.rod(0.16, 0.24, 8), Vector3(1.2, 2.55, z), dark, Vector3(PI / 2, 0, 0))
	_part(k, armour[0])
	for z in [-1.0, 1.0]:
		k.add(k.box(2.05, 1.05, 0.14), Vector3(-0.05, 2.32, z * 1.24), plate, Vector3(-0.10 * z, 0, 0)); for i in 4: k.add(k.box(0.2, 0.1, 0.06), Vector3(-0.8 + i * 0.5, 2.62, z * 1.30), lamps, Vector3(-0.10 * z, 0, 0))
		_part(k, armour[1])
	k.add(k.box(1.9, 0.14, 1.3), Vector3(-0.35, 3.36, 0), plate); _part(k, armour[1])
	eye_m = Kit.lamp(Color(1.0, 0.75, 0.3), 3.0); for z in [-0.72, 0.72]: var e := MeshInstance3D.new(); e.mesh = k.box(0.62, 0.18, 0.3); e.material_override = eye_m; e.position = Vector3(2.42, 1.98, z * 1.28); e.rotation = Vector3(0, 0, -0.62); body.add_child(e)
	core_m = Kit.lamp(Color(0.35, 0.9, 1.0), 1.2); core = MeshInstance3D.new(); core.mesh = k.ball(0.50, 18); core.material_override = core_m; core.position = Vector3(-1.3, 3.55, 0); body.add_child(core); var cage := Kit.new(); for i in 4: cage.add(cage.ring(0.56, 0.67, 22), Vector3(-1.3, 3.5, 0), dark, Vector3(PI / 2, i * PI / 4, 0))
	cage.add(cage.ring(0.56, 0.72, 22), Vector3(-1.3, 3.42, 0), brass); cage.done(body, true, 2)
	for q in [[-1.65, 0.98], [1.35, 0.8]]: for z in [-1.25, 1.25]:
		var w := Node3D.new(); root.add_child(w); w.position = Vector3(q[0], q[1], z); var m := Kit.new(); var up := Vector3(PI / 2, 0, 0); m.add(m.ring(q[1] * 0.80, q[1] * 1.0, 28, 6), Vector3.ZERO, dark, up); m.add(m.rod(q[1] * 0.94, 0.34, 26), Vector3.ZERO, dark, up); m.add(m.ring(q[1] * 0.70, q[1] * 0.86, 28), Vector3(0, 0, signf(z) * 0.17), hull, up); m.add(m.rod(q[1] * 0.24, 0.62, 14), Vector3.ZERO, brass, up); m.add(m.rod(q[1] * 0.10, 0.74, 8), Vector3.ZERO, dark, up)
		for i in 6: var a := i * TAU / 6; m.beam(Vector3(cos(a), sin(a), 0) * q[1] * 0.15 + Vector3(0, 0, signf(z) * 0.22), Vector3(cos(a), sin(a), 0) * q[1] * 0.78 + Vector3(0, 0, signf(z) * 0.22), 0.13, brass)
		for i in 14: var a := i * TAU / 14; m.add(m.box(0.2, 0.2, 0.52), Vector3(cos(a), sin(a), 0) * q[1], dark, Vector3(0, 0, a))
		m.done(w, true, 2); wheels.append([w, q[1]])
	for z in [-1.62, 1.62]: var n := MeshInstance3D.new(); n.mesh = k.box(1.0, 0.13, 0.09); n.material_override = brass; n.layers = 2; root.add_child(n); rods.append([n, z])
	lamp.position = Vector3(3.6, 1.7, 2.2); lamp.omni_range = 6; lamp.light_color = Color(1, 0.6, 0.3); lamp.light_energy = 1.2; lamp.light_specular = 0.2; root.add_child(lamp)
	beam = p.glow(Color(1.0, 0.62, 0.32), 0.2, 3, Vector2(7.5, 13.0), Vector3.ZERO); beam.reparent(root); beam.position = Vector3(9.2, 1.55, 0.2); beam.rotation = Vector3(0, 0, PI / 2 - 0.05); beam.layers = 2      # the head lamp: in dusty air its light can be seen, and it turns red before he comes
	dark_n = p.blob(Vector2(7.2, 4.4), 0.9)
	warn = MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = 0.965; t.outer_radius = 1.0; t.rings = 48; t.ring_segments = 4; warn.mesh = t; warn.rotation.x = PI / 2; warn_m = StandardMaterial3D.new(); warn_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; warn_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; warn_m.disable_fog = true; warn.material_override = warn_m; warn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(warn); warn.visible = false
## each plate is a thing of its own, so that it can fall alone
func _part(k, into: Node3D) -> void: var n := Node3D.new(); into.add_child(n); k.done(n, true, 2)
## a wave along the floor: three teeth of hot iron, a child of the place because it runs on its own. Its shape says danger, the light only helps
func _wave() -> Node3D:
	var n := Node3D.new(); place.add_child(n); var k := Kit.new(); var m := Kit.lamp(Color(0.95, 0.15, 0.08), 1.2); var h := Kit.lamp(Color(1.0, 0.60, 0.20), 1.2); for q in [[-0.5, 0.8, 0.26], [0.0, 1.35, 0.32], [0.5, 0.95, 0.27]]: k.add(k.rod(q[2], q[1], 7, 0.02), Vector3(q[0], q[1] / 2, 0), m, Vector3(0, 0, -0.18)); k.add(k.rod(q[2] * 0.5, q[1] * 0.6, 6, 0.01), Vector3(q[0], q[1] * 0.3, 0.2), h, Vector3(0, 0, -0.18))
	k.done(n, false); var g: MeshInstance3D = place.glow(Color(1.0, 0.2, 0.08), 0.35, 0, Vector2(3.0, 2.6), Vector3.ZERO); g.reparent(n); g.position = Vector3(0, 0.5, -0.3); return n
func tick(dt: float, time: float, b, at: float, waves: Array, bolts: Array, f: float) -> void:
	position = Vector3(at, b.y, 0); turn = lerpf(turn, 0.0 if b.face > 0 else PI, 1 - exp(-13 * dt)); root.rotation.y = turn - 0.22 * cos(turn)
	var tell: bool = b.st.begins_with("tell"); var u: float = clampf(b.t / 0.7, 0, 1); var P := 0.0; var Li := 0.0; var spinv: float = b.vx * b.face; shake = maxf(0, shake - dt * 3)
	# he hangs on springs: speeding up lifts the nose, braking pushes it down, the wall throws all of it forward
	var acc: float = clampf((b.vx - was_vx) / maxf(dt, 0.001), -120, 120) * b.face if dt > 0.001 else 0.0; was_vx = b.vx; ride_v += (-160.0 * ride - 11.0 * ride_v + acc * 0.55) * minf(dt, 0.03); ride += ride_v * minf(dt, 0.03); ride = clampf(ride, -0.16, 0.16)
	match b.st:
		"tell_charge": P = 0.13 * u - 0.24 * smoothstep(0.45, 1.0, u); spinv = 34 * u; shake = maxf(shake, 0.35 * u)
		"tell_turn": P = -0.1; shake = 0.5
		"charge": P = -0.09 + sin(time * 40) * 0.012
		"tell_stomp": P = 0.42 * smoothstep(0.0, 0.8, u); Li = 0.8 * u
		"tell_bolt": P = 0.10; shake = maxf(shake, 0.22)
		"tell_shake": shake = 1.0
		"roar": P = 0.24 * sin(clampf(b.t / 1.0, 0, 1) * PI); shake = 0.6
		"crash": P = -0.10 + 0.04 * sin(time * 7)
	pitch = lerpf(pitch, P, 1 - exp(-(30.0 if b.st == "rest" else 12.0) * dt)); lift = lerpf(lift, Li, 1 - exp(-(34.0 if b.st == "rest" else 9.0) * dt)); kick = kick.lerp(Vector2.ZERO, 1 - exp(-15 * dt))
	body.rotation.z = pitch + ride; body.position = Vector3(kick.x * cos(turn) + sin(time * 71) * 0.07 * shake, lift + kick.y + sin(time * 93) * 0.05 * shake + 0.02 * sin(time * 9), 0); body.scale = Vector3(1 - absf(kick.x) * 0.12, 1 + absf(kick.x) * 0.08 + kick.y * 0.1, 1)
	for i in wheels.size(): wheels[i][0].rotation.z -= spinv / wheels[i][1] * dt; wheels[i][0].position.y = wheels[i][1] + (lift if i > 1 else 0.0)
	var w0: Node3D = wheels[0][0]; for q in rods: var a := w0.rotation.z; var pin := Vector3(w0.position.x + cos(a) * 0.42, w0.position.y + sin(a) * 0.42, q[1]); var joint := Vector3(0.0 + cos(a) * 0.30, 0.98, q[1]); var d := joint - pin; q[0].position = (pin + joint) / 2; q[0].rotation.z = atan2(d.y, d.x); q[0].scale.x = d.length()
	for i in 2: armour[i].visible = b.phase < i + 1
	heat = move_toward(heat, 1.0 if b.st in ["charge", "crash"] and b.t < 1.2 else 0.0, dt * (1.6 if b.st in ["charge", "crash"] else 0.30)); tip.emission = Color(1.0, 0.10, 0.02).lerp(Color(1.0, 0.52, 0.14), heat); tip.emission_energy_multiplier = 1.7 * heat * heat      # BLACK-BODY: iron that has rubbed and struck glows, and cools slowly
	dark_n.position = Vector3(at, b.y + 0.025, 0.0); dark_n.visible = visible; dark_n.scale = Vector3.ONE * (1.0 - 0.25 * lift)
	var red: float = u if tell else 1.0 if b.st == "charge" else 0.0; var hot := Color(1.0, 0.72, 0.28).lerp(Color(1.0, 0.10, 0.04), red); eye_m.emission = hot; eye_m.emission_energy_multiplier = 0.25 if b.st == "crash" else (1.6 + 1.6 * red) * power; grill_m.emission_energy_multiplier = (1.0 + 1.2 * red + b.phase * 0.2 + 0.2 * sin(time * 12)) * power; grill_m.emission = Color(1.0, 0.42, 0.10).lerp(Kit.DANGER, red); vein.emission_energy_multiplier = (0.9 + 0.5 * sin(time * (3 + 3 * b.phase)) + red) * power; lamps.emission = hot; lamp.light_color = hot; lamp.light_energy = (0.9 + 1.5 * red) * power; lamps.emission_energy_multiplier = (0.7 + red) * power
	beam.visible = b.on or power > 0 and b.hp <= 0; beam.material_override.set_shader_parameter("color", Color(1.0, 0.62, 0.32).lerp(Color(1.0, 0.16, 0.08), red)); beam.material_override.set_shader_parameter("power", (0.16 + 0.50 * red) * power * (0.4 if b.st == "crash" else 1.0))
	var cc := Color(0.35, 0.9, 1.0); if b.st == "crash": cc = Color(1.0, 0.85, 0.35)
	if b.st == "tell_shake": cc = Color(1.0, 0.12, 0.05) if fmod(time, 0.12) < 0.06 else Color(1, 0.8, 0.6)
	core_m.emission = cc; core_m.emission_energy_multiplier = ((1.3 if b.st in ["crash", "tell_shake"] else 1.1) + 0.8 * b.hurt_t / 0.18) * power; core.scale = Vector3.ONE * (1.0 + 0.10 * sin(time * (16 if b.st == "crash" else 5)) + b.hurt_t * 1.2)
	var blow := Color(1.0, 0.82, 0.6) * (0.15 * clampf(b.hurt_t / 0.18, 0, 1)); hull.set_shader_parameter("hot", blow); plate.set_shader_parameter("hot", blow)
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
