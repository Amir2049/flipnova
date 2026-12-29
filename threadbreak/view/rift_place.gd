extends "res://view/war_place.gd"
# The picture of THE DUEL (sim/duel.gd): a city whose towers he cuts in two (hollow models, shaders/rift_cloth.gdshader), pieces of it that fall, two worlds with a border between them, the lines, the clash, the knot, and SEVER himself (view/sever.gd). Models: tools/blender/rift.py, sever.py. Only reads.
const RIFT := preload("res://models/rift.glb"); const CLOTH2 := preload("res://shaders/rift_cloth.gdshader"); const LINE2 := preload("res://shaders/rift_line.gdshader"); const FLOOR := preload("res://shaders/rift_floor.gdshader"); const Sever := preload("res://view/sever.gd"); const Real := preload("res://view/real.gd"); const WHITE := Color(1.0, 0.95, 0.93)
var him; var tower := {}; var tall := []; var roof_ := []; var chunk_ := []; var shard := []; var hang_: MultiMesh; var post_: MultiMesh; var beam_: MultiMesh; var hang_at := []; var post_at := []; var ground: MeshInstance3D; var floor_m: ShaderMaterial; var cloth_m := {}; var two_m := []
var slashes := []; var scars := []; var cut_im := ImmediateMesh.new(); var line_m := []; var beat: MeshInstance3D; var beat_m: StandardMaterial3D; var rush_ := 0.0; var pulse := 0.0; var moon_cut := 0.0; var sewn_ := 0.0; var hit_at := Vector3(0, 0, 99); var orbit := 0.0; var knot_k := 0.0; var loom_w := 0.0; var felled := 0.0; var last_at := -1; var show_him := true; var ball: MeshInstance3D; var poster_ := false; var scar_a := []; var far_a := []; var clash_k := 0.0; var weave := 0.0; const DeepPlace := preload("res://view/deep_place.gd"); var deep; const WayPlace := preload("res://view/way_place.gd"); var way_
func build(world: World, _mood := 0) -> void:
	w = world; s = w.sky; rng.seed = 31; grain = _grain(); _light(); road = null; foot = blob(Vector2(1.7, 1.2), 0.42); var src: Node = RIFT.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): kitm[String(n.name)] = n.mesh
	for k in 6: kitm["tower%d" % k] = Real.tower(k)
	src.free(); for i in 6: scar_a.append(Vector4.ZERO); far_a.append(Vector4.ZERO)
	_city_(); _roofs(); _worlds_(); _lines_(); _red_(); him = Sever.new(); him.grain_ = grain; him.arm = s.arm; add_child(him); deep = DeepPlace.new(); add_child(deep); deep.build(self); way_ = WayPlace.new(); add_child(way_); way_.build(self); for k in 6: _more(k)
## the towers he stands on came after the crowd was counted
func _more(k: int) -> void: var mm: MultiMesh = tower[k]; mm.instance_count = 0; mm.instance_count = 2 * tall.size(); mm.visible_instance_count = 0
func weather() -> Vector3: return way_.mood()
func rcloth(o := {}) -> ShaderMaterial: var m := cloth(o); m.shader = Real.REAL; Real.skin(m, grain); two_m.append(m); return m
func _mm(name_: String, n: int, m: Material, shadow := false) -> MultiMesh:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = kitm[name_]; mm.instance_count = n; mm.visible_instance_count = 0; for i in n: mm.set_instance_custom_data(i, Color(0, 0, 0, 0)); mm.set_instance_color(i, Color.WHITE)
	var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = m; o.custom_aabb = Kit.EVERYWHERE.grow(100.0); if not shadow: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(o); return mm

# ------------------------------------------------------------------ the city: three rows behind the roofs. A tower is drawn twice, one half each, once it is cut
func _city_() -> void:
	var m := rcloth({"lit": 0.8, "mist": 0.62, "crowd": 1.0}); cloth_m["tower"] = m; var H := [66.0, 53.0, 62.0, 44.0, 73.0, 32.0]
	for r in [[-27.0, 27.0, -13.0, 0.0, 0.9], [-52.0, 27.0, -9.0, 9.0, 1.0], [-98.0, 31.0, -4.0, 25.0, 1.3], [-172.0, 42.0, 6.0, 54.0, 1.8]]:      # four rows; between them one sees the sky
		var x: float = -820.0 + r[1] * rng.randf(); while x < 210.0:
			var k := rng.randi() % 6; var sc: float = r[4] * (0.9 + 0.25 * rng.randf()); var top := rng.randf_range(r[2], r[3]); tall.append({"k": k, "p": Vector3(x, top - H[k] * sc, r[0] - rng.randf() * 6.0), "s": sc, "h": H[k] * sc, "cut": false}); x += r[1] * (0.75 + 0.6 * rng.randf())
	for i in 16: var k := rng.randi() % 6; tall.append({"k": k, "p": Vector3(188.0 + i * 6.4, rng.randf() * 170.0, -24.0 - rng.randf() * 34.0), "s": 0.8 + 0.5 * rng.randf(), "h": H[k], "cut": false, "fall": true, "a": rng.randf_range(-0.7, 0.7), "va": rng.randf_range(-0.12, 0.12)})      # in THE FALL they pass by
	for q in tall: q["c"] = Color(rng.randf_range(0.2, 0.75), pow(rng.randf(), 1.6) * 0.8, rng.randf(), rng.randf()); q["n"] = Vector2.UP; q["off"] = 0.0; q["t"] = -1.0; q["w"] = 0.0
	for k in 6: tower[k] = _mm("tower%d" % k, 2 * tall.size(), m)
	for i in 3: shard.append(_mm("shard%d" % i, 26, m))
