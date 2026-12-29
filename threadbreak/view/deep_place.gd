extends Node3D
# THE THIRD SIDE, seen (9.0): the fight of sim/deep.gd from behind him. His plane stays z 0, what is ahead lies at -z: a tube of towers that point inwards from all sides, one light at its end; or paper, a giant of ink and the blade one runs on. Only reads.
const Kit := preload("res://view/kit.gd"); const SKY_ := preload("res://shaders/deep_sky.gdshader"); const LINE_ := preload("res://shaders/deep_line.gdshader"); const TUBE := preload("res://shaders/rift_tube.gdshader"); const INK := preload("res://shaders/ink.gdshader"); const Giant := preload("res://view/giant.gd"); const T := preload("res://sim/tune.gd")
const LEN := 300.0; const ROWS := 25; const EACH := 7; const RED := Color("FF2440"); const CYAN := Color("22D8F0"); const HOOPS := 5; const BARS := 6; const DASHES := 70
## what view/hero.gd asks of somebody who is played, filled from the real one: forward is his x here
class Stand:
	var p := Vector2.ZERO; var v := Vector2.ZERO; var face := 1.0; var ground := false; var hit_t := -1.0; var id := ""; var serial := 0; var hit_dir := Vector2.RIGHT; var lift_t := 0.0; var stun := 0.0; var wv := {"q": null, "reeling": false, "W": {"slow": 1.0}}; var wind := -1.0; var parry_t := 0.0; var a = null; var zip_t := 0.0; var zip_d := Vector2.RIGHT; var dash_t := 0.0; var dash_v := Vector2.RIGHT; var line = null; var dead := false; var safe := 0.0; var hearts := 1; var most := 1; var up := 1.0
	func _up() -> float: return up
