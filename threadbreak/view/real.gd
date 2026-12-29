extends "res://view/art.gd"
# THE REAL WORLD (12.0): the look of the duel and of the way to it. Photographed surfaces, a photographed sky that lights everything, one low sun, wet roofs. No strokes, no drawn lines, no painted far picture (view/art.gd is still the look of the older chapters).
# Also builds what stands there: towers, roofs, pieces (box, tower, roof below), all with shaders/real.gdshaderinc. Sources: docs/PHOTO_SOURCES.md. Only looks.
const REAL := preload("res://shaders/real.gdshader"); const WHOLE := preload("res://shaders/real_whole.gdshader"); const SKY := preload("res://shaders/real_sky.gdshader"); const Fx := preload("res://view/real_fx.gd")
const PIC := {"face_a": preload("res://models/photo/face_a.webp"), "face_d": preload("res://models/photo/face_d.webp"), "ground_a": preload("res://models/photo/ground_a.webp"), "ground_d": preload("res://models/photo/ground_d.webp")}; const HEAVEN := preload("res://models/photo/sky.webp")
static func skin(m: ShaderMaterial, grain: Texture2D) -> ShaderMaterial:
	for k in PIC: m.set_shader_parameter(k, PIC[k])
	m.set_shader_parameter("grain", grain); return m
static func solid(grain: Texture2D, o := {}, whole := false) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = WHOLE if whole else REAL; skin(m, grain); for k in o: m.set_shader_parameter(k, o[k])
	return m
# ------------------------------------------------------------------ building: a mesh made of boxes. side and top say which surface (see the shader)
class Made:
	var V := PackedVector3Array(); var N := PackedVector3Array(); var C := PackedColorArray(); var U := PackedVector2Array(); var I := PackedInt32Array()
	func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, n: Vector3, kind: float, col: Color, wet := 0.0) -> void: var i := V.size(); for p in [a, b, c, d]: V.append(p); N.append(n); C.append(col); U.append(Vector2(kind, wet)); if p == d: I.append_array([i, i + 2, i + 1, i, i + 3, i + 2])
	func box(c: Vector3, s: Vector3, side := 21, top := 21, col := Color.WHITE, wet := 0.0, under := true) -> void:
		var h := s * 0.5; var a := c - h; var b := c + h
		quad(Vector3(a.x, a.y, b.z), Vector3(b.x, a.y, b.z), Vector3(b.x, b.y, b.z), Vector3(a.x, b.y, b.z), Vector3.BACK, side, col, wet); quad(Vector3(b.x, a.y, a.z), Vector3(a.x, a.y, a.z), Vector3(a.x, b.y, a.z), Vector3(b.x, b.y, a.z), Vector3.FORWARD, side, col, wet)
		quad(Vector3(b.x, a.y, b.z), Vector3(b.x, a.y, a.z), Vector3(b.x, b.y, a.z), Vector3(b.x, b.y, b.z), Vector3.RIGHT, side, col, wet); quad(Vector3(a.x, a.y, a.z), Vector3(a.x, a.y, b.z), Vector3(a.x, b.y, b.z), Vector3(a.x, b.y, a.z), Vector3.LEFT, side, col, wet)
		quad(Vector3(a.x, b.y, b.z), Vector3(b.x, b.y, b.z), Vector3(b.x, b.y, a.z), Vector3(a.x, b.y, a.z), Vector3.UP, top, col, wet); if under: quad(Vector3(a.x, a.y, a.z), Vector3(b.x, a.y, a.z), Vector3(b.x, a.y, b.z), Vector3(a.x, a.y, b.z), Vector3.DOWN, side, col, 0.0)
	func rod(a: Vector3, b: Vector3, r: float, side := 23, col := Color.WHITE, n := 10) -> void:
		var d := (b - a).normalized(); var x := d.cross(Vector3.BACK if absf(d.z) < 0.9 else Vector3.RIGHT).normalized(); var y := x.cross(d); for k in n:
			var p := TAU * k / n; var q := TAU * (k + 1) / n; var u := x * cos(p) + y * sin(p); var v := x * cos(q) + y * sin(q); var m := (u + v).normalized(); quad(a + u * r, a + v * r, b + v * r, b + u * r, m, side, col, 0.3); quad(b, b + u * r, b + v * r, b, d, side, col, 0.3)
	func done() -> ArrayMesh:
		var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = V; A[Mesh.ARRAY_NORMAL] = N; A[Mesh.ARRAY_COLOR] = C; A[Mesh.ARRAY_TEX_UV2] = U; A[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); return m
