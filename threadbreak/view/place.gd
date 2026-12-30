extends Node3D
# The picture of the place: a works as big as a town, still running after everybody left. Only looks; reads the world, never writes to it.
# From front to back: dark pipes close to the eye (never where he is), the floor he runs on, machines behind the rail, a line that still carries hot iron, tall windows, towers in the haze. What moves in it answers to the fight.
const Kit := preload("res://view/kit.gd")
const World := preload("res://sim/world.gd")
const Road := preload("res://view/road.gd")
const Z0 := -4.2; const Z1 := 1.5
var w: World
var road: Road = null
var env: Environment
var key: DirectionalLight3D; var back: DirectionalLight3D
var kit := Kit.new()
var grain: Texture2D; static var grain_: Texture2D
var spin := []                   # [node, speed]
var pump := []                   # [node, height, stroke, speed, phase]
var belt := []                   # [node, x from, x to, speed]
var sway := []                   # [node, phase, angle, speed]: what hangs
var ropes := []                  # [node, stretch, speed]: cables that sag
var vents := []                  # where steam comes out
var jolt := 0.0; var busy := 0.0; var pace := 0.0; var clock := 0.0
var anchors := []                # {n, ring, ticks, core, halo, k, s, a}
var movers := {}                 # solid id -> node
var fire_nodes := []; var flame: ShaderMaterial
var foot: MeshInstance3D
var warm := Color(1.0, 0.58, 0.24); var cold := Color("64F5FF")
var rng := RandomNumberGenerator.new()
var end_line: MeshInstance3D; var end_k := 1.0
# four hours of the day: warm light, sky low / mid, fog, key light
const MOOD := [[Color("E88A42"), Color(0.045, 0.035, 0.04), Color(0.07, 0.125, 0.17), Color(0.105, 0.175, 0.225), Color(0.88, 0.94, 1.0)],
	[Color(1.0, 0.42, 0.34), Color(0.30, 0.12, 0.13), Color(0.12, 0.09, 0.18), Color(0.16, 0.13, 0.22), Color(0.86, 0.80, 1.0)],
	[Color(1.0, 0.74, 0.32), Color(0.20, 0.24, 0.12), Color(0.06, 0.14, 0.14), Color(0.10, 0.20, 0.19), Color(0.78, 1.0, 0.90)],
	[Color(1.0, 0.64, 0.36), Color(0.12, 0.19, 0.30), Color(0.05, 0.09, 0.20), Color(0.09, 0.145, 0.25), Color(0.70, 0.82, 1.0)]]
var mood := 0
var plate: ShaderMaterial; var plate_n: MeshInstance3D; var flare := 0.0
## the far picture: what tools/blender/hall.py built and lit, seen through two lights that the fight mixes (LIGHTS)
const LIGHTS := [[Vector3(0.66, 0.78, 0.92), Vector3(0.36, 0.33, 0.31)], [Vector3(0.36, 0.38, 0.54), Vector3(0.50, 0.37, 0.30)], [Vector3(0.16, 0.12, 0.20), Vector3(0.52, 0.24, 0.16)], [Vector3(0.95, 1.10, 1.25), Vector3(0.08, 0.09, 0.12)], [Vector3(0.30, 0.42, 0.70), Vector3(0.13, 0.09, 0.07)]]      # the last one: the king's third part, moonlight. Red stays free for his marks
var skin := {}; var mirrors := []      # floors that show the far picture
func _far(name: String, size: Vector2, at: Vector3) -> void:
	plate = ShaderMaterial.new(); plate.shader = preload("res://shaders/plate.gdshader"); plate.set_shader_parameter("cold", load("res://models/%s_cold.webp" % name)); plate.set_shader_parameter("warm", load("res://models/%s_warm.webp" % name)); plate.set_shader_parameter("grain", grain); plate.set_shader_parameter("cold_k", LIGHTS[0][0]); plate.set_shader_parameter("warm_k", LIGHTS[0][1])
	var q := QuadMesh.new(); q.size = size; plate_n = MeshInstance3D.new(); plate_n.mesh = q; plate_n.material_override = plate; plate_n.position = at; plate_n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(plate_n)
	for m in (mirrors.slice(1) if name == "town" else mirrors.slice(0, 1)): m.set_shader_parameter("far_cold", plate.get_shader_parameter("cold")); m.set_shader_parameter("far_warm", plate.get_shader_parameter("warm")); m.set_shader_parameter("far_at", at); m.set_shader_parameter("far_size", size); m.set_shader_parameter("far_ck", TOWN[0] if name == "town" else LIGHTS[0][0]); m.set_shader_parameter("far_wk", TOWN[1] if name == "town" else LIGHTS[0][1])
	if name == "town": floor_mats = mirrors.slice(1)
## the height of the way at x: what stands behind it climbs with it
func lev(x: float) -> float:
	if w.j: return lerpf(-38.0, -44.0, clampf((x + 400) / 100.0, 0, 1)) if x < -240 else -60.0 if x < 88 else 4.0
	if w.arena: return 0.0
	var a: Vector2 = w.checks[0]
	for c in w.checks:
		if c.x >= x: return lerpf(a.y, c.y, clampf((x - a.x) / maxf(1, c.x - a.x), 0, 1))
		a = c
	return a.y

func metal(tint: Color, o := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/metal.gdshader"); m.set_shader_parameter("grain", grain); m.set_shader_parameter("tint", tint)
	for k in o: m.set_shader_parameter(k, o[k])
	return m
func glow(c: Color, power: float, kind: int, size: Vector2, at: Vector3, turn := 0.0) -> MeshInstance3D:
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/glow.gdshader"); m.set_shader_parameter("color", c); m.set_shader_parameter("power", power); m.set_shader_parameter("kind", kind); m.set_shader_parameter("grain", grain); m.set_shader_parameter("seed", rng.randf())
	var q := QuadMesh.new(); q.size = size; var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.position = at; n.rotation.z = turn; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); return n
## a dark patch that lies on the floor
func blob(size: Vector2, power := 0.6) -> MeshInstance3D:
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/shade.gdshader"); m.set_shader_parameter("power", power); m.render_priority = 1
	var q := QuadMesh.new(); q.size = size; var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.rotation.x = -PI / 2; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); return n
static func _grain() -> Texture2D:
	if grain_: return grain_
	var a := FastNoiseLite.new(); a.seed = 3; a.frequency = 0.014; a.fractal_octaves = 4; var b := FastNoiseLite.new(); b.seed = 8; b.frequency = 0.06; b.fractal_octaves = 3; var c := FastNoiseLite.new(); c.seed = 5; c.frequency = 0.11; c.fractal_octaves = 2
	var ia := a.get_seamless_image(256, 256); var ib := b.get_seamless_image(256, 256); var ic := c.get_seamless_image(256, 256); ia.convert(Image.FORMAT_L8); ib.convert(Image.FORMAT_L8); ic.convert(Image.FORMAT_L8)
	var da := ia.get_data(); var db := ib.get_data(); var dc := ic.get_data(); var d := PackedByteArray(); d.resize(256 * 256 * 3)
	for i in 65536: d[i * 3] = da[i]; d[i * 3 + 1] = db[i]; d[i * 3 + 2] = dc[i]
	var im := Image.create_from_data(256, 256, false, Image.FORMAT_RGB8, d); im.generate_mipmaps(); grain_ = ImageTexture.create_from_image(im); return grain_

