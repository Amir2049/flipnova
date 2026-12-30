extends "res://view/cine.gd"
# PAINT+: the painted world built anew. A town that made puppets: mills, a theatre, a clock, reels as big as houses, marionettes that still hang there (the kit of tools/blender/world.py), smoke, steam, shafts of light, machines that turn far away.
# Only looks: floors, edges, rings and everybody's size stay what the rules say. What it replaces (boxes of view/road.gd) is hidden, not taken away. What moves in a blow comes from cine.gd and view/plus_fx.gd.
const STROKES := preload("res://models/strokes.webp"); const Light := preload("res://view/light.gd"); const BIRD := preload("res://shaders/plus_bird.gdshader"); const LINE := preload("res://shaders/plus_line.gdshader"); const HALO := preload("res://shaders/plus_halo.gdshader"); const PAINT := preload("res://shaders/plus.gdshader"); const TOWN := preload("res://shaders/plus_town.gdshader"); const AIR := preload("res://shaders/plus_air.gdshader"); const BEAM := preload("res://shaders/plus_beam.gdshader"); const MODEL := preload("res://models/world.glb"); const KING := preload("res://models/king_plus.glb"); const Fx := preload("res://view/plus_fx.gd"); const Stage_ := preload("res://view/hud_plus.gd"); const Stays := preload("res://view/stays.gd"); const Climb := preload("res://view/climb.gd"); const Shows := preload("res://view/props.gd")
const L := {"id": 6, "floor": ["6E68B0", "DCCBF4"], "steel1": "3E4E86", "steel2": "4C8CB0", "brass": "FFC040", "rust": "A650A8", "dark": "26224A", "bone": "F7EEDC", "red": "CC2048", "cloak": "2463E8", "scarf": "F23A22",
	"shade": "6A7CD0", "bounce": "9C64B0", "haze": "C4BCE8", "edge": "FFE4C0", "ink": "1E1A26", "night": "2A2438", "veil": ["22303A", 0.0], "far": {"high": "4E93B4", "mid": "B4D3C6", "low": "FFD9A0", "disc": "FFF3CF", "far": "C6C7B0", "near": "8B9892", "lamp": "FFE2A0"}, "halo": "FFF4D8", "outer": "16121E", "sun": "FFE3AE", "tilt": Vector3(-36, 52, 0)}
const PAL := ["E2D6F2", "8E62C4", "5C86B8", "7A4FA6", "45507E", "2FA79E", "FFC23E", "FFF3E4", "D01F48", "F4DFF0", "FFE59C", "4FA0D8", "F09CB4", "58C8B4", "C070B4", "26204A"]
const ROLE := {"floor": 16, "steel1": 4, "steel2": 5, "brass": 6, "rust": 3, "dark": 15, "bone": 7, "red": 8, "cloak": 9, "scarf": 9}
const WIDE := 44.0      # so long is a piece of the world that is drawn or not drawn at once
static func paint(grain: Texture2D) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = PAINT; dress(m, grain); return m
static func dress(m: ShaderMaterial, grain: Texture2D) -> void:
	m.set_shader_parameter("pal", PackedColorArray(PAL.map(func(q): return Color(q)))); m.set_shader_parameter("grain", grain); m.set_shader_parameter("strokes", STROKES)
var ropes = null; var climb = null; var shows = null
var place; var w; var kit := {}; var bag := {}; var mat: ShaderMaterial; var town: ShaderMaterial; var air: ShaderMaterial; var beam: ShaderMaterial; var rng := RandomNumberGenerator.new(); var puffs := {}; var beams := {}; var spin := []; var sway := []; var fx = null
func setup(main, s: ShaderMaterial, c: Camera3D, grain: Texture2D, ink: Color) -> void:
	super(main, s, c, grain, ink); place = main.place; w = main.w; rng.seed = 77; mat = paint(grain); town = paint(grain); town.shader = TOWN; var tp := PAL.duplicate(); if main.w.j: tp[6] = "E49CDC"; tp[13] = "7C9CE8"; tp[3] = "6C4CB0"; town.set_shader_parameter("pal", PackedColorArray(tp.map(func(q): return Color(q))));      # gold is for what is near: in the violet distance it would be brown
	air = ShaderMaterial.new(); air.shader = AIR; air.set_shader_parameter("grain", grain); air.set_shader_parameter("smoke", Color("7F93A0")); air.set_shader_parameter("warm", Color("FFE6B8")); air.set_shader_parameter("steam", Color("F2F4EC")); air.render_priority = -40
	beam = ShaderMaterial.new(); beam.shader = BEAM; beam.set_shader_parameter("grain", grain); beam.set_shader_parameter("tint", Color("FFD99A")); beam.render_priority = -39
	var src := MODEL.instantiate(); for n in src.find_children("*", "MeshInstance3D", true, false): kit[String(n.name)] = n.mesh
	src.free(); if w.j: var in_ := load("res://models/theatre.glb").instantiate() as Node; for n in in_.find_children("*", "MeshInstance3D", true, false): kit[String(n.name)] = n.mesh
	if not w.j and not w.sky: return
	if w.j: _built()
	_lines(); if not w.stays.list.is_empty(): ropes = Stays.new(); add_child(ropes); ropes.setup(main, self)
	sheet.set_shader_parameter("strokes", STROKES); word = Label3D.new(); word.font = load("res://fonts/sancreek-latin-400-normal.woff2"); word.font_size = 150; word.pixel_size = 0.022; word.outline_size = 44; word.modulate = Color("FFE2A0"); word.outline_modulate = Color("7A1420"); word.no_depth_test = true; word.render_priority = 6; word.outline_render_priority = 5; word.visible = false; add_child(word)
	halo = MeshInstance3D.new(); var hq := QuadMesh.new(); hq.size = Vector2(6.4, 6.4); halo.mesh = hq; var hm := ShaderMaterial.new(); hm.shader = HALO; hm.set_shader_parameter("strokes", STROKES); hm.render_priority = -20; halo.material_override = hm; halo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(halo)
	fx = Fx.new(); add_child(fx); fx.setup(main, mat, grain, ink); tier(main.level); main.weaver.cloth.visible = false; if main.hud: var skin := Stage_.new(); skin.setup(main.hud); main.hud.dress(skin)
