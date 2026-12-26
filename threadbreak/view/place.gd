extends Node3D
# The picture of the place: a works as big as a town, still running after everybody left. Warm light from behind, cold air, wet floors. Only looks; reads the world, never writes to it.
const Kit := preload("res://view/kit.gd")
const World := preload("res://sim/world.gd")
const Z0 := -4.2; const Z1 := 1.5
var w: World
var env: Environment
var key: DirectionalLight3D
var kit := Kit.new()
var grain: Texture2D
var spin := []                   # [node, speed]
var anchors := []                # {n, ring, halo, on, k}
var movers := {}                 # solid id -> node
var fire_nodes := []
var warm := Color(1.0, 0.58, 0.24); var cold := Color(0.45, 0.85, 1.0)
var rng := RandomNumberGenerator.new()
var halo_mesh := QuadMesh.new()
var end_line: MeshInstance3D; var end_k := 1.0
# four hours of the day: warm light, cold air, sky low / mid / high, fog, key light
const MOOD := [[Color(1.0, 0.58, 0.24), Color(0.42, 0.24, 0.12), Color(0.10, 0.17, 0.22), Color(0.17, 0.245, 0.29), Color(0.72, 0.86, 1.0)],
	[Color(1.0, 0.42, 0.34), Color(0.46, 0.16, 0.16), Color(0.16, 0.11, 0.22), Color(0.23, 0.18, 0.28), Color(0.86, 0.80, 1.0)],
	[Color(1.0, 0.74, 0.32), Color(0.30, 0.34, 0.16), Color(0.07, 0.19, 0.18), Color(0.14, 0.27, 0.25), Color(0.78, 1.0, 0.90)],
	[Color(1.0, 0.64, 0.36), Color(0.16, 0.26, 0.40), Color(0.06, 0.12, 0.26), Color(0.13, 0.20, 0.33), Color(0.70, 0.82, 1.0)]]
var mood := 0
## the height of the way at x: what stands behind it climbs with it
func lev(x: float) -> float:
	if w.arena: return 0.0
	var a: Vector2 = w.checks[0]
	for c in w.checks:
		if c.x >= x: return lerpf(a.y, c.y, clampf((x - a.x) / maxf(1, c.x - a.x), 0, 1))
		a = c
	return a.y

func metal(tint: Color, rust: Color, wet := 1.0, panel := 2.0) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/metal.gdshader"); m.set_shader_parameter("tint", tint); m.set_shader_parameter("rust", rust); m.set_shader_parameter("grain", grain); m.set_shader_parameter("wet", wet); m.set_shader_parameter("panel", panel); return m
func glow(c: Color, power: float, kind: int, size: Vector2, at: Vector3, turn := 0.0) -> MeshInstance3D:
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/glow.gdshader"); m.set_shader_parameter("color", c); m.set_shader_parameter("power", power); m.set_shader_parameter("kind", kind); m.set_shader_parameter("grain", grain); m.set_shader_parameter("seed", rng.randf())
	var q := QuadMesh.new(); q.size = size; var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.position = at; n.rotation.z = turn; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); return n

func build(world: World, mood_ := 0) -> void:
	w = world; mood = mood_; warm = MOOD[mood][0]; rng.seed = 11 + mood * 5
	var f := FastNoiseLite.new(); f.seed = 3; f.frequency = 0.02; f.fractal_octaves = 5; var im := f.get_seamless_image(256, 256); im.generate_mipmaps(); grain = ImageTexture.create_from_image(im)
	_light(); _way(); _back(); _front()
