extends "res://view/cine.gd"
# PAINT+: the painted world built anew. A town that made puppets: mills, a theatre, a clock, reels as big as houses, marionettes that still hang there (the kit of tools/blender/world.py), smoke, steam, shafts of light, machines that turn far away.
# Only looks: floors, edges, rings and everybody's size stay what the rules say. What it replaces (boxes of view/road.gd) is hidden, not taken away. What moves in a blow comes from cine.gd and view/plus_fx.gd.
const PAINT := preload("res://shaders/plus.gdshader"); const TOWN := preload("res://shaders/plus_town.gdshader"); const AIR := preload("res://shaders/plus_air.gdshader"); const BEAM := preload("res://shaders/plus_beam.gdshader"); const MODEL := preload("res://models/world.glb"); const KING := preload("res://models/king_plus.glb"); const Fx := preload("res://view/plus_fx.gd"); const Stage_ := preload("res://view/hud_plus.gd")
const L := {"id": 6, "floor": ["8A7B62", "D9C08C"], "steel1": "43575E", "steel2": "5C8A88", "brass": "E8A93A", "rust": "A9592F", "dark": "2B2A35", "bone": "F7EEDC", "red": "B3202A", "cloak": "2463E8", "scarf": "F23A22",
	"shade": "6F86B4", "bounce": "8C6A58", "haze": "B9C4B2", "edge": "FFE2A6", "ink": "1E1A26", "night": "2A2438", "veil": ["22303A", 0.0], "far": {"high": "4E93B4", "mid": "B4D3C6", "low": "FFD9A0", "disc": "FFF3CF", "far": "C6C7B0", "near": "8B9892", "lamp": "FFE2A0"}, "halo": "FFF4D8", "outer": "16121E", "sun": "FFE3AE", "tilt": Vector3(-36, 52, 0)}
const PAL := ["D9C9A6", "B8664A", "5F838C", "9C6A40", "46595F", "3F918C", "EBA934", "F7EEDC", "B3202A", "EBDDBE", "FFDD90", "55889E", "CDAA6E", "62A591", "C1935C", "2B2A35"]
const ROLE := {"floor": 16, "steel1": 4, "steel2": 5, "brass": 6, "rust": 3, "dark": 15, "bone": 7, "red": 8, "cloak": 9, "scarf": 9}
const WIDE := 44.0      # so long is a piece of the world that is drawn or not drawn at once
static func paint(grain: Texture2D) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = PAINT; dress(m, grain); return m
static func dress(m: ShaderMaterial, grain: Texture2D) -> void:
	m.set_shader_parameter("pal", PackedColorArray(PAL.map(func(q): return Color(q)))); m.set_shader_parameter("grain", grain); for k in ["shade", "bounce", "haze", "night"]: m.set_shader_parameter(k, Color(L[k]))
	m.set_shader_parameter("low", Color(L.far.low)); m.set_shader_parameter("sunny", Color(L.sun))
var place; var w; var kit := {}; var bag := {}; var mat: ShaderMaterial; var town: ShaderMaterial; var air: ShaderMaterial; var beam: ShaderMaterial; var rng := RandomNumberGenerator.new(); var puffs := {}; var beams := {}; var spin := []; var sway := []; var fx = null
func setup(main, s: ShaderMaterial, c: Camera3D, grain: Texture2D, ink: Color) -> void:
	super(main, s, c, grain, ink); place = main.place; w = main.w; rng.seed = 77; mat = paint(grain); town = paint(grain); town.shader = TOWN; town.set_shader_parameter("toward", Basis.from_euler(Vector3(deg_to_rad(L.tilt.x), deg_to_rad(L.tilt.y), 0)).z); air = ShaderMaterial.new(); air.shader = AIR; air.set_shader_parameter("grain", grain); air.set_shader_parameter("smoke", Color("7F93A0")); air.set_shader_parameter("warm", Color("FFE6B8")); air.set_shader_parameter("steam", Color("F2F4EC")); air.render_priority = -40
	beam = ShaderMaterial.new(); beam.shader = BEAM; beam.set_shader_parameter("grain", grain); beam.set_shader_parameter("tint", Color("FFD99A")); beam.render_priority = -39
	var src := MODEL.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): kit[String(n.name)] = n.mesh
	src.free(); if not w.j: return
	_town(); _train(); _yard(); if w.stage and w.stage.on: _backstage()
	_hall(); _done()
	fx = Fx.new(); add_child(fx); fx.setup(main, mat, grain, ink); tier(main.level); main.weaver.cloth.visible = false; if main.hud: var skin := Stage_.new(); skin.setup(main.hud); main.hud.dress(skin)
