## WADI: one scene that puts the open-source repos together.
##   Terrain3D     the canyon (heightmap made by FastNoise2, tools/canyon.cpp), textured with Material Maker's exports
##   godot_voxel   the temple ruins, carved out voxel by voxel when a spell hits them
##   Jolt          (Godot's 3D physics) the columns, the obelisk and the falling masonry
##   Recast        (Godot's navmesh baker) the scarabs' paths, with RVO avoidance in the swarm
##   Effekseer     the spells, blasts and shockwaves
##   meshoptimizer the hero model went through gltfpack (tools/README in ../README.md)
## Run it to play (WASD + mouse, click to cast), or with "-- --cinematic" for the scripted film.
extends Node3D

const ScarabScript := preload("res://scripts/scarab.gd")
const N := 1024
const SPELL := "res://effects/Simple_Turbulence_Particles.efkefc"
const BLAST := "res://effects/Simple_Turbulence_Fireworks.efkefc"
const RING := "res://effects/Simple_Ring_Shape1.efkefc"
const BEAM := "res://effects/Laser01.efkefc"

var cinematic := false
var terrain: Node
var voxels: Node3D
var vtool: Object
var hero: Node3D
var hero_anim: AnimationPlayer
var cam: Camera3D
var plaza := Vector3.ZERO
var columns: Array = []          # each an Array of RigidBody3D drums, bottom first
var obelisk: RigidBody3D
var scarabs: Array = []
var debris_count := 0
var shake := 0.0
var t := 0.0
var ui: CanvasLayer
var title: Label
var subtitle: Label
var credits: Label
var ruin_mat: StandardMaterial3D
var hero_yaw := 0.0
var cam_yaw := 0.0
var cam_pitch := -0.25
var events: Array = []           # [time, Callable] for the film


func _ready() -> void:
	cinematic = "--cinematic" in OS.get_cmdline_user_args()
	var skip := OS.get_environment("WADI_SKIP").split(",")   # debugging: leave parts out
	_environment()
	_terrain()
	plaza = _canyon_point(515.0)
	_ruins()
	if not "columns" in skip:
		_columns_and_obelisk()
	_hero()
	if not "nav" in skip:
		_navigation()
	_camera()
	if not "ui" in skip:
		_ui()
	if cinematic:
		_film_script()
		var t0 := float(OS.get_environment("WADI_T0")) if OS.has_environment("WADI_T0") else 0.0
		if t0 > 0.0:   # preview a moment of the film: jump the clock, run what came before
			t = t0
			while events.size() and events[0][0] <= t0 and events[0][0] < 43.0:
				events.pop_front()[1].call()
			if t0 > 14.5:
				_place_hero(plaza + Vector3(0, 0, -29))
	else:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


# ---------------------------------------------------------------- world

func _environment() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.16, 0.3, 0.52)
	sky_mat.sky_horizon_color = Color(0.98, 0.66, 0.42)
	sky_mat.sky_curve = 0.12
	sky_mat.ground_horizon_color = Color(0.85, 0.6, 0.42)
	sky_mat.ground_bottom_color = Color(0.3, 0.22, 0.16)
	sky_mat.sun_angle_max = 12.0
	sky_mat.sun_curve = 0.08
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.85
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 1.1
	env.ssao_enabled = true
	env.ssao_radius = 2.0
	env.ssao_intensity = 1.6
	env.fog_enabled = true
	env.fog_light_color = Color(0.92, 0.72, 0.52)
	env.fog_density = 0.0011
	env.fog_aerial_perspective = 0.35
	env.fog_sky_affect = 0.25
	env.volumetric_fog_enabled = true
	env.volumetric_fog_density = 0.008
	env.volumetric_fog_albedo = Color(0.96, 0.82, 0.62)
	env.volumetric_fog_length = 90.0
	env.volumetric_fog_anisotropy = 0.6
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.12
	env.adjustment_contrast = 1.06
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.8, 0.58)
	sun.light_energy = 1.7
	sun.rotation_degrees = Vector3(-13, -118, 0)
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 260.0
	sun.light_volumetric_fog_energy = 1.6
	add_child(sun)