func _light() -> void:
	var e := Environment.new(); var sky := Sky.new(); var sm := ShaderMaterial.new(); sm.shader = preload("res://shaders/sky.gdshader"); sm.set_shader_parameter("low", MOOD[mood][1]); sm.set_shader_parameter("mid", MOOD[mood][2]); sky.sky_material = sm; sky.radiance_size = Sky.RADIANCE_SIZE_128
	e.background_mode = Environment.BG_SKY; e.sky = sky; e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.34, 0.50, 0.62); e.ambient_light_energy = 0.62; e.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	e.tonemap_mode = Environment.TONE_MAPPER_ACES; e.tonemap_exposure = 1.15; e.glow_enabled = true; e.glow_intensity = 0.55; e.glow_bloom = 0.04; e.glow_hdr_threshold = 1.0
	e.fog_enabled = true; e.fog_mode = Environment.FOG_MODE_DEPTH; e.fog_light_color = MOOD[mood][3]; e.fog_depth_begin = 24; e.fog_depth_end = 105; e.fog_depth_curve = 0.75; e.fog_density = 1.0; e.fog_sky_affect = 0.0
	env = e; var we := WorldEnvironment.new(); we.environment = e; add_child(we)
	key = DirectionalLight3D.new(); key.rotation_degrees = Vector3(-46, 38, 0); key.light_color = MOOD[mood][4]; key.light_energy = 1.0; key.shadow_enabled = true; key.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; key.directional_shadow_max_distance = 48; key.shadow_bias = 0.06; key.shadow_blur = 1.4; add_child(key)
	var rim := DirectionalLight3D.new(); rim.rotation_degrees = Vector3(-24, 164, 0); rim.light_color = Color(1.0, 0.55, 0.25); rim.light_energy = 2.1; add_child(rim)      # from behind: everything he can stand on has a warm edge
func _way() -> void:
	var floor_m := metal(Color(0.17, 0.20, 0.23), Color(0.24, 0.12, 0.06)); var trim := Kit.flat(Color(0.10, 0.12, 0.14), 0.5, 0.6); var amber := Kit.lamp(Color(1.0, 0.55, 0.2), 1.7); var pipe := metal(Color(0.20, 0.17, 0.14), Color(0.34, 0.15, 0.06), 0.0, 5.0)
	for s in w.solids:
		var r: Rect2 = s.r; if s.kind in ["door", "gate"]: _mover(s); continue
		if r.size.x > 100: continue
		if s.kind == "thin": _mover(s); continue
		var ends := [r.position.x]; while ends[-1] + 24 < r.end.x: ends.append(ends[-1] + 24)      # long ones in pieces, so that the camera only pays for what it sees
		ends.append(r.end.x)
		for i in ends.size() - 1: var l: float = ends[i + 1] - ends[i]; kit.add(kit.box(l, r.size.y, Z1 - Z0), Vector3(ends[i] + l / 2, r.get_center().y, (Z0 + Z1) / 2), floor_m)
		if r.end.y < 28 and r.size.x > 1.5:      # a floor: a lip, a line of light, things under it
			kit.add(kit.box(r.size.x + 0.16, 0.16, 0.2), Vector3(r.get_center().x, r.end.y - 0.08, Z1 + 0.04), trim)
			var x := r.position.x + 1.0
			while x < r.end.x - 0.6:
				if rng.randf() < 0.7: kit.add(kit.box(0.9, 0.05, 0.05), Vector3(x, r.end.y - 0.32, Z1 + 0.03), amber)
				if rng.randf() < 0.35 and r.size.y > 3: kit.add(kit.box(1.1, 1.3, 0.14), Vector3(x, r.end.y - 1.7, Z1 + 0.05), trim)
				x += 2.4
			if r.size.y > 4: kit.bar(Vector3(r.position.x, r.end.y - 2.9, Z1 + 0.18), Vector3(r.end.x, r.end.y - 2.9, Z1 + 0.18), 0.16, pipe, 8); kit.bar(Vector3(r.position.x, r.end.y - 3.4, Z1 + 0.12), Vector3(r.end.x, r.end.y - 3.4, Z1 + 0.12), 0.09, pipe)
			if r.size.x > 6 and r.end.y < 20:      # behind him: a rail
				x = r.position.x + 0.6
				while x < r.end.x: kit.bar(Vector3(x, r.end.y, Z0 + 0.3), Vector3(x, r.end.y + 1.1, Z0 + 0.3), 0.045, trim, 5); x += 2.2
				kit.bar(Vector3(r.position.x + 0.4, r.end.y + 1.1, Z0 + 0.3), Vector3(r.end.x - 0.4, r.end.y + 1.1, Z0 + 0.3), 0.05, trim, 5)
	halo_mesh.size = Vector2(3.4, 3.4)
	for a in w.anchors:
		if a.foe: continue
		var n := Node3D.new(); add_child(n); var ring := MeshInstance3D.new(); ring.mesh = kit.ring(0.30, 0.46); ring.rotation.x = PI / 2; var m := Kit.lamp(warm, 2.2); ring.material_override = m; ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(ring)
		var h := glow(warm, 0.55, 0, Vector2(3.4, 3.4), Vector3.ZERO); h.reparent(n); h.position = Vector3(0, 0, -0.4)
		if a.zip: for i in 2: for sx in [-1.0, 1.0]: var c := MeshInstance3D.new(); c.mesh = kit.box(0.52, 0.12, 0.12); c.material_override = m; c.position = Vector3(sx * 0.17, 0.85 + i * 0.34, 0); c.rotation.z = -sx * 0.8; n.add_child(c)      # arrows up: this one is for the slingshot
		anchors.append({"n": n, "m": m, "h": h.material_override, "k": 0.0, "a": a}); if a.boss: continue
		var up: float = 21.0 + 4 if w.arena and w.ARENA.has_point(a.p) else a.p.y + 26; kit.bar(Vector3(a.p.x, a.p.y + 0.45, 0), Vector3(a.p.x, up, -0.5), 0.05, trim, 5); kit.add(kit.box(0.34, 0.5, 0.34), Vector3(a.p.x, a.p.y + 0.7, 0), trim)
	if w.finish < 1e6: _finish()
	kit.done(self)
