extends SceneTree
# godot --headless --path . -s tests/duel.gd   : SEVER (sim/duel.gd), rule by rule, and somebody fights all of it
#   -- fight RUNS LATE SLOPPY EASE [trace]     : only whole fights            -- blind EASE : keys pressed without looking
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd")
var fails := 0; var n := 0; var seen := []; var w; var p; var s; var h
func ok(c: bool, t: String) -> void: n += 1; fails += int(not c); print(("ok   " if c else "FAIL ") + t)
func press(o := {}) -> Dictionary: var i := {"x": 0.0, "y": 0.0, "jump": false, "jump_p": false, "thread": false, "thread_p": false, "dash_p": false, "hit": false, "hit_p": false}; i.merge(o, true); return i
func fresh(k := 0, ease := 1, quiet := true) -> void:
	w = World.new(); w.build_duel(); w.ease = ease; s = w.sky; h = s.him; p = Player.new(); p.w = w; p.most = [6, 4, 3][ease]; w.again(k); p.spawn(w.checks[k]); p.check = k; p.safe = 0.0; seen = []; w.me = p; s.quiet = quiet
func step(i: Dictionary) -> Array: p.tick(i, T.DT); w.tick(T.DT); var ev = w.events; w.events = []; seen.append_array(ev); return ev
func run(t: float, o := {}, stop := "") -> bool:
	var u := 0.0
	while u < t:
		var ev := step(press(o)); u += T.DT; for k in ["jump_p", "thread_p", "dash_p", "hit_p"]: o.erase(k)
		if stop != "" and ev.any(func(e): return e.type == stop): return true
	return stop == ""
func got(k: String) -> int: return seen.filter(func(e): return e.type == k).size()
func hit(o := {}) -> Dictionary: var q := {"hit": true, "hit_p": true}; q.merge(o); return q
func stand(x: float, y := 0.0) -> void: p.p = Vector2(x, y + T.HY); p.prev = p.p; p.v = Vector2.ZERO; p.ground = true; run(0.05)
func him(x: float, y: float, st: String, t := 0.0) -> void: h.p = Vector2(x, y); h.st = st; h.t = t; h.left = 9.0

## he has just been sent off by the last blow of a chain
func _sent(k := 0) -> void:
	fresh(k); if k == 0: stand(4.0)
	h.st = "open"; h.left = 9.0; h.combo = s.M.many[1] - 1; run(0.9, hit(), "launch")