func _built() -> void:
	climb = Climb.new(); add_child(climb); climb.setup(m, self); if w.props: shows = Shows.new(); add_child(shows); shows.setup(m, self)
	_town(); _train(); _yard(); if w.stage and w.stage.on: _backstage()
	_hall(); _doors(); _done()
## a mesh whose tangents say where outwards is, the same for all faces that meet in a point: a line that is grown from it has no gaps
static var closed_ := {}
static func closed(me: Mesh) -> Mesh:
	if closed_.has(me): return closed_[me]
	var sum := {}; var all := []
	for i in me.get_surface_count(): var a := me.surface_get_arrays(i); all.append(a); for j in a[Mesh.ARRAY_VERTEX].size(): var k: Vector3i = Vector3i((a[Mesh.ARRAY_VERTEX][j] * 500.0).round()); sum[k] = sum.get(k, Vector3.ZERO) + a[Mesh.ARRAY_NORMAL][j]
	var o := ImporterMesh.new()      # with its coarser steps again: the far and the weak draw fewer of them
	for i in all.size():
		var a: Array = all[i]; var t := PackedFloat32Array(); for j in a[Mesh.ARRAY_VERTEX].size(): var n: Vector3 = sum[Vector3i((a[Mesh.ARRAY_VERTEX][j] * 500.0).round())]; n = n.normalized() if n.length() > 0.05 else a[Mesh.ARRAY_NORMAL][j]; t.append_array([n.x, n.y, n.z, 1.0])
		a[Mesh.ARRAY_TANGENT] = t; var f := 0; if a[Mesh.ARRAY_BONES] != null and a[Mesh.ARRAY_BONES].size() == a[Mesh.ARRAY_VERTEX].size() * 8: f = Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS
		o.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, me.surface_get_material(i), "", f)
	o.generate_lods(60.0, 0.0, []); closed_[me] = o.get_mesh(); return closed_[me]
var line: ShaderMaterial; var line2: ShaderMaterial; var bodies := []
func _line(px: float) -> ShaderMaterial: var q := ShaderMaterial.new(); q.shader = LINE; q.set_shader_parameter("px", px); q.set_shader_parameter("ink", Color(L.outer)); return q
## he, his reel and his needle get closed meshes and the line; the small ones the same
static func _swap(n: MeshInstance3D, me: Mesh) -> void:
	var was := []; for i in n.mesh.get_surface_count(): was.append(n.get_surface_override_material(i))
	n.mesh = me; for i in was.size(): n.set_surface_override_material(i, was[i])
static func _made(n) -> bool: return n is MeshInstance3D and n.mesh is ArrayMesh and n.mesh.get_surface_count() > 0 and n.mesh.surface_get_material(0) != null
func _lines() -> void:
	line = _line(2.4); line2 = _line(1.8); var y = m.weaver
	if "skin" in y:
		for n in y.find_children("*", "MeshInstance3D", true, false): if _made(n): bodies.append([n, n.mesh]); _swap(n, closed(n.mesh))
		for k in y.skin: if y.skin[k] is ShaderMaterial: y.skin[k].next_pass = line
	if m.pups:
		var p = m.pups; for n in p.find_children("*", "MeshInstance3D", true, false): if _made(n): _swap(n, closed(n.mesh))
		for k in p.mesh: p.mesh[k] = closed(p.mesh[k])
		for k in p.mats: if p.mats[k] is ShaderMaterial: p.mats[k].next_pass = line2
	if m.strong:
		var p = m.strong; for n in p.find_children("*", "MeshInstance3D", true, false): if _made(n) and n.mesh.surface_get_material(0).resource_name != "kit": _swap(n, closed(n.mesh))
