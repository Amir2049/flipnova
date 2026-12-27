extends Node3D
# What the fight leaves behind and what moves because of it. Only looks; it reads the fight and never writes to it. Each part carries the name people in the trade use for it:
# skid marks, impact decals, bouncing debris, torn-off parts, heat haze, dust motes, impact light, ribbon trail.
const World := preload("res://sim/world.gd")
const SKIDS := 220; const CHUNKS := 64
const Kit := preload("res://view/kit.gd")
var place; var w; var time := 0.0
var skid := MultiMesh.new(); var skid_m := ShaderMaterial.new(); var skid_i := 0; var last := {}
var scars := []                  # {n, m, heat, t}
var chunk := MultiMesh.new(); var C := []      # {p, v, b, spin, s, c, heat, low, rest, t}
var parts := []                  # the same for whole plates: {n, ...}
var motes_m := ShaderMaterial.new(); var mote := MultiMeshInstance3D.new()
var haze := []; var hot_air := true
var blink := OmniLight3D.new(); var blink_t := 0.0; var blink_n := 0.2; var blink_e := 0.0
var ribbon := MeshInstance3D.new(); var rib := ArrayMesh.new(); var path := []; var rib_k := 0.0
func _mm(mm: MultiMesh, mesh: Mesh, mat: Material, n: int, custom := false) -> MultiMeshInstance3D:
	mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = custom; mm.mesh = mesh; mm.instance_count = n; mm.visible_instance_count = 0
	var i := MultiMeshInstance3D.new(); i.multimesh = mm; i.material_override = mat; i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; i.custom_aabb = Kit.EVERYWHERE; add_child(i); return i
func setup(p, world) -> void:
	place = p; w = world; var q := QuadMesh.new(); q.size = Vector2.ONE; q.orientation = PlaneMesh.FACE_Y
	skid_m.shader = preload("res://shaders/skid.gdshader"); skid_m.set_shader_parameter("grain", p.grain); skid_m.render_priority = 0; _mm(skid, q, skid_m, SKIDS, true)
	var sm := ShaderMaterial.new(); sm.shader = preload("res://shaders/scrap.gdshader"); var b := BoxMesh.new(); b.size = Vector3.ONE; _mm(chunk, b, sm, CHUNKS)
	for i in 7:
		var m := ShaderMaterial.new(); m.shader = preload("res://shaders/scar.gdshader"); m.set_shader_parameter("grain", p.grain); m.render_priority = 0; var n := MeshInstance3D.new(); var f := QuadMesh.new(); f.size = Vector2.ONE; n.mesh = f; n.material_override = m; n.visible = false; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); scars.append({"n": n, "m": m, "heat": 0.0, "t": 99.0})
	var mm := MultiMesh.new(); motes_m.shader = preload("res://shaders/motes.gdshader"); var mq := QuadMesh.new(); mq.size = Vector2.ONE; mote = _mm(mm, mq, motes_m, 70, true); var r := RandomNumberGenerator.new(); r.seed = 4
	for i in 70: mm.set_instance_transform(i, Transform3D.IDENTITY); mm.set_instance_color(i, Color.WHITE); mm.set_instance_custom_data(i, Color(r.randf(), r.randf(), r.randf(), r.randf()))
	mm.visible_instance_count = 70
	for i in 2:
		var m := ShaderMaterial.new(); m.shader = preload("res://shaders/haze.gdshader"); m.set_shader_parameter("grain", p.grain); m.render_priority = -20; var n := MeshInstance3D.new(); var f := QuadMesh.new(); f.size = Vector2.ONE; n.mesh = f; n.material_override = m; n.visible = false; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); haze.append([n, m])
	blink.omni_range = 11.0; blink.omni_attenuation = 1.2; blink.light_specular = 0.4; blink.visible = false; add_child(blink)
	var rm := StandardMaterial3D.new(); rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; rm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; rm.cull_mode = BaseMaterial3D.CULL_DISABLED; rm.vertex_color_use_as_albedo = true; rm.disable_fog = true; ribbon.mesh = rib; ribbon.material_override = rm; ribbon.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ribbon.custom_aabb = Kit.EVERYWHERE; add_child(ribbon)