func _tex(path: String) -> ImageTexture:
	var img := Image.load_from_file(ProjectSettings.globalize_path(path))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _terrain() -> void:
	terrain = ClassDB.instantiate("Terrain3D")
	terrain.name = "Canyon"
	add_child(terrain)
	var assets: Resource = ClassDB.instantiate("Terrain3DAssets")
	var names := ["sand", "sandstone"]
	for i in 2:
		var ta: Resource = ClassDB.instantiate("Terrain3DTextureAsset")
		ta.set("name", names[i])
		ta.set("albedo_texture", _tex("res://assets/textures/%s_albedo_height.png" % names[i]))
		ta.set("normal_texture", _tex("res://assets/textures/%s_normal_rough.png" % names[i]))
		ta.set("uv_scale", 0.12 if i == 0 else 0.07)
		ta.set("detiling_rotation", 0.25)
		ta.set("normal_depth", 0.45 if i == 0 else 1.0)
		assets.call("set_texture_asset", i, ta)
	terrain.set("assets", assets)
	var mat: Resource = terrain.get("material")
	mat.set("world_background", 0)
	mat.set("auto_shader_enabled", true)
	mat.call("set_shader_param", "auto_slope", 2.2)
	mat.call("set_shader_param", "auto_height_reduction", 0.0)
	mat.call("set_shader_param", "auto_base_texture", 0)
	mat.call("set_shader_param", "auto_overlay_texture", 1)
	var bytes := FileAccess.get_file_as_bytes("res://assets/canyon.r32")
	var img := Image.create_from_data(N, N, false, Image.FORMAT_RF, bytes)
	terrain.get("data").call("import_images", [img, null, null], Vector3(-N / 2.0, 0, -N / 2.0), 0.0, 1.0)
	terrain.set("collision_mode", 1)


func _canyon_x(z: float) -> float:   # the same path as tools/canyon.cpp, in world metres
	var hz := z + N / 2.0
	return 512.0 + 150.0 * sin(hz / 170.0) + 55.0 * sin(hz / 61.0 + 1.0) - N / 2.0


func _canyon_point(hz: float) -> Vector3:
	var z := hz - N / 2.0
	var p := Vector3(_canyon_x(z), 0, z)
	p.y = _ground(p)
	return p


func _ground(p: Vector3) -> float:
	var h: float = terrain.get("data").call("get_height", p)
	return 0.0 if is_nan(h) else h


func _ruins() -> void:
	ruin_mat = StandardMaterial3D.new()
	ruin_mat.albedo_texture = _tex("res://assets/textures/ruin_albedo.png")
	ruin_mat.normal_enabled = true
	ruin_mat.normal_texture = _tex("res://assets/textures/ruin_normal.png")
	ruin_mat.uv1_triplanar = true
	ruin_mat.uv1_scale = Vector3(0.35, 0.35, 0.35)
	ruin_mat.vertex_color_use_as_albedo = true
	ruin_mat.roughness = 0.92
	if not ClassDB.class_exists("VoxelTerrain"):
		push_warning("godot_voxel is not built: no ruins (see README)")
		voxels = Node3D.new()
		voxels.scale = Vector3.ONE * 0.5
		voxels.position = plaza + Vector3(0, -0.9, 0)
		add_child(voxels)
		return
	var lib: Resource = ClassDB.instantiate("VoxelBlockyLibrary")
	var models: Array = [ClassDB.instantiate("VoxelBlockyModelEmpty")]
	for c in [Color(1.0, 0.93, 0.82), Color(0.92, 0.8, 0.66), Color(1.0, 0.86, 0.7)]:
		var m: Resource = ClassDB.instantiate("VoxelBlockyModelCube")
		m.set("color", c)
		m.call("set_material_override", 0, ruin_mat)
		models.append(m)
	lib.set("models", models)
	lib.call("bake")
	var mesher: Resource = ClassDB.instantiate("VoxelMesherBlocky")
	mesher.set("library", lib)
	voxels = ClassDB.instantiate("VoxelTerrain")
	voxels.name = "Ruins"
	voxels.set("mesher", mesher)
	voxels.set("generator", load("res://scripts/ruins_generator.gd").new())
	voxels.set("bounds", AABB(Vector3(-80, -4, -60), Vector3(160, 60, 120)))
	voxels.set("max_view_distance", 128)
	voxels.scale = Vector3.ONE * 0.5
	voxels.position = plaza + Vector3(0, -0.9, 0)
	add_child(voxels)
	var viewer: Node3D = ClassDB.instantiate("VoxelViewer")
	viewer.set("view_distance", 128)
	viewer.position = plaza
	add_child(viewer)
	vtool = voxels.call("get_voxel_tool")
	vtool.set("channel", 0)   # VoxelBuffer.CHANNEL_TYPE