## a line through his plane, as it is seen from here, goes through the city too. n towers at most; all = the whole skyline
func cut_city(p: Vector2, d: Vector2, most: int, all := false) -> int:
	var L := []; var nrm := Vector2(-d.y, d.x); if nrm.y < 0.0: nrm = -nrm
	for q in tall:
		if q.cut or q.has("fall") or q.has("keep") or absf(q.p.x - eye.x) > 70.0 - q.p.z * 0.9: continue
		var k: float = (eye.z - q.p.z) / maxf(1.0, eye.z); var a := Vector2(eye.x, eye.y) + (p - Vector2(eye.x, eye.y)) * k; var lp: Vector2 = (a - Vector2(q.p.x, q.p.y)) / q.s; var off := nrm.dot(lp); var y_: float = off / nrm.y if absf(nrm.y) > 0.05 else -1.0; var full: float = q.h / q.s
		if all: if y_ < full * 0.2 or y_ > full * 0.97: off = nrm.dot(Vector2(0, full * (0.62 + 0.2 * rng.randf()))); y_ = 1.0
		if not all and absf(nrm.y) > 0.3 and (y_ < full * 0.35 or y_ > full * 0.96): continue
		if not all and absf(nrm.y) <= 0.3 and absf(off) > 3.2: continue
		L.append([a.distance_to(Vector2(q.p.x, q.p.y + q.h * 0.8)), q, off])
	L.sort_custom(func(a, b): return a[0] < b[0]); if L.size() > most: L.resize(most)
	for e in L: var q = e[1]; q.cut = true; q.n = nrm; q.off = e[2]; q.t = 0.0; q.w = e[0] / (150.0 if all else 260.0); q["d"] = Vector2(nrm.y, -nrm.x) * (1.0 if (nrm.y * -nrm.x) != 0.0 else 1.0); if q.d.y > 0.0: q.d = -q.d
	return L.size()
## it is over: the city stands again, sewn
var home_x := 0.0
func home() -> bool: return s.over and free_t > 2.2
func _sew_city() -> void:
	home_x = clampf(me_.x, 606.0, 634.0); cloth_m.tower.set_shader_parameter("mend", 1.0); show_him = false
	for q in tall: if not q.has("fall"): var a := rng.randf_range(-0.5, 0.5); q.cut = true; q.n = Vector2(-sin(a), cos(a)); q.off = q.n.y * q.h / q.s * rng.randf_range(0.55, 0.85); q.d = Vector2(cos(a), sin(a)) * (-1.0 if a > 0.0 else 1.0); q.w = rng.randf() * 1.2; q.t = 3.2 + rng.randf() * 1.4
	roof_[4].position = Vector3(home_x + 1.0, 0, 0)
func _towers(dt: float) -> void:
	var n := [0, 0, 0, 0, 0, 0]; var here: int = s.at; var fall: bool = here == 1; var dx := home_x - 45.0 if home() else 0.0; if here >= 2 and not home():
		for k in 6: tower[k].visible_instance_count = 0
		for m in shard: m.visible_instance_count = 0
		return
	for q in tall:
		if q.has("fall") != fall: continue
		var P: Vector3 = q.p + Vector3(dx, 0, 0); var b := Basis.IDENTITY
		if fall: P.y = fposmod(q.p.y + rush_ * (0.42 + 0.2 * sin(q.p.x)), 190.0) - 130.0 + eye.y; b = Basis(Vector3.BACK, q.a + q.va * clock_sea)
		elif absf(P.x - eye.x) > 40.0 + (eye.z - q.p.z) * 0.80: continue
		var k: int = q.k; var mm: MultiMesh = tower[k]; mm.set_instance_color(n[k], q.c); if q.cut: mm.set_instance_color(n[k] + 1, q.c)
		b = b.scaled(Vector3.ONE * q.s)
		if q.cut: q.t += dt if dx == 0.0 else -dt * 1.15
		var t: float = q.t - q.w; if dx != 0.0: t = maxf(t, 0.0) if t > -1.8 else -9.0
		if not q.cut or t < 0.0: mm.set_instance_transform(n[k], Transform3D(b, P)); mm.set_instance_custom_data(n[k], Color(0, 0, 0, 0)); n[k] += 1; continue
		var hot := maxf(0.10, 1.5 * exp(-t * 0.8)) if dx == 0.0 else 1.3; mm.set_instance_transform(n[k], Transform3D(b, P)); mm.set_instance_custom_data(n[k], Color(-q.n.x, -q.n.y, -q.off, hot)); n[k] += 1; if t > 7.0: continue
		var u := maxf(0.0, t - 0.10); var sl := 0.5 * minf(1.0, t * (14.0 if dx == 0.0 else 3.0)) + 1.5 * u * u; var side_ := signf(q.d.x) if absf(q.d.x) > 0.02 else 1.0; var turn := side_ * -0.035 * u * u; var pv: Vector3 = Vector3(q.n.x, q.n.y, 0) * q.off * q.s; var o: Vector3 = Vector3(q.d.x, q.d.y, 0) * sl * (0.7 + 0.25 * q.s) + Vector3(0, -0.9 * maxf(0.0, u - 1.0) * maxf(0.0, u - 1.0), 0.0); var r := Basis(Vector3.BACK, turn)
		mm.set_instance_transform(n[k], Transform3D(r * b, P + pv + o - r * pv)); mm.set_instance_custom_data(n[k], Color(q.n.x, q.n.y, q.off, hot)); n[k] += 1
		if blasts and dt > 0.0 and u < 2.6 and randf() < dt * 5.0: blasts.put(1, P + pv + o * 0.4 + Vector3((randf() - 0.5) * 9.0, 0, 3.0), 2.2 + randf() * 2.4, 1.5, 0.0, 0.0, Vector3(0, 1.2, 0))
	for k in 6: tower[k].visible_instance_count = n[k]
	for i in 3:
		var mm: MultiMesh = shard[i]; mm.visible_instance_count = 26 if fall else 0; if fall: for j in 26: var h := fmod((j * 3 + i) * 0.618, 1.0); var h2 := fmod((j * 5 + i * 2) * 0.414, 1.0); var z := -4.5 - 24.0 * h2 * h2; var k_ := (eye.z - z) / eye.z; var y := fposmod(h * 90.0 + rush_ * (0.8 + 0.6 * h2), 74.0) - 37.0; mm.set_instance_transform(j, Transform3D(Basis.from_euler(Vector3(clock_sea * (h - 0.5) * 2.0, h * 6.0, clock_sea * (h2 - 0.5) * 2.4)).scaled(Vector3.ONE * (0.35 + 0.6 * h)), Vector3(eye.x + (h2 * 9.7 - floorf(h2 * 9.7) - 0.5) * 78.0 * k_, eye.y + y * k_, z)))

