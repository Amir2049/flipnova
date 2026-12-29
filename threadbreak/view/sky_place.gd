extends "res://view/place.gd"
# The picture of THE STOLEN SKY (sim/sky.gd): the last roof, islands of cloud, stars, cloths, comets, the whale, crows, gaffs, the storm, the heart. Models: tools/blender/sky.py, shaders sky_*.gdshader, colours of the hour: view/light.gd (SKY_DAY). Only reads.
const MODEL := preload("res://models/sky.glb"); const CLOTH := preload("res://shaders/sky_cloth.gdshader"); const SEA_ := preload("res://shaders/sky_sea.gdshader"); const PUFF := preload("res://shaders/sky_puff.gdshader"); const STORM := preload("res://shaders/sky_storm.gdshader"); const LINE_ := preload("res://shaders/sky_line.gdshader"); const STROKES := preload("res://models/strokes.webp")
const GOLD := Color("FFC64A"); const PALE := Color("FFF3D0"); const CYAN := Color("64F5FF"); const RED := Color("FF4058")
var s; var kitm := {}; var mats := []; var stars_ := []; var isle_ := []; var sheet_ := []; var comet_ := []; var crow_ := []; var hook_ := []; var knot_ := []; var bolt_ := []; var links := []
var whale: Node3D; var whale_m: ShaderMaterial; var sea: MeshInstance3D; var sea_m: ShaderMaterial; var top_sea: MeshInstance3D; var top_m: ShaderMaterial; var puff_m: ShaderMaterial; var storm_ := []; var moon: Node3D; var heart: Node3D; var heart_m: ShaderMaterial; var ring: MeshInstance3D; var ring_m: StandardMaterial3D
var time := 0.0; var wake_a := 0.42; var wake_b := 0.42; var wave := 999.0; var wave_p := Vector2.ZERO; var flash := 0.0; var stir := Vector4(0, 0, 0, 0); var wall: ShaderMaterial; var theft := 0.0; var free_t := -1.0; var chase := 0.0; var glow_ := {}; var eye := Vector3.ZERO; var lines_im := ImmediateMesh.new(); var clock_sea := 0.0; var alive := 0.3
func build(world: World, _mood := 0) -> void:
	w = world; s = w.sky; rng.seed = 19; grain = _grain(); _light(); road = null; foot = blob(Vector2(1.7, 1.2), 0.42)
	var src := MODEL.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): kitm[String(n.name)] = n.mesh
	src.free(); _bits(); _whale_(); _air(); _storm_(); _heart()
func cloth(o := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = CLOTH; m.set_shader_parameter("grain", grain); m.set_shader_parameter("strokes", STROKES); for k in o: m.set_shader_parameter(k, o[k])
	mats.append(m); return m
func body(name_: String, m: Material, into: Node = null, shadow := true) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = kitm[name_]; n.material_override = m; if not shadow: n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	(into if into else self).add_child(n); return n
func light_(c: Color, power: float, size: float, into: Node, z := -0.3) -> MeshInstance3D:
	var n := glow(c, power, 0, Vector2.ONE * size, Vector3(0, 0, z)); n.reparent(into, false); n.position = Vector3(0, 0, z); return n
func line_(kind: int, power := 1.0) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = LINE_; m.set_shader_parameter("grain", grain); m.set_shader_parameter("kind", kind); m.set_shader_parameter("power", power); mats.append(m); return m
## a ribbon that looks at the eye, written into a mesh of its own
static func ribbon(im: ImmediateMesh, P: Array, wide: Callable, c: Color, m: Material, z := 0.0) -> void:
	if P.size() < 2: return
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, m); var l := 0.0; var n := P.size()
	for i in n:
		if i > 0: l += P[i].distance_to(P[i - 1])
		var d: Vector2 = (P[mini(n - 1, i + 1)] - P[maxi(0, i - 1)]).normalized(); var q := Vector2(-d.y, d.x) * float(wide.call(i / float(n - 1)))
		for k in 2: im.surface_set_color(c); im.surface_set_uv(Vector2(l if n > 2 or true else 0.0, k)); var a: Vector2 = P[i] + q * (1.0 if k == 0 else -1.0); im.surface_add_vertex(Vector3(a.x, a.y, z))
	im.surface_end()
