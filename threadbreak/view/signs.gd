extends Node3D
# THE SIGNS OF THE FIGHT, always the same ones: a gold star with a ring that closes on it = press HIT when it is closed; the thread over the floor = the trap; light that winds round his arm = the heavy blow. Only reads the rules.
const K := preload("res://sim/attacks.gd")
const GOLD := Color("FFD35C"); const LEAD := 0.42      # s before it arrives that the ring starts to close
const Kit := preload("res://view/kit.gd")
var star := MeshInstance3D.new(); var ring := MeshInstance3D.new(); var sm: StandardMaterial3D; var rm: StandardMaterial3D; var trap := MeshInstance3D.new(); var trap_im := ImmediateMesh.new(); var pegs := []; var coil := MeshInstance3D.new(); var coil_im := ImmediateMesh.new(); var tm: StandardMaterial3D; var was := false; var trap_k := 0.0; var show_k := 0.0; var road := MeshInstance3D.new(); var road_im := ImmediateMesh.new(); var road_m: StandardMaterial3D
func _mat(c: Color) -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.albedo_color = c; m.vertex_color_use_as_albedo = true; m.render_priority = 4; return m
func _node(n: MeshInstance3D, mesh: Mesh, m: Material) -> void: n.mesh = mesh; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = Kit.EVERYWHERE; add_child(n); n.visible = false
func _ready() -> void:
	sm = _mat(GOLD); rm = _mat(GOLD); rm.no_depth_test = true; sm.no_depth_test = true; tm = _mat(Color.WHITE)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)      # four points, long and thin: nothing else in the game has this shape
	for i in 8: for q in [Vector2.ZERO, _tip(i), _tip(i + 1)]: st.set_color(Color.WHITE); st.add_vertex(Vector3(q.x, q.y, 0))
	_node(star, st.commit(), sm); var t := TorusMesh.new(); t.inner_radius = 0.92; t.outer_radius = 1.0; t.rings = 40; t.ring_segments = 4; rm.vertex_color_use_as_albedo = false; _node(ring, t, rm); ring.rotation.x = PI / 2; _node(trap, trap_im, tm); _node(coil, coil_im, tm); road_m = _mat(Color.WHITE); _node(road, road_im, road_m)
func build(kit, metal: Material) -> void:
	for z in 2: var n := MeshInstance3D.new(); n.mesh = kit.rod(0.09, 0.62, 6, 0.02); n.material_override = metal; n.layers = 2; n.visible = false; add_child(n); pegs.append(n)
func _tip(i: int) -> Vector2: return Vector2.from_angle(i * PI / 4) * (1.0 if i % 2 == 0 else 0.17)
func _band(im: ImmediateMesh, pts: Array, w: float, c: Color) -> void:
	im.clear_surfaces(); if pts.size() < 2: return
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in pts.size(): var d: Vector3 = pts[mini(i + 1, pts.size() - 1)] - pts[maxi(i - 1, 0)]; var s := Vector3(-d.y, d.x, 0).normalized() * w; im.surface_set_color(c); im.surface_add_vertex(pts[i] + s); im.surface_set_color(c); im.surface_add_vertex(pts[i] - s)
	im.surface_end()
## where the overdrive charge will go: red arrows on the floor that run faster and faster
func _road(time: float, b) -> void:
	road.visible = b.on and b.st == "tell_over"; if not road.visible: return
	road_im.clear_surfaces(); road_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); var r: Rect2 = b.path(); var u: float = b.t / b.n("tell_over"); var n := int(r.size.x / 2.2); var x0: float = b.x + b.face * 3.6
	for i in n:
		var d := fmod(i * 2.2 + time * (3.0 + 14.0 * u), n * 2.2); var x: float = x0 + b.face * d; if x > r.end.x or x < r.position.x: continue
		var a := (0.35 + 0.55 * u) * smoothstep(0.0, 2.0, d); var c := Color(1.0, 0.20, 0.14, 1) * a
		for s in [-1.0, 1.0]:      # each arrow is two slanted bars, flat on the floor in front of him
			var q := [Vector3(x, r.position.y + 0.42, 0.9), Vector3(x + b.face * 0.45, r.position.y + 0.42, 0.9), Vector3(x + b.face * 0.05, r.position.y + 0.42 + s * 0.36, 0.9), Vector3(x - b.face * 0.40, r.position.y + 0.42 + s * 0.36, 0.9)]
			for j in [0, 1, 2, 0, 2, 3]: road_im.surface_set_color(c); road_im.surface_add_vertex(q[j])
	road_im.surface_end()
