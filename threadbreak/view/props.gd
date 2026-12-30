extends Node3D
# HIS PLAYS, the picture (sim/props.gd): the ball, the guards of wood, the powder, the crates, the board of waves, the ship, the wind machine, the cannons, his own portrait; round them the scenery that says which play this is: a fair, a sea, a storm, a war. Pieces: the end of tools/blender/world.py -> models/shows.glb. Reads the rules, changes nothing.
# What is his goes round in red (a thick line and a ring on the floor), what is ours has a thin dark one. Cyan stays the thread's.
const MODEL := preload("res://models/shows.glb"); const P := preload("res://sim/props.gd"); const T := preload("res://sim/tune.gd"); const Blasts := preload("res://view/blasts.gd"); const Kit := preload("res://view/kit.gd")
const RED := Color(1.0, 0.16, 0.12); const GOLD := Color("FFD35C"); const CREAM := Color("FFF1D2"); const SCRAPS := 22
var m; var w; var g; var plus; var own: ShaderMaterial; var theirs: ShaderMaterial; var node := {}; var pool := {"ball": [], "keg": []}; var pins: MultiMesh; var stacks := {}; var guns := []; var bells := []; var fans := []; var decks := []; var boats := []; var face = null; var hole = null; var face_t := -1.0; var clock := 0.0
var scrap: MultiMesh; var bits_ := []; var im := ImmediateMesh.new(); var lines: MeshInstance3D; var blasts; var pops := []; var cloths := []; var said := {}; var near := false
func setup(main, plus_) -> void:
	m = main; w = main.w; plus = plus_; g = w.props; var src := MODEL.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): plus.kit[String(n.name)] = n.mesh
	src.free(); own = plus._copy(plus.mat); own.next_pass = plus._line(2.0); theirs = plus._copy(plus.mat); var red: ShaderMaterial = plus._line(5.0); red.set_shader_parameter("ink", RED); theirs.next_pass = red
	for z in g.things:
		match z.kind:
			"ball": node[z] = _piece("bigball", own, z.r)
			"keg": node[z] = _piece("keg", own)
			"fan": var n := Node3D.new(); add_child(n); n.position = Vector3(z.p.x, z.p.y, -0.2); n.scale.x = z.face; _piece("mill", own, 1.0, n); fans.append([z, n, _piece("drum", own, 1.0, n), 0.0, null])
			"bell":      # a post, an arm, a bell of brass: HIT it and the place begins again
				var n := Node3D.new(); add_child(n); n.position = Vector3(z.p.x, z.p.y - 1.0, -0.35); bells.append([z, n]);
				_shape(n, _cyl(0.10, 0.13, 3.0), Color("2E3D7C"), Vector3(-0.55, 1.5, 0)); _shape(n, _cyl(0.07, 0.07, 1.0), Color("2E3D7C"), Vector3(-0.1, 2.85, 0), PI / 2); _shape(n, _cyl(0.34, 0.42, 0.16), Color("7A2FB0"), Vector3(-0.55, 0.08, 0))
				var b := Node3D.new(); b.name = "swing"; b.position = Vector3(0.18, 2.8, 0); n.add_child(b); _shape(b, _cyl(0.17, 0.30, 0.42), GOLD, Vector3(0, -0.42, 0)); _shape(b, _cyl(0.30, 0.50, 0.22), GOLD, Vector3(0, -0.74, 0)); var top := SphereMesh.new(); top.radius = 0.17; top.height = 0.30; _shape(b, top, GOLD, Vector3(0, -0.22, 0)); var clap := SphereMesh.new(); clap.radius = 0.12; clap.height = 0.24; _shape(b, clap, Color("D01F48"), Vector3(0, -0.92, 0))
			"cannon": var n := Node3D.new(); add_child(n); n.position = Vector3(z.p.x, z.p.y, -0.1); n.scale = Vector3.ONE * z.big; _piece("carriage", own, 1.0, n); var b := _piece("gun", own, 1.0, n); b.position = Vector3(0, 1.15, 0); guns.append([z, n, b, 9.0])
	for i in 5: for k in ["ball", "keg"]: var n := _piece("bigball" if k == "ball" else "keg", theirs); n.visible = false; pool[k].append([n, null])
	var all: Array = g.things.filter(func(z): return z.kind == "pin"); pins = _crowd("pin", maxi(1, all.size())); node["pins"] = all
	for s in g.walls: if s != g.face: _stack(s)
	scrap = _crowd("stackbox", SCRAPS); scrap.visible_instance_count = 0
	for c in g.chutes: var h := _piece("horn", own); h.position = Vector3(c.p.x + 0.4, c.p.y + 0.1, 0.1); h.rotation.y = 0.0 if c.d < 0 else PI; pops.append([c, h, 9.0])
	for o in g.waves: var n := _piece("wavetop", own); decks.append([o.s, n]); _gone(o.s)
	for o in g.ships: boats.append([o, _piece("ship", own)])
	if g.face: var r: Rect2 = g.face.r; face = Node3D.new(); add_child(face); face.position = Vector3(r.position.x + 0.2, r.position.y, 1.0); face.rotation.y = 1.05; var pic := _piece("portrait", own, 1.0, face); pic.position = Vector3(-5.2, 0, 0); hole = _piece("star", plus.mat, 2.4, face); hole.position = Vector3(-3.2, 9.0, 0.3); hole.visible = false
	lines = MeshInstance3D.new(); lines.mesh = im; lines.material_override = preload("res://view/climb.gd")._ink(); lines.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; lines.custom_aabb = Kit.EVERYWHERE; add_child(lines)
	blasts = Blasts.new(); add_child(blasts); blasts.setup(m.bits, m.marks, m.prefs); _scenery()