var P; var s; var D; var tall := []; var mm := {}; var cloth_: ShaderMaterial; var whole := []; var tube := Node3D.new(); var sky: MeshInstance3D; var sky_m := ShaderMaterial.new(); var bars := []; var bar_m := []; var hoops := []; var lines_ := []; var im := ImmediateMesh.new(); var dash := MultiMesh.new(); var dash_m := StandardMaterial3D.new(); var giant; var blade: MeshInstance3D; var blade_m: ShaderMaterial; var bits_ := MultiMesh.new(); var bits_m: ShaderMaterial; var bit_at := []; var dash_at := []
var stand := Stand.new(); var clock := 0.0; var on := false; var yaw := 0.0; var roll := 0.0; var kick := 0.0; var flash := 0.0; var hurt := 0.0; var struck_t := 9.0; var torn := 0.0; var bz := 0.0; var bank := 0.0; var ink := false; var run_ := 0.0; var him_z := 0.0
func build(place) -> void:
	P = place; s = P.s; D = s.deep; var rng := RandomNumberGenerator.new(); rng.seed = 77; add_child(tube)
	cloth_ = P.rcloth({"lit": 0.9, "tube": LEN * 0.95})
	whole = [cloth_.duplicate(), cloth_.duplicate()]; for i in 2: whole[i].shader = P.Real.WHOLE; whole[i].render_priority = i + 1; P.two_m.append(whole[i])      # the near ones first, then the far: what is hidden is not painted
	cloth_.render_priority = 3
	for k in 18: mm[k] = P._mm("tower%d" % (k % 6), 90, [cloth_, whole[0], whole[1]][k / 6]); var o: Node = P.get_child(P.get_child_count() - 1); o.reparent(tube, false)
	for r in ROWS:
		var a0 := rng.randf() * TAU; for j in EACH:
			var k: int = [0, 1, 4, 5, 4, 3, 0, 2][rng.randi() % 8]; var a := a0 + TAU * (j + rng.randf_range(-0.28, 0.28)) / EACH; tall.append({"k": k, "a": a, "z": (r + rng.randf_range(-0.4, 0.4)) * LEN / ROWS, "s": rng.randf_range(0.55, 0.95), "gap": rng.randf_range(0.0, 9.0), "tilt": rng.randf_range(-0.16, 0.16), "x": (1.0 if rng.randf() < 0.5 else -1.0) * (24.0 + 80.0 * rng.randf() * rng.randf()), "top": rng.randf_range(-30.0, 6.0), "t": -1.0, "n": Vector2.UP, "off": 0.0})
	tall.sort_custom(func(a_, b_): return a_.z < b_.z)
	sky = MeshInstance3D.new(); var sp := SphereMesh.new(); sp.radius = 392.0; sp.height = 784.0; sp.radial_segments = 24; sp.rings = 12; sky.mesh = sp; sky_m.shader = SKY_; sky_m.set_shader_parameter("strokes", P.STROKES); sky_m.render_priority = -100; sky.material_override = sky_m; sky.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(sky)
	for i in BARS: var m: ShaderMaterial = P.rcloth({"lit": 0.9, "tint": Color(1.0, 0.62, 0.70)}); bar_m.append(m); var n: MeshInstance3D = P.body("tower4", m, self, false); n.visible = false; bars.append(n)
	for i in HOOPS:
		var n := Node3D.new(); add_child(n); for q in [[0.86, 1.14, Color("0C1A5A"), 18], [0.92, 1.08, Color("6CF4FF"), 19]]: var g: MeshInstance3D = P._torus(q[0], q[1], q[2]); g.reparent(n, false); g.visible = true; g.material_override.render_priority = q[3]; g.material_override.no_depth_test = true
		n.visible = false; hoops.append(n)
	for k in 4: var m := ShaderMaterial.new(); m.shader = LINE_; m.set_shader_parameter("kind", k); m.render_priority = 14 + k; lines_.append(m); P.mats.append(m)
	var l := MeshInstance3D.new(); l.mesh = im; l.custom_aabb = Kit.EVERYWHERE.grow(400.0); l.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(l)
	var bx := BoxMesh.new(); bx.size = Vector3(0.045, 0.045, 7.0); dash.transform_format = MultiMesh.TRANSFORM_3D; dash.mesh = bx; dash.instance_count = DASHES; dash.visible_instance_count = 0; dash_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; dash_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; dash_m.disable_fog = true; var dn := MultiMeshInstance3D.new(); dn.multimesh = dash; dn.material_override = dash_m; dn.custom_aabb = Kit.EVERYWHERE.grow(400.0); dn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(dn)
	for i in DASHES: var a := rng.randf() * TAU; var r := rng.randf_range(6.0, 15.0); dash_at.append(Vector3(cos(a) * r * 1.35, sin(a) * r, rng.randf() * 170.0))
	bits_m = _ink(1.0, 1.0); bits_.transform_format = MultiMesh.TRANSFORM_3D; bits_.mesh = P.kitm["shard1"]; bits_.instance_count = 40; bits_.visible_instance_count = 0; var bn := MultiMeshInstance3D.new(); bn.multimesh = bits_; bn.material_override = bits_m; bn.custom_aabb = Kit.EVERYWHERE.grow(400.0); bn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(bn)
	for i in 40: bit_at.append([Vector3((1.0 if i % 2 else -1.0) * rng.randf_range(9.0, 46.0), rng.randf_range(-16.0, 24.0), rng.randf() * 260.0), rng.randf() * TAU, rng.randf_range(0.4, 1.8)])
	giant = Giant.new(); add_child(giant); giant.visible = false; _blade_()
func _ink(white: float, dense: float) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = INK; m.set_shader_parameter("strokes", P.STROKES); m.set_shader_parameter("white", white); m.set_shader_parameter("dense", dense); return m
## his blade: a hollow-ground bar with a point, 12 m wide, its flat side up. UV: across, and metres along
func _blade_() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var n := 30; var L := 240.0; var row := func(i: int) -> Array: var y := -16.0 + L * i / n; var k := clampf((y + 16.0) / 22.0, 0.0, 1.0); var w := 6.4 * sqrt(k) + 0.02; return [Vector3(-w, -0.55, -y), Vector3(-w * 0.86, 0, -y), Vector3(w * 0.86, 0, -y), Vector3(w, -0.55, -y), Vector3(0, -2.2, -y)]
	for i in n:
		var a: Array = row.call(i); var b: Array = row.call(i + 1); for j in 5:
			var j2 := (j + 1) % 5; var U := [0.0, 0.07, 0.93, 1.0, 0.5]; for q in [[a[j], U[j], i], [b[j], U[j], i + 1], [b[j2], U[j2], i + 1], [a[j], U[j], i], [b[j2], U[j2], i + 1], [a[j2], U[j2], i]]: st.set_uv(Vector2(q[1], -16.0 + L * q[2] / n)); st.set_smooth_group(-1); st.add_vertex(q[0])
	st.generate_normals(); blade = MeshInstance3D.new(); blade.mesh = st.commit(); blade_m = _ink(0.0, 1.0); blade_m.set_shader_parameter("flat_", 1.0); blade_m.set_shader_parameter("fade", 230.0); blade.material_override = blade_m; blade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; blade.visible = false; add_child(blade)

