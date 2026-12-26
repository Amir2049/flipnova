extends SceneTree
# xvfb-run GODOT --path . -s tools/poses.gd -- OUT.png : every blow in six moments, one row each, drawn by the game's own Weaver. To look at the poses alone.
const Weaver := preload("res://view/weaver.gd"); const Player := preload("res://sim/player.gd"); const World := preload("res://sim/world.gd"); const K := preload("res://sim/attacks.gd")
var n := 0; var l := []
func _initialize() -> void:
	var ids := K.A.keys(); ids.append("wind"); var cam := Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.size = 13.0; root.add_child(cam); cam.position = Vector3(0, 0, 20); cam.make_current()
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_COLOR; e.environment.background_color = Color(0.35, 0.38, 0.42); e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color.WHITE; e.environment.ambient_light_energy = 0.6; root.add_child(e); var s := DirectionalLight3D.new(); s.rotation = Vector3(-0.7, 0.5, 0); root.add_child(s)
	for i in ids.size():
		for j in 6:
			var w := World.new(); w.build(); var p := Player.new(); p.w = w; p.spawn(Vector2(0, 0)); var k: String = ids[i]; p.ground = k in ["lash", "twin", "cross", "heavy", "wind"]; var a := Weaver.new(); root.add_child(a); a.scale = Vector3.ONE; var at := Vector2(-11.0 + (i / 6) * 11.5 + j * 1.85, 5.2 - (i % 6) * 2.1); l.append([a, p, k, j, at])
func _process(_dt: float) -> bool:
	n += 1
	for q in l:
		var p = q[1]; var k: String = q[2]; p.v = Vector2(0, 0 if p.ground else 1); p.face = 1.0
		if k == "wind": p.wind = q[3] * 0.09
		else:
			var d: Vector2 = {"rise": Vector2(0.4, 1).normalized(), "bounce": Vector2(0, -1), "air": Vector2(0.7, -0.7), "sling": Vector2(0.7, -0.7)}.get(k, Vector2(1, 0)); p.id = k; p.hit_dir = d; p.hit_t = p._whole() * (q[3] + 0.3) / 6.0
		q[0].tick(1.0 / 60, 0.3, p, q[4])
	if n == 30: root.get_texture().get_image().save_png(OS.get_cmdline_user_args()[0]); return true
	return false