func _piece(k: String, mat: Material, size := 1.0, into: Node3D = null) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = plus.kit[k]; n.material_override = mat; n.scale = Vector3.ONE * size; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; (into if into else self).add_child(n); return n
func _cyl(a: float, b: float, h: float) -> CylinderMesh: var c := CylinderMesh.new(); c.top_radius = a; c.bottom_radius = b; c.height = h; c.radial_segments = 18; c.rings = 1; return c
func _shape(into: Node3D, mesh: Mesh, c: Color, at: Vector3, turn := 0.0) -> void: var n := MeshInstance3D.new(); n.mesh = mesh; n.position = at; n.rotation.z = turn; n.material_override = Kit.flat(c, 0.55); into.add_child(n)
func _crowd(k: String, n: int) -> MultiMesh: var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.use_custom_data = true; q.mesh = plus.kit[k]; q.instance_count = n; var a := MultiMeshInstance3D.new(); a.multimesh = q; a.material_override = own; a.custom_aabb = Kit.EVERYWHERE; add_child(a); return q
func _stack(s) -> void:      # a wall of crates, every one put down by hand
	var r: Rect2 = s.r; var nx := maxi(1, int(round(r.size.x / 1.5))); var ny := maxi(1, int(round(r.size.y / 1.35))); var root := Node3D.new(); add_child(root); var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.use_custom_data = true; q.mesh = plus.kit["stackbox"]; q.instance_count = nx * ny; var i := 0
	for y in ny: for x in nx: q.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(0, 0.12 * sin(i * 2.7), 0.035 * sin(i * 4.1))) * Basis.from_scale(Vector3(r.size.x / nx / 1.52, r.size.y / ny / 1.46, 1.1)), Vector3(r.position.x + (x + 0.5) * r.size.x / nx, r.position.y + (y + 0.5) * r.size.y / ny, -0.1 + 0.10 * sin(i * 3.3)))); q.set_instance_custom_data(i, Color(fmod(i * 0.37, 1.0), 0, 0)); i += 1
	var a := MultiMeshInstance3D.new(); a.multimesh = q; a.material_override = own; root.add_child(a); stacks[s] = root