# ------------------------------------------------------------------ what one stands on
func _roofs() -> void:
	var m := rcloth({"lit": 0.8, "scars": 1.0}); cloth_m["roof"] = m
	for i in s.floors[0].size(): var r: Rect2 = s.floors[0][i].r; kitm["roof%d" % i] = Real.roof(r.size.x, i + 3); var n := body("roof%d" % i, m); n.position = Vector3(r.get_center().x, r.end.y, 0); roof_.append(n)
	for i in s.pieces.size():
		var r: Rect2 = s.pieces[i].r; kitm["chunk%d" % i] = Real.piece(r.size.x, i); var L := []; for j in 2: var cm := rcloth({"lit": 0.8, "scars": 1.0}); var n := body("chunk%d" % i, cm); n.position = Vector3(r.get_center().x, r.end.y, 0); L.append([n, cm])
		chunk_.append({"c": L, "p": Vector2(r.get_center().x, r.end.y), "t": -1.0, "n": Vector2.UP, "off": 0.0, "back": 9.0})
func split(e: Dictionary) -> void: var q = chunk_[e.i]; var d: Vector2 = e.d; q.n = Vector2(-d.y, d.x); q.off = q.n.dot(e.at - q.p); q.t = 0.0
func piece_back(i: int) -> void: chunk_[i].t = -1.0; chunk_[i].back = 0.0
func _stand(dt: float) -> void:
	for i in chunk_.size(): if chunk_[i].t >= 0.0 and s.pieces[i].on: piece_back(i)      # also when he begins there anew
	for n in roof_: n.visible = (s.at == 0 or home() and n == roof_[4]) and absf(n.position.x - eye.x) < 60.0; if n.visible: n.rotation.z = 0.0
	if felled > 0.0 and s.at == 0: for i in roof_.size(): roof_[i].rotation.z = 0.05 * felled * felled * (1.0 if i % 2 else -1.0)
	for i in chunk_.size():
		var q = chunk_[i]; q.back += dt; var on: bool = s.at == 1; var sway := Vector3(0, 0.10 * sin(clock_sea * 1.6 + i * 1.7), 0); var tilt := 0.018 * sin(clock_sea * 1.1 + i * 2.3); var warn: float = 0.0
		if q.t >= 0.0: q.t += dt
		for j in 2:
			var n: Node3D = q.c[j][0]; var m: ShaderMaterial = q.c[j][1]; n.visible = on and (j == 0 or q.t >= 0.0) and q.t < 3.0; if not n.visible: continue
			if q.t < 0.0: var u := smoothstep(0.0, 1.0, clampf(q.back / 0.8, 0, 1)); m.set_shader_parameter("cutu", Vector4.ZERO); n.position = Vector3(q.p.x, q.p.y - 22.0 * (1.0 - u), 0) + sway; n.rotation = Vector3(0, 0, tilt)
			else:
				var sg := 1.0 if j == 0 else -1.0; var nn: Vector2 = q.n * sg; m.set_shader_parameter("cutu", Vector4(nn.x, nn.y, q.off * sg, 1.4 * exp(-q.t * 0.7))); var u: float = q.t; n.position = Vector3(q.p.x + nn.x * (0.35 + 1.8 * u), q.p.y - 5.0 * u * u, -0.4 * u); n.rotation = Vector3(0.10 * u * sg, 0, -signf(nn.x) * 0.30 * u)