const LIGHT := Color(1.0, 0.80, 0.52, 1.0); const COLD := Color(0.70, 0.86, 1.0, 1.0); const ALARM := Color(1.0, 0.10, 0.08, 1.0)
## six kinds of towers, foot at y 0, about as high as view/rift_place.gd H says. White: how each one looks comes with the instance
const TIERS := [[[17, 58, 14], [11, 66, 9]], [[22, 48, 16], [13, 53, 11]], [[14, 62, 14]], [[25, 34, 16], [14, 44, 14]], [[15, 66, 13], [9, 73, 8]], [[28, 32, 18]]]
static func tower(k: int, w := Color.WHITE) -> ArrayMesh:
	var m := Made.new(); var y := 0.0; for t in TIERS[k]:
		var h: float = t[1]; m.box(Vector3(0, (y + h) / 2, 0), Vector3(t[0], h - y, t[2]), 10, 25, w, 0.0, false); m.box(Vector3(0, h + 0.35, 0), Vector3(t[0] + 0.5, 0.7, t[2] + 0.5), 21, 25, w); y = h
	var T: Array = TIERS[k][-1]; var q := T[0] * 0.5 - 1.5 as float; m.box(Vector3(-q * 0.4, y + 1.8, -1), Vector3(q * 0.9, 2.8, 5), 21, 21, w); m.box(Vector3(q * 0.55, y + 1.3, 1), Vector3(3, 1.6, 3), 22, 22, w); if k in [0, 2, 4]: m.rod(Vector3(q * 0.2, y, -1), Vector3(q * 0.2, y + 9.0, -1), 0.14, 23, w, 5); m.box(Vector3(q * 0.2, y + 9.1, -1), Vector3(0.45, 0.45, 0.45), 30, 30, ALARM)
	return m.done()