func _plinth_top() -> float:
	return voxels.position.y + 3 * 0.5


func _columns_and_obelisk() -> void:
	# an invisible slab carries the masonry while the voxel collision streams in
	var slab := StaticBody3D.new()
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(58, 1, 38)
	cs.shape = bs
	slab.add_child(cs)
	slab.position = Vector3(plaza.x, _plinth_top() - 0.5, plaza.z - 2)
	add_child(slab)
	var drum := CylinderMesh.new()
	drum.top_radius = 0.72
	drum.bottom_radius = 0.75
	drum.height = 1.1
	drum.radial_segments = 20
	var drum_shape := CylinderShape3D.new()
	drum_shape.radius = 0.74
	drum_shape.height = 1.1
	var cap := BoxMesh.new()
	cap.size = Vector3(1.9, 0.5, 1.9)
	var cap_shape := BoxShape3D.new()
	cap_shape.size = cap.size
	for side in [-1, 1]:
		for k in 5:
			var base := Vector3(plaza.x + side * 7.5, _plinth_top(), plaza.z - 17 + k * 6.0)
			var stack: Array = []
			var y := base.y
			var n: int = 6 - (k * 7 + int(side) + 3) % 3   # some columns already lost their tops
			for d in n:
				stack.append(_block(Vector3(base.x, y + 0.55, base.z), drum, drum_shape, 520.0))
				y += 1.1
			if n == 6:
				stack.append(_block(Vector3(base.x, y + 0.25, base.z), cap, cap_shape, 400.0))
			columns.append(stack)
	# the obelisk in front of the temple
	var ob := BoxMesh.new()
	ob.size = Vector3(1.3, 11.0, 1.3)
	var ob_shape := BoxShape3D.new()
	ob_shape.size = ob.size
	obelisk = _block(Vector3(plaza.x, _plinth_top() + 5.5, plaza.z - 20.5), ob, ob_shape, 9000.0)
	var tip := MeshInstance3D.new()
	var pm := PrismMesh.new()
	pm.size = Vector3(1.3, 1.4, 1.3)
	tip.mesh = pm
	tip.material_override = ruin_mat
	tip.position.y = 6.2
	obelisk.add_child(tip)


func _block(pos: Vector3, mesh: Mesh, shape: Shape3D, mass: float) -> RigidBody3D:
	var rb := RigidBody3D.new()
	rb.mass = mass
	rb.can_sleep = true
	rb.sleeping = true
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = ruin_mat
	rb.add_child(mi)
	var cs := CollisionShape3D.new()
	cs.shape = shape
	rb.add_child(cs)
	rb.position = pos
	add_child(rb)
	return rb