## the light of the place (view/light.gd). He has a lamp of his own only where it is dark; the king's lamp stands on his chest and goes where he goes
var house: bool:
	get: return w != null and w.j != null
var opened := 0.0; var light = null; var sky: ShaderMaterial
func shine(sky_m: ShaderMaterial) -> void: sky = sky_m; sky.set_shader_parameter("house", 1.0 if house else 0.0); sheet.set_shader_parameter("dab", 0.0 if house else 1.0); light = Light.new(); light.setup(place, sky_m); _light(9.0)
func _light(dt: float) -> void:
	if w.sky: var h: Vector2 = m.pl.p; light.tick(dt, m.pl.p.x if m.mode != "title" else 8.0, 0, false, Vector4(0, 0, 9, 0), Vector4(h.x, h.y + 0.4, 5.0, 0.35)); return
	var b = m.boss; var cut := 0; var won := false; var x: float = cam.position.x; var at := Vector4(w.ARENA.get_center().x, w.ARENA.position.y + 11.0, 11.5, 1.0)
	if m.court and b: for l in b.limbs: cut += int(l.cut)
	if m.court and b: at.x = m.beast.chest.position.x if b.st != "sleep" else b.cx; won = b.st in ["die", "dead"] or cut >= 3
	var p: Vector2 = m.pl.p; light.tick(dt, x, mini(cut, 2), won, at, Vector4(p.x, p.y + 0.4, 4.4, 0.62)); opened = move_toward(opened, 1.0, dt / 1.3) if won else 0.0; sky.set_shader_parameter("open_", opened)
	beam.set_shader_parameter("tint", Color(light.now.lamp) if light.now.lamp is String else light.now.lamp); beam.set_shader_parameter("power", light.beam * (0.75 + 1.0 * punch))
## what this device holds (COST in main.gd): the weaker, the coarser what is far, the less smoke, and in the end neither smoke nor shafts of light. What threatens or carries never changes
var halo: MeshInstance3D; var lean := false      # small devices: the sheet that reads the depth of the whole picture is there only while something happens on it (streaks, a star, the bill). The drawn contours do its work the rest of the time
## another try begins: the birds sit again, nothing of the last one is left in the picture
func fresh() -> void:
	plate = 0.0; plate_rest = 0.0; star = 0.0; punch = 0.0; cheer = 0.0; word_t = 9.0; word.visible = false; sheet.set_shader_parameter("plate", 0.0); sheet.set_shader_parameter("hit", 0.0)
	for f in flocks: f[3] = -1.0; f[0].visible = true; f[1].set_shader_parameter("go", -1.0)
func tier(n: int) -> void:
	lean = n >= 3; sheet.set_shader_parameter("calm", 0.0 if lean else 1.0)
	get_viewport().mesh_lod_threshold = [1.5, 2.5, 3.5, 5.0, 5.0, 6.0][clampi(n, 0, 5)]; if fx: fx.most = [1.0, 1.0, 0.8, 0.6, 0.5, 0.4][clampi(n, 0, 5)]
	for q in get_children(): if q is MultiMeshInstance3D and q.material_override == air: q.visible = n < 5; q.multimesh.visible_instance_count = -1 if n < 2 else int(q.multimesh.instance_count * (0.7 if n < 4 else 0.4))
	for q in get_children(): if q is MultiMeshInstance3D and q.material_override == beam: q.visible = n < 4
## behind the curtain one of everything that will ever fly, so that the first blow does not stop the picture
func first(at: Vector3) -> void: word_t = 0.2; word.text = "SNAP!"; word.position = at; if fx: fx.first(at)
var took := false      # 15.0: view/props.gd has said all there is to say about it
func event(e: Dictionary) -> void:
	took = shows != null and shows.event(e); if took: return
	if e.type == "swing" or GREAT.has(e.type) or STRONG.has(e.type) and (STRONG[e.type] or e.get("heavy", false) and e.get("last", false)): super(e)      # drawn stars only for what is strong; the picture itself changes only for the greatest
	if fx: fx.event(e)
	if GREAT.has(e.type) and m.mode != "title": _great(e)
	if e.type in CHEER: cheer = maxf(cheer, CHEER[e.type])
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
const STRONG := {"boss_hit": false, "steal": true, "bowl": true}; const GREAT := {"cut_rope": "SNAP!", "boss_die": ""}
## the greatest moments (a rope of the king, his end): for a fifth of a second the picture is a bill of his show, in three colours, then the brush takes it away. FLASHES OFF: nothing of it. Never twice within two seconds
var plate := 0.0; var plate_rest := 0.0; var word: Label3D; var word_t := 9.0
func _great(e: Dictionary) -> void:
	var p: Vector2 = e.get("p", m.pl.p); if m.prefs.flash and plate_rest <= 0.0: plate = 1.0; plate_rest = 2.0; where = p; sheet.set_shader_parameter("seed", rng.randf()); sheet.set_shader_parameter("blow", _seen(p))
	if GREAT[e.type] != "" and e.get("i", 0) != 2: word_t = 0.0; word.text = GREAT[e.type]; var sd := 1.0 if m.pl.p.x < cam.position.x else -1.0; word.position = Vector3(m.pl.p.x + sd * 7.6, clampf(m.pl.p.y + 0.6, cam.position.y - 5.0, cam.position.y + 0.8), 2.0); word.rotation.z = 0.14 * sd      # beside him, never on him