func mesh_(z := 0.0) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = ImmediateMesh.new(); n.custom_aabb = Kit.EVERYWHERE; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.position.z = z; add_child(n); return n

# ------------------------------------------------------------------ what stands still, what he takes
func _bits() -> void:
	var m := cloth(); body("roof", m)
	for i in s.isles.size(): var r: Rect2 = s.isles[i].r; var n := body("isle%d" % i, m); n.position = Vector3(r.get_center().x, r.end.y, 0); isle_.append(n)
	for h in s.sheets: var n := body("sheet", m); sheet_.append([n, 0.0]); n.position = Vector3(h.s.r.get_center().x, h.y, 0)
	for q in s.stars:
		var n := Node3D.new(); add_child(n); n.position = Vector3(q.an.p.x, q.an.p.y, 0); var sm := cloth({"tint": Color("9FB4FF")}); var b := body("star", sm, n, false); b.scale = Vector3.ONE * 0.62; var a := light_(GOLD, 0.5, 5.0, n, -0.5); var cage = null; if q.cage: cage = body("cage", cloth(), n)
		stars_.append({"n": n, "b": b, "m": sm, "a": a, "q": q, "cage": cage, "k": 0.0, "pop": 9.0})
	for i in range(1, s.stars.size()): if s.stars[i].g == s.stars[i - 1].g: links.append([s.stars[i - 1], s.stars[i], 0.0])
	links_n = mesh_(-0.35); links_m = line_(0, 1.0)
	for c in s.comets: var n := Node3D.new(); add_child(n); var sm := cloth({"tint": PALE}); var b := body("star", sm, n, false); b.scale = Vector3.ONE * 0.8; var a := light_(Color("FFE0A0"), 0.9, 7.0, n, -0.5); var tail := mesh_(-0.15); var way := mesh_(-0.6); comet_.append({"n": n, "b": b, "m": sm, "a": a, "tail": tail, "way": way, "tm": line_(1, 1.5), "wm": line_(2, 0.8), "P": [], "c": c})
	for i in 7: var cm := cloth({"swing": 1.0, "rate": 9.0}); var n := body("crow", cm); n.visible = false; var a := light_(RED, 0.0, 4.4, n, 0.2); crow_.append({"n": n, "m": cm, "a": a, "c": null, "turn": 0.0})
	for h in s.hooks: var n := body("gaff_low" if h.k == "low" else "gaff_high", cloth()); n.visible = false; hook_.append(n)
	for i in 6: var n := mesh_(0.3); n.mesh = ImmediateMesh.new(); bolt_.append([n, line_(3, 1.6), line_(2, 1.0)])
	ring = MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = 0.98; t.outer_radius = 1.12; t.rings = 40; t.ring_segments = 6; ring.mesh = t; ring_m = StandardMaterial3D.new(); ring_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; ring_m.albedo_color = CYAN; ring.material_override = ring_m; ring.rotation.x = PI / 2; ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ring.visible = false; add_child(ring)
var links_n: MeshInstance3D; var links_m: ShaderMaterial
func _whale_() -> void:
	whale_m = cloth({"swing": 2.4, "rate": 1.7, "tail": 1.0, "lit": 0.3}); whale = Node3D.new(); add_child(whale); var b := body("whale", whale_m, whale); b.extra_cull_margin = 6.0; whale.visible = false
	for i in 4: light_([Color("7A5CFF"), Color("38D8D0"), Color("FF62B0"), Color("7A5CFF")][i], 0.16, 26.0, whale, -9.0).position = Vector3(2 + i * 13.0, -4.0, -8.5)
