extends Node3D
# DRAWN LOOKS, to choose from (--art=paper|shadow|comic|paint). Takes the finished world and gives every solid thing one flat material, one light, another far picture, and a sheet over it that draws edges. Only looks: no rule, no size, no place changes.
const Kit := preload("res://view/kit.gd"); const FLAT := preload("res://shaders/art.gdshader"); const FAR := preload("res://shaders/far_art.gdshader"); const INK := preload("res://shaders/ink.gdshader")
# colours by what a thing is: floor (front, top), steel dark / light, brass, rust, dark, bone, red
const LOOKS := {
	"paper": {"id": 1, "floor": ["3B4C6B", "F3E4C8"], "steel1": "55698A", "steel2": "8FA3B5", "brass": "E9A83F", "rust": "C4683F", "dark": "33405C", "bone": "FFF6E6", "red": "D8402F", "cloak": "1E55C8", "scarf": "F03A24",
		"shade": "B7A7B8", "haze": "EDC09A", "edge": "FFFFFF", "ink": "2A1E38", "veil": ["2B3550", 0.0], "far": {"high": "F0A96B", "mid": "F8CF96", "low": "FCE6BF", "disc": "FFF3D6", "far": "EDB389", "near": "9C5F6B", "lamp": "FFE9A8"}, "halo": "FFFDF4"},
	"shadow": {"id": 2, "floor": ["07060C", "2B1420"], "steel1": "0B0910", "steel2": "14101A", "brass": "6A3A12", "rust": "1A0C0E", "dark": "050408", "bone": "5A4844", "red": "640A12", "cloak": "0A0A14", "scarf": "FF3A20",
		"shade": "5A4A58", "haze": "8A3A22", "edge": "FFB05A", "ink": "050408", "veil": ["050308", 1.0], "far": {"high": "5A1420", "mid": "E0662A", "low": "FFC25A", "disc": "FFE9A8", "far": "C4502A", "near": "3A1018", "lamp": "FFD98A"}, "halo": "FFC46A"},
	"comic": {"id": 3, "floor": ["2F6F8F", "FFD27A"], "steel1": "3E86A6", "steel2": "79BFD0", "brass": "FFB51F", "rust": "E0602C", "dark": "27405E", "bone": "FFF7E4", "red": "E8202E", "cloak": "2458F0", "scarf": "FF3218",
		"shade": "7E86C0", "haze": "8FD6D8", "edge": "FFFFFF", "ink": "10101E", "veil": ["18284A", 0.35], "far": {"high": "2AA7C8", "mid": "7FDCD6", "low": "FFF0B8", "disc": "FFF9DC", "far": "8FD9D2", "near": "3F9DB4", "lamp": "FFE36A"}, "halo": "FFFFFF"},
	"paint": {"id": 4, "floor": ["4A5A56", "A9B77C"], "steel1": "56706E", "steel2": "86A39A", "brass": "D9A24E", "rust": "A5603C", "dark": "33443F", "bone": "F4E8D0", "red": "B8352F", "cloak": "2A5CB4", "scarf": "E8432C",
		"shade": "6C78A8", "haze": "B9CFCB", "edge": "FFF0C8", "ink": "22303A", "veil": ["22303A", 0.45], "far": {"high": "6FA9C8", "mid": "BCD9D6", "low": "FBE3B6", "disc": "FFF4D2", "far": "B4CFCF", "near": "6F958F", "lamp": "FFE2A0"}, "halo": "FFF6DC"},
	# CINEMATIC PAINTED ACTION: 60 % paint, 30 % shadow, 10 % comic. Its shaders are its own (OWN), what moves in it is view/cine.gd
	"cinematic": {"id": 5, "floor": ["465A68", "B79A6C"], "steel1": "48616C", "steel2": "7D9699", "brass": "E0A545", "rust": "A9552E", "dark": "28333E", "bone": "F5E5CB", "red": "C42B22", "cloak": "2C6AF2", "scarf": "FF4426",
		"shade": "545788", "haze": "84707F", "edge": "FFC27A", "ink": "17131F", "veil": ["2B3A4B", 0.45], "far": {"high": "2F5A78", "mid": "D08A68", "low": "FFBE78", "disc": "FFEDC4", "far": "A87E82", "near": "3E4058", "lamp": "FFD689"}, "halo": "FFF1D2", "outer": "14101C", "sun": "FFDFA8", "tilt": Vector3(-36, 40, 0)},
	# PAINT+: the world itself is built anew for it (view/plus.gd)
	"paint+": Plus.L}