# ------------------------------------------------------------------ who is seen how
func fresh() -> void: roll = 0.0; kick = 0.0; flash = 0.0; hurt = 0.0; struck_t = 9.0; torn = 0.0; bz = 0.0; for q in tall: q.t = -1.0
## a point at depth z, moved along the ray of the eye into his plane: rings, words and signs of the side view stand right on it
func flat(p: Vector2, z: float, eye: Vector3) -> Vector2: var k := eye.z / maxf(1.0, eye.z - z); return Vector2(eye.x, eye.y).lerp(p, k)
## he, turned into the depth. Returns whom view/hero.gd should play
func turn(body, pl, dt: float):
	var side: bool = s.clash_t >= 0.0 or s.rain_t >= 0.0; yaw = lerpf(yaw, 0.0 if side else 1.0, 1.0 - exp(-18.0 * dt)); bank = lerpf(bank, clampf(-pl.v.x * 0.034, -0.75, 0.75) if D.k == "fly" else clampf(-pl.v.x * 0.016, -0.3, 0.3), 1.0 - exp(-9.0 * dt)); body.basis = Basis(Vector3.BACK, bank * yaw) * Basis(Vector3.UP, PI / 2 * yaw); body.base_z = bz; body.deep = D.speed * 0.5 + (0.0 if D.k == "fly" else 6.0)
	if side and yaw < 0.5: return pl
	var q := stand; q.p = pl.p; q.stun = pl.stun; q.dead = pl.dead; q.safe = pl.safe; q.hearts = pl.hearts; q.most = pl.most; q.hit_t = pl.hit_t; q.id = pl.id; q.serial = pl.serial; q.up = pl._up() if pl.id != "" else 1.0; q.face = 1.0; q.hit_dir = Vector2(1, 0); q.dash_t = pl.dash_t; q.dash_v = Vector2.RIGHT; q.zip_t = 0.0; q.lift_t = 0.0
	if D.k == "fly": q.v = Vector2(16.0, pl.v.y * 0.4); q.ground = false; q.zip_t = 0.0 if s.f and D.hz < 6.0 else 1.0; q.zip_d = Vector2(1.0, clampf(pl.v.y * 0.03 - 0.05, -0.6, 0.6))
	else:
		q.v = Vector2(D.speed * 0.62, pl.v.y); q.ground = pl.ground; if D.st == "leap": q.ground = false; q.zip_t = 1.0; q.zip_d = Vector2(1.0, 0.45)
		if D.st == "hurl": q.ground = false; q.v = Vector2(-4.0, 4.0); q.stun = 1.0 if D.t < 1.5 else 0.0; if D.t > 1.5: q.v = Vector2(9.0, -9.0)
	return q
func leave(body) -> void: if body.deep != 0.0: body.basis = Basis.IDENTITY; body.base_z = 0.0; body.deep = 0.0; yaw = 0.0; bank = 0.0
func turn_him(him) -> void:
	if not on:
		if him.deep != 0.0: him.basis = Basis.IDENTITY; him.scale = Vector3.ONE; him.base_z = 0.0; him.deep = 0.0; him.size_ = 1.0
		return
	var big := 1.0 + clampf(D.hz, 0.0, 60.0) * 0.055 if D.k == "fly" else 1.0; him.basis = Basis(Vector3.UP, -PI / 2 * yaw) * Basis.from_scale(Vector3.ONE * big); him.base_z = him_z; him.deep = 0.001; him.size_ = big