# ------------------------------------------------------------------ two worlds
func _worlds_() -> void:
	var hm := rcloth({"half_": 1.0, "ink": 1.0}); var pm := rcloth({"half_": -1.0, "lit": 0.8}); cloth_m["hang"] = hm; cloth_m["post"] = pm; hang_ = _mm("hang", 34, hm); post_ = _mm("post", 16, pm); beam_ = _mm("beam", 12, pm)
	for i in 34: var z: float = [-9.0, -20.0, -38.0][i % 3]; hang_at.append([Vector3((-26.0 + i * 5.2 + rng.randf() * 3.0) if i % 3 else (-20.0 + i * 5.2), 27.0 + rng.randf() * 9.0 + absf(z) * 0.18, z), rng.randf() * TAU, 0.75 + absf(z) * 0.016])
	for i in 16: post_at.append(Vector3(-34.0 + (i / 2) * 18.0 + (9.0 if i % 2 else 0.0), -0.5, -17.0 if i % 2 == 0 else -36.0))
	ground = MeshInstance3D.new(); var pq := BoxMesh.new(); pq.size = Vector3(240, 5.0, 82.8); ground.mesh = pq; floor_m = ShaderMaterial.new(); floor_m.shader = FLOOR; floor_m.set_shader_parameter("strokes", STROKES); floor_m.set_shader_parameter("grain", grain); ground.material_override = floor_m; ground.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ground.visible = false; add_child(ground)
func _two(_dt: float) -> void:
	var on: bool = s.at == 4; ground.visible = on; hang_.visible_instance_count = 34 if on else 0; post_.visible_instance_count = 16 if on else 0; beam_.visible_instance_count = 12 if on else 0; if not on: return
	var x0 := 600.0; ground.position = Vector3(x0 + 25.0, -2.5, 2.8 - 41.4); var b := border()
	for m in [cloth_m.hang, cloth_m.post, floor_m]: m.set_shader_parameter("border", b)
	floor_m.set_shader_parameter("clock", fmod(clock_sea, 600.0)); floor_m.set_shader_parameter("me", me_); floor_m.set_shader_parameter("pulse", pulse); floor_m.set_shader_parameter("hit", hit_at)
	for i in 34: var q = hang_at[i]; var sw: float = 0.05 * sin(clock_sea * 0.8 + q[1]) + 0.10 * pulse * sin(clock_sea * 9.0 + q[1]); hang_.set_instance_transform(i, Transform3D((Basis(Vector3.BACK, sw) * Basis(Vector3.UP, 0.4 * sin(q[1] + clock_sea * 0.3))).scaled(Vector3.ONE * q[2]), Vector3(x0 + q[0].x, q[0].y - 0.8 * sin(clock_sea * 0.4 + q[1]), q[0].z)))
	for i in 16: var p: Vector3 = post_at[i]; var up := smoothstep(0.0, 1.0, clampf(weave * 1.6 - fmod(i * 0.37, 1.0) * 0.6, 0, 1)); post_.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(1, maxf(0.01, up), 1) * (0.8 if i % 2 == 0 else 1.15)), Vector3(x0 + p.x, p.y, p.z)))
	for i in 12: var row := i % 2; beam_.set_instance_transform(i, Transform3D(Basis(Vector3.RIGHT, clock_sea * 0.8).scaled(Vector3(0.9, 1, 1) if row == 0 else Vector3(0.95, 1.3, 1.3)), Vector3(x0 - 25.0 + (i / 2) * 18.0 + 9.0 * row, (19.0 if row == 0 else 28.0) + 26.0 * (1.0 - smoothstep(0.3, 1.0, weave)), -17.0 if row == 0 else -36.0)))
## where his world begins, in metres of his plane
func border() -> float:
	if s.at == 4: return 620.0 if not s.over else 620.0 + 90.0 * smoothstep(0.2, 2.4, s.end_t)
	return -999.0

# ------------------------------------------------------------------ lines
func _lines_() -> void:
	ring = _torus(1.0, 1.07, CYAN); beat = _torus(0.985, 1.015, Color(1.0, 0.95, 0.86)); beat_m = beat.material_override; no_ring = Node3D.new(); add_child(no_ring); var a := _torus(0.94, 1.16, RED); a.reparent(no_ring, false); a.visible = true
	var b := MeshInstance3D.new(); var q := BoxMesh.new(); q.size = Vector3(2.0, 0.20, 0.12); b.mesh = q; b.rotation.z = 0.78; b.material_override = a.material_override; b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; no_ring.add_child(b)
	for l in [im, cut_im]: var n := MeshInstance3D.new(); n.mesh = l; n.custom_aabb = Kit.EVERYWHERE; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
	aim_m = line_(2, 1.2); glow_m = line_(0, 1.6); aim_m.render_priority = 15; glow_m.render_priority = 16
	for k in 3: var m := ShaderMaterial.new(); m.shader = LINE2; m.set_shader_parameter("kind", k); m.render_priority = 17 + k; mats.append(m); line_m.append(m)
	for i in 2: var tn := MeshInstance3D.new(); tn.mesh = kitm.tower4; tn.material_override = rcloth({"lit": 1.0, "mist": 0.2}); tn.visible = false; tn.custom_aabb = Kit.EVERYWHERE.grow(100.0); add_child(tn); thrown_n.append(tn)
	ball = MeshInstance3D.new(); var sp := SphereMesh.new(); sp.radius = 1.0; sp.height = 2.0; sp.radial_segments = 20; sp.rings = 10; ball.mesh = sp; ball.material_override = cloth({"tint": Color("2B62C8")}); ball.visible = false; add_child(ball)
## where he is seen: in the depth a point of his plane that covers him
func seen(p: Vector2) -> Vector2: return p if not s.deep.on else deep.flat(p, -s.deep.hz - 1.2, eye_now)
var eye_now := Vector3(0, 0, 30)
func slash(p: Vector2, d: Vector2, big_ := false) -> void:
	slashes.append([p, d, 0.0, big_]); scars.push_front([Vector2(-d.y, d.x), p, 0.0]); if scars.size() > 6: scars.resize(6)