func _hero() -> void:
	var scene: PackedScene = load("res://assets/models/hero.glb")
	hero = Node3D.new()
	hero.name = "Guardian"
	var model := scene.instantiate()
	model.scale = Vector3.ONE * 0.6
	model.rotation.y = PI
	hero.add_child(model)
	add_child(hero)
	hero_anim = model.find_child("AnimationPlayer", true, false)
	for a in ["Idle", "Walking", "Running", "Dance"]:
		if hero_anim and hero_anim.has_animation(a):
			hero_anim.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	var brass := StandardMaterial3D.new()
	brass.albedo_color = Color(0.78, 0.56, 0.26)
	brass.metallic = 0.92
	brass.roughness = 0.32
	var bronze := StandardMaterial3D.new()
	bronze.albedo_color = Color(0.22, 0.14, 0.09)
	bronze.metallic = 0.8
	bronze.roughness = 0.45
	var eyes := StandardMaterial3D.new()
	eyes.albedo_color = Color(0.1, 1.0, 0.85)
	eyes.emission_enabled = true
	eyes.emission = Color(0.1, 1.0, 0.8)
	eyes.emission_energy_multiplier = 4.0
	for mi in model.find_children("*", "MeshInstance3D", true, false):
		for s in mi.mesh.get_surface_count():
			var name: String = mi.mesh.surface_get_material(s).resource_name.to_lower() if mi.mesh.surface_get_material(s) else ""
			if "black" in name:
				mi.set_surface_override_material(s, eyes if "head" in mi.name.to_lower() else bronze)
			elif "grey" in name or "gray" in name:
				mi.set_surface_override_material(s, bronze)
			else:
				mi.set_surface_override_material(s, brass)
	var glow := OmniLight3D.new()
	glow.light_color = Color(0.55, 0.85, 1.0)
	glow.light_energy = 0.35
	glow.omni_range = 4.0
	glow.position = Vector3(0, 1.6, 0)
	hero.add_child(glow)
	_place_hero(plaza + Vector3(0, 0, -62))
	_play("Idle")


func _place_hero(p: Vector3) -> void:
	p.y = _ground(p)
	hero.global_position = p


func _play(a: String, speed := 1.0) -> void:
	if hero_anim and hero_anim.has_animation(a):
		if hero_anim.current_animation != a:
			hero_anim.play(a, 0.25, speed)


func _navigation() -> void:
	# Recast: bake the canyon floor round the temple, with the plinth and the pylons cut out
	var src := NavigationMeshSourceGeometryData3D.new()
	var faces := PackedVector3Array()
	var step := 2.0
	for zi in range(-110, 110, int(step)):
		for xi in range(-80, 80, int(step)):
			var a := plaza + Vector3(xi, 0, zi)
			var q := [a, a + Vector3(step, 0, 0), a + Vector3(step, 0, step), a + Vector3(0, 0, step)]
			for i in 4:
				q[i] = Vector3(q[i].x, _ground(q[i]), q[i].z)
			faces.append_array(PackedVector3Array([q[0], q[1], q[2], q[0], q[2], q[3]]))
	src.add_faces(faces, Transform3D.IDENTITY)
	var c := plaza + Vector3(0, 0, -2)
	src.add_projected_obstruction(PackedVector3Array([c + Vector3(-33, 0, -23), c + Vector3(33, 0, -23), c + Vector3(33, 0, 23), c + Vector3(-33, 0, 23)]), plaza.y - 5, 40.0, true)
	var nm := NavigationMesh.new()
	nm.agent_radius = 0.5
	nm.agent_height = 0.6
	nm.agent_max_slope = 32.0
	nm.agent_max_climb = 0.8
	nm.cell_size = 0.25
	nm.cell_height = 0.25
	NavigationServer3D.bake_from_source_geometry_data(nm, src)
	var region := NavigationRegion3D.new()
	region.navigation_mesh = nm
	add_child(region)


func _camera() -> void:
	cam = Camera3D.new()
	cam.fov = 58.0
	cam.far = 1500.0
	add_child(cam)
	cam.current = true
	terrain.call("set_camera", cam)