func clear() -> void:
	C.clear(); path.clear(); last.clear(); skid_i = 0; skid.visible_instance_count = 0; blink_t = 0
	for q in parts: q.n.queue_free()
	parts.clear(); for s in scars: s.t = 99.0; s.n.visible = false

# ------------------------------------------------------------------ marks
## one wheel, k = how much it slips
func skids(id: int, p: Vector3, k: float, wide := 0.42) -> void:
	var a = last.get(id); if k <= 0.02: last.erase(id); return
	if a == null: last[id] = p; return
	var d := Vector2(p.x - a.x, p.z - a.z); var l := d.length(); if l < 0.45: return
	last[id] = p; if l > 5.0: return
	var i := skid_i % SKIDS; skid_i += 1; var dir := d / l; var X := Vector3(dir.x, 0, dir.y); var Z := Vector3(-dir.y, 0, dir.x)
	skid.set_instance_transform(i, Transform3D(Basis(X * (l + 0.12), Vector3.UP, Z * wide), Vector3((p.x + a.x) / 2, p.y + 0.016, (p.z + a.z) / 2))); skid.set_instance_color(i, Color(1, 1, 1, clampf(k, 0, 1) * 0.72)); skid.set_instance_custom_data(i, Color(time, 0, 0, 0)); skid.visible_instance_count = mini(skid_i, SKIDS)
## face: the way the struck surface looks (UP = a floor)
func scar(p: Vector3, face: Vector3, size: Vector2, heat := 1.0) -> void:
	var s = scars[0]; for q in scars: if q.t > s.t: s = q
	s.t = 0.0; s.heat = heat; s.n.visible = true; s.n.position = p + face * 0.03; s.n.rotation = Vector3(-PI / 2, 0, 0) if face.y > 0.5 else Vector3(0, PI / 2 * signf(face.x), 0); s.n.scale = Vector3(size.x, size.y, 1); s.m.set_shader_parameter("seed", randf())

# ------------------------------------------------------------------ pieces
## the floor under a piece; his own back does not count, he carries it away
func _low(x: float, y: float) -> float:
	var A: Rect2 = w.ARENA; return A.position.y if w.arena and x > A.position.x and x < A.end.x and y > A.position.y - 0.5 else w.floor_under(x, y)
func debris(p: Vector2, n: int, speed := 10.0, c := Color(0.20, 0.23, 0.26), heat := 0.0, dir := Vector2.ZERO, size := 0.3) -> void:
	for i in n:
		if C.size() >= CHUNKS: C.pop_front()
		var a := PI / 2 + (randf() - 0.5) * 2.4; var v := Vector2(cos(a), sin(a)) * speed * (0.35 + randf() * 0.8) + dir * speed * randf()
		C.append({"p": Vector3(p.x, p.y, -1.0 + randf() * 1.8), "v": Vector3(v.x, v.y, (randf() - 0.62) * 5.0), "b": Basis.from_euler(Vector3(randf() * 6, randf() * 6, 0)), "spin": Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * 24, "s": Vector3(1.0, 0.35 + randf() * 0.4, 0.5 + randf() * 0.5) * size * (0.5 + randf() * 0.9), "c": c * (0.7 + randf() * 0.6), "heat": heat * (0.6 + randf() * 0.4), "low": _low(p.x, p.y + 0.5), "rest": 0.0, "t": 0.0, "h": 0.0})
## a plate comes off for good: a real piece of him that falls, bounces and stays lying at the back
func tear(from: Node3D, v: Vector3) -> void:
	var box := AABB(); var one := true; for m in from.get_children(): if m is MeshInstance3D: box = m.mesh.get_aabb() if one else box.merge(m.mesh.get_aabb()); one = false
	var c := box.get_center(); var n := Node3D.new(); add_child(n); var d: Node3D = from.duplicate(); d.visible = true; n.add_child(d); d.transform = Transform3D(Basis.IDENTITY, -c); var g := from.global_transform; n.global_transform = Transform3D(g.basis.orthonormalized(), g * c)
	parts.append({"n": n, "p": n.position, "v": v, "b": n.basis, "spin": Vector3(1.6, 2.2, -signf(v.x) * 5.0), "low": _low(n.position.x, n.position.y), "rest": 0.0, "t": 0.0, "h": box.size.y * 0.42, "s": Vector3.ONE, "heat": 0.0})