func _gone(s) -> void: if plus.place.movers.has(s): plus.place.movers[s].queue_free(); plus.place.movers.erase(s)      # the board of before
# ------------------------------------------------------------------ which play this is
const TENTS := [["bigtop", -607.0, -37.0, -13.0, 1.15], ["bigtop", -571.0, -37.0, -15.5, 0.95], ["bigtop", -531.0, -37.0, -14.0, 1.0], ["light", -500.0, -38.5, -14.0, 1.15], ["light", -427.0, -37.0, -16.0, 1.3], ["fort", -313.0, -48.0, -15.0, 1.25], ["fort", -262.0, -45.0, -15.5, 1.55]]
const HUNG := [["fish", -516.0, -26.0, -8.5, 1.2], ["fish", -484.0, -24.0, -11.0, 1.5], ["fish", -462.0, -27.5, -9.0, 1.1], ["fish", -443.0, -24.5, -11.0, 1.4], ["sesun", -472.0, -20.0, -17.0, 1.7], ["bolt", -410.0, -22.0, -10.5, 1.3], ["bolt", -386.0, -19.5, -12.0, 1.7], ["bolt", -356.0, -21.0, -10.5, 1.4], ["secloud", -414.0, -18.0, -11.0, 1.6], ["secloud", -381.0, -16.0, -12.5, 2.0], ["secloud", -352.0, -17.5, -11.0, 1.6], ["brolly", -404.5, -25.0, -7.0, 1.0], ["brolly", -376.0, -24.0, -8.0, 1.2], ["brolly", -360.0, -26.0, -6.5, 0.9], ["brolly", -346.0, -24.5, -8.0, 1.1],
	["banner", -334.0, -24.0, -8.5, 1.3], ["banner", -300.0, -28.0, -8.5, 1.3], ["banner", -276.0, -26.0, -9.0, 1.5], ["banner", -247.0, -27.0, -9.0, 1.5]]
const NAMES := {"fair": "THE FAIR", "sea": "THE SEA", "storm": "THE STORM", "war": "THE WAR", "great": "THE GREAT CANNON"}
func _scenery() -> void:
	for q in TENTS: plus.put(q[0], Vector3(q[1], q[2], q[3]), q[4])
	for q in HUNG: plus.hanging(q[0], Vector3(q[1], q[2], q[3]), q[4])
	plus.turning("ferris", Vector3(-586.0, -23.5, -20.0), 11.0, 0.14); plus.turning("ferris", Vector3(-546.0, -27.0, -21.0), 8.0, -0.18)
	for i in 11: plus.put("flags", Vector3(-651.0 + i * 12.0, -26.6 + 0.5 * (i % 2), -4.6 - 0.9 * (i % 2)))
	for q in [[-630.0, -36.0, "fair"], [-499.5, -37.0, "sea"], [-392.0, -38.6, "storm"], [-333.0, -39.5, "war"]]:      # the front of the play: he goes through it, the name stands over it
		plus.put("arch", Vector3(q[0], q[1], -4.4), 0.72); var l := Label3D.new(); l.font = load("res://fonts/sancreek-latin-400-normal.woff2"); l.text = NAMES[q[2]]; l.font_size = 110; l.pixel_size = 0.0118; l.outline_size = 0; l.modulate = Color("FFE9C0"); l.shaded = false; l.position = Vector3(q[0], q[1] + 13.4 * 0.72, -4.4 + 0.72 * 0.72); add_child(l)
	var water: ShaderMaterial = plus._copy(plus.mat); var pal: Array = plus.PAL.duplicate(); pal[5] = "2E86E0"; pal[3] = "2458B8"; pal[6] = "BFE8F4"; water.set_shader_parameter("pal", PackedColorArray(pal.map(func(k): return Color(k))))
	for r in 4:      # the sea: boards that go to and fro, three behind him and one before
		for c in 3:
			var root := Node3D.new(); plus.add_child(root); root.position = Vector3(-506.0 + c * 33.0, [-39.2, -38.2, -36.6, -41.2][r], [-3.2, -6.4, -10.0, 3.4][r]); var all := []; for i in 5: all.append(Transform3D(Basis.from_scale(Vector3(0.9, 1.25, 1)), Vector3((i - 2) * 6.9, 0, 0)))
			plus._many(plus.kit["sea"], water, all, root, false); plus.seas.append([root, root.position.x, 1.5, 0.62 - r * 0.09, r * 2.1, 0.26, root.position.y])
	for q in [[-409.0, -14.0, -6.0], [-391.0, -13.0, -9.0], [-373.0, -14.0, -6.0], [-358.0, -13.0, -9.0], [-343.0, -14.0, -6.0]]: plus.put("rain", Vector3(q[0], q[1], q[2]), Vector3(1.6, 1.5, 1.0))
	for q in [[-325.0, -41.0], [-306.0, -44.0], [-280.0, -40.0], [-253.0, -42.0]]: var n := _piece("smokecut", plus.mat, 1.2); n.position = Vector3(q[0], q[1], -10.5); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; cloths.append([n, q[1], 9.0, randf() * 5.0])