func _ui() -> void:
	ui = CanvasLayer.new()
	add_child(ui)
	var font := load("res://assets/Changa-AFC.ttf")
	title = Label.new()
	title.text = "وادي  ·  WADI"
	title.add_theme_font_override("font", font)
	title.add_theme_font_size_override("font_size", 96)
	title.add_theme_color_override("font_color", Color(1.0, 0.9, 0.72))
	title.add_theme_color_override("font_shadow_color", Color(0.2, 0.08, 0.02, 0.8))
	title.add_theme_constant_override("shadow_offset_y", 4)
	title.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.position.y = 70
	title.modulate.a = 0.0
	ui.add_child(title)
	subtitle = Label.new()
	subtitle.text = "حارس المعبد النحاسي  ·  The Brass Guardian"
	subtitle.add_theme_font_override("font", font)
	subtitle.add_theme_font_size_override("font_size", 30)
	subtitle.add_theme_color_override("font_color", Color(1.0, 0.85, 0.62))
	subtitle.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitle.position.y = 200
	subtitle.modulate.a = 0.0
	ui.add_child(subtitle)
	credits = Label.new()
	credits.text = "Terrain3D · godot_voxel · Jolt Physics · Recast · Effekseer\nFastNoise2 · Material Maker · meshoptimizer        Godot 4.7"
	credits.add_theme_font_override("font", font)
	credits.add_theme_font_size_override("font_size", 24)
	credits.add_theme_color_override("font_color", Color(1, 0.92, 0.8))
	credits.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.7))
	credits.add_theme_constant_override("shadow_offset_y", 2)
	credits.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	credits.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	credits.offset_top = -150
	credits.offset_bottom = -40
	credits.modulate.a = 0.0
	ui.add_child(credits)


# ---------------------------------------------------------------- swarm

func spawn_swarm(center: Vector3, count: int) -> void:
	for i in count:
		var s: Node3D = ScarabScript.new()
		s.terrain = terrain
		s.target = hero
		s.speed = randf_range(6.5, 8.5)
		add_child(s)
		s.size = 1.7
		var p := center + Vector3(randf_range(-9, 9), 0, randf_range(-9, 9))
		p.y = _ground(p)
		s.global_position = p
		s.died.connect(func(x): scarabs.erase(x))
		scarabs.append(s)


func swarm_center(north: bool) -> Vector3:
	var best := hero.global_position
	var n := 0
	var acc := Vector3.ZERO
	for s in scarabs:
		if (s.global_position.x < hero.global_position.x) == north:
			acc += s.global_position
			n += 1
	return acc / n if n else best


# ---------------------------------------------------------------- spells

func _effect(path: String, pos: Vector3, scale := 1.0, life := 4.0) -> Node3D:
	var e: Node3D = ClassDB.instantiate("EffekseerEmitter3D")
	e.set("effect", load(path))
	e.scale = Vector3.ONE * scale
	add_child(e)
	e.global_position = pos
	e.call("play")
	get_tree().create_timer(life, true, false, true).timeout.connect(e.queue_free)
	return e


func cast(target: Vector3, power := 1.0) -> void:
	_face(target)
	_play("Punch", 1.3)
	get_tree().create_timer(0.35).timeout.connect(func(): _launch(target, power))
	get_tree().create_timer(1.1).timeout.connect(func(): _play("Idle"))


func _face(p: Vector3) -> void:
	var d := p - hero.global_position
	hero_yaw = atan2(d.x, d.z)
	hero.rotation.y = hero_yaw


func _launch(target: Vector3, power: float) -> void:
	var from := hero.global_position + Vector3(0, 1.5, 0) + hero.global_basis.z * 0.7
	var orb := Node3D.new()
	add_child(orb)
	orb.global_position = from
	var core := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.28 * power
	sm.height = 0.56 * power
	core.mesh = sm
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(1.0, 0.92, 0.7)
	m.emission_enabled = true
	m.emission = Color(1.0, 0.7, 0.3)
	m.emission_energy_multiplier = 9.0
	core.material_override = m
	orb.add_child(core)
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.72, 0.4)
	l.light_energy = 3.0
	l.omni_range = 8.0
	orb.add_child(l)
	var trail := _effect(SPELL, from, 0.6 * power, 3.0)
	var dist := from.distance_to(target)
	var dur := clampf(dist / 38.0, 0.25, 1.2)
	var tw := create_tween()
	tw.tween_method(func(k: float):
		var p := from.lerp(target, k) + Vector3.UP * sin(k * PI) * dist * 0.12
		orb.global_position = p
		if is_instance_valid(trail):
			trail.global_position = p, 0.0, 1.0, dur)
	tw.tween_callback(func():
		orb.queue_free()
		blast(target, power))