## one step of anything that falls: bounces lose most of the speed, what has none left lies still
func _fall(q: Dictionary, dt: float, bounce: float) -> void:
	q.t += dt; q.heat = maxf(0, q.heat - dt * 0.75); if q.rest > 0: q.rest += dt; return
	q.v.y -= 30.0 * dt; q.p += q.v * dt; var l: float = q.spin.length(); if l > 0.01: q.b = (Basis(q.spin / l, l * dt) * q.b).orthonormalized()
	q.p.z = maxf(q.p.z, -3.5); var A: Rect2 = w.ARENA; if q.p.x > A.position.x and q.p.y < A.end.y + 2 and w.arena: if q.p.x < A.position.x + 0.3 or q.p.x > A.end.x - 0.3: q.p.x = clampf(q.p.x, A.position.x + 0.3, A.end.x - 0.3); q.v.x *= -0.4
	var g: float = q.low + q.h + q.s.y * 0.5 * (0.0 if q.h > 0 else 1.0); if q.p.z > 1.5: return      # over the front edge it falls on into the dark
	if q.p.y < g and q.v.y < 0:
		q.p.y = g; var hard: float = -q.v.y; q.v.y = hard * bounce; q.v.x *= 0.62; q.v.z *= 0.55; q.spin *= 0.55
		if hard < 3.0: q.rest = 0.001; q.v = Vector3.ZERO; if q.h <= 0: q.b = Basis(Vector3.UP, randf() * 6.0)
## something big rolls through: what lies in its way jumps
func _kick(x: float, y: float, vx: float, r: float) -> void:
	for q in C: if q.rest > 0 and absf(q.p.x - x) < r and absf(q.p.y - y) < 0.8: q.rest = 0.0; q.v = Vector3(vx * (0.25 + randf() * 0.35), 2.0 + absf(vx) * (0.10 + randf() * 0.22), (randf() - 0.6) * 3.0); q.spin = Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * absf(vx)

## a blow lights up the hall for a moment
func light(p: Vector2, c: Color, e: float, n := 0.16) -> void:
	if blink_t > 0 and blink_e * blink_t / blink_n > e: return
	blink.position = Vector3(p.x, p.y, 2.0); blink.light_color = c; blink_e = e; blink_t = n; blink_n = n

func tick(dt: float, real: float, eye: Vector3, pl, at: Vector2, tone: Color, beast, boss) -> void:
	time += dt; skid_m.set_shader_parameter("now", time)
	if beast and boss and not beast.wheels.is_empty(): _beast(dt, beast, boss)
	if pl.ground and pl.speed() > 7.0: _kick(at.x, at.y - 0.7, pl.v.x * 0.5, 0.5)
	for s in scars:
		if not s.n.visible: continue
		s.t += dt; s.heat = maxf(0, s.heat - dt * 0.38); s.m.set_shader_parameter("heat", s.heat); s.m.set_shader_parameter("grow", 1 - pow(1 - minf(1, s.t * 7), 3)); s.m.set_shader_parameter("show", smoothstep(22.0, 15.0, s.t)); if s.t > 22: s.n.visible = false
	for i in range(C.size() - 1, -1, -1): _fall(C[i], dt, 0.34); if C[i].t > 14 or C[i].p.y < -20: C.remove_at(i)
	for i in C.size(): var q = C[i]; chunk.set_instance_transform(i, Transform3D(q.b * Basis.from_scale(q.s * clampf((14 - q.t) * 0.7, 0, 1)), q.p)); chunk.set_instance_color(i, Color(q.c.r, q.c.g, q.c.b, q.heat))
	chunk.visible_instance_count = C.size()
	for q in parts:
		_fall(q, dt, 0.24); q.n.position = q.p
		if q.rest > 0: q.b = q.b.slerp(Basis.from_euler(Vector3(0.12, 0.5, 0.06)), 1 - exp(-7 * dt)).orthonormalized()
		q.n.basis = q.b
	motes_m.set_shader_parameter("eye", eye); blink_t = maxf(0, blink_t - real); blink.visible = blink_t > 0; if blink.visible: blink.light_energy = blink_e * pow(blink_t / blink_n, 1.5)
	_trail(dt, pl, at, tone)