func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var Pilot = load("res://sim/pilot_duel.gd")
	if a.size() and a[0] == "fight": _fights(Pilot, int(a[1]), float(a[2]), int(a[3]), int(a[4]), a.size() > 5); return
	if a.size() and a[0] == "blind": _blinds(int(a[1])); return
	# --- the strike: only when he is open
	fresh(); stand(2.0); him(10.0, 4.0, "open"); run(0.5, hit(), "strike"); ok(got("strike") == 1 and s.chain == 1, "he is open: HIT and you are there"); var hp: float = h.hp; ok(hp < h.HP, "the blow counts")
	run(0.2); seen = []; run(0.5, hit(), "strike"); ok(seen.any(func(e): return e.type == "strike" and e.gold), "HIT again as you come off: gold"); ok(hp - h.hp > 1.5, "gold counts double")
	fresh(); stand(2.0); him(10.0, 4.0, "drift"); run(0.5, hit()); ok(got("guarded") == 1 and h.hp == h.HP and p.hearts == 4, "he guards: HIT still flies to him, blade on blade, nobody is hurt")
	fresh(); stand(2.0); him(14.0, 5.0, "drift"); s.cut(Vector2(7.0, 3.0), Vector2(0.0, 1.0), 0.05); run(0.9, hit()); var x0: float = p.p.x; ok(p.hearts == 3 and not s.f, "a line on the way to somebody who guards: it costs a heart, the strike is over"); p.safe = 9.0; run(0.6, {"x": -1.0}); ok(p.hit_t < 0.0 or p.id != "", "no blow without a name goes on"); ok(x0 - p.p.x > 1.5, "and he can walk again: %.1f m" % (x0 - p.p.x))
	fresh(); stand(2.0); him(10.0, 4.0, "open"); run(0.5, hit(), "strike"); var ch: int = s.chain; h.st = "drift"; run(0.3); run(0.5, hit()); ok(s.chain == ch, "and no chain is lost by it")
	fresh(0, 0, false); stand(2.0); him(8.0, 3.0, "drift"); for i in 3:
		if got("broken"): break
		h.st = "drift"; h.t = 0.0; h.p = p.p + Vector2(5, 1); run(0.45, hit())
	ok(got("broken") == 1 and h.st == "open", "CALM: after a few his guard breaks")
	fresh(0, 1, false); stand(2.0); him(8.0, 3.0, "drift"); for i in 4:
		if h.st == "rush": break
		h.st = "drift"; h.t = 0.0; h.p = p.p + Vector2(5, 1); run(0.45, hit())
	ok(h.st == "rush" and got("broken") == 0, "FAIR: he has an answer, he comes himself")
	fresh(); stand(2.0); him(9.0, 3.0, "open"); for i in 9: run(0.2, hit()); h.left = 9.0
	ok(got("launch") == 1 and h.p.x > 14.0, "the last blow of a chain sends him off"); run(1.6); ok(got("away") >= 1 and h.st != "thrown", "and he comes back by himself")
	# --- cuts
	fresh(); stand(4.0); s.cut(p.p, Vector2(0, 1), 0.5); run(0.4); ok(p.hearts == 4, "the red line warns first"); run(0.3); ok(p.hearts == 3 and got("cut") == 1, "whoever stays on it is cut")
	fresh(); stand(4.0); s.cut(p.p, Vector2(0, 1), 0.5); run(0.8, {"x": 1.0}); ok(p.hearts == 4, "whoever goes is not")
	fresh(); stand(4.0); s.cut(p.p, Vector2(1, 0), 0.5); run(0.30); run(0.45, {"jump": true, "jump_p": true}); ok(p.hearts == 4, "one along the floor: jump")
	fresh(); stand(4.0); him(14.0, 5.0, "tell"); h.k = "one"; s.cut(p.p + Vector2(1.0, 0), Vector2(0, 1), 0.5); run(0.44); run(0.3, {"x": 1.0, "dash_p": true}); ok(p.hearts == 4 and got("threaded") == 1 and h.st == "open" and s.knot >= 20.0, "DASH through it: it hangs in your thread, he is open")
	fresh(); s.cut(Vector2(40, 0), Vector2(0, 1), 0.2); run(0.4); ok(p.hearts == 4 and s.lines.is_empty(), "far away it hurts nobody and is gone")
	for k in ["one", "cross", "fan", "comb", "chase", "floor"]:
		fresh(); stand(4.0); him(14.0, 5.0, "drift"); s.quiet = false; s.begin(k); run(0.2); var c: int = s.lines.size(); var u := 0.0
		while h.st == "tell" and u < 6.0: step(press({"x": 0.0})); u += T.DT
		ok(c >= 1 and h.st != "tell", "%s: %d lines told, he comes out of it (%.1f s)" % [k, got("cut"), u])
	# --- rush and clash
	fresh(); stand(4.0); him(16.0, 3.0, "drift"); s.begin("rush"); run(1.4); ok(p.hearts == 3 and got("clash") == 0, "he comes himself: not met, a heart")
	fresh(); stand(4.0); him(16.0, 3.0, "drift"); s.begin("rush"); while s.ring() > 0.06: step(press())
	run(0.2, hit()); ok(got("clash") == 1 and p.hearts == 4 and s.clash_n >= 3, "HIT as the ring closes: CLASH")
	var beats := 0; for i in 9:
		if got("clash_won") or got("clash_lost"): break
		while s.clash_t >= 0.0 and s.ring() > 0.04: step(press())
		step(press(hit())); beats += 1; run(0.05)
	run(0.1); ok(got("clash_won") == 1 and p.hearts == 4, "each beat met (%d): he flies through a tower" % beats); ok(h.st in ["thrown", "open"], "and is open")
	fresh(); stand(4.0); him(16.0, 3.0, "drift"); s.begin("rush"); while s.ring() > 0.06: step(press())
	run(0.2, hit()); for i in 40: run(0.08, hit())
	ok(got("clash_won") == 0 and got("clash_lost") == 1 and p.hearts == 3, "hammering loses the clash")
	fresh(); stand(4.0); him(16.0, 3.0, "drift"); s.begin("rush"); while s.ring() > 0.08: step(press())
	run(0.3, {"x": 1.0, "dash_p": true}); ok(p.hearts == 4 and h.st == "open", "or DASH past him: he is open")
	# --- 10.0 NEEDLE RAIN: he flies off, HIT once more and you are all around him
	_sent(); ok(h.st == "thrown" and h.sent and s.chase(), "he is sent off: now HIT once more"); hp = h.hp; var c0: int = s.chain; run(0.1); run(0.1, hit()); ok(got("rain_go") == 1 and s.rain_t >= 0.0, "HIT: needle rain")
	var hurt0: int = p.hearts; s.cut(h.p, Vector2(0, 1), 0.05); run(1.0); ok(got("rain") >= 6 and s.chain - c0 >= 6, "at least six blows in one second: %d" % got("rain")); ok(p.hearts == hurt0, "nothing reaches him in it")
	while s.ring() > 0.05: step(press())
	run(0.1, hit()); ok(seen.any(func(e): return e.type == "rain_end" and e.good), "a ring closes at its end: HIT on it"); var strong: float = hp - h.hp; run(1.5); ok(h.st not in ["thrown", "rain", "open"], "and he comes back to answer: no chain without an end")
	_sent(); hp = h.hp; run(0.1); run(0.1, hit()); run(2.2); ok(seen.any(func(e): return e.type == "rain_end" and not e.good) and hp - h.hp < strong - 1.0, "missed: it ends weaker"); run(0.8); ok(h.st not in ["thrown", "rain"], "and he gets away")
	_sent(); run(0.1); run(0.1, hit()); while s.rain_t >= 0.0: run(0.06, hit())
	ok(seen.any(func(e): return e.type == "rain_end" and not e.good), "hammering does not close it well")
	_sent(); run(1.6); ok(got("rain_go") == 0 and h.st != "thrown", "no HIT, no rain: he comes back by himself")
	_sent(2); run(0.1); run(0.1, hit()); run(1.0); ok(got("rain") >= 6 and s.deep.on and s.deep.box().has_point(p.p), "the same on the third side"); run(1.4); ok(p.hit_t < 0.0 or p.id != "", "and it leaves him whole")
	_sent(); h.hp = 0.4; run(0.1); run(0.1, hit()); run(0.5); ok(got("turn") == 0, "his strength ends inside it: the picture does not break off"); run(2.6); ok(got("turn") == 1 and s.rain_t < 0.0, "after it the next place comes")
	# --- 10.0 he throws a tower
	fresh(); stand(4.0); him(16.0, 5.0, "drift"); s.begin("tower"); run(0.05); ok(got("tower") == 1 and s.lines.size() == 1 and s.lines[0].wide > 1.8 and s.lines[0].for_ > 1.2, "he throws a tower: a wide line, and time to leave"); run(s.lines[0].for_ + 0.1); ok(p.hearts == 3, "it hits who stands under it")
	fresh(); stand(4.0); him(16.0, 5.0, "drift"); s.begin("tower"); run(0.05); while s.lines.size() and s.lines[0].st == "tell" and s.lines[0].for_ - s.lines[0].t > 0.05: step(press())
	run(0.4, {"x": 1.0, "dash_p": true}); ok(p.hearts == 4 and got("threaded") == 1 and got("glass") == 1, "DASH goes through it")
	ok("tower" in s.PLACES[0].does and "tower" in s.PLACES[1].does, "in the city and in the fall")
	fresh(); stand(2.0); him(9.0, 3.0, "open"); h.hp = 1.0; run(0.6, hit(), "strike"); run(5.0); ok(got("trade") >= 3, "falling with the city they go on fighting: %d blows" % got("trade"))
	var film_ := 0.0; for v in s.SCENE.values(): film_ += v
	ok(film_ <= 20.5, "the four scenes together: %.1f s" % film_)
	# --- the knot
	fresh(); stand(4.0); him(16.0, 4.0, "drift"); s.knot = 100.0; run(0.1); run(1.4, {"thread": true, "thread_p": true}); run(0.8); ok(got("knot") == 1 and got("knot_hit") == 1 and h.hp < h.HP - 8.0 and s.knot < 10.0, "the knot is full: hold THREAD, let go")
	fresh(); stand(4.0); him(16.0, 4.0, "drift"); s.knot = 100.0; run(0.5, {"thread": true, "thread_p": true}); run(0.8); ok(got("knot_hit") == 1 and h.hp > h.HP - 9.5, "let go early: smaller")
	fresh(); s.knot = 40.0; p.p = Vector2(13, 5); p.ground = false; run(0.2, {"thread": true, "thread_p": true}); ok(p.a != null, "not full: THREAD is the thread, he swings")
	# --- places
	fresh(); stand(2.0); him(9.0, 3.0, "open"); h.hp = 1.0; run(0.6, hit(), "strike"); run(0.1); ok(got("turn") == 1 and s.act.get("k", "") == "fall", "his strength for this place is gone: he cuts the city"); run(6.0); ok(s.at == 1 and p.p.x > 190.0 and s.act.is_empty() and p.p.y > -8.0, "and the fight goes on among the falling pieces")
	fresh(); p.p = Vector2(15.0, 1.0); him(16.0, 1.2, "rush", 0.0); h.t = s.M.rush[1] - 0.05; s.quiet = false; var under := 0; for z in 40: step(press(hit()) if z == 3 else press()); under += int(s.clash_t >= 0.0 and s.clash_mid.y < s._over(s.clash_mid.x) - 0.01)
	ok(got("clash") == 1 and under == 0, "blade on needle is never lower than the roofs beside it: %d" % under)
	fresh(1); var q = s.pieces[2]; s.cut(q.r.get_center(), Vector2(0, 1), 0.2); run(0.4); ok(not q.on and got("split") == 1, "a piece that is cut falls away"); run(5.0); ok(q.on, "another one comes")
	fresh(1); p.p = Vector2(220, -20); p.ground = false; run(0.2); ok(got("toss") == 1 and p.v.y > 5.0, "nobody dies of falling: thrown up again")
	fresh(1); him(p.p.x + 7.0, 6.0, "open"); h.hp = 1.0; run(0.8, hit(), "strike"); run(0.1); ok(s.act.get("k", "") == "third", "and now he cuts the picture itself"); run(7.5); ok(s.at == 2 and s.deep.on and s.act.is_empty() and not p.dead, "into the depth (tests/deep.gd goes on from here)")
	fresh(4); run(1.2, {"thread": true, "thread_p": true}); ok(s.sewn >= 1.0, "hold THREAD: you sew"); var hh: int
	fresh(4); s.quiet = false; var u2 := 0.0; while s.pull != "tell" and u2 < 6.0: step(press({"thread": true})); u2 += T.DT
	hh = p.hearts; run(1.6, {"thread": true}); ok(p.hearts == hh - 1 and got("torn") >= 1, "he pulls and you hold on: it tears")
	fresh(4); s.quiet = false; u2 = 0.0
	while not s.whole_ and u2 < 40.0: step(press({"thread": s.pull == ""})); u2 += T.DT
	ok(s.whole_ and p.hearts == 4, "let go when he pulls: sewn after %.1f s" % u2); run(0.4); run(1.0, hit(), "free"); ok(s.over and got("free") == 1, "one blow: over"); var far_: float = p.p.x; run(0.3); ok(far_ > 620.0 and p.p.x > 620.0, "and he stays where he struck: %.1f, %.1f" % [far_, p.p.x])
	# --- whole fights
	if Pilot:
		for e in 3: var r := fight(Pilot, 0.10, 14, e, 3 + e); ok(r.won, "somebody 0.10 s late, one press in 14 forgotten, %s: %.0f s, %d lives, hurt %s" % [["CALM", "FAIR", "FIERCE"][e], r.t, r.deaths, r.hurts])
		var a1 := fight(Pilot, 0.05, 0, 1, 2); var b1 := fight(Pilot, 0.05, 0, 1, 2); ok(a1.t == b1.t and a1.strikes == b1.strikes, "the same buttons, the same fight")
	print("%d checks, %d failed" % [n, fails]); quit(fails)