## the end of the way: a thread from top to bottom between two posts. Whoever comes first breaks it.
func _finish() -> void:
	var x: float = w.finish; var y: float = w.floor_under(x, 90.0); var post := metal(Color(0.24, 0.17, 0.10), Color(0.34, 0.15, 0.06), 0.0, 1.5); var hot := Kit.lamp(warm, 2.4)
	for z in [-2.6, 1.1]: kit.add(kit.box(0.5, 9.0, 0.5), Vector3(x, y + 4.5, z), post); for i in 6: kit.add(kit.box(0.56, 0.10, 0.56), Vector3(x, y + 1.0 + i * 1.4, z), hot)
	kit.add(kit.box(1.0, 0.7, 4.8), Vector3(x, y + 9.2, -0.75), post); kit.add(kit.ring(0.7, 1.0), Vector3(x, y + 10.3, -0.75), hot, Vector3(PI / 2, 0, 0))
	end_line = glow(Color(0.75, 0.97, 1.0), 1.5, 0, Vector2(0.9, 13.0), Vector3(x, y + 4.4, -0.2)); end_k = 1.0
func _mover(s) -> void:
	var r: Rect2 = s.r; var n := Node3D.new(); add_child(n); n.position = Vector3(r.get_center().x, r.get_center().y, 0); var k := Kit.new(); movers[s] = n
	var tr := Kit.flat(Color(0.13, 0.15, 0.17), 0.45, 0.6)
	if s.kind == "thin":
		if s.r.size.x < 2: n.queue_free(); movers.erase(s); return      # the back of the beast draws itself
		k.add(k.box(r.size.x, 0.32, 3.4), Vector3(0, 0.04, -0.6), metal(Color(0.2, 0.22, 0.24), Color(0.26, 0.13, 0.06), 1.0, 1.2)); k.add(k.box(r.size.x, 0.06, 0.05), Vector3(0, -0.02, 1.13), Kit.lamp(Color(0.4, 0.9, 1.0), 1.4))
		for x in [-r.size.x / 2 + 0.4, r.size.x / 2 - 0.4]: k.bar(Vector3(x, 0.1, -1.8), Vector3(x, 14, -1.8), 0.05, tr, 5)
	else:
		var hot := Kit.lamp(Color(1.0, 0.30, 0.12), 2.0); k.add(k.box(r.size.x, r.size.y, 5.2), Vector3(0, 0, -1.3), metal(Color(0.28, 0.13, 0.08) if s.kind == "gate" else Color(0.16, 0.18, 0.2), Color(0.3, 0.13, 0.05), 0.0, 1.2))
		var y := -r.size.y / 2 + 0.5
		while y < r.size.y / 2: k.add(k.box(r.size.x + 0.1, 0.16, 0.1), Vector3(0, y, 1.32), hot, Vector3(0, 0, 0.5)); y += 1.1
	k.done(n)
