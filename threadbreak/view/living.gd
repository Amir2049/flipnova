extends Node3D
# THE LIVING THREAD, drawn (4.0): the line to whoever hangs on it, the stitches of the needle, the strings of the puppet that is his, a bracket round the one THREAD would take now. Only reads sim/weave.gd.
const Kit := preload("res://view/kit.gd"); const CY := Color("2FE3F2"); const GOLD := Color("FFC23C"); const DARK := Color(0.01, 0.05, 0.09, 0.75)
var im := ImmediateMesh.new(); var began := false; var px := 0.02; var gone := []      # [from, to, s]: a thread that was drawn tight or thrown, for a moment
func _ready() -> void:
	var n := MeshInstance3D.new(); n.mesh = im; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true; m.render_priority = 2; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = Kit.EVERYWHERE; add_child(n)
func _bar(a: Vector3, b: Vector3, w: float, c: Color) -> void:
	if not began: began = true; im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var s := Vector3(a.y - b.y, b.x - a.x, 0).normalized() * w; for q in [a + s, a - s, b - s, a + s, b - s, b + s]: im.surface_set_color(c); im.surface_add_vertex(q)
## a line under pull: a bright core in a soft one, bent by `bow`
func _line(a: Vector3, b: Vector3, bow: Vector3, c: Color, k := 1.0) -> void:
	var m := (a + b) / 2 + bow; var pts := [a]
	for i in range(1, 11): var u := i / 10.0; var q := a.lerp(m, u).lerp(m.lerp(b, u), u); pts.append(q)
	for i in 10: _bar(pts[i], pts[i + 1], 4.6 * px * k, DARK)      # a dark edge first: it must be seen before a bright sky as well as in the dark hall
	for i in 10: _bar(pts[i], pts[i + 1], 3.0 * px * k, c)
	for i in 10: _bar(pts[i], pts[i + 1], 1.1 * px * k, Color(0.92, 1.0, 1.0))
func _ring(at: Vector3, r: float, c: Color, w: float, from := 0.0, to := TAU, flat := 1.0) -> void:
	for pass_ in 2:
		var was := at + Vector3(cos(from), sin(from) * flat, 0) * r
		for i in range(1, 15): var a := lerpf(from, to, i / 14.0); var q := at + Vector3(cos(a), sin(a) * flat, 0) * r; _bar(was, q, w * px * (1.0 if pass_ else 1.7), c if pass_ else DARK); was = q