func blast(at: Vector3, power := 1.0) -> void:
	_effect(BLAST, at, 2.2 * power, 5.0)
	_effect(RING, at + Vector3.UP * 0.3, 3.0 * power, 3.0)
	var flash := OmniLight3D.new()
	flash.light_color = Color(1.0, 0.75, 0.4)
	flash.light_energy = 16.0 * power
	flash.omni_range = 26.0 * power
	add_child(flash)
	flash.global_position = at + Vector3.UP * 2
	var tw := create_tween()
	tw.tween_property(flash, "light_energy", 0.0, 0.8)
	tw.tween_callback(flash.queue_free)
	_dust(at, power)
	shake = maxf(shake, 0.6 * power)
	var radius := 7.0 * power
	for s in scarabs.duplicate():
		if s.global_position.distance_to(at) < radius:
			s.kill(at)
	_carve(at, 3.2 * power)
	for body in get_children():
		if body is RigidBody3D:
			var d: Vector3 = body.global_position - at
			if d.length() < radius * 1.6:
				body.sleeping = false
				var f: Vector3 = (d.normalized() + Vector3.UP * 0.35) * body.mass * 14.0 * power / maxf(1.0, d.length() * 0.5)
				body.apply_impulse(f, Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * 0.3)


func _dust(at: Vector3, power: float) -> void:
	var p := GPUParticles3D.new()
	p.amount = 160
	p.lifetime = 3.2
	p.one_shot = true
	p.explosiveness = 0.95
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3.UP
	pm.spread = 75.0
	pm.initial_velocity_min = 4.0 * power
	pm.initial_velocity_max = 13.0 * power
	pm.gravity = Vector3(0, -3.5, 0)
	pm.damping_min = 2.0
	pm.damping_max = 4.0
	pm.scale_min = 1.5
	pm.scale_max = 4.0
	var curve := CurveTexture.new()
	var c := Curve.new()
	c.add_point(Vector2(0, 0.3))
	c.add_point(Vector2(0.3, 1.0))
	c.add_point(Vector2(1, 1.4))
	curve.curve = c
	pm.scale_curve = curve
	var grad := GradientTexture1D.new()
	var g := Gradient.new()
	g.set_color(0, Color(0.95, 0.78, 0.55, 0.75))
	g.set_color(1, Color(0.85, 0.7, 0.5, 0.0))
	grad.gradient = g
	pm.color_ramp = grad
	p.process_material = pm
	var quad := QuadMesh.new()
	quad.size = Vector2(1, 1)
	var m := StandardMaterial3D.new()
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	var tex := GradientTexture2D.new()
	var g2 := Gradient.new()
	g2.set_color(0, Color(1, 1, 1, 1))
	g2.set_color(1, Color(1, 1, 1, 0))
	tex.gradient = g2
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	m.albedo_texture = tex
	quad.material = m
	p.draw_pass_1 = quad
	add_child(p)
	p.global_position = at
	p.emitting = true
	get_tree().create_timer(4.0).timeout.connect(p.queue_free)


func _carve(at: Vector3, radius_m: float) -> void:
	if vtool == null:
		return
	var local: Vector3 = voxels.to_local(at)   # in voxels (0.5 m)
	var r := radius_m * 2.0
	# masonry that falls out of the hole becomes Jolt debris
	var spawned := 0
	var step := 2
	for x in range(-int(r), int(r) + 1, step):
		for y in range(-int(r), int(r) + 1, step):
			for z in range(-int(r), int(r) + 1, step):
				if Vector3(x, y, z).length() > r or spawned >= 36 or debris_count > 260:
					continue
				var v := Vector3i(local.round()) + Vector3i(x, y, z)
				if int(vtool.call("get_voxel", v)) != 0:
					var wp: Vector3 = voxels.to_global(Vector3(v) + Vector3(0.5, 0.5, 0.5))
					_debris(wp, at)
					spawned += 1
	vtool.set("mode", 1)   # VoxelTool.MODE_REMOVE
	vtool.call("do_sphere", local, r)


