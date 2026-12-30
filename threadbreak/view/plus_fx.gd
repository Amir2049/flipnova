extends Node3D
# PAINT+, what flies when something happens: splinters of what was really hit (porcelain, wood, gold, cloth), rings and strokes of a brush, beads of light that run down the thread, his two scarf tails and the stroke he leaves behind him. Everything is made once and used again.
const Kit := preload("res://view/kit.gd"); const WAVE := preload("res://shaders/plus_wave.gdshader"); const BRUSH := preload("res://shaders/cine_brush.gdshader"); const T := preload("res://sim/tune.gd")
const N := 20; const KIND := {"porcelain": 7, "wood": 3, "gold": 6, "cloth": 8}; const FLAT := Vector3(-PI / 2, 0, 0); const GOLD := Color("FFC65A"); const LIGHT := Color("BFF3FA"); const CREAM := Color("FFF1D2")
# what each thing is made of: [kind, how many, how fast]
const MADE := {"ball_hit": [["wood", 10, 12.0], ["porcelain", 6, 10.0], ["cloth", 3, 7.0]], "bungee": [["wood", 10, 10.0], ["gold", 6, 11.0]], "hooked": [["wood", 6, 10.0], ["cloth", 4, 7.0]], "torn": [["wood", 8, 9.0], ["gold", 4, 9.0]], "frayed": [["cloth", 12, 9.0], ["gold", 6, 10.0]], "clash": [["wood", 10, 11.0], ["porcelain", 8, 10.0], ["cloth", 4, 7.0]], "drive_in": [["wood", 14, 13.0], ["porcelain", 6, 10.0]], "knot_off": [["gold", 12, 13.0], ["cloth", 10, 9.0], ["porcelain", 8, 11.0]], "strong_smash": [["wood", 9, 10.0]], "stay": [["cloth", 9, 9.0], ["gold", 5, 11.0]], "boss_hit": [["porcelain", 5, 8.0], ["gold", 2, 7.0]], "pup_hit": [["wood", 5, 9.0], ["cloth", 3, 5.0]], "cut_rope": [["cloth", 12, 9.0], ["gold", 9, 12.0], ["porcelain", 9, 10.0]], "bowl": [["wood", 9, 11.0], ["porcelain", 7, 10.0], ["cloth", 4, 7.0]], "smash": [["wood", 14, 11.0]], "shatter": [["wood", 10, 9.0]], "platform_gone": [["wood", 9, 6.0]], "guard": [["gold", 5, 9.0]], "parry": [["gold", 5, 11.0]], "clang": [["gold", 4, 9.0]], "cart_stop": [["gold", 3, 6.0]], "drum": [["wood", 5, 7.0]], "pup_block": [["wood", 3, 7.0]], "thud": [["wood", 5, 6.0]], "clap": [["porcelain", 8, 11.0], ["gold", 4, 9.0]], "boss_die": [["porcelain", 18, 14.0], ["gold", 16, 14.0], ["cloth", 14, 10.0]]}
const RINGS := {"ball_hit": [3.8, GOLD], "bungee": [6.0, GOLD], "hooked": [3.2, GOLD], "frayed": [4.6, GOLD], "clash": [3.6, GOLD], "drive_in": [5.6, GOLD], "knot_off": [7.0, GOLD], "strong_open": [4.4, GOLD], "strong_smash": [4.0, CREAM], "stay": [4.2, GOLD], "boss_hit": [2.6, GOLD], "pup_hit": [2.0, CREAM], "cut_rope": [6.5, GOLD], "bowl": [5.0, GOLD], "guard": [2.8, CREAM], "parry": [3.0, GOLD], "steal": [3.4, GOLD], "clap": [5.0, CREAM], "crash": [5.0, CREAM], "sling": [2.6, GOLD], "break": [4.6, GOLD], "smash": [3.2, CREAM], "boss_die": [9.0, GOLD]}
var m; var air := {}; var waves := []; var next := 0; var beads: MultiMesh; var bead_n: MultiMeshInstance3D; var bead_t := 9.0; var tails := []; var tail_im := ImmediateMesh.new(); var tail_n := MeshInstance3D.new(); var way := []; var way_im := ImmediateMesh.new(); var way_n := MeshInstance3D.new(); var way_m: ShaderMaterial; var most := 1.0; var time := 0.0
func setup(main, mat: Material, grain: Texture2D, ink: Color) -> void:
	m = main
	for k in KIND: var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.mesh = _bit(k); q.instance_count = N; q.visible_instance_count = 0; var n := MultiMeshInstance3D.new(); n.multimesh = q; n.material_override = mat; n.custom_aabb = Kit.EVERYWHERE; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); air[k] = {"mm": q, "all": []}
	for i in 6: var n := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(2, 2); n.mesh = q; var s := ShaderMaterial.new(); s.shader = WAVE; s.set_shader_parameter("grain", grain); s.set_shader_parameter("ink", ink); s.render_priority = 1; n.material_override = s; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visible = false; add_child(n); waves.append({"n": n, "s": s, "t": 9.0, "life": 0.3})
	beads = MultiMesh.new(); beads.transform_format = MultiMesh.TRANSFORM_3D; beads.use_colors = true; var b := QuadMesh.new(); b.size = Vector2.ONE; beads.mesh = b; beads.instance_count = 10; bead_n = MultiMeshInstance3D.new(); bead_n.multimesh = beads; bead_n.material_override = m.bits._mat(true); bead_n.custom_aabb = Kit.EVERYWHERE; bead_n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; bead_n.visible = false; add_child(bead_n)
	for i in 2: var p := []; var o := []; for j in 15: p.append(m.weaver.position); o.append(m.weaver.position)
	for i in 2: tails.append({"p": [], "o": []}); for j in 15: tails[i].p.append(m.weaver.position); tails[i].o.append(m.weaver.position)
	for q in [[tail_n, tail_im], [way_n, way_im]]: q[0].mesh = q[1]; q[0].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; q[0].custom_aabb = Kit.EVERYWHERE; add_child(q[0])
	tail_n.material_override = m.weaver.cloth.material_override; tail_n.layers = 2; tail_n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; way_m = ShaderMaterial.new(); way_m.shader = BRUSH; way_m.set_shader_parameter("grain", grain); way_m.set_shader_parameter("ink", ink); way_m.set_shader_parameter("head", 1.0); way_m.set_shader_parameter("tail", -0.1); way_n.material_override = way_m