func leave(a: Vector3, b: Vector3) -> void: gone.append([a, b, 0.16])
func tick(dt: float, time: float, pl, body) -> void:
	im.clear_surfaces(); began = false; var wv = pl.wv
	if wv.on() and not pl.dead:
		var h: Vector3 = body.hand; h.z += 0.15
		if wv.q:
			var z = wv.q; var at := Vector3(z.p.x, z.p.y, z.z); var k: float = wv.power(); var c := CY.lerp(GOLD, smoothstep(0.55, 1.0, k)); var fast := Vector3(z.v.x, z.v.y, 0) * -0.02
			_line(h, at, fast + Vector3(0, -0.15 * (1.0 - k), 0), c, 1.0 + 0.5 * k); if body.get("hand_n"): _line(body.hand_n, at, fast, c, 0.7)
			for c2 in wv.crew: var y = c2.z; _line(h, Vector3(y.p.x, y.p.y, y.z), Vector3.ZERO, c, 0.8); for i in 2: _ring(Vector3(y.p.x, y.p.y - 0.2 + 0.3 * i, y.z + 0.35), 0.44, c, 2.4, 0, TAU, 0.34)
			for i in 3: _ring(at + Vector3(0, -0.32 + 0.3 * i, 0.35), 0.44, c, 2.6, 0, TAU, 0.34)      # wound round him
			if k > 0.15 and not wv.reeling: var r: float = wv.W.r; for i in 12: var a0: float = wv.ang - i * 0.13; var a1 := a0 - 0.13; var f := (1.0 - i / 12.0) * k; _bar(Vector3(wv.at(a0).x, wv.at(a0).y, sin(a0) * r), Vector3(wv.at(a1).x, wv.at(a1).y, sin(a1) * r), 0.34 * f, Color(c, 0.30 * f))
		elif pl.prey and is_instance_valid(pl.prey) and pl.a == null:      # whom THREAD would take: two brackets, nothing that hides him
			var z = pl.prey; var b := 0.95 + 0.06 * sin(time * 9.0); for s in [-1.0, 1.0]: _ring(Vector3(z.p.x, z.p.y, 0.9), b, CY, 2.4, PI * 0.5 * (1 - s) - 0.62, PI * 0.5 * (1 - s) + 0.62)
		var ro = wv.rope
		if ro.ball:      # the wrecking ball: wound round him and held between the legs
			var z = ro.ball; var ft: Vector3 = body.foot_n if body.get("foot_n") else h; _line(ft, Vector3(z.p.x, z.p.y, 0.3), Vector3.ZERO, GOLD, 0.8); for i in 3: _ring(Vector3(z.p.x, z.p.y - 0.32 + 0.3 * i, 0.5), 0.46, CY, 2.8, 0, TAU, 0.34)
		if ro.mark: _line(h, Vector3(ro.mark.p.x, ro.mark.p.y, 0.3), Vector3.ZERO, GOLD, 1.3); _ring(Vector3(ro.mark.p.x, ro.mark.p.y, 0.6), 0.75, GOLD, 3.0)
		if ro.dive and pl.a: var f: float = pl.w.floor_under(pl.p.x, pl.p.y); for i in 2: _ring(Vector3(pl.p.x, f + 0.1, 0.6), 1.2 + 1.9 * i, GOLD, 3.0, 0, TAU, 0.22)
		if ro.swoop and pl.a: _ring(Vector3(ro.swoop.p.x, ro.swoop.p.y, 0.7), 0.85, GOLD, 3.0)
		for z in pl.w.puppets.list:      # how long he still hangs there: the ring round him runs out
			if z.ripe > 0.0 and z.st in ["ripe", "hurt", "down", "air", "wait"] and absf(z.p.x - pl.p.x) < 22.0: var k: float = clampf(z.ripe / float(pl.w.puppets.N.ripe), 0.0, 1.0); _ring(Vector3(z.p.x, z.p.y + 0.1, 0.9), 1.25 + 0.05 * sin(time * 8.0), CY if z.ripe > 0.7 or fmod(time, 0.16) < 0.09 else Color(1, 1, 1), 3.4, PI / 2, PI / 2 - TAU * k)
		# stitches: from him through everybody he passed, in order
		if not wv.sewn.is_empty():
			var c := CY if not wv.ripe() else CY.lerp(GOLD, 0.5 + 0.5 * sin(time * 22.0)); var was := h
			for s in wv.sewn:
				var o: Vector2 = wv.where(s); var at := Vector3(o.x, o.y, 0.85); _line(was, at, Vector3(0, -0.25 + 0.06 * sin(time * 20.0), 0), c, 1.0); for e in [Vector3(0.2, 0.2, 0), Vector3(0.2, -0.2, 0)]: _bar(at - e * 1.12, at + e * 1.12, 4.0 * px, DARK); _bar(at - e, at + e, 2.4 * px, c)
				was = at
		if wv.mate:
			var z = wv.mate; var old: float = clampf(wv.mate_t / 2.0, 0.35 + 0.3 * sin(time * 18.0), 1.0); for q in [Vector3(-0.32, 0.35, 0.2), Vector3(0.0, 1.2, 0.0), Vector3(0.32, 0.35, 0.2)]: _line(h, Vector3(z.p.x, z.p.y, 0) + q, Vector3(0, 0.35, 0), Color(CY, old), 0.55)
	for i in range(gone.size() - 1, -1, -1):
		var q: Array = gone[i]; q[2] -= dt; if q[2] <= 0: gone.remove_at(i); continue
		var k: float = q[2] / 0.16; _bar(q[0], q[1], 4.0 * px * k, Color(0.8, 1.0, 1.0, k))
	if began: im.surface_end()