func _beast(dt: float, beast, b) -> void:
	var v := absf(b.vx); var slip := 0.0
	if b.on or b.st == "die":
		match b.st:
			"charge": slip = lerpf(1.0, 0.55, clampf(b.t / 0.45, 0, 1))
			"tell_turn": slip = 1.0
			"tell_charge": slip = clampf(b.t * 2.0, 0, 1)
			_: slip = 0.8 if v > 7 else 0.0
	if dt > 0: for i in beast.wheels.size(): var p: Vector3 = beast.wheels[i][0].global_position; skids(i, Vector3(p.x, b.y, p.z), slip if v > 0.3 else 0.0)
	if v > 6: _kick(b.x + b.face * 1.5, b.y, b.vx, 2.6)
	var a: float = clampf(beast.heat, 0, 1) + (0.35 if b.on else 0.0); _air(0, hot_air and a > 0.05, Vector3(b.x + 0.45 * b.face - 0.4 * signf(b.vx) * minf(1, v * 0.1), b.y + 6.0, -0.4), Vector2(3.4, 4.4), 0.7 + 0.7 * a, Vector2(0.5, 0.35))
	var lo := INF; var hi := -INF; for q in w.fires: lo = minf(lo, q.x0); hi = maxf(hi, q.x1)
	_air(1, hot_air and hi > lo, Vector3((lo + hi) / 2, b.y + 2.0, -0.9), Vector2(hi - lo + 3.0, 4.2), 1.1, Vector2((hi - lo + 3.0) * 0.12, 0.35))
func _air(i: int, on: bool, p: Vector3, size: Vector2, k: float, tile: Vector2) -> void:
	var n: MeshInstance3D = haze[i][0]; n.visible = on; if not on: return
	n.position = p; n.scale = Vector3(size.x, size.y, 1); haze[i][1].set_shader_parameter("power", k); haze[i][1].set_shader_parameter("tile", tile)
## RIBBON TRAIL: a band behind him that is as long as he is fast
var streaks := true
func _trail(dt: float, pl, at: Vector2, tone: Color) -> void:
	if dt > 0: path.push_front([at, 0.0]); for q in path: q[1] += dt
	while path.size() > 1 and (path[-1][1] > 0.26 or path[-1][0].distance_to(at) > 14): path.pop_back()
	rib_k = lerpf(rib_k, 0.0 if pl.dead or not streaks else clampf((pl.speed() - 11.0) / 9.0, 0, 1), 1 - exp(-12 * dt)); rib.clear_surfaces(); if path.size() < 4 or rib_k < 0.03: return
	var V := PackedVector3Array(); var K := PackedColorArray(); var n := path.size(); var I := PackedInt32Array()
	for i in n:
		var u := i / float(n - 1); var d: Vector2 = path[maxi(i - 1, 0)][0] - path[mini(i + 1, n - 1)][0]; var s := Vector2(-d.y, d.x).normalized(); var h := 0.40 * (1 - u) * smoothstep(0.0, 0.12, u) * rib_k + 0.01; var p: Vector2 = path[i][0]; var c := tone; c.a = 0.30 * (1 - u) * (1 - u) * rib_k; var z := c; z.a = 0
		for q in [[-h, z], [0.0, c], [h, z]]: V.append(Vector3(p.x + s.x * q[0], p.y + s.y * q[0], -0.35)); K.append(q[1])
		if i < n - 1: var k := i * 3; for j in 2: I.append_array([k + j, k + j + 1, k + j + 3, k + j + 1, k + j + 4, k + j + 3])
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_COLOR] = K; a[Mesh.ARRAY_INDEX] = I; rib.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