func _back() -> void:
	var far := Kit.flat(Color(0.075, 0.095, 0.115), 0.9); var near := metal(Color(0.12, 0.145, 0.17), Color(0.16, 0.09, 0.05), 0.0, 3.0); var win := Kit.lamp(Color(1.0, 0.55, 0.22), 2.4); var win2 := Kit.lamp(Color(0.45, 0.85, 1.0), 1.5)
	# near: columns, girders, pipes
	var x := -24.0
	while x < w.x_end + 12:
		var z := -9.0 - rng.randf() * 4; var h := 34.0; var b0 := lev(x); kit.add(kit.box(1.5, h, 1.5), Vector3(x, b0 + h / 2 - 9, z), near)
		for j in 3: var y := b0 + 3.0 + j * 8 + rng.randf() * 2; kit.add(kit.box(2.1, 0.5, 2.1), Vector3(x, y, z), near); if rng.randf() < 0.6: kit.add(kit.box(0.18, 0.7, 0.1), Vector3(x + 0.5, y - 1.2, z + 0.82), win if rng.randf() < 0.75 else win2)
		var x2 := x + 9 + rng.randf() * 6
		if rng.randf() < 0.75: var y := b0 + 9.0 + rng.randf() * 11; kit.bar(Vector3(x, y, z), Vector3(x2, y, z), 0.28, near); kit.bar(Vector3(x, y + 2.2, z), Vector3(x2, y + 2.2, z), 0.2, near); var m := 5; for j in m: var u := lerpf(x, x2, float(j) / m); var v := lerpf(x, x2, float(j + 1) / m); kit.bar(Vector3(u, y if j % 2 else y + 2.2, z), Vector3(v, y + 2.2 if j % 2 else y, z), 0.1, near, 4)
		if rng.randf() < 0.5: kit.bar(Vector3(x + 3, b0 - 9, z - 1.5), Vector3(x + 3, b0 + 30, z - 1.5), 0.7, near, 10)
		x = x2
	# middle: great wheels that still turn
	if w.arena:
		for q in [[2.0, 9.0, 8.5], [40.0, 15.0, 10.0], [76.0, 5.0, 7.0], [112.0, 21.0, 9.0], [146.0, 12.0, 11.0], [195.0, 13.0, 9.5], [226.0, 8.0, 7.0]]: _wheel(Vector3(q[0], q[1], -27 - rng.randf() * 6), q[2], far)
	else:
		x = 2.0
		while x < w.x_end: _wheel(Vector3(x, lev(x) + 5 + rng.randf() * 11, -27 - rng.randf() * 6), 7.0 + rng.randf() * 4, far); x += 32 + rng.randf() * 12
	# far: towers with lit windows
	x = -50.0
	while x < w.x_end + 40:
		var b := 5.0 + rng.randf() * 9; var h := 20.0 + rng.randf() * 38; var z := -46.0 - rng.randf() * 26; kit.add(kit.box(b, h + 30, b), Vector3(x, h / 2 - 22 + lev(x) * 0.7, z), far)
		if rng.randf() < 0.5: kit.add(kit.rod(b * 0.22, 16, 8, b * 0.16), Vector3(x + b * 0.2, h - 3 + lev(x) * 0.7, z), far)
		for j in rng.randi_range(3, 9): kit.add(kit.box(0.5, 0.9, 0.1), Vector3(x + (rng.randf() - 0.5) * b * 0.8, rng.randf() * h - 6 + lev(x) * 0.7, z + b / 2 + 0.1), win if rng.randf() < 0.8 else win2)
		x += b * 0.7 + rng.randf() * 7
	kit.done(self, false)
	# the fire behind it all, and the air
	x = 24.0
	while x < w.x_end: var q := 0.75 + rng.randf() * 0.35; var y := lev(x) + 6 + rng.randf() * 5; glow(Color(warm.r, warm.g * 0.88, warm.b * 0.85), 0.85 * q, 0, Vector2(92, 66), Vector3(x, y, -44)); glow(warm.lerp(Color(1, 0.95, 0.7), 0.35), 1.1 * q, 0, Vector2(26, 26), Vector3(x, y + 2, -45)); x += 58
	x = -10.0
	while x < w.x_end - 6: glow(Color(0.62, 0.86, 1.0), 0.20 + rng.randf() * 0.14, 1, Vector2(5 + rng.randf() * 6, 46), Vector3(x, 14 + lev(x), -6.5 - rng.randf() * 7), 0.28 + rng.randf() * 0.1); x += 13 + rng.randf() * 13
	x = 0.0
	while x < w.x_end - 6: glow(Color(0.42, 0.62, 0.74), 0.26, 2, Vector2(70, 15), Vector3(x, lev(x) - 3.0 + rng.randf() * 4, -8 - rng.randf() * 12)); x += 38