const OWN := [preload("res://shaders/cine.gdshader"), preload("res://shaders/cine_far.gdshader"), preload("res://shaders/cine_ink.gdshader")]; const Cine := preload("res://view/cine.gd"); const Plus := preload("res://view/plus.gd"); const PLUS := [Plus.PAINT, preload("res://shaders/plus_far.gdshader"), preload("res://shaders/plus_ink.gdshader")]; var flat := FLAT; var cine = null
var L: Dictionary; var place; var cam: Camera3D; var world; var seen := {}; var done := {}; var sky := MeshInstance3D.new(); var sky_m := ShaderMaterial.new(); var sheet := MeshInstance3D.new(); var t := 0
func setup(name_: String, p, c: Camera3D, w) -> void:
	L = LOOKS[name_]; var own: bool = L.id >= 5; var set_: Array = PLUS if L.id == 6 else OWN; if own: flat = set_[0]
	place = p; cam = c; world = w; process_priority = 100
	var q := QuadMesh.new(); q.size = Vector2(480, 340) if w.sky and w.sky.duel else Vector2(230, 130); sky.mesh = q; sky_m.shader = set_[1] if own else FAR; sky_m.set_shader_parameter("look", L.id); sky_m.set_shader_parameter("grain", p.grain); for k in L.far: sky_m.set_shader_parameter(k, Color(L.far[k]))
	if w.sky: sky_m.shader = preload("res://shaders/rift_far.gdshader") if w.sky.duel else preload("res://shaders/sky_far.gdshader"); p.wall = sky_m
	sky.material_override = sky_m; sky.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(sky)
	var im := ShaderMaterial.new(); im.shader = set_[2] if own else INK; im.render_priority = -30; im.set_shader_parameter("look", L.id); im.set_shader_parameter("ink", Color(L.ink)); im.set_shader_parameter("grain", p.grain); im.set_shader_parameter("wide", {1: 1.3, 2: 1.0, 3: 2.0, 4: 1.6, 5: 1.5, 6: 1.2}[L.id]); var s := QuadMesh.new(); s.size = Vector2.ONE; sheet.mesh = s; sheet.material_override = im; sheet.custom_aabb = Kit.EVERYWHERE; sheet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; sheet.visible = L.id != 2; add_child(sheet)
	var e: Environment = p.env; e.tonemap_mode = Environment.TONE_MAPPER_LINEAR; e.tonemap_exposure = 1.0; e.fog_enabled = false; e.glow_intensity = 0.30 if L.id == 2 else 0.16 if L.id == 6 else 0.10; e.ssao_enabled = false
	for l in p.find_children("*", "DirectionalLight3D", true, false): l.visible = l == p.key
	p.key.light_cull_mask = 0xFFFFF; p.key.shadow_opacity = 1.0; p.key.shadow_blur = 0.6; p.key.rotation_degrees = L.get("tilt", Vector3(-48, 28, 0)); if L.id == 6: Plus.clear_boxes(p)
	_sweep(get_parent())
	if own: im.set_shader_parameter("mist", Color(L.far.low).lerp(Color.WHITE, 0.3)); cine = Plus.new() if L.id == 6 else Cine.new(); add_child(cine); cine.setup(get_parent(), im, c, p.grain, Color(L.ink)); if L.id == 6: sky_m.set_shader_parameter("strokes", Plus.STROKES); cine.shine(sky_m)
func event(e: Dictionary) -> void: if cine: cine.event(e)
## what a colour of the iron world is in this one
func _role(c: Color, floor_: bool) -> String:
	if floor_: return "floor"
	if c.v > 0.68 and c.s < 0.32: return "bone"
	if (c.h < 0.04 or c.h > 0.92) and c.s > 0.5: return "red"
	if c.h >= 0.04 and c.h < 0.17 and c.s > 0.3: return "brass" if c.v > 0.45 else "rust"
	if c.v < 0.17: return "dark"
	return "steel1" if c.v < 0.33 else "steel2"
func _flat(m: Material, actor: bool) -> Material:
	if done.has(m): return done[m]
	var o := ShaderMaterial.new(); var c := Color.GRAY; var r := ""; o.shader = flat
	if m is ShaderMaterial:
		if m.shader == flat: return m
		var f: String = m.shader.resource_path.get_file(); if not f in ["metal.gdshader", "cloth.gdshader"]: return m
		c = m.get_shader_parameter("tint"); r = _role(c, m.get_shader_parameter("wet") != null)
		if f == "cloth.gdshader": actor = true; r = "scarf" if c.h < 0.05 and c.s > 0.7 else "cloak" if c.h > 0.55 and c.h < 0.72 and c.s > 0.5 else r
		undone.append([m, m.shader]); o = m; for k in ["local", "panel", "ribbon"]: var v = m.get_shader_parameter(k); if v != null: o.set_shader_parameter(k, v)
		o.shader = flat      # the same object goes on, so what the game changes in it still arrives
	elif m is StandardMaterial3D and m.shading_mode != BaseMaterial3D.SHADING_MODE_UNSHADED and not m.emission_enabled and m.transparency == BaseMaterial3D.TRANSPARENCY_DISABLED: r = _role(m.albedo_color, false)
	else: return m
	if L.id != 6 and r in ["cloak", "scarf"] and not o.next_pass and o.get_shader_parameter("ribbon") != 1.0: o.next_pass = _rim()
	if cine_self(r): o.set_shader_parameter("own", 1.0)
	if L.id == 6: Plus.dress(o, place.grain); o.set_shader_parameter("role", float(Plus.ROLE.get(r, 9))); o.set_shader_parameter("tinted", 1.0 if r in ["cloak", "scarf"] else 0.0); o.set_shader_parameter("base", Color(L[r][0] if L[r] is Array else L[r])); o.set_shader_parameter("actor", 1.0 if actor else 0.0); done[m] = o; done[o] = o; return o
	var b = L[r]; o.set_shader_parameter("base", Color(b[0] if b is Array else b)); o.set_shader_parameter("top", Color(b[1]) if b is Array else Color(b).lerp(Color(L.floor[1]), 0.45)); for k in ["shade", "haze", "edge"]: o.set_shader_parameter(k, Color(L[k]))
	o.set_shader_parameter("look", L.id); o.set_shader_parameter("actor", 1.0 if actor else 0.0); o.set_shader_parameter("grain", place.grain); done[m] = o; done[o] = o; return o