## a roof one runs on: its floor is y 0, w wide, he runs at z 0. What stands on it stands behind z -4, so nothing is ever between the eye and him
static func roof(w: float, i: int, tall := 44.0, things := true) -> ArrayMesh:
	var m := Made.new(); var h := w / 2; var W := Color.WHITE; var g := Color(0.80, 0.86, 1.0); var back := -9.6
	m.box(Vector3(0, -0.22, (back + 2.5) / 2), Vector3(w, 0.44, 2.5 - back), 21, 20, g, 1.0); m.box(Vector3(0, -0.62, 2.42), Vector3(w + 0.10, 0.36, 0.40), 23, 23, Color(0.55, 0.6, 0.7), 0.4); m.box(Vector3(0, -0.44 - tall / 2, (back + 1.9) / 2), Vector3(w - 0.7, tall, 1.9 - back), 10 + [6, 0, 1, 3, 2, 5, 4, 0, 6, 3, 2, 5, 1][i % 13], 21, Color(0.55, 0.35, fmod(i * 0.37, 1.0), 0.0), 0.0, false)
	for s in [-1.0, 1.0]: m.box(Vector3(s * (h - 0.15), 0.42, (back - 4.4) / 2), Vector3(0.30, 0.84, -back - 4.4), 21, 21, g, 1.0)
	m.box(Vector3(0, 0.5, back + 0.15), Vector3(w, 1.0, 0.30), 21, 21, g, 1.0); m.box(Vector3(0, 1.04, back + 0.15), Vector3(w + 0.1, 0.08, 0.44), 23, 23, W, 1.0); if not things: return m.done()
	var r := RandomNumberGenerator.new(); r.seed = 70 + i * 7; var x := -h + 1.4; var j := i; while x < h - 2.0:
		match j % 6:
			0: if x + 4.6 < h: m.box(Vector3(x + 2.3, 1.55, -7.2), Vector3(4.4, 3.1, 3.4), 21, 25, Color(0.86, 0.9, 1.0), 0.6); m.box(Vector3(x + 2.3, 3.2, -7.1), Vector3(4.9, 0.16, 3.9), 23, 23, W, 1.0); m.box(Vector3(x + 1.5, 1.08, -5.48), Vector3(1.05, 2.16, 0.08), 24, 24, Color(0.35, 0.42, 0.55)); m.box(Vector3(x + 1.5, 2.55, -5.42), Vector3(0.5, 0.16, 0.16), 30, 30, LIGHT); x += 5.0
			1: for k in 2: m.rod(Vector3(x + 0.8, 0, -7.5 + k * 1.6), Vector3(x + 0.8, 0.9 + k * 0.7, -7.5 + k * 1.6), 0.34, 22, W); m.rod(Vector3(x + 0.8, 0.9 + k * 0.7, -7.5 + k * 1.6), Vector3(x + 0.8, 1.05 + k * 0.7, -7.5 + k * 1.6), 0.52, 23, W); if k == 1: x += 2.2
			2: m.box(Vector3(x + 2.0, 0.95, -7.6), Vector3(4.2, 0.9, 0.9), 22, 22, W, 0.6); m.box(Vector3(x + 3.8, 0.6, -6.9), Vector3(0.9, 1.2, 1.5), 22, 22, W, 0.6); m.box(Vector3(x + 0.4, 0.25, -7.6), Vector3(0.12, 0.5, 0.8), 23, 23, W); x += 5.2
			3: var a := x + 1.9; for q in [[-1, -1], [1, -1], [-1, 1], [1, 1]]: m.rod(Vector3(a + q[0] * 1.1, 0, -7.2 + q[1] * 1.0), Vector3(a + q[0] * 1.1, 2.2, -7.2 + q[1] * 1.0), 0.09, 23, W, 6); if q == [1, 1]: m.box(Vector3(a, 2.24, -7.2), Vector3(2.9, 0.12, 2.7), 23, 23, W); m.rod(Vector3(a, 2.3, -7.2), Vector3(a, 5.0, -7.2), 1.30, 22, Color(0.8, 0.86, 0.95), 18); m.rod(Vector3(a, 5.0, -7.2), Vector3(a, 5.35, -7.2), 1.36, 23, W, 18); x += 4.6
			4: m.rod(Vector3(x + 0.8, 0, -8.2), Vector3(x + 0.8, 6.8, -8.2), 0.07, 23, W, 6); for k in 4: m.box(Vector3(x + 0.8, 3.6 + k * 0.8, -8.2), Vector3(1.9 - 0.32 * k, 0.05, 0.05), 23, 23, W); if k == 3: m.box(Vector3(x + 0.8, 6.9, -8.2), Vector3(0.2, 0.24, 0.2), 30, 30, ALARM); x += 2.0
			5: m.box(Vector3(x + 1.4, 0.42, -7.0), Vector3(2.6, 0.84, 2.0), 21, 30, Color(0.55, 0.72, 0.9, 0.10), 0.0); x += 3.4
		j += 1; x += r.randf_range(0.6, 3.4)
	return m.done()
## a stretch of floor that breaks off: some storeys hang on it
static func piece(w: float, i: int, deep := 5.4) -> ArrayMesh:
	var m := Made.new(); var g := Color(0.78, 0.84, 1.0); m.box(Vector3(0, -0.25, -1.8), Vector3(w, 0.5, 8.6), 21, 20, g, 0.7); var n := int(w / 2.4) + 1; for k in n: var x := -w / 2 + w * (k + 0.5) / n; var d := deep * (0.55 + 0.45 * fposmod(sin(k * 7.7 + i * 3.1) * 43.0, 1.0)); m.box(Vector3(x, -0.5 - d / 2, -1.9), Vector3(w / n, d, 7.8), 10 + (i * 3) % 7, 21, Color(0.6, 0.55, 0.1 * i, 0.0)); m.rod(Vector3(x, -0.5 - d, -0.6), Vector3(x + 0.3, -1.3 - d, -0.4), 0.05, 23, Color.WHITE, 4)
	m.box(Vector3(0, 0.5, -5.9), Vector3(w, 1.0, 0.25), 21, 21, g, 1.0); return m.done()