func _seen(p: Vector2) -> Vector2: var at := Vector3(p.x, p.y, 0); return Vector2(0.5, 0.5) if cam.is_position_behind(at) else cam.unproject_position(at) / get_viewport().get_visible_rect().size
func _moment(dt: float) -> void:
	var to_: Vector3 = m.weaver.position + Vector3(0, 0.1, -1.3); halo.position = to_; if m.w.sky and m.w.sky.duel: halo.material_override.set_shader_parameter("amount", 0.0 if m.w.sky.deep.on else 0.35 if m.w.sky.at == 4 and not m.w.sky.over else 0.6)
	halo.visible = m.weaver.visible and not m.pl.dead and not house      # 13.0: no pale dab behind him on the king's way, the owner sees fog when he swings
	m.art.sheet.visible = not lean or plate > 0.0 or star > 0.0 or speed > 0.02
	plate_rest = maxf(0.0, plate_rest - dt); if plate > 0.0: plate = maxf(0.0, plate - dt / (0.34 if plate < 0.92 else 1.6)); sheet.set_shader_parameter("plate", plate); sheet.set_shader_parameter("blow", _seen(where))
	word_t += dt; word.visible = word_t < 0.7; if word.visible: var k := minf(1.0, word_t / 0.10); word.scale = Vector3.ONE * (1.0 + 0.9 * (1.0 - k) + 0.05 * sin(word_t * 40.0) * exp(-word_t * 7.0)); var a := smoothstep(0.7, 0.5, word_t); word.modulate.a = a; word.outline_modulate.a = a
const CHEER := {"cut_rope": 1.0, "boss_die": 1.6, "bowl": 0.7, "finish": 0.8, "steal": 0.5, "wrist": 0.4, "stay": 0.8}
const MOMENT := {"cut_rope": 1.0, "boss_die": 1.0, "bowl": 0.6, "finish": 0.8, "steal": 0.5, "stay": 0.35}; var punch := 0.0; var roll := 0.0; var yaw := 0.0; var wide := 0.0; var broken := 0.0
## the eye: it leans a little into a swing, looks a little ahead, opens with speed, and for a moment comes closer when something great happened. Never turns off the way, never takes the hand off him; ZOOM OFF = nothing of it
func _eye(dt: float) -> void:
	if m.w.sky and m.w.sky.duel and m.w.sky.deep.on: return      # the third side has an eye of its own (view/rift.gd)
	if m.mode != "play" or not m.prefs.zooms: cam.fov = 36.0; punch = 0.0; return
	var pl = m.pl; punch = maxf(0.0, punch - dt * 1.7); var e := 1.0 - exp(-3.0 * dt); roll = lerpf(roll, clampf(-pl.v.x * 0.0011, -0.018, 0.018) if pl.a else 0.0, e); yaw = lerpf(yaw, clampf(-pl.v.x * 0.0012, -0.022, 0.022), e); wide = lerpf(wide, smoothstep(12.0, 26.0, pl.speed()), e)
	cam.rotation.z += roll; cam.rotation.y += yaw; cam.fov = 36.0 + 2.2 * wide - 2.6 * smoothstep(0.0, 0.55, punch)
## what the fight has done to him so far, on his face and in his coat
func _hurt() -> void:
	var b = m.boss; if not m.court or not b: return
	var k := 0.0; for l in b.limbs: k += 1.0 - clampf(l.hp / l.HP, 0, 1)
	k /= b.limbs.size(); if absf(k - broken) < 0.004: return
	broken = k; for n in ["bone", "plate", "brass"]: m.beast.mats[n].set_shader_parameter("hurt", k)
func _exit_tree() -> void:
	for q in bodies: if is_instance_valid(q[0]): _swap(q[0], q[1])
	get_viewport().mesh_lod_threshold = 1.0; cam.fov = 36.0; if m and is_instance_valid(m.hud): m.hud.dress(null)
	if m and is_instance_valid(m.weaver): m.weaver.cloth.visible = true
# ------------------------------------------------------------------ putting things down
func put(name_: String, at: Vector3, size = 1.0, turn := 0.0, roll := 0.0, into: Node3D = null) -> void:
	var sc: Vector3 = size if size is Vector3 else Vector3.ONE * size; var k := [into, int(floor(at.x / WIDE)), name_, at.z > -7.5]; if not bag.has(k): bag[k] = []
	bag[k].append(Transform3D(Basis.from_euler(Vector3(0, turn, roll)) * Basis.from_scale(sc), at))