func _long(p: Vector2, d: Vector2) -> Array: var c := p + d * (Vector2(eye.x, eye.y) - p).dot(d); return [c - d * 46.0, c - d * 15.0, c + d * 15.0, c + d * 46.0]
func _loop(c: Vector2, r: float, a: float, squash: float, m: Material, wide: float, col: Color, z: float) -> void: var P := []; for i in 25: var t := TAU * i / 24.0; P.append(c + (Vector2(cos(t), sin(t) * squash) * r).rotated(a)); ribbon(cut_im, P, func(_k): return wide, col, m, z)
func _lines(dt: float, me: Vector2, aim, held) -> void:
	im.clear_surfaces(); cut_im.clear_surfaces(); var q: Dictionary = s.marked; var clear: bool = s.act.is_empty() and show_.is_empty() and free_t < 0.0 and not poster_; var on: bool = clear and s.ball_t < 0.0; var red := false; var a = held if held else aim if q.is_empty() or q.red else null
	no_ring.visible = red; ring.visible = on and not red and (not q.is_empty() and not q.red or a != null and a.on); if red: no_ring.position = Vector3(q.p.x, q.p.y, 1.2); no_ring.scale = Vector3.ONE * 1.5
	elif ring.visible: var p: Vector2 = seen(q.p) if held == null and not q.is_empty() and not q.red else a.p; ring.position = Vector3(p.x, p.y, 1.2); ring.scale = Vector3.ONE * (0.55 if s.deep.on else 1.0) * ((1.75 if a == null else 1.1) * (1.06 + 0.06 * sin(clock_sea * 9.0)))
	# the ring that closes: HIT when it is on him
	var g: float = s.ring(); beat.visible = clear and g < 1.2 and g > -0.12; if beat.visible: var leap: bool = s.deep.on and s.deep.st == "leap"; var arm_: bool = s.arm.on() and s.clash_t < 0.0 and s.rain_t < 0.0 and s.him.st != "rush"; var bp: Vector2 = s.clash_mid if s.clash_t >= 0.0 else s.arm.ring_at(m_pl()) if arm_ else seen(s.him.p); var good: bool = g < (s.arm.N.win if arm_ else s.deep.M.eye if leap else s.M.rain_win if s.rain_t >= 0.0 else s.M.win if s.clash_t >= 0.0 else s.M.met)[s.hard()]; beat.position = Vector3(bp.x, bp.y, 1.6); beat.scale = Vector3.ONE * (1.5 + 4.6 * maxf(0.0, g)) * (0.62 if s.deep.on else 1.0); beat_m.albedo_color = (WHITE if not deep.ink else Color("FF2440")) if good else GOLD
	if clear and s.arm.on(): _blades(dt)
	elif red_n[0].visible or s.at > 1: red_im.clear_surfaces(); for n in red_n: n.visible = false
	if clear and not s.deep.on:
		for c in s.lines:
			if c.st == "tell": var u: float = clampf(c.t / c.for_, 0, 1); var L := _long(c.p, c.d); if c.k == "bar": var nn: Vector2 = Vector2(-c.d.y, c.d.x) * c.wide; for z_ in [-1.0, 1.0]: ribbon(cut_im, L.map(func(v): return v + nn * z_), func(_k): return 0.20 + 0.24 * u, Color(1.0, 0.16, 0.27, 0.8 + 0.5 * u), line_m[0], 0.9)
			if c.st == "tell" and c.k != "bar": var u: float = clampf(c.t / c.for_, 0, 1); var L := _long(c.p, c.d); ribbon(cut_im, L, func(_k): return 0.13 + 0.20 * u, Color(1.0, 0.16, 0.27, 0.65 + 0.6 * u), line_m[0], 0.9); if u > 0.72: ribbon(cut_im, L, func(_k): return 0.9 * (u - 0.72), Color(1.0, 0.10, 0.20, 0.7), line_m[1], 0.8)
	for i in range(slashes.size() - 1, -1, -1):
		var e = slashes[i]; e[2] += dt; var u: float = e[2] / (0.30 if not e[3] else 0.7); if u >= 1.0: slashes.remove_at(i); continue
		var k: float = pow(1.0 - u, 1.7); if not s.deep.on: ribbon(cut_im, _long(e[0], e[1]), func(_k): return (0.95 if not e[3] else 2.2) * k + 0.03, Color(1.0, 0.20, 0.30, 0.5 + 0.8 * k), line_m[1], 1.0)
	if s.clash_t >= 0.0: ribbon(cut_im, [me, s.clash_mid, s.him.p], func(k): return 0.10 + 0.24 * sin(k * PI), Color(1.0, 0.85, 0.7, 0.9), line_m[1], 0.6)
	_knot_(dt, me); _streaks(dt); _thrown(dt)
func m_pl(): return s.pl_
## the way of his lunge
func slash_(a: Vector2, b: Vector2) -> void: streaks_.append([a, b, 0.0, true])
## what his body is about to do, on the floor (11.0). Red = do not be there. The frame says where, the filling how soon
var foot_a := 0.0; var red_m: StandardMaterial3D; var red_n := []; var red_im := ImmediateMesh.new()
func _red_() -> void:
	red_m = StandardMaterial3D.new(); red_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; red_m.vertex_color_use_as_albedo = true; red_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; red_m.cull_mode = BaseMaterial3D.CULL_DISABLED; red_m.render_priority = 14
	for a in [0.42, 0.95]: var n := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = 1.0; c.bottom_radius = 1.0; c.height = 0.05; c.radial_segments = 36; c.rings = 1; n.mesh = c; n.material_override = Kit.flat(Color(1.0, 0.10, 0.22), a); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); red_n.append(n)
	var o := MeshInstance3D.new(); o.mesh = red_im; o.custom_aabb = Kit.EVERYWHERE; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)