func _heart() -> void:
	heart = Node3D.new(); add_child(heart); heart.position = Vector3(s.HEART.x, s.HEART.y + 1.0, -1.6); heart_m = cloth({"tint": PALE}); var b := body("star", heart_m, heart, false); b.scale = Vector3(4.4, 4.4, 3.0); b.name = "b"; light_(Color("FFB040"), 0.26, 22.0, heart, -1.5); light_(Color("FF5C98"), 0.12, 44.0, heart, -3.0)
	var red := cloth({"tint": Color("FF2A44"), "hot": 0.35})
	for q in s.knots:
		var n := Node3D.new(); add_child(n); var c: Vector2 = q.r.get_center(); var side := signf(c.x - s.HEART.x) if absf(c.x - s.HEART.x) > 1.0 else 0.0; var top_ := Vector2(s.HEART.x + side * 2.6, s.HEART.y + (0.0 if side != 0.0 else -1.6)); var foot_ := Vector2(c.x, q.r.position.y if side != 0.0 else 61.0)
		var up := Vector2(c.x, q.r.end.y); var whole_ := Node3D.new(); n.add_child(whole_); var L := [foot_, up, top_] if side != 0.0 else [foot_, top_]; for k in L.size() - 1: rope(L[k], L[k + 1], 0.40, red, whole_)
		for y in [-0.8, 0.0, 0.8]: var bow := MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = 0.30; t.outer_radius = 0.78; t.rings = 16; t.ring_segments = 8; bow.mesh = t; bow.material_override = red; bow.position = Vector3(c.x, c.y + y * 0.62, 0); bow.rotation.z = 0.35 * y; whole_.add_child(bow)
		var rest_ := Node3D.new(); n.add_child(rest_); rope(foot_, foot_ + Vector2(0.35, 0.9), 0.36, red, rest_); rope(top_, top_ + Vector2(side * 0.5, -2.6), 0.34, red, rest_); knot_.append({"n": n, "k": q, "on": whole_, "off": rest_})
## a thick cord of three strands between two points
func rope(a: Vector2, b: Vector2, r: float, m: Material, into: Node3D) -> void:
	var l := a.distance_to(b); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var N := maxi(2, int(l / 0.28)); const M := 12
	for i in N + 1: for k in M + 1: var y := l * i / N; var w_ := TAU * k / M; var f := r * (0.80 + 0.26 * absf(cos(1.5 * w_ + y * 2.6))); st.set_uv(Vector2(y, w_ * r)); st.set_uv2(Vector2(0, 1)); st.set_color(Color.WHITE); st.add_vertex(Vector3(cos(w_) * f, y, sin(w_) * f))
	for i in N: for k in M: var q := i * (M + 1) + k; for z in [q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1]: st.add_index(z)
	st.generate_normals(); var n := MeshInstance3D.new(); n.mesh = st.commit(); n.material_override = m; n.position = Vector3(a.x, a.y, 0); n.rotation.z = (b - a).angle() - PI / 2; into.add_child(n)

