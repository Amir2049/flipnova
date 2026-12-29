extends Node3D
# Sparks, dust, pieces, rings, slashes: one mesh for each kind, however many fly.
const MAX := 260
const Kit := preload("res://view/kit.gd")
var add_m := MultiMesh.new(); var dust_m := MultiMesh.new(); var bit_m := MultiMesh.new()
var P := []                      # {k, p, v, t, life, s, c, g, drag, spin}
var rings := []                  # {n, t, life, r}
var arcs := []
func _mm(mm: MultiMesh, mesh: Mesh, mat: Material) -> void:
	mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = mesh; mm.instance_count = MAX; mm.visible_instance_count = 0
	var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.material_override = mat; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = Kit.EVERYWHERE; add_child(n)
func _ready() -> void:
	var q := QuadMesh.new(); q.size = Vector2(1, 1); _mm(add_m, q, _mat(true)); _mm(dust_m, q, _mat(false)); var b := BoxMesh.new(); b.size = Vector3.ONE; var m := StandardMaterial3D.new(); m.vertex_color_use_as_albedo = true; m.roughness = 0.6; m.metallic = 0.4; _mm(bit_m, b, m)
func _mat(add: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if add else BaseMaterial3D.BLEND_MODE_MIX; m.vertex_color_use_as_albedo = true; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.no_depth_test = false
	var im := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	for y in 32: for x in 32: var d := Vector2(x - 15.5, y - 15.5).length() / 15.5; im.set_pixel(x, y, Color(1, 1, 1, pow(clampf(1.0 - d, 0, 1), 1.0 if add else 1.6)))
	m.albedo_texture = ImageTexture.create_from_image(im); return m
func put(k: String, p: Vector2, v: Vector2, life: float, s: float, c: Color, g := 0.0, drag := 0.0, z := 0.6) -> void:
	if P.size() >= MAX * 2: return
	P.append({"k": k, "p": Vector3(p.x, p.y, z + (randf() - 0.5) * 0.8), "v": Vector3(v.x, v.y, (randf() - 0.5) * 3), "t": 0.0, "life": life, "s": s, "c": c, "g": g, "drag": drag, "spin": randf() * 6.0})
func sparks(p: Vector2, dir: Vector2, n: int, speed := 14.0, c := Color(1.0, 0.72, 0.35)) -> void:
	for i in n: var a := dir.angle() + (randf() - 0.5) * (1.5 if dir.length() > 0.1 else TAU); put("spark", p, Vector2(cos(a), sin(a)) * speed * (0.3 + randf()), 0.18 + randf() * 0.3, 0.10 + randf() * 0.09, c, 26, 1.5)
func dust(p: Vector2, n: int, spread := 3.0, s := 0.8, c := Color(0.45, 0.50, 0.54, 0.34)) -> void:
	for i in n: put("dust", p + Vector2((randf() - 0.5) * 0.6, 0.1), Vector2((randf() - 0.5) * 2 * spread, randf() * 1.6), 0.45 + randf() * 0.5, s * (0.6 + randf() * 0.7), c, -0.5, 2.5, 0.2)
func bits(p: Vector2, n: int, speed := 9.0, c := Color(0.30, 0.20, 0.15)) -> void:
	for i in n: var a := randf() * TAU; put("bit", p, Vector2(cos(a), absf(sin(a)) + 0.3) * speed * (0.4 + randf()), 0.8 + randf() * 0.7, 0.12 + randf() * 0.26, c, 32)
func flash(p: Vector2, s: float, c := Color(1, 0.9, 0.7), life := 0.08) -> void: put("spark", p, Vector2.ZERO, life, s * 0.72, c * Color(0.55, 0.55, 0.55, 1), 0, 0, 1.0)
## steam: rises, spreads, is gone
func steam(p: Vector3, n := 1, s := 0.9, up := 3.2, side := 0.0) -> void:
	for i in n: put("dust", Vector2(p.x + (randf() - 0.5) * 0.25, p.y), Vector2(side + (randf() - 0.5) * 0.9, up * (0.6 + randf() * 0.7)), 0.8 + randf() * 0.8, s * (0.7 + randf() * 0.8), Color(0.60, 0.68, 0.72, 0.20), -0.6, 1.3, p.z)
## a drop from above; it knows where the floor is
func drip(p: Vector3, h: float) -> void: put("drop", Vector2(p.x + (randf() - 0.5) * 0.5, p.y + h), Vector2(0, -4), 2.0, 0.045, Color(0.55, 0.75, 0.82), 26, 0, p.z); P[-1]["low"] = p.y; P[-1].v.z = 0.0
## rings are kept and used again: one that is made new for a blow costs a tenth of a second here, at every blow (found in 7.0, was so since 0.1)
var spare := []; var toruses := {}
func ring(p: Vector2, r: float, c := Color(0.6, 0.9, 1.0), life := 0.3, thick := 0.16) -> void:
	if not toruses.has(thick): var t := TorusMesh.new(); t.inner_radius = 1.0 - thick; t.outer_radius = 1.0; t.rings = 32; t.ring_segments = 4; toruses[thick] = t
	var n: MeshInstance3D
	if spare.is_empty(): n = MeshInstance3D.new(); n.rotation.x = PI / 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.disable_fog = true; n.material_override = m; add_child(n)
	else: n = spare.pop_back()
	n.mesh = toruses[thick]; n.material_override.albedo_color = c; n.position = Vector3(p.x, p.y, 0.5); n.scale = Vector3.ONE * 0.1; n.visible = true; rings.append({"n": n, "m": n.material_override, "c": c, "t": 0.0, "life": life, "r": r})
## the cut: a crescent that opens along the way of the blade. o: span (radians), thick, flip (the other way round), wait (s until it is live), life, still (does not travel with him)
## one material for all of them: a material that is made for one arc takes its program with it when it goes, and the next arc stops the picture again (0.1 s here, at every blow, until 7.0)
var arc_m := _arc_mat()
static func _arc_mat() -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.disable_fog = true; return m
func arc(p: Vector2, dir: Vector2, r: float, c: Color, o := {}) -> void:
	var span: float = o.get("span", 2.5); var side := -1.0 if dir.x < -0.01 else 1.0; if o.get("flip", false): side = -side
	var n := MeshInstance3D.new(); n.mesh = ImmediateMesh.new(); n.material_override = arc_m; n.position = Vector3(p.x, p.y, 0.9); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.custom_aabb = AABB(Vector3(-6, -6, -1), Vector3(12, 12, 2)); add_child(n)
	arcs.append({"n": n, "c": c, "t": -float(o.get("wait", 0.0)), "life": o.get("life", 0.16), "a": dir.angle(), "span": span, "side": side, "r": r, "thick": o.get("thick", 0.34), "still": o.get("still", false)})
func _crescent(q: Dictionary, u: float) -> void:
	var im: ImmediateMesh = q.n.mesh; im.clear_surfaces(); var head := minf(1, u * 2.4); var back := smoothstep(0.25, 1.0, u) * 0.96; if head - back < 0.03: return
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); var fade := 1.0 - u * u
	for i in 19: var k := lerpf(back, head, i / 18.0); var a: float = q.a + (0.5 - k) * q.span * q.side; var z := i / 18.0; var w: float = sin(minf(1, z * 1.12) * PI * 0.5) * q.thick * q.r * (1.0 if z < 0.93 else 0.55) * (1.0 - 0.45 * u); var d := Vector3(cos(a), sin(a), 0); var col: Color = q.c * (0.95 * fade * (0.25 + 0.75 * z)); col.a = fade; var dim := col * 0.12; dim.a = fade; im.surface_set_color(col); im.surface_add_vertex(d * q.r); im.surface_set_color(dim); im.surface_add_vertex(d * (q.r - w))
	im.surface_end()