## the shape of a splinter says what it was: a chip, a sliver, a stud, a rag
func _bit(k: String) -> ArrayMesh:
	var P: Array = {"porcelain": [Vector2(-0.16, -0.10), Vector2(0.14, -0.16), Vector2(0.20, 0.06), Vector2(-0.02, 0.18)], "wood": [Vector2(-0.30, -0.035), Vector2(0.20, -0.06), Vector2(0.34, 0.02), Vector2(-0.22, 0.05)], "gold": [Vector2(-0.10, -0.06), Vector2(0.0, -0.12), Vector2(0.10, -0.06), Vector2(0.10, 0.06), Vector2(0.0, 0.12), Vector2(-0.10, 0.06)], "cloth": [Vector2(-0.24, -0.10), Vector2(0.10, -0.13), Vector2(0.26, -0.02), Vector2(0.06, 0.12), Vector2(-0.18, 0.08)]}[k]
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var d := 0.012 if k == "cloth" else 0.045; var n := P.size(); st.set_uv(Vector2((KIND[k] + 0.5) / 16.0, 0.6)); st.set_color(Color(0, 0, 0, 1))
	for s in [1.0, -1.0]: for i in range(1, n - 1): st.set_normal(Vector3(0, 0, s)); for v in ([P[0], P[i], P[i + 1]] if s < 0 else [P[0], P[i + 1], P[i]]): st.add_vertex(Vector3(v.x, v.y, d * s))
	for i in n: var a: Vector2 = P[i]; var b: Vector2 = P[(i + 1) % n]; var o := Vector2(b.y - a.y, a.x - b.x).normalized(); st.set_normal(Vector3(o.x, o.y, 0)); for v in [[a, d], [b, d], [b, -d], [a, d], [b, -d], [a, -d]]: st.add_vertex(Vector3(v[0].x, v[0].y, v[1]))
	return st.commit()