# ------------------------------------------------------------------ sea, clouds, moon
func _air() -> void:
	var pm := PlaneMesh.new(); pm.size = Vector2(300, 150); pm.subdivide_width = 74; pm.subdivide_depth = 26
	for i in 2:
		var m := ShaderMaterial.new(); m.shader = SEA_; m.set_shader_parameter("grain", grain); m.set_shader_parameter("strokes", STROKES); m.set_shader_parameter("cloud", float(i)); m.render_priority = -60; var n := MeshInstance3D.new(); n.mesh = pm; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.extra_cull_margin = 40.0; add_child(n)
		if i == 0: sea = n; sea_m = m
		else: top_sea = n; top_m = m; m.set_shader_parameter("cool", 0.8)
	puff_m = ShaderMaterial.new(); puff_m.shader = PUFF; puff_m.set_shader_parameter("grain", grain); puff_m.set_shader_parameter("strokes", STROKES); puff_m.render_priority = -50; mats.append(puff_m)
	var L := {}; var x := -90.0
	while x < (760.0 if s.war else 1120.0):
		x += 3.4 + rng.randf() * 3.4; var z := -9.0 - pow(rng.randf(), 0.8) * 62.0; var base: float = s.sea(x); var size := 7.0 + rng.randf() * 9.0 + absf(z) * 0.16; var up := rng.randf(); var y := base - 0.5 + rng.randf() * 3.4 if up < 0.90 else base + 27.0 + rng.randf() * 10.0 + absf(z) * 0.20
		if x > 990.0 and x < 1062.0 and up >= 0.90: y = base + 40.0
		if x < 60.0 and up >= 0.90: continue
		var k := int(floor(x / 60.0)); if not L.has(k): L[k] = []
		L[k].append([Vector3(x, y, z), size, rng.randf(), 0.97])
	for k in L:
		var A: Array = L[k]; A.sort_custom(func(a, b): return a[0].z < b[0].z); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; var q := QuadMesh.new(); q.size = Vector2(2.2, 1.35); mm.mesh = q; mm.instance_count = A.size()
		for i in A.size(): mm.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(A[i][1] * (1.0 if A[i][2] < 0.5 else -1.0), A[i][1], 1)), A[i][0])); mm.set_instance_custom_data(i, Color(A[i][2], A[i][3], 0, 0))
		var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.material_override = puff_m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
	moon = Node3D.new(); add_child(moon); var mo := body("moon", cloth({"lamp_": 1.0}), moon, false); mo.scale = Vector3.ONE * 1.55; mo.rotation.z = -0.35
func _storm_() -> void:
	for i in 2:
		var m := ShaderMaterial.new(); m.shader = STORM; m.set_shader_parameter("grain", grain); m.set_shader_parameter("strokes", STROKES); m.set_shader_parameter("layer", float(i)); m.render_priority = 12 if i == 0 else -45; var q := QuadMesh.new(); q.size = Vector2(62 + 8 * i, 90); var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); storm_.append([n, m])

# ------------------------------------------------------------------ every frame
func follow(c: Vector3) -> void: eye = c
func struck(k: float, _from := INF) -> void: flash = maxf(flash, k)
## a ring of colour goes over the whole sky, and behind it the sky is more awake than before
func bloom(p: Vector2, to: float) -> void: wake_a = lerpf(wake_a, wake_b, clampf(wave / 200.0, 0, 1)); wake_b = to; wave = 0.0; wave_p = p
func far_of(p: Vector2) -> Vector2: return (p - Vector2(eye.x, eye.y)) * (eye.z + 100.0) / maxf(1.0, eye.z)
func tick(dt: float, t: float, aim, held, me: Vector2) -> void:
	time = t; clock_sea += dt; flash = maxf(0.0, flash - dt * 3.2); if wave < 400.0: wave += dt * (60.0 + wave * 1.1)
	for m in mats: m.set_shader_parameter("clock", fmod(clock_sea, 600.0))
	hero_x = me.x; _stars(dt, aim, held, me); _things(dt, me); _whale_t(dt); _storm_t(dt, me); _heart_t(dt)
	var fy: float = w.floor_under(me.x, me.y); var up := me.y - fy; foot.visible = fy > -50 and up < 9.0 and fy > s.sea(me.x) - 1.0; if foot.visible: foot.position = Vector3(me.x, fy + 0.04, 0.1); var q := clampf((up - 0.6) / 8.0, 0, 1); foot.scale = Vector3.ONE * (1.0 + q * 0.9); foot.material_override.set_shader_parameter("power", 0.5 * (1.0 - q * 0.7))
	_wall(dt)