func tick(dt: float, me: Vector3) -> void:
	var na := 0; var nd := 0; var nb := 0
	for i in range(P.size() - 1, -1, -1):
		var q = P[i]; q.t += dt; if q.t >= q.life: P[i] = P[-1]; P.pop_back(); continue
		q.v.y -= q.g * dt; q.v *= maxf(0, 1 - q.drag * dt); q.p += q.v * dt; var u: float = q.t / q.life
		if q.k == "drop":
			if q.p.y <= q.low: q.t = q.life; for j in 3: put("spark", Vector2(q.p.x, q.low + 0.05), Vector2((randf() - 0.5) * 3, 1.5 + randf()), 0.16, 0.04, Color(0.3, 0.42, 0.46), 14, 0, q.p.z)
			if nd < MAX: dust_m.set_instance_transform(nd, Transform3D(Basis.from_scale(Vector3(0.05, 0.34, 1)), q.p)); dust_m.set_instance_color(nd, Color(0.6, 0.78, 0.85, 0.55)); nd += 1
			continue
		if q.k == "spark":
			if na >= MAX: continue
			var l := Vector2(q.v.x, q.v.y).length(); var s: float = q.s * (1 - u * 0.6); var b := Basis(Vector3(0, 0, 1), atan2(q.v.y, q.v.x)) * Basis.from_scale(Vector3(s * (1.0 + l * 0.16), s, 1)); add_m.set_instance_transform(na, Transform3D(b, q.p)); var c: Color = q.c; c = c * (1.25 - u * 0.6); c.a = 1 - u; add_m.set_instance_color(na, c); na += 1
		elif q.k == "dust":
			if nd >= MAX: continue
			var s: float = q.s * (0.5 + u * 1.3); dust_m.set_instance_transform(nd, Transform3D(Basis(Vector3(0, 0, 1), q.spin) * Basis.from_scale(Vector3.ONE * s), q.p)); var c: Color = q.c; c.a *= (1 - u) * minf(1, u * 8); dust_m.set_instance_color(nd, c); nd += 1
		else:
			if nb >= MAX: continue
			bit_m.set_instance_transform(nb, Transform3D(Basis.from_euler(Vector3(q.spin + q.t * 9, q.t * 7, q.spin)) * Basis.from_scale(Vector3(1, 0.6, 0.8) * q.s * minf(1, (1 - u) * 4)), q.p)); bit_m.set_instance_color(nb, q.c); nb += 1
	add_m.visible_instance_count = na; dust_m.visible_instance_count = nd; bit_m.visible_instance_count = nb
	for i in range(rings.size() - 1, -1, -1):
		var q = rings[i]; q.t += dt; var u: float = q.t / q.life; if u >= 1: q.n.visible = false; spare.append(q.n); rings.remove_at(i); continue
		q.n.scale = Vector3.ONE * q.r * (1 - pow(1 - u, 3)); q.m.albedo_color = Color(q.c.r, q.c.g, q.c.b, 1) * (1 - u); q.m.albedo_color.a = 1 - u
	for i in range(arcs.size() - 1, -1, -1):
		var q = arcs[i]; q.t += dt; if q.t < 0: q.n.visible = false; continue
		var u: float = q.t / q.life; if u >= 1: q.n.queue_free(); arcs.remove_at(i); continue
		q.n.visible = true; if not q.still: q.n.position = me + Vector3(0, 0, 0.9)
		_crescent(q, u)