func _floor_red(x: float, r: float, y: float, u: float, dome: float) -> void:      # a red plate lies on the roof, and it fills from the middle: full = now
	for i in 2: var n: MeshInstance3D = red_n[i]; n.visible = true; var q: float = r * (1.0 if i == 0 else maxf(0.05, u)); n.position = Vector3(x, y + 0.05 + 0.03 * i, 0.4); n.scale = Vector3(q, 1.0, minf(q, 2.6))
	var a := 0.6 + 0.4 * u; for z in [-1.0, 1.0]: ribbon(red_im, [Vector2(x + z * r, y), Vector2(x + z * r, y + 0.9), Vector2(x + z * r, y + 1.8)], func(k): return 0.26 * (1.0 - 0.8 * k), Color(1.0, 0.12, 0.24, a), red_m, 1.0)
	if dome > 0.0: var P := []; for i in 17: var t := PI * i / 16.0; P.append(Vector2(x + cos(t) * r, y + 0.1 + sin(t) * dome)); if i == 16: ribbon(red_im, P, func(_k): return 0.12 + 0.16 * u, Color(1.0, 0.14, 0.25, a), red_m, 0.9)
func _blades(_dt: float) -> void:
	red_im.clear_surfaces(); for n in red_n: n.visible = false
	var A = s.arm; var h = s.him; if h.st == "swing" and A.o.has("red") and A.i < 1: var u: float = clampf(h.t / A.tell, 0, 1); var gy: float = A._ground(h.p.x); _floor_red(h.p.x, A.o.reach, gy, u, A.o.up if A.o.has("round") else 0.0)
	if h.st == "swing" and h.k == "lunge" and A.i < 1: var u: float = clampf(h.t / A.tell, 0, 1); var y: float = h.p.y + 0.2; var L: float = A.o.go * h.face; ribbon(cut_im, [Vector2(h.p.x + h.face, y), Vector2(h.p.x + L * 0.5, y), Vector2(h.p.x + L, y)], func(k): return (0.05 + 0.13 * u) * (1.0 - 0.8 * k), Color(1.0, 0.82, 0.35, 0.35 + 0.5 * u), line_m[0], 0.6)      # gold: it can be met
	for q in A.shards:
		if q.k == "wave" and q.t > A.N.wave_t * 0.6: var P := [Vector2(q.p.x - q.d * 2.6, q.p.y + 0.10), Vector2(q.p.x - q.d * 1.3, q.p.y + 0.30), Vector2(q.p.x - q.d * 0.3, q.p.y + 0.85), Vector2(q.p.x + q.d * 0.35, q.p.y + 1.10), Vector2(q.p.x + q.d * 0.60, q.p.y + 0.80)]; ribbon(red_im, P, func(k): return 0.14 + 0.75 * k * (1.4 - k), Color(1.0, 0.12, 0.24, 1.0), red_m, 1.0); ribbon(red_im, P.map(func(v): return v + Vector2(q.d * 0.16, 0.12)), func(k): return 0.03 + 0.14 * k, Color(1.0, 0.92, 0.94, 1.0), red_m, 1.06)
		if q.k == "half": for i in 2: _loop(q.p, 1.05 - 0.25 * i, clock_sea * -26.0 * q.d, 0.8, line_m[i], 0.16 + 0.10 * i, Color(1.0, 0.25, 0.34, 0.9), 0.6)
	# where there is no floor under him he stands on a line of his own
	var fy: float = w.floor_under(h.p.x, h.p.y + 0.5); foot_a = move_toward(foot_a, 1.0 if A.feet and h.p.y - fy > 2.4 and h.st in ["drift", "swing", "open", "broken", "tell"] else 0.0, 0.12); if foot_a > 0.0: var y: float = h.p.y - 0.80; ribbon(cut_im, [Vector2(h.p.x - 2.4 * foot_a, y), Vector2(h.p.x, y - 0.05), Vector2(h.p.x + 2.4 * foot_a, y)], func(k): return 0.05 + 0.13 * sin(k * PI), Color(1.0, 0.22, 0.32, foot_a), line_m[1], 0.2)
## HE THROWS A TOWER: it comes out of the skyline, turning, top first, and goes down along its line
var thrown := []; var thrown_n := []; const THROWN := 0.46
func throw_tower(e: Dictionary) -> void: var d: Vector2 = e.d if e.d.y > 0.0 else -e.d; thrown.append({"p": e.p, "d": d, "for": e["for"], "t": 0.0, "hit": false}); if thrown.size() > 2: thrown.pop_front()
func _thrown(dt: float) -> void:
	for i in 2:
		var n: MeshInstance3D = thrown_n[i]; n.visible = i < thrown.size() and s.at < 2; if not n.visible: continue
		var q = thrown[i]; q.t += dt; var u: float = q.t / q["for"]; var d: Vector2 = q.d; var way: float; var z := 0.0; var turn := 0.0; if u < 1.0: var k := pow(u, 2.6); way = lerpf(-7.0, 1.5, k) + 5.0 * sin(u * PI); z = lerpf(-44.0, -1.0, smoothstep(0.10, 1.0, u)); turn = 1.5 * (1.0 - smoothstep(0.05, 0.85, u))
		else: way = 1.5 - 95.0 * (q.t - q["for"])
		if u >= 1.0 and not q.hit:
			q.hit = true; var y := -4.0; for r in s.place().floor: if q.p.x > r[0] and q.p.x < r[1]: y = r[2]
			m_hit.call(Vector2(q.p.x + d.x / maxf(0.2, d.y) * (y - q.p.y), y), d)
		n.transform = Transform3D((Basis(Vector3.BACK, atan2(-d.x, d.y) + PI) * Basis(Vector3.RIGHT, turn)).scaled(Vector3.ONE * THROWN), Vector3(q.p.x + d.x * (way + 34.0), q.p.y + d.y * (way + 34.0), z))
	thrown = thrown.filter(func(q): return q.t < q["for"] + 0.9)
