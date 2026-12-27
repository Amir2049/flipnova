extends SceneTree
# GODOT --headless --path . -s tests/words.gd : two words never stand on each other. The bigger one stays, the reason why he was hurt always does
var bad := 0; var all := 0
func ok(c: bool, t: String) -> void: all += 1; bad += int(not c); print(("ok   " if c else "FAIL ") + t)
func _init() -> void:
	var h = load("res://view/hud.gd").new(); var gold := Color("FFD35C")
	h.pop(Vector3(0, 3, 1), "HORNS LOOSE", gold, 30); h.pop(Vector3(0.4, 3.2, 1), "HORNS OFF", gold, 46); ok(h.pops.size() == 1 and h.pops[0].t == "HORNS OFF", "the bigger word takes the place")
	h.pop(Vector3(0, 4, 1), "CHAIN x3", gold, 45); ok(h.pops.size() == 1 and h.pops[0].t == "HORNS OFF", "a smaller one is not put on top of it")
	h.pops[0].k = 0.6; h.pop(Vector3(0, 4, 1), "CHAIN x3", gold, 45); ok(h.pops.size() == 1 and h.pops[0].t == "CHAIN x3", "when the first is nearly gone the next may come")
	h.pop(Vector3(0, 3, 1), "THE HORNS", h.PAIN, 20); ok(h.pops.size() == 1 and h.pops[0].t == "THE HORNS", "what hurt him is always said")
	h.pop(Vector3(20, 3, 1), "PARRY", gold, 44); ok(h.pops.size() == 2, "far apart both may stand")
	h.took(Vector2(0, 3), 1.0, 24.0, gold); ok(h.pops.size() == 3, "numbers are not words")
	var W := preload("res://view/weaver.gd"); var M := preload("res://main.gd"); var src := FileAccess.get_file_as_string("res://view/weaver.gd")
	for k in preload("res://sim/attacks.gd").A: ok(W.SWEEP.has(k) and M.CUT.has(k) and src.contains("\t\t\t\"%s\": " % k), "%s has a pose, a blade and a sound" % k)
	h.free(); print("words: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
