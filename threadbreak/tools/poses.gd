extends SceneTree
# xvfb-run GODOT --path . -s tools/poses.gd -- OUT.png : every blow in six moments, one row each, drawn by the game's own Weaver. To look at the poses alone.
const Weaver := preload("res://view/hero.gd"); const Player := preload("res://sim/player.gd"); const World := preload("res://sim/world.gd"); const K := preload("res://sim/attacks.gd")
var n := 0; var l := []
# -- OUT.png [ids,…] [m high]
func _initialize() -> void:
	var a_ := OS.get_cmdline_user_args(); var ids := K.A.keys(); if a_.size() > 1 and a_[1] != "": ids = a_[1].split(",")
	var tall := float(a_[2]) if a_.size() > 2 else 24.0; var cam := Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.size = tall; root.add_child(cam); cam.position = Vector3(0, 0, 40); cam.make_current(); var wide := tall * root.size.x / root.size.y; var rows := int(tall / 3.4); var cols := ceili(ids.size() / float(rows)); var stepx := wide / (cols * 6.0 + 0.4)
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_COLOR; e.environment.background_color = Color(0.35, 0.38, 0.42); e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color.WHITE; e.environment.ambient_light_energy = 0.7; root.add_child(e); var s := DirectionalLight3D.new(); s.rotation = Vector3(-0.7, 0.5, 0); s.light_energy = 1.6; root.add_child(s)
	for i in ids.size():
		for j in 6:
			var w := World.new(); w.king = true; w.build(); var p := Player.new(); p.w = w; p.spawn(Vector2(0, 0)); var k: String = ids[i]; p.ground = k in FLOOR; var a := Weaver.new(); root.add_child(a); var at := Vector2(-wide / 2 + (floori(i / rows) * 6 + j + 0.7) * stepx, tall / 2 - 2.0 - (i % rows) * 3.4); l.append([a, p, k, j, at])
		var t := Label3D.new(); t.text = ids[i]; t.pixel_size = 0.012; t.position = Vector3(-wide / 2 + (floori(i / rows) * 6 + 0.6) * stepx, tall / 2 - 0.4 - (i % rows) * 3.4, 3); root.add_child(t)
const FLOOR := ["lash", "twin", "cross", "heavy", "wind", "hammer", "trip", "yoyo", "world", "draw", "slam", "hurl", "counter", "run", "jog", "idle", "crouch", "parry", "hold", "cheer", "brake", "perch"]
func _process(_dt: float) -> bool:
	n += 1; var last := 24
	for q in l:
		var p = q[1]; p.p = q[4]; p.prev = q[4]; var k: String = q[2]; var j: int = q[3]; p.v = Vector2(0, 0 if p.ground else 1); p.face = 1.0; q[0].front = 0.0
		if K.A.has(k):
			var d: Vector2 = {"rise": Vector2(0.4, 1).normalized(), "bounce": Vector2(0, -1), "air": Vector2(0.7, -0.7), "sling": Vector2(0.7, -0.7), "meteor": Vector2(0, -1)}.get(k, Vector2(1, 0)); var whole: float; p.id = k; p.hit_dir = d; p.serial = 5; whole = p._whole(); var to: float = [0.35, 0.8, 1.05, 1.5, 2.0, 2.5][j]; var up: float = p._up(); var live: float = K.A[k].f[1] * K.F; to = to * up if to < 1 else up + (to - 1) * live if to < 2 else up + live + (to - 2) * (whole - up - live); p.hit_t = to * n / last
		elif k == "wind": p.wind = j * 0.09
		elif k in ["run", "jog"]: p.v.x = 14.0 if k == "run" else 5.0; q[0].phase = j / 6.0 - 0.02
		elif k == "crouch": q[0].brace = 1.0 - j * 0.16
		elif k == "parry": p.parry_t = 0.1
		elif k == "cheer": q[0].cheer = true
		elif k == "perch": q[0].perch = true
		elif k == "jump": p.v = Vector2(6, [14, 8, 2, -3, -9, -20][j])
		elif k == "hurt": q[0].hurt = 0.3
		elif k == "dash": p.dash_t = 0.1; p.dash_v = Vector2.from_angle(j * 0.35 - 0.8) * 20
		elif k == "swing": var an := -1.2 + j * 0.48; var an_ = World.Anchor.new(); an_.p = Vector2(-sin(an), cos(an)) * 4.0; p.a = an_; p.v = Vector2(cos(an), sin(an)) * 14.0
		q[0].tick(1.0 / 60, 0.3 + n / 60.0, p, q[4])
	if n == last: root.get_texture().get_image().save_png(OS.get_cmdline_user_args()[0]); return true
	return false