func _wall(_dt: float) -> void:
	var high := smoothstep(26.0, 50.0, eye.y); sea.position = Vector3(eye.x, s.sea(eye.x) - 0.7, -52.0) if s.war else Vector3(eye.x, s.SEA - 0.7, -52.0); sea.visible = high < 0.99 or s.war; top_sea.position = Vector3(eye.x, 50.2, -52.0); top_sea.visible = eye.y > 49.0 and eye.x > 930.0
	moon.position = Vector3(eye.x + 33.0 - clampf(eye.x * 0.012, 0, 12), eye.y + 15.5 + 0.4 * sin(clock_sea * 0.4), -72.0)
	if wall == null: return
	var hor: float = lerpf(s.SEA if not s.war else s.sea(eye.x), 50.2, float(top_sea.visible)) - eye.y; var k := (eye.z + 100.0) / (eye.z + 95.0); wall.set_shader_parameter("horizon", clampf(hor * k * 0.62 - 4.0, -30.0, -2.0)); wall.set_shader_parameter("clock", fmod(clock_sea, 600.0)); wall.set_shader_parameter("wake_a", wake_a); wall.set_shader_parameter("wake_b", wake_b); wall.set_shader_parameter("wave", wave); wall.set_shader_parameter("wave_at", far_of(wave_p)); wall.set_shader_parameter("theft", theft); wall.set_shader_parameter("free_", 0.62 * clampf(free_t / 1.5, 0, 1) if free_t >= 0 else 0.0)
	var g: float = eye.x - s.storm.x if s.storm.on else 99.0; chase = move_toward(chase, 1.0 if s.storm.on and not s.war and free_t < 0 else 0.0, _dt * 0.45); wall.set_shader_parameter("chase", chase); wall.set_shader_parameter("edge", lerpf(-30.0, -72.0, clampf((g - 14.0) / 34.0, 0, 1))); wall.set_shader_parameter("flash", flash)
	var mp := Vector2(moon.position.x - eye.x, moon.position.y - eye.y) * (eye.z + 100.0) / (eye.z + 72.0); wall.set_shader_parameter("moon", mp)
	var wk := lerpf(wake_a, wake_b, clampf(wave / 90.0, 0, 1)); alive = wk
	for m in [sea_m, top_m, puff_m]: m.set_shader_parameter("clock", fmod(clock_sea, 600.0)); m.set_shader_parameter("wake", wk); for c in ["low_", "disc", "mid", "far"]: var v = wall.get_shader_parameter(c); if v != null: m.set_shader_parameter(c, v)
	for m in [sea_m, top_m]: m.set_shader_parameter("chase", chase); m.set_shader_parameter("edge", wall.get_shader_parameter("edge")); m.set_shader_parameter("moon_x", mp.x); m.set_shader_parameter("stir", stir)
	stir.z += _dt * 16.0; stir.w = maxf(0.0, stir.w - _dt * 0.55)