func one(name_: String, at: Vector3, size = 1.0) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = kit[name_]; n.material_override = town if at.z < -10.0 else mat; n.position = at; n.scale = size if size is Vector3 else Vector3.ONE * size; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); return n
func turning(name_: String, at: Vector3, r: float, speed: float) -> void: spin.append([one(name_, at, Vector3(r, r, r * 0.8)), speed])
## a bill of the king's show on two posts
func bill(name_: String, at: Vector3, size := 1.15) -> void:
	put(name_, at + Vector3(0, 2.6 * size, 0), size, rng.randf_range(-0.12, 0.12), rng.randf_range(-0.03, 0.03)); for s in [-0.95, 0.95]: put("mast", at + Vector3(s * size, 0, -0.12), Vector3(0.20, 0.52 * size, 0.20))
var vanes := []; var flocks := []; var cheer := 0.0; var crowd: ShaderMaterial; var seas := []
## birds folded from paper sit on the edge; when he comes they fly up (shaders/plus_bird.gdshader)
func birds(at: Vector3, n: int) -> void:
	var all := []; for i in n: all.append(Transform3D(Basis.from_euler(Vector3(0, rng.randf() * TAU, 0)) * Basis.from_scale(Vector3.ONE * (0.55 + rng.randf() * 0.2)), at + Vector3((i - n / 2.0) * 0.8 + rng.randf() * 0.5, 0.10, rng.randf() * 1.6)))
	var bm := ShaderMaterial.new(); bm.shader = BIRD; bm.set_shader_parameter("go", -1.0); var q := _many(kit["bird"], bm, all, null, false); q.extra_cull_margin = 16.0; flocks.append([q, bm, at, -1.0])
## who sits in a box and watches: when something great happens they jump in their seats
func guests(at: Vector3, wide: float, n: int, size := 1.0) -> void:
	for i in n: put("guest%d" % (rng.randi() % 4), at + Vector3((i - (n - 1) / 2.0) * wide / n + rng.randf_range(-0.2, 0.2), 0, rng.randf_range(-0.3, 0.3)), size, rng.randf_range(-0.3, 0.3))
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
	crowd = _copy(town); crowd.set_shader_parameter("crowd", 1.0)
	for k in bag: _many(kit[k[2]], crowd if k[2].begins_with("guest") else mat if k[3] or k[0] else town, bag[k], k[0], k[3] and k[0] == null)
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
	var gone: Array = place.old + [place.iron, place.dull, place.far, place.soot, place.brass, place.win, place.win2, place.ember]; for n in place.get_children() + place.road.gone_n.get_children() + place.road.next_n.get_children(): if n is MeshInstance3D and n.has_meta("x") and n.material_override in gone: _off(n)
# ------------------------------------------------------------------ 13.0: from the first step to the king it is all inside: the house with its boxes, the flies, the stage that moves, what turns under it
const SETS := ["setree", "sehouse", "secastle", "setree", "sehouse"]; const SEATS := [-3.0, 3.0]
## one floor of boxes, with who sits there
func _boxes(x: float, y: float, z: float, k: float, some := 0.7) -> void:
	put("tier", Vector3(x, y, z), k); for sx in SEATS: if rng.randf() < some: guests(Vector3(x + sx * k, y + 0.3 * k, z - 0.7 * k), 3.6 * k, 2 + rng.randi() % 2, 0.85 * k)
## the far wall of the house: columns, between them two or three floors of boxes. What hangs before it hangs high; at the height he runs at there is only the far wall
func _wall(x0: float, x1: float, foot: float, floors: Array, z := -28.0) -> void:
	var x := x0; var i := 0
	while x < x1:
		put("column", Vector3(x, foot, z + 2.5), Vector3(1.7, 2.1, 1.7)); for y in floors: _boxes(x + 11.0, y, z, 1.55, 0.75 if i % 2 else 0.5)
		put("swag", Vector3(x + 11.0, foot + 56.0, z + 3.0), Vector3(2.7, 2.2, 1.5)); if i % 2 == 0: hanging("chandelier", Vector3(x + 11.0, foot + 46.0 + 3.0 * (i % 4), z + 12.0), 1.25)
		x += 22.0; i += 1
func _town() -> void:
	_wall(-840, -186, -66.0, [-61.0, -47.5, -34.0]); var i := 0
	for s in w.solids:
		var b: Rect2 = s.r; if s.kind != "solid" or b.end.x > -190 or b.end.y < -61 or b.size.x < 6 or b.end.y > -9: continue
		_front(b, i, 2 if b.end.y > -20 else 1); _top(b, i); i += 1
	i = 0; for x in range(-800, -210, 46): if _play(x) == "":      # out of the flies: a moon, a cloud, sandbags. All of it on ropes
		hanging(["secloud", "semoon", "secloud", "sesun"][i % 4], Vector3(x, -16.0 + 3.0 * (i % 3), -15.0), 1.3); hanging("sandbag", Vector3(x + 23, -19.0 + 2.0 * (i % 2), -9.0), 1.0); i += 1
	dust(-660, -240, -40, -24, 30); for k in 9: shaft(Vector3(-690 + k * 54 + rng.randf() * 9, -15 + rng.randf() * 4, -17 - rng.randf() * 6), 6 + rng.randf() * 4, 34)
