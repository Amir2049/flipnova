extends SceneTree
# Ad footage, step 2: the same CPU v CPU match as tests/ad_scan.gd (same seed), jumped to PRE seconds before an
# engine frame TARGET, the touch controls and HUD hidden, then left to play POST seconds (goal, celebration, replay).
# Run with Godot's movie maker for a frame-perfect recording however slow the machine:
#   SEED=2 TARGET=1575 PRE=6 POST=20 godot --path . --resolution 1080x1920 --fixed-fps 30 \
#     --write-movie out.avi -s tests/ad_capture.gd        (SHOT=1: a single still at TARGET, for framing)
# KEEP=width: the lens keeps its horizontal angle (a portrait frame shows more depth, not a sliver); CAM=pro|close|...
var mv
var f := 0
var total := 0
var shot := false
var track: FileAccess   # TRACK=path: the ball's place on screen each frame (the vertical cut follows it)

func _initialize():
	var sd := int(OS.get_environment("SEED"))
	seed(sd)
	var pr = get_root().get_node("Profile")
	if not pr.data.has("settings"):
		pr.data["settings"] = {}
	mv = load("res://scripts/view/engine_match_view.gd").new()
	get_root().add_child(mv)
	mv.start({"home": sd % 8, "away": (sd * 3 + 1) % 8 if (sd * 3 + 1) % 8 != sd % 8 else (sd + 1) % 8, "human_team": -1,
		"half_minutes": 8.0, "difficulty": 0.9, "seed": sd, "camera": OS.get_environment("CAM") if OS.get_environment("CAM") != "" else "pro",
		"opts": {"weather": "clear", "time_of_day": OS.get_environment("TOD") if OS.get_environment("TOD") != "" else "day", "quality": 2}})
	shot = OS.get_environment("SHOT") == "1"
	var pre := float(OS.get_environment("PRE")) if OS.get_environment("PRE") != "" else 6.0
	var post := float(OS.get_environment("POST")) if OS.get_environment("POST") != "" else 20.0
	var target := int(OS.get_environment("TARGET"))
	var jump := maxi(0, target - int(pre * 100.0)) if not shot else target
	if jump > 0:
		mv.engine.frames(jump)   # the same football as the scan: nothing has been drawn or pressed yet
	mv._pull()
	mv.start_hold = false
	total = int((0.2 if shot else pre + post) * 30.0)
	if OS.get_environment("TRACK") != "":
		track = FileAccess.open(OS.get_environment("TRACK"), FileAccess.WRITE)

func _process(_d) -> bool:
	f += 1
	if f == 2:
		# a clean picture for the ad: no buttons, no score bar, no radar, no name tags
		for n in mv.find_children("*", "CanvasLayer", true, false):
			n.visible = false
		for n in mv.find_children("*", "Control", true, false):
			n.visible = false
		if OS.get_environment("KEEP") == "width":
			mv.cam.keep_aspect = Camera3D.KEEP_WIDTH
	if track and mv.ball_view:
		var bp: Vector3 = mv.ball_view.global_position
		var sp: Vector2 = mv.cam.unproject_position(bp) if not mv.cam.is_position_behind(bp) else Vector2(-1, -1)
		track.store_line("%d %.1f %.1f %d" % [f, sp.x, sp.y, int(mv.replay_t >= 0.0)])
	if shot and f == 5:
		get_root().get_texture().get_image().save_png(OS.get_environment("OUT"))
		return true
	return f > total