# ------------------------------------------------------------------ every frame
func tick(dt: float, eye: Vector3) -> void:
	on = D.on; visible = on; clock += dt; kick = maxf(0.0, kick - dt * 1.6); bz = 0.0 if D.k != "run" else -5.0 * smoothstep(0.4, 1.0, D.t / D.M.leap) if D.st == "leap" else -5.0 * maxf(0.0, 1.0 - D.t / 0.9) if D.st == "hurl" else 0.0; flash = maxf(0.0, flash - dt * 2.4); hurt = maxf(0.0, hurt - dt * 1.4); struck_t += dt; him_z = -D.hz - 1.2 if D.k == "fly" else 0.0; im.clear_surfaces()
	if not on: for k in mm: mm[k].visible_instance_count = 0
	if not on: giant.show_big(0.0, clock, Vector3.ZERO, "hold", 0.0, 0.0, 0.0, false); return
	ink = D.k == "run"; run_ = D.run; roll = (0.30 * sin(D.run * 0.0021) + 0.16 * sin(D.run * 0.0053)) if not ink else 0.0; tube.position = Vector3(D.O.x, D.O.y, 0); tube.rotation.z = roll
	sky.position = eye; sky_m.set_shader_parameter("clock", fmod(D.run * 0.011 + clock * 0.10, 600.0) if not ink else fmod(clock, 600.0)); sky_m.set_shader_parameter("ink", 1.0 if ink else 0.0); sky_m.set_shader_parameter("roll", -roll); sky_m.set_shader_parameter("flash", flash); sky_m.set_shader_parameter("heat", maxf(hurt, 0.5 if s.him.st == "rush" else 0.0)); sky_m.set_shader_parameter("torn", torn)
	var far_: float = (LEN * 0.8 if s.act.get("k", "") != "paper" else lerpf(LEN * 0.8, 14.0, smoothstep(1.1, 2.2, s.act.t))) if not ink else 190.0; for m in [cloth_] + whole: m.set_shader_parameter("ink", 1.0 if ink else 0.0); m.set_shader_parameter("tube", far_); m.set_shader_parameter("clock", fmod(clock, 100.0))
	for m in bar_m: m.set_shader_parameter("ink", 1.0 if ink else 0.0); m.set_shader_parameter("tube", 260.0)
	_towers(dt); _bars(); _hoops(); _dashes(eye); _giant(dt, eye); bits_m.set_shader_parameter("clock", fmod(clock, 100.0)); bits_.visible_instance_count = 40 if ink else 0
	if ink: for i in 40: var q = bit_at[i]; var a: float = q[1] + clock * 0.7; bits_.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(a, a * 0.7, a * 1.3)).scaled(Vector3(q[2], q[2] * 1.2, 0.05)), Vector3(D.O.x + q[0].x, D.O.y + q[0].y + sin(a) * 1.5, 12.0 - fposmod(q[0].z - D.run * 1.0 - clock * 4.0, 260.0))))
## a line of his hits towers too: the nearest ahead fall apart. n at most
func cut(n: int, d: Vector2) -> void:
	var L := []; for q in tall: var z := fposmod(q.z - run_, LEN); if q.t < 0.0 and z > 40.0 and z < 120.0: L.append([z, q])
	L.sort_custom(func(a, b): return a[0] < b[0]); for i in mini(n, L.size()): var q = L[i * 2 % L.size()][1]; q.t = -0.03 * i; q.n = Vector2.UP.rotated(clampf(d.angle_to(Vector2.RIGHT) * 0.3, -0.5, 0.5)); q.off = q.n.y * P.kitm["tower%d" % q.k].get_aabb().size.y * 0.72; if q.t >= 0.0: q.t = 0.001