func _play(x: float) -> String: return w.props.play_at(x) if w.props else ""
## what is under the edge he runs on: a stage from the front. Velvet, or the carved front of a box, or the trestles nobody should see
func _front(b: Rect2, i: int, deep := 1) -> void:
	var n := maxi(1, int(round(b.size.x / 4.0))); var l := b.size.x / n; var kind: String = ["skirt", "panel", "skirt", "trestle"][i % 4]
	for k in n: for q in deep: put(kind if q == 0 else "trestle", Vector3(b.position.x + (k + 0.5) * l, b.end.y - q * 18.0, 1.70), Vector3(l / 4.0, 1, 1))
	_lights(b.position.x + 0.6, b.end.x - 0.6, b.end.y)
## the boards go on behind him to a rail; on a broad one stands one piece of scenery with its strut in plain sight, or a lamp
func _top(b: Rect2, i: int) -> void:
	birds(Vector3(b.position.x + b.size.x * (0.35 + 0.3 * rng.randf()), b.end.y, -2.6), 5)
	var n := maxi(1, int(round(b.size.x / 4.0))); var l := b.size.x / n; for k in n: put("deck", Vector3(b.position.x + (k + 0.5) * l, b.end.y - 0.03, -4.2), Vector3(l / 4.0, 1, 1)); put("rail", Vector3(b.position.x + (k + 0.5) * l, b.end.y, -9.2), Vector3(l / 4.0, 1, 1))
	if b.size.x < 14.0: return
	put("spot", Vector3(b.position.x + 1.6, b.end.y, -7.6), 1.1); if _play(b.get_center().x) == "": put(SETS[i % SETS.size()], Vector3(b.position.x + b.size.x * 0.66, b.end.y, -8.0), 0.8)
# ------------------------------------------------------------------ the train: panels on the wagons, a street that goes by
func _train() -> void:
	var r = place.road; var y: float = w.j.TOP - 3.0
	for i in r.cars.size(): var c: Array = w.j.CARS[i]; var l: float = c[1] - c[0]; var n := maxi(1, int(round(l / 4.0))); for k in n: put("side", Vector3((k + 0.5) * l / n - l / 2, -0.18, 1.22), Vector3(l / n / 4.0, 1, 1), 0, 0, r.cars[i].n)
	if true: for i in r.cars.size(): var c: Array = w.j.CARS[i]; var l: float = c[1] - c[0]; for sx in [-1.0, 1.0]: for d in [1.7, 3.5]: put("wheel", Vector3(sx * (l / 2 - d), -2.45, 0.74), 1.0, 0, 0, r.cars[i].n)
	for c in 5:      # what goes by: scenery on its way to another scene, far enough apart that he and the bars that come are the only things at his height
		var i := 0
		for x in [6.0, 24.0, 42.0, 60.0]: var n: String = ["sehouse", "setree", "secastle", "setree"][i % 4]; put(n, Vector3(-134 + (c - 2.5) * 72.0 + x, y - 7.5, -21.0), [1.5, 1.9, 1.5, 1.6][i % 4], 0, 0, r.far); i += 1
		put("semoon" if c % 2 else "sesun", Vector3(-134 + (c - 2.5) * 72.0 + 33.0, y + 15.0, -20.0), 1.5, 0, 0, r.far)
	_wall(-186, -40, -76.0, [-66.0, -52.0, -38.0], -36.0)