func build(world: World, mood_ := 0) -> void:
	w = world; mood = mood_; warm = MOOD[mood][0]; rng.seed = 11 + mood * 5; grain = _grain()
	_light(); if w.j: road = Road.new()
	_way(); _back(); if road: road.split()
	foot = blob(Vector2(1.5, 1.1), 0.75)
func _light() -> void:
	var e := Environment.new(); var sky := Sky.new(); var sm := ShaderMaterial.new(); sm.shader = preload("res://shaders/sky.gdshader"); sm.set_shader_parameter("low", MOOD[mood][1]); sm.set_shader_parameter("mid", MOOD[mood][2]); sky.sky_material = sm; sky.radiance_size = Sky.RADIANCE_SIZE_128
	e.background_mode = Environment.BG_SKY; e.sky = sky; e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.52, 0.60, 0.66); e.ambient_light_energy = 0.42; e.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	e.tonemap_mode = Environment.TONE_MAPPER_ACES; e.tonemap_exposure = 1.15; if OS.get_cmdline_user_args().has("--agx"): e.tonemap_mode = Environment.TONE_MAPPER_AGX
	e.glow_enabled = true; e.glow_intensity = 0.38; e.glow_bloom = 0.0; e.glow_hdr_threshold = 1.15
	e.ssao_radius = 1.1; e.ssao_intensity = 1.6
	e.fog_enabled = true; e.fog_mode = Environment.FOG_MODE_DEPTH; e.fog_light_color = MOOD[mood][3]; e.fog_depth_begin = 25; e.fog_depth_end = 98; e.fog_depth_curve = 0.62; e.fog_density = 1.0; e.fog_sky_affect = 0.0
	env = e; var we := WorldEnvironment.new(); we.environment = e; add_child(we)
	key = DirectionalLight3D.new(); key.rotation_degrees = Vector3(-52, 32, 0); key.light_color = MOOD[mood][4]; key.light_energy = 1.25; key.light_specular = 0.55; key.shadow_enabled = true; key.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; key.directional_shadow_max_distance = 48; key.shadow_bias = 0.06; key.shadow_blur = 1.6; key.shadow_opacity = 0.75; add_child(key)
	back = DirectionalLight3D.new(); back.rotation_degrees = Vector3(-30, 160, 0); back.light_color = warm.lerp(Color("FFD29A"), 0.4); back.light_energy = 0.85; back.light_specular = 0.25; back.light_cull_mask = 1; add_child(back)      # from behind: everything he can stand on has a warm edge
	var rim := DirectionalLight3D.new(); rim.rotation_degrees = Vector3(-20, 168, 0); rim.light_color = Color("F2EBDD"); rim.light_energy = 0.95; rim.light_specular = 0.3; rim.light_cull_mask = 2; add_child(rim)      # he and the beast have an edge of their own
	var face := DirectionalLight3D.new(); face.rotation_degrees = Vector3(-14, -24, 0); face.light_color = Color(0.72, 0.86, 1.0); face.light_energy = 0.40; face.light_specular = 0.2; face.light_cull_mask = 2; add_child(face)
func _way() -> void:
	var floor_m := metal(Color("2A3137"), {"rusty": 0.2, "worn": 0.7, "chip": 0.5, "rough": 0.56, "wet": 0.8, "bare": Color("5E6A73")}); var arena_m := metal(Color("262C32"), {"rusty": 0.12, "worn": 0.7, "chip": 0.35, "rough": 0.52, "track": 1.0, "wet": 1.0, "bare": Color("59656E")}); var trim := metal(Color("1B262E"), {"rusty": 0.0, "worn": 0.9, "panel": 0.0}); var amber := Kit.lamp(Color("E88A42"), 1.3); var pipe := metal(Color("5A4634"), {"rusty": 0.7, "worn": 0.4, "panel": 0.0, "metal": 0.3})
	mirrors.append(arena_m); mirrors.append(floor_m); skin = {"pipe": pipe, "amber": amber, "vent": metal(Color("222C33"), {"rusty": 0.3, "worn": 0.7, "panel": 0.0})}; old += [pipe, amber, skin.vent]
	for s in w.solids:
		var r: Rect2 = s.r; if s.kind in ["door", "gate"]: _mover(s); continue
		if s.pad > 0 or s.kind == "pins": continue      # view/climb.gd
		if w.props and (s in w.props.walls or s.kind == "drape"): continue      # view/props.gd
		if r.size.x > 100 or w.j and (s.kind == "car" or s.kind == "thin" and w.j.wheels.any(func(k): return s in k.plates)): continue
		if s.kind == "thin": _mover(s); continue
		var ends := [r.position.x]; while ends[-1] + 24 < r.end.x: ends.append(ends[-1] + 24)      # long ones in pieces, so that the camera only pays for what it sees
		ends.append(r.end.x); var here: Material = arena_m if w.arena and r.size.x > 40 else floor_m
		for i in ends.size() - 1: var l: float = ends[i + 1] - ends[i]; kit.add(kit.box(l, r.size.y, Z1 - Z0, 0.0), Vector3(ends[i] + l / 2, r.get_center().y, (Z0 + Z1) / 2), here)
		if r.end.y < 28 and r.size.x > 1.5: _floor(r, trim, amber, pipe)
		if r.end.y < 28 and r.size.x > 1.5 and r.size.y > 1.5: _veil(r)
	for a in w.anchors: if not a.foe and not a.tie: _anchor(a, trim)      # what is only for tying is drawn in view/cords.gd
	if w.finish < 1e6: _finish()
	if w.arena: _buffers()
	kit.done(self)
