extends "res://tests/duel.gd"
# godot --headless --path . -s tests/jaws.gd   : his shears (sim/jaws.gd) by themselves: when they close, what they cut, whom they follow
func _initialize() -> void:
	var J = load("res://sim/jaws.gd"); if J == null: print("FAIL sim/jaws.gd is not there"); quit(1); return
	fresh(5, 1, false); var y = s.way; var j = y.jaws; j.clear()
	# a steady one
	var q = j.put({"p": Vector2(-340, 11), "len": 11.0, "a": 11.0, "k": "beat", "every": 2.4}); var shuts := []; var tells := []; 
	at_(-352, 0); seen = []; run(10.0); shuts = seen.filter(func(e): return e.type == "jaw_shut").map(func(e): return e.t); tells = seen.filter(func(e): return e.type == "jaw_tell").map(func(e): return e.t)
	ok(shuts.size() >= 3 and absf((shuts[2] - shuts[1]) - (shuts[1] - shuts[0])) < 0.02, "a steady beat (%d times in 10 s)" % shuts.size()); ok(shuts[0] - tells[0] >= 0.45, "it trembles %.2f s before it closes" % (shuts[0] - tells[0])); ok(p.hearts == p.most, "who stands beside it is left alone")
	at_(-340, 0); p.safe = 0.0; var h0: int = p.hearts; run(3.0); ok(p.hearts < h0, "who stands between the blades is cut")
	ok(q.inside(Vector2(-340, 1)) and not q.inside(Vector2(-336.5, 1)) and not q.inside(Vector2(-341.5, 10)), "wide at the tips, narrow at the pin")
	# one that follows
	j.clear(); q = j.put({"p": Vector2(-350, 11), "len": 11.0, "a": 11.0, "k": "hunt", "rail": Vector2(-350, -332)}); var c = j.cord(Vector2(-335, 0), Vector2(-335, 14), "test"); at_(-335, 0); p.safe = 9.0; run(1.75); ok(absf(q.p.x + 335.0) < 1.0, "it comes to him (x %.1f)" % q.p.x); run(3.0); ok(not c.on and got("cord") == 1, "and cuts the rope he stood by")
	j.clear(); q = j.put({"p": Vector2(-350, 11), "len": 11.0, "a": 11.0, "k": "hunt", "rail": Vector2(-350, -332)}); c = j.cord(Vector2(-333, 0), Vector2(-333, 14), "test"); at_(-346, 0); p.safe = 9.0; run(4.0); ok(c.on and got("jaw_shut") >= 1, "far from the rope it cuts nothing but air")
	at_(-345, 0); p.safe = 0.0; run(0.2); var hb: int = p.hearts
	for i in 1500:
		var i_ := press({"x": 1.0 if q.st == "tell" and q.t > 0.25 else 0.0})
		step(i_)
	ok(p.hearts == hb, "a quarter of a second late one still walks out of it (%d hearts lost)" % (hb - p.hearts))
	# his men, and the thread
	j.clear(); w.puppets.clear(); q = j.put({"p": Vector2(-340, 11), "len": 11.0, "a": 11.0, "k": "beat", "every": 2.0}); at_(-353, 0); var z = w.puppets.put("sword", -340.0, 0.0, -341.0, -339.0); run(2.6); ok(not z.up(), "they cut his men as well"); w.puppets.clear()
	print("%d checks, %d failed" % [n, fails]); quit(fails)
func at_(x: float, fl: float) -> void: p.p = Vector2(x, fl + T.HY + 0.01); p.prev = p.p; p.v = Vector2.ZERO; p.ground = true