func first(at: Vector3) -> void:
	for k in air: air[k].mm.visible_instance_count = 1; air[k].mm.set_instance_transform(0, Transform3D(Basis.from_scale(Vector3.ONE * 0.05), at))
	for i in beads.instance_count: beads.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.05), at)); beads.set_instance_color(i, Color(0, 0, 0))
	for q in waves: q.n.position = at; q.n.scale = Vector3.ONE * 0.05; q.t = 0.0; q.life = 0.2
func throw(k: String, p: Vector2, n: int, speed: float, d := Vector2.ZERO) -> void:
	var a: Array = air[k].all
	for i in int(ceil(n * most)):
		if a.size() >= N: a.pop_front()
		a.append({"p": Vector3(p.x, p.y, 0.7 + randf() * 0.5), "v": Vector3(randf_range(-1, 1) + d.x * 0.9, randf_range(-0.2, 1.2) + d.y * 0.5, randf_range(-0.2, 0.7)) * speed * (0.4 + randf() * 0.8), "r": Vector3(randf() * 6, randf() * 6, randf() * 6), "w": Vector3(randf_range(-9, 9), randf_range(-9, 9), randf_range(-9, 9)), "t": 0.0, "life": 0.8 + randf() * 0.7, "s": 0.7 + randf() * 0.9, "low": m.weaver.low if absf(p.x - m.pl.p.x) < 6 else -999.0})
func wave(p: Vector2, r: float, c: Color, kind := 0.0, life := 0.34, flat := false) -> void:
	var q: Dictionary = waves[next]; next = (next + 1) % waves.size(); q.t = 0.0; q.life = life; q.n.position = Vector3(p.x, p.y + (0.05 if flat else 0.0), 0.0 if flat else 0.9); q.n.rotation = FLAT if flat else Vector3.ZERO; q.n.scale = Vector3.ONE * r; q.s.set_shader_parameter("tint", c); q.s.set_shader_parameter("kind", kind); q.s.set_shader_parameter("seed", randf()); q.s.set_shader_parameter("u", 0.0); q.n.visible = true
func event(e: Dictionary) -> void:
	var p: Vector2 = e.get("p", m.pl.p); var d = e.get("d", Vector2.ZERO); if not d is Vector2: d = Vector2(float(d), 0)
	var hard: bool = e.get("heavy", false) or e.get("last", false); if p.distance_to(m.pl.p) > 34: return
	if e.type in ["smash", "platform_gone"] and e.has("s"): p = e.s.r.get_center()
	if MADE.has(e.type) and not (e.type == "clang" and randf() < 0.3): for q in MADE[e.type]: throw(q[0], p, q[1] * (2 if hard else 1), q[2], d)
	if RINGS.has(e.type) and (hard or not e.type in ["boss_hit", "pup_hit"]): wave(p, RINGS[e.type][0], RINGS[e.type][1])
	match e.type:
		"catch", "wrist", "held": var a = e.get("a", m.pl.a); if a is Object and a: wave(a.p, 1.9, LIGHT, 1.0, 0.26); bead_t = 0.0
		"dash": wave(p - d * 0.6, 1.7, LIGHT, 1.0, 0.22)
		"land": if e.speed > 0.75: wave(Vector2(p.x, m.weaver.low), 2.6 * minf(1.5, e.speed), CREAM, 0.0, 0.36, true)
		"stomp", "clap", "thud": wave(Vector2(p.x, maxf(p.y - 1.0, m.weaver.low)), 5.0, CREAM, 0.0, 0.45, true)