## the ends of the hall: ribs, bands of brass, and iron buffers that have been hit before
var old := []      # what the painted world has its own pieces for (view/plus.gd takes these away)
func _buffers() -> void:
	var a: Rect2 = w.ARENA; var rib := metal(Color("1F2A33"), {"rusty": 0.25, "worn": 0.9, "panel": 0.0}); var brass := metal(Color("8A5A2A"), {"rusty": 0.35, "worn": 0.8, "panel": 0.0, "metal": 0.8}); var dark := metal(Color("12181E"), {"rusty": 0.3, "worn": 0.6, "panel": 0.0})
	old += [rib, brass, dark]
	for q in [[a.end.x, 1.0, a.position.y], [a.position.x, -1.0, a.position.y + 5.2]]:
		var x0: float = q[0]; var s: float = q[1]; var y0: float = q[2]
		for i in 4: kit.add(kit.box(0.26, 26 - y0 + 4, 0.34, 0.04), Vector3(x0 + s * (0.16 + i * 0.86), (y0 + 30) / 2, Z1 + 0.14), rib)
		for h in [1.1, 6.6, 12.1, 17.6]:
			if y0 + h > 27: continue
			kit.add(kit.box(3.0, 0.42, 0.24, 0.05), Vector3(x0 + s * 1.5, y0 + h, Z1 + 0.26), brass)
			for i in 6: kit.add(kit.ball(0.075, 6), Vector3(x0 + s * (0.3 + i * 0.48), y0 + h, Z1 + 0.40), rib)
			for i in 2: kit.bar(Vector3(x0 + s * 0.3, y0 + h + 0.7 + i * 0.0, Z1 + 0.1), Vector3(x0 + s * 2.8, y0 + h + 4.6, Z1 + 0.1), 0.10, dark, 5) if i == 0 else kit.bar(Vector3(x0 + s * 2.8, y0 + h + 0.7, Z1 + 0.08), Vector3(x0 + s * 0.3, y0 + h + 4.6, Z1 + 0.08), 0.10, dark, 5)
	var stone := metal(Color("0D1115"), {"rusty": 0.12, "worn": 0.5, "panel": 3.0, "rough": 0.9, "metal": 0.0}); var h0 := Vector3(a.get_center().x, 0, -38.0); var hw := 59.0      # towers where the hall ends: nobody sees the edge of the picture
	old.append(stone)
	for s in [-1.0, 1.0]:
		var x: float = h0.x + s * hw; kit.add(kit.box(7.0, 70, 3.0, 0.1), Vector3(x, 14, h0.z + 1.0), stone)
		for d in [-2.9, 0.0, 2.9]: kit.add(kit.box(0.9, 70, 0.7, 0.1), Vector3(x + d, 14, h0.z + 2.8), dark)
		for y in [-2.0, 9.0, 20.0, 31.0]: kit.add(kit.box(8.2, 1.1, 4.4, 0.15), Vector3(x, y, h0.z + 1.2), dark); kit.add(kit.box(8.4, 0.22, 4.6, 0.05), Vector3(x, y + 0.7, h0.z + 1.2), brass)
		for y in [3.4, 14.4, 25.4]: for d in [-1.45, 1.45]: kit.add(kit.box(0.9, 3.4, 0.2, 0.05), Vector3(x + d, y, h0.z + 2.55), Kit.lamp(Color(0.62, 0.34, 0.14), 0.55))
	for z in [-3.6, -1.7, 0.2]: kit.add(kit.rod(0.62, 0.16, 18), Vector3(a.end.x - 0.02, a.position.y + 1.9, z), rib, Vector3(0, 0, PI / 2)); kit.add(kit.rod(0.44, 0.24, 16), Vector3(a.end.x - 0.04, a.position.y + 1.9, z), brass, Vector3(0, 0, PI / 2))
## a floor: a lip that shows where it ends, drains, what runs under it, a rail behind
func _floor(r: Rect2, trim: Material, amber: Material, pipe: Material) -> void:
	var lip := metal(Color("4E5A62"), {"bare": Color("8D9AA2"), "chip": 0.5, "rusty": 0.12, "worn": 0.8, "panel": 0.0, "rough": 0.45}); kit.add(kit.box(r.size.x + 0.16, 0.17, 0.22), Vector3(r.get_center().x, r.end.y - 0.085, Z1 + 0.05), lip)
	for x in [r.position.x, r.end.x]: kit.add(kit.box(0.2, 0.17, Z1 - Z0), Vector3(x, r.end.y - 0.085, (Z0 + Z1) / 2), lip)
	var x := r.position.x + 1.0; var n := 0; var vent: Material = skin.vent
	while x < r.end.x - 0.6:
		if n % 3 == 0: kit.add(kit.box(0.7, 0.05, 0.05), Vector3(x, r.end.y - 0.34, Z1 + 0.03), amber)
		if r.size.y > 3 and n % 5 == 2: kit.add(kit.box(1.5, 0.95, 0.10, 0.03), Vector3(x, r.end.y - 1.45, Z1 + 0.03), vent); for i in 4: kit.add(kit.box(1.2, 0.07, 0.08), Vector3(x, r.end.y - 1.75 + i * 0.2, Z1 + 0.10), vent)      # a vent
		x += 2.4; n += 1
	if r.size.y > 4:
		for q in [[2.9, 0.18, 0.17], [3.42, 0.12, 0.09]]: kit.bar(Vector3(r.position.x, r.end.y - q[0], Z1 + q[1]), Vector3(r.end.x, r.end.y - q[0], Z1 + q[1]), q[2], pipe, 8)
		x = r.position.x + 2.0
		while x < r.end.x - 1: kit.add(kit.box(0.22, 1.0, 0.42), Vector3(x, r.end.y - 3.12, Z1 + 0.12), vent); x += 5.5
	if r.size.x > 6 and r.end.y < 20:
		x = r.position.x + 0.6
		while x < r.end.x: kit.bar(Vector3(x, r.end.y, Z0 + 0.3), Vector3(x, r.end.y + 1.05, Z0 + 0.3), 0.04, trim, 5); x += 2.75
		for h in [1.05, 0.55]: kit.bar(Vector3(r.position.x + 0.4, r.end.y + h, Z0 + 0.3), Vector3(r.end.x - 0.4, r.end.y + h, Z0 + 0.3), 0.045 if h > 1 else 0.028, trim, 5)
		var wet := [r.position.x + r.size.x * (0.3 + rng.randf() * 0.4)] if r.size.x < 40 else [r.position.x + r.size.x * 0.33, r.position.x + r.size.x * 0.67]
		for q in wet: if rng.randf() < 0.6 or r.size.x > 40: _pool(Vector3(q, r.end.y, -2.0 - rng.randf()), trim)
## the front of a floor sinks into the dark: the eye stays where he is
func _veil(r: Rect2) -> void:
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/veil.gdshader"); m.render_priority = 1; m.set_shader_parameter("tall", minf(r.size.y, 10.0)); var q := QuadMesh.new(); q.size = Vector2(r.size.x + 0.4, minf(r.size.y, 10.0)); var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.position = Vector3(r.get_center().x, r.end.y - 0.18 - q.size.y / 2, Z1 + 0.42); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
var pools := []
func _pool(at: Vector3, trim: Material) -> void:
	pools.append(at + Vector3(0.6, 0, 0.35))
	for i in 6: kit.add(kit.box(0.09, 0.03, 0.6), Vector3(at.x - 0.4 + i * 0.16, at.y + 0.005, at.z), trim)
	var m := ShaderMaterial.new(); m.shader = preload("res://shaders/pool.gdshader"); m.set_shader_parameter("grain", grain); m.set_shader_parameter("seed", rng.randf()); m.set_shader_parameter("warm", warm); m.render_priority = 0
	var q := QuadMesh.new(); q.size = Vector2(4.6, 2.3); var n := MeshInstance3D.new(); n.mesh = q; n.material_override = m; n.rotation.x = -PI / 2; n.position = at + Vector3(0.3, 0.015, 0.35); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