## what this device holds (COST in main.gd): the weaker, the coarser what is far, the less smoke, and in the end neither smoke nor shafts of light. What threatens or carries never changes
func tier(n: int) -> void:
	get_viewport().mesh_lod_threshold = [1.5, 2.5, 3.5, 5.0, 5.0, 6.0][clampi(n, 0, 5)]; if fx: fx.most = [1.0, 1.0, 0.8, 0.6, 0.5, 0.4][clampi(n, 0, 5)]
	for q in get_children(): if q is MultiMeshInstance3D and q.material_override == air: q.visible = n < 5; q.multimesh.visible_instance_count = -1 if n < 2 else int(q.multimesh.instance_count * (0.7 if n < 4 else 0.4))
	for q in get_children(): if q is MultiMeshInstance3D and q.material_override == beam: q.visible = n < 4
## behind the curtain one of everything that will ever fly, so that the first blow does not stop the picture
func first(at: Vector3) -> void: if fx: fx.first(at)
func event(e: Dictionary) -> void:
	super(e); if fx: fx.event(e)
	if e.type in MOMENT and m.prefs.zooms: punch = maxf(punch, MOMENT[e.type])
## a second one of the same colour (duplicate() also writes down what was never set, and that is how a floor is known)
static func _copy(a: ShaderMaterial) -> ShaderMaterial:
	var o := ShaderMaterial.new(); o.shader = a.shader; for u in a.shader.get_shader_uniform_list(): var v = a.get_shader_parameter(u.name); if v != null: o.set_shader_parameter(u.name, v)
	return o
## the richer body of the king: the same parts on the same joints. His own copies of the colours, so that he alone shows what was done to him
static func dress_king(b) -> void:
	var src := KING.instantiate(); for k in b.mats: b.mats[k] = _copy(b.mats[k]) if b.mats[k] is ShaderMaterial else b.mats[k]
	for n in b.find_children("*", "MeshInstance3D", true, false):
		if not n.has_meta("part"): continue
		n.mesh = src.find_child(n.get_meta("part"), true, false).mesh; for i in n.mesh.get_surface_count(): n.set_surface_override_material(i, b.mats[n.mesh.surface_get_material(i).resource_name.get_slice(".", 0)])
	for q in [[0, "seg0"], [1, "seg1"], [2, "thumb"]]:
		var me: ArrayMesh = src.find_child(q[1], true, false).mesh.duplicate(); for i in me.get_surface_count(): me.surface_set_material(i, b.mats[me.surface_get_material(i).resource_name.get_slice(".", 0)])
		b.mm[q[0]].mesh = me
	src.free()
const MOMENT := {"cut_rope": 1.0, "boss_die": 1.0, "bowl": 0.6, "finish": 0.8, "steal": 0.5}; var punch := 0.0; var roll := 0.0; var yaw := 0.0; var wide := 0.0; var broken := 0.0
## the eye: it leans a little into a swing, looks a little ahead, opens with speed, and for a moment comes closer when something great happened. Never turns off the way, never takes the hand off him; ZOOM OFF = nothing of it
func _eye(dt: float) -> void:
	if m.mode != "play" or not m.prefs.zooms: cam.fov = 36.0; return
	var pl = m.pl; punch = maxf(0.0, punch - dt * 1.7); var e := 1.0 - exp(-3.0 * dt); roll = lerpf(roll, clampf(-pl.v.x * 0.0011, -0.018, 0.018) if pl.a else 0.0, e); yaw = lerpf(yaw, clampf(-pl.v.x * 0.0012, -0.022, 0.022), e); wide = lerpf(wide, smoothstep(12.0, 26.0, pl.speed()), e)
	cam.rotation.z += roll; cam.rotation.y += yaw; cam.fov = 36.0 + 2.2 * wide - 2.6 * smoothstep(0.0, 0.55, punch); beam.set_shader_parameter("power", 0.22 + 0.30 * punch)