func fight(Pilot, late: float, sloppy: int, ease: int, sd: int, trace := false, most := 420.0) -> Dictionary:
	fresh(0, ease, false); var b = Pilot.new(); b.w = w; b.pl = p; b.react = late; b.sloppy = sloppy; b.rng.seed = sd; s.rng.seed = sd; var t := 0.0; var hurts := {}; var at := []; var c := {}; var film := 0.0; var idle := 0.0; var act := 0.0; var deaths := 0
	while t < most and not s.over:
		var ev := step(b.input(T.DT)); t += T.DT; act += T.DT; if not s.act.is_empty(): film += T.DT; act = 0.0
		for e in ev:
			c[e.type] = c.get(e.type, 0) + 1
			if e.type == "hurt": hurts[e.why] = hurts.get(e.why, 0) + 1
			if e.type in ["strike", "clash", "cut", "knot_hit", "threaded", "stitch", "beat", "rain", "rain_end", "hoop", "eye", "leap", "tower"]: if trace and act > 2.4: print("   quiet %.1f s before %.1f s at place %d, then %s" % [act, t, s.at, e.type])
			if e.type in ["strike", "clash", "cut", "knot_hit", "threaded", "stitch", "beat", "rain", "rain_end", "hoop", "eye", "leap", "tower"]: idle = maxf(idle, act); act = 0.0
			if e.type == "turn": at.append(snappedf(t, 0.1))
			if trace and e.type == "hurt" and s.at == 3: print("      blade %d at %.0f m, x %.1f" % [s.deep.n, s.deep.run, p.p.x - 1400.0])
			if trace and e.type in ["turn", "clash", "clash_won", "clash_lost", "knot_hit", "hurt", "die", "toss", "loom", "torn", "whole_", "free", "threaded"]: print("   %6.1f s  x %6.1f y %5.1f  %s %s" % [t, p.p.x, p.p.y, e.type, e.get("why", e.get("k", ""))])
		if s.at > p.check: p.check = s.at
		if p.dead and p.dead_t > T.RETRY: deaths += 1; w.again(p.check); p.spawn(w.checks[p.check]); b.hist.clear()
	return {"t": t, "won": s.over, "hurts": hurts, "deaths": deaths, "at": at, "film": film, "idle": idle, "strikes": c.get("strike", 0), "c": c, "stage": s.at}