func _debris(p: Vector3, from: Vector3) -> void:
	var bm := BoxMesh.new()
	var s := randf_range(0.45, 0.95)
	bm.size = Vector3(s, s * randf_range(0.6, 1.0), s)
	var sh := BoxShape3D.new()
	sh.size = bm.size
	var rb := _block(p, bm, sh, 60.0 * s)
	rb.sleeping = false
	var d := (p - from).normalized()
	rb.linear_velocity = (d + Vector3.UP * 0.6) * randf_range(6.0, 13.0)
	rb.angular_velocity = Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * 8.0
	debris_count += 1


# ---------------------------------------------------------------- the film

func _at(time: float, f: Callable) -> void:
	events.append([time, f])


func _film_script() -> void:
	_at(0.6, func(): _fade(title, 1.0, 1.4))
	_at(1.6, func(): _fade(subtitle, 1.0, 1.2))
	_at(5.2, func(): _fade(title, 0.0, 1.0); _fade(subtitle, 0.0, 1.0))
	_at(8.5, func():
		# both swarms pour out round the sides of the temple, in front of the camera
		spawn_swarm(plaza + Vector3(-39, 0, -10), 30)
		spawn_swarm(plaza + Vector3(39, 0, -10), 26))
	_at(17.2, func(): cast(swarm_center(true)))
	_at(19.6, func(): cast(columns[1][1].global_position, 1.1))
	_at(22.0, func(): cast(columns[7][1].global_position, 1.1))
	_at(24.4, func(): cast(swarm_center(false)))
	_at(26.8, func(): cast(plaza + Vector3(-22, 8, 13.5), 1.6))
	_at(27.4, func(): Engine.time_scale = 0.35)
	_at(28.4, func(): Engine.time_scale = 1.0)
	_at(31.0, func(): cast(obelisk.global_position + Vector3(0, 4, 0), 1.9))
	# the blast alone pushes the obelisk into its plinth; tip it over, away from the guardian
	_at(31.3, func():
		obelisk.sleeping = false
		var away: Vector3 = (obelisk.global_position - hero.global_position) * Vector3(1, 0, 1)
		obelisk.apply_impulse(away.normalized() * obelisk.mass * 7.0, Vector3(0, 4.5, 0)))
	_at(32.2, func():
		for s in scarabs.duplicate():
			s.kill(hero.global_position))
	_at(34.5, func(): _play("Dance"))
	_at(36.0, func(): _fade(credits, 1.0, 1.5); _fade(title, 1.0, 1.5))
	_at(44.0, func(): get_tree().quit())
	events.sort_custom(func(a, b): return a[0] < b[0])


func _fade(c: CanvasItem, a: float, d: float) -> void:
	create_tween().tween_property(c, "modulate:a", a, d)


func _smooth(a: float, b: float, x: float) -> float:
	return smoothstep(a, b, x)


func _film_camera() -> void:
	var h := hero.global_position
	var pos: Vector3
	var look: Vector3
	if t < 7.5:
		# down the canyon from high in the south to the temple
		var k := _smooth(0.0, 7.5, t)
		var z := lerpf(-300.0, -70.0, k)
		pos = Vector3(_canyon_x(plaza.z + z) + lerpf(20, 8, k), lerpf(95.0, 16.0, k), plaza.z + z)
		pos.y += _ground(pos) * 0.4
		look = plaza + Vector3(0, 4.0 + 2.0 * k, 0)
	elif t < 14.5:
		# behind the guardian as he walks in
		var behind := h + Vector3(-2.6, 2.2, -6.5)
		pos = behind
		look = h + Vector3(0, 1.6, 8)
	elif t < 19.0:
		var k := _smooth(14.5, 19.0, t)
		pos = plaza + Vector3(lerpf(-24, -17, k), lerpf(11, 6.5, k), lerpf(-50, -44, k))
		look = h.lerp(plaza, 0.4) + Vector3(0, 2, 0)
	elif t < 26.5:
		pos = h + Vector3(-4.5, 3.0, -5.5)
		look = h + Vector3(0, 2.0, 12)
	elif t < 30.5:
		# low and wide for the pylon blast in slow motion
		pos = plaza + Vector3(-10, 3.2, -14)
		look = plaza + Vector3(-18, 9, 13)
	elif t < 34.0:
		pos = h + Vector3(6, 2.5, -9)
		look = obelisk.global_position.lerp(h, 0.3) + Vector3(0, 3, 0)
	else:
		var k := _smooth(34.0, 44.0, t)
		var ang := lerpf(-0.6, 0.9, k)
		pos = plaza + Vector3(sin(ang) * lerpf(30, 60, k), lerpf(6, 34, k), -cos(ang) * lerpf(30, 60, k))
		look = plaza + Vector3(0, 4, 0)
	var shake_off := Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * shake
	cam.global_position = cam.global_position.lerp(pos, 0.12) if Engine.get_process_frames() > 2 else pos
	cam.look_at(look + shake_off, Vector3.UP)