## what the fight has done to him so far, on his face and in his coat
func _hurt() -> void:
	var b = m.boss; if not m.court or not b: return
	var k := 0.0; for l in b.limbs: k += 1.0 - clampf(l.hp / l.HP, 0, 1)
	k /= b.limbs.size(); if absf(k - broken) < 0.004: return
	broken = k; for n in ["bone", "plate", "brass"]: m.beast.mats[n].set_shader_parameter("hurt", k)
func _exit_tree() -> void:
	get_viewport().mesh_lod_threshold = 1.0; cam.fov = 36.0; if m and is_instance_valid(m.hud): m.hud.dress(null)
	if m and is_instance_valid(m.weaver): m.weaver.cloth.visible = true
# ------------------------------------------------------------------ putting things down
func put(name_: String, at: Vector3, size = 1.0, turn := 0.0, roll := 0.0, into: Node3D = null) -> void:
	var sc: Vector3 = size if size is Vector3 else Vector3.ONE * size; var k := [into, int(floor(at.x / WIDE)), name_, at.z > -7.5]; if not bag.has(k): bag[k] = []
	bag[k].append(Transform3D(Basis.from_euler(Vector3(0, turn, roll)) * Basis.from_scale(sc), at))
func one(name_: String, at: Vector3, size = 1.0) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = kit[name_]; n.material_override = town if at.z < -10.0 else mat; n.position = at; n.scale = size if size is Vector3 else Vector3.ONE * size; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); return n
func turning(name_: String, at: Vector3, r: float, speed: float) -> void: spin.append([one(name_, at, Vector3(r, r, r * 0.8)), speed])
func hanging(name_: String, at: Vector3, size := 1.0) -> void: sway.append([one(name_, at, size), rng.randf() * TAU, 0.05 + rng.randf() * 0.04])
func smoke(at: Vector3, n := 6, size := 2.0, what := 0.0, quick := 0.12) -> void:
	var k := int(floor(at.x / WIDE)); if not puffs.has(k): puffs[k] = []
	for i in n: puffs[k].append([at, Color((i + rng.randf() * 0.5) / n, size * (0.8 + rng.randf() * 0.5), quick * (0.9 + rng.randf() * 0.1) if what > 1.5 else quick, what)])
func dust(x0: float, x1: float, y0: float, y1: float, n: int) -> void: for i in n: smoke(Vector3(lerpf(x0, x1, rng.randf()), lerpf(y0, y1, rng.randf()), -6.0 + rng.randf() * 8.0), 1, 0.07 + rng.randf() * 0.08, 2.0, 0.08)
func shaft(at: Vector3, wide: float, long: float, lean := -0.42) -> void:
	var k := int(floor(at.x / WIDE)); if not beams.has(k): beams[k] = []
	beams[k].append(Transform3D(Basis.from_euler(Vector3(0, 0, lean)) * Basis.from_scale(Vector3(wide, long, 1)), at + Vector3(0, -long / 2, 0).rotated(Vector3(0, 0, 1), lean)))
func _many(mesh: Mesh, m: Material, all: Array, into: Node3D, shadow: bool) -> MultiMeshInstance3D:
	var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.use_custom_data = true; q.mesh = mesh; q.instance_count = all.size(); for i in all.size(): var a = all[i]; q.set_instance_transform(i, a if a is Transform3D else Transform3D(Basis(), a[0])); q.set_instance_custom_data(i, Color(rng.randf(), 0, 0) if a is Transform3D else a[1])
	var n := MultiMeshInstance3D.new(); n.multimesh = q; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; (into if into else self).add_child(n); return n