func splash(x: float) -> void: stir = Vector4(x, 0.0, 1.0, 1.0)
func _stars(dt: float, aim, held, me: Vector2) -> void:
	for e in stars_:
		var q = e.q; e.n.visible = absf(q.an.p.x - me.x) < 46.0 or s.over; if not e.n.visible: continue
		if q.lit and e.k == 0.0: e.pop = 0.0
		e.k = move_toward(e.k, 1.0 if q.lit else 0.0, dt * 5.0); e.pop += dt; var hot := 1.0 if q.an == held else 0.5 if q.an == aim else 0.0; var beat := 1.0 + 0.05 * sin(clock_sea * 3.0 + q.i)
		e.b.rotation.z = clock_sea * (0.15 + 0.5 * e.k) + q.i; e.b.scale = Vector3.ONE * (0.78 + 0.16 * e.k + 0.14 * hot + 0.9 * exp(-e.pop * 5.0) * float(q.lit)) * beat; e.m.set_shader_parameter("tint", Color("BFD2FF").lerp(Color("FFFFFF"), 0.5 * hot).lerp(GOLD, e.k)); e.m.set_shader_parameter("hot", 0.30 + 0.45 * hot + 0.25 * e.k + 1.2 * exp(-e.pop * 4.0) * float(q.lit))
		var g: ShaderMaterial = e.a.material_override; g.set_shader_parameter("color", Color("9CB4FF").lerp(GOLD, e.k)); g.set_shader_parameter("power", (0.34 + 0.16 * e.k + 0.20 * hot) * beat + 1.6 * exp(-e.pop * 3.5) * float(q.lit)); e.a.scale = Vector3.ONE * (0.75 + 0.5 * e.k + 1.8 * exp(-e.pop * 3.0) * float(q.lit))
		if e.cage and not q.cage and e.cage.visible: e.cage.visible = false; if marks: marks.debris(q.an.p, 9, 9, Color(0.14, 0.12, 0.30), 0.5, Vector2.ZERO, 0.3)
		if e.cage and q.cage: e.cage.visible = true; e.cage.rotation = Vector3(0, clock_sea * 0.4, 0.06 * sin(clock_sea * 1.4 + q.i))
	var a = held if held and not held.foe else aim; ring.visible = a != null and a.on and free_t < 0 and not (a.kind == "crow"); if ring.visible: ring.position = Vector3(a.p.x, a.p.y, 0.1); ring.scale = Vector3.ONE * (1.18 if a == held else 1.45 + 0.10 * sin(clock_sea * 7.0))
	var im: ImmediateMesh = links_n.mesh; im.clear_surfaces()
	for l in links:
		l[2] = move_toward(l[2], 1.0 if l[0].lit and l[1].lit else 0.0, dt * 2.6); if l[2] <= 0.0 or absf(l[0].an.p.x - me.x) > 70.0: continue
		var a0: Vector2 = l[0].an.p; var b0: Vector2 = a0.lerp(l[1].an.p, l[2]); var P := []; for i in 5: P.append(a0.lerp(b0, i / 4.0))
		var full: bool = s.whole[l[0].g]; ribbon(im, P, func(_u): return 0.95 if full else 0.62, Color(1.0, 0.70, 0.24, 1.0 if full else 0.8), links_m)
	# comets
	for e in comet_:
		var c = e.c; var an = c.an; e.n.visible = c.st != "out" and absf(an.p.x - me.x) < 60.0; e.n.position = Vector3(an.p.x, an.p.y, 0); e.b.rotation.z += dt * (1.0 if c.st == "wait" else 9.0); e.m.set_shader_parameter("hot", 0.5); e.b.scale = Vector3.ONE * (0.85 + 0.08 * sin(clock_sea * 5.0))
		if c.st == "go":
			e.P.append(an.p)
			if e.P.size() > 60: e.P.pop_front()
		else:
			for k in 2: if e.P.size(): e.P.pop_front()
		var ti: ImmediateMesh = e.tail.mesh; ti.clear_surfaces(); if e.P.size() > 3: _tail(ti, e.P, e.tm)
		var wi: ImmediateMesh = e.way.mesh; wi.clear_surfaces()
		if c.st == "wait" and absf(c.a.x - me.x) < 34.0: var P := []; for i in 25: P.append(c.at(i / 24.0)); ribbon(wi, P, func(_u): return 0.22, Color("FFE9B0"), e.wm)
func _tail(im: ImmediateMesh, P: Array, m: Material) -> void:
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, m); var n := P.size()
	for i in n:
		var u := i / float(n - 1); var d: Vector2 = (P[mini(n - 1, i + 1)] - P[maxi(0, i - 1)]).normalized(); var q := Vector2(-d.y, d.x) * (0.5 + 1.9 * u); var c := Color("FF5AA0").lerp(Color("FFE7A0"), u)
		for k in 2: im.surface_set_color(c); im.surface_set_uv(Vector2(u, k)); var a: Vector2 = P[i] + q * (1.0 if k == 0 else -1.0); im.surface_add_vertex(Vector3(a.x, a.y, 0))
	im.surface_end()