## a ring he can throw his thread at. It hangs from something real. A thin ring = there; four marks turn round it = this one would be caught; marks closed, a point in the middle = held; dull = not now
func _anchor(a, trim: Material) -> void:
	var n := Node3D.new(); add_child(n); var none := GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var m := Kit.lamp(Color("FFD29A"), 1.4)
	var ring := MeshInstance3D.new(); ring.mesh = kit.ring(0.40, 0.48, 28); ring.rotation.x = PI / 2; ring.material_override = m; ring.cast_shadow = none; n.add_child(ring)
	var hoop := MeshInstance3D.new(); hoop.mesh = kit.ring(0.24, 0.38, 20); hoop.rotation.x = PI / 2; hoop.material_override = trim; n.add_child(hoop)
	var core := MeshInstance3D.new(); core.mesh = kit.ball(0.11, 10); core.material_override = m; core.cast_shadow = none; n.add_child(core)
	var ticks := Node3D.new(); n.add_child(ticks); for i in 4: var t := MeshInstance3D.new(); t.mesh = kit.box(0.30, 0.075, 0.05); t.material_override = m; t.cast_shadow = none; t.position = Vector3(cos(i * PI / 2), sin(i * PI / 2), 0) * 0.78; t.rotation.z = i * PI / 2; ticks.add_child(t)
	var h := glow(cold, 0.16, 0, Vector2(2.8, 2.8), Vector3.ZERO); h.reparent(n); h.position = Vector3(0, 0, -0.35)
	if a.zip: for i in 2: for sx in [-1.0, 1.0]: var c := MeshInstance3D.new(); c.mesh = kit.box(0.52, 0.10, 0.10); c.material_override = m; c.cast_shadow = none; c.position = Vector3(sx * 0.17, 1.15 + i * 0.34, 0.3); c.rotation.z = -sx * 0.8; n.add_child(c)      # arrows up: this one is for the slingshot
	anchors.append({"n": n, "m": m, "h": h, "k": 0.0, "s": 0.0, "a": a, "core": core, "ticks": ticks}); if a.boss or a.kind in ["end", "string", "cart", "relay"] or w.gear and a == w.gear.ring: return      # that one sits on the crank of the great gear (view/works.gd)
	var up: float = w.ARENA.end.y + 4.0 if w.arena and w.ARENA.has_point(a.p) else a.p.y + 26; var y: float = a.p.y
	kit.add(kit.box(0.44, 0.5, 0.40), Vector3(a.p.x, y + 0.92, -0.05), trim); for z in [-0.17, 0.10]: kit.add(kit.box(0.26, 0.5, 0.07), Vector3(a.p.x, y + 0.56, z), trim)
	for sx in [-0.14, 0.14]: kit.bar(Vector3(a.p.x + sx, y + 1.1, -0.05), Vector3(a.p.x + sx, up, -0.5), 0.035, trim, 5)
	kit.add(kit.box(0.5, 0.1, 0.46), Vector3(a.p.x, y + 2.6, -0.08), trim)
## the end of the way: a thread from top to bottom between two posts. Whoever comes first breaks it.
func _finish() -> void:
	var x: float = w.finish; var y: float = w.floor_under(x, 90.0); var post := metal(Color("6B4A2E"), {"panel": 1.5, "rusty": 0.5}); var hot := Kit.lamp(warm, 2.4)
	for z in [-2.6, 1.1]: kit.add(kit.box(0.5, 9.0, 0.5), Vector3(x, y + 4.5, z), post); for i in 6: kit.add(kit.box(0.56, 0.10, 0.56), Vector3(x, y + 1.0 + i * 1.4, z), hot)
	kit.add(kit.box(1.0, 0.7, 4.8), Vector3(x, y + 9.2, -0.75), post); kit.add(kit.ring(0.7, 1.0), Vector3(x, y + 10.3, -0.75), hot, Vector3(PI / 2, 0, 0))
	end_line = glow(Color(0.75, 0.97, 1.0), 1.5, 0, Vector2(0.9, 13.0), Vector3(x, y + 4.4, -0.2)); end_k = 1.0
func _mover(s) -> void:
	var r: Rect2 = s.r; var n := Node3D.new(); add_child(n); n.position = Vector3(r.get_center().x, r.get_center().y, 0); var k := Kit.new(); movers[s] = n
	var tr := Kit.flat(Color(0.13, 0.15, 0.17), 0.45, 0.6)
	if s.kind == "thin":
		if s.r.size.x < 2 or s.hid: n.queue_free(); movers.erase(s); return      # the back of the beast draws itself
		k.add(k.box(r.size.x, 0.32, 3.4), Vector3(0, 0.04, -0.6), metal(Color("4A5962"), {"panel": 1.2, "rusty": 0.25, "local": true})); k.add(k.box(r.size.x, 0.06, 0.05), Vector3(0, -0.02, 1.13), Kit.lamp(Kit.CYAN, 0.8))
		for x in [-r.size.x / 2 + 0.4, r.size.x / 2 - 0.4]: k.bar(Vector3(x, 0.1, -1.8), Vector3(x, 14, -1.8), 0.05, tr, 5)
	else:
		var hot := Kit.lamp(Color("E88A42"), 1.5 if s.kind == "gate" else 0.55); k.add(k.box(r.size.x, r.size.y, 5.2), Vector3(0, 0, -1.3), metal(Color("7A3B20") if s.kind == "gate" else Color("33414A"), {"panel": 1.2, "rusty": 0.5, "local": true}))
		var y := -r.size.y / 2 + 0.5
		while y < r.size.y / 2: k.add(k.box(r.size.x + 0.1, 0.16, 0.1), Vector3(0, y, 1.32), hot, Vector3(0, 0, 0.5)); y += 1.1
	k.done(n)