var m_hit := func(_p, _d): pass
func _streaks(dt: float) -> void:
	for i in range(streaks_.size() - 1, -1, -1):
		var e = streaks_[i]; e[2] += dt; var u: float = e[2] / 0.24; if u >= 1.0: streaks_.remove_at(i); continue
		var A: Vector2 = e[0].lerp(e[1], smoothstep(0.15, 1.0, u)); if A.distance_to(e[1]) < 0.3: continue
		var P := []; for k in 7: P.append(A.lerp(e[1], k / 6.0))
		ribbon(im, P, func(k): return (0.95 if e[3] else 0.66) * (1.0 - u) * sin(minf(1.0, k * 1.15) * PI * 0.5), Color(1.0, 0.72, 0.22) if e[3] else CYAN, glow_m, -0.25); ribbon(im, P, func(k): return 0.22 * (1.0 - u) * k, Color(1, 1, 1), glow_m, -0.2)
## THE KNOT: all that he has cut, wound into one ball
func _knot_(dt: float, me: Vector2) -> void:
	var on: bool = s.knot_t >= 0.0 or s.ball_t >= 0.0; knot_k = clampf(s.knot_t / s.M.knot_t, 0, 1) if s.knot_t >= 0.0 else knot_k if s.ball_t >= 0.0 else 0.0; ball.visible = on; if not on: return
	orbit += dt * (7.0 + 10.0 * knot_k); var c: Vector2 = s.ball_p; var r := 0.5 + 1.7 * knot_k; ball.position = Vector3(c.x, c.y, -0.3); ball.scale = Vector3.ONE * r; ball.rotation = Vector3(orbit * 0.4, orbit * 0.6, orbit)
	for i in 6: _loop(c, r * (1.02 + 0.05 * (i % 2)), orbit * (0.5 if i % 2 else -0.4) + i * 0.52, 0.10 + 0.17 * i, line_m[2], 0.085, Color(CYAN, 1.1), 0.9)
	if s.knot_t >= 0.0:
		for i in 7:
			var a := orbit * 0.6 + TAU * i / 7.0; var far_ := 13.0 * (1.0 - knot_k) + 2.6; var P := []; for j in 7: var k := j / 6.0; P.append(c + Vector2(cos(a - 1.4 * k), sin(a - 1.4 * k) * 0.7) * far_ * k)
			ribbon(cut_im, P, func(k): return 0.05 + 0.10 * k, Color(CYAN, 0.8), line_m[2], -0.2)
		ribbon(cut_im, [me + Vector2(0, 0.6), me.lerp(c, 0.5) + Vector2(0.3 * sin(orbit * 3.0), 0), c], func(_k): return 0.10, Color(CYAN, 1.2), line_m[2], 0.5)

# ------------------------------------------------------------------ every frame
var me_ := Vector2.ZERO
func fresh() -> void:
	free_t = -1.0; wave = 999.0; streaks_.clear(); thrown.clear(); slashes.clear(); scars.clear(); if blasts: blasts.clear()
	pulse = 0.0; weave = 0.0; felled = 0.0; sewn_ = 0.0; hit_at = Vector3(0, 0, 99); moon_cut = 1.0 if s.at >= 1 else 0.0; show_him = true; poster_ = false; deep.fresh(); if him: him.stand = false; him.reset(Vector3(s.him.p.x, s.him.p.y, 0))
	way_.fresh(); for q in tall: q.cut = false; q.t = -1.0
	cloth_m.tower.set_shader_parameter("mend", 0.0); var r4: Rect2 = s.floors[0][4].r; roof_[4].position = Vector3(r4.get_center().x, r4.end.y, 0)
	for q in chunk_: q.t = -1.0; q.back = 9.0