func _towers(dt: float) -> void:
	var n := {}; for k in mm: n[k] = 0
	var back_ := 16.0 if s.act.get("k", "") != "third" else 80.0      # while it turns one sees along it: towers behind him too
	var go := fposmod(run_ * (1.0 if not ink else 1.6) - back_ + 16.0, LEN); var first := 0; while first < tall.size() and tall[first].z < go: first += 1
	for i_ in tall.size():
		var q = tall[(first + i_) % tall.size()]; var z := back_ - fposmod(q.z - go, LEN); var h: float = P.kitm["tower%d" % q.k].get_aabb().size.y * q.s; var b: Basis; var p: Vector3
		if ink: if absf(q.x) < 20.0 or z < -190.0: continue
		if ink: b = Basis(Vector3.BACK, q.tilt * 0.6).scaled(Vector3.ONE * q.s * 1.25); p = Vector3(q.x, q.top - h * 1.25, z)
		else: var c := Vector2(cos(q.a), sin(q.a)); var r: float = Vector2(c.x * (15.5 + q.gap), c.y * (11.5 + q.gap * 0.8)).length() + h; p = Vector3(c.x * r, c.y * r, z); b = Basis(Vector3.BACK, q.a + PI / 2 + q.tilt).scaled(Vector3.ONE * q.s)
		var w_: int = q.k if q.t > 0.0 else q.k + (6 if z > -70.0 else 12); var m: MultiMesh = mm[w_]; if n[w_] >= 88: continue
		if q.t < 0.0 and q.t > -0.9: q.t = minf(q.t + dt, 0.001) if q.t + dt >= 0.0 else q.t + dt
		if q.t <= 0.0: m.set_instance_transform(n[w_], Transform3D(b, p)); n[w_] += 1; continue
		q.t += dt; if q.t > 3.2 or z > back_ - 2.0: q.t = -1.0
		var hot := maxf(0.12, 1.6 * exp(-q.t * 0.8)); m.set_instance_transform(n[q.k], Transform3D(b, p)); m.set_instance_custom_data(n[q.k], Color(-q.n.x, -q.n.y, -q.off, hot)); n[q.k] += 1; var u: float = q.t; var in_: Vector3 = b.y.normalized(); m.set_instance_transform(n[q.k], Transform3D(Basis(Vector3.BACK, 0.5 * u * signf(q.tilt)) * b, p + in_ * (1.0 + 5.0 * u) + b.x.normalized() * 3.0 * u)); m.set_instance_custom_data(n[q.k], Color(q.n.x, q.n.y, q.off, hot)); n[q.k] += 1
	for k in mm: mm[k].visible_instance_count = n[k]
## a band across his way: middle c, along d, half as wide as w, at depth z
func band(c: Vector2, d: Vector2, l: float, w: float, z: float, col: Color, kind: int) -> void:
	var n := Vector2(-d.y, d.x) * w; var a := c - d * l; var b := c + d * l; im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, lines_[kind]); for q in [[a + n, 0.0, 0.0], [a - n, 0.0, 1.0], [b + n, 2.0 * l, 0.0], [b - n, 2.0 * l, 1.0]]: im.surface_set_color(col); im.surface_set_uv(Vector2(q[1], q[2])); im.surface_add_vertex(Vector3(q[0].x, q[0].y, z))
	im.surface_end()
func _bars() -> void:
	var used := 0; var clear: bool = s.act.is_empty()
	for c in (s.lines if clear else []):
		var u := clampf(c.t / c.for_, 0, 1) if c.st == "tell" else 1.0; var z: float = -D.depth(c); var l := 26.0
		if c.k == "bar":
			if used < BARS and z < 30.0: var n: MeshInstance3D = bars[used]; used += 1; n.visible = true; var sc := 0.55; n.transform = Transform3D(Basis(Vector3.BACK, Vector2(c.d).angle() - PI / 2).scaled(Vector3(sc * 1.02, sc, sc)), Vector3(c.p.x - c.d.x * 21.0, c.p.y - c.d.y * 21.0, z - 2.5)); bar_m[used - 1].set_shader_parameter("hot", 0.10 + 0.35 * u)
			if c.st == "tell": band(c.p, c.d, l, c.wide, 0.0, Color(RED, 0.35 + 0.65 * u), 2)
			continue
		if c.st == "tell": band(c.p, c.d, l, 0.22 + 0.10 * u, 0.0, Color(RED, 0.45 + 0.55 * u), 0)
		if z < 9.0: band(c.p, c.d, 40.0, 0.55 + 0.5 * u, z, RED, 1)
	for i in range(used, BARS): bars[i].visible = false
	for e in P.slashes: var u: float = e[2] / 0.30; if u < 1.0: band(e[0], e[1], 40.0, 0.9 * pow(1.0 - u, 1.7) + 0.03, 1.0, Color(RED, 1.0 - u), 1)
	if s.knot_t >= 0.0 or s.ball_t >= 0.0: pass