## he is the smallest thing in the picture: a light line round him says where he is
var rim: StandardMaterial3D; var undone := []
## he and his scarf outlive the place: they get their own cloth back
func undo() -> void: for q in undone: q[0].shader = q[1]; q[0].next_pass = null
func _rim() -> StandardMaterial3D:
	if rim: return rim
	rim = StandardMaterial3D.new(); rim.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; rim.albedo_color = Color(L.halo); rim.cull_mode = BaseMaterial3D.CULL_FRONT; rim.grow = true; rim.grow_amount = 0.055
	if L.has("outer"): var o := rim.duplicate(); o.albedo_color = Color(L.outer); o.grow_amount = 0.095; rim.next_pass = o      # a light line and a dark one round it: one of the two is seen before anything
	return rim
func cine_self(r: String) -> bool: return L.id == 5 and r in ["cloak", "scarf"]
func _sweep(n: Node) -> void:
	for c in n.get_children(): if c != self: _sweep(c)
	if seen.has(n) or not n is GeometryInstance3D: return
	seen[n] = true; var actor: bool = n.layers == 2; var m: Material = n.material_override
	if m is ShaderMaterial:
		match m.shader.resource_path.get_file():
			"plate.gdshader", "pool.gdshader", "haze.gdshader": n.transparency = 1.0; n.layers = 0; return
			"glow.gdshader": if n.get_parent() == place: n.layers = 0; return
			"veil.gdshader": m.set_shader_parameter("ink", Color(L.veil[0])); if L.veil[1] == 0.0: n.layers = 0
	elif m is StandardMaterial3D and m.shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED and m.vertex_color_use_as_albedo and m.transparency == BaseMaterial3D.TRANSPARENCY_DISABLED and n is MeshInstance3D and n.mesh is ArrayMesh and n.get_aabb().size.x > 200: n.layers = 0; return      # the painted cloths of the theatre: the far picture has its own
	if m: n.material_override = _flat(m, actor)
	if n is MeshInstance3D and n.mesh:
		for i in n.get_surface_override_material_count(): var s: Material = n.get_surface_override_material(i); if s: n.set_surface_override_material(i, _flat(s, actor))
	var mesh = n.mesh if n is MeshInstance3D else n.multimesh.mesh if n is MultiMeshInstance3D and n.multimesh else null
	if n is MultiMeshInstance3D and not m and mesh is ArrayMesh: for i in mesh.get_surface_count(): var s: Material = mesh.surface_get_material(i); if s: mesh.surface_set_material(i, _flat(s, actor))      # only the fingers of the king: the meshes of the small ones are looked up by the name of their first material
func _process(_dt: float) -> void:
	t += 1; if t < 12 or t % 20 == 0: _sweep(get_parent())
	if L.id != 6: place.key.light_energy = 1.0; place.key.light_color = Color(L.get("sun", "FFFFFF"))
	var p := cam.position; var yaw := cam.rotation.y if absf(cam.rotation.y) > 0.03 else 0.0; sky.rotation.y = yaw; sky.position = p - Vector3(sin(yaw), 0, cos(yaw)) * (100.0 + p.z) if yaw != 0.0 else Vector3(p.x, p.y, -100.0); p.x -= sin(yaw) * 240.0      # in a film shot the eye turns, and the wall with it
	sky_m.set_shader_parameter("eye", Vector2(p.x, p.y))
	var hall: float = world.ARENA.position.x - 30.0; var k := 0 if p.x < 88.0 else 1 if p.x < hall and world.stage and world.stage.on else 2; for i in 3: sky_m.set_shader_parameter("place%d" % i, 1.0 if i == k else 0.0)