func _things(dt: float, me: Vector2) -> void:
	for i in s.sheets.size():
		var h = s.sheets[i]; var n: Node3D = sheet_[i][0]; n.visible = h.st != "gone"; n.position.y = h.s.r.end.y + (0.05 * sin(clock_sea * 40.0) if h.st == "shake" else 0.10 * sin(clock_sea * 1.3 + i)); sheet_[i][1] = lerpf(sheet_[i][1], 1.0 if h.st in ["shake", "sink"] else 0.0, 1 - exp(-8 * dt)); n.scale.y = 1.0 + 0.8 * sheet_[i][1]
	for e in crow_: e.c = e.c if e.c in s.crows else null; e.n.visible = e.c != null
	for c in s.crows: if not crow_.any(func(e): return e.c == c): for e in crow_: if e.c == null: e.c = c; e.n.visible = true; e.turn = 0.0; break
	for e in crow_:
		if e.c == null: continue
		var c = e.c; var tell: bool = c.st == "tell"; e.n.position = Vector3(c.p.x, c.p.y, 0.3); var d: Vector2 = c.d if c.st == "dive" else Vector2(me.x - c.p.x, (me.y - c.p.y) * 0.35); var left := d.x <= 0.0; e.turn = lerpf(e.turn, (Vector2(-d.x, -d.y).angle() if left else Vector2(d.x, d.y).angle()) if c.st == "dive" else 0.0, 1 - exp(-12 * dt)); e.n.rotation = Vector3(0.45, 0.0 if left else PI, e.turn if left else e.turn); e.n.scale = Vector3.ONE * (1.15 + (0.22 * sin(c.t * 34.0) if tell else 0.0))
		e.m.set_shader_parameter("rate", 4.0 if c.st == "dive" else 16.0 if tell else 9.0); e.m.set_shader_parameter("swing", 0.25 if c.st == "dive" else 1.0); e.m.set_shader_parameter("hot", 1.2 if tell or c.st == "dive" else 0.15); e.m.set_shader_parameter("tint", Color(1, 1, 1).lerp(Color(3.0, 0.7, 0.9), 0.7 if tell else 0.0)); e.a.material_override.set_shader_parameter("power", 0.9 if tell else 0.55 if c.st == "dive" else 0.12)
	for i in hook_.size():
		var h = s.hooks[i]; var n: Node3D = hook_[i]; n.visible = absf(h.x - me.x) < 34.0 and s.whale.st in ["ride", "call", "leap"] and s.whale.dived; if not n.visible: continue
		var base: float = s.whale.back(); var low: bool = h.k == "low"; var rise := smoothstep(30.0, 17.0, h.x - me.x); n.position = Vector3(h.x, base + 1.3 - (1.0 - rise) * 9.0 if low else base + 2.0 + (1.0 - rise) * 9.0, 0.0); n.rotation.z = 0.05 * sin(clock_sea * 3.0 + i); n.material_override.set_shader_parameter("hot", 0.45 + 0.35 * sin(clock_sea * 12.0) if h.st == "tell" else 0.1)
	for i in bolt_.size():
		var im: ImmediateMesh = bolt_[i][0].mesh; im.clear_surfaces(); if i >= s.bolts.size(): continue
		var b = s.bolts[i]; var y0: float = b.y; var P := []; for k in 9: P.append(Vector2(b.x, y0 + k * 4.5))
		if b.st == "hit": ribbon(im, P, func(_u): return 2.2, Color("D9B8FF"), bolt_[i][1]); ribbon(im, P, func(_u): return 0.9, Color("FFFFFF"), bolt_[i][1])
		else: var u: float = clampf(b.t / s.N.bolt_tell[s.hard()], 0, 1); ribbon(im, P, func(_u): return 0.35 + 0.75 * u, Color(1.0, 0.25, 0.45, 0.35 + 0.65 * u), bolt_[i][2]); var R := []; for k in 9: R.append(Vector2(b.x - 1.3 + 2.6 * k / 8.0, y0 + 0.12)); ribbon(im, R, func(_u): return 0.30, Color(1.0, 0.2, 0.35, 0.5 + 0.5 * sin(b.t * 24.0)), links_m)