## when does something arrive that a blade can meet, and where from? [s, place] or [INF]
static func coming(b, pl) -> Array:
	if b.has_method("coming"): return b.coming()
	var d: float = pl.p.x - b.x
	match b.st:
		"tell_gore": if d * b.face > 0: return [b.n("tell_gore") - b.t, Vector2(b.x + b.face * 3.7, b.y + 2.0)]
		"tell_tail": if d * b.face < 0: return [b.n("tell_tail") - b.t, Vector2(b.x - b.face * 4.0, b.y + 1.5)]
		"charge": if d * b.face > 0 and pl.p.y < b.y + b.H and absf(b.vx) > 8: return [(absf(d) - b.HW) / absf(b.vx), Vector2(b.x + b.face * 3.7, b.y + 2.0)]
	return [INF, Vector2.ZERO]
## true in the moment the ring begins to close (the ear gets it too)
func tick(dt: float, time: float, b, pl, w, hand: Vector3, tone: Color) -> bool:
	var c := coming(b, pl) if b.on and b.hp > 0 and not pl.dead else [INF, Vector2.ZERO]; var z: Array = w.puppets.coming(pl) if not pl.dead else [INF, Vector2.ZERO]; if z[0] < c[0]: c = z
	var on: bool = c[0] < LEAD and c[0] > -0.02; var born := on and not was; was = on
	star.visible = on; ring.visible = on
	if on:
		var u: float = clampf(c[0] / LEAD, 0, 1); var at := Vector3(c[1].x, c[1].y, 2.2); var hot: bool = c[0] < K.PARRY; star.position = at; star.rotation.z = time * 1.5; star.scale = Vector3.ONE * (1.5 if hot else 0.75 + 0.35 * (1 - u)); ring.position = at; ring.scale = Vector3.ONE * (0.8 + 2.6 * u); sm.albedo_color = Color.WHITE if hot else GOLD; rm.albedo_color = GOLD * (0.55 + 0.45 * (1 - u))
	_road(time, b)
	# the trap
	var t: Dictionary = w.trap; trap_k = move_toward(trap_k, 0.0 if t.is_empty() else 1.0, dt * 7); trap.visible = not t.is_empty(); for i in pegs.size(): pegs[i].visible = trap.visible
	if trap.visible:
		var pts := []; var low := 0.40; for i in 13: var k := i / 12.0; pts.append(Vector3(t.x + (k - 0.5) * 2.0 * K.TRAP_W * trap_k, t.y + low + 0.03 * sin(time * 30 + i) * sin(k * PI) - 0.05 * sin(k * PI), 0.9 - 1.3 * k))
		var fade: float = 1.0 if t.t > 1.5 else 0.45 + 0.4 * sin(time * 20); _band(trap_im, pts, 0.055, Color(0.39, 0.96, 1.0) * fade); for i in pegs.size(): pegs[i].position = Vector3(pts[i * 12].x, t.y + 0.28, pts[i * 12].z)
	# the thread round his arm
	coil.visible = pl.wind >= 0
	if coil.visible: var k := clampf(pl.wind / K.FULL, 0, 1); var pts := []; for i in 40: var u := i / 39.0; var a := u * TAU * (0.8 + 1.4 * k) - time * (10 + 16 * k); var r := (0.16 + 0.30 * u) * (0.7 + 0.5 * k); pts.append(hand + Vector3(cos(a) * r, sin(a) * r, 0.5)); _band(coil_im, pts, 0.022 + 0.018 * k, (tone if k < 1 else GOLD) * (0.5 + 0.5 * k))
	return born
