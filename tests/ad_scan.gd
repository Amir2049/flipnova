extends SceneTree
# Ad footage, step 1: play CPU v CPU matches at full speed with nothing drawn, and print the engine frame of every
# goal and every near miss (a fast ball crossing a goal line wide or over), so tests/ad_capture.gd can jump there.
#   SEED=n godot --headless -s tests/ad_scan.gd
var mv
var n := 0
var last_goals := Vector2i.ZERO
var prev_x := 0.0
const MAX_FRAMES := 100 * 60 * 14   # 14 minutes of football

func _initialize():
	var sd := int(OS.get_environment("SEED")) if OS.get_environment("SEED") != "" else 1
	seed(sd)
	var pr = get_root().get_node("Profile")
	if not pr.data.has("settings"):
		pr.data["settings"] = {}
	mv = load("res://scripts/view/engine_match_view.gd").new()
	get_root().add_child(mv)
	mv.start({"home": sd % 8, "away": (sd * 3 + 1) % 8 if (sd * 3 + 1) % 8 != sd % 8 else (sd + 1) % 8, "human_team": -1,
		"half_minutes": 8.0, "difficulty": 0.9, "seed": sd, "camera": "pro",
		"opts": {"weather": "clear", "time_of_day": "day", "quality": 1}})

func _process(_d) -> bool:
	for i in 200:
		mv.engine.frames(1)
		n += 1
		var s: Dictionary = mv.engine.state()
		var g: Vector2i = s["goals"]
		var b: Vector3 = s["ball"]
		var v: Vector3 = s["ball_vel"]
		if g != last_goals:
			print("GOAL frame %d team %d score %d-%d" % [n, 0 if g.x != last_goals.x else 1, g.x, g.y])
			last_goals = g
		elif absf(b.x) >= 52.5 and absf(prev_x) < 52.5 and absf(v.x) > 12.0 and int(s["mode"]) == 0:
			print("MISS frame %d side %d y %.1f z %.1f speed %.1f" % [n, signi(int(b.x)), b.y, b.z, v.length()])
		prev_x = b.x
		if n >= MAX_FRAMES:
			print("SCAN done frames %d" % n)
			return true
	return false