# ------------------------------------------------------------------ behind him
var iron: Material; var dull: Material; var brass: Material; var far: Material; var soot: Material; var win: Material; var win2: Material; var ember: Material
func _back() -> void:
	iron = metal(Color("34424B"), {"rusty": 0.35, "worn": 0.5, "panel": 2.6}); dull = metal(Color("2A353D"), {"rusty": 0.2, "worn": 0.35, "panel": 0.0, "near": 0.0}); brass = metal(Color("8A5A2C"), {"rusty": 0.25, "worn": 0.8, "panel": 0.0, "metal": 0.5, "bare": Color("E8B878"), "rough": 0.4}); far = Kit.flat(Color("1C2C37"), 0.95); soot = Kit.flat(Color("18262F"), 0.95)
	win = Kit.lamp(Color("E88A42"), 0.62); win2 = Kit.lamp(Color("536875"), 0.5); ember = Kit.lamp(Color(1.0, 0.36, 0.10), 1.25)
	_town()
	if w.arena: _hall(w.ARENA.position.x, w.ARENA.end.x, w.ARENA.position.y)
	if road: road.setup(self)
	var x := -14.0 if not road else 0.0; var kind := 0
	while x < w.x_end + 12:      # behind the rail: one machine, then air. The gaps are what makes it deep.
		if w.arena and x > w.ARENA.position.x - 14 and x < w.ARENA.end.x + 8: x = w.ARENA.end.x + 9; continue
		if road and x > 82 and x < 108: x = 108.0
		if w.stage and w.stage.on and x > w.Stage.X0 and x < w.ARENA.position.x - 40 and kind % 6 in [2, 3, 5]: kind += 1; continue      # backstage: no tanks and pipes, wheels and ropes
		var b := lev(x); var z := -8.5 - (4.0 if road and x < 90 else 0.0) - rng.randf() * 3
		match kind % 6:
			0: _tower(x, b, z); _truss(Vector3(x, b + 14 + rng.randf() * 4, z), 13 + rng.randf() * 5); _hang(Vector3(x + 7, b + 14, z), 5.0)
			1: _gears(Vector3(x + 2, b + 2.5 + rng.randf() * 2, z), 2.6 + rng.randf())
			2: _tank(Vector3(x, b, z - 2))
			3: _tower(x, b, z - 1); _pistons(Vector3(x + 5, b + 1, z), 3)
			4: _fan(Vector3(x + 2, b + 9 + rng.randf() * 4, z - 3), 3.0)
			5: _pipes(Vector3(x - 3, b + 6 + rng.randf() * 3, z), 16.0)
		kind += 1 + int(rng.randf() < 0.35); x += 15 + rng.randf() * 9
	kit.done(self, false)
	x = -10.0 if not road else -660.0
	while x < (w.ARENA.position.x - 4 if w.arena else w.x_end - 6): glow(Color(0.62, 0.86, 1.0), 0.07 + rng.randf() * 0.06, 1, Vector2(5 + rng.randf() * 5, 40), Vector3(x, 13 + lev(x), -13 - rng.randf() * 8), 0.30); x += 21 + rng.randf() * 17
	x = 0.0 if not road else -680.0
	while x < (w.ARENA.position.x - 30 if w.arena else w.x_end - 6): glow(MOOD[mood][3].lightened(0.1), 0.20, 2, Vector2(74, 13), Vector3(x, lev(x) - 3.0 + rng.randf() * 2, -15 - rng.randf() * 10)); x += 40
	_ink()
## the hall of the beast: one great wheel to know the place by, off the middle; an iron line that still runs; air where he swings
var town: MeshInstance3D; var town_m: ShaderMaterial; var town_k := 1.0
## the town at night, one picture that goes along with him for most of the way (so it seems far); at its right end the house of the beast
func _town() -> void:
	_far("town", Vector2(150, 62), Vector3(60, 18, -46)); town = plate_n; town_m = plate; town_m.set_shader_parameter("cold_k", TOWN[0]); town_m.set_shader_parameter("warm_k", TOWN[1])
const TOWN := [Vector3(0.22, 0.30, 0.44), Vector3(0.44, 0.38, 0.34)]
func follow(cam: Vector3) -> void:
	if not town: return
	if road:      # how far he has come decides how near the house of the beast is, the ride counted in
		var g: float = w.j.gone(maxf(0, w.j.t)); var k := clampf((cam.x + 650 + g) / 1050.0, 0, 1); var b := lerpf(-36.0, -58.0, smoothstep(-300, -200, cam.x)); town.position = Vector3(cam.x + lerpf(24, -24, k), b + (cam.y - b) * 0.86 + 7.0, -46.0); town.visible = cam.x < 0; plate_n.visible = cam.x > w.ARENA.position.x - 36
		for f in floor_mats: f.set_shader_parameter("far_at", town.position)
		return
	var x1: float = w.ARENA.position.x if w.arena else w.x_end; var u := clampf(cam.x / maxf(1.0, x1), 0.0, 1.0); town.position = Vector3(cam.x + lerpf(24.0, -24.0, u), cam.y * 0.86 + 7.0, -46.0); town.visible = not w.arena or cam.x < x1 + 6.0
	if plate_n != town: plate_n.visible = cam.x > x1 - 36.0
	var m := floor_mats; for f in m: f.set_shader_parameter("far_at", town.position)
var floor_mats := []
func _hall(x0: float, x1: float, y: float) -> void:
	_far("hall", Vector2(118, 52.9) * (1.24 if w.king else 1.0), Vector3((x0 + x1) / 2, y + (19.0 if w.king else 16.0), -38.0)); plate.set_shader_parameter("edge", 0.0)
	for x in [x0 - 1.0, x1 + 1.5]: _tower(x, y, -8.0); _tower(x + (4.5 if x < (x0 + x1) / 2 else -4.5), y, -12.5)
	var hi := 12.0 if w.king else 0.0; _truss(Vector3(x0 - 2, y + 18.5 + hi, -8.0), x1 - x0 + 4.0); if hi > 0: for z in [-6.0, -3.6]: _truss(Vector3(x0 - 2, y + 30.6, z), x1 - x0 + 4.0)      # the rails his ropes run on
	if hi <= 0: _pistons(Vector3(x0 + 5.0, y - 2.0, -10.0), 2); _gears(Vector3(x1 - 6.5, y + 1.2, -10.5), 2.4)      # behind the king there is nothing but he and the far wall
	for x in ([x0 + 4.5, (x0 + x1) / 2 - 14, (x0 + x1) / 2 + 14, x1 - 4.5] if w.king else [183.8, 206.4]): _hang(Vector3(x, y + 17.6 + hi * 0.4, -5.6), 4.6)
	for q in [[x0 + 1.2, 1.0, -5.0], [x1 - 1.5, 1.0, -5.0], [x0 + 12, 0.4, -4.8], [x1 - 12, 0.4, -4.8]]: vents.append(Vector3(q[0], y + q[1], q[2])); kit.bar(Vector3(q[0], y - 1, q[2]), Vector3(q[0], y + q[1], q[2]), 0.14, brass, 8); kit.add(kit.ring(0.10, 0.22, 14), Vector3(q[0], y + q[1], q[2]), brass)
	for q in [[x0, 15.0, 3.0], [x1 - 17, 17.0, 3.4]]:      # two that bounce when the hall is struck
		var n := Node3D.new(); n.position = Vector3(q[0], y + 16.5 + hi, -7.2); add_child(n); var k := Kit.new(); var last := Vector3.ZERO; for i in range(1, 15): var u := i / 14.0; var p := Vector3(q[1] * u, -sin(u * PI) * q[2], 0); k.bar(last, p, 0.05, dull, 4); last = p
		k.done(n, false); ropes.append([n, 0.0, 0.0])