func _process(dt: float) -> void:
	if m.paused: return
	time += dt; dt = minf(dt, 0.05)
	for k in air:
		var a: Array = air[k].all; var mm: MultiMesh = air[k].mm; var soft: bool = k == "cloth"; for i in range(a.size() - 1, -1, -1): a[i].t += dt; if a[i].t > a[i].life: a.remove_at(i)
		mm.visible_instance_count = a.size()
		for i in a.size():
			var q: Dictionary = a[i]; q.v.y -= (9.0 if soft else 30.0) * dt; if soft: q.v *= 1.0 - 2.4 * dt
			q.p += q.v * dt; q.r += q.w * dt; if q.p.y < q.low + 0.06 and q.v.y < 0: q.p.y = q.low + 0.06; q.v = Vector3(q.v.x * 0.5, -q.v.y * 0.35, q.v.z * 0.5); q.w *= 0.4
			mm.set_instance_transform(i, Transform3D(Basis.from_euler(q.r) * Basis.from_scale(Vector3.ONE * q.s * minf(1.0, (q.life - q.t) * 5.0)), q.p))
	for q in waves: if q.n.visible: q.t += dt; q.n.visible = q.t < q.life; q.s.set_shader_parameter("u", minf(1.0, q.t / q.life))
	_beads(dt); _tails(dt); _way(dt)
## light runs from the ring into his hand: once when it takes hold, and all the time when it is worth letting go
func _beads(dt: float) -> void:
	bead_t += dt; var pl = m.pl; bead_n.visible = pl.a != null and not pl.dead; if not bead_n.visible: return
	var h: Vector3 = m.weaver.hand; var a := Vector3(pl.a.p.x, pl.a.p.y, 0.5); var ripe: float = smoothstep(0.55, 0.9, pl.ripe()); var fast := clampf(pl.speed() / 22.0, 0, 1)
	for i in 10:
		var u := fposmod(time * (0.9 + 1.6 * fast) + i / 10.0, 1.0); var on: float = maxf(ripe, 0.35 * fast); if bead_t < 0.35: u = clampf(bead_t / 0.35 * 1.5 - i * 0.055, 0, 1); on = 1.0 if u > 0 and u < 1 else 0.0
		beads.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * (0.24 + 0.20 * ripe) * sin(u * PI)), a.lerp(h, u) + Vector3(0, 0, 0.3))); beads.set_instance_color(i, (LIGHT.lerp(GOLD, ripe)) * on)
## two tails of one scarf: points that keep their distance and are blown by his own speed. They lie down when he stands, crack when he turns
func _tails(dt: float) -> void:
	var y = m.weaver; tail_im.clear_surfaces(); if m.pl.dead or not y.visible or dt <= 0: return
	var face := -1.0 if cos(y.turn) < 0 else 1.0; var at: Vector3 = y.head.global_position + Vector3(-0.20 * face, -0.24, 0.02); var v: Vector2 = m.pl.v; var low: float = y.low + 0.06
	var sail: float = y.sail_k if "sail_k" in y else 0.0; if sail > 0.05: _canopy(y, sail)
	for i in 2:
		if i == 0 and sail > 0.6: continue      # that one is over his head
		var P: Array = tails[i].p; var O: Array = tails[i].o; var n := P.size(); var seg := 0.185 if i == 0 else 0.150; if P[0].distance_to(at) > 5.0: for j in n: P[j] = at + Vector3(-face * j * seg, 0, 0); O[j] = P[j]
		P[0] = at + Vector3(0, -0.05 * i, 0.10 - 0.22 * i); O[0] = P[0]; var fast := clampf(v.length() / 14.0, 0, 1)
		for j in range(1, n):
			var u := j / float(n - 1); var q: Vector3 = P[j]; var gust := Vector3(-face * 3.0, -9.0 + 6.0 * fast, 0) + Vector3(-v.x, -v.y, 0) * 0.65 + Vector3(sin(time * 6.1 - j * 0.75 + i * 2.0) * (2.0 + 5.0 * fast), cos(time * 7.3 - j * 0.85 + i) * (3.0 + 9.0 * fast) * u, sin(time * 4.7 - j * 0.6 + i * 1.3) * 4.0)
			P[j] = q + (q - O[j]).limit_length(0.6) * (1.0 - 2.2 * dt) * 0.96 + gust * dt * dt * 4.0; O[j] = q
		for r in 3: for j in range(1, n): var d: Vector3 = P[j] - P[j - 1]; var l := d.length(); if l > 0.001: P[j] = P[j - 1] + d / l * lerpf(l, seg, 0.9) if l > seg else P[j]
		tail_im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for j in n:
			var u := j / float(n - 1); P[j].y = maxf(P[j].y, low); var d: Vector3 = P[mini(j + 1, n - 1)] - P[maxi(j - 1, 0)]; var side := Vector3(-d.y, d.x, 0.5 * sin(time * 5.0 - j * 0.7)); side = side.normalized() * ((0.135 if i == 0 else 0.10) * (0.75 + 0.55 * u) * (1.0 + 0.12 * sin(j * 1.4 - time * 7.0))); var nn := Vector3(0.25 * sin(j * 1.1 - time * 6.0), 0.35, 1).normalized()
			for s in [1.0, -1.0]: tail_im.surface_set_normal(nn); tail_im.surface_set_uv(Vector2(u, 0.5 + 0.5 * s)); tail_im.surface_set_color(Color(0, 0, 0, 1)); tail_im.surface_add_vertex(P[j] + side * s)
		tail_im.surface_end()