# ------------------------------------------------------------------ the yard with the wheels, and the shaft up into the theatre
func _yard() -> void:
	_under(-52, 124); var i := 3
	for s in w.solids:
		var b: Rect2 = s.r; if s.kind != "solid" or b.position.x < -50 or b.end.x > 126 or b.size.x < 6: continue
		_front(b, i, 1 if b.size.y < 20 else 4); i += 1
	for i2 in w.j.presses.size():      # the stamps: a painted plate and a wheel in place of a bare block
		var p: Dictionary = w.j.presses[i2]; var l: float = p.x1 - p.x0; var n := maxi(1, int(round(l / 4.0))); for k in n: put("side", Vector3((k + 0.5) * l / n - l / 2, 3.46, 1.32), Vector3(l / n / 4.0, 1.42, 1), 0, 0, place.road.presses[i2].n)
		put("gear", Vector3(0, 6.4, -0.6), 1.9, 0, 0, place.road.presses[i2].n)
	var b := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(18, 62, 1); b.mesh = bm; b.position = Vector3(96, -8, -5.4); var fm := paint(place.grain); var pal := PAL.duplicate(); pal[1] = "4C3C78"; fm.set_shader_parameter("pal", PackedColorArray(pal.map(func(q): return Color(q)))); fm.set_shader_parameter("role", 1.0); b.material_override = fm; add_child(b)      # the chimney he climbs: old brick, the fire below paints it
	pass
	var g: float = w.j.TOP; for k in 2: put("face%d" % (k * 2), Vector3(-10.5, g + 26.6 + k * 18.0, -1.34), Vector3(1.25, 1, 1))      # the gate house
	for q in place.road.cogs: for n in q[1]:      # the steps of the wheels: planks with a fringe, like every other step of this theatre. The lit edge stays
		for c in n.get_children(): if c is MeshInstance3D and c.material_override == place.iron: _off(c)
		put("catwalk", Vector3(0, 0.2, -0.28), Vector3(w.j.PLATE / 2.0, 1, 1), 0, 0, n)
	for i2 in 13: put("beam", Vector3(-8 + i2 * 8.0, g + 31.0, -7.0))
	birds(Vector3(26, g, -2.4), 8)
	put("column", Vector3(-10.5, g, -8.0), Vector3(1.2, 0.34, 1.2)); put("gear", Vector3(-10.5, g + 14.0, -0.7), 1.7); put("edge", Vector3(-10.5, g + 9.2, -1.3), Vector3(1.4, 1.5, 1))
	for q in [["crate", -36], ["crate", 84]]: put(q[0], Vector3(q[1], -60, -5.6 - rng.randf()), 1.0)      # wheels turn here only where one can stand on them
	for k in 4: shaft(Vector3(-34 + k * 36, -22 + k * 2.0, -20 - rng.randf() * 6), 8, 40)
	dust(-48, 110, -58, -30, 40); for x in [-30.0, 6.0, 62.0]: smoke(Vector3(x, -59.5, -8), 6, 1.6, 1.0, 0.22)
## under the stage: great wheels that turn, posts, drums of rope. It is deep and it is dark, the light comes through the boards
func _under(x0: float, x1: float) -> void:
	var x := x0; var i := 0
	while x < x1:
		put("column", Vector3(x, -78, -27.0), Vector3(1.5, 2.2, 1.5)); if i % 2 == 0: turning("gear", Vector3(x + 9.0, -46.0 + 9.0 * (i % 4), -29.0), 7.5, 0.10 if i % 4 else -0.10)
		else: turning("gear2", Vector3(x + 9.0, -38.0, -30.0), 6.0, -0.13)
		put("beam", Vector3(x + 9.0, -20.0, -24.0), Vector3(2.4, 2.0, 2.0)); put("trestle", Vector3(x + 9.0, -22.0, -33.0), Vector3(4.0, 2.2, 1.0)); x += 18.0; i += 1
# ------------------------------------------------------------------ backstage: every forty metres another workshop
func _backstage() -> void:
	var y := 4.0; var X: float = w.Stage.X0; var i := 0; var x := X + 4.0
	_wall(X + 21, w.ARENA.position.x - 30, y - 12, [y + 3.0, y + 16.5], -32.0)
	while x < w.ARENA.position.x - 34:      # one thing before the wall, something that hangs
		if i % 2 == 0: put(SETS[i % SETS.size()], Vector3(x + 6.0, y - 1.0, -13.0), 1.1)
		hanging(["secloud", "semoon", "sandbag"][i % 3], Vector3(x + 20.0, y + 21.0, -12.0), 1.2)
		shaft(Vector3(x + 18, y + 27, -22.0), 9, 44); x += 34; i += 1
	for s in w.solids:
		var b: Rect2 = s.r; if s.kind != "solid" or b.position.x < X - 1 or b.end.x > w.ARENA.position.x + 1 or b.size.x < 3 or b.end.y > 40: continue
		_lights(b.position.x, b.end.x, b.end.y)
	for k in 3: birds(Vector3(X + 40 + k * 88.0, y, -2.6), 6)
	dust(X, w.ARENA.position.x, y, y + 18, 60)
