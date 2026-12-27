extends SceneTree
# godot --headless --path . -s tests/train.gd   : THE KING'S HAND ON THE TRAIN: it shows where it will fall, waits, falls
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd")
var fails := 0; var n := 0; var seen := []; var w; var p
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func make(king := true) -> void: w = World.new(); w.king = king; w.build(); p = Player.new(); p.w = w; w.again(9); p.check = 9; seen = []
func run(s: float, x := 0.0, hold := true) -> void:
	var u := 0.0
	while u < s:
		if hold: p.v = Vector2.ZERO; p.safe = maxf(p.safe, 0.0)
		p.tick({"x": x, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}, T.DT); w.tick(T.DT); u += T.DT; seen += w.events; w.events = []
func hurts() -> int: return seen.filter(func(e): return e.type == "hurt" and e.why == "slam").size()
func _init() -> void:
	var at: float = 0.0
	make(false); w.j.t = 17.0; p.spawn(Vector2(-120, -60)); run(2.4); ok(hurts() == 0 and w.j.slam.is_empty(), "the old beast has no hands")
	make(); at = w.j.SLAMS[0]; w.j.t = at - 0.1; p.spawn(Vector2(-120, -60)); p.safe = 0; run(0.3); ok(not w.j.slam.is_empty() and w.j.slam.st == "tell", "the hand comes over the wagon he stands on"); run(1.5); ok(hurts() == 1, "who stays is struck"); ok(p.hearts == T.HEARTS - 1 and not p.dead, "it costs one heart, not the ride")
	make(); w.j.t = at - 0.1; p.spawn(Vector2(-123, -60)); p.safe = 0; run(0.1 + w.j.SLAM.need * w.j.SLAM.lock + 0.05); var x0: float = w.j.slam.x; run(0.62, 1.0, false); ok(absf(w.j.slam.get("x", x0) - x0) < 0.01, "the mark has locked"); run(0.5); ok(hurts() == 0, "who runs off the mark is safe")
	run(3.0); ok(w.j.slam.is_empty(), "then it is gone")
	for k in w.j.SLAMS: for q in w.j.ARMS: ok(absf(q[0] - (k + w.j.SLAM.need)) > 0.45, "no bar in the same moment as the hand (%.1f, %.1f)" % [k, q[0]])
	print("train: %d of %d passed" % [n - fails, n]); quit(1 if fails else 0)