func tick(dt: float, t: float, aim, held, me: Vector2) -> void:
	time = t; clock_sea += dt; flash = maxf(0.0, flash - dt * 3.2); pulse = maxf(0.0, pulse - dt * 2.2); hit_at.z += dt; me_ = me; hero_x = me.x; rush_ += dt * (34.0 if s.at == 1 else 0.0); weave = move_toward(weave, 1.0 if s.at == 4 else 0.0, dt * 0.9)
	if s.act.get("k", "") == "fall": felled += dt
	for m in mats: m.set_shader_parameter("clock", fmod(clock_sea, 600.0))
	for q in scars: q[2] += dt
	for i in 6:
		var v := Vector4.ZERO; var f_ := Vector4.ZERO; if i < scars.size(): var q = scars[i]; var k := maxf(0.0, 1.0 - q[2] / 2.6); if k > 0.0: v = Vector4(q[0].x, q[0].y, q[0].dot(q[1]), k * k); var z := (eye.z + 100.0) / maxf(1.0, eye.z); f_ = Vector4(q[0].x, q[0].y, q[0].dot(q[1] - Vector2(eye.x, eye.y)) * z, k)
		scar_a[i] = v; far_a[i] = f_
	cloth_m.roof.set_shader_parameter("scar", scar_a); floor_m.set_shader_parameter("scar", scar_a); for q in chunk_: for c in q.c: c[1].set_shader_parameter("scar", scar_a)
	deep.tick(dt, eye_now); _towers(dt); _stand(dt); _two(dt); _lines(dt, me, aim, held); way_.tick(dt); if blasts: blasts.much = 0.5 if s.deep.on else 1.0; blasts.tick(dt)
	var u := clampf((s.clash_t - s.clash_last) / maxf(0.01, s.clash_next - s.clash_last), 0, 1) if s.clash_t >= 0.0 else 0.0; deep.turn_him(him); var there: bool = show_him and s.deep.k != "run"; him.visible = there; if there: him.day(not s.deep.on and s.at < 3); him.dark(s.way.on and s.way.shade); him.show_(dt, t, way_.him(s.him), u, s.whole_)
	else: him.needle.visible = false; him.two.visible = false; him.wheel.visible = false
	var fy: float = w.floor_under(me.x, me.y) if s.deep.k != "run" else s.deep.O.y; var up := me.y - fy; foot.visible = fy > -50 and up < 9.0; if foot.visible: foot.position = Vector3(me.x, fy + 0.04, 0.1); var q := clampf((up - 0.6) / 8.0, 0, 1); foot.scale = Vector3.ONE * (1.0 + q * 0.9); foot.material_override.set_shader_parameter("power", 0.5 * (1.0 - q * 0.7))
	if free_t >= 0.0:
		var was := home(); free_t += dt; sewn_ = clampf((free_t - 2.8) / 3.4, 0, 1); if home() and not was: _sew_city(); flash = 1.0
	if s.at >= 1: moon_cut = maxf(moon_cut, 1.0)
	_wall(dt)
func _wall(_dt: float) -> void:
	if wall == null: return
	var home: bool = s.over and free_t > 2.2
	wall.set_shader_parameter("ecl", 1.0 if (s.at == 0 or s.at == 4) and not home else 0.0); wall.set_shader_parameter("clock", fmod(clock_sea, 600.0)); wall.set_shader_parameter("ez", eye.z); wall.set_shader_parameter("worlds", 1.0 if s.at == 4 and not home else 0.0); wall.set_shader_parameter("border", border()); wall.set_shader_parameter("drop", 1.0 if s.at == 1 else 0.0); wall.set_shader_parameter("rush", fmod(rush_, 4000.0)); wall.set_shader_parameter("moon_cut", moon_cut); wall.set_shader_parameter("sewn", sewn_); wall.set_shader_parameter("flash", flash); wall.set_shader_parameter("sc", far_a); wall.set_shader_parameter("pulse", pulse)
	if home: ground.visible = false; hang_.visible_instance_count = 0; post_.visible_instance_count = 0; beam_.visible_instance_count = 0
## another place: what lay about in the last one is gone
func fresh_place() -> void:
	slashes.clear(); scars.clear(); streaks_.clear(); thrown.clear(); felled = 0.0; moon_cut = 1.0; if blasts: blasts.clear()
	him.reset(Vector3(s.him.p.x, s.him.p.y, 0)); deep.fresh()
## behind the curtain: each thing once
func show_all(c: Vector2, n: int) -> void:
	for k in 3: ribbon(cut_im, [c + Vector2(-5, k), c + Vector2(0, k), c + Vector2(5, k)], func(_k): return 0.4, RED, line_m[k], 0.9)      # drawn now: what waits for the next frame is behind the next curtain
	ribbon(im, [c + Vector2(-5, 4), c + Vector2(0, 4), c + Vector2(5, 4)], func(_k): return 0.6, CYAN, glow_m, -0.2); ribbon(im, [c + Vector2(-5, 5), c + Vector2(0, 5), c + Vector2(5, 5)], func(_k): return 0.6, CYAN, aim_m, 0.0)
	him.ghosts.leave(RED, 0.42, 0.0); him.ghosts.tick(0.01); for q in [ring, beat, no_ring, ball]: q.position = Vector3(c.x, c.y, 1.0); q.scale = Vector3.ONE * 2.0
	for q in thrown_n: q.visible = true; q.transform = Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * 0.2), Vector3(c.x, c.y - 4.0, -3.0))
	red_im.clear_surfaces(); ribbon(red_im, [c + Vector2(-5, 6), c + Vector2(0, 6), c + Vector2(5, 6)], func(_k): return 0.4, RED, red_m, 1.0); for q in red_n: q.visible = true; q.position = Vector3(c.x, c.y - 2.0, 0.5); q.scale = Vector3(2, 1, 2)
	slash(c, Vector2(0.7, 0.7)); streak(c, c + Vector2(6, 0), true); blasts.boom(c, 3.0, 1.0); blasts.glint(c); beat.visible = true; no_ring.visible = true; ring.visible = true; ball.visible = true; ball.position = Vector3(c.x, c.y, 0); show_him = true; if n in [4, 5]: cut_city(c, Vector2(0.9, 0.3).normalized(), 6)
func splash(_x: float) -> void: pass
func bloom(_p: Vector2, _to: float) -> void: pass