static func crate(s: Vector2, i: int) -> ArrayMesh:
	var m := Made.new(); m.box(Vector3(0, -s.y / 2, -1.2), Vector3(s.x, s.y, 5.0), [22, 24][i % 2], 23, Color(0.8, 0.88, 1.0), 0.7); m.box(Vector3(0, -0.05, -1.2), Vector3(s.x + 0.16, 0.10, 5.16), 23, 23, Color.WHITE, 1.0); return m.done()
static func bridge(w: float) -> ArrayMesh:
	var m := Made.new(); m.box(Vector3(0, -0.12, -0.8), Vector3(w, 0.24, 3.6), 23, 22, Color(0.8, 0.86, 1.0), 0.8); for z in [-2.5, 0.9]: m.box(Vector3(0, -0.45, z), Vector3(w, 0.5, 0.16), 23, 23, Color(0.6, 0.66, 0.8), 0.4)
	for k in int(w / 1.6) + 1: m.rod(Vector3(-w / 2 + k * 1.6, 0, -2.5), Vector3(-w / 2 + k * 1.6, 1.1, -2.5), 0.04, 23, Color.WHITE, 5)
	m.rod(Vector3(-w / 2, 1.1, -2.5), Vector3(w / 2, 1.1, -2.5), 0.05, 23, Color.WHITE, 6); return m.done()

# ------------------------------------------------------------------ light and air
const HudReal := preload("res://view/hud_real.gd")
var env: Environment; var vault := ShaderMaterial.new(); var slit := 0.0; var gloom := 0.0; var white_ := 0.0; var rims := []; var turn := 0.0
func setup(_name: String, p, c: Camera3D, w) -> void:
	L = LOOKS["paint+"]; place = p; cam = c; world = w; process_priority = 100; flat = null; var e: Environment = p.env; env = e; sky.mesh = null; add_child(sky)
	vault.shader = SKY; vault.set_shader_parameter("pic", HEAVEN); e.sky.sky_material = vault; e.sky.radiance_size = Sky.RADIANCE_SIZE_128; e.sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	e.background_mode = Environment.BG_SKY; e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; e.ambient_light_energy = 0.60; e.ambient_light_sky_contribution = 1.0; e.reflected_light_source = Environment.REFLECTION_SOURCE_SKY; e.tonemap_mode = Environment.TONE_MAPPER_ACES; e.tonemap_exposure = 0.70; e.tonemap_white = 6.0
	e.glow_enabled = true; e.glow_intensity = 0.38; e.glow_bloom = 0.0; e.glow_hdr_threshold = 1.35; e.ssao_enabled = false; e.adjustment_enabled = true; e.adjustment_contrast = 1.10; e.adjustment_saturation = 1.04; e.fog_enabled = true; e.fog_mode = Environment.FOG_MODE_EXPONENTIAL; e.fog_density = 0.0042; e.fog_light_color = Color(0.70, 0.78, 0.88); e.fog_light_energy = 1.0; e.fog_sky_affect = 0.0; e.fog_aerial_perspective = 0.40; e.fog_height = -20.0; e.fog_height_density = 0.060; e.fog_sun_scatter = 0.0
	for l in p.find_children("*", "DirectionalLight3D", true, false): l.visible = l == p.key or l.light_cull_mask == 2; if l != p.key and l.visible: rims.append(l)
	p.key.rotation_degrees = Vector3(-40, -44, 0); p.key.light_color = Color("FFE4BC"); p.key.light_energy = 1.7; p.key.light_specular = 0.4; p.key.shadow_opacity = 0.9; p.key.shadow_blur = 1.4; p.key.light_cull_mask = 0xFFFFF
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-13, 152, 0); sun.light_color = Color("FFE6D2"); sun.light_energy = 0.45; sun.light_specular = 0.2; sun.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY; add_child(sun)
	if rims.size() > 1: rims[0].rotation_degrees = Vector3(-18, 158, 0); rims[0].light_color = Color("FFE2CC"); rims[0].light_energy = 0.9; rims[1].light_color = Color("DCE8FF"); rims[1].light_energy = 0.25
	for m in p.mats: if m is ShaderMaterial and m.shader in [REAL, WHOLE]: skin(m, p.grain)
	_sweep(get_parent()); cine = Fx.new(); add_child(cine); var im := ShaderMaterial.new(); im.shader = PLUS[2]; cine.setup(get_parent(), im, c, p.grain, Color(L.ink)); air(1.0); get_parent().weaver.cloth.visible = true
	if get_parent().hud: var q := HudReal.new(); q.setup(get_parent().hud); get_parent().hud.dress(q)
