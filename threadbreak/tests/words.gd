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
	var V := preload("res://view/moves.gd"); var H := preload("res://view/hero.gd"); var M := preload("res://main.gd"); var A_ = preload("res://sim/attacks.gd")
	for k in preload("res://sim/attacks.gd").A: ok(V.BLOWS.has(k) and M.CUT.has(k) and A_.NAME.has(k) and (H.DART.has(k) or k in H.FEET or k in H.REEL or k in ["draw", "slam", "hurl", "clash", "driver"]), "%s has its own acting, something it strikes with, a sound and a name" % k)
	for k in V.BLOWS: var c: Array = V.clip(k); ok(c[0][0] <= 1.0 and c[-1][0] == 3.0, "%s winds up, lands and comes back" % k)
	ok(h.word_at(Vector2(0.9, 0.36), 0.36) == 0.36, "the big word stands where it always stands"); ok(absf(h.word_at(Vector2(0.45, 0.33), 0.36) - 0.33) > 0.14, "he flies through it: it makes room"); ok(h.word_at(Vector2(0.45, 0.60), 0.36) == 0.36, "he is under it: it stays")
	ok(h.word_at(Vector2(0.45, 0.47), h.word_at(Vector2(0.45, 0.40), 0.36)) == h.word_at(Vector2(0.45, 0.40), 0.36), "and it does not jump back and forth")
	h.free(); print("words: %d of %d passed" % [all - bad, all]); quit(1 if bad else 0)