# ------------------------------------------------------------------ once a frame
func _process(dt: float) -> void:
	if m == null or m.paused: return
	var real := dt; dt *= m.slow if m.stop <= 0 else 0.0; clock += dt; var x: float = m.cam.position.x; near = m.mode != "title" or x < 100.0; im.clear_surfaces(); blasts.tick(dt)
	for z in node: if z is Object: _thing(node[z], z, x)
	var loans: Array = g.things.filter(func(z): return z.loan and absf(z.p.x - x) < 34.0)
	for k in pool:
		for q in pool[k]: if q[1] != null and (not q[1] in loans or q[1].kind != k): q[1] = null; q[0].visible = false
		for z in loans: if z.kind == k and not pool[k].any(func(q): return q[1] == z): for q in pool[k]: if q[1] == null: q[1] = z; break
		for q in pool[k]: if q[1] != null: _thing(q[0], q[1], x)
	for i in node.pins.size(): var z = node.pins[i]; pins.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(z.turn * 0.4, 0, z.turn)) * Basis.from_scale(Vector3.ONE * (0.0001 if z.st == "gone" or absf(z.p.x - x) > 44.0 else 1.0)), Vector3(z.p.x, z.p.y, 0.32 * sin(z.home.x * 3.0) + (0.0 if z.st == "rest" else 0.8 * sin(z.home.x * 9.0) * z.t))))
	for s in stacks: stacks[s].visible = s.on and absf(s.r.position.x - x) < 40.0
	for q in decks: var r: Rect2 = q[0].r; q[1].visible = absf(r.position.x - x) < 40.0; q[1].position = Vector3(r.get_center().x, r.end.y, 0)
	for q in boats: var r: Rect2 = q[0].s.r; q[1].visible = absf(r.get_center().x - x) < 60.0; q[1].position = Vector3(r.get_center().x, r.end.y, -0.25); q[1].rotation.z = 0.012 * sin(clock * 1.3)
	for q in bells: q[1].visible = absf(q[0].p.x - x) < 40.0; q[1].get_node("swing").rotation.z = 0.75 * exp(-1.9 * q[0].t) * sin(q[0].t * 11.0) if q[0].t < 5.0 else 0.0
	for q in fans:
		var z = q[0]; q[1].visible = absf(z.p.x - x) < 40.0; q[3] = maxf(0.0, q[3] - dt * 0.9); q[2].rotation.z -= dt * (0.7 + 26.0 * q[3]); if q[1].visible and q[3] > 0.0: _gust_lines(z, q[3])
	for q in guns:
		var z = q[0]; q[1].visible = absf(z.p.x - x) < 44.0; q[3] += dt; var back := 0.42 * exp(-9.0 * q[3]) * sin(minf(1.0, q[3] * 14.0) * PI); q[2].rotation.z = deg_to_rad(z.a); q[2].position = Vector3(0, 1.15, 0) - Vector3(cos(q[2].rotation.z), sin(q[2].rotation.z), 0) * back; if g.inside == z: _aim(z)
	for q in pops: q[2] += dt; var k := 1.0 + 0.16 * exp(-7.0 * q[2]) * cos(q[2] * 26.0); q[1].scale = Vector3(1.0 / k, k, k) * 0.92; q[1].visible = q[0].s.on and absf(q[0].p.x - x) < 40.0
	for o in g.winds: if o.k > 0.03 and absf(o.r.get_center().x - x) < 34.0: _wind(o)
	for z in g.things: if z.kind == "keg" and not z.ours and z.st in ["lob", "lit"] and absf(z.p.x - x) < 30.0: _danger(z)
	for q in cloths: q[3] -= dt; q[2] += dt; if q[3] <= 0.0: q[3] = 3.0 + randf() * 4.0; q[2] = 0.0
	for q in cloths: var u: float = clampf(q[2] / 0.18, 0, 1) * smoothstep(1.6, 1.0, q[2]); q[0].position.y = q[1] + 3.4 * u; q[0].visible = absf(q[0].position.x - x) < 40.0
	if face: _face(dt)
	_scraps(dt); if im.get_surface_count() == 0: lines.visible = false
	else: lines.visible = true