func _hoops() -> void:
	for i in HOOPS:
		var n: Node3D = hoops[i]; var clear: bool = i < D.rings.size() and s.act.is_empty() and D.k == "fly"; n.visible = clear; if not clear: continue
		var q = D.rings[i]; n.position = Vector3(q.p.x, q.p.y, -q.left * D.M.speed); n.scale = Vector3.ONE * 2.4; n.rotation.z = clock * 2.0
func _dashes(eye: Vector3) -> void:
	var k: float = clampf((D.speed - 30.0) / 60.0, 0.12, 1.6) if not ink else 0.55 + 0.02 * D.boost; dash.visible_instance_count = DASHES; dash_m.albedo_color = Color(1.0, 0.92, 1.0, clampf(0.34 * k, 0.0, 0.62)) if not ink else Color(0.05, 0.04, 0.09, 0.55); var long: float = 0.6 + 0.9 * k
	for i in DASHES: var q: Vector3 = dash_at[i]; dash.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(1, 1, long)), Vector3(eye.x + q.x, (eye.y if not ink else maxf(eye.y, D.O.y + 4.0)) + q.y, 14.0 - fposmod(q.z - (run_ * 1.35 if not ink else run_ * 2.2), 170.0))))
func _giant(dt: float, _eye: Vector3) -> void:
	blade.visible = ink; if not ink: giant.show_big(0.0, clock, Vector3.ZERO, "hold", 0.0, 0.0, 0.0, false); return
	var run: float = D.run; blade.position = Vector3(D.O.x, D.O.y, run); blade.scale = Vector3(1, 1, (D.LONG[mini(D.n, 2)] + 6.0) / 224.0); blade.rotation.z = 0.012 * sin(clock * 0.8); blade.visible = torn < 0.35; blade_m.set_shader_parameter("clock", fmod(clock, 100.0)); blade_m.set_shader_parameter("way", 0.0); var far: float = -D.hz - 5.0; var up_ := 0.0
	if s.act.get("k", "") == "paper": var v: float = s.act.t - s.turn_at(); up_ = -34.0 * (1.0 - smoothstep(1.15, 1.75, v)); far = lerpf(-24.0, far, smoothstep(2.55, 3.7, v))      # he comes up out of the paper right before one's eyes, and only then steps back
	var near_: float = smoothstep(0.1, 0.9, D.t / D.M.leap) if D.st == "leap" else maxf(0.0, 1.0 - D.t / 0.9) if D.st == "hurl" else 0.0; giant.show_big(dt, clock, Vector3(D.O.x + [1.9, -1.9, 0.0][clampi(D.eyes - (1 if D.st == "hurl" else 0), 0, 2)] * near_, D.O.y - 36.6 - 1.6 * near_ + up_, far), "fall" if torn > 0.0 else "struck" if struck_t < 1.1 else "hold", D.eyes / 3.0, torn, maxf(0.0, 0.8 - struck_t * 3.0), true)
	sky_m.set_shader_parameter("head", Vector2(0.0, 0.07)); sky_m.set_shader_parameter("big", clampf(13.5 / maxf(20.0, D.hz + 14.0), 0.12, 0.62))
## behind the curtain: each thing once
func show_all(c: Vector2, ink_: bool) -> void:
	on = true; visible = true; for k in 4: band(c, Vector2.RIGHT, 6.0, 0.5, -3.0 - k, RED, k)
	for m in [cloth_] + bar_m: m.set_shader_parameter("ink", 1.0 if ink_ else 0.0)
	for k in mm: mm[k].visible_instance_count = 1; mm[k].set_instance_transform(0, Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * 0.2), Vector3(k * 4.0 - 10.0, 0, -8.0)))
	tube.position = Vector3(c.x, c.y, 0); giant.show_big(0.01, clock, Vector3(c.x, c.y - 45.0, -60.0), "hold", 0.5, 0.0, 0.0, true); blade.visible = true; blade.position = Vector3(c.x, c.y - 4.0, 0); for n in bars + hoops: n.visible = true; n.position = Vector3(c.x, c.y, -10.0)
	dash.visible_instance_count = 2; dash.set_instance_transform(0, Transform3D(Basis.IDENTITY, Vector3(c.x, c.y, -5))); bits_.visible_instance_count = 1; bits_.set_instance_transform(0, Transform3D(Basis.IDENTITY, Vector3(c.x + 3, c.y, -5))); sky.position = Vector3(c.x, c.y, 30)