func _lights(x0: float, x1: float, y: float) -> void: var n := int((x1 - x0) / 2.6); for k in n: put("shell", Vector3(x0 + (k + 0.5) * (x1 - x0) / n, y - 0.42, 1.5))
# ------------------------------------------------------------------ the king's hall: his theatre
func _hall() -> void:
	var a: Rect2 = w.ARENA; var y := a.position.y; var mid := a.get_center().x; _lights(a.position.x - 3, a.end.x + 3, y)
	for s in [-1.0, 1.0]:      # the middle stays free: there stand the king and his sun. On both sides columns, and boxes full of guests
		for i in 3: put("column", Vector3(mid + s * (17.5 + i * 12.0), y - 5, -29.0 + i * 1.5), Vector3(1.3, 1.5, 1.3))
		for i in 2: for q in 3: var at := Vector3(mid + s * (23.5 + i * 12.0), y + 0.5 + q * 9.0, -28.5 + i * 1.5); put("balcony", at, 1.5); guests(at + SEAT, 4.6, 4, 1.25)
		put("curtain", Vector3(mid + s * 39.5, y + 31, -10.5), Vector3(s * -2.0, 1.45, 1.4)); put("curtain", Vector3(mid + s * 46.0, y + 31, -16.0), Vector3(s * -2.2, 1.45, 1.4)); hanging("doll1" if s > 0 else "doll0", Vector3(mid + s * 28.0, y + 24, -14.0), 1.2)
		for i in 3: put("pilaster", Vector3(a.position.x - 1.6 if s < 0 else a.end.x + 1.6, y + (12.2 if s < 0 else 0.0) + i * 12.0, 1.62))
		for k in [[25.5, "far4", 5.0], [33.0, "house7", 6.5]]:      # the town he came from, small, on strings: it is all the king's
			var n := one(k[1], Vector3(mid + s * k[0], y + k[2], -20.0 - k[0] * 0.12), 0.36); sway.append([n, rng.randf() * TAU, 0.012]); put("mast", Vector3(mid + s * k[0], y + k[2] + 1.5, n.position.z - 1.0), Vector3(0.10, 5, 0.10))
		for i in 2: var c := one("cloud", Vector3(mid + s * (13.0 + i * 14.0), y + 27.5 - i * 2.0, -17.5 - i * 2.5), 1.25); seas.append([c, c.position.x, 1.6, 0.13 + i * 0.05, s * 2.0, 0.0, 0.0])
	for i in 9: put("swag", Vector3(mid + (i - 4) * 11.4, y + 33.5, -7.5), Vector3(1.45, 1.1, 1.0)); put("swag", Vector3(mid + (i - 4) * 13.6, y + 29.5, -22.0), Vector3(1.72, 1.5, 1.0))
	for r in 2:      # the sea of the stage: boards of waves that go to and fro
		var root := Node3D.new(); add_child(root); root.position = Vector3(mid, y - 0.6 + r * 0.9, -11.6 - r * 2.2); for i in 12: put("sea", Vector3((i - 5.5) * 7.9, 0, 0), Vector3(1, 1, 1), 0, 0, root)
		seas.append([root, mid, 1.9, 0.55 - r * 0.12, r * 2.1, 0.22, root.position.y])
	for i in 5: shaft(Vector3(mid - 26 + i * 15, y + 32, -12.0 - i % 2 * 6.0), 7, 50, -0.40)
	dust(a.position.x, a.end.x, y, y + 22, 40)
const SEAT := Vector3(0, 0.3, 0.6)
## boards and doors: planks with a fringe, the leaves of a theatre's door
func _doors() -> void:
	for s in place.movers:
		var n: Node3D = place.movers[s]; if not is_instance_valid(n): continue
		var r: Rect2 = s.r; var wood := _copy(mat); wood.set_shader_parameter("role", 14.0); wood.set_shader_parameter("own", 0.0)
		for c in n.get_children():
			if c is MeshInstance3D and c.material_override is StandardMaterial3D and c.material_override.emission_enabled: _off(c)
			elif c is MeshInstance3D and s.kind != "thin": c.material_override = wood
			elif c is MeshInstance3D and c.material_override is ShaderMaterial: _off(c)
		if s.kind == "thin": put("catwalk", Vector3(0, r.size.y / 2, 0), Vector3(r.size.x / 4.0, 1, 1), 0, 0, n)
		else: var k := maxi(1, int(round(r.size.y / 6.0))); for i in k: put("gate", Vector3(0, -r.size.y / 2 + i * r.size.y / k, 1.32), Vector3(r.size.x / 4.0, r.size.y / k / 6.0, 1), 0, 0, n)
func _process(dt: float) -> void:
	super(dt); if m.paused: return
	_eye(dt); _hurt(); _moment(dt); if light: _light(dt)
	var x := cam.position.x; for q in spin: if absf(q[0].position.x - x) < 70: q[0].rotation.z += q[1] * dt
	for q in vanes: if absf(q[0].position.x - x) < 60: q[0].rotation.y = 0.5 + 0.7 * sin(clock * 0.23 + q[1]) + 0.18 * sin(clock * 1.7 + q[1])
	for q in seas: if absf(q[1] - x) < 80: q[0].position.x = q[1] + q[2] * sin(clock * q[3] + q[4]); if q[5] > 0.0: q[0].position.y = q[6] + q[5] * sin(clock * q[3] * 2.0 + q[4])
	for f in flocks: if f[3] < 0.0 and absf(f[2].x - m.pl.p.x) < 6.5 and absf(f[2].y - m.pl.p.y) < 9.0: f[3] = 0.0
	for f in flocks: if f[3] >= 0.0 and f[3] < 7.0: f[3] += dt; f[1].set_shader_parameter("go", f[3]); if f[3] >= 7.0: f[0].visible = false
	cheer = maxf(0.0, cheer - dt * 0.45); if crowd: crowd.set_shader_parameter("cheer", cheer)
	for q in sway: if absf(q[0].position.x - x) < 60: q[0].rotation.z = sin(clock * 0.8 + q[1]) * q[2]; q[0].rotation.y = sin(clock * 0.37 + q[1] * 2.0) * 0.4