func _thing(n: Node3D, z, x: float) -> void:
	n.visible = z.st != "gone" and absf(z.p.x - x) < 44.0; if not n.visible: return
	n.position = Vector3(z.p.x, z.p.y, 0.0); n.rotation.z = z.turn if z.kind == "ball" or z.st in ["fly", "lob"] else 0.0; n.scale = Vector3.ONE * (z.r if z.kind == "ball" else 1.0); if z.st == "lit": var u := 1.0 + 0.10 * sin(z.t * (14.0 + 26.0 * z.t)); n.scale = Vector3(u, 2.0 - u, u)
	var to: Material = own if z.ours else theirs; if n.material_override != to: n.material_override = to
	if z.kind == "keg" and z.st in ["lob", "lit", "fly"] and randf() < 0.5 and m.stop <= 0: m.bits.put("spark", z.p + Vector2(0.25, 1.0).rotated(z.turn if z.st != "lit" else 0.0), Vector2(randf() * 4 - 2, 2 + randf() * 3), 0.25, 0.08, Color(1.0, 0.75, 0.35), 10, 1, 0.5)
	if z.st == "come": _strip(Vector3(z.p.x, z.p.y + 0.6, -0.2), Vector3(z.p.x, z.p.y + 16.0, -0.2), 0.03, Color("F4DFF0"))
# ------------------------------------------------------------------ what is drawn afresh every frame
func _strip(a: Vector3, b: Vector3, r: float, c: Color, c2 = null) -> void:
	var d := (b - a).normalized(); var s := Vector3(-d.y, d.x, 0) * r; var e: Color = c if c2 == null else c2; im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); for q in [[a - s, c], [a + s, c], [b - s, e], [b + s, e]]: im.surface_set_color(q[1]); im.surface_add_vertex(q[0])
	im.surface_end()
func _ring(p: Vector2, r: float, c: Color, wide := 0.12) -> void:      # flat on the floor
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); for i in 33: var a := i * TAU / 32; for k in [r - wide, r + wide]: im.surface_set_color(c); im.surface_add_vertex(Vector3(p.x + cos(a) * k, p.y + 0.06, sin(a) * k * 0.55))
	im.surface_end()
func _danger(z) -> void:      # where it comes down, how far it reaches, how long it still burns
	var at := Vector2(z.p.x, z.p.y - z.r); var u := 1.0
	if z.st == "lob":
		var t := 0.0; var q: Vector2 = z.p; var v: Vector2 = z.v; var fl: float = w.floor_under(z.p.x + v.x * 0.5, z.p.y); while t < 1.6 and q.y - z.r > fl: v.y -= P.N.keg_g * 0.03; q += v * 0.03; t += 0.03
		at = Vector2(q.x, fl)
	else: u = clampf(1.0 - z.t / P.N.fuse, 0.0, 1.0)
	var c := Color(RED, 0.65 + 0.35 * sin(clock * 22.0)); _ring(at, P.N.near, c, 0.10); _ring(at, maxf(0.15, P.N.near * u), Color(RED, 0.9), 0.05)
	for sx in [-1.0, 1.0]:      # and standing up, for an eye that looks along the floor: two teeth at its edges, and from the sky a row of drops
		im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in 3:
			var x: float = at.x + sx * (P.N.near - 0.45 * i); for v in [Vector3(-0.17, 0.62 - 0.12 * i, 0.9), Vector3(0.17, 0.62 - 0.12 * i, 0.9), Vector3(0, 0.06, 0.9)]: im.surface_set_color(c); im.surface_add_vertex(Vector3(x, at.y, 0) + v)
		im.surface_end()
	if z.st == "lob": var y: float = at.y + 1.2; while y < z.p.y - 1.0: _strip(Vector3(at.x, y, 0.5), Vector3(at.x, y + 0.5, 0.5), 0.05, Color(c, 0.7)); y += 1.0
