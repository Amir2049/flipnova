extends SceneTree
# godot --headless --path . -s tests/strong.gd   : 13.0, the grab as the middle of the fight, and the two strong ones before the king
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const King := preload("res://sim/king.gd"); const Pilot := preload("res://sim/pilot.gd")
var why := {}; var fails := 0; var n := 0; var seen := []; var w; var p; var b
func ok(c: bool, s: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + s)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func way(at := Vector2(-270, -44), ease := 1) -> void:
	w = World.new(); w.king = true; w.ease = ease; w.build(); p = Player.new(); p.w = w; b = King.new(); b.setup(w, p, 5); w.again(0); p.spawn(at); p.safe = 0.0; w.me = p; seen = []; w.puppets.groups.clear(); w.puppets.list.clear()
func run(s: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < s:
		p.tick(press(o), T.DT); b.tick(T.DT); w.tick(T.DT); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		var ev = w.events; w.events = []; for e in ev: seen.append(e)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hurts(why: String) -> int: return seen.filter(func(e): return e.type == "hurt" and e.why == why).size()
func some(kind: String, dx: float) -> Object: var q = w.puppets.put(kind, p.p.x + dx, p.p.y - T.HY, p.p.x - 30, p.p.x + 30); q.t = -99.0; return q
## the strong one of this place stands there and thinks, nothing else is there
func him(i: int, dx := 5.0) -> Object:
	var x: float = [-266.0, 455.0][i]; way(Vector2(x, [-44.0, 4.0][i])); var s = w.strong; s.wake(i); s.q.p.x = p.p.x + dx; s.q.st = "wait"; s.q.t = -99.0; s.q.p.y = s.q.y + s.q.half.y; w.events.clear(); return s
func _init() -> void:
	var a := OS.get_cmdline_user_args(); if a.is_empty() or a[0] == "rules": _rules()
	if a.is_empty() or a[0] != "rules": _duels([0, 1] if a.is_empty() else [int(a[0])])
	print("strong: %d of %d passed" % [n - fails, n]); quit(int(fails > 0))
## -- rules | 0 (BIG JAW against pilots) | 1 (LADY POINT)
func _rules() -> void:
	# --- the whirl takes the others along
	way(); some("sword", 2.0); var a2 = some("sword", -2.4); some("sword", 3.2); run(1.3, {"thread": true, "thread_p": true}); ok(got("snare") == 1 and p.wv.crew.size() >= 1, "who is struck by the one that whirls hangs on too (%d)" % p.wv.crew.size()); ok(got("hook") >= 1, "and that is told")
	var many: int = p.wv.crew.size() + 1; run(0.05); run(0.6); ok(got("hurl") == 1 and seen.filter(func(e): return e.type == "loosed").size() == many - 1, "let go: all of them fly"); ok(p.wv.crew.is_empty() and p.wv.q == null and w.puppets.list.all(func(z): return z.st != "snared"), "nobody stays on the thread")
	way(); for x in [2.0, -2.0, 2.6, -2.6, 3.0, -3.0, 1.6]: some("sword", x)
	w.props.bare(); run(2.2, {"thread": true, "thread_p": true}); ok(p.wv.crew.size() == p.wv.W.gather, "at most %d hang on" % p.wv.W.gather); p.hurt(p.p + Vector2(1, 0), "puppet"); run(0.1); ok(w.puppets.list.all(func(z): return z.st != "snared"), "hurt: he loses them all")
	way(); some("sword", 2.0); run(2.0, {"thread": true, "thread_p": true}); ok(p.wv.q != null, "he can whirl for two seconds"); run(0.7, {"thread": true}); ok(p.wv.q == null, "not for ever")
	# --- heads together, down with him
	way(); some("sword", 2.0); var q2 = some("sword", 4.6); run(0.25, {"thread": true, "thread_p": true}); q2.st = "wait"; q2.p.x = p.p.x + 3.2; run(0.02, {"thread": true, "x": 1.0, "hit": true, "hit_p": true}); ok(p.id == "clash", "HIT with another one in front: their heads (%s)" % p.id); var h0: float = q2.hp; run(0.4); ok(q2.hp < h0 - 10 and got("clash") == 1, "both feel it (%.0f)" % (h0 - q2.hp))
	way(); some("sword", 2.0); run(0.25, {"thread": true, "thread_p": true}); run(0.02, {"thread": true, "hit": true, "hit_p": true}); ok(p.id == "slam", "alone: over the shoulder")
	way(); var z = some("sword", 2.0); z.hp = 200.0; run(0.4, {"thread": true, "thread_p": true}); run(0.30, {"thread": true, "jump": true, "jump_p": true}); ok(got("tossed") == 1 and not p.ground, "up with him"); run(0.05, {"hit": true, "hit_p": true}); ok(p.id == "driver", "HIT up there: down with him (%s)" % p.id); run(1.2, {}, "drive_in"); ok(got("drive_in") == 1 and z.hp < 200.0 - 25, "into the floor (%.0f)" % (200.0 - z.hp))
	# --- who they are, when they come, when they are over
	way(Vector2(-292, -44)); run(0.5); ok(w.strong.q == null, "he does not come at once"); p.p.x = -268.0; run(0.1); ok(w.strong.q != null and w.strong.q.kind == "jaw", "BIG JAW keeps the ledge"); ok(w.solid_at(Vector2(w.strong.at.x0 - 0.3, -40)) and w.solid_at(Vector2(w.strong.at.x1 + 0.3, -40)), "the curtains fall on both sides")
	w.again(7); ok(w.strong.q == null and not w.solid_at(Vector2(w.strong.PLACE[0].x0 - 0.3, -40)), "who starts again starts before it")
	way(Vector2(440 - 0, 4)); p.p.x = 452.0; run(0.1); ok(w.strong.q != null and w.strong.q.kind == "point", "LADY POINT stands before the hall")
	way(Vector2(-212, -60)); w.again(8); run(0.1); ok(w.strong.done[0], "who starts behind him has beaten him")
	# --- light blows wear nothing down while he stands there; the others do
	var s = him(0, 2.4); s.q.face = -1.0; run(0.3, {"hit_p": true}); var light: float = s.q.bal; s = him(0, 2.4); s.struck(s.q, {"id": "flail", "dmg": 12.0, "stg": 10.0, "heavy": true, "stop": 0.0, "react": "launch"}, Vector2(1, 0), s.q.p, "body"); ok(light < 5.0 and s.q.bal > 15.0, "from the front a light blow hardly counts (%.0f), a puppet does (%.0f)" % [light, s.q.bal]); ok(s.q.knots == 3, "and no blow takes a knot")
	s = him(0, 2.4); run(0.4, {"thread": true, "thread_p": true}); ok(p.wv.q == null, "he cannot be taken while he stands")
	run(0.9); s.q.p.x = p.p.x + 2.4; s.shove(200.0); run(0.1); ok(s.q.st == "open" and got("strong_open") == 1, "balance gone: he kneels"); run(0.8, {"thread": true, "thread_p": true, "x": 1.0}); ok(p.wv.q == s.q, "now THREAD takes him, big as he is"); run(1.8, {"x": 1.0}); ok(s.q.knots == 2 and got("knot_off") == 1, "thrown: a knot is gone"); ok(s.q.bal < 1.0, "and he begins anew")
	s = him(0, 2.4); s.shove(200.0); run(0.1); run(0.4, {"thread": true, "thread_p": true}); run(0.6, {"thread": true, "hit": true, "hit_p": true}); ok(s.q.knots == 2, "over the shoulder counts as well")
	s = him(0, 2.4); s.shove(200.0); for i in 14: run(0.25, {"hit_p": true, "x": 1.0})
	ok(s.q.knots == 2, "or blows while he kneels")
	s = him(0); for i in 3: s.shove(200.0); run(0.05); s.knot("thrown"); run(0.2); if s.q: s.q.st = "wait"
	run(1.5); ok(s.done[0] and s.q == null and got("strong_down") == 1, "three knots: he is gone"); ok(not w.solid_at(Vector2(s.PLACE[0].x1 + 0.3, -40)), "the curtains go up"); ok(p.hearts == p.most, "his hearts are back")
	# --- every blow of theirs has a warning and an answer
	for q in [[0, "smash", 4.0], [0, "swat", 3.0], [0, "ram", 9.0], [0, "snap", 0.4], [1, "twirl", 6.0], [1, "leap", 6.0], [1, "pins", 9.0]]:
		s = him(q[0], q[2]); s.q.face = -1.0; s.begin(q[1]); var need: float = s.tell_of(q[1]); ok(need >= 0.45 and got("strong_tell") + w.events.filter(func(e): return e.type == "strong_tell").size() == 1, "%s warns for %.2f s" % [q[1], need]); if q[1] == "snap": p.p.y += 3.0; p.v.y = 11.0; p.p.x = s.q.p.x; p.ground = false
		run(need + 1.6); ok(hurts(s.WHY[q[1]]) >= 1, "%s hurts who stands there" % q[1])
	s = him(0, 4.0); s.q.face = -1.0; s.begin("smash"); run(s.tell_of("smash") - 0.45); p.v.x = -9; run(0.30, {"x": -1.0}); run(1.2, {"x": -1.0, "jump": true, "jump_p": true}); ok(hurts("jaw") == 0, "the hammer: away and over the wave")
	s = him(0, 3.0); s.q.face = -1.0; s.begin("swat"); run(s.tell_of("swat") - 0.03, {}); run(0.5, {"hit_p": true}); ok(got("guard") == 1 and s.q.bal > 20, "the sweep can be met, and that costs him (%.0f)" % s.q.bal)
	s = him(0, 9.0); s.q.face = -1.0; s.begin("ram"); while s.q.st == "tell": run(T.DT)
	while s.q.p.x - p.p.x > 2.3: run(T.DT)
	run(0.5, {"dash_p": true, "x": 1.0}); ok(hurts("jaw") == 0, "the run: a dash goes through"); run(2.0); ok(s.q.st in ["dazed", "open"] or got("strong_wall") == 1, "and he runs into the curtain"); ok(s.q.bal > 25, "that costs him (%.0f)" % s.q.bal)
	s = him(0, 2.4); s.q.face = -1.0; s.begin("snap"); run(1.2); ok(hurts("swat") == 0, "he snaps upward: who stands on the floor is safe")
	s = him(1, 6.0); s.q.face = -1.0; s.more = 0; s.begin("twirl"); s.more = 0; run(s.tell_of("twirl") + 0.16); run(0.45, {"jump": true, "jump_p": true}); run(0.5); ok(hurts("twirl") == 0, "the twirl: a jump goes over her"); ok(s.q.st == "dazed" and got("strong_dizzy") == 1, "and who jumped over her finds her dizzy (%s)" % s.q.st)
	s = him(1, 6.0); s.q.face = -1.0; s.begin("twirl"); run(s.tell_of("twirl")); while absf(s.q.p.x - p.p.x) > 2.6: run(T.DT)
	run(0.4, {"hit_p": true}); ok(got("guard") == 1 and s.q.bal > 20, "her turn can be met (%.0f)" % s.q.bal)
	s = him(1, 6.0); s.q.face = -1.0; s.begin("leap"); run(s.tell_of("leap") * 0.8); run(1.4, {"x": -1.0}); ok(hurts("point") == 0, "her leap: away from the red place")
	s = him(1, 9.0); s.q.face = -1.0; s.begin("pins"); run(s.tell_of("pins")); run(1.2, {"jump": true, "jump_p": true}); ok(hurts("pin") <= 1, "her needles")
	s = him(1, 1.8); s.q.t = 0.0; for i in 4: run(0.24, {"hit_p": true})
	ok(got("strong_flip") >= 1 and absf(s.q.p.x - p.p.x) > 3.5, "three blows in a row and she is gone (%.1f m)" % absf(s.q.p.x - p.p.x))
	# --- never more than the two tokens; none of his begins with nobody seen
	w = null; var most := 0; way(); w.strong.wake(0); for i in 2400: p.hearts = 4; run(T.DT); most = maxi(most, w.director.used())
	ok(most <= 2, "at most two tokens at once (%d)" % most); ok(got("strong_tell") >= 4, "he keeps coming (%d)" % got("strong_tell"))
## somebody who presses in time wins, somebody who only presses does not
func _duels(who: Array) -> void:
	for i in who:
		for ease in [0, 1, 2]:
			var win := 0; var ts := 0.0; why.clear(); for r in 3: var o := _duel(i, ease, r, false); win += int(o[0]); ts += o[1]
			ok(win == 3 if ease < 2 else win >= 2, "%s, %s: the pilot wins %d of 3, %.0f s, hurt %s" % [["BIG JAW", "LADY POINT"][i], ["CALM", "FAIR", "FIERCE"][ease], win, ts / 3, str(why)])
		var blind := 0; for r in 6: blind += int(_duel(i, 1, r, true)[0])
		ok(blind <= 1, "%s: who only hammers wins %d of 6" % [["BIG JAW", "LADY POINT"][i], blind])
func _duel(i: int, ease: int, r: int, blind: bool) -> Array:
	way(Vector2([-266.0, 455.0][i], [-44.0, 4.0][i]), ease); p.most = [5, 4, 3][ease]; p.hearts = p.most; w.strong.wake(i); w.strong.rng.seed = r + 1; var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.react = 0.2; var t := 0.0; var g := RandomNumberGenerator.new(); g.seed = r + 11; var last := {}
	while t < 150.0 and not p.dead and not w.strong.done[i]:
		var q: Dictionary
		if blind: var k := g.randf(); var d := 0.0 if w.strong.q == null else signf(w.strong.q.p.x - p.p.x); q = press({"x": d if r % 2 else 0.0, "hit": fmod(t, 0.2) < 0.1, "hit_p": fmod(t, 0.2) < T.DT, "dash_p": r > 3 and k < 0.004, "jump_p": r > 1 and k > 0.996})
		else: q = pi.input(T.DT)
		p.tick(q, T.DT); b.tick(T.DT); w.tick(T.DT)
		for e in w.events: if e.type == "hurt" and not blind: why[e.why] = why.get(e.why, 0) + 1
		if OS.has_environment("TRACE") and (not blind or OS.has_environment("BLIND")): for e in w.events: if e.type.begins_with("strong_") or e.type in ["snare", "hook", "hurl", "slam", "clash", "knot_off", "hurt", "guard", "swing", "slip", "die"]: print("   %.2f %s %s  hero %.1f he %s bal %.0f" % [t, e.type, str(e.get("k", e.get("why", e.get("id", "")))), p.p.x, "%.1f %s" % [w.strong.q.p.x, w.strong.q.st] if w.strong.q else "-", w.strong.q.bal if w.strong.q else 0.0])
		w.events.clear(); t += T.DT
	return [w.strong.done[i], t, 3 if w.strong.q == null else w.strong.q.knots]