func _tower(x: float, b: float, z: float) -> void:      # four legs and what holds them together
	for sx in [-0.7, 0.7]: for sz in [-0.7, 0.7]: kit.add(kit.box(0.30, 36, 0.30), Vector3(x + sx, b + 8, z + sz), iron)
	for j in 9: var y := b - 7 + j * 3.6; kit.add(kit.box(1.75, 0.22, 1.75), Vector3(x, y, z), iron); kit.beam(Vector3(x - 0.7, y, z + 0.7), Vector3(x + 0.7, y + 3.6, z + 0.7), 0.12, iron)
func _truss(at: Vector3, l: float) -> void:
	for y in [0.0, 1.7]: kit.beam(at + Vector3(0, y, 0), at + Vector3(l, y, 0), 0.26, iron)
	var n := int(l / 2.0); for j in n: kit.beam(at + Vector3(l * j / n, 0.0 if j % 2 else 1.7, 0), at + Vector3(l * (j + 1) / n, 1.7 if j % 2 else 0.0, 0), 0.13, iron)
func _hang(at: Vector3, l: float) -> void:      # a lamp on a chain; it swings when the hall is hit
	var n := Node3D.new(); n.position = at; add_child(n); var k := Kit.new(); k.bar(Vector3.ZERO, Vector3(0, -l, 0), 0.035, dull, 5); k.add(k.rod(0.75, 0.5, 14, 0.16), Vector3(0, -l, 0), iron); k.add(k.ball(0.20, 10), Vector3(0, -l - 0.24, 0), Kit.lamp(Color("FFD29A"), 1.5)); k.done(n, false)
	var g := glow(Color("FFD29A"), 0.12, 1, Vector2(5.5, 8.5), Vector3.ZERO); g.reparent(n); g.position = Vector3(0, -l - 4.4, -0.2); sway.append([n, rng.randf() * 6.0, 0.0, 0.0])
func _gears(at: Vector3, r: float) -> void:      # two that really mesh: teeth and speeds fit
	var bed := iron; kit.add(kit.box(r * 3.6, 0.5, 1.6), at + Vector3(r * 0.4, -r - 0.9, -0.6), bed)
	var a := _cog(at, r, 20, brass); var r2 := r * 0.6; var b := _cog(at + Vector3((r + r2) * 0.93, r * 0.52, 0), r2, 12, iron); spin.append([a, 0.5]); spin.append([b, -0.5 * r / r2])
	for q in [at, at + Vector3((r + r2) * 0.93, r * 0.52, 0)]: kit.add(kit.box(0.5, q.y - at.y + r + 0.9, 0.5), Vector3(q.x, (q.y + at.y - r - 0.9) / 2, q.z - 0.7), bed)
func _cog(at: Vector3, r: float, teeth: int, mat: Material) -> Node3D:
	var n := Node3D.new(); n.position = at; add_child(n); var k := Kit.new(); var up := Vector3(PI / 2, 0, 0); k.add(k.ring(r * 0.78, r * 0.98, 30, 5), Vector3.ZERO, mat, up); k.add(k.rod(r * 0.24, 0.6, 14), Vector3.ZERO, mat, up); k.add(k.ring(r * 0.24, r * 0.36, 16), Vector3(0, 0, 0.2), mat, up)
	for i in 5: var a := i * TAU / 5; k.beam(Vector3(cos(a), sin(a), 0) * r * 0.2, Vector3(cos(a), sin(a), 0) * r * 0.86, r * 0.13, mat)
	for i in teeth: var a := i * TAU / teeth; k.add(k.box(r * 0.17, r * 0.15, 0.4), Vector3(cos(a), sin(a), 0) * r * 1.02, mat, Vector3(0, 0, a))
	k.done(n, false); return n
func _tank(at: Vector3) -> void:
	kit.add(kit.rod(2.2, 7.0, 20), at + Vector3(0, 4.2, 0), iron); kit.add(kit.rod(2.2, 1.2, 20, 0.8), at + Vector3(0, 8.3, 0), iron); for y in [1.4, 4.2, 7.0]: kit.add(kit.ring(2.12, 2.36, 24, 5), at + Vector3(0, y, 0), dull)
	kit.bar(at + Vector3(0, 8.6, 0), at + Vector3(0, 13, 0), 0.35, dull, 8); kit.bar(at + Vector3(0, 13, 0), at + Vector3(6, 13, 0), 0.35, dull, 8); kit.add(kit.ring(0.32, 0.55, 16), at + Vector3(0, 10.4, 0), brass)
	kit.add(kit.rod(0.42, 0.14, 16), at + Vector3(0.9, 5.4, 2.05), brass, Vector3(PI / 2, 0, 0.0)); kit.add(kit.rod(0.34, 0.16, 16), at + Vector3(0.9, 5.4, 2.07), Kit.lamp(Color("FFD29A"), 0.5), Vector3(PI / 2, 0, 0)); kit.add(kit.ring(0.4, 0.55, 14), at + Vector3(-0.8, 2.6, 2.3), brass, Vector3(PI / 2, 0, 0))
	for sx in [-1.5, 1.5]: kit.add(kit.box(0.4, 2.4, 0.4), at + Vector3(sx, -0.4, 0.9), dull)
func _pistons(at: Vector3, count: int) -> void:
	kit.add(kit.box(count * 1.7 + 0.5, 1.3, 1.7), at + Vector3((count - 1) * 0.85, 0.2, 0), iron); kit.add(kit.box(count * 1.7 + 0.5, 0.5, 1.4), at + Vector3((count - 1) * 0.85, 6.9, 0), iron)
	for i in count:
		var x := at.x + i * 1.7; kit.add(kit.rod(0.52, 2.6, 14), Vector3(x, at.y + 2.0, at.z), iron); kit.add(kit.ring(0.46, 0.66, 16), Vector3(x, at.y + 3.3, at.z), brass)
		var n := Node3D.new(); n.position = Vector3(x, at.y + 3.6, at.z); add_child(n); var k := Kit.new(); k.add(k.rod(0.19, 3.0, 10), Vector3.ZERO, brass); k.add(k.box(1.0, 0.45, 0.9), Vector3(0, 1.5, 0), iron); k.done(n, false); pump.append([n, at.y + 3.4, 0.85, 2.1, i * 1.9])
func _fan(at: Vector3, r: float) -> void:
	kit.add(kit.ring(r * 0.98, r * 1.14, 30, 5), at, iron, Vector3(PI / 2, 0, 0)); for a in [0.0, PI / 2]: kit.beam(at - Vector3(cos(a), sin(a), 0) * r + Vector3(0, 0, 0.3), at + Vector3(cos(a), sin(a), 0) * r + Vector3(0, 0, 0.3), 0.12, iron)
	var n := Node3D.new(); n.position = at; add_child(n); var k := Kit.new(); k.add(k.rod(r * 0.16, 0.5, 12), Vector3.ZERO, brass, Vector3(PI / 2, 0, 0)); for i in 5: var a := i * TAU / 5; k.add(k.box(r * 0.76, r * 0.30, 0.06), Vector3(cos(a), sin(a), 0) * r * 0.54, dull, Vector3(0.5, 0, a))
	k.done(n, false); spin.append([n, 1.5]); glow(Color("FFD29A"), 0.13, 0, Vector2(r * 2.6, r * 2.6), at + Vector3(0, 0, -1.2))