func _aim(z) -> void:      # where it throws him: a row of stars
	var p: Vector2 = z.mouth(); var v: Vector2 = g._way_to(p, z.to, z.high) if z.to != Vector2.INF else z.aim() * P.N.shot; var k := fmod(clock * 1.6, 1.0); var step := 0.085; var n := 0; var t := -k * step
	while n < 18:
		t += step; for i in 4: v.y = maxf(v.y - T.GRAV * (T.FALL if v.y < 0 else 1.0) * step / 4, -T.MAX_FALL); p += v * step / 4
		n += 1; var q: Vector2 = p + v * (k * step); if w.solids.any(func(s): return s.on and s.kind == "solid" and not s in g.walls and s.r.has_point(q)): break
		_star(Vector3(q.x, q.y, 0.4), 0.26 * (1.0 - n * 0.025), Color(GOLD, 1.0 - n * 0.03), clock * 2.0)
func _star(at: Vector3, r: float, c: Color, a0 := 0.0) -> void:
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLES); for i in 10: for q in [Vector3.ZERO, _pt(a0, i, r), _pt(a0, i + 1, r)]: im.surface_set_color(c); im.surface_add_vertex(at + q)
	im.surface_end()
func _pt(a0: float, i: int, r: float) -> Vector3: var a := a0 + i * PI / 5; return Vector3(cos(a), sin(a), 0) * (r if i % 2 == 0 else r * 0.45)
func _wind(o: Dictionary) -> void:      # strokes that go up; the harder it blows the brighter
	var r: Rect2 = o.r; var h := 24.0; var y0: float = m.cam.position.y - 13.0; var n := int(r.size.x * 1.9)
	for i in n:
		var u := fmod(clock * (0.55 + 0.25 * fmod(i * 0.618, 1.0)) + i * 0.377, 1.0); var x: float = r.position.x + (i + 0.5) / n * r.size.x; var y: float = y0 + u * h; if y > r.end.y + 1.0: continue
		var a: float = 0.42 * o.k * sin(u * PI); var pt := []; for j in 6: pt.append(Vector3(x + 0.16 * sin(y * 0.35 + j * 0.5 + i), y + j * 0.95, -1.2 + 2.0 * (i % 2)))
		im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); for j in 6: var k := 0.045 * sin((j + 0.4) / 5.8 * PI); for s in [-k, k]: im.surface_set_color(Color(1.0, 0.95, 0.9, a)); im.surface_add_vertex(pt[j] + Vector3(s, 0, 0))
		im.surface_end()
		if i % 4 == 0: var q := Vector3(x + 0.5 * sin(clock * 3.0 + i), y0 + fmod(u + 0.4, 1.0) * h, 0.6); if q.y < r.end.y + 1.0: _star(q, 0.16, Color([Color("D01F48"), Color("FFC23E"), Color("FFF3E4")][i / 4 % 3], o.k), clock * 6.0 + i)
func _gust_lines(z, k: float) -> void:
	for i in 12: var u := fmod(clock * 2.6 + i * 0.29, 1.0); var y: float = z.p.y - 0.8 + 3.2 * fmod(i * 0.618, 1.0); var x: float = z.p.x + z.face * (2.0 + u * P.N.far); _strip(Vector3(x, y, 0.8), Vector3(x + z.face * 2.4, y + 0.1 * sin(i), 0.8), 0.05, Color(1, 0.96, 0.9, 0.0), Color(1, 0.96, 0.9, 0.75 * k * sin(u * PI)))
# ------------------------------------------------------------------ what flies when a wall opens
func burst(r: Rect2, v: Vector2) -> void:
	for i in 11: if bits_.size() >= SCRAPS: bits_.pop_front()
	for i in 11: bits_.append({"p": Vector3(r.position.x + randf() * r.size.x, r.position.y + (i + 0.5) / 11 * r.size.y, randf() * 0.6), "v": Vector3(clampf(v.x, -26, 26) * (0.25 + randf() * 0.55), 3 + randf() * 11, randf() * 7 - 2.0), "r": Vector3(randf(), randf(), randf()) * 6, "w": Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * 18, "s": 0.35 + randf() * 0.4, "t": 0.0, "low": r.position.y})