func _done() -> void:
	for k in bag: _many(kit[k[2]], mat if k[3] or k[0] else town, bag[k], k[0], k[3] and k[0] == null)
	var q := QuadMesh.new(); q.size = Vector2.ONE; for k in puffs: var n := _many(q, air, puffs[k], null, false); n.extra_cull_margin = 14.0
	for k in beams: _many(q, beam, beams[k], null, false)
	bag.clear(); puffs.clear(); beams.clear()
static func _off(n: Node) -> void: if n is GeometryInstance3D: n.visible = false; n.layers = 0
## the boxes of before: houses, chimneys, their painted lamps, the land behind the train
static func clear_boxes(place) -> void:
	var main = place.get_parent(); if main.court and main.beast: dress_king(main.beast)
	if not place.road: return
	for n in place.get_children() + place.road.gone_n.get_children() + place.road.next_n.get_children():
		if n is MeshInstance3D and n.material_override and n.has_meta("x"):
			var o = n.material_override; var x: float = n.get_meta("x"); if o is StandardMaterial3D and o.emission_enabled and n.get_aabb().get_center().z < -9.0: _off(n)
			if o in place.road.old or x < -215 and o in [place.road.rust, place.road.dark] or x < 100 and o == place.skin.pipe: _off(n)
	for n in place.road.far.get_children(): _off(n)
# ------------------------------------------------------------------ the roofs
const STREET := [0, 2, 5, 1, 7, 3, 6, 4, 2, 0, 7, 5, 3, 1, 6, 2, 4, 0, 5, 7]
const LOTS := [["chimney", "skylight", "vent"], ["tub", "cowl", "reel"], ["shears", "chimney2", "pipes"], ["needle", "vent", "crane"], ["line", "chimney", "reels"], ["crane", "chimney2", "skylight"], ["reels", "tub", "cowl"], ["pipes", "chimney", "needle"]]      # what one roof has and the next has not
func _wide(name_: String) -> float: return kit[name_].get_aabb().size.x
func _row(x: float, x1: float, z: float, y: float, dy: float, gap: float, start: int) -> void:
	var i := start
	while x < x1:
		var h := "house%d" % STREET[i % STREET.size()]; var l := _wide(h); var top := y + rng.randf() * dy; put(h, Vector3(x + l / 2, top, z - rng.randf() * 2.0)); if rng.randf() < 0.45: smoke(Vector3(x + l * (0.12 if h in ["house0", "house3"] else 0.8), top + 7.0, z - 5.0), 6, 2.6)
		x += l * 0.94 + rng.randf() * gap; i += 1
func _town() -> void:
	_row(-700, -212, -13.0, -46.5, 4.5, 7.0, 0); _row(-706, -206, -27.0, -43.0, 6.0, 5.0, 3)
	var x := -715.0; var i := 0; while x < -190: var f: String = ["far0", "far3", "far2", "far1", "far0", "far4", "far2"][i % 7]; put(f, Vector3(x, -41.0 + rng.randf() * 5.0, -46.0 - rng.randf() * 8.0), 1.0 + rng.randf() * 0.3); x += 17 + rng.randf() * 12; i += 1
	i = 0
	for s in w.solids:
		var b: Rect2 = s.r; if s.kind != "solid" or b.end.x > -190 or b.end.y < -61 or b.size.x < 6 or b.end.y > -20: continue
		_front(b, i); _top(b, i); i += 1
	dust(-660, -240, -40, -24, 70); for k in 16: shaft(Vector3(-650 + k * 27 + rng.randf() * 9, -17 + rng.randf() * 4, -9 - rng.randf() * 10), 5 + rng.randf() * 4, 34)
