extends SceneTree
# The pieces of the painted world side by side, in their real paint: xvfb-run -a GODOT --path . -s tools/kit_sheet.gd -- OUT.png gate,statue,… [IN.glb]
const Plus := preload("res://view/plus.gd"); const Light := preload("res://view/light.gd")
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var names := a[1].split(","); var root3 := Node3D.new(); root.add_child(root3); var g: Texture2D = load("res://models/strokes.webp"); var m := Plus.paint(g); root.size = Vector2i(1600, 900)
	var d := GLTFDocument.new(); var st := GLTFState.new(); var src: Node
	if a.size() > 2: d.append_from_file(a[2], st); src = d.generate_scene(st)
	else: src = load("res://models/world.glb").instantiate()
	var x := 0.0; var y := 0.0; var row := 0.0
	for n in names:
		var q := MeshInstance3D.new(); q.mesh = src.find_child(n, true, false).mesh; q.material_override = m; var b := q.get_aabb(); var k := 6.0 / maxf(b.size.x, b.size.y); if x > 38: x = 0; y -= 8
		q.scale = Vector3.ONE * k; root3.add_child(q); q.position = Vector3(x, y, 0) - b.get_center() * k; q.rotation.y = -0.25; x += 7.0
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-34, 40, 0); l.shadow_enabled = true; l.directional_shadow_max_distance = 80; l.light_color = Color("FFE0A6"); root3.add_child(l); l.light_energy = 1.2
	var e := Light.DAY.train; for k in Light.LIN: var c := Color(e[k]).srgb_to_linear(); RenderingServer.global_shader_parameter_set("pl_" + k, Vector3(c.r, c.g, c.b))
	RenderingServer.global_shader_parameter_set("pl_toward", l.global_basis.z if l.is_inside_tree() else Basis.from_euler(l.rotation).z)
	var bg := WorldEnvironment.new(); bg.environment = Environment.new(); bg.environment.background_mode = Environment.BG_COLOR; bg.environment.background_color = Color("8FB4B8"); root3.add_child(bg)
	var c := Camera3D.new(); c.position = Vector3(19, y / 2.0, 46); c.fov = 32; root3.add_child(c)
	for i in 6: await process_frame
	root.get_texture().get_image().save_png(a[0]); quit()