func _scraps(dt: float) -> void:
	for i in range(bits_.size() - 1, -1, -1): bits_[i].t += dt; if bits_[i].t > 1.9: bits_.remove_at(i)
	scrap.visible_instance_count = bits_.size()
	for i in bits_.size():
		var q: Dictionary = bits_[i]; q.v.y -= 34.0 * dt; q.p += q.v * dt; q.r += q.w * dt; if q.p.y < q.low + q.s * 0.6 and q.v.y < 0 and q.p.z < 2.0: q.p.y = q.low + q.s * 0.6; q.v = Vector3(q.v.x * 0.6, -q.v.y * 0.4, q.v.z * 0.6); q.w *= 0.5
		scrap.set_instance_transform(i, Transform3D(Basis.from_euler(q.r) * Basis.from_scale(Vector3.ONE * q.s * minf(1.0, (1.9 - q.t) * 4.0)), q.p))
## his own face: a hole in it as big as a man, then it leans back and falls
func _face(dt: float) -> void:
	if g.face.on: face_t = -1.0; hole.visible = false; face.rotation.x = 0.0; face.visible = absf(face.position.x - m.cam.position.x) < 60.0; return
	face_t = maxf(0.0, face_t) + dt; hole.visible = true; hole.scale = Vector3.ONE * 2.6 * minf(1.0, face_t * 12.0); var u := clampf((face_t - 0.5) / 1.1, 0, 1); face.rotation.x = -PI * 0.5 * u * u; face.visible = u < 1.0
