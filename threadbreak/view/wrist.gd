extends MeshInstance3D
# WHAT CAN BE TAKEN, WHAT HOLDS HIM, WHERE HE WILL FLY. One shape for one meaning:
#   open brackets = this wrist can be taken now    closed ring = he has it    dots with a tip = the way out he points to    chevrons along the swing = a cyclone is ready
const Kit := preload("res://view/kit.gd"); const T := preload("res://sim/tune.gd"); const CY := Color("64F5FF"); const DARK := Color(0.01, 0.03, 0.05, 0.55)
var im := ImmediateMesh.new(); var on := false; var held := 0.0; var out := Vector2.ZERO; var path := PackedVector2Array()
func _ready() -> void:
	mesh = im; custom_aabb = Kit.EVERYWHERE; cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true; m.no_depth_test = true; m.render_priority = 5; material_override = m
func _q(a: Vector2, b: Vector2, w: float, c: Color, z := 1.3, w2 := -1.0) -> void:
	if not on: on = true; im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var n := (b - a).orthogonal().normalized(); var e := w if w2 < 0 else w2; for q in [a + n * w, a - n * w, b - n * e, a + n * w, b - n * e, b + n * e]: im.surface_set_color(c); im.surface_add_vertex(Vector3(q.x, q.y, z))
func _arc(at: Vector2, r: float, a0: float, a1: float, w: float, c: Color, dark := true) -> void:
	var n := maxi(3, int(absf(a1 - a0) * 6)); for pass_ in ([0, 1] if dark else [1]): for i in n: var p := at + Vector2.from_angle(lerpf(a0, a1, i / float(n))) * r; var q := at + Vector2.from_angle(lerpf(a0, a1, (i + 1.08) / float(n))) * r; _q(p, q, w * (2.1 if pass_ == 0 else 1.0), DARK * Color(1, 1, 1, c.a) if pass_ == 0 else c)
func tick(dt: float, time: float, w, pl, px: float) -> void:
	im.clear_surfaces(); on = false; path.clear(); if pl.dead: return
	for a in w.anchors:
		if not a.on or not a.wrist or a == pl.a or a.p.distance_to(pl.p) > 24: continue
		var mine: bool = a == pl.aim; var r := 1.05 + (0.0 if mine else 0.16 + 0.07 * sin(time * 9.0)); var c := CY; c.a = 1.0 if mine else 0.75; var wd := (3.4 if mine else 2.4) * px; for s in [0.0, PI]: _arc(a.p, r, s - 0.85, s + 0.85, wd, c)
	held = move_toward(held, 1.0 if pl.a and pl.riding else 0.0, dt * 9.0)
	if pl.a and pl.riding:
		_arc(pl.a.p, 1.35 - 0.45 * held, 0, TAU, 3.0 * px, CY); var v: Vector2 = pl.way_out(pl.stick); var p: Vector2 = pl.p; var given: bool = pl.gave.get(pl.a.id, -1) == pl.a.run
		if pl.stick.length() > 0.35 and not given and pl.ride_t <= T.W_KEEP:
			for i in 34:      # as he would fly, step by step like the rules
				v.y -= T.GRAV * (T.FALL if v.y < 0 else 1.0) / 40.0; var was := p; p += v / 40.0; if w.blocked(was, p): break
				path.append(p); if i % 3 == 2: var u := i / 34.0; _q(was, p, (4.6 - 2.6 * u) * px, DARK); var c := CY; c.a = 1.0 - 0.7 * u; _q(was, p, (2.8 - 1.4 * u) * px, c)
			if path.size() > 2: var e := path[-1]; var d := (path[-1] - path[-3]).normalized(); for s in [0.75, -0.75]: _q(e, e - d.rotated(s) * 0.55, 2.6 * px, CY)
	elif pl.a and pl.taut and pl.hit_t < 0 and pl._round(pl.stick):      # the swing is a blade now
		var o: Vector2 = pl.p - pl.a.p; var s: float = pl._spin(); var r := o.length(); for i in 3: var a := o.angle() + s * (2.0 + i * 1.1 + fmod(time * 5.0, 1.1)) / maxf(r, 2.0); var at: Vector2 = pl.a.p + Vector2.from_angle(a) * r; var t := Vector2.from_angle(a).orthogonal() * -s; var c := Color("FFD35C"); c.a = 0.95 - 0.25 * i; for k in [0.7, -0.7]: _q(at, at - t.rotated(k) * 0.5, 2.6 * px, c)
	if on: im.surface_end()