func _fights(Pilot, runs: int, late: float, sloppy: int, ease: int, trace: bool) -> void:
	var won := 0; var t := 0.0; var d := 0
	for i in runs: var r := fight(Pilot, late, sloppy, ease, 11 + i * 7, trace); won += int(r.won); t += r.t; d += r.deaths; print("won %s  %.0f s (film %.0f)  lives %d  places %s  strikes %d rains %d/%d clash %d/%d threaded %d knots %d tosses %d  longest quiet %.1f  hurt %s" % [r.won, r.t, r.film, r.deaths, r.at, r.strikes, r.c.get("rain_end", 0), r.c.get("launch", 0), r.c.get("clash_won", 0), r.c.get("clash", 0), r.c.get("threaded", 0), r.c.get("knot_hit", 0), r.c.get("toss", 0), r.idle, r.hurts])
	print("EASE %d LATE %.2f: %d of %d, %.0f s, %.1f lives" % [ease, late, won, runs, t / runs, float(d) / runs]); quit(0)
## somebody who does not look: does that win? He may try as often as he likes for four minutes, but without a single life more it must not go
func blind(k: String, ease: int) -> Dictionary:
	fresh(0, ease, false); var t := 0.0; s.rng.seed = 9
	while t < 240.0 and not s.over and not p.dead:
		var q := fmod(t, 0.9); var o := {"x": 1.0 if fmod(t, 6.0) < 3.0 else -1.0}
		match k:
			"hit": o = hit({"hit_p": fmod(t, 0.16) < T.DT})
			"hit_run": o.merge(hit({"hit_p": fmod(t, 0.2) < T.DT}))
			"hit_slow": o.merge(hit({"hit_p": fmod(t, 0.45) < T.DT}))
			"dash_hit": o.merge({"dash_p": fmod(t, 0.4) < T.DT, "hit": true, "hit_p": fmod(t, 0.23) < T.DT})
			"all": o.merge({"jump": q < 0.3, "jump_p": q < T.DT, "thread": q > 0.4, "thread_p": absf(q - 0.4) < T.DT / 2, "hit": true, "hit_p": fmod(t, 0.3) < T.DT, "dash_p": absf(q - 0.7) < T.DT / 2})
			"wait": o = {}
			"hold": o = {"thread": true, "thread_p": q < T.DT}
		step(press(o)); t += T.DT; if s.at > p.check: p.check = s.at
	return {"t": t, "won": s.over, "at": s.at}
func _blinds(ease: int) -> void:
	var won := 0; for k in ["hit", "hit_run", "hit_slow", "dash_hit", "all", "wait", "hold"]: var r := blind(k, ease); won += int(r.won); print("blind %-9s place %d after %.0f s %s" % [k, r.at, r.t, "WON" if r.won else ""])
	print("blind on %d: %d won" % [ease, won]); quit(won)