## the wall under the edge he runs on: shop, window, hatch, a gutter
func _front(b: Rect2, i: int, deep := 1) -> void:
	var n := maxi(1, int(round(b.size.x / 4.0))); var l := b.size.x / n; for k in n: for q in deep: put("face%d" % ((i * 3 + k * 7 + k / 3 + q) % 4), Vector3(b.position.x + (k + 0.5) * l, b.end.y - q * 18.0, 1.66), Vector3(l / 4.0, 1, 1)); put("edge", Vector3(b.position.x + (k + 0.5) * l, b.end.y, 1.64), Vector3(l / 4.0, 1, 1)) if q == 0 else null
## behind the rail the roof goes on, and something stands there
func _top(b: Rect2, i: int) -> void:
	var n := maxi(1, int(round(b.size.x / 4.0))); var l := b.size.x / n; for k in n: put("deck", Vector3(b.position.x + (k + 0.5) * l, b.end.y - 0.03, -4.2), Vector3(l / 4.0, 1, 1)); if k % 2 == i % 2: put("parapet", Vector3(b.position.x + (k + 0.5) * l, b.end.y, -9.2), Vector3(l / 4.0, 1, 1))
	var lot: Array = LOTS[i % LOTS.size()]; var x := b.position.x + 3.0; var k := 0
	while x < b.end.x - 2.5:
		var t: String = lot[(k + (k / 3)) % 3]; put(t, Vector3(x, b.end.y, -6.4 - rng.randf() * 1.2), 1.0, rng.randf_range(-0.25, 0.25) if t in ["reel", "tub", "vent", "cowl", "chimney2"] else 0.0); if t.begins_with("chimney"): smoke(Vector3(x, b.end.y + (4.9 if t == "chimney" else 6.2), -6.8), 6, 1.5)
		if t in ["cowl", "vent"]: smoke(Vector3(x - 0.6, b.end.y + 1.7, -6.0), 4, 0.8, 1.0, 0.35)
		x += 5.5 + rng.randf() * 4.5; k += 1
# ------------------------------------------------------------------ the train: panels on the wagons, a street that goes by
func _train() -> void:
	var r = place.road; var y: float = w.j.TOP - 3.0
	for i in r.cars.size(): var c: Array = w.j.CARS[i]; var l: float = c[1] - c[0]; var n := maxi(1, int(round(l / 4.0))); for k in n: put("side", Vector3((k + 0.5) * l / n - l / 2, -0.18, 1.22), Vector3(l / n / 4.0, 1, 1), 0, 0, r.cars[i].n)
	if true: for i in r.cars.size(): var c: Array = w.j.CARS[i]; var l: float = c[1] - c[0]; for sx in [-1.0, 1.0]: for d in [1.7, 3.5]: put("wheel", Vector3(sx * (l / 2 - d), -2.45, 0.74), 1.0, 0, 0, r.cars[i].n)
	for c in 5: var x := 0.0; var i := 0; while x < 66.0: var h := "house%d" % [0, 4, 2, 6, 1, 7][i]; var l := _wide(h); put(h, Vector3(-134 + (c - 2.5) * 72.0 + x + l / 2, y + [2.0, 7.0, 0.0, 4.0, 3.0, 1.0][i], -25.0), 1.0, 0, 0, r.far); x += l + 1.5; i += 1
	x_far(-250, 0, -58.0, -50.0)