## the way decides how it looks: a clear day, and the slit he has cut grows
func air(k: float) -> void:
	turn = lerpf(turn, 0.10 - 0.16 * gloom, k); vault.set_shader_parameter("yaw", turn); vault.set_shader_parameter("slit", slit); vault.set_shader_parameter("dark", gloom); vault.set_shader_parameter("white", white_)
var said_ := Vector3(-1, 0, 0)
func _process(_dt: float) -> void:
	t += 1; if t < 12 or t % 20 == 0: _sweep(get_parent())
	if place.has_method("weather"): var m: Vector3 = place.weather(); if (m - said_).length() > 0.004: said_ = m; slit = m.x; gloom = m.y; white_ = m.z; air(1.0)
## bodies are dressed by shaders/real_body.gdshader; nothing else is touched
const BODY := preload("res://shaders/real_body.gdshader")
const CLOTH := {"cloth": [6, "1A2334", 0.0], "cloth2": [6, "242F47", 0.0], "trim": [7, "2C313E", 0.0], "leather": [7, "17191F", 0.0], "linen": [6, "22262F", 0.0], "steel": [3, "AEB8C8", 1.0], "brass": [3, "D8DCE6", 1.0], "pale": [7, "C8CCD8", 0.0], "scarf": [6, "86070E", 0.0], "yarn": [6, "07304A", 0.0], "flesh": [7, "C98E70", 0.0], "vest": [6, "E8600C", 0.0], "legs": [6, "161C2A", 0.0], "hair": [6, "0C0C10", 0.0]}
static func _worn(o: ShaderMaterial, what: String, grain: Texture2D) -> void: var q: Array = CLOTH.get(what, CLOTH.cloth); o.shader = BODY; o.set_shader_parameter("ground_a", PIC.ground_a); o.set_shader_parameter("ground_d", PIC.ground_d); o.set_shader_parameter("grain", grain); o.set_shader_parameter("slice", float(q[0])); o.set_shader_parameter("tint", Color(q[1])); o.set_shader_parameter("metal_", float(q[2]))
func _flat(m: Material, _actor: bool) -> Material:
	if done.has(m): return done[m]
	if not m is ShaderMaterial or m.shader == null or not m.shader.resource_path.get_file() in ["metal.gdshader", "cloth.gdshader"]: return m
	undone.append([m, m.shader]); var c = m.get_shader_parameter("tint"); if c == null: c = Color.GRAY
	var r: String = m.get_meta("name_", ""); if r == "": r = "steel" if m.shader.resource_path.ends_with("metal.gdshader") else "scarf" if (c.h < 0.05 or c.h > 0.94) and c.s > 0.6 else "cloth" if c.h > 0.5 and c.h < 0.72 and c.s > 0.4 else "leather" if c.v < 0.4 else "linen"
	_worn(m, r, place.grain); done[m] = m; return m