func _film_hero(delta: float) -> void:
	# walk in from the south, stop in the courtyard in front of the obelisk
	var stop := plaza + Vector3(0, 0, -29)
	if t > 6.0 and t < 14.5:
		var p := hero.global_position
		var d := stop - p
		d.y = 0
		if d.length() > 0.4:
			_play("Running")
			_face(stop)
			p += d.normalized() * minf(d.length(), 5.2 * delta)
			_place_hero(p)
		else:
			_play("Idle")


# ---------------------------------------------------------------- play mode

func _unhandled_input(e: InputEvent) -> void:
	if cinematic:
		return
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		cam_yaw -= e.relative.x * 0.004
		cam_pitch = clampf(cam_pitch - e.relative.y * 0.003, -1.1, 0.3)
	elif e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var from := cam.global_position
		var to := from - cam.global_basis.z * 200.0
		var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to))
		cast(hit.position if hit else to)
	elif e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _play_mode(delta: float) -> void:
	var input := Input.get_vector("move_left", "move_right", "move_back", "move_forward")
	var fwd := Vector3(-sin(cam_yaw), 0, -cos(cam_yaw))
	var right := Vector3(cos(cam_yaw), 0, -sin(cam_yaw))
	var mv := (fwd * input.y + right * input.x)
	if mv.length() > 0.1:
		var p := hero.global_position + mv.normalized() * 6.0 * delta
		_place_hero(p)
		hero_yaw = lerp_angle(hero_yaw, atan2(mv.x, mv.z), clampf(delta * 10, 0, 1))
		hero.rotation.y = hero_yaw
		_play("Running")
	elif hero_anim and hero_anim.current_animation in ["Running", "Walking", ""]:
		_play("Idle")
	var back := Vector3(sin(cam_yaw) * cos(cam_pitch), -sin(cam_pitch), cos(cam_yaw) * cos(cam_pitch))
	cam.global_position = hero.global_position + Vector3(0, 2.0, 0) + back * 8.0
	cam.look_at(hero.global_position + Vector3(0, 1.8, 0), Vector3.UP)
	if scarabs.size() < 12 and Engine.get_process_frames() % 300 == 0:
		spawn_swarm(plaza + Vector3(_canyon_x(plaza.z + 70) - plaza.x, 0, 70), 20)


# ---------------------------------------------------------------- loop

func _process(delta: float) -> void:
	t += delta
	shake = maxf(0.0, shake - delta * 1.5)
	if OS.has_environment("WADI_DBG") and Engine.get_process_frames() % 30 == 0 and scarabs.size():
		var s0: Node3D = scarabs[0]
		print("t=%.1f hero=%s n=%d s0=%s next=%s" % [t, hero.global_position - plaza, scarabs.size(), s0.global_position - plaza, s0.agent.get_next_path_position() - plaza])
	if cinematic:
		while events.size() and events[0][0] <= t:
			var ev: Array = events.pop_front()
			ev[1].call()
		_film_hero(delta)
		_film_camera()
	else:
		_play_mode(delta)