func _whale_t(dt: float) -> void:
	var o = s.whale; whale.visible = o.st != "hid" and o.st != "bye"; whale.position = Vector3(o.x, o.back(), 0.0); var pitch := 0.0
	match o.st:
		"dive": pitch = -0.10 * smoothstep(0.0, 0.8, o.t)
		"rise", "come": pitch = 0.16 * (1.0 - smoothstep(0.0, 1.4, o.t))
		"leap": pitch = 0.20 * sin(clampf(o.t / 1.05, 0, 1) * PI)
		"fall": pitch = -0.35 * smoothstep(0.0, 1.0, o.t)
	whale.rotation.z = lerpf(whale.rotation.z, pitch, 1 - exp(-6 * dt)); whale_m.set_shader_parameter("lit", lerpf(float(whale_m.get_shader_parameter("lit")), 1.0 if o.aboard or o.st in ["leap", "call"] else 0.35, 1 - exp(-2.5 * dt))); whale_m.set_shader_parameter("rate", 1.7)
	if whale.rotation.z != 0.0: whale.position.y -= tan(whale.rotation.z) * clampf(hero_x - o.x, 8.0, 40.0) * (1.0 if o.st in ["ride", "call", "rise", "leap", "come"] else 0.0)      # it turns under his feet, never through them
	if free_t >= 1.1:      # it comes once more, far behind, and leaps over the moon
		var u := (free_t - 1.1) / 5.6; whale.visible = u < 1.0; whale.position = Vector3(944.0 + 112.0 * u, 34.0 + 42.0 * sin(clampf(u, 0, 1) * PI), -24.0); whale.rotation.z = cos(clampf(u, 0, 1) * PI) * 0.62; whale_m.set_shader_parameter("lit", 1.0)
	elif free_t < 0 and absf(whale.rotation.z) > 0.6: whale.rotation.z = 0.0
func _storm_t(_dt: float, me: Vector2) -> void:
	var on: bool = s.storm.on; var g: float = me.x - s.storm.x; for i in 2:
		var n: MeshInstance3D = storm_[i][0]; var m: ShaderMaterial = storm_[i][1]; n.visible = on and free_t < 0 and eye.z > 6.0 and is_finite(g) and g < 70.0; if not n.visible: continue
		var z := 2.4 if i == 0 else -7.0; var k := (eye.z - z) / eye.z; var x: float = eye.x + (s.storm.x - eye.x) * k; n.position = Vector3(x + 5.5 - (31.0 + 4.0 * i), eye.y, z); m.set_shader_parameter("flash", flash); m.set_shader_parameter("clock", fmod(clock_sea, 600.0)); m.set_shader_parameter("near_", smoothstep(18.0, 4.0, g))
func _heart_t(dt: float) -> void:
	var near: bool = eye.x > 930.0; heart.visible = near; for e in knot_: e.n.visible = near
	if not near: return
	var n: int = s.cuts(); var k := n / 3.0; var beat := 1.0 + (0.05 + 0.05 * k) * pow(maxf(0.0, sin(clock_sea * (3.0 + 2.0 * k))), 4.0); var b: Node3D = heart.get_node("b"); b.rotation.z = sin(clock_sea * 0.6) * 0.06; heart_m.set_shader_parameter("hot", 0.05 + 0.35 * k + (0.9 if free_t >= 0 else 0.0)); heart_m.set_shader_parameter("tint", Color("FFB84A").lerp(Color("FFDE70"), k)); if free_t >= 0: free_t += dt; heart.position.y = s.HEART.y + 1.0 + 16.0 * smoothstep(0.2, 2.6, free_t); beat *= 1.0 + 0.7 * smoothstep(0.0, 1.2, free_t)
	b.scale = Vector3(4.4, 4.4, 3.0) * beat
	for e in knot_: var q = e.k; e.on.visible = not q.cut; e.off.visible = q.cut and free_t < 0; e.n.position.x = sin(clock_sea * 60.0) * maxf(0.0, 0.35 - q.t) * 0.7
var marks = null; var hero_x := 0.0