## his scarf held at both ends over his head and full of wind (12.1)
func _canopy(y, k: float) -> void:
	var n := 17; var a: Vector3 = y.hand if y.hand.x < y.hand_n.x else y.hand_n; var b: Vector3 = y.hand_n if y.hand.x < y.hand_n.x else y.hand; var mid := (a + b) / 2.0; tail_im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in n:
		var u := i / float(n - 1); var s := u * 2.0 - 1.0; var arch := sqrt(maxf(0.0, 1.0 - s * s)); var top := Vector3(mid.x + s * 1.35 * k, mid.y + (0.15 + 0.85 * arch) * k + 0.035 * sin(time * 23.0 + i * 0.9), mid.z)
		var p: Vector3 = a.lerp(b, u).lerp(top, smoothstep(0.0, 0.16, u) * smoothstep(1.0, 0.84, u)); var h := Vector3(0.06 * s, 0.30, 0.55) * (0.30 + 0.70 * arch) * k
		for q in [1.0, -1.0]: tail_im.surface_set_normal(Vector3(s * 0.5, 0.55, 0.7).normalized()); tail_im.surface_set_uv(Vector2(0.08 + 0.84 * u, 0.5 + 0.5 * q)); tail_im.surface_set_color(Color(0, 0, 0, 1)); tail_im.surface_add_vertex(p + h * q)
	tail_im.surface_end()
## where he came from: one dry stroke, as long as he is quick
func _way(dt: float) -> void:
	var pl = m.pl; var fast: float = smoothstep(13.0, 24.0, pl.speed()) if m.smears() and not pl.dead else 0.0; way.push_front([Vector3(m.weaver.position.x, m.weaver.position.y + 0.05, -0.35), fast]); if way.size() > 18 or (way.size() > 1 and way[0][0].distance_to(way[1][0]) > 3.0): way.resize(1 if way[0][0].distance_to(way[1][0]) > 3.0 else 18)
	way_im.clear_surfaces(); var top := 0.0; for q in way: top = maxf(top, q[1])
	if way.size() < 4 or top < 0.03: return
	way_m.set_shader_parameter("tint", m.Yarn.tone(pl.flow)); way_m.set_shader_parameter("fade", top * 0.8); way_im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); var n := way.size()
	for i in n: var u := 1.0 - i / float(n - 1); var d: Vector3 = way[maxi(i - 1, 0)][0] - way[mini(i + 1, n - 1)][0]; var s: Vector3 = Vector3(-d.y, d.x, 0).normalized() * 0.42 * u * way[i][1]; way_im.surface_set_uv(Vector2(u, 1)); way_im.surface_add_vertex(way[i][0] + s); way_im.surface_set_uv(Vector2(u, 0.25)); way_im.surface_add_vertex(way[i][0] - s)
	way_im.surface_end()
