extends SceneTree
# godot --headless --path . -s tests/deep.gd : THE THIRD SIDE and THE GIANT (sim/deep.gd), rule by rule. Whole fights: tests/duel.gd
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var s; var h; var D
func ok(c: bool, t: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + t)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func fresh(k := 2, ease := 1, quiet := true) -> void:
	w = World.new(); w.build_duel(); w.ease = ease; s = w.sky; h = s.him; D = s.deep; p = Player.new(); p.w = w; p.most = [6, 4, 3][ease]; w.again(k); p.spawn(w.checks[k]); p.check = k; p.safe = 0.0; seen = []; w.me = p; s.quiet = quiet; D.rings.clear(); D.plan.clear()
func step(i: Dictionary) -> Array: p.tick(i, T.DT); w.tick(T.DT); var ev = w.events; w.events = []; seen.append_array(ev); return ev
func run(t: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < t:
		var ev := step(press(o)); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hit(o := {}) -> Dictionary: var q := {"hit": true, "hit_p": true}; q.merge(o, true); return q
func him(st: String, far := 30.0, at := Vector2(2, 1)) -> void: h.p = D.O + at; h.st = st; h.t = 0.0; h.left = 9.0; D.hz = far

func _initialize() -> void:
	# --- flying
	fresh(); ok(D.on and D.k == "fly", "place 2 lies in the depth"); var o: Vector2 = D.O
	run(0.5, {"x": 1.0}); ok(p.p.x > o.x + 4.0, "the stick moves him across: %.1f m in half a second" % (p.p.x - o.x)); run(3.0, {"x": 1.0, "y": 1.0}); ok(p.p.x <= o.x + 9.6 and p.p.y <= o.y + 5.9, "and never out of the tube"); run(2.0, {"x": -1.0, "y": -1.0}); ok(p.p.x >= o.x - 9.6 and p.p.y >= o.y - 5.9, "on the other side neither")
	fresh(); run(0.5, {"jump": true}); ok(p.p.y > o.y + 3.0, "JUMP held: up")
	var r0: float = D.run; run(1.0); ok(D.run - r0 > 50.0, "the way goes by: %.0f m a second" % (D.run - r0))
	# --- what comes out of the depth
	fresh(); var c = s.cut(p.p, Vector2(0, 1), 0.6); ok(D.depth(c) > 20.0, "a cut comes from far ahead"); run(0.5); ok(p.hearts == 4 and D.depth(c) < 9.0, "it warns first and comes nearer"); run(0.3); ok(p.hearts == 3, "whoever stays on it is cut")
	fresh(); s.cut(p.p, Vector2(0, 1), 0.5); run(0.8, {"x": 1.0}); ok(p.hearts == 4, "whoever goes is not")
	fresh(); s.cut(p.p, Vector2(0, 1), 0.5); run(0.40); run(0.3, {"dash_p": true}); ok(p.hearts == 4 and got("threaded") == 1, "DASH through it")
	fresh(); D.bar(o + Vector2(2.0, 0), Vector2(0, 1), 0.4); run(0.6); ok(p.hearts == 3, "a fallen tower is wide: two metres beside its middle is not enough")
	fresh(); D.bar(o + Vector2(3.6, 0), Vector2(0, 1), 0.4); run(0.6); ok(p.hearts == 4, "three and a half are")
	fresh(); D.bar(o, Vector2(0, 1), 0.4); run(0.32); run(0.3, {"dash_p": true}); ok(p.hearts == 4 and got("glass") == 1, "DASH: in at one window, out at the other")
	# --- striking into the depth
	fresh(); him("open"); ok(run(0.7, hit(), "blow") and s.chain == 1 and h.hp < h.HP, "he is open 30 m ahead: HIT and you are there"); ok(D.hz < 12.0, "and he is near now: %.0f m" % D.hz); run(0.2); seen = []; run(0.5, hit(), "blow"); ok(seen.any(func(e): return e.type == "blow" and e.gold), "HIT again as you come off: gold")
	fresh(); him("open"); for i in 14: run(0.2, hit())
	ok(got("blow") == s.M.string and got("whiff") >= 1, "three blows, then he is gone: HIT into the empty costs half a second"); run(1.6); ok(D.hz > 18.0, "far ahead again: %.0f m" % D.hz)
	# --- he comes himself
	fresh(); him("drift"); s.begin("rush"); run(1.4); ok(p.hearts == 3 and got("clash") == 0, "he comes out of the depth: not met, a heart")
	fresh(); him("drift"); s.begin("rush"); while s.ring() > 0.06: step(press())
	run(0.1, hit()); ok(got("clash") == 1 and p.hearts == 4, "HIT as the ring closes: CLASH"); var out := 0
	for i in 9:
		if got("clash_won") or got("clash_lost"): break
		while s.clash_t >= 0.0 and s.ring() > 0.04: step(press()); out += int(absf(p.p.x - o.x) > 12.0 or absf(p.p.y - o.y) > 8.0)
		step(press(hit())); run(0.05)
	run(0.1); ok(got("clash_won") == 1 and out == 0, "each beat met, and always in the picture"); run(0.4); ok(D.hz > 6.0, "he flies off into the depth")
	fresh(); him("drift"); s.begin("rush"); while s.ring() > 0.08: step(press())
	run(0.3, {"x": 1.0, "dash_p": true}); ok(p.hearts == 4 and h.st == "open", "or DASH past him")
	# --- rings of thread, the ball
	fresh(); D.ring(o, 0.4); run(0.6); ok(got("hoop") == 1 and s.knot > 5.0, "through a ring: faster, and the knot fills")
	fresh(); D.ring(o + Vector2(7, 3), 0.9); run(1.1); ok(got("hoop") == 0, "beside it: nothing, and nothing lost"); fresh(); D.ring(o + Vector2(7, 3), 0.9); run(1.1, {"thread": true, "thread_p": true}); ok(got("hoop") == 1, "THREAD held pulls him into it")
	fresh(); him("drift"); s.knot = 100.0; run(1.4, {"thread": true, "thread_p": true}); run(0.8); ok(got("knot_hit") == 1 and h.hp < h.HP - 80.0, "the ball is thrown into the depth")
	for k in s.PLACES[2].does:
		if k == "rush": continue
		fresh(2, 1, false); him("drift"); s.begin(k); var u := 0.0; while h.st == "tell" and u < 6.0: step(press()); u += T.DT
		ok(got("cut_tell") >= 1 and h.st != "tell", "%s: %d told, he comes out of it (%.1f s)" % [k, got("cut_tell"), u])
	# --- the way out, and beginning again
	fresh(); him("open"); h.hp = 1.0; run(0.8, hit(), "blow"); run(0.4); ok(h.st == "broken", "his strength is gone: he hangs there"); run(0.6, hit(), "rain_go"); run(3.5, {}, "turn"); run(0.1); ok(s.act.get("k", "") == "paper", "his strength is gone: behind the picture is paper"); run(8.0); ok(s.at == 3 and s.act.is_empty() and D.k == "run", "and there he stands, a giant")
	fresh(2, 1, false); p.hearts = 1; s.cut(p.p, Vector2(0, 1), 0.2); run(0.5); ok(p.dead, "one can die here"); w.again(2); p.spawn(w.checks[2]); run(0.5); ok(not p.dead and D.on and absf(p.p.x - o.x) < 9.6 and s.lines.is_empty(), "and begin here again")
	fresh(1, 1, false); s._turn(p); var c_ := 0.0; while not s.act.get("moved", true) and c_ < 5.0: step(press()); c_ += T.DT
	ok(D.on and p.p.distance_to(D.O) < 12.0 and p.p.distance_to(D.O) > 1.0 and h.p.distance_to(D.O) < 60.0, "in the moment the picture turns he is there at once, not on the way from the city: %.0f m" % p.p.distance_to(D.O))
	# --- the giant: along the blade
	fresh(3); o = D.O; ok(D.k == "run" and D.on, "place 3: the blade"); run(1.0); ok(D.run > 18.0 and p.ground, "he runs by himself: %.0f m in a second, on the blade" % D.run); run(1.0, {"x": 1.0}); ok(p.p.x <= o.x + 5.3 and p.p.x > o.x + 3.0, "aside, but not off it")
	fresh(3); run(0.1, {"jump": true, "jump_p": true}); var top := 0.0; for i in 100: step(press({"jump": true})); top = maxf(top, p.p.y - o.y)
	ok(top > 2.6 and p.ground, "JUMP: %.1f m, and down again" % top)
	fresh(3); s.cut(o + Vector2(0, 0.7), Vector2(1, 0), 0.6); run(0.8); ok(p.hearts == 3, "a low line: whoever runs into it is cut"); fresh(3); s.cut(o + Vector2(0, 0.7), Vector2(1, 0), 0.6); run(0.42); run(0.5, {"jump": true, "jump_p": true}); ok(p.hearts == 4, "whoever jumps is not")
	fresh(3); D.bar(o, Vector2(0, 1), 0.6); run(0.8); ok(p.hearts == 3, "a post in the middle"); fresh(3); D.bar(o, Vector2(0, 1), 0.6); run(0.8, {"x": 1.0}); ok(p.hearts == 4, "go round it"); fresh(3); D.bar(o, Vector2(0, 1), 0.6); run(0.5); run(0.3, {"dash_p": true}); ok(p.hearts == 4, "or DASH")
	# --- his eye
	fresh(3); D.run = D.LONG[0] - 3.0; run(0.4); ok(D.st == "leap" and s.ring() < 2.0, "at the end of it he leaps, a ring closes on the eye"); while s.ring() > 0.1: step(press())
	ok(run(0.6, hit(), "eye") and h.hp == 2.0, "HIT: one of three"); step(press()); ok(D.hz < 14.0, "his face does not jump away in the moment of the blow: %.0f m" % D.hz); run(3.5); ok(D.n == 1 and D.st == "run" and D.run < 60.0 and p.hearts == 4, "thrown off, he lands on the other blade")
	fresh(3); D.run = D.LONG[0] - 3.0; run(2.6); ok(p.hearts == 3 and D.st == "run" and D.run < D.LONG[0] - 20.0 and D.run > 40.0, "not met: flicked back, not to the beginning")
	fresh(3); D.run = D.LONG[0] - 3.0; run(0.4); for i in 6: run(0.05, hit())
	ok(got("eye") == 0, "hammering before the ring is there does nothing")
	for i in 3:
		var b := 0.0; while D.st != "run" and b < 6.0: step(press()); b += T.DT
		if D.st == "run": D.run = D.LONG[D.n] - 1.0
		while (D.st != "leap" or s.ring() > 0.1) and b < 12.0: step(press()); b += T.DT
		run(0.4, hit()); p.hearts = 4
	run(0.2); ok(got("eye") == 3 and s.act.get("k", "") == "last", "the third goes through him: %d" % got("eye")); run(8.0); ok(s.at == 4 and s.sew and not D.on, "and the picture hangs in two halves")
	fresh(3, 1, false); D.n = 0; run(2.0); w.again(3); p.spawn(w.checks[3]); run(0.05); ok(D.run < 4.0 and D.n == 0 and h.hp == 3.0, "again: from the beginning of the blade")
	print("%d checks, %d failed" % [n, fails]); quit(fails)