func _pipes(at: Vector3, l: float) -> void:
	for i in 3: var y := at.y - i * 0.75; var e := l - i * 2.0; var m: Material = [iron, brass, dull][i]; var r: float = [0.34, 0.18, 0.26][i]; kit.bar(Vector3(at.x, y, at.z), Vector3(at.x + e, y, at.z), r, m, 10); kit.bar(Vector3(at.x + e, y, at.z), Vector3(at.x + e, y - 16, at.z), r, m, 10); kit.add(kit.ball(r * 1.12, 10), Vector3(at.x + e, y, at.z), m); for j in 3: kit.add(kit.ring(r * 0.95, r * 1.35, 14), Vector3(at.x + 2 + j * 4.5, y, at.z), m, Vector3(0, 0, PI / 2))
	_cable(at + Vector3(1, -1.5, 0.3), at + Vector3(l - 3, -1.5, 0.3), 2.2)
func _cable(a: Vector3, b: Vector3, sag: float) -> void: var last := a; for i in range(1, 11): var u := i / 10.0; var p := a.lerp(b, u) - Vector3(0, sin(u * PI) * sag, 0); kit.bar(last, p, 0.045, dull, 4); last = p
## hot iron goes by behind him, always the same way: the slowest clock of the hall
func _conveyor(x0: float, x1: float, y: float, z: float) -> void:
	kit.add(kit.box(x1 - x0, 0.35, 2.0, 0.03), Vector3((x0 + x1) / 2, y, z), iron); var x := x0 + 1
	while x < x1: kit.add(kit.box(0.35, 12, 0.35), Vector3(x, y - 6, z), iron); kit.add(kit.rod(0.22, 2.1, 8), Vector3(x + 2.2, y + 0.12, z), dull, Vector3(PI / 2, 0, 0)); x += 4.4
	for i in 5: var n := Node3D.new(); add_child(n); n.position = Vector3(x0 + i * (x1 - x0) / 5.0, y + 0.62, z); var k := Kit.new(); k.add(k.box(2.0, 0.55, 0.8), Vector3.ZERO, ember); k.done(n, false); var g := glow(Color(1.0, 0.40, 0.12), 0.20, 0, Vector2(5.5, 3.4), Vector3.ZERO); g.reparent(n); g.position = Vector3(0, 0, 0.6); belt.append([n, x0, x1, 1.1])
## tall windows of a wall that is not quite there any more: the light in them is low, and some panes are out
func _windows(at: Vector3, count: int, h: float) -> void:
	var W := 5.2; for i in count + 1: kit.add(kit.box(1.0, h + 9, 1.2), at + Vector3((i - count / 2.0) * W, h / 2, 0), far)
	kit.add(kit.box(count * W + 1.4, 1.5, 1.4), at + Vector3(0, h + 1.0, 0), far); kit.add(kit.box(count * W, 3.0, 1.1), at + Vector3(0, 0, 0), far)
	for i in count:
		var x := (i - count / 2.0 + 0.5) * W; for j in range(1, 6): var y := 1.5 + j * (h - 1.5) / 6.0; kit.add(kit.box(W - 1.0, 0.16, 0.3), at + Vector3(x, y, 0), far)
		for j in 3: kit.add(kit.box(0.14, h - 1.5, 0.3), at + Vector3(x + (j - 1) * 1.05, h / 2 + 0.7, 0), far)
		for j in 6: for q in 4: if rng.randf() < 0.42: kit.add(kit.box(0.88, (h - 1.5) / 6.0 - 0.2, 0.05), at + Vector3(x + (q - 1.5) * 1.05, 1.5 + (j + 0.5) * (h - 1.5) / 6.0, -0.2), win if rng.randf() < 0.45 else win2)
func _wheel(at: Vector3, r: float, mat: Material) -> void:
	var n := Node3D.new(); n.position = at; add_child(n); var k := Kit.new(); var up := Vector3(PI / 2, 0, 0); k.add(k.ring(r * 0.84, r, 44), Vector3.ZERO, mat, up); k.add(k.ring(r * 0.70, r * 0.75, 40, 4), Vector3.ZERO, mat, up); k.add(k.ring(r * 0.20, r * 0.33, 22), Vector3.ZERO, mat, up); k.add(k.rod(r * 0.12, r * 0.26, 14), Vector3.ZERO, mat, up)
	for i in 8: var a := i * TAU / 8; k.beam(Vector3(cos(a), sin(a), 0) * r * 0.28, Vector3(cos(a), sin(a), 0) * r * 0.86, r * 0.055, mat); k.add(k.rod(r * 0.022, r * 0.19, 6), Vector3(cos(a), sin(a), 0) * r * 0.26, mat, up)
	for i in 28: var a := i * TAU / 28; k.add(k.box(r * 0.11, r * 0.095, r * 0.13), Vector3(cos(a), sin(a), 0) * r * 1.03, mat, Vector3(0, 0, a))
	k.done(n, false); spin.append([n, (0.07 + rng.randf() * 0.06) * (1 if rng.randf() < 0.5 else -1)])
func _ink() -> void:      # sparse black shapes close to the eye, under the way and above the hall: never where he is
	var ink := StandardMaterial3D.new(); ink.albedo_color = Color("070D14"); ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; ink.disable_fog = true
	if not w.arena or road: return
	for q in [[-4.0, 0.0], [38.0, 0.0], [75.0, 0.0], [135.0, 9.0], [158.0, 6.0]]: var y: float = q[1] - 6.5; kit.bar(Vector3(q[0] - 6, y, 5), Vector3(q[0] + 7, y + 1.2, 5), 0.35, ink, 8); kit.bar(Vector3(q[0] + 3, y - 8, 5.2), Vector3(q[0] + 3, y + 1, 5.2), 0.5, ink, 8)
	kit.done(self, false)
## burning floor: two sheets of fire, one behind the other
func _fire() -> Node3D:
	if not flame: flame = ShaderMaterial.new(); flame.shader = preload("res://shaders/fire.gdshader"); flame.set_shader_parameter("grain", grain); flame.render_priority = 2
	var n := Node3D.new(); add_child(n); for i in 2: var q := QuadMesh.new(); q.size = Vector2(2.4 - i * 0.2, 1.9 - i * 0.4); var m := MeshInstance3D.new(); m.mesh = q; m.material_override = flame; m.position = Vector3(0.35 * i, 0.93 - i * 0.20, -0.9 * (1 - i)); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(m)
	return n