func _wheel(at: Vector3, r: float, mat: Material) -> void:
	var n := Node3D.new(); n.position = at; add_child(n); var k := Kit.new(); k.add(k.ring(r * 0.86, r, 40), Vector3.ZERO, mat, Vector3(PI / 2, 0, 0)); k.add(k.ring(r * 0.22, r * 0.34, 20), Vector3.ZERO, mat, Vector3(PI / 2, 0, 0))
	for i in 8: var a := i * TAU / 8; k.bar(Vector3(cos(a), sin(a), 0) * r * 0.2, Vector3(cos(a), sin(a), 0) * r * 0.9, r * 0.035, mat)
	for i in 28: var a := i * TAU / 28; k.add(k.box(r * 0.1, r * 0.1, r * 0.12), Vector3(cos(a), sin(a), 0) * r * 1.02, mat, Vector3(0, 0, a))
	k.done(n, false); spin.append([n, (0.10 + rng.randf() * 0.12) * (1 if rng.randf() < 0.5 else -1)])
func _front() -> void:
	if not w.arena: return
	_ink()
func _ink() -> void:      # sparse black shapes close to the eye, above and below the way: never where he is
	var ink := StandardMaterial3D.new(); ink.albedo_color = Color(0.012, 0.018, 0.024); ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; ink.disable_fog = true
	for q in [[-4.0, 0.0], [38.0, 0.0], [75.0, 0.0], [135.0, 9.0], [158.0, 6.0]]: var y: float = q[1] - 6.5; kit.bar(Vector3(q[0] - 6, y, 5), Vector3(q[0] + 7, y + 1.2, 5), 0.35, ink, 8); kit.bar(Vector3(q[0] + 3, y - 8, 5.2), Vector3(q[0] + 3, y + 1, 5.2), 0.5, ink, 8)
	kit.done(self, false)

func tick(dt: float, time: float, aim, held, me: Vector2) -> void:
	for s in spin: s[0].rotation.z += s[1] * dt
	if end_line: end_line.scale.x = (0.5 + 0.08 * sin(time * 13)) * end_k; end_line.visible = end_k > 0.02
	for q in anchors:
		var a = q.a; q.n.visible = a.on and absf(a.p.x - me.x) < 34; if not q.n.visible: continue
		var want := 1.0 if a == held else 0.75 if a == aim else 0.0; q.k = lerpf(q.k, want, 1 - exp(-16 * dt)); var c := warm.lerp(cold, q.k); q.n.position = Vector3(a.p.x, a.p.y, 0); q.n.scale = Vector3.ONE * (1.0 + 0.45 * q.k + (0.08 * sin(time * 9) if a == aim else 0.0))
		q.m.emission = c; q.m.emission_energy_multiplier = 1.25 + 1.6 * q.k; q.h.set_shader_parameter("color", c); q.h.set_shader_parameter("power", 0.34 + 0.5 * q.k)
	for s in movers:
		var n: Node3D = movers[s]; var c: Vector2 = s.r.get_center()
		if s.kind == "door": n.position.y = lerpf(n.position.y, c.y if s.on else c.y + s.r.size.y + 1, 1 - exp(-9 * dt))
		elif s.kind == "thin": n.position.y = lerpf(n.position.y, c.y if s.on else c.y - 26, 1 - exp(-(7.0 if s.on else 2.6) * dt)); n.rotation.z = lerpf(n.rotation.z, 0.0 if s.on else 0.6, 1 - exp(-4 * dt))
		else: n.visible = s.on
	while fire_nodes.size() < w.fires.size(): fire_nodes.append(glow(Color(1.0, 0.36, 0.10), 1.6, 0, Vector2(3.2, 3.6), Vector3.ZERO))
	for i in fire_nodes.size():
		var n: Node3D = fire_nodes[i]; n.visible = i < w.fires.size(); if not n.visible: continue
		var q = w.fires[i]; n.position = Vector3((q.x0 + q.x1) / 2, q.y + 0.25, 0.9); n.scale = Vector3(1, (0.8 + 0.25 * sin(time * 17 + i * 2.1)) * minf(1, q.t * 2.5), 1)