# ------------------------------------------------------------------ what happens
func event(e: Dictionary) -> bool:
	var p: Vector2 = e.get("p", m.pl.p); var S = m.sfx; var B = m.bits; var d = e.get("d", Vector2.RIGHT); if not d is Vector2: d = Vector2(float(d), 0)
	var far: float = p.distance_to(m.pl.p); var fx = plus.fx
	match e.type:
		"play": m.hud.say(NAMES[e.k], GOLD); S.play("curtain", -8)
		"kick":
			m.used["k_ball" if e.k == "ball" else "k_fire"] = true
			m.stop = maxf(m.stop, 0.06 if e.k == "ball" else 0.045); m._learn("k_back" if e.back else "k_" + e.k); S.play("ball_kick" if e.k == "ball" else "keg_kick", -2); B.sparks(p, d, 9, 13, GOLD); B.flash(p, 1.8); m.shake(0.2, d * 0.2); fx.wave(p, 2.4, GOLD); if e.back: m.hud.pop(Vector3(p.x, p.y + 1.6, 1), "BACK TO YOU", GOLD, 34)
		"bowl": if e.get("by") in ["ball", "keg", "him"]: m.stop = maxf(m.stop, 0.05); S.play("bowl_over", -3, 1.0 + 0.06 * minf(e.row, 6)); fx.throw("wood", p, 7, 12, d); fx.wave(p, 3.0, GOLD); m.shake(0.25, d * 0.2); m.hud.pop(Vector3(p.x, p.y + 1.6, 1), "%d IN A ROW" % e.row if e.row > 1 else "BOWLED OVER", GOLD, 30 + 4 * minf(e.row, 5))
		"pin": S.play("pin", -7, 0.92 + randf() * 0.2); fx.throw("wood", p, 2, 8, Vector2(signf(e.v.x), 0.4))
		"strike": m.hud.say("STRIKE!", GOLD); S.play("cheer", -4); m.slow = minf(m.slow, 0.45); m.shake(0.4); plus.cheer = 1.4; for i in 3: fx.throw("gold", p + Vector2(-i * 1.5, 1), 5, 13, Vector2(0, 1))
		"gust": S.play("gust", -1); m._learn("k_fan"); m.shake(0.25, d * 0.3); for q in fans: if q[0].p == p: q[3] = 1.0
		"crates":
			if e.s == g.face: _through(p); return true
			burst(e.s.r, e.v); S.play("crates", -1); m.shake(0.45, e.v.normalized() * 0.4); m.stop = maxf(m.stop, 0.05); B.dust(p, 14, 6, 1.6); fx.throw("wood", p, 14, 14, e.v.normalized()); fx.throw("gold", p, 4, 12, e.v.normalized()); fx.wave(p, 4.0, CREAM)
		"load": S.play("load", -4); m.weaver.squash = 0.35; m._learn("k_gun"); m.shake(0.08)
		"fire", "man_shot":
			var big: float = e.get("big", 1.0); S.big("gun", 0 if big > 1.2 else -1, 0.82 if big > 1.2 else 1.0) if e.type == "fire" else S.play("gun", -4, 1.2); for q in guns: if q[0].mouth().distance_to(p) < 1.0: q[3] = 0.0
			blasts.put(0, Vector3(p.x, p.y, 0.4), 1.7 * big, 0.22); if m.prefs.flash: blasts.put(2, Vector3(p.x, p.y, 0.5), 2.2 * big, 0.09)
			for i in 6: blasts.put(1, Vector3(p.x + d.x * i * 0.7, p.y + d.y * i * 0.7, -0.6 - 0.2 * i), (0.8 + 0.25 * i) * big, 0.9 + 0.12 * i, 0.03 * i, 0.0, Vector3(d.x, d.y, 0) * (6.0 - i) + Vector3(0, 1.0, 0))
			B.sparks(p, d, 18, 24); m.marks.light(p, Color(1.0, 0.7, 0.35), 6.0, 0.25); m.shake(0.75 * big, -d * 0.5); m.stop = maxf(m.stop, 0.07); m.weaver.squash = -0.3; m._learn("k_fire") if e.type == "fire" else null; for i in 3: fx.throw("cloth", p, 4, 15, d)
		"boom":
			if far > 40: return true
			var ours: bool = e.ours; blasts.boom(p, P.N.wide * 0.86, 0.7, -0.6); S.play("boom_keg", -1 if ours else -4, 0.95 + randf() * 0.1); m.shake(clampf(0.75 - far * 0.03, 0.15, 0.7)); if ours: m.stop = maxf(m.stop, 0.06)
			fx.throw("wood", p, 12, 16, Vector2(0, 0.7)); fx.throw("gold", p, 3, 14, Vector2(0, 0.7)); m.place.struck(0.2, p.x)
		"blown": m.weaver.squash = -0.35; B.ring(p, 2.4, GOLD, 0.3, 0.1); m.hud.pop(Vector3(p.x, p.y + 1.6, 1), "UP YOU GO", GOLD, 30)
		"ball_up": m.weaver.squash = 0.4; S.play("spring", -6, 1.1); B.dust(p, 8, 5, 0.8); B.ring(p, 1.7, GOLD, 0.25, 0.08)
		"ball_wall": if far < 26: S.play("ball_wall", -9); B.dust(p, 6, 4, 0.8)
		"ball_gone": return true
		"let_down": if far < 26: S.play("creak", -16, 1.2)
		"spat": if far < 26: S.play("spit", -7); for q in pops: if q[0].p == p: q[2] = 0.0
		"lob": S.play("whistle_down", -12)
		"keg_down": S.play("fuse_short", -6); B.dust(p - Vector2(0, 0.6), 7, 4, 0.8); m.shake(0.14)
		"cast_off": S.play("bell_ship", -6); S.play("creak", -9, 0.7); m._learn("k_ship"); m.hud.say("ALL ABOARD", GOLD)
		"aground": S.play("crates", -2, 0.7); S.play("creak", -4, 0.6); m.shake(0.8, Vector2(0.4, 0.1)); B.dust(p, 20, 8, 2.0); fx.throw("wood", p, 14, 13, Vector2(1, 0.8))
		"ship_back": S.play("creak", -13, 0.9)
		"wind_up": m._learn("k_wind"); S.play("gust", -9, 1.2)
		_: return false
	return true
## through himself: the one moment of the way that belongs to nobody else
func _through(p: Vector2) -> void:
	hole.position = Vector3(clampf(-2.4, -9.0, -1.0), clampf(p.y - face.position.y, 2.5, 14.0), 0.3); var fx = plus.fx; m.stop = maxf(m.stop, 0.12); m.slow = minf(m.slow, 0.30); m.sfx.big("tear_face", 0, 1.0); m.shake(1.0, Vector2(0.6, 0.2)); m.bits.flash(p, 6.0, Color(1, 0.92, 0.75)); fx.wave(p, 7.0, GOLD); plus.cheer = 1.6
	for q in [["cloth", 20, 17.0], ["gold", 14, 16.0], ["wood", 16, 15.0], ["porcelain", 14, 15.0]]: fx.throw(q[0], p, q[1], q[2], Vector2(1, 0.5))
	m.hud.say("THROUGH HIS OWN FACE", GOLD)