func x_far(x: float, x1: float, y: float, z: float) -> void: var i := 0; while x < x1: put(["far3", "far0", "far1", "far4", "far2"][i % 5], Vector3(x, y + rng.randf() * 6.0, z - rng.randf() * 6.0), 1.1); x += 21 + rng.randf() * 9; i += 1
# ------------------------------------------------------------------ the yard with the wheels, and the shaft up into the theatre
func _yard() -> void:
	_row(-60, 96, -24.0, -52.0, 8.0, 3.0, 5); _row(-60, 110, -34.0, -38.0, 10.0, 3.0, 9); x_far(-50, 130, -36.0, -56.0); var i := 3
	for s in w.solids:
		var b: Rect2 = s.r; if s.kind != "solid" or b.position.x < -50 or b.end.x > 126 or b.size.x < 6: continue
		_front(b, i, 1 if b.size.y < 20 else 4); i += 1
	for i2 in w.j.presses.size():      # the stamps: a painted plate and a wheel in place of a bare block
		var p: Dictionary = w.j.presses[i2]; var l: float = p.x1 - p.x0; var n := maxi(1, int(round(l / 4.0))); for k in n: put("side", Vector3((k + 0.5) * l / n - l / 2, 3.46, 1.32), Vector3(l / n / 4.0, 1.42, 1), 0, 0, place.road.presses[i2].n)
		put("gear", Vector3(0, 6.4, -0.6), 1.9, 0, 0, place.road.presses[i2].n)
	var b := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(18, 62, 1); b.mesh = bm; b.position = Vector3(96, -8, -5.4); var fm := paint(place.grain); var pal := PAL.duplicate(); pal[1] = "7A4238"; fm.set_shader_parameter("pal", PackedColorArray(pal.map(func(q): return Color(q)))); fm.set_shader_parameter("role", 1.0); b.material_override = fm; add_child(b)      # the chimney he climbs: old brick, the fire below paints it
	for k in 3: turning("gear2", Vector3(96, -20 + k * 13.0, -4.6), 3.4, 0.10 if k % 2 else -0.08)
	var g: float = w.j.TOP; for k in 2: put("face%d" % (k * 2), Vector3(-10.5, g + 26.6 + k * 18.0, -1.34), Vector3(1.25, 1, 1))      # the gate house
	put("column", Vector3(-10.5, g, -8.0), Vector3(1.2, 0.34, 1.2)); put("gear", Vector3(-10.5, g + 14.0, -0.7), 1.7); put("edge", Vector3(-10.5, g + 9.2, -1.3), Vector3(1.4, 1.5, 1))
	for q in [["reels", -36], ["crane", -26], ["crate", -14], ["reel", -4], ["pipes", 8], ["tub", 20], ["crate", 49], ["reels", 84]]: put(q[0], Vector3(q[1], -60, -5.6 - rng.randf()), 1.0)
	for q in [["loom", -18, -13.0], ["loom", 70, -14.0], ["rack", 40, -15.0]]: put(q[0], Vector3(q[1], -60, q[2]))
	turning("gear", Vector3(12, -50, -14), 6.5, 0.10); turning("gear2", Vector3(21.5, -54, -14), 3.6, -0.18); turning("gear2", Vector3(80, -46, -17), 7.0, -0.08); turning("gear", Vector3(68, -30, -19), 5.0, 0.12)
	for k in 8: shaft(Vector3(-40 + k * 18, -22 + k * 2.0, -10 - rng.randf() * 6), 6, 40)
	dust(-48, 110, -58, -30, 40); for x in [-30.0, 6.0, 62.0]: smoke(Vector3(x, -59.5, -8), 6, 1.6, 1.0, 0.22)