## the hall feels what happens in it: k = how hard
func struck(k: float, from := INF) -> void:
	jolt = minf(1.0, jolt + k); if k < 0.1: return
	flare = minf(0.9, flare + k * 0.6)
	for s in sway: var d: float = s[0].position.x - from if from < INF else 1.0; s[3] += signf(d) * k * (1.5 + rng.randf()) * (1.0 / (1.0 + absf(d) * 0.05) if from < INF else 0.7)
	for q in ropes: q[2] -= k * (2.2 + rng.randf() * 1.4)
## COLOUR SCRIPT: every part of the fight has its own light. 0 = as built, 1 = the armour is off, 2 = the floor burns, 3 = it is over
const SCRIPT := [[Color(0.52, 0.60, 0.66), 0.42, 1.25, Color(1, 1, 1)], [Color(0.60, 0.54, 0.56), 0.42, 1.12, Color(1.0, 0.86, 0.76)], [Color(0.66, 0.50, 0.50), 0.44, 1.08, Color(1.0, 0.78, 0.68)], [Color(0.50, 0.66, 0.80), 0.50, 1.15, Color(0.82, 0.95, 1.0)], [Color(0.46, 0.56, 0.74), 0.42, 1.12, Color(0.86, 0.94, 1.10)]]
var lit := [LIGHTS[0][0], LIGHTS[0][1]]; var act := 0; var now_ := []
func _mood(dt: float) -> void:
	var to: Array = SCRIPT[act]; if now_.is_empty(): now_ = SCRIPT[0].duplicate()
	if now_[0].is_equal_approx(to[0]) and is_equal_approx(now_[2], to[2]): return
	var k := 1 - exp(-1.3 * dt); for i in 4: now_[i] = lerp(now_[i], to[i], k)
	env.ambient_light_color = now_[0]; env.ambient_light_energy = now_[1]; key.light_energy = now_[2]; key.light_color = MOOD[mood][4] * now_[3]; back.light_color = warm.lerp(Color("FFD29A"), 0.4) * now_[3]

func tick(dt: float, time: float, aim, held, me: Vector2) -> void:
	pace = lerpf(pace, busy, 1 - exp(-2.5 * dt)); clock += dt * (1.0 + 1.4 * pace); jolt = maxf(0, jolt - dt * 0.55); var fast := 1.0 + 1.6 * pace
	for s in spin: s[0].rotation.z += s[1] * dt * fast
	for s in pump: s[0].position.y = s[1] + (0.5 + 0.5 * sin(clock * s[3] + s[4])) * s[2]
	for s in belt: s[0].position.x += s[3] * dt; if s[0].position.x > s[2]: s[0].position.x = s[1]
	for s in sway:      # SECONDARY MOTION: a real spring; the hall is struck, the lamps swing on, and come to rest late
		s[3] += (-7.5 * s[2] - 0.55 * s[3] + sin(time * 1.1 + s[1]) * 0.18) * dt; s[2] = clampf(s[2] + s[3] * dt, -0.7, 0.7); s[0].rotation.z = s[2]
	for q in ropes: q[2] += (-90.0 * q[1] - 2.6 * q[2]) * dt; q[1] = clampf(q[1] + q[2] * dt, -0.35, 0.35); q[0].scale.y = 1.0 + q[1]
	if road: road.tick(dt, time, me)
	_mood(dt); flare = maxf(0, flare - dt * 1.4)
	if plate and plate != town_m: var e := 1 - exp(-1.3 * dt); lit[0] = lit[0].lerp(LIGHTS[act][0], e); lit[1] = lit[1].lerp(LIGHTS[act][1], e); plate.set_shader_parameter("cold_k", lit[0]); plate.set_shader_parameter("warm_k", lit[1]); plate.set_shader_parameter("flare", flare); var m: ShaderMaterial = mirrors[0]; m.set_shader_parameter("far_ck", lit[0]); m.set_shader_parameter("far_wk", lit[1] * (1.0 + flare))
	if end_line: end_line.scale.x = (0.5 + 0.08 * sin(time * 13)) * end_k; end_line.visible = end_k > 0.02
	var fy: float = w.floor_under(me.x, me.y); var up := me.y - fy; foot.visible = fy > -50 and up < 9.0
	if foot.visible: foot.position = Vector3(me.x, fy + 0.03, 0.05); var q := clampf((up - 0.6) / 8.0, 0, 1); foot.scale = Vector3.ONE * (1.0 + q * 0.9); foot.material_override.set_shader_parameter("power", 0.78 * (1.0 - q * 0.72))
	for q in anchors:
		var a = q.a; q.n.visible = a.on and absf(a.p.x - me.x) < 36; if not q.n.visible: continue
		var e := 1 - exp(-18 * dt); q.k = lerpf(q.k, 1.0 if a == held else 0.0, e); q.s = lerpf(q.s, 1.0 if a == held or a == aim else 0.0, e); var off: float = 1.0 if a.cool > 0 and a != held else 0.0
		q.n.position = Vector3(a.p.x, a.p.y, 0); var c := Color("FFD29A").lerp(cold, q.s); q.m.emission = c.lerp(Color("536875"), off); q.m.emission_energy_multiplier = lerpf(1.05, 1.7, q.s) * (1.0 - 0.7 * off)
		q.ticks.visible = q.s > 0.03; q.ticks.rotation.z = time * 1.6 * (1.0 - q.k) + PI / 4 * q.k; q.ticks.scale = Vector3.ONE * (1.7 - 0.7 * q.s - 0.18 * q.k); q.core.visible = q.k > 0.05; q.core.scale = Vector3.ONE * q.k
		q.h.visible = q.s > 0.03; q.h.material_override.set_shader_parameter("color", c); q.h.material_override.set_shader_parameter("power", 0.18 * q.s + 0.10 * q.k)
	for s in movers:
		var n: Node3D = movers[s]; var c: Vector2 = s.r.get_center(); if s.d.x != 0.0: n.position.x = c.x
		if s.kind == "door": n.position.y = lerpf(n.position.y, c.y if s.on else c.y + s.r.size.y + 1, 1 - exp(-9 * dt))
		elif s.kind == "thin": n.position.y = c.y if s.on and s.d != Vector2.ZERO and absf(n.position.y - c.y) < 1.0 else lerpf(n.position.y, c.y if s.on else c.y - 26, 1 - exp(-(7.0 if s.on else 2.6) * dt)); n.rotation.z = lerpf(n.rotation.z, 0.0 if s.on else 0.6, 1 - exp(-4 * dt))
		else: n.visible = s.on
	while fire_nodes.size() < w.fires.size(): fire_nodes.append(_fire())
	for i in fire_nodes.size():
		var n: Node3D = fire_nodes[i]; n.visible = i < w.fires.size(); if not n.visible: continue
		var q = w.fires[i]; n.position = Vector3((q.x0 + q.x1) / 2, q.y, 0.7); n.scale = Vector3((1.0 if i % 2 else -1.0), maxf(0.05, minf(1, q.t * 2.5)), 1)