# ------------------------------------------------------------------ backstage: every forty metres another workshop
func _backstage() -> void:
	var y := 4.0; var X: float = w.Stage.X0; var i := 0; var x := X + 4.0
	while x < w.ARENA.position.x - 34:      # a wall of columns far behind, one thing before it, something that hangs
		put("column", Vector3(x, y - 6, -27.0), 1.15); put("column", Vector3(x + 17, y - 6, -31.0), 1.25); put("swag", Vector3(x + 8.5, y + 24, -27.0), Vector3(2.1, 1.6, 1.2)); if i % 2 == 0: put("balcony", Vector3(x + 8.5, y + 8, -29.0), 1.5)
		match i % 5:
			0: put("rack", Vector3(x + 9, y - 1, -14.0)); hanging("doll0", Vector3(x + 21, y + 19, -12.0), 1.3)
			1: put("loom", Vector3(x + 7, y - 2, -13.5), 1.2); turning("gear", Vector3(x + 21, y + 9, -17.0), 4.6, 0.12); turning("gear2", Vector3(x + 26.4, y + 6.2, -17.0), 2.5, -0.22)
			2: hanging("doll1", Vector3(x + 5, y + 17, -11.0), 1.2); hanging("doll2", Vector3(x + 13, y + 20, -14.0), 1.4); put("rack", Vector3(x + 24, y - 3, -17.0), 1.1)
			3: turning("gear2", Vector3(x + 9, y + 7, -18.0), 7.0, 0.07); put("reels", Vector3(x + 9, y - 1, -9.0), 1.5); hanging("doll0", Vector3(x + 22, y + 18, -13.0), 1.2)
			4: put("loom", Vector3(x + 22, y - 2, -15.0), 1.3); hanging("doll2", Vector3(x + 6, y + 18, -12.0), 1.25); hanging("doll1", Vector3(x + 14, y + 21, -16.0), 1.3)
		put("curtain", Vector3(x + 30, y + 22, -10.0), Vector3(1.0 if i % 2 else -1.0, 1.15, 1)); put("batten", Vector3(x + 14, y + 23.0, -21.0)); shaft(Vector3(x + 10, y + 26, -9.0), 6, 40); shaft(Vector3(x + 25, y + 28, -15.0), 8, 44, -0.36); x += 34; i += 1
	for s in w.solids:
		var b: Rect2 = s.r; if s.kind != "solid" or b.position.x < X - 1 or b.end.x > w.ARENA.position.x + 1 or b.size.x < 3 or b.end.y > 40: continue
		_lights(b.position.x, b.end.x, b.end.y)
	dust(X, w.ARENA.position.x, y, y + 18, 60)
func _lights(x0: float, x1: float, y: float) -> void: var n := int((x1 - x0) / 2.6); for k in n: put("shell", Vector3(x0 + (k + 0.5) * (x1 - x0) / n, y - 0.42, 1.5))
# ------------------------------------------------------------------ the king's hall: his theatre
func _hall() -> void:
	var a: Rect2 = w.ARENA; var y := a.position.y; var mid := a.get_center().x; _lights(a.position.x - 3, a.end.x + 3, y)
	for i in 7: put("column", Vector3(mid + (i - 3) * 15.0, y - 5, -30.0), Vector3(1.3, 1.5, 1.3)); if i < 6: put("swag", Vector3(mid + (i - 2.5) * 15.0, y + 31, -29.0), Vector3(1.9, 1.7, 1.2)); for q in [3.0, 15.0]: put("balcony", Vector3(mid + (i - 2.5) * 15.0, y + q, -31.0), 1.6)
	for s in [-1.0, 1.0]:
		put("curtain", Vector3(mid + s * 40.0, y + 31, -10.5), Vector3(s * -2.2, 1.45, 1.4)); put("rack", Vector3(mid + s * 31.0, y - 1, -19.0), 1.15); turning("gear", Vector3(mid + s * 20.5, y + 22, -25.0), 6.0, 0.08 * s); turning("gear2", Vector3(mid + s * 28.6, y + 17.0, -25.0), 3.4, -0.14 * s); hanging("doll1" if s > 0 else "doll0", Vector3(mid + s * 24.0, y + 23, -17.0), 1.3); hanging("doll2", Vector3(mid + s * 34.0, y + 21, -15.0), 1.2)
	for i in 8: put("swag", Vector3(mid + (i - 3.5) * 11.4, y + 33.5, -7.5), Vector3(1.45, 1.1, 1.0))
	for i in 5: shaft(Vector3(mid - 26 + i * 15, y + 32, -12.0 - i % 2 * 6.0), 7, 50, -0.40)
	dust(a.position.x, a.end.x, y, y + 22, 40)
func _process(dt: float) -> void:
	super(dt); if m.paused: return
	_eye(dt); _hurt()
	var x := cam.position.x; for q in spin: if absf(q[0].position.x - x) < 70: q[0].rotation.z += q[1] * dt
	for q in sway: if absf(q[0].position.x - x) < 60: q[0].rotation.z = sin(clock * 0.8 + q[1]) * q[2]; q[0].rotation.y = sin(clock * 0.37 + q[1] * 2.0) * 0.4
